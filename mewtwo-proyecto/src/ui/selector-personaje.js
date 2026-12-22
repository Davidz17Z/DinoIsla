(function(){
 const chip=document.querySelector('.id'),heading=chip.querySelector('h1'),bar=chip.querySelector('.micro').firstChild,badge=chip.querySelector('.emblem'),mark=document.querySelector('article>.micro'),grid=$('grid'),hint=$('hint');
 const help=[...document.querySelectorAll('#overlay article>p')];
 const old={badge:badge.innerHTML,button:buttons.map(b=>[b.querySelector('span').textContent,b.querySelector('path').getAttribute('d')]),lev:$('levitate')?.innerHTML};
 const logo='<path fill="#fa5421" d="M33 2C34 17 17 20 21 34Q13 32 12 22C1 43 16 61 32 61C58 61 63 35 45 19Q46 31 41 32C44 16 39 9 33 2Z"/><path fill="#ffad32" d="M32 22C28 33 12 42 23 55C29 63 45 58 46 47Q47 39 40 32L38 41Q33 37 32 22Z"/><path fill="#fff0a4" d="M31 42Q17 59 33 60Q44 58 37 47L35 52Z"/>';
 const art=['M4 24Q6 11 16 5Q8 16 4 24M10 26Q13 12 24 4Q14 17 10 26M17 26Q20 16 27 11L17 26','','','M13 27C1 23 5 14 9 10Q8 15 12 15Q11 9 17 2Q16 10 22 13L23 8Q31 26 17 27Q22 22 16 15Q10 22 13 27','M3 21Q10 8 20 6L16 11Q27 9 28 15Q22 13 19 19L22 20Q12 26 3 21ZM4 21L16 15','M5 11Q6 3 18 5Q26 6 26 14Q24 24 13 22Q5 19 11 13Q17 9 20 14Q17 12 15 16M3 16Q5 29 22 25L27 20'];

 const opciones=opcionesPersonajes();
 let slot=opciones.findIndex(o=>o.id===idJugador());
 function controles(ficha){
  const vuela=ficha.capacidades.levita,accion=vuela?'Levitar':isTitan?'Voz':'Saludo';
  const nombre=id=>ATQ(id).nombre;
  const entries=mobile?[
   ['Joystick','Desliza para caminar o correr.'],['Cámara','Arrastra para girar y pellizca para acercar.'],
   ['Mira','Apunta con el centro de la pantalla.'],['Salto',vuela?'Mantén para planear.':'Toca para saltar.'],
   ['Esquiva','Impúlsate en cualquier dirección.'],[accion,vuela?'Activa o desactiva la levitación.':isTitan?'Llamada de '+ficha.nombre+'.':'Saluda mientras estás quieto.'],
   [ATQ('jab').boton,'Mantén para encadenar cinco golpes.'],[ATQ('orb').boton,nombre('orb')+' · carga y suelta.'],
   [ATQ('ray').boton,nombre('ray')+' · mantén pulsado.'],[ATQ('wave').boton,nombre('wave')],['Cargar','Mantén para recargar.']
  ]:[
   ['WASD','Moverse'],['Ratón','Girar la cámara'],['Espacio',vuela?'Saltar · mantener para planear':'Saltar'],
   ...(vuela?[['Espacio ×2','Activar o desactivar levitación']]:[]),
   ['Mayús','Mantener para correr o tocar para esquivar'],['Z','Esquivar'],['T','Aparecer o quitar al rival'],
   ['J / Clic izq.','Combo de cinco golpes'],...(!isCharm&&!isTitan?[]:[['K / L',nombre('kick')+' / '+nombre('tail')]]),
   ['Q',nombre('orb')+' · cargar y soltar'],['E / Clic der.',nombre('ray')+' · mantener'],['R',nombre('wave')],['X','Recargar · mantener'],
   ...(vuela?[]:[['F',accion]]),['Rueda','Acercar o alejar'],['V','Cambiar vista'],['B','Cambiar de personaje'],['C','Centrar'],['G','Gráficos'],['Esc','Pausa']
  ];
  grid.replaceChildren();
  for(const [k,v] of entries){
   const row=document.createElement('div'),key=document.createElement(mobile?'strong':'kbd');
   key.textContent=k;row.append(key,v);grid.append(row)
  }
  if(mobile){
   const lev=$('levitate');
   lev.innerHTML=isTitan?'<svg viewBox="0 0 24 24"><path d="M2 9h5l5-5v16l-5-5H2zM16 8q4 4 0 8M19 4q7 8 0 16"/></svg><span>Voz</span>':isCharm?'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 14Q12 20 16 14M8 9v1m8-1v1"/></svg><span>Saludo</span>':old.lev;
   lev.setAttribute('aria-label',accion);
   hint.textContent='Toca el nombre para cambiar de personaje'
  }else{
   hint.innerHTML='<b>WASD</b> Mover<span>·</span><b>Clic izq.</b> Combo<span>·</span><b>Clic der.</b> <i></i><span>·</span><b>H</b> Controles';
   hint.querySelector('i').textContent=nombre('ray')
  }
  help.forEach((p,i)=>p.textContent=i?'Cambia de personaje desde la pausa o tocando su nombre.':mobile?'Mantén el ataque físico para el combo o el rayo para disparar.':'Clic izquierdo o J para el combo. Mantén el derecho o E para '+nombre('ray')+'.')
 }
 function refresh(){
  document.documentElement.classList.toggle('fire-mode',isCharm);
  document.documentElement.classList.toggle('titan-mode',isTitan);
  datosSkills();
  const ficha=fichaJugador(),label=ficha.nombre.toUpperCase(),e=ficha.efectos;
  heading.firstChild.textContent=label+' ';
  $('formName').textContent=isTitan?ficha.altura.toFixed(2).replace('.',',')+' m · '+ficha.capacidades.masa+' kg':ficha.etiqueta||'';
  badge.innerHTML=isCharm?logo:old.badge;
  if(isTitan)badge.innerHTML='<path d="M32 2 Q55 2 50 24 L38 56 Q32 67 26 56 L14 24 Q9 2 32 2Z" fill="#ffc74e"/>'+[[32,10],[23,19],[41,19],[32,26],[32,35],[32,43],[32,51]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="3.1" fill="#261f25"/>').join('');
  bar.nodeValue=ficha.energia+' ';
  mark.textContent=label+'  /  SALA 01';
  const siguiente='Cambiar a '+opciones[(slot+1)%opciones.length].nombre;
  chip.setAttribute('aria-label',siguiente);$('swap').textContent=siguiente+(mobile?'':'  (B)');
  controles(ficha);
  buttons.forEach((b,i)=>{
   b.querySelector('span').textContent=ATQ(skills[i][2]).boton||old.button[i][0];
   b.title=skills[i][1];b.setAttribute('aria-label',b.title);
   b.querySelector('path').setAttribute('d',isCharm&&art[i]?art[i]:old.button[i][1])
  });
  const ret=$('reticle');
  ret.style.setProperty('--mira',e.mira);ret.style.setProperty('--mira-brillo',e.brilloMira);ret.style.setProperty('--mira-on',e.alApuntar);
  colorRayo(beamGroup,efectosJugador());
  flash.color.setHex(colorDatos(ficha.color));
  const activo=actorJugador();
  activo.setForma?.(seleccion.forma);
  const raices=new Set(Object.values(actoresJugador).map(a=>a.raiz));
  player.children.forEach(o=>o.visible=raices.has(o)?o===activo.raiz:activo.raiz===player);
  player.scale.setScalar(activo.raiz===player?metersFor(hero.geo,ficha.altura):1);
  player.updateMatrixWorld(true);player.userData.matchTail();
  for(const actor of Object.values(actoresJugador))actor.reset()
 }
 function switchForm(){
  actorJugador().stopEffects();slot=(slot+1)%opciones.length;seleccion=opciones[slot];
  isTitan=seleccion.id==='regigigas';isCharm=seleccion.id==='charmander';classic=seleccion.forma==='clasico';
  action=queue=null;combo=comboTime=0;chargeMix=0;aura.reset();levitate=false;lastSpace=-1e9;joyTime=-100;energy=100;cd.fill(0);clearControls();pyro.reset();tracePath.length=0;held.visible=beamGroup.visible=false;
  balls.splice(0).forEach(b=>remove(b.o));fx.splice(0).forEach(f=>remove(f.o));embers.forEach(e=>e.life=0);
  $('levitate')?.classList.remove('on');refresh();fractures.reset();resetOrbit();
  cuerpoJugador.bajo=0;cuerpoJugador.objetivo=null;pos.y=floorY();vy=flight=phase=run=airTime=0;vel.set(0,0,0);
  const limite=fichaJugador().cuerpo.limiteSala;pos.x=clamp(pos.x,-limite,limite);pos.z=clamp(pos.z,-limite,limite)
  say(seleccion.nombre,.95);
  if(isCharm)voz.say(['saludo1','saludo3'],{prio:3,vol:.55,delay:.12});else voz.stop(.1)
 }
 chip.title='Cambiar de personaje (B)';chip.setAttribute('role','button');chip.tabIndex=0;
 chip.onclick=$('swap').onclick=switchForm;
 addEventListener('keydown',e=>{if(!e.repeat&&(e.code==='KeyB'||(e.target===chip&&e.key==='Enter')))switchForm()});
 refresh()
})();
