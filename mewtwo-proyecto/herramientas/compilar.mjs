// Junta módulos y recursos en dos HTML autónomos (sin internet): dist/Charmander-PC.html y dist/Charmander-Movil.html
// Uso: node herramientas/compilar.mjs [--salida carpeta]
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const k = args.indexOf('--salida');
const salida = k >= 0 ? path.resolve(args[k + 1]) : path.join(raiz, 'dist');

// Lo único que cambia entre versiones: el modo móvil y las mallas de Mewtwo clásico y de Charmander (cada una es un archivo reemplazable).
export const SALIDAS = [
  {archivo: 'Charmander-PC.html', movil: false, mallaClasica: 'recursos/mallas/clasica-pc.glb', mallaCharmander: 'recursos/mallas/charmander-pc.glb'},
  {archivo: 'Charmander-Movil.html', movil: true, mallaClasica: 'recursos/mallas/clasica-movil.glb', mallaCharmander: 'recursos/mallas/charmander-movil.glb'},
];
const COMUNES = {MALLA_BLINDADA: 'recursos/mallas/blindada.bin', AO_BLINDADA: 'recursos/mallas/blindada-ao.bin', VOZ_CHARMANDER: 'recursos/sonidos/charmander-voz.mp3', AURA_MEWTWO: 'recursos/sonidos/mewtwo-aura.mp3'};

const lee = rel => fs.readFileSync(path.join(raiz, rel), 'utf8');
const b64 = rel => fs.readFileSync(path.join(raiz, rel)).toString('base64');
const pon = (texto, marca, valor, veces = 1) => {
  const partes = texto.split(marca);
  if (partes.length - 1 !== veces) throw new Error(`«${marca}» aparece ${partes.length - 1} veces (se esperaban ${veces})`);
  return partes.join(valor);
};

const orden = JSON.parse(lee('src/orden.json')).juego;
const juegoBase = orden.map(m => lee('src/' + m)).join('');
const comunes = Object.fromEntries(Object.entries(COMUNES).map(([k, f]) => [k, b64(f)]));
const plantilla = lee('src/ui/plantilla.html');
fs.mkdirSync(salida, {recursive: true});

for (const s of SALIDAS) {
  let juego = pon(juegoBase, '__MOVIL__', String(s.movil));
  juego = pon(juego, '__AO_BLINDADA__', comunes.AO_BLINDADA);
  juego = pon(juego, '__MALLA_BLINDADA__', comunes.MALLA_BLINDADA);
  juego = pon(juego, '__VOZ_CHARMANDER__', comunes.VOZ_CHARMANDER);
  juego = pon(juego, '__AURA_MEWTWO__', comunes.AURA_MEWTWO);
  juego = pon(juego, '__MALLA_CLASICA__', b64(s.mallaClasica));
  juego = pon(juego, '__MALLA_CHARMANDER__', b64(s.mallaCharmander));
  const selector = lee('src/ui/selector-personaje.js');
  // Comprobación de sintaxis antes de escribir (no ejecuta nada).
  for (const [n, c] of [['juego', juego], ['selector', selector]]) {
    try { new vm.Script(c, {filename: `${s.archivo}:${n}`}); }
    catch (e) { console.error(`Error de sintaxis en ${s.archivo} (${n}): ${e.message}`); process.exit(1); }
  }
  let html = pon(plantilla, '{{estilos}}', lee('src/ui/estilos.css'));
  html = pon(html, '{{licencia-three}}', lee('vendor/three/LICENSE'));
  html = pon(html, '{{three}}', lee('vendor/three/three.min.js'));
  html = pon(html, '{{juego}}', juego);
  html = pon(html, '{{selector}}', selector);
  fs.writeFileSync(path.join(salida, s.archivo), html);
  console.log(`${s.archivo}: ${(Buffer.byteLength(html) / 1048576).toFixed(2)} MB`);
}
