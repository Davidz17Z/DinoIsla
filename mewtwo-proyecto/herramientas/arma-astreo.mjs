// Viste a Astreo y a su evolución, Astraver, y escribe datos/modelos/<astreo|astraver>-<pc|movil>.glb: una piel con
// esqueleto y un trozo por color.
// La forma viene de Meshy (CC BY 4.0). Antes, herramientas/base-meshy.py (con Blender) la aligera, limpia sus colores y calcula la sombra:
//   python herramientas/base-meshy.py modelo.glb carpeta/astreo.bin 5.6 astreo      (Astraver: 7.05 astraver)
//   node herramientas/arma-astreo.mjs [astreo|astraver] carpeta-con-los-.bin [carpeta de salida]
// Para retocarlos: huesos (articulaciones), v (volumen aproximado de cada hueso, solo decide qué hueso mueve cada zona) y manchas.
// Medidas en unidades de lámina. +X es su izquierda, +Z el frente.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), quien = process.argv[2], bases = process.argv[3], salida = process.argv[4] || path.join(raiz, 'datos/modelos');
const {hypot, abs, min, max, sqrt, exp, cos, sin, PI} = Math;
const cl = (x, a = 0, b = 1) => max(a, min(b, x)), mezcla = (a, b, t) => a + (b - a) * t, suave = x => (x = cl(x), x * x * (3 - 2 * x));
// ---- volúmenes: cada uno devuelve la distancia a su superficie ----
const cota = (f, c, r) => Object.assign(f, {c, r});   // esfera que lo contiene: lo que queda lejos no se calcula
const elipse = (c, r) => cota((x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; const a = hypot(x / r[0], y / r[1], z / r[2]), b = hypot(x / r[0] ** 2, y / r[1] ** 2, z / r[2] ** 2); return b < 1e-9 ? -min(...r) : a * (a - 1) / b; }, c, max(...r));
const cono = (a, ra, b, rb) => { // cápsula con dos radios
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l2 = u[0] ** 2 + u[1] ** 2 + u[2] ** 2;
  return cota((x, y, z) => { x -= a[0]; y -= a[1]; z -= a[2]; const t = cl((x * u[0] + y * u[1] + z * u[2]) / l2); return hypot(x - u[0] * t, y - u[1] * t, z - u[2] * t) - mezcla(ra, rb, t); }, a.map((v, i) => (v + b[i]) / 2), sqrt(l2) / 2 + max(ra, rb));
};
// curva suave por puntos [x,y,z,radio]
function curva(p, n = 14) {
  const q = i => p[cl(i, 0, p.length - 1)], r = [];
  for (let k = 0; k <= n; k++) { const f = k / n * (p.length - 1), i = min(p.length - 2, Math.floor(f)), t = f - i, [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)]; r.push([0, 1, 2, 3].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); }
  for (const e of r) e[3] = max(.004, e[3]); return r;
}
function sobreCurva(c, x, y, z) { // punto más cercano: [distancia al eje − radio, t, x, y, z]
  let m = [1e9, 0, 0, 0, 0];
  for (let i = 1; i < c.length; i++) { const a = c[i - 1], b = c[i], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], t = cl(((x - a[0]) * ux + (y - a[1]) * uy + (z - a[2]) * uz) / (ux * ux + uy * uy + uz * uz)), px = a[0] + ux * t, py = a[1] + uy * t, pz = a[2] + uz * t, d = hypot(x - px, y - py, z - pz) - mezcla(a[3], b[3], t); if (d < m[0]) m = [d, (i - 1 + t) / (c.length - 1), px, py, pz]; }
  return m;
}
const tubo = (p, plano = [1, 1, 1], n) => { const c = curva(p.map(q => [q[0] / plano[0], q[1] / plano[1], q[2] / plano[2], q[3]]), n), f = min(...plano), m = [0, 1, 2].map(j => c.reduce((t, q) => t + q[j] * plano[j], 0) / c.length); return cota((x, y, z) => sobreCurva(c, x / plano[0], y / plano[1], z / plano[2])[0] * f, m, max(...c.map(q => hypot(...[0, 1, 2].map(j => q[j] * plano[j] - m[j])) + q[3] * max(...plano)))); };
const raya = (P, w, x, y, z = 0) => { let m = -1e9; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], u = [0, 1, 2].map(j => (b[j] || 0) - (a[j] || 0)), t = cl(((x - a[0]) * u[0] + (y - a[1]) * u[1] + (z - (a[2] || 0)) * u[2]) / (u[0] ** 2 + u[1] ** 2 + u[2] ** 2)), T = (i - 1 + t) / (P.length - 1); m = max(m, w * (.12 + .88 * sin(PI * cl(T * .96 + .02)) ** .8) - hypot(x - a[0] - u[0] * t, y - a[1] - u[1] * t, z - (a[2] || 0) - u[2] * t)); } return m; };

