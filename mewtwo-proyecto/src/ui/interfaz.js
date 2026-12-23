function say(text,d=.8){$('label').textContent=text;noticeUntil=simTime+d}
let sueltaRaton=false;   // el juego ha soltado el ratón a propósito (al pausar)
let eligePersonaje=()=>false;    // la pone selector-personaje.js: (id, forma) → true si lo ha puesto
let refrescaPersonaje=()=>{};   // la pone selector-personaje.js: vuelve a leer la ficha (textos, botones y colores)
function togglePause(value,heading='PAUSA'){
 paused=value;hoverX=hoverY=null;$('overlay').hidden=!paused;$('heading').textContent=heading;$('overlay').firstElementChild.classList.toggle('gfx',heading==='GRÁFICOS');$('overlay').firstElementChild.classList.toggle('atk',heading==='ATAQUES');if(!mobile){if(paused){if(document.pointerLockElement){sueltaRaton=true;document.exitPointerLock()}}else lockMouse()}
 clearControls();if(paused)audio?.suspend().catch(()=>{});else{unlock();canvas.focus()}last=performance.now()
}
function clearControls(){guardia.soltar();releaseTouch();mouseStrike=mouseRay=false;for(let k in keys)keys[k]=false;aim=drag=holdQ=holdE=waitSpace=chargeHeld=false;queue=null;$('reticle').classList.remove('on')}
function sound(){muted=!muted;unlock();if(master)master.gain.value=muted?0:.74;$('speaker').setAttribute('d',muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8M19 5q7 7 0 14');if(!muted)tone(420,736,.13)}
$('sound').onclick=sound;$('pause').onclick=()=>togglePause(true);$('help').onclick=()=>togglePause(true,'CONTROLES');$('resume').onclick=()=>togglePause(false);
for(let [key,name] of [['WASD','Moverse'],['Ratón','Girar la cámara (sin clic)'],['Espacio','Saltar · mantener para planear'],['Espacio ×2','Levitar sin mantener (otra vez ×2 para bajar)'],['Mayús','Sprint (mantener) · un toque: esquivar'],['Z','Esquivar'],['T','Rival: aparecer o quitar'],['J','Golpe · púlsalo seguido: puño, puño, gancho, patada y coletazo'],['Q','Bola Sombra · mantener para cargar'],['E','Psicorrayo · mantener para no soltarlo'],['R','Onda psíquica'],['X','Cargar energía · mantener (aura)'],['Rueda','Acercar o alejar'],['V','Cambiar vista'],['C','Volver al centro'],['G','Gráficos'],['Esc','Pausar o continuar']])$('grid').insertAdjacentHTML('beforeend','<div><kbd>'+key+'</kbd>'+name+'</div>');
for(let [i,[key,title,id,cost,delay,path]] of skills.entries()){
 let b=document.createElement('button');b.className='slot';b.title=title+(cost?' · '+cost+' PSI':'')+(i===3?' · Mantén para cargar':'');
 b.innerHTML='<kbd>'+key+'</kbd><svg viewBox="0 0 30 30"><path d="'+path+'"/></svg><span>'+title+'</span><i></i><b></b>';
 b.onpointerdown=e=>{e.preventDefault();if(paused)return;unlock();if(i===3)holdQ=true;attack(i);b.setPointerCapture(e.pointerId)};
 b.onlostpointercapture=()=>{if(i===3)holdQ=false};$('bar').appendChild(b);buttons.push(b)
}
