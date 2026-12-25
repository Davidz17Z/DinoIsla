// Pantalla completa en el móvil. El navegador solo deja entrar cuando se toca la pantalla: con «Siempre», entra con el primer toque y, si se
// sale (al deslizar para volver o al cambiar de aplicación), entra otra vez con el siguiente. Se cambia en Ajustes.
if(mobile&&window.APP_AVENTURA)$('expand')?.remove();   // la app ya ocupa toda la pantalla
else if(mobile)(()=>{
 const GUARDA='aventura-pantalla-completa',raiz=document.documentElement,entra=raiz.requestFullscreen||raiz.webkitRequestFullscreen,sale=document.exitFullscreen||document.webkitExitFullscreen,puede=!!entra&&(document.fullscreenEnabled??document.webkitFullscreenEnabled??true);
 const llena=()=>!!(document.fullscreenElement||document.webkitFullscreenElement)||matchMedia('(display-mode:fullscreen)').matches;
 document.head.insertAdjacentHTML('beforeend','<style>.siempre-llena #expand{display:none!important}</style>');   // si entra sola, el botón sobra
 $('verSonido').closest('label').insertAdjacentHTML('beforebegin','<label>Pantalla completa<select id="verLlena"><option value="1">Siempre</option><option value="0">No</option></select></label>');
 const elige=$('verLlena');
 if(!puede){elige.replaceChildren(new Option('No se puede en este navegador'));elige.disabled=true;$('expand')?.remove();return}
 let siempre=true,pidiendo=false,fallos=0;try{siempre=localStorage.getItem(GUARDA)!=='0'}catch{}
 const pinta=()=>{elige.value=siempre?'1':'0';document.body.classList.toggle('siempre-llena',siempre&&fallos<4)};pinta();
 async function pide(){
  if(!siempre||pidiendo||fallos>3||llena())return;pidiendo=true;transitionUntil=performance.now()+1400;
  try{await entra.call(raiz,{navigationUI:'hide'});setTimeout(()=>{if(siempre&&!llena()){fallos++;pinta()}},900)}catch{fallos++;pinta()}finally{pidiendo=false}
 }
 // Llevar la partida (copiar, abrir un archivo) necesita ese mismo toque para lo suyo, y las listas y el texto también
 for(const tipo of ['pointerup','click'])addEventListener(tipo,e=>{const t=e.target;if(!t.closest?.('select,textarea,#partida:not(.portada)'))pide()},true);
 elige.onchange=()=>{siempre=elige.value==='1';fallos=0;try{localStorage.setItem(GUARDA,siempre?'1':'0')}catch{}pinta();if(siempre)pide();else if(llena())try{transitionUntil=performance.now()+1400;sale.call(document)?.catch?.(()=>{})}catch{}}
})();
