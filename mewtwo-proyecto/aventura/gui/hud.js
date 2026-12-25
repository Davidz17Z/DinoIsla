// Lo que se ve al explorar: casi nada, y solo cuando hace falta. El rumbo (un arco con el norte, los sitios conocidos y tus señales) está siempre, o
// solo al girar, según Ajustes; la meta se queda, más floja, mientras no cambie (el camino hasta ella, en guia.js); las notas nuevas pasan y se van. Los botones del móvil se visten aquí (qué hacen, en interfaz.js).
const HUD=(()=>{
 document.head.insertAdjacentHTML('beforeend',`<style>
 #rumbo{position:absolute;left:50%;top:max(8px,env(safe-area-inset-top));width:min(380px,44vw);height:54px;margin-left:calc(min(380px,44vw)/-2);pointer-events:none;color:var(--crema);opacity:0;transition:opacity .35s;overflow:visible;contain:layout style}#rumbo.ve{opacity:1}
 #rumbo>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;stroke:none;fill:var(--crema);filter:drop-shadow(0 1px 1px #070c1ccc)}#rumbo i{position:absolute;left:50%;top:0;font-style:normal;font:400 calc(19px*var(--k))/1 var(--titulo);text-shadow:var(--sombra);will-change:transform;white-space:nowrap}#rumbo i>*{position:absolute;transform:translate(-50%,-50%)}
 #rumbo i.n{color:var(--oro);font-size:calc(23px*var(--k))}#rumbo i.m{color:var(--hoja)}#rumbo i.s{color:var(--oro)}#rumbo i.meta .ico{width:27px;height:27px}#rumbo i .ico{width:17px;height:17px;filter:drop-shadow(0 1px 1px #070c1c)}#rumbo i small{top:19px;font:500 calc(14px*var(--k))/1 var(--texto);color:var(--crema)}
 #meta{position:absolute;left:max(24px,calc(env(safe-area-inset-left) + 12px));top:max(4.6vh,calc(env(safe-area-inset-top) + 8px));display:grid;grid-template-columns:auto 1fr;gap:0 10px;align-items:center;max-width:min(330px,34vw);color:var(--crema);font:500 calc(18px*var(--k))/1.22 var(--texto);text-shadow:var(--sombra);pointer-events:none;opacity:0;transform:translateX(-14px);transition:opacity .35s,transform .35s var(--sale)}#meta.ve{opacity:1;transform:none}#meta.ve.calla{opacity:.72}#meta .ico{width:24px;height:24px;color:var(--oro);filter:drop-shadow(0 1px 1px #070c1c)}#meta small{grid-column:2;color:var(--oro);font:400 calc(16px*var(--k))/1.1 var(--titulo)}
 #notas{position:absolute;left:max(24px,calc(env(safe-area-inset-left) + 12px));top:26%;display:grid;gap:8px;pointer-events:none}#notas div{display:flex;align-items:center;gap:10px;padding:5px 30px 5px 12px;background:var(--hoja-noche);color:var(--crema);font:500 calc(18px*var(--k))/1.1 var(--texto);animation:notaE .3s var(--sale),notaS .4s 3.200s forwards}#notas .ico{width:24px;height:24px;color:var(--oro)}#notas b{display:block;font:400 1.1em/1 var(--titulo)}@keyframes notaE{from{opacity:0;transform:translateX(-30px)}}@keyframes notaS{to{opacity:0;transform:translateX(-14px)}}
 /* un lugar nuevo: su nombre sobre un arco de cielo que se abre */
 #lugar{position:absolute;left:0;right:0;top:11vh;text-align:center;color:var(--crema);text-shadow:var(--sombra);pointer-events:none;animation:lugar 4.800s both}#lugar[hidden]{display:none}
 #lugar>svg{display:block;width:min(620px,78vw);height:auto;margin:0 auto -1.4vh;overflow:visible;stroke:none;fill:var(--crema);filter:drop-shadow(0 1px 2px #070c1ccc)}#lugar .cielo{fill:var(--oro)}#lugar .cielo *{transform-box:fill-box;transform-origin:center;animation:gira .7s backwards var(--bota)}#lugar .cielo :nth-child(2){animation-delay:.25s}#lugar .cielo :nth-child(3){animation-delay:.4s}#lugar .cielo :nth-child(4){animation-delay:.55s}#lugar .arcoI{transform-origin:50% 50%;animation:raya 1.200s .1s both var(--sale)}
 #hud:has(#lugar:not([hidden])) #rumbo{opacity:0;transition:none}body:has(#lugar:not([hidden])) #label{visibility:hidden}#lugar strong{display:block;font:400 clamp(40px,9.4vh,84px)/1 var(--titulo);animation:sube .9s backwards var(--sale)}#lugar small{display:block;margin-top:.5vh;font:500 calc(clamp(17px,2.800vh,23px)*var(--k))/1.3 var(--texto);animation:sube .8s .45s backwards var(--sale)}#lugar .raya{display:none}
 @keyframes lugar{0%{opacity:0;transform:translateY(8px)}12%,78%{opacity:1;transform:none}to{opacity:0}}@keyframes raya{from{transform:scaleX(.05);opacity:0}}
 @media(min-height:860px) and (orientation:landscape){#rumbo{width:520px;margin-left:-260px}#meta,#notas div{font-size:calc(23px*var(--k))}}
 @media(orientation:portrait){.touch #guardado{top:calc(max(74px,env(safe-area-inset-top) + 66px));right:20px}#lugar{top:17vh}#lugar strong{font-size:clamp(38px,11vw,68px)}#rumbo{width:min(230px,54vw);margin-left:0;left:max(20px,env(safe-area-inset-left))}#meta{top:max(74px,calc(env(safe-area-inset-top) + 66px));max-width:64vw}#notas{top:19%}}
 @media(max-height:480px) and (orientation:landscape){#meta{max-width:25vw}#lugar{top:7vh}#lugar>svg{width:min(430px,50vw)}#notas{top:30%}}
 body:is(.pelea,.duelo,.hablando,.cine,.hud-poca) :is(#rumbo,#meta),body:is(.hablando,.cine) #notas{display:none}
 /* ---- los botones del móvil al explorar ---- */
 .touch.aventura nav{gap:10px}.touch.aventura nav button{width:48px;min-width:48px;height:48px;padding:0;border:0;border-radius:50%;background:none;color:var(--crema)}.touch.aventura nav button.bt .ico{width:56%}
 .touch.aventura #stick{border:0;background:none;box-shadow:none}.touch.aventura #stick>svg{width:100%;height:100%;overflow:visible;stroke:none;fill:var(--crema);opacity:1}.touch.aventura #stick>svg .fondo{fill:var(--noche);fill-opacity:.4}.touch.aventura #stick>svg .guia{opacity:.85}.touch.aventura #stick.corre>svg .guia{fill:var(--oro)}
 .touch.aventura #nub{width:40%;height:40%;border:0;border-radius:0;box-shadow:none;background:var(--astroC) center/100% 100% no-repeat;filter:drop-shadow(0 2px 2px #070c1c99)}.touch.aventura #stick.corre #nub{background:var(--astro) center/100% 100% no-repeat!important}
 .touch.aventura #pad button{width:auto;height:auto;border:0;background:none;color:var(--ct,var(--crema));box-shadow:none;filter:none;overflow:visible}.touch.aventura #pad button:is(.on,.pressed){background:none;color:var(--noche);box-shadow:none;filter:none}.touch.aventura #bajar[hidden]{display:none!important}
 #guardado{position:absolute;right:max(24px,env(safe-area-inset-right));bottom:max(20px,env(safe-area-inset-bottom));display:flex;align-items:center;gap:9px;color:var(--crema);font:500 calc(18px*var(--k))/1.2 var(--texto);text-shadow:var(--sombra);pointer-events:none;opacity:0;transition:opacity .5s}#guardado.on{opacity:1}#guardado.mal{color:var(--brasa)}#guardado .ico{width:24px;height:24px;color:var(--oro)}#guardado.on .ico{animation:gira .6s var(--bota)}.touch #guardado{left:auto;right:max(138px,calc(env(safe-area-inset-right) + 130px));bottom:auto;top:max(22px,calc(env(safe-area-inset-top) + 12px));max-width:46vw}
 </style>`);
 const H=$('hud'),{svg,C}=ESTILO;document.body.style.setProperty('--astroC',svg('0 0 100 100',TRAZO.silueta.astro,C.crema));
 // ---- el rumbo ----
 H.insertAdjacentHTML('beforeend','<div id="rumbo" aria-hidden="true"><svg viewBox="0 0 380 54" preserveAspectRatio="none"><path d="'+TRAZO.pincel([[4,42],[96,22],[190,15],[284,22],[376,42]],3.4,'h',9)+'"/><path fill="'+C.oro+'" d="M190 6L195 -1H185Z"/></svg></div><div id="meta" role="status"></div><div id="notas" role="status"></div>');
 const rumbo=$('rumbo'),meta=$('meta'),notas=$('notas'),F=vec();let marcas=[],yaw=0,giro=0,hasta=0,ancho=380,ve=false;
 const NORTE=[['N',0,'n'],['E',90],['S',180],['O',270]];
 function prepara(){   // qué hay en el arco: los cuatro rumbos, los sitios conocidos y las señales
  marcas.forEach(m=>m.o.remove());marcas=[];const pon=(html,clase,de)=>{const o=document.createElement('i');o.className=clase||'';o.innerHTML='<span>'+html+'</span>';rumbo.append(o);marcas.push({o,de,x:NaN})};
  for(const [t,g,c] of NORTE)pon(t,c,()=>g);const a=(x,z)=>()=>Math.atan2(x-pos.x,-(z-pos.z))*180/PI;
  for(const l of terreno.LUGARES)if(bosque.vistos.has(l.id))pon(TRAZO.icono('marca'),'m',a(l.x,l.z));for(const [x,z] of SABER.marcas())pon(TRAZO.icono('poder'),'s',a(x,z));if(SABER.sitio)pon(TRAZO.icono('poder'),'s meta',()=>{const s=SABER.sitio||[pos.x,pos.z-1];return a(s[0],s[1])()});ancho=rumbo.offsetWidth||380
 }
 let t0=0;
 function mueve(dt){
  if((t0+=dt)<.05)return;const d=t0;t0=0;if(cola.visto.length||cola.registrado.length)suelta();const {brujula}=GUI.cfg;cam.getWorldDirection(F);const g=Math.atan2(F.x,-F.z)*180/PI,dif=Math.abs((g-yaw+540)%360-180);yaw=g;giro=Math.max(0,giro*Math.exp(-d*1.500)+dif-d*4);if(giro>22)hasta=simTime+3.500;
  const si=brujula==='si'||brujula==='mueve'&&simTime<hasta;if(si!==ve){ve=si;if(si)prepara();rumbo.classList.toggle('ve',si)}if(!si)return;
  for(const m of marcas){const r=((m.de()-g+540)%360)-180,k=r/62,fuera=Math.abs(k)>1,x=Math.round(k*ancho*.48);if(m.x===x&&m.f===fuera)continue;m.x=x;m.f=fuera;m.o.style.opacity=fuera?0:(1-Math.abs(k)**4).toFixed(2);m.o.style.transform='translate3d('+x+'px,'+(16+k*k*27).toFixed(1)+'px,0)'}
 }
 // ---- la meta y las notas ----
 let quita=0;function enseña(t=SABER.meta()){if(!GUI.cfg.objetivo||!t){meta.classList.remove('ve');return}meta.innerHTML=TRAZO.icono('poder')+'<span></span>';meta.children[1].textContent=t;meta.classList.add('ve');clearTimeout(quita);quita=setTimeout(()=>meta.classList.add('calla'),7000);meta.classList.remove('calla')}
 function nota(icono,titulo,texto){if(GUI.cfg.hud==='poca'||notas.children.length>2)return;const o=document.createElement('div'),b=document.createElement('b'),s=document.createElement('span');b.textContent=titulo;s.append(b,texto);o.innerHTML=TRAZO.icono(icono);o.append(s);notas.append(o);setTimeout(()=>o.remove(),3700)}
 // Lo de la Pokédex espera a que no haya pelea ni conversación, y lo que llega junto sale en una sola nota
 const cola={visto:[],registrado:[]};let desde=0;
 function suelta(){
  if(simTime<desde+.7&&simTime>=desde||PELEA.activa||dialogo.con||document.body.classList.contains('duelo'))return;let hay=false;
  for(const q in cola){const l=cola[q].splice(0),v=l.length>1;if(!l.length)continue;hay=true;nota('pokedex',v?l.slice(0,-1).join(', ')+' y '+l.at(-1):l[0],(q==='visto'?v?'Vistos por primera vez':'Visto por primera vez':v?'Registrados en la Pokédex':'Registrado en la Pokédex'))}
  if(hay)SONIDOS.toca('recibe')
 }
 SABER.alCambiar((q,x)=>{if(q==='meta'){enseña(x);if(ve)prepara();if(x){SONIDOS.toca('recibe');hasta=simTime+6}}else if(q==='registrado'||q==='visto'&&!prota.prueba){if(!cola[q].length)desde=simTime;cola[q].push(DATOS.pokemon[x].nombre)}else if(q==='marcas'&&ve)prepara()});
 // ---- el nombre de un lugar ----
 const cielo='<svg viewBox="0 0 620 92" aria-hidden="true"><path class="arcoI" d="'+TRAZO.pincel([[10,82],[160,40],[310,26],[460,40],[610,82]],5,'h',10)+'"/><g class="cielo"><path d="'+TRAZO.estrella(310,26,20)+'"/><path d="'+TRAZO.estrella(196,34,8)+'"/><path d="'+TRAZO.estrella(436,35,10)+'"/><path d="'+TRAZO.punto(250,12,3)+TRAZO.punto(388,9,2.400)+TRAZO.punto(500,38,2.400)+TRAZO.punto(120,44,2.400)+'"/></g></svg>';
 const dibuja=santuario.actualiza;santuario.actualiza=dt=>{dibuja(dt);if(!paused&&!mundo.simula&&!mundo.cine)mueve(dt)};
 // ---- vestir los botones ----
 function viste(){
  if(!mobile)return;const {viste:v}=BOTONES;v($('jump'),{forma:'hoja',icono:'saltar',texto:'Saltar',primero:true});v($('evade'),{forma:'huella',icono:'esquivar'});v($('rapido'),{forma:'huella',icono:'correr'});v($('bajar'),{forma:'escudo',icono:'bajar'});
  const c=fichaJugador().capacidades;v($('levitate'),{forma:'astro',icono:c.levita||c.vuela?'volar':'personaje',texto:c.levita||c.vuela?'Volar':'Saludar'});v($('pause'),{forma:'luna',icono:'pausa'});if($('expand'))v($('expand'),{forma:'huella',icono:'fijar'})
 }
 if(mobile){const s=$('stick').querySelector('svg'),r=(de,a)=>TRAZO.pincel(TRAZO.arco(60,60,55,55,de,a,9),3.4,'h',3);s.setAttribute('viewBox','0 0 120 120');s.innerHTML='<path class="fondo" d="'+TRAZO.punto(60,60,52)+'"/><path class="guia" d="'+[-128,-38,52,142].map(g=>r(g,g+76)).join('')+[0,90,180,270].map(g=>TRAZO.estrella(60+55*Math.cos(g*PI/180),60+55*Math.sin(g*PI/180),5.500)).join('')+'"/>'}
 new MutationObserver(()=>{if($('overlay').hidden&&!PELEA.activa){enseña();hasta=simTime+2.500}}).observe($('overlay'),{attributes:true,attributeFilter:['hidden']});addEventListener('resize',()=>{if(ve)prepara()});
 return {viste,cielo,nota,enseña,prepara}
})();
