// El menú de pausa y las páginas que cuelgan de él. Usa el mismo #overlay y el mismo título (#heading) que el resto del juego:
// togglePause(true,'CONTROLES') abre esa página. Cada pantalla grande (Personaje, Pokédex, Mapa, Diario) está en su archivo de gui/ y se apunta aquí:
//   MENU.pagina('MAPA',{titulo:'Mapa',icono:'mapa',caja,abre(){},cierra(){},foco:()=>elemento}) · MENU.ve('MAPA') la abre desde el juego
const MENU=(()=>{
 const {curva,mueve,señala,anima,estira,orbita,viste,valores}=ESTILO,tapa=$('overlay'),titulo=$('heading');
 document.head.insertAdjacentHTML('beforeend',`<style>
 /* la tira de lo secundario */
 .aventura .pausada .lista{position:static;overflow:visible;margin-right:0}.aventura .pausada .lista>button{position:relative}
 .aventura .menores{position:static;display:flex;flex-wrap:wrap;gap:0 2px;margin:clamp(4px,2vh,18px) 0 0;padding:clamp(4px,1.4vh,12px) 0 0 4px;background:var(--hilo) 0 0/86% 4px no-repeat}
 .aventura .lista .menor{width:auto;height:44px;min-height:44px;margin:0;padding:0 13px 0 0;font:500 calc(18px*var(--k))/1 var(--texto);color:var(--crema);opacity:.9;animation:aparece .3s .2s backwards;background:var(--raya) 0 calc(100% - 7px)/0 5px no-repeat;transition:background-size .18s var(--sale)}.aventura .lista .menor:focus{translate:0 0;opacity:1;background-size:calc(100% - 13px) 5px}
 @media(min-height:860px) and (orientation:landscape){.aventura .lista .menor{font-size:calc(23px*var(--k));height:52px;padding-right:20px}}
 @media(max-height:480px) and (orientation:landscape){.aventura .pausada .menores{position:absolute;left:max(18px,calc(env(safe-area-inset-left) + 8px));bottom:max(4px,env(safe-area-inset-bottom));width:clamp(310px,39vw,400px);margin:0;padding:0;background:none}.aventura .pausada .lista .menor{font-size:calc(16.5px*var(--k));white-space:nowrap;padding-right:16px}.aventura .pausada .pie{position:absolute;margin:0;padding:0;right:auto;left:calc(100% + 6px);top:max(14px,env(safe-area-inset-top));width:42vw;font-size:15px;text-shadow:var(--sombra)}.aventura .pausada .lista{flex:none}}
 @media(orientation:portrait){.aventura .menores{display:grid;grid-template-columns:1fr 1fr;margin-top:3vh}.aventura .lista .menor{font-size:calc(19px*var(--k));height:48px}}
 /* ---- páginas grandes: ocupan toda la pantalla ---- */
 .aventura #overlay.limpia{background:none}
 .aventura .panel.abierta{width:100%;padding:0;display:block}.aventura .panel.abierta>.curva,.aventura .panel.abierta>.pie{display:none}
 .aventura .panel.abierta>header{position:absolute;z-index:4;left:max(clamp(18px,3.6vw,58px),calc(env(safe-area-inset-left) + 10px));right:max(clamp(12px,3vw,48px),calc(env(safe-area-inset-right) + 8px));top:max(clamp(8px,3.4vh,32px),env(safe-area-inset-top));margin:0;pointer-events:none}.aventura .panel.abierta>header>*{pointer-events:auto}
 .aventura #overlay .panel.abierta h2{font-size:clamp(25px,5.4vh,44px)}.aventura .panel.abierta>header>.ico{width:clamp(24px,4.8vh,38px);height:clamp(24px,4.8vh,38px)}
 .aventura .hoja{position:absolute;inset:0;overflow:hidden}.aventura .hoja[hidden]{display:none!important}
 </style>`);
 tapa.insertAdjacentHTML('beforeend','<section class="panel" id="menu" role="dialog" aria-modal="true" aria-labelledby="menuTitulo">'+curva+'<header><h2 id="menuTitulo"></h2><button type="button" class="texto" id="menuVolver">Volver</button></header><div class="capitulos" id="menuCaps" hidden></div><div class="lista" id="menuLista"></div><div class="rollo" id="menuRollo"><div id="mandos"></div><dl id="creditos"></dl></div><p class="pie" id="menuPie"></p></section>');
 const menu=$('menu'),lista=$('menuLista'),rollo=$('menuRollo'),mandos=$('mandos'),creditos=$('creditos'),ajustes=$('gfxBox'),ir=p=>{titulo.textContent=p};
 rollo.append(ajustes);for(const [t,x] of CREDITOS){const a=document.createElement('dt'),b=document.createElement('dd');a.textContent=t;b.textContent=x;creditos.append(a,b)}
 // Ajustes: primero lo que se usa; lo demás, plegado
 {
  const filas=ajustes.querySelector('.rows'),mas=document.createElement('details'),s=document.createElement('summary');s.textContent='Elegir cada detalle';filas.before(mas);mas.append(s,filas);
  ajustes.insertAdjacentHTML('afterbegin','<h3>Imagen</h3>');mas.after($('gfxInfo'),$('gfxTope'),$('gfxApply'));
  const camara=ajustes.querySelector('.camRows');camara.firstElementChild.remove();camara.insertAdjacentHTML('beforebegin','<h3>Cámara</h3>');
  const otros=$('verFps').closest('.rows');otros.insertAdjacentHTML('beforebegin','<h3>'+(mobile?'Pantalla y sonido':'Sonido y rendimiento')+'</h3>');otros.insertAdjacentHTML('afterbegin','<label>Sonido<select id="verSonido"><option value="1">Sí</option><option value="0">No</option></select></label><label>Música<select id="verMusica"><option value="1">Sí</option><option value="0">No</option></select></label><label>Volumen de la música<select id="verMusicaVol"><option value=".55">Suave</option><option value="1">Normal</option><option value="1.6">Fuerte</option></select></label><label>Sonidos de los menús<select id="verMenus"><option value="0">No</option><option value="0.45">Suaves</option><option value="1">Normales</option><option value="1.5">Fuertes</option></select></label><label>Escucho con<select id="verCascos"><option value="0">Altavoces</option><option value="1">Auriculares (3D)</option></select></label>'+(mobile&&navigator.vibrate?'<label>Vibración<select id="verVibra"><option value="1">Sí</option><option value="0">No</option></select></label>':''));
  for(const [id,o,k] of [['verMusica',musica,'si'],['verCascos',espacio,'cascos'],['verVibra',espacio,'vibra']]){const s=$(id);if(s){s.value=o[k]?'1':'0';s.onchange=()=>{o[k]=s.value==='1'}}}
  {const s=$('verMusicaVol');s.value=[...s.options].map(o=>o.value).sort((a,b)=>Math.abs(a-musica.volumen)-Math.abs(b-musica.volumen))[0];s.onchange=()=>{musica.volumen=s.value}}
  {const s=$('verMenus');s.value=String(GUI.cfg.vol);s.onchange=()=>GUI.pon('vol',s.value)}
  camara.after(otros.previousElementSibling,otros);$('verSonido').onchange=e=>{if((e.target.value==='0')!==muted){sound();audio?.suspend().catch(()=>{})}};
  // Modo prueba: todos los personajes y lo que en el guion es de prueba. Con él se puede cambiar el nombre a mano
  otros.insertAdjacentHTML('afterend','<h3>Pruebas</h3><div class="rows"><label>Modo prueba (todos los personajes)<select id="verPrueba"><option value="0">No</option><option value="1">Sí</option></select></label><label id="filaNombre">Nombre del protagonista<select id="verNombre"><option value="">Sin nombre</option><option>Lumo</option><option>Astreo</option></select></label><label>Mapa<select id="verMapa"></select></label>'+(DENTRO?'':'<label>Hora<select id="verHora"><option value="0">Día</option><option value="1">Noche</option></select></label>')+'</div>');
  for(const m of Object.values(MAPAS).reverse())if(!m.dentro||m===MAPA)$('verMapa').add(new Option(m.nombre,m.id,false,m===MAPA));$('verMapa').value=MAPA.id;$('verMapa').onchange=e=>{if(DENTRO)VIAJES.va(MAPA.dentro,{luego:e.target.value});else{partida.guarda();cambiaMapa(e.target.value)}};
  if(!DENTRO){const s=$('verHora');s.value=NOCHE?'1':'0';s.onchange=()=>VIAJES.hora(s.value==='1')}
  $('verPrueba').onchange=e=>{prota.ponPrueba(e.target.value==='1');pintaPrueba()};$('verNombre').onchange=e=>prota.bautiza(e.target.value);
  $('diagCopia').className=$('mideEquipo').className='texto';$('diagCopia').before($('gfxGpu'))
 }
 const ICONOS={Seguir:'continuar',Personaje:'personaje','Pokédex':'pokedex',Mapa:'mapa',Diario:'diario',Partida:'partida',Controles:'controles',Ajustes:'ajustes','Créditos':'creditos','Combate de prueba':'combate',Volver:'volver',Repetir:'repetir','Tus ataques':'movimientos'};
 const icono=t=>ICONOS[t]||(/otra vez|Repetir/.test(t)?'repetir':/[Aa]taques/.test(t)?'movimientos':/Salir|Volver/.test(t)?'salir':/Cambiar|ajuste/i.test(t)?'ajustes':/Probar|Laboratorio/i.test(t)?'prueba':/Saltar|Pasar/.test(t)?'correr':'continuar');
 const boton=(texto,hace,extra)=>{const b=document.createElement('button');b.type='button';b.append(texto);if(extra)b.insertAdjacentHTML('beforeend',extra);b.onclick=hace;return b};
 const pintaPrueba=()=>{$('verPrueba').value=prota.prueba?'1':'0';$('filaNombre').style.display=prota.prueba?'':'none';const n=partida.recuerda(prota.NOMBRE)??'',v=$('verNombre');if(![...v.options].some(o=>o.value===n))v.add(new Option(n));v.value=n};
 const pelea=()=>typeof PANTALLA_PELEA==='undefined'?null:PANTALLA_PELEA;   // combate/vista/interfaz.js se carga después
 // Lo que se usa a menudo, grande y en el arco; lo demás, en una tira pequeña debajo
 const grandes=()=>PELEA.activa?pelea().raiz(boton,ir):[boton('Seguir',()=>togglePause(false)),...['PERSONAJE','POKÉDEX','MAPA','DIARIO'].map(p=>boton(PAGINAS[p].menu||PAGINAS[p].titulo,()=>ir(p)))];
 const menores=()=>PELEA.activa?[]:[boton('Partida',()=>$('partidaAbre').click()),boton('Controles',()=>ir('CONTROLES')),boton('Ajustes',()=>ir('GRÁFICOS')),boton('Créditos',()=>ir('CRÉDITOS')),boton('Combate de prueba',()=>ir('COMBATE')),boton(MAPA.vuelve,()=>{reset();togglePause(false)}),...(window.APP_AVENTURA?.sal?[boton('Salir del juego',()=>window.APP_AVENTURA.sal())]:[])];
 const PAGINAS={PAUSA:{titulo:'Pausa',lista:()=>grandes(),menores:()=>menores()},FIN:{get titulo(){return pelea().fin},lista:()=>pelea().final(boton,ir)},
  CONTROLES:{titulo:'Controles',icono:'controles',clase:'ancho',abre(){AJUSTES_MANDOS.pagina()},cierra(){AJUSTES_MANDOS.deja()}},
  'GRÁFICOS':{titulo:'Ajustes',icono:'ajustes',clase:'ancho',abre(){$('verSonido').value=muted?'0':'1';pintaPrueba();capitulos('ajustes',parte(ajustes))}},
  'CRÉDITOS':{titulo:'Créditos',icono:'creditos',clase:'ancho'},COMBATE:{titulo:'Combate de prueba',icono:'combate',clase:'ancho',abre(){pelea().pagina();valores($('peleaBox'))}}};
 // ---- capítulos: una página larga se parte por sus títulos y se ve un trozo cada vez ----
 const caps=$('menuCaps'),elegido={};
 const parte=caja=>{const r=[];for(const o of caja.children){if(o.tagName==='H3')r.push([o.textContent,[]]);else if(r.length)r.at(-1)[1].push(o)}return r};
 function capitulos(clave,l){
  valores(rollo);const pon=(t,mueve)=>{elegido[clave]=t;for(const [n,cosas] of l)for(const c of cosas)c.classList.toggle('otra',n!==t);for(const b of caps.children){const si=b.textContent===t;b.classList.toggle('on',si);b.setAttribute('aria-pressed',si)}if(mueve){rollo.scrollTop=0;anima([l.find(q=>q[0]===t)[1]],{opacity:0,transform:'translateX(18px)'},170,16)}};
  caps.replaceChildren(...l.map(([t])=>{const b=document.createElement('button');b.type='button';b.dataset.paso='';b.textContent=t;b.onclick=()=>pon(t,true);return b}));caps.hidden=l.length<2;pon(l.some(q=>q[0]===elegido[clave])?elegido[clave]:l[0][0]);caps.pon=pon
 }
 let antes='',directa=false;
 const caja=p=>PAGINAS[p]?.caja;
 function pinta(){
  if(tapa.hidden){if(antes)PAGINAS[antes].cierra?.();if(caja(antes))caja(antes).hidden=true;antes='';directa=false;tapa.classList.remove('limpia');return}
  const p=PAGINAS[titulo.textContent]?titulo.textContent:'PAUSA';if(p===antes)return;const P=PAGINAS[p],volvia=antes;
  if(volvia){PAGINAS[volvia].cierra?.();if(caja(volvia))caja(volvia).hidden=true}antes=p;$('menuTitulo').textContent=P.titulo;$('menuVolver').hidden=p==='PAUSA'||p==='FIN';
  menu.querySelector('header>.ico')?.remove();if(P.icono)$('menuTitulo').insertAdjacentHTML('beforebegin',TRAZO.icono(P.icono));
  const conLista=!!P.lista,botones=conLista?P.lista().map(b=>viste(b,icono(b.textContent))):[],otros=(P.menores?.()||[]).map(b=>{b.className='menor';return b});
  const clases=()=>{menu.classList.toggle('muchas',botones.length>6);menu.classList.toggle('ancho',P.clase==='ancho');menu.classList.toggle('abierta',!!P.caja);menu.classList.toggle('pausada',p==='PAUSA');tapa.classList.toggle('limpia',!!P.caja);tapa.dataset.pagina=p};
  if(volvia&&!P.caja&&!caja(volvia)){estira(menu,clases);anima([$('menuTitulo'),$('menuVolver')])}else clases();
  caps.hidden=true;caps.replaceChildren();lista.hidden=!conLista;rollo.hidden=conLista||!!P.caja;mandos.hidden=p!=='CONTROLES';ajustes.hidden=p!=='GRÁFICOS';creditos.hidden=p!=='CRÉDITOS';rollo.scrollTop=0;if($('peleaBox'))$('peleaBox').hidden=p!=='COMBATE';for(const id of ['mandosBox','mandosArriba'])if($(id))$(id).hidden=p!=='CONTROLES';
  if(conLista){const d=document.createElement('div');d.className='menores';d.append(...otros);lista.replaceChildren(...botones,...(otros.length?[d]:[]));orbita(lista)}else lista.replaceChildren();
  if(P.caja)P.caja.hidden=false;P.abre?.();
  const t=Math.round(partida.tiempo/60),pie=$('menuPie');pie.hidden=p!=='PAUSA'||PELEA.activa;const n=prota.nombre,viaje=(t<1?'recién llegado':t<60?t+(t===1?' minuto':' minutos')+' de viaje':Math.floor(t/60)+' h '+t%60+' min de viaje');pie.textContent=(n?n+', '+viaje:viaje[0].toUpperCase()+viaje.slice(1))+'. '+bosque.vistos.size+' de '+bosque.total+' lugares.';
  if(p==='CRÉDITOS')anima([...creditos.children]);
  const foco=conLista?[...lista.querySelectorAll('button')].find(b=>volvia&&b.textContent===(PAGINAS[volvia].menu||PAGINAS[volvia].titulo))||lista.querySelector('button'):P.foco?.()||$('menuVolver');foco.focus({preventScroll:true})
 }
 const atras=()=>directa?togglePause(false):ir('PAUSA');
 $('menuVolver').onclick=atras;$('menuVolver').insertAdjacentHTML('afterbegin',TRAZO.icono('volver'));
 new MutationObserver(pinta).observe(tapa,{attributes:true,attributeFilter:['hidden']});new MutationObserver(pinta).observe(titulo,{childList:true,characterData:true,subtree:true});
 señala(tapa);addEventListener('resize',()=>{if(!tapa.hidden&&!lista.hidden)requestAnimationFrame(()=>orbita(lista))});
 addEventListener('keydown',e=>{
  if(!$('partida').hidden)return;
  if(tapa.hidden){if(e.code==='Tab'&&!e.repeat&&libre()){e.preventDefault();e.stopImmediatePropagation();ve('MAPA')}return}
  const P=PAGINAS[antes];if(P?.tecla?.(e)){e.preventDefault();e.stopImmediatePropagation();return}
  if(e.code==='Escape'&&antes&&antes!=='PAUSA'&&antes!=='FIN'){e.preventDefault();e.stopImmediatePropagation();SONIDOS.toca('vuelve');atras()}
  else if(mueve(menu,e)||e.code==='Space'&&!/BUTTON|INPUT/.test(document.activeElement?.tagName))e.stopImmediatePropagation()
 },true);
 // Abrir una página sin pasar por la pausa: al volver, se sigue jugando
 const libre=()=>partida.activa&&!paused&&!PELEA.activa&&!mundo.cine&&!mundo.leyendo?.()&&!dialogo.con;
 const ve=p=>{if(!libre())return false;if(document.pointerLockElement)document.exitPointerLock();togglePause(true,p);directa=true;return true};
 const pagina=(p,o)=>{PAGINAS[p]=o;if(o.caja){o.caja.hidden=true;o.caja.classList.add('hoja');menu.append(o.caja)}};
 // La lista de mandos la escribe interfaz.js según el personaje
 mundo.mandos=filas=>mandos.replaceChildren(...filas.map(([k,v])=>{const d=document.createElement('div'),b=document.createElement('b'),s=document.createElement('span');b.textContent=k;s.textContent=v;d.append(b,s);return d}));
 mundo.alCambiar(fichaJugador());
 return {pagina,ve,ir,capitulos,parte,get pagina_(){return antes},capitulo:t=>caps.pon?.(t,true)}
})();
