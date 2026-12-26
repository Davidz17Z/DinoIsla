// Quién vive en el mundo: los personajes y objetos del guion (guion.txt). Aquí se colocan, se mueven y chocan; lo que dicen está en dialogo.js.
const GUION=leeGuion(/*GUION*/__GUION__/*FIN-GUION*/,Object.keys(DATOS.pokemon));
// ¿Se cumple «si nota», «si no nota», «si nota = valor», «si nota >= 2» o «si nota < 2»? Las notas se guardan con la partida.
const cumple=si=>{if(!si)return true;const v=partida.recuerda(si.clave);if(si.al)return si.al==='<'?(Number(v)||0)<si.valor:(Number(v)||0)>=si.valor;return (si.valor===null?!!v:String(v)===si.valor)!==si.no};
const sale=d=>cumple(d.aparece)&&(prota.prueba||!d.id.startsWith('prueba-'));   // lo de prueba solo sale en el modo prueba
// Versiones ligeras de una malla: junta los vértices que caen en la misma celda. Usan los mismos vértices; solo cambia qué triángulos se dibujan.
// Los colores y las dos caras de una tela no se mezclan. Los ojos y la boca son piezas pequeñas, una encima de otra y a milímetros:
// ellas y lo que las rodea se quedan enteras, salvo que se pida «todo».
// Devuelve una función: (celdas a lo alto del cuerpo, todo) → triángulos.
function aligera(pos,nor,col,indice,uv){
 const n=pos.length/3,min=[1e9,1e9,1e9],max=[-1e9,-1e9,-1e9];for(let i=0;i<n*3;i++){const v=pos[i],k=i%3;if(v<min[k])min[k]=v;if(v>max[k])max[k]=v}
 const total=indice?indice.length:n,de=indice||Uint32Array.from({length:n},(_,i)=>i),talla=Math.max(max[0]-min[0],max[1]-min[1],max[2]-min[2]),pc=col?col.length/n:0,lado=new Uint8Array(n);
 if(nor)for(let i=0;i<n;i++)lado[i]=(nor[i*3]>0?1:0)+(nor[i*3+1]>0?2:0)+(nor[i*3+2]>0?4:0);
 const color=new Uint8Array(n);if(col){const t=v=>v<=0?0:v>=1?3:Math.floor(Math.sqrt(v)*3.99);for(let i=0;i<n;i++){const c=i*pc;color[i]=t(col[c])+4*t(col[c+1])+16*t(col[c+2])}}
 // piezas sueltas: vértices unidos por triángulos, o repetidos en el mismo sitio con el mismo color
 const jefe=new Uint32Array(n),raiz=i=>{while(jefe[i]!==i)i=jefe[i]=jefe[jefe[i]];return i},sitio=new Map(),F=2e4/talla;
 for(let i=0;i<n;i++){const a=i*3,k=((Math.round((pos[a]-min[0])*F)*20001+Math.round((pos[a+1]-min[1])*F))*20001+Math.round((pos[a+2]-min[2])*F))*64+color[i],ya=sitio.get(k);if(ya===undefined){sitio.set(k,i);jefe[i]=i}else jefe[i]=ya}
 for(let i=0;i<total;i+=3){const a=raiz(de[i]);let b=raiz(de[i+1]);if(a!==b)jefe[b]=a;b=raiz(de[i+2]);if(a!==b)jefe[b]=a}
 const cajas=new Map();for(let i=0;i<n;i++){const r=raiz(i);let c=cajas.get(r);if(!c)cajas.set(r,c=[1e9,1e9,1e9,-1e9,-1e9,-1e9]);for(let k=0;k<3;k++){const v=pos[i*3+k];if(v<c[k])c[k]=v;if(v>c[k+3])c[k+3]=v}}
 const menudas=[],cara=new Uint8Array(n);for(const c of cajas.values()){const t=Math.max(c[3]-c[0],c[4]-c[1],c[5]-c[2]);if(t<talla*.075&&t>talla*.002)menudas.push(c.map((v,k)=>v+(k<3?-1:1)*t*.1))}
 if(menudas.length)for(let i=0;i<n;i++){const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];for(const c of menudas)if(x>c[0]&&x<c[3]&&y>c[1]&&y<c[4]&&z>c[2]&&z<c[5]){cara[i]=1;break}}
 // Con textura: la piel está recortada en trozos sobre la imagen. Dos vértices de trozos distintos no se juntan (el dibujo saldría roto) y,
 // de cerca, los de la costura se quedan donde están, para que no se abra
 const trozo=new Uint32Array(uv?n:0),costura=new Uint8Array(uv?n:0);
 if(uv){
  for(let i=0;i<n;i++)jefe[i]=i;for(let i=0;i<total;i+=3){const a=raiz(de[i]);let b=raiz(de[i+1]);if(a!==b)jefe[b]=a;b=raiz(de[i+2]);if(a!==b)jefe[b]=a}
  const num=new Map(),punto=new Map();for(let i=0;i<n;i++){const r=raiz(i);if(!num.has(r))num.set(r,num.size);trozo[i]=num.get(r)%4000}
  for(let i=0;i<n;i++){const a=i*3,k=(Math.round((pos[a]-min[0])*F)*20001+Math.round((pos[a+1]-min[1])*F))*20001+Math.round((pos[a+2]-min[2])*F),ya=punto.get(k);if(ya===undefined)punto.set(k,i);else if(Math.abs(uv[i*2]-uv[ya*2])+Math.abs(uv[i*2+1]-uv[ya*2+1])>.002)costura[i]=costura[ya]=1}
 }
 return (partes,todo)=>{
  const vistos=new Map(),es=new Uint32Array(n),f=partes/talla,q=v=>Math.min(511,Math.floor(v*f));
  for(let i=0;i<n;i++){
   if(!todo&&(cara[i]||uv&&partes>50&&costura[i])){es[i]=i;continue}
   const a=i*3,k=((q(pos[a]-min[0])+512*(q(pos[a+1]-min[1])+512*q(pos[a+2]-min[2])))*8+lado[i])*64+color[i]+(uv&&!todo?trozo[i]*68719476736:0),ya=vistos.get(k);if(ya===undefined){vistos.set(k,i);es[i]=i}else es[i]=ya
  }
  const sale=new Uint32Array(total);let m=0;for(let i=0;i<total;i+=3){const a=es[de[i]],b=es[de[i+1]],c=es[de[i+2]];if(a!==b&&b!==c&&a!==c){sale[m++]=a;sale[m++]=b;sale[m++]=c}}
  return sale.slice(0,m)
 }
}
const gente=(()=>{
 const PASEO=3;   // hasta dónde se aleja de su sitio, en metros, si el guion no lo dice
 const CREA=55,VE=62;   // metros: a menos de CREA se prepara su modelo; a más de VE no se dibuja
 const anguloDe=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
 // De cerca, la malla entera; más lejos, otras cada vez más ligeras. Detrás de los triángulos de cada una van los de su sombra, que es
 // siempre sencilla: a la hora de calcular sombras solo se dibuja ese trozo. Las comparten los de la misma especie.
 const PARTES=[0,170,60,28,34,110],HASTA=[3.4,5,11,20],SOMBRA=45,hechas=new Map();
 function version(geo,clave,k){
  if(geo.groups.length)return geo;
  let h=hechas.get(clave);
  if(!h){
   const lee=n=>{const a=geo.attributes[n];if(!a)return null;if(!a.isInterleavedBufferAttribute&&a.array instanceof Float32Array)return a.array;const s=a.itemSize,r=new Float32Array(a.count*s);for(let i=0;i<a.count;i++)for(let j=0;j<s;j++)r[i*s+j]=a.getComponent(i,j);return r};
   const junta=aligera(lee('position'),lee('normal'),lee('color'),geo.index?.array,lee('uv'));hechas.set(clave,h={junta,sombra:junta(SOMBRA,true),v:[]})
  }
  if(!h.v[k]){
   const t=k?h.junta(PARTES[k],k===4):geo.index?.array??Uint32Array.from({length:geo.attributes.position.count},(_,i)=>i),ix=new Uint32Array(t.length+h.sombra.length);ix.set(t);ix.set(h.sombra,t.length);h.v[k]={ix:new T.BufferAttribute(ix,1),n:t.length}
  }
  const {ix,n}=h.v[k],g=new T.BufferGeometry();for(const a in geo.attributes)g.setAttribute(a,geo.attributes[a]);
  g.setIndex(ix);g.setDrawRange(0,n);g.boundingSphere=geo.boundingSphere;g.boundingBox=geo.boundingBox;g.userData.sombra=[n,h.sombra.length];return g
 }
 const mallasDe=x=>{const l=[];x.raiz.traverse(o=>{if(o.isMesh&&(o.geometry.index?.count??o.geometry.attributes.position.count)>9000)l.push(o)});return l},cuenta=g=>g.attributes.position.count+'/'+g.index?.count;
 function conSuSombra(m){
  m.onBeforeShadow=(r,o,c,s,g)=>{const q=g.userData.sombra;if(q)g.setDrawRange(...q)};m.onAfterShadow=(r,o,c,s,g)=>{const q=g.userData.sombra;if(q)g.setDrawRange(0,q[0])}
 }
 function detalle(v,habla){
  const justo=vegetacion.nivel>0,d=(v.lejos-v.radio)*(justo?2.2:1),n=HASTA.findIndex(h=>d<h),k=habla?0:n<0?4:n;
  if(k!==v.nivel&&(v.nivel===undefined||k<v.nivel||d>HASTA[k-1]+.3)){v.nivel=k;for(const {m,geos} of v.mallas)m.geometry=geos[k]}
  const contorno=!v.nivel&&!justo;if(contorno!==v.contorno){v.contorno=contorno;for(const {m} of v.mallas)if(m.material.side===T.BackSide)m.visible=contorno}   // a más de unos pasos no llega a un píxel
  const sombra=v.lejos<12;if(sombra!==v.sombra){v.sombra=sombra;for(const {m,da} of v.mallas)m.castShadow=da&&sombra}
 }
 // El protagonista y los que pelean se ven enteros, pero su sombra también es sencilla. En «Baja» y en el móvil, además, su malla va algo más ligera:
 // llevan decenas de miles de vértices cada uno, y a unos metros la mitad caen en el mismo punto de la pantalla
 const MEDIDA=LIGERO?5:0,PELEA_=LIGERO?2:mobile?5:0;
 function aligeraActor(x,clave,k){for(const m of mallasDe(x))if(m.castShadow&&!m.geometry.userData.sombra){conSuSombra(m);m.geometry=version(m.geometry,clave+'/'+cuenta(m.geometry),k)}}
 let conSombraHecha=null;
 function sombraDelJugador(){
  const x=actorJugador();if(x===conSombraHecha||!x)return;conSombraHecha=x;if(gfx.shadows||MEDIDA)aligeraActor(x,'jugador/'+idJugador(),MEDIDA)
 }
 const sinPelea={hitSphere:()=>false,damage:()=>false,ray:()=>1e9,beamTick(){},ringHit:()=>false,target:()=>null};
 function crea(v){
  const id=v.d.pokemon,forma=v.d.forma??Object.keys(DATOS.pokemon[id].formas||{})[0]??null;
  // Va como el rival (con su propio esqueleto), pero colgado de «sitio»: así pisa el suelo a la altura que tenga el bosque ahí
  const x=v.actor=creaPersonaje(id,forma,{dueño:'rival',alPaso(){const c=v.cuerpo;if(v.sitio.visible&&c&&!(v.alza>.05))PISADAS.en(v.x,v.y,v.z,clamp(v.va/6,.1,1),Math.sin(v.cara)*v.va,Math.cos(v.cara)*v.va,clamp((v.ficha.altura/.7)**.6,.7,2))},fuego:id==='charmander'?{pos:()=>v.sitio.position.clone().setY(v.y-bosque.base),fwd:()=>v.cuerpo.adelante,aim:()=>null,melee(){},ataque:k=>v.ficha.ataques[k],voice(){},loop:'fire2',shake:0,light:{position:vec(),intensity:0},foe:sinPelea}:undefined});
  x.setForma(forma);v.sitio.add(x.raiz);x.raiz.visible=true;
  v.mallas=mallasDe(x).map(m=>{const geo=m.geometry,clave=id+'/'+forma+'/'+cuenta(geo);conSuSombra(m);return {m,da:m.castShadow,geos:HASTA.concat(0).map((_,k)=>version(geo,clave,k))}});
  if(!gfx.shadows){const o=new T.Mesh(new T.CircleGeometry(1,20),basic(0x0a0618,{transparent:true,opacity:.4,map:glowTex,depthWrite:false}));o.rotation.x=-PI/2;o.position.y=.025;o.scale.setScalar(v.radio*2.1);v.sitio.add(o)}
  detalle(v,false);anima(v,1/60)
 }
 // El sitio del guion o, si ahí hay una roca, un tronco o agua, el hueco más cercano (el bosque no es igual en PC y en móvil)
 const puestos=[];
 function hueco(x,z,radio,flota){
  const cabe=(x,z)=>(flota||terreno.hondo(x,z)<-.08)&&terreno.cerca(x,z).every(s=>s.r<=0||terreno.contacto(s,x,z).d>=s.r+radio+.25)&&puestos.every(p=>Math.hypot(p.x-x,p.z-z)>p.r+radio+.3);
  for(let r=0;r<=4;r+=.25)for(let k=0;k<(r?16:1);k++){const a=k/16*TAU,u=x+Math.sin(a)*r,w=z+Math.cos(a)*r;if(cabe(u,w)){puestos.push({x:u,z:w,r:radio});return [u,w]}}
  return [x,z]
 }
 // En otro mapa solo están los que digan su sitio en él («sitio en bosque-prueba: 3, 6»)
 const aqui=MAPA.id==='bosque-inicial'?GUION.gente:GUION.gente.filter(d=>d.sitios[MAPA.id]).map(d=>({...d,x:d.sitios[MAPA.id][0],z:d.sitios[MAPA.id][1]}));
 const lista=aqui.map(d=>{
  const ficha=d.pokemon?FICHA(d.pokemon,d.forma??undefined):null,cap=ficha?.capacidades;
  const alto=ficha?ficha.altura:d.aspecto==='cartel'?.9:d.aspecto==='piedra'?.65:d.aspecto==='sello'?.5:d.aspecto==='monton'?.3:d.aspecto==='losa'||d.aspecto==='huellas'?.06:.5,radio=ficha?ficha.cuerpo.radio:d.aspecto==='cartel'?.36:d.aspecto==='piedra'?.4:d.aspecto==='monton'?.42:['sello','losa','huellas'].includes(d.aspecto)?0:.1;
  const [x,z]=!ficha&&['nada','sello','losa','huellas'].includes(d.aspecto)?[d.x,d.z]:hueco(d.x,d.z,radio,!!cap?.levita),y=Math.max(terreno.suelo(x,z,1e9,!!cap?.levita),terreno.nivel(x,z)-.05),cara=d.mira??Math.atan2(MAPA.inicio[0]-x,MAPA.inicio[1]-z);
  // Algo invisible puesto en un árbol o una roca se alcanza desde fuera
  const dentro=d.aspecto==='nada'&&!ficha?Math.max(0,...terreno.cerca(x,z).map(s=>{const c=terreno.contacto(s,x,z);return s.r>0&&c.d<s.r?s.r+c.d:0})):0;
  const v={d,alcance:Math.max(radio,dentro,d.aspecto==='losa'||d.aspecto==='huellas'?1.1:d.aspecto==='sello'?.35:0),nombre:d.nombre,x,z,y,ficha,alto,radio,pasea:cap?d.pasea??PASEO:0,x0:x,z0:z,va:0,destino:null,quieto:1+3*Math.random(),flota:cap?.levita?flotaDe(cap):0,cara,casa:cara,giro:0,lejos:1e9,esta:false,puesto:false,talla:0,espera:0,pendiente:0,actor:null,cuerpo:null,voz:0,sitio:new T.Group(),
   alza:0,vy:0,cae:0,accion:null,aturdido:0,   // alza: a cuánto del suelo vuela o salta
   mando:null,forzado:false,enEscena:false,    // mando(v,dt): lo lleva una escena o una pelea, no su paseo · forzado: sale aunque el guion diga que no · enEscena: se ve en las escenas de cine
   choca:{x,z,r:-9,tope:y+alto,gente:true},fuera:false,publico:false};   // fuera: su sitio lo ocupa el de la pelea · publico: la mira desde un lado   // r negativo: mientras no está, no estorba
  if(d.alza){v.y+=d.alza;v.choca.tope+=d.alza}
  v.sitio.position.set(x,v.y,z);v.sitio.visible=false;bosque.grupo.add(v.sitio);
  terreno.solido(Object.assign(v.choca,{r:radio+v.pasea}));v.choca.r=-9;   // se apunta en todas las casillas por las que puede pasear
  if(ficha){v.cuerpo=cuerpoNuevo();v.cuerpo.vuelo=cap.levita?1:0}else if(objetos[d.aspecto]){const o=objetos[d.aspecto](v);o.rotation.y=cara;v.sitio.add(o)}
  return v
 });
 // Quien tiene «velocidadNado» también pasea por el agua: flota con los pies a su «calado»
 const calaDe=v=>v.ficha?.capacidades.velocidadNado&&v.ficha.capacidades.calado||0;
 function anima(v,dt){
  const c=v.cuerpo,x=v.actor,cad=x.cadence?.(v.va,v.giro)??0;
  c.tiempo=simTime;c.pos.set(0,v.alza+v.flota+(v.flota?.03*Math.sin(simTime*1.3+v.x):0),0);c.cara=v.cara;c.adelante.set(Math.sin(v.cara),0,Math.cos(v.cara));c.giro=v.giro;c.viraje=clamp(v.giro*.112,-1,1);
  c.rapidez=v.va;c.correr=clamp(v.va/v.ficha.velocidad);c.vel.copy(c.adelante).multiplyScalar(v.va);c.fasePaso+=dt*cad;c.cadencia=cad;c.vozNivel=v.voz;c.accion=v.accion;c.aturdido=v.aturdido;
  const cala=calaDe(v);if(cala){const q=v.alza>.05?0:ramp(terreno.hondo(v.x,v.z),cala*.86,cala*1.12);v.nada=lerp(v.nada||0,q,1-Math.exp(-dt*6));c.nado=v.nada<.002?0:v.nada;c.agua=Math.max(0,terreno.nivel(v.x,v.z)-v.y);if(c.nado>.4){c.pos.y+=.014*Math.sin(simTime*1.9+v.x);if(v.lejos<16)agua.estela(v,dt,c)}}
  const aire=v.alza>.015;if(!v.flota){c.impactoAterrizaje=!aire&&!c.enSuelo?2.4:0;if(c.impactoAterrizaje)v.cae=1;v.cae=Math.max(0,v.cae-dt*4.5);c.aterrizaje=.6*v.cae;c.vuelo=clamp(v.alza*2.8)}c.enSuelo=!aire;c.velocidadVertical=v.vy;
  x.animate(c,dt);x.updateAttack(dt,c)
 }
 // ---- pasear: anda un poco, se para, mira a otro lado y vuelve a andar, sin alejarse de su sitio más de lo que diga el guion ----
 const pisable=(v,x,z)=>{
  const g=terreno.gradiente(x,z),h=terreno.hondo(x,z),cala=calaDe(v);
  return (v.flota||cala||h<-.08)&&(cala&&h>cala||Math.hypot(g.x,g.z)<.6)&&terreno.cerca(x,z).every(s=>s===v.choca||s.r<=0||terreno.contacto(s,x,z).d>=s.r+v.radio+.15)
 };
 function eligeDestino(v){
  for(let k=0;k<10;k++){
   const cv=v.ficha.capacidades,aire=cv.vuela&&!cv.levita&&k<9&&Math.random()<.9,a=Math.random()*TAU,r=v.pasea*Math.sqrt(Math.random()),x=v.x0+Math.sin(a)*r,z=v.z0+Math.cos(a)*r,L=Math.hypot(x-v.x,z-v.z);if(L<(aire?1.6:.7)+v.radio||k<7&&calaDe(v)&&terreno.hondo(x,z)<calaDe(v))continue;
   let bien=true;for(let i=1,n=Math.ceil(L/.3);i<=n&&bien;i++)bien=pisable(v,lerp(v.x,x,i/n),lerp(v.z,z,i/n));
   if(bien)return {x,z,t:0,L,aire}
  }
  return null
 }
 const coloca=v=>{v.choca.x=v.x;v.choca.z=v.z;v.choca.r=v.fuera||v.compaña||v.alza>.6?-9:v.radio;v.y=Math.max(v.compaña?terreno.suelo(v.x,v.z,v.y+.12,false):terreno.altura(v.x,v.z),terreno.nivel(v.x,v.z)-(calaDe(v)||(v.flota?-.02:.05)));v.choca.tope=v.y+v.alto;v.sitio.position.set(v.x,v.y,v.z)};
 // Sube o baja hacia esa altura con algo de peso
 const vuelaA=(v,alto,dt)=>{const quiere=clamp((alto-v.alza)*5,-2.6,2.6);v.vy=lerp(v.vy,quiere,1-Math.exp(-dt*9));v.alza=Math.max(0,v.alza+v.vy*dt);if(alto<=0&&v.alza<.02)v.alza=v.vy=0};
 // Para escenas y peleas. meta: {x,z} a dónde va, a «vel» m/s; mira:{x,z} hacia dónde mira; alza: a qué altura vuela. Devuelve cuánto le falta
 function guia(v,{x=v.x,z=v.z,vel=v.ficha.velocidad*.5,mira=null,alza=0,gira=7,frena=.35},dt){
  if(v.brinca){   // en el aire: sigue su salto y al caer dobla las piernas
   v.vy-=13*dt;v.alza+=v.vy*dt;v.x+=v.brinca.vx*dt;v.z+=v.brinca.vz*dt;x=v.x;z=v.z;v.salta=true;if(v.alza<=0&&v.vy<0){v.alza=v.vy=0;v.salta=false;v.cae=1;const f=v.brinca.cae;v.brinca=null;f?.()}
  }
  const dx=x-v.x,dz=z-v.z,d=Math.hypot(dx,dz),va=d>.03?vel*clamp(d/frena,.15,1):0;v.va+=clamp(va-v.va,-9*dt,7*dt);if(v.va<.01)v.va=0;
  if(d>1e-3){const p=Math.min(d,v.va*dt);v.x+=dx/d*p;v.z+=dz/d*p}
  const cara=mira?Math.atan2(mira.x-v.x,mira.z-v.z):d>.06?Math.atan2(dx,dz):v.cara,falta=anguloDe(cara,v.cara);v.giro=clamp(falta*gira,-6,6);v.cara+=Math.abs(v.giro*dt)>Math.abs(falta)?falta:v.giro*dt;v.casa=v.cara;
  if(alza>0||v.alza>0&&!v.salta)vuelaA(v,alza,dt);return d
 }
 // Salta hasta un punto en t segundos. Lo mueve guia
 const salta=(v,x,z,t,cae=null)=>{v.vy=13*t/2;v.alza=Math.max(v.alza,.01);v.brinca={vx:(x-v.x)/t,vz:(z-v.z)/t,cae}};
 // A cuánto anda cuando no tiene prisa. «paseo» en su ficha, en m/s: un perro de medio metro va a medio metro por segundo; si no lo dice, a dos quintos de lo que corre
 const calma=v=>v.ficha.capacidades.paseo||.4*v.ficha.velocidad;
 // Devuelve hacia dónde quiere mirar
 function pasea(v,dt,parado){
  let quiere=0;
  if(!v.destino&&v.alza>0)vuelaA(v,0,dt);   // si algo le corta el vuelo, baja
  if(parado&&!v.destino?.aire){v.destino=null;v.quieto=Math.max(v.quieto,1.4+1.6*Math.random())}
  else if(v.destino){
   const D=v.destino,dx=D.x-v.x,dz=D.z-v.z,d=Math.hypot(dx,dz);D.t+=dt;v.casa=Math.atan2(dx,dz);
   if(D.aire){const s=clamp(1-d/D.L),alto=Math.min(1.5,.35+.24*D.L);vuelaA(v,alto*smooth(clamp(Math.min((s+.06)/.4,(1-s)/.42))),dt)}
   if((d<.12||D.t>20)&&v.alza<.03){v.alza=v.vy=0;v.destino=null;v.quieto=((D.aire?.8:v.ficha.capacidades.paseo?3:1.5)+(D.aire?3:v.ficha.capacidades.paseo?7:5)*Math.random())*(v.nada>.5?.35:1);v.casa=v.cara}
   else quiere=(v.nada>.5?.5*v.ficha.capacidades.velocidadNado:D.aire?.85*v.ficha.velocidad:calma(v))*clamp(Math.cos(anguloDe(v.casa,v.cara))*1.6-.6)*clamp(d/.5,.2,1)   // primero se gira y luego anda; al llegar, frena
  }else if((v.quieto-=dt)<=0){
   if(Math.random()<.3){v.casa=v.cara+(Math.random()-.5)*2.4;v.quieto=1.5+3*Math.random()}   // solo mira a otro lado
   else if(!(v.destino=eligeDestino(v)))v.quieto=3
  }
  const empuje=v.ficha.capacidades.paseo?.5:1;v.va+=clamp(quiere-v.va,-3.2*empuje*dt,2*empuje*dt);if(v.va<.01)v.va=0;
  if(v.va){
   const x=v.x+Math.sin(v.cara)*v.va*dt,z=v.z+Math.cos(v.cara)*v.va*dt;
   if(pisable(v,x,z)&&Math.hypot(x-pos.x,z-pos.z)>v.radio+fichaJugador().cuerpo.radio){v.x=x;v.z=z}else{v.va=0;v.destino=null;v.quieto=.4+Math.random()}
   coloca(v)
  }
 }
 // «habla»: con quién se está hablando ahora (o null)
 function actualiza(dt,habla){
  let creado=false;sombraDelJugador();
  for(const v of lista){
   const dx=pos.x-v.x,dz=pos.z-v.z,toca=v.forzado||sale(v.d);v.lejos=Math.hypot(dx,dz);
   if(toca!==v.esta){v.esta=toca;v.choca.r=toca?v.radio:-9}
   v.talla=v.lejos>VE?+toca:clamp(v.talla+(toca?dt:-dt)*2.6);
   if(v.ficha&&!v.actor&&toca&&v.lejos<CREA&&!creado){crea(v);renderer.compile(v.sitio,cam,scene);creado=true}
   const se=v.talla>0&&v.lejos<VE&&(!v.ficha||!!v.actor);
   if(se!==v.puesto){v.puesto=se;if(!se)v.actor?.stopEffects()}
   // Si la cámara no lo ve, ni se dibuja ni se mueven sus huesos; solo sigue con su paseo
   // Si la cámara se le mete dentro no se dibuja: taparía toda la pantalla
   v.sitio.visible=se&&(v.enEscena||!mundo.cine)&&(!mundo.simula||v.publico&&!v.fuera)&&(v.mando||habla===v||Math.hypot(cam.position.x-v.x,cam.position.z-v.z)>v.radio+.42||cam.position.y+bosque.base>v.y+v.alto*1.15)&&(v.enEscena||habla===v||vegetacion.enVista(v.x,v.z,v.radio+.15+v.alto*.2,v.y,v.alto*1.2,v.lejos<12));
   if(!se)continue;
   v.sitio.scale.setScalar(Math.max(.001,v.talla*v.talla*(3-2*v.talla)));
   if(!v.actor)continue;luz.alumbra(v.actor.raiz,v.x,v.y,v.z,dt);
   if(v.mando){v.mando(v,dt);coloca(v);detalle(v,true);anima(v,Math.min(dt,.05));continue}
   // Mira a quien le habla y a quien se le acerca; cuando se va, vuelve a como estaba
   const cerca=habla===v||v.lejos<3.4+v.radio&&pos.y<3;v.espera=cerca?2.5:Math.max(0,v.espera-dt);
   if(v.pasea)pasea(v,dt,cerca||v.espera>0);
   const falta=anguloDe(v.espera>0&&(cerca||v.lejos<9)?Math.atan2(dx,dz):v.casa,v.cara),holgura=habla===v||v.destino?.04:.4;
   v.gira=Math.abs(falta)>holgura||v.gira&&Math.abs(falta)>.04;
   const quiere=v.gira?clamp(falta*5,-3.4,3.4):0;v.giro+=clamp(quiere-v.giro,-14*dt,14*dt);v.cara+=Math.abs(v.giro*dt)>Math.abs(falta)&&v.giro*falta>0?falta:v.giro*dt;
   v.pendiente+=dt;if(!v.sitio.visible)continue;
   detalle(v,habla===v);if(v.lejos>32&&v.pendiente<.075||v.lejos>16&&v.pendiente<.03)continue;   // de lejos no hace falta moverlo en cada cuadro
   anima(v,Math.min(v.pendiente,.1));v.pendiente=0
  }
 }
 for(const v of lista){v.lejos=Math.hypot(pos.x-v.x,pos.z-v.z);if(sale(v.d)){v.talla=1;if(v.ficha&&v.lejos<CREA)crea(v)}}   // los de cerca, durante la carga
 return {lista,actualiza,guia,salta,pisable,luchador:(x,id,forma)=>aligeraActor(x,id+'/'+forma,PELEA_),crea:v=>{if(!v.actor)crea(v)},coloca,busca:nombre=>lista.find(v=>v.nombre===nombre)}
})();
