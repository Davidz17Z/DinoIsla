// Revisa cómo está construido el mapa sin mirarlo: cosas que flotan o estorban, a dónde se llega a pie, atajos, sitios de pelea, densidad y peso.
// Uso: node herramientas/mapa-revisa.mjs [pc|movil] [archivo.html]   (con otro archivo sirve para comparar con una versión anterior). Falla si algo no cumple
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), cual = process.argv[2] === 'movil' ? 'movil' : 'pc', movil = cual === 'movil';
const archivo = path.resolve(process.argv[3] || path.join(raiz, 'dist', movil ? 'Aventura-Movil.html' : 'Aventura-PC.html'));
const {chromium} = createRequire(import.meta.url)('playwright');
let fallos = 0; const comprueba = (ok, t, d) => { console.log(`  ${ok ? 'OK ' : 'MAL'} ${cual}: ${t} · ${JSON.stringify(d)}`); if (!ok) fallos++; };
const navegador = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], ...(process.env.PROBAR_CANAL ? {channel: process.env.PROBAR_CANAL} : {})});
const p = await navegador.newPage(movil ? {viewport: {width: 480, height: 216}, isMobile: true, hasTouch: true} : {viewport: {width: 480, height: 270}});
const errores = []; p.on('pageerror', e => errores.push(e.message));
await p.addInitScript(() => {
  localStorage.setItem('aventura-pantalla-completa', '0'); let vt = performance.now(); const q = [];
  performance.now = () => vt; window.requestAnimationFrame = cb => { q.push(cb); return q.length; }; window.__step = n => { for (let i = 0; i < n; i++) { vt += 1000 / 60; q.splice(0).forEach(f => f(vt)); } };
});
await p.goto('file://' + archivo);
await p.waitForFunction(() => window.juegoPuesto && document.getElementById('partida'), null, {polling: 60, timeout: 90000});
await p.evaluate(() => { renderer.render = (e, c) => { e.updateMatrixWorld(); c.updateMatrixWorld(); }; document.querySelector('#sinGpu button')?.click(); __step(40); });

