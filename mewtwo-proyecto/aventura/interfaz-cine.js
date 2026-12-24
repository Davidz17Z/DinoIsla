// Lo que se ve por encima de una escena de cine: bandas, fundidos, párpados y el botón de saltar. La escena la lleva cine.js.
(()=>{
 document.head.insertAdjacentHTML('beforeend',`<style>
 body.cine #hud{visibility:hidden!important}body.cine #hud *{visibility:hidden!important}body.cine :is(#partidaAbre,#swap){display:none!important}
 #cine{position:absolute;inset:0;z-index:6;overflow:hidden;pointer-events:none}#cine[hidden]{display:none}
 #cine i{position:absolute;display:block}#cine .banda{left:0;right:0;height:11%;background:#000;will-change:transform}#cine .b1{top:0}#cine .b2{bottom:0}
 #cine .tapa{inset:0;will-change:opacity}#cineNegro{background:#000}#cineBlanco{background:#f4f8ff}
 #cine .parpado{left:-30%;right:-30%;height:75%;background:#050304;will-change:transform;box-shadow:0 0 6vh 5vh #050304}
 #cine .p1{bottom:100%;border-radius:0 0 50% 50%/0 0 34% 34%}#cine .p2{top:100%;border-radius:50% 50% 0 0/26% 26% 0 0}
 #cineSalta{position:absolute;right:max(22px,env(safe-area-inset-right));bottom:max(8px,env(safe-area-inset-bottom));height:auto;min-height:44px;padding:6px 8px;border:0;background:none;color:var(--crema);font:400 21px/1 var(--titulo);text-shadow:var(--sombra);pointer-events:auto;opacity:.72;touch-action:manipulation}:is(#cineSalta[hidden],body:has(#overlay:not([hidden])) #cineSalta){display:none}
 #cineSalta:is(:hover,:focus-visible){background:none;opacity:1;color:var(--oro)}#cineSalta kbd{margin-right:9px;color:var(--oro);background:none;padding:0;min-width:0;font:700 .9em/1 var(--texto)}#cineSalta .ico{margin-left:.45em}
 #cineDice{position:absolute;left:50%;bottom:calc(11% + 2.4vh);transform:translateX(-50%);width:min(900px,86%);margin:0;text-align:center;color:var(--crema);font:500 calc(clamp(20px,4vh,31px)*var(--k))/1.25 var(--relato);text-shadow:0 0 2px #0b1226,0 2px 14px #0b1226,0 0 34px #0b1226cc;text-wrap:balance}#cineDice.ya{animation:diceC .3s}@keyframes diceC{from{opacity:0}}
 #cineDice b{display:block;margin:0 0 2px;color:var(--oro);font:400 .84em/1.2 var(--titulo)}#cineDice[hidden]{display:none}
 @media(orientation:portrait){#cineDice{bottom:calc(17% + 2vh)}#cine .banda{height:17%}}
 </style>`);
 const caja=document.createElement('div');caja.id='cine';caja.hidden=true;
 caja.innerHTML='<i class="parpado p1"></i><i class="parpado p2"></i><i class="tapa" id="cineBlanco"></i><i class="tapa" id="cineNegro"></i><i class="banda b1"></i><i class="banda b2"></i><p id="cineDice" aria-live="polite" hidden></p><button id="cineSalta" type="button">'+(mobile?'':'<kbd>E</kbd>')+'Saltar'+TRAZO.icono('correr')+'</button>';
 $('stage').insertBefore(caja,$('overlay'));
 const [p1,p2,blanco,negro,b1,b2]=caja.querySelectorAll('i'),antes={};
 $('cineSalta').onclick=()=>{unlock();cine.salta()};
 const pon=(n,v,hace)=>{v=Math.round(v*500)/500;if(antes[n]!==v){antes[n]=v;hace(v)}};
 let cierra=0;
 cine.alPintar=()=>{
  const v=cine.velo,ya=cine.activa||v.negro>=1;$('cineSalta').hidden=!cine.activa;
  if(ya){caja.hidden=false;clearTimeout(cierra);blanco.style.transition=negro.style.transition=b1.style.transition=b2.style.transition=''}
  else if(!caja.hidden){void negro.offsetWidth;for(const o of [negro,b1,b2])o.style.transition='opacity .7s,transform .7s';clearTimeout(cierra);cierra=setTimeout(()=>{if(!cine.activa)caja.hidden=true},900)}   // al acabar, las bandas y el fundido se van solos
  pon('negro',v.negro,x=>negro.style.opacity=x);pon('blanco',v.blanco,x=>blanco.style.opacity=x);
  pon('barras',v.barras,x=>{b1.style.transform=`translateY(${(x-1)*102}%)`;b2.style.transform=`translateY(${(1-x)*102}%)`});
  pon('parpado',v.parpado,x=>{p1.style.transform=`translateY(${x*82}%)`;p2.style.transform=`translateY(${-x*66}%)`;p1.style.visibility=p2.style.visibility=x>.001?'visible':'hidden'});
  const f=v.quien+'\n'+v.texto;if(antes.f!==f){antes.f=f;const o=$('cineDice');o.hidden=!v.texto;if(v.texto){const b=document.createElement('b');b.textContent=v.quien;o.replaceChildren(...(v.quien?[b]:[]),v.texto);o.classList.remove('ya');void o.offsetWidth;o.classList.add('ya')}}
  if(!mobile)pon('borroso',v.borroso,x=>canvas.style.filter=x>.02?`blur(${(x*9).toFixed(1)}px)`:'')
 };
 cine.alPintar()
})();
