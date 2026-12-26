// Aspecto de la aventura: colores, letras, formas y las piezas que comparten todas las pantallas. La idea y las reglas están en aventura/INTERFAZ.md.
// En corto: tinta de medianoche y marfil; el oro viejo solo señala lo elegido; todo se dibuja con trazos de cuerno (gui/trazo.js) y se ordena en órbitas.
const ESTILO=(()=>{
 const LETRAS=/*LETRAS*/__LETRAS__/*FIN-LETRAS*/;   // {archivo: base64}: las pone el compilador desde aventura/letras (licencia libre OFL)
 const C={noche:'#0b1226',hondo:'#141f3c',azul:'#2a3a63',crema:'#efe5cc',papel:'#e4d8b9',tinta:'#20243a',oro:'#e3bb63',oroViejo:'#b98f42',mineral:'#98a0ab',hoja:'#9dbf7c',agua:'#86bcc4',astral:'#ab9ae6',brasa:'#e5835a'};
 const url=s=>`url("data:image/svg+xml,${encodeURIComponent(s)}")`,svg=(v,d,c,o=1)=>url(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${v}" preserveAspectRatio="none"><path fill="${c}" fill-opacity="${o}" d="${d}"/></svg>`);
 // Placa: punta a la izquierda y un cuerno arriba a la derecha. Se estira sin deformar las puntas
 const placa=(c,o)=>`${svg('0 0 26 44','M26 0C14 1 5 9 0 26 8 37 16 43 26 44Z',c,o)} left/26px 100% no-repeat,${svg('0 0 34 44','M0 0H14C22 1 29 1 34 0 35 18 24 42 6 44H0Z',c,o)} right/34px 100% no-repeat,${svg('0 0 10 44','M0 0H10V44H0Z',c,o)} ${o<1?26:24}px 0/calc(100% - ${o<1?60:56}px) 100% no-repeat`;
 const gota=(c,o)=>`${svg('0 0 22 44','M22 0C12 2 4 11 0 24 6 35 13 42 22 44Z',c,o)} left/22px 100% no-repeat,${svg('0 0 22 44','M0 0C10 2 18 9 22 20 18 33 10 42 0 44Z',c,o)} right/22px 100% no-repeat,${svg('0 0 10 44','M0 0H10V44H0Z',c,o)} ${o<1?22:20}px 0/calc(100% - ${o<1?44:40}px) 100% no-repeat`;
 // Un trazo largo de pincel, para subrayar lo elegido, y uno fino, para separar
 const raya=(c,g,o=1)=>svg('0 0 300 12',TRAZO.pincel([[2,7],[70,5],[180,6.4],[298,4]],g,'c'),c,o),hilo=(c,o)=>svg('0 0 300 6',TRAZO.pincel([[0,3],[120,2.400],[300,3.400]],2.2,'h'),c,o);
 const ESTRELLA=TRAZO.estrella(0,0,12),estrella=(c='currentColor')=>`<svg class="estrella" viewBox="-12 -12 24 24" aria-hidden="true"><path fill="${c}" stroke="none" d="${ESTRELLA}"/></svg>`;
 // Cielo pinchado: puntos siempre iguales, sin dibujar una imagen
 const cielo=(n,w,h,s=7)=>{let r='',a=s;const z=()=>(a=(a*16807)%2147483647)/2147483647;for(let i=0;i<n;i++)r+=TRAZO.punto(z()*w,z()*h,.5+z()*z()*1.500);return r};
 // El fondo de los menús: el borde de un astro oscuro, con su órbita, que deja ver el juego a la derecha
 const LIMBO=[[470,-10],[548,110],[590,250],[598,390],[574,540],[508,690],[492,730]],borde=TRAZO.curva(LIMBO,false,8).map(p=>p.map(n=>n.toFixed(1)).join(' ')).join('L');
 const curva=`<svg class="curva" viewBox="0 0 620 720" preserveAspectRatio="none" aria-hidden="true"><path fill="${C.noche}" d="M0 -10L${borde}L0 730Z"/><path fill="${C.crema}" opacity=".3" d="${cielo(46,560,720)}"/><path fill="${C.hondo}" d="M0 520C160 566 350 604 545 604L508 690 492 730H0Z"/><path class="orb" d="${TRAZO.pincel(LIMBO.map(([x,y])=>[x+13,y]).slice(0,6),5.500,'h',8)}"/></svg>`;
 document.head.insertAdjacentHTML('beforeend',`<style>
 @font-face{font-family:Almendra;font-weight:400;src:url(data:font/woff2;base64,${LETRAS['almendra.woff2']})}
 @font-face{font-family:Almendra;font-weight:700;src:url(data:font/woff2;base64,${LETRAS['almendra-negra.woff2']})}
 @font-face{font-family:Alegreya;font-weight:500;src:url(data:font/woff2;base64,${LETRAS['alegreya.woff2']})}
 @font-face{font-family:Alegreya;font-weight:500;font-style:italic;src:url(data:font/woff2;base64,${LETRAS['alegreya-cursiva.woff2']})}
 @font-face{font-family:"Alegreya Sans";font-weight:500;src:url(data:font/woff2;base64,${LETRAS['alegreya-sans-500.woff2']})}
 @font-face{font-family:"Alegreya Sans";font-weight:700;src:url(data:font/woff2;base64,${LETRAS['alegreya-sans-700.woff2']})}
 body.aventura{${Object.entries(C).map(([k,v])=>`--${k}:${v}`).join(';')};--titulo:Almendra,Georgia,serif;--relato:Alegreya,Georgia,serif;--texto:"Alegreya Sans","Segoe UI",sans-serif;--sombra:0 1px 2px #070c1cf0,0 0 6px #070c1cb0,0 0 20px #070c1ca0;
  --toca:90ms;--marca:150ms;--panel:220ms;--pantalla:300ms;--sale:cubic-bezier(.2,.8,.3,1);--bota:cubic-bezier(.2,1.35,.4,1);
  --hoja-oro:${placa(C.oro)};--hoja-azul:${placa(C.hondo)};--hoja-noche:${placa(C.noche,.62)};--gota-crema:${placa(C.crema)};--gota-oro:${placa(C.oro)};--gota:${gota(C.oro)};--raya:${raya(C.oro,8)};--raya-crema:${raya(C.crema,6)};--hilo:${hilo(C.crema,.34)};--hilo-tinta:${hilo(C.tinta,.42)};--acento:var(--oro);font-family:var(--texto);font-weight:500}
 body.contraste{--crema:#fffaf0;--oro:#ffd36b;--mineral:#c9d0d8;--noche:#050912;--sombra:0 0 2px #000,0 0 3px #000,0 1px 4px #000,0 0 14px #000}
 .aventura .ico{display:inline-block;width:1.15em;height:1.15em;flex:none;fill:currentColor;stroke:none}
 .aventura .estrella{display:inline-block;width:.82em;height:.82em;flex:none;fill:none;stroke:none}
 .aventura button{font-family:var(--texto);transition:none}.aventura button:focus{outline:0}
 .aventura kbd{min-width:1.75em;height:1.75em;padding:0 .45em;border:0;border-radius:42% 58% 46% 54%/56% 48% 52% 44%;background:var(--crema);color:var(--noche);font:700 .84em/1 var(--texto);text-shadow:none}

 /* ---- al explorar: casi nada ---- */
 .aventura:not(.mira,.duelo) #reticle,.aventura:is(.cine,.hablando) #reticle,.aventura :is(#rivalBtn,#rivalHud,#guardState,#meter,#hpBox,#bar,#arenaMap,#guardHelp,#rutaBox,#rivalBox,#ataquesAbrir,#charge,#guardBtn,#speedFx,#help,#sound,#gfxOpen),.aventura #pad .slot,.aventura.pc nav{display:none!important}
 .aventura .id{position:absolute;opacity:0;pointer-events:none;visibility:hidden}
 .aventura.en-menu #hud{visibility:hidden}.aventura.en-menu #hint,.touch.aventura #hint{display:none}
 .aventura #hud:before{background:linear-gradient(#0b12262e,transparent 18%)}
 .aventura .top{justify-content:flex-end}
 .aventura #label{top:max(12vh,calc(env(safe-area-inset-top) + 52px));left:50%;transform:translateX(-50%);padding:0;border:0;background:none;color:var(--crema);font:400 calc(26px*var(--k))/1.3 var(--titulo);letter-spacing:.01em;text-transform:none;text-shadow:var(--sombra);transition:opacity .35s}
 .aventura #hint{display:flex;align-items:center;gap:8px;margin:0;padding:0;background:none;color:var(--crema);font:500 calc(18px*var(--k))/1 var(--texto);text-shadow:var(--sombra);animation:pista 1.2s 16s forwards}@keyframes pista{to{opacity:0}}
 .aventura #hint kbd{margin:0}.aventura #hint b{margin:0;color:var(--crema);font:700 1em/1 var(--texto)}.aventura #hint span{padding:0 9px 0 0;opacity:0}
 .aventura #fps{position:absolute;top:max(14px,env(safe-area-inset-top));left:max(18px,env(safe-area-inset-left));color:var(--crema);font:500 16px/1.2 var(--texto);font-variant-numeric:tabular-nums;text-shadow:var(--sombra);pointer-events:none}.aventura #fps[hidden],#midiendo[hidden]{display:none}#midiendo{position:absolute;left:50%;top:22%;transform:translateX(-50%);padding:10px 26px;background:#0b1226d9;color:var(--crema);font:500 18px/1.3 var(--texto);pointer-events:none;white-space:nowrap}.aventura #fps canvas{display:none}.aventura #fps.detalle canvas{display:block;position:static;inset:auto;width:100%;height:48px;margin-top:6px}.aventura #fps.detalle{white-space:pre;padding:8px 14px;background:#0b1226c4;font-size:13px;line-height:1.4;text-shadow:none}.aventura #fps small{font-size:1em;opacity:.75}.aventura #fps.medio{color:var(--oro)}.aventura #fps.bajo{color:var(--brasa)}

 /* ---- menús ---- */
 .aventura #overlay,#partida{position:fixed;inset:0;display:block;padding:0;overflow:hidden;background:linear-gradient(90deg,#0b1226b3,#0b122640 60%,#0b122626);backdrop-filter:none;color:var(--crema);font:500 calc(19px*var(--k))/1.35 var(--texto)}
 .aventura #overlay{z-index:8}#partida{z-index:70}.aventura #overlay[hidden],#partida[hidden],.aventura .panel [hidden]{display:none!important}.aventura #overlay>article{display:none!important}
 .aventura .panel{--al:clamp(48px,8.6vh,70px);position:absolute;inset:0 auto 0 0;width:clamp(420px,47vw,720px);display:flex;flex-direction:column;box-sizing:border-box;padding:clamp(12px,5.2vh,46px) clamp(66px,8vw,120px) clamp(10px,3.6vh,34px) max(clamp(24px,4.6vw,70px),calc(env(safe-area-inset-left) + 14px))}
 .aventura .panel.ancho{width:min(1120px,86vw);padding-right:clamp(110px,16vw,210px)}
 .aventura #overlay[inert] .panel{visibility:hidden}
 .aventura .curva{position:absolute;inset:0;width:100%;height:100%;z-index:-1;fill:none;stroke:none}.aventura .curva .orb{fill:var(--acento)}
 .aventura .panel header{display:flex;align-items:center;gap:14px;flex:none;margin:0 0 clamp(4px,2.2vh,18px)}.aventura .panel header .texto{margin-left:auto}
 .aventura .panel header>.ico{width:clamp(28px,6vh,46px);height:clamp(28px,6vh,46px);color:var(--acento)}
 .aventura :is(#overlay,#partida) .panel h2{margin:0;color:var(--crema);font:400 clamp(31px,7.2vh,58px)/1.05 var(--titulo);letter-spacing:0}
 .aventura .panel p,.touch.aventura #overlay .panel p{margin:0 0 14px;max-width:34em;color:var(--crema);font:500 calc(clamp(17px,2.8vh,21px)*var(--k))/1.36 var(--texto)}
 /* La lista: cada entrada cuelga de la órbita (--x lo pone ESTILO.orbita) */
 .aventura .lista{position:relative;display:flex;flex-direction:column;flex:0 1 auto;min-height:44px;margin:0 -30px 0 -12px;overflow:hidden auto;overscroll-behavior:contain;touch-action:pan-y;scrollbar-width:none}
 .aventura .lista button{position:relative;isolation:isolate;display:flex;align-items:center;gap:clamp(10px,1.4vw,18px);width:auto;min-height:44px;height:var(--al);flex:0 1 auto;margin:0 0 0 var(--x,0px);padding:0 34px 0 4px;border:0;border-radius:0;background:none;color:var(--crema);font:400 calc(clamp(21px,4.4vh,33px)*var(--k))/1.1 var(--titulo);text-align:left;cursor:pointer;touch-action:manipulation;transition:color var(--marca),translate var(--marca) var(--sale)}
 .aventura .lista .nudo{position:relative;display:grid;place-items:center;width:1.5em;height:1.5em;flex:none;color:var(--mineral)}.aventura .lista .nudo .ico{width:.94em;height:.94em;transition:transform var(--marca) var(--bota)}
 .aventura .lista .nudo:before{content:'';position:absolute;inset:0;background:var(--astro) center/100% 100% no-repeat;opacity:0;transform:rotate(-50deg) scale(.4);transition:transform .26s var(--bota),opacity .1s}
 .aventura .lista .rot{position:relative;padding:.1em 0 .16em}.aventura .lista .rot:after{content:'';position:absolute;left:-6px;right:-26px;bottom:-.12em;height:.3em;background:var(--raya) 0 0/100% 100% no-repeat;transform:scaleX(0);transform-origin:0 50%;transition:transform .22s var(--sale)}
 .aventura .lista button:focus{color:var(--oro);translate:9px 0}.aventura .lista button:focus .rot:after{transform:none}.aventura .lista button:focus .nudo{color:var(--noche)}.aventura .lista button:focus .nudo:before{opacity:1;transform:none}.aventura .lista button:focus .nudo .ico{position:relative;transform:scale(.72)}
 .aventura .lista button:active{translate:14px 0}.aventura .lista button:disabled{opacity:.5}
 .aventura .lista small{margin-left:14px;font:500 .62em/1 var(--texto);opacity:.85}.aventura .lista .estrella path{fill:currentColor}
 .aventura .lista button[data-tono=mal]:focus{color:var(--brasa)}
 .aventura .lista .arcoL{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:-1;overflow:visible;stroke:none;fill:var(--crema);opacity:.34}
 .aventura .texto{display:inline-flex;align-items:center;gap:8px;border:0;border-radius:0;background:none;color:var(--crema);min-width:44px;min-height:44px;height:auto;padding:4px 10px;font:500 calc(20px*var(--k))/1 var(--texto);cursor:pointer;touch-action:manipulation;background:var(--raya-crema) 8px calc(50% + 15px)/0 5px no-repeat;transition:background-size .18s var(--sale),color .12s}.aventura .texto .ico{color:var(--acento)}
 .aventura .texto:is(:hover,:focus-visible){color:var(--oro);background:var(--raya) 8px calc(50% + 15px)/calc(100% - 14px) 5px no-repeat}.aventura .texto:active{transform:translateX(-4px)}
 .aventura .panel .pie,.touch.aventura #overlay .panel .pie{margin:auto 0 0;padding-top:10px;max-width:none;font-size:calc(clamp(15px,2.5vh,19px)*var(--k));opacity:.9}
 .aventura .rollo{flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;margin:0 -12px 0 -16px;padding:0 12px 6px 16px;touch-action:pan-y;scrollbar-width:thin;scrollbar-color:var(--mineral) transparent}
 .aventura #creditos{margin:0;max-width:46em}.aventura #creditos dt{color:var(--acento);font:400 clamp(20px,3vh,25px)/1.25 var(--titulo,Almendra,Georgia,serif);margin:0 0 4px}.aventura #creditos dd{margin:0 0 18px;font:500 calc(17px*var(--k))/1.45 var(--texto);user-select:text;-webkit-user-select:text;overflow-wrap:anywhere}.aventura #creditos[hidden]{display:none}
 body.aventura:not(.touch) #mandos b{font:700 calc(18px*var(--k))/1.35 var(--texto)}
 .aventura #mandos{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(245px,100%),1fr));gap:clamp(8px,1.8vh,15px) 34px;margin:0}.aventura #mandos div{display:grid;grid-template-columns:auto 1fr;gap:12px;align-items:baseline;font-size:calc(19px*var(--k));line-height:1.25}.aventura #mandos b{color:var(--acento);font:400 calc(20px*var(--k))/1.25 var(--titulo);min-width:78px}.aventura #mandos span{min-width:0}

 /* ---- ajustes: una fila es una frase con su valor entre dos cuernos ---- */
 .aventura .capitulos{display:flex;flex-wrap:wrap;gap:0 4px;flex:none;margin:-4px 0 clamp(4px,1.4vh,12px) -10px}.aventura .capitulos button{display:inline-flex;align-items:center;gap:7px;height:44px;padding:0 12px;border:0;border-radius:0;background:var(--raya) 10px calc(100% - 5px)/0 6px no-repeat;color:var(--mineral);font:400 calc(21px*var(--k))/1 var(--titulo);cursor:pointer;touch-action:manipulation;transition:background-size .2s var(--sale),color .12s}
 .aventura .capitulos button.on{color:var(--crema);background-size:calc(100% - 18px) 6px}.aventura .capitulos button.on .ico{color:var(--acento)}.aventura .capitulos button:is(:hover,:focus-visible){color:var(--oro)}.aventura .otra{display:none!important}
 .aventura #gfxBox{display:block;color:var(--crema)}.aventura :is(#gfxBox,#mandosBox) h3{display:none}
 .aventura :is(#gfxBox,#mandosBox,#peleaBox) .rows{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(330px,100%),1fr));gap:0 44px;margin:0 0 8px}
 .aventura :is(#gfxBox,#mandosBox,#peleaBox) :is(label,.cambio){display:flex;min-height:50px;align-items:center;justify-content:space-between;gap:12px;color:var(--crema);font:500 calc(19px*var(--k))/1.15 var(--texto);border:0;background:var(--hilo) 0 100%/100% 3px no-repeat}
 .aventura :is(#gfxBox,#mandosBox,#peleaBox,.fichero) select{appearance:none;-webkit-appearance:none;width:auto;min-width:0;max-width:none;flex:0 1 auto;height:44px;padding:0 4px;border:0;border-radius:0;background:none;color:var(--oro);font:700 calc(18px*var(--k))/1 var(--texto);text-align:center;text-align-last:center;cursor:pointer;text-overflow:ellipsis}.aventura option{background:var(--hondo);color:var(--crema)}
 .aventura select:focus-visible{outline:0;background:var(--raya) 4px calc(100% - 6px)/calc(100% - 8px) 5px no-repeat!important}.aventura select:disabled{opacity:.6}
 .aventura .valor{display:flex;align-items:center;flex:0 1 auto;min-width:0;max-width:62%;margin-right:-8px}.aventura .valor button{display:grid;place-items:center;flex:none;width:34px;height:44px;min-width:0;padding:0;border:0;border-radius:0;background:none;color:var(--mineral);cursor:pointer;touch-action:manipulation}.aventura .valor button .ico{width:15px;height:15px}.aventura .valor button:hover{color:var(--oro)}.aventura .valor button:active .ico{transform:scale(.8)}.aventura .valor button:disabled{opacity:.25;cursor:default}
 .aventura #gfxBox .presets{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 8px -8px}.aventura #gfxBox .presets button{width:auto;min-width:88px;height:46px;min-height:44px;padding:0 18px;border:0;border-radius:0;background:none;color:var(--crema);font:700 calc(19px*var(--k))/1 var(--texto)}.aventura #gfxBox .presets button.on{background:var(--gota);color:var(--noche)}.aventura #gfxBox .presets button:focus-visible{color:var(--oro)}.aventura #gfxBox .presets button.on:focus-visible{color:var(--noche);box-shadow:inset 0 -3px 0 var(--noche)}
 .aventura #gfxBox summary,.aventura #mandosBox summary,.aventura #peleaBox summary{min-height:46px;display:flex;align-items:center;gap:9px;width:fit-content;font:400 calc(21px*var(--k))/1 var(--titulo);color:var(--acento);cursor:pointer;list-style:none;text-decoration:none}.aventura summary::-webkit-details-marker{display:none}.aventura summary:before{content:'';width:13px;height:13px;background:var(--cuerno) center/100% 100% no-repeat;transition:transform .16s var(--sale)}.aventura details[open]>summary:before{transform:rotate(90deg)}.aventura summary:focus-visible{outline:0;color:var(--oro)}
 .aventura #gfxBox .info{margin:4px 0 10px;min-height:0;color:var(--crema);font:500 calc(16px*var(--k))/1.35 var(--texto);opacity:.85}
 .aventura .placa,.aventura #gfxBox #gfxApply{display:inline-flex;align-items:center;justify-content:center;gap:9px;width:auto;min-width:200px;height:52px;min-height:48px;margin:6px 10px 12px -4px;padding:0 42px 0 34px;border:0;border-radius:0;background:var(--gota-crema);color:var(--noche);font:700 calc(20px*var(--k))/1 var(--texto);cursor:pointer;touch-action:manipulation;transition:transform .12s var(--sale)}.aventura .placa:is(:hover,:focus-visible),.aventura #gfxBox #gfxApply:is(:hover,:focus-visible){background:var(--gota-oro)}.aventura .placa:active,.aventura #gfxBox #gfxApply:active{transform:scale(.96)}.aventura .placa:disabled{opacity:.45;cursor:default}
 .aventura #gfxBox :is(#diagCopia,#mideEquipo){width:auto;font-size:18px;margin:0 0 10px -10px}.aventura :is(#diagTexto,#partidaCodigo){border:0;border-radius:3px;background:var(--hondo);color:var(--crema);font:14px/1.4 ui-monospace,Consolas,monospace}

 /* ---- avisos ---- */
 #sinGpu{position:fixed;right:max(22px,env(safe-area-inset-right));bottom:max(22px,env(safe-area-inset-bottom));z-index:80;width:min(380px,calc(100vw - 44px));box-sizing:border-box;padding:20px 26px 14px;background:var(--papel);color:var(--tinta);clip-path:polygon(0 6px,34% 0,100% 9px,calc(100% - 5px) 100%,56% calc(100% - 6px),4px 100%);font:500 18px/1.4 var(--texto)}#sinGpu p{margin:0 0 8px;color:inherit;font:inherit}#sinGpu .texto{color:var(--tinta)}
 .aventura #recover{border:0;background:var(--hondo);color:var(--crema);font:400 24px/1.3 var(--titulo)}

 /* ---- movimiento: solo posición, tamaño y transparencia, que no cuestan al jugar ---- */
 @keyframes entra{from{opacity:0;transform:translateX(-24px)}}
 @keyframes entraD{from{opacity:0;transform:translateX(26px)}}
 @keyframes sube{from{opacity:0;transform:translateY(16px)}}
 @keyframes asoma{from{opacity:0;transform:scale(.6)}}
 @keyframes gira{from{opacity:0;transform:rotate(-180deg) scale(.2)}}
 @keyframes desliza{from{transform:translateX(-104%)}}
 @keyframes aparece{from{opacity:0}}
 .aventura #overlay,#partida{animation:aparece .18s}
 .aventura .curva{animation:desliza .32s cubic-bezier(.16,.95,.25,1)}
 .aventura .panel header{animation:entra .24s .06s backwards var(--sale)}
 .aventura .lista button{animation:cuelga .24s backwards var(--sale)}@keyframes cuelga{from{opacity:0;transform:translate(-30px,-10px)}}
 .aventura .lista button:nth-of-type(1){animation-delay:.04s}.aventura .lista button:nth-of-type(2){animation-delay:.07s}.aventura .lista button:nth-of-type(3){animation-delay:.1s}.aventura .lista button:nth-of-type(4){animation-delay:.13s}.aventura .lista button:nth-of-type(n+5){animation-delay:.16s}
 .aventura #gfxBox .presets button.on{animation:pulsa .28s}@keyframes pulsa{40%{transform:scale(1.1,.92)}}
 .aventura .fuera{position:fixed;inset:0;z-index:7;pointer-events:none;overflow:hidden}.aventura .fuera .panel{animation:none;padding:0}.aventura .fuera .curva{animation:quita .28s forwards cubic-bezier(.5,0,.9,.4)}@keyframes quita{to{transform:translateX(-108%)}}
 .aventura .fuera.velo{background:linear-gradient(90deg,#0b1226d9,#0b122699 32%,#0b122600 72%);animation:borra .7s forwards}@keyframes borra{to{opacity:0}}
 #partida.ya,#partida.ya .curva{animation:none}
 .aventura:not(.en-menu) :is(#pad button,nav button,#stick){animation:asoma .3s backwards cubic-bezier(.2,1.3,.4,1)}
 body.calma :is(.curva,.panel,.panel *,.lienzo,.lienzo *,.estrella,#pad button,nav button,#stick,#lugar,#lugar *,#partida,#partida *,.dialogo *,#rumbo,#meta),body.calma :is(.lista,#pad) button:before{animation-duration:.01s!important;animation-delay:0s!important;transition-duration:.01s!important}

 /* pantallas grandes: todo crece a la vez */
 @media(min-height:860px) and (orientation:landscape){.aventura .panel{--al:clamp(64px,7.4vh,96px);width:clamp(660px,45vw,1000px)}.aventura .panel.ancho{width:min(1500px,84vw);padding-right:clamp(190px,17vw,310px)}.aventura .lista button{font-size:calc(clamp(33px,3.9vh,52px)*var(--k))}.aventura .panel p{font-size:calc(clamp(21px,2.5vh,30px)*var(--k))}.aventura .panel .pie{font-size:clamp(19px,2.1vh,26px)}.aventura .texto{font-size:25px}.aventura .capitulos button{font-size:27px;height:54px}.aventura #mandos div,.aventura #mandos b{font-size:24px}.aventura :is(#gfxBox,#mandosBox,#peleaBox) :is(label,select,summary,.cambio),.aventura #gfxBox .presets button{font-size:calc(23px*var(--k))}.aventura :is(#gfxBox,#mandosBox,#peleaBox) :is(label,.cambio){min-height:60px}.aventura :is(#gfxBox,#mandosBox,#peleaBox) .rows{grid-template-columns:repeat(auto-fit,minmax(420px,1fr))}.aventura #gfxBox .info{font-size:20px}.aventura #hint{font-size:22px}.aventura #label{font-size:34px}.aventura #fps{font-size:20px}}
 @media(max-height:480px){.aventura .panel{--al:46px;width:clamp(330px,52vw,520px);padding-right:clamp(56px,8vw,90px)}.aventura .panel.ancho{width:min(900px,92vw);padding-right:clamp(84px,13vw,140px)}.aventura .panel.muchas{width:min(800px,86vw);padding-right:clamp(90px,15vw,150px)}.aventura .muchas .lista{display:grid;grid-template-columns:1fr 1fr}.aventura .muchas .lista .arcoL{display:none}.aventura .muchas .lista button{margin-left:0;padding-right:14px}#partida #partidaCodigo{height:42px;min-height:42px;flex:none;margin-bottom:6px}.aventura #partida .panel p{margin-bottom:8px}.aventura #label{font-size:21px;top:max(15vh,calc(env(safe-area-inset-top) + 46px))}.aventura #mandos div{font-size:calc(18px*var(--k))}.aventura .panel header{margin-bottom:4px}.aventura .capitulos button{font-size:calc(19px*var(--k));padding:0 9px}.aventura :is(#gfxBox,#mandosBox,#peleaBox) :is(label,.cambio){min-height:46px}}
 @media(max-height:480px) and (orientation:landscape){#sinGpu{width:min(290px,36vw);padding:12px 18px 6px;font-size:16px;line-height:1.3}}
 @media(orientation:portrait){#sinGpu{bottom:auto;top:max(22px,env(safe-area-inset-top))}.aventura .panel,.aventura .panel.ancho{--al:58px;width:100%;padding:max(30px,calc(env(safe-area-inset-top) + 16px)) clamp(44px,13vw,100px) max(20px,env(safe-area-inset-bottom)) 24px}.aventura .panel.ancho{padding-right:clamp(48px,14vw,110px)}.aventura .curva{top:-40%;height:165%}.aventura :is(#overlay,#partida) .panel h2{font-size:clamp(33px,9vw,52px)}.aventura .panel header{margin-bottom:14px}.aventura .lista button{font-size:calc(clamp(22px,6.2vw,31px)*var(--k))}.aventura .texto{font-size:calc(19px*var(--k))}.aventura .valor{max-width:58%}.aventura #gfxBox .presets{flex-wrap:nowrap;gap:0;margin-left:-12px}.aventura #gfxBox .presets button{padding:0 14px;min-width:0;flex:1 1 0}}
 </style>`);
 {const r=document.body.style;r.setProperty('--astro',svg('0 0 100 100',TRAZO.silueta.astro,C.oro));r.setProperty('--cuerno',svg('0 0 24 24',TRAZO.dibuja('c 5 5,3 14,8 19.500,12|c 5 5,21 14,16 19.500,12'),C.oro))}
 document.body.classList.add('aventura');
 // Con cualquier menú abierto no asoma nada de lo de jugar
 let abierto=null;
 const enMenu=()=>{
  const p=$('partida'),si=!!p&&!p.hidden,ahora=si?(p.classList.contains('portada')?'portada':'panel'):$('overlay').hidden?'':'panel';document.body.classList.toggle('en-menu',!!ahora);$('overlay').inert=si;
  if(abierto!==null&&!!ahora!==!!abierto)ahora?ahora==='panel'&&SONIDOS.toca('abre'):despide();abierto=ahora;medida=ahora==='panel'?(si?p.firstElementChild:$('menu')).offsetWidth:0
 };
 // Al cerrar, el astro oscuro se va por donde vino (y la portada se desvanece), con el juego ya en marcha
 let medida=0;
 function despide(){
  if(abierto!=='portada')SONIDOS.toca('cierra');document.querySelector('.fuera')?.remove();const f=document.createElement('div');f.className='fuera'+(abierto==='portada'?' velo':'');
  if(abierto!=='portada')f.innerHTML='<div class="panel" style="width:'+medida+'px">'+curva+'</div>';document.body.append(f);setTimeout(()=>f.remove(),abierto==='portada'?720:320)
 }
 // Entrada suave de algo que cambia: anima(elementos, desde, ms, pausa entre uno y otro)
 const anima=(l,desde={opacity:0,transform:'translateX(-24px)'},ms=230,pausa=22)=>{if(!GUI.calma)[l].flat(3).forEach((x,i)=>x.animate([desde,{}],{duration:ms,delay:Math.min(i*pausa,200),fill:'backwards',easing:'cubic-bezier(.2,.8,.3,1)'}))};
 // La curva pasa de un ancho a otro sin salto
 const estira=(panel,cambia)=>{const a=panel.offsetWidth;cambia();const b=panel.offsetWidth;medida=b;if(a&&b&&a!==b&&!GUI.calma)panel.querySelector('.curva').animate([{transform:'scaleX('+a/b+')',transformOrigin:'0 0'},{transform:'none',transformOrigin:'0 0'}],{duration:260,easing:'cubic-bezier(.2,.9,.3,1)'})};
 // Cuelga las entradas de una lista de un arco: la de en medio sale más. «saca»: cuánto, en píxeles
 function orbita(lista,saca=lista.clientHeight*.13){
  const b=[...lista.children].filter(o=>o.tagName==='BUTTON'&&!o.classList.contains('menor')&&o.offsetParent);lista.querySelector('.arcoL')?.remove();if(b.length<2||getComputedStyle(lista).display==='grid'){b.forEach(o=>o.style.removeProperty('--x'));return}
  const h=b[0].offsetHeight*b.length/2,y0=b[0].offsetTop,s=Math.min(saca,54),R=(h*h+s*s)/(2*s),x=y=>Math.sqrt(Math.max(0,R*R-y*y))-(R-s);
  b.forEach(o=>o.style.setProperty('--x',x(o.offsetTop+o.offsetHeight/2-y0-h).toFixed(1)+'px'));
  const n=b[0].querySelector('.nudo');if(!n)return;const c=n.offsetWidth/2+4+(getComputedStyle(lista).position==='static'?lista.offsetLeft:0),l=[];for(let k=0;k<=8;k++){const y=-h+2*h*k/8;l.push([c+x(y),y0+h+y])}
  lista.insertAdjacentHTML('afterbegin','<svg class="arcoL"><path d="'+TRAZO.pincel(l,2.6,'h')+'"/></svg>')
 }
 // Una entrada de lista: icono en la órbita y su rótulo
 const viste=(b,icono)=>{const t=document.createElement('span');t.className='rot';t.append(...b.childNodes);b.innerHTML='<span class="nudo">'+TRAZO.icono(icono||'continuar')+'</span>';b.append(t);return b};
 // Un <select> entre dos cuernos: se cambia con ellos, con las flechas o abriéndolo
 function valores(donde){
  for(const s of donde.querySelectorAll('select')){
   if(s.parentElement.classList.contains('valor'))continue;const v=document.createElement('span');v.className='valor';s.replaceWith(v);
   const pasa=d=>{const n=s.selectedIndex+d;if(s.disabled||n<0||n>=s.options.length)return;s.selectedIndex=n;s.dispatchEvent(new Event('change',{bubbles:true}));mira()},b=(d,i)=>{const o=document.createElement('button');o.type='button';o.tabIndex=-1;o.setAttribute('aria-hidden','true');o.innerHTML='<svg class="ico" viewBox="0 0 24 24"><path d="'+i+'"/></svg>';o.onclick=e=>{e.preventDefault();e.stopPropagation();pasa(d)};return o};
   const a=b(-1,CUERNO_I),z=b(1,CUERNO_D),mira=()=>{a.disabled=s.disabled||s.selectedIndex<=0;z.disabled=s.disabled||s.selectedIndex>=s.options.length-1};v.append(a,s,z);mira();s.addEventListener('change',()=>setTimeout(mira));s.addEventListener('focus',mira)
  }
 }
 const CUERNO_D=TRAZO.dibuja('c 5 5,3 14,8 19.500,12|c 5 5,21 14,16 19.500,12'),CUERNO_I=TRAZO.dibuja('c 5 19,3 10,8 4.500,12|c 5 19,21 10,16 4.500,12');
 // Teclado de los menús: flechas para moverse, y lo que se señala con el ratón queda elegido
 function mueve(caja,e){
  const paso={ArrowDown:1,ArrowUp:-1}[e.code];if(!paso||/SELECT|TEXTAREA|INPUT/.test(document.activeElement?.tagName))return false;
  const b=[...caja.querySelectorAll('.lista button,[data-paso]')].filter(b=>b.offsetParent&&!b.disabled),i=b.indexOf(document.activeElement);if(b.length){const k=i<0?0:(i+paso+b.length)%b.length;b[k].focus();SONIDOS.toca('mueve',k)}e.preventDefault();return true
 }
 const señala=caja=>caja.addEventListener('pointerover',e=>{const b=e.pointerType==='mouse'&&e.target.closest?.('.lista button');if(b&&b!==document.activeElement){b.focus({preventScroll:true});SONIDOS.toca('mueve',[...b.parentElement.children].indexOf(b))}});
 // Lo que se pulsa en un menú: volver suena distinto que elegir
 addEventListener('click',e=>{const b=e.target.closest?.('.aventura :is(.panel,.lienzo) button,#sinGpu button');if(b&&b.id!=='resume'&&!b.dataset.calla&&!/^Seguir$/.test(b.textContent))SONIDOS.toca(/^(Volver$|No,|Seguir|Entendido)/.test(b.textContent)?'vuelve':b.closest('.capitulos')?'categoria':b.closest('.presets,.valor')?'marca':/^Empezar|^Continuar/.test(b.textContent)?'empieza':'elige')},true);
 addEventListener('change',e=>{if(e.target.closest?.('.aventura :is(.panel,.lienzo) select'))SONIDOS.toca('marca')},true);
 return {enMenu,anima,estira,C,estrella,curva,mueve,señala,orbita,viste,valores,svg,url,cielo,LIMBO}
})();
