// Pantalla del juego de aventura: quita lo del combate y deja lo de explorar. Va después de selector-personaje.js.
(()=>{
 document.title='Aventura · El bosque';document.body.classList.add('aventura');
 document.head.insertAdjacentHTML('beforeend',`<style>
 .aventura :is(#reticle,#rivalBtn,#rivalHud,#guardState,#meter,#hpBox,#bar,#arenaMap,#guardHelp,#rutaBox,#rivalBox,#ataquesAbrir,#charge,#guardBtn,#speedFx),.aventura .id>div>.micro:not(#lugares),.aventura article>.micro,.aventura article:not(.gfx)>p,.aventura #pad .slot{display:none!important}
 .aventura #hud:before{background:linear-gradient(#0a1a1238,transparent 20%,transparent 82%,#0a1a1250)}
 .aventura .id{background:linear-gradient(115deg,#12241bd9,#1f3a2cb8)}.aventura #lugares{margin:0;color:#e6f0d8}
 .aventura #label{background:linear-gradient(90deg,#12241bcc,transparent);text-shadow:0 1px 6px #07130c;border-left-color:#cfe39a}
 .aventura #hint{background:#12241ba8;border-radius:7px;padding:8px 12px}
 .aventura article{background:linear-gradient(145deg,#21382c,#0f1d16)}
 .aventura #bajar[hidden]{display:none!important}
 .aventura #grid{margin-bottom:18px}
 .aventura #pad .minor.on{filter:brightness(1.5);box-shadow:0 0 12px #d8f0a088}
 .aventura #pad .grande svg{width:42%;height:42%}
 </style>`);
 const chip=document.querySelector('.id'),info=document.createElement('div');info.className='micro';info.id='lugares';chip.querySelector('h1').after(info);
 mundo.alDescubrir=(n,total)=>{info.textContent='LUGARES '+n+' / '+total};mundo.alDescubrir(bosque.vistos.size,bosque.total);
 $('resume').textContent=mobile?'Continuar':'Volver al bosque';$('gfxApply').textContent='Aplicar y recargar el bosque';
 function textos(f){
  const lev=f.capacidades.levita,saludo=actorJugador().saludo;
  const filas=mobile?[['Joystick','Desliza para caminar o correr.'],['Cámara','Arrastra para girar y pellizca para acercar.'],['Salto',lev?'Mantén para subir volando.':'Mantén para saltar más alto.'],['Rápido','Tócalo para ir más deprisa y otra vez para volver.'],['Esquiva','Impulso en la dirección en la que vas.'],[lev?'Levitar':saludo?.nombre||'Saludo',lev?'Flota o se deja caer. Con ⬇ bajas despacio.':'Saluda si estás quieto.']]
   :[['WASD','Moverse'],['Ratón','Girar la cámara'],['Espacio',lev?'Saltar · mantener para subir volando':'Saltar · mantener para saltar más'],['Mayús','Ir más deprisa'],['Z','Impulso'],...(lev?[['Q','Bajar volando'],['Espacio ×2','Flotar o dejarse caer']]:[['F',saludo?.nombre||'Saludar']]),['Rueda','Acercar o alejar'],['V','Cámara a la espalda'],['B','Cambiar de Pokémon'],['C','Volver al claro'],['G','Gráficos'],['M','Sonido'],['Esc','Pausa']];
  $('grid').replaceChildren(...filas.map(([k,v])=>{const d=document.createElement('div'),b=document.createElement(mobile?'strong':'kbd');b.textContent=k;d.append(b,v);return d}));
  if(!mobile)$('hint').innerHTML='<b>WASD</b> Mover<span>·</span><b>Mayús</b> Más deprisa<span>·</span><b>Espacio</b> Saltar'+(f.capacidades.levita?'<span>·</span><b>Espacio</b> y <b>Q</b> Subir y bajar volando':'')+'<span>·</span><b>B</b> Cambiar de Pokémon'
 }
 mundo.alCambiar=textos;textos(fichaJugador());
 // Tarjeta gráfica: si el navegador dibuja sin ella, ningún ajuste basta, así que se avisa
 const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info'),gpu=String((ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))||'desconocida');
 $('gfxInfo').insertAdjacentHTML('afterend','<div class="info" id="gfxGpu"></div>');
 $('gfxOpen').addEventListener('click',()=>{$('gfxGpu').textContent='Tarjeta gráfica: '+gpu+' · '+Math.round(diagnostico.fps)+' FPS'+(vegetacion.nivel?' · detalle reducido solo ('+vegetacion.nivel+' de 3)':'')});
 if(/swiftshader|llvmpipe|basic render|software/i.test(gpu)){
  const caja=document.createElement('div'),p=document.createElement('p'),b=document.createElement('button');caja.id='sinGpu';caja.setAttribute('role','alert');
  p.textContent='El navegador está dibujando sin la tarjeta gráfica y el juego irá lento. Activa «Usar aceleración por hardware» en los ajustes del navegador (Sistema) y reinícialo.';
  b.textContent='Entendido';b.onclick=()=>caja.remove();caja.style.cssText='position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:60;max-width:min(440px,86vw);padding:16px 18px;border-radius:12px;background:#12241bf2;color:#eef6e2;font:14px/1.45 system-ui,sans-serif;box-shadow:0 8px 30px #0008';
  b.style.cssText='margin-top:10px;padding:9px 16px;border:0;border-radius:8px;background:#cfe39a;color:#12241b;font:600 14px system-ui,sans-serif';p.style.margin='0';caja.append(p,b);document.body.append(caja)
 }
 if(!mobile)return;
 // Botones del móvil: salto grande y, alrededor, rápido, impulso y saludo o levitar
 $('levitate').insertAdjacentHTML('beforebegin','<button id="rapido" class="minor" aria-label="Rápido"><svg viewBox="0 0 24 24"><path d="M13 2 4 14h7l-1 8 9-12h-7Z"/></svg><span>Rápido</span></button>');
 $('jump').classList.add('grande');
 $('levitate').insertAdjacentHTML('beforebegin','<button id="bajar" class="minor" aria-label="Bajar" hidden><svg viewBox="0 0 24 24"><path d="M12 4v15M5 12l7 7 7-7"/></svg><span>Bajar</span></button>');
 const bajar=$('bajar');bajar.onpointerdown=e=>{e.preventDefault();bajar.setPointerCapture(e.pointerId);bosque.baja(true)};bajar.onpointerup=bajar.onpointercancel=bajar.onlostpointercapture=()=>bosque.baja(false);
 setInterval(()=>{const ver=fichaJugador().capacidades.levita&&(levitate||pos.y>2);if(bajar.hidden===ver){bajar.hidden=!ver;if(!ver)bosque.baja(false)}},200);
 const rapido=$('rapido');rapido.onpointerdown=e=>{e.preventDefault();if(paused)return;unlock();keys.ShiftLeft=!keys.ShiftLeft;rapido.classList.toggle('on',keys.ShiftLeft)};
 setInterval(()=>rapido.classList.toggle('on',!!keys.ShiftLeft),300);
 function coloca(){
  const W=innerWidth,A=innerHeight;if(W<50||A<50)return;
  const a=$('padAnchor').getBoundingClientRect(),h=$('hud').getBoundingClientRect(),u=A>W?clamp(W*.13,44,68):clamp(Math.min(W*.074,A*.142),46,74),M=u*1.45,S=u*.95,cx=a.left-h.left-M/2,cy=a.top-h.top-M/2,R=M/2+S/2+Math.max(7,u*.14);
  const pon=(b,x,y,d)=>Object.assign(b.style,{width:d+'px',height:d+'px',left:x-d/2+'px',top:y-d/2+'px'});
  pon($('jump'),cx,cy,M);[['rapido',180],['evade',133],['levitate',86]].forEach(([id,g])=>pon($(id),cx+R*Math.cos(g*PI/180),cy-R*Math.sin(g*PI/180),S));
  pon($('bajar'),cx-R-S-Math.max(7,u*.14),cy,S)
 }
 coloca();addEventListener('resize',coloca);new ResizeObserver(coloca).observe($('hud'))
})();
