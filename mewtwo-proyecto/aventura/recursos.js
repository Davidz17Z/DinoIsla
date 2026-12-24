// Lo que la aventura trae hecho en archivos (aventura/recursos/): dibujos del suelo, la corteza y las hojas, sonidos grabados y música. Van dentro del
// HTML, cada uno en su etiqueta; aventura/arranque.html abre las imágenes antes de que empiece el juego. Si uno falta o el navegador no lo abre,
// cada módulo usa lo que sabe hacer solo. De dónde sale cada cosa: aventura/recursos/CREDITOS.md.
const LIGERO=!gfx.shadows&&!gfx.floor;   // calidad «baja»: sombreado propio para gráficas muy flojas (luz.js, terreno.js, agua.js)
const pixelesDe=n=>window.IMAGENES_AVENTURA?.[n]||null;   // {width,height,data}, de arriba abajo
const hayArchivo=n=>!!document.getElementById('archivo-'+n);
// Un sonido, ya abierto. «hz»: a cuántas muestras por segundo se guarda en la memoria (la música, a menos en el móvil). «suelta»: ya no hará falta otra vez
async function sonidoDe(n,{hz=0,suelta=false}={}){
 const e=document.getElementById('archivo-'+n);if(!e||!audio)return null;const texto=e.textContent;let bytes;
 try{bytes=await (await fetch('data:audio/mpeg;base64,'+texto)).arrayBuffer()}catch{const s=atob(texto);bytes=new Uint8Array(s.length);for(let i=0;i<s.length;i++)bytes[i]=s.charCodeAt(i);bytes=bytes.buffer}
 let c=audio;if(hz&&hz<audio.sampleRate)try{c=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(2,1,hz)}catch{}
 const b=await new Promise((si,no)=>{const p=c.decodeAudioData(bytes,si,no);p?.catch?.(no)});if(suelta)e.remove();return b
}
