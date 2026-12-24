// Lo que se ve en una pelea (duelo.js): la vida de los dos, los golpes seguidos, los avisos, el forcejeo, el destello de los golpes fuertes
// y, en el móvil, el botón de golpear en grande.
(()=>{
 // La mira: sale sola en las peleas y se enciende con el rival a tiro. Fuera de ellas (un puzzle), mundo.mirilla(true) la pone y mundo.mirilla(false) la quita
 mundo.mirilla=si=>document.body.classList.toggle('mira',!!si);
 document.head.insertAdjacentHTML('beforeend',`<style>
 .duelo #label,.duelo #hablar,.duelo #guardado{visibility:hidden}
 .vidaD{position:absolute;pointer-events:none;color:var(--crema);text-shadow:var(--sombra);animation:entraVida .5s backwards cubic-bezier(.2,.8,.3,1)}@keyframes entraVida{from{opacity:0;transform:translate(-50%,-10px)}}
 .vidaD[hidden]{display:none}.vidaD b{display:block;margin:0 0 5px;font:400 clamp(20px,3.4vh,27px)/1 var(--titulo)}
 .vidaD i{position:relative;display:block;height:20px;background:#0b1226c0;-webkit-mask:var(--asta) center/100% 100% no-repeat;mask:var(--asta) center/100% 100% no-repeat}
 .vidaD i:before,.vidaD i:after{content:'';position:absolute;inset:2px 3px;background:var(--crema);transform-origin:0 50%;transform:scaleX(var(--v))}
 .vidaD i:before{background:var(--oro);transform:scaleX(var(--r));transition:transform .55s .25s cubic-bezier(.3,0,.2,1)}
 #vidaRival{top:max(4.2vh,env(safe-area-inset-top));left:50%;transform:translateX(-50%);width:min(430px,46vw);text-align:center}#vidaRival.furia i:after{background:#e29a72}#vidaRival.abierto i:after{background:#fff}#vidaRival.abierto i{animation:abiertoD .5s infinite alternate}@keyframes abiertoD{to{filter:drop-shadow(0 0 7px var(--oro)) brightness(1.25)}}
 #vidaMia{left:50%;bottom:max(4.6vh,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(300px,34vw);text-align:center}#vidaMia b{font-size:clamp(16px,2.7vh,20px)}#vidaMia.poca i:after{background:#e5835a}
 #golpeD{position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,transparent 52%,#a3202a8c)}#golpeD.ya{animation:golpeD .5s}@keyframes golpeD{0%{opacity:1}to{opacity:0}}
 #rayasD{position:absolute;inset:-14%;pointer-events:none;opacity:0;background:repeating-conic-gradient(from 3deg at 50% 50%,#fff0 0deg,#fff0 4.2deg,#fffdf0 4.9deg,#fff0 5.7deg,#fff0 9.4deg,#fffdf0 9.8deg,#fff0 10.3deg);-webkit-mask:radial-gradient(circle at 50% 50%,transparent 30%,#000 72%);mask:radial-gradient(circle at 50% 50%,transparent 30%,#000 72%)}#rayasD.ya{animation:rayasD .3s steps(5)}@keyframes rayasD{0%{opacity:var(--k);transform:scale(1.12)}to{opacity:0;transform:rotate(5deg)}}
 #pistaD{position:absolute;left:50%;bottom:calc(max(4.6vh,env(safe-area-inset-bottom)) + 52px);transform:translateX(-50%);white-space:nowrap;color:var(--crema);font:500 19px/1.2 var(--texto);text-shadow:var(--sombra);pointer-events:none;animation:pistaD 9s both}@keyframes pistaD{0%,100%{opacity:0}6%,88%{opacity:1}}#pistaD[hidden]{display:none}#pistaD b{color:var(--oro);font-weight:700}#pistaD span{margin:0 16px 0 5px}
 #avisoD{position:absolute;left:50%;top:21%;transform:translateX(-50%);width:max-content;max-width:86vw;text-align:center;color:var(--crema);font:400 clamp(23px,4.4vh,36px)/1.15 var(--titulo);text-shadow:0 0 3px #0b1226,0 2px 16px #0b1226;pointer-events:none;opacity:0}#avisoD.ya{animation:avisoD 1.9s cubic-bezier(.2,1.2,.4,1)}@keyframes avisoD{0%{opacity:0;transform:translateX(-50%) scale(1.25)}9%,78%{opacity:1;transform:translateX(-50%)}to{opacity:0;transform:translateX(-50%)}}
 #comboD{position:absolute;right:7vw;top:30%;pointer-events:none;color:var(--oro);text-shadow:0 0 3px #0b1226,0 2px 12px #0b1226;font:400 clamp(34px,7vh,58px)/.9 var(--titulo);text-align:right;transition:opacity .25s}#comboD small{display:block;color:var(--crema);font:500 clamp(16px,2.6vh,21px)/1.1 var(--texto)}#comboD.ya b{animation:comboD .22s cubic-bezier(.2,1.5,.4,1)}#comboD b{display:inline-block;font-weight:400}@keyframes comboD{from{transform:scale(1.55)}}#comboD.no{opacity:0}
 #pulsoD{position:absolute;left:50%;top:33%;width:min(420px,60vw);height:16px;transform:translateX(-50%);background:#8f3a24d9;clip-path:polygon(0 0,100% 0,calc(100% - 12px) 100%,12px 100%);pointer-events:none}#pulsoD[hidden]{display:none}#pulsoD:before{content:'';position:absolute;inset:0;background:var(--crema);transform-origin:0 50%;transform:scaleX(var(--v))}
 .duelo #hint{display:none!important}
 .duelo #rapido,.duelo.touch #levitate{display:none!important}#pega[hidden]{display:none!important}
 .sin-destellos :is(#rayasD,#golpeD){display:none}
 @media(prefers-reduced-motion:reduce){.vidaD,#vidaRival.abierto i,#golpeD.ya,#rayasD.ya,#comboD.ya b{animation:none}}
 </style>`);
 $('hud').insertAdjacentHTML('beforeend','<div id="rayasD"></div><div class="vidaD" id="vidaRival" hidden><b></b><i></i></div><div class="vidaD" id="vidaMia" hidden><b></b><i></i></div><div id="golpeD"></div><div id="comboD" class="no"><b></b><small>golpes</small></div><div id="pulsoD" hidden></div><div id="avisoD" role="status"></div><div id="pistaD" hidden></div>');
 const suya=$('vidaRival'),mia=$('vidaMia'),pista=$('pistaD'),rojo=$('golpeD'),rayas=$('rayasD'),aviso=$('avisoD'),combo=$('comboD'),pulso=$('pulsoD');let ya=false,vistos={},flash=0;
 pista.innerHTML=mobile?'Se prepara antes de pegar: <b>esquiva</b> y luego <b>golpea</b>':'<b>Clic</b><span>Golpear</span><b>Mayús</b><span>Esquivar (un toque)</span><b>Espacio</b><span style="margin-right:0">Saltar</span>';
 const otraVez=o=>{o.classList.remove('ya');void o.offsetWidth;o.classList.add('ya')};
 const pon=(o,k,v)=>{v=Math.max(0,Math.min(1,v)).toFixed(3);if(vistos[k]===v)return;vistos[k]=v;const i=o.querySelector('i');i.style.setProperty('--v',v);i.style.setProperty('--r',v)};
 let pega=null;
 if(mobile){
  $('jump').insertAdjacentHTML('beforebegin','<button id="pega" class="minor" aria-label="Golpear" hidden></button>');
  pega=$('pega');BOTONES.viste(pega,{forma:'zarpa',icono:'golpear',texto:'Golpear',primero:true});pega.onpointerdown=e=>{e.preventDefault();if(paused||!duelo.activo)return;unlock();pega.classList.add('pressed');attack(0)};pega.onpointerup=pega.onpointercancel=()=>pega.classList.remove('pressed')
 }
 function cambia(si){
  ya=si;vistos={};suya.hidden=mia.hidden=pista.hidden=!si;pulso.hidden=true;combo.className='no';aviso.classList.remove('ya');if(si){suya.querySelector('b').textContent=duelo.rival.nombre;mia.querySelector('b').textContent=prota.nombre||'Tú'}
  if(pega){pega.hidden=!si;const a=$('jump'),j=a.style.cssText;   // el golpe ocupa el botón grande y el salto pasa al del impulso largo, que aquí no hace falta
   if(si){pega.style.cssText=j;a.style.cssText=$('rapido').style.cssText;a.classList.remove('grande');pega.classList.add('grande')}
   else{a.classList.add('grande');dispatchEvent(new Event('resize'))}
  }
 }
 if(pega)addEventListener('resize',()=>{if(ya)setTimeout(()=>{if(ya)cambia(true)})});
 duelo.alPintar=()=>{
  const r=duelo.rival,tiro=!!r&&r.cerca;if(vistos.t!==tiro){vistos.t=tiro;$('reticle').classList.toggle('on',tiro)}if(!!r!==ya)cambia(!!r);if(!r)return;pon(suya,'r',r.vida/r.max);pon(mia,'j',duelo.jugador.vida/duelo.jugador.max);const p=duelo.jugador.vida<duelo.jugador.max*.3;if(vistos.p!==p){vistos.p=p;mia.classList.toggle('poca',p)}
  if(vistos.a!==r.abierto){vistos.a=r.abierto;suya.classList.toggle('abierto',r.abierto)}   // su barra brilla mientras se le puede pegar bien
  if(vistos.f!==r.furia){vistos.f=r.furia;suya.classList.toggle('furia',r.furia)}const u=r.pulso;if(pulso.hidden!==(u===null))pulso.hidden=u===null;if(u!==null)pulso.style.setProperty('--v',Math.max(0,Math.min(1,u)).toFixed(3))
 };
 duelo.alGolpe=()=>otraVez(rojo);
 // Rayas de impacto. Nunca más de tres por segundo
 duelo.alImpacto=k=>{const n=performance.now();if(n-flash<340)return;flash=n;rayas.style.setProperty('--k',(.32+.38*k).toFixed(2));otraVez(rayas)};
 duelo.alAviso=s=>{aviso.textContent=s;otraVez(aviso)};
 duelo.alCombo=n=>{if(n<2){combo.className='no';return}combo.firstChild.textContent=n;combo.className='';otraVez(combo)}
})();
