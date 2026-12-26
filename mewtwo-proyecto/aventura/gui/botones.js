// Los botones de jugar (móvil) y las barras de la pelea. Cada botón tiene su silueta: se reconoce por la forma antes que por el dibujo.
//   BOTONES.viste(o,{forma:'escudo',icono:'defensa',texto:'Defensa'}) · BOTONES.ataque(o,movimiento) · BOTONES.cuerno(donde,{…})
const BOTONES=(()=>{
 document.head.insertAdjacentHTML('beforeend',`<style>
 .touch.aventura .bt,.aventura .bt{display:grid;place-items:center;align-content:center;padding:0;border:0;border-radius:50%;background:none;box-shadow:none;filter:none;color:var(--ct,var(--crema));font:700 calc(14.5px*var(--u,1))/1 var(--texto);text-shadow:none;--c:var(--crema);transition:transform var(--toca) var(--sale),opacity .16s}
 .aventura nav .bt,.aventura .utiles .bt{position:relative}.aventura .bt>*{position:relative}.aventura :is(.bt,.sello) .cuerpo{position:absolute;inset:0;width:100%;height:100%;overflow:visible;fill:none;stroke:none;pointer-events:none}
 :is(.bt,.sello) .b{fill:var(--noche);fill-opacity:.74;transition:fill .1s}:is(.bt,.sello) .f{stroke:var(--c);stroke-width:2.6;stroke-linecap:round;stroke-dasharray:var(--fd,.3 .055 .52 .125)}.sello .f{stroke-dasharray:none}:is(.bt,.sello) .k{stroke:var(--c);stroke-width:5;stroke-linecap:round;opacity:0;stroke-dasharray:calc(1 - var(--r,0)) 1}
 :is(.bt,.sello) .onda{fill:none;stroke:var(--oro);stroke-width:5;opacity:0;transform-origin:50% 50%}
 .touch.aventura #pad .bt .cuerpo,.touch.aventura nav .bt .cuerpo{position:absolute;inset:0;width:100%;height:100%;margin:0;fill:none;stroke:none;filter:none}.touch.aventura #pad .bt .ico,.aventura .bt .ico{width:42%;height:auto;aspect-ratio:1;margin:0;fill:currentColor;stroke:none;filter:none}.aventura .bt .rotulo{max-width:92%;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:clip}
 .touch.aventura .bt[data-forma=escudo]:not(.primero) .ico{width:35%;margin-top:-9%}.touch.aventura .bt[data-forma=escudo]:not(.primero) .rotulo{font-size:calc(13px*var(--u,1))}
 .touch.aventura #pad .bt .rotulo{display:block;font:700 calc(14px*var(--u,1))/1 var(--texto);color:inherit;text-shadow:none}
 .bt.primero{--ct:var(--noche)}.bt.primero .b{fill:var(--crema);fill-opacity:.94}.bt.primero .f{stroke:var(--noche);stroke-width:2;transform:scale(.88);transform-origin:50% 50%}
 .bt:is(.pressed,.ya,.on){--ct:var(--noche)}.bt:is(.pressed,.ya,.on) .b{fill:var(--oro);fill-opacity:1}.bt.pressed{transform:scale(.92)}.bt.pressed .onda{animation:ondaB .4s}@keyframes ondaB{from{opacity:.9}to{opacity:0;transform:scale(1.42)}}
 .bt.espera .k{opacity:1}.bt.espera .f{opacity:.22}.bt.no{--ct:#efe5cc9c}.bt.no .f{opacity:.45}.bt.pide .f{stroke:var(--oro);stroke-width:6;stroke-dasharray:none}.bt.pide .b{fill:#4a3a1e;fill-opacity:.95}.bt.sigue .f{stroke:var(--astral);stroke-width:6;stroke-dasharray:none}.bt.sigue .b{fill:#2b2f73;fill-opacity:.95}.bt.primero.pide{--ct:var(--crema)}
 .touch.aventura .bt.placaB,.aventura .bt.placaB{display:grid;grid-template-columns:auto minmax(0,1fr);justify-content:start;place-items:center start;align-content:center;gap:0 calc(6px*var(--u,1));padding:0 calc(13px*var(--u,1)) 0 calc(9px*var(--u,1));border-radius:22px;text-align:left;font:700 calc(16.5px*var(--u,1))/1.02 var(--texto)}.bt.placaB .b{fill-opacity:.93}.bt.placaB .f{stroke-width:2.2}.bt.placaB .k{stroke-width:4}
 .aventura .bt.placaB>.ico{width:calc(33px*var(--u,1));color:var(--c)}.bt.placaB .rotulo{max-width:100%;overflow:visible;white-space:normal;margin:0}.bt.placaB em{display:flex;align-items:center;gap:.25em;margin-top:.22em;font:500 .8em/1 var(--texto);font-style:normal;color:var(--mineral)}.aventura .bt.placaB em .ico{width:1em}.bt.placaB.no em{color:var(--brasa)}.aventura .bt.placaB.espera em{font:700 1.28em/1 var(--texto);margin-top:.1em;color:var(--crema)}.bt.placaB.espera>.ico{opacity:.35}.bt.placaB:is(.pressed,.ya)>.ico,.bt.placaB:is(.pressed,.ya) em{color:var(--noche)}.bt.placaB.no>.ico{opacity:.5}
 @media(prefers-reduced-motion:reduce){.bt.pressed .onda{animation:none}}body.calma .bt.pressed .onda{animation:none}
 /* barras: un cuerno que se vacía. Detrás, lo que se acaba de perder tarda un momento en irse */
 .cuerno{display:block;width:100%;height:auto;overflow:visible;fill:none;stroke:none}.cuerno .hueco{fill:#060a16;fill-opacity:.92}.cuerno .filo{fill:none;stroke:var(--crema);stroke-width:1.300;opacity:.55;vector-effect:non-scaling-stroke}
 .cuerno :is(.lleva,.pierde){stroke-width:40;stroke-dasharray:1 1;stroke-dashoffset:calc(1.001 - var(--v,1));transition:stroke-dashoffset .16s linear}.cuerno .lleva{stroke:var(--tono)}.cuerno .pierde{stroke:var(--resto,var(--crema));transition:stroke-dashoffset 1s .5s cubic-bezier(.4,0,.3,1)}.cuerno.crece .pierde{transition:none}.cuerno.crece .lleva{stroke:var(--sube,#cfe8b2)}
 </style>`);
 const cuerpo=(d,vb='0 0 100 100',libre=false)=>`<svg class="cuerpo" viewBox="${vb}"${libre?' preserveAspectRatio="none"':''} aria-hidden="true"><path class="b" d="${d}"/><path class="f" pathLength="1" d="${d}"/><path class="k" pathLength="1" d="${d}"/><path class="onda" d="${d}"/></svg>`;
 function viste(o,{forma='huella',icono,texto='',primero=false}){o.classList.add('bt');o.dataset.forma=forma;o.classList.toggle('primero',primero);o.innerHTML=cuerpo(TRAZO.silueta[forma])+TRAZO.icono(icono)+(texto?'<span class="rotulo">'+texto+'</span>':'');return o}
 function ataque(o,m,color){o.classList.add('bt','placaB');o.style.setProperty('--c',color);o.innerHTML=cuerpo(TRAZO.placaDe(m),'0 0 140 56',true)+TRAZO.familia(m.forma)+'<span class="rotulo"></span>';const r=o.lastChild;r.append(m.boton||m.nombre,document.createElement('em'));return o}
 // Un cuerno: de (x0,y0) a (x1,y1) con algo de curva; «punta»: 'der' o 'izq', el lado que acaba fino
 let n=0;
 function cuerno({ancho=300,grueso=16,comba=8,invierte=false,clase=''}){
  const id='cu'+(++n),y=grueso/2+3,pts=[[grueso/2,y+comba*.2],[ancho*.3,y+comba],[ancho*.68,y+comba*.72],[ancho-2,y-comba*.12]],P=invierte?pts.map(([x,v])=>[ancho-x,v]):pts,d=TRAZO.pincel(P,grueso,'c',10),l=TRAZO.curva(P,false,10),eje='M'+[[invierte?ancho-6:6,l[0][1]],...l].map(p=>p.map(v=>v.toFixed(1)).join(' ')).join('L'),h=Math.ceil(grueso+comba+6);
  return `<svg class="cuerno ${clase}" viewBox="0 0 ${ancho} ${h}" preserveAspectRatio="none" aria-hidden="true"><clipPath id="${id}"><path d="${d}"/></clipPath><path class="hueco" d="${d}"/><g clip-path="url(#${id})"><path class="pierde" pathLength="1" d="${eje}"/><path class="lleva" pathLength="1" d="${eje}"/></g><path class="filo" d="${d}"/></svg>`
 }
 // El cuerno acaba en aguja: si se vaciara por largo, perder un 10 % borraría un 1 % del dibujo y no se vería. Aquí, por dónde se corta para que lo
 // que falta se note: a medio camino entre lo largo y lo que ocupa. [valor, corte]
 const CORTE=[[0,0],[.107,.1],[.32,.25],[.5,.375],[.666,.5],[.8,.62],[.91,.75],[.988,.9],[1,1]];
 const corta=v=>{let i=1;while(i<CORTE.length-1&&v>CORTE[i][0])i++;const [a,x]=CORTE[i-1],[b,y]=CORTE[i];return v*.4+.6*(x+(y-x)*clamp((v-a)/(b-a)))};
 // Cambia el valor (0..1) y avisa si sube, para que se vea distinto que cuando baja
 function valor(o,v){const a=+(o.dataset.v??1);if(Math.abs(a-v)<.0015)return;o.dataset.v=v;o.classList.toggle('crece',v>a+.012);o.style.setProperty('--v',corta(v).toFixed(3))}
 return {viste,ataque,cuerno,valor,cuerpo}
})();
