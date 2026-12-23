// El menú de pausa: Seguir, Partida, Personaje, Controles y Ajustes. Usa el mismo #overlay y el mismo título (#heading) que el resto del
// juego: togglePause(true,'CONTROLES') abre esa página. El aspecto está en estilo.js y la partida, en interfaz-partida.js.
(()=>{
 const {curva,estrella,mueve,señala,anima,estira}=ESTILO,tapa=$('overlay'),titulo=$('heading');
 tapa.insertAdjacentHTML('beforeend','<section class="panel" id="menu" role="dialog" aria-modal="true" aria-labelledby="menuTitulo">'+curva+'<header><h2 id="menuTitulo"></h2><button type="button" class="texto" id="menuVolver">Volver</button></header><div class="lista" id="menuLista"></div><div class="rollo" id="menuRollo"><div id="mandos"></div></div><p class="pie" id="menuPie"></p></section>');
 const menu=$('menu'),lista=$('menuLista'),rollo=$('menuRollo'),mandos=$('mandos'),ajustes=$('gfxBox'),ir=p=>{titulo.textContent=p};
 rollo.append(ajustes);
 // Ajustes: primero lo que se usa; lo demás, plegado
 {
  const filas=ajustes.querySelector('.rows'),mas=document.createElement('details'),s=document.createElement('summary');s.textContent='Elegir cada detalle';filas.before(mas);mas.append(s,filas);
  ajustes.insertAdjacentHTML('afterbegin','<h3>Imagen</h3>');mas.after($('gfxInfo'),$('gfxApply'));
  const camara=ajustes.querySelector('.camRows');camara.firstElementChild.remove();camara.insertAdjacentHTML('beforebegin','<h3>Cámara</h3>');
  const otros=$('verFps').closest('.rows');otros.insertAdjacentHTML('beforebegin','<h3>'+(mobile?'Pantalla y sonido':'Sonido y rendimiento')+'</h3>');otros.insertAdjacentHTML('afterbegin','<label>Sonido<select id="verSonido"><option value="1">Sí</option><option value="0">No</option></select></label>');
  camara.after(otros.previousElementSibling,otros);$('verSonido').onchange=e=>{if((e.target.value==='0')!==muted){sound();audio?.suspend().catch(()=>{})}};
  $('gfxApply').textContent='Aplicar y recargar';$('diagCopia').className='texto';$('diagCopia').before($('gfxGpu'))
 }
 const boton=(texto,hace,extra)=>{const b=document.createElement('button');b.type='button';b.append(texto);if(extra)b.insertAdjacentHTML('beforeend',extra);b.onclick=hace;return b};
 function personajes(){
  return opcionesPersonajes().map(o=>{
   const yo=o.id===idJugador()&&(o.forma??null)===(seleccion.forma??null),b=boton(o.nombre,()=>{eligePersonaje(o.id,o.forma);togglePause(false)},yo?estrella():'');if(yo)b.setAttribute('aria-current','true');return b})
 }
 const raiz=()=>[boton('Seguir',()=>togglePause(false)),boton('Partida',()=>$('partidaAbre').click()),boton('Personaje',()=>ir('PERSONAJE')),boton('Controles',()=>ir('CONTROLES')),boton('Ajustes',()=>ir('GRÁFICOS')),...(mobile?[boton('Volver al claro',()=>$('restart').click())]:[])];
 const PAGINAS={PAUSA:'Pausa',PERSONAJE:'Personaje',CONTROLES:'Controles','GRÁFICOS':'Ajustes'};let antes='';
 function pinta(){
  if(tapa.hidden){antes='';return}
  const p=PAGINAS[titulo.textContent]?titulo.textContent:'PAUSA';if(p===antes)return;
  const volvia=antes;antes=p;$('menuTitulo').textContent=PAGINAS[p];$('menuVolver').hidden=p==='PAUSA';const clases=()=>{menu.classList.toggle('muchas',p==='PERSONAJE');menu.classList.toggle('ancho',p==='CONTROLES'||p==='GRÁFICOS')};if(volvia){estira(menu,clases);anima([$('menuTitulo'),$('menuVolver')])}else clases();
  const conLista=p==='PAUSA'||p==='PERSONAJE';lista.hidden=!conLista;rollo.hidden=conLista;mandos.hidden=p!=='CONTROLES';ajustes.hidden=p!=='GRÁFICOS';rollo.scrollTop=0;$('verSonido').value=muted?'0':'1';
  if(conLista)lista.replaceChildren(...(p==='PAUSA'?raiz():personajes()));
  const t=Math.round(partida.tiempo/60),pie=$('menuPie');pie.hidden=p!=='PAUSA';pie.textContent=fichaJugador().nombre+', '+(t<1?'recién llegado':t<60?t+(t===1?' minuto':' minutos')+' de viaje':Math.floor(t/60)+' h '+t%60+' min de viaje')+'. '+bosque.vistos.size+' de '+bosque.total+' lugares.';
  if(!conLista)anima([...(p==='CONTROLES'?mandos:ajustes).children]);
  const foco=conLista?(p==='PERSONAJE'?lista.querySelector('[aria-current]'):[...lista.children].find(b=>b.textContent===PAGINAS[volvia]))||lista.firstElementChild:$('menuVolver');foco.focus({preventScroll:true})
 }
 $('menuVolver').onclick=()=>ir('PAUSA');
 new MutationObserver(pinta).observe(tapa,{attributes:true,attributeFilter:['hidden']});new MutationObserver(pinta).observe(titulo,{childList:true,characterData:true,subtree:true});
 señala(tapa);
 addEventListener('keydown',e=>{
  if(tapa.hidden||!$('partida').hidden)return;
  if(e.code==='Escape'&&antes&&antes!=='PAUSA'){e.preventDefault();e.stopImmediatePropagation();SONIDOS.toca('vuelve');ir('PAUSA')}
  else if(mueve(menu,e)||e.code==='Space')e.stopImmediatePropagation()
 },true);
 // La lista de mandos la escribe interfaz.js según el personaje
 mundo.mandos=filas=>mandos.replaceChildren(...filas.map(([k,v])=>{const d=document.createElement('div'),b=document.createElement('b'),s=document.createElement('span');b.textContent=k;s.textContent=v;d.append(b,s);return d}));
 mundo.alCambiar(fichaJugador())
})();
