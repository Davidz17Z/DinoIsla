// Quien viaja con el protagonista. Lo pone el guion: «[acompaña Ralts]» y «[se queda Ralts]»; se guarda con la partida (nota «acompana»).
// Va por donde ha pasado el jugador, así que nunca se mete en una pared. Si el jugador nada, vuela, trepa o se aleja demasiado, aparece a su lado en un destello.
// Aquí están también las ZONAS del guion: al entrar en una, se oye su comentario sin parar el juego.
//   COMPAÑIA.pon('Ralts') · COMPAÑIA.pon(null) · COMPAÑIA.quien · COMPAÑIA.acerca() · COMPAÑIA.comenta('escena')
const COMPAÑIA=(()=>{
 const NOTA='acompana',CERCA=1.35,LEJOS=15,rastro=[];let v=null,corta=false,idea=0,lado=1,quieto=0,antes='',mudo=0;
 const persona=()=>{const n=partida.recuerda(NOTA);return n?gente.busca(n)||null:null};
 const suelo=(x,z)=>terreno.suelo(x,z,bosque.base+pos.y+.3,false);
 const cabe=(x,z)=>terreno.hondo(x,z)<-.03&&!terreno.limite({x,z})&&Math.abs(suelo(x,z)-bosque.base-floorY())<.55&&terreno.cerca(x,z).every(s=>s===v.choca||s.r<=0||terreno.contacto(s,x,z).d>=s.r+v.radio+.08||suelo(x,z)>terreno.altura(x,z)+.05);
 // Un hueco al lado del jugador: primero detrás, que es donde no estorba ni se le ve llegar
 function hueco(){
  for(const d of [1.2,.9,1.6,2.1])for(const a of [2.5,-2.5,PI,1.9,-1.9,1.3,-1.3,.7,-.7,0]){const g=face+a,x=pos.x+Math.sin(g)*d,z=pos.z+Math.cos(g)*d;if(cabe(x,z))return {x,z}}
  return null
 }
 function destello(x,y,z){
  const o=pinta(toma('humo',()=>new T.Sprite(new T.SpriteMaterial({map:glowTex,transparent:true,depthWrite:false}))),0xffc4e6,0);o.position.set(x,y,z);scene.add(o);const alto=v.alto;fade(o,.42,u=>{o.scale.setScalar(alto*(.7+2.6*u));o.material.opacity=.85*(1-u)**2});
 }
 // Aparece junto al jugador. calla: sin destello (al cargar la partida)
 function acerca(calla=false){
  if(!v)return false;const h=hueco();if(!h)return false;
  if(!calla&&v.puesto){destello(v.x,v.y-bosque.base+v.alto*.5,v.z);tone(880,1320,.16,.022)}
  Object.assign(v,{x:h.x,z:h.z,va:0,alza:0,vy:0,brinca:null,salta:false});v.y=suelo(h.x,h.z);v.cara=v.casa=Math.atan2(pos.x-v.x,pos.z-v.z);gente.coloca(v);rastro.length=0;corta=false;
  if(!calla)destello(v.x,v.y-bosque.base+v.alto*.5,v.z);return true
 }
 const pisa=()=>pos.y<floorY()+.06&&!levitate&&mundo.nado<.3&&terreno.hondo(pos.x,pos.z)<.12;
 function apunta(){
  if(!pisa()){if(pos.y>floorY()+1.1||mundo.nado>.5||levitate)corta=true;return}
  const u=rastro.at(-1);if(u&&Math.hypot(u.x-pos.x,u.z-pos.z)<.3)return;
  if(u&&Math.hypot(u.x-pos.x,u.z-pos.z)>2.6)corta=true;   // ha saltado un trecho: por ahí no puede seguirle
  rastro.push({x:pos.x,z:pos.z});if(rastro.length>90)rastro.shift()
 }
 function mueve(v,dt){
  const d=Math.hypot(pos.x-v.x,pos.z-v.z);
  if(dialogo.con){gente.guia(v,{mira:dialogo.con===v||dialogo.ve===v?pos:dialogo.con},dt);return}
  if((corta&&pisa()&&d>1.5||d>LEJOS&&pisa())&&acerca())return;
  if(corta&&!pisa()){gente.guia(v,{mira:pos},dt);return}   // espera a que vuelva a pisar tierra
  if(d<1.6&&pisa())corta=false;
  // Se quita de en medio si el jugador se le echa encima
  const corre=Math.hypot(vel.x,vel.z);if(d<.55&&corre>.3){const px=-vel.z/corre,pz=vel.x/corre;lado=(v.x-pos.x)*px+(v.z-pos.z)*pz<0?-1:1;const x=v.x+px*lado*.5,z=v.z+pz*lado*.5;if(cabe(x,z)){gente.guia(v,{x,z,vel:1.8,mira:pos},dt);return}}
  if(d>CERCA+(v.va>.2?0:.7)&&rastro.length){
   // El punto del rastro que toca: el más adelantado de los que tiene al alcance
   let k=0,m=1e9;for(let i=0;i<rastro.length;i++){const q=Math.hypot(rastro[i].x-v.x,rastro[i].z-v.z);if(q<=m+.05){m=q;k=i}}
   const q=rastro[Math.min(k+2,rastro.length-1)];quieto=0;gente.guia(v,{x:q.x,z:q.z,vel:clamp(corre*1.02+(d-CERCA)*.9,1,Math.max(3,corre*1.35)),gira:9,frena:.12},dt);return
  }
  // Parado: mira al jugador y, de vez en cuando, a lo que hay alrededor
  quieto+=dt;if((idea-=dt)<0){idea=2.5+4*Math.random();lado=Math.random()*TAU}
  gente.guia(v,{mira:quieto>4&&idea>2?{x:v.x+Math.sin(lado),z:v.z+Math.cos(lado)}:pos,gira:4},dt)
 }
 function suelta(){if(!v)return;if(v.mando===mueve)v.mando=null;v.compaña=v.forzado=false;Object.assign(v,{x0:v.x,z0:v.z,destino:null,quieto:2,casa:v.cara});gente.coloca(v);v=null;rastro.length=0}
 function pon(n){partida.anota(NOTA,n||undefined);revisa()}
 function revisa(){
  const q=persona();if(q===v)return;suelta();if(!q)return;v=q;v.compaña=v.forzado=true;rastro.length=0;corta=false;gente.crea(v);
  if(Math.hypot(pos.x-v.x,pos.z-v.z)>6)acerca(true)
 }
 // ---- comentarios: se oyen y se leen sin parar el juego ----
 document.head.insertAdjacentHTML('beforeend',`<style>#comenta{position:absolute;left:50%;bottom:max(17vh,calc(env(safe-area-inset-bottom) + 74px));transform:translateX(-50%);width:min(760px,56vw);margin:0;text-align:center;pointer-events:none;color:var(--crema);font:500 calc(clamp(18px,3.3vh,25px)*var(--k))/1.25 var(--relato);text-shadow:0 0 2px #0b1226,0 2px 12px #0b1226,0 0 26px #0b1226cc;text-wrap:balance;opacity:0;transition:opacity .25s}#comenta.ve{opacity:1}#hud:has(#hablar:not([hidden])) #comenta{bottom:max(21vh,calc(env(safe-area-inset-bottom) + 118px))}#comenta b{display:block;color:var(--oro);font:400 .86em/1.2 var(--titulo)}#comenta.narra{font-style:italic}:is(.hablando,.pelea,.cine) #comenta{visibility:hidden}@media(orientation:portrait){#comenta{width:88vw;bottom:44vh}}</style>`);
 $('hud').insertAdjacentHTML('beforeend','<p id="comenta" aria-live="polite"></p>');const caja=$('comenta');let cola=[],queda=0;
 function comenta(escena){
  for(const p of GUION.escenas[escena]?.pasos||[]){
   if(p.t==='dice'||p.t==='narra')cola.push(p);else if(p.t==='ir'){if(cumple(p.si)){if(p.a!=='fin')comenta(p.a);return}}
   else if(p.t==='recuerda')partida.anota(p.clave,p.valor);else if(p.t==='meta')SABER.meta(p.texto,p.sitio);else if(p.t==='suma')partida.anota(p.clave,(Number(partida.recuerda(p.clave))||0)+p.valor);
   else if(p.t==='gesto')gente.busca(p.quien)?.actor?.gesto?.(p.cual)
  }
 }
 function cuenta(dt){
  if(queda>0){queda-=dt;if(v)v.voz=queda>mudo?.25+.25*Math.sin(simTime*21)*Math.sin(simTime*8.3):0;if(queda<=0){caja.classList.remove('ve');if(v)v.voz=0;queda=cola.length?-.3:0}return}
  if(queda<0){queda=Math.min(0,queda+dt);return}
  const p=cola.shift();if(!p)return;const b=document.createElement('b');b.textContent=p.quien||'';caja.replaceChildren(...(p.quien?[b]:[]),p.texto);caja.className='ve'+(p.quien?'':' narra');queda=1.7+p.texto.length*.055;mudo=queda-p.texto.length*.04;
  const q=p.quien&&gente.busca(p.quien);if(q?.actor?.habla)q.actor.playVoice('habla',.4);SABER.voces.push([p.quien||'',p.texto])
 }
 let reloj=0;
 function zonas(){
  if(MAPA.id!=='bosque-inicial')return;
  for(const z of GUION.zonas){if(partida.recuerda('zona-'+z.id)||!cumple(z.aparece)||z.id.startsWith('prueba-')&&!prota.prueba||Math.hypot(z.x-pos.x,z.z-pos.z)>z.radio)continue;partida.anota('zona-'+z.id,true);comenta(z.comenta);return}
 }
 const libre=()=>partida.activa&&!paused&&!mundo.cine&&!mundo.simula&&!dialogo.con;
 const dibuja=santuario.actualiza;santuario.actualiza=dt=>{
  if(partida.activa){const id=partida.foto().id;if(id!==antes){antes=id;suelta();cola=[];queda=0;caja.classList.remove('ve')}}
  if(partida.activa&&!mundo.cine&&!mundo.simula)revisa();
  if(v)v.mando=v.enEscena||v.publico||mundo.cine&&v.mando&&v.mando!==mueve?v.mando:mueve;
  if(v&&libre()){apunta();if(pisa()&&Math.hypot(pos.x-v.x,pos.z-v.z)>LEJOS*1.6)acerca()}   // muy lejos ya no se mueven los de la lista (gente.js): se le trae desde aquí
  dibuja(dt);if(!libre())return;cuenta(dt);if((reloj-=dt)<0){reloj=.3;if(!cola.length&&queda<=0)zonas()}
 };
 return {pon,acerca,comenta,calla(){cola.length=0;queda=0;caja.classList.remove('ve');if(v)v.voz=0},get quien(){return v},get hablando(){return queda>0||cola.length>0}}
})();
