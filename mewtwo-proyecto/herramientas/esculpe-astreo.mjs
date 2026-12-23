// Esculpe a Astreo y a su evolución, Astraver, y escribe datos/modelos/<astreo|astraver>-<pc|movil>.glb: una piel continua con
// esqueleto y, aparte, la malla ligera del pelaje (con el largo y la dirección del pelo en cada punto, atributo _PEINE).
// El cuerpo se describe con volúmenes que se funden entre sí; las medidas salen de las láminas (1 unidad = 100 píxeles de la lámina).
// Uso: node herramientas/esculpe-astreo.mjs [astreo|astraver] [carpeta de salida] [--boceto: rápido, sin afinar]
// Para retocarlos: cambia los volúmenes (pon/par), las manchas o el pelo de cada uno y vuelve a ejecutarlo. +X es su izquierda, +Z el frente.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), quien = process.argv[2], boceto = process.argv.includes('--boceto'), salida = process.argv[3] || path.join(raiz, 'datos/modelos');
const {hypot, abs, min, max, sqrt, exp, cos, sin, PI} = Math;
const cl = (x, a = 0, b = 1) => max(a, min(b, x)), mezcla = (a, b, t) => a + (b - a) * t, suave = x => (x = cl(x), x * x * (3 - 2 * x));
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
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
const interpola = (t, y) => { for (let i = 1; i < t.length; i++) if (y >= t[i][0]) return mezcla(t[i][1], t[i - 1][1], suave((y - t[i][0]) / (t[i - 1][0] - t[i][0]))); return t.at(-1)[1]; };   // tabla [[y, valor]…] de arriba abajo
const lente = (x, y, a, b) => { const R = (a * a + b * b) / (2 * b); return R - hypot(x, abs(y) + R - b); };   // almendra de medio largo a y medio alto b
const poligono = (P, x, y) => { let d = 1e9, dentro = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, ay] = P[i], [bx, by] = P[j], ux = bx - ax, uy = by - ay, t = cl(((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy)); d = min(d, hypot(x - ax - ux * t, y - ay - uy * t)); if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) dentro = !dentro; } return dentro ? d : -d; };
// Franja a lo largo de un cuerno: coseno entre el punto (visto desde el eje) y la dirección c, puesta de través.
function franja(c, dir, x, y, z) {
  let m = [1e9]; for (let i = 1; i < c.length; i++) { const a = c[i - 1], b = c[i], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = cl(((x - a[0]) * u[0] + (y - a[1]) * u[1] + (z - a[2]) * u[2]) / punto3(u, u)), q = [x - a[0] - u[0] * t, y - a[1] - u[1] * t, z - a[2] - u[2] * t], d = hypot(...q); if (d < m[0]) m = [d, q, u, (i - 1 + t) / (c.length - 1)]; }
  const [d, q, u, t] = m, w = dir(t), k = punto3(w, u) / punto3(u, u), e = w.map((v, i) => v - u[i] * k); return punto3(q, e) / (d || 1) / (hypot(...e) || 1);
}
const raya = (P, w, x, y, z = 0) => { let m = -1e9; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], u = [0, 1, 2].map(j => (b[j] || 0) - (a[j] || 0)), t = cl(((x - a[0]) * u[0] + (y - a[1]) * u[1] + (z - (a[2] || 0)) * u[2]) / (u[0] ** 2 + u[1] ** 2 + u[2] ** 2)), T = (i - 1 + t) / (P.length - 1); m = max(m, w * (.12 + .88 * sin(PI * cl(T * .96 + .02)) ** .8) - hypot(x - a[0] - u[0] * t, y - a[1] - u[1] * t, z - (a[2] || 0) - u[2] * t)); } return m; };

const AZUL = 0, CREMA = 1, AMARILLO = 2, OJO = 3, TINTA = 4;
const MATERIALES = [['Azul', 0x3c5cb2], ['Crema', 0xfff0d6], ['Amarillo', 0xffc400], ['Ojo', 0x0b1330], ['Boca', 0x111b3e]];
// Ojos: contorno visto de frente (x,y) e iris (centro, giro, medio largo y medio ancho). El juego dibuja el iris y el parpadeo con
// estas medidas (van en el .glb, en extras).
const OJOS = {
  astraver: {contorno: [[.535, 5.985], [.42, 5.925], [.3, 5.84], [.2, 5.735], [.1, 5.58], [.2, 5.585], [.3, 5.605], [.39, 5.655], [.46, 5.745], [.51, 5.86]], x: .32, y: 5.775, g: .75, iris: [.31, 5.74, .82, .145, .098]},
  astreo: {contorno: [[.95, 4.1], [.82, 4.12], [.65, 4.06], [.47, 3.92], [.32, 3.72], [.24, 3.53], [.255, 3.44], [.34, 3.385], [.5, 3.375], [.68, 3.43], [.85, 3.57], [.97, 3.74], [1.04, 3.92], [1.02, 4.05]], x: .64, y: 3.76, g: .74, iris: [.55, 3.705, 1.16, .285, .2]},
};
// el ojo de Astreo es redondeado: se liman las esquinas de su contorno
for (let r = 0; r < 2; r++) OJOS.astreo.contorno = OJOS.astreo.contorno.flatMap((p, i, C) => { const q = C[(i + 1) % C.length]; return [[.75, .25], [.25, .75]].map(([a, b]) => p.map((x, j) => +(x * a + q[j] * b).toFixed(4))); });
const LADOS = [[1, 'I'], [-1, 'D']], punto3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function lista() { const v = [], pon = (h, f, k = .16) => v.push({h, f, k}); return {v, pon, par: (h, g, k) => { for (const [s, l] of LADOS) pon(h === 'Cabeza' ? h : h + l, g(s), k); }}; }

