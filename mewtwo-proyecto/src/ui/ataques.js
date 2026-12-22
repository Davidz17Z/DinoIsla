// ---- elegir los especiales (Q, E y R) dentro del juego: los tuyos y los del rival ----
// Se guarda en este dispositivo por Pokémon (elegidos, en nucleo/datos.js) y se aplica al momento.
if(DATOS.ataques){
 const TECLA={orb:mobile?'Carga':'Q',ray:mobile?'Rayo':'E',wave:mobile?'Onda':'R'},ids=Object.keys(DATOS.ataques);
 const nuevo=(t,o={},...h)=>{const x=Object.assign(document.createElement(t),o);x.append(...h);return x};
 let quien='jugador';   // (funciones con const: una «function» dentro de un bloque pisaría la global del mismo nombre)
 $('swap').insertAdjacentHTML('afterend','<button id="ataquesAbrir" type="button">Elegir ataques'+(mobile?'':'  (N)')+'</button>');
 $('grid').insertAdjacentHTML('afterend','<div id="ataquesBox"><div class="quien"><button type="button" data-q="jugador"></button><button type="button" data-q="rival"></button></div><div id="ataquesLista"></div><div class="quien"><button type="button" id="ataquesAzar">Al azar</button><button type="button" id="ataquesSuyos">Volver a los suyos</button></div></div>');
 const caja=$('ataquesBox'),lista=$('ataquesLista');
 const de=q=>{const o=q==='rival'?rival.elegido():seleccion;return {id:o.id,ficha:fichaCon(o.id,o.forma,q),base:FICHA(o.id,o.forma)}};
 const n=x=>String(Math.round(x*10)/10).replace('.',',');
 const resumen=(a,ranura,q,contra)=>{
  const m=q==='jugador'?de(q).ficha.capacidades.multiplicadorEspeciales??1:1,v=k=>(q==='rival'?a[k+'IA']??a[k]:a[k])*m,estado=a.estado&&DATOS.combate.estados?.[a.estado],ef=eficacia(a.tipo,contra);
  return [a.tipo,ranura==='ray'?n(v('dps'))+' de daño por segundo':ranura==='orb'?(a.cantidad>1?a.cantidad+' × ':'')+n(v('daño'))+' a '+n(v('daño')+v('dañoCarga'))+' de daño':n(v('daño'))+' de daño',
   a.coste+' de energía',a.guiado?'persigue':'',a.drena?'recupera vida':'',estado?estado.nombre.toLowerCase()+' '+Math.round((a.probabilidad??1)*100)+' %'+(ranura==='ray'?' por segundo':''):'',
   ef>1.05?'muy eficaz contra '+contra.nombre:ef<.95?'poco eficaz contra '+contra.nombre:''].filter(Boolean).join(' · ')
 };
 const pintaLista=()=>{
  const yo=de(quien),contra=de(quien==='rival'?'jugador':'rival').ficha;
  for(const b of caja.querySelectorAll('[data-q]')){b.textContent=(b.dataset.q==='rival'?'Rival: ':'Tú: ')+de(b.dataset.q).ficha.nombre;b.classList.toggle('on',b.dataset.q===quien)}
  lista.replaceChildren();
  for(const ranura of Object.keys(RANURA_CLASE)){
   const a=yo.ficha.ataques[ranura],suyo=yo.base.ataques[ranura],sel=nuevo('select',{});sel.dataset.ranura=ranura;sel.setAttribute('aria-label','Especial '+TECLA[ranura]);
   sel.append(nuevo('option',{value:'',textContent:suyo.nombre+' (el suyo)'}));
   const tipos=[...new Set(ids.map(k=>DATOS.ataques[k].tipo))];
   for(const t of tipos){const g=ids.filter(k=>DATOS.ataques[k].tipo===t&&DATOS.ataques[k].clase===RANURA_CLASE[ranura]&&k!==suyo.catalogo);if(g.length)sel.append(nuevo('optgroup',{label:t},...g.map(k=>nuevo('option',{value:k,textContent:DATOS.ataques[k].nombre}))))}
   sel.value=a.elegido||'';sel.onchange=()=>pon({[ranura]:sel.value});
   lista.append(nuevo('label',{},nuevo('b',{textContent:TECLA[ranura]}),sel,nuevo('small',{textContent:resumen(a,ranura,quien,contra)})))
  }
 };
 // cambios: {orb:'rapidez'}; '' vuelve al suyo
 const pon=cambios=>{
  const {id}=de(quien);eligeAtaques(quien,id,cambios);
  if(quien==='rival')rival.recarga(id);
  else{actorJugador().stopEffects();action=queue=null;held.visible=beamGroup.visible=false;refrescaPersonaje()}
  viewportDirty=true;pintaLista()
 };
 for(const b of caja.querySelectorAll('[data-q]'))b.onclick=()=>{quien=b.dataset.q;pintaLista()};
 $('ataquesSuyos').onclick=()=>pon({orb:'',ray:'',wave:''});
 $('ataquesAzar').onclick=()=>pon(Object.fromEntries(Object.entries(RANURA_CLASE).map(([r,c])=>{const g=ids.filter(k=>DATOS.ataques[k].clase===c);return [r,g[Math.floor(Math.random()*g.length)]]})));
 const abre=()=>{togglePause(true,'ATAQUES');pintaLista()};
 $('ataquesAbrir').onclick=abre;
 // al buscar en la lista con el teclado, esas letras no son órdenes del juego
 caja.addEventListener('keydown',e=>{if(e.code!=='Escape')e.stopPropagation()});
 addEventListener('keydown',e=>{if(e.code!=='KeyN'||e.repeat||e.ctrlKey||e.metaKey)return;if(paused&&$('heading').textContent==='ATAQUES')togglePause(false);else abre()})
}