const r = await p.evaluate(() => {
  const {altura, contacto, cerca, limite, hondo, CAMINOS, LUGARES, dCamino} = terreno, f = fichaJugador(), radio = f.cuerpo.radio, R = {}, m = v => +v.toFixed(2), SENDAS = MAPA.SENDAS || [], TREPAS = MAPA.TREPAS || [];
  const pasa = (x, z, s) => s.bajo || s.a && s.r > .9 && s.r < 3 && !(s.altoA - altura(...s.a) > 1.2) || contacto(s, x, z).d > s.r + radio || contacto(s, x, z).alto < altura(x, z) + terreno.SUBE;
  // 1. nada sólido en medio de los caminos ni de las sendas
  const estorba = l => l.flatMap((c, n) => c.filter(([x, z]) => !limite({x, z}) && !cerca(x, z).every(s => pasa(x, z, s))).map(([x, z]) => [n, m(x), m(z)]));
  R.caminos = estorba(CAMINOS); R.sendas = estorba(SENDAS);
  // 2. plantas y piedras: ni flotan ni están enterradas. El punto más bajo de cada pieza, contra el suelo que tiene debajo
  R.flota = []; R.enterrado = []; const B = new T.Box3(), v = new T.Vector3(); R.piezas = 0;
  for (const k of vegetacion.capas) {
    if (['cuelga', 'losa', 'nenufares', 'dinteles'].includes(k.nombre)) continue;
    k.cerca.computeBoundingBox(); const b = k.cerca.boundingBox;
    for (const q of k.items) {
      R.piezas++; B.copy(b).applyMatrix4(q.m); if (limite({x: q.x, z: q.z}) || cerca(q.x, q.z).some(s => s.bajo || s.a && contacto(s, q.x, q.z).d < s.r + .6)) continue;   // puentes, cueva y lo que se apoya encima de otra cosa
      const lx = k.arbol ? .3 : (B.max.x - B.min.x) * .28, lz = k.arbol ? .3 : (B.max.z - B.min.z) * .28; let bajo = 1e9, alto = -1e9; for (const [a, c] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const h = altura(q.x + a * lx, q.z + c * lz); bajo = Math.min(bajo, h); alto = Math.max(alto, h); }
      if (B.min.y > bajo + .5 && !(MAPA.RUINAS && Math.hypot(q.x - MAPA.RUINAS.x, q.z - MAPA.RUINAS.z) < 9)) R.flota.push([k.nombre || 'capa ' + vegetacion.capas.indexOf(k), m(q.x), m(q.z), m(B.min.y - bajo)]);
      if (B.max.y < altura(q.x, q.z) - .02) R.enterrado.push([k.nombre || 'capa ' + vegetacion.capas.indexOf(k), m(q.x), m(q.z), m(alto - B.max.y)]);
    }
  }
  // 3. plantas pequeñas dentro de algo macizo
  R.dentro = []; for (const k of vegetacion.capas) if (/hierbaAlta|margaritas|campanillas|espigas/.test(k.nombre)) for (const q of k.items) if (cerca(q.x, q.z).some(s => !s.bajo && contacto(s, q.x, q.z).d < s.r - .25)) R.dentro.push([k.nombre, m(q.x), m(q.z)]);
  // 4. a dónde se llega andando desde el cráter, sin saltar, volar ni nadar
  const P = .5, n = LADO => LADO / P | 0, W = n(terreno.LADO) + 10, visto = new Uint8Array(W * W), a = i => (i - W / 2) * P, fondo = f.altura * .42;
  const puente = (x, z) => { let h = null; for (const s of cerca(x, z)) if (s.a && s.r > .9 && s.r < 3) { const c = contacto(s, x, z); if (c.d < s.r && c.alto < altura(x, z) + 3) h = c.alto; } return h; };
  const alto = (x, z) => Math.max(puente(x, z) ?? -99, altura(x, z)), libre = (x, z) => !limite({x, z}) && (puente(x, z) !== null || hondo(x, z) < fondo && cerca(x, z).every(s => pasa(x, z, s)));
  const cola = [[Math.round(MAPA.inicio[0] / P + W / 2), Math.round(MAPA.inicio[1] / P + W / 2)]]; visto[cola[0][1] * W + cola[0][0]] = 1; let total = 0;
  for (let q = 0; q < cola.length; q++) { const [i, j] = cola[q], h = alto(a(i), a(j)); for (const [u, w] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + u, y = j + w, k = y * W + x; if (x < 0 || y < 0 || x >= W || y >= W || visto[k] || !libre(a(x), a(y)) || (alto(a(x), a(y)) - h) / P > terreno.PENDIENTE * .95) continue; visto[k] = 1; cola.push([x, y]); } }
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) if (!limite({x: a(i), z: a(j)}) && hondo(a(i), a(j)) < fondo) total++;
  const toca = (x, z, d) => cola.some(([i, j]) => Math.hypot(a(i) - x, a(j) - z) < d);
  R.anda = [cola.length * P * P | 0, total * P * P | 0]; R.lejos = LUGARES.filter(l => !toca(l.x, l.z, l.r * .8)).map(l => l.id); R.finSendas = SENDAS.map(c => toca(c.at(-1)[0], c.at(-1)[1], 1.2)); R.claro = !MAPA.CLARO || toca(MAPA.CLARO.x, MAPA.CLARO.z, 1.5);
  // 5. sitios de pelea y de escenas: cuántas cosas macizas hay en medio
  R.peleas = (MAPA.DESPEJADO || [[48, -51, 11], [-19, -15, 11], [-79, -7, 10], [-43, -59, 11], [-7, 58, 6], [-49, 61, 11]]).map(([x, z, d]) => { const l = new Set(); for (let i = -d; i <= d; i += 2) for (let j = -d; j <= d; j += 2) for (const s of cerca(x + i, z + j)) if (!s.bajo && contacto(s, x, z).d < d * .75) l.add(s); return l.size; });
  // 6. reparto: por cuadros de 23 m, cuántas piezas hay (para ver zonas vacías)
  const D = {}; for (const k of vegetacion.capas) for (const q of k.items) { const c = Math.floor(q.x / 23) + ',' + Math.floor(q.z / 23); D[c] = (D[c] || 0) + 1; }
  R.vacios = []; for (let i = -4; i < 4; i++) for (let j = -3; j < 3; j++) if (!limite({x: i * 23 + 11, z: j * 23 + 11}) && hondo(i * 23 + 11, j * 23 + 11) < 0 && (D[i + ',' + j] || 0) < 12) R.vacios.push([i * 23 + 11, j * 23 + 11, D[i + ',' + j] || 0]);
  R.largo = CAMINOS.concat(SENDAS).map(c => c.reduce((s, q, i) => i ? s + Math.hypot(q[0] - c[i - 1][0], q[1] - c[i - 1][1]) : 0, 0) | 0); R.luz = horno.listo; R.lados = TREPAS.length;
  return R;
});
const porCapa = l => l.reduce((o, q) => (o[q[0]] = (o[q[0]] || 0) + 1, o), {});
comprueba(!r.caminos.length, 'caminos libres', r.caminos.slice(0, 8));
comprueba(!r.sendas.length, 'sendas libres', r.sendas.slice(0, 8));
comprueba(!r.flota.length, `nada flota (${r.piezas} piezas)`, [r.flota.length, porCapa(r.flota), ...r.flota.sort((a, b) => b[3] - a[3]).slice(0, 10)]);
comprueba(!r.enterrado.length, 'nada queda enterrado del todo', [r.enterrado.length, porCapa(r.enterrado), ...r.enterrado.slice(0, 8)]);
comprueba(!r.dentro.length, 'ninguna flor dentro de una roca', [r.dentro.length, ...r.dentro.slice(0, 6)]);
comprueba(!r.lejos.length && r.claro && r.finSendas.every(Boolean), 'se llega a pie a todos los lugares, al claro y al final de las sendas', [r.lejos, r.claro, r.finSendas]);
comprueba(Math.max(...r.peleas.slice(0, 4)) <= 7, 'sitio para pelear y para las escenas (cosas macizas en medio)', r.peleas);
comprueba(!r.vacios.length, 'ningún cuadro de 23 m vacío', r.vacios);
console.log('  se anda por', r.anda[0], 'de', r.anda[1], 'm² · largo de caminos y sendas (m):', r.largo.join(' '), '· luz calculada:', r.luz);