// ---- Astraver (1,80 m) ----
function astraver() {
  const {v, pon, par} = lista();
  const cuerno = s => [[s * .42, 6.18, -.3, .28], [s * .6, 6.26, -.78, .28], [s * .8, 6.49, -1.03, .275], [s * 1.0, 6.74, -.86, .225], [s * 1.2, 6.85, -.46, .165], [s * 1.44, 6.83, .02, .095], [s * 1.69, 6.69, .52, .02]];
  const huesos = [['Cadera', null, [0, 3.0, -.05]], ['Torso', 'Cadera', [0, 3.42, 0]], ['Pecho', 'Torso', [0, 3.95, .03]], ['Cuello', 'Pecho', [0, 4.82, 0]], ['Cabeza', 'Cuello', [0, 5.32, .0]], ['Aleta', 'Pecho', [0, 4.5, -.4]]];
  for (const [s, l] of LADOS) huesos.push(['Brazo' + l, 'Pecho', [s * .52, 4.52, -.02]], ['Ante' + l, 'Brazo' + l, [s * 1.15, 3.87, -.2]], ['Mano' + l, 'Ante' + l, [s * 1.75, 3.2, -.13]], ['Muslo' + l, 'Cadera', [s * .42, 2.85, -.04]], ['Pant' + l, 'Muslo' + l, [s * .68, 1.7, .02]], ['Pie' + l, 'Pant' + l, [s * .87, .55, -.27]], ['Dedos' + l, 'Pie' + l, [s * 1.06, .2, .32]], ['Cuerno' + l, 'Cabeza', [s * .5, 6.12, -.25]], ['Punta' + l, 'Cuerno' + l, [s * .9, 6.55, -1.0]], ['Antena' + l, 'Cabeza', [s * .24, 6.42, -.3]]);
  pon('Cadera', elipse([0, 2.95, -.08], [.68, .55, .56])); pon('Torso', tubo([[0, 3.1, .02, .46], [0, 3.5, .04, .39], [0, 3.8, .08, .39]], [1, 1, 1.33]), .25);
  pon('Pecho', elipse([0, 4.2, .1], [.53, .56, .6]), .25); pon('Pecho', elipse([0, 4.58, -.02], [.56, .32, .36]), .25); pon('Cuello', cono([0, 4.65, .02], .3, [0, 5.35, .03], .245), .22);
  pon('Cabeza', elipse([0, 5.89, -.12], [.71, .63, .56]), .1); pon('Cabeza', elipse([0, 5.55, .36], [.42, .42, .56]), .3); pon('Cabeza', elipse([0, 5.9, .2], [.5, .32, .54]), .2);
  pon('Aleta', tubo([[0, 4.5, -.22, .43], [0, 4.76, -.6, .24], [0, 4.86, -.9, .125], [0, 4.82, -1.18, .03]], [.34, 1, 1]), .08);
  par('Brazo', s => cono([s * .5, 4.48, -.02], .285, [s * 1.09, 3.78, -.24], .205), .12);
  par('Ante', s => tubo([[s * 1.08, 3.74, -.24, .215], [s * 1.4, 3.53, -.27, .36], [s * 1.73, 3.19, -.16, .25]]), .06);
  par('Ante', s => tubo([[s * 1.72, 3.46, -.2, .19], [s * 1.63, 3.78, -.22, .19], [s * 1.45, 4.02, -.24, .12], [s * 1.18, 4.24, -.26, .022]], [1, 1, .62]), .1);
  par('Mano', s => elipse([s * 1.82, 3.04, -.1], [.27, .25, .21]), .08);
  par('Mano', s => cono([s * 1.98, 2.96, -.2], .12, [s * 2.11, 2.78, -.24], .115), .06); par('Mano', s => cono([s * 1.89, 2.87, -.12], .13, [s * 1.97, 2.67, -.13], .12), .06); par('Mano', s => cono([s * 1.76, 2.87, -.02], .125, [s * 1.8, 2.68, .02], .115), .06); par('Mano', s => cono([s * 1.66, 3.04, 0], .12, [s * 1.45, 2.94, .1], .11), .08);
  par('Muslo', s => tubo([[s * .36, 2.95, -.02, .42], [s * .53, 2.4, .05, .48], [s * .64, 1.98, .05, .335], [s * .67, 1.7, 0, .23]], [1, 1, 1.18]), .16); par('Pant', s => tubo([[s * .67, 1.7, -.01, .28], [s * .77, 1.24, -.28, .335], [s * .87, .62, -.27, .255]], [.93, 1, 1]), .07);
  par('Pie', s => elipse([s * .89, .36, -.26], [.31, .38, .33]), .16); par('Pie', s => elipse([s * 1.01, .26, .15], [.43, .28, .47]), .14);
  for (const o of [-.33, 0, .33]) par('Dedos', s => elipse([s * (1.03 + o * .9), .23, .4 - abs(o) * .4], [.18, .245 - abs(o) * .1, .32]), .06);
  par('Cuerno', s => tubo(cuerno(s).slice(0, 4), [1, 1, 1], 12), .14); par('Punta', s => tubo(cuerno(s).slice(2), [1, 1, 1], 14), .04);
  par('Antena', s => tubo([[s * .17, 6.42, -.3, .15], [s * .2, 6.6, -.18, .125], [s * .33, 6.76, .1, .095], [s * .47, 6.88, .4, .06], [s * .55, 7.04, .74, .022]]), .06);
  const FRENTE = [[.1, 5.86], [.2, 5.98], [.4, 6.17], [.55, 6.33], [.7, 6.55], [.82, 6.73], [.97, 6.85], [1.2, 6.89], [1.45, 6.83], [1.75, 6.66], [1.9, 5], [.1, 5]], cuernoI = tubo(cuerno(1), [1, 1, 1], 24), eje = curva(cuerno(1), 60);
  const LINEA = [[0, 5.72], [.1, 5.86], [.2, 5.98], [.4, 6.14], [.55, 6.27], [.9, 6.4]];
  const manchas = [
    [CREMA, (x, y, z) => min(interpola([[5.4, .17], [4.95, .2], [4.5, .33], [4.2, .37], [3.8, .31], [3.5, .25], [3.1, .3], [2.75, .22], [2.24, 0]], y) - (y < 2.24 ? 1 : 0) - abs(x), (z - .02) * 2, 5.5 - y)],
    [CREMA, (x, y, z, n) => { const a = abs(x), t = (T, q) => { for (let i = 1; i < T.length; i++) if (q <= T[i][0]) return mezcla(T[i - 1][1], T[i][1], cl((q - T[i - 1][0]) / (T[i][0] - T[i - 1][0]))); return T.at(-1)[1]; }; return min(mezcla(min(6.14, t(LINEA, a)), t(LINEA, a), suave((n()[2] + .05) / .4)) - y, max(min(z - t([[5.2, .42], [5.3, .3], [5.4, .17], [5.55, .07], [5.7, .01], [5.95, .03]], y), (y - 5.2) * 1.5), min(y - 5.95 + .08 * suave(-z / .4), z + .75, a - .45 + max(0, z) * 3))); }, .16],
    [CREMA, (x, y, z, n) => { const a = abs(x), d = cuernoI(a, y, z); if (d > .4 || y < 5.6) return -.2; const l = .2 * (franja(eje, t => t < .5 ? [.12, -.8, -.55] : [.12, -.6, -.8], a, y, z) - .6); return min(mezcla(l, cl(poligono(FRENTE, a, y), -.2, .2), suave((n()[2] + .1) / .45)), .3 - d, a - .3 + max(0, z), y - 5.95 + .08 * suave(-z / .4) + max(0, .1 - d) * 3); }, .1],
    [CREMA, (x, y, z) => { const a = abs(x); return (3.17 - y - .3 * (a - 1.72) ** 2) - (y < 2.2 || a < 1.2 ? 9 : 0); }],
    [CREMA, (x, y, z) => min(z + .06 + .25 * (.3 - y), .5 - y + .1 * z) - (abs(x) < .3 ? 1 : 0)],
    [AMARILLO, (x, y, z) => z < .1 ? -1 : .1 * (1 - abs(x) / .1 - abs(y - 4.3) / .34), .04],
    [AMARILLO, (x, y, z) => raya([[1.93, 3.28], [1.9, 3.55], [1.72, 3.87], [1.42, 4.15]], .082, abs(x), y, (z + .2) * .42), .05],
    [AMARILLO, (x, y, z) => z < .05 ? -1 : poligono([[.56, 5.74], [.485, 5.635], [.4, 5.55], [.345, 5.488], [.43, 5.5], [.505, 5.57], [.55, 5.66]], abs(x), y), .04],
    [OJO, (x, y, z) => z < .1 ? -1 : poligono(OJOS.astraver.contorno, abs(x), y), .05],
    [TINTA, (x, y, z) => z < .3 ? -1 : raya([[-.085, 5.385], [0, 5.402], [.085, 5.385]], .014, x, y), .02],
  ];
  // largo del pelo (en unidades de lámina): más en el pecho, la nuca y los codos; casi nada en cara, manos, pies y puntas
  const largo = (x, y, z, h) => {
    const a = abs(x);
    if (h === 'Cabeza') return z > .5 && hypot(a * .8, (y - 5.395) * 1.6) < .1 ? .004 : z > .15 && y < 6.15 ? .028 + .05 * suave((.35 - z) / .3) : .075;
    return {Cuerno: .06, Punta: .04 * suave((1.72 - a) / .5) + .012, Antena: .022, Aleta: .04 + .03 * suave((z + 1.15) / .4), Mano: .034, Dedos: .032, Pie: y < .15 ? .03 : .055, Cuello: .1, Pecho: .095 + (a < .35 && z > 0 ? .03 : 0), Ante: a < 1.45 && y > 3.95 ? .06 : .07}[h.replace(/[ID]$/, '')] ?? .08;
  };
  return {id: 'astraver', huesos, v, manchas, largo, nitidez: .075, caja: [[-2.35, 0, -1.55], [2.35, 7.3, 1.15]], suelo: 0, tris: {pc: [15000, 7000], movil: [7500, 3200]}, celda: .052};
}

