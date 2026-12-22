// Prueba en navegador (necesita Playwright: npm i --no-save playwright && npx playwright install chromium).
// GitHub Actions la ejecuta en cada subida (.github/workflows/juego.yml); no hace falta lanzarla a mano.
// · Juego (PC y móvil): las cuatro opciones de personaje, todos los ataques, cambio de personaje durante una carga, y combate contra
//   cada rival: que ataque, que reciba daño, K.O. del rival y del jugador con nueva ronda, sin valores rotos (NaN).
// · Editor: abre el juego, cambia un dato y un color, guarda, y el juego guardado arranca con el cambio y se puede separar.
// Uso: node herramientas/probar.mjs [pc|movil|editor|pc-personajes|pc-rivales|pc-nuevo|movil-personajes|movil-rivales|movil-nuevo|pc-gardevoir|movil-gardevoir]   (sin argumento, todo)
import fs from 'node:fs';
import os from 'node:os';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import zlib from 'node:zlib';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch { console.error('Falta Playwright: npm i -D playwright && npx playwright install chromium'); process.exit(2); }
const {chromium} = playwright;
const cuales = process.argv[2] ? [process.argv[2]] : ['pc', 'movil', 'editor'];
// En GitHub se usa el Chrome que ya trae la máquina (PROBAR_CANAL=chrome) y así no hay que instalar ningún navegador.
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'];
const CANAL = process.env.PROBAR_CANAL || process.env.CANAL_CHROMIUM;
const lanza = async () => {
  if (CANAL) try { return await chromium.launch({channel: CANAL, args: ARGS}); } catch (e) { console.log('No se pudo abrir ' + CANAL + ': se usa el Chromium de Playwright'); }
  return chromium.launch({args: ARGS});
};
let fallos = 0;

// Proyecto de prueba: el mismo, sin Regigigas y con un Pokémon añadido con nuevo-pokemon.mjs. Compila, y separar devuelve lo mismo.
function proyectoNuevo() {
  const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'nuevo-')), 'p'), nodo = (...a) => execFileSync(process.execPath, a, {cwd: dir, stdio: 'pipe'});
  for (const c of ['src', 'datos', 'editor', 'herramientas', 'vendor']) fs.cpSync(path.join(raiz, c), path.join(dir, c), {recursive: true});
  for (const f of ['pokemon/regigigas.json', 'modelos/regigigas-pc.titan', 'modelos/regigigas-movil.titan', 'sonidos/regigigas.pcm']) fs.rmSync(path.join(dir, 'datos', f));
  nodo('herramientas/nuevo-pokemon.mjs', 'prueba', 'Prueba', '--altura', '0.9', '--tipo', 'Agua', '--color', '#4f9dff');
  nodo('herramientas/compilar.mjs');
  nodo('herramientas/separar.mjs', 'dist/Charmander-PC.html', 'dist/Charmander-Movil.html', '--destino', 'vuelta');
  const lista = d => fs.readdirSync(path.join(dir, d), {recursive: true}).filter(f => fs.statSync(path.join(dir, d, f)).isFile()).sort();
  const igual = ['src', 'datos'].every(d => JSON.stringify(lista(d)) === JSON.stringify(lista('vuelta/' + d)) && lista(d).every(f => !Buffer.compare(fs.readFileSync(path.join(dir, d, f)), fs.readFileSync(path.join(dir, 'vuelta', d, f)))));
  return {dist: path.join(dir, 'dist'), igual};
}

