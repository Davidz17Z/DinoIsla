// Prueba en navegador del juego de aventura (dist/Aventura-*.html). La lanza GitHub Actions (partes pc-bosque y movil-bosque).
// Uso: node herramientas/probar-bosque.mjs [pc-bosque|movil-bosque]. En GitHub la de PC va en dos trozos a la vez: pc-bosque-1 (escena, ritmo,
// mapa, partida y menús) y pc-bosque-2 (personajes, agua, vuelo y diálogos)
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const {chromium} = createRequire(import.meta.url)('playwright');
const cuales = process.argv[2] ? [process.argv[2]] : ['pc', 'movil'];
const args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'];
let fallos = 0;
const comprueba = (ok, texto) => { console.log(`  ${ok ? 'OK ' : 'MAL'} ${texto}`); if (!ok) fallos++; };

async function probar(parte) {
  const [cual, , trozo] = parte.split('-'), tramo = n => !trozo || +trozo === n;
  const movil = cual === 'movil', navegador = await chromium.launch({args, ...(process.env.PROBAR_CANAL ? {channel: process.env.PROBAR_CANAL} : {})});
  const p = await navegador.newPage(movil ? {viewport: {width: 915, height: 412}, isMobile: true, hasTouch: true} : {viewport: {width: 1120, height: 630}});
  const errores = [];
  p.on('pageerror', e => errores.push(e.message));
  p.on('console', m => { if (m.type() === 'error' || /THREE/.test(m.text())) errores.push(m.text().slice(0, 900)); });
  // Reloj virtual: el juego avanza cuando la prueba lo pide y solo dibuja cuando hace falta
  await p.addInitScript(() => {
    localStorage.setItem('aventura-pantalla-completa', '0');   // se prueba aparte, al final
    localStorage.setItem('aventura-mapa', 'bosque-prueba');   // el bosque inicial lo prueba probar-mapa.mjs
    let vt = performance.now(); const q = [];
    performance.now = () => vt; window.requestAnimationFrame = cb => { q.push(cb); return q.length; };
    window.__dibuja = false; window.__hz = 60;
    window.__step = n => { for (let i = 0; i < n; i++) { vt += 1000 / __hz; q.splice(0).forEach(f => f(vt)); } };
  });
  const t0 = Date.now();
  await p.goto('file://' + path.join(raiz, 'dist', movil ? 'Aventura-Movil.html' : 'Aventura-PC.html'));
  await p.waitForFunction(() => window.juegoPuesto, null, {polling: 50});
  console.log(`${cual} · carga en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  if (!await p.evaluate(() => typeof bosque !== 'undefined')) { comprueba(false, 'el juego arranca: ' + errores.join(' | ')); await navegador.close(); return; }
  await p.evaluate(() => { const d = renderer.render.bind(renderer); renderer.render = (e, c) => { if (__dibuja || e !== scene && !e.visto && (e.visto = 1)) d(e, c); else { e.updateMatrixWorld(); c.updateMatrixWorld(); } }; });
  const avanza = n => p.evaluate(n => __step(n), n);
  // La pantalla de carga: tapa todo desde el principio y se quita sola cuando ya se ha dibujado el bosque, con el título en el sitio de la portada
  const carga = await p.evaluate(() => { const c = document.getElementById('carga'), r = c.getBoundingClientRect(); return {tapa: r.width >= innerWidth && r.height >= innerHeight && c.contains(document.elementFromPoint(innerWidth / 2, innerHeight / 2)) || document.elementFromPoint(innerWidth / 2, innerHeight / 2) === c, dice: c.innerText.replace(/\s+/g, ' ').trim(), titulo: document.title}; });
  await avanza(40); await p.waitForFunction(() => !document.getElementById('carga'), null, {polling: 50, timeout: 8000}).catch(() => {});
  comprueba(carga.tapa && /Cargando el bosque/.test(carga.dice) && /^Aventura/.test(carga.titulo) && await p.evaluate(() => !document.getElementById('carga') && !document.getElementById('cargaEstilo') && getComputedStyle(document.getElementById('partidaTitulo')).opacity === '1'), 'la pantalla de carga se ve y se quita sola: ' + JSON.stringify(carga));
  const foto = async nombre => {
    await p.evaluate(() => { __dibuja = true; __step(1); const g = renderer.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); __dibuja = false; });
    if (process.env.CI) console.log((await p.screenshot({type: 'jpeg', quality: 62, scale: 'css'})).toString('base64').match(/.{1,3000}/g).map((t, i) => `IMAGEN bosque-${cual}-${nombre} ${i} ${t}`).join('\n'));
  };
  const ve = (x, z, giro, alza = .16) => p.evaluate(([x, z, giro, alza]) => { pos.set(x, floorY(), z); vel.set(0, 0, 0); vy = 0; face = giro + PI; camYaw = giro; pitch = camPitch = alza; __step(50); }, [x, z, giro, alza]);
  const mio = () => p.evaluate(() => ({x: pos.x, z: pos.z, y: pos.y, base: bosque.base, h: terreno.altura(pos.x, pos.z), ok: [pos.x, pos.y, pos.z, bosque.base, cam.position.y].every(Number.isFinite), cam: cam.position.y - (terreno.altura(cam.position.x, cam.position.z) - bosque.base)}));
  const anda = (n, giro) => p.evaluate(([n, giro]) => { camYaw = giro; keys.KeyW = true; __step(n); keys.KeyW = false; __step(10); }, [n, giro]);

  const espera = () => p.waitForFunction(() => cine.activa, null, {polling: 50});
  if (tramo(1)) {
  comprueba(await p.evaluate(() => { const c = document.getElementById('sinGpu'); if (!c) return false; c.querySelector('button').click(); return !document.getElementById('sinGpu'); }), 'avisa si el navegador dibuja sin tarjeta gráfica');
  // La primera vez: portada, y la escena de la caída entera, con una foto de cada plano. No se guarda nada mientras tanto
  const guardado = () => p.evaluate(() => localStorage.getItem('aventura-partida'));
  await avanza(600); const portada = await p.evaluate(() => [document.getElementById('partidaTitulo').textContent, !document.getElementById('partida').hidden, partida.activa]), nadaAntes = await guardado(); await foto('portada');
  comprueba(portada[1] && !portada[2] && !nadaAntes, 'la primera vez sale la portada y no se guarda nada: ' + JSON.stringify(portada));
  await p.evaluate(() => [...document.querySelectorAll('#partida button')].find(b => b.textContent === 'Empezar').click()); await espera(); await avanza(2);
  const alEmpezar = await guardado(), planos = await p.evaluate(() => caida.inicio);
  const tapado = await p.evaluate(() => { const ve = id => { const r = document.getElementById(id)?.getBoundingClientRect(), v = document.getElementById(id); return !!r && r.width > 0 && getComputedStyle(v).visibility !== 'hidden' && +getComputedStyle(v).opacity > 0; }; return [ve('fps'), ve('lugares'), ve('pause'), ve('hint')]; });
  comprueba(!tapado.some(Boolean), 'durante la escena no se ven los marcadores: ' + JSON.stringify(tapado));
  const cuando = [[0, 6.5], [1, 2], [1, 3.4], [2, 3.6], [2, 5.8], [3, 1.9], [3, 2.8], [4, 2.6], [5, 1.2], [5, 1.95], [6, .7], [8, 3.8], [9, 1.6], [9, 5.6], [10, 1], [10, 5], [11, 2.2], [11, 6.8]]; let roto = 0;
  for (const [i, s] of cuando) {
    const bien = await p.evaluate(s => { let n = 0; while (cine.activa && cine.segundo < s && n++ < 5000) __step(1); return [pos.x, pos.y, pos.z, cam.position.y, cam.fov].every(Number.isFinite) && cine.plano; }, planos[i] + s); if (bien !== i) roto++;
    await foto(`cine-${String(cuando.findIndex(c => c[0] === i && c[1] === s) + 1).padStart(2, '0')}`);
  }
  const enMedio = await guardado(), acaba = await p.evaluate(() => { let n = 0; while (cine.activa && n++ < 1200) __step(1); __step(60); const a = actorJugador(); return {activa: cine.activa, guarda: partida.activa, x: +pos.x.toFixed(1), z: +pos.z.toFixed(1), ve: player.visible, postura: a.postura, dibuja: mundo.dibuja, arriba: cam.up.y, quien: idJugador(), clase: document.body.className}; });
  comprueba(!roto && enMedio === alEmpezar, `la escena pasa por todos sus planos (${planos.at(-1).toFixed(0)} s) y no guarda a medias` + (roto ? `: ${roto} fuera de sitio` : ''));
  comprueba(!acaba.activa && acaba.guarda && acaba.x === 12 && acaba.z === -14.8 && acaba.ve && !acaba.postura && !acaba.dibuja && acaba.arriba === 1 && acaba.quien === 'astreo' && !/cine/.test(acaba.clase), 'al terminar se juega desde el cráter: ' + JSON.stringify(acaba)); await foto('crater');
  const sale = await p.evaluate(() => { const r = []; for (const g of [0, 1.57, 3.14, 4.71]) { pos.set(12, floorY(), -14.8); vel.set(0, 0, 0); __step(5); camYaw = g; keys.KeyW = true; __step(110); keys.KeyW = false; __step(5); r.push(+Math.hypot(pos.x - 12, pos.z + 14.8).toFixed(1)); } return r; });
  comprueba(sale.every(d => d > 3.5), 'se sale del cráter andando hacia cualquier lado: ' + sale.join(', '));
  await p.evaluate(() => { __step(60 * 100); pos.set(0, floorY(), 0); vel.set(0, 0, 0); camYaw = .19; face = camYaw + PI; pitch = camPitch = .12; bosque.vistos.clear(); __step(2); });
  await avanza(70); await foto('inicio');
  const fps = await p.evaluate(() => { const c = document.getElementById('fps'), t = c.textContent, tecla = () => document.body.dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyP', bubbles: true})), antes = c.hidden; tecla(); const sale = !c.hidden; tecla(); return [t, antes && sale, !c.hidden]; });
  comprueba(/^(59|60|61) FPS, mín \d+.* · procesador \d+ ms$/.test(fps[0]) && fps[1] && !fps[2], 'contador de FPS: ' + fps[0]);
  if (!movil || errores.length) console.log('  errores hasta aquí: ' + (errores.join(' | ') || 'ninguno'));
  const datos = await p.evaluate(() => { __dibuja = true; renderer.info.reset(); __step(1); __dibuja = false; return {tri: renderer.info.render.triangles, llamadas: renderer.info.render.calls, arboles: vegetacion.capas.slice(0, 7).reduce((a, k) => a + k.items.length, 0), hierba: vegetacion.hierba.matas}; });
  console.log(`  medidas: ${datos.tri} triángulos, ${datos.llamadas} llamadas, ${datos.arboles} árboles, ${datos.hierba} matas de hierba`);

  // Sin límite: en una pantalla de 120 Hz va a 120; si solo llega a 80 no quita calidad, y si baja a 50 sí
  const ritmos = await p.evaluate(() => {
    const r = [], fps = () => parseInt(document.getElementById('fps').textContent);
    for (const hz of [120, 80, 50]) { __hz = hz; __step(hz * 5); r.push([hz, fps(), vegetacion.nivel, renderScale]); }
    __hz = 60; __step(60); RENDIMIENTO.reinicia(); return r;
  });
  // Un equipo que ya arranca a 30: tiene que darse cuenta y bajar; y si bajando no gana nada, devolver la calidad
  // Medir el equipo: quita cosas de una en una y lo deja todo como estaba
  const medida = await p.evaluate(async () => { const cuenta = () => { let n = 0; scene.traverse(o => { if (o.isMesh && o.layers.mask) n++; if (o.isLight && o.castShadow) n += 1000; }); return n; }, antes = cuenta(); let fin = false; const m = RENDIMIENTO.mideEquipo().then(() => { fin = true; }); for (let i = 0; i < 400 && !fin; i++) { __step(20); await new Promise(f => setTimeout(f, 0)); } if (fin) await m; const t = textoDiagnostico().match(/Medida, .*/)?.[0] || ''; RENDIMIENTO.medida = ''; RENDIMIENTO.reinicia(); return {fin, igual: cuenta() === antes, ciego: !!RENDIMIENTO.destino, n: t.split(' · ').length, dibuja: renderScale}; });
  comprueba(medida.fin && medida.igual && !medida.ciego && medida.n === 11 && medida.dibuja === 1, 'medir el equipo da once medidas y lo deja todo igual: ' + JSON.stringify(medida));
  // Al abrir, algo ajeno frena el equipo unos segundos y bajar la calidad no ayuda; después sí. Tiene que volver a intentarlo (se quedaba en 20 para siempre)
  const recupera = await p.evaluate(() => { RENDIMIENTO.reinicia(); __hz = 20; __step(20 * 8); let n = 0; for (let t = 0; t < 40; t += .25) { __hz = RENDIMIENTO.paso >= 4 ? 60 : 20; __step(__hz / 4); if (t >= 20) n += __hz / 4; } const r = [Math.round(n / 20), RENDIMIENTO.paso]; __hz = 60; __step(60); RENDIMIENTO.reinicia(); return r; });
  comprueba(recupera[0] >= 50, 'ocupado al abrir y luego libre: vuelve a ir fluido [FPS, escalón]: ' + JSON.stringify(recupera));
  // Con el límite de 60 puesto y un arranque lento, bucle.js empieza saltándose cuadros: hay que volver a dibujarlos todos (se quedaba en 20 o 30)
  const tope = await p.evaluate(() => { const antes = gfx.fps, pinta = renderer.render; let n = 0; gfx.fps = 60; kStep = 3; __hz = 60; __step(60); renderer.render = (e, c) => { if (e === scene) n++; pinta(e, c); }; __step(120); renderer.render = pinta; gfx.fps = antes; kStep = kBase; RENDIMIENTO.reinicia(); return n; });
  comprueba(tope > 114, 'con límite de 60 y arranque lento vuelve a 60: ' + tope + ' cuadros de 120');
  const lento = await p.evaluate(() => { RENDIMIENTO.reinicia(); __hz = 30; __step(60); const baja = RENDIMIENTO.paso; __step(30 * 12); let bien = 0; for (let i = 0; i < 48; i++) { __step(7); if (RENDIMIENTO.ajeno && RENDIMIENTO.paso <= 2) bien++; } const r = [baja, RENDIMIENTO.ajeno, Math.round(bien / .48)]; __hz = 60; __step(120); RENDIMIENTO.reinicia(); return r; });
  comprueba(lento[0] > 0 && lento[1] && lento[2] >= 80, 'un equipo a 30 baja la calidad solo; si no sirve, la devuelve, y solo de vez en cuando vuelve a comparar [baja a, no es el dibujo, % del tiempo con calidad]: ' + JSON.stringify(lento));
  const sueltos = await p.evaluate(() => ({archivos: ARCHIVOS_AVENTURA.size, etiquetas: document.querySelectorAll('script[id^="archivo-"]').length, taller: espacio.enTaller}));
  comprueba(sueltos.archivos > 40 && !sueltos.etiquetas && sueltos.taller, 'los sonidos no ocupan la página y se fabrican aparte: ' + JSON.stringify(sueltos));
  comprueba(ritmos.every(r => Math.abs(r[1] - r[0]) <= 2) && !ritmos[1][2] && ritmos[1][3] === 1 && ritmos[2][2] > 0, 'sin límite de FPS [Hz, FPS, detalle reducido, escala]: ' + JSON.stringify(ritmos));
  // Un teléfono de 120 Hz que al abrir iba a 60 y luego no siempre llega: se dibujan todos los cuadros y, volando, la cámara no da saltitos
  const desigual = await p.evaluate(() => {
    setVsync(1 / 60); const antes = santuario.actualiza; let n = 0; santuario.actualiza = dt => { n++; antes(dt); };
    eligePersonaje('gardevoir', null); pos.set(0, floorY(), 30); vel.set(0, 0, 0); camYaw = 0; __hz = 60; keys.Space = true; __step(110); keys.Space = false; keys.KeyW = true; __step(90);
    const hz = i => (i * 7) % 5 < 3 ? 120 : 60, L = []; for (let i = 0; i < 60; i++) { __hz = hz(i); __step(1); } n = 0;
    for (let i = 0; i < 200; i++) { __hz = hz(i); __step(1); L.push(Math.hypot(pos.x - cam.position.x, pos.y - cam.position.y, pos.z - cam.position.z)); }
    const salto = Math.max(...L.slice(1).map((x, i) => Math.abs(x - L[i]))), va = vel.length(); keys.KeyW = false; __hz = 60; santuario.actualiza = antes;
    eligePersonaje('astreo', null); levitate = false; pos.set(0, floorY(), 0); vel.set(0, 0, 0); vy = 0; __step(90); RENDIMIENTO.reinicia(); return {cuadros: n, salto: +(salto * 100).toFixed(2), va: +va.toFixed(1)};
  });
  comprueba(desigual.cuadros === 200 && desigual.salto < .6 && desigual.va > 4, 'con cuadros desiguales no se pierde ninguno y el vuelo va suave (salto en cm): ' + JSON.stringify(desigual));
  // A 120 Hz, andando y volando: sombra nueva en cada cuadro (con la de antes, el cuerpo parpadea), el tiempo del juego es el de verdad y
  // cada cuadro avanza lo que le toca
  const parejo = await p.evaluate(() => {
    const pinta = renderer.render, r = {}; let viejas = 0, van = 0; renderer.render = function (e, c) { if (e === scene) { van++; if (!renderer.shadowMap.needsUpdate) viejas++; renderer.shadowMap.needsUpdate = false; } return pinta.call(renderer, e, c); };
    for (const [n, quien, vuela] of [['anda', 'astreo', 0], ['vuela', 'gardevoir', 1]]) {
      eligePersonaje(quien, null); levitate = false; pos.set(0, floorY(), 30); vel.set(0, 0, 0); vy = 0; camYaw = 0; __hz = 120; keys.Space = !!vuela; __step(vuela ? 200 : 60); keys.Space = false; keys.KeyW = true; __step(150);
      viejas = van = 0; const L = [], t0 = simTime; let a = pos.clone(); for (let i = 0; i < 120; i++) { __hz = (i * 7) % 5 < 3 ? 120 : 60; const s = simTime; __step(1); L.push(Math.hypot(pos.x - a.x, pos.z - a.z) * __hz); a = pos.clone(); }
      let t = 0; for (let i = 0; i < 120; i++) t += 1 / ((i * 7) % 5 < 3 ? 120 : 60); keys.KeyW = false; L.sort((x, y) => x - y);
      r[n] = {van, viejas, desfase: +(Math.abs(simTime - t0 - t) * 1000).toFixed(1), rapidez: [L[6], L[113]].map(x => +x.toFixed(2))};
    }
    renderer.render = pinta; __hz = 60; eligePersonaje('astreo', null); levitate = false; pos.set(0, floorY(), 0); vel.set(0, 0, 0); vy = 0; __step(90); RENDIMIENTO.reinicia(); return r;
  });
  comprueba(Object.values(parejo).every(r => r.van === 120 && !r.viejas && r.desfase < 9 && r.rapidez[1] - r.rapidez[0] < r.rapidez[1] * .08), 'el movimiento es parejo a 120 Hz [sombras viejas, desfase en ms, m/s]: ' + JSON.stringify(parejo));
  // El detalle automático quita trabajo de verdad, y vuelve
  const mide = () => p.evaluate(() => { __dibuja = true; renderer.info.reset(); __step(1); __dibuja = false; return renderer.info.render.triangles; });
  await ve(0, 0, .19, .12); await avanza(160); const entero = await mide();   // con la cámara quieta: si no, se comparan dos vistas distintas
  const niveles = []; for (let i = 0; i < 3; i++) { await p.evaluate(() => { const a = mundo.alivia; mundo.alivia = null; vegetacion.alivia(1); __step(100); mundo.alivia = a; }); niveles.push(await mide()); }   // el detalle baja poco a poco
  await foto('detalle3');
  const vuelve = await p.evaluate(() => { while (mundo.alivia(-1)); return vegetacion.nivel; });
  comprueba(vuelve === 0 && niveles[2] < entero * .75, `el detalle automático baja los triángulos: ${entero}, ${niveles.join(', ')}`);
  // Los árboles no cambian de golpe: con la cámara quieta y acercándose solo el jugador, entre un paso y el siguiente cambia muy poco la imagen
  const cambios = await p.evaluate(() => {
    const W = canvas.width, H = canvas.height, g = renderer.getContext(), ojo = cam.position.clone(), gira = cam.quaternion.clone(), v = player.visible, r = []; let ant = null; __step(260);
    player.visible = false; pos.set(0, floorY(), 30); cam.position.set(0, 3, 30); cam.lookAt(-11.3, 4, 13.5); cam.updateMatrixWorld(); const pelo = []; scene.traverse(o => { if (o.geometry?.attributes?.casilla && o.visible) { pelo.push(o); o.material.visible = false; } });
    for (let k = 0; k <= 22; k++) {
      pos.set(-.565 * k * .5, pos.y, 30 - .825 * k * .5); vegetacion.actualiza(); vegetacion.refresca(true); __dibuja = true; renderer.shadowMap.needsUpdate = false; renderer.render(scene, cam); __dibuja = false;
      const d = new Uint8Array(W * H * 4); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, d); if (ant) { let n = 0; for (let i = 0; i < d.length; i += 16) if (Math.abs(d[i] - ant[i]) + Math.abs(d[i + 1] - ant[i + 1]) + Math.abs(d[i + 2] - ant[i + 2]) > 60) n++; r.push(+(1600 * n / d.length).toFixed(2)); } ant = d;
    }
    pelo.forEach(o => o.material.visible = true); player.visible = v; cam.position.copy(ojo); cam.quaternion.copy(gira); return {peor: Math.max(...r), media: +(r.reduce((a, x) => a + x, 0) / r.length).toFixed(2)};
  });
  comprueba(cambios.peor < 1.1 && cambios.media > 0, 'los árboles no cambian de golpe al acercarse (% de la imagen): ' + JSON.stringify(cambios));
  // Andar, chocar, saltar
  const a = await mio(); await anda(90, .19); const b = await mio();
  comprueba(Math.hypot(b.x - a.x, b.z - a.z) > 3, `camina ${Math.hypot(b.x - a.x, b.z - a.z).toFixed(1)} m en 1,5 s`);
  const salto = await p.evaluate(() => { let m = 0; keys.Space = true; jumpNow(); for (let i = 0; i < 80; i++) { __step(1); m = Math.max(m, pos.y); if (i === 30) { keys.Space = false; waitSpace = false; } } return [m, pos.y]; });
  comprueba(salto[0] > .4 && salto[1] < .01, `salta ${salto[0].toFixed(2)} m y vuelve al suelo`);
  // Paseos al azar por todo el mapa: nunca dentro de un sólido, ni con valores rotos, ni con la cámara bajo tierra
  const paseo = await p.evaluate(() => {
    let s = 5; const az = () => (s = (s * 16807) % 2147483647) / 2147483647, r = {roto: 0, dentro: 0, camara: 0, hondo: 0, lejos: 0};
    for (let k = 0; k < 60; k++) {
      const a = az() * 6.28, d = az() * 70; pos.set(Math.cos(a) * d, 0, Math.sin(a) * d); if (terreno.altura(pos.x, pos.z) < .3) continue; vel.set(0, 0, 0); vy = 0; __step(3);
      for (let j = 0; j < 3; j++) {
        camYaw = az() * 6.28; keys.KeyW = true; keys.ShiftLeft = j === 1;
        for (let i = 0; i < 12; i++) {
          __step(8); const y = bosque.base + pos.y;
          if (![pos.x, pos.y, pos.z, bosque.base, cam.position.y].every(Number.isFinite)) r.roto++;
          for (const q of terreno.cerca(pos.x, pos.z)) { const c = terreno.contacto(q, pos.x, pos.z); if (c.d < q.r - .05 && !(c.alto !== undefined && y >= c.alto - terreno.SUBE - .02)) r.dentro++; }
          if (cam.position.y + bosque.base < terreno.altura(cam.position.x, cam.position.z) - .02) r.camara++;
          if (-terreno.altura(pos.x, pos.z) > .6 && pos.y < .02 && bosque.base < -.6) r.hondo++; r.lejos = Math.max(r.lejos, Math.hypot(pos.x, pos.z));
        }
        keys.KeyW = keys.ShiftLeft = false;
      }
    }
    return r;
  });
  comprueba(!paseo.roto && !paseo.dentro && !paseo.camara && !paseo.hondo && paseo.lejos < 80, `60 paseos sin atravesar nada ni meter la cámara en la tierra (${JSON.stringify(paseo)})`);
  // El personaje con el que se empieza, corriendo: pasos por segundo razonables (que el pie no patine se mira más abajo, en el protagonista)
  const corre = await p.evaluate(() => {
    pos.set(6, 0, 5); vel.set(0, 0, 0); __step(3); camYaw = Math.PI + .9; keys.KeyW = true; __step(50); const f0 = phase; __step(60);
    return {quien: idJugador(), pasos: +((phase - f0) / Math.PI).toFixed(1), va: +vel.length().toFixed(2)};
  });
  comprueba(corre.pasos > 2.5 && corre.pasos < 6 && corre.va > 2, 'corre sin exceso de pasos: ' + JSON.stringify(corre));
  await p.evaluate(() => { camYaw = face - Math.PI + 1.5; __step(1); }); await foto('corre'); await p.evaluate(() => { __step(4); }); await foto('corre2'); await p.evaluate(() => { keys.KeyW = false; __step(30); });
  // Se puede llegar andando del claro a todos los lugares, con Charmander (no pisa el agua honda)
  const ruta = await p.evaluate(() => {
    const P = .5, n = 330, visto = new Uint8Array(n * n), cola = [[n / 2, n / 2]], a = i => (i - n / 2) * P, radio = fichaJugador().cuerpo.radio * .8, hondo = fichaJugador().altura * .42; visto[n / 2 * n + n / 2] = 1;
    const libre = (x, z) => Math.hypot(x, z) < 79 && terreno.altura(x, z) > -hondo && terreno.cerca(x, z).every(s => terreno.contacto(s, x, z).d > s.r + radio);
    for (let q = 0; q < cola.length; q++) { const [i, j] = cola[q], h = terreno.altura(a(i), a(j)); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + u, y = j + v, k = y * n + x; if (x < 0 || y < 0 || x >= n || y >= n || visto[k] || !libre(a(x), a(y)) || (terreno.altura(a(x), a(y)) - h) / P > terreno.PENDIENTE * .95) continue; visto[k] = 1; cola.push([x, y]); } }
    return terreno.LUGARES.map(l => { let ok = false; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (visto[j * n + i] && Math.hypot(a(i) - l.x, a(j) - l.z) < l.r * .8) ok = true; return [l.id, ok]; });
  });
  comprueba(ruta.every(r => r[1]), 'se llega andando a todos los lugares: ' + ruta.map(r => r[0] + (r[1] ? '' : ' (NO)')).join(', '));
  // Camina por los caminos de verdad, con las teclas
  const caminos = await p.evaluate(() => terreno.CAMINOS.map(c => {
    pos.set(c[0][0], 0, c[0][1]); vel.set(0, 0, 0); vy = 0; __step(3); let i = 1, n = 0; keys.KeyW = true;
    while (i < c.length && n++ < 900) { const dx = c[i][0] - pos.x, dz = c[i][1] - pos.z; if (Math.hypot(dx, dz) < (i === c.length - 1 ? 1.8 : .5)) { i++; continue; } camYaw = Math.atan2(-dx, -dz); __step(4); }
    keys.KeyW = false; return i === c.length ? 'bien' : `atascado en ${pos.x.toFixed(1)}, ${pos.z.toFixed(1)}`;
  }));
  comprueba(caminos.every(c => c === 'bien'), 'los caminos se recorren enteros: ' + caminos.join(', '));
  const lugares = await p.evaluate(() => { for (const l of terreno.LUGARES) { pos.set(l.x + 3, 0, l.z + 3); __step(4); } return [bosque.vistos.size, bosque.total, document.getElementById('lugares').textContent]; });
  comprueba(lugares[0] === lugares[1], 'los lugares se descubren: ' + lugares[2]);
  comprueba(await p.evaluate(() => { attack(-1); __step(30); for (const code of ['KeyT', 'KeyJ', 'KeyN', 'KeyQ']) for (const t of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(t, {code, bubbles: true})); __step(5); return !rival.active() && !keys.KeyJ && !paused; }), 'las teclas de combate no hacen nada');

  // Capturas. giro: hacia dónde mira la cámara (0 = al norte, −z)
  await ve(7.5, 5, .5); await anda(20, .9); await foto('camino');
  await p.evaluate(() => { dist = 6; }); await ve(33, 20, -.9, .24); await foto('vado');
  await ve(24, -7.4, -.6, .3); await foto('tronco');
  await ve(10, -35.5, -.95, .16); await foto('laguna');
  await ve(-41.5, -26.7, -1.35, .1); await foto('mirador');
  await ve(-25, 27, 2.35, -.12); await foto('arbol');
  await ve(51.5, 7, -.95, .16); await foto('circulo');
  await p.evaluate(() => { dist = 4.14; });
  await ve(-18, -22, .4, .1); await foto('espesura');
  if (movil) { await p.setViewportSize({width: 412, height: 915}); await p.waitForTimeout(400); await ve(0, 0, .19); await foto('vertical'); await p.setViewportSize({width: 915, height: 412}); await p.waitForTimeout(400); }
  }
  if (trozo === '2') await p.evaluate(() => {   // sin la escena, y en el mismo sitio donde la deja el primer trozo
    document.querySelector('#sinGpu button')?.click(); __step(60); [...document.querySelectorAll('#partida button')].find(b => /sin la/.test(b.textContent)).click(); __step(120);
    pos.set(0, floorY(), 0); vel.set(0, 0, 0); camYaw = .19; face = camYaw + PI; pitch = camPitch = .12; dist = 4.14; __step(60);
  });
  // La historia y el modo prueba: sin él solo está el protagonista, sin nombre; el guion se lo pone; con él salen todos
  const historia = async () => {
    const r = await p.evaluate(async () => {
      const un = () => new Promise(r => setTimeout(r, 40)), botones = () => [...document.querySelectorAll('#menuLista button')].map(b => b.textContent), menu = async () => { togglePause(true); await un(); const b = botones(), pie = document.getElementById('menuPie').textContent; MENU.ir('PERSONAJE'); await un(); const cambia = document.querySelectorAll('#pgPersonaje .flecha').length === 2; togglePause(false); await un(); return {personaje: b.includes('Personaje'), cambia, pie}; };
      const sale = () => gente.lista.filter(v => v.d.id.startsWith('prueba-') && v.esta).length; pos.set(0, floorY(), 0); __step(30);
      const solo = {...await menu(), gente: sale(), nombre: prota.nombre}; document.querySelector('.id').click(); __step(2); solo.quien = idJugador();
      const g = leeGuion('ESCENA a\n[nombre Lumo]\nPROTA: Hola, {prota}.\n[sin nombre]\nPROTA: Hola, {prota}. {prota}, ven.', []), dice = []; GUION.escenas['prueba-nombre'] = g.escenas.a; prota.ponPrueba(true); __step(60);
      const v = gente.lista.find(v => v.d.id === 'prueba-cartel'); dialogo.abre(v, 'prueba-nombre'); for (let i = 0; i < 2; i++) { dice.push(dialogo.linea.quien + ': ' + dialogo.linea.texto); dialogo.pulsa(); dialogo.pulsa(); } __step(60); delete GUION.escenas['prueba-nombre'];
      prota.bautiza('Lumo'); const con = {...await menu(), gente: sale(), nombre: prota.nombre, guarda: JSON.parse(localStorage.getItem('aventura-partida')).prueba}; prota.bautiza('');
      const quita = {}; eligePersonaje('gardevoir', null); prota.ponPrueba(false); quita.quien = idJugador(); quita.carga = partida.revisa({juego: 'aventura', version: 1, personaje: 'gardevoir'}).personaje; quita.conPrueba = partida.revisa({juego: 'aventura', version: 1, personaje: 'gardevoir', prueba: true}).personaje; prota.ponPrueba(true); __step(60);
      return {solo, dice, con, quita, errores: g.errores};
    });
    comprueba(r.solo.personaje && !r.solo.cambia && !r.solo.gente && r.solo.quien === 'astreo' && r.solo.nombre === '' && !/Astreo/.test(r.solo.pie) && r.con.personaje && r.con.cambia && r.con.gente > 1 && /^Lumo, /.test(r.con.pie) && r.con.guarda === true && r.quita.quien === 'astreo' && r.quita.carga === 'astreo' && r.quita.conPrueba === 'gardevoir', 'el modo prueba enseña a todos, y sin él solo está el protagonista: ' + JSON.stringify(r));
    // La evolución: solo se ofrece en modo prueba; se ve entera, o se salta, y deja al jugador en su nueva forma, en el mismo sitio y sin nada suelto
    const evo = await p.evaluate(async () => {
      const era = prota.prueba, un = () => new Promise(r => setTimeout(r, 40)), boton = async () => { togglePause(true, 'PERSONAJE'); await un(); const n = document.querySelectorAll('[data-evo]').length; togglePause(false); await un(); return n; };   // el menú se dibuja un instante después de abrirse
      prota.ponPrueba(false); eligePersonaje('astreo', null); const sin = await boton(); prota.ponPrueba(true); const con = await boton(), x = pos.x, z = pos.z, quedan = [], r = [];
      for (const salta of [true, false]) { eligePersonaje('astreo', null); __step(4); const va = EVOLUCION.empieza('astraver'); __step(60); const visto = cine.activa && !player.visible && idJugador() === 'astreo'; if (salta) cine.salta(); else for (let i = 0; i < 40 && cine.activa; i++) __step(30); __step(4); r.push(va && visto && !cine.activa && !EVOLUCION.activa && player.visible && partida.activa && idJugador() === 'astraver' && Math.hypot(pos.x - x, pos.z - z) < .5); quedan.push(scene.children.length); }
      const g = leeGuion('ESCENA a\n[evoluciona astraver]\nX: ya'); eligePersonaje('astreo', null); prota.ponPrueba(era); return [sin, con, ...r, g.errores.length, g.escenas.a.pasos[0].t, quedan[1] - quedan[0]];
    });
    comprueba(evo[0] === 0 && evo[1] === 1 && evo[2] && evo[3] && !evo[4] && evo[5] === 'evoluciona' && evo[6] <= 0, 'evoluciona: escena entera y saltada [botón sin prueba, con prueba, saltada, entera, errores, orden, objetos que se quedan de más]: ' + JSON.stringify(evo));
    // Compañero, puntería y puzle: con lo de prueba del guion. Le sigue andando, aparece si se aleja, y las dos luces a la vez terminan el puzle
    const viaje = await p.evaluate(async () => {
      const era = prota.prueba, r = {}, va = (x, z) => { cine.sitio(x, z, true); __step(30); }, v = n => gente.lista.find(v => v.d.id === n), mirar = o => { face = Math.atan2(o.x - pos.x, o.z - pos.z); fwd.set(Math.sin(face), 0, Math.cos(face)); __step(3); };
      eligePersonaje('astreo', null); prota.ponPrueba(true); va(-46, 62); COMPAÑIA.pon('Charmander'); __step(20); r.quien = COMPAÑIA.quien?.nombre; camYaw = -PI / 2; keys.KeyW = true; __step(150); keys.KeyW = false; __step(90); r.sigue = COMPAÑIA.quien.lejos; va(-20, 58); __step(20); r.lejos = COMPAÑIA.quien.lejos;
      va(-44.5, 63.4); mirar(v('prueba-monton')); r.coge = dialogo.usa(dialogo.cerca) && LANZA.lleva; __step(40); const b = v('prueba-sello-b');
      for (let i = 0; i < 60; i++) { const dx = b.x - cam.position.x, dz = b.z - cam.position.z, f = cam.getWorldDirection(vec()), y = Math.atan2(dx, dz) - Math.atan2(f.x, f.z), q = Math.atan2(b.y + .3 - bosque.base - cam.position.y, Math.hypot(dx, dz)) - Math.asin(f.y); camYaw += Math.atan2(Math.sin(y), Math.cos(y)) * .4; pitch = clamp(pitch - q * .4, -.49, 1.04); __step(1); }
      r.apunta = !!LANZA.meta; dialogo.usa(dialogo.cerca); __step(90); r.da = b.queda > 0; const a = v('prueba-sello-a'); va(-43.5, 63.7); mirar(a); r.toca = dialogo.usa(dialogo.cerca); for (let i = 0; i < 20 && !dialogo.con; i++) __step(15);
      r.fin = dialogo.escena; r.nota = partida.recuerda('prueba-luces'); dialogo.cierra(); __step(5); COMPAÑIA.pon(null); partida.anota('prueba-luces', undefined); prota.ponPrueba(era); __step(5); r.solo = !COMPAÑIA.quien;
      const g = leeGuion('ESCENA a\n[acompaña Fulano]\n[meta Ve allá en 3, -4]\nX: ya\n[se queda Fulano]'); r.guion = JSON.stringify([g.errores.length, g.escenas.a.pasos[0].quien, g.escenas.a.pasos[1].texto, g.escenas.a.pasos[1].sitio, g.escenas.a.pasos[3].si]); return r;
    });
    comprueba(viaje.quien === 'Charmander' && viaje.sigue < 3 && viaje.lejos < 4 && viaje.solo, 'el compañero sigue al jugador y aparece si se aleja: ' + JSON.stringify(viaje));
    comprueba(viaje.coge && viaje.apunta && viaje.da && viaje.toca && viaje.fin === 'prueba-luces-fin' && viaje.nota === true && viaje.guion === '[0,"Fulano","Ve allá",[3,-4],false]', 'lanzar con mira y puzle de luces: ' + JSON.stringify(viaje));
    comprueba(!r.errores.length && r.dice[0] === 'Lumo: Hola, Lumo.' && r.dice[1] === '???: Hola. Ven.', 'el guion le pone y le quita el nombre: ' + JSON.stringify(r.dice)); await p.evaluate(() => prota.bautiza('Astreo'));
    await p.evaluate(() => togglePause(true)); await p.waitForTimeout(100); await p.evaluate(() => [...document.querySelectorAll('#menuLista button')].find(b => b.textContent === 'Ajustes').click()); await p.waitForTimeout(450); await p.evaluate(() => { MENU.capitulo('Pruebas'); document.getElementById('verNombre').scrollIntoView({block: 'center'}); }); await p.waitForTimeout(100); await foto('modo-prueba');
    comprueba(await p.evaluate(() => { const a = document.getElementById('verPrueba'), b = document.getElementById('verNombre'), ve = e => { const r = e.getBoundingClientRect(); return e.checkVisibility() && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; }, r = [ve(a), ve(b), a.value === '1', b.value === 'Astreo']; a.value = '0'; a.onchange({target: a}); r.push(!prota.prueba, !b.checkVisibility()); a.value = '1'; a.onchange({target: a}); r.push(prota.prueba, b.checkVisibility()); togglePause(false); return r.every(Boolean); }), 'el modo prueba se enciende y se apaga en Ajustes');
  };
  if (tramo(2)) {
  await historia();
  // El protagonista: empieza siendo Astreo; quieto de frente, corriendo, saltando y de cerca, y lo mismo Astraver
  for (const quien of ['astreo', 'astraver']) {
    if (quien === 'astraver') await p.evaluate(() => document.querySelector('.id').click());
    const r = await p.evaluate(quien => {
      const yo = actorJugador(), f = fichaJugador(); pos.set(0, floorY(), 0); vel.set(0, 0, 0); vy = 0; face = .19; __step(70);
      const caja = new T.Box3(), v = vec(), m = yo.getMesh(), hueso = n => m.skeleton.bones.find(b => b.name === n).getWorldPosition(vec()), pie = l => hueso((quien === 'astreo' ? 'Dedos' : 'Pie') + l), manos = () => Math.min(hueso('ManoI').y, hueso('ManoD').y) / f.altura, espalda = () => { const a = hueso('Cadera'), b = hueso('Pecho'); return (b.y - a.y) / a.distanceTo(b); };
      m.skeleton.update(); for (let i = 0; i < m.geometry.attributes.position.count; i += 3) caja.expandByPoint(m.applyBoneTransform(i, v.fromBufferAttribute(m.geometry.attributes.position, i)).applyMatrix4(m.matrixWorld));
      // el pie apoyado no patina: se mueve mucho menos que el cuerpo
      pos.set(6, floorY(), 5); vel.set(0, 0, 0); __step(3); camYaw = Math.PI + .9; keys.KeyW = true; __step(35); let fijo = 0, anda = 0, bajan = 9, recta = 0; const sale = pos.clone(); for (let i = 0; i < 60; i++) { const a = [pie('I'), pie('D')], q = pos.clone(), base = Math.min(a[0].y, a[1].y); __step(1); bajan = Math.min(bajan, manos()); recta += espalda() / 60; const b = [pie('I'), pie('D')], paso = Math.hypot(pos.x - q.x, pos.z - q.z), k = a[0].y < a[1].y ? 0 : 1; if (base < f.altura * (quien === 'astreo' ? .027 : .09)) { anda += paso; fijo += Math.hypot(b[k].x - a[k].x, b[k].z - a[k].z); } }
      const avanza = +Math.hypot(pos.x - sale.x, pos.z - sale.z).toFixed(1); keys.KeyW = false; __step(50); const depie = [manos(), espalda()].map(v => +v.toFixed(2));
      return {soy: idJugador() === quien, alto: +(caja.max.y - caja.min.y).toFixed(3), altura: f.altura, avanza, patina: +(fijo / anda).toFixed(2), corre: [+bajan.toFixed(2), +recta.toFixed(2)], depie};
    }, quien);
    comprueba(r.soy && Math.abs(r.alto - r.altura) < r.altura * .06 && r.avanza > r.altura && r.patina < .6 && r.depie[0] > .15 && r.depie[1] > .8 && (quien === 'astreo' ? r.corre[0] < .12 && r.corre[1] < .6 : r.corre[0] > .15), 'protagonista (el pequeño corre a cuatro patas y se pone de pie al parar): ' + JSON.stringify(r));
    // Salto: coge impulso, estira, encoge, busca el suelo y amortigua. Sin giros imposibles entre dos cuadros ni pies bajo tierra, parado y corriendo
    for (const corre of [false, true]) {
      const s = await p.evaluate(corre => {
        const yo = actorJugador(), f = fichaJugador(), B = yo.getMesh().skeleton.bones.filter(b => !/Cuerno|Punta|Antena|Aleta/.test(b.name)), h = n => B.find(b => b.name === n).getWorldPosition(vec()), q = new T.Quaternion();
        pos.set(corre ? 7 : 0, floorY(), corre ? 5 : 0); vel.set(0, 0, 0); vy = 0; __step(60); if (corre) { camYaw = .9; keys.KeyW = true; __step(40); }
        const talla = () => h('Cabeza').y - Math.min(h('PieI').y, h('PieD').y), r = {alto: 0, gira: 0, hundido: 9, normal: talla() / f.altura, agacha: 9, estira: 0, amortigua: 9}, antes = new Map(); let sale = 0, cae = 0;
        keys.Space = true; jumpNow();
        for (let i = 0; i < 90; i++) {
          __step(1); const y = pos.y - floorY(), t = talla() / f.altura; r.alto = Math.max(r.alto, y); if (y > .02 && !sale) sale = i; if (sale && y <= .005 && !cae) cae = i;
          for (const b of B) { b.getWorldQuaternion(q); const a = antes.get(b); if (a) { const g = 2 * Math.acos(Math.min(1, Math.abs(a.dot(q)))) * 180 / PI; if (g > r.gira) { r.gira = Math.round(g); r.hueso = b.name + ' ' + i; } } antes.set(b, q.clone()); }
          r.hundido = Math.min(r.hundido, (Math.min(h('DedosI').y, h('DedosD').y) - 0) / f.altura);
          if (!sale) r.agacha = Math.min(r.agacha, t); else if (!cae) r.estira = Math.max(r.estira, t); else if (i < cae + 25) r.amortigua = Math.min(r.amortigua, t);
        }
        keys.Space = waitSpace = keys.KeyW = false; __step(40); for (const k in r) if (typeof r[k] === 'number') r[k] = +r[k].toFixed(3); return {...r, sale, cae};
      }, corre);
      comprueba(s.alto > .5 && s.gira < 95 && s.hundido > -.03 && s.sale > 1 && s.sale < 9 && s.cae > s.sale + 15 && (corre || s.agacha < s.normal - .02 && s.estira > s.normal + .01 && s.amortigua < s.normal - .03), `salto de ${quien}${corre ? ' corriendo' : ''}: ` + JSON.stringify(s));
    }
    if (quien === 'astraver') { await p.evaluate(() => { dist = 4.4; pos.set(0, floorY(), 0); vel.set(0, 0, 0); __step(30); camYaw = face - PI + 1.4; __step(30); keys.Space = true; jumpNow(); __step(5); }); await foto('salto1'); for (const [i, n] of [[2, 5], [3, 15], [4, 24], [5, 7]]) { await avanza(n); await foto('salto' + i); } await p.evaluate(() => { keys.Space = waitSpace = false; __step(40); dist = 3.2; }); }
    const cerca = quien === 'astreo' ? 1.5 : 3.2;
    await p.evaluate(d => { dist = d; }, cerca); await ve(0, 0, .19, .12); await p.evaluate(() => { camYaw = .19 + PI + .5; __step(40); }); await foto('prota-' + quien);
    await p.evaluate(() => { camYaw = .19; keys.KeyW = true; __step(50); }); await foto('prota-corre-' + quien);
    await p.evaluate(() => { keys.Space = true; jumpNow(); __step(16); keys.Space = waitSpace = false; }); await foto('prota-salta-' + quien); await p.evaluate(() => { keys.KeyW = false; __step(60); dist = 4.14; });
  }
  for (let i = 0; i < 4; i++) {
    await p.evaluate(() => { document.querySelector('.id').click(); }); await ve(-1, 1, .19); const e = await mio();
    comprueba(e.ok, `${await p.evaluate(() => idJugador())} funciona en el bosque`);
    if (i === 0 || i === 2) await foto('otro' + i);
  }
  // Agua: quien la cruza levanta olas y gotas, cuanto más grande más; quien flota encima hace ondas; luego se calma sola
  const olas = {};
  for (const quien of ['charmander', 'regigigas', 'gardevoir']) {
    for (let i = 0; i < 9 && await p.evaluate(() => idJugador()) !== quien; i++) { await p.evaluate(() => document.querySelector('.id').click()); await avanza(5); }
    olas[quien] = await p.evaluate(quien => {
      const flota = quien === 'gardevoir', x = flota ? 21 : terreno.rioX(18) - 3.4, z = flota ? -40 : 18; let alto = 0, gotas = 0;
      pos.set(x, floorY(), z); vel.set(0, 0, 0); vy = 0; face = Math.PI / 2; camYaw = -Math.PI / 2; pitch = camPitch = quien === 'charmander' ? .3 : .42; __step(8);
      const mira = n => { for (let i = 0; i < n; i++) { __step(2); const m = agua.mide(); alto = Math.max(alto, m.alto); gotas = Math.max(gotas, m.gotas); } };
      if (flota) mira(60); else { keys.KeyW = true; mira(quien === 'regigigas' ? 48 : 32); }
      return {alto: +alto.toFixed(3), gotas};
    }, quien);
    await foto('agua-' + quien); await p.evaluate(() => { keys.KeyW = false; camYaw += .9; __step(20); });
    if (quien === 'gardevoir') { await p.evaluate(() => { keys.KeyW = true; keys.ShiftLeft = true; camYaw = .5; __step(40); }); await foto('estela'); await p.evaluate(() => { keys.KeyW = keys.ShiftLeft = false; __step(10); }); }
    if (quien === 'regigigas') { await p.evaluate(() => { pos.set(terreno.rioX(18), floorY(), 18); __step(20); keys.Space = true; jumpNow(); for (let i = 0; i < 200 && (i < 20 || pos.y > .02); i++) { __step(1); if (i === 20) keys.Space = waitSpace = false; } __step(9); }); await foto('salpica'); }
  }
  const calma = await p.evaluate(() => { pos.set(0, 0, 0); __step(700); return agua.mide(); });
  comprueba(olas.charmander.alto > .03 && olas.regigigas.alto > olas.charmander.alto * 1.6 && olas.regigigas.gotas > 5 && olas.gardevoir.alto > .03 && calma.alto < .01, 'olas en el agua: ' + JSON.stringify({...olas, calma: +calma.alto.toFixed(4)}));
  // Volar: subir hasta el techo, quedarse, cruzar por encima de los árboles y bajar
  for (let i = 0; i < 9 && !await p.evaluate(() => fichaJugador().capacidades.vuela); i++) { await p.evaluate(() => document.querySelector('.id').click()); await avanza(5); }
  await ve(0, 0, .19, .3);
  const vuelo = await p.evaluate(() => {
    const alto = () => bosque.base + pos.y, r = {quien: idJugador()};
    keys.Space = true; jumpNow(); __step(420); r.techo = alto(); keys.Space = waitSpace = false; __step(120); r.queda = alto();
    keys.KeyW = true; const x = pos.x, z = pos.z; camYaw = 2.2; __step(240); keys.KeyW = false; __step(30); r.cruza = Math.hypot(pos.x - x, pos.z - z); r.sigue = alto(); return r;
  });
  comprueba(vuelo.techo > 34 && vuelo.techo < 39 && Math.abs(vuelo.queda - vuelo.techo) < 1.5 && vuelo.cruza > 15 && Math.abs(vuelo.sigue - vuelo.queda) < 1, 'vuela: ' + JSON.stringify(vuelo));
  await foto('alto');
  // Volando deprisa, en curva y frenando, con los dos que levitan: el cuerpo se tumba, y la cola sigue entera lejos del centro
  for (const quien of ['mewtwo', 'gardevoir']) {
    for (let i = 0; i < 9 && await p.evaluate(() => idJugador()) !== quien; i++) { await p.evaluate(() => document.querySelector('.id').click()); await avanza(5); }
    const v = await p.evaluate(() => {
      pos.set(20, 0, 30); vel.set(0, 0, 0); vy = 0; __step(4); keys.Space = true; jumpNow(); __step(110); keys.Space = waitSpace = false; __step(60);
      dist = 3.2; camYaw = 2.2; pitch = .2; keys.KeyW = true; __step(100); const r = {va: +vel.length().toFixed(1), alto: +pos.y.toFixed(1)};
      if (hero.chain && idJugador() === 'mewtwo') { const q = hero.chain.map(b => b.getWorldPosition(vec())); r.cola = +Math.max(...q.map(x => x.distanceTo(pos))).toFixed(2); r.tramo = +Math.max(...q.slice(1).map((x, i) => x.distanceTo(q[i]))).toFixed(2); }
      camYaw = face - Math.PI + 1.35; __step(1); return r;
    });
    await foto('vuela-' + quien); await p.evaluate(() => { __step(18); }); await foto('curva-' + quien);
    await p.evaluate(() => { keys.KeyW = false; __step(9); }); await foto('frena-' + quien); await p.evaluate(() => { __step(150); }); await foto('flota-' + quien);
    comprueba(v.va > 4 && v.alto > 2.5 && !(v.cola > 3) && !(v.tramo > .5), `${quien} vuela deprisa y sigue entero: ` + JSON.stringify(v));
  }
  await p.evaluate(() => { dist = 4.14; keys.Space = true; __step(330); keys.Space = waitSpace = false; __step(30); });
  await p.evaluate(() => { pos.set(0, pos.y, 0); __step(4); camYaw = 2.4; pitch = .5; bosque.baja(true); __step(140); bosque.baja(false); __step(40); }); await foto('vuelo');
  const tri = await p.evaluate(() => { __dibuja = true; renderer.info.reset(); __step(1); __dibuja = false; return renderer.info.render.triangles; });
  const baja = await p.evaluate(() => { const a = bosque.base + pos.y; bosque.baja(true); __step(500); bosque.baja(false); __step(60); return [a, pos.y - floorY(), levitate]; });
  comprueba(baja[0] > 8 && baja[1] < .1 && !baja[2], `baja volando desde ${baja[0].toFixed(1)} m y se posa (${baja[1].toFixed(2)}); desde el aire, ${tri} triángulos`);
  const doble = await p.evaluate(() => {   // dos toques de Espacio levantan el vuelo, y otros dos bajan hasta el suelo
    const e = t => dispatchEvent(new KeyboardEvent(t, {code: 'Space', bubbles: true})), dos = () => { e('keydown'); __step(4); e('keyup'); __step(5); e('keydown'); __step(8); e('keyup'); }, alto = () => +(pos.y - floorY()).toFixed(2);
    dos(); __step(90); const a = alto(); dos(); __step(240); return [a, alto(), levitate];
  });
  comprueba(doble[0] > .6 && doble[1] < .05 && !doble[2], 'dos toques de Espacio vuelan y otros dos bajan al suelo: ' + JSON.stringify(doble));
  await p.evaluate(() => togglePause(true)); await foto('pausa'); await p.evaluate(() => togglePause(false));
  // Hablar: con las teclas en PC y tocando la pantalla en el móvil
  const tecla = c => p.evaluate(c => { for (const t of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(t, {code: c, bubbles: true, cancelable: true})); __step(2); }, c);
  const toca = async (sel, k = 0) => { const q = await p.evaluate(([s, k]) => { const r = document.querySelectorAll(s)[k]?.getBoundingClientRect(); return r && [r.x + r.width / 2, r.y + r.height / 2]; }, [sel, k]); if (q) await p.touchscreen.tap(...q); await avanza(2); };
  const charla = () => p.evaluate(() => ({con: dialogo.con?.d.id ?? null, escena: dialogo.escena, quien: dialogo.linea?.quien, dice: dialogo.linea?.texto, opciones: dialogo.opciones?.map(o => o.texto) ?? null, letras: dialogo.letras, caja: !document.getElementById('dialogo').hidden, aviso: document.getElementById('hablar').hidden ? '' : document.getElementById('hablar').textContent}));
  const junto = (id, d = 1.05) => p.evaluate(([id, d]) => { const v = gente.lista.find(v => v.d.id === id), libre = a => { const x = v.x + Math.sin(a) * d, z = v.z + Math.cos(a) * d; return terreno.cerca(x, z).every(s => s === v.choca || s.r <= 0 || terreno.contacto(s, x, z).d > s.r + .35); }, a = [0, .8, -.8, 1.6, -1.6, 2.4, -2.4, 3.1].map(g => v.casa + g).find(libre) ?? v.casa; vel.set(0, 0, 0); vy = 0; pos.set(v.x + Math.sin(a) * d, floorY(), v.z + Math.cos(a) * d); face = a + Math.PI; camYaw = a + .5; pitch = .2; __step(60); }, [id, d]);
  const pasa = async () => { await avanza(3); await (movil ? toca('#dialogoTexto') : tecla('KeyE')); };
  const hasta = async (cond, n = 24) => { let c = await charla(); while (n-- && !cond(c) && c.con) { await pasa(); await avanza(4); c = await charla(); } return c; };
  const responde = async k => { await avanza(20); await (movil ? toca('#dialogoOpciones button', k) : tecla('Digit' + (k + 1))); await avanza(2); };
  const cuenta = await p.evaluate(() => {
    const g = leeGuion('ESCENA a\n[olvida puntos]\n[suma puntos 2]\n[suma puntos]\n[si puntos >= 3 -> b]\nX: mal\nESCENA b\n[si puntos < 3 -> a]\nX: bien'), v = gente.lista.find(v => v.d.id === 'prueba-cartel'); Object.assign(GUION.escenas, {'prueba-suma': g.escenas.a, b: g.escenas.b});
    dialogo.abre(v, 'prueba-suma'); const r = [g.errores.length, dialogo.linea?.texto, partida.recuerda('puntos')]; dialogo.cierra(); partida.anota('puntos', undefined); delete GUION.escenas['prueba-suma']; delete GUION.escenas.b; __step(60); return r;
  });
  comprueba(!cuenta[0] && cuenta[1] === 'bien' && cuenta[2] === 3, 'el guion suma y compara: ' + JSON.stringify(cuenta));
  const viejo = await p.evaluate(() => {   // un objeto invisible en el árbol viejo se alcanza desde fuera del tronco
    const g = leeGuion('OBJETO x\nsitio: -36, 38\nhabla: y\nESCENA y\n(a)'); const s = terreno.cerca(-36, 38).find(s => s.r > 1.5); return [g.errores.length, s.r, terreno.contacto(s, -36, 38).d];
  });
  comprueba(!viejo[0] && viejo[2] < viejo[1], 'el árbol viejo está donde dice el mapa: ' + JSON.stringify(viejo));
  const sitios = await p.evaluate(() => gente.lista.map(v => { const mal = []; if (terreno.altura(v.x0, v.z0) < .1) mal.push('agua'); for (const s of terreno.cerca(v.x0, v.z0)) if (s !== v.choca && s.r > 0 && !gente.lista.some(o => o.choca === s) && terreno.contacto(s, v.x0, v.z0).d < s.r + v.radio + .2) mal.push('choca'); if (terreno.dCamino(v.x0, v.z0) < .9) mal.push('camino'); return [v.d.id, mal.join(' ')]; }));
  comprueba(sitios.length > 0 && sitios.every(s => !s[1]), 'los personajes y objetos caben donde están: ' + JSON.stringify(sitios));
  // Pasear: se mueven por su zona sin salirse ni chocar, se paran con el jugador cerca, y «pasea: no» los deja quietos
  const pasean = await p.evaluate(() => {
    pos.set(0, floorY(), -7); vel.set(0, 0, 0); __step(20); const l = gente.lista.filter(v => v.ficha), r = l.map(() => ({lejos: 0, anda: 0, corre: 0, mal: 0}));
    for (let k = 0; k < 300; k++) { __step(10); l.forEach((v, i) => { r[i].lejos = Math.max(r[i].lejos, Math.hypot(v.x - v.x0, v.z - v.z0)); r[i].anda += v.va / 6; r[i].corre = Math.max(r[i].corre, v.va); if (terreno.cerca(v.x, v.z).some(s => s !== v.choca && s.r > 0 && terreno.contacto(s, v.x, v.z).d < s.r + v.radio) || Math.abs(v.sitio.position.y - Math.max(terreno.altura(v.x, v.z), v.flota ? .02 : -.05)) > .02 && v.va) r[i].mal++; }); }
    const antes = l.map(v => v.pasea); l.forEach(v => { v.pasea = 0; v.va = 0; }); const a = l.map(v => [v.x, v.z]); __step(900); const quietos = l.every((v, i) => v.x === a[i][0] && v.z === a[i][1]); l.forEach((v, i) => v.pasea = antes[i]);
    return {quietos, limite: antes, r: r.map(o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, +v.toFixed(2)])))};
  });
  comprueba(pasean.quietos && pasean.r.every((o, i) => o.anda > 2 && o.lejos > .5 && o.lejos <= pasean.limite[i] + .15 && !o.mal), 'los personajes pasean por su zona, y se pueden dejar quietos: ' + JSON.stringify(pasean));
  // Lo que no se ve no se dibuja, y vuelve en cuanto se mira
  const seDibuja = await p.evaluate(() => {
    pos.set(3, floorY(), -4); vel.set(0, 0, 0); __step(5); const v = gente.lista.find(v => v.d.id === 'prueba-gardevoir'), cuantos = () => vegetacion.capas.reduce((s, k) => s + k.a.count + (k.b?.count || 0) + (k.t?.count || 0), 0), todos = vegetacion.capas.filter(k => k.arbol).reduce((s, k) => s + k.n, 0), arboles = () => vegetacion.capas.filter(k => k.arbol).reduce((s, k) => s + new Set([k.a, k.b, k.t].flatMap(o => Array.from({length: o.count}, (_, j) => o.instanceMatrix.array[j * 16 + 12] + ',' + o.instanceMatrix.array[j * 16 + 14]))).size, 0);   // el que se está fundiendo está en dos listas, pero es uno
    const mira = g => { camYaw = Math.atan2(pos.x - v.x, pos.z - v.z) + g; pitch = camPitch = .16; __step(1); }; mira(0); __step(40); mira(0); __step(40); const de = v.sitio.visible, n1 = arboles(); mira(Math.PI); __step(40); const espalda = v.sitio.visible, n2 = arboles();
    let cuadros = 0; mira(0); while (!v.sitio.visible && cuadros++ < 30) __step(1); return {de, espalda, cuadros, arboles: [n1, n2, todos]};
  });
  comprueba(seDibuja.de && !seDibuja.espalda && seDibuja.cuadros < 25 && seDibuja.arboles[0] < seDibuja.arboles[2] * .5, 'solo se dibuja lo que se mira: ' + JSON.stringify(seDibuja));
  for (const quien of ['astraver', 'astreo']) {
    await p.evaluate(q => { eligePersonaje(q, null); dist = 4.14; }, quien); await junto('prueba-charmander'); const antesDe = await charla();
    if (quien === 'astreo') await foto('hablar');
    await (movil ? toca('#hablar') : tecla('KeyE')); await avanza(12); const empieza = await charla();
    if (quien === 'astreo') await foto('dialogo-escribe');
    comprueba(/Hablar/.test(antesDe.aviso) && empieza.con === 'prueba-charmander' && empieza.caja && empieza.letras > 2 && empieza.letras < empieza.dice.length, `${quien} habla: ` + JSON.stringify(empieza));
    await avanza(160); await foto('dialogo-' + quien);
    // Los dos en pantalla, por encima de la caja, mirándose; andar no hace nada
    const plano = await p.evaluate(() => {
      const caja = document.getElementById('dialogo').getBoundingClientRect(), v = dialogo.con, f = fichaJugador(), en = (x, y, z) => { const q = vec(x, y, z).project(cam); return [+((q.x + 1) / 2 * innerWidth).toFixed(), +((1 - q.y) / 2 * innerHeight).toFixed()]; }, ang = a => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
      const yo = en(pos.x, pos.y + f.altura * .85, pos.z), otro = en(v.x, v.y - bosque.base + v.flota + v.alto * .85, v.z), x = pos.x, z = pos.z;
      document.body.dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyW', bubbles: true})); __step(30); document.body.dispatchEvent(new KeyboardEvent('keyup', {code: 'KeyW', bubbles: true}));
      return {yo, otro, caja: Math.round(caja.top), meMira: +ang(Math.atan2(pos.x - v.x, pos.z - v.z) - v.cara).toFixed(2), leMiro: +ang(Math.atan2(v.x - pos.x, v.z - pos.z) - face).toFixed(2), anda: +Math.hypot(pos.x - x, pos.z - z).toFixed(3), ancho: innerWidth, bajoTierra: cam.position.y + bosque.base < terreno.altura(cam.position.x, cam.position.z)};
    });
    comprueba([plano.yo, plano.otro].every(q => q[0] > 20 && q[0] < plano.ancho - 20 && q[1] > 5 && q[1] < plano.caja) && plano.meMira < .15 && plano.leMiro < .15 && plano.anda < .02 && !plano.bajoTierra, 'la cámara ve a los dos: ' + JSON.stringify(plano));
    const elige = await hasta(c => c.opciones); await avanza(4); if (quien === 'astreo') await foto('respuestas');
    comprueba(elige.opciones?.length === 3, 'da a elegir: ' + JSON.stringify(elige.opciones));
    if (quien === 'astraver') {
      const cabe = await p.evaluate(() => { const r = document.getElementById('dialogo').getBoundingClientRect(); return r.top > 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; });
      await responde(1); const narra = await charla(), sale = await p.evaluate(() => { __step(60); const v = gente.lista.find(v => v.d.id === 'prueba-piedra'); return [v.esta, v.puesto, v.choca.r > 0, JSON.parse(localStorage.getItem('aventura-partida')).historia['prueba-piedra']]; });
      comprueba(cabe && narra.escena === 'prueba-aparece' && narra.quien === '' && sale.every(Boolean), 'una respuesta hace aparecer la piedra y se guarda: ' + JSON.stringify([narra.dice, ...sale]));
      const otra = await hasta(c => c.opciones); await p.evaluate(() => togglePause(true)); await avanza(5); await p.evaluate(() => togglePause(false)); await avanza(5);
      comprueba(/desaparezca/.test(otra.opciones[1]) && (await charla()).opciones?.length === 3, 'las respuestas cambian según lo que se recuerda, y pausar no corta la conversación');
      await responde(2); await hasta(c => !c.con); await avanza(60);
    } else {
      await responde(0); const mia = await charla(); comprueba(mia.quien === 'Astreo' && mia.dice === 'Esto lo digo yo.', 'el protagonista también habla: ' + JSON.stringify([mia.quien, mia.dice]));
      await hasta(c => c.opciones); await responde(2); await hasta(c => !c.con); await avanza(60);
    }
    const fin = await p.evaluate(() => { const x = pos.x, z = pos.z; camYaw = face; keys.KeyW = true; __step(40); keys.KeyW = false; __step(10); return {con: !!dialogo.con, caja: document.getElementById('dialogo').hidden, clase: document.body.classList.contains('hablando'), anda: +Math.hypot(pos.x - x, pos.z - z).toFixed(1)}; });
    comprueba(!fin.con && fin.caja && !fin.clase && fin.anda > .5, 'al terminar se vuelve a andar: ' + JSON.stringify(fin));
  }
  await p.evaluate(() => { eligePersonaje('astreo', null); }); await junto('prueba-piedra', .9); await (movil ? toca('#hablar') : tecla('KeyE')); await hasta(c => c.opciones); await avanza(10); await foto('piedra'); await responde(0); await hasta(c => !c.con); await avanza(30);
  await junto('prueba-gardevoir', 1.3); await foto('hablar-gardevoir'); await (movil ? toca('#hablar') : tecla('KeyE')); await avanza(90); await foto('dialogo-gardevoir'); await pasa(); await pasa(); const cambia = await charla();
  comprueba(cambia.escena === 'prueba-gardevoir-piedra', 'lo que se hace en un sitio cambia lo que dicen en otro: ' + JSON.stringify([cambia.escena, cambia.dice])); await hasta(c => !c.con); await avanza(30);
  await p.evaluate(() => { window.__alivia = mundo.alivia; mundo.alivia = null; vegetacion.alivia(1); }); await junto('prueba-gardevoir', 1.3); await (movil ? toca('#hablar') : tecla('KeyE')); await avanza(90); await p.evaluate(() => { const v = dialogo.con, g = v.cara + .45, ojo = vec(v.x, v.y - bosque.base + v.flota + v.alto * .87, v.z); window.__plano = mundo.plano; mundo.plano = (dt, mira) => { mira.copy(ojo); cam.position.set(ojo.x + Math.sin(g) * .75, ojo.y + .03, ojo.z + Math.cos(g) * .75); }; __step(2); v.mallas.forEach(q => q.m.geometry = q.geos[2]); }); await foto('ojos-gardevoir'); const ligeras = await p.evaluate(() => gente.lista.find(v => v.d.id === 'prueba-gardevoir').mallas.map(q => q.geos.map(g => g.drawRange.count / 3).concat(q.geos[0].userData.sombra[1] / 3)));
  comprueba(ligeras.every(l => l.every((n, i) => !i || i > 4 || n < l[i - 1]) && l[5] < l[0] * .5), 'las mallas de lejos y la sombra son más ligeras: ' + JSON.stringify(ligeras)); await p.evaluate(() => { mundo.plano = __plano; vegetacion.alivia(-1); mundo.alivia = __alivia; }); await hasta(c => !c.con); await avanza(30);
  await junto('prueba-cartel', .9); await foto('cartel'); await p.evaluate(() => { camYaw = gente.lista.find(v => v.d.id === 'prueba-cartel').cara + .35; dist = 1.7; __step(60); }); await foto('cartel-cerca'); await p.evaluate(() => { dist = 4.14; __step(30); });
  if (movil) {   // el móvil de pie: el aviso y la caja caben, y se ve a los dos
    await p.setViewportSize({width: 412, height: 915}); await p.waitForTimeout(700); await avanza(30); await junto('prueba-charmander'); await foto('vertical-hablar');
    const libre = await p.evaluate(() => { const c = s => document.querySelector(s).getBoundingClientRect(), h = c('#hablar'); return ['#stick', '#jump', '#rapido', '#evade', '#levitate'].every(s => { const r = c(s); return r.right <= h.left || r.left >= h.right || r.bottom <= h.top || r.top >= h.bottom; }); });
    await toca('#hablar'); await hasta(c => c.opciones); await avanza(90); await foto('vertical-respuestas');
    const cabe = await p.evaluate(() => { const r = document.getElementById('dialogo').getBoundingClientRect(), v = dialogo.con, en = (x, y, z) => { const q = vec(x, y, z).project(cam); return [(q.x + 1) / 2 * innerWidth, (1 - q.y) / 2 * innerHeight]; }, a = en(pos.x, pos.y + .5, pos.z), b = en(v.x, v.y - bosque.base + .5, v.z); return [r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, ...[a, b].map(q => q[0] > 0 && q[0] < innerWidth && q[1] > 0 && q[1] < r.top)]; });
    comprueba(libre && cabe.every(Boolean), 'con el móvil de pie cabe todo: ' + JSON.stringify([libre, ...cabe]));
    await responde(2); await hasta(c => !c.con); await p.setViewportSize({width: 915, height: 412}); await p.waitForTimeout(700); await avanza(30);
  }
  // Una pelea en el bosque: el rival ataca si no se hace nada, los golpes del jugador le quitan vida y al acabar todo queda como estaba
  await junto('prueba-charmander', 1.4); await p.evaluate(() => { window.__fin = ''; duelo.empieza(gente.lista.find(v => v.d.id === 'prueba-charmander'), {vida: 12, alGanar: () => __fin = 'gana', alPerder: () => __fin = 'pierde'}); });
  await avanza(60); await foto('duelo');
  const pelea = await p.evaluate(() => {
    let fuera = 0; const mide = () => { if (!duelo.activo) return; const q = vec(pos.x, pos.y + fichaJugador().altura * .5, pos.z).project(cam); if (Math.abs(q.x) > .9 || Math.abs(q.y) > .9) fuera++; }; const barras = ['vidaRival', 'vidaMia'].every(q => !document.getElementById(q).hidden), v = gente.lista.find(v => v.d.id === 'prueba-charmander'); for (let i = 0; i < 200 && duelo.jugador.vida === 100; i++) { __step(6); mide(); } const herido = duelo.jugador.vida, mira = getComputedStyle(document.getElementById('reticle')).display !== 'none';
    for (let i = 0; i < 400 && !__fin; i++) { if (duelo.activo) { const a = v.cara; pos.x = v.x + Math.sin(a) * .8; pos.z = v.z + Math.cos(a) * .8; if (!action) attack(0); } __step(6); mide(); }
    __step(20); return {fuera, barras, herido, mira, fin: __fin, sinMira: getComputedStyle(document.getElementById('reticle')).display === 'none', libre: !mundo.pelea && !v.mando && !document.body.classList.contains('duelo') && document.getElementById('vidaRival').hidden};
  });
  comprueba(pelea.barras && pelea.mira && pelea.sinMira && pelea.herido < 100 && pelea.fin === 'gana' && pelea.libre && !pelea.fuera, 'se pelea en el bosque y al ganar todo vuelve a su sitio: ' + JSON.stringify(pelea));
  await p.evaluate(() => gente.lista.forEach(v => { v.x = v.x0; v.z = v.z0; v.destino = null; v.quieto = 99; }));   // cada uno en su sitio: paseando pueden estar más cerca o más lejos
  await ve(0, 0, 2.9);   // mirando hacia ellos desde el centro del claro
  const gasto = await p.evaluate(() => { const mide = () => { __dibuja = true; renderer.info.reset(); __step(1); __dibuja = false; return [renderer.info.render.triangles, renderer.info.render.calls]; }, con = mide(); const t = gente.lista.map(v => v.sitio.parent); gente.lista.forEach(v => v.sitio.removeFromParent()); const sin = mide(); gente.lista.forEach((v, i) => t[i].add(v.sitio)); return {con, sin}; });
  comprueba(gasto.con[0] - gasto.sin[0] < (movil ? 50000 : 85000), 'los personajes y objetos no pesan mucho: ' + (gasto.con[0] - gasto.sin[0]) + ' triángulos de ' + gasto.con[0] + ', ' + (gasto.con[1] - gasto.sin[1]) + ' llamadas');
  await foto('gente');
  await p.evaluate(() => togglePause(true));
  }
  if (tramo(1)) {
  await p.evaluate(() => prota.ponPrueba(true));
  // Guardar la partida: se recarga la página y todo sigue como estaba; nada se escribe hasta que el jugador elige
  await p.evaluate(() => { togglePause(false); eligePersonaje('astraver', null); pos.set(-8, floorY(), 9); vel.set(0, 0, 0); vy = 0; __step(40); camYaw = 1.1; dist = 3.7; __step(3); partida.anota('prueba', {a: 1}); });
  const lee = () => p.evaluate(() => ({quien: idJugador(), x: +pos.x.toFixed(1), z: +pos.z.toFixed(1), giro: +camYaw.toFixed(2), lejos: +dist.toFixed(2), lugares: bosque.vistos.size, texto: document.getElementById('lugares').textContent, tiempo: Math.round(partida.tiempo), nota: partida.recuerda('prueba')?.a, panel: !document.getElementById('partida').hidden, titulo: document.getElementById('partidaTitulo').textContent}));
  const boton = t => p.evaluate(t => { const b = [...document.querySelectorAll('#partida button')].find(b => b.textContent.startsWith(t)); if (!b) return false; b.click(); return true; }, t);
  const recarga = async () => { await p.evaluate(() => partida.copiada); await p.reload(); await p.waitForFunction(() => typeof partida !== 'undefined' && document.getElementById('partida'), null, {polling: 50}); await p.evaluate(() => partida.lista); await p.evaluate(() => { const d = renderer.render.bind(renderer); renderer.render = (e, c) => { if (__dibuja || e !== scene && !e.visto && (e.visto = 1)) d(e, c); else { e.updateMatrixWorld(); c.updateMatrixWorld(); } }; }); await avanza(40); };
  const antes = await lee(), escrita = await p.evaluate(() => localStorage.getItem('aventura-partida')); await recarga();
  const abre = await lee(), intacta = await p.evaluate(() => { __step(700); dispatchEvent(new Event('pagehide')); return localStorage.getItem('aventura-partida'); });
  comprueba(abre.panel && intacta && JSON.parse(intacta).tiempo === JSON.parse(intacta).tiempo && Math.abs(JSON.parse(intacta).x - JSON.parse(escrita).x) < .3, 'al abrir pregunta si continuar: ' + JSON.stringify(abre)); await foto('continuar');
  comprueba(await p.evaluate(() => [...document.querySelectorAll('#partidaBotones button')].every(b => { const r = b.getBoundingClientRect(); return [.1, .5, .9].every(k => b.contains(document.elementFromPoint(r.x + r.width * k, r.y + r.height / 2))); })), 'nada tapa los botones de la partida');
  await boton('Continuar'); await avanza(20); const sigue = await lee();
  const igual = ['quien', 'lugares', 'texto', 'nota'].every(k => sigue[k] === antes[k]) && Math.hypot(sigue.x - antes.x, sigue.z - antes.z) < .4 && Math.abs(sigue.giro - antes.giro) < .1 && Math.abs(sigue.lejos - antes.lejos) < .1 && sigue.tiempo >= antes.tiempo && !sigue.panel;
  comprueba(igual, 'la partida sigue donde estaba: ' + JSON.stringify({antes, sigue}));
  // Chrome da a veces un localStorage vacío o atrasado al abrir el juego como archivo: la copia lo arregla
  const rotos = []; for (const cual of ['vacio', 'atrasado']) {
    await p.evaluate(cual => { partida.guarda(); const d = partida.foto(); partida.espera(true); if (cual === 'vacio') localStorage.clear(); else localStorage.setItem('aventura-partida', JSON.stringify({...d, guardada: d.guardada - 1e6, x: 0, z: 0, lugares: []})); }, cual);
    await recarga(); const a = await lee(); await boton('Continuar'); await avanza(20); const c = await lee(); rotos.push([cual, a.panel && !c.panel && ['quien', 'lugares', 'texto', 'nota'].every(k => a[k] === antes[k] && c[k] === antes[k]) && Math.hypot(c.x - antes.x, c.z - antes.z) < .4]);
  }
  comprueba(rotos.every(r => r[1]), 'la partida no se pierde aunque el navegador falle al darla: ' + JSON.stringify(rotos));
  // Las páginas del menú: cada una abre, cabe en la pantalla, nada tapa sus botones y no asoma nada de lo de jugar
  await p.waitForFunction(() => !document.getElementById('carga'), null, {polling: 100, timeout: 30000});   // tras recargar, la portada tarda en irse en una máquina lenta
  const paginas = {};
  for (const [pagina, como] of [['Pausa', 'PAUSA'], ['Personaje', 'PERSONAJE'], ['Pokédex', 'POKÉDEX'], ['Mapa', 'MAPA'], ['Diario', 'DIARIO'], ['Controles', 'CONTROLES'], ['Ajustes', 'GRÁFICOS'], ['Créditos', 'CRÉDITOS']]) {
    paginas[pagina] = await p.evaluate(async ([pagina, como]) => {
      const pinta = () => new Promise(r => setTimeout(r, 30)); togglePause(false); await pinta(); togglePause(true); await pinta(); if (como !== 'PAUSA') [...document.querySelectorAll('#menuLista button')].find(b => b.textContent === pagina).click();
      // el menú entra con una animación: en una máquina lenta puede no haber avanzado todavía aunque hayan pasado los 450 ms
      const entra = () => document.getAnimations().some(a => a.playState !== 'finished' && a.effect?.getComputedTiming().iterations !== Infinity && document.getElementById('menu').contains(a.effect?.target)); await new Promise(r => setTimeout(r, 450)); for (const fin = Date.now() + 15000; entra() && Date.now() < fin;) await pinta();
      return new Promise(ya => setTimeout(() => {
        const cabe = e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight + 1; }, libre = b => { const r = b.getBoundingClientRect(); return cabe(b) && b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); };
        const botones = [...document.querySelectorAll('#menu button')].filter(b => b.checkVisibility() && !b.closest('#gfxBox,#mandosBox,.hoja .lista,.hoja .sitios'))   /* listas largas: se ven bajando */;
        ya([document.getElementById('menuTitulo').textContent === (pagina === 'Mapa' ? MAPA.nombre : pagina), document.getElementById('heading').textContent === como, botones.length > 0 && botones.every(libre), getComputedStyle(document.getElementById('hud')).visibility === 'hidden', document.getElementById('gfxBox').checkVisibility() === (como === 'GRÁFICOS')]);
      }, 30));
    }, [pagina, como]);
    await foto('menu-' + pagina.toLowerCase().normalize('NFD').replace(/\W/g, ''));
  }
  comprueba(Object.values(paginas).flat().every(Boolean), 'las páginas del menú: ' + JSON.stringify(paginas));
  comprueba(await p.evaluate(async () => {
    const t = code => document.body.dispatchEvent(new KeyboardEvent('keydown', {code, bubbles: true, cancelable: true})), un = () => new Promise(r => setTimeout(r, 30)), b = () => document.activeElement.textContent, r = [];
    t('Escape'); await un(); r.push(document.getElementById('heading').textContent === 'PAUSA' && paused, b() === 'Créditos'); t('ArrowDown'); t('ArrowDown'); r.push(b() !== 'Créditos'); t('Escape'); await un(); r.push(!paused); return r.every(Boolean);
  }), 'el menú se mueve con las flechas y Esc vuelve atrás');
  // Sonidos y animaciones de los menús: cada cosa suena una vez y al cerrar no queda nada encima del juego
  const suena = await p.evaluate(async () => {
    const oye = SONIDOS.toca, l = [], un = ms => new Promise(r => setTimeout(r, ms)), pulsa = t => [...document.querySelectorAll('#menu button')].filter(b => b.checkVisibility()).find(b => b.textContent.startsWith(t)).click(); SONIDOS.toca = (q, d) => { if (q !== 'mueve') l.push(q); oye(q, d); };
    togglePause(true); await un(60); pulsa('Ajustes'); await un(60); pulsa('Volver'); await un(60); pulsa('Seguir'); await un(60); const sale = document.querySelectorAll('.fuera').length; await un(700); SONIDOS.toca = oye;
    return {l: l.join(' '), sale, queda: document.querySelectorAll('.fuera').length, voz: SONIDOS.voz('Astreo') === SONIDOS.voz('Astreo')};
  });
  comprueba(suena.l === 'abre elige vuelve cierra' && suena.sale === 1 && !suena.queda && suena.voz, 'los menús suenan y se cierran con su animación: ' + JSON.stringify(suena));
  // Desde la pausa: el menú, un código que no vale, empezar de nuevo y recuperar la anterior
  await p.evaluate(() => { togglePause(true); document.getElementById('partidaAbre').click(); }); await foto('partida');
  await boton('Llevar'); await foto('llevar'); const codigo = await p.evaluate(() => document.getElementById('partidaCodigo').value);
  const malos = await p.evaluate(() => ['', 'hola', '{}', '[1]', '{"juego":"aventura"}', 'null'].every(t => partida.revisa(t) === null) && partida.revisa('{"juego":"aventura","version":99}').futura && (r => r.personaje === 'astreo' && r.x === 0 && r.lugares.length === 0 && r.camara.lejos === 4.14)(partida.revisa({juego: 'aventura', version: 1, x: 'a', z: 1e9, personaje: 'nadie', lugares: ['x', 3], camara: 7, historia: []})));
  await p.evaluate(() => { document.getElementById('partidaCodigo').value = 'cualquier cosa'; }); await boton('Cargar'); const avisa = await p.evaluate(() => document.getElementById('partidaAviso').textContent);
  comprueba(malos && /no es una partida/.test(avisa), 'rechaza partidas que no valen: ' + avisa);
  await boton('Volver'); await boton('Nueva partida'); await boton('Sí'); await espera(); await avanza(90); await p.evaluate(() => document.body.dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyE', bubbles: true}))); await avanza(30); const nueva = await lee();
  comprueba(nueva.quien === 'astreo' && Math.hypot(nueva.x - 12, nueva.z + 14.8) < 1 && !(await p.evaluate(() => cine.activa)) && nueva.lugares <= 1 && nueva.nota === undefined && nueva.tiempo < 3 && !nueva.panel, 'partida nueva, saltando la escena: ' + JSON.stringify(nueva));
  await p.evaluate(() => { togglePause(true); document.getElementById('partidaAbre').click(); }); const hay = await boton('Recuperar'); await avanza(30); const vuelta = await lee();
  comprueba(hay && vuelta.quien === 'astraver' && vuelta.lugares === antes.lugares && Math.hypot(vuelta.x - antes.x, vuelta.z - antes.z) < .5, 'recupera la anterior: ' + JSON.stringify(vuelta));
  await p.evaluate(() => { togglePause(true); document.getElementById('partidaAbre').click(); }); await boton('Ver la escena'); await espera(); await avanza(700); const durante = await p.evaluate(() => idJugador()); await p.evaluate(() => document.getElementById('cineSalta').click()); await avanza(30); const otraVez = await lee();
  comprueba(durante === 'astreo' && otraVez.quien === 'astraver' && Math.hypot(otraVez.x - vuelta.x, otraVez.z - vuelta.z) < .5 && otraVez.lugares === vuelta.lugares, 'al volver a ver la escena, la partida se queda como estaba: ' + JSON.stringify(otraVez));
  comprueba(await p.evaluate(c => { const d = partida.revisa(c); return d && d.personaje === 'astraver' && d.historia.prueba.a === 1; }, codigo), 'el código de la partida se puede cargar en otro sitio');
  if (movil) {
    // El dedo sigue en el joystick aunque la pantalla cambie de tamaño o entre en completa; al levantarlo, se suelta
    const palanca = await p.evaluate(() => {
      togglePause(false); const s = document.getElementById('stick'), b = s.getBoundingClientRect(), t = (tipo, y) => s.dispatchEvent(new PointerEvent(tipo, {pointerId: 1, isPrimary: true, bubbles: true, cancelable: true, clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 - y})), r = []; s.setPointerCapture = () => {};
      t('pointerdown', 0); t('pointermove', 60); r.push(stick.z > .9); dispatchEvent(new Event('resize')); document.dispatchEvent(new Event('fullscreenchange')); r.push(stick.z > .9); t('pointerup', 60); r.push(!stick.z); delete s.setPointerCapture; return r;
    });
    comprueba(palanca.every(Boolean), 'el joystick no se suelta solo: ' + JSON.stringify(palanca));
    const llena = async (si, hace) => { await hace(); await p.waitForFunction(si => !!document.fullscreenElement === si, si, {polling: 50, timeout: 5000}).catch(() => {}); return await p.evaluate(() => !!document.fullscreenElement) === si; };
    const pon = v => p.evaluate(v => { const s = document.getElementById('verLlena'); s.value = v; s.onchange(); }, v), pulsa = () => p.touchscreen.tap(450, 150), r = [];
    await p.evaluate(() => togglePause(false)); r.push(await llena(false, pulsa)); await pon('1'); r.push(await llena(true, pulsa)); r.push(await llena(false, () => p.evaluate(() => document.exitFullscreen()))); r.push(await llena(true, pulsa)); r.push(await llena(false, () => pon('0')));
    comprueba(r.every(Boolean), 'pantalla completa: entra al tocar, vuelve si se sale y se puede quitar: ' + JSON.stringify(r));
  }
  }
  // Calidad baja: tiene su propio sombreado (LIGERO). Aquí se dibuja todo al menos una vez, en el mapa y peleando, y no puede haber errores
  if (tramo(2)) {
    await p.evaluate(() => { localStorage.setItem('mewtwoGraficos', '{"preset":"baja"}'); localStorage.setItem('aventura-mapa', 'bosque-inicial'); }); await p.reload(); await p.waitForFunction(() => window.juegoPuesto, null, {polling: 50});
    const baja = await p.evaluate(() => { const d = renderer.render.bind(renderer); renderer.render = (e, c) => { if (__dibuja || e !== scene) d(e, c); else { e.updateMatrixWorld(); c.updateMatrixWorld(); } }; __step(60); partida.cambia(null); $('partida').hidden = true; ESTILO.enMenu(); togglePause(false); pos.set(-3, floorY(), 40); __step(60); return LIGERO; });
    await foto('baja-agua');
    await p.evaluate(() => { PELEA.empieza({yo: 'astraver', rival: 'mewtwo', lugar: 'claro', semilla: 5, quieto: true, sinFin: true}); if (PANTALLA_PELEA.leyendo) document.querySelector('#peleaFicha button').click(); __step(90); }); await foto('baja-pelea');
    const rotos = await p.evaluate(() => renderer.info.programs.filter(q => q.diagnostics && !q.diagnostics.runnable).length);
    comprueba(baja && !rotos, 'la calidad baja dibuja con su sombreado propio, sin programas rotos: ' + rotos);
    // Pantalla de 120: si bajar la calidad da más cuadros, se queda abajo; si el teléfono está topado a 60, se devuelve la nitidez enseguida
    const rapido = await p.evaluate(() => { const antes = vsync, r = []; let t = performance.now(); setVsync(1 / 120); for (const f of [() => 16.67, k => k ? 11 : 16.67, () => 8.334]) { RENDIMIENTO.reinicia(); for (let a = 0; a < 3e4;) { const ms = f(RENDIMIENTO.paso); a += ms; t += ms; mundo.regula(ms, t); } r.push(RENDIMIENTO.paso); } setVsync(antes); RENDIMIENTO.reinicia(); return r; });
    comprueba(rapido[0] === 0 && rapido[1] > 0 && rapido[2] === 0, 'en «Baja» busca los 120 sin perder calidad para nada [topado a 60, gana bajando, va sobrado]: ' + JSON.stringify(rapido));
    // Se hacen de una en una, entre cuadro y cuadro: se espera a que esté la de algún cuerpo
    await p.waitForFunction(() => { let n = 0; scene.traverse(o => { if (o.isSkinnedMesh && o.geometry.userData.magra) n++; }); return n > 0; }, null, {polling: 100, timeout: 20000}).catch(() => {});
    const ligeras = await p.evaluate(() => { let a = 0, b = 0; for (const t of terreno.trozos) { const g = t.malla.geometry, m = g.userData.magra; a += g.index.count; b += (m || g).index.count; } const c = []; scene.traverse(o => { if (o.isSkinnedMesh && o.geometry.userData.magra) c.push(o.geometry.userData.magra.index.count / o.geometry.index.count); }); return [+(b / a).toFixed(2), c.length, +Math.max(0, ...c).toFixed(2)]; });
    comprueba(ligeras[0] < .7 && ligeras[1] > 0 && ligeras[2] < .7, 'hay versiones ligeras del suelo y de los cuerpos [parte del suelo, cuerpos, parte de los cuerpos]: ' + JSON.stringify(ligeras));
  }
  comprueba(!errores.length, 'sin errores en la consola' + (errores.length ? ': ' + [...new Set(errores)].slice(0, 3).join(' | ') : ''));
  await navegador.close();
}
for (const c of cuales) await probar(c);
console.log(fallos ? `${fallos} comprobaciones fallaron` : 'Todo correcto');
process.exit(fallos ? 1 : 0);
