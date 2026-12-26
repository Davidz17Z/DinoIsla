// Lo que la aventura trae hecho en archivos (aventura/recursos/): dibujos del suelo, la corteza y las hojas, sonidos grabados y música. Van dentro del
// HTML, cada uno en su etiqueta; aventura/arranque.html abre las imágenes antes de que empiece el juego. Si uno falta o el navegador no lo abre,
// cada módulo usa lo que sabe hacer solo. De dónde sale cada cosa: aventura/recursos/CREDITOS.md.
const LIGERO=!gfx.shadows&&!gfx.floor;   // calidad «baja»: sombreado propio para gráficas muy flojas (luz.js, terreno.js, agua.js)
// Ajustes sueltos, encima de la calidad elegida (gui/perfiles.js): hasta dónde se dibuja el bosque, cuánta hierba, cuánto detalle llevan los cuerpos y cuántas
// partículas de adorno sueltan los ataques. 1 es lo que trae la calidad. Se cambian sobre la marcha: DETALLE.pon({lejos:.75}) y avisa a quien escuche
const DETALLE=(()=>{const D={lejos:1,hierba:1,cuerpos:1,efectos:1},oyen=[],E={...D,oye:f=>{oyen.push(f);f()},pon(o){for(const k in D){const v=+o[k];E[k]=v>0?Math.max(.25,Math.min(2,v)):D[k]}for(const f of oyen)f()}};E.pon(gfx);return E})();
const ANISO=mobile?Math.min(gfx.aniso,2):gfx.aniso;   // filtrado de las texturas del suelo: en las gráficas de móvil, 8 cuesta varias veces más y casi no se nota
const pixelesDe=n=>window.IMAGENES_AVENTURA?.[n]||null;   // {width,height,data}, de arriba abajo
const hayArchivo=n=>!!(window.ARCHIVOS_AVENTURA?.has(n)||document.getElementById('archivo-'+n));
// Un archivo de sonido: arranque.html ya lo sacó de la página; si no pudo, se lee de su etiqueta
const archivoSonido=async n=>window.ARCHIVOS_AVENTURA?.get(n)||(await fetch('data:audio/mpeg;base64,'+document.getElementById('archivo-'+n).textContent)).blob();
// Lo que ya está en la tarjeta gráfica no hace falta también aquí (si la tarjeta se pierde, la página se recarga)
const sueltaDatos=(t,n)=>{if(n&&window.VUELCA)window.VUELCA[n]={ancho:t.image.width,alto:t.image.height,capas:t.image.depth||1,srgb:t.colorSpace===T.SRGBColorSpace,datos:new Uint8Array(t.image.data.buffer.slice(0))};t.onUpdate=()=>{t.image.data=null;t.onUpdate=null};return t};
// Las mismas texturas ya comprimidas (ASTC, modelado/texturas/): la tarjeta las lee así, sin abrirlas, y ocupan y se leen cinco o seis veces menos. Solo en
// el móvil y si su gráfica sabe; si no, null y cada módulo usa el dibujo normal. Cabecera (7 enteros de 32 bits): ancho, alto, capas, niveles, bloque, srgb y un 0
function comprimida(n){
 const d=window.TEXTURAS_AVENTURA?.get(n);if(!d||!renderer.extensions.get('WEBGL_compressed_texture_astc'))return null;
 const [ancho,alto,capas,niveles,bloque,srgb]=new Uint32Array(d.buffer.slice(d.byteOffset,d.byteOffset+28)),mapas=[];let i=28;
 for(let k=0;k<niveles;k++){const w=Math.max(1,ancho>>k),h=Math.max(1,alto>>k),l=Math.ceil(w/bloque)*Math.ceil(h/bloque)*16*capas;mapas.push({data:d.subarray(i,i+l),width:w,height:h});i+=l}
 const f=T['RGBA_ASTC_'+bloque+'x'+bloque+'_Format'],t=capas>1?new T.CompressedArrayTexture(mapas,ancho,alto,capas,f):new T.CompressedTexture(mapas,ancho,alto,f);
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipMapLinearFilter;t.generateMipmaps=false;if(srgb)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;t.onUpdate=()=>{for(const m of mapas)m.data=null;t.onUpdate=null};window.TEXTURAS_AVENTURA.delete(n);return t
}
if(mobile){
 // El sonido trabaja a 32 000 muestras por segundo: en un teléfono no se nota, y le cuesta un tercio menos al procesador
 const A=window.AudioContext;if(A){window.AudioContext=function(o){try{return new A({sampleRate:32000,...o})}catch{return new A(o)}};window.AudioContext.prototype=A.prototype}
 if(!navigator.webdriver)renderer.debug.checkShaderErrors=false;   // preguntar si cada material salió bien para el juego un momento; en las pruebas sí se pregunta
}
// Una pieza larga que se va leyendo mientras suena, sin abrirla entera: ocupa en la memoria veinte veces menos. null: aquí no se puede
async function flujoDe(n){
 if(!hayArchivo(n)||!audio?.createMediaElementSource)return null;let u='';
 try{
  u=URL.createObjectURL(await archivoSonido(n));const a=new Audio();a.preload='auto';
  await new Promise((si,no)=>{a.oncanplay=si;a.onerror=()=>no(Error('no se abre'));setTimeout(()=>no(Error('tarda')),6000);a.src=u});
  a.oncanplay=a.onerror=null;return {a,nodo:audio.createMediaElementSource(a),cierra(){a.pause();a.removeAttribute('src');a.load();URL.revokeObjectURL(u)}}
 }catch(x){if(u)URL.revokeObjectURL(u);return null}
}
// Un sonido, ya abierto. «hz»: a cuántas muestras por segundo se guarda en la memoria (la música, a menos en el móvil). «suelta»: ya no hará falta otra vez
async function sonidoDe(n,{hz=0,suelta=false}={}){
 if(!hayArchivo(n)||!audio)return null;const bytes=await (await archivoSonido(n)).arrayBuffer();
 let c=audio;if(hz&&hz<audio.sampleRate)try{c=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(2,1,hz)}catch{}
 const b=await new Promise((si,no)=>{const p=c.decodeAudioData(bytes,si,no);p?.catch?.(no)});if(suelta)window.ARCHIVOS_AVENTURA?.delete(n);return b
}
