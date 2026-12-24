// Aspecto de la aventura: letras, colores y formas. Regla: al explorar y al hablar, solo letras sobre la imagen; en los menús y en lo
// que se elige, las formas de Astreo (azul, crema, el amarillo de sus ojos y las puntas de sus cuernos). Todo lo demás lo usa de aquí.
const ESTILO=(()=>{
 const LETRAS=/*LETRAS*/__LETRAS__/*FIN-LETRAS*/;   // {archivo: base64}: las pone el compilador desde aventura/letras (licencia libre OFL)
 const C={noche:'#0c1738',hondo:'#152a66',azul:'#26479f',crema:'#f6efdc',oro:'#ffd25e'},svg=(v,d,c,o=1)=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${v}" preserveAspectRatio="none"><path fill="${c}" fill-opacity="${o}" d="${d}"/></svg>`)}")`;
 // Hoja: punta a la izquierda y un cuerno arriba a la derecha. Gota: dos puntas iguales. Se estiran sin deformar las puntas
 const hoja=(c,o)=>`${svg('0 0 26 44','M26 4C15 5 6 11 0 24 6 37 15 43 26 44Z',c,o)} left/26px 100% no-repeat,${svg('0 0 40 44','M0 4H10C24 4 34 3 40 0 41 24 26 44 4 44H0Z',c,o)} right/40px 100% no-repeat,${svg('0 0 10 44','M0 4H10V44H0Z',c,o)} ${o<1?26:24}px 0/calc(100% - ${o<1?66:62}px) 100% no-repeat`;
 const gota=(c,o)=>`${svg('0 0 26 44','M26 0C15 1 6 8 0 22 6 36 15 43 26 44Z',c,o)} left/24px 100% no-repeat,${svg('0 0 26 44','M0 0C11 1 20 8 26 22 20 36 11 43 0 44Z',c,o)} right/24px 100% no-repeat,${svg('0 0 10 44','M0 0H10V44H0Z',c,o)} 22px 0/calc(100% - 44px) 100% no-repeat`;
 const ESTRELLA='M0-12C1.6-3.4 3.4-1.6 12 0 3.4 1.6 1.6 3.4 0 12-1.6 3.4-3.4 1.6-12 0-3.4-1.6-1.6-3.4 0-12Z',estrella=(c=C.oro)=>`<svg class="estrella" viewBox="-12 -12 24 24" aria-hidden="true"><path fill="${c}" stroke="none" d="${ESTRELLA}"/></svg>`;
 // El fondo de los menús: una curva de cuerno que deja ver el juego a la derecha
 const curva=`<svg class="curva" viewBox="0 0 620 720" preserveAspectRatio="none" aria-hidden="true"><g stroke="none"><path fill="${C.noche}" opacity=".45" d="M0 0H566C650 210 640 500 520 720H0Z"/><path fill="${C.crema}" d="M0 0H618C566 60 572 150 594 250 612 370 580 560 470 720H0Z"/><path fill="${C.azul}" d="M0 0H588C540 80 548 160 568 256 586 380 552 566 444 720H0Z"/><path fill="${C.hondo}" opacity=".6" d="M0 480C130 530 320 576 496 640L444 720H0Z"/></g></svg>`;
 document.head.insertAdjacentHTML('beforeend',`<style>
 @font-face{font-family:Marcellus;src:url(data:font/woff2;base64,${LETRAS['marcellus.woff2']})}
 @font-face{font-family:"Alegreya Sans";font-weight:500;src:url(data:font/woff2;base64,${LETRAS['alegreya-sans-500.woff2']})}
 @font-face{font-family:"Alegreya Sans";font-weight:700;src:url(data:font/woff2;base64,${LETRAS['alegreya-sans-700.woff2']})}
 body.aventura{--noche:${C.noche};--hondo:${C.hondo};--azul:${C.azul};--crema:${C.crema};--oro:${C.oro};--titulo:Marcellus,Georgia,serif;--texto:"Alegreya Sans","Segoe UI",sans-serif;--sombra:0 1px 2px #0a1330e6,0 0 5px #0a133099,0 0 18px #0a1330b3;
  --hoja-oro:${hoja(C.oro)};--hoja-azul:${hoja(C.azul)};--hoja-noche:${hoja(C.noche,.62)};--gota-crema:${gota(C.crema)};--gota-oro:${gota(C.oro)};font-family:var(--texto);font-weight:500}
 .aventura .estrella{display:inline-block;width:.82em;height:.82em;flex:none;fill:none;stroke:none}
 .aventura button{font-family:var(--texto)}.aventura button:focus{outline:0}
 .aventura kbd{min-width:1.7em;height:1.7em;padding:0 .45em;border:0;border-radius:99px;background:var(--hondo);color:var(--crema);font:700 .86em/1 var(--texto)}

 /* ---- al explorar: casi nada ---- */
 .aventura:not(.mira,.duelo) #reticle,.aventura:is(.cine,.hablando) #reticle,.aventura :is(#rivalBtn,#rivalHud,#guardState,#meter,#hpBox,#bar,#arenaMap,#guardHelp,#rutaBox,#rivalBox,#ataquesAbrir,#charge,#guardBtn,#speedFx,#help,#sound,#gfxOpen),.aventura #pad .slot,.aventura.pc nav{display:none!important}
 .aventura .id{position:absolute;opacity:0;pointer-events:none;visibility:hidden}
 .aventura.en-menu #hud{visibility:hidden}.aventura.en-menu #hint,.touch.aventura #hint{display:none}
 .aventura #hud:before{background:linear-gradient(#0c173826,transparent 18%)}
 .aventura .top{justify-content:flex-end}
 .aventura #label{top:max(4.5vh,env(safe-area-inset-top));left:50%;transform:translateX(-50%);padding:0;border:0;background:none;color:var(--crema);font:400 25px/1.3 var(--titulo);letter-spacing:.01em;text-transform:none;text-shadow:var(--sombra);transition:opacity .35s}
 .aventura #hint{display:flex;align-items:center;gap:8px;margin:0;padding:0;background:none;color:var(--crema);font:500 19px/1 var(--texto);text-shadow:var(--sombra);animation:pista 1.2s 16s forwards}@keyframes pista{to{opacity:0}}
 .aventura #hint b{margin:0;color:var(--crema);font:700 19px/1 var(--texto)}.aventura #hint span{padding:0 9px 0 0;opacity:0}
 .aventura #fps{position:absolute;top:max(14px,env(safe-area-inset-top));left:max(18px,env(safe-area-inset-left));color:var(--crema);font:500 16px/1.2 var(--texto);font-variant-numeric:tabular-nums;text-shadow:var(--sombra);pointer-events:none}.aventura #fps[hidden]{display:none}.aventura #fps small{font-size:1em;opacity:.75}.aventura #fps.medio{color:var(--oro)}.aventura #fps.bajo{color:#ff9d86}
 #lugar{position:absolute;left:0;right:0;top:13vh;text-align:center;color:var(--crema);text-shadow:var(--sombra);pointer-events:none;animation:lugar 4.4s both}#lugar[hidden]{display:none}
 #lugar strong{display:block;font:400 clamp(38px,8.4vh,72px)/1.05 var(--titulo)}#lugar small{display:block;font:500 clamp(16px,2.8vh,21px)/1.3 var(--texto);opacity:.92}
 #lugar .raya{display:flex;align-items:center;gap:14px;width:min(420px,60vw);height:20px;margin:9px auto 5px}#lugar .raya i{flex:1;height:1.5px;background:currentColor;transform-origin:right;animation:raya 1.3s .25s both cubic-bezier(.2,.7,.2,1);will-change:transform}#lugar .raya i:last-child{transform-origin:left}#lugar .estrella{width:20px;height:20px}
 @keyframes lugar{0%{opacity:0;transform:translateY(8px)}14%,74%{opacity:1;transform:none}to{opacity:0}}@keyframes raya{from{transform:scaleX(.1)}}

 /* ---- botones del móvil: planos, del color de Astreo ---- */
 .touch.aventura nav{gap:10px}.touch.aventura nav button{width:46px;min-width:46px;height:46px;padding:0;border:0;border-radius:50%;background:#0c17388c;color:var(--crema)}.touch.aventura nav svg{width:21px;height:21px;stroke-width:2.1}.touch.aventura nav #pause path{stroke-width:3.4}
 .touch.aventura #stick{border:0;background:radial-gradient(#0c173852 0 66%,#f6efdcc7 66.8% 68.6%,transparent 69.4%);box-shadow:none}.touch.aventura #stick>svg{width:100%;height:100%;color:var(--crema);stroke-width:2.6;opacity:.95}
 .touch.aventura #nub{width:39%;height:39%;border:0;background:var(--crema);box-shadow:0 3px 0 #0c173866}
 .touch.aventura #pad button{border:0;background:#0c17389e;color:var(--crema);box-shadow:none;filter:none}.touch.aventura #pad button svg{width:46%;height:46%;stroke-width:2;filter:none}.touch.aventura #pad button span{display:none}
 .touch.aventura #pad .grande{background:var(--azul);box-shadow:inset 0 0 0 3px var(--crema)}.touch.aventura #pad .grande svg{width:40%;height:40%;stroke-width:2.2}
 .touch.aventura #pad :is(.on,.pressed){background:var(--oro);color:var(--noche);box-shadow:none;filter:none}.touch.aventura #bajar[hidden]{display:none!important}

 /* ---- menús ---- */
 .aventura #overlay,#partida{position:fixed;inset:0;display:block;padding:0;overflow:hidden;background:linear-gradient(90deg,#0c173873,#0c17381f 70%);backdrop-filter:none;color:var(--crema);font:500 19px/1.35 var(--texto)}
 .aventura #overlay{z-index:8}#partida{z-index:70}.aventura #overlay[hidden],#partida[hidden],.aventura .panel [hidden]{display:none!important}.aventura #overlay>article{display:none!important}
 .aventura .panel{--al:clamp(54px,9.4vh,72px);position:absolute;inset:0 auto 0 0;width:clamp(400px,49vw,680px);display:flex;flex-direction:column;box-sizing:border-box;padding:clamp(14px,6.4vh,54px) clamp(74px,8.4vw,126px) clamp(12px,4.4vh,40px) max(clamp(30px,6vw,88px),calc(env(safe-area-inset-left) + 14px))}
 .aventura .panel.ancho{width:min(1040px,84vw);padding-right:clamp(120px,21vw,250px)}
 /* de la pausa a la partida se cambia de página, sin volver a entrar */
 .aventura #overlay[inert] .panel{visibility:hidden}
 .aventura .curva{position:absolute;inset:0;width:100%;height:100%;z-index:-1;fill:none}
 .aventura .panel header{display:flex;align-items:center;justify-content:space-between;gap:20px;flex:none;margin:0 0 clamp(4px,2.6vh,22px)}
 .aventura :is(#overlay,#partida) .panel h2{margin:0;color:var(--crema);font:400 clamp(30px,7.4vh,56px)/1.1 var(--titulo);letter-spacing:0}
 .aventura .panel p,.touch.aventura #overlay .panel p{margin:0 0 14px;max-width:34em;color:var(--crema);font:500 clamp(17px,2.9vh,21px)/1.36 var(--texto)}
 .aventura .lista{display:flex;flex-direction:column;margin-left:-26px;flex:0 1 auto;min-height:44px;overflow:hidden auto;overscroll-behavior:contain;touch-action:pan-y;scrollbar-width:none}
 .aventura .lista button{display:flex;align-items:center;gap:12px;width:100%;min-height:44px;height:var(--al);flex:0 1 auto;margin:0;padding:3px 46px 0 28px;border:0;border-radius:0;background:none;color:var(--crema);font:400 clamp(21px,4.6vh,34px)/1.1 var(--titulo);text-align:left;cursor:pointer;touch-action:manipulation;transition:none}
 .aventura .lista button:focus{background:var(--hoja-oro);color:var(--noche)}.aventura .lista small{margin-left:auto;font:500 .62em/1 var(--texto);opacity:.85}
 .aventura .lista .estrella path{fill:currentColor}
 .aventura .texto{border:0;border-radius:0;background:none;color:var(--crema);min-width:44px;min-height:44px;height:auto;padding:4px 10px;font:500 21px/1 var(--texto);cursor:pointer;text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:6px;text-decoration-color:#f6efdc80;touch-action:manipulation}.aventura .texto:is(:hover,:focus-visible){background:none;color:var(--oro);text-decoration-color:currentColor}
 .aventura .panel .pie,.touch.aventura #overlay .panel .pie{margin:auto 0 0;padding-top:10px;max-width:none;font-size:clamp(15px,2.6vh,19px);opacity:.9}
 .aventura .rollo{flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;margin:0 -12px 0 -16px;padding:0 12px 0 16px;touch-action:pan-y;scrollbar-width:thin;scrollbar-color:var(--crema) transparent}
 .aventura #creditos{margin:0;max-width:46em}.aventura #creditos dt{color:var(--oro);font:400 clamp(20px,3vh,25px)/1.25 var(--titulo,Marcellus,Georgia,serif);margin:0 0 4px}.aventura #creditos dd{margin:0 0 18px;font:500 17px/1.45 var(--texto);user-select:text;-webkit-user-select:text;overflow-wrap:anywhere}.aventura #creditos[hidden]{display:none}
 .aventura #mandos{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(225px,100%),1fr));gap:clamp(8px,1.8vh,15px) 34px;margin:0}.aventura #mandos div{display:grid;grid-template-columns:auto 1fr;gap:12px;align-items:baseline;font-size:20px;line-height:1.25}.aventura #mandos b{color:var(--oro);font:400 20px/1.25 var(--titulo);min-width:78px}.aventura #mandos span{min-width:0}

 /* ---- ajustes ---- */
 .aventura #gfxBox{display:block;color:var(--crema)}.aventura #gfxBox h3{margin:20px 0 8px;font:400 25px/1.2 var(--titulo);color:var(--oro)}.aventura #gfxBox h3:first-child{margin-top:0}
 .aventura #gfxBox .presets{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 8px -14px}.aventura #gfxBox .presets button{width:auto;min-width:112px;height:46px;padding:0 30px;border:0;border-radius:0;background:none;color:var(--crema);font:700 20px/1 var(--texto)}.aventura #gfxBox .presets button.on{background:var(--gota-oro);color:var(--noche)}.aventura #gfxBox .presets button:focus-visible{text-decoration:underline;text-underline-offset:5px}
 .aventura #gfxBox .rows{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:2px 38px;margin:0 0 8px}.aventura #gfxBox label{display:flex;min-height:46px;align-items:center;justify-content:space-between;gap:12px;color:var(--crema);font:500 19px/1.2 var(--texto);border-bottom:1px solid #f6efdc33}
 .aventura #gfxBox select{appearance:none;-webkit-appearance:none;width:auto;min-width:0;max-width:56%;height:44px;padding:0 24px 0 8px;border:0;border-radius:0;background:url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 14 9"><path fill="none" stroke="#ffd25e" stroke-width="2.4" d="M1.5 1.5 7 7l5.5-5.5"/></svg>')}") right 4px center/13px no-repeat;color:var(--oro);font:700 19px/1 var(--texto);text-align:right;text-align-last:right;cursor:pointer}.aventura #gfxBox option{background:var(--hondo);color:var(--crema)}.aventura #gfxBox select:focus-visible{outline:2px solid var(--oro)}
 .aventura #gfxBox summary{min-height:44px;display:flex;align-items:center;gap:9px;font:500 19px/1 var(--texto);text-decoration:underline;text-decoration-color:#f6efdc80;text-underline-offset:6px;cursor:pointer;list-style:none}.aventura #gfxBox summary::-webkit-details-marker{display:none}
 .aventura #gfxBox .info{margin:4px 0 10px;min-height:0;color:var(--crema);font:500 16px/1.35 var(--texto);opacity:.85}
 .aventura #gfxBox #gfxApply{display:block;width:auto;min-width:250px;height:52px;min-height:52px;margin:6px 0 12px -10px;padding:0 44px;border:0;border-radius:0;background:var(--gota-crema);color:var(--noche);font:700 20px/1 var(--texto)}.aventura #gfxBox #gfxApply:is(:hover,:focus-visible){background:var(--gota-oro)}
 .aventura #gfxBox #diagCopia{width:auto;font-size:18px;margin:0 0 10px -10px}.aventura :is(#diagTexto,#partidaCodigo){border:0;border-radius:4px;background:var(--noche);color:var(--crema);font:14px/1.4 ui-monospace,Consolas,monospace}

 /* ---- avisos ---- */
 #sinGpu{position:fixed;right:max(22px,env(safe-area-inset-right));bottom:max(22px,env(safe-area-inset-bottom));z-index:80;width:min(380px,calc(100vw - 44px));box-sizing:border-box;padding:20px 26px 16px;background:#152a66f5;border-top:4px solid #f6efdcf5;color:var(--crema);font:500 19px/1.4 var(--texto)}#sinGpu p{margin:0 0 8px;color:inherit;font:inherit}
 .aventura #recover{border:0;background:var(--hondo);color:var(--crema);font:400 24px/1.3 var(--titulo)}

 /* ---- movimiento de las interfaces: solo posición, tamaño y transparencia, que no cuestan al jugar ---- */
 @keyframes entra{from{opacity:0;transform:translateX(-24px)}}
 @keyframes entraD{from{opacity:0;transform:translateX(26px)}}
 @keyframes sube{from{opacity:0;transform:translateY(16px)}}
 @keyframes asoma{from{opacity:0;transform:scale(.6)}}
 @keyframes gira{from{opacity:0;transform:rotate(-180deg) scale(.2)}}
 @keyframes desliza{from{transform:translateX(-104%)}}
 @keyframes aparece{from{opacity:0}}
 .aventura #overlay,#partida{animation:aparece .22s}
 .aventura .curva{animation:desliza .42s cubic-bezier(.16,.95,.25,1)}
 .aventura .panel header{animation:entra .3s .1s backwards cubic-bezier(.2,.8,.3,1)}
 .aventura .lista button{position:relative;isolation:isolate;animation:entra .26s backwards cubic-bezier(.2,.8,.3,1)}
 .aventura .lista button:nth-child(1){animation-delay:.05s}.aventura .lista button:nth-child(2){animation-delay:.08s}.aventura .lista button:nth-child(3){animation-delay:.11s}.aventura .lista button:nth-child(4){animation-delay:.14s}.aventura .lista button:nth-child(5){animation-delay:.17s}.aventura .lista button:nth-child(n+6){animation-delay:.2s}
 .aventura .lista button:before{content:'';position:absolute;inset:0;z-index:-1;background:var(--hoja-oro);opacity:0;transform:scaleX(.25);transform-origin:0 50%;transition:transform .24s cubic-bezier(.2,1.35,.4,1),opacity .1s}
 .aventura .lista button:focus{background:none}.aventura .lista button:focus:before{opacity:1;transform:none}.aventura .lista button:active:before{transform:scale(.97,.9)}
 .aventura .lista .estrella{animation:gira .5s .2s backwards cubic-bezier(.2,1.2,.4,1)}
 .aventura .texto{transition:transform .12s}.aventura .texto:active{transform:translateX(-5px)}
 .aventura #gfxBox .presets button.on{animation:pulsa .28s}@keyframes pulsa{40%{transform:scale(1.1,.92)}}.aventura #gfxBox #gfxApply{transition:transform .12s}.aventura #gfxBox #gfxApply:active{transform:scale(.96)}
 .aventura .fuera{position:fixed;inset:0;z-index:7;pointer-events:none;overflow:hidden}.aventura .fuera .panel{animation:none;padding:0}.aventura .fuera .curva{animation:quita .3s forwards cubic-bezier(.5,0,.9,.4)}@keyframes quita{to{transform:translateX(-108%)}}
 .aventura .fuera.velo{background:linear-gradient(90deg,#0c1738d9,#0c173899 32%,#0c173800 72%);animation:borra .7s forwards}@keyframes borra{to{opacity:0}}
 #partida.ya,#partida.ya .curva{animation:none}
 #partida.portada{animation:aparece 1.1s}#partida.portada header{animation:sube 1s .15s backwards cubic-bezier(.2,.8,.3,1)}#partida.portada p{animation:sube .8s .45s backwards cubic-bezier(.2,.8,.3,1)}#partida.portada .lista{animation:sube .7s .6s backwards cubic-bezier(.2,.8,.3,1)}
 .aventura:not(.en-menu) :is(#pad button,nav button,#stick){animation:asoma .3s backwards cubic-bezier(.2,1.3,.4,1)}
 .touch.aventura #pad button{transition:transform .13s cubic-bezier(.2,1.6,.4,1)}.touch.aventura #pad button.pressed{transform:scale(.88)}
 .touch.aventura #pad button:after{content:'';position:absolute;inset:0;border-radius:50%;border:3px solid var(--oro);opacity:0;pointer-events:none}.touch.aventura #pad button.pressed:after{animation:onda .42s}@keyframes onda{from{opacity:.9}to{opacity:0;transform:scale(1.55)}}
 #guardado.on .estrella{animation:gira .6s cubic-bezier(.2,1.2,.4,1)}
 #lugar strong{animation:sube .9s backwards cubic-bezier(.2,.8,.3,1)}#lugar small{animation:sube .8s .45s backwards cubic-bezier(.2,.8,.3,1)}#lugar .estrella{animation:gira .8s .2s backwards cubic-bezier(.2,1.2,.4,1)}
 @media(prefers-reduced-motion:reduce){.aventura :is(.curva,.panel,.panel *,.lista button,.estrella,#pad button,nav button,#stick,#lugar *),.aventura :is(.lista,#pad) button:before,#partida,#partida *{animation-duration:.01s!important;animation-delay:0s!important;transition:none!important}}

 /* pantallas grandes: todo crece a la vez */
 @media(min-height:860px) and (orientation:landscape){.aventura .panel{--al:clamp(72px,8vh,104px);width:clamp(660px,46vw,1000px)}.aventura .panel.ancho{width:min(1400px,82vw);padding-right:clamp(200px,19vw,330px)}.aventura .lista button{font-size:clamp(34px,4.1vh,54px)}.aventura .panel p{font-size:clamp(21px,2.6vh,32px)}.aventura .panel .pie{font-size:clamp(19px,2.2vh,28px)}.aventura .texto{font-size:26px}.aventura #mandos div,.aventura #mandos b{font-size:25px}.aventura #gfxBox :is(label,select,summary),.aventura #gfxBox .presets button{font-size:23px}.aventura #gfxBox label{min-height:56px}.aventura #gfxBox h3{font-size:31px}.aventura #gfxBox .info{font-size:20px}.aventura #hint,.aventura #hint b,.aventura #guardado{font-size:23px}.aventura #hablar{font-size:26px;min-height:60px}.aventura #hablar small{font-size:23px}.aventura #label{font-size:32px}#lugar strong{font-size:clamp(72px,8vh,110px)}#lugar small{font-size:26px}.aventura #dialogo{width:min(1400px,78vw)}.aventura :is(#dialogoTexto,#dialogo>div:first-child){font-size:clamp(33px,3.9vh,54px)}.aventura #dialogoQuien{font-size:clamp(28px,3.4vh,46px)}.aventura #dialogoOpciones button{font-size:clamp(25px,3vh,40px);min-height:58px}.aventura #fps{font-size:20px}}
 @media(max-height:480px){.aventura .panel{--al:46px;width:clamp(330px,52vw,520px);padding-right:clamp(60px,9vw,96px)}.aventura .panel.ancho{width:min(860px,88vw);padding-right:clamp(110px,21vw,185px)}.aventura .panel.muchas{width:min(800px,84vw);padding-right:clamp(100px,19vw,170px)}.aventura .muchas .lista{display:grid;grid-template-columns:1fr 1fr}.aventura .muchas .lista button{padding-right:20px}.aventura #menuPie{display:none}#partida #partidaCodigo{height:42px;min-height:42px;flex:none;margin-bottom:6px}.aventura #partida .panel p{margin-bottom:8px}.aventura #label{font-size:21px}.aventura #mandos div{font-size:18px}#lugar{top:9vh}}
 @media(max-height:480px) and (orientation:landscape){#sinGpu{width:min(290px,36vw);padding:12px 18px 6px;font-size:16px;line-height:1.3}}
 @media(orientation:portrait){#sinGpu{bottom:auto;top:max(22px,env(safe-area-inset-top))}.aventura .panel,.aventura .panel.ancho{--al:60px;width:100%;padding:max(34px,calc(env(safe-area-inset-top) + 18px)) clamp(58px,17vw,120px) max(24px,env(safe-area-inset-bottom)) 32px}.aventura .panel.ancho{padding-right:clamp(62px,18vw,130px)}.aventura .curva{height:136%}.aventura :is(#overlay,#partida) .panel h2{font-size:clamp(34px,9.5vw,52px)}.aventura .panel header{margin-bottom:18px}.aventura .lista button{font-size:clamp(23px,6.4vw,32px)}.aventura .texto{font-size:20px}#lugar{top:16vh}#lugar strong{font-size:clamp(36px,10.5vw,64px)}}
@media(prefers-reduced-motion:reduce){#lugar .raya i{animation:none}}
 </style>`);
 document.body.classList.add('aventura');
 // Con cualquier menú abierto no asoma nada de lo de jugar
 let abierto=null;
 const enMenu=()=>{
  const p=$('partida'),si=!!p&&!p.hidden,ahora=si?(p.classList.contains('portada')?'portada':'panel'):$('overlay').hidden?'':'panel';document.body.classList.toggle('en-menu',!!ahora);$('overlay').inert=si;
  if(abierto!==null&&!!ahora!==!!abierto)ahora?ahora==='panel'&&SONIDOS.toca('abre'):despide();abierto=ahora;medida=ahora==='panel'?(si?p.firstElementChild:$('menu')).offsetWidth:0
 };
 // Al cerrar, la curva se va por donde vino (y la portada se desvanece), con el juego ya en marcha
 let medida=0;
 function despide(){
  if(abierto!=='portada')SONIDOS.toca('cierra');document.querySelector('.fuera')?.remove();const f=document.createElement('div');f.className='fuera'+(abierto==='portada'?' velo':'');
  if(abierto!=='portada')f.innerHTML='<div class="panel" style="width:'+medida+'px">'+curva+'</div>';document.body.append(f);setTimeout(()=>f.remove(),abierto==='portada'?720:320)
 }
 const quieto=matchMedia('(prefers-reduced-motion:reduce)');
 // Entrada suave de algo que cambia: anima(elementos, desde, ms, pausa entre uno y otro)
 const anima=(l,desde={opacity:0,transform:'translateX(-24px)'},ms=260,pausa=24)=>{if(!quieto.matches)[l].flat().forEach((x,i)=>x.animate([desde,{}],{duration:ms,delay:Math.min(i*pausa,260),fill:'backwards',easing:'cubic-bezier(.2,.8,.3,1)'}))};
 // La curva pasa de un ancho a otro sin salto
 const estira=(panel,cambia)=>{const a=panel.offsetWidth;cambia();const b=panel.offsetWidth;medida=b;if(a&&b&&a!==b&&!quieto.matches)panel.querySelector('.curva').animate([{transform:'scaleX('+a/b+')',transformOrigin:'0 0'},{transform:'none',transformOrigin:'0 0'}],{duration:300,easing:'cubic-bezier(.2,.9,.3,1)'})};
 // Teclado de los menús: flechas para moverse, y lo que se señala con el ratón queda elegido
 function mueve(caja,e){
  const paso={ArrowDown:1,ArrowUp:-1}[e.code];if(!paso||/SELECT|TEXTAREA/.test(document.activeElement?.tagName))return false;
  const b=[...caja.querySelectorAll('.lista button')].filter(b=>b.offsetParent),i=b.indexOf(document.activeElement);if(b.length){const k=i<0?0:(i+paso+b.length)%b.length;b[k].focus();SONIDOS.toca('mueve',k)}e.preventDefault();return true
 }
 const señala=caja=>caja.addEventListener('pointerover',e=>{const b=e.pointerType==='mouse'&&e.target.closest?.('.lista button');if(b&&b!==document.activeElement){b.focus({preventScroll:true});SONIDOS.toca('mueve',[...b.parentElement.children].indexOf(b))}});
 // Lo que se pulsa en un menú: volver suena distinto que elegir
 addEventListener('click',e=>{const b=e.target.closest?.('.aventura .panel button,#sinGpu button');if(b&&b.id!=='resume'&&!/^Seguir$/.test(b.textContent))SONIDOS.toca(/^(Volver$|No,|Seguir|Entendido)/.test(b.textContent)?'vuelve':b.closest('.presets')?'marca':/^Empezar|^Continuar/.test(b.textContent)?'empieza':'elige')},true);
 addEventListener('change',e=>{if(e.target.closest?.('.aventura .panel select'))SONIDOS.toca('marca')},true);
 return {enMenu,anima,estira,C,estrella,curva,mueve,señala}
})();