const AZUL = 0, CREMA = 1, AMARILLO = 2, OJO = 3, TINTA = 4;
const MATERIALES = [['Azul', 0x3c5cb2], ['Crema', 0xfff0d6], ['Amarillo', 0xffc400], ['Ojo', 0x0b1330], ['Boca', 0x111b3e]];
// Ojos: contorno visto de frente (x,y) e iris (centro, giro, medio largo y medio ancho). El juego dibuja el iris y el parpadeo con
// estas medidas (van en el .glb, en extras). base-meshy.py también las lee.
const OJOS = JSON.parse(fs.readFileSync(new URL('./ojos-astreo.json', import.meta.url)));
const LADOS = [[1, 'I'], [-1, 'D']], punto3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function lista() { const v = [], pon = (h, f) => v.push({h, f}); return {v, pon, par: (h, g) => { for (const [s, l] of LADOS) pon(h === 'Cabeza' ? h : h + l, g(s)); }}; }

// ---- Astraver (1,80 m) ----
function astraver() {
  const {v, pon, par} = lista();
  const huesos = [['Cadera', null, [0, 2.98, .14]], ['Torso', 'Cadera', [0, 3.4, .28]], ['Pecho', 'Torso', [0, 3.95, .28]], ['Cuello', 'Pecho', [0, 4.78, .2]], ['Cabeza', 'Cuello', [0, 5.32, .2]], ['Aleta', 'Pecho', [0, 4.6, -.12]]];
  for (const [s, l] of LADOS) huesos.push(['Brazo' + l, 'Pecho', [s * .5, 4.5, .22]], ['Ante' + l, 'Brazo' + l, [s * 1.08, 3.84, .2]], ['Mano' + l, 'Ante' + l, [s * 1.68, 3.22, .2]], ['Muslo' + l, 'Cadera', [s * .46, 2.85, .2]], ['Pant' + l, 'Muslo' + l, [s * .64, 1.75, .14]], ['Pie' + l, 'Pant' + l, [s * .86, .55, -.2]], ['Dedos' + l, 'Pie' + l, [s * .96, .2, .36]], ['Cuerno' + l, 'Cabeza', [s * .48, 6.18, .08]], ['Punta' + l, 'Cuerno' + l, [s * .98, 6.6, -.26]], ['Antena' + l, 'Cabeza', [s * .2, 6.38, .12]]);
  pon('Cadera', elipse([0, 2.95, .15], [.72, .5, .55])); pon('Torso', tubo([[0, 3.2, .25, .4], [0, 3.72, .3, .36]])); pon('Pecho', elipse([0, 4.25, .26], [.52, .6, .5])); pon('Cuello', cono([0, 4.8, .2], .27, [0, 5.25, .22], .25));
  pon('Cabeza', elipse([0, 5.85, .28], [.72, .68, .8])); pon('Aleta', tubo([[0, 4.4, -.25, .3], [0, 4.75, -.6, .22], [0, 4.95, -1.1, .03]], [.4, 1, 1]));
  par('Brazo', s => cono([s * .5, 4.45, .22], .28, [s * 1.0, 3.9, .2], .22)); par('Ante', s => cono([s * 1.12, 3.8, .2], .23, [s * 1.62, 3.3, .2], .28)); par('Ante', s => cono([s * 1.6, 3.6, .15], .2, [s * 1.32, 4.12, .15], .06));
  par('Mano', s => cono([s * 1.76, 3.12, .22], .24, [s * 1.95, 2.8, .3], .24)); par('Mano', s => cono([s * 1.65, 3.05, .35], .15, [s * 1.45, 2.95, .5], .12));
  par('Muslo', s => tubo([[s * .46, 2.85, .2, .46], [s * .56, 2.4, .25, .47], [s * .64, 1.8, .16, .28]])); par('Pant', s => tubo([[s * .65, 1.65, .08, .3], [s * .7, 1.2, -.18, .31], [s * .84, .65, -.2, .25]]));
  par('Pie', s => elipse([s * .9, .3, -.05], [.36, .32, .44])); par('Dedos', s => elipse([s * .97, .22, .48], [.42, .26, .36]));
  par('Cuerno', s => tubo([[s * .42, 6.1, .15, .32], [s * .7, 6.42, -.05, .3], [s * .95, 6.58, -.24, .26]])); par('Punta', s => tubo([[s * 1.02, 6.62, -.3, .24], [s * 1.3, 6.73, -.45, .14], [s * 1.62, 6.63, -.61, .03]]));
  par('Antena', s => tubo([[s * .2, 6.42, .08, .13], [s * .36, 6.65, -.05, .1], [s * .53, 7.04, -.42, .03]]));
  const manchas = [[TINTA, (x, y, z) => z < .5 ? -1 : raya([[-.085, 5.353], [-.04, 5.373], [0, 5.38], [.04, 5.373], [.085, 5.353]], .011, x, y), .05]];
  return {id: 'astraver', huesos, v, manchas, nitidez: .07, suaviza: 26, tris: {pc: 34000, movil: 15000}};
}

