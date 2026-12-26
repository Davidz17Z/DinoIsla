// Cuando el teléfono o el equipo le quita la tarjeta gráfica al juego (o Android cierra la página): se guarda la partida, se vuelve a abrir solo y se
// sigue donde se estaba. Y una «caja negra»: cada pocos segundos se apunta qué se estaba haciendo, para que el diagnóstico diga qué pasaba en el corte.
// Si pasa mientras se carga, lo lleva aventura/carga.html. En la app de Android, AppAndroid.reabre() la cierra y la abre entera, que es lo más seguro.
const CORTES=(()=>{
 const A=window.AppAndroid,CAJA='aventura-caja',LISTA='aventura-cortes',lee=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},pon=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
 const nacio=Date.now(),RECIENTE=18e4,SEGUIDOS=12e5;
 function estado(){
  try{
   const P=typeof PELEA!=='undefined'&&PELEA.activa?PELEA:null,b=P?.b,m=renderer.info.memory,h=performance.memory?.usedJSHeapSize;
   return [idJugador()+' en '+MAPA.id+' ('+Math.round(pos.x)+', '+Math.round(pos.z)+')'+(pos.y>1?' a '+Math.round(pos.y)+' m del suelo':''),
    b?'pelea con '+P.rival.especie+(b.jefe?' (fase '+(b.jefe.i+1)+')':'')+': '+(b.ataques.filter(o=>!o.fin).map(o=>o.mov.id).join(', ')||'sin ataques'):mundo.cine?'escena':paused?'pausa':'',
    'imagen '+canvas.width+'×'+canvas.height+' '+gfx.preset+' escalón '+RENDIMIENTO.paso,m.textures+' texturas, '+m.geometries+' mallas, '+renderer.info.programs.length+' programas',
    h&&Math.round(h/1e6)+' MB de juego',A?.memoria?.(),musica.suena&&'música '+musica.suena,Math.round((Date.now()-nacio)/6e4)+' min jugando'].filter(Boolean).join(' · ')
  }catch(e){return 'sin datos: '+e.message}
 }
 let lista=lee(LISTA)||[];if(!Array.isArray(lista))lista=[];
 const apunta=c=>{lista=[...lista,c].slice(-5);pon(LISTA,lista)},seguidos=t=>lista.filter(c=>!c.abrir&&!c.fondo&&Date.now()-c.t<t).length;
 // Dos cortes en poco rato: a este aparato le queda grande esa calidad. Se baja un punto y se dice; se puede volver a subir en Ajustes
 function alivia(){
  if(seguidos(SEGUIDOS)<2)return '';const orden=['ultra','alta','media','baja'],i=orden.indexOf(gfx.preset),q=i<0?'media':orden[i+1];if(!q)return '';
  pon('mewtwoGraficos',{preset:q,fps:gfx.fps,dyn:1,sinTope:1,...(gfx.perfil==='auto'?{perfil:'auto'}:{})});return q
 }
 // ---- al arrancar: ¿se viene de un corte? ----
 const fallo=lee('aventura-fallo');try{localStorage.removeItem('aventura-fallo')}catch{}
 let app=null;try{app=JSON.parse(A?.corte?.()||'null')}catch{}
 if(app?.que&&!lista.some(c=>Math.abs(c.t-app.t)<4e4)){const c={t:app.t,que:app.que,caja:lee(CAJA)?.que||'',fondo:app.fondo,abrir:/^al abrir/.test(app.que)};apunta(c);if(!c.fondo&&!c.abrir)c.baja=alivia()}
 if(fallo&&Date.now()-fallo.t<RECIENTE)apunta({t:fallo.t,que:fallo.que,caja:'',abrir:true});
 const ultimo=lista.findLast(c=>!c.abrir&&!c.fondo),vuelve=!!ultimo&&!ultimo.visto&&Date.now()-ultimo.t<RECIENTE&&seguidos(24e4)<4;
 for(const c of lista)c.visto=true;pon(LISTA,lista);
 if(vuelve)setTimeout(()=>say(ultimo.baja?'Los gráficos se cortaron otra vez: he bajado la calidad a '+ultimo.baja[0].toUpperCase()+ultimo.baja.slice(1):'Los gráficos se cortaron un momento. Sigues donde estabas',5),2500);
 // ---- el corte ----
 let yendo=false;
 const reabre=que=>{try{if(A?.reabre&&A.reabre(que))return}catch{}location.reload()};
 window.alCortarse=()=>{
  if(yendo)return true;yendo=true;const caja=document.getElementById('carga');if(caja&&!caja.classList.contains('cargada')&&window.cargaFalla){if(vuelve){ultimo.visto=false;pon(LISTA,lista)}window.cargaFalla('la gráfica se cortó al abrir');return true}
  const c={t:Date.now(),que:'la gráfica se cortó',caja:estado()};apunta(c);const q=alivia();if(q){c.baja=q;pon(LISTA,lista)}
  try{partida.guarda()}catch{}try{audio?.suspend()}catch{}
  document.body.insertAdjacentHTML('beforeend','<div role="alert" style="position:fixed;inset:0;z-index:998;display:grid;place-content:center;gap:10px;padding:24px;text-align:center;background:#0b1226;color:#efe5cc;font:400 24px/1.35 Almendra,Georgia,serif"><b style="font-weight:400;font-size:32px">Un momento</b><span>Se han cortado los gráficos. Tu partida está guardada: el juego se vuelve a abrir solo.</span></div>');
  // Recargar es lo más rápido. Si la gráfica no vuelve, en el teléfono se cierra la app entera y se abre de nuevo
  setTimeout(()=>{if(lost&&!vuelta)reabre('la gráfica se cortó y no volvió')},5000);return true
 };
 let vuelta=false;window.alVolverGrafica=()=>{vuelta=true;setTimeout(()=>location.reload(),700);return true};
 setInterval(()=>{if(!document.hidden&&!lost&&!paused)pon(CAJA,{t:Date.now(),que:estado()})},4000);
 // ---- lo que sale en «Copiar diagnóstico» ----
 const cuando=t=>new Date(t).toLocaleString('es',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'}),informe=mundo.informe;
 mundo.informe=()=>(informe?.()||'')+'\nAhora: '+estado()+(lista.length?'\nCortes:\n'+lista.map(c=>'- '+cuando(c.t)+': '+c.que+(c.caja?' · '+c.caja:'')).join('\n'):'\nCortes: ninguno')+(A?.salidas?'\nCierres de la app: '+(A.salidas()||'ninguno'):'');
 return {vuelve,estado,get lista(){return lista}}
})();
