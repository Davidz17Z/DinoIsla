// Prueba en navegador de los controles (aventura/controles): dedos de verdad a la vez, teclado, un mando simulado, cambio de aparato, ajustes que se
// guardan y varias formas de pantalla. Uso: node herramientas/probar-mandos.mjs [pc|movil]. FOTOS=carpeta guarda capturas.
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
  const contexto = await navegador.newContext(movil ? {viewport: {width: 915, height: 412}, isMobile: true, hasTouch: true} : {viewport: {width: 1120, height: 630}}), p = await contexto.newPage(), errores = [];
  p.on('pageerror', e => errores.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  p.on('console', m => { if (m.type() === 'error') errores.push(m.text().slice(0, 600)); });
  await p.addInitScript(() => {
    window.__dedo = {n: 0, sube: 0, x: 0, y: 0}; for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) addEventListener(t, e => { __dedo.n++; __dedo.x = e.clientX; __dedo.y = e.clientY; if (t === 'pointerup' || t === 'pointercancel') __dedo.sube++; }, true);
    localStorage.setItem('aventura-pantalla-completa', '0');
    let vt = performance.now(); const q = [];
    performance.now = () => vt; window.requestAnimationFrame = cb => { q.push(cb); return q.length; };
    window.__dibuja = false; window.__step = n => { for (let i = 0; i < n; i++) { vt += 1000 / 60; q.splice(0).forEach(f => f(vt)); } };
    // un mando de mentira: __mando es null o {axes, buttons}
    window.__mando = null; navigator.getGamepads = () => [window.__mando];
    window.__enchufa = id => { window.__mando = {id, connected: true, mapping: 'standard', timestamp: 1, axes: [0, 0, 0, 0], buttons: Array.from({length: 17}, () => ({pressed: false, value: 0})), vibrationActuator: {playEffect: () => { window.__tiembla = (window.__tiembla || 0) + 1; return Promise.resolve(); }}}; };
    window.__boton = (i, v) => { window.__mando.buttons[i] = {pressed: v > .5, value: v}; };
  });
  await p.goto('file://' + path.join(raiz, 'dist', movil ? 'Aventura-Movil.html' : 'Aventura-PC.html'));
  await p.waitForFunction(() => typeof AJUSTES_MANDOS !== 'undefined' && document.getElementById('partida'), null, {polling: 50, timeout: 90000});
  await p.evaluate(() => { const d = renderer.render.bind(renderer); renderer.render = (e, c) => { if (__dibuja) d(e, c); else { e.updateMatrixWorld(); c.updateMatrixWorld(); } }; document.querySelector('#sinGpu button')?.click(); __step(8); document.getElementById('partida').hidden = true; ESTILO.enMenu(); togglePause(false); __step(60); const c = document.getElementById('carga'); if (c) c.style.display = 'none'; });
  const foto = async nombre => {
    await p.evaluate(() => { __dibuja = true; __step(1); const g = renderer.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); __dibuja = false; });
    const jpg = await p.screenshot({type: 'jpeg', quality: 62, scale: 'css', timeout: 60000, ...(process.env.FOTOS ? {path: path.join(process.env.FOTOS, `mandos-${cual}-${nombre}.jpg`)} : {})});
    if (process.env.CI) console.log(jpg.toString('base64').match(/.{1,3000}/g).map((t, i) => `IMAGEN mandos-${cual}-${nombre} ${i} ${t}`).join('\n'));
  };
  const pasa = n => p.evaluate(n => __step(n), n), dato = (f, x) => p.evaluate(f, x);
  const pelea = (o = {}) => p.evaluate(o => { PELEA.empieza({yo: 'mewtwo', rival: 'charmander', lugar: 'claro', semilla: 5, quieto: true, sinFin: true, movs: ['bola-sombra', 'psiquico', 'rayo', 'hiperrayo'], ...o}); __step(120); PELEA.yo.sinCoste = true; }, o);
  // Dedos de verdad, varios a la vez: el navegador los manda como una pantalla táctil
  const cdp = await contexto.newCDPSession(p), D = new Map(), toca = tipo => cdp.send('Input.dispatchTouchEvent', {type: tipo, touchPoints: [...D].map(([id, [x, y]]) => ({id, x, y}))});
  // el gesto tarda en llegar a la página, y más en una máquina lenta: se espera a que llegue de verdad
  const llego = (x, y) => p.waitForFunction(([x, y]) => Math.hypot(__dedo.x - x, __dedo.y - y) < 1.5, [x, y], {polling: 15, timeout: 4000}).catch(() => {});
  const baja = async (id, x, y) => { D.set(id, [x, y]); await toca('touchStart'); await llego(x, y); }, mueve = async (id, x, y) => { D.set(id, [x, y]); await toca('touchMove'); await llego(x, y); }, sube = async id => { const [x, y] = D.get(id); D.delete(id); const n = await p.evaluate(() => __dedo.sube); await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: D.size ? [{id, x, y}] : []}); await p.waitForFunction(n => __dedo.sube > n, n, {polling: 15, timeout: 4000}).catch(() => {}); };   // al levantar, se dice cuál se levanta
  const donde = s => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, s);

  if (movil) {
    // 1. Explorar: palanca flotante, correr llevando el dedo más allá, pocos botones
    await p.waitForTimeout(700); const ex = await dato(() => [...document.querySelectorAll('#pad button')].filter(o => getComputedStyle(o).display !== 'none' && +getComputedStyle(o).opacity > .1).map(o => o.id)); await foto('explorar');
    await baja(1, 170, 280); await mueve(1, 170, 262); await pasa(2); const poco = await dato(() => Math.hypot(stick.x, stick.z)); await mueve(1, 170, 205); await pasa(2); const lejos = await dato(() => [Math.hypot(stick.x, stick.z), stick.corre, !!keys.ShiftLeft]); await sube(1); await pasa(2); const nada = await dato(() => [stick.x, stick.z, !!keys.ShiftLeft]);
    comprueba(ex.length <= 3 && poco > .1 && poco < .8 && lejos[0] > .99 && lejos[1] && lejos[2] && !nada[0] && !nada[1] && !nada[2], 'explorar: pocos botones, la palanca sale donde se pone el dedo, va de poco a mucho, y más allá corre: ' + JSON.stringify([ex, poco, lejos, nada]));

    // volar con el mismo botón: dos toques, flotar; deslizar hacia abajo, bajar
    await dato(() => { eligePersonaje('mewtwo', null); __step(60); }); const J = await donde('#jump'), dos = async () => { for (let i = 0; i < 2; i++) { await baja(4, ...J); await pasa(3); await sube(4); await pasa(3); } }; await dos(); await pasa(40); const flota = await dato(() => levitate); await baja(4, ...J); await pasa(60); const arriba = await dato(() => pos.y); await mueve(4, J[0], J[1] + 45); await pasa(240); await sube(4); const abajoV = await dato(() => [levitate, pos.y - floorY()]); await pasa(30);
    await dos(); await pasa(40); await dos(); await pasa(260); const cae = await dato(() => levitate);
    comprueba(flota && arriba > 1.5 && !abajoV[0] && abajoV[1] < .8 && !cae, 'volar con «Saltar»: dos toques flotan, mantener sube, deslizar abajo aterriza y dos toques más dejan caer: ' + JSON.stringify([flota, arriba, abajoV, cae]));

    // 2. La pelea con cuatro botones
    await pelea(); await foto('botones');
    const nombres = await dato(() => [...document.querySelectorAll('#peleaPad button')].map(o => o.getAttribute('aria-label')));
    const po = await donde('#peleaPad .poder'), de = await donde('#peleaPad [aria-label="Defensa"]'), go = await donde('#peleaPad [aria-label="Golpear"]'), sa = await donde('#peleaPad [aria-label="Saltar"]');
    await baja(1, 170, 280); await mueve(1, 170, 225); await pasa(3); const anda = await dato(() => Math.hypot(PELEA.yo.orden.mx, PELEA.yo.orden.mz));
    // Poder: un toque enseña los cuatro ataques en el sitio de los botones y el tiempo afloja; tocar uno lo lanza y vuelven los de siempre
    const op = i => donde(`#peleaPad .op:nth-of-type(${5 + i})`), toque1 = async (id, q) => { await baja(id, ...q); await pasa(3); await sube(id); await pasa(3); }, ve = () => dato(() => [document.getElementById('peleaPad').classList.contains('menu'), ...[...document.querySelectorAll('#peleaPad button')].filter(o => getComputedStyle(o).pointerEvents !== 'none').map(o => o.getAttribute('aria-label'))]);
    await toque1(2, po); await pasa(12); const abre = await ve(), lento = await dato(() => PELEA.calma); await p.waitForTimeout(250); await foto('poder');
    await baja(2, ...await op(0)); await pasa(4); const sale = await dato(() => [PELEA.yo.accion?.mov.id, PELEA.yo.orden.manten, Math.hypot(PELEA.yo.orden.mx, PELEA.yo.orden.mz) > .5]);
    await sube(2); await pasa(80); const llega = await dato(() => PELEA.rival.rec.vida < PELEA.rival.max.vida), vuelve = await ve(); await sube(1); await pasa(30);
    comprueba(nombres.slice(0, 4).join() === 'Golpear,Poder,Defensa,Saltar' && anda > .5 && abre[0] && abre.length === 6 && lento < .7 && sale[0] === 'bola-sombra' && sale[1] && sale[2] && llega && !vuelve[0] && vuelve.length === 5, 'cuatro botones; con la palanca puesta, Poder enseña los cuatro ataques, frena el tiempo, y al tocar uno sale, llega y vuelven los botones: ' + JSON.stringify([nombres, anda, abre, lento, sale, llega, vuelve]));
    const lados = []; for (const i of [1, 2, 3]) { await dato(() => { PELEA.yo.recargas = {}; }); await pasa(90); await toque1(2, po); await baja(2, ...await op(i)); await pasa(3); lados.push(await dato(i => PELEA.yo.accion?.mov.id === PELEA.yo.movs[i], i)); await sube(2); await pasa(120); }
    await pasa(330); await toque1(2, po); const abierto = (await ve())[0]; await toque1(2, po); const cerrado = !(await ve())[0]; await toque1(2, po); await pasa(400); const solo = !(await ve())[0];
    comprueba(lados.every(Boolean) && abierto && cerrado && solo, 'salen los otros tres ataques; tocar Poder otra vez lo cierra, y si no se elige nada se cierra solo: ' + JSON.stringify([lados, abierto, cerrado, solo]));
    await pasa(60); await baja(3, ...de); await pasa(20); const cubre = await dato(() => !!PELEA.yo.guardia); await sube(3); await pasa(4); const sinEsquiva = await dato(() => !PELEA.yo.esquiva && !PELEA.yo.guardia); await pasa(40);
    await baja(3, ...de); await pasa(4); await sube(3); await pasa(3); const toque = await dato(() => !!PELEA.yo.esquiva); await pasa(70);
    const lado = await dato(() => { window.__p0 = {...PELEA.yo.p}; return [Math.cos(camYaw), -Math.sin(camYaw)]; }); await baja(3, ...de); await pasa(2); await mueve(3, de[0] + 40, de[1]); await pasa(14); const va = await dato(() => [PELEA.yo.p.x - __p0.x, PELEA.yo.p.z - __p0.z]); await sube(3); await pasa(40);
    comprueba(cubre && sinEsquiva && toque && va[0] * lado[0] + va[1] * lado[1] > .5, 'Defensa: mantener bloquea, un toque esquiva y deslizar a la derecha esquiva a la derecha: ' + JSON.stringify([cubre, sinEsquiva, toque, va, lado]));
    await baja(4, ...sa); await pasa(12); const alto = await dato(() => PELEA.yo.v.y > 0 || !PELEA.yo.suelo); await mueve(4, sa[0], sa[1] + 40); await pasa(3); const abajo = await dato(() => PELEA.yo.orden.baja && !PELEA.yo.orden.sube); await sube(4); await pasa(90);
    // tres dedos a la vez, y al irse de la aplicación se suelta todo
    await baja(1, 170, 280); await mueve(1, 200, 240); await baja(2, ...go); await baja(3, 520, 150); const cam0 = await dato(() => camYaw); await mueve(3, 600, 150); await pasa(2); const tres = await dato(() => [Math.hypot(stick.x, stick.z) > .3, [...MANDOS_PELEA.pulsado.values()].includes('ligero'), camYaw]);
    await dato(() => dispatchEvent(new Event('blur'))); await pasa(1); const suelta = await dato(() => [stick.x, stick.z, MANDOS_PELEA.pulsado.size, paused]); for (const id of [1, 2, 3]) if (D.has(id)) await sube(id); await dato(() => { togglePause(false); __step(10); });
    comprueba(alto && abajo && tres[0] && tres[1] && Math.abs(tres[2] - cam0) > .1 && !suelta[0] && !suelta[1] && !suelta[2], 'saltar y bajar con el mismo botón; palanca, golpe y cámara a la vez; al salir de la aplicación no queda nada pulsado: ' + JSON.stringify([alto, abajo, tres, cam0, suelta]));
    await pelea(); const rival = await dato(() => { __step(60);   // con el rival en pie: los ataques de antes ya lo han podido tumbar
      const q = PELEA.rival, v = vec(); v.set(q.p.x, q.p.y + q.pecho - bosque.base, q.p.z).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }); await baja(5, ...rival); await pasa(3); await sube(5); await pasa(3); const fijo = await dato(() => MANDOS_PELEA.fijo); await foto('fijado'); await dato(() => MANDOS_PELEA.fija());
    comprueba(fijo, 'tocar al rival lo fija: ' + JSON.stringify([rival, fijo]));

    // 3. Formas de pantalla, zurdos y los nueve botones: enteros, dentro y sin pisarse
    const mide = (menu = false) => dato(menu => { MANDOS_PELEA.abreMenu(menu); __step(2); const b = [...document.querySelectorAll('#peleaPad button'), document.getElementById('stick')].filter(o => o.id || getComputedStyle(o).pointerEvents !== 'none').map(o => ({r: o.getBoundingClientRect(), n: o.getAttribute('aria-label') || o.id})), mal = b.filter(x => x.r.left < -1 || x.r.right > innerWidth + 1 || x.r.top < 0 || x.r.bottom > innerHeight + 1).map(x => x.n); b.forEach((x, i) => b.slice(i + 1).forEach(y => { const f = r => [Math.min(r.width, r.height) / 2, r.x + r.width / 2, r.y + r.height / 2, r.width / 2, r.height / 2], [a, ax, ay, aw, ah] = f(x.r), [c, cx, cy, cw, ch] = f(y.r); if (Math.hypot(Math.max(0, Math.abs(ax - cx) - (aw - a) - (cw - c)), Math.max(0, Math.abs(ay - cy) - (ah - a) - (ch - c))) < a + c - 1) mal.push(x.n + '+' + y.n); })); return mal; }, menu), malas = [];
    for (const [w, h, n] of [[640, 360, 'chica'], [740, 360, '18:9'], [915, 412, '20:9'], [1024, 440, '21:9'], [1180, 820, 'tableta'], [412, 915, 'de pie']]) for (const [modo, mano] of [['pocos', 'der'], ['pocos', 'izq'], ['todos', 'der']]) {
      await p.setViewportSize({width: w, height: h}); await dato(([m, l]) => { Object.assign(ENTRADAS.cfg, {modo: m, mano: l}); ENTRADAS.guarda('tactil'); __step(3); }, [modo, mano]); const m = await mide(); if (modo === 'pocos') { m.push(...(await mide(true)).map(x => 'menú: ' + x)); if (mano === 'der' && (n === 'de pie' || n === 'chica')) { await p.waitForTimeout(200); await foto(`${n.replace(/\W/g, '')}-menu`); } await dato(() => { MANDOS_PELEA.abreMenu(false); __step(2); }); } if (m.length) malas.push([n, modo, mano, m.join(' ')]); await pasa(2); if (modo === 'pocos' && (n === 'tableta' || n === 'de pie' || n === 'chica') && mano === 'der' || n === '20:9' && (mano === 'izq' || modo === 'todos')) await foto(`${n.replace(/\W/g, '')}-${modo}-${mano}`); }
    await p.setViewportSize({width: 915, height: 412}); await dato(() => { ENTRADAS.restaura(); __step(3); }); comprueba(!malas.length, 'seis formas de pantalla, diestro y zurdo, 4 y 9 botones: ' + JSON.stringify(malas));
    // 4. El editor: se arrastra, se guarda y sigue ahí
    await dato(() => { togglePause(true, 'CONTROLES'); }); await p.waitForTimeout(400); await foto('ajustes'); await dato(() => { TACTIL.edita(); }); await p.waitForTimeout(80); const pieza = await dato(() => { const r = [...document.querySelectorAll('.pieza')].find(o => o.textContent === 'Golpear').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await baja(6, ...pieza); await mueve(6, pieza[0] - 40, pieza[1] - 30); await sube(6); await foto('editor');
    const guardado = await dato(() => { TACTIL.cierra(); togglePause(false); return JSON.parse(localStorage.getItem('mewtwo-controles')).sitios.pocos?.ligero; }), nadaMas = await p.waitForTimeout(400), queda = await dato(() => { __step(3); const r = document.querySelector('#peleaPad [aria-label="Golpear"]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    comprueba(guardado && Math.hypot(queda[0] - pieza[0] + 40, queda[1] - pieza[1] + 30) < 4, 'mover un botón en el editor lo deja ahí y se guarda: ' + JSON.stringify([pieza, queda, guardado])); await dato(() => ENTRADAS.restaura());
  } else {
    // 1. Teclado: ataques con números y con letras, fijar, esquiva por delante de un ataque, y cambiar una tecla
    await pelea(); await foto('teclado'); const tecla = async (t, n) => { await p.keyboard.down(t); await pasa(n); await p.keyboard.up(t); };
    await tecla('Digit2', 4); const uno = await dato(() => PELEA.yo.accion?.mov.id); await pasa(120); await dato(() => { PELEA.yo.recargas = {}; }); await tecla('KeyE', 4); const dos = await dato(() => PELEA.yo.accion?.mov.id); await pasa(120);
    await p.keyboard.down('KeyW'); await p.keyboard.down('KeyD'); await pasa(10); const dir = await dato(() => { const o = PELEA.yo.orden; return Math.hypot(o.mx, o.mz); }); await p.keyboard.up('KeyD'); await p.keyboard.down('KeyA'); await p.keyboard.down('KeyD'); await pasa(2); const contra = await dato(() => { const o = PELEA.yo.orden, s = Math.sin(camYaw), c = Math.cos(camYaw); return o.mx * c - o.mz * s; }); for (const t of ['KeyW', 'KeyA', 'KeyD']) await p.keyboard.up(t); await pasa(20);
    await tecla('KeyT', 3); const fijo = await dato(() => [MANDOS_PELEA.fijo, PELEA.yo.mira]); await p.keyboard.down('KeyD'); await pasa(40); const cara = await dato(() => { const y = PELEA.yo, r = PELEA.rival; return Math.cos(y.cara - Math.atan2(r.p.x - y.p.x, r.p.z - y.p.z)); }); await foto('fijado'); await p.keyboard.up('KeyD'); await tecla('KeyT', 3); await pasa(20);
    comprueba(uno === 'psiquico' && dos === 'psiquico' && Math.abs(dir - 1) < .02 && Math.abs(contra) < .02 && fijo[0] && fijo[1] === 'fija' && cara > .8, 'números y letras atacan, en diagonal no se va más deprisa, dos teclas contrarias se anulan, y fijado se anda de lado mirando al rival: ' + JSON.stringify([uno, dos, dir, contra, fijo, cara]));
    const cola = await dato(() => { const y = PELEA.yo; y.recargas = {}; y.p.x = PELEA.rival.p.x + 1.3; y.p.z = PELEA.rival.p.z; __step(30); MANDOS_PELEA.pulsa('ligero'); __step(3); MANDOS_PELEA.pulsa(1); MANDOS_PELEA.pulsa('esquiva'); const v = []; for (let i = 0; i < 90; i++) { __step(1); const q = y.esquiva ? 'esquiva' : y.accion?.mov.id; if (q && v.at(-1) !== q) v.push(q); } return v; });
    comprueba(cola.includes('esquiva') && !cola.includes('psiquico'), 'esquivar borra el ataque que esperaba turno: ' + cola.join(' → '));
    await dato(() => { togglePause(true, 'CONTROLES'); }); await p.waitForTimeout(400); await foto('ajustes'); await dato(() => { document.querySelector('#mandosBox details').open = true; document.querySelector('#mandosBox [aria-label="Tecla para Ataque 1"]').click(); }); await p.keyboard.press('KeyJ'); await p.waitForTimeout(60); await dato(() => document.querySelector('#mandosBox details').scrollIntoView()); await foto('teclas'); const cambiada = await dato(() => [ENTRADAS.teclas('mov0')[0], ENTRADAS.nombre('mov0', 'teclado'), JSON.parse(localStorage.getItem('mewtwo-controles')).teclas.mov0?.[0]]);
    await dato(() => { togglePause(false); PELEA.yo.recargas = {}; __step(40); }); await tecla('KeyJ', 4); const conJ = await dato(() => PELEA.yo.accion?.mov.id); await pasa(100); await dato(() => ENTRADAS.restaura());
    comprueba(cambiada[0] === 'KeyJ' && cambiada[1] === 'J' && cambiada[2] === 'KeyJ' && conJ === 'bola-sombra', 'cambiar una tecla en el menú funciona al momento y se guarda: ' + JSON.stringify([cambiada, conJ]));
  }

  // 5. Un mando: se detecta solo, los dibujos cambian, se pelea sin soltar las palancas, se desconecta y se suelta todo
  await pelea(); await dato(() => { __enchufa('Xbox Wireless Controller (STANDARD GAMEPAD)'); __step(2); __mando.axes = [.06, .05, 0, 0]; __step(2); });
  const muerta = await dato(() => [ENTRADAS.aparato, stick.x, stick.z]); await dato(() => { __mando.axes = [0, -1, 0, 0]; __step(4); }); const usa = await dato(() => [ENTRADAS.aparato, stick.z, document.querySelector('#peleaM kbd').textContent, getComputedStyle(document.getElementById('peleaM')).display]); await foto('mando');
  const ataca = await dato(() => { PELEA.yo.recargas = {}; const r = []; __boton(4, 1); __step(3); r.push(!!MANDOS_PELEA.rueda); __mando.axes = [0, -1, 1, 0]; __step(4); r.push(PELEA.yo.accion?.mov.id); __boton(4, 0); __mando.axes = [0, 0, 0, 0]; __step(120); __boton(7, 1); __step(3); r.push(PELEA.yo.accion?.mov.id); __boton(7, 0); __step(60); __boton(6, 1); __step(20); r.push(!!PELEA.yo.guardia); __boton(6, 0); __step(20); __boton(1, 1); __step(3); r.push(!!PELEA.yo.esquiva); __boton(1, 0); __step(40); const c = camYaw; __mando.axes = [0, 0, .8, 0]; __step(20); r.push(Math.abs(camYaw - c) > .1); __mando.axes = [0, 0, 0, 0]; __step(10); return r; });
  await dato(() => { __boton(4, 1); __step(3); }); await foto('mando-poder'); await dato(() => { __boton(4, 0); __step(1); __boton(9, 1); __step(2); __boton(9, 0); __step(1); }); await p.waitForTimeout(350);
  const menu = await dato(() => { const a = paused, f0 = document.activeElement?.textContent; __boton(13, 1); __step(2); __boton(13, 0); __step(2); const f1 = document.activeElement?.textContent; __boton(1, 1); __step(2); __boton(1, 0); __step(2); return [a, f0, f1, paused]; });
  comprueba(muerta[1] === 0 && usa[0] === 'mando' && usa[1] > .95 && usa[2] === 'LB+Y' && usa[3] === 'grid' && ataca[0] && ataca[1] === 'psiquico' && /golpe/.test(ataca[2]) && ataca.slice(3).every(Boolean), 'mando de Xbox simulado: zona muerta, dibujos, LB + palanca derecha ataca, golpear, bloquear, esquivar y cámara: ' + JSON.stringify([muerta, usa, ataca]));
  comprueba(menu[0] && menu[1] !== menu[2] && !menu[3], 'el menú se maneja con el mando: ' + JSON.stringify(menu));
  const ps = await dato(() => { __mando = null; __step(2); const a = [paused, stick.x, stick.z, ENTRADAS.aparato]; __enchufa('DualSense Wireless Controller (Vendor: 054c)'); __step(2); togglePause(false); __step(2); __boton(0, 1); __step(2); const n = ENTRADAS.nombre('mov0'); __boton(0, 0); __mando.axes = [1, 0, 0, 0]; __step(2); __mando = null; __step(2); return [a, n, stick.x, paused, ENTRADAS.aparato]; });
  comprueba(ps[0][0] && ps[1] === 'L1+△' && !ps[2] && ps[3] && ps[4] !== 'mando', 'al desconectarlo se pausa y no queda nada pulsado; el de PlayStation sale con sus dibujos: ' + JSON.stringify(ps));

  // 6. El tutorial: sin poderes; cada indicación se cumple jugando, y al acabar la pelea sigue sola
  await dato(() => { togglePause(false); PELEA.empieza({...TUTORIAL.suelto(PANTALLA_PELEA.op), semilla: 4}); __step(3); stick.x = stick.z = 0; let k = 0, fin1 = 0, fin2 = 0; window.__bot = () => {
    const l = PELEA.yo, r = PELEA.rival, s = TUTORIAL.paso, M = MANDOS_PELEA, d = Math.hypot(l.p.x - r.p.x, l.p.z - r.p.z), x = (r.p.x - l.p.x) / d, z = (r.p.z - l.p.z) / d, c = Math.cos(camYaw), n = Math.sin(camYaw), va = s === 'anda' || !['bloquea', 'esquiva', 'salta', 'persigue'].includes(s) && d > 1.1, cada = q => k % q === 0, a = r.accion; k++;
    stick.x = va ? x * c - z * n : 0; stick.z = va ? -(x * n + z * c) : 0; if (s === 'anda') { stick.x = .8; stick.z = 0; } M.accion('guardia', s === 'bloquea' && !!a, 'bot3');
    if (['golpea', 'combo', 'libre', 'fin', ''].includes(s) && d < 1.8 && cada(13)) { M.accion('ligero', true, 'bot'); fin1 = k + 3; } if (s === 'fuerte' && d < 1.8 && !l.accion && cada(50)) { M.accion('ligero', true, 'bot'); fin1 = k + 26; }
    if (s === 'aire') { if (l.suelo && d < 2 && cada(40)) { M.accion('salta', true, 'bot2'); fin2 = k + 8; } if (!l.suelo && cada(9)) { M.accion('ligero', true, 'bot'); fin1 = k + 3; } }
    if (s === 'persigue' && d > 2.6 && cada(16)) { M.accion('salta', true, 'bot2'); fin2 = k + 5; }
    if (s === 'esquiva' && a?.fase === 1 && !l.esquiva && cada(6)) M.pulsa('esquiva'); if (s === 'salta' && l.suelo && PELEA.b.ataques.some(o => o.forma === 'onda')) M.pulsa('salta'); if (k === fin1) M.accion('ligero', false, 'bot'); if (k === fin2) M.accion('salta', false, 'bot2'); }; });
  const pasos = [], cuando = [], botonesT = await dato(() => [...document.querySelectorAll('#peleaPad button')].map(o => o.getAttribute('aria-label')).join()); let seg = 0; for (; seg < 220; seg++) { const s = await dato(() => { for (let i = 0; i < 30 && TUTORIAL.activo; i++) { __bot(); __step(1); } return TUTORIAL.activo ? TUTORIAL.paso : 'ya'; }); if (pasos.at(-1) !== s) { pasos.push(s); cuando.push(seg / 2); if (s === 'combo' || s === 'bloquea') await foto('tutorial-' + s); } if (s === 'ya') break; }
  const luego = await dato(() => { const r = PELEA.b.luchadores[1]; stick.x = stick.z = 0; MANDOS_PELEA.suelta(); return [r.sinMente, PELEA.yo.movs.length, PELEA.yo.rec.vida > PELEA.yo.max.vida * .6, document.getElementById('peleaGuia').hidden]; });
  comprueba(pasos.join() === 'anda,golpea,combo,libre,bloquea,esquiva,libre,salta,fuerte,aire,persigue,fin,ya' && !luego[0] && luego[1] === 0 && luego[2] && luego[3] && (!movil || botonesT === 'Golpear,Defensa,Saltar'), `el tutorial va paso a paso, solo con golpes, y acaba en una pelea normal (${seg / 2} s): ` + JSON.stringify([pasos, luego, botonesT, cuando]));

  // 7. La parte de controles del laboratorio y el rival de práctica
  await dato(() => { togglePause(false); LABORATORIO.prueba('dispara'); }); await p.waitForTimeout(900); const prac = await dato(() => { if (PANTALLA_PELEA.leyendo) PANTALLA_PELEA.cierra(); let n = 0; for (let i = 0; i < 480; i++) { __step(1); n = Math.max(n, PELEA.b.ataques.length); } return [n, document.getElementById('laboTexto').textContent.split('\n').slice(0, 11)]; }); await foto('laboratorio');
  comprueba(prac[0] > 0 && /CONTROLES/.test(prac[1][0]) && prac[1].length >= 9, 'practicar los mandos: el rival dispara y se ve todo lo que entra: ' + JSON.stringify(prac));
  comprueba(!errores.length, 'sin errores' + (errores.length ? ': ' + [...new Set(errores)].slice(0, 5).join(' | ') : ''));
  await navegador.close();
}
await Promise.all(cuales.map(probar));
console.log(fallos ? `\n${fallos} fallos` : '\nTodo bien'); process.exit(fallos ? 1 : 0);
