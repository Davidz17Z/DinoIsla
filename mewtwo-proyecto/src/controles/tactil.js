if(mobile){
 document.body.classList.add('touch');
 document.title='Mewtwo · Sala 01 · Móvil';
 const icon=(p)=>'<svg viewBox="0 0 24 24"><path d="'+p+'"/></svg>';
 const H=$('hud');
 H.insertAdjacentHTML('beforeend','<div id="stick" role="application" aria-label="Joystick"><svg viewBox="0 0 120 120"><path d="M54 12l6-5 6 5 M54 108l6 5 6-5 M12 54l-5 6 5 6 M108 54l5 6-5 6"/></svg><div id="nub"></div></div><div id="extras"></div>');
 for(let [id,label,shape] of [['evade','Esquiva','M4 5l7 7-7 7M12 5l7 7-7 7M2 12h4'],['jump','Salto','M12 19V3M5 10l7-7 7 7M4 21h16'],['levitate','Levitar','M12 15V5M8 9l4-4 4 4M5 19q3.5-3 7 0t7 0M5 22q3.5-2 7 0t7 0'],['guardBtn','Guardia','M12 2 3 6v6c0 5 5 8 9 10 4-2 9-5 9-10V6Z M8 12l3 3 5-6'],['charge','Cargar','M13 2 4 14h7l-1 8 9-12h-7Z']])
  $('extras').insertAdjacentHTML('beforeend','<button id="'+id+'" class="minor">'+icon(shape)+'<span>'+label+'</span></button>');
 $('help').textContent='?';$('help').setAttribute('aria-label','Cómo jugar');
 $('help').insertAdjacentHTML('afterend','<button id="expand" aria-label="Pantalla completa">'+icon("M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5")+'</button>');
 const docEl=document.documentElement,goFull=docEl.requestFullscreen?o=>docEl.requestFullscreen(o):docEl.webkitRequestFullscreen?()=>docEl.webkitRequestFullscreen():null,isFull=()=>document.fullscreenElement||document.webkitFullscreenElement,leaveFull=()=>(document.exitFullscreen||document.webkitExitFullscreen).call(document);
 if(!goFull)$('expand').remove();
 else $('expand').onclick=async()=>{try{transitionUntil=performance.now()+1400;if(isFull())await leaveFull();else await goFull({navigationUI:'hide'})}catch{say('Pantalla completa no disponible',2)}finally{settleViewport()}};

 const grid=$('grid');grid.replaceChildren();
 for(let [title,text] of [['Joystick','Desliza poco para caminar o hasta el borde para correr.'],['Cámara','Arrastra sobre la sala. Pellizca con dos dedos para ajustar la distancia.'],['Mira','La mira morada marca a dónde van Sombra y Rayo. Los ataques salen hacia ella aunque te muevas.'],['Salto y Levitar','Salto: toca para saltar. Levitar: tócalo una vez para quedarte flotando y otra para bajar.'],['Esquiva','Impúlsate en la dirección del movimiento.'],['Cargar','Mantén pulsado para recargar energía PSI con un aura.'],['Golpe','Tócalo seguido o mantenlo: puño, puño, gancho, patada y coletazo.'],['Sombra','Mantén pulsado para cargar y suelta para lanzar.'],['Rayo','Mantenlo pulsado y el rayo no se corta; gira la cámara para moverlo.'],['Onda','Libera energía a tu alrededor.']])
  grid.insertAdjacentHTML('beforeend','<div><strong>'+title+'</strong>'+text+'</div>');
 const par=document.querySelectorAll('article p');par[0].textContent='Los botones azules son físicos y los violetas usan energía PSI. La energía se recupera sola.';par[1].remove();
 $('resume').outerHTML='<div class="actions"><button id="restart">Centrar</button><button id="resume">Continuar</button></div>';
 $('restart').onclick=()=>{reset();togglePause(false)};$('resume').onclick=()=>togglePause(false);
 const pad=$('stick'),nub=$('nub'),contacts=new Map();let stickId=null,origin,rad;
 let nubX=0,nubY=0,nubFrame=0;const paintNub=()=>{nubFrame=0;nub.style.transform='translate3d('+nubX+'px,'+nubY+'px,0)'},moveNub=(x,y)=>{nubX=x;nubY=y;if(!nubFrame)nubFrame=requestAnimationFrame(paintNub)};
 const drop=()=>{stickId=null;stick.x=stick.z=0;nub.style.transition='transform .115s ease-out';moveNub(0,0)};
 function dragStick(e){
  if(e.pointerId!==stickId)return;
  let x=e.clientX-origin.x,y=e.clientY-origin.y,d=Math.hypot(x,y),amount=clamp((d/rad-.085)/.915);
  if(d<.1){x=0;y=0;d=1}
  stick.x=x/d*amount;stick.z=-y/d*amount;moveNub(x/d*Math.min(d,rad),y/d*Math.min(d,rad))
 }
 pad.onpointerdown=e=>{
  e.preventDefault();if(paused||stickId!==null)return;unlock();const r=pad.getBoundingClientRect();
  origin={x:r.x+r.width/2,y:r.y+r.height/2};rad=r.width*.34;stickId=e.pointerId;nub.style.transition='none';pad.setPointerCapture(stickId);dragStick(e)
 };
 pad.onpointermove=dragStick;
 pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(e.pointerId===stickId)drop()};
 const press=new Map();
 // Girar la cámara con un dedo (sobre la sala o arrastrando desde un botón de ataque)
 const turnCam=(dx,dy)=>steerCamera(dx,dy,.0085,.0053);
 // look: al arrastrar el dedo desde el botón (pasada una zona muerta pequeña) también se gira la cámara, sin soltar el ataque
 function bind(btn,begin,end,look=false){
  let lx=0,ly=0,moved=false;
  btn.onpointerdown=e=>{e.preventDefault();if(paused||press.has(btn))return;unlock();press.set(btn,e.pointerId);btn.setPointerCapture(e.pointerId);btn.classList.add('pressed');lx=e.clientX;ly=e.clientY;moved=false;begin()};
  if(look)btn.onpointermove=e=>{if(press.get(btn)!==e.pointerId||paused)return;const dx=e.clientX-lx,dy=e.clientY-ly;if(!moved&&Math.hypot(dx,dy)<7)return;moved=true;lx=e.clientX;ly=e.clientY;turnCam(dx,dy)};
  btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=e=>{if(press.get(btn)!==e.pointerId)return;press.delete(btn);btn.classList.remove('pressed');end?.()}
 }
 buttons.forEach((b,i)=>{
  b.setAttribute('aria-label',skills[i][1]);b.querySelector('span').textContent=ATQ(skills[i][2]).boton||skills[i][1];
  bind(b,()=>{if(i===0)keys.KeyJ=true;if(i===3)holdQ=true;if(i===4)holdE=true;attack(i)},()=>{if(i===0)keys.KeyJ=false;if(i===3)holdQ=false;if(i===4)holdE=false},true)
 });
 bind($('evade'),()=>attack(-1));
 bind($('jump'),()=>{keys.Space=true;if(pos.y<floorY()+.023&&!waitSpace)jumpNow()},()=>{keys.Space=waitSpace=false});
 bind($('levitate'),()=>setLevitate(!levitate));
 bind($('guardBtn'),guardia.pulsar,guardia.soltar);
 bind($('charge'),()=>{chargeHeld=true},()=>{chargeHeld=false});
 const span=()=>{let [u,v]=contacts.values();return Math.hypot(u.x-v.x,u.y-v.y)};
 canvas.onpointerdown=e=>{e.preventDefault();if(paused)return;unlock();canvas.setPointerCapture(e.pointerId);contacts.set(e.pointerId,{x:e.clientX,y:e.clientY})};
 canvas.onpointermove=e=>{
  let a=contacts.get(e.pointerId);if(!a||paused)return;
  let before=contacts.size>1?span():0,dx=e.clientX-a.x,dy=e.clientY-a.y;a.x=e.clientX;a.y=e.clientY;
  if(contacts.size>1)dist=clamp(dist+(before-span())*.013,2.6,7);
  else turnCam(dx,dy)
 };
 canvas.onpointercancel=canvas.onpointerup=canvas.onlostpointercapture=e=>contacts.delete(e.pointerId);
 document.addEventListener('contextmenu',e=>e.preventDefault());
 releaseTouch=()=>{drop();contacts.clear();press.forEach((v,b)=>b.classList.remove('pressed'));press.clear()};
 // Si la pantalla cambia de tamaño o entra en completa, el dedo sigue puesto y el joystick también. Solo se suelta si el navegador perdió
 // el aviso de que se levantó: un dedo «principal» nuevo quiere decir que no había ningún otro
 window.addEventListener('pointerdown',e=>{if(e.isPrimary&&stickId!==null)drop();if(e.isPrimary)contacts.clear()},true);
 // ---- botones en arco alrededor del golpe: ocupan menos pantalla y quedan al alcance del pulgar ----
 const padEl=document.createElement('div');padEl.id='pad';H.appendChild(padEl);
 const anchor=document.createElement('i');anchor.id='padAnchor';H.appendChild(anchor);
 const mainB=buttons[0],psiB=[buttons[3],buttons[4],buttons[5]],utilB=['evade','jump','levitate','charge','guardBtn'].map($);
 mainB.classList.add('main');psiB.forEach(b=>b.classList.add('psi'));
 [mainB,...psiB,...utilB].forEach(b=>padEl.appendChild(b));$('extras').remove();
 function layoutPad(){
  const W=innerWidth,Hh=innerHeight;if(W<50||Hh<50)return;
  const a=anchor.getBoundingClientRect(),h=H.getBoundingClientRect(),portrait=Hh>W;
  const u=portrait?clamp(W*.13,44,68):clamp(Math.min(W*.074,Hh*.142),46,74);
  const M=u*1.34,P=u*.92,S=u*.7,g=Math.max(5,u*.1),cx=a.left-h.left-M/2,cy=a.top-h.top-M/2;
  const put=(b,x,y,d)=>{b.style.width=b.style.height=d+'px';b.style.left=(x-d/2)+'px';b.style.top=(y-d/2)+'px'};
  put(mainB,cx,cy,M);
  const R1=M/2+P/2+g,R2=R1+P/2+S/2+g*.8;
  [180,134,88].forEach((d,k)=>{const t=d*PI/180;put(psiB[k],cx+R1*Math.cos(t),cy-R1*Math.sin(t),P)});
  [190,160,130,100,70].forEach((d,k)=>{const t=d*PI/180;put(utilB[k],cx+R2*Math.cos(t),cy-R2*Math.sin(t),S)});
 }
 layoutPad();addEventListener('resize',layoutPad);new ResizeObserver(layoutPad).observe(H);

}
