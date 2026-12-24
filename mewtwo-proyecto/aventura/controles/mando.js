// Mando físico (Xbox, PlayStation o Bluetooth en el móvil), con la API del navegador. Lee palancas y botones y los pasa a las acciones de entradas.js.
// Peleando, los cuatro ataques salen sin soltar las palancas: se mantiene «Poder» (LB) y se empuja la palanca derecha hacia uno.
const MANDO=(()=>{
 let actual=null,antes=[],ultimo=performance.now(),mio=false,corriendo=false,repite=0,tuvo=false;const pulsados=new Map();
 const {cfg}=ENTRADAS,enPelea=()=>typeof PELEA!=='undefined'&&PELEA.activa;
 // Zona muerta redonda y curva: cerca del centro es fino y en el borde llega siempre a 1
 function palanca(x,y,muerta,curva){const d=Math.hypot(x,y);if(d<=muerta)return {x:0,y:0,m:0};const m=Math.pow(clamp((d-muerta)/(.95-muerta)),curva);return {x:x/d*m,y:y/d*m,m}}
 const lee=()=>{let l=[];try{l=[...navigator.getGamepads?.()||[]]}catch{}return l.filter(g=>g?.connected).sort((a,b)=>(b.mapping==='standard')-(a.mapping==='standard')||(b.timestamp||0)-(a.timestamp||0))[0]||null};
 function sueltaTodo(){for(const [n,id] of pulsados)fuera(n,id);pulsados.clear();if(mio){stick.x=stick.z=0;mio=false}corriendo=false;keys.ShiftLeft=false}
 function dentro(n,id){
  pulsados.set(n,id);if(id==='pausa'){ENTRADAS.manda('keydown','Escape');return}
  if(enPelea()){MANDOS_PELEA.accion(id,true,'mando'+n);return}
  if(id==='corre'){corriendo=!corriendo;keys.ShiftLeft=corriendo;return}if(id==='esquiva'){attack(-1);return}
  const j=ENTRADAS.DE[id]?.juego;if(j)ENTRADAS.manda('keydown',j)
 }
 function fuera(n,id){
  if(id==='pausa')return;MANDOS_PELEA.accion(id,false,'mando'+n);const j=ENTRADAS.DE[id]?.juego;if(j&&!['corre','esquiva'].includes(id))ENTRADAS.manda('keyup',j)
 }
 // Menús: cruceta o palanca para moverse, A para elegir, B para volver
 const visible=o=>o&&o.offsetParent!==null&&!o.disabled,caja=()=>[$('colocaBotones'),$('partida'),$('peleaFicha'),$('overlay')].find(o=>o&&!o.hidden);
 function menu(g,nuevo,dir){
  const c=caja();if(!c)return;const l=[...c.querySelectorAll('button,select,summary,input')].filter(visible),i=l.indexOf(document.activeElement),en=document.activeElement;
  if(dir.y){const k=i<0?0:(i+dir.y+l.length)%l.length;l[k]?.focus();l[k]?.scrollIntoView({block:'nearest'});SONIDOS.toca('mueve',k)}
  else if(dir.x&&en?.tagName==='SELECT'&&i>=0){const n=clamp(en.selectedIndex+dir.x,0,en.options.length-1);if(n!==en.selectedIndex){en.selectedIndex=n;en.dispatchEvent(new Event('change',{bubbles:true}))}}
  if(nuevo(0)&&en&&i>=0&&en.tagName!=='SELECT')en.click();else if(nuevo(1)||nuevo(9))ENTRADAS.manda('keydown','Escape')
 }
 function pasa(){
  const g=lee(),t=performance.now(),dt=Math.min(.05,(t-ultimo)/1000);ultimo=t;actual=g;
  if(!g){if(tuvo){tuvo=false;sueltaTodo();antes=[];if(ENTRADAS.aparato==='mando'){ENTRADAS.usa(mobile?'tactil':'teclado');if(!paused&&$('partida')?.hidden!==false){togglePause(true)}say('Mando desconectado',2)}}return}
  if(!tuvo){tuvo=true;ENTRADAS.marca=/054c|dualsense|dualshock|playstation|^wireless controller/i.test(g.id)?'ps':'xbox';antes=g.buttons.map(b=>b.value>.5)}   // lo que ya estaba pulsado al conectarlo no cuenta
  const a=g.buttons.map((b,i)=>b.value>(antes[i]?.22:.4)),nuevo=i=>a[i]&&!antes[i],I=palanca(g.axes[0]||0,g.axes[1]||0,cfg.mandoMuerta,1.15),D=palanca(g.axes[2]||0,g.axes[3]||0,cfg.mandoMuerta,cfg.mandoCurva);
  if(a.some((x,i)=>x&&!antes[i])||I.m>.25||D.m>.25)ENTRADAS.usa('mando');
  if(ENTRADAS.aparato!=='mando'){if(mio){stick.x=stick.z=0;mio=false}antes=a;return}
  if(!document.hidden&&captura){const n=a.findIndex((x,i)=>nuevo(i));if(n>=0){const f=captura;captura=null;f(n)}antes=a;return}
  const charla=typeof dialogo!=='undefined'&&dialogo.con,abierto=paused||caja();
  if(abierto||charla||mundo.cine){
   if(pulsados.size||mio)sueltaTodo();const ey=a[12]?-1:a[13]?1:Math.abs(I.y)>.5?Math.sign(I.y):0,ex=a[14]?-1:a[15]?1:Math.abs(I.x)>.6?Math.sign(I.x):0,dir={x:0,y:0};
   if(!ex&&!ey)repite=0;else if(t>repite){dir.x=ey?0:ex;dir.y=ey;repite=t+(repite?130:380)}
   if(abierto)menu(g,nuevo,dir);else if(charla){if(dir.y)ENTRADAS.manda('keydown',dir.y>0?'ArrowDown':'ArrowUp');ENTRADAS.manda('keyup','ArrowDown');ENTRADAS.manda('keyup','ArrowUp');if(nuevo(0)||nuevo(2))ENTRADAS.manda('keydown','KeyE');else if(nuevo(9))ENTRADAS.manda('keydown','Escape')}else if(nuevo(0))ENTRADAS.manda('keydown','KeyE');else if(nuevo(9))ENTRADAS.manda('keydown','Escape');
   antes=a;return
  }
  // palanca izquierda: andar. Correr se queda puesto hasta que se suelta
  if(I.m||mio){stick.x=I.x;stick.z=-I.y;mio=I.m>0}if(corriendo&&!I.m){corriendo=false;keys.ShiftLeft=false}
  const rueda=enPelea()&&MANDOS_PELEA.rueda,poder=ENTRADAS.boton('poder');
  if(rueda&&!rueda.ya){if(D.m>.35)MANDOS_PELEA.dirige(D.x,-D.y)}else if(D.m)steerCamera(D.x*dt*60,D.y*dt*60,.046*cfg.mandoSens,.029*cfg.mandoSens);
  const donde=enPelea()?'p':'e';
  for(let i=0;i<a.length;i++){
   if(a[i]&&!antes[i]){
    if(rueda&&!rueda.ya&&i<4&&i!==poder){MANDOS_PELEA.dirige(...[[0,-1],[1,0],[-1,0],[0,1]][i]);pulsados.set(i,'nada');continue}   // Poder + un botón: el ataque que está en ese lado
    if(donde==='p'&&(i===14||i===15)){MANDOS_PELEA.pulsa('otro');continue}
    const q=ENTRADAS.LISTA.find(x=>x.donde.includes(donde)&&ENTRADAS.boton(x.id)===i);if(q)dentro(i,q.id)
   }else if(!a[i]&&antes[i]&&pulsados.has(i)){const id=pulsados.get(i);pulsados.delete(i);if(id!=='nada')fuera(i,id)}
  }
  antes=a
 }
 let captura=null;
 requestAnimationFrame(function sigue(){requestAnimationFrame(sigue);pasa()});
 addEventListener('blur',()=>{sueltaTodo()});addEventListener('gamepadconnected',()=>{if(!enPelea()&&typeof say==='function')say('Mando conectado',2)});
 return {pasa,palanca,sueltaTodo,captura:f=>{captura=f},get actual(){return actual}}
})();
