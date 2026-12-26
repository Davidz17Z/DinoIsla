// Presupuesto de recursos: mira cada modelo (.glb), imagen y sonido y avisa de lo que pasa de lo que un teléfono medio puede con soltura.
// No cambia nada ni impide compilar: solo avisa. Los números y el porqué, en PARA-IA.md → «Rendimiento».
//   node herramientas/presupuesto.mjs           solo lo que se pasa
//   node herramientas/presupuesto.mjs --todo    la lista entera
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';

// triángulos, materiales (cada uno es un dibujo más, y otro en la sombra), huesos, lado de la textura mayor, memoria de texturas ya abiertas, peso
export const TOPES = {
  movil: {triangulos: 40e3, materiales: 5, huesos: 90, lado: 2048, textura: 24, mb: 2},
  pc: {triangulos: 80e3, materiales: 5, huesos: 90, lado: 2048, textura: 64, mb: 4},
  imagen: {movil: 3072, pc: 6144}, sonido: {mb: 2.5}   // los atlas del bosque son los mayores que hay
};
// En la Aventura, las texturas de los personajes se encogen al abrirlas (TOPE_DIBUJO, aventura/recursos.js)
const ENCOGE = {movil: 1024, pc: 2048};
// Modelos de la primera época, con muchos materiales: se sabe, y solo salen en la Arena o en el modo de prueba
const CONOCIDOS = /datos\/modelos\/(charmander|clasica|gardevoir)-/;
const NOMBRES = {triangulos: 'triángulos', materiales: 'materiales', huesos: 'huesos', lado: 'px de textura', textura: 'MB de texturas abiertas', mb: 'MB de archivo'};

// Ancho y alto de una imagen con solo leer su cabecera
export function medidas(b) {
  if (b.toString('latin1', 0, 4) === 'RIFF') {
    const t = b.toString('latin1', 12, 16);
    if (t === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    if (t === 'VP8 ') return [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383];
    if (t === 'VP8L') { const n = b.readUInt32LE(21); return [1 + (n & 16383), 1 + (n >> 14 & 16383)]; }
  }
  if (b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b[0] === 255 && b[1] === 216) for (let i = 2; i < b.length - 9;) { const m = b[i + 1]; if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + b.readUInt16BE(i + 2); }
  return [0, 0];
}

export function miraModelo(archivo, encoge = Infinity) {
  const b = fs.readFileSync(archivo), n = b.readUInt32LE(12), j = JSON.parse(b.toString('utf8', 20, 20 + n)), bin = b.subarray(28 + n);
  let triangulos = 0; const usa = new Set();
  for (const m of j.meshes || []) for (const p of m.primitives) { triangulos += j.accessors[p.indices ?? p.attributes.POSITION].count / 3; usa.add(p.material ?? -1); }
  const lados = (j.images || []).filter(i => i.bufferView != null).map(i => { const v = j.bufferViews[i.bufferView]; return medidas(bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)); });
  const abierta = ([a, c]) => { const k = Math.min(1, encoge / Math.max(a, c, 1)); return a * c * k * k * 4 * 4 / 3; };
  return {triangulos: Math.round(triangulos), materiales: usa.size, huesos: Math.max(0, ...(j.skins || []).map(s => s.joints.length)), lado: Math.max(0, ...lados.flat()), textura: +(lados.reduce((s, l) => s + abierta(l), 0) / 1048576).toFixed(1), mb: +(b.length / 1048576).toFixed(2)};
}

export function presupuesto(raiz) {
  const filas = [], mal = [], mira = (dir, f) => fs.existsSync(dir) ? fs.readdirSync(dir).filter(f).map(n => path.join(dir, n)) : [];
  for (const dir of ['datos/modelos', 'privado/modelos']) for (const a of mira(path.join(raiz, dir), n => n.endsWith('.glb'))) {
    const nombre = path.relative(raiz, a), cual = /-pc\.glb$/.test(a) ? 'pc' : 'movil', m = miraModelo(a, ENCOGE[cual]), tope = TOPES[cual];   // sin «-pc» ni «-movil» va igual en los dos: cuenta como móvil
    filas.push([nombre, m]); if (!CONOCIDOS.test(nombre)) for (const k in tope) if (m[k] > tope[k]) mal.push(`${nombre}: ${m[k]} ${NOMBRES[k]} (tope ${tope[k]})`);
  }
  for (const dir of ['aventura/recursos', 'privado/recursos']) {
    for (const a of mira(path.join(raiz, dir), n => n.endsWith('.webp'))) { const l = Math.max(...medidas(fs.readFileSync(a))), t = TOPES.imagen[/-pc\.webp$/.test(a) ? 'pc' : 'movil']; if (l > t) mal.push(`${path.relative(raiz, a)}: ${l} px (tope ${t})`); }
    for (const a of mira(path.join(raiz, dir), n => n.endsWith('.mp3'))) { const mb = fs.statSync(a).size / 1048576; if (mb > TOPES.sonido.mb) mal.push(`${path.relative(raiz, a)}: ${mb.toFixed(1)} MB (tope ${TOPES.sonido.mb})`); }
  }
  return {filas, mal};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const {filas, mal} = presupuesto(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
  if (process.argv.includes('--todo')) for (const [n, m] of filas) console.log(n.padEnd(40), Object.entries(m).map(([k, v]) => `${v} ${NOMBRES[k]}`).join(' · '));
  console.log(mal.length ? 'Pasan de su presupuesto:\n- ' + mal.join('\n- ') : 'Todo dentro de su presupuesto.');
}
