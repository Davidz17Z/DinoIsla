let shiftAt=-1e9;
addEventListener('keydown',e=>{
 let k=e.code;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k))e.preventDefault();
 if(e.repeat)return;
 if(k==='KeyF'&&isCharm){greet();return}if(k==='KeyG'){togglePause(!(paused&&$('heading').textContent==='GRÁFICOS'),'GRÁFICOS');return}
 if(!mobile&&!paused&&k!=='Escape')lockMouse();
 if(k==='Escape'||k==='KeyH'){togglePause(!paused,k==='KeyH'?'CONTROLES':'PAUSA');return}
 if(paused)return;unlock();keys[k]=true;
 if(k==='KeyM')sound();
 if(k==='KeyV'){let back=face-PI;camTarget=Math.abs(Math.cos(camYaw-face)+1)<.36?face-.23:back;pitch=.169}
 if(k==='KeyC'){camTarget=null;reset()}
 if(isCharm&&k==='Space'){if(pos.y<floorY()+.023&&!waitSpace)jumpNow();return}if(k==='Space'){const t=performance.now();if(t-lastSpace<320){setLevitate(!levitate);lastSpace=-1e9}else{lastSpace=t;if(!levitate&&pos.y<floorY()+.023&&!waitSpace)jumpNow()}}
 if(k==='KeyE')holdE=true;
 // Mayús: mantener = correr; un toque corto = esquivar. Z esquiva al instante.
 if(k.startsWith('Shift'))shiftAt=performance.now();
 if(k==='KeyZ')attack(-1);
 if(k==='KeyQ')holdQ=true;
 if(k==='KeyX')chargeHeld=true;
 let i=skills.findIndex((q,j)=>(isCharm||j!==1&&j!==2)&&'Key'+q[0]===k);if(i>=0)attack(i)
});
addEventListener('keyup',e=>{keys[e.code]=false;if(e.code.startsWith('Shift')&&!paused&&performance.now()-shiftAt<210)attack(-1);if(e.code==='KeyQ')holdQ=false;if(e.code==='KeyX')chargeHeld=false;if(e.code==='KeyE')holdE=false;if(e.code==='Space')waitSpace=false});
addEventListener('blur',()=>{if(mobile&&performance.now()<transitionUntil)return;clearControls();if(clicked&&!paused)togglePause(true)});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&performance.now()>transitionUntil&&clicked&&!paused)togglePause(true)});
document.addEventListener('pointerdown',()=>clicked=true);document.addEventListener('keydown',()=>clicked=true);
canvas.oncontextmenu=e=>e.preventDefault();
function lockMouse(){if(mobile||document.pointerLockElement||!canvas.requestPointerLock)return;try{const r=canvas.requestPointerLock();r?.catch?.(()=>{})}catch{}}
let wasLocked=false;document.addEventListener('pointerlockchange',()=>{const on=document.pointerLockElement===canvas;if(wasLocked&&!on&&!paused&&!document.hidden)togglePause(true);wasLocked=on;hoverX=hoverY=null});
canvas.onpointerdown=e=>{if(paused)return;unlock();lockMouse();drag=true;aim=e.button===2;if(!document.pointerLockElement)try{canvas.setPointerCapture(e.pointerId)}catch{}$('reticle').classList.toggle('on',aim)};
canvas.addEventListener('pointerup',()=>{if(document.pointerLockElement){aim=drag=false;$('reticle').classList.remove('on')}});
let hoverX=null,hoverY=null;
canvas.onpointermove=e=>{if(paused)return;const mouse=e.pointerType==='mouse',fresh=hoverX===null;if(mouse){hoverX=e.clientX/innerWidth;hoverY=e.clientY/innerHeight}if(!drag&&(!mouse||fresh))return;const mx=clamp(e.movementX,-150,150),my=clamp(e.movementY,-150,150);if(!mx&&!my)return;camTarget=null;camYaw-=mx*(drag?.0051:.0046)*camCfg.sens;pitch=clamp(pitch+my*(drag?.004:.0028)*camCfg.sens*(camCfg.invert?-1:1),-.49,1.09)};
canvas.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')hoverX=hoverY=null});document.addEventListener('mouseleave',()=>hoverX=hoverY=null);
canvas.onlostpointercapture=()=>{aim=drag=false;$('reticle').classList.remove('on')};
// La rueda puede venir en líneas o páginas (Firefox): se pasa a píxeles para que el zoom sea igual en todos
canvas.onwheel=e=>{e.preventDefault();const dy=e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?400:1);dist=clamp(dist+clamp(dy,-240,240)*.003,2.3,7)};
function aimVector(){return vec(0,.16,.5).unproject(cam).sub(cam.position).normalize()}
function faceDir(){return vec(Math.sin(face),0,Math.cos(face))}
