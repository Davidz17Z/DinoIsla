// Caja de texto de las conversaciones y aviso «Hablar» al acercarse a alguien. La conversación en sí está en dialogo.js.
(()=>{
 document.head.insertAdjacentHTML('beforeend',`<style>
 .hablando :is(#stick,#pad,#hint,#label,#lugar,#guardado){visibility:hidden}
 #dialogo{position:absolute;left:50%;bottom:max(6.4vh,calc(env(safe-area-inset-bottom) + 10px));transform:translateX(-50%);width:min(1010px,calc(100% - 2*max(26px,env(safe-area-inset-left),env(safe-area-inset-right))));box-sizing:border-box;pointer-events:auto;cursor:pointer;touch-action:none;z-index:3;display:grid;grid-template-columns:minmax(0,1fr);gap:0 clamp(20px,4vw,56px);align-items:end;color:var(--crema);text-shadow:var(--sombra);animation:aparece .3s ease-out}
 .aventura.hablando #dialogoQuien{animation:entra .35s .08s backwards cubic-bezier(.2,.8,.3,1)}
 #dialogo:before{content:'';position:absolute;z-index:-1;left:-100vw;right:-100vw;top:-17vh;bottom:-20vh;background:linear-gradient(#0c173800,#0c1738b8 34%,#0c1738eb 72%);pointer-events:none}
 #dialogo.elige{grid-template-columns:minmax(0,1.25fr) minmax(0,1fr)}
 #dialogo[hidden],#hablar[hidden],#dialogo [hidden]{display:none!important}
 #dialogoQuien{margin:0 0 4px;font:400 clamp(21px,3.7vh,28px)/1.2 var(--titulo);color:var(--oro)}
 #dialogoTexto{margin:0;min-height:2.5em;font:500 clamp(22px,4.4vh,33px)/1.25 var(--texto);color:var(--crema);overflow-wrap:anywhere;text-wrap:pretty}#dialogoTexto.narra{color:#dbe3ff}#dialogoTexto i{font-style:inherit;opacity:0;text-shadow:none}
 #dialogo>div:first-child{align-self:start;max-width:23em;font-size:clamp(22px,4.4vh,33px)}
 #dialogoOpciones{display:grid;gap:2px;align-self:center}
 #dialogoOpciones button{display:flex;align-items:center;gap:11px;width:100%;min-height:46px;padding:7px 42px 4px 26px;text-align:left;border:0;border-radius:0;background:none;color:var(--crema);font:500 clamp(19px,3.3vh,24px)/1.15 var(--texto);text-shadow:var(--sombra);touch-action:manipulation;transition:none}
 #dialogoOpciones button{position:relative;isolation:isolate;animation:entraD .3s backwards cubic-bezier(.2,.8,.3,1)}#dialogoOpciones button:nth-child(2){animation-delay:.06s}#dialogoOpciones button:nth-child(3){animation-delay:.12s}#dialogoOpciones button:nth-child(n+4){animation-delay:.18s}
 #dialogoOpciones button:before{content:'';position:absolute;inset:0;z-index:-1;background:var(--hoja-azul);opacity:0;transform:scaleX(.25);transform-origin:0 50%;transition:transform .24s cubic-bezier(.2,1.35,.4,1),opacity .1s}
 #dialogoOpciones .estrella{display:none}#dialogoOpciones button.on{text-shadow:none;font-weight:700}#dialogoOpciones button.on:before,.touch #dialogoOpciones button:before{opacity:1;transform:none}#dialogoOpciones button.on .estrella{display:block;animation:gira .4s cubic-bezier(.2,1.2,.4,1)}
 .touch #dialogoOpciones button{text-shadow:none}.touch #dialogoOpciones button:active{color:var(--noche)}.touch #dialogoOpciones button:active:before{background:var(--hoja-oro);transform:scale(.97,.92)}.touch #dialogoOpciones{gap:5px}
 #dialogoPie{position:absolute;right:0;bottom:-3.6vh;display:flex;align-items:center;gap:8px;font:500 18px/1 var(--texto);color:var(--crema)}#dialogoPie .estrella{width:20px;height:20px;animation:late 1.5s ease-in-out infinite}
 @keyframes late{50%{opacity:.35;transform:scale(.72)}}
 #hablar{position:absolute;left:50%;bottom:9vh;transform:translateX(-50%);z-index:3;display:flex;align-items:center;gap:10px;height:auto;min-height:50px;padding:4px 32px 4px 22px;border:0;border-radius:0;background:var(--gota-crema);color:var(--noche);font:700 21px/1 var(--texto);white-space:nowrap;touch-action:none}#hablar{animation:asomaC .32s backwards cubic-bezier(.2,1.35,.4,1)}@keyframes asomaC{from{opacity:0;transform:translate(-50%,18px) scale(.8)}}#hablar:active{transform:translateX(-50%) scale(.94)}#hablar:hover{background:var(--gota-oro)}
 #hablar small{font-size:19px;font-weight:500}#hablar kbd{background:var(--azul)}
 .touch #hablar{min-height:52px;padding:4px 32px;bottom:max(7vh,env(safe-area-inset-bottom))}
 @media(max-height:480px){#dialogo{bottom:max(18px,env(safe-area-inset-bottom))}#dialogoTexto,#dialogo>div:first-child{font-size:21px}#dialogoQuien{font-size:20px}#dialogoOpciones button{font-size:18px;min-height:44px}#dialogoPie{bottom:-8px}}
 @media(orientation:portrait){#dialogo,#dialogo.elige{grid-template-columns:minmax(0,1fr);gap:14px;bottom:max(5vh,env(safe-area-inset-bottom))}#dialogoTexto,#dialogo>div:first-child{font-size:clamp(20px,5.6vw,28px)}#dialogoPie{bottom:-3vh}.touch #hablar{bottom:34vh}}
 @media(prefers-reduced-motion:reduce){#dialogo,#dialogoPie .estrella{animation:none}}
 </style>`);
 $('hud').insertAdjacentHTML('beforeend','<button id="hablar" type="button" hidden></button><section id="dialogo" hidden aria-label="Conversación"><div><h3 id="dialogoQuien"></h3><p id="dialogoTexto" aria-live="polite"></p></div><div id="dialogoOpciones"></div><div id="dialogoPie" aria-hidden="true"></div></section>');
 const boton=$('hablar'),caja=$('dialogo'),quien=$('dialogoQuien'),frase=$('dialogoTexto'),lista=$('dialogoOpciones'),pie=$('dialogoPie'),sale=document.createElement('span'),falta=document.createElement('i');frase.append(sale,falta);
 boton.onclick=()=>{if(!paused&&dialogo.cerca){unlock();dialogo.abre(dialogo.cerca)}};boton.onpointerdown=e=>e.stopPropagation();
 let cerca,linea,letras,opciones,elegida,estado,medidas,medida;
 dialogo.alPintar=()=>{
  if(dialogo.cerca!==cerca){
   cerca=dialogo.cerca;boton.hidden=!cerca;if(cerca&&!dialogo.con)SONIDOS.toca('cerca');
   if(cerca){const k=document.createElement('kbd'),s=document.createElement('small');k.textContent='E';s.textContent=cerca.nombre;boton.replaceChildren(...(mobile?[]:[k]),cerca.d.accion,s)}
  }
  if(caja.hidden!==!dialogo.con){caja.hidden=!dialogo.con;linea=opciones=estado=medida=undefined}
  if(!dialogo.con)return;
  if(dialogo.linea!==linea){linea=dialogo.linea;letras=-1;if(linea&&linea.quien!==quien.textContent)ESTILO.anima(quien);quien.textContent=linea?.quien||'';quien.hidden=!linea?.quien;frase.hidden=!linea;frase.className=linea?.quien?'':'narra'}
  if(linea&&dialogo.letras!==letras){if(letras>=0&&dialogo.letras-letras<6&&/[\wáéíóúñ]/i.test(linea.texto[dialogo.letras-1]||'')&&dialogo.letras%2)SONIDOS.toca('habla',SONIDOS.voz(linea.quien)*(1+.05*Math.sin(dialogo.letras*2.4)));letras=dialogo.letras;sale.textContent=linea.texto.slice(0,letras);falta.textContent=linea.texto.slice(letras)}   // el resto ocupa su sitio sin verse: las palabras no saltan de línea
  if(dialogo.opciones!==opciones){
   opciones=dialogo.opciones;elegida=-1;caja.classList.toggle('elige',!!opciones);lista.hidden=!opciones;
   lista.replaceChildren(...(opciones||[]).map((o,k)=>{const b=document.createElement('button');b.type='button';b.innerHTML=mobile?'':ESTILO.estrella();b.append(o.texto);b.onclick=()=>dialogo.elige(k);b.onfocus=b.onpointerenter=()=>dialogo.señala(k);return b}))
  }
  if(opciones&&!mobile&&dialogo.elegida!==elegida){elegida=dialogo.elegida;[...lista.children].forEach((b,k)=>b.classList.toggle('on',k===elegida))}
  if(opciones!==medidas||linea!==medida){medidas=opciones;medida=linea;dialogo.hueco=(caja.offsetTop-8)/innerHeight}
  const ahora=opciones?'elige':letras<(linea?.texto.length||0)?'escribe':'sigue';
  if(ahora!==estado){estado=ahora;pie.innerHTML=ahora==='sigue'?(mobile?'':'<kbd>E</kbd>')+ESTILO.estrella():'';pie.hidden=ahora!=='sigue'}
 }
})();
