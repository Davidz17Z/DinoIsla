// Pantallas de la partida: «Continuar / Nueva partida» al abrir el juego y el apartado «Partida» de la pausa.
(()=>{
 document.head.insertAdjacentHTML('beforeend',`<style>
 #partida{position:fixed;inset:0;z-index:70;display:grid;place-items:center;overflow:auto;padding:14px max(14px,env(safe-area-inset-right)) 14px max(14px,env(safe-area-inset-left));background:linear-gradient(#0a1a12a8,#0a1a1266 45%,#0a1a12c4);touch-action:pan-y}
 #partida[hidden],#partida [hidden],#guardado[hidden]{display:none!important}
 #partida section{width:min(430px,100%);padding:24px 26px;border-radius:16px;border:1px solid #cfe39a40;background:linear-gradient(145deg,#21382cf2,#0f1d16f2);box-shadow:0 24px 90px #04120aa8;color:#eef6e2}
 #partida h2{margin:0 0 4px;font-size:23px;letter-spacing:.02em}#partida p{margin:0 0 14px;font-size:14px;line-height:1.45;color:#cfe0c4}
 #partida button{display:block;width:100%;min-height:46px;height:auto;margin:0 0 9px;padding:11px 16px;border-radius:10px;border:1px solid #cfe39a55;background:#1c3125;color:#eef6e2;font:600 15px "Segoe UI",system-ui,sans-serif;cursor:pointer;touch-action:manipulation}
 #partida button:hover,#partida button:focus-visible{background:#2a4a37;outline:2px solid #cfe39a80}#partida button.si{background:#cfe39a;color:#12241b;border-color:#cfe39a}#partida button.si:hover{background:#dcedb2}#partida button.mal{border-color:#ff9b8899;color:#ffc9bd}
 #partida .dos{display:grid;grid-template-columns:1fr 1fr;gap:0 9px}#partida textarea{display:block;width:100%;height:84px;margin:0 0 9px;padding:9px;border-radius:9px;border:1px solid #cfe39a40;background:#0c1811;color:#dfeccf;font:12px/1.35 ui-monospace,Consolas,monospace;resize:none;user-select:text;-webkit-user-select:text;touch-action:auto}
 #partida .aviso{min-height:19px;margin:2px 0 0;font-size:13px;color:#ffe19a}
 #partidaAbre{padding:9px 17px;width:100%;height:auto;margin:0 0 11px;background:#24402f;border-color:#cfe39a66;color:#eef6e2;touch-action:manipulation}article.gfx #partidaAbre,article.atk #partidaAbre{display:none}
 #guardado{position:absolute;left:50%;top:max(10px,env(safe-area-inset-top));transform:translateX(-50%);padding:5px 12px;border-radius:99px;background:#12241bc4;color:#cfe39a;font:600 12px system-ui,sans-serif;pointer-events:none;opacity:0;transition:opacity .4s}#guardado.on{opacity:1}#guardado.mal{color:#ff9b88}
 @media(max-height:480px){#partida section{width:min(640px,100%);padding:14px 18px}#partida h2{font-size:19px}#partida p{margin-bottom:9px;font-size:13px}#partida button{min-height:42px;padding:7px 12px;margin-bottom:7px}#partida textarea{height:52px}#partida .botones{display:grid;grid-template-columns:1fr 1fr;gap:0 9px}}
 </style>`);
 const caja=document.createElement('div'),chip=document.createElement('div');caja.id='partida';caja.hidden=true;caja.setAttribute('role','dialog');caja.setAttribute('aria-modal','true');caja.setAttribute('aria-labelledby','partidaTitulo');
 caja.innerHTML='<section><h2 id="partidaTitulo"></h2><p id="partidaTexto"></p><div class="botones" id="partidaBotones"></div><textarea id="partidaCodigo" hidden spellcheck="false" aria-label="Código de la partida"></textarea><div class="botones" id="partidaBotones2"></div><div class="aviso" id="partidaAviso" role="status"></div></section>';
 chip.id='guardado';document.body.append(caja);$('hud').append(chip);
 const archivo=document.createElement('input');archivo.type='file';archivo.accept='.json,.txt,application/json,text/plain';archivo.hidden=true;caja.append(archivo);
 const aviso=t=>$('partidaAviso').textContent=t,dura=s=>s<60?'menos de un minuto':s<3600?Math.round(s/60)+' min':Math.floor(s/3600)+' h '+Math.round(s%3600/60)+' min';
 const hace=t=>{const s=(Date.now()-t)/1000;return s<8?'ahora mismo':s<60?'hace '+Math.round(s)+' s':s<3600?'hace '+Math.round(s/60)+' min':s<86400?'hace '+Math.round(s/3600)+' h':'el '+new Date(t).toLocaleDateString('es')};
 const nombre=d=>opcionesPersonajes().find(o=>o.id===d.personaje&&(o.forma??null)===d.forma)?.nombre||d.personaje,resumen=d=>nombre(d)+' · '+dura(d.tiempo)+' de juego · '+d.lugares.length+' de '+bosque.total+' lugares';
 const pon=(donde,lista)=>$(donde).replaceChildren(...lista.filter(Boolean).map(([t,hace,clase])=>{const b=document.createElement('button');b.type='button';b.textContent=t;if(clase)b.className=clase;b.onclick=hace;return b}));
 function pantalla(titulo,texto,botones,botones2=[],codigo=false){
  $('partidaTitulo').textContent=titulo;$('partidaTexto').textContent=texto;pon('partidaBotones',botones);pon('partidaBotones2',botones2);$('partidaCodigo').hidden=!codigo;$('partidaCodigo').value='';aviso('');caja.hidden=false;clearControls();
  $('partidaBotones').firstElementChild?.focus({preventScroll:true})
 }
 const juega=()=>{caja.hidden=true;togglePause(false)},cierra=()=>{caja.hidden=true};
 // ---- al abrir el juego ----
 // La escena de la caída. Preparar sus dibujos tarda un momento: antes se pone la pantalla en negro
 const escena=o=>{const d=o?.vuelve?partida.foto():null;partida.espera(true);unlock();caja.hidden=true;cine.velo.negro=1;cine.alPintar?.();togglePause(false);setTimeout(()=>caida.empieza({vuelve:d}),60)};
 const portada=()=>{partida.espera(true);pantalla('Aventura','La primera vez empieza con una escena. Sube el volumen: tiene sonido.',[['Empezar',()=>{partida.cambia(null);marcador();escena()},'si'],['Empezar sin la escena',()=>{partida.cambia(null);marcador();juega()}]])};
 const inicio=()=>{const d=partida.hayGuardada;pantalla('Aventura',resumen(d)+'. Guardada '+hace(d.guardada)+'.',[['Continuar',()=>{partida.continua();juega()},'si'],['Nueva partida',()=>nueva(inicio)]])};
 function nueva(vuelve){
  pantalla('¿Empezar de nuevo?','Volverás al principio, sin lugares descubiertos. La partida de ahora se aparta: podrás recuperarla en Pausa → Partida hasta que empieces otra.',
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
  pantalla('Llevar la partida','Copia este código y pégalo en el otro juego, o pega aquí uno y pulsa «Cargar».',[],[['Copiar',copia,'si'],['Cargar',()=>carga($('partidaCodigo').value)],['Guardar archivo',baja],['Abrir archivo',()=>archivo.click()],['Volver',menu]],true);
  $('partidaCodigo').value=JSON.stringify(partida.foto())
 }
 async function copia(){
  const t=$('partidaCodigo');t.value=JSON.stringify(partida.foto());t.focus();t.select();let ok=false;try{ok=document.execCommand('copy')}catch{}
  if(!ok)try{await navigator.clipboard.writeText(t.value);ok=true}catch{}
  aviso(ok?'Copiado. Pégalo donde quieras.':'Mantén pulsado el texto para copiarlo.')
 }
 function carga(texto){
  const d=partida.revisa(texto);
  if(!d){aviso('Eso no es una partida de este juego.');return}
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
 for(const tipo of ['keydown','keyup'])addEventListener(tipo,e=>{if(caja.hidden)return;e.stopImmediatePropagation();if(tipo==='keydown'&&e.code==='Escape'&&partida.activa&&!$('overlay').hidden){e.preventDefault();cierra()}},true);
 for(const tipo of ['mousemove','pointermove','wheel'])addEventListener(tipo,e=>{if(!caja.hidden)e.stopImmediatePropagation()},true);
 // Aviso discreto: solo se ve al descubrir algo, al guardar a mano o si falla (no cada pocos segundos)
 let quita=0,vistos=bosque.vistos.size,falló=false;
 partida.alGuardar=ok=>{
  const nuevo=bosque.vistos.size!==vistos;vistos=bosque.vistos.size;if(ok&&!nuevo&&!falló||!ok&&falló)return;falló=!ok;
  chip.textContent=ok?'Partida guardada':'No se puede guardar aquí: usa Pausa → Partida';chip.className=ok?'on':'on mal';clearTimeout(quita);quita=setTimeout(()=>chip.classList.remove('on'),ok?1800:6000)
 };
 const pausa=$('overlay');new MutationObserver(()=>{if(!pausa.hidden)partida.guarda()}).observe(pausa,{attributes:true,attributeFilter:['hidden']});
 marcador();partida.hayGuardada?inicio():portada()
})();
