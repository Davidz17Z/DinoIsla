// Prueba en navegador de la cueva (aventura/mapas/cueva.js) y del paso entre mapas (aventura/viajes.js). La lanza GitHub Actions (parte mapa).
// Uso: node herramientas/probar-cueva.mjs [pc|movil]
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const {chromium} = createRequire(import.meta.url)('playwright');
const cuales = ['pc', 'movil'].includes(process.argv[2]) ? [process.argv[2]] : ['pc', 'movil'];
const args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'];
let fallos = 0;

async function probar(cual) {
  const comprueba = (ok, texto) => { console.log(`  ${ok ? 'OK ' : 'MAL'} ${cual}: ${texto}`); if (!ok) fallos++; };
  const movil = cual === 'movil', navegador = await chromium.launch({args, ...(process.env.PROBAR_CANAL ? {channel: process.env.PROBAR_CANAL} : {})});
  const p = await navegador.newPage(movil ? {viewport: {width: 915, height: 412}, isMobile: true, hasTouch: true} : {viewport: {width: 1120, height: 630}}), errores = [];
  p.on('pageerror', e => errores.push(e.message));
  p.on('console', m => { if (m.type() === 'error' || /THREE/.test(m.text())) errores.push(m.text().slice(0, 900)); });
  // Una partida en modo prueba, dejada dentro de la cueva. Reloj virtual y sin dibujar, como en las otras pruebas
  await p.addInitScript(() => {
    if (!localStorage.getItem('prueba-lista')) {
      localStorage.setItem('prueba-lista', '1'); localStorage.setItem('aventura-pantalla-completa', '0'); localStorage.setItem('aventura-mapa', 'cueva');
      localStorage.setItem('aventura-partida-bosque-inicial', JSON.stringify({juego: 'aventura', version: 1, mapa: 'bosque-inicial', x: 6.4, z: -36, cara: 3.14, prueba: true, lugares: ['cueva'], historia: {}, personaje: 'astreo', forma: null, donde: 'cueva', cueva: {lugares: []}, guardada: Date.now()}));
    }
    let vt = performance.now(); const q = []; performance.now = () => vt; window.requestAnimationFrame = cb => { q.push(cb); return q.length; };
    window.__step = (n, ms = 50) => { for (let i = 0; i < n; i++) { vt += ms; q.splice(0).forEach(f => f(vt)); } };
  });
  const prepara = async () => {
    await p.waitForFunction(() => typeof VIAJES !== 'undefined' && !!window.juegoPuesto, null, {polling: 50, timeout: 60000});
    await p.evaluate(() => { renderer.render = (e, c) => { e.updateMatrixWorld(); c.updateMatrixWorld(); }; document.querySelector('#sinGpu button')?.click(); __step(20); [...document.querySelectorAll('#partidaBotones button')].find(b => /Continuar/.test(b.textContent))?.click(); __step(6); if (paused) togglePause(false); });
  };
  await p.goto('file://' + path.join(raiz, 'dist', movil ? 'Aventura-Movil.html' : 'Aventura-PC.html')); await prepara();
  const dentro = await p.evaluate(() => [MAPA.id, partida.activa, Math.hypot(pos.x - MAPA.inicio[0], pos.z - MAPA.inicio[1]) < 1]);
  comprueba(dentro[0] === 'cueva' && dentro[1] && dentro[2], 'la partida sigue dentro de la cueva: ' + dentro);

  const via = await p.evaluate(() => {
    const r = {mal: [], camara: 0, techo: 0}, puerta = VIAJES.puertas[0], dentro = q => q[1] < puerta.z - 1; puerta.vale = () => false;   // sin salir por el camino
    for (const [n, todo] of MAPA.CAMINOS.entries()) {
      const c = todo.filter(dentro);
      if (CUEVA_.derrumbe && !CUEVA_.derrumbe.abierto) CUEVA_.derrumbe.abre(true);
      cine.sitio(c[0][0], c[0][1], true); __step(3); let i = 1, k = 0; keys.KeyW = true;
      while (i < c.length && k++ < 1400) {
        const dx = c[i][0] - pos.x, dz = c[i][1] - pos.z; if (Math.hypot(dx, dz) < .8) { i++; continue; }
        camYaw = Math.atan2(-dx, -dz); __step(1); const y = cam.position.y + bosque.base;
        if (y < terreno.altura(cam.position.x, cam.position.z) - .05) r.camara++; if (y > CUEVA_.techo(cam.position.x, cam.position.z) + .05) r.techo++;
      }
      keys.KeyW = false; if (i < c.length) r.mal.push(`${n}: parado en ${pos.x.toFixed(1)}, ${pos.z.toFixed(1)}, hacia ${c[i].map(x => x.toFixed(1))}, alto ${(bosque.base + pos.y - terreno.altura(pos.x, pos.z)).toFixed(1)}`);
    }
    delete puerta.vale; return {...r, n: MAPA.CAMINOS.length};
  });
  comprueba(!via.mal.length && via.camara + via.techo < 25, `los ${via.n} pasos se andan enteros: ` + JSON.stringify(via));

  const pelea = await p.evaluate(() => {
    const r = {fuera: 0, sitios: PELEA.lugares().length};
    for (const l of PELEA.lugares()) { PELEA.empieza({yo: 'astraver', rival: 'charmander', lugar: l.id, mira: true}); PANTALLA_PELEA.cierra(); for (let i = 0; i < 90 && PELEA.activa && PELEA.b.fase === 'lucha'; i++) { __step(1); for (const q of PELEA.b.luchadores) if (MAPA.dPared(q.p.x, q.p.z) < -.4) r.fuera++; } PELEA.acaba(); __step(2); }
    return r;
  });
  comprueba(pelea.sitios >= 3 && !pelea.fuera, 'se pelea dentro sin salirse de las paredes: ' + JSON.stringify(pelea));

  await p.evaluate(() => { const q = VIAJES.puertas[0]; cine.sitio(q.x, q.z - 4, true); __step(4); for (let k = 0; k < 120 && !VIAJES.yendo; k++) { camYaw = Math.PI; keys.KeyW = true; __step(1); } keys.KeyW = false; });
  await p.waitForFunction(() => typeof MAPA !== 'undefined' && MAPA.id === 'bosque-inicial', null, {polling: 100, timeout: 60000}).catch(() => {}); await prepara();
  const fuera = await p.evaluate(() => { const q = VIAJES.puertas.find(q => q.a === 'cueva'), r = [MAPA.id, partida.activa, +pos.x.toFixed(1), +pos.z.toFixed(1), !!q?.vale()]; prota.ponPrueba(false); __step(2); return [...r, !!q?.vale(), !!q?.malla.visible]; });
  comprueba(fuera[0] === 'bosque-inicial' && fuera[1] && fuera[2] === 6.4 && fuera[3] === -36 && fuera[4] && !fuera[5] && !fuera[6], 'se sale por donde se entró, y sin modo prueba no hay paso: ' + fuera);
  comprueba(!errores.length, 'sin errores' + (errores.length ? ': ' + errores.join(' | ') : ''));
  await navegador.close();
}
await Promise.all(cuales.map(probar));
console.log(fallos ? `\n${fallos} fallos` : '\nTodo bien'); process.exit(fallos ? 1 : 0);
