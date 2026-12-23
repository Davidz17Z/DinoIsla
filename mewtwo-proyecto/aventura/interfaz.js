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
 .aventura #grid{margin-bottom:18px}
 .aventura #pad .minor.on{filter:brightness(1.5);box-shadow:0 0 12px #d8f0a088}
 .aventura #pad .grande svg{width:42%;height:42%}
 </style>`);
 const chip=document.querySelector('.id'),info=document.createElement('div');info.className='micro';info.id='lugares';chip.querySelector('h1').after(info);
 mundo.alDescubrir=(n,total)=>{info.textContent='LUGARES '+n+' / '+total};mundo.alDescubrir(bosque.vistos.size,bosque.total);
 $('resume').textContent=mobile?'Continuar':'Volver al bosque';$('gfxApply').textContent='Aplicar y recargar el bosque';
 function textos(f){
  const lev=f.capacidades.levita,saludo=actorJugador().saludo;
  const filas=mobile?[['Joystick','Desliza para caminar o correr.'],['Cámara','Arrastra para girar y pellizca para acercar.'],['Salto',lev?'Mantén para planear.':'Mantén para saltar más alto.'],['Rápido','Tócalo para ir más deprisa y otra vez para volver.'],['Esquiva','Impulso en la dirección en la que vas.'],[lev?'Levitar':saludo?.nombre||'Saludo',lev?'Sube y se queda flotando.':'Saluda si estás quieto.']]
   :[['WASD','Moverse'],['Ratón','Girar la cámara'],['Espacio',lev?'Saltar · mantener para planear':'Saltar · mantener para saltar más'],['Mayús','Ir más deprisa'],['Z','Impulso'],...(lev?[['Espacio ×2','Quedarse flotando']]:[['F',saludo?.nombre||'Saludar']]),['Rueda','Acercar o alejar'],['V','Cámara a la espalda'],['B','Cambiar de Pokémon'],['C','Volver al claro'],['G','Gráficos'],['M','Sonido'],['Esc','Pausa']];
  $('grid').replaceChildren(...filas.map(([k,v])=>{const d=document.createElement('div'),b=document.createElement(mobile?'strong':'kbd');b.textContent=k;d.append(b,v);return d}));
  if(!mobile)$('hint').innerHTML='<b>WASD</b> Mover<span>·</span><b>Mayús</b> Más deprisa<span>·</span><b>Espacio</b> Saltar<span>·</span><b>B</b> Cambiar de Pokémon'
 }
 mundo.alCambiar=textos;textos(fichaJugador());
 if(!mobile)return;
 // Botones del móvil: salto grande y, alrededor, rápido, impulso y saludo o levitar
 $('levitate').insertAdjacentHTML('beforebegin','<button id="rapido" class="minor" aria-label="Rápido"><svg viewBox="0 0 24 24"><path d="M13 2 4 14h7l-1 8 9-12h-7Z"/></svg><span>Rápido</span></button>');
 $('jump').classList.add('grande');
 const rapido=$('rapido');rapido.onpointerdown=e=>{e.preventDefault();if(paused)return;unlock();keys.ShiftLeft=!keys.ShiftLeft;rapido.classList.toggle('on',keys.ShiftLeft)};
 setInterval(()=>rapido.classList.toggle('on',!!keys.ShiftLeft),300);
 function coloca(){
  const W=innerWidth,A=innerHeight;if(W<50||A<50)return;
  const a=$('padAnchor').getBoundingClientRect(),h=$('hud').getBoundingClientRect(),u=A>W?clamp(W*.13,44,68):clamp(Math.min(W*.074,A*.142),46,74),M=u*1.45,S=u*.95,cx=a.left-h.left-M/2,cy=a.top-h.top-M/2,R=M/2+S/2+Math.max(7,u*.14);
  const pon=(b,x,y,d)=>Object.assign(b.style,{width:d+'px',height:d+'px',left:x-d/2+'px',top:y-d/2+'px'});
  pon($('jump'),cx,cy,M);[['rapido',180],['evade',133],['levitate',86]].forEach(([id,g])=>pon($(id),cx+R*Math.cos(g*PI/180),cy-R*Math.sin(g*PI/180),S))
 }
 coloca();addEventListener('resize',coloca);new ResizeObserver(coloca).observe($('hud'))
})();
