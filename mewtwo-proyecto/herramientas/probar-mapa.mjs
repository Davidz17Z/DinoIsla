// Prueba en navegador del bosque inicial (aventura/mapas/inicial.js), en PC y en móvil. La lanza GitHub Actions (parte mapa).
// Uso: node herramientas/probar-mapa.mjs [mapa|pc|movil]. El bosque de prueba y todo lo demás de la aventura van en probar-bosque.mjs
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
  const p = await navegador.newPage(movil ? {viewport: {width: 915, height: 412}, isMobile: true, hasTouch: true} : {viewport: {width: 1120, height: 630}});
  const errores = [];
  p.on('pageerror', e => errores.push(e.message));
  p.on('console', m => { if (m.type() === 'error' || /THREE/.test(m.text())) errores.push(m.text().slice(0, 900)); });
  await p.addInitScript(() => {   // reloj virtual, como en probar-bosque.mjs
    localStorage.setItem('aventura-pantalla-completa', '0');
    let vt = performance.now(); const q = [];
    performance.now = () => vt; window.requestAnimationFrame = cb => { q.push(cb); return q.length; };
    window.__dibuja = false; window.__step = n => { for (let i = 0; i < n; i++) { vt += 1000 / 60; q.splice(0).forEach(f => f(vt)); } };
  });
  const prepara = async () => {
    await p.waitForFunction(() => typeof bosque !== 'undefined' && document.getElementById('partida'), null, {polling: 50, timeout: 60000});
    await p.evaluate(() => { const d = renderer.render.bind(renderer); renderer.render = (e, c) => { if (__dibuja) d(e, c); else { e.updateMatrixWorld(); c.updateMatrixWorld(); } }; document.querySelector('#sinGpu button')?.click(); __step(40); });
    await p.waitForFunction(() => !document.getElementById('carga'), null, {polling: 50, timeout: 8000}).catch(() => {});
  };
  await p.goto('file://' + path.join(raiz, 'dist', movil ? 'Aventura-Movil.html' : 'Aventura-PC.html')); await prepara();
  const foto = async nombre => {
    await p.evaluate(() => { __dibuja = true; __step(1); const g = renderer.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); __dibuja = false; });
    if (process.env.CI) console.log((await p.screenshot({type: 'jpeg', quality: 62, scale: 'css'})).toString('base64').match(/.{1,3000}/g).map((t, i) => `IMAGEN mapa-${cual}-${nombre} ${i} ${t}`).join('\n'));
  };
  comprueba(await p.evaluate(() => MAPA.id === 'bosque-inicial'), 'el juego empieza en el bosque inicial');
  await p.evaluate(() => __step(90)); await foto('portada');

  // La escena de la caída, en este mapa
  await p.evaluate(() => [...document.querySelectorAll('#partida button')].find(b => b.textContent === 'Empezar').click());
  await p.waitForFunction(() => cine.activa, null, {polling: 50});
  for (const [i, s] of [[4, 2.6], [5, 1.2], [6, .7], [11, 6.8]]) { await p.evaluate(([i, s]) => { let n = 0; while (cine.activa && cine.segundo < caida.inicio[i] + s && n++ < 5000) __step(1); }, [i, s]); await foto('cine-' + i); }
  const acaba = await p.evaluate(() => { let n = 0; while (cine.activa && n++ < 1200) __step(1); __step(60); return {activa: cine.activa, guarda: partida.activa, lejos: +Math.hypot(pos.x - MAPA.inicio[0], pos.z - MAPA.inicio[1]).toFixed(1), quien: idJugador()}; });
  comprueba(!acaba.activa && acaba.guarda && acaba.lejos < 1 && acaba.quien === 'astreo', 'la escena acaba en el cráter: ' + JSON.stringify(acaba));

  // Los caminos se andan enteros; los lugares se descubren al llegar, y la cámara no se mete en la tierra
  const caminos = await p.evaluate(() => {
    const r = {caminos: [], camara: 0, roto: 0};
    for (const c of terreno.CAMINOS) {
      pos.set(c[0][0], 0, c[0][1]); vel.set(0, 0, 0); vy = 0; __step(3); let i = 1, k = 0; keys.KeyW = true;
      while (i < c.length && !terreno.limite({x: c[i][0], z: c[i][1]}) && k++ < 1500) {
        const dx = c[i][0] - pos.x, dz = c[i][1] - pos.z; if (Math.hypot(dx, dz) < .6) { i++; continue; }
        camYaw = Math.atan2(-dx, -dz); __step(4);
        if (![pos.x, pos.y, pos.z, bosque.base, cam.position.y].every(Number.isFinite)) r.roto++;
        if (cam.position.y + bosque.base < terreno.altura(cam.position.x, cam.position.z) - .02) r.camara++;
      }
      keys.KeyW = false; r.caminos.push(i === c.length || terreno.limite({x: c[i][0], z: c[i][1]}) ? 'bien' : `parado en ${pos.x.toFixed(1)}, ${pos.z.toFixed(1)}`);
    }
    return r;
  });
  comprueba(caminos.caminos.every(c => c === 'bien') && !caminos.roto && !caminos.camara, 'los caminos se andan enteros: ' + JSON.stringify(caminos));
  // A cuántos sitios se llega a pie desde el cráter, sin volar: se va llenando el mapa de paso en paso con las mismas reglas del juego
  const llega = await p.evaluate(() => {
    const P = .5, n = 470, visto = new Uint8Array(n * n), a = i => (i - n / 2) * P, f = fichaJugador(), radio = f.cuerpo.radio, fondo = f.altura * .42;
    const puente = (x, z) => { let h = null; for (const s of terreno.cerca(x, z)) if (s.a && s.r > .9) { const c = terreno.contacto(s, x, z); if (c.d < s.r) h = c.alto; } return h; };
    const alto = (x, z) => Math.max(puente(x, z) ?? -99, terreno.altura(x, z));
    const libre = (x, z) => !terreno.limite({x, z}) && (puente(x, z) !== null || terreno.hondo(x, z) < fondo && terreno.cerca(x, z).every(s => s.bajo || terreno.contacto(s, x, z).d > s.r + radio));
    const i0 = Math.round(MAPA.inicio[0] / P + n / 2), j0 = Math.round(MAPA.inicio[1] / P + n / 2), cola = [[i0, j0]]; visto[j0 * n + i0] = 1;
    for (let q = 0; q < cola.length; q++) { const [i, j] = cola[q], h = alto(a(i), a(j)); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + u, y = j + v, k = y * n + x; if (x < 0 || y < 0 || x >= n || y >= n || visto[k] || !libre(a(x), a(y)) || (alto(a(x), a(y)) - h) / P > terreno.PENDIENTE * .95) continue; visto[k] = 1; cola.push([x, y]); } }
    return terreno.LUGARES.filter(l => !cola.some(([i, j]) => Math.hypot(a(i) - l.x, a(j) - l.z) < l.r * .8)).map(l => l.id);
  });
  comprueba(!llega.length, 'se llega a pie a todos los lugares' + (llega.length ? ', menos a ' + llega : ''));
  const gentes = await p.evaluate(() => gente.lista.map(v => [v.id, terreno.hondo(v.x0, v.z0) < -.05 && !terreno.limite({x: v.x0, z: v.z0})]));
  comprueba(gentes.length > 0 && gentes.every(g => g[1]), 'los personajes de prueba están en tierra firme: ' + gentes.length);

  // Una foto de cada lugar
  const vistas = {cascada: [24, -12, .1, .02], laguna: [-3, 55, .15, .12], cueva: [9, -31, .1, .1], dentro: [6.4, -43, 0, .12], hongos: [54, -9, .3, .15], ruinas: [74, 1.5, -1.4, .12], pantano: [-52, 8, .8, .15], mirador: [-60, -68, .7, .03], salida: [-84, -65, 1.5, .1]};
  for (const [n, v] of Object.entries(vistas)) {
    const r = await p.evaluate(([x, z, g, a]) => { pos.set(x, floorY(), z); vel.set(0, 0, 0); vy = 0; face = g + PI; camYaw = g; pitch = camPitch = a; __step(200); return [Math.hypot(pos.x - x, pos.z - z) < 1.5, cam.position.y + bosque.base > terreno.altura(cam.position.x, cam.position.z)]; }, v);
    if (!r.every(Boolean)) comprueba(false, `${n}: ${r}`); await foto(n);
  }
  const vistos = await p.evaluate(() => [bosque.vistos.size, terreno.LUGARES.length]);
  comprueba(vistos[0] >= 7, `lugares descubiertos: ${vistos.join(' de ')}`);
  // La luz de cada sitio: la cueva es lo más oscuro, bajo los árboles llega menos cielo que en un claro, y el ojo se adapta
  const claridad = await p.evaluate(() => {
    const va = (x, z, n = 240) => { pos.set(x, floorY(), z); vel.set(0, 0, 0); __step(n); return [luz.aqui, renderer.toneMappingExposure].map(v => +v.toFixed(2)); };
    const claro = va(-3, 55), dentro = va(MAPA.CUEVA.x, MAPA.CUEVA.z), al_salir = va(-3, 55, 6), despues = va(-3, 55), sombra = []; for (const k of vegetacion.capas) if (k.arbol) for (const q of k.items.slice(0, 40)) sombra.push(luz.cielo(q.x, q.z, terreno.altura(q.x, q.z)));
    return {claro, dentro, al_salir, despues, bajoArbol: +(sombra.reduce((a, b) => a + b, 0) / sombra.length).toFixed(2), hongo: +Math.max(...MAPA.luces.map(l => luz.brillo(l[0], l[2]))).toFixed(2)};
  });
  comprueba(claridad.dentro[0] < .15 && claridad.claro[0] > .7 && claridad.bajoArbol < .6 && claridad.hongo > .4 && claridad.dentro[1] > 1.4 && Math.abs(claridad.despues[1] - claridad.claro[1]) < .12, 'la luz de cada sitio y el ojo que se adapta: ' + JSON.stringify(claridad));
  // El sonido: se prepara solo, cada sitio tiene lo suyo y los pasos dependen del suelo
  await p.evaluate(() => unlock()); await p.waitForFunction(() => { __step(12); return espacio.listo && audio.state === 'running'; }, null, {polling: 40, timeout: 15000}).catch(() => {});
  const sonido = await p.evaluate(() => {
    const va = (x, z) => { pos.set(x, floorY(), z); vel.set(0, 0, 0); __step(150); return espacio.fuentes; }, r = {listo: espacio.listo};
    r.cascada = va(24, -16).includes('salto0'); r.laguna = va(-3, 53).includes('salto1'); r.fuera = +espacio.cueva.toFixed(2); r.cueva = (va(MAPA.CUEVA.x, MAPA.CUEVA.z), +espacio.cueva.toFixed(2));
    const suelo = {cueva: espacio.piso()}; va(...terreno.CAMINOS[0][20]); suelo.camino = espacio.piso(); va(-3, 58); suelo.claro = espacio.piso(); r.suelo = suelo;
    const antes = espacio.cuenta.paso || 0; keys.KeyW = true; __step(120); keys.KeyW = false; __step(20); r.pasos = (espacio.cuenta.paso || 0) - antes; r.musica = musica.frase();
    r.ajustes = ['verMusica', 'verCascos'].every(i => document.getElementById(i)); espacio.cascos = true; r.auriculares = va(24, -16).includes('salto0'); espacio.cascos = false; return r;
  });
  comprueba(sonido.listo && sonido.cascada && sonido.laguna && sonido.fuera < .1 && sonido.cueva > .9 && sonido.suelo.cueva === 'roca' && sonido.suelo.camino === 'tierra' && ['hierba', 'hojarasca'].includes(sonido.suelo.claro) && sonido.pasos > 3 && sonido.musica && sonido.ajustes && sonido.auriculares, 'el sonido de cada sitio: ' + JSON.stringify(sonido));
  // La luz calculada vale para este mapa (si falla: han cambiado las plantas o el terreno y hay que recalcularla, ver modelado/bosque/LEEME.md)
  const cocida = await p.evaluate(() => ({vale: horno.listo, cuenta: horno.censo, claro: horno.listo && +horno.sol(-3, 55).toFixed(2), cueva: horno.listo && +horno.sol(MAPA.CUEVA.x, MAPA.CUEVA.z).toFixed(2)}));
  comprueba(cocida.vale && cocida.cueva < .1, 'la luz calculada del bosque: ' + JSON.stringify(cocida));
  // La música empieza de verdad y los golpes grabados se abren
  await p.evaluate(() => { SONIDO_PELEA.prepara(); musica.frase(); });
  await p.waitForFunction(() => { __step(6); return musica.suena && SONIDO_PELEA.tomas.size > 2; }, null, {polling: 60, timeout: 40000}).catch(() => {});
  const grabado = await p.evaluate(() => ({pieza: musica.suena, golpes: [...SONIDO_PELEA.tomas].map(([k, l]) => k + ' ' + l.length)}));
  comprueba(grabado.pieza && grabado.golpes.length > 2, 'música y golpes grabados: ' + JSON.stringify(grabado));
  // El agua de cada altura es la suya, y el que no levita no entra donde cubre
  const agua = await p.evaluate(() => MAPA.AGUA.map((nv, i) => { const [x, z] = [[-3, 40], [26, -20]][i] || [0, 0]; return i > 1 ? 'x' : +(terreno.nivel(x, z) - nv).toFixed(2); }).filter(q => q !== 'x'));
  comprueba(agua.every(d => d === 0), 'el agua está a su altura: ' + agua);
  // Nadar, piñas que ruedan y choque contra un árbol
  const fisica = await p.evaluate(() => {
    const r = {}, para = () => { for (const k in keys) keys[k] = false; vel.set(0, 0, 0); }, pon = (x, z) => { para(); pos.set(x, floorY(), z); __step(20); };
    pon(-14, 36); __step(40); r.flota = [mundo.nado, terreno.hondo(pos.x, pos.z), bosque.base]; camYaw = Math.PI; keys.KeyW = true; __step(60); r.nada = [vel.length(), mundo.nado]; para();
    pos.set(-14, 4, 36); vy = 0; let abajo = 0; for (let i = 0; i < 110; i++) { __step(1); abajo = Math.min(abajo, bosque.base + pos.y); } __step(120); r.cae = [abajo, bosque.base + pos.y];
    pon(-14, 44); camYaw = Math.PI; keys.KeyW = true; let sale = 0; for (let i = 0; i < 700 && !sale; i++) { __step(1); if (terreno.hondo(pos.x, pos.z) < -.1) sale = i; } r.sale = sale; para();
    pon(-24, -54); const q = [...sueltos.vivas.values()].filter(Boolean).sort((a, b) => Math.hypot(a.x - pos.x, a.z - pos.z) - Math.hypot(b.x - pos.x, b.z - pos.z))[0], x0 = q.x, z0 = q.z;
    pon(q.x, q.z - 1.6); camYaw = Math.PI; keys.KeyW = true; __step(45); para(); __step(240); r.rueda = [Math.hypot(q.x - x0, q.z - z0), q.y - terreno.altura(q.x, q.z), q.quieta];
    let a = null; for (let x = -34; x < -14 && !a; x += 2) for (let z = -64; z < -44 && !a; z += 2) a = terreno.cerca(x, z).find(s => !s.a && s.alto === undefined && s.r > .2 && s.r < .6) || null;
    pon(a.x, a.z - 2.6); camYaw = Math.PI; keys.KeyW = true; let cerca = 9, rebota = 0; for (let i = 0; i < 70; i++) { __step(1); cerca = Math.min(cerca, Math.hypot(pos.x - a.x, pos.z - a.z)); rebota = Math.min(rebota, vel.z); } para();
    r.arbol = [cerca - a.r, rebota, sueltos.caidas.length]; return JSON.parse(JSON.stringify(r, (k, v) => typeof v === 'number' ? +v.toFixed(2) : v));
  });
  comprueba(fisica.flota[0] > .9 && fisica.flota[1] > 1 && Math.abs(fisica.flota[2] + .25) < .06 && fisica.nada[0] > .9 && fisica.nada[0] < 2.2 && fisica.cae[0] < -.35 && Math.abs(fisica.cae[1] + .25) < .06 && fisica.sale > 0, 'nada, se hunde al caer, vuelve a flote y sale a la orilla: ' + JSON.stringify(fisica));
  comprueba(fisica.rueda[0] > .3 && fisica.rueda[1] < .1 && fisica.arbol[0] > .1 && fisica.arbol[1] < -.2 && fisica.arbol[2] > 3, 'las piñas ruedan y los árboles paran a quien choca');
  await p.evaluate(() => { for (const k in keys) keys[k] = false; pos.set(-14, floorY(), 36); vel.set(0, 0, 0); camYaw = 2.2; pitch = camPitch = .16; dist = 2.6; __step(60); keys.KeyW = true; __step(70); }); await foto('nadando');
  await p.evaluate(() => { for (const k in keys) keys[k] = false; pos.set(-26, floorY(), -50); vel.set(0, 0, 0); camYaw = .5; pitch = camPitch = .1; dist = 4.14; __step(90); }); await foto('corteza');
  const gasto = await p.evaluate(() => { __dibuja = true; renderer.info.reset(); __step(1); __dibuja = false; return [renderer.info.render.triangles, renderer.info.render.calls]; });
  console.log(`  ${cual}: dibuja ${Math.round(gasto[0] / 1000)} mil triángulos en ${gasto[1]} llamadas`);

  // Se guarda en su sitio, y se puede pasar al bosque de prueba y volver sin perder nada
  const antes = await p.evaluate(() => { pos.set(-3, floorY(), 55); vel.set(0, 0, 0); __step(30); partida.guarda(); return JSON.parse(localStorage.getItem('aventura-partida-bosque-inicial'))?.mapa; });
  const cambia = async id => { await Promise.all([p.waitForEvent('load', {timeout: 60000}), p.evaluate(id => { const s = document.getElementById('verMapa'); s.value = id; s.dispatchEvent(new Event('change')); }, id)]);   // primero que recargue: si no, se mira la página vieja
    await p.waitForFunction(id => typeof MAPA !== 'undefined' && MAPA.id === id, id, {polling: 50, timeout: 60000}).catch(async e => console.log('  al cambiar de mapa: ' + e.message.slice(0, 200) + ' · ' + await p.evaluate(() => JSON.stringify([typeof MAPA !== 'undefined' && MAPA.id, localStorage.getItem('aventura-mapa'), history.state, performance.getEntriesByType('navigation')[0]?.type, window.juegoPuesto])).catch(() => ''))); await prepara(); return p.evaluate(() => MAPA.id); };
  const ida = await cambia('bosque-prueba'), limpio = await p.evaluate(() => localStorage.getItem('aventura-partida')), vuelta = await cambia('bosque-inicial');
  const sigue = await p.evaluate(() => { [...document.querySelectorAll('#partida button')].find(b => /Continuar/.test(b.textContent))?.click(); __step(60); return +Math.hypot(pos.x + 3, pos.z - 55).toFixed(1); });
  comprueba(antes === 'bosque-inicial' && ida === 'bosque-prueba' && !limpio && vuelta === 'bosque-inicial' && sigue < 2, 'cada mapa guarda su partida y se cambia en Ajustes: ' + JSON.stringify([antes, ida, !!limpio, vuelta, sigue]));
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
  // La chispa: tocar el sello la descubre y se escapa sola; después se apunta con la cámara y se dispara. Y la guía hasta una meta, por donde se puede andar
  const chispa = await p.evaluate(async () => {
    const era = prota.prueba, sabia = partida.recuerda('sabe-chispa'), r = {}, v = n => gente.lista.find(v => v.d.id === n), espera = (f, n = 80) => { for (let i = 0; i < n && !f(); i++) __step(4); return !!f(); };
    eligePersonaje('astreo', null); prota.ponPrueba(true); partida.anota('sabe-chispa', undefined); const a = v('prueba-chispa-a'), E = ENIGMAS.lista['prueba-chispa']; cine.sitio(a.x - .2, a.z - .8, true); __step(30); face = Math.atan2(a.x - pos.x, a.z - pos.z); fwd.set(Math.sin(face), 0, Math.cos(face)); __step(3);
    r.antes = CHISPA.apuntando; r.toca = dialogo.usa(dialogo.cerca); r.sube = !!CHISPA.sube; r.vuela = espera(() => CHISPA.vuelan.length); r.da = espera(() => E.sellos.filter(s => s.queda > 0).length === 2); r.cuenta = espera(() => dialogo.escena === 'prueba-chispa-aprende');
    for (let i = 0; i < 12 && dialogo.con; i++) { dialogo.pulsa(); __step(4); } r.sabe = !!partida.recuerda('sabe-chispa'); r.aviso = espera(() => ENSEÑA.abierta); ENSEÑA.cierra(); espera(() => !cine.activa); r.unaVez = !!partida.recuerda('ataque-chispa-astral'); r.mira = espera(() => CHISPA.apuntando);
    for (const n of ['prueba-chispa-b', 'prueba-chispa-c']) { const b = v(n); espera(() => b.queda <= 0, 90); for (let i = 0; i < 70 && CHISPA.meta?.v !== b; i++) { const dx = b.x - cam.position.x, dz = b.z - cam.position.z, f = cam.getWorldDirection(vec()), y = Math.atan2(dx, dz) - Math.atan2(f.x, f.z), q = Math.atan2(b.y + .3 - bosque.base - cam.position.y, Math.hypot(dx, dz)) - Math.asin(f.y); camYaw += Math.atan2(Math.sin(y), Math.cos(y)) * .4; pitch = clamp(pitch - q * .4, -.49, 1.04); __step(1); }
      r[n.at(-1)] = [CHISPA.meta?.v === b, CHISPA.lanza(), espera(() => b.queda > 0, 20)]; __step(20); }
    r.fin = espera(() => dialogo.escena === 'prueba-chispa-fin'); r.nota = partida.recuerda('prueba-chispa'); dialogo.cierra(); __step(5); partida.anota('prueba-chispa', undefined); partida.anota('sabe-chispa', sabia); partida.anota('ataque-chispa-astral', undefined); r.quieto = !EFECTOS.grupo.visible || espera(() => !EFECTOS.grupo.visible);
    GUIA.prepara(1e9); SABER.meta('Prueba', [71, 33]); cine.sitio(-31, 60, true); __step(60); const l = GUIA.ruta(); r.ruta = [l?.length > 100, l && Math.max(...l.map(([x, z]) => terreno.hondo(x, z))) < 2, l && Math.hypot(l.at(-1)[0] - 71, l.at(-1)[1] - 33) < 1, GUIA.fuerza > .9, document.getElementById('guia').classList.contains('ve'), document.getElementById('rumbo').classList.contains('ve')]; SABER.meta('', null); __step(40); r.sinMeta = GUIA.fuerza === 0; prota.ponPrueba(era); __step(5); return r;
  });
  comprueba(!chispa.antes && chispa.toca && chispa.sube && chispa.vuela && chispa.da && chispa.cuenta && chispa.sabe && chispa.mira && chispa.b.every(Boolean) && chispa.c.every(Boolean) && chispa.fin && chispa.nota === true && chispa.quieto, 'descubre la chispa y resuelve el puzle con ella: ' + JSON.stringify(chispa));
  comprueba(chispa.ruta.every(Boolean) && chispa.sinMeta, 'la guía lleva hasta la meta y el rumbo está siempre: ' + JSON.stringify(chispa.ruta));
  // Un salvaje: ve al jugador, se acerca, habla, pelea en el sitio y la charla sigue según quién gane. Después ya no reta
  const salvaje = await p.evaluate(async () => {
    const era = prota.prueba, r = {}, v = gente.lista.find(v => v.d.id === 'prueba-salvaje'), espera = (f, n = 300) => { for (let i = 0; i < n && !f(); i++) __step(4); return !!f(); };
    eligePersonaje('astreo', null); prota.ponPrueba(true); partida.anota('prueba-reta', true); cine.sitio(v.x + 4.2, v.z, true); r.antes = v.lejos; r.habla = espera(() => dialogo.escena === 'prueba-salvaje'); r.cerca = v.lejos;
    for (let i = 0; i < 40 && dialogo.con; i++) { if (dialogo.opciones) dialogo.elige(0); else dialogo.pulsa(); __step(6); }
    r.pelea = PELEA.activa && PELEA.rival.especie; const n = PROGRESO.individuo.exp; for (let i = 0; i < 400 && PELEA.activa; i++) { const b = PELEA.b; if (b.fase === 'lucha' && i > 60) { b.fase = 'fin'; b.ganador = 0; b.avisos.di('fin-pelea', {ganador: 0}); } __step(4); }
    r.exp = PROGRESO.individuo.exp > n; r.nota = partida.recuerda('salvaje-prueba-salvaje'); r.sigue = espera(() => dialogo.escena === 'prueba-salvaje-gana'); dialogo.cierra(); cine.sitio(v.x + 20, v.z - 8, true); __step(60); cine.sitio(v.x + 4, v.z, true); r.paz = !espera(() => dialogo.con || v.mando, 40);
    for (const k of ['prueba-reta', 'salvaje-prueba-salvaje']) partida.anota(k, undefined); prota.ponPrueba(era); __step(5);
    const g = leeGuion('PERSONAJE a\nnombre: A\npokemon: x\nsitio: 1, 2\nsalvaje: 5 m si b\nhabla: c\nESCENA c\n[pelea A nivel 7 -> c, fin]', ['x']); r.guion = JSON.stringify([g.errores.length, g.gente[0].salvaje, g.gente[0].retaSi.clave, g.escenas.c.pasos[0]]); return r;
  });
  comprueba(salvaje.habla && salvaje.cerca < 2.6 && salvaje.pelea === 'charmander' && salvaje.exp && salvaje.nota === 'gana' && salvaje.sigue && salvaje.paz && salvaje.guion === '[0,5,"b",{"t":"pelea","quien":"A","nivel":7,"gana":"c","pierde":"fin"}]', 'un salvaje reta, pelea y la charla sigue: ' + JSON.stringify(salvaje));
  comprueba(!errores.length, 'sin errores' + (errores.length ? ': ' + errores.join(' | ') : ''));
  await navegador.close();
}
await Promise.all(cuales.map(probar));
console.log(fallos ? `\n${fallos} fallos` : '\nTodo bien'); process.exit(fallos ? 1 : 0);
