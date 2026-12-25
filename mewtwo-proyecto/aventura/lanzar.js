// Lanzar piedras apuntando con la mira. Se cogen de un «monton» del guion; con una en la mano, la cámara se pone al hombro, sale la mira y unos puntos
// enseñan por dónde irá. Se lanza con el clic, con la tecla de hablar o con el mismo botón que en el móvil sirve para hablar: no hay botones nuevos.
//   LANZA.coge() · LANZA.suelta() · LANZA.blancos: lista de {x,y,z,r,da()} en metros del mapa (enigmas.js apunta ahí los suyos)
const LANZA=(()=>{
 const VEL=15.5,G=9.8,LEJOS=17,PUNTOS=mobile?11:16,blancos=[],vuelan=[];let k=0,meta=null,desde=null,descansa=0,cogida=0;
 const geo=new T.IcosahedronGeometry(.06,1),mat=new T.MeshLambertMaterial({color:0x9a978c,flatShading:true}),mano=new T.Mesh(geo,mat);mano.visible=false;mano.castShadow=true;bosque.grupo.add(mano);
 const puntos=new T.InstancedMesh(new T.SphereGeometry(.028,6,5),basic(0xfff1c4,{transparent:true,opacity:.85,depthWrite:false}),PUNTOS),M=new T.Matrix4(),de=vec(),a=vec(),v0=vec(),mira=vec(),ojo=vec(),p=vec();puntos.frustumCulled=false;puntos.visible=false;puntos.renderOrder=8;bosque.grupo.add(puntos);
 document.head.insertAdjacentHTML('beforeend',`<style>#punteria{position:absolute;left:50%;top:50%;width:46px;height:46px;transform:translate(-50%,-50%) scale(1.5);opacity:0;pointer-events:none;color:var(--crema);transition:opacity .18s,transform .22s,color .12s;filter:drop-shadow(0 0 2px #0b1226)}#punteria.ve{opacity:.95;transform:translate(-50%,-50%)}#punteria.da{color:var(--oro);transform:translate(-50%,-50%) scale(.8) rotate(45deg)}:is(.hablando,.cine,.pelea) #punteria{display:none}</style>`);
 $('hud').insertAdjacentHTML('beforeend','<svg id="punteria" viewBox="0 0 46 46" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M23 3V12M23 34V43M3 23H12M34 23H43"/><circle cx="23" cy="23" r="2.2" fill="currentColor" stroke="none"/></svg>');const cruz=$('punteria');
 const lleva={d:{accion:'Lanzar'},nombre:'',icono:'golpear',usa:()=>lanza()};
 function coge(){
  if(mundo.lleva===lleva||action||!desde&&pos.y>floorY()+.1)return false;mundo.lleva=lleva;desde={x:pos.x,z:pos.z};cogida=simTime;hiss(.07,1900,700,.07);tone(210,160,.06,.03,'triangle');mano.visible=true;cruz.classList.add('ve');dist=Math.min(dist,3.6);
  if(!partida.recuerda('sabe-lanzar'))say(mobile?'Mueve la cámara para apuntar':'Apunta con el ratón y haz clic',2.6);return true
 }
 function suelta(){if(mundo.lleva!==lleva)return;mundo.lleva=null;desde=meta=null;mano.visible=puntos.visible=false;cruz.classList.remove('ve','da');mundo.mira=null}
 // Dónde está la mano, en metros del mapa
 const puño=o=>{const f=fichaJugador(),s=Math.sin(face),c=Math.cos(face);return o.set(pos.x+s*f.cuerpo.radio*.9-c*f.altura*.22,bosque.base+pos.y+f.altura*.72,pos.z+c*f.cuerpo.radio*.9+s*f.altura*.22)};
 // Qué hay justo en la mira: un blanco cercano al centro (ayuda un poco) o el primer sitio que toca
 function apunta(){
  cam.getWorldDirection(mira);ojo.copy(cam.position);ojo.y+=bosque.base;const ayuda=mobile?.085:.05;let q=null,n=ayuda;
  for(const b of blancos){if(b.vale&&!b.vale())continue;p.set(b.x-ojo.x,b.y-ojo.y,b.z-ojo.z);const L=p.length();if(L>34)continue;const g=Math.acos(clamp(p.dot(mira)/L,-1,1));if(g<Math.max(n,b.r/L)){n=g;q=b}}
  if(q){a.set(q.x,q.y,q.z);return q}
  for(let t=1;t<30;t+=.35){a.copy(ojo).addScaledVector(mira,t);if(a.y<terreno.altura(a.x,a.z))break}return null
 }
 // Velocidad para llegar a «a» desde «de» por el camino más bajo; si no llega, a 45 grados
 function tira(){
  const dx=a.x-de.x,dz=a.z-de.z,h=Math.max(.01,Math.hypot(dx,dz)),y=a.y-de.y,V=VEL*VEL,r=V*V-G*(G*h*h+2*y*V),g=r>0?Math.atan((V-Math.sqrt(r))/(G*h)):PI/4;return v0.set(dx/h*Math.cos(g)*VEL,Math.sin(g)*VEL,dz/h*Math.cos(g)*VEL)
 }
 function lanza(){
  if(mundo.lleva!==lleva||paused||descansa>0||simTime-cogida<.35)return false;puño(de);apunta();tira();const m=new T.Mesh(geo,mat);m.castShadow=true;m.position.copy(de);bosque.grupo.add(m);vuelan.push({m,v:v0.clone(),t:0,bota:0});
  face=Math.atan2(v0.x,v0.z);suelta();descansa=.35;partida.anota('sabe-lanzar',true);attack(0);hiss(.16,900,2300,.1);return true
 }
 function vuela(dt){
  for(let i=vuelan.length-1;i>=0;i--){
   const q=vuelan[i],o=q.m.position,n=Math.max(1,Math.ceil(dt*150)),e=dt/n;q.t+=dt;
   for(let j=0;j<n;j++){
    q.v.y-=G*e;o.addScaledVector(q.v,e);
    if(!q.dio)for(const b of blancos)if((!b.vale||b.vale())&&Math.hypot(b.x-o.x,b.y-o.y,b.z-o.z)<b.r+.1){q.dio=true;q.v.multiplyScalar(-.25);q.v.y=1.4;b.da();break}
    const y=terreno.altura(o.x,o.z)+.05,s=terreno.nivel(o.x,o.z);
    if(s>y&&o.y<s&&!q.moja){q.moja=true;agua.golpe(o.x,o.z,.16,1.3);agua.salpica(o.x,o.z,.05,6,1.2,0,0,.7);hiss(.16,1200,380,.12);q.v.multiplyScalar(.2)}
    if(o.y<y){o.y=y;if(q.v.y<-1)toc(o,-q.v.y);q.v.y=Math.abs(q.v.y)*.34;q.v.x*=.62;q.v.z*=.62;if(q.v.y<.35)q.v.set(0,0,0)}
    else for(const c of terreno.cerca(o.x,o.z)){if(c.gente||c.r<=0)continue;const w=terreno.contacto(c,o.x,o.z),alto=w.alto??c.tope;if(w.d<c.r+.05&&!(alto!==undefined&&o.y>alto-.2)&&!(c.bajo>o.y)){o.x+=w.nx*(c.r+.05-w.d);o.z+=w.nz*(c.r+.05-w.d);const d=q.v.x*w.nx+q.v.z*w.nz;if(d<0){q.v.x-=w.nx*d*1.4;q.v.z-=w.nz*d*1.4;toc(o,-d)}}}
   }
   q.m.rotation.x+=q.v.length()*dt*3;q.m.rotation.z+=q.v.length()*dt*1.7;if(q.t>5){q.m.scale.setScalar(Math.max(.001,1-(q.t-5)*2));if(q.t>5.5){bosque.grupo.remove(q.m);vuelan.splice(i,1)}}
  }
 }
 const toc=(o,f)=>{const c=clamp(f/8,.1,1)*Math.exp(-Math.hypot(o.x-pos.x,o.z-pos.z)*.06);hiss(.05,2100,600,.14*c);tone(420,250,.05,.05*c,'triangle')};
 const otro=mundo.encuadre;mundo.encuadre=v=>{const e=otro(v);if(k<.004)return e;const s=k*k*(3-2*k),t=e.tamaño;return {...e,tamaño:t*(1-.16*s),radio:e.radio*(1-.2*s),mira:e.mira+.16*s*t,miraVertical:e.miraVertical+.16*s*t,hombro:[.62*s*t,0],hombroVertical:[.34*s*t,0]}};
 const boton=mundo.boton;mundo.boton=e=>{if(mundo.lleva===lleva&&!paused&&!e.button&&partida.activa&&!dialogo.con&&!mundo.cine){unlock();lockMouse();lanza();return true}return boton?.(e)};
 const dibuja=santuario.actualiza;santuario.actualiza=dt=>{
  dibuja(dt);if(paused)return;descansa=Math.max(0,descansa-dt);k=clamp(k+(mundo.lleva===lleva?dt:-dt)*3.4);if(vuelan.length)vuela(dt);if(mundo.lleva!==lleva)return;
  if(mundo.cine||mundo.simula||dialogo.con||!partida.activa||mundo.nado>.4||levitate||Math.hypot(pos.x-desde.x,pos.z-desde.z)>LEJOS){suelta();return}
  const b=apunta();if(b!==meta){meta=b;cruz.classList.toggle('da',!!b);if(b)tone(760,980,.05,.018)}
  mundo.mira=Math.atan2(a.x-pos.x,a.z-pos.z);puño(de);mano.position.copy(de);mano.scale.setScalar(1);tira();
  // Los puntos: el camino hasta donde toca
  const h=Math.hypot(a.x-de.x,a.z-de.z),T_=Math.min(1.6,h/Math.max(.1,Math.hypot(v0.x,v0.z)));puntos.visible=true;for(let i=0;i<PUNTOS;i++){const t=T_*(i+1)/(PUNTOS+.6);p.set(de.x+v0.x*t,de.y+v0.y*t-.5*G*t*t,de.z+v0.z*t);const s=(b?1.25:.9)*(1-.45*i/PUNTOS)*(1+t*.5);M.makeScale(s,s,s).setPosition(p);puntos.setMatrixAt(i,M)}puntos.instanceMatrix.needsUpdate=true
 };
 for(const v of gente.lista)if(v.d.aspecto==='monton'){v.usa=()=>{lockMouse?.();coge()};v.usable=()=>mundo.lleva!==lleva;v.icono='poder'}
 return {coge,suelta,lanza,blancos,apunta,vuelan,puño,get lleva(){return mundo.lleva===lleva},get meta(){return meta}}
})();
