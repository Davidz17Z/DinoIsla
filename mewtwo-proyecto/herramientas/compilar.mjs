// Junta módulos, base de datos (datos/) y recursos en dos HTML autónomos (sin internet): dist/Charmander-PC.html y
// dist/Charmander-Movil.html, y arma el editor de datos: dist/Editor-Datos.html
// Uso: node herramientas/compilar.mjs [--salida carpeta]
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {archivosDe, leeDatos, textoIncrustado} from './datos.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const k = args.indexOf('--salida');
const salida = k >= 0 ? path.resolve(args[k + 1]) : path.join(raiz, 'dist');

// Lo único que cambia entre versiones es el modo móvil; las mallas de cada plataforma salen de las fichas de datos/.
export const SALIDAS = [
  {archivo: 'Charmander-PC.html', movil: false},
  {archivo: 'Charmander-Movil.html', movil: true},
];

const lee = rel => fs.readFileSync(path.join(raiz, rel), 'utf8');
// Los modelos y sonidos se comprimen si así pesan menos; se comprueba que el juego los recupera idénticos.
const lectorRecursos = vm.runInNewContext(lee('src/nucleo/recursos.js') + ';recurso', {atob});
const hechos = {};
const b64 = rel => hechos[rel] ??= (() => {
  const bytes = fs.readFileSync(path.join(raiz, 'datos', rel)), gz = zlib.gzipSync(bytes, {level: 9});
  const texto = (gz.length < bytes.length * .97 ? gz : bytes).toString('base64');
  if (Buffer.compare(Buffer.from(lectorRecursos(texto)), bytes)) { console.error(`datos/${rel} no se recupera igual después de comprimirlo`); process.exit(1); }
  return texto;
})();
const pon = (texto, marca, valor, veces = 1) => {
  const partes = texto.split(marca);
  if (partes.length - 1 !== veces) throw new Error(`«${marca}» aparece ${partes.length - 1} veces (se esperaban ${veces})`);
  return partes.join(valor);
};

const orden = JSON.parse(lee('src/orden.json')).juego;
// Cada módulo va precedido de su nombre: así separar.mjs sabe dónde empieza cada uno.
const juegoBase = orden.map(m => `//#modulo ${m}\n` + lee('src/' + m)).join('');
const DATOS = leeDatos(raiz);
// La base de datos se valida antes de compilar (mismo esquema que usa el editor).
const esquema = lee('herramientas/esquema-datos.js');
{
  const ctx = {}; vm.runInNewContext(esquema + ';this.validaDatos=validaDatos', ctx);
  const errores = ctx.validaDatos(DATOS, rel => fs.existsSync(path.join(raiz, 'datos', rel)));
  // Los modelos por piezas tienen que llevar las piezas que el juego mueve
  const piezas = vm.runInNewContext(lee('herramientas/plantilla-pokemon.js') + ';revisaPiezas', {TextEncoder, TextDecoder});
  for (const [id, f] of Object.entries(DATOS.pokemon)) if (f.modelo?.formato === 'piezas' && !errores.length)
    for (const m of new Set([f.modelo.pc, f.modelo.movil])) for (const [t, x] of piezas(fs.readFileSync(path.join(raiz, 'datos', m)))) if (t === 'mal') errores.push(`${m} (${id}): ${x}`);
  if (errores.length) { console.error('La base de datos tiene errores:\n  · ' + errores.join('\n  · ')); process.exit(1); }
}
const plantilla = lee('src/ui/plantilla.html');
fs.mkdirSync(salida, {recursive: true});

for (const s of SALIDAS) {
  let juego = pon(juegoBase, '__MOVIL__', String(s.movil));
  juego = pon(juego, '__DATOS__', textoIncrustado(DATOS));
  juego = pon(juego, '__RECURSOS__', JSON.stringify(Object.fromEntries(archivosDe(DATOS, s.movil).map(rel => [rel, b64(rel)]))));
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

// Editor de la base de datos: un HTML autónomo con three.js para ver los modelos.
{
  let html = pon(lee('editor/plantilla.html'), '{{estilos}}', lee('editor/estilos.css'));
  const codigo = lee('editor/editor.js');
  try { new vm.Script(codigo, {filename: 'editor.js'}); }
  catch (e) { console.error(`Error de sintaxis en el editor: ${e.message}`); process.exit(1); }
  html = pon(html, '{{licencia-three}}', lee('vendor/three/LICENSE'));
  html = pon(html, '{{three}}', lee('vendor/three/three.min.js'));
  html = pon(html, '{{editor}}', lee('src/nucleo/recursos.js') + esquema + '\n' + lee('herramientas/plantilla-pokemon.js') + '\n' + codigo);
  fs.writeFileSync(path.join(salida, 'Editor-Datos.html'), html);
  console.log(`Editor-Datos.html: ${(Buffer.byteLength(html) / 1048576).toFixed(2)} MB`);
}
