// Junta módulos, base de datos (datos/) y recursos en dos HTML autónomos (sin internet): dist/Charmander-PC.html y
// dist/Charmander-Movil.html, y arma el editor de datos: dist/Editor-Datos.html
// Uso: node herramientas/compilar.mjs [--salida carpeta]
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {archivosDe, leeDatos, textoIncrustado} from './datos.mjs';
import {datosCombate} from './combate.mjs';
import {presupuesto} from './presupuesto.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const k = args.indexOf('--salida');
const salida = k >= 0 ? path.resolve(args[k + 1]) : path.join(raiz, 'dist');

// Lo único que cambia entre versiones es el modo móvil; las mallas de cada plataforma salen de las fichas de datos/.
export const SALIDAS = [
  {archivo: 'Charmander-PC.html', movil: false},
  {archivo: 'Charmander-Movil.html', movil: true},
  // El juego de aventura: los mismos módulos con el bosque en lugar de la sala (ver aventura/orden.json)
  {archivo: 'Aventura-PC.html', movil: false, aventura: true},
  {archivo: 'Aventura-Movil.html', movil: true, aventura: true},
];

const lee = rel => fs.readFileSync(path.join(raiz, rel), 'utf8');
// Los modelos y sonidos se comprimen si así pesan menos; se comprueba que el juego los recupera idénticos.
const lectorRecursos = vm.runInNewContext(lee('src/nucleo/recursos.js') + ';recurso', {atob});
const hechos = {};
// Carpeta privado/ (no se sube a GitHub): personajes que solo van en los juegos de aventura que se compilan aquí.
const privado = !process.env.SIN_PRIVADO && fs.existsSync(path.join(raiz, 'privado/pokemon')) ? path.join(raiz, 'privado') : null;
const rutaDatos = rel => { const f = path.join(raiz, 'datos', rel); return !fs.existsSync(f) && privado ? path.join(privado, rel) : f; };
const b64 = rel => hechos[rel] ??= (() => {
  const bytes = fs.readFileSync(rutaDatos(rel)), gz = zlib.gzipSync(bytes, {level: 9});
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
const une = lista => lista.map(m => `//#modulo ${m}\n` + lee((m.startsWith('aventura/') ? '' : 'src/') + m)).join('');
const juegoBase = une(orden), aventura = JSON.parse(lee('aventura/orden.json'));
const suyos = privado ? fs.readdirSync(privado).filter(f => f.endsWith('.js')).sort().map(f => '../privado/' + f) : [];
// privado/escenas/*.js va al final, cuando ya existe todo lo demás (cine, gente, duelo)
const escenas = privado && fs.existsSync(path.join(privado, 'escenas')) ? fs.readdirSync(path.join(privado, 'escenas')).filter(f => f.endsWith('.js')).sort().map(f => '../privado/escenas/' + f) : [];
const juegoAventura = une([...orden.filter(m => !aventura.quita.includes(m)).flatMap(m => m === 'personaje/huesos.js' ? [m, ...suyos] : [m]), ...aventura.añade.map(m => 'aventura/' + m), ...escenas]);
const DATOS = leeDatos(raiz), DATOS_AVENTURA = {...DATOS, pokemon: {...DATOS.pokemon}};
if (privado) for (const f of fs.readdirSync(path.join(privado, 'pokemon')).sort()) DATOS_AVENTURA.pokemon[f.slice(0, -5)] = JSON.parse(fs.readFileSync(path.join(privado, 'pokemon', f), 'utf8'));
// La base de datos se valida antes de compilar (mismo esquema que usa el editor).
const esquema = lee('herramientas/esquema-datos.js');
{
  const ctx = {}; vm.runInNewContext(esquema + ';this.validaDatos=validaDatos', ctx);
  const errores = ctx.validaDatos(DATOS_AVENTURA, rel => fs.existsSync(rutaDatos(rel)));
  // Los modelos por piezas tienen que llevar las piezas que el juego mueve
  const piezas = vm.runInNewContext(lee('herramientas/plantilla-pokemon.js') + ';revisaPiezas', {TextEncoder, TextDecoder});
  for (const [id, f] of Object.entries(DATOS.pokemon)) if (f.modelo?.formato === 'piezas' && !errores.length)
    for (const m of new Set([f.modelo.pc, f.modelo.movil])) for (const [t, x] of piezas(fs.readFileSync(path.join(raiz, 'datos', m)))) if (t === 'mal') errores.push(`${m} (${id}): ${x}`);
  if (errores.length) { console.error('La base de datos tiene errores:\n  · ' + errores.join('\n  · ')); process.exit(1); }
}
// El guion de la aventura también se revisa: con un error no se compila, y se dice en qué línea está
// Los personajes de prueba no van en el juego de verdad: solo donde no hay historia privada (las pruebas de GitHub) o si se piden con CON_PRUEBAS=1
const guionPrivado = privado && fs.existsSync(path.join(privado, 'guion.txt')) ? fs.readFileSync(path.join(privado, 'guion.txt'), 'utf8') : '';
const guion = [lee('aventura/guion.txt'), guionPrivado, !guionPrivado || process.env.CON_PRUEBAS === '1' ? lee('aventura/guion-pruebas.txt') : ''].filter(Boolean).join('\n');
{
  const {errores} = vm.runInNewContext(lee('aventura/guion.js') + ';leeGuion')(guion, Object.keys(DATOS_AVENTURA.pokemon));
  if (errores.length) { console.error('El guion (aventura/guion.txt) tiene errores:\n  · ' + errores.join('\n  · ')); process.exit(1); }
}
const plantilla = lee('src/ui/plantilla.html');
fs.mkdirSync(salida, {recursive: true});

for (const s of SALIDAS) {
  let juego = pon(s.aventura ? juegoAventura : juegoBase, '__MOVIL__', String(s.movil));
  const datos = s.aventura ? DATOS_AVENTURA : DATOS;
  juego = pon(juego, '__DATOS__', textoIncrustado(datos));
  juego = pon(juego, '__RECURSOS__', JSON.stringify(Object.fromEntries(archivosDe(datos, s.movil).map(rel => [rel, b64(rel)]))));
  if (s.aventura) juego = pon(juego, '__COMBATE__', JSON.stringify(datosCombate(raiz, privado)).replace(/</g, '\\u003c'));
  if (s.aventura) juego = pon(juego, '__GUION__', JSON.stringify(guion).replace(/</g, '\\u003c'));
  let selector = lee('src/ui/selector-personaje.js') + (s.aventura ? aventura.interfaz.map(m => lee('aventura/' + m)).join('') : '');
  if (s.aventura) selector = pon(selector, '__LETRAS__', JSON.stringify(Object.fromEntries(fs.readdirSync(path.join(raiz, 'aventura/letras')).filter(f => f.endsWith('.woff2')).sort().map(f => [f, fs.readFileSync(path.join(raiz, 'aventura/letras', f)).toString('base64')]))));
  // Comprobación de sintaxis antes de escribir (no ejecuta nada).
  for (const [n, c] of [['juego', juego], ['selector', selector]]) {
    try { new vm.Script(c, {filename: `${s.archivo}:${n}`}); }
    catch (e) { console.error(`Error de sintaxis en ${s.archivo} (${n}): ${e.message}`); process.exit(1); }
  }
  // Aventura: dibujos, sonidos y música en etiquetas aparte, y el juego espera a que los dibujos estén abiertos (aventura/arranque.html)
  let base = plantilla;
  if (s.aventura) {
    const dir = path.join(raiz, 'aventura/recursos'), otra = s.movil ? '-pc.webp' : '-movil.webp';
    // La música por trozos (musica-viva.js) pesa: solo entra la de los jefes que hay
    const suenan = new Set(Object.values(datosCombate(raiz, privado).jefes || {}).map(j => j.musica)), viva = f => /^musica-(\w+)-(\w+)-\d(-movil)?\.mp3$/.exec(f)?.[1];
    const hay = fs.readdirSync(dir).filter(f => !viva(f) || suenan.has(viva(f)));
    // «-movil.mp3»: la misma pieza con menos peso, para el móvil
    const vale = f => f.endsWith('.webp') ? !f.endsWith(otra) : s.movil ? f.endsWith('-movil.mp3') || !hay.includes(f.replace('.mp3', '-movil.mp3')) : !f.endsWith('-movil.mp3');
    // «.bin»: la forma de un sitio cerrado (modelado/cueva) o de un mapa dibujado fuera («mapa-…», herramientas/importa-mapa.mjs), comprimida. Solo se abre si se entra en él
    const deMapa = f => /^mapa-[a-z0-9-]+\.bin$/.test(f), apretado = f => { const b = fs.readFileSync(f); return (b[0] === 31 && b[1] === 139 ? b : zlib.gzipSync(b, {level: 9})).toString('base64'); };
    const suyosR = privado && fs.existsSync(path.join(privado, 'recursos')) ? fs.readdirSync(path.join(privado, 'recursos')).sort() : [];
    const etiquetas = hay.filter(f => /\.(webp|mp3)$/.test(f) && vale(f) || f.endsWith(s.movil ? '-movil.bin' : '-pc.bin') || deMapa(f) || s.movil && f.endsWith('.astc')).sort().map(f => {
      const n = f.replace(/(-pc|-movil)?\.\w+$/, ''), t = fs.readFileSync(path.join(dir, f)).toString('base64');
      if (f.endsWith('.astc')) return `<script type="text/plain" data-textura="${n}">${t}</script>`;
      if (f.endsWith('.bin')) return `<script type="text/plain" data-datos="${n}">${apretado(path.join(dir, f))}</script>`;
      return f.endsWith('.webp') ? `<script type="text/plain" data-imagen="${n}">${t}</script>` : `<script type="text/plain" id="archivo-${n}">${t}</script>`;
    }).concat(suyosR.filter(f => f.endsWith('.webp')).map(f => `<script type="text/plain" data-imagen="${f.slice(0, -5)}">${fs.readFileSync(path.join(privado, 'recursos', f)).toString('base64')}</script>`), suyosR.filter(deMapa).map(f => `<script type="text/plain" data-datos="${f.slice(0, -4)}">${apretado(path.join(privado, 'recursos', f))}</script>`)).join('\n');
    base = pon(base, '</main><script>', '</main>' + etiquetas + '<script>');
    base = pon(pon(base, '<script>\n{{juego}}', '<script type="text/plain" data-juego>\n{{juego}}'), '<script>\n{{selector}}', '<script type="text/plain" data-juego>\n{{selector}}');
    base = pon(base, '</body>', pon(lee('aventura/arranque.html'), '__MOVIL__', String(s.movil)) + '</body>');
  }
  let html = pon(base, '{{estilos}}', lee('src/ui/estilos.css'));
  html = pon(html, '{{licencia-three}}', lee('vendor/three/LICENSE'));
  html = pon(html, '{{three}}', lee('vendor/three/three.min.js'));
  html = pon(html, '{{juego}}', juego);
  html = pon(html, '{{selector}}', selector);
  if (s.aventura) {   // su propio título y su pantalla de carga, antes que nada de lo demás
    html = pon(html, '<title>Arena · Santuario del Alba</title>', '<title>Aventura</title>');
    html = pon(html, '<body><main id="stage">', '<body>' + [['{{letra}}', 'letras/almendra.woff2'], ['{{noche}}', 'imagenes/bosque-noche.webp'], ['{{estrella}}', 'imagenes/estrella.webp']].reduce((t, [a, f]) => pon(t, a, fs.readFileSync(path.join(raiz, 'aventura', f)).toString('base64')), lee('aventura/carga.html')) + '<main id="stage">');
  }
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

// Lo que pasa de su presupuesto no impide compilar, pero se dice
{ const {mal} = presupuesto(raiz); if (mal.length) console.warn('Aviso, pasan de su presupuesto:\n- ' + mal.join('\n- ')); }
