// Lo que hace el jugador (InputController): teclado y ratón, o los botones del móvil, convertidos en las mismas órdenes que usa la IA.
// Aquí también se decide a quién se apunta (TargetingSystem): al que esté más cerca del centro de la pantalla, sea de verdad o una imagen.
const MANDOS_PELEA=(()=>{
 const V=COMBATE.V,T=new Set(),MOV=['KeyQ','KeyE','KeyR','KeyF'];let raton=false,tPega=9,quieto=0,cubre=false,ultimo=-1,dedo=new Set(),elegido=null,tFijo=0,sigue=true;
 const suelta=()=>{T.clear();raton=cubre=false;ultimo=-1;dedo.clear()};
 const vivo=()=>PELEA.activa&&!paused&&!PELEA.b.quieta&&PELEA.yo&&PELEA.b.fase==='lucha',orden=()=>PELEA.yo.orden;
 function pulsa(q){   // q: 0-3 movimientos · ligero · fuerte · salta · esquiva · concentra · cambia · camara
  if(!vivo())return;const l=PELEA.yo,o=orden(),lucha=l.accion?.chorro?.lucha;unlock();
  if(typeof q==='number'){const id=l.movs[q];if(id&&!lucha){o.mov=id;ultimo=q}}
  else if(q==='ligero'){tPega=0;if(!lucha)o.mov='ligero'}else if(q==='fuerte')o.mov='fuerte';else if(q==='salta')o.salta=true;
  else if(q==='esquiva')o.esquiva=true;else if(q==='concentra'){if(!o.concentra&&l.rec.concentracion<COMBATE.REGLAS.recursos.concentracion.minimo)PELEA.di('concentracion');else o.concentra=!o.concentra}
  else if(q==='cambia')cambia();else if(q==='camara'){sigue=!sigue;PELEA.di(sigue?'camaraSi':'camaraNo')}
 }
 function cubrirse(si){cubre=si;const a=PELEA.yo?.accion;if(si&&vivo()&&a&&a.fase<2)orden().cancela=true}   // cubrirse mientras se prepara algo es una finta
 const TECLA={Space:'salta',ShiftLeft:'esquiva',ShiftRight:'esquiva',KeyC:'concentra',Tab:'cambia',KeyV:'camara',KeyG:'fuerte'};
 function tecla(e){
  if(!PELEA.activa||paused||e.ctrlKey||e.metaKey)return false;if(e.code==='Escape'||/^F\d/.test(e.code)||e.code==='KeyP'||e.code==='KeyM')return false;
  if(PANTALLA_PELEA.leyendo){if(['Enter','Space','NumpadEnter'].includes(e.code)&&!e.repeat)PANTALLA_PELEA.cierra();return true}if(PELEA.b.fase==='fin'||PELEA.panel?.())return false;if(PELEA.tecla?.(e))return true;if(e.repeat)return true;T.add(e.code);const m=MOV.indexOf(e.code);if(m>=0)pulsa(m);else if(TECLA[e.code])pulsa(TECLA[e.code]);return true
 }
 addEventListener('keyup',e=>T.delete(e.code),true);addEventListener('blur',suelta);
 function boton(e){if(!PELEA.activa)return false;if(PANTALLA_PELEA.leyendo)return true;if(paused||PELEA.b.fase==='fin'||PELEA.panel?.())return true;unlock();lockMouse();if(e.button===0){raton=true;pulsa('ligero')}else if(e.button===2)cubrirse(true);else if(e.button===1)pulsa('fuerte');return true}
 addEventListener('mouseup',e=>{if(e.button===0)raton=false;if(e.button===2)cubrirse(false)},true);
 // ---- apuntar ----
 const candidatos=()=>{const b=PELEA.b,yo=PELEA.yo,q=[];for(const l of b.luchadores)if(!l.ko&&l.equipo!==yo.equipo)q.push({id:l.id,l,p:l.p,h:l.pecho,v:l.v});for(const s of b.ilusiones)if(!s.fin&&s.de.equipo!==yo.equipo)q.push({id:'i'+s.id,l:s.de,s,p:s.p,h:s.de.pecho,v:s.de.v});return q};
 function angulo(q,r){const x=q.p.x-r.o.x,y=q.p.y+q.h-r.o.y,z=q.p.z-r.o.z,d=Math.hypot(x,y,z)||1;return Math.acos(clamp((x*r.d.x+y*r.d.y+z*r.d.z)/d,-1,1))}
 function cambia(){const q=candidatos();if(q.length<2)return;q.sort((a,b)=>Math.atan2(a.p.x-PELEA.yo.p.x,a.p.z-PELEA.yo.p.z)-Math.atan2(b.p.x-PELEA.yo.p.x,b.p.z-PELEA.yo.p.z));elegido=q[(q.findIndex(x=>x.id===elegido)+1)%q.length].id;tFijo=4}
 function apunta(dt){
  const yo=PELEA.yo,r=CAMARA_PELEA.rayo(),c=candidatos();tFijo=Math.max(0,tFijo-dt);let mejor=null,n=9;
  for(const q of c){const a=angulo(q,r)-(q.id===elegido?(tFijo?9:.12):0);if(a<n){n=a;mejor=q}}
  if(mejor)elegido=mejor.id;PELEA.objetivo=mejor;PELEA.mira=mejor?V.de(mejor.p.x,mejor.p.y+mejor.h,mejor.p.z):null;yo.ve=PELEA.mira;const real=mejor?angulo(mejor,r):9,a=yo.accion,m=a?.mov;
  if(mejor&&real<(mobile?.9:.62)){   // apunta al pecho, un poco por delante de donde va
   const d=V.dist(yo.p,mejor.p),k=m?.forma==='proyectil'&&!m.guia?Math.min(.5,d/m.velocidad)*.55:0;return V.de(mejor.p.x+mejor.v.x*k,mejor.p.y+mejor.h,mejor.p.z+mejor.v.z*k)
  }
  const L=V.dist(r.o,V.de(yo.p.x,yo.p.y+yo.pecho,yo.p.z));return V.suma(r.o,r.d,L+14)
 }
 // El rival se ha llenado de copias: la mira se va a cualquiera, para no decir cuál es la buena
 function despista(){const q=candidatos();if(q.length>1){elegido=q[Math.floor(Math.random()*q.length)].id;tFijo=.8}}
 // Cada cuadro
 function lee(dt){
  const l=PELEA.yo;if(!l||l.control!=='jugador')return;const o=l.orden,k=c=>T.has(c)?1:0;
  let x=k('KeyD')+k('ArrowRight')-k('KeyA')-k('ArrowLeft'),z=k('KeyW')+k('ArrowUp')-k('KeyS')-k('ArrowDown');if(mobile||stick.x||stick.z){x+=stick.x;z+=stick.z}
  const m=Math.hypot(x,z);if(m>1){x/=m;z/=m}const s=Math.sin(camYaw),c=Math.cos(camYaw);o.mx=-s*z+c*x;o.mz=-c*z-s*x;
  if(PELEA.b.fase!=='lucha'){Object.assign(o,{mx:0,mz:0,corre:false,guardia:false,manten:false,respira:false,concentra:false});return}
  const a=l.accion,lucha=a?.chorro?.lucha,b=n=>dedo.has(n),tm=ultimo>=0&&(T.has(MOV[ultimo])||b(ultimo));
  const r=PELEA.rival,lejos=r?V.plano(l.p,r.p):9;
  // en el móvil corre solo cuando la palanca va a tope y el rival está lejos
  o.corre=!!(k('ShiftLeft')||k('ShiftRight')||b('esquiva')||mobile&&m>.92&&lejos>4.5&&l.rec.aguante>35);o.sube=!!(k('Space')||b('salta'));o.baja=!!(k('KeyZ')||k('ControlLeft'));
  o.guardia=cubre||b('guardia')||!!k('KeyB');o.manten=tm||!!lucha&&(tm||raton||b('ligero'));o.forzar=!!lucha&&(raton||b('ligero'));
  // si se queda quieto y a salvo, recupera el aliento él solo
  quieto=m<.1&&!a&&!raton&&!dedo.size&&!o.guardia&&!l.cola&&l.sinGolpe>1?quieto+dt:0;o.respira=!!k('KeyX')||quieto>.7&&lejos>3.2&&!(r?.accion?.fase<2)&&(l.rec.energia<l.max.energia*.85||l.rec.aguante<l.max.aguante*.6);
  // un toque: golpe rápido. Dejar pulsado: el rápido y, enseguida, el fuerte
  if((raton||b('ligero'))&&!lucha){const antes=tPega;tPega+=dt;if(antes<.24&&tPega>=.24&&!o.mov)o.mov='fuerte'}
  o.apunta=apunta(dt);if(a&&!tm)ultimo=a.mov.id===l.movs[ultimo]?ultimo:-1
 }
 const otra=mundo.tecla;mundo.tecla=e=>tecla(e)||!!otra?.(e);mundo.boton=boton;
 return {lee,pulsa,suelta,despista,cubrirse,dedo(q,si){if(si){dedo.add(q);if(q==='guardia')cubrirse(true);else if(q!=='respira')pulsa(q)}else{dedo.delete(q);if(q==='guardia')cubre=false}},get sigue(){return sigue},set sigue(v){sigue=v},MOV}
})();