// ---- Astreo (0,70 m) ----
function astreo() {
  const {v, pon, par} = lista();
  const cuerno = s => [[s * .86, 4.18, -.15, .42], [s * 1.24, 4.55, -.35, .46], [s * 1.17, 4.98, -.65, .455], [s * 1.02, 5.25, -.98, .32], [s * .78, 5.41, -1.28, .19], [s * .43, 5.5, -1.64, .025]];
  const huesos = [['Cadera', null, [0, 1.2, 0]], ['Torso', 'Cadera', [0, 1.55, 0]], ['Pecho', 'Torso', [0, 2.0, 0]], ['Cuello', 'Pecho', [0, 2.5, 0]], ['Cabeza', 'Cuello', [0, 2.8, 0]], ['Aleta', 'Pecho', [0, 2.3, -.5]]];
  for (const [s, l] of LADOS) huesos.push(['Brazo' + l, 'Pecho', [s * .55, 2.42, 0]], ['Ante' + l, 'Brazo' + l, [s * 1.06, 2.06, 0]], ['Mano' + l, 'Ante' + l, [s * 1.34, 1.76, .04]], ['Muslo' + l, 'Cadera', [s * .52, 1.16, 0]], ['Pant' + l, 'Muslo' + l, [s * .61, .78, .05]], ['Pie' + l, 'Pant' + l, [s * .66, .38, -.08]], ['Dedos' + l, 'Pie' + l, [s * .76, .2, .42]], ['Cuerno' + l, 'Cabeza', [s * .88, 4.45, 0]], ['Punta' + l, 'Cuerno' + l, [s * 1.34, 5.1, -.62]]);
  pon('Cadera', elipse([0, 1.36, -.05], [1.17, .54, .89])); pon('Torso', elipse([0, 1.76, .03], [.88, .7, .7]), .3); pon('Pecho', elipse([0, 2.28, 0], [.62, .5, .52]), .3);
  pon('Cuello', cono([0, 2.45, 0], .46, [0, 2.95, 0], .44), .15);
  pon('Cabeza', elipse([0, 3.88, -.12], [1.32, 1.14, 1.12]), .06); pon('Cabeza', elipse([0, 3.36, .2], [1.12, .64, .72]), .35); pon('Cabeza', elipse([0, 3.55, .4], [.74, .74, .8]), .3); pon('Cabeza', elipse([0, 3.22, .98], [.26, .2, .27]), .3);
  const bola = s => elipse([s * .885, 3.08, .56], [.29, .285, .3]); par('Cabeza', bola, .012);
  pon('Aleta', tubo([[0, 2.2, -.36, .3], [0, 2.4, -.66, .25], [0, 2.47, -.88, .15], [0, 2.38, -1.1, .035]], [.5, 1, 1]), .07);
  par('Brazo', s => cono([s * .52, 2.38, 0], .28, [s * 1.06, 2.06, 0], .25), .1); par('Ante', s => cono([s * 1.06, 2.06, 0], .25, [s * 1.34, 1.76, .04], .27), .05);
  par('Mano', s => elipse([s * 1.42, 1.7, .06], [.28, .28, .25]), .06);
  par('Mano', s => cono([s * 1.52, 1.6, -.05], .125, [s * 1.59, 1.47, -.06], .115), .05); par('Mano', s => cono([s * 1.41, 1.57, .1], .135, [s * 1.44, 1.42, .12], .12), .05); par('Mano', s => cono([s * 1.26, 1.64, .2], .12, [s * 1.23, 1.5, .24], .11), .05);
  par('Muslo', s => tubo([[s * .54, 1.25, 0, .52], [s * .63, .95, -.05, .47], [s * .66, .7, -.08, .36]]), .05); par('Pant', s => cono([s * .65, .72, -.02], .35, [s * .67, .4, -.08], .32), .06);
  par('Pie', s => elipse([s * .74, .28, .1], [.49, .32, .56]), .1);
  for (const o of [-.33, 0, .33]) par('Dedos', s => elipse([s * (.77 + o), .23, .55 - abs(o) * .4], [.205, .26, .32]), .04);
  par('Cuerno', s => tubo(cuerno(s).slice(0, 4), [1, 1, 1], 12), .14); par('Punta', s => tubo(cuerno(s).slice(2), [1, 1, 1], 12), .04);
  const cuernoI = tubo(cuerno(1), [1, 1, 1], 24), eje = curva(cuerno(1), 60), babero = [[-.32, 2.9], [-.36, 2.6], [-.55, 2.06], [-.31, 2.2], [0, 1.46], [.31, 2.2], [.55, 2.06], [.36, 2.6], [.32, 2.9]];
  const FRENTE = [[1.05, 4.24], [1.15, 4.6], [1.2, 4.85], [1.2, 5.1], [1.13, 5.32], [.95, 5.5], [.6, 5.62], [.6, 6], [2, 6], [2, 3.6], [1.0, 3.6]];
  const brazo = v.filter(q => q.h === 'AnteI' || q.h === 'ManoI' || q.h === 'BrazoI').map(q => q.f), unaBola = bola(1), arma = (x, y, z) => min(...brazo.map(f => f(x, y, z)));
  const manchas = [
    [CREMA, (x, y, z) => z < .05 ? -.2 : min(poligono(babero, x, y), 2.78 - y), .07],
    [CREMA, (x, y, z) => { const a = abs(x), t = (T, q) => { for (let i = 1; i < T.length; i++) if (q <= T[i][0]) return mezcla(T[i - 1][1], T[i][1], cl((q - T[i - 1][0]) / (T[i][0] - T[i - 1][0]))); return T.at(-1)[1]; }; return min(t([[0, 3.8], [.1, 3.94], [.2, 4.08], [.3, 4.2], [.4, 4.29], [.5, 4.36], [.62, 4.41], [.75, 4.425], [.9, 4.4], [1.07, 4.29], [1.4, 4.15]], a) - y, z - t([[2.7, .4], [2.85, .15], [3.0, -.1], [3.2, -.3], [3.4, -.42], [3.6, -.47], [3.8, -.45], [4.2, -.4]], y), (y - 2.68) * 1.5); }, .16],
    [CREMA, (x, y, z, n) => { const a = abs(x), d = cuernoI(a, y, z); if (d > .3 || y < 3.6) return -.4; const l = .35 * (franja(eje, () => [.9, -.25, -.3], a, y, z) - .74 - .17 * suave(-n()[2] / .5)); return min(mezcla(l, cl(poligono(FRENTE, a, y), -.3, .3), suave((n()[2] + .02) / .42)), .09 - d); }, .1],
    [CREMA, (x, y, z) => { const a = abs(x); if (a < .7 || y > 2.7 || y < 1) return -.5; return min((a - 1.0) * .74 + (2.12 - y) * .6 + .08 * cos(z * 5), .035 - arma(a, y, z)); }],
    [CREMA, (x, y, z) => (.45 + .2 * min(z + .1, .15) - .25 * (abs(x) - .72) ** 2 - y) - (abs(x) < .1 ? 1 : 0)],
    [AZUL, (x, y, z) => z < 0 || y > 3.6 ? -.3   : min(.035 - unaBola(abs(x), y, z), .3 - hypot(abs(x) - .885, y - 3.08)), .04],
    [OJO, (x, y, z) => z < .1 ? -1 : poligono(OJOS.astreo.contorno, abs(x), y), .07],
    [TINTA, (x, y, z) => z < .5 ? -1 : raya([[-.135, 3.1], [-.05, 3.145], [.05, 3.145], [.135, 3.1]], .012, x, y), .028],
  ];
  const largo = (x, y, z, h) => {
    const a = abs(x);
    if (h === 'Cabeza') return z > .6 && hypot(a * .75, (y - 3.125) * 1.6) < .13 ? .006 : unaBola(a, y, z) < .03 ? .07 : z > .3 && y < 4.35 ? .06 + .08 * suave((.6 - z) / .4) : .16;
    return {Cuerno: .13, Punta: .1 * suave((z + 1.7) / .8) + .02, Aleta: .07, Mano: .065, Dedos: .06, Pie: y < .15 ? .05 : .09, Cuello: .15, Pecho: .13 + (a < .5 && z > 0 ? .06 : 0), Ante: .11, Pant: .09, Muslo: .1, Cadera: .11}[h.replace(/[ID]$/, '')] ?? .12;
  };
  return {id: 'astreo', huesos, v, manchas, largo, nitidez: .085, caja: [[-1.95, 0, -1.9], [1.95, 5.85, 1.5]], suelo: 0, tris: {pc: [13000, 6000], movil: [6500, 2800]}, celda: .054};
}

