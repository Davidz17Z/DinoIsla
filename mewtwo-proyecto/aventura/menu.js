// El menú de pausa: Seguir, Partida, Personaje, Controles, Ajustes y Créditos. Usa el mismo #overlay y el mismo título (#heading) que el resto del
// juego: togglePause(true,'CONTROLES') abre esa página. El aspecto está en estilo.js y la partida, en interfaz-partida.js.
(()=>{
 const {curva,estrella,mueve,señala,anima,estira}=ESTILO,tapa=$('overlay'),titulo=$('heading');
 tapa.insertAdjacentHTML('beforeend','<section class="panel" id="menu" role="dialog" aria-modal="true" aria-labelledby="menuTitulo">'+curva+'<header><h2 id="menuTitulo"></h2><button type="button" class="texto" id="menuVolver">Volver</button></header><div class="lista" id="menuLista"></div><div class="rollo" id="menuRollo"><div id="mandos"></div><dl id="creditos"></dl></div><p class="pie" id="menuPie"></p></section>');
 const menu=$('menu'),lista=$('menuLista'),rollo=$('menuRollo'),mandos=$('mandos'),creditos=$('creditos'),ajustes=$('gfxBox'),ir=p=>{titulo.textContent=p};
 rollo.append(ajustes);for(const [t,x] of CREDITOS){const a=document.createElement('dt'),b=document.createElement('dd');a.textContent=t;b.textContent=x;creditos.append(a,b)}
 // Ajustes: primero lo que se usa; lo demás, plegado
 {
  const filas=ajustes.querySelector('.rows'),mas=document.createElement('details'),s=document.createElement('summary');s.textContent='Elegir cada detalle';filas.before(mas);mas.append(s,filas);
  ajustes.insertAdjacentHTML('afterbegin','<h3>Imagen</h3>');mas.after($('gfxInfo'),$('gfxApply'));
  const camara=ajustes.querySelector('.camRows');camara.firstElementChild.remove();camara.insertAdjacentHTML('beforebegin','<h3>Cámara</h3>');
  const otros=$('verFps').closest('.rows');otros.insertAdjacentHTML('beforebegin','<h3>'+(mobile?'Pantalla y sonido':'Sonido y rendimiento')+'</h3>');otros.insertAdjacentHTML('afterbegin','<label>Sonido<select id="verSonido"><option value="1">Sí</option><option value="0">No</option></select></label><label>Música<select id="verMusica"><option value="1">Sí</option><option value="0">No</option></select></label><label>Volumen de la música<select id="verMusicaVol"><option value=".55">Suave</option><option value="1">Normal</option><option value="1.6">Fuerte</option></select></label><label>Escucho con<select id="verCascos"><option value="0">Altavoces</option><option value="1">Auriculares (3D)</option></select></label>'+(mobile&&navigator.vibrate?'<label>Vibración<select id="verVibra"><option value="1">Sí</option><option value="0">No</option></select></label>':''));
  for(const [id,o,k] of [['verMusica',musica,'si'],['verCascos',espacio,'cascos'],['verVibra',espacio,'vibra']]){const s=$(id);if(s){s.value=o[k]?'1':'0';s.onchange=()=>{o[k]=s.value==='1'}}}
  {const s=$('verMusicaVol');s.value=[...s.options].map(o=>o.value).sort((a,b)=>Math.abs(a-musica.volumen)-Math.abs(b-musica.volumen))[0];s.onchange=()=>{musica.volumen=s.value}}
  camara.after(otros.previousElementSibling,otros);$('verSonido').onchange=e=>{if((e.target.value==='0')!==muted){sound();audio?.suspend().catch(()=>{})}};
  // Modo prueba: todos los personajes y lo que en el guion es de prueba. Con él se puede cambiar el nombre a mano
  otros.insertAdjacentHTML('afterend','<h3>Pruebas</h3><div class="rows"><label>Modo prueba (todos los personajes)<select id="verPrueba"><option value="0">No</option><option value="1">Sí</option></select></label><label id="filaNombre">Nombre del protagonista<select id="verNombre"><option value="">Sin nombre</option><option>Lumo</option><option>Astreo</option></select></label><label>Mapa<select id="verMapa"></select></label></div>');
  for(const m of Object.values(MAPAS).reverse())$('verMapa').add(new Option(m.nombre,m.id,false,m===MAPA));$('verMapa').value=MAPA.id;$('verMapa').onchange=e=>{partida.guarda();cambiaMapa(e.target.value)};
  $('verPrueba').onchange=e=>{prota.ponPrueba(e.target.value==='1');pintaPrueba()};$('verNombre').onchange=e=>prota.bautiza(e.target.value);
  $('gfxApply').textContent='Aplicar y recargar';$('diagCopia').className='texto';$('diagCopia').before($('gfxGpu'))
 }
 const boton=(texto,hace,extra)=>{const b=document.createElement('button');b.type='button';b.append(texto);if(extra)b.insertAdjacentHTML('beforeend',extra);b.onclick=hace;return b};
 const pintaPrueba=()=>{$('verPrueba').value=prota.prueba?'1':'0';$('filaNombre').style.display=prota.prueba?'':'none';const n=partida.recuerda(prota.NOMBRE)??'',v=$('verNombre');if(![...v.options].some(o=>o.value===n))v.add(new Option(n));v.value=n};
 function personajes(){
  return opcionesPersonajes().map(o=>{
   const yo=o.id===idJugador()&&(o.forma??null)===(seleccion.forma??null),b=boton(o.nombre,()=>{eligePersonaje(o.id,o.forma);togglePause(false)},yo?estrella():'');if(yo)b.setAttribute('aria-current','true');return b})
 }
 const pelea=()=>typeof PANTALLA_PELEA==='undefined'?null:PANTALLA_PELEA;   // combate/vista/interfaz.js se carga después
 const raiz=()=>PELEA.activa?pelea().raiz(boton,ir):[boton('Seguir',()=>togglePause(false)),boton('Partida',()=>$('partidaAbre').click()),...(prota.prueba?[boton('Personaje',()=>ir('PERSONAJE'))]:[]),boton('Combate de prueba',()=>ir('COMBATE')),boton('Controles',()=>ir('CONTROLES')),boton('Ajustes',()=>ir('GRÁFICOS')),boton('Créditos',()=>ir('CRÉDITOS')),boton(MAPA.vuelve,()=>{reset();togglePause(false)})];
 const PAGINAS={PAUSA:'Pausa',PERSONAJE:'Personaje',CONTROLES:'Controles','GRÁFICOS':'Ajustes','CRÉDITOS':'Créditos',COMBATE:'Combate de prueba',FIN:'Fin'};let antes='';
 function pinta(){
  if(tapa.hidden){antes='';return}
  const p=PAGINAS[titulo.textContent]?titulo.textContent:'PAUSA';if(p===antes)return;
  const volvia=antes;antes=p;$('menuTitulo').textContent=p==='FIN'?pelea().fin:PAGINAS[p];$('menuVolver').hidden=p==='PAUSA'||p==='FIN';const clases=()=>{menu.classList.toggle('muchas',p==='PERSONAJE'||p==='PAUSA'&&raiz().length>7);menu.classList.toggle('ancho',['CONTROLES','GRÁFICOS','CRÉDITOS','COMBATE'].includes(p))};if(volvia){estira(menu,clases);anima([$('menuTitulo'),$('menuVolver')])}else clases();
  const conLista=['PAUSA','PERSONAJE','FIN'].includes(p),suya=$('peleaBox');if(suya){suya.hidden=p!=='COMBATE';if(p==='COMBATE')pelea().pagina()}const caja2=$('mandosBox');if(caja2){caja2.hidden=$('mandosArriba').hidden=p!=='CONTROLES';if(p==='CONTROLES')AJUSTES_MANDOS.pagina();else AJUSTES_MANDOS.deja()}lista.hidden=!conLista;rollo.hidden=conLista;mandos.hidden=p!=='CONTROLES';ajustes.hidden=p!=='GRÁFICOS';creditos.hidden=p!=='CRÉDITOS';rollo.scrollTop=0;$('verSonido').value=muted?'0':'1';pintaPrueba();
  if(conLista)lista.replaceChildren(...(p==='PAUSA'?raiz():p==='FIN'?pelea().final(boton,ir):personajes()));
  const t=Math.round(partida.tiempo/60),pie=$('menuPie');pie.hidden=p!=='PAUSA'||PELEA.activa;const n=prota.nombre,viaje=(t<1?'recién llegado':t<60?t+(t===1?' minuto':' minutos')+' de viaje':Math.floor(t/60)+' h '+t%60+' min de viaje');pie.textContent=(n?n+', '+viaje:viaje[0].toUpperCase()+viaje.slice(1))+'. '+bosque.vistos.size+' de '+bosque.total+' lugares.';
  if(!conLista)anima([...(p==='CONTROLES'?mandos:p==='CRÉDITOS'?creditos:p==='COMBATE'?suya:ajustes).children]);
  const foco=conLista?(p==='PERSONAJE'?lista.querySelector('[aria-current]'):[...lista.children].find(b=>b.textContent===PAGINAS[volvia]))||lista.firstElementChild:$('menuVolver');foco.focus({preventScroll:true})
 }
 $('menuVolver').onclick=()=>ir('PAUSA');
 new MutationObserver(pinta).observe(tapa,{attributes:true,attributeFilter:['hidden']});new MutationObserver(pinta).observe(titulo,{childList:true,characterData:true,subtree:true});
 señala(tapa);
 addEventListener('keydown',e=>{
  if(tapa.hidden||!$('partida').hidden)return;
  if(e.code==='Escape'&&antes&&antes!=='PAUSA'&&antes!=='FIN'){e.preventDefault();e.stopImmediatePropagation();SONIDOS.toca('vuelve');ir('PAUSA')}
  else if(mueve(menu,e)||e.code==='Space')e.stopImmediatePropagation()
 },true);
 // La lista de mandos la escribe interfaz.js según el personaje
 mundo.mandos=filas=>mandos.replaceChildren(...filas.map(([k,v])=>{const d=document.createElement('div'),b=document.createElement('b'),s=document.createElement('span');b.textContent=k;s.textContent=v;d.append(b,s);return d}));
 mundo.alCambiar(fichaJugador())
})();