// parte: 'nuevo' (un Pokémon añadido con la plantilla), 'personajes' (ataques y cambios de personaje), 'rivales' (combate) o nada para las dos.
async function probar(cual, parte) {
  const hacer = s => ['nuevo', 'gardevoir'].includes(s) ? parte === s : !parte || parte === s, nuevo = hacer('nuevo') ? proyectoNuevo() : null;
  const movil = cual === 'movil';
  const navegador = await lanza();
  const p = await navegador.newPage(movil ? {viewport: {width: 915, height: 412}, isMobile: true, hasTouch: true} : {viewport: {width: 960, height: 540}});
  const errores = [];
  p.on('pageerror', e => errores.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });
  // Reloj virtual: el juego avanza cuadro a cuadro cuando la prueba lo pide.
  await p.addInitScript(() => {
    window.__real = performance.now.bind(performance);
    // Cuenta los programas que se compilan en la GPU: compilar en mitad del combate es lo que provoca tirones.
    window.__programas = 0;
    const enlaza = WebGL2RenderingContext.prototype.linkProgram;
    WebGL2RenderingContext.prototype.linkProgram = function (x) { window.__programas++; return enlaza.call(this, x); };
    let vt = performance.now(); const q = [];
    performance.now = () => vt; window.requestAnimationFrame = cb => { q.push(cb); return q.length; };
    window.__step = ms => { vt += ms; const c = q.splice(0); c.forEach(f => f(vt)); };
    // Para ir más rápido, avanza() solo dibuja algunos cuadros; en los demás actualiza las matrices como lo haría el dibujo.
    window.__dibuja = true;
    addEventListener('DOMContentLoaded', () => {
      const espera = setInterval(() => {
        if (typeof renderer === 'undefined') return; clearInterval(espera);
        const dibuja = renderer.render.bind(renderer);
        renderer.render = (escena, camara) => { if (window.__dibuja) return dibuja(escena, camara); escena.updateMatrixWorld(); if (!camara.parent) camara.updateMatrixWorld(); };
      }, 5);
    });
  });
  await p.goto('file://' + path.join(nuevo?.dist || path.join(raiz, 'dist'), movil ? 'Charmander-Movil.html' : 'Charmander-PC.html'));
  await p.waitForTimeout(1500);
  // Avanza n cuadros y anota qué ataques se vieron. Dibuja 1 de cada DIBUJO_CADA (8 si no se indica) y el último; entonces espera a la GPU.
  const cada = Math.max(1, Number(process.env.DIBUJO_CADA) || 8);
  const avanza = (n, cadaN = cada) => p.evaluate(async ([n, cada]) => {
    const gl = renderer.getContext(), px = new Uint8Array(4), r = {ids: [], rayo: 0, fuego: 0, luz: 0, bolas: 0, yMax: 0};
    for (let i = 0; i < n; i++) {
      __dibuja = i % cada === cada - 1 || i === n - 1; __step(1000 / 60);
      const id = action?.id; if (id && r.ids.at(-1) !== id) r.ids.push(id);
      if (beamGroup.visible) r.rayo++; if (idJugador() === 'charmander' && id === 'ray' && flash.intensity > 1) r.fuego++; if (idJugador() === 'charmander' && (!action || action.p >= action.hit)) r.luz = Math.max(r.luz, flash.intensity); r.bolas = Math.max(r.bolas, balls.length); r.yMax = Math.max(r.yMax, pos.y);
      if (__dibuja) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); await new Promise(f => setTimeout(f, 5)); }
    }
    __dibuja = true;
    return r;
  }, [n, cadaN]);
  const centro = async sel => { const b = await p.locator(sel).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  // En PC se usa el teclado; en móvil, los botones de la pantalla.
  const pulsa = async (tecla, boton, cuadros) => {
    if (!movil) { await p.keyboard.down(tecla); const r = await avanza(cuadros); await p.keyboard.up(tecla); return r; }
    const [x, y] = await centro(boton); await p.mouse.move(x, y); await p.mouse.down(); const r = await avanza(cuadros); await p.mouse.up(); return r;
  };
  const comprueba = (ok, texto) => { console.log(`  ${ok ? 'OK ' : 'MAL'} ${texto}`); if (!ok) fallos++; };

  const quien = () => p.evaluate(() => ({regigigas: 'REGIGIGAS', charmander: 'CHARMANDER'})[idJugador()] || (seleccion.forma === 'clasico' ? 'CLÁSICO' : seleccion.forma === 'blindado' ? 'BLINDADO' : idJugador()));
  const cambia = async () => { if (movil) await p.click('.id'); else await p.keyboard.press('KeyB'); return avanza(10); };
  const estado = () => p.evaluate(() => ({accion: action?.id || null, bolas: balls.length, energia: energy, dragon: dragon.rig.visible, mewtwo: hero.obj.visible, titan: !!actoresJugador.regigigas?.raiz.visible, escala: player.scale.x}));
  const programas = () => p.evaluate(() => __programas);
  const antesDeEmpezar = await programas();
  await avanza(30);
  if (hacer('personajes')) {
  console.log(`${cual} · medidas: el juego arranca en ${await p.evaluate(() => Math.round(performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd))} ms; programas de la GPU: ${antesDeEmpezar} al cargar y ${await programas()} tras el primer dibujo`);
  for (const forma of ['CHARMANDER', 'CLÁSICO', 'BLINDADO', 'REGIGIGAS']) {
    if (forma !== 'CHARMANDER') await cambia();
    const programasAntes = await programas();
    const nombre = await quien(), charm = forma === 'CHARMANDER', titan = forma === 'REGIGIGAS';
    console.log(`${cual} · ${nombre}`);
    const e = await estado();
    comprueba(nombre === forma && e.dragon === charm && e.mewtwo === (!charm && !titan) && e.titan === titan, 'personaje activo y visible');
    comprueba(await p.evaluate(() => {
      const f=fichaJugador(),e=f.efectos;
      return $('grid').textContent.includes(f.ataques.ray.nombre) && $('reticle').style.getPropertyValue('--mira')===e.mira &&
        (!e.rayo || beamGroup.children[1].material.color.getHex()===colorDatos(e.rayo.centro)) &&
        efectosJugador().sonidos.jab===e.sonidos.jab && (!f.cuerpo.sombra || Math.abs(pools[0].scale.x-f.cuerpo.sombra.base-pos.y*f.cuerpo.sombra.expansion)<.01);
    }), 'controles, mira, rayo, sonido y sombra de la ficha activa');
    // Golpe: cinco toques seguidos encadenan los cinco golpes del combo
    let ids = [];
    if (titan) ids = (await pulsa("KeyJ", "#pad .slot.main", 216)).ids;
    else for (let k = 0; k < 5; k++) { ids.push(...(await pulsa('KeyJ', '#pad .slot.main', 3)).ids); ids.push(...(await avanza(24)).ids); }
    ids = ids.filter((v, i) => v !== ids[i - 1]);
    comprueba(['jab', 'cross', 'upper', 'kick', 'tail'].every(m => ids.includes(m)), 'combo de golpe: ' + ids.join(' > '));
    await avanza(titan ? 115 : 70);
    let r = await pulsa('KeyQ', '#pad .slot.psi >> nth=0', 70); const r2 = await avanza(40);
    comprueba([...r.ids, ...r2.ids].includes('orb') && (charm ? Math.max(r.luz, r2.luz) > 1.5 : Math.max(r.bolas, r2.bolas) > 0), (charm ? 'Ascuas' : titan ? 'Onda Certera' : 'Bola Sombra') + ' cargada y lanzada');
    await avanza(80);
    r = await pulsa('KeyE', '#pad .slot.psi >> nth=1', 150);
    const sostenido = charm ? r.fuego : r.rayo;
    comprueba(r.ids.includes('ray') && sostenido > 100, `${charm ? 'Lanzallamas' : titan ? 'Hiperrayo' : 'Psicorrayo'} sostenido (${sostenido} cuadros)`);
    await avanza(120);
    r = await pulsa('KeyR', '#pad .slot.psi >> nth=2', 4); r = {ids: [...r.ids, ...(await avanza(70)).ids]};
    comprueba(r.ids.includes('wave'), charm ? 'Giro Fuego' : titan ? 'Terremoto' : 'Onda psi');
    await avanza(80);
    r = await pulsa('ShiftLeft', '#evade', 4); r = {ids: [...r.ids, ...(await avanza(40)).ids]};
    comprueba(r.ids.includes('dash'), 'Esquiva');
    await avanza(30);
    if (charm || titan) {
      // Charmander salta y saluda; no levita
      r = await pulsa('Space', '#jump', 25); r.yMax = Math.max(r.yMax, (await avanza(50)).yMax);
      comprueba(r.yMax > .15 && r.yMax < 1.2 && !(await p.evaluate(() => levitate)), `Salto (altura ${r.yMax.toFixed(2)})`);
      await avanza(40);
      if (movil) { const [x, y] = await centro('#levitate'); await p.mouse.click(x, y); } else await p.keyboard.press('KeyF');
      await avanza(20);
      comprueba(await p.evaluate(() => simTime - joyTime < 2.54 && !levitate), 'Saludo');
      await avanza(150);
    } else {
      if (movil) { const [x, y] = await centro('#levitate'); await p.mouse.click(x, y); }
      else { await p.keyboard.press('Space'); await avanza(8); await p.keyboard.press('Space'); }
      r = await avanza(120);
      comprueba(r.yMax > 1.5 && await p.evaluate(() => levitate), `Levitar (altura ${r.yMax.toFixed(2)})`);
      if (movil) { const [x, y] = await centro('#levitate'); await p.mouse.click(x, y); }
      else { await p.keyboard.press('Space'); await avanza(8); await p.keyboard.press('Space'); }
      await avanza(120);
    }
    // Segunda vuelta de ataques: los efectos ya se vieron, así que no debería compilarse nada nuevo.
    const enPrimera = await programas() - programasAntes, previos = await programas();
    for (let k = 0; k < 3; k++) { await pulsa('KeyJ', '#pad .slot.main', 3); await avanza(27, 3); }
    await avanza(60);
    for (const [tecla, n, cuadros] of [['KeyQ', 0, 20], ['KeyE', 1, 45], ['KeyR', 2, 4]]) { await p.evaluate(() => { energy = 100; }); await pulsa(tecla, `#pad .slot.psi >> nth=${n}`, cuadros); await avanza(75, 3); }
    const enSegunda = await programas() - previos;
    const ms = await p.evaluate(() => { __dibuja = false; keys.KeyJ = true; const t = __real(); for (let i = 0; i < 300; i++) __step(1000 / 60); const r = (__real() - t) / 300; keys.KeyJ = false; __dibuja = true; return r; });
    console.log(`  medidas: programas compilados al atacar: ${enPrimera} la primera vez, ${enSegunda} al repetir; simulación ${ms.toFixed(2)} ms por cuadro`);
    comprueba(enSegunda === 0, 'repetir los ataques no compila programas nuevos en la GPU');
    await avanza(120);
    await p.screenshot({path: path.join(raiz, 'dist', `prueba-${cual}-${{CHARMANDER: 'charmander', 'CLÁSICO': 'clasico', BLINDADO: 'blindado', REGIGIGAS:'regigigas'}[forma]}.png`)});
  }
  // Aviso de errores y diagnóstico
  const diag = await p.evaluate(() => {
    dispatchEvent(new ErrorEvent('error', {message: 'error de prueba'}));
    const aviso = $('fallo')?.textContent || '', texto = textoDiagnostico();
    $('fallo')?.querySelectorAll('button')[1].click();
    $('diagCopia').click();
    const panel = $('diagTexto').value; diagnostico.errores.length = 0;
    return {aviso, texto, panel, cerrado: !$('fallo')};
  });
  comprueba(diag.aviso.includes('error de prueba') && diag.cerrado && /FPS: \d+/.test(diag.texto) && diag.panel === diag.texto, 'un error muestra el aviso y el diagnóstico se puede copiar');
  // Cambiar de personaje en mitad de una carga: se limpian la carga, los proyectiles y la acción
  const inicial = await quien();
  const vueltaEntera = await p.evaluate(() => opcionesPersonajes().length);
  for (let vuelta = 0; vuelta < 2 * vueltaEntera; vuelta++) {
    const tecla = vuelta % 2 ? 'KeyE' : 'KeyQ', boton = vuelta % 2 ? '#pad .slot.psi >> nth=1' : '#pad .slot.psi >> nth=0';
    if (movil) { const [x, y] = await centro(boton); await p.mouse.move(x, y); await p.mouse.down(); } else await p.keyboard.down(tecla);
    const enCarga = (await avanza(25)).ids.length > 0;
    // En móvil el dedo sigue en el botón: el cambio se hace con un segundo toque sobre el nombre.
    if (movil) { await p.evaluate(() => document.querySelector('.id').click()); await avanza(10); } else await cambia();
    if (movil) await p.mouse.up(); else await p.keyboard.up(tecla);
    await avanza(20);
    const e = await estado(), nombre = await quien();
    comprueba(enCarga && e.accion === null && e.bolas === 0 && e.energia > 95 && e.dragon === (nombre === 'CHARMANDER'), `cambio durante la carga → ${nombre}`);
    await avanza(30);
  }
  comprueba(await quien() === inicial, `tras dos vueltas completas vuelve al personaje del principio (${inicial})`);
  }

  if (nuevo || hacer('gardevoir')) {
    // Miniatura en el registro de GitHub, en base64: así se puede ver el resultado sin descargar el artefacto
    const mini = async n => { if (process.env.CI && !nuevo) console.log((await p.screenshot({type: 'jpeg', quality: 45, scale: 'css'})).toString('base64').match(/.{1,3000}/g).map((t, i) => `IMAGEN ${cual}-${n} ${i} ${t}`).join('\n')); };
    const yo0 = nuevo ? 'prueba' : 'gardevoir', alto = nuevo ? .9 : 1.6;
    console.log(`${cual} · ${nuevo ? 'Pokémon nuevo' : 'Gardevoir'}`);
    if (nuevo) comprueba(nuevo.igual, 'se compila sin Regigigas y separar devuelve los mismos archivos');
    for (let k = 0; k < 20 && await quien() !== yo0; k++) await cambia();
    comprueba(await quien() === yo0 && await p.evaluate(alto => { const a = actorJugador(), b = new T.Box3().setFromObject(a.raiz); return a.raiz.visible && !hero.obj.visible && Math.abs(b.max.y - b.min.y - alto) < .07 * alto && b.min.y > -.05; }, alto), 'se elige con el botón de cambiar y mide lo que dice su ficha');
    await p.screenshot({path: path.join(raiz, 'dist', `prueba-${cual}-${yo0}.png`)}); await mini('quieta');
    const vistos = []; let r;
    for (let k = 0; k < 5; k++) { vistos.push(...(await pulsa('KeyJ', '#pad .slot.main', 3)).ids, ...(await avanza(24)).ids); }
    comprueba(['jab', 'cross', 'upper', 'kick', 'tail'].every(m => vistos.includes(m)), 'combo de cinco golpes');
    await avanza(70);
    r = await pulsa('KeyQ', '#pad .slot.psi >> nth=0', 40); await p.screenshot({path: path.join(raiz, 'dist', `prueba-${cual}-${yo0}-carga.png`)}); await mini('carga');
    const r2 = await avanza(40); comprueba(Math.max(r.bolas, r2.bolas) > 0, 'especial de carga lanzado'); await avanza(80);
    r = await pulsa('KeyE', '#pad .slot.psi >> nth=1', 90); comprueba(r.rayo > 30, `rayo sostenido (${r.rayo} cuadros)`); await avanza(110);
    r = await pulsa('KeyR', '#pad .slot.psi >> nth=2', 4); comprueba([...r.ids, ...(await avanza(70)).ids].includes('wave'), 'onda'); await avanza(80);
    r = await pulsa('Space', '#jump', 25); r.yMax = Math.max(r.yMax, (await avanza(50)).yMax); comprueba(r.yMax > .3, `salto (${r.yMax.toFixed(2)} m)`); await avanza(40);
    if (nuevo) {
    if (movil) { const [x, y] = await centro('#levitate'); await p.mouse.click(x, y); } else await p.keyboard.press('KeyF');
    await avanza(20); comprueba(await p.evaluate(() => cuerpoJugador.saludo > .3), 'saludo'); await avanza(100);
    }
    // Contra Mewtwo y Mewtwo contra él; Gardevoir, además, contra Charmander (más bajo)
    for (const [yo, otro] of nuevo ? [['prueba', 'clasico'], ['CLÁSICO', 'prueba']] : [['gardevoir', 'charmander'], ['CLÁSICO', 'gardevoir'], ['CHARMANDER', 'gardevoir']]) {
      for (let k = 0; k < 20 && await quien() !== yo; k++) await cambia();
      await p.evaluate(o => { document.querySelector(`#rivalChars [data-c="${o}"]`).click(); document.querySelector('#rivalLevels [data-l="maestro"]').click(); if (!rival.active()) rival.toggle(); }, otro);
      let e, vio = new Set();
      for (let k = 0; k < 60; k++) { await avanza(15); e = await p.evaluate(() => rival.estado()); if (e.accion) vio.add(e.accion); if (e.jugador.hp < e.jugador.max) break; }
      comprueba(e.jugador.hp < e.jugador.max, `${otro} rival te golpea siendo ${yo}: ${[...vio].join(', ') || 'nada'}`);
      if (otro === yo0) await p.screenshot({path: path.join(raiz, 'dist', `prueba-${cual}-${yo0}-rival.png`)}).then(() => mini('rival-' + yo));
      await p.evaluate(() => document.querySelector('#rivalLevels [data-l="facil"]').click());
      for (let k = 0; k < 30 && (await p.evaluate(() => rival.estado())).jugador.ko; k++) await avanza(15);
      const antes = (await p.evaluate(() => rival.estado())).hp;
      for (let k = 0; k < 14 && (await p.evaluate(() => rival.estado())).hp >= antes; k++) {
        for (let w = 0; w < 16 && (await p.evaluate(() => rival.estado().pos[1] > floorY() + .4)); w++) await avanza(10);
        await p.evaluate(() => { const [x, , z] = rival.estado().pos, dx = pos.x - x, dz = pos.z - z, d = Math.hypot(dx, dz) || 1; pos.set(x + dx / d * .9, floorY(), z + dz / d * .9); vel.set(0, 0, 0); face = Math.atan2(x - pos.x, z - pos.z); });
        await pulsa('KeyJ', '#pad .slot.main', 3); await avanza(40);
      }
      e = await p.evaluate(() => rival.estado());
      comprueba(e.hp < antes && [...e.pos, e.hp].every(Number.isFinite), `${yo} golpea a ${otro} (${Math.round(antes)} → ${Math.round(e.hp)})`);
      for (let k = 0; k < 20 && !(await p.evaluate(() => rival.estado())).ko; k++) { await p.evaluate(() => { const [x, y, z] = rival.estado().pos; rival.damage(99999, 'ranged', vec(x, y + .5, z), vec(0, 0, 1), 1); }); await avanza(5); }
      await avanza(480); e = await p.evaluate(() => rival.estado());
      comprueba(!e.ko && e.hp === e.max, 'K.O. y nueva ronda');
      await p.evaluate(() => rival.toggle()); await avanza(20);
    }
  }

  // ---- combate contra cada rival ----
  const rv = () => p.evaluate(() => rival.estado());
  const sano = () => p.evaluate(() => [...pos.toArray(), ...cam.position.toArray(), ...rival.estado().pos, rival.estado().hp, rival.estado().jugador.hp].every(Number.isFinite));
  const elige = (sel) => p.evaluate(s => document.querySelector(s).click(), sel);
  if (hacer('rivales')) {
  // Se juega con Mewtwo blindado. Los Mewtwo rivales todavía no alcanzan con golpes a un Charmander (pendiente: golpes bajos).
  for (let k = 0; k < 20 && await quien() !== 'BLINDADO'; k++) await cambia();
  for (const personaje of ['charmander', 'clasico', 'blindado', 'regigigas']) {
    console.log(`${cual} · rival ${personaje}`);
    await elige(`#rivalChars [data-c="${personaje}"]`); await elige('#rivalLevels [data-l="maestro"]');
    if (!(await rv()).activo) await p.evaluate(() => rival.toggle());
    let e = await rv();
    comprueba(e.activo && e.personaje === personaje && e.hp === e.max && e.jugador.hp === e.jugador.max, `aparece el rival (${e.hp}/${e.max} de vida)`);
    // El rival (Maestro) tiene 10 s para atacarte mientras te quedas quieto.
    let vio = new Set();
    for (let k = 0; k < 40; k++) { await avanza(15); const x = await rv(); if (x.accion) vio.add(x.accion); if (x.jugador.hp < x.jugador.max) break; }
    e = await rv();
    comprueba(e.jugador.hp < e.jugador.max, `te ataca: ${[...vio].join(', ') || 'nada'} · tu vida ${Math.round(e.jugador.hp)}/${e.jugador.max}`);
    comprueba(await sano(), 'posiciones, cámara y vida sin valores rotos');
    // Tus golpes: te pones a su lado mirándolo y golpeas (en Fácil, para que esquive poco).
    await elige('#rivalLevels [data-l="facil"]');
    for (let k = 0; k < 30 && (await rv()).jugador.ko; k++) await avanza(15);
    const antes = (await rv()).hp, alturas = [];
    // El juego no deja golpear desde abajo: antes de cada intento se espera a que el rival esté cerca del suelo.
    for (let k = 0; k < 12 && (await rv()).hp >= antes; k++) {
      for (let w = 0; w < 16 && (await rv()).pos[1] > await p.evaluate(() => floorY() + .4); w++) await avanza(10);
      alturas.push((await rv()).pos[1].toFixed(1));
      await p.evaluate(() => { const [x, , z] = rival.estado().pos, dx = pos.x - x, dz = pos.z - z, d = Math.hypot(dx, dz) || 1; pos.set(x + dx / d * .9, floorY(), z + dz / d * .9); vel.set(0, 0, 0); face = Math.atan2(x - pos.x, z - pos.z); });
      await pulsa('KeyJ', '#pad .slot.main', 3); await avanza(30);
    }
    e = await rv();
    comprueba(e.hp < antes, `tus golpes le hacen daño (${Math.round(antes)} → ${Math.round(e.hp)}; altura del rival: ${alturas.join(' ')})`);
    // K.O. del rival y nueva ronda
    for (let k = 0; k < 20 && !(await rv()).ko; k++) { await p.evaluate(() => { const [x, y, z] = rival.estado().pos; rival.damage(99999, 'ranged', vec(x, y + .5, z), vec(0, 0, 1), 1); }); await avanza(5); }
    comprueba((await rv()).ko, 'K.O. del rival');
    await avanza(480); // 4,2 s de K.O., más la cámara lenta
    e = await rv();
    comprueba(!e.ko && e.hp === e.max && await sano(), 'nueva ronda tras su K.O.');
    // Tu K.O.: la cámara no se rompe y empieza otra ronda
    for (let k = 0; k < 20 && !(await rv()).jugador.ko; k++) { await p.evaluate(() => rival.golpeaJugador(99999)); await avanza(5); }
    comprueba((await rv()).jugador.ko && await p.evaluate(() => rival.down()), 'tu K.O.');
    let camOk = true, ronda = false;
    for (let k = 0; k < 40 && !ronda; k++) { await avanza(10); camOk = camOk && await sano(); const x = await rv(); ronda = !x.jugador.ko && x.jugador.hp > x.jugador.max * .8; }
    comprueba(camOk && ronda, 'cámara sana durante tu K.O. y nueva ronda');
    await p.evaluate(() => rival.toggle());
    comprueba(!(await rv()).activo, 'quitar el rival');
    await avanza(30);
  }
  // Regigigas contra Charmander, en los dos sentidos (golpes bajos del gigante contra un objetivo pequeño, y al revés)
  const duelo = async (jugador, rivalId) => {
    console.log(`${cual} · ${jugador} contra ${rivalId} rival`);
    for (let k = 0; k < 20 && await quien() !== jugador; k++) await cambia();
    await elige(`#rivalChars [data-c="${rivalId}"]`); await elige('#rivalLevels [data-l="maestro"]');
    if (!(await rv()).activo) await p.evaluate(() => rival.toggle());
    const vio = new Set(); let e = await rv();
    for (let k = 0; k < 40 && e.jugador.hp >= e.jugador.max; k++) { await avanza(15); e = await rv(); if (e.accion) vio.add(e.accion); }
    comprueba(await quien() === jugador && e.jugador.hp < e.jugador.max, `el rival te golpea: ${[...vio].join(', ') || 'nada'} · tu vida ${Math.round(e.jugador.hp)}/${e.jugador.max}`);
    await elige('#rivalLevels [data-l="facil"]');
    for (let k = 0; k < 30 && (await rv()).jugador.ko; k++) await avanza(15);
    const antes = (await rv()).hp, sep = jugador === 'REGIGIGAS' ? 1.45 : .9;
    for (let k = 0; k < 12 && (await rv()).hp >= antes; k++) {
      await p.evaluate(sep => { const [x, , z] = rival.estado().pos, dx = pos.x - x, dz = pos.z - z, d = Math.hypot(dx, dz) || 1; pos.set(x + dx / d * sep, floorY(), z + dz / d * sep); vel.set(0, 0, 0); face = Math.atan2(x - pos.x, z - pos.z); }, sep);
      await pulsa('KeyJ', '#pad .slot.main', 3); await avanza(45);
    }
    e = await rv();
    comprueba(e.hp < antes && await sano(), `tus golpes le hacen daño (${Math.round(antes)} → ${Math.round(e.hp)})`);
    await p.evaluate(() => rival.toggle()); await avanza(20);
  };
  await duelo('CHARMANDER', 'regigigas');
  await duelo('REGIGIGAS', 'charmander');
  // Golpes bajos de Mewtwo (clásico y blindado) contra Charmander, sin especiales, en los dos sentidos; y fuera de alcance vertical.
  const acerca = (sep, alto) => p.evaluate(([sep, alto]) => { const [x, , z] = rival.estado().pos, dx = pos.x - x, dz = pos.z - z, d = Math.hypot(dx, dz) || 1; pos.set(x + dx / d * sep, alto ? pos.y : floorY(), z + dz / d * sep); vel.set(0, 0, 0); face = Math.atan2(x - pos.x, z - pos.z); }, [sep, alto]);
  for (const [forma, rid] of [['CLÁSICO', 'clasico'], ['BLINDADO', 'blindado']]) {
    console.log(`${cual} · golpes bajos: ${forma} contra Charmander`);
    // Mewtwo rival contra tu Charmander: tiene que acertar algún golpe cuerpo a cuerpo
    for (let k = 0; k < 20 && await quien() !== 'CHARMANDER'; k++) await cambia();
    await elige(`#rivalChars [data-c="${rid}"]`); await elige('#rivalLevels [data-l="maestro"]');
    if (!(await rv()).activo) await p.evaluate(() => rival.toggle());
    let e = await rv(); const g0 = e.jugador.golpes.melee, vio = new Set();
    for (let k = 0; k < 60 && e.jugador.golpes.melee === g0; k++) { await avanza(15); e = await rv(); if (e.accion) vio.add(e.accion); if (e.jugador.ko) await avanza(240); }
    comprueba(e.jugador.golpes.melee > g0, `el Mewtwo rival te da un golpe cuerpo a cuerpo (${[...vio].join(', ') || 'nada'})`);
    await p.evaluate(() => rival.toggle()); await avanza(20);
    // Tu Mewtwo contra el Charmander rival, a ras de suelo
    for (let k = 0; k < 20 && await quien() !== forma; k++) await cambia();
    await elige('#rivalChars [data-c="charmander"]'); await elige('#rivalLevels [data-l="facil"]');
    if (!(await rv()).activo) await p.evaluate(() => rival.toggle());
    await avanza(30);
    let antes = (await rv()).hp;
    for (let k = 0; k < 12 && (await rv()).hp >= antes; k++) {
      for (let w = 0; w < 16 && (await rv()).pos[1] > .05; w++) await avanza(10);   // que el Charmander rival no esté saltando
      await acerca(.95, false); await pulsa('KeyJ', '#pad .slot.main', 3); await avanza(45);
    }
    e = await rv();
    comprueba(await quien() === forma && e.hp < antes, `tu ${forma} golpea al Charmander rival a ras de suelo (${Math.round(antes)} → ${Math.round(e.hp)})`);
    // Volando alto no se puede golpear a un objetivo pequeño en el suelo
    await p.evaluate(() => setLevitate(true)); await avanza(120);
    antes = (await rv()).hp; let alto = 9;
    for (let k = 0; k < 6; k++) { await acerca(.95, true); alto = Math.min(alto, await p.evaluate(() => pos.y)); await pulsa('KeyJ', '#pad .slot.main', 3); await avanza(45); }
    e = await rv();
    comprueba(alto > 1.5 && e.hp === antes, `volando (${alto.toFixed(2)} m) no golpea al Charmander rival (${Math.round(antes)} → ${Math.round(e.hp)})`);
    await p.evaluate(() => setLevitate(false)); await avanza(60);
    await p.evaluate(() => rival.toggle()); await avanza(20);
  }
  // Choque de cuerpos: metido dentro del Regigigas rival y contra la pared, el juego los separa y nadie sale de la sala.
  for (let k = 0; k < 20 && await quien() !== 'CHARMANDER'; k++) await cambia();
  await elige('#rivalChars [data-c="regigigas"]'); await elige('#rivalLevels [data-l="facil"]');
  if (!(await rv()).activo) await p.evaluate(() => rival.toggle());
  await avanza(30);
  await p.evaluate(() => { const [x, , z] = rival.estado().pos; pos.set(x + .1, 0, z); vel.set(0, 0, 0); }); await avanza(30);
  const choque = await p.evaluate(() => { const [x, , z] = rival.estado().pos, f = fichaJugador(); return {d: Math.hypot(pos.x - x, pos.z - z), min: f.cuerpo.radio + FICHA('regigigas').cuerpo.radio, dentro: Math.max(Math.abs(pos.x), Math.abs(pos.z)) <= f.cuerpo.limiteSala + 1e-6}; });
  comprueba(choque.d >= choque.min - .05 && choque.dentro, `los cuerpos no se atraviesan (a ${choque.d.toFixed(2)} m; mínimo ${choque.min.toFixed(2)} m)`);
  await p.evaluate(() => rival.toggle()); await avanza(20);
  // Dos Regigigas a la vez: el jugador y el rival.
  for (let k = 0; k < 20 && await quien() !== 'REGIGIGAS'; k++) await cambia();
  await elige('#rivalChars [data-c="regigigas"]');
  if (!(await rv()).activo) await p.evaluate(() => rival.toggle());
  await avanza(15);
  comprueba(await p.evaluate(() => {
    const j=actorJugador().getMesh(), r=rival.actor().getMesh();
    return j.skeleton!==r.skeleton && j.material!==r.material &&
      j.material.uniforms.pulseGold!==r.material.uniforms.pulseGold &&
      j.skeleton.bones.length===30 && j.geometry.attributes.position.count===(mobile?16594:36748)
  }), 'Regigigas: malla correcta y esqueleto y brillo independientes');
  await p.evaluate(() => rival.toggle());
  await cambia(); // Charmander
  // Interfaz común: el jugador y el rival son instancias independientes (esqueleto y material propios)
  for (let k = 0; k < 20 && await quien() === 'CHARMANDER'; k++) await cambia();
  await elige('#rivalChars [data-c="clasico"]');
  if (!(await rv()).activo) await p.evaluate(() => rival.toggle());
  await avanza(30);
  comprueba(await p.evaluate(() => { const j = actorJugador(), r = rival.actor(); return j.id === 'mewtwo' && r.id === 'mewtwo' && j.raiz !== r.raiz && j.getMesh().material !== r.getMesh().material && j.getMesh().skeleton !== r.getMesh().skeleton; }),
    'jugador y rival Mewtwo: instancias independientes (esqueleto y material propios)');
  await p.evaluate(() => rival.toggle());
  await avanza(10);
  }
  comprueba(errores.length === 0, 'sin errores en la consola' + (errores.length ? ': ' + errores.join(' | ') : ''));
  await navegador.close();
}
// ---- editor de datos ----
async function probarEditor() {
  console.log('editor');
  const navegador = await lanza();
  const p = await navegador.newPage({acceptDownloads: true, viewport: {width: 1000, height: 800}});
  const errores = [];
  p.on('pageerror', e => errores.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });
  p.on('dialog', d => d.accept());
  const comprueba = (ok, texto) => { console.log(`  ${ok ? 'OK ' : 'MAL'} ${texto}`); if (!ok) fallos++; };
  const juego = path.join(raiz, 'dist', 'Charmander-PC.html');
  await p.goto('file://' + path.join(raiz, 'dist', 'Editor-Datos.html'));
  await p.setInputFiles('#abrir', juego);
  await p.waitForSelector('#pestanas button', {timeout: 60000});
  comprueba(await p.locator('#pestanas button').count() === 8, 'abre el juego con las cuatro fichas, Combate, Modelos, JSON y ＋ Pokémon');
  // cambiar un dato
  await p.locator('label.campo:has(code:text-is("velocidad")) input').first().fill('3.1');
  await p.locator('#pestanas button',{hasText:'Regigigas'}).click();
  await p.locator('label.campo:has(code:text-is("masa")) input').first().evaluate(i=>{i.value='421';i.dispatchEvent(new Event('input'))});
  await p.locator('label.campo:has(code:text-is("jab")) select').first().evaluate(i=>{i.value='kick';i.dispatchEvent(new Event('change'))});
  await p.locator('label.campo:has(code:text-is("centro")) input[type=color]').first().evaluate(i=>{i.value='#2fc481';i.dispatchEvent(new Event('input'))});
  // cambiar un color de material
  await p.locator('#pestanas button', {hasText: 'Modelos 3D'}).click();
  await p.waitForSelector('#visor canvas');
  const mats = await p.locator('.material input[type=color]').count();
  comprueba(mats > 3, `visor 3D y ${mats} materiales de Charmander`);
  await p.locator('.material input[type=color]').first().evaluate(i => { i.value = '#123456'; i.dispatchEvent(new Event('input')); i.dispatchEvent(new Event('change')); });
  // Regigigas (formato titan): visor y recoloreado
  await p.locator('.fila select').nth(1).selectOption({label: 'Regigigas'});
  await p.waitForSelector('#visor canvas');
  const matsT = await p.locator('.material input[type=color]').count();
  comprueba(matsT === 17 && /36\.748 vértices|36,748 vértices|36748 vértices/.test(await p.locator('#visor .info').textContent()), `visor 3D de Regigigas: ${matsT} materiales`);
  await p.locator('.material input[type=color]').first().evaluate(i => { i.value = '#654321'; i.dispatchEvent(new Event('input')); i.dispatchEvent(new Event('change')); });
  // Regigigas: descargar el .glb y volver a cargarlo da la misma malla (el juego guardado se comprueba después con este modelo)
  const [glb] = await Promise.all([p.waitForEvent('download', {timeout: 90000}), p.locator('button', {hasText: 'Descargar .glb'}).click()]);
  const rutaGLB = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'glb-')), 'regigigas-pc.glb');
  await glb.saveAs(rutaGLB);
  await p.setInputFiles('input[accept^=".glb"]', rutaGLB);
  await p.waitForSelector('.informe', {timeout: 90000});
  comprueba(await p.locator('.informe .mal, .informe .ojo').count() === 0, 'Regigigas: el .glb descargado se vuelve a leer sin avisos');
  await p.locator('button', {hasText: 'Usar este modelo'}).click({timeout: 90000});
  // Piezas renombradas por Blender, una pieza nueva sin hueso, un material nuevo y archivos que el juego no puede usar
  const casos = await p.evaluate(() => {
    const actual = archivos[0].recursos['modelos/regigigas-pc.titan'], base = titanAGLB(actual), g = leeGLB(base), pie = g.json.nodes.find(n => n.name === 'PieI'), hueso = leeTitan(actual).info.bones.findIndex(b => b[0] === 'PieI');
    g.json.nodes.find(n => n.name === 'Torax').name = 'Torax.001';
    pie.name = 'Adorno'; g.json.meshes[pie.mesh].name = 'Adorno'; g.json.materials.push({name: 'Oro nuevo', pbrMetallicRoughness: {baseColorFactor: [1, .5, 0, 1], metallicFactor: 1}}); g.json.meshes[pie.mesh].primitives[0].material = g.json.materials.length - 1;
    const r = glbATitan(escribeGLB(g.json, g.bin), actual), t = leeTitan(r.bytes); let enPie = 0; for (let j = 0; j < t.info.n; j++) if (t.contenido[j * 12 + 10] === hueso) enPie++;
    const cuenta = u => { const x = leeTitan(u); let c = 0; for (let j = 0; j < x.info.n; j++) if (x.contenido[j * 12 + 10] === hueso) c++; return c; };
    const sinNombres = leeGLB(base); sinNombres.json.nodes.forEach((n, i) => { n.name = 'Objeto' + i; sinNombres.json.meshes[n.mesh].name = 'Malla' + i; });
    const enorme = leeGLB(base); enorme.json.nodes.forEach(n => { n.scale = [100, 100, 100]; });
    return {detalle: JSON.stringify([r.lista, enPie, cuenta(actual), t.info.pal.at(-1)]), bien: !r.bloquea && enPie === cuenta(actual) && t.info.pal.at(-1)[0] === 'Oro nuevo' && t.info.pal.at(-1)[2] === 1, avisa: r.lista.some(([k, x]) => k === 'ojo' && x.includes('Adorno → PieI')) && !r.lista.some(([, x]) => x.includes('Torax')),
      rechaza: glbATitan(escribeGLB(sinNombres.json, sinNombres.bin), actual).bloquea && glbATitan(escribeGLB(enorme.json, enorme.bin), actual).bloquea};
  });
  comprueba(casos.bien && casos.avisa, 'Regigigas: acepta nombres con .001, une la pieza nueva a su hueso y añade el material' + (casos.bien && casos.avisa ? '' : ': ' + casos.detalle));
  comprueba(casos.rechaza, 'Regigigas: rechaza un modelo sin nombres de hueso o con otra escala');
  // Pokémon nuevo desde el editor, con el muñeco provisional
  await p.locator('#pestanas button', {hasText: '＋ Pokémon'}).click({timeout: 90000});
  await p.fill('#nuevoNombre', 'Pokémon de Prueba'); await p.fill('#nuevoAltura', '1.4');
  await p.locator('button', {hasText: 'Crear Pokémon'}).click();
  comprueba(await p.evaluate(() => D.pokemon['pokemon-de-prueba']?.altura === 1.4 && !validaDatos(D).length && !!archivos[0].cambios['modelos/pokemon-de-prueba.glb']), 'crea un Pokémon nuevo con ficha válida y modelo');
  // Sale del visor antes de guardar para liberar la GPU en el navegador de pruebas.
  await p.locator('#pestanas button',{hasText:'Regigigas'}).click({timeout:90000});
  const [descarga] = await Promise.all([p.waitForEvent('download',{timeout:90000}), p.locator('.archivo button', {hasText: 'Guardar'}).click({timeout:90000})]);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'editor-')), guardado = path.join(tmp, 'Charmander-PC.html');
  await descarga.saveAs(guardado);
  const texto = fs.readFileSync(guardado, 'utf8'), datos = JSON.parse(texto.match(/const DATOS=\/\*DATOS\*\/([^\n]*?)\/\*FIN-DATOS\*\//)[1]);
  comprueba(datos.pokemon.regigigas.capacidades.masa === 421, 'el juego guardado lleva la masa de Regigigas editada');
  comprueba(datos.pokemon.charmander.velocidad === 3.1, 'el juego guardado lleva el dato cambiado');
  const recursosDe = t => JSON.parse(t.match(/\/\*RECURSOS\*\/([^\n]*?)\/\*FIN-RECURSOS\*\//)[1]), rAntes = recursosDe(fs.readFileSync(juego, 'utf8')), rDespues = recursosDe(texto);
  comprueba(rDespues['modelos/charmander-pc.glb'] !== rAntes['modelos/charmander-pc.glb'] && rDespues['modelos/clasica-pc.glb'] === rAntes['modelos/clasica-pc.glb'], 'y el modelo recoloreado');
  const titan = b64 => { let u = Buffer.from(b64, 'base64'); if (u[0] === 31 && u[1] === 139) u = zlib.gunzipSync(u); const L = u.readUInt32LE(0); return {info: JSON.parse(u.subarray(4, 4 + L).toString('utf8')), contenido: u.subarray(4 + L), alineado: (4 + L) % 4 === 0}; };
  const tAntes = titan(rAntes['modelos/regigigas-pc.titan']), tDespues = titan(rDespues['modelos/regigigas-pc.titan']);
  // Los mismos triángulos con los mismos vértices, aunque estén en otro orden
  const malla = ({info, contenido: c}) => { const f = []; for (let o = info.n * 12; o < c.length; o += 6) f.push([0, 2, 4].map(k => { const v = c.readUInt16LE(o + k) * 12; return c.toString('latin1', v, v + 12); }).join('|')); return crypto.createHash('sha1').update(f.sort().join('/'), 'latin1').digest('hex') + ' ' + info.n; };
  const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, esperado = [0x65, 0x43, 0x21].map(v => lin(v / 255));
  comprueba(tDespues.alineado && malla(tAntes) === malla(tDespues) && tDespues.info.pal[0][1].every((v, k) => Math.abs(v - esperado[k]) < .002) && JSON.stringify(tDespues.info.pal.slice(1)) === JSON.stringify(tAntes.info.pal.slice(1)),
    'Regigigas recoloreado: solo cambia ese color y la malla queda igual');
  comprueba(errores.length === 0, 'editor sin errores en la consola' + (errores.length ? ': ' + errores.join(' | ') : ''));
  // el juego guardado arranca con el cambio
  const g = await navegador.newPage({viewport: {width: 960, height: 540}});
  const eg = [];
  g.on('pageerror', e => eg.push(e.message));
  await g.goto('file://' + guardado);
  await g.waitForTimeout(2500);
  comprueba(await g.evaluate(() => fichaJugador().velocidad) === 3.1 && eg.length === 0, 'el juego guardado arranca con la velocidad nueva' + (eg.length ? ': ' + eg.join(' | ') : ''));
  await g.evaluate(()=>{for(let i=0;i<3;i++)document.querySelector('.id').click()});
  comprueba(await g.evaluate(()=>idJugador()==='regigigas' && efectosJugador().sonidos.jab==='kick' && beamGroup.children[1].material.color.getHex()===0x2fc481) && !eg.length,'color de Hiperrayo y sonido del golpe editados en el juego guardado');
  await g.evaluate(() => { for (let k = 0; k < 9 && idJugador() !== 'pokemon-de-prueba'; k++) document.querySelector('.id').click(); });
  comprueba(await g.evaluate(() => idJugador() === 'pokemon-de-prueba' && actorJugador().raiz.visible && Object.keys(actorJugador().piezas).length === 7) && !eg.length, 'el Pokémon creado en el editor aparece en el juego guardado' + (eg.length ? ': ' + eg.join(' | ') : ''));
  // y se puede pasar al proyecto
  execFileSync(process.execPath, [path.join(raiz, 'herramientas', 'separar.mjs'), guardado, '--destino', path.join(tmp, 'proyecto')], {stdio: 'pipe'});
  comprueba(JSON.parse(fs.readFileSync(path.join(tmp, 'proyecto', 'datos', 'pokemon', 'charmander.json'), 'utf8')).velocidad === 3.1, 'separar el juego guardado da la ficha con el cambio');
  const sep = titan(fs.readFileSync(path.join(tmp, 'proyecto', 'datos', 'modelos', 'regigigas-pc.titan')).toString('base64'));
  comprueba(JSON.stringify(sep.info.pal[0][1]) === JSON.stringify(tDespues.info.pal[0][1]), 'y el modelo de Regigigas recoloreado');
  comprueba(fs.existsSync(path.join(tmp, 'proyecto', 'datos', 'pokemon', 'pokemon-de-prueba.json')) && fs.existsSync(path.join(tmp, 'proyecto', 'datos', 'modelos', 'pokemon-de-prueba.glb')), 'y el Pokémon nuevo con su modelo');
  await navegador.close();
}

for (const c of cuales) await (c === 'editor' ? probarEditor() : probar(...c.split('-')));
console.log(fallos ? `${fallos} comprobaciones fallaron` : 'Todo correcto');
process.exit(fallos ? 1 : 0);
