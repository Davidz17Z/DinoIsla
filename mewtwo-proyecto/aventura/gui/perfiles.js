// Ajustes → Imagen: los perfiles «Muy baja» y «Automática», y los ajustes sueltos que van encima de la calidad (DETALLE, recursos.js).
//   PERFILES.elegido → '' | 'minima' | 'auto' (lo marcado en el menú) · .puesto (lo que hay en marcha) · .calidad (la calidad con la que va)
// «Muy baja» es «Baja» con menos bosque, menos hierba, cuerpos más sencillos y menos adornos: no quita nada que haga falta para jugar.
// «Automática» elige por la gráfica que haya y después aprende: mira unos minutos cómo va de verdad y, si se queda corta o le sobra, cambia para la próxima vez.
const PERFILES=(()=>{
 const caja=$('gfxBox'),fila=caja.querySelector('.presets'),filas=caja.querySelector('[data-k]').closest('.rows'),ORDEN=['minima','baja','media','alta','ultra'],APRENDE='aventura-auto';
 const EXTRAS={lejos:['Distancia del bosque',[[.75,'Corta'],[1,'Normal'],[1.35,'Larga']]],hierba:['Hierba',[[.4,'Poca'],[.7,'Media'],[1,'Toda']]],cuerpos:['Detalle de los personajes',[[.6,'Sencillo'],[1,'Normal'],[1.8,'Fino']]],efectos:['Adornos de los ataques',[[.6,'Pocos'],[1,'Normales'],[1.4,'Muchos']]]},
  MINIMA={lejos:.75,hierba:.4,cuerpos:.6,efectos:.6,res:mobile?.36:.6};
 filas.insertAdjacentHTML('beforeend',Object.entries(EXTRAS).map(([k,[t,l]])=>'<label>'+t+'<select data-k="'+k+'">'+l.map(([v,n])=>'<option value="'+v+'">'+n+'</option>').join('')+'</select></label>').join('')+
  (window.AppAndroid?.calor?'<label>Bajar la calidad si el teléfono se calienta<select id="verCalor"><option value="1">Sí</option><option value="0">No</option></select></label>':''));
 const de=k=>caja.querySelector('[data-k="'+k+'"]'),cerca=(s,v)=>{s.value=String(v);if(s.selectedIndex<0)s.value=[...s.options].map(o=>o.value).sort((a,b)=>Math.abs(a-v)-Math.abs(b-v))[0]};
 de('res').prepend(new Option('Muy baja',String(MINIMA.res)));de('fps').querySelector('[value="60"]').before(new Option('40 (pantallas de 120)','40'));if(gfx.res===MINIMA.res)de('res').value=String(gfx.res);if(gfx.fps===40)de('fps').value='40';
 for(const k in EXTRAS)cerca(de(k),DETALLE[k]);
 {const s=$('verCalor');if(s){let v='1';try{v=localStorage.getItem('aventura-calor')??'1'}catch{}s.value=v;RENDIMIENTO.cuida=v!=='0';s.onchange=()=>{RENDIMIENTO.cuida=s.value!=='0';try{localStorage.setItem('aventura-calor',s.value)}catch{}}}}
 // Quien nunca ha tocado nada también va en automático: la calidad con la que se abre es la de siempre, y con unos minutos de juego se corrige
 let guardado=null;try{guardado=localStorage.getItem('mewtwoGraficos')}catch{}
 let puesto=gfx.perfil==='auto'||gfx.perfil==='minima'?gfx.perfil:'',elegido=puesto,calidad=gfx.preset,solo=!guardado&&!navigator.webdriver;
 const b0=document.createElement('button'),b1=document.createElement('button');b0.textContent='Muy baja';b1.textContent='Automática';b0.dataset.perfil='minima';b1.dataset.perfil='auto';fila.prepend(b0);fila.append(b1);
 const NOMBRES={minima:'Muy baja',auto:'Automática'},nombre=p=>NOMBRES[p]||'';
 // ---- qué calidad le toca a esta gráfica, sin haberla probado ----
 const lee=()=>{try{return JSON.parse(localStorage.getItem(APRENDE))||{}}catch{return {}}},apunta=o=>{try{localStorage.setItem(APRENDE,JSON.stringify(o))}catch{}};
 function deEntrada(){
  const g=renderer.getContext(),x=g.getExtension('WEBGL_debug_renderer_info'),n=String((x&&g.getParameter(x.UNMASKED_RENDERER_WEBGL))||''),gb=navigator.deviceMemory||8;
  if(/swiftshader|llvmpipe|basic render|software/i.test(n))return 'minima';
  if(mobile)return gb<=3||/mali-(4|t[678]|g31|g51)|adreno.{0,8} [345]\d\d\b|powervr/i.test(n)?'baja':/mali-g[567]\d\b|adreno.{0,8} 6[0-4]\d\b/i.test(n)?'media':'alta';
  return /intel.{0,12}hd graphics|gma|radeon hd|geforce (gt )?[2-7]\d\dm?\b/i.test(n)?'baja':/intel|iris|uhd|radeon(\(tm\))? (vega \d+ )?graphics/i.test(n)&&!/arc/i.test(n)?'media':'alta'
 }
 const deAuto=()=>{const a=lee();return ORDEN.includes(a.calidad)?a.calidad:deEntrada()};
 function pulsa(q){   // deja el menú como esa calidad
  fila.querySelector('[data-p="'+(q==='minima'?'baja':q)+'"]').click();const m=q==='minima';for(const k in EXTRAS)de(k).value=m?String(MINIMA[k]):'1';if(m){de('res').value=String(MINIMA.res);de('res').onchange?.()}calidad=m?'baja':q
 }
 let mio=false;const marca=p=>{mio=true;try{pulsa(p==='auto'?deAuto():'minima');elegido=p}finally{mio=false}IMAGEN.pinta()};
 b0.onclick=()=>marca('minima');b1.onclick=()=>marca('auto');
 for(const b of fila.querySelectorAll('[data-p]'))b.addEventListener('click',()=>{if(mio)return;elegido='';for(const k in EXTRAS)de(k).value='1';IMAGEN.pinta()});
 for(const s of filas.querySelectorAll('[data-k]'))s.addEventListener('change',()=>{if(!mio)elegido=''});
 function pinta(){for(const b of fila.children){const on=b.dataset.perfil?b.dataset.perfil===elegido:!elegido&&b.classList.contains('on');if(b.dataset.perfil||elegido)b.classList.toggle('on',on)}}
 // ---- lo que aprende jugando ----
 // Cada 10 s de juego: ¿va casi abajo del todo de la escalera (no llega), o arriba y sobrado? Hacen falta minutos seguidos, y lo que ya falló no se vuelve a probar
 let n=0,bajo=0,alto=0;
 setInterval(()=>{
  if(puesto!=='auto'&&!solo||paused||document.hidden||mundo.cine||!partida.activa||RENDIMIENTO.mide)return;const R=RENDIMIENTO,fondo=R.PASOS.length-1;n++;if(R.paso>=fondo-1&&!R.ajeno&&!(R.calor>1))bajo++;if(!R.paso&&diagnostico.fps>=56&&(mobile||R.grafica&&R.grafica<6))alto++;
  if(n<12)return;const a=lee(),hay=a.calidad||(gfx.perfil==='minima'?'minima':gfx.preset),i=ORDEN.indexOf(hay);let j=i;
  if(bajo>n*.6&&i>0){j=i-1;a.tope=i}else if(n<18)return;else if(alto>n*.9&&i>=0&&i<(mobile?3:4)&&i+1<(a.tope??9))j=i+1;
  n=bajo=alto=0;if(j===i)return;a.calidad=ORDEN[j];apunta(a);
  // Queda guardado para la próxima vez que se abra: cambiar ahora sería un parón en mitad del juego
  const m=a.calidad==='minima',q=m?'baja':a.calidad;try{localStorage.setItem('mewtwoGraficos',JSON.stringify({preset:q,...gfx.presets[q],...(m?MINIMA:{}),fps:gfx.fps,dyn:1,sinTope:1,perfil:'auto'}))}catch{}
 },1e4);
 return {EXTRAS,MINIMA,ORDEN,nombre,pinta,deAuto,deEntrada,get elegido(){return elegido},get puesto(){return puesto},get calidad(){return calidad},aplicado(p){puesto=p;solo=false;if(p==='auto'){const a=lee();if(!a.calidad)apunta({calidad:deEntrada()});n=bajo=alto=0}}}
})();
