// Ajustes → Imagen: los cambios se aplican al momento, sin volver a abrir el juego. Lo que se construye al cargar (plantas, texturas, bordes suaves, poner o
// quitar todas las sombras) queda guardado para la próxima vez, y quien lo quiera ya puede reiniciar: vuelve al mismo sitio, también a mitad de una escena.
const IMAGEN=(()=>{
 const caja=$('gfxBox'),info=$('gfxInfo'),aplica=$('gfxApply'),sel=[...caja.querySelectorAll('[data-k]')],VUELVE='aventura-vuelve',NOMBRES={baja:'Baja',media:'Media',alta:'Alta',ultra:'Ultra'};
 const VIVOS=['res','ss','fps','dyn','lejos','hierba','cuerpos','efectos'],hecho={...gfx};let puesto={};   // hecho: con lo que se construyó el bosque; puesto: lo último que se aplicó
 for(const s of sel)puesto[s.dataset.k]=gfx[s.dataset.k]??1;puesto.preset=gfx.preset;puesto.perfil=PERFILES.puesto;
 const elegido=()=>{const o={preset:caja.querySelector('[data-p].on')?.dataset.p||'personal'};for(const s of sel)o[s.dataset.k]=+s.value;if(PERFILES.elegido){o.perfil=PERFILES.elegido;o.preset=PERFILES.calidad}return o};
 const plantas=o=>gfx.presets[o.preset]?o.preset:o.shadows?gfx.base:'baja';   // como en vegetacion.js
 function falta(o=puesto){const l=[];if(plantas(o)!==plantas(hecho))l.push('el detalle del bosque');if(!o.shadows!==!hecho.shadows)l.push(o.shadows?'las sombras':'quitar las sombras');if(o.aa!==hecho.aa)l.push('el antialiasing');if(o.floor!==hecho.floor||o.tex!==hecho.tex||o.aniso!==hecho.aniso)l.push('las texturas');if(o.fx!==hecho.fx)l.push('las partículas');return l}
 info.insertAdjacentHTML('afterend','<p class="info" id="gfxFalta" role="status" hidden></p>');aplica.insertAdjacentHTML('afterend','<button type="button" class="texto" id="gfxYa" hidden>Reiniciar ahora y volver aquí</button>');const aviso=$('gfxFalta'),ya=$('gfxYa');aplica.textContent='Aplicar';
 const une=l=>l.length>1?l.slice(0,-1).join(', ')+' y '+l.at(-1):l[0];let texto='';
 function pinta(){
  PERFILES.pinta();const o=elegido(),cambia=sel.some(s=>+s.value!==puesto[s.dataset.k])||o.preset!==puesto.preset||(o.perfil||'')!==puesto.perfil,l=falta();
  texto='Ahora: '+canvas.width+' × '+canvas.height+' px · calidad '+(PERFILES.nombre(puesto.perfil)||NOMBRES[puesto.preset]||'personalizada').toLowerCase()+(cambia?'. Pulsa «Aplicar» para ver el cambio':'');if(info.textContent!==texto)info.textContent=texto;
  aplica.disabled=!cambia;aplica.style.opacity=cambia?'':'.5';aviso.hidden=ya.hidden=cambia||!l.length;if(l.length)aviso.textContent='Aplicado. Para la próxima vez que abras el juego queda'+(l.length>1||/^(las|los)/.test(l[0])?'n ':' ')+une(l)+'.'
 }
 new MutationObserver(()=>{if(info.textContent!==texto)pinta()}).observe(info,{childList:true,characterData:true,subtree:true});for(const s of sel)s.addEventListener('change',pinta);
 // Las sombras cambian de nitidez y de suavidad sobre la marcha; ponerlas donde no las había, no
 function sombras(n){
  if(!n||!hecho.shadows||n===gfx.shadows)return;gfx.shadows=n;const s=keyLight.shadow,tipo=n<2?T.PCFShadowMap:T.PCFSoftShadowMap;
  if(!mobile){s.mapSize.setScalar(n>2?hecho.preset==='ultra'&&renderer.capabilities.maxTextureSize>=8192?6144:4096:2048);s.map?.dispose();s.map=null}
  if(renderer.shadowMap.type!==tipo){renderer.shadowMap.type=tipo;scene.traverse(o=>{for(const m of [].concat(o.material||[]))m.needsUpdate=true})}renderer.shadowMap.needsUpdate=true
 }
 aplica.onclick=()=>{
  const o=elegido();puesto=o;try{localStorage.setItem('mewtwoGraficos',JSON.stringify({...o,sinTope:1}));localStorage.removeItem('mewtwoCalidad')}catch{}if(location.hash)history.replaceState(null,'',location.pathname+location.search);
  for(const k of VIVOS)gfx[k]=o[k];sombras(o.shadows);DETALLE.pon(o);puesto.perfil=o.perfil||'';PERFILES.aplicado(puesto.perfil);renderScale=1;RENDIMIENTO.reinicia();resize();transitionUntil=performance.now()+1500;viewportDirty=true;SONIDOS.toca('confirma');pinta()
 };
 ya.onclick=()=>{partida.guarda();try{localStorage.setItem(VUELVE,String(Date.now()))}catch{}location.reload()};
 pinta();
 return {falta,pinta,vuelve(){let t=0;try{t=+localStorage.getItem(VUELVE)||0;localStorage.removeItem(VUELVE)}catch{}return Date.now()-t<18e4}}   // vuelve(): ¿se acaba de reiniciar desde aquí?
})();