// ---- de volúmenes a malla ----
function malla(F, celda) {
  const campo = (x, y, z) => { let d = 1e9; for (const q of F.v) { const {c, r} = q.f; if (hypot(x - c[0], y - c[1], z - c[2]) - r > d + q.k) continue; d = d > 1e8 ? q.f(x, y, z) : smin(d, q.f(x, y, z), q.k); } return max(d, F.suelo - y); };
  const [A, B] = F.caja, m = celda * 2, n = [0, 1, 2].map(i => Math.ceil((B[i] - A[i] + 2 * m) / celda) + 1), o = A.map(a => a - m), D = new Float32Array(n[0] * n[1] * n[2]), en = (i, j, k) => (k * n[1] + j) * n[0] + i;
  // primero a saltos: donde la superficie está lejos no hace falta mirar casilla por casilla
  const P = 4; for (let k = 0; k < n[2]; k += P) for (let j = 0; j < n[1]; j += P) for (let i = 0; i < n[0]; i += P) {
    const c = campo(o[0] + (i + P / 2) * celda, o[1] + (j + P / 2) * celda, o[2] + (k + P / 2) * celda), lejos = abs(c) > celda * P * 1.9;
    for (let c2 = k; c2 < min(k + P, n[2]); c2++) for (let b = j; b < min(j + P, n[1]); b++) for (let a = i; a < min(i + P, n[0]); a++) D[en(a, b, c2)] = lejos ? c : campo(o[0] + a * celda, o[1] + b * celda, o[2] + c2 * celda);
  }
  const grad = (x, y, z, e = celda * .25) => { const g = [campo(x + e, y, z) - campo(x - e, y, z), campo(x, y + e, z) - campo(x, y - e, z), campo(x, y, z + e) - campo(x, y, z - e)], l = hypot(...g) || 1; return g.map(v => v / l); };
  // redes de superficie: un vértice por casilla cortada
  const V = [], id = new Int32Array(D.length).fill(-1), T = [];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let s = [0, 0, 0], c = 0; const e = (a, b) => { const da = D[en(i + a[0], j + a[1], k + a[2])], db = D[en(i + b[0], j + b[1], k + b[2])]; if (da < 0 !== db < 0) { const t = da / (da - db); for (let q = 0; q < 3; q++) s[q] += mezcla(a[q], b[q], t); c++; } };
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { e([0, a, b], [1, a, b]); e([a, 0, b], [a, 1, b]); e([a, b, 0], [a, b, 1]); }
    if (c) { id[en(i, j, k)] = V.length; V.push([o[0] + (i + s[0] / c) * celda, o[1] + (j + s[1] / c) * celda, o[2] + (k + s[2] / c) * celda]); }
  }
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const d = D[en(i, j, k)] < 0, cara = (a, b, c, e, al) => { if ([a, b, c, e].some(v => v < 0)) return; if (al) [b, e] = [e, b]; T.push([a, b, c], [a, c, e]); };
    if (d !== D[en(i + 1, j, k)] < 0) cara(id[en(i, j - 1, k - 1)], id[en(i, j, k - 1)], id[en(i, j, k)], id[en(i, j - 1, k)], !d);
    if (d !== D[en(i, j + 1, k)] < 0) cara(id[en(i - 1, j, k - 1)], id[en(i - 1, j, k)], id[en(i, j, k)], id[en(i, j, k - 1)], !d);
    if (d !== D[en(i, j, k + 1)] < 0) cara(id[en(i - 1, j - 1, k)], id[en(i, j - 1, k)], id[en(i, j, k)], id[en(i - 1, j, k)], !d);
  }
  const posa = p => { for (let r = 0; r < 4; r++) { const d = campo(...p), g = grad(...p), k = cl(d, -celda, celda) * .9; for (let q = 0; q < 3; q++) p[q] -= g[q] * k; if (abs(d) < 1e-4) break; } if (p[1] < F.suelo + 1e-3) p[1] = F.suelo; return p; };
  // reparte los vértices sobre la superficie: triángulos parejos
  const veci = V.map(() => new Set()); for (const t of T) for (let q = 0; q < 3; q++) { veci[t[q]].add(t[(q + 1) % 3]); veci[t[q]].add(t[(q + 2) % 3]); }
  V.forEach(posa);
  for (let r = 0; r < 3; r++) { const N = V.map((p, i) => { const c = [0, 0, 0]; for (const j of veci[i]) for (let q = 0; q < 3; q++) c[q] += V[j][q] / veci[i].size; return p.map((x, q) => mezcla(x, c[q], .5)); }); N.forEach((p, i) => { V[i] = posa(p); }); }
  // más triángulos donde hay dibujo fino (ojos, boca, rayas)
  const finas = F.manchas.filter(m => m[2]).map(m => [m[1], m[2] * (celda > .07 ? 1.7 : 1)]); let tri = T;
  for (let r = 0; r < 3; r++) {
    const medio = new Map(), corta = (a, b) => { const k = a < b ? a * 1e7 + b : b * 1e7 + a; if (medio.has(k)) return medio.get(k); const p = V[a], q = V[b], l = hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), c = [0, 1, 2].map(i => (p[i] + q[i]) / 2); let s = -1; if (finas.some(([f, w]) => l > w * 1.5 && abs(f(...c)) < l * .8)) { s = V.length; V.push(posa(c)); } medio.set(k, s); return s; };
    const N = []; let hubo = false;
    for (const t of tri) {
      const e = [0, 1, 2].map(i => corta(t[i], t[(i + 1) % 3])), c = e.filter(x => x >= 0).length; if (!c) { N.push(t); continue; } hubo = true;
      if (c === 3) { N.push([t[0], e[0], e[2]], [e[0], t[1], e[1]], [e[2], e[1], t[2]], e); continue; }
      const i = c === 1 ? e.findIndex(x => x >= 0) : (e.findIndex(x => x < 0) + 1) % 3, a = t[i], b = t[(i + 1) % 3], d = t[(i + 2) % 3], x = e[i], y = e[(i + 1) % 3];
      if (c === 1) N.push([a, x, d], [x, b, d]); else N.push([x, b, y], [a, x, y], [a, y, d]);
    }
    tri = N; if (!hubo) break;
  }
  // manchas: cada triángulo se corta justo por el borde del color
  let caras = tri.map(t => ({t, m: AZUL}));
  F.manchas.forEach(([mat, f], c) => {
    const val = new Map(), g = i => { if (!val.has(i)) { let x = f(...V[i], () => grad(...V[i], .09)); if (abs(x) < 1e-5) x = 1e-5; val.set(i, x); } return val.get(i); }, cortes = new Map();
    const punto = (a, b) => { const k = a < b ? a * 1e7 + b : b * 1e7 + a; if (cortes.has(k)) return cortes.get(k); if (a > b) [a, b] = [b, a]; let lo = 0, hi = 1; const s = g(a) > 0; for (let r = 0; r < 12; r++) { const t = (lo + hi) / 2; const c = [0, 1, 2].map(i => mezcla(V[a][i], V[b][i], t)); if (f(...c, () => grad(...c, .09)) > 0 === s) lo = t; else hi = t; } const t = cl(lo, .02, .98), i = V.length; V.push(posa([0, 1, 2].map(q => mezcla(V[a][q], V[b][q], t)))); val.set(i, 0); cortes.set(k, i); return i; };
    const N = [];
    for (const q of caras) {
      const s = q.t.map(i => g(i) > 0), p = s.filter(Boolean).length; if (!p) { N.push(q); continue; } if (p === 3) { N.push({t: q.t, m: mat}); continue; }
      const solo = p === 1 ? s.indexOf(true) : s.indexOf(false), a = q.t[solo], b = q.t[(solo + 1) % 3], d = q.t[(solo + 2) % 3], x = punto(a, b), y = punto(a, d), m1 = p === 1 ? mat : q.m, m2 = p === 1 ? q.m : mat;
      N.push({t: [a, x, y], m: m1}, {t: [x, b, d], m: m2}, {t: [x, d, y], m: m2});
    }
    caras = N;
  });
  const area = t => { const [a, b, c] = t.map(i => V[i]), u = b.map((x, i) => x - a[i]), w = c.map((x, i) => x - a[i]); return hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2; };
  caras = caras.filter(c => area(c.t) > 1e-8);
  // normales, sombra de los pliegues y pesos de los huesos
  return {F, V, caras, campo, grad, posa};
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
function viste({F, V, campo, grad}, caras) {
  const celda = F.celda, usados = new Set(caras.flatMap(c => c.t)), Nn = [], S = [], J = [], W = [], K = [], idx = Object.fromEntries(F.huesos.map((h, i) => [h[0], i]));
  for (const i of usados) {
    const p = V[i], g = p[1] <= F.suelo + 1e-3 ? [0, -1, 0] : grad(...p, celda * .5); Nn[i] = g;
    let s = 0; for (const [d, w] of [[.1, .5], [.22, .3], [.45, .2]]) s += w * cl((d - campo(p[0] + g[0] * d, p[1] + g[1] * d, p[2] + g[2] * d)) / d); S[i] = 1 - .5 * suave(s * 1.15);
    const dh = new Map(); for (const q of F.v) { const d = q.f(...p); dh.set(q.h, min(dh.get(q.h) ?? 1e9, d)); }
    const m0 = min(...dh.values()), l = [...dh].map(([h, d]) => [h, exp(-(d - m0) / F.nitidez)]).sort((a, b) => b[1] - a[1]).slice(0, 4).filter(e => e[1] > .015), t = l.reduce((a, e) => a + e[1], 0);
    // pelo: hacia dónde va peinado (a lo largo de cada miembro, en la cabeza de la cara hacia atrás) y cuánto mide
    const dir = [0, 0, 0]; let lar = 0;
    for (const [h, w] of l) {
      const p0 = F.huesos[idx[h]][2], hija = F.huesos.find(x => x[1] === h && !/^(Aleta|Brazo|Muslo|Cuello|Cabeza)/.test(x[0])), b = /^(Cabeza|Cuerno|Antena|Aleta)/.test(h) ? [p[0] * .5, (p[1] - OJOS[F.id].y) * .35, -1] : /^Punta/.test(h) ? [Math.sign(p[0]) * (F.id === 'astreo' ? -.5 : .5), .1, F.id === 'astreo' ? -1 : .9] : /^(Dedos|Mano)/.test(h) ? [p[0] - p0[0], -.4, h[0] === 'D' ? 1 : 0] : /^(Cadera|Torso|Pecho|Cuello)/.test(h) ? [p[0] * .25, -1, -.3] : hija ? hija[2].map((x, q) => x - p0[q]) : [0, -1, 0], n = hypot(...b) || 1;
      for (let q = 0; q < 3; q++) dir[q] += w / t * b[q] / n; lar += w / t * F.largo(...p, h);
    }
    const c = punto3(dir, g), e = dir.map((x, q) => x - c * g[q]), n = hypot(...e); K[i] = [...e.map(x => n > 1e-4 ? x / max(n, .35) : 0), lar];
    J[i] = [0, 1, 2, 3].map(q => l[q] ? idx[l[q][0]] : 0); W[i] = [0, 1, 2, 3].map(q => l[q] ? l[q][1] / t : 0);
  }
  // la piel se mete un poco para que la silueta de la lámina sea la del pelo, no la de la piel
  const H = V.map((p, i) => Nn[i] ? p.map((x, q) => x - Nn[i][q] * K[i][3] * .42) : p);
  return {V: H, Nn, S, J, W, K, caras};
}