// ---- Astreo (0,70 m) ----
function astreo() {
  const {v, pon, par} = lista();
  const huesos = [['Cadera', null, [0, 1.2, -.08]], ['Torso', 'Cadera', [0, 1.55, -.08]], ['Pecho', 'Torso', [0, 2.0, -.08]], ['Cuello', 'Pecho', [0, 2.45, -.08]], ['Cabeza', 'Cuello', [0, 2.72, -.06]], ['Aleta', 'Pecho', [0, 2.25, -.58]]];
  for (const [s, l] of LADOS) huesos.push(['Brazo' + l, 'Pecho', [s * .6, 2.3, .03]], ['Ante' + l, 'Brazo' + l, [s * 1.08, 1.93, .08]], ['Mano' + l, 'Ante' + l, [s * 1.36, 1.6, .15]], ['Muslo' + l, 'Cadera', [s * .52, 1.14, -.06]], ['Pant' + l, 'Muslo' + l, [s * .57, .78, -.02]], ['Pie' + l, 'Pant' + l, [s * .62, .4, -.14]], ['Dedos' + l, 'Pie' + l, [s * .76, .2, .36]], ['Cuerno' + l, 'Cabeza', [s * 1.02, 4.3, .08]], ['Punta' + l, 'Cuerno' + l, [s * 1.14, 4.98, -.12]]);
  pon('Cadera', elipse([0, 1.25, -.1], [1.1, .5, .88])); pon('Torso', elipse([0, 1.72, -.08], [.95, .45, .78])); pon('Pecho', elipse([0, 2.2, -.1], [.62, .42, .55])); pon('Cuello', cono([0, 2.5, -.1], .4, [0, 2.66, -.08], .42));
  pon('Cabeza', elipse([0, 3.72, .06], [1.33, 1.13, 1.25])); par('Cabeza', s => elipse([s * .82, 2.97, .68], [.3, .3, .3])); pon('Aleta', tubo([[0, 2.25, -.66, .3], [0, 2.38, -.95, .2], [0, 2.32, -1.32, .03]], [.5, 1, 1]));
  par('Brazo', s => cono([s * .6, 2.28, .03], .27, [s * 1.0, 2.0, .07], .28)); par('Ante', s => cono([s * 1.12, 1.9, .08], .27, [s * 1.32, 1.66, .14], .28)); par('Mano', s => elipse([s * 1.42, 1.42, .2], [.27, .24, .34]));
  par('Muslo', s => elipse([s * .55, .95, -.06], [.45, .32, .5])); par('Pant', s => cono([s * .57, .7, -.05], .38, [s * .6, .5, -.12], .36)); par('Pie', s => elipse([s * .7, .25, -.05], [.46, .27, .48])); par('Dedos', s => elipse([s * .78, .22, .5], [.48, .25, .3]));
  par('Cuerno', s => tubo([[s * 1.1, 4.1, .2, .4], [s * 1.36, 4.5, 0, .45], [s * 1.18, 4.85, -.05, .5]])); par('Punta', s => tubo([[s * 1.14, 5.05, -.15, .48], [s * .98, 5.32, -.42, .36], [s * .56, 5.56, -.8, .06]]));
  const manchas = [[TINTA, (x, y, z) => z < .6 ? -1 : raya([[-.22, 2.893], [-.12, 2.94], [0, 2.962], [.12, 2.94], [.22, 2.893]], .013, x, y), .05]];
  return {id: 'astreo', huesos, v, manchas, nitidez: .08, suaviza: 26, tris: {pc: 32000, movil: 14000}};
}

