// Caja de texto de las conversaciones y aviso «Hablar» al acercarse a alguien. La conversación en sí está en dialogo.js.
(()=>{
 document.head.insertAdjacentHTML('beforeend',`<style>
 .hablando :is(#stick,#pad,#hint,#label,.id){visibility:hidden}
 #dialogo{position:absolute;left:50%;bottom:max(3.4vh,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(780px,calc(100% - 28px));box-sizing:border-box;pointer-events:auto;cursor:pointer;touch-action:none;z-index:3;padding:18px 24px 16px;border-radius:14px;border:1px solid #cfe39a38;background:linear-gradient(145deg,#1c3025f0,#0d1a13f2);box-shadow:0 14px 50px #04120a99;color:#f1f6e8;animation:dialogo .22s ease-out}
 @keyframes dialogo{from{opacity:0;transform:translate(-50%,14px)}}
 #dialogo[hidden],#hablar[hidden],#dialogo [hidden]{display:none!important}
 #dialogoQuien{margin:0 0 5px;font:700 15px/1.2 "Segoe UI",system-ui,sans-serif;letter-spacing:.04em;color:#cfe39a}
 #dialogoTexto{margin:0;min-height:2.9em;font:400 19px/1.45 "Segoe UI",system-ui,sans-serif;color:#f1f6e8;overflow-wrap:anywhere}#dialogoTexto.narra{font-style:italic;color:#d5e2cb}#dialogoTexto i{font-style:inherit;opacity:0}
 #dialogoOpciones{display:grid;gap:7px;margin-top:11px}
 #dialogoOpciones button{display:block;width:100%;min-height:42px;padding:9px 15px;text-align:left;border-radius:9px;border:1px solid #cfe39a3d;background:#1f3729;color:#f1f6e8;font:500 16px/1.3 "Segoe UI",system-ui,sans-serif;touch-action:manipulation;transition:none}
 #dialogoOpciones button.on{background:#cfe39a;border-color:#cfe39a;color:#12241b}#dialogoOpciones button:focus-visible{outline:2px solid #fff}
 #dialogoPie{margin-top:7px;min-height:17px;text-align:right;font:600 12px/1.4 "Segoe UI",system-ui,sans-serif;color:#b9c9ad}#dialogoPie kbd{background:#2a4435;border-color:#cfe39a55}
 #hablar{position:absolute;left:50%;bottom:19vh;transform:translateX(-50%);z-index:3;display:flex;align-items:center;gap:9px;height:auto;min-height:40px;padding:7px 17px 7px 10px;border-radius:99px;border:1px solid #cfe39a66;background:#14271de6;color:#f1f6e8;font:600 15px "Segoe UI",system-ui,sans-serif;white-space:nowrap;touch-action:none}
 #hablar small{font-size:14px;font-weight:400;color:#cfe0c4}
 .touch #hablar{min-height:48px;padding:9px 21px;bottom:max(7vh,env(safe-area-inset-bottom));background:#cfe39a;color:#12241b;border-color:#cfe39a}.touch #hablar small{color:#33482f}
 @media(max-height:480px){#dialogo{padding:11px 18px 9px;width:min(700px,calc(100% - 28px))}#dialogoTexto{font-size:17px;line-height:1.38;min-height:2.76em}#dialogoOpciones{margin-top:7px;gap:6px}#dialogoOpciones.dos{grid-template-columns:1fr 1fr}#dialogoOpciones button{min-height:42px;padding:6px 12px;font-size:15px}#dialogoPie{margin-top:3px}}
 @media(orientation:portrait){.touch #hablar{bottom:34vh}#dialogoTexto{font-size:18px}}
 @media(prefers-reduced-motion:reduce){#dialogo{animation:none}}
 </style>`);
 $('hud').insertAdjacentHTML('beforeend','<button id="hablar" type="button" hidden></button><section id="dialogo" hidden aria-label="Conversación"><h3 id="dialogoQuien"></h3><p id="dialogoTexto" aria-live="polite"></p><div id="dialogoOpciones"></div><div id="dialogoPie" aria-hidden="true"></div></section>');
 const boton=$('hablar'),caja=$('dialogo'),quien=$('dialogoQuien'),frase=$('dialogoTexto'),lista=$('dialogoOpciones'),pie=$('dialogoPie'),sale=document.createElement('span'),falta=document.createElement('i');frase.append(sale,falta);
 boton.onclick=()=>{if(!paused&&dialogo.cerca){unlock();dialogo.abre(dialogo.cerca)}};boton.onpointerdown=e=>e.stopPropagation();
 let cerca,linea,letras,opciones,elegida,estado,medidas,medida;
 dialogo.alPintar=()=>{
  if(dialogo.cerca!==cerca){
   cerca=dialogo.cerca;boton.hidden=!cerca;
   if(cerca){const k=document.createElement('kbd'),s=document.createElement('small');k.textContent='E';s.textContent=cerca.nombre;boton.replaceChildren(...(mobile?[]:[k]),cerca.d.accion,s)}
  }
  if(caja.hidden!==!dialogo.con){caja.hidden=!dialogo.con;linea=opciones=estado=medida=undefined}
  if(!dialogo.con)return;
  if(dialogo.linea!==linea){linea=dialogo.linea;letras=-1;quien.textContent=linea?.quien||'';quien.hidden=!linea?.quien;frase.hidden=!linea;frase.className=linea?.quien?'':'narra'}
  if(linea&&dialogo.letras!==letras){letras=dialogo.letras;sale.textContent=linea.texto.slice(0,letras);falta.textContent=linea.texto.slice(letras)}   // el resto ocupa su sitio sin verse: las palabras no saltan de línea
  if(dialogo.opciones!==opciones){
   opciones=dialogo.opciones;elegida=-1;lista.className=opciones?.length>2?'dos':'';lista.hidden=!opciones;
   lista.replaceChildren(...(opciones||[]).map((o,k)=>{const b=document.createElement('button');b.type='button';b.textContent=o.texto;b.onclick=()=>dialogo.elige(k);b.onfocus=b.onpointerenter=()=>dialogo.señala(k);return b}))
  }
  if(opciones&&!mobile&&dialogo.elegida!==elegida){elegida=dialogo.elegida;[...lista.children].forEach((b,k)=>b.classList.toggle('on',k===elegida))}
  if(opciones!==medidas||linea!==medida){medidas=opciones;medida=linea;dialogo.hueco=(caja.offsetTop-8)/innerHeight}
  const ahora=opciones?'elige':letras<(linea?.texto.length||0)?'escribe':'sigue';
  if(ahora!==estado){estado=ahora;pie.innerHTML=ahora==='escribe'?'':mobile?(ahora==='elige'?'':'Toca para seguir ▸'):ahora==='elige'?'<kbd>↑</kbd> <kbd>↓</kbd> elegir &nbsp; <kbd>E</kbd> aceptar':'<kbd>E</kbd> seguir';pie.hidden=mobile&&ahora==='elige'}
 }
})();
