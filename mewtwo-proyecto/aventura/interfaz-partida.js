// Pantallas de la partida: «Continuar / Nueva partida» al abrir el juego y el apartado «Partida» de la pausa.
(()=>{
 document.head.insertAdjacentHTML('beforeend',`<style>
 #partidaBotones2:empty,#partidaBotones:empty{display:none}#partida textarea{display:block;width:100%;min-height:52px;height:104px;flex:0 1 auto;box-sizing:border-box;margin:0 0 10px;padding:10px;resize:none;user-select:text;-webkit-user-select:text;touch-action:auto}#partida .panel>*{flex-shrink:0}#partida .panel>:is(.lista,textarea){flex-shrink:1}#partida.portada .lista{overflow:visible}
 #partida.recien,#partida.recien *{animation:none!important}
 #partida .aviso:empty{display:none}#partida .aviso{min-height:1.4em;margin:8px 0 0;color:var(--oro);font:500 19px/1.35 var(--texto)}
 /* La portada: el nombre dentro de su órbita y las opciones, sobre el paisaje vivo */
 #partida.portada{background:linear-gradient(90deg,#0b1226d1,#0b12268c 30%,#0b122600 66%)}#partida.portada .curva{display:none}#partida.portada .lista button{white-space:nowrap}#partida.portada .panel{justify-content:center;width:min(760px,100%);padding-left:max(clamp(34px,7vw,110px),calc(env(safe-area-inset-left) + 20px))}.aventura #partida.portada .panel h2{position:relative;font-size:clamp(54px,15vh,112px);line-height:1;text-shadow:0 2px 3px #070c1cd9,0 0 26px #070c1c99}#partida.portada header{position:relative;width:max-content;margin-bottom:clamp(24px,7.4vh,62px)}#partida.portada p{text-shadow:var(--sombra);margin-bottom:clamp(6px,3vh,26px)}#partida.portada .lista{max-width:26em}#partida.portada .lista button{text-shadow:var(--sombra)}#partida.portada .lista button:focus .nudo{text-shadow:none}#partida.portada .aviso{display:none}
 .logo{position:absolute;left:-13%;top:50%;width:126%;height:auto;transform:translateY(-50%);overflow:visible;fill:var(--crema);stroke:none;pointer-events:none;filter:drop-shadow(0 1px 2px #070c1c99)}#partida:not(.portada) .logo{display:none}.logo .astro{fill:var(--oro);offset-path:path('M300 28C470 14 596 52 604 104 612 162 470 208 300 212 130 216 4 180 -4 126 -10 76 130 40 300 28Z');offset-rotate:0deg;animation:orbitaL 38s linear infinite}.logo .chico{animation-delay:-21s;animation-duration:38s;fill:var(--crema)}@keyframes orbitaL{to{offset-distance:100%}}.portada .logo>path:first-child{animation:aparece 1.200s .3s backwards}body.calma .logo .astro{animation-play-state:paused}
 #partidaAbre{display:none}
 @media(orientation:portrait){#partida.portada{background:linear-gradient(#0b122659,#0b12268c 45%,#0b1226e6)}#partida.portada .panel{justify-content:flex-end;padding-left:34px}.aventura #partida.portada .panel h2{font-size:clamp(50px,17vw,92px)}}
 </style>`);
 const caja=document.createElement('div'),chip=document.createElement('div');caja.id='partida';caja.hidden=true;caja.setAttribute('role','dialog');caja.setAttribute('aria-modal','true');caja.setAttribute('aria-labelledby','partidaTitulo');
 caja.innerHTML='<section class="panel">'+ESTILO.curva+'<header><svg class="logo" viewBox="0 0 600 230" aria-hidden="true"><path d="'+TRAZO.pincel([[372,22],[180,34],[34,78],[2,126],[54,176],[210,208],[380,206],[540,170],[602,112]],9,'h',9)+'"/><path class="astro" d="'+TRAZO.estrella(0,0,26)+'"/><path class="astro chico" d="'+TRAZO.estrella(0,0,10)+'"/></svg><h2 id="partidaTitulo"></h2></header><p id="partidaTexto"></p><div class="lista" id="partidaBotones"></div><textarea id="partidaCodigo" hidden spellcheck="false" aria-label="Código de la partida"></textarea><div class="lista" id="partidaBotones2"></div><div class="aviso" id="partidaAviso" role="status"></div></section>';
 chip.id='guardado';document.body.append(caja);$('hud').append(chip);
 const archivo=document.createElement('input');archivo.type='file';archivo.accept='.json,.txt,application/json,text/plain';archivo.hidden=true;caja.append(archivo);
 const aviso=t=>$('partidaAviso').textContent=t,dura=s=>s<60?'menos de un minuto':s<3600?Math.round(s/60)+' min':Math.floor(s/3600)+' h '+Math.round(s%3600/60)+' min';
 const hace=t=>{const s=(Date.now()-t)/1000;return s<8?'ahora mismo':s<60?'hace '+Math.round(s)+' s':s<3600?'hace '+Math.round(s/60)+' min':s<86400?'hace '+Math.round(s/3600)+' h':'el '+new Date(t).toLocaleDateString('es')};
 const resumen=d=>{const n=prota.llama(d.personaje,d.forma,d.historia),t=dura(d.tiempo)+' de viaje';return (n?n+', '+t:t[0].toUpperCase()+t.slice(1))+'. '+d.lugares.length+' de '+partida.total+' lugares'+(d.donde?'. En la cueva':'')};
 const ICONO=[[/^(Empezar$|Continuar)/,'poder'],[/^Empezar sin/,'correr'],[/^Salir/,'salir'],[/^Volver|^No,/,'volver'],[/^Guardar ahora/,'partida'],[/^Guardar arch/,'bajar'],[/^Llevar|^Copiar/,'letra'],[/^Nueva|Recuperar|de nuevo/,'repetir'],[/escena/,'camara'],[/Cargar|cargar/,'si'],[/^Abrir/,'mochila']];
 const pon=(donde,lista)=>{$(donde).replaceChildren(...lista.filter(Boolean).map(([t,hace,clase])=>{const b=document.createElement('button');b.type='button';b.textContent=t;if(clase==='mal')b.dataset.tono='mal';b.onclick=hace;return ESTILO.viste(b,ICONO.find(q=>q[0].test(t))?.[1])}));ESTILO.orbita($(donde),$(donde).offsetHeight*.11)};
 function pantalla(titulo,texto,botones,botones2=[],codigo=false,portada=false){
  caja.classList.remove('recien');caja.classList.toggle('portada',portada);caja.classList.toggle('ya',!$('overlay').hidden);const seguido=!caja.hidden&&!portada,clases=()=>caja.firstElementChild.classList.toggle('muchas',botones.length>4||codigo);if(seguido){ESTILO.estira(caja.firstElementChild,clases);ESTILO.anima([$('partidaTitulo'),$('partidaTexto')])}else clases();$('partidaTitulo').textContent=titulo;$('partidaTexto').textContent=texto;$('partidaCodigo').hidden=!codigo;$('partidaCodigo').value='';aviso('');caja.hidden=false;pon('partidaBotones',botones);pon('partidaBotones2',botones2);clearControls();
  ($('partidaBotones').firstElementChild||$('partidaBotones2').firstElementChild)?.focus({preventScroll:true})
 }
 const juega=()=>{caja.hidden=true;togglePause(false)},cierra=()=>{caja.hidden=true};
 // ---- al abrir el juego ----
 // La escena de la caída. Preparar sus dibujos tarda un momento: antes se pone la pantalla en negro
 const escena=o=>{if(NOCHE&&!o?.vuelve){VIAJES.recarga('escena');return}const d=o?.vuelve?partida.foto():null;partida.espera(true);unlock();caja.hidden=true;cine.velo.negro=1;cine.alPintar?.();togglePause(false);setTimeout(()=>caida.empieza({vuelve:d}),60)};
 // Seguir la partida. Si se cerró a mitad de una escena de la historia, por el plano en el que iba (punto.js)
 const continua=()=>{partida.continua();if(!PUNTO.hay)return juega();unlock();caja.hidden=true;cine.velo.negro=1;cine.alPintar?.();togglePause(false);setTimeout(()=>{if(!PUNTO.sigue()){cine.velo.negro=0;cine.alPintar?.()}},60)};
 const salida=()=>window.APP_AVENTURA?.sal?[['Salir del juego',()=>window.APP_AVENTURA.sal()]]:[];   // en el programa de PC
 const portada=()=>{
  // Todavía no ha caído nadie: detrás solo se ve el mapa
  partida.espera(true);player.visible=false;const v=MAPA.portada;pos.set(v.x,floorY(),v.z);vel.set(0,0,0);camYaw=v.giro;pitch=camPitch=v.alza;dist=v.lejos;snapCamera=true;
  pantalla('Aventura','Empieza con una escena. Mejor con sonido.',[['Empezar',()=>{partida.cambia(null);marcador();escena()},'si'],['Empezar sin la escena',()=>{player.visible=true;partida.cambia(null);marcador();juega()}],...salida()],[],false,true)};
 const inicio=()=>{const d=partida.hayGuardada;pantalla('Aventura',resumen(d)+'. Guardada '+hace(d.guardada)+'.',[['Continuar',continua,'si'],['Nueva partida',()=>nueva(inicio)],...salida()],[],false,true)};
 function nueva(vuelve){
  pantalla('¿Empezar de nuevo?','Volverás al principio, sin lugares descubiertos. La partida de ahora no se pierde: podrás recuperarla desde el menú hasta que empieces otra.',
   [['Sí, empezar de nuevo',()=>{if(DENTRO){VIAJES.deCero();return}partida.cambia(null);marcador();escena()},'mal'],['No, volver',vuelve]])
 }
 // ---- desde la pausa ----
 function menu(){
  const v=partida.anterior;partida.guarda();
  pantalla('Partida',partida.fallo?'Este navegador no deja guardar aquí. Copia el código antes de salir y cárgalo al volver.':resumen(partida.foto())+'. Se guarda sola.',
   [['Volver',cierra,'si'],['Guardar ahora',()=>aviso(partida.guarda()?'Partida guardada.':'No se ha podido guardar en este navegador.')],['Llevar a otro sitio',llevar],['Nueva partida',()=>nueva(menu)],!DENTRO&&!NOCHE&&['Ver la escena del principio',()=>escena({vuelve:true})],v&&['Recuperar la anterior ('+dura(v.tiempo)+')',()=>{if(!partida.cambia(v))return;marcador();juega()}]])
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
  pantalla('¿Cargar esta partida?',resumen(d)+'. La de ahora se aparta y podrás recuperarla.',[['Sí, cargar',()=>{if(!partida.cambia(d))return;marcador();juega()},'si'],['No, volver',llevar]])
 }
 function baja(){
  const texto=JSON.stringify(partida.foto(),null,1);if(window.APP_AVENTURA?.guarda){window.appAvisa=aviso;window.APP_AVENTURA.guarda('partida-aventura.json',texto);return}
  const a=document.createElement('a'),u=URL.createObjectURL(new Blob([texto],{type:'application/json'}));a.href=u;a.download='partida-aventura.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),4000);aviso('Mira en tus descargas: partida-aventura.json')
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
  if(!nuevo)SONIDOS.toca(ok?'guarda':'mal');chip.innerHTML=ok?TRAZO.icono('poder')+'Guardado':'Aquí no se puede guardar: copia tu partida desde el menú';chip.className=ok?'on':'on mal';clearTimeout(quita);quita=setTimeout(()=>chip.classList.remove('on'),ok?1800:6000)
 };
 const pausa=$('overlay'),mira=new MutationObserver(ESTILO.enMenu);for(const x of [pausa,caja])mira.observe(x,{attributes:true,attributeFilter:['hidden']});new MutationObserver(()=>{if(!pausa.hidden)partida.guarda()}).observe(pausa,{attributes:true,attributeFilter:['hidden']});
 marcador();const deVuelta=IMAGEN.vuelve(),viaje=VIAJES.llega;if(viaje==='escena')escena();else if(viaje==='sigue'&&partida.hayGuardada){partida.continua();juega()}else if(!partida.hayGuardada)portada();else if(deVuelta)pantalla('Gráficos aplicados','Sigues justo donde estabas.',[['Seguir',continua,'si']]);else inicio();ESTILO.enMenu();
 // La pantalla de carga se quita cuando la tarjeta gráfica ha terminado de verdad los primeros cuadros, que son los que más tardan
 {
  const gl=renderer.getContext(),fin=Date.now()+25000;let n=0;
  const acaba=s=>{const e=gl.clientWaitSync(s,gl.SYNC_FLUSH_COMMANDS_BIT,0);if(e===gl.TIMEOUT_EXPIRED&&Date.now()<fin)return setTimeout(acaba,40,s);gl.deleteSync(s);window.cargaLista?.()};
  // bucle.js no dibuja hasta que ha medido la pantalla, así que se cuentan los cuadros dibujados y no los refrescos
  const dibuja=santuario.actualiza;santuario.actualiza=dt=>{dibuja(dt);if(++n===2){ESCAPARATE.retrato(idJugador(),seleccion.forma??null);const s=gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE,0);s?acaba(s):window.cargaLista?.()}};setTimeout(()=>window.cargaLista?.(),25000)
 }
 // La portada respira: la cámara va y viene muy despacio, y al empezar vuelve a su sitio
 {let t=0,desde=null;const dibuja=santuario.actualiza;santuario.actualiza=dt=>{const si=!caja.hidden&&caja.classList.contains('portada')&&!GUI.calma;if(si){desde??=camYaw;t+=dt;camYaw=desde+.16*Math.sin(t*.09)}else if(desde!==null){camYaw=desde;desde=null;t=0}dibuja(dt)}}
 partida.alLlegar=()=>{if(!caja.hidden&&!caja.classList.contains('portada'))return marcador();player.visible=true;marcador();inicio()}
})();