// ---- lee la base y recorta los triángulos justo por el borde de cada color ----
function lee(F) {
  const b = fs.readFileSync(path.join(bases, F.id + '.bin')), B = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), [n, t] = new Uint32Array(B, 0, 2); let o = 8; const f = k => { const r = new Float32Array(B, o, n * k), s = []; o += n * k * 4; for (let i = 0; i < n; i++) s.push(k > 1 ? [...r.subarray(i * k, i * k + k)] : r[i]); return s; };
  const V = f(3), N = f(3), C = f(4), S = f(1), suelto = f(1), corte = suelto.some(x => x), I = new Uint32Array(B, o, t * 3); let tri = []; for (let i = 0; i < t; i++) tri.push([I[i * 3], I[i * 3 + 1], I[i * 3 + 2]]);
  // qué hueso mueve cada punto: el volumen más cercano, y luego se reparte por la superficie para que doble suave (sin saltar de un miembro a otro)
  const H = F.huesos.length, idx = Object.fromEntries(F.huesos.map((h, i) => [h[0], i])); let W = new Float32Array(n * H);
  for (let i = 0; i < n; i++) { const dh = new Map(); for (const q of F.v) { if (corte && (suelto[i] ? !/^(Brazo|Ante|Mano)/.test(q.h) : /^(Ante|Mano)/.test(q.h))) continue; const d = q.f(...V[i]); dh.set(q.h, min(dh.get(q.h) ?? 1e9, d)); } const m0 = min(...dh.values()); let s = 0; for (const [h, d] of dh) s += W[i * H + idx[h]] = exp(-(d - m0) / F.nitidez * 3); for (let h = 0; h < H; h++) W[i * H + h] /= s; }
  const E = new Set(); for (const q of tri) for (let k = 0; k < 3; k++) { const a = q[k], c = q[(k + 1) % 3]; E.add(a < c ? a * 1e7 + c : c * 1e7 + a); } const L = [...E].map(k => [Math.floor(k / 1e7), k % 1e7]), g = new Float32Array(n); for (const [a, c] of L) { g[a]++; g[c]++; }
  for (let r = 0; r < F.suaviza; r++) { const X = new Float32Array(n * H); for (const [a, c] of L) for (let h = 0; h < H; h++) { X[a * H + h] += W[c * H + h]; X[c * H + h] += W[a * H + h]; } for (let i = 0; i < n; i++) for (let h = 0; h < H; h++) X[i * H + h] = .4 * W[i * H + h] + .6 * X[i * H + h] / g[i]; W = X; }
  // casillas para buscar el punto de la base más cercano
  const c0 = .06, celda = new Map(), clave = p => p.map(x => Math.floor(x / c0) + 500).reduce((a, x) => a * 1000 + x, 0); V.forEach((p, i) => { const k = clave(p); (celda.get(k) || celda.set(k, []).get(k)).push(i); });
  const cerca = (p, nor, br) => { let m = []; for (let a = -1; a < 2; a++) for (let b2 = -1; b2 < 2; b2++) for (let c = -1; c < 2; c++) for (const i of celda.get(clave([p[0] + a * c0, p[1] + b2 * c0, p[2] + c * c0])) || []) { if (nor && punto3(nor, N[i]) < .2 || corte && br != null && p[1] < 2.05 && suelto[i] > .5 !== br) continue; m.push([hypot(V[i][0] - p[0], V[i][1] - p[1], V[i][2] - p[2]), i]); } m.sort((a, b2) => a[0] - b2[0]); return m.slice(0, 5); };
  const base = {V: V.map(p => [...p]), N, S, W, H, cerca, deBrazo: i => col[i][4] > .5}, X = V, col = C.map((c, i) => [...c, suelto[i]]), medio = (a, b2, u) => { X.push([0, 1, 2].map(k => mezcla(X[a][k], X[b2][k], u))); col.push([0, 1, 2, 3, 4].map(k => mezcla(col[a][k], col[b2][k], u))); return X.length - 1; };
  for (let r = 0; r < 3; r++) { // más fino por donde pasa la raya de la boca
    const M = new Map(), corta = (a, b2) => { const k = a < b2 ? a * 1e7 + b2 : b2 * 1e7 + a; if (!M.has(k)) { const p = X[a], q = X[b2], l = hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), c = p.map((x, i) => (x + q[i]) / 2); M.set(k, F.manchas.some(([, f2]) => l > .007 && abs(f2(...c)) < l * 1.2) ? medio(a, b2, .5) : -1); } return M.get(k); }, Z = [];
    for (const q of tri) { const e = [0, 1, 2].map(i => corta(q[i], q[(i + 1) % 3])), c = e.filter(x => x >= 0).length; if (!c) { Z.push(q); continue; } if (c === 3) { Z.push([q[0], e[0], e[2]], [e[0], q[1], e[1]], [e[2], e[1], q[2]], e); continue; } const i = c === 1 ? e.findIndex(x => x >= 0) : (e.findIndex(x => x < 0) + 1) % 3, a = q[i], b2 = q[(i + 1) % 3], d = q[(i + 2) % 3], x = e[i], y = e[(i + 1) % 3]; if (c === 1) Z.push([a, x, d], [x, b2, d]); else Z.push([x, b2, y], [a, x, y], [a, y, d]); }
    tri = Z;
  }
  let caras = tri.map(q => ({t: q, m: AZUL}));
  for (const [mat, f2] of [[CREMA, i => col[i][1] - .5], [AMARILLO, i => col[i][2] - .5], [OJO, i => col[i][3] - .5], ...F.manchas.map(([m, f3]) => [m, i => f3(...X[i])])]) {
    const val = new Map(), g2 = i => { if (!val.has(i)) { let x = f2(i); if (abs(x) < 1e-5) x = 1e-5; val.set(i, x); } return val.get(i); }, cortes = new Map(), Z = [];
    const punto = (a, b2) => { const k = a < b2 ? a * 1e7 + b2 : b2 * 1e7 + a; if (!cortes.has(k)) { if (a > b2) [a, b2] = [b2, a]; const i = medio(a, b2, cl(g2(a) / (g2(a) - g2(b2)), .03, .97)); val.set(i, 0); cortes.set(k, i); } return cortes.get(k); };
    for (const q of caras) { const s = q.t.map(i => g2(i) > 0), p = s.filter(Boolean).length; if (!p) { Z.push(q); continue; } if (p === 3) { Z.push({t: q.t, m: mat}); continue; } const solo = p === 1 ? s.indexOf(true) : s.indexOf(false), a = q.t[solo], b2 = q.t[(solo + 1) % 3], d = q.t[(solo + 2) % 3], x = punto(a, b2), y = punto(a, d), m1 = p === 1 ? mat : q.m, m2 = p === 1 ? q.m : mat; Z.push({t: [a, x, y], m: m1}, {t: [x, b2, d], m: m2}, {t: [x, d, y], m: m2}); }
    caras = Z;
  }
  // los bordes de color, como una línea suave y no a dientes de sierra
  const lados = new Map(); for (const {t: q, m} of caras) for (let k = 0; k < 3; k++) { const a = q[k], c = q[(k + 1) % 3], i = a < c ? a * 1e7 + c : c * 1e7 + a; lados.has(i) ? lados.get(i).push(m) : lados.set(i, [m]); }
  const orilla = new Map(); for (const [i, m] of lados) if (m.length === 2 && m[0] !== m[1]) { const a = Math.floor(i / 1e7), c = i % 1e7; for (const [p, q] of [[a, c], [c, a]]) (orilla.get(p) || orilla.set(p, []).get(p)).push(q); }
  for (let r = 0; r < 14; r++) { const nuevo = []; for (const [i, v] of orilla) if (v.length === 2) nuevo.push([i, X[i].map((x, k) => x * .4 + (X[v[0]][k] + X[v[1]][k]) * .3)]); for (const [i, p] of nuevo) X[i] = p; }
  return {V: X, caras, base};
}
// Reduce triángulos por donde menos se nota (error cuadrático), sin mover los bordes de color.
function reduce({V, caras, grad}, meta) {
  let T = caras.map(c => ({t: [...c.t], m: c.m, n: null})); const pos = V, vt = new Map(), Q = new Map();
  T.forEach((f, i) => f.t.forEach(v => { if (!vt.has(v)) vt.set(v, new Set()); vt.get(v).add(i); }));
  const normal = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; };
  const suma = (v, n, d, w) => { let q = Q.get(v); if (!q) Q.set(v, q = new Float64Array(10)); const [a, b, c] = n; [a * a, a * b, a * c, a * d, b * b, b * c, b * d, c * c, c * d, d * d].forEach((x, i) => { q[i] += x * w; }); };
  const err = (q, [x, y, z]) => q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9];
  const clave = (a, b) => a < b ? a * 1e7 + b : b * 1e7 + a, lados = new Map(), orilla = new Map();
  for (const f of T) { const n = normal(...f.t.map(i => pos[i])), l = hypot(...n) || 1e-12, u = n.map(x => x / l), d = -punto3(u, pos[f.t[0]]); f.n = u; f.t.forEach((v, q) => { suma(v, u, d, l); const k = clave(v, f.t[(q + 1) % 3]); (lados.get(k) || lados.set(k, []).get(k)).push([v, f.t[(q + 1) % 3], f.m, u]); }); }
  for (const L of lados.values()) if (L.length < 2 || L[0][2] !== L[1][2]) { const [a, b, , u] = L[0], e = pos[b].map((x, i) => x - pos[a][i]), l = hypot(...e), n = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]].map(x => x / (l || 1)), d = -punto3(n, pos[a]); for (const v of [a, b]) { suma(v, n, d, l * l * 40); orilla.set(v, (orilla.get(v) || 0) + 1); } }
  const borde = new Set([...lados].filter(([, L]) => L.length < 2 || L[0][2] !== L[1][2]).map(([k]) => k));
  const ver = new Map(), H = [], mete = e => { let i = H.push(e) - 1; while (i) { const p = i - 1 >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } }, saca = () => { const r = H[0], u = H.pop(); if (H.length) { H[0] = u; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < H.length && H[c][0] < H[m][0]) m = c; if (m === i) break; [H[m], H[i]] = [H[i], H[m]]; i = m; } } return r; };
  const prueba = (a, b) => {
    const oa = orilla.get(a) || 0, ob = orilla.get(b) || 0, q = Q.get(a).map((x, i) => x + Q.get(b)[i]), A = pos[a], B = pos[b], l2 = hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]) ** 2; let op;
    if (oa && ob) { if (!borde.has(clave(a, b)) || oa > 2 && ob > 2) return; op = oa > 2 ? [A] : ob > 2 ? [B] : [A, B, A.map((x, i) => (x + B[i]) / 2)]; } else op = oa ? [A] : ob ? [B] : [A, B, A.map((x, i) => (x + B[i]) / 2)];
    let m = null; for (const p of op) { const e = err(q, p) + l2 * l2 * 2e-3; if (!m || e < m[0]) m = [e, p]; } mete([m[0], a, b, m[1], (ver.get(a) || 0) + (ver.get(b) || 0) * 1e5]);
  };
  for (const [a, b] of [...lados.values()].map(L => L[0])) prueba(a, b);
  let n = T.length;
  while (n > meta && H.length) {
    const [, a, b, p, vv] = saca(); if (!vt.has(a) || !vt.has(b) || vv !== (ver.get(a) || 0) + (ver.get(b) || 0) * 1e5) continue;
    const comunes = [...vt.get(a)].filter(i => vt.get(b).has(i)); if (comunes.length !== 2) continue;
    const va = new Set([...vt.get(a)].flatMap(i => T[i].t)), vb = new Set([...vt.get(b)].flatMap(i => T[i].t)); if ([...va].filter(x => vb.has(x)).length !== 4) continue;
    let mal = false; for (const [v, o] of [[a, b], [b, a]]) for (const i of vt.get(v)) { const f = T[i]; if (f.t.includes(o)) continue; const m = normal(...f.t.map(x => x === v ? p : pos[x])), l = hypot(...m); if (l < 1e-9 || punto3(m, f.n) / l < .35) { mal = true; break; } } if (mal) continue;
    for (const i of comunes) { for (const v of T[i].t) vt.get(v).delete(i); T[i].t = null; n--; }
    for (const i of vt.get(b)) { T[i].t = T[i].t.map(v => v === b ? a : v); vt.get(a).add(i); }
    vt.delete(b); pos[a] = [...p]; Q.set(a, Q.get(a).map((x, i) => x + Q.get(b)[i])); ver.set(a, (ver.get(a) || 0) + 1);
    for (const i of vt.get(a)) { const m = normal(...T[i].t.map(x => pos[x])), l = hypot(...m) || 1; T[i].n = m.map(x => x / l); }
    if (orilla.has(b)) { for (const x of vb) if (x !== b && borde.delete(clave(b, x)) && x !== a) borde.add(clave(a, x)); orilla.set(a, max(orilla.get(a) || 0, orilla.get(b))); }
    const ve = new Set([...vt.get(a)].flatMap(i => T[i].t)); ve.delete(a); for (const x of ve) prueba(a, x);
  }
  return T.filter(f => f.t).map(f => ({t: f.t, m: f.m}));
}
function viste(F, base, V, caras) {
  const nor = new Map(); for (const {t} of caras) { const [a, b, c] = t.map(i => V[i]), u = b.map((x, i) => x - a[i]), w = c.map((x, i) => x - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const i of t) { const s = nor.get(i) || nor.set(i, [0, 0, 0]).get(i); for (let k = 0; k < 3; k++) s[k] += n[k]; } }
  const Nn = [], S = [], J = [], W = [], nombres = F.huesos.map(h => h[0]);
  for (const [i, n0] of nor) {
    const p = V[i], l0 = hypot(...n0) || 1, br = base.deBrazo(i), cr = base.cerca(p, n0.map(x => x / l0), br), v = cr.length ? cr : base.cerca(p, null, br), g = [0, 0, 0], w = new Float32Array(base.H); let s = 0, t = 0;
    for (const [d, j] of v) { const q = 1 / (d + .004); t += q; s += q * base.S[j]; for (let k = 0; k < 3; k++) g[k] += q * base.N[j][k]; for (let h = 0; h < base.H; h++) w[h] += q * base.W[j * base.H + h]; }
    const lg = hypot(...g) || 1; Nn[i] = g.map(x => x / lg); S[i] = 1 - .55 * suave(s / t * 1.1);
    const l = [...w].map((x, h) => [nombres[h], x / t, h]).sort((a, b) => b[1] - a[1]).slice(0, 4).filter(e => e[1] > .02), suma = l.reduce((a, e) => a + e[1], 0);
    J[i] = [0, 1, 2, 3].map(q => l[q] ? l[q][2] : 0); W[i] = [0, 1, 2, 3].map(q => l[q] ? l[q][1] / suma : 0);
  }
  return {V, Nn, S, J, W, caras};
}

