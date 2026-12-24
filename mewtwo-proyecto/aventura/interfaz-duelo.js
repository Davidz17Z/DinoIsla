// Lo que se ve en una pelea (duelo.js): la vida del rival arriba, la tuya abajo y, en el móvil, el botón de golpear en grande.
(()=>{
 document.head.insertAdjacentHTML('beforeend',`<style>
 .duelo #label,.duelo #hablar{visibility:hidden}
 .vidaD{position:absolute;pointer-events:none;color:var(--crema);text-shadow:var(--sombra);animation:entraVida .5s backwards cubic-bezier(.2,.8,.3,1)}@keyframes entraVida{from{opacity:0;transform:translate(-50%,-10px)}}
 .vidaD[hidden]{display:none}.vidaD b{display:block;margin:0 0 5px;font:400 clamp(20px,3.4vh,27px)/1 var(--titulo)}
 .vidaD i{position:relative;display:block;height:9px;background:#0c1738a6;clip-path:polygon(0 0,100% 0,calc(100% - 9px) 100%,9px 100%)}
 .vidaD i:before,.vidaD i:after{content:'';position:absolute;inset:2px 3px;background:var(--crema);transform-origin:0 50%;transform:scaleX(var(--v))}
 .vidaD i:before{background:var(--oro);transform:scaleX(var(--r));transition:transform .55s .25s cubic-bezier(.3,0,.2,1)}
 #vidaRival{top:max(4.2vh,env(safe-area-inset-top));left:50%;transform:translateX(-50%);width:min(430px,46vw);text-align:center}
 #vidaMia{left:50%;bottom:max(4.6vh,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(300px,34vw);text-align:center}#vidaMia b{font-size:clamp(16px,2.7vh,20px)}#vidaMia.poca i:after{background:#ff9d8a}
 #golpeD{position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,transparent 52%,#a3202a8c)}#golpeD.ya{animation:golpeD .5s}@keyframes golpeD{0%{opacity:1}to{opacity:0}}
 #pistaD{position:absolute;left:50%;bottom:calc(max(4.6vh,env(safe-area-inset-bottom)) + 52px);transform:translateX(-50%);white-space:nowrap;color:var(--crema);font:500 19px/1.2 var(--texto);text-shadow:var(--sombra);pointer-events:none;animation:pistaD 9s both}@keyframes pistaD{0%,100%{opacity:0}6%,88%{opacity:1}}#pistaD[hidden]{display:none}#pistaD b{color:var(--oro);font-weight:700}#pistaD span{margin:0 16px 0 5px}
 .duelo #hint{display:none!important}.aventura.duelo #reticle{display:none!important}
 .duelo #rapido,.duelo.touch #levitate{display:none!important}#pega[hidden]{display:none!important}
 @media(prefers-reduced-motion:reduce){.vidaD,#golpeD.ya{animation:none}}
 </style>`);
 $('hud').insertAdjacentHTML('beforeend','<div class="vidaD" id="vidaRival" hidden><b></b><i></i></div><div class="vidaD" id="vidaMia" hidden><b></b><i></i></div><div id="golpeD"></div><div id="pistaD" hidden></div>');
 const suya=$('vidaRival'),mia=$('vidaMia'),pista=$('pistaD'),rojo=$('golpeD');let ya=false,vistos={};
 pista.innerHTML=mobile?'Se detiene antes de pegar: <b>esquiva</b> y luego <b>golpea</b>':'<b>Clic</b><span>Golpear</span><b>Mayús</b><span>Esquivar (un toque)</span><b>Espacio</b><span style="margin-right:0">Saltar</span>';
 const pon=(o,k,v)=>{v=Math.max(0,Math.min(1,v)).toFixed(3);if(vistos[k]===v)return;vistos[k]=v;const i=o.querySelector('i');i.style.setProperty('--v',v);i.style.setProperty('--r',v)};
 let pega=null;
 if(mobile){
  $('jump').insertAdjacentHTML('beforebegin','<button id="pega" class="minor" aria-label="Golpear" hidden><svg viewBox="0 0 24 24"><path d="M5 19 15 9M12.500 5.500l6 6M9 6l1.500 1.500M17 14l1.500 1.500M14 3l1 2.500M21 10l-2.500-1"/></svg><span>Golpear</span></button>');
  pega=$('pega');pega.onpointerdown=e=>{e.preventDefault();if(paused||!duelo.activo)return;unlock();pega.classList.add('pressed');attack(0)};pega.onpointerup=pega.onpointercancel=()=>pega.classList.remove('pressed')
 }
 function cambia(si){
  ya=si;vistos={};suya.hidden=mia.hidden=pista.hidden=!si;if(si){suya.querySelector('b').textContent=duelo.rival.nombre;mia.querySelector('b').textContent=prota.nombre||'Tú'}
  if(pega){pega.hidden=!si;const a=$('jump'),j=a.style.cssText;   // el golpe ocupa el botón grande y el salto pasa al del impulso largo, que aquí no hace falta
   if(si){pega.style.cssText=j;a.style.cssText=$('rapido').style.cssText;a.classList.remove('grande');pega.classList.add('grande')}
   else{a.classList.add('grande');dispatchEvent(new Event('resize'))}
  }
 }
 if(pega)addEventListener('resize',()=>{if(ya)setTimeout(()=>{if(ya)cambia(true)})});
 duelo.alPintar=()=>{const r=duelo.rival;if(!!r!==ya)cambia(!!r);if(!r)return;pon(suya,'r',r.vida/r.max);pon(mia,'j',duelo.jugador.vida/duelo.jugador.max);const p=duelo.jugador.vida<duelo.jugador.max*.3;if(vistos.p!==p){vistos.p=p;mia.classList.toggle('poca',p)}};
 duelo.alGolpe=()=>{rojo.classList.remove('ya');void rojo.offsetWidth;rojo.classList.add('ya')}
})();
