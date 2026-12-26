// Pantalla del juego de aventura: quita lo del combate y deja lo de explorar. Va después de selector-personaje.js.
(()=>{
 document.title='Aventura · '+(DENTRO?MAPA.nombre:'El bosque');
 const chip=document.querySelector('.id'),info=document.createElement('div');info.className='micro';info.id='lugares';chip.querySelector('h1').after(info);
 mundo.alDescubrir=(n,total)=>{info.textContent='LUGARES '+n+' / '+total};mundo.alDescubrir(bosque.vistos.size,bosque.total);
 // Un lugar nuevo: su nombre en grande, sobre la imagen
 $('hud').insertAdjacentHTML('beforeend','<div id="lugar" role="status" hidden>'+HUD.cielo+'<strong></strong><small></small></div>');
 const lugar=$('lugar');lugar.onanimationend=e=>{if(e.target===lugar)lugar.hidden=true};
 mundo.alLlegar=(nombre,nuevo)=>{if(document.body.classList.contains('en-menu'))return;if(!nuevo){say(nombre,1.6);return}cartel(nombre,bosque.vistos.size+' de '+bosque.total+' lugares');SONIDOS.toca('descubre')};
 const cartel=(grande,debajo)=>{lugar.querySelector('strong').textContent=grande;lugar.querySelector('small').textContent=debajo;lugar.hidden=true;void lugar.offsetWidth;lugar.hidden=false};
 mundo.alNombrar=n=>cartel(n,'Así te llaman');   // al terminar la conversación en la que le ponen nombre
 function textos(f){
  const lev=f.capacidades.levita||f.capacidades.vuela,saludo=actorJugador().saludo;
  const N=ENTRADAS.nombre,filas=ENTRADAS.aparato==='mando'?[['Palanca izq.','Moverse'],['Palanca der.','Girar la cámara'],[N('salta'),lev?'Saltar. Mantener, subir volando':'Saltar. Mantener, saltar más'],[N('esquiva'),'Impulso'],[N('corre'),'Correr'],...(lev?[[N('baja'),'Bajar volando']]:[]),[N('habla'),'Hablar o mirar'],[N('centra'),'Cámara a la espalda'],[N('pausa'),'Menú']]:mobile?[['Palanca','Un poco, caminar; hasta el borde, trotar; más allá, correr.'],['Cámara','Arrastra para girar y pellizca para acercar.'],['Saltar',lev?'Mantén para subir volando. Deslízalo hacia abajo para bajar. Dos toques: flotar o dejarse caer.':'Mantén para saltar más alto.'],['Impulso','En la dirección en la que vas.'],...(lev?[]:[[saludo?.nombre||'Saludo','Aparece cuando te quedas quieto.']]),['Hablar','Acércate a alguien o a algo y toca el botón que aparece.']]
   :[['WASD','Moverse'],['Ratón','Girar la cámara'],[N('salta'),lev?'Saltar. Mantén para subir volando':'Saltar. Mantén para saltar más'],[N('esquiva'),'Mantenida, correr; un toque, impulso'],...(lev?[[N('baja'),'Bajar volando'],['Espacio ×2','Flotar o dejarse caer']]:[['F',saludo?.nombre||'Saludar']]),[N('habla'),'Hablar o mirar (cerca de alguien)'],['Rueda','Acercar o alejar'],[N('centra'),'Cámara a la espalda'],...(prota.prueba?[['B','Cambiar de personaje']]:[]),['G','Ajustes'],['P','Mostrar u ocultar los FPS'],['M','Sonido'],['Tab','Mapa'],['Esc','Menú']];
  mundo.mandos?.(filas);
  if(!mobile)$('hint').innerHTML='<kbd>WASD</kbd> Mover<span></span><kbd>'+N('esquiva')+'</kbd> Correr<span></span><kbd>'+N('salta')+'</kbd> '+(lev?'Volar':'Saltar')+'<span></span><kbd>Tab</kbd> Mapa<span></span><kbd>Esc</kbd> Menú';else if($('rapido'))HUD.viste()
 }
 mundo.alCambiar=f=>{textos(f);HUD.viste()};textos(fichaJugador());ENTRADAS.alCambiar(q=>{if((q==='aparato'||q==='teclas'||q==='todo')&&!PELEA.activa)textos(fichaJugador())});
 // Contador de FPS: cuadros dibujados en el último medio segundo y, en pequeño, el peor momento (para ver los tirones)
 {
  const GUARDA='aventura-ver-fps',caja=document.createElement('div'),peor=document.createElement('small'),num=document.createTextNode('– FPS');caja.id='fps';const graf=document.createElement('canvas'),lapiz=graf.getContext('2d');graf.width=300;graf.height=48;caja.append(num,peor,graf);$('hud').append(caja);
  $('gfxInfo').insertAdjacentHTML('beforebegin','<div class="rows"><label>Contador de FPS<select id="verFps"><option value="0">No</option><option value="1">Sí</option><option value="2">Detallado</option></select></label></div>');
  let modo=0,usado=1;const ver=v=>{modo=v;usado=v||usado;caja.hidden=!v;caja.classList.toggle('detalle',v===2);renderer.info.autoReset=v!==2;$('verFps').value=String(v);try{localStorage.setItem(GUARDA,String(v))}catch{}};
  let v='0';try{v=localStorage.getItem(GUARDA)??'0'}catch{}ver(+v||0);
  $('verFps').onchange=e=>ver(+e.target.value);
  addEventListener('keydown',e=>{if(e.code==='KeyP'&&!e.repeat&&!e.ctrlKey&&!e.metaKey)ver(caja.hidden?usado:0)});
  // El detallado: todo se mide aquí, y lo que no se puede medir se dice. La gráfica solo se cronometra en PC; en móvil se deduce por lo que sobra
  const T5=new Float32Array(300);let i5=0,n5=0,suma=[0,0],r5=0;const ms=x=>x.toFixed(1).replace('.',',')+' ms',miles=x=>x>=1e4?Math.round(x/1e3)+' mil':String(Math.round(x));
  // Los últimos 300 cuadros: cada raya, lo que tardó uno. Las dos líneas son 60 y 30 cuadros por segundo; lo que asoma por arriba es un tirón
  function traza(){lapiz.clearRect(0,0,300,48);for(let k=0;k<n5;k++){const v=T5[(i5+300-n5+k)%300],h=Math.min(48,v*.96);lapiz.fillStyle=v>50?'#ff7d5c':v>20?'#f2c75a':'#8fd6a8';lapiz.fillRect(k,48-h,1,h)}lapiz.fillStyle='#ffffff66';lapiz.fillRect(0,32,300,1);lapiz.fillRect(0,16,300,1)}
  function detalla(f){
   const l=T5.slice(0,n5).sort(),q=k=>l[Math.min(n5-1,Math.floor(n5*k))]||0,R=RENDIMIENTO,m=renderer.info.memory,h=performance.memory,b=mundo.simula&&PELEA.b,g=R.grafica,p=R.procesador,c=q(.5);
   const manda=g?g>p?'la gráfica':'el procesador':p>c*.7?'el procesador':c>1000/45&&p<c*.5?'la gráfica (deducido)':'nada, va sobrado';
   return f+' FPS · cuadro '+ms(c)+'\n5 % peor '+ms(q(.95))+' · 1 % peor '+ms(q(.99))+' · tirones '+R.tirones+'\nprocesador '+ms(p)+' · gráfica '+(g?ms(g):'no se puede medir aquí')+'\nlimita: '+manda+'\ndibujos '+Math.round(suma[0]/r5)+' · triángulos '+miles(suma[1]/r5)+' (con sombras)\nimagen '+canvas.width+' × '+canvas.height+' · '+gfx.preset+' · escalón '+R.paso+'/'+(R.PASOS.length-1)+'\ntexturas '+m.textures+' · mallas '+m.geometries+' · programas '+renderer.info.programs.length+'\n'+(b?'en pelea '+b.luchadores.length+' · ataques en marcha '+b.ataques.length:'personajes '+gente.lista.filter(v=>v.esta).length+', a la vista '+gente.lista.filter(v=>v.actor&&v.sitio.visible).length)+' · partículas '+(b?EFECTOS.usadas+'/'+EFECTOS.TOPE:0)+' · trozos de suelo '+terreno.trozos.filter(t=>t.malla.visible).length+'/'+terreno.trozos.length+(R.calor!=null?' · calor '+R.calor+'/6':'')+(h?' · memoria '+Math.round(h.usedJSHeapSize/1048576)+' MB':'')
  }
  let antes=-1e9,desde=0,n=0,max=0;const dibuja=santuario.actualiza;
  santuario.actualiza=dt=>{   // bucle.js lo llama una vez por cuadro dibujado
   dibuja(dt);const t=performance.now(),d=t-antes;antes=t;if(modo===2){const r=renderer.info.render;suma[0]+=r.calls;suma[1]+=r.triangles;r5++;renderer.info.reset()}if(d>1000){desde=t;n=max=0;return}   // volvía de una pausa
   if(modo===2){T5[i5]=d;i5=(i5+1)%300;n5=Math.min(300,n5+1)}
   n++;max=Math.max(max,d);if(t-desde<500)return;
   const f=Math.round(n*1000/(t-desde));if(modo===2){num.data=detalla(f);peor.textContent='';traza();suma=[0,0];r5=0;caja.className='detalle';desde=t;n=max=0;return}
   num.data=f+' FPS';peor.textContent=', mín '+Math.min(f,Math.round(1000/max))+(RENDIMIENTO.grafica?' · gráfica '+Math.round(RENDIMIENTO.grafica)+' ms':'')+' · procesador '+Math.round(RENDIMIENTO.procesador)+' ms'+(RENDIMIENTO.libre?' · tope del aparato '+Math.round(RENDIMIENTO.libre):'');
   caja.className=f<28?'bajo':f<50?'medio':'';desde=t;n=max=0
  }
 }
 // Medir el equipo: cierra el menú, prueba unos 20 segundos y vuelve con el diagnóstico ya escrito
 {
  const b=document.createElement('button'),nota=document.createElement('div');b.id='mideEquipo';b.textContent='Medir mi equipo (20 s)';$('diagCopia').before(b);nota.id='midiendo';nota.hidden=true;$('hud').append(nota);
  b.onclick=async()=>{
   togglePause(false);if(paused)return;nota.hidden=false;for(const k in keys)keys[k]=false;
   try{await RENDIMIENTO.mideEquipo((i,n,q)=>{nota.textContent='Midiendo '+(i+1)+' de '+n+': '+q+'. No toques nada'})}finally{nota.hidden=true}
   togglePause(true,'GRÁFICOS');for(const c of document.querySelectorAll('.capitulos button'))if(c.textContent==='Pruebas')c.click();$('diagCopia').click()
  }
 }
 // Tarjeta gráfica: si el navegador dibuja sin ella, ningún ajuste basta, así que se avisa
 const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info'),gpu=String((ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))||'desconocida'),INTEGRADA=/intel|iris|uhd|radeon(\(tm\))? (vega \d+ )?graphics/i.test(gpu)&&!/arc|nvidia|rtx|gtx/i.test(gpu);
 $('gfxInfo').insertAdjacentHTML('afterend','<div class="info" id="gfxGpu"></div>');
 // En los ajustes de gráficos se ve, sin tener que copiar nada, hasta cuánto deja ir el aparato
 $('gfxGpu').insertAdjacentHTML('afterend','<div id="gfxTope" class="info"></div>');RENDIMIENTO.alMedir=()=>{const f=Math.round(RENDIMIENTO.libre);$('gfxTope').textContent='Sin dibujar nada, este aparato da '+f+' cuadros por segundo'+(f<70?': más de ahí no puede subir ningún ajuste del juego.':'.')+(window.AppAndroid?.pantalla?' Pantalla: '+window.AppAndroid.pantalla()+'.':'')};
 $('gfxOpen').addEventListener('click',()=>{$('gfxGpu').textContent='Tarjeta gráfica: '+gpu+' · '+Math.round(diagnostico.fps)+' FPS'+(RENDIMIENTO.paso?' · calidad bajada sola para ir fluido ('+RENDIMIENTO.paso+' de '+(RENDIMIENTO.PASOS.length-1)+')':'')+(RENDIMIENTO.ajeno?' · Bajar la calidad no lo acelera: lo frena otra cosa (el navegador, el ahorro de batería u otro programa).':'')+(RENDIMIENTO.paso>4&&!LIGERO?' · Prueba la calidad «Baja»: tiene un dibujo propio para gráficas flojas y puede verse más nítida.':'')+(INTEGRADA&&!mobile&&RENDIMIENTO.paso?' · Es la gráfica integrada. Si tu PC tiene otra más potente: Windows → Configuración → Pantalla → Gráficos → tu navegador → Alto rendimiento.':'')});
 if(/swiftshader|llvmpipe|basic render|software/i.test(gpu)){
  const caja=document.createElement('div'),p=document.createElement('p'),b=document.createElement('button');caja.id='sinGpu';caja.setAttribute('role','alert');
  p.textContent=window.APP_AVENTURA?'El juego se está dibujando sin la tarjeta gráfica e irá lento. Actualizar los controladores (drivers) de la tarjeta suele arreglarlo.':'El navegador está dibujando sin la tarjeta gráfica y el juego irá lento. Activa «Usar aceleración por hardware» en los ajustes del navegador (Sistema) y reinícialo.';
  b.textContent='Entendido';b.onclick=()=>caja.remove();b.className='texto';caja.append(p,b);document.body.append(caja)
 }
 if(!mobile)return;
 // Botones del móvil: salto grande y, alrededor, rápido, impulso y saludo o levitar
 $('levitate').insertAdjacentHTML('beforebegin','<button id="rapido" class="minor" aria-label="Rápido"></button>');
 $('jump').classList.add('grande');
 $('levitate').insertAdjacentHTML('beforebegin','<button id="bajar" class="minor" aria-label="Bajar" hidden></button>');
 const bajar=$('bajar');bajar.onpointerdown=e=>{e.preventDefault();bajar.setPointerCapture(e.pointerId);bosque.baja(true)};bajar.onpointerup=bajar.onpointercancel=bajar.onlostpointercapture=()=>bosque.baja(false);
 setInterval(()=>{const c=fichaJugador().capacidades,ver=(c.levita||c.vuela)&&(levitate||pos.y>(c.levita?2:.6));if(bajar.hidden===ver){bajar.hidden=!ver;if(!ver)bosque.baja(false)}},200);
 const rapido=$('rapido');rapido.onpointerdown=e=>{e.preventDefault();if(paused)return;unlock();keys.ShiftLeft=!keys.ShiftLeft;rapido.classList.toggle('on',keys.ShiftLeft)};
 setInterval(()=>rapido.classList.toggle('on',!!keys.ShiftLeft),300);
 // Con pocos botones: correr está en la palanca, bajar en deslizar «Saltar» hacia abajo, flotar en tocarlo dos veces, y el saludo sale al quedarse quieto
 {
  const salto=$('jump');let y0=0,dedo=null,antes=-1e9;const pocos=()=>ENTRADAS.cfg.modo==='pocos',sube=()=>{const c=fichaJugador().capacidades;return c.levita||c.vuela};
  salto.addEventListener('pointerdown',e=>{if(!pocos()||paused)return;dedo=e.pointerId;y0=e.clientY;const t=performance.now();if(sube()&&t-antes<320){const iba=levitate;setLevitate(!levitate);antes=-1e9;if(iba)keys.Space=false}else antes=t});
  salto.addEventListener('pointermove',e=>{if(e.pointerId!==dedo||!pocos()||!sube())return;const d=e.clientY-y0>26;if(d){keys.Space=false;bosque.baja(true)}else bosque.baja(false)});
  for(const t of ['pointerup','pointercancel','lostpointercapture'])salto.addEventListener(t,e=>{if(e.pointerId===dedo){dedo=null;bosque.baja(false)}});
  let quieto=0;setInterval(()=>{quieto=stick.x||stick.z||pos.y>floorY()+.05?0:quieto+1;const p=pocos();document.body.classList.toggle('pocos',p);$('levitate').classList.toggle('aparte',p&&(sube()||quieto<6))},200)
 }
 document.head.insertAdjacentHTML('beforeend','<style>#levitate{transition:opacity .25s}.touch.pocos #pad #levitate.aparte{opacity:0;pointer-events:none;animation:none}.touch.pocos #pad :is(#rapido,#bajar){display:none!important}</style>');
 HUD.viste();
 function coloca(){
  if(ENTRADAS.cfg.modo==='pocos'){if(innerWidth<50)return;TACTIL.ponEn($('jump'),'ligero');TACTIL.ponEn($('evade'),'guardia');TACTIL.ponEn($('levitate'),'poder');TACTIL.ponEn($('rapido'),'salta');return}
  const W=innerWidth,A=innerHeight;if(W<50||A<50)return;
  const a=$('padAnchor').getBoundingClientRect(),h=$('hud').getBoundingClientRect(),u=A>W?clamp(W*.13,44,68):clamp(Math.min(W*.074,A*.142),46,74),M=u*1.45,S=u*.95,cx=a.left-h.left-M/2,cy=a.top-h.top-M/2,R=M/2+S/2+Math.max(7,u*.14);
  const zurdo=ENTRADAS.cfg.mano==='izq',pon=(b,x,y,d)=>Object.assign(b.style,{width:d+'px',height:d+'px',left:(zurdo?h.width-x:x)-d/2+'px',top:y-d/2+'px'});
  pon($('jump'),cx,cy,M);[['rapido',180],['evade',133],['levitate',86]].forEach(([id,g])=>pon($(id),cx+R*Math.cos(g*PI/180),cy-R*Math.sin(g*PI/180),S));
  pon($('bajar'),cx-R-S-Math.max(7,u*.14),cy,S)
 }
 document.body.classList.toggle('pocos',ENTRADAS.cfg.modo==='pocos');TACTIL.alColocar(()=>{coloca();if(typeof PELEA!=='undefined'&&PELEA.activa)PANTALLA_PELEA.rehaz()});TACTIL.coloca();coloca();addEventListener('resize',coloca);new ResizeObserver(coloca).observe($('hud'))
})();
