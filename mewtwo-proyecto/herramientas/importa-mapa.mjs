// Convierte un mapa dibujado fuera (altura.png, zonas.png y mapa.json, ver modelado/mapa) en el archivo que lee el juego (aventura/mapas/archivo.js).
// Uso: node herramientas/importa-mapa.mjs carpeta [a dónde]      Sin «a dónde», en aventura/recursos (público). Un mapa de la historia: privado/recursos
// Antes conviene pasar modelado/mapa/revisa.py, que explica con palabras qué hay que arreglar.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {fileURLToPath} from 'node:url';

export const ZONAS = ['pradera', 'pasto_alto', 'flores', 'arboleda', 'matorral', 'camino', 'barro_seco', 'agua', 'orilla', 'roca', 'grava'];
const COLOR = [[122, 168, 74], [201, 178, 74], [200, 120, 170], [47, 96, 48], [110, 120, 60], [169, 131, 89], [140, 100, 75], [60, 120, 200], [217, 200, 150], [140, 140, 130], [235, 235, 230]];

// PNG sin entrelazar, de 8 o 16 bits: devuelve los números tal cual (las librerías de siempre pasan los de 16 bits a 8)
export function leePNG(b) {
  if (b.readUInt32BE(0) !== 0x89504e47) throw Error('no es un PNG');
  let ancho, alto, bits, tipo, paleta; const trozos = [];
  for (let k = 8; k < b.length;) {
    const n = b.readUInt32BE(k), q = b.toString('latin1', k + 4, k + 8), d = b.subarray(k + 8, k + 8 + n); k += 12 + n;
    if (q === 'IHDR') { ancho = d.readUInt32BE(0); alto = d.readUInt32BE(4); bits = d[8]; tipo = d[9]; if (d[12]) throw Error('el PNG está entrelazado: guárdalo sin entrelazar'); if (bits !== 8 && bits !== 16) throw Error('el PNG es de ' + bits + ' bits: tiene que ser de 8 o de 16'); }
    if (q === 'PLTE') paleta = d; if (q === 'IDAT') trozos.push(d); if (q === 'IEND') break;
  }
  const canales = {0: 1, 2: 3, 3: 1, 4: 2, 6: 4}[tipo], u = canales * bits / 8, fila = ancho * u, crudo = zlib.inflateSync(Buffer.concat(trozos)), o = Buffer.alloc(fila * alto);
  for (let y = 0; y < alto; y++) {
    const f = crudo[y * (fila + 1)], e = y * (fila + 1) + 1, s = y * fila;
    for (let x = 0; x < fila; x++) {
      const a = x >= u ? o[s + x - u] : 0, c = y ? o[s + x - fila] : 0, d = x >= u && y ? o[s + x - fila - u] : 0; let p = 0;
      if (f === 1) p = a; else if (f === 2) p = c; else if (f === 3) p = a + c >> 1;
      else if (f === 4) { const q = a + c - d, i = Math.abs(q - a), j = Math.abs(q - c), l = Math.abs(q - d); p = i <= j && i <= l ? a : j <= l ? c : d; }
      o[s + x] = crudo[e + x] + p;
    }
  }
  return {ancho, alto, bits, canales, paleta, en: (x, y, c = 0) => { const k = y * fila + x * u; return bits === 16 ? o.readUInt16BE(k + c * 2) : o[k + c]; }};
}

