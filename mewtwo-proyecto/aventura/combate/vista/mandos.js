// Lo que hace el jugador (InputController): las acciones de controles/entradas.js, vengan de teclas, ratón, mando o dedos, convertidas en las mismas
// órdenes que usa la IA. Cada cosa que está pulsada se apunta con su origen («KeyW», «dedo3», «mando7»): soltar una no suelta las demás.
// Aquí también están Poder y Defensa, y se decide a quién se apunta (TargetingSystem).
const MANDOS_PELEA=(()=>{
 const V=COMBATE.V,{cfg}=ENTRADAS,P=new Map(),ACC=['mov0','mov1','mov2','mov3'];
 let tPega=9,quieto=0,cubre=false,ultimo=-1,elegido=null,tFijo=0,fijo=false,rueda=null,menu=null,reposo=1.6,trabado=new Set(),marca=null,retardo=0,rumboYaw=null,rumboA=0,cruzaba=false;
 const b=id=>{for(const v of P.values())if(v===id)return true;return trabado.has(id)};
 const suelta=()=>{P.clear();trabado.clear();cubre=false;ultimo=-1;rueda=menu=null};
 const vivo=()=>PELEA.activa&&!paused&&!PELEA.b.quieta&&PELEA.yo&&PELEA.b.fase==='lucha',orden=()=>PELEA.yo.orden;
 // Una acción suelta: 0-3 movimientos · ligero · fuerte · salta · esquiva · concentra · otro · fijar · centra
 function pulsa(q){
  if(!vivo())return;const l=PELEA.yo,o=orden(),lucha=l.accion?.chorro?.lucha;unlock();marca??=performance.now();
  if(typeof q==='number'){const id=l.movs[q];if(id&&!lucha){o.mov=id;ultimo=q}}
  else if(q==='ligero'){tPega=0;if(!lucha)o.mov='ligero'}else if(q==='fuerte')o.mov='fuerte';else if(q==='salta')o.salta=true;
  else if(q==='esquiva')o.esquiva=true;else if(q==='concentra'){if(!l.movs.length)return;if(!o.concentra&&l.rec.concentracion<COMBATE.REGLAS.recursos.concentracion.minimo)PELEA.di('concentracion');else o.concentra=!o.concentra}
  else if(q==='otro')cambia();else if(q==='fijar')fija();else if(q==='centra')centra()
 }
 function cubrirse(si){cubre=si;const a=PELEA.yo?.accion;if(si&&vivo()&&a&&a.fase<2)orden().cancela=true}   // cubrirse mientras se prepara algo es una finta
 // Todo lo que se pulsa y se suelta pasa por aquí. «fuente» dice quién lo tiene pulsado
 function accion(id,si,fuente){
  if(!si){P.delete(fuente);if(id==='poder')cierraRueda();if(id==='guardia'&&!b('guardia'))cubre=false;return}
  if(!PELEA.activa)return;const m=ACC.indexOf(id);
  if(cfg.alterna&&(id==='guardia'||m>=0)){   // sin tener que mantener: un toque lo pone y otro lo quita
   if(trabado.has(id)){trabado.delete(id);if(id==='guardia')cubre=false;return}for(const x of [...trabado])if(ACC.includes(x)||x==='guardia')trabado.delete(x);trabado.add(id)
  }else P.set(fuente,id);
  if(id==='guardia')cubrirse(true);else if(id==='poder')abreRueda();else pulsa(m>=0?m:id)
 }
 // ---- Poder: un solo botón para los cuatro ataques ----
 // Con los dedos (menu): un toque cambia los botones por los cuatro ataques, y al soltar el elegido vuelven los de siempre.
 // Con mando o teclado (rueda): se mantiene y se empuja hacia un lado (arriba 1, derecha 2, abajo 3, izquierda 4); sin soltar, se carga o sigue.
 // Mientras se elige, todo va más despacio un momento; ese rato se gasta, y vuelve poco a poco.
 const abreMenu=(si=!menu)=>{menu=si&&vivo()&&PELEA.yo.movs.length?{t:0}:null};
 function abreRueda(){if(vivo()&&PELEA.yo.movs.length)rueda={t:0,i:-1,ya:false,x:0,y:0}}
 function dirige(x,y){   // x a la derecha, y hacia arriba, de 0 a 1
  if(!rueda||rueda.ya)return;rueda.x=x;rueda.y=y;if(Math.hypot(x,y)<.3)return;elige(Math.abs(y)>=Math.abs(x)?y>0?0:2:x>0?1:3)
 }
 function elige(i){if(!rueda||!PELEA.yo.movs[i])return;rueda.ya=true;rueda.i=i;pulsa(i);if(!cfg.alterna)P.set('rueda',ACC[i]);else trabado.add(ACC[i])}
 function cierraRueda(){rueda=null;P.delete('rueda')}
 // ---- Defensa (móvil): mantener bloquea, un toque esquiva, y deslizar esquiva hacia ese lado ----
 const mundoDe=(x,y,g=camYaw)=>{const s=Math.sin(g),c=Math.cos(g);return {x:-s*y+c*x,z:-c*y-s*x}};
 function esquivaHacia(x,y,fuente){if(!vivo())return;P.delete(fuente);if(!b('guardia'))cubre=false;const m=Math.hypot(x,y)||1;pulsa('esquiva');orden().hacia=mundoDe(x/m,y/m)}
 function toqueDefensa(){if(vivo()&&!(PELEA.yo.contra>.3))pulsa('esquiva')}   // tras un bloqueo perfecto no se tira el contraataque
 function tecla(e){
  if(!PELEA.activa||paused||e.metaKey)return false;const id=ENTRADAS.busca(e.code,'p');if(!id&&e.ctrlKey)return false;if(e.code==='Escape'||/^F\d/.test(e.code)||!id&&(e.code==='KeyP'||e.code==='KeyM'))return false;
  if(PANTALLA_PELEA.leyendo){if(['Enter','Space','NumpadEnter'].includes(e.code)&&!e.repeat)PANTALLA_PELEA.cierra();return true}if(PELEA.b.fase==='fin'||PELEA.panel?.())return false;if(PELEA.tecla?.(e))return true;if(e.repeat)return true;if(id)accion(id,true,e.code);return true
 }
 const fuera=c=>{const id=P.get(c);if(id)accion(id,false,c)};
 addEventListener('keyup',e=>fuera(e.code),true);addEventListener('blur',suelta);
 function boton(e){if(!PELEA.activa)return false;if(PANTALLA_PELEA.leyendo)return true;if(paused||PELEA.b.fase==='fin'||PELEA.panel?.())return true;unlock();lockMouse();const id=ENTRADAS.busca('Mouse'+e.button,'p');if(id)accion(id,true,'Mouse'+e.button);return true}
 addEventListener('mouseup',e=>fuera('Mouse'+e.button),true);
 // La rueda del ratón cambia de objetivo cuando hay más de uno; si no, acerca o aleja la cámara, como siempre
 let tRueda=0;addEventListener('wheel',e=>{if(!vivo()||mundo.leyendo?.()||candidatos().length<2||e.target!==canvas)return;e.preventDefault();e.stopImmediatePropagation();const t=performance.now();if(Math.abs(e.deltaY)>3&&t-tRueda>160){tRueda=t;cambia(Math.sign(e.deltaY))}},{capture:true,passive:false});
 // Poder con el teclado: la rueda se dirige moviendo el ratón
 let rx=0,ry=0;addEventListener('pointermove',e=>{if(!rueda||rueda.ya||e.pointerType!=='mouse'){rx=ry=0;return}rx+=clamp(e.movementX||0,-60,60);ry+=clamp(e.movementY||0,-60,60);if(Math.hypot(rx,ry)>34){dirige(rx,-ry);rx=ry=0}e.stopImmediatePropagation()},true);
 // ---- apuntar ----
 const candidatos=()=>{const b=PELEA.b,yo=PELEA.yo,q=[];for(const l of b.luchadores)if(!l.ko&&l.equipo!==yo.equipo)q.push({id:l.id,l,p:l.p,h:l.pecho,v:l.v});for(const s of b.ilusiones)if(!s.fin&&s.de.equipo!==yo.equipo)q.push({id:'i'+s.id,l:s.de,s,p:s.p,h:s.de.pecho,v:s.v||s.de.v});return q};
 function angulo(q,r){const x=q.p.x-r.o.x,y=q.p.y+q.h-r.o.y,z=q.p.z-r.o.z,d=Math.hypot(x,y,z)||1;return Math.acos(clamp((x*r.d.x+y*r.d.y+z*r.d.z)/d,-1,1))}
 function cambia(paso=1){const q=candidatos();if(q.length<2)return;q.sort((a,b)=>Math.atan2(a.p.x-PELEA.yo.p.x,a.p.z-PELEA.yo.p.z)-Math.atan2(b.p.x-PELEA.yo.p.x,b.p.z-PELEA.yo.p.z));elegido=q[(q.findIndex(x=>x.id===elegido)+paso+q.length)%q.length].id;tFijo=4}
 // Fijar: el objetivo deja de depender de hacia dónde se mira, la cámara lo sigue y se anda de lado sin perderlo de vista
 function fija(id){const q=candidatos();if(!q.length)return;if(id!==undefined&&id!==elegido){elegido=id;fijo=true}else fijo=!fijo;tFijo=0;PELEA.di(fijo?'fijado':'libre');ENTRADAS.vibra(12,.3)}
 function centra(){const q=PELEA.objetivo||PELEA.rival;if(!q)return;const p=q.p;gira={h:Math.atan2(PELEA.yo.p.x-p.x,PELEA.yo.p.z-p.z),t:.32};lastManual=0}let gira=null;
 // Tocar la pantalla encima de alguien lo fija (o lo suelta). Devuelve si había alguien
 const Q=vec();function toca(x,y){if(!vivo())return false;let m=null,n=Math.min(innerWidth,innerHeight)*.17;for(const q of candidatos()){Q.set(q.p.x,q.p.y+q.h-bosque.base,q.p.z).project(cam);if(Q.z>1)continue;const d=Math.hypot((Q.x+1)/2*innerWidth-x,(1-Q.y)/2*innerHeight-y);if(d<n){n=d;m=q}}if(m)fija(m.id);return !!m}
 const eligiendo=()=>!!rueda&&!rueda.ya||!!menu&&!ACC.some(b);
 let tVe=0;const tapado=new Map();
 function apunta(dt){
  const yo=PELEA.yo,r=CAMARA_PELEA.rayo(),c=candidatos();tFijo=Math.max(0,tFijo-dt);let mejor=null,n=99;
  // de quien está detrás de algo se fía menos; se mira diez veces por segundo
  if(c.length>1&&(tVe-=dt)<=0){tVe=.1;const ojos=COMBATE.centro(yo);for(const q of c)tapado.set(q.id,!!PELEA.b.entorno.camino(ojos,V.de(q.p.x,q.p.y+q.h,q.p.z),.08))}
  for(const q of c){const mio=q.id===elegido,a=angulo(q,r)+.012*V.dist(yo.p,q.p)+(tapado.get(q.id)?.2:0)-(q.l.accion?.fase<2?.05:0)-(mio?fijo||tFijo?90:.12:0);if(a<n){n=a;mejor=q}}
  if(mejor)elegido=mejor.id;PELEA.objetivo=mejor;PELEA.mira=mejor?V.de(mejor.p.x,mejor.p.y+mejor.h,mejor.p.z):null;yo.ve=PELEA.mira;yo.mira=fijo?'fija':null;const real=mejor?angulo(mejor,r):9,a=yo.accion,m=a?.mov;
  if(mejor&&(fijo||real<(cfg.apunta?mobile||ENTRADAS.aparato==='mando'?.9:.62:.11))){   // apunta al pecho, un poco por delante de donde va
   const d=V.dist(yo.p,mejor.p),k=m?.forma==='proyectil'&&!m.guia?Math.min(.5,d/m.velocidad)*.55:0;return V.de(mejor.p.x+mejor.v.x*k,mejor.p.y+mejor.h,mejor.p.z+mejor.v.z*k)
  }
  const L=V.dist(r.o,V.de(yo.p.x,yo.p.y+yo.pecho,yo.p.z));return V.suma(r.o,r.d,L+14)
 }
 // El rival se ha llenado de copias: la mira se va a cualquiera, para no decir cuál es la buena
 function despista(){const q=candidatos();if(q.length>1){elegido=q[Math.floor(Math.random()*q.length)].id;tFijo=.8;fijo=false}}
 // Cada cuadro, justo antes de simular: así lo pulsado llega a este mismo cuadro
 function lee(dt){
  MANDO.pasa();if(gira){const q=gira.h-camYaw;camYaw+=Math.atan2(Math.sin(q),Math.cos(q))*(1-Math.exp(-dt*13));pitch+=(.1-pitch)*(1-Math.exp(-dt*9));if((gira.t-=dt)<=0)gira=null}const l=PELEA.yo;if(!l||l.control!=='jugador')return;const o=l.orden,k=id=>b(id)?1:0;
  let x=k('derecha')-k('izquierda')+stick.x,z=k('adelante')-k('atras')+stick.z;
  const m=Math.hypot(x,z);if(m>1){x/=m;z/=m}
  // Al cruzarse con el rival la cámara da media vuelta ella sola: mientras no se cambie la palanca, se sigue yendo hacia el mismo sitio del mapa
  {const g=Math.atan2(x,z);if(m<.2||!PELEA.sigue||performance.now()-lastManual<200)rumboYaw=null;else if(rumboYaw===null){if(CAMARA_PELEA.cruza&&!cruzaba){rumboYaw=camYaw;rumboA=g}}else if(Math.abs(Math.atan2(Math.sin(g-rumboA),Math.cos(g-rumboA)))>.42)rumboYaw=null;cruzaba=CAMARA_PELEA.cruza}   // solo lo que ya se estaba empujando al cruzarse: si se suelta y se vuelve a empujar, manda lo que se ve
  const w=mundoDe(x,z,rumboYaw??camYaw);o.mx=w.x;o.mz=w.z;l.sinAyuda=!cfg.acerca;
  if(PELEA.b.fase!=='lucha'){Object.assign(o,{mx:0,mz:0,corre:false,guardia:false,manten:false,respira:false,concentra:false});rueda=menu=null;return}
  if(rueda)rueda.t+=dt;if(menu&&!ACC.some(b)&&(menu.t+=dt)>6)menu=null;reposo=clamp(reposo+(eligiendo()?-dt:dt*.5),0,1.6);
  const a=l.accion,lucha=a?.chorro?.lucha,tm=ultimo>=0&&b(ACC[ultimo]),pega=b('ligero');
  const r=PELEA.rival,lejos=r?V.plano(l.p,r.p):9;
  // en el móvil corre solo cuando la palanca va a tope y el rival está lejos; llevando el dedo más allá del borde, siempre
  if(m<.2)trabado.delete('corre');o.corre=b('esquiva')||b('corre')||!!stick.corre||mobile&&m>.92&&lejos>4.5&&l.rec.aguante>35;o.sube=b('salta');o.baja=b('baja');
  o.guardia=cubre||b('guardia');o.manten=tm||!!lucha&&pega;o.forzar=!!lucha&&pega;
  // si se queda quieto y a salvo, recupera el aliento él solo
  quieto=m<.1&&!a&&!P.size&&!o.guardia&&!l.cola&&l.sinGolpe>1?quieto+dt:0;o.respira=b('respira')||quieto>.7&&lejos>3.2&&!(r?.accion?.fase<2)&&(l.rec.energia<l.max.energia*.85||l.rec.aguante<l.max.aguante*.6);
  // un toque: golpe rápido. Dejar pulsado: el rápido y, enseguida, el fuerte (o seguir golpeando, si se prefiere)
  if(pega&&!lucha){const antes=tPega;tPega+=dt;if(cfg.largo==='sigue'){if(tPega>.24&&!o.mov&&!l.cola&&(!a||a.fase===3)){o.mov='ligero'}}else if(antes<.24&&tPega>=.24&&!o.mov)o.mov='fuerte'}
  o.apunta=apunta(dt);if(a&&!tm)ultimo=a.mov.id===l.movs[ultimo]?ultimo:-1;
  // lo que estaba puesto sin mantener se quita solo cuando el ataque acaba
  for(const q of trabado)if(ACC.includes(q)&&!a&&!l.cola&&!o.mov)trabado.delete(q)
 }
 const medido=()=>{if(marca!==null){retardo=performance.now()-marca;marca=null}};   // de la pulsación al cuadro que la enseña
 const otra=mundo.tecla;mundo.tecla=e=>tecla(e)||!!otra?.(e);mundo.boton=boton;
 return {lee,pulsa,suelta,despista,cubrirse,accion,toca,fija,abreRueda,dirige,cierraRueda,esquivaHacia,toqueDefensa,medido,ACC,
  dedo:(q,si,fuente='dedo-'+q)=>accion(typeof q==='number'?ACC[q]:q,si,fuente),
  empieza(){fijo=false;elegido=null;menu=null;reposo=1.6;tapado.clear()},abreMenu,get menu(){return !!menu},get rueda(){return rueda},get calma(){return cfg.lento&&reposo>0&&eligiendo()?.32:1},get fijo(){return fijo},get pulsado(){return P},get retardo(){return retardo},get sigue(){return fijo||!!cfg.sigue}}
})();