// Los atajos se suben de verdad, a saltos, con el protagonista
if (r.lados) {
  const sube = await p.evaluate(() => {
    [...document.querySelectorAll('#partida button')].find(b => /sin la/.test(b.textContent))?.click(); __step(60); const sale = [];
    for (const t of MAPA.TREPAS) {
      const l = t.losas; pos.set(l[0][0] + 1.6, 0, l[0][2] + 1.4); pos.y = floorY(); vel.set(0, 0, 0); vy = 0; __step(20); let i = 0, k = 0, tropiezo = 0, pulsa = 0;
      while (i < l.length && k++ < 1400) {
        const [x, y, z] = l[i], dx = x - pos.x, dz = z - pos.z, d = Math.hypot(dx, dz), h = bosque.base + pos.y;
        if (d < .42 && Math.abs(h - y) < .12) { i++; keys.Space = false; __step(3); continue; }
        if (i && h < l[i - 1][1] - 1) { tropiezo++; break; }
        camYaw = Math.atan2(-dx, -dz); keys.KeyW = d > .25; if (pulsa > 0) pulsa--; else if (pulsa > -4) pulsa--; else if (h < y - .05 && d < 1.9 && pos.y <= floorY() + .01) { pulsa = 26; keys.Space = true; jumpNow(); } keys.Space = pulsa > 0; __step(1);   // cada salto: se mantiene y se suelta
      }
      for (const q in keys) keys[q] = false; __step(10); const fin = [bosque.base + pos.y, l.at(-1)[1]]; sale.push([i, l.length, k, tropiezo, +fin[0].toFixed(1), +fin[1].toFixed(1)]);
    } return sale;
  });
  comprueba(sube.every(s => s[0] === s[1]), 'los atajos de losas se suben a saltos [losas, de, pasos, caídas, altura, meta]', sube);
}
comprueba(!errores.length, 'sin errores', errores.slice(0, 3));
// La luz del bosque está calculada para un sitio exacto de cada árbol y cada roca (horno.js). Tiene que valer en todas las calidades
await p.close(); for (const calidad of ['baja', 'ultra']) {
  const q = await navegador.newPage(movil ? {viewport: {width: 320, height: 144}, isMobile: true, hasTouch: true} : {viewport: {width: 320, height: 180}});
  await q.addInitScript(c => { localStorage.setItem('mewtwoGraficos', JSON.stringify({preset: c, fps: 0, dyn: 0, res: .02})); window.requestAnimationFrame = () => 0; }, calidad);
  await q.goto('file://' + archivo); await q.waitForFunction(() => window.juegoPuesto, null, {timeout: 90000, polling: 200});
  const luz = await q.evaluate(() => [horno.listo, ...horno.cuenta(vegetacion.capas)]); comprueba(luz[0], `la luz calculada vale en «${calidad}»`, luz); await q.close();
}
await navegador.close(); console.log(fallos ? `Mapa: ${fallos} mal` : 'Mapa: todo bien'); process.exit(fallos ? 1 : 0);
