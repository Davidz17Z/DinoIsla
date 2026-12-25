// Menú → Personaje: tu Pokémon, vivo, y lo que se sabe de él. Se gira arrastrando y se acerca con la rueda o dos dedos; dos toques, y saluda.
// Su nombre es el que lleve en la historia. En modo prueba se puede cambiar de personaje.
(()=>{
 document.head.insertAdjacentHTML('beforeend',`<style>
 #pgPersonaje .legajo{left:max(clamp(18px,3.6vw,58px),calc(env(safe-area-inset-left) + 10px));top:clamp(58px,15vh,130px);bottom:max(clamp(8px,3vh,26px),env(safe-area-inset-bottom));width:min(43vw,760px);padding-left:10px}@media(orientation:landscape){#pgPersonaje .vitrina{background:linear-gradient(90deg,#0b1226c9 34%,#0b122600 56%)}}
 #pgPersonaje .cambia{display:flex;align-items:center;gap:4px;margin-left:-12px}#pgPersonaje .cambia h3{margin-right:4px}#pgPersonaje .flecha{display:grid;place-items:center;width:44px;height:48px;padding:0;border:0;background:none;color:var(--oro);cursor:pointer;flex:none}#pgPersonaje .flecha .ico{width:22px;height:22px}#pgPersonaje .flecha[data-va="-1"] .ico{transform:scaleX(-1)}#pgPersonaje .flecha:active .ico{transform:scale(.8)}#pgPersonaje .capitulos{margin:2px 0 6px -12px}
 @media(orientation:portrait){#pgPersonaje .legajo{left:24px;right:24px;width:auto;top:47vh}#pgPersonaje .legajo h3,#pgPersonaje .legajo .nombre{font-size:clamp(34px,10vw,56px)}}
 </style>`);
 const caja=document.createElement('div');caja.id='pgPersonaje';caja.innerHTML='<div class="vitrina"></div><div class="legajo"></div>';const [vitrina,legajo]=caja.children;let ver=null,cap='Fuerza';const suelto={};
 const tiempo=()=>{const t=Math.round(partida.tiempo/60);return t<1?'recién llegado':t<60?t+' min':Math.floor(t/60)+' h '+t%60+' min'};
 // «Evolucionar»: solo con quien se está jugando, y solo a quien la historia (o el modo prueba) deje ver
 const evoluciones=(id,yo)=>!yo?'':EVOLUCION.de(id).filter(e=>prota.permite(e.a,{evolucion:partida.recuerda('evolucion')})).map(e=>'<button type="button" class="placa" data-evo="'+e.a+'">Evolucionar a '+FICHERO.nombre(e.a)+'</button>').join('');
 function pinta(cambio){
  const {id,forma}=ver,yo=id===idJugador()&&(forma??null)===(seleccion.forma??null),n=yo?prota.nombre:FICHERO.nombre(id,forma),t=FICHERO.tipos(id);
  const mio=yo&&prota.esProta(id),ind=mio?PROGRESO.individuo:suelto[id]??=COMBATE.stats.individuo(id),reg=SABER.especies().filter(e=>SABER.dex(e)===2).length,partes={Fuerza:()=>FUERZA.astro(id,{individuo:ind,forma})+FUERZA.ficha(id,ind,forma)+FUERZA.avanzado(id,ind,forma),Cuerpo:()=>FICHERO.datos([['Carácter',FICHERO.caracter(id)],...FICHERO.medidas(id,forma)]),Movimientos:()=>FICHERO.movimientos(id),Viaje:()=>FICHERO.datos([['Tiempo de viaje',tiempo()],['Lugares',bosque.vistos.size+' de '+bosque.total],['Pokémon registrados',String(reg)],['Ahora',SABER.meta()]])};
  legajo.innerHTML='<div class="cambia">'+(prota.prueba?'<button type="button" class="flecha" data-va="-1" aria-label="Anterior">'+TRAZO.icono('continuar')+'</button>':'<span></span>')+'<h3'+(n?'':' class="sin"')+'></h3>'+(prota.prueba?'<button type="button" class="flecha" data-va="1" aria-label="Siguiente">'+TRAZO.icono('continuar')+'</button>':'')+'</div>'+FICHERO.htmlTipos(id)+(yo?'':'<button type="button" class="placa">Jugar con '+FICHERO.nombre(id,forma)+'</button>')+evoluciones(id,yo)+'<div class="capitulos">'+Object.keys(partes).map(p=>'<button type="button" data-paso data-cap="'+p+'" class="'+(p===cap?'on':'')+'" aria-pressed="'+(p===cap)+'">'+p+'</button>').join('')+'</div><div class="cuerpoL">'+partes[cap]()+'</div>';
  legajo.querySelector('h3').textContent=n||'Aún sin nombre';
  if(cambio)ESTILO.anima(cambio==='cap'?[[...legajo.querySelector('.cuerpoL').children]]:[[...legajo.children]],{opacity:0,transform:'translateX(-18px)'},200,28);
  ESCAPARATE.encuadra(...encuadre());if(cambio!=='cap')ESCAPARATE.pon(id,forma,FICHERO.color(t[0]))
 }
 const encuadre=()=>innerWidth>innerHeight?[.21,0]:[0,.23];
 const pasa=d=>{const l=opcionesPersonajes(),i=l.findIndex(o=>o.id===ver.id&&(o.forma??null)===(ver.forma??null));ver=l[(i+d+l.length)%l.length];pinta('otro');legajo.querySelector('[data-va="'+d+'"]')?.focus({preventScroll:true})};
 legajo.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.va)pasa(+b.dataset.va);else if(b.dataset.cap){cap=b.dataset.cap;pinta('cap');legajo.querySelector('.on').focus({preventScroll:true})}else if(b.dataset.evo){togglePause(false);if(!EVOLUCION.empieza(b.dataset.evo))say('Ahora no puede evolucionar',1.4)}else if(b.classList.contains('placa')){eligePersonaje(ver.id,ver.forma);togglePause(false)}});
 addEventListener('resize',()=>{if(!caja.hidden)ESCAPARATE.encuadra(...encuadre())});
 MENU.pagina('PERSONAJE',{titulo:'Personaje',icono:'personaje',caja,abre(){ver={id:idJugador(),forma:seleccion.forma??null};ESCAPARATE.abre(vitrina);pinta('abre')},cierra:()=>ESCAPARATE.cierra(),
  tecla:e=>{if(e.code==='ArrowRight'||e.code==='ArrowLeft'){ESCAPARATE.gira(e.code==='ArrowRight'?3.2:-3.2);return true}if(e.code==='KeyF'){ESCAPARATE.saluda();return true}return false}})
})();
