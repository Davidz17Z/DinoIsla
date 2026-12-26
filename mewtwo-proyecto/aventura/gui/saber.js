// Lo que el jugador va sabiendo: a quién ha visto, qué ha pasado, por dónde ha andado y qué se propone. Se guarda dentro de la partida (historia, claves
// «gui-…»), así que viaja con ella. No enseña nada que no se haya vivido: ni nombres sin decir ni sitios sin pisar. Las pantallas están en gui/.
//   SABER.dex(id) → 0, 1 (visto) o 2 (registrado) · SABER.diario() · SABER.meta('texto') · SABER.marca(x,z) · SABER.pisado(x,z)
const SABER=(()=>{
 const G=40,LADO=MAPA.LADO,AQUI=DENTRO?'-'+MAPA.id:'',lee=(k,d)=>partida.recuerda('gui-'+k)??d,pon=(k,v)=>partida.anota('gui-'+k,v),oyen=new Set(),avisa=(q,x)=>{for(const f of oyen)f(q,x)};
 const oculto=id=>id==='astraver'&&!prota.prueba&&!partida.recuerda('evolucion');   // no se enseña hasta que la historia lo diga
 // ---- a quién conoce ----
 const dex=id=>prota.prueba?2:prota.esProta(id)?oculto(id)?0:2:lee('dex',{})[id]||0;
 function conoce(id,n){if(prota.esProta(id)||(lee('dex',{})[id]||0)>=n)return;const d={...lee('dex',{}),[id]:n};pon('dex',d);if(!donde(id)){const l=terreno.LUGARES.filter(l=>bosque.vistos.has(l.id)).sort((a,b)=>Math.hypot(a.x-pos.x,a.z-pos.z)-Math.hypot(b.x-pos.x,b.z-pos.z))[0];if(l)pon('donde',{...lee('donde',{}),[id]:l.nombre})}avisa(n>1?'registrado':'visto',id)}
 const donde=id=>lee('donde',{})[id]||'';
 const especies=()=>{const l=[];for(const o of opcionesPersonajes())if(!l.includes(o.id)&&!oculto(o.id))l.push(o.id);return l};
 // ---- qué ha pasado ----
 const diario=()=>lee('diario',[]);
 function apunta(q,t,unico=false){const d=diario();if(unico&&d.some(e=>e[0]===q&&e[1]===t))return false;pon('diario',[...d,[q,t,Math.round(partida.tiempo)]].slice(-120));avisa('diario',[q,t]);return true}
 const voces=[];   // lo último que se ha dicho (solo mientras el juego está abierto)
 // ---- la niebla: el mapa se dibuja al andar ----
 let suelo=null,clave='';
 function niebla(){const t=lee('niebla'+AQUI,'');if(!suelo||t!==clave){clave=t;suelo=new Uint8Array(G*G);for(let i=0;i<t.length;i++){const v=parseInt(t[i],16)||0;for(let b=0;b<4;b++)if(v>>b&1)suelo[i*4+b]=1}}return suelo}
 const celda=v=>Math.floor((v+LADO/2)/LADO*G);
 function pisa(x,z,r=15){
  const s=niebla(),p=LADO/G;let n=0;for(let j=celda(z-r);j<=celda(z+r);j++)for(let i=celda(x-r);i<=celda(x+r);i++){if(i<0||j<0||i>=G||j>=G||s[j*G+i])continue;if(Math.hypot((i+.5)*p-LADO/2-x,(j+.5)*p-LADO/2-z)<r+p*.3){s[j*G+i]=1;n++}}
  if(n){let t='';for(let i=0;i<G*G;i+=4)t+=(s[i]|s[i+1]<<1|s[i+2]<<2|s[i+3]<<3).toString(16);clave=t;pon('niebla'+AQUI,t);avisa('niebla')}
 }
 const pisado=(x,z)=>{const i=celda(x),j=celda(z);return i>=0&&j>=0&&i<G&&j<G&&!!niebla()[j*G+i]};
 // ---- lo que se propone y las señales que pone el jugador ----
 const meta=(t,sitio=null)=>{if(t===undefined)return lee('meta','');pon('meta',t||undefined);pon('meta-sitio'+AQUI,t&&sitio||undefined);avisa('meta',t||'')};
 const marcas=()=>lee('marcas'+AQUI,[]);
 function marca(x,z){const l=marcas(),k=l.findIndex(m=>Math.hypot(m[0]-x,m[1]-z)<4);k>=0?l.splice(k,1):l.push([+x.toFixed(1),+z.toFixed(1)]);pon('marcas'+AQUI,l.slice(-8));avisa('marcas');return k<0}
 // ---- mirar lo que pasa, sin prisa: dos veces por segundo ----
 let reloj=0,vistos=null,hablaba=null,linea=null,peleaba=false,quien='';
 function mira(){
  if(!partida.activa||mundo.cine)return;const id=partida.foto().id;if(id!==quien){quien=id;vistos=null;suelo=null}
  if(!vistos){vistos=new Set(bosque.vistos);for(const l of vistos)if(!diario().some(e=>e[0]==='lugar'&&e[1]===l))pon('diario',[...diario(),['lugar',l,-1]])}
  for(const l of bosque.vistos)if(!vistos.has(l)){vistos.add(l);apunta('lugar',l,true)}
  if(!mundo.simula)pisa(pos.x,pos.z);
  for(const v of gente.lista)if(v.esta&&v.d.pokemon&&v.lejos<9&&v.talla>.8){const x=v.x-cam.position.x,z=v.z-cam.position.z,f=cam.getWorldDirection(P);if(x*f.x+z*f.z>0)conoce(v.d.pokemon,1)}
  const pelea=PELEA.activa&&!!PELEA.o?.alAcabar;if(pelea&&!peleaba){conoce(PELEA.rival.especie,2);apunta('pelea',DATOS.pokemon[PELEA.rival.especie]?.nombre||'',true)}
  const n=prota.nombre;if(n&&!prota.prueba&&prota.esProta(idJugador()))apunta('nombre',n,true);peleaba=pelea
 }
 const P=vec();
 const dibuja=santuario.actualiza;santuario.actualiza=dt=>{
  dibuja(dt);if(dialogo.linea!==linea){linea=dialogo.linea;if(linea?.texto){voces.push([linea.quien,linea.texto]);if(voces.length>60)voces.shift()}}
  const c=dialogo.con;if(c!==hablaba){hablaba=c;if(c?.d.pokemon&&partida.activa){conoce(c.d.pokemon,2);apunta('habla',c.nombre,true)}}
  if((reloj+=dt)>.5){reloj=0;mira()}
 };
 return {dex,donde,especies,oculto,diario,apunta,voces,pisado,pisa,meta,get sitio(){const s=lee('meta-sitio'+AQUI,null);if(typeof s!=='string')return s;const v=gente.busca(s);return v?.esta?[v.x,v.z]:null},marcas,marca,mira,G,alCambiar:f=>oyen.add(f)}
})();