// ---- .glb: un trozo por material ----
function glb(F, piel) {
  const g = {asset: {version: '2.0', generator: 'arma-astreo', copyright: 'Forma hecha con Meshy (CC BY 4.0)'}, scene: 0, scenes: [{nodes: [0, F.huesos.length]}], nodes: [], meshes: [], skins: [], materials: MATERIALES.map(([name, c]) => ({name, pbrMetallicRoughness: {baseColorFactor: [c >> 16, c >> 8 & 255, c & 255].map(v => { v /= 255; return +(v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).toFixed(5); }).concat(1), metallicFactor: 0, roughnessFactor: .8}})), accessors: [], bufferViews: [], buffers: [], extras: {ojo: OJOS[F.id], alto: F.alto}};
  const partes = []; let off = 0;
  const mete = (arr, type, comp, extra = {}) => { const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), pad = (4 - b.length % 4) % 4; g.bufferViews.push({buffer: 0, byteOffset: off, byteLength: b.length}); partes.push(b, Buffer.alloc(pad)); off += b.length + pad; const n = {SCALAR: 1, VEC3: 3, VEC4: 4, MAT4: 16}[type]; g.accessors.push({bufferView: g.bufferViews.length - 1, componentType: comp, count: arr.length / n, type, ...extra}); return g.accessors.length - 1; };
  const lim = a => ({min: [0, 1, 2].map(q => a.reduce((m, v, i) => i % 3 === q ? min(m, v) : m, 1e9)), max: [0, 1, 2].map(q => a.reduce((m, v, i) => i % 3 === q ? max(m, v) : m, -1e9))});
  F.huesos.forEach(([name, padre, p]) => { const q = F.huesos.find(h => h[0] === padre)?.[2] || [0, 0, 0], h = F.huesos.map((x, j) => x[1] === name ? j : -1).filter(j => j >= 0); g.nodes.push({name, translation: p.map((x, k) => +(x - q[k]).toFixed(5)), ...(h.length ? {children: h} : {})}); });
  g.nodes.push({name: 'Piel', mesh: 0, skin: 0});
  for (const [name, M] of [['Piel', piel]]) {
    const primitives = [];
    MATERIALES.forEach((_, m) => {
      const cs = M.caras.filter(c => c.m === m), nuevo = new Map(), ix = []; for (const c of cs) for (const i of c.t) { if (!nuevo.has(i)) nuevo.set(i, nuevo.size); ix.push(nuevo.get(i)); }
      const L = [...nuevo.keys()], F32 = f => new Float32Array(L.flatMap(f)); if (!L.length) return; const P = F32(i => M.V[i]);
      const attributes = {POSITION: mete(P, 'VEC3', 5126, lim(P)), NORMAL: mete(F32(i => M.Nn[i]), 'VEC3', 5126), COLOR_0: mete(F32(i => { const s = m >= OJO ? 1 : M.S[i]; return [s, s, s]; }), 'VEC3', 5126), JOINTS_0: mete(new Uint16Array(L.flatMap(i => M.J[i])), 'VEC4', 5123), WEIGHTS_0: mete(F32(i => M.W[i]), 'VEC4', 5126)};
      primitives.push({attributes, indices: mete(new Uint32Array(ix), 'SCALAR', 5125), material: m});
    });
    g.meshes.push({name, primitives});
  }
  const inv = new Float32Array(F.huesos.flatMap(([, , p]) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -p[0], -p[1], -p[2], 1]));
  g.skins.push({joints: F.huesos.map((_, i) => i), skeleton: 0, inverseBindMatrices: mete(inv, 'MAT4', 5126)}); g.buffers.push({byteLength: off});
  let j = Buffer.from(JSON.stringify(g)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]); const b = Buffer.concat(partes), cab = Buffer.alloc(20), cb = Buffer.alloc(8);
  cab.write('glTF', 0); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(28 + j.length + b.length, 8); cab.writeUInt32LE(j.length, 12); cab.writeUInt32LE(0x4E4F534A, 16); cb.writeUInt32LE(b.length, 0); cb.writeUInt32LE(0x004E4942, 4);
  return Buffer.concat([cab, j, cb, b]);
}
for (const hace of [astreo, astraver]) {
  if (quien && quien !== 'todos' && hace.name !== quien) continue;
  const F = hace(), t = Date.now(), M = lee(F); F.alto = M.V.reduce((m, p) => max(m, p[1]), 0);
  const o = OJOS[F.id]; o.z = +M.base.V.reduce((m, p) => hypot(p[0] - o.iris[0], p[1] - o.iris[1]) < .08 ? max(m, p[2]) : m, 0).toFixed(3);
  let caras = M.caras;
  for (const plat of ['pc', 'movil']) { // la de móvil sale de la de PC
    caras = reduce({V: M.V, caras}, F.tris[plat]); const b = glb(F, viste(F, M.base, M.V.map(p => [...p]), caras)); fs.writeFileSync(path.join(salida, `${F.id}-${plat}.glb`), b);
    console.log(`${F.id}-${plat}.glb: de ${M.caras.length} a ${caras.length} triángulos, ${(b.length / 1024).toFixed(0)} KB, ${((Date.now() - t) / 1000).toFixed(1)} s`);
  }
}
