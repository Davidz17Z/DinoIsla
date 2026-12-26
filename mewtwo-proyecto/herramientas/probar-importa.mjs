// Prueba el importador de mapas (importa-mapa.mjs) sin navegador: dibuja un mapa pequeño de mentira con alturas conocidas y mira que salgan las mismas.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import {importa, leePNG, ZONAS} from './importa-mapa.mjs';

let fallos = 0; const comprueba = (si, que) => { console.log((si ? '  bien  ' : '  MAL   ') + que); if (!si) fallos++; };
function png(n, canales, bits, en) {
  const u = canales * bits / 8, crudo = Buffer.alloc(n * (n * u + 1)), trozo = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'latin1'); d.copy(b, 8); return b; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) en(x, y).forEach((v, c) => { const k = y * (n * u + 1) + 1 + x * u + c * bits / 8; bits === 16 ? crudo.writeUInt16BE(v, k) : crudo[k] = v; });
  const cab = Buffer.alloc(13); cab.writeUInt32BE(n, 0); cab.writeUInt32BE(n, 4); cab[8] = bits; cab[9] = canales === 1 ? 0 : 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), trozo('IHDR', cab), trozo('IDAT', zlib.deflateSync(crudo)), trozo('IEND', Buffer.alloc(0))]);
}
const n = 1121, LADO = 640, altura = (x, z) => 6 + 5 * Math.sin(x / 60) + 4 * Math.cos(z / 45), m = i => (i / (n - 1) - .5) * LADO, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mapa-'));
fs.writeFileSync(path.join(dir, 'altura.png'), png(n, 1, 16, (x, y) => [Math.round((altura(m(x), m(y)) + 20) / 100 * 65535)]));
fs.writeFileSync(path.join(dir, 'zonas.png'), png(n, 3, 8, (x, y) => m(x) > 100 ? [235, 235, 230] : m(y) > 0 ? [201, 178, 74] : [122, 168, 74]));
fs.writeFileSync(path.join(dir, 'mapa.json'), JSON.stringify({id: 'de-mentira', nombre: 'De mentira', lado: LADO, altura_min: -20, altura_max: 80, jugable: {x: [-280, 280], z: [-240, 240]}, inicio: [10, 20], caminos: [{nombre: 'Uno', tipo: 'principal', ancho: 2, puntos: [[10, 20], [40, 60], [90, 70]]}], lugares: [{id: 'uno', nombre: 'Uno', x: 40, z: 60, r: 5}], peleas: [[80, 80, 11]]}));
const p = leePNG(fs.readFileSync(path.join(dir, 'altura.png'))); comprueba(p.ancho === n && p.bits === 16 && Math.abs(p.en(300, 700) / 65535 * 100 - 20 - altura(m(300), m(700))) < .002, 'lee grises de 16 bits sin perder altura');

// Lo mismo que hace aventura/mapas/archivo.js al abrirlo
function abre(b) {
  let u = new Uint8Array(b[0] === 31 ? zlib.gunzipSync(b) : b).slice(); const largo = new DataView(u.buffer).getUint32(4, true), cab = JSON.parse(new TextDecoder().decode(u.subarray(8, 8 + largo))), V = cab.N + 1, de = 8 + largo, d = new Int16Array(u.buffer, de + cab.bloques[0][0], V * V), H = new Float32Array(V * V);
  for (let j = 0, primera = 0; j < V; j++) { let q = j ? primera : 0; for (let i = 0; i < V; i++) { q += d[j * V + i]; if (!i) primera = q; H[j * V + i] = q / 200; } }
  return {marca: String.fromCharCode(...u.subarray(0, 4)), cab, V, H, Z: new Uint8Array(u.buffer, de + cab.bloques[1][0], cab.bloques[1][1])};
}
const r = importa(dir), a = abre(Buffer.from(r.datos || r.bytes || r)); fs.rmSync(dir, {recursive: true});
let peor = 0; for (let j = 0; j < a.V; j++) for (let i = 0; i < a.V; i++) peor = Math.max(peor, Math.abs(a.H[j * a.V + i] - altura((i / a.cab.N - .5) * LADO, (j / a.cab.N - .5) * LADO)));
comprueba(a.marca === 'MAPA' && a.cab.id === 'de-mentira' && a.cab.lugares.length === 1 && a.cab.caminos.length === 1, 'la cabecera trae el nombre, los lugares y los caminos');
comprueba(peor < .08, `las alturas son las mismas (lo peor: ${(peor * 100).toFixed(1)} cm)`);
const zona = (x, z) => a.cab.zonas[a.Z[Math.round((z / LADO + .5) * (a.cab.n - 1)) * a.cab.n + Math.round((x / LADO + .5) * (a.cab.n - 1))]];
comprueba(zona(200, 10) === 'grava' && zona(-50, 50) === 'pasto_alto' && zona(-50, -50) === 'pradera' && a.cab.zonas.length === ZONAS.length, 'cada color acaba en su zona');
const hecho = abre(fs.readFileSync(new URL('../aventura/recursos/mapa-llanura-prueba.bin', import.meta.url))); comprueba(hecho.cab.id === 'llanura-prueba' && hecho.cab.peleas.length > 4 && hecho.H.every(Number.isFinite), 'el mapa de prueba que va con el juego se abre bien');
console.log(fallos ? `\n${fallos} fallos` : '\nTodo bien'); process.exit(fallos ? 1 : 0);
