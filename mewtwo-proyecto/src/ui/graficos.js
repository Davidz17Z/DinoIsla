// ---- gráficos (PC y móvil) ----
$('sound').insertAdjacentHTML('beforebegin','<button id="gfxOpen" title="Gráficos (G)" aria-label="Gráficos"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/></svg></button>');
$('gfxOpen').onclick=()=>togglePause(true,'GRÁFICOS');
{
 const fields=[
  ['res','Resolución',mobile?[[.52,'Baja'],[1,'Media'],[1.6,'Alta'],[2.6,'Muy alta'],[4,'Máxima']]:[[.92,'720p'],[1.45,'900p'],[2.1,'1080p'],[3.7,'1440p'],[8.3,'4K']]],
  ['shadows','Sombras',[[0,'Sin sombras'],[1,'Normales'],[2,'Suaves'],[3,'Suaves HD']]],
  ['aa','Antialiasing',[[0,'No'],[1,'Sí']]],
  ['floor','Suelo detallado',[[0,'No'],[1,'Sí']]],
  ['tex','Texturas',[[.5,'Medias'],[1,'Completas']]],
  ['fx','Partículas',mobile?[[56,'Pocas'],[80,'Normales'],[112,'Muchas']]:[[56,'Pocas'],[112,'Normales'],[160,'Muchas']]],
  ['aniso','Filtrado',[[2,'2×'],[4,'4×'],[8,'8×'],[16,'16×']]],
  ['ss','Superresolución',[[1,'No'],[1.5,'1,5×'],[2,'2×']]],
  ['fps','Límite de FPS',[[30,'30'],[60,'60'],[0,'Sin límite']]],
  ['dyn','Resolución dinámica',[[1,'Sí'],[0,'No']]]];
 const names={baja:'Baja',media:'Media',alta:'Alta',ultra:'Ultra'},keysP=Object.keys(gfx.presets[gfx.base]);
 const draft={};for(const [k] of fields)draft[k]=gfx[k];draft.preset=gfx.preset;
 $('grid').insertAdjacentHTML('afterend','<div id="gfxBox"><div class="presets">'+Object.keys(names).map(n=>'<button data-p="'+n+'">'+names[n]+'</button>').join('')+'</div><div class="rows">'+
  fields.map(([k,label,opts])=>'<label>'+label+'<select data-k="'+k+'">'+opts.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select></label>').join('')+
  '</div><div class="info" id="gfxInfo"></div><button id="gfxApply">Aplicar y recargar la sala</button><button id="diagCopia">Copiar diagnóstico</button><textarea id="diagTexto" readonly hidden aria-label="Diagnóstico"></textarea></div>');
 const box=$('gfxBox'),sel=[...box.querySelectorAll('select[data-k]')],pre=[...box.querySelectorAll('.presets button')];
 function show(){
  for(const s of sel){s.value=String(draft[s.dataset.k]);if(s.selectedIndex<0)s.selectedIndex=0}
  for(const b of pre)b.classList.toggle('on',b.dataset.p===draft.preset);
  const changed=fields.some(([k])=>draft[k]!==gfx[k]);
  $('gfxInfo').textContent='Ahora: '+canvas.width+' × '+canvas.height+' px · pantalla de '+Math.round(1/vsync)+' Hz · calidad '+(names[gfx.preset]||'personalizada').toLowerCase()+(changed?' — hay cambios sin aplicar':'');
 }
 for(const b of pre)b.onclick=()=>{Object.assign(draft,gfx.presets[b.dataset.p]);draft.preset=b.dataset.p;show()};
 for(const s of sel)s.onchange=()=>{draft[s.dataset.k]=+s.value;draft.preset=Object.keys(names).find(n=>keysP.every(k=>gfx.presets[n][k]===draft[k]))||'personal';show()};
 $('gfxApply').onclick=()=>{try{localStorage.setItem('mewtwoGraficos',JSON.stringify({...draft,sinTope:1}));localStorage.removeItem('mewtwoCalidad')}catch{}if(location.hash)history.replaceState(null,'',location.pathname+location.search);location.reload()};
 const observer=new MutationObserver(()=>{if(!$('overlay').hidden&&$('heading').textContent==='GRÁFICOS')show()});observer.observe($('heading'),{childList:true,characterData:true,subtree:true});
 $('gfxOpen').addEventListener('click',show);
 // Se muestra el texto además de copiarlo: al abrir el juego como archivo, algunos navegadores no dejan copiar.
 $('diagCopia').onclick=async()=>{
  const t=$('diagTexto');t.hidden=false;t.value=textoDiagnostico();t.focus();t.select();
  let copiado=false;try{copiado=document.execCommand('copy')}catch{}
  if(!copiado)try{await navigator.clipboard.writeText(t.value);copiado=true}catch{}
  $('diagCopia').textContent=copiado?'Copiado: pégalo en el chat':'Mantén pulsado el texto para copiarlo'
 };
 // ---- cámara: se aplica y se guarda al momento, sin recargar ----
 const camFields=[['sens','Sensibilidad',[[.6,'Baja'],[1,'Normal'],[1.5,'Alta'],[2.2,'Muy alta']]],['invert','Invertir eje vertical',[[0,'No'],[1,'Sí']]],['shake','Temblor de cámara',[[1,'Normal'],[.5,'Suave'],[0,'Sin temblor']]]].concat(mobile?[['follow','Seguir al correr',[[1,'Sí'],[0,'No']]]]:[]);
 $('gfxInfo').insertAdjacentHTML('beforebegin','<div class="rows camRows"><div style="grid-column:1/-1;opacity:.75;font-size:.85em;margin-top:.4em">CÁMARA · se aplica al momento</div>'+camFields.map(([k,label,opts])=>'<label>'+label+'<select data-c="'+k+'">'+opts.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select></label>').join('')+'</div>');
 for(const s of box.querySelectorAll('select[data-c]')){s.value=String(camCfg[s.dataset.c]);if(s.selectedIndex<0)s.selectedIndex=1;s.onchange=()=>{camCfg[s.dataset.c]=+s.value;saveCamCfg()}}
}
