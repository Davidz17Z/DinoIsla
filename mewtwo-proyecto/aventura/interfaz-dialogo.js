// Caja de texto de las conversaciones y aviso «Hablar» al acercarse a alguien. La conversación en sí está en dialogo.js.
(()=>{
 document.head.insertAdjacentHTML('beforeend',`<style>
 .hablando :is(#stick,#pad,#hint,#label,#lugar,#guardado){visibility:hidden}
 #dialogo{position:absolute;left:50%;bottom:max(5.4vh,calc(env(safe-area-inset-bottom) + 10px));transform:translateX(-50%);width:min(1060px,calc(100% - 2*max(30px,env(safe-area-inset-left),env(safe-area-inset-right))));box-sizing:border-box;pointer-events:auto;cursor:pointer;touch-action:none;z-index:3;display:grid;grid-template-columns:minmax(0,1fr);gap:0 clamp(20px,4vw,56px);align-items:end;color:var(--crema);animation:aparece .2s ease-out}
 /* la voz va sobre una pincelada de noche con el borde de arriba en cuerno; lo que se narra, sobre la misma, en cursiva y sin nombre */
 #dialogo:before{content:'';position:absolute;z-index:-1;left:-100vw;right:-100vw;top:-9.5vh;bottom:-14vh;background:var(--banda) center/100vw 100% no-repeat;pointer-events:none;animation:bandaD .32s var(--sale)}@keyframes bandaD{from{transform:translateY(40%);opacity:0}}
 #dialogo.elige{grid-template-columns:minmax(0,1.15fr) minmax(0,1fr)}
 #dialogo[hidden],#hablar[hidden],#dialogo [hidden]{display:none!important}
 .aventura.hablando #dialogoQuien{animation:entra .28s .05s backwards var(--sale)}
 #dialogoQuien{display:flex;align-items:center;gap:10px;width:max-content;margin:0 0 4px;padding:0 30px 7px 0;font:400 calc(clamp(22px,4vh,31px)*var(--k))/1.15 var(--titulo);color:var(--voz,var(--oro));background:var(--raya-voz,var(--raya)) 0 100%/100% 7px no-repeat}#dialogoQuien .ico{width:1.05em;height:1.05em}
 #dialogoTexto{margin:0;min-height:2.5em;font:500 calc(clamp(22px,4.3vh,32px)*var(--k))/1.26 var(--relato);color:var(--crema);overflow-wrap:anywhere;text-wrap:pretty}#dialogoTexto.narra{font-style:italic;color:var(--papel);text-align:center;padding:0 8%}#dialogoTexto i{font-style:inherit;opacity:0;text-shadow:none}#dialogo.elige #dialogoTexto.narra{text-align:left;padding:0}
 #dialogo>div:first-child{align-self:start;max-width:none}#dialogo:not(.elige)>div:first-child{max-width:940px}
 #dialogoOpciones{display:grid;gap:1px;align-self:center}
 #dialogoOpciones button{position:relative;display:flex;align-items:center;gap:12px;width:100%;min-height:47px;padding:5px 22px 5px 6px;text-align:left;border:0;border-radius:0;background:none;color:var(--crema);font:500 calc(clamp(19px,3.3vh,24px)*var(--k))/1.15 var(--texto);touch-action:manipulation;transition:translate .15s var(--sale),color .1s;animation:entraD .24s backwards var(--sale);margin-left:calc(var(--a,0)*1px)}#dialogoOpciones button:nth-child(2){animation-delay:.05s}#dialogoOpciones button:nth-child(3){animation-delay:.1s}#dialogoOpciones button:nth-child(n+4){animation-delay:.15s}
 #dialogoOpciones .nudo{position:relative;display:grid;place-items:center;width:30px;height:30px;flex:none;color:var(--mineral)}#dialogoOpciones .nudo .estrella{width:12px;height:12px}#dialogoOpciones .nudo:before{content:'';position:absolute;inset:0;background:var(--astro) center/100% 100% no-repeat;opacity:0;transform:rotate(-50deg) scale(.4);transition:transform .22s var(--bota),opacity .1s}#dialogoOpciones .nudo kbd{position:absolute;min-width:0;padding:0;width:24px;height:24px;display:grid;place-items:center;background:none;color:var(--mineral)}
 #dialogoOpciones span.r{padding-bottom:4px;background:var(--raya) 0 100%/0 6px no-repeat;transition:background-size .2s var(--sale)}#dialogoOpciones button.on,.touch #dialogoOpciones button:active{color:var(--oro);translate:8px 0}#dialogoOpciones button.on span.r,.touch #dialogoOpciones button:active span.r{background-size:100% 6px}#dialogoOpciones button.on .nudo:before,.touch #dialogoOpciones button:active .nudo:before{opacity:1;transform:none}#dialogoOpciones button.on .nudo :is(kbd,.estrella),.touch #dialogoOpciones button:active .nudo .estrella{color:var(--noche)}
 .touch #dialogoOpciones span.r{background:var(--hilo) 0 100%/100% 4px no-repeat;flex:1}
 #dialogoPie{position:absolute;right:0;bottom:-2.4vh;display:flex;align-items:center;gap:8px;font:500 18px/1 var(--texto);color:var(--oro)}#dialogoPie .estrella{width:22px;height:22px;animation:late 1.4s ease-in-out infinite}
 @keyframes late{50%{opacity:.4;transform:rotate(90deg) scale(.66)}}
 #hablar{position:absolute;left:50%;bottom:9vh;transform:translateX(-50%);z-index:3;display:flex;align-items:center;gap:10px;height:auto;min-height:50px;padding:4px 38px 4px 24px;border:0;border-radius:0;background:var(--gota-crema);color:var(--noche);font:700 calc(21px*var(--k))/1 var(--texto);white-space:nowrap;touch-action:none}#hablar .ico{width:26px;height:26px}#hablar{animation:asomaC .32s backwards cubic-bezier(.2,1.35,.4,1)}@keyframes asomaC{from{opacity:0;transform:translate(-50%,18px) scale(.8)}}#hablar:active{transform:translateX(-50%) scale(.94)}#hablar:hover{background:var(--gota-oro)}
 #hablar small{font-size:.9em;font-weight:500;opacity:.85}#hablar kbd{background:var(--noche);color:var(--crema)}
 .touch #hablar{min-height:52px;padding:4px 32px;bottom:max(7vh,env(safe-area-inset-bottom))}
 @media(max-height:480px){#dialogo{bottom:max(16px,env(safe-area-inset-bottom))}#dialogoTexto{font-size:calc(21px*var(--k))}#dialogoQuien{font-size:calc(21px*var(--k))}#dialogoOpciones button{font-size:calc(18px*var(--k));min-height:44px}#dialogoPie{bottom:-6px}}
 @media(orientation:portrait){#dialogo,#dialogo.elige{grid-template-columns:minmax(0,1fr);gap:14px;bottom:max(5vh,env(safe-area-inset-bottom))}#dialogoTexto{font-size:calc(clamp(20px,5.6vw,28px)*var(--k))}#dialogoPie{bottom:-3vh}.touch #hablar{bottom:34vh}}
 @media(prefers-reduced-motion:reduce){#dialogo,#dialogoPie .estrella{animation:none}}
 </style>`);
 document.body.style.setProperty('--banda',ESTILO.svg('0 0 1000 300','M0 60C140 34 300 20 470 26 660 33 850 12 1000 0V300H0Z','#0b1226',.93));
 $('hud').insertAdjacentHTML('beforeend','<button id="hablar" type="button" hidden></button><section id="dialogo" hidden aria-label="Conversación"><div><h3 id="dialogoQuien"></h3><p id="dialogoTexto" aria-live="polite"></p></div><div id="dialogoOpciones"></div><div id="dialogoPie" aria-hidden="true"></div></section>');
 const boton=$('hablar'),caja=$('dialogo'),quien=$('dialogoQuien'),frase=$('dialogoTexto'),lista=$('dialogoOpciones'),pie=$('dialogoPie'),sale=document.createElement('span'),falta=document.createElement('i');frase.append(sale,falta);
 boton.onclick=()=>{if(!paused&&dialogo.cerca){unlock();dialogo.usa(dialogo.cerca)}};boton.onpointerdown=e=>e.stopPropagation();
 let cerca,linea,letras,opciones,elegida,estado,medidas,medida;
 dialogo.alPintar=()=>{
  if(dialogo.cerca!==cerca){
   cerca=dialogo.cerca;boton.hidden=!cerca;if(cerca&&!dialogo.con)SONIDOS.toca('cerca');
   if(cerca){const k=document.createElement('kbd'),s=document.createElement('small');k.textContent=ENTRADAS.nombre('habla');s.textContent=cerca.nombre;boton.innerHTML=TRAZO.icono(/hablar/i.test(cerca.d.accion)?'hablar':cerca.icono||'mirar');boton.append(...(mobile?[]:[k]),cerca.d.accion,...(cerca.nombre?[s]:[]))}
  }
  if(caja.hidden!==!dialogo.con){caja.hidden=!dialogo.con;linea=opciones=estado=medida=undefined}
  if(!dialogo.con)return;
  if(dialogo.linea!==linea){linea=dialogo.linea;letras=-1;const q=linea?.quien||'';if(q!==quien.dataset.q){quien.dataset.q=q;const v=gente.lista.find(v=>v.nombre===q)?.d.pokemon,c=v?FICHERO.color(FICHERO.tipos(v)[0]):ESTILO.C.oro;quien.innerHTML=v?TRAZO.elemento(FICHERO.tipos(v)[0]):ESTILO.estrella();quien.append(q);quien.style.setProperty('--voz',c);quien.style.setProperty('--raya-voz',ESTILO.svg('0 0 300 12',TRAZO.pincel([[2,7],[70,5],[180,6.400],[298,4]],7,'c'),c));if(q)ESTILO.anima(quien)}quien.hidden=!linea?.quien;frase.hidden=!linea;frase.className=linea?.quien?'':'narra'}
  if(linea&&dialogo.letras!==letras){if(letras>=0&&dialogo.letras-letras<6&&/[\wáéíóúñ]/i.test(linea.texto[dialogo.letras-1]||'')&&dialogo.letras%2)SONIDOS.toca('habla',SONIDOS.voz(linea.quien)*(1+.05*Math.sin(dialogo.letras*2.4)));letras=dialogo.letras;sale.textContent=linea.texto.slice(0,letras);falta.textContent=linea.texto.slice(letras)}   // el resto ocupa su sitio sin verse: las palabras no saltan de línea
  if(dialogo.opciones!==opciones){
   opciones=dialogo.opciones;elegida=-1;caja.classList.toggle('elige',!!opciones);lista.hidden=!opciones;
   lista.replaceChildren(...(opciones||[]).map((o,k)=>{const b=document.createElement('button');b.type='button';b.innerHTML='<span class="nudo">'+(mobile||ENTRADAS.aparato==='mando'?ESTILO.estrella():'<kbd>'+(k+1)+'</kbd>')+'</span><span class="r"></span>';b.lastChild.textContent=o.texto;b.style.setProperty('--a',Math.round(16*Math.sin(PI*(k+.5)/opciones.length)));b.onclick=()=>dialogo.elige(k);b.onfocus=b.onpointerenter=()=>dialogo.señala(k);return b}))
  }
  if(opciones&&!mobile&&dialogo.elegida!==elegida){elegida=dialogo.elegida;[...lista.children].forEach((b,k)=>b.classList.toggle('on',k===elegida))}
  if(opciones!==medidas||linea!==medida){medidas=opciones;medida=linea;dialogo.hueco=(caja.offsetTop-8)/innerHeight}
  const ahora=opciones?'elige':letras<(linea?.texto.length||0)?'escribe':'sigue';
  if(ahora!==estado){estado=ahora;pie.innerHTML=ahora==='sigue'?(mobile?'':'<kbd>'+ENTRADAS.nombre('habla')+'</kbd>')+ESTILO.estrella():'';pie.hidden=ahora!=='sigue'}
 }
})();
