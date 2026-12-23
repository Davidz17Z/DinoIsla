// Pantallas de la partida: «Continuar / Nueva partida» al abrir el juego y el apartado «Partida» de la pausa.
(()=>{
 document.head.insertAdjacentHTML('beforeend',`<style>
 #partidaBotones2:empty,#partidaBotones:empty{display:none}#partida textarea{display:block;width:100%;min-height:52px;height:104px;flex:0 1 auto;box-sizing:border-box;margin:0 0 10px;padding:10px;resize:none;user-select:text;-webkit-user-select:text;touch-action:auto}#partida .panel>*{flex-shrink:0}#partida .panel>:is(.lista,textarea){flex-shrink:1}#partida.portada .lista{overflow:visible}
 #partida.recien,#partida.recien *{animation:none!important}
 #partida .aviso:empty{display:none}#partida .aviso{min-height:1.4em;margin:8px 0 0;color:var(--oro);font:500 19px/1.35 var(--texto)}
 /* La portada: el nombre y las opciones, sobre el paisaje */
 #partida.portada{background:linear-gradient(90deg,#0c1738d9,#0c173899 32%,#0c173800 72%)}#partida.portada .curva{display:none}#partida.portada .panel{justify-content:center;width:min(640px,100%)}.aventura #partida.portada .panel h2{font-size:clamp(54px,15vh,112px);line-height:1;text-shadow:var(--sombra)}#partida.portada header{margin-bottom:clamp(8px,2.4vh,18px)}#partida.portada p{text-shadow:var(--sombra);margin-bottom:clamp(8px,4vh,34px)}#partida.portada .lista button{max-width:min(100%,15em);text-shadow:var(--sombra)}#partida.portada .lista button:focus{text-shadow:none}#partida.portada .aviso{display:none}
 #partidaAbre{display:none}
 #guardado{position:absolute;right:max(24px,env(safe-area-inset-right));bottom:max(20px,env(safe-area-inset-bottom));display:flex;align-items:center;gap:9px;color:var(--crema);font:500 18px/1.2 var(--texto);text-shadow:var(--sombra);pointer-events:none;opacity:0;transition:opacity .5s}#guardado.on{opacity:1}#guardado.mal{color:#ffb3a0}.touch #guardado{left:0;right:0;justify-content:center}
 @media(orientation:portrait){#partida.portada{background:linear-gradient(#0c173866,#0c173899 45%,#0c1738e6)}#partida.portada .panel{justify-content:flex-end}.aventura #partida.portada .panel h2{font-size:clamp(50px,17vw,92px)}}
 </style>`);
 const caja=document.createElement('div'),chip=document.createElement('div');caja.id='partida';caja.hidden=true;caja.setAttribute('role','dialog');caja.setAttribute('aria-modal','true');caja.setAttribute('aria-labelledby','partidaTitulo');
 caja.innerHTML='<section class="panel">'+ESTILO.curva+'<header><h2 id="partidaTitulo"></h2></header><p id="partidaTexto"></p><div class="lista" id="partidaBotones"></div><textarea id="partidaCodigo" hidden spellcheck="false" aria-label="Código de la partida"></textarea><div class="lista" id="partidaBotones2"></div><div class="aviso" id="partidaAviso" role="status"></div></section>';
 chip.id='guardado';document.body.append(caja);$('hud').append(chip);
 const archivo=document.createElement('input');archivo.type='file';archivo.accept='.json,.txt,application/json,text/plain';archivo.hidden=true;caja.append(archivo);
 const aviso=t=>$('partidaAviso').textContent=t,dura=s=>s<60?'menos de un minuto':s<3600?Math.round(s/60)+' min':Math.floor(s/3600)+' h '+Math.round(s%3600/60)+' min';
 const hace=t=>{const s=(Date.now()-t)/1000;return s<8?'ahora mismo':s<60?'hace '+Math.round(s)+' s':s<3600?'hace '+Math.round(s/60)+' min':s<86400?'hace '+Math.round(s/3600)+' h':'el '+new Date(t).toLocaleDateString('es')};
 const resumen=d=>{const n=prota.llama(d.personaje,d.forma,d.historia),t=dura(d.tiempo)+' de viaje';return (n?n+', '+t:t[0].toUpperCase()+t.slice(1))+'. '+d.lugares.length+' de '+bosque.total+' lugares'};
 const pon=(donde,lista)=>$(donde).replaceChildren(...lista.filter(Boolean).map(([t,hace,clase])=>{const b=document.createElement('button');b.type='button';b.textContent=t;if(clase)b.className=clase;b.onclick=hace;return b}));
 function pantalla(titulo,texto,botones,botones2=[],codigo=false,portada=false){
  caja.classList.remove('recien');caja.classList.toggle('portada',portada);caja.classList.toggle('ya',!$('overlay').hidden);const seguido=!caja.hidden&&!portada,clases=()=>caja.firstElementChild.classList.toggle('muchas',botones.length>4||codigo);if(seguido){ESTILO.estira(caja.firstElementChild,clases);ESTILO.anima([$('partidaTitulo'),$('partidaTexto')])}else clases();$('partidaTitulo').textContent=titulo;$('partidaTexto').textContent=texto;pon('partidaBotones',botones);pon('partidaBotones2',botones2);$('partidaCodigo').hidden=!codigo;$('partidaCodigo').value='';aviso('');caja.hidden=false;clearControls();
  ($('partidaBotones').firstElementChild||$('partidaBotones2').firstElementChild)?.focus({preventScroll:true})
 }
 const juega=()=>{caja.hidden=true;togglePause(false)},cierra=()=>{caja.hidden=true};
 // ---- al abrir el juego ----
 // La escena de la caída. Preparar sus dibujos tarda un momento: antes se pone la pantalla en negro
 const escena=o=>{const d=o?.vuelve?partida.foto():null;partida.espera(true);unlock();caja.hidden=true;cine.velo.negro=1;cine.alPintar?.();togglePause(false);setTimeout(()=>caida.empieza({vuelve:d}),60)};
 const portada=()=>{
  // Todavía no ha caído nadie: detrás solo se ve el mapa
  partida.espera(true);player.visible=false;const v=MAPA.portada;pos.set(v.x,floorY(),v.z);vel.set(0,0,0);camYaw=v.giro;pitch=camPitch=v.alza;dist=v.lejos;snapCamera=true;
  pantalla('Aventura','Empieza con una escena. Mejor con sonido.',[['Empezar',()=>{partida.cambia(null);marcador();escena()},'si'],['Empezar sin la escena',()=>{player.visible=true;partida.cambia(null);marcador();juega()}]],[],false,true)};
 const inicio=()=>{const d=partida.hayGuardada;pantalla('Aventura',resumen(d)+'. Guardada '+hace(d.guardada)+'.',[['Continuar',()=>{partida.continua();juega()},'si'],['Nueva partida',()=>nueva(inicio)]],[],false,true)};
 function nueva(vuelve){
  pantalla('¿Empezar de nuevo?','Volverás al principio, sin lugares descubiertos. La partida de ahora no se pierde: podrás recuperarla desde el menú hasta que empieces otra.',
   [['Sí, empezar de nuevo',()=>{partida.cambia(null);marcador();escena()},'mal'],['No, volver',vuelve]])
 }
 // ---- desde la pausa ----
 function menu(){
  const v=partida.anterior;partida.guarda();
  pantalla('Partida',partida.fallo?'Este navegador no deja guardar aquí. Copia el código antes de salir y cárgalo al volver.':resumen(partida.foto())+'. Se guarda sola.',
   [['Volver',cierra,'si'],['Guardar ahora',()=>aviso(partida.guarda()?'Partida guardada.':'No se ha podido guardar en este navegador.')],['Llevar a otro sitio',llevar],['Nueva partida',()=>nueva(menu)],['Ver la escena del principio',()=>escena({vuelve:true})],v&&['Recuperar la anterior ('+dura(v.tiempo)+')',()=>{partida.cambia(v);marcador();juega()}]])
 }
 // Cada navegador guarda lo suyo: para pasar la partida del PC al móvil, o a otra versión del juego, va como texto o como archivo
 function llevar(){
  pantalla('Llevar la partida','Pega este código en el otro juego, o pon aquí el suyo y pulsa «Cargar».',[],[['Copiar',copia,'si'],['Cargar',()=>carga($('partidaCodigo').value)],['Guardar archivo',baja],['Abrir archivo',()=>archivo.click()],['Volver',menu]],true);
  $('partidaCodigo').value=JSON.stringify(partida.foto())
 }
 async function copia(){
  const t=$('partidaCodigo');t.value=JSON.stringify(partida.foto());t.focus();t.select();let ok=false;try{ok=document.execCommand('copy')}catch{}
  if(!ok)try{await navigator.clipboard.writeText(t.value);ok=true}catch{}
  aviso(ok?'Copiado. Pégalo donde quieras.':'Mantén pulsado el texto para copiarlo.')
 }
 function carga(texto){
  const d=partida.revisa(texto);
  if(!d){aviso('Eso no es una partida de este juego.');SONIDOS.toca('mal');return}
  if(d.futura){aviso('Es de una versión más nueva del juego: ábrela con esa.');return}
  pantalla('¿Cargar esta partida?',resumen(d)+'. La de ahora se aparta y podrás recuperarla.',[['Sí, cargar',()=>{partida.cambia(d);marcador();juega()},'si'],['No, volver',llevar]])
 }
 function baja(){
  const a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(partida.foto(),null,1)],{type:'application/json'}));a.href=u;a.download='partida-aventura.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),4000);aviso('Mira en tus descargas: partida-aventura.json')
 }
 archivo.onchange=async()=>{const f=archivo.files[0];archivo.value='';if(!f)return;if(f.size>1e6){aviso('Ese archivo es demasiado grande para ser una partida.');return}carga(await f.text())};
 const marcador=()=>mundo.alDescubrir?.(bosque.vistos.size,bosque.total);
 $('swap').insertAdjacentHTML('beforebegin','<button id="partidaAbre" type="button">Partida: guardar, llevar o empezar otra</button>');$('partidaAbre').onclick=menu;
 // Con una de estas pantallas abierta, el teclado es suyo
 for(const tipo of ['keydown','keyup'])addEventListener(tipo,e=>{if(caja.hidden)return;e.stopImmediatePropagation();if(tipo==='keydown'&&ESTILO.mueve(caja,e))return;if(tipo==='keydown'&&e.code==='Escape'&&partida.activa&&!$('overlay').hidden){e.preventDefault();SONIDOS.toca('vuelve');cierra()}},true);
 ESTILO.señala(caja);
 for(const tipo of ['mousemove','pointermove','wheel'])addEventListener(tipo,e=>{if(!caja.hidden)e.stopImmediatePropagation()},true);
 // Aviso discreto: solo se ve al descubrir algo, al guardar a mano o si falla (no cada pocos segundos)
 let quita=0,vistos=bosque.vistos.size,falló=false;
 partida.alGuardar=ok=>{
  const nuevo=bosque.vistos.size!==vistos;vistos=bosque.vistos.size;if(ok&&!nuevo&&!falló||!ok&&falló)return;falló=!ok;
  if(!nuevo)SONIDOS.toca(ok?'guarda':'mal');chip.innerHTML=ok?ESTILO.estrella()+'Guardado':'Aquí no se puede guardar: copia tu partida desde el menú';chip.className=ok?'on':'on mal';clearTimeout(quita);quita=setTimeout(()=>chip.classList.remove('on'),ok?1800:6000)
 };
 const pausa=$('overlay'),mira=new MutationObserver(ESTILO.enMenu);for(const x of [pausa,caja])mira.observe(x,{attributes:true,attributeFilter:['hidden']});new MutationObserver(()=>{if(!pausa.hidden)partida.guarda()}).observe(pausa,{attributes:true,attributeFilter:['hidden']});
 marcador();partida.hayGuardada?inicio():portada();ESTILO.enMenu();
 // La pantalla de carga se quita cuando la tarjeta gráfica ha terminado de verdad los primeros cuadros, que son los que más tardan
 {
  const gl=renderer.getContext(),fin=Date.now()+25000;let n=0;
  const acaba=s=>{const e=gl.clientWaitSync(s,gl.SYNC_FLUSH_COMMANDS_BIT,0);if(e===gl.TIMEOUT_EXPIRED&&Date.now()<fin)return setTimeout(acaba,40,s);gl.deleteSync(s);window.cargaLista?.()};
  // bucle.js no dibuja hasta que ha medido la pantalla, así que se cuentan los cuadros dibujados y no los refrescos
  const dibuja=santuario.actualiza;santuario.actualiza=dt=>{dibuja(dt);if(++n===2){const s=gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE,0);s?acaba(s):window.cargaLista?.()}};setTimeout(()=>window.cargaLista?.(),25000)
 }
 partida.alLlegar=()=>{player.visible=true;marcador();inicio()}
})();
