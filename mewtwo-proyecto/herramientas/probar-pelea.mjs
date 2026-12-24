// Prueba en navegador del combate nuevo (aventura/combate), en PC y en móvil: con el menú, las teclas y los botones de verdad.
// Las reglas (daño, choques, IA…) se prueban sin navegador en probar-combate.mjs. Uso: node herramientas/probar-pelea.mjs [pelea|pc|movil]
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
  p.on('console', m => { if (m.type() === 'error' || /THREE/.test(m.text()) && !/build\/three/.test(m.text())) errores.push(m.text().slice(0, 600)); });
  await p.addInitScript(() => {   // reloj virtual: el juego avanza solo cuando la prueba lo dice
    localStorage.setItem('aventura-pantalla-completa', '0');
    let vt = performance.now(); const q = [];
    performance.now = () => vt; window.requestAnimationFrame = cb => { q.push(cb); return q.length; };
    window.__dibuja = false; window.__step = n => { for (let i = 0; i < n; i++) { vt += 1000 / 60; q.splice(0).forEach(f => f(vt)); } };
  });
  await p.goto('file://' + path.join(raiz, 'dist', movil ? 'Aventura-Movil.html' : 'Aventura-PC.html'));
  await p.waitForFunction(() => typeof LABORATORIO !== 'undefined' && document.getElementById('partida'), null, {polling: 50, timeout: 60000});
  await p.evaluate(() => { const d = renderer.render.bind(renderer); renderer.render = (e, c) => { if (__dibuja) d(e, c); else { e.updateMatrixWorld(); c.updateMatrixWorld(); } }; document.querySelector('#sinGpu button')?.click(); __step(8); });
  await p.waitForFunction(() => !document.getElementById('carga'), null, {polling: 50, timeout: 4000}).catch(() => {}); await p.evaluate(() => {const c = document.getElementById('carga'); if (c) c.style.display = 'none'; });
  const foto = async nombre => {
    await p.evaluate(() => { __dibuja = true; __step(1); const g = renderer.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); __dibuja = false; });
    const jpg = await p.screenshot({type: 'jpeg', quality: 62, scale: 'css', timeout: 60000, ...(process.env.FOTOS ? {path: path.join(process.env.FOTOS, `${cual}-${nombre}.jpg`)} : {})});
    if (process.env.CI) console.log(jpg.toString('base64').match(/.{1,3000}/g).map((t, i) => `IMAGEN pelea-${cual}-${nombre} ${i} ${t}`).join('\n'));
  };
  const pasa = n => p.evaluate(n => __step(n), n), espera = ms => p.waitForTimeout(ms);
  // Un dedo o una tecla de verdad, sobre el botón de verdad
  const TECLA = {'Golpear': 'KeyG', 'Saltar': 'Space', 'Esquivar': 'ShiftLeft', 'Bloquear': 'KeyB', 'Concentración': 'Tab', 'Recobrar': 'KeyX'};
  const pulsa = async (que, cuadros) => {
    if (!movil) { const t = typeof que === 'number' ? ['KeyQ', 'KeyE', 'KeyR', 'KeyF'][que] : TECLA[que]; await p.keyboard.down(t); await pasa(cuadros); await p.keyboard.up(t); return; }
    // en el móvil hay cuatro botones: un ataque es tocar «Poder» y luego el ataque, y esquivar, un toque en «Defensa»
    if (typeof que === 'number') { await p.evaluate(i => { const f = 'prueba'; MANDOS_PELEA.abreMenu(true); __step(2); MANDOS_PELEA.accion('mov' + i, true, f); }, que); await pasa(cuadros); await p.evaluate(i => { MANDOS_PELEA.accion('mov' + i, false, 'prueba'); MANDOS_PELEA.abreMenu(false); }, que); return; }
    if (que === 'Concentración' || que === 'Recobrar') { await p.evaluate(q => MANDOS_PELEA.pulsa(q), que === 'Recobrar' ? 'respira' : 'concentra'); await pasa(cuadros); return; }
    if (que === 'Esquivar' || que === 'Bloquear') que = 'Defensa';
    const manda = (tipo, que) => p.evaluate(([tipo, que]) => { const o = document.querySelector(`#peleaPad [aria-label="${que}"]`), c = o.getBoundingClientRect(); o.dispatchEvent(new PointerEvent(tipo, {pointerId: 7, pointerType: 'touch', bubbles: true, cancelable: true, clientX: c.x + c.width / 2, clientY: c.y + c.height / 2})); }, [tipo, que]);
    await manda('pointerdown', que); await pasa(cuadros); await manda('pointerup', que);
  };

  // 1. Del menú a la pelea
  await p.evaluate(() => { document.getElementById('partida').hidden = true; ESTILO.enMenu(); togglePause(false); __step(90); });   // sin la escena del principio, que se prueba en probar-mapa.mjs
  const antes = await p.evaluate(() => { togglePause(true); return [pos.x, pos.z, bosque.base + pos.y - terreno.altura(pos.x, pos.z)]; }); await espera(450); await foto('menu');
  const menu = await p.evaluate(() => { const b = [...document.querySelectorAll('#menuLista button')], q = b.map(x => x.getBoundingClientRect()); b.find(x => x.textContent === 'Combate de prueba').click(); return {n: b.length, caben: q.every(r => r.bottom <= innerHeight && r.height >= 40)}; }); await espera(350); await foto('preparar');
  const pagina = await p.evaluate(() => { const s = [...document.querySelectorAll('#peleaBox label')].map(l => l.firstChild.textContent + ':' + l.querySelector('select').value); [...document.querySelectorAll('#peleaBox label')].find(l => /^Dificultad/.test(l.textContent)).querySelector('select').value; document.querySelector('#peleaBox .ya').click(); return s; });
  await p.waitForFunction(() => PELEA.activa, null, {polling: 50, timeout: 20000}); await espera(300);
  comprueba(menu.caben && pagina.length >= 16 && await p.evaluate(() => PELEA.activa && !paused && PELEA.yo.especie === 'astraver' && document.body.classList.contains('pelea')), `se entra a la pelea desde el menú (${menu.n} botones, ${pagina.length} opciones)`);
  // La primera vez con cada Pokémon sale qué hace cada ataque, y la pelea espera
  const hoja = await p.evaluate(() => { const c = document.querySelector('#peleaFicha>div').getBoundingClientRect(), n = document.querySelectorAll('#peleaFicha li').length, t = PELEA.b.t; __step(20); return {abierta: PANTALLA_PELEA.leyendo, n, cabe: c.y >= 0 && c.bottom <= innerHeight, espera: PELEA.b.t === t}; }); await foto('ataques');
  await p.evaluate(() => document.querySelector('#peleaFicha button').click()); await pasa(20);
  comprueba(hoja.abierta && hoja.n === 9 && hoja.cabe && hoja.espera && await p.evaluate(() => !PANTALLA_PELEA.leyendo && PELEA.b.t > 0), 'la hoja «Los ataques de…» sale, cabe, y la pelea espera a que se cierre: ' + JSON.stringify(hoja));
  // Una pelea que se pueda repetir: misma semilla y el rival quieto
  await p.evaluate(() => PELEA.empieza({yo: 'astraver', rival: 'mewtwo', lugar: 'claro', semilla: 5, quieto: true, sinFin: true})); await pasa(20); await foto('empieza');
  comprueba(await p.evaluate(() => { const V = e => { const r = document.getElementById(e).getBoundingClientRect(); return r.width > 40 && r.x >= 0 && r.right <= innerWidth && r.y >= 0 && r.bottom <= innerHeight; }; return V('peleaR') && V('peleaY') && (!document.getElementById('pad') || getComputedStyle(document.getElementById('pad')).display === 'none'); }), 'barras a la vista y lo de explorar, escondido');

  // 2. Cada mando hace lo suyo
  const dato = f => p.evaluate(f);
  const x0 = await dato('[PELEA.yo.p.x,PELEA.yo.p.z,PELEA.yo.p.y]');
  if (movil) await p.evaluate(() => { stick.z = 1; }); else await p.keyboard.down('KeyW'); await pasa(45); if (movil) await p.evaluate(() => { stick.z = 0; }); else await p.keyboard.up('KeyW');
  const anda = await dato('[PELEA.yo.p.x,PELEA.yo.p.z,V3d(PELEA.yo.p,PELEA.rival.p)]'.replace('V3d', 'COMBATE.V.plano'));
  await pasa(20); await pulsa('Saltar', 14); const salta = await dato('PELEA.yo.p.y-PELEA.yo.flota-terreno.altura(PELEA.yo.p.x,PELEA.yo.p.z)'); await pasa(70);
  await pulsa('Esquivar', 4); await pasa(2); const esquiva = await dato('!!PELEA.yo.esquiva'); await pasa(50);
  await p.evaluate(() => { PELEA.yo.rec.concentracion = PELEA.yo.max.concentracion; }); await pulsa('Concentración', 8); const lenta = await dato('PELEA.b.lento'); await foto('concentracion'); await pulsa('Concentración', 3); await pasa(20);
  comprueba(Math.hypot(anda[0] - x0[0], anda[1] - x0[1]) > 1.5 && salta > .4 && esquiva && lenta < .6, `anda ${Math.hypot(anda[0] - x0[0], anda[1] - x0[1]).toFixed(1)} m hacia donde mira la cámara, salta ${salta.toFixed(2)} m, esquiva y se concentra (el tiempo va a ${lenta.toFixed(2)})`);
  const vida = () => dato('PELEA.rival.rec.vida'), v0 = await vida(); await pulsa(1, 40); await foto('onda'); await pasa(60); const v1 = await vida(); await foto('impacto');
  await p.evaluate(() => { const y = PELEA.yo, r = PELEA.rival, d = COMBATE.V.norm({x: y.p.x - r.p.x, y: 0, z: y.p.z - r.p.z}); y.p.x = r.p.x + d.x * 1.05; y.p.z = r.p.z + d.z * 1.05; }); await pasa(30);
  if (movil) await pulsa('Golpear', 70); else { await p.mouse.move(560, 300); await p.evaluate(() => mundo.boton({button: 0})); await pasa(70); await p.mouse.down(); await p.mouse.up(); await p.evaluate(() => dispatchEvent(new MouseEvent('mouseup', {button: 0}))); } const v2 = await vida(); await foto('golpes');
  comprueba(v1 < v0 && v2 < v1, `el movimiento a distancia y los golpes seguidos llegan (${v0.toFixed(0)} → ${v1.toFixed(0)} → ${v2.toFixed(0)})`);

  // Mantener el botón de golpear: primero el rápido y enseguida el fuerte. Y el aviso de lo que viene
  const largo = await p.evaluate(() => { const y = PELEA.yo, r = PELEA.rival, v = []; r.orden.mov = null; __step(60); y.p.x = r.p.x + 1.3; y.p.z = r.p.z; __step(20); mobile ? MANDOS_PELEA.dedo('ligero', true) : mundo.boton({button: 0}); for (let i = 0; i < 50; i++) { __step(1); const m = PELEA.yo.accion?.mov.id; if (m && v.at(-1) !== m) v.push(m); } mobile ? MANDOS_PELEA.dedo('ligero', false) : dispatchEvent(new MouseEvent('mouseup', {button: 0})); return v; });
  const aviso = await p.evaluate(() => { __step(80); const r = PELEA.rival; let v = 0; for (let i = 0; i < 300; i++) { if (!r.accion) { r.orden.apunta = COMBATE.centro(PELEA.yo); r.orden.mov = r.movs[0]; } __step(1); v = Math.max(v, +document.getElementById('peleaAviso').style.opacity || 0); if (v && r.accion?.total > .2) break; } return [v, document.getElementById('peleaQue').textContent]; }); await foto('aviso');
  comprueba(largo[0] === 'golpe-1' && largo.includes('alza') && aviso[0] === 1 && aviso[1].length > 3, 'mantener da el golpe fuerte y se avisa del ataque del rival: ' + JSON.stringify([largo, aviso]));

  // 3. Un choque de rayos, que se vea y se decida
  await p.evaluate(() => PELEA.empieza({yo: 'mewtwo', rival: 'charmander', lugar: 'claro', movs: ['rayo', 'psiquico', 'bola-sombra', 'hiperrayo'], semilla: 3, quieto: true, sinFin: true})); await pasa(10);
  const choque = await p.evaluate(() => { const [x, y] = PELEA.b.luchadores; let n = 0, c = 0; for (const l of [x, y]) l.sinCoste = true; y.orden.apunta = COMBATE.centro(x); y.orden.mov = 'lanzallamas'; __step(6); MANDOS_PELEA.pulsa(0); for (; n < 200 && c < 20; n++) { y.orden.manten = x.orden.manten = true; x.orden.apunta = COMBATE.centro(y); y.orden.apunta = COMBATE.centro(x); __step(1); if (PELEA.b.forcejeos.length) c++; } return {n, c, barra: !document.getElementById('peleaTira').hidden}; });
  await foto('choque'); comprueba(choque.c > 5 && choque.barra, 'dos rayos se encuentran y sale la barra del choque: ' + JSON.stringify(choque));

  // 3b. Doble Equipo: las copias se dibujan de verdad donde dice el núcleo. Y se ataca saltando
  await p.evaluate(() => PELEA.empieza({yo: 'astreo', rival: 'gardevoir', lugar: 'claro', movs: ['doble-equipo', 'rapidez'], semilla: 3, quieto: true, sinFin: true})); await pasa(20);
  const doble = await p.evaluate(() => { MANDOS_PELEA.pulsa(0); __step(70); scene.updateMatrixWorld(); const S = PELEA.b.ilusiones, m = []; scene.traverse(o => { if (o.userData.de && o.visible) m.push(o.matrixWorld.elements); }); return {copias: S.length, dibujadas: S.filter(s => m.some(e => Math.hypot(e[12] - s.p.x, e[14] - s.p.z) < .8)).length, cartel: document.getElementById('peleaR').textContent}; }); await foto('doble');
  const aereo = await p.evaluate(() => { __step(30); const y = PELEA.yo, r = PELEA.rival; r.rec.estabilidad = 100; y.p.x = r.p.x + 1.8; y.p.z = r.p.z; __step(20); const v = r.rec.vida; MANDOS_PELEA.dedo?.('salta', true); __step(10); MANDOS_PELEA.pulsa('ligero'); let id = '', alto = 0; for (let i = 0; i < 30; i++) { __step(1); if (y.accion && !y.suelo) id = y.accion.mov.id; alto = Math.max(alto, y.p.y - terreno.altura(y.p.x, y.p.z)); } MANDOS_PELEA.dedo?.('salta', false); __step(40); return [id, +alto.toFixed(2), +(v - r.rec.vida).toFixed(1)]; });
  comprueba(doble.copias === 6 && doble.dibujadas === 6 && /No sabe/.test(doble.cartel) && aereo[0] === 'zarpa-aire-1' && aereo[2] > 0, 'Doble Equipo llena el sitio de copias y se pega saltando: ' + JSON.stringify([doble, aereo]));
  if (movil) { const q = await p.evaluate(() => { const b = [...document.querySelectorAll('#peleaPad button:not(.op)')].map(o => ({r: o.getBoundingClientRect(), red: getComputedStyle(o).borderRadius === '50%', n: o.getAttribute('aria-label'), corta: o.lastChild.scrollWidth > o.clientWidth})), mal = b.filter(x => x.corta || x.r.right > innerWidth + 1 || x.r.top < 0 || x.r.bottom > innerHeight + 1).map(x => x.n); b.forEach((x, i) => b.slice(i + 1).forEach(y => { const cx = (a, c) => (a.left + a.right - c.left - c.right) / 2, cy = (a, c) => (a.top + a.bottom - c.top - c.bottom) / 2; if (x.red && y.red ? Math.hypot(cx(x.r, y.r), cy(x.r, y.r)) < (x.r.width + y.r.width) / 2 : x.r.left < y.r.right && x.r.right > y.r.left && x.r.top < y.r.bottom && x.r.bottom > y.r.top) mal.push(x.n + '+' + y.n); })); return [b.length, mal]; }); comprueba(q[0] === 4 && !q[1].length, 'botones enteros, dentro de la pantalla y sin pisarse: ' + JSON.stringify(q)); }

  // 4. Todas las especies pelean entre ellas, y el laboratorio
  const todas = await p.evaluate(() => { const e = PELEA.especies(), r = []; e.forEach((yo, i) => { const rival = e[(i + 1) % e.length]; PELEA.empieza({yo, rival, lugar: PELEA.lugares()[i % PELEA.lugares().length].id, clima: Object.keys(COMBATE.DATOS.climas)[i % 9], mira: true, nivel: 'experto', semilla: 9 + i}); __step(240); const l = PELEA.b.luchadores; r.push([yo, rival, l.every(q => Number.isFinite(q.p.x + q.p.y + q.p.z + q.rec.vida)), +(l[0].max.vida + l[1].max.vida - l[0].rec.vida - l[1].rec.vida).toFixed(0)]); }); return r; });
  comprueba(todas.length >= 6 && todas.every(r => r[2]) && todas.filter(r => r[3] > 0).length >= todas.length - 2, `${todas.length} parejas de especies, sitios y climas: ` + todas.map(r => r[0] + '-' + r[1] + ' ' + r[3]).join(', '));
  await p.evaluate(() => { PELEA.empieza({yo: 'astraver', rival: 'astreo', lugar: 'claro', semilla: 5, nivel: 'experto'}); __step(60); Object.assign(LABORATORIO.S, {cajas: true, golpes: true, rutas: true, estados: true, ia: true, daño: true, rinde: true}); LABORATORIO.abre(true); __step(120); }); await foto('laboratorio');
  const lab = await p.evaluate(() => { const t = document.getElementById('laboTexto').textContent, a = document.querySelector('#labo .numeros input[type=number]'); a.value = 77; a.dispatchEvent(new Event('change')); const cambia = JSON.stringify(LABORATORIO.cambios()).includes('77'); LABORATORIO.S.parado = true; LABORATORIO.aplica(); const n = PELEA.b.pasos; __step(20); const quieto = PELEA.b.pasos === n; PELEA.b.paso(); const uno = PELEA.b.pasos - n; LABORATORIO.S.parado = false; for (const k of ['cajas', 'golpes', 'rutas', 'estados', 'ia', 'daño', 'rinde']) LABORATORIO.S[k] = false; LABORATORIO.aplica(); LABORATORIO.abre(false); return {texto: /RENDIMIENTO/.test(t) && /DECIDE/.test(t) && /energía/.test(t), cambia, quieto, uno}; });
  comprueba(lab.texto && lab.cambia && lab.quieto && lab.uno === 1, 'laboratorio: enseña los datos, cambia un número en marcha, para el tiempo y avanza un paso: ' + JSON.stringify(lab));

  // 4b. Estadísticas: el banco de criaturas, el campo de pruebas, y lo que gana el protagonista
  const banco = await p.evaluate(() => { LABORATORIO.S.parado = false; LABORATORIO.aplica(); const l = PELEA.yo, v = l.stats.ps, i = document.querySelector('#labo .banco input[aria-label="Nivel"]'); i.value = 80; i.dispatchEvent(new Event('change')); const sube = [v, l.stats.ps, PELEA.yo === l]; PELEA.repite(); __step(10); return {sube, queda: PELEA.yo.nivel}; });
  comprueba(banco.sube[1] > banco.sube[0] * 1.4 && banco.sube[2] && banco.queda === 80, 'laboratorio: subir el nivel se nota al momento y se queda al repetir: ' + JSON.stringify(banco));
  await p.evaluate(() => LABORATORIO.campo({yo: 'mewtwo', rival: 'charmander', lugar: 'altiplano', nivel: 'normal'})); await p.waitForFunction(() => PELEA.o.campo && PELEA.yo.especie === 'mewtwo', null, {polling: 50, timeout: 20000}); await espera(300); await p.evaluate(() => document.querySelector('#peleaFicha button')?.click()); await pasa(30);
  const campo = await p.evaluate(() => { const b = PELEA.b, l = b.luchadores[0], r = b.luchadores[1]; for (let i = 0; i < 2; i++) { l.orden.apunta = COMBATE.centro(r); l.orden.mov = l.movs[i]; __step(110); } const total = BANCO.m.total, vivo = r.rec.vida, n = b.entorno.objetos.filter(o => o.tipo === 'monolito').length; PELEA.cambia({yo: 'regigigas', individuo: null, ajustes: null}); __step(30); return {total: Math.round(total), vivo: vivo > 0, monolitos: n, ahora: PELEA.yo.especie, texto: /MEDIDAS/.test(document.getElementById('laboTexto').textContent), panel: LABORATORIO.abierto}; }); await foto('campo');
  comprueba(campo.total > 5 && campo.vivo && campo.monolitos > 0 && campo.ahora === 'regigigas' && campo.texto && campo.panel, 'campo de pruebas: mide, el rival no cae y se cambia de criatura sin salir: ' + JSON.stringify(campo));
  const crece = await p.evaluate(() => {
    const pelea = (op, gana) => { PELEA.empieza({yo: 'astreo', rival: 'charmander', lugar: 'claro', semilla: 5, quieto: true, nivelRival: 5, ...op}); __step(20); const q = PELEA.b.luchadores[gana ? 1 : 0]; q.rec.vida = 0; PELEA.b.vence?.(q, PELEA.b.luchadores[gana ? 0 : 1]); __step(30); };
    PROGRESO.reinicia(); const a = PROGRESO.individuo; pelea({}, true); const b = PROGRESO.individuo; PELEA.acaba(); PELEA.empieza({yo: 'astreo', rival: 'charmander', lugar: 'claro', semilla: 5, quieto: true, nivelRival: 5, cuenta: true}); __step(20); const nivel = PELEA.yo.nivel, q = PROGRESO.cobra(true), c = PROGRESO.individuo, g = JSON.parse(JSON.stringify(partida.foto())); PROGRESO.reinicia(); const vacio = PROGRESO.individuo.exp; partida.aplica(partida.revisa(g)); const d = PROGRESO.individuo; PROGRESO.reinicia();
    return {empieza: [a.nivel, a.exp], prueba: b.exp, nivel, gana: q && [q.exp, q.ahora], luego: c.exp, vacio, guardada: d.exp, iguales: JSON.stringify(a.iv) === JSON.stringify(b.iv)}; });
  comprueba(crece.empieza[0] === 5 && crece.nivel === 5 && crece.prueba === crece.empieza[1] && crece.luego > crece.empieza[1] && crece.guardada === crece.luego && crece.vacio === crece.empieza[1] && crece.iguales, 'el protagonista gana experiencia en la historia, no en las pruebas, y se guarda con la partida: ' + JSON.stringify(crece));

  // 5. Acabar, repetir y volver donde se estaba
  await p.evaluate(() => { PELEA.empieza({yo: 'astraver', rival: 'charmander', lugar: 'claro', semilla: 5, quieto: true}); __step(20); const y = PELEA.yo, r = PELEA.rival; r.rec.vida = 1; y.p.x = r.p.x + .8; y.p.z = r.p.z; __step(10); for (let i = 0; i < 40 && PELEA.b.fase === 'lucha'; i++) { MANDOS_PELEA.pulsa('ligero'); __step(12); } __step(60); }); await foto('ganar'); await p.evaluate(() => { let n = 0; while (!paused && n++ < 400) __step(1); }); await espera(400); await foto('final');
  const final = await p.evaluate(() => [document.getElementById('menuTitulo').textContent, paused, [...document.querySelectorAll('#menuLista button')].map(b => b.textContent).join()]);
  await p.evaluate(() => [...document.querySelectorAll('#menuLista button')].find(b => b.textContent === 'Repetir').click()); await espera(150); await pasa(20); const otra = await p.evaluate(() => PELEA.b.fase === 'lucha' && PELEA.rival.rec.vida > 50 && !paused);
  await p.evaluate(() => { togglePause(true); [...document.querySelectorAll('#menuLista button')].find(b => b.textContent === 'Salir del combate').click(); }); await espera(700); await pasa(30); await foto('vuelta');
  const vuelta = await p.evaluate(() => [pos.x, pos.z, bosque.base + pos.y - terreno.altura(pos.x, pos.z), PELEA.activa, !!mundo.simula, cam.up.y, document.body.classList.contains('pelea')]);
  comprueba(final[0] === 'Has ganado' && final[1] && /Repetir.*Cambiar.*Salir/.test(final[2]) && otra, 'se gana, sale el menú del final y se repite: ' + final.join(' · '));
  comprueba(Math.hypot(vuelta[0] - antes[0], vuelta[1] - antes[1]) < .6 && Math.abs(vuelta[2] - antes[2]) < .5 && !vuelta[3] && !vuelta[4] && vuelta[5] === 1 && !vuelta[6], 'al salir se vuelve al mismo sitio: ' + JSON.stringify([antes, vuelta]));
  comprueba(!errores.length, 'sin errores' + (errores.length ? ': ' + [...new Set(errores)].slice(0, 5).join(' | ') : ''));
  await navegador.close();
}
await Promise.all(cuales.map(probar));
console.log(fallos ? `\n${fallos} fallos` : '\nTodo bien'); process.exit(fallos ? 1 : 0);
