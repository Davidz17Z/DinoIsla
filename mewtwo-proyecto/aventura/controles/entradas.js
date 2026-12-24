// La capa de entradas: teclado, ratón, mando y dedos se convierten aquí en las mismas ACCIONES. El resto del juego pregunta por acciones, no por teclas.
// Guarda lo que el jugador cambia (teclas, sensibilidad, botones del móvil, ayudas), sabe qué se está usando ahora mismo y avisa cuando cambia.
//   ENTRADAS.cfg · ENTRADAS.guarda() · ENTRADAS.nombre('salta') → «Espacio», «A», «Saltar» · ENTRADAS.alCambiar(f)
const ENTRADAS=(()=>{
 const GUARDA='mewtwo-controles';
 // [acción, nombre, teclas, botón del mando, dónde vale: e = explorar, p = pelea, tecla que entiende el juego al explorar]
 const LISTA=[
  ['adelante','Adelante',['KeyW','ArrowUp'],null,'ep','KeyW'],['atras','Atrás',['KeyS','ArrowDown'],null,'ep','KeyS'],['izquierda','Izquierda',['KeyA','ArrowLeft'],null,'ep','KeyA'],['derecha','Derecha',['KeyD','ArrowRight'],null,'ep','KeyD'],
  ['salta','Saltar o subir',['Space'],0,'ep','Space'],['esquiva','Esquivar / correr',['ShiftLeft','ShiftRight'],1,'ep','ShiftLeft'],['corre','Correr sin mantener',[],10,'ep','ShiftLeft'],['baja','Bajar',['KeyC'],13,'ep','KeyQ'],
  ['centra','Centrar la cámara',['KeyV'],12,'ep','KeyV'],['habla','Hablar o mirar',['KeyE'],2,'e','KeyE'],
  ['ligero','Golpear',['Mouse0'],7,'p'],['guardia','Bloquear',['Mouse2','KeyB'],6,'p'],['fuerte','Golpe fuerte',['KeyG'],2,'p'],
  ['mov0','Ataque 1',['Digit1','KeyQ'],null,'p'],['mov1','Ataque 2',['Digit2','KeyE'],null,'p'],['mov2','Ataque 3',['Digit3','KeyR'],null,'p'],['mov3','Ataque 4',['Digit4','KeyF'],null,'p'],
  ['poder','Poder: elegir ataque',['KeyZ'],4,'p'],['concentra','Concentración',['Tab'],3,'p'],['fijar','Fijar al rival',['KeyT','Mouse1'],11,'p'],['otro','Cambiar de objetivo',[],5,'p'],['respira','Descansar',['KeyX'],null,'p'],['pausa','Pausa',[],9,'ep','Escape']
 ].map(([id,nombre,teclas,mando,donde,juego])=>({id,nombre,teclas,mando,donde,juego})),DE=Object.fromEntries(LISTA.map(a=>[a.id,a]));
 const BASE={
  teclas:{},mando:{},                                            // solo lo que el jugador ha cambiado
  sensX:1,sensY:1,invX:0,                                        // ratón y dedo, por separado
  mandoSens:1,mandoMuerta:.16,mandoCurva:1.7,vibra:1,            // mando
  modo:'pocos',mano:'der',tam:1,alfa:1,sitios:{},perfil:'normal',mios:{},   // botones del móvil
  palanca:'flota',radio:1,muerta:.12,toque:1,                    // palanca y zona de toque alrededor de cada botón
  apunta:1,acerca:1,sigue:1,alterna:0,largo:'fuerte',lento:1,amenaza:1     // ayudas
 };
 let cfg=(()=>{let c={};try{c=JSON.parse(localStorage.getItem(GUARDA))||{}}catch{}const r=structuredClone(BASE);for(const k in BASE)if(typeof c[k]===typeof BASE[k]&&c[k]!==null)r[k]=c[k];return r})();
 const oyen=new Set(),avisa=que=>{for(const f of oyen)f(que)};
 const guarda=(que='ajustes')=>{try{localStorage.setItem(GUARDA,JSON.stringify(cfg))}catch{}avisa(que)};
 const teclas=id=>cfg.teclas[id]||DE[id].teclas,boton=id=>id in cfg.mando?cfg.mando[id]:DE[id].mando;
 const busca=(code,donde)=>LISTA.find(a=>a.donde.includes(donde)&&teclas(a.id).includes(code))?.id||null;
 // Cambiar una tecla o un botón: si ya lo usaba otra acción que vale en el mismo momento, se le quita. Devuelve a quién se le quitó
 function cambia(id,code){
  const choca=LISTA.filter(a=>a.id!==id&&[...a.donde].some(d=>DE[id].donde.includes(d))&&teclas(a.id).includes(code));for(const a of choca)cfg.teclas[a.id]=teclas(a.id).filter(c=>c!==code);
  cfg.teclas[id]=[code,...teclas(id).slice(1).filter(c=>c!==code)];guarda('teclas');return choca.map(a=>a.nombre)
 }
 function cambiaBoton(id,n){const choca=LISTA.filter(a=>a.id!==id&&[...a.donde].some(d=>DE[id].donde.includes(d))&&boton(a.id)===n);for(const a of choca)cfg.mando[a.id]=null;cfg.mando[id]=n;guarda('teclas');return choca.map(a=>a.nombre)}
 function restaura(que){if(que==='teclas'){cfg.teclas={};cfg.mando={}}else{const mios=cfg.mios;cfg=Object.assign(cfg,structuredClone(BASE),{mios})}guarda('todo')}
 // ---- qué se está usando ----
 let aparato=mobile?'tactil':'teclado',marcaMando='xbox';
 function usa(q){if(q===aparato)return;aparato=q;document.body.classList.toggle('con-mando',q==='mando');document.body.classList.toggle('con-teclas',q==='teclado'&&mobile);avisa('aparato')}
 addEventListener('pointerdown',e=>usa(e.pointerType==='touch'&&mobile?'tactil':mobile&&e.pointerType!=='mouse'?'tactil':'teclado'),true);
 addEventListener('keydown',e=>{if(e.isTrusted)usa('teclado')},true);
 // ---- cómo se llama cada cosa ahora ----
 const BOTON={xbox:['A','B','X','Y','LB','RB','LT','RT','Vista','Menú','L3','R3','↑','↓','←','→'],ps:['✕','○','□','△','L1','R1','L2','R2','Create','Options','L3','R3','↑','↓','←','→']};
 const TECLA={Space:'Espacio',ShiftLeft:'Mayús',ShiftRight:'Mayús ⇢',ControlLeft:'Ctrl',ControlRight:'Ctrl der.',AltLeft:'Alt',Tab:'Tab',Enter:'Intro',Mouse0:'Clic',Mouse1:'Clic rueda',Mouse2:'Clic der.',Mouse3:'Ratón 4',Mouse4:'Ratón 5',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Backquote:'º',CapsLock:'Bloq Mayús'};
 const tecla=c=>!c?'—':TECLA[c]||c.replace(/^(Key|Digit)/,'').replace(/^Numpad/,'Num ');
 const MOVMANDO=['Y','B','A','X'],MOVPS=['△','○','✕','□'];
 function nombre(id,con=aparato){
  if(con==='mando'){if(/^mov\d/.test(id))return BOTON[marcaMando][boton('poder')??4]+'+'+(marcaMando==='ps'?MOVPS:MOVMANDO)[+id[3]];const n=boton(id);return n==null?'—':BOTON[marcaMando][n]||'Botón '+n}
  return tecla(teclas(id)[0])
 }
 // ---- sensibilidad horizontal y vertical por separado ----
 const gira=steerCamera;steerCamera=(dx,dy,h,v)=>gira(dx,dy,h*cfg.sensX*(cfg.invX?-1:1),v*cfg.sensY);
 // ---- vibración: la del móvil o la del mando que se esté usando ----
 const calma=matchMedia('(prefers-reduced-motion:reduce)');
 function vibra(ms,fuerza=.6){
  if(!cfg.vibra||calma.matches)return;const total=[ms].flat().reduce((a,b)=>a+b,0),k=clamp(fuerza*cfg.vibra);
  if(aparato==='mando'){MANDO.actual?.vibrationActuator?.playEffect?.('dual-rumble',{duration:Math.min(400,total*1.6),strongMagnitude:k,weakMagnitude:Math.min(1,k*1.2)})?.catch?.(()=>{});return}
  if(aparato==='tactil'&&espacio.vibra)try{navigator.vibrate?.(cfg.vibra<1?[ms].flat().map(x=>Math.round(x*.6)):ms)}catch{}
 }
 // ---- explorar: la tecla que ha elegido el jugador se traduce a la que entiende el juego ----
 const manda=(tipo,code,repeat=false)=>(document.activeElement&&document.activeElement!==document.body&&!document.activeElement.closest?.('#hud,canvas')?document.activeElement:document.body).dispatchEvent(new KeyboardEvent(tipo,{code,key:code==='Escape'?'Escape':code==='Enter'?'Enter':'',bubbles:true,cancelable:true,repeat}));
 const suyas=new Set(LISTA.filter(a=>a.juego&&a.donde.includes('e')).map(a=>a.juego));
 const traducidas=new Map();
 function traduce(e){   // true: la tecla ya está atendida
  if(!e.isTrusted||paused||e.ctrlKey||e.metaKey||e.altKey||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName||''))return false;
  const id=busca(e.code,'e'),va=id&&DE[id].juego;if(!id)return suyas.has(e.code)&&LISTA.some(a=>a.juego===e.code&&a.donde.includes('e')&&DE[a.id].teclas.includes(e.code)&&cfg.teclas[a.id]);
  if(va===e.code||/^Arrow|^Shift/.test(e.code)&&DE[id].teclas.includes(e.code))return false;traducidas.set(e.code,va);manda('keydown',va,e.repeat);return true
 }
 addEventListener('keyup',e=>{const va=traducidas.get(e.code);if(va){traducidas.delete(e.code);manda('keyup',va)}},true);
 addEventListener('blur',()=>traducidas.clear());
 // Mientras se elige una tecla nueva, la siguiente que se pulse (o el siguiente botón del ratón) es la elegida
 let espera=null;const recibe=c=>{const f=espera;espera=null;f(c==='Escape'?null:c)};
 addEventListener('mousedown',e=>{if(!espera)return;e.preventDefault();e.stopImmediatePropagation();const traga=x=>{x.preventDefault();x.stopImmediatePropagation()};addEventListener('click',traga,{capture:true,once:true});setTimeout(()=>removeEventListener('click',traga,true),400);recibe('Mouse'+e.button)},true);
 const otra=mundo.tecla;mundo.tecla=e=>{if(espera){if(!e.repeat)recibe(e.code);return true}return !PELEAactiva()&&traduce(e)||!!otra?.(e)};
 const PELEAactiva=()=>typeof PELEA!=='undefined'&&PELEA.activa;
 return {get cfg(){return cfg},BASE,LISTA,DE,guarda,cambia,cambiaBoton,restaura,teclas,boton,busca,nombre,tecla,manda,vibra,usa,avisa,get aparato(){return aparato},get marca(){return marcaMando},set marca(m){marcaMando=m;avisa('aparato')},captura:f=>{espera=f},nombreBoton:n=>BOTON[marcaMando][n]||'Botón '+n,alCambiar:f=>oyen.add(f)}
})();
