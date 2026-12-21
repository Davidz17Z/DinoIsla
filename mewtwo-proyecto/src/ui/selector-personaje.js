(function(){
 const chip=document.querySelector('.id'),heading=chip.querySelector('h1'),bar=chip.querySelector('.micro').firstChild,badge=chip.querySelector('.emblem'),mark=document.querySelector('article>.micro'),grid=$('grid'),hint=$('hint');
 const help=[...document.querySelectorAll('#overlay article>p')];
 const old={grid:grid.innerHTML,hint:hint.innerHTML,help:help.map(p=>p.innerHTML),badge:badge.innerHTML,button:buttons.map(b=>[b.querySelector('span').textContent,b.querySelector('path').getAttribute('d')]),lev:$('levitate')?.innerHTML};
 const logo='<path fill="#fa5421" d="M33 2C34 17 17 20 21 34Q13 32 12 22C1 43 16 61 32 61C58 61 63 35 45 19Q46 31 41 32C44 16 39 9 33 2Z"/><path fill="#ffad32" d="M32 22C28 33 12 42 23 55C29 63 45 58 46 47Q47 39 40 32L38 41Q33 37 32 22Z"/><path fill="#fff0a4" d="M31 42Q17 59 33 60Q44 58 37 47L35 52Z"/>';
 const art=['M4 24Q6 11 16 5Q8 16 4 24M10 26Q13 12 24 4Q14 17 10 26M17 26Q20 16 27 11L17 26','','','M13 27C1 23 5 14 9 10Q8 15 12 15Q11 9 17 2Q16 10 22 13L23 8Q31 26 17 27Q22 22 16 15Q10 22 13 27','M3 21Q10 8 20 6L16 11Q27 9 28 15Q22 13 19 19L22 20Q12 26 3 21ZM4 21L16 15','M5 11Q6 3 18 5Q26 6 26 14Q24 24 13 22Q5 19 11 13Q17 9 20 14Q17 12 15 16M3 16Q5 29 22 25L27 20'];
 const touch=[['Joystick','Desliza para caminar o correr.'],['Cámara','Arrastra para girar y pellizca para acercar.'],['Mira','El fuego sale hacia la mira, aunque te muevas.'],['Salto','Toca para saltar.'],['Esquiva','Impúlsate en cualquier dirección.'],['Saludo','Levanta los brazos y una pata.'],['Garra','Mantén para arañar, morder, patear y golpear con la cola.'],['Ascuas','Mantén para cargar y suelta.'],['Ráfaga','Mantén para usar Lanzallamas.'],['Giro','Crea una espiral de fuego.'],['Cargar','Mantén para avivar la llama y recargar el fuego.']];
 const desktop=[['WASD','Moverse'],['Ratón','Girar la cámara'],['Espacio','Saltar'],['Mayús','Sprint (mantener) · un toque: esquivar'],['Z','Esquivar'],['T','Rival: aparecer o quitar'],['J','Combo de cinco golpes'],['K / L','Placaje / Cola de fuego'],['Q','Ascuas · cargar y soltar'],['E','Lanzallamas · mantener'],['R','Giro Fuego'],['X','Cargar fuego · mantener'],['F','Saludar'],['V','Cambiar la vista'],['B','Cambiar de personaje'],['C','Centrar'],['G','Gráficos']];
 const captions=[FICHA('charmander').nombre,FICHA('mewtwo','clasico').nombreForma,FICHA('mewtwo','blindado').nombreForma];
 let slot=0;
 function refresh(){
  document.documentElement.classList.toggle('fire-mode',isCharm);
  datosSkills();const ficha=fichaJugador(),label=ficha.nombre.toUpperCase();
  heading.firstChild.textContent=label+' ';
  $('formName').textContent=ficha.etiqueta||'';
  badge.innerHTML=isCharm?logo:old.badge;
  bar.nodeValue=ficha.energia+' ';
  mark.innerHTML=label+' &nbsp; / &nbsp; SALA 01';
  chip.setAttribute('aria-label','Cambiar a '+captions[(slot+1)%3]);
  $('swap').textContent='Cambiar a '+captions[(slot+1)%3]+(mobile?'':'  (B)');
  hint.innerHTML=isCharm?'<b>W A S D</b> Mover<span>·</span><b>J</b> Garra<span>·</span><b>Q</b> Ascuas<span>·</span><b>E</b> Lanzallamas<span>·</span><b>R</b> Giro Fuego<span>·</span><b>F</b> Saludo':old.hint;
  const entries=mobile?touch:desktop;
  grid.innerHTML=isCharm?entries.map(([k,v])=>mobile?'<div><strong>'+k+'</strong>'+v+'</div>':'<div><kbd>'+k+'</kbd>'+v+'</div>').join(''):old.grid;
  help.forEach((p,i)=>p.innerHTML=isCharm?(i===0?'El fuego se recupera solo. Mantén pulsado el ataque físico para encadenar los cinco golpes.':'El fuego sale hacia la mira mientras corres. Cambia de personaje con B o desde la pausa.'):old.help[i]);
  if(mobile){
   $('levitate').innerHTML=isCharm?'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 14Q12 20 16 14M8 9v1m8-1v1"/></svg><span>Saludo</span>':old.lev;
   $('levitate').setAttribute('aria-label',isCharm?'Saludo':'Levitar')
  }
  buttons.forEach((b,i)=>{
   let txt=ATQ(skills[i][2]).boton||old.button[i][0];
   b.querySelector('span').textContent=txt;b.setAttribute('aria-label',skills[i][1]);
   b.querySelector('path').setAttribute('d',isCharm&&art[i]?art[i]:old.button[i][1])
  });
  flash.color.setHex(colorDatos(ficha.color));
  player.children.forEach(o=>o.visible=o===dragon.rig?isCharm:!isCharm);
  player.scale.setScalar(isCharm?1:metersFor(hero.geo,ficha.altura));
  player.updateMatrixWorld(true);player.userData.matchTail();
  dragon.reset();fight.reset();
 }
 function switchForm(){
  slot=(slot+1)%3;isCharm=slot===0;classic=slot===1;
  if(!isCharm){
   if(!formGeo[+classic]){const oldHero=originalHero();formGeo[0]=oldHero.geo;oldHero.obj.material.dispose();oldHero.obj.skeleton.dispose()}
   hero.geo=hero.obj.geometry=formGeo[+classic]
  }
  action=queue=null;combo=comboTime=0;chargeMix=0;aura.reset();levitate=false;lastSpace=-1e9;joyTime=-100;energy=100;cd.fill(0);clearControls();pyro.reset();tracePath.length=0;held.visible=beamGroup.visible=false;
  balls.splice(0).forEach(b=>remove(b.o));fx.splice(0).forEach(f=>remove(f.o));embers.forEach(e=>e.life=0);
  $('levitate')?.classList.remove('on');refresh();say(captions[slot],.95);
  if(isCharm)voz.say(['saludo1','saludo3'],{prio:3,vol:.55,delay:.12});else voz.stop(.1)
 }
 chip.title='Cambiar de personaje (B)';chip.setAttribute('role','button');chip.tabIndex=0;
 chip.onclick=$('swap').onclick=switchForm;
 addEventListener('keydown',e=>{if(!e.repeat&&(e.code==='KeyB'||(e.target===chip&&e.key==='Enter')))switchForm()});
 refresh()
})();

