(function(){
 const chip=document.querySelector('.id'),heading=chip.querySelector('h1'),bar=chip.querySelector('.micro').firstChild,badge=chip.querySelector('.emblem'),mark=document.querySelector('article>.micro'),grid=$('grid'),hint=$('hint');
 const help=[...document.querySelectorAll('#overlay article>p')];
 const old={badge:badge.innerHTML,button:buttons.map(b=>[b.querySelector('span').textContent,b.querySelector('path').getAttribute('d')]),lev:$('levitate')?.innerHTML};

 const opciones=opcionesPersonajes();
 const busca=(id,forma)=>{const i=opciones.findIndex(o=>o.id===id&&(o.forma??null)===(forma??null));return i<0?opciones.findIndex(o=>o.id===id):i};
 let slot=busca(idJugador(),seleccion.forma);
 function controles(ficha){
  const vuela=ficha.capacidades.levita||ficha.capacidades.vuela,saludo=actorJugador().saludo,accion=vuela?'Levitar':saludo?.nombre||'Saludo';
  const nombre=id=>ATQ(id).nombre;
  const entries=mobile?[
   ['Joystick','Desliza para caminar o correr.'],['Cámara','Arrastra para girar y pellizca para acercar.'],
   ['Mira','Apunta con el centro de la pantalla.'],['Salto',vuela?'Mantén para planear.':'Toca para saltar.'],
   ['Esquiva','Impúlsate en cualquier dirección.'],[accion,vuela?'Activa o desactiva la levitación.':saludo?.ayuda||'Saluda mientras estás quieto.'],
   [ATQ('jab').boton,'Mantén para encadenar cinco golpes.'],[ATQ('orb').boton,nombre('orb')+' · carga y suelta.'],
   [ATQ('ray').boton,nombre('ray')+' · mantén pulsado.'],[ATQ('wave').boton,nombre('wave')],['Cargar','Mantén para recargar.']
  ]:[
   ['WASD','Moverse'],['Ratón','Girar la cámara'],['Espacio',vuela?'Saltar · mantener para planear':'Saltar'],
   ...(vuela?[['Espacio ×2','Activar o desactivar levitación']]:[]),
   ['Mayús','Mantener para correr o tocar para esquivar'],['Z','Esquivar'],['I','Mantener la guardia'],['O','Cambiar de escenario'],['T','Aparecer o quitar al rival'],
   ['J / Clic izq.','Combo de cinco golpes'],...(ficha.capacidades.golpesSueltos===false?[]:[['K / L',nombre('kick')+' / '+nombre('tail')]]),
   ['Q',nombre('orb')+' · cargar y soltar'],['E / Clic der.',nombre('ray')+' · mantener'],['R',nombre('wave')],['X','Recargar · mantener'],
   ...(vuela?[]:[['F',accion]]),['Rueda','Acercar o alejar'],['V','Cambiar vista'],['B','Cambiar de personaje'],['N','Elegir ataques'],['C','Centrar'],['G','Gráficos'],['Esc','Pausa']
  ];
  grid.replaceChildren();
  for(const [k,v] of entries){
   const row=document.createElement('div'),key=document.createElement(mobile?'strong':'kbd');
   key.textContent=k;row.append(key,v);grid.append(row)
  }
  if(mobile){
   const lev=$('levitate');
   lev.innerHTML=vuela||!saludo?old.lev:saludo.icono+'<span>'+saludo.nombre+'</span>';
   lev.setAttribute('aria-label',accion);
   hint.textContent='Toca el nombre para cambiar de personaje'
  }else{
   hint.innerHTML='<b>WASD</b> Mover<span>·</span><b>Clic izq.</b> Combo<span>·</span><b>Clic der.</b> <i></i><span>·</span><b>I</b> Guardia<span>·</span><b>T</b> Rival';
   hint.querySelector('i').textContent=nombre('ray')
  }
  help.forEach((p,i)=>p.textContent=i?'Cambia de personaje desde la pausa o tocando su nombre.':mobile?'Mantén el ataque físico para el combo o el rayo para disparar.':'Clic izquierdo o J para el combo. Mantén el derecho o E para '+nombre('ray')+'.')
 }
 function refresh(){
  // Aspecto de la interfaz: el propio del personaje o, si no tiene, uno con el color de su ficha
  const raiz=document.documentElement,cara=PRESENTACION[idJugador()]||{clase:'tema-ficha',insignia:'<circle cx="32" cy="32" r="25" fill="var(--tema)"/><circle cx="32" cy="32" r="13" fill="#fff8"/>'};
  raiz.classList.remove('tema-ficha',...Object.values(PRESENTACION).map(p=>p.clase).filter(Boolean));
  if(cara.clase)raiz.classList.add(cara.clase);
  raiz.style.setProperty('--tema',fichaJugador().color);
  datosSkills();
  const ficha=fichaJugador(),label=ficha.nombre.toUpperCase(),e=ficha.efectos;
  heading.firstChild.textContent=label+' ';
  $('formName').textContent=ficha.etiqueta??ficha.altura.toFixed(2).replace('.',',')+' m · '+ficha.capacidades.masa+' kg';
  badge.innerHTML=cara.insignia||old.badge;
  bar.nodeValue=ficha.energia+' ';
  mark.textContent=label+'  /  ARENA';
  const siguiente='Cambiar a '+opciones[(slot+1)%opciones.length].nombre;
  chip.setAttribute('aria-label',siguiente);$('swap').textContent=siguiente+(mobile?'':'  (B)');
  controles(ficha);
  buttons.forEach((b,i)=>{
   b.querySelector('span').textContent=ATQ(skills[i][2]).boton||old.button[i][0];
   b.title=skills[i][1];b.setAttribute('aria-label',b.title);
   b.querySelector('path').setAttribute('d',cara.iconos?.[i]||old.button[i][1])
  });
  const ret=$('reticle');
  ret.style.setProperty('--mira',e.mira);ret.style.setProperty('--mira-brillo',e.brilloMira);ret.style.setProperty('--mira-on',e.alApuntar);
  colorRayo(beamGroup,efectosJugador());
  flash.color.setHex(colorDatos(ficha.color));
  const activo=actorJugador();
  activo.setForma(seleccion.forma);
  const raices=new Set(Object.values(actoresJugador).map(a=>a.raiz));
  player.children.forEach(o=>o.visible=raices.has(o)?o===activo.raiz:activo.raiz===player);
  player.scale.setScalar(activo.escala?.()??1);
  player.updateMatrixWorld(true);activo.ajusta?.();
  for(const actor of Object.values(actoresJugador))actor.reset();
  mundo.alCambiar?.(ficha)
 }
 const switchForm=()=>{if(!mundo.fijo?.())pasaA((slot+1)%opciones.length)};
 function pasaA(n){
  if(rival.ruta()){say('Termina la ruta para cambiar de personaje',1.2);return}
  actorJugador().stopEffects();actorJugador().sale();slot=n;seleccion=opciones[slot];
  action=queue=null;combo=comboTime=0;chargeMix=0;levitate=false;lastSpace=-1e9;joyTime=-100;energy=100;cd.fill(0);guardia.reinicia();clearControls();tracePath.length=0;held.visible=beamGroup.visible=false;
  magiaHada.limpia();balls.splice(0).forEach(b=>remove(b.o));fx.splice(0).forEach(f=>remove(f.o));embers.forEach(e=>e.life=0);
  $('levitate')?.classList.remove('on');refresh();fractures.reset();resetOrbit();
  cuerpoJugador.bajo=0;cuerpoJugador.objetivo=null;pos.y=floorY();vy=preparaSalto=flight=phase=run=airTime=0;vel.set(0,0,0);
  const limite=fichaJugador().cuerpo.limiteSala;mundo.limita(pos,limite)
  say(mundo.nombre?.()??seleccion.nombre,.95);
  actorJugador().entra()
 }
 chip.title='Cambiar de personaje (B)';chip.setAttribute('role','button');chip.tabIndex=0;
 chip.onclick=$('swap').onclick=switchForm;
 addEventListener('keydown',e=>{if(!e.repeat&&(e.code==='KeyB'||(e.target===chip&&e.key==='Enter')))switchForm()});
 eligePersonaje=(id,forma)=>{const n=busca(id,forma);if(n<0)return false;if(n!==slot)pasaA(n);return true};
 refrescaPersonaje=refresh;refresh()
})();