export function importa(carpeta) {
  const lee = f => fs.readFileSync(path.join(carpeta, f)), J = JSON.parse(lee('mapa.json')), A = leePNG(lee('altura.png')), Z = leePNG(lee('zonas.png')), n = A.ancho, L = J.lado, avisos = [];
  if (!/^[a-z][a-z0-9-]{2,30}$/.test(J.id)) throw Error('el «id» va en minúsculas, sin acentos ni espacios: ' + J.id);
  if (A.alto !== n || Z.ancho !== n || Z.alto !== n) throw Error('altura.png y zonas.png tienen que ser cuadradas y del mismo tamaño');
  if (A.bits !== 16) avisos.push('altura.png es de 8 bits: el suelo saldrá a escalones');
  const H = new Float32Array(n * n), T = new Uint8Array(n * n); let raros = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    H[y * n + x] = J.altura_min + (J.altura_max - J.altura_min) * A.en(x, y) / (A.bits === 16 ? 65535 : 255);
    let r = Z.en(x, y, 0), g, b; if (Z.paleta) { const k = r * 3; [r, g, b] = [Z.paleta[k], Z.paleta[k + 1], Z.paleta[k + 2]]; } else { g = Z.en(x, y, Z.canales > 2 ? 1 : 0); b = Z.en(x, y, Z.canales > 2 ? 2 : 0); }
    let m = 1e9, q = 0; COLOR.forEach((c, i) => { const d = Math.abs(c[0] - r) + Math.abs(c[1] - g) + Math.abs(c[2] - b); if (d < m) { m = d; q = i; } }); if (m > 24) raros++; T[y * n + x] = q;
  }
  if (raros > n * n * .01) avisos.push(`zonas.png tiene un ${(raros / n / n * 100).toFixed(1)} % de puntos con colores que no están en la tabla: se han tomado como el más parecido`);
  const px = v => (v / L + .5) * (n - 1), alturaEn = (a, x, z) => { const u = Math.max(0, Math.min(n - 1.001, px(x))), v = Math.max(0, Math.min(n - 1.001, px(z))), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * n + i; return (a[k] * (1 - f) + a[k + 1] * f) * (1 - g) + (a[k + n] * (1 - f) + a[k + n + 1] * f) * g; };
  // el agua: a qué nivel está en cada sitio (el del río o la laguna que quede más cerca) y a cuántos metros queda, para el sonido y la música
  const rios = J.rios || [], niveles = [...new Set(rios.map(r => +(+r.nivel).toFixed(2)))], N = Math.round(L / 1.143 / 40) * 40, V = N + 1, W = new Uint8Array(V * V).fill(255), C = 160, lejos = new Uint8Array((C + 1) ** 2);
  const seg = (x, z, l) => { let m = 1e9; for (let i = 0; i + 1 < l.length; i++) { const [a, b] = [l[i], l[i + 1]], ux = b[0] - a[0], uz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz || 1))); m = Math.min(m, Math.hypot(x - a[0] - ux * t, z - a[1] - uz * t)); } return l.length > 1 ? m : Math.hypot(x - l[0][0], z - l[0][1]); };
  const cual = (x, z) => { let m = 1e9, q = 0; for (const r of rios) { const d = seg(x, z, r.puntos) - (r.ancho || 6) / 2; if (d < m) { m = d; q = niveles.indexOf(+(+r.nivel).toFixed(2)); } } return q; };
  const moja = new Uint8Array(n * n); { const R = Math.ceil(3.2 / L * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (T[y * n + x] === 7) for (const [a, b] of [[0, 0], [R, 0], [-R, 0], [0, R], [0, -R], [R * .7 | 0, R * .7 | 0], [-R * .7 | 0, R * .7 | 0], [R * .7 | 0, -R * .7 | 0], [-R * .7 | 0, -R * .7 | 0]]) { const i = x + a, j = y + b; if (i >= 0 && j >= 0 && i < n && j < n) moja[j * n + i] = 1; } }
  if (rios.length) for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) { const x = i / N * L - L / 2, z = j / N * L - L / 2; if (moja[Math.round(px(z)) * n + Math.round(px(x))]) W[j * V + i] = cual(x, z); }
  const secos = []; for (let y = 0; y < n; y += 2) for (let x = 0; x < n; x += 2) if (T[y * n + x] === 7) secos.push(x, y); if (secos.length && !rios.length) avisos.push('hay zona de agua, pero mapa.json no dice a qué nivel («rios»): el agua no se verá');
  { // distancia al agua, en una rejilla gruesa: dos pasadas
    const D = new Float32Array((C + 1) ** 2).fill(1e4), k = C + 1, e = L / C; for (let q = 0; q < secos.length; q += 2) D[Math.round(secos[q + 1] / (n - 1) * C) * k + Math.round(secos[q] / (n - 1) * C)] = 0;
    const pasa = (i, j, a, b) => { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x <= C && y <= C) D[j * k + i] = Math.min(D[j * k + i], D[y * k + x] + e * Math.hypot(a, b)); };
    for (let j = 0; j <= C; j++) for (let i = 0; i <= C; i++) for (const [a, b] of [[-1, 0], [0, -1], [-1, -1], [1, -1]]) pasa(i, j, a, b); for (let j = C; j >= 0; j--) for (let i = C; i >= 0; i--) for (const [a, b] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) pasa(i, j, a, b);
    for (let q = 0; q < D.length; q++) lejos[q] = Math.min(255, D[q] * 3);
  }
  const suelo = new Int16Array(V * V); { let q = 0; for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) { const h = Math.round(alturaEn(H, i / N * L - L / 2, j / N * L - L / 2) * 200); suelo[j * V + i] = h - (i ? q : j ? suelo.primera : 0); if (!i) suelo.primera = h; q = h; } }   // en medios centímetros, y cada punto como lo que cambia desde el anterior: ocupa la mitad
  // los caminos, con la altura del suelo en cada punto y puntos cada pocos metros
  const linea = c => { const o = []; for (let i = 0; i < c.puntos.length; i++) { const a = c.puntos[Math.max(0, i - 1)], b = c.puntos[i], m = i ? Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)) : 1; for (let k = 1; k <= m; k++) { const x = a[0] + (b[0] - a[0]) * k / m, z = a[1] + (b[1] - a[1]) * k / m; o.push([+x.toFixed(1), +z.toFixed(1), +alturaEn(H, x, z).toFixed(2)]); } } return o; };
  const todos = J.caminos || [], bloques = [Buffer.from(suelo.buffer), Buffer.from(T.buffer), Buffer.from(W.buffer), Buffer.from(lejos.buffer)]; let donde = 0;
  const cab = {id: J.id, nombre: J.nombre, lado: L, N, n, C, zonas: ZONAS, alto: [J.altura_min, J.altura_max], jugable: J.jugable, inicio: J.inicio, mira: J.mira, niveles, caminos: todos.filter(c => c.tipo !== 'senda').map(linea), sendas: todos.filter(c => c.tipo === 'senda').map(linea),
    lugares: (J.lugares || []).map(l => ({id: l.id, nombre: l.nombre, x: l.x, z: l.z, r: l.r || 8, ...(l.secreto ? {secreto: true, ...(l.pista ? {pista: l.pista} : {})} : {})})), peleas: J.peleas || [], piezas: J.piezas || [], hallazgos: J.hallazgos || [], puentes: J.puentes || [], salidas: J.salidas || [], lejanias: J.lejanias || null,
    bloques: bloques.map(b => { const r = [donde, b.length]; donde += b.length; return r; })};
  const t = Buffer.from(JSON.stringify(cab)), falta = (4 - t.length % 4) % 4, cabeza = Buffer.concat([t, Buffer.alloc(falta, 32)]), largo = Buffer.alloc(4); largo.writeUInt32LE(cabeza.length);
  return {id: J.id, avisos, cab, bytes: Buffer.concat([Buffer.from('MAPA'), largo, cabeza, ...bloques])};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), carpeta = process.argv[2]; if (!carpeta) { console.error('Uso: node herramientas/importa-mapa.mjs carpeta [a dónde]'); process.exit(1); }
  const {id, avisos, cab, bytes} = importa(carpeta), a = path.resolve(process.argv[3] || path.join(raiz, 'aventura/recursos')), f = path.join(a, 'mapa-' + id + '.bin'), gz = zlib.gzipSync(bytes, {level: 9});
  for (const q of avisos) console.log('OJO  ' + q); fs.mkdirSync(a, {recursive: true}); fs.writeFileSync(f, gz);
  console.log(`${path.relative(raiz, f)}: ${(gz.length / 1024).toFixed(0)} KB · ${cab.lado} m, rejilla de ${cab.N}, ${cab.caminos.length} caminos, ${cab.lugares.length} lugares, agua a ${cab.niveles.join(' y ') || 'ningún nivel'}`);
}