// ---- .glb: un trozo por material ----
function glb(F, piel, pelaje) {
  const g = {asset: {version: '2.0', generator: 'esculpe-astreo'}, scene: 0, scenes: [{nodes: [0, F.huesos.length, F.huesos.length + 1]}], nodes: [], meshes: [], skins: [], materials: MATERIALES.map(([name, c]) => ({name, pbrMetallicRoughness: {baseColorFactor: [c >> 16, c >> 8 & 255, c & 255].map(v => { v /= 255; return +(v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).toFixed(5); }).concat(1), metallicFactor: 0, roughnessFactor: .8}})), accessors: [], bufferViews: [], buffers: [], extras: {ojo: OJOS[F.id], alto: F.alto}};
  const partes = []; let off = 0;
  const mete = (arr, type, comp, extra = {}) => { const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), pad = (4 - b.length % 4) % 4; g.bufferViews.push({buffer: 0, byteOffset: off, byteLength: b.length}); partes.push(b, Buffer.alloc(pad)); off += b.length + pad; const n = {SCALAR: 1, VEC3: 3, VEC4: 4, MAT4: 16}[type]; g.accessors.push({bufferView: g.bufferViews.length - 1, componentType: comp, count: arr.length / n, type, ...extra}); return g.accessors.length - 1; };
  const lim = a => ({min: [0, 1, 2].map(q => a.reduce((m, v, i) => i % 3 === q ? min(m, v) : m, 1e9)), max: [0, 1, 2].map(q => a.reduce((m, v, i) => i % 3 === q ? max(m, v) : m, -1e9))});
  F.huesos.forEach(([name, padre, p]) => { const q = F.huesos.find(h => h[0] === padre)?.[2] || [0, 0, 0], h = F.huesos.map((x, j) => x[1] === name ? j : -1).filter(j => j >= 0); g.nodes.push({name, translation: p.map((x, k) => +(x - q[k]).toFixed(5)), ...(h.length ? {children: h} : {})}); });
  g.nodes.push({name: 'Piel', mesh: 0, skin: 0}, {name: 'Pelaje', mesh: 1, skin: 0});
  [['Piel', piel], ['Pelaje', pelaje]].forEach(([name, M], capa) => {
    const primitives = [];
    MATERIALES.forEach((_, m) => {
      if (capa && m >= OJO) return;   // en los ojos y la boca no hay pelo
      const cs = M.caras.filter(c => c.m === m), nuevo = new Map(), ix = []; for (const c of cs) for (const i of c.t) { if (!nuevo.has(i)) nuevo.set(i, nuevo.size); ix.push(nuevo.get(i)); }
      const L = [...nuevo.keys()], F32 = f => new Float32Array(L.flatMap(f)); if (!L.length) return; const P = F32(i => M.V[i]);
      const attributes = {POSITION: mete(P, 'VEC3', 5126, lim(P)), NORMAL: mete(F32(i => M.Nn[i]), 'VEC3', 5126), COLOR_0: mete(F32(i => { const s = m >= OJO ? 1 : M.S[i]; return [s, s, s]; }), 'VEC3', 5126), JOINTS_0: mete(new Uint16Array(L.flatMap(i => M.J[i])), 'VEC4', 5123), WEIGHTS_0: mete(F32(i => M.W[i]), 'VEC4', 5126)};
      if (capa) attributes._PEINE = mete(F32(i => M.K[i]), 'VEC4', 5126);
      primitives.push({attributes, indices: mete(new Uint32Array(ix), 'SCALAR', 5125), material: m});
    });
    g.meshes.push({name, primitives});
  });
  const inv = new Float32Array(F.huesos.flatMap(([, , p]) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -p[0], -p[1], -p[2], 1]));
  g.skins.push({joints: F.huesos.map((_, i) => i), skeleton: 0, inverseBindMatrices: mete(inv, 'MAT4', 5126)}); g.buffers.push({byteLength: off});
  let j = Buffer.from(JSON.stringify(g)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]); const b = Buffer.concat(partes), cab = Buffer.alloc(20), cb = Buffer.alloc(8);
  cab.write('glTF', 0); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(28 + j.length + b.length, 8); cab.writeUInt32LE(j.length, 12); cab.writeUInt32LE(0x4E4F534A, 16); cb.writeUInt32LE(b.length, 0); cb.writeUInt32LE(0x004E4942, 4);
  return Buffer.concat([cab, j, cb, b]);
}
for (const hace of [astreo, astraver]) {
  if (quien && hace.name !== quien) continue;
  const F = hace(), t = Date.now(); if (boceto) F.celda = .085;
  const M = malla(F, F.celda); F.alto = M.V.reduce((m, p) => max(m, p[1]), 0);
  for (const plat of boceto ? ['pc'] : ['pc', 'movil']) {
    const V0 = M.V.map(p => [...p]), hecho = F.tris[plat].map(n => { const X = {...M, V: V0.map(p => [...p])}, c = boceto ? X.caras : reduce(X, n); return viste(X, c); }), b = glb(F, ...hecho); fs.writeFileSync(path.join(salida, `${F.id}-${plat}.glb`), b);
    console.log(`${F.id}-${plat}.glb: de ${M.caras.length} a ${hecho[0].caras.length} triángulos de piel y ${hecho[1].caras.length} de pelaje, ${(b.length / 1024).toFixed(0)} KB, ${((Date.now() - t) / 1000).toFixed(1)} s`);
  }
}
