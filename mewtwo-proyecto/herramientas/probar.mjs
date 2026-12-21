// Prueba en navegador (opcional; necesita Playwright: npm i -D playwright && npx playwright install chromium).
// Abre dist/ en PC y en móvil, prueba los tres personajes (Charmander, Mewtwo clásico y blindado), todos los ataques
// y el cambio de personaje durante una carga.
// Uso: node herramientas/probar.mjs [pc|movil]   (sin argumento, las dos)
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch { console.error('Falta Playwright: npm i -D playwright && npx playwright install chromium'); process.exit(2); }
const {chromium} = playwright;
const cuales = process.argv[2] ? [process.argv[2]] : ['pc', 'movil'];
let fallos = 0;

async function probar(cual) {
  const movil = cual === 'movil';
  const navegador = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']});
  const p = await navegador.newPage(movil ? {viewport: {width: 915, height: 412}, isMobile: true, hasTouch: true} : {viewport: {width: 960, height: 540}});
  const errores = [];
  p.on('pageerror', e => errores.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });
  // Reloj virtual: el juego avanza cuadro a cuadro cuando la prueba lo pide.
  await p.addInitScript(() => {
    let vt = performance.now(); const q = [];
    performance.now = () => vt; window.requestAnimationFrame = cb => { q.push(cb); return q.length; };
    window.__step = ms => { vt += ms; const c = q.splice(0); c.forEach(f => f(vt)); };
  });
  await p.goto('file://' + path.join(raiz, 'dist', movil ? 'Charmander-Movil.html' : 'Charmander-PC.html'));
  await p.waitForTimeout(1500);
  // Avanza n cuadros y anota qué ataques se vieron; cada pocos cuadros espera a la GPU para no acumular trabajo.
  const avanza = n => p.evaluate(async n => {
    const gl = renderer.getContext(), px = new Uint8Array(4), r = {ids: [], rayo: 0, fuego: 0, luz: 0, bolas: 0, yMax: 0};
    for (let i = 0; i < n; i++) {
      __step(1000 / 60);
      const id = action?.id; if (id && r.ids.at(-1) !== id) r.ids.push(id);
      if (beamGroup.visible) r.rayo++; if (isCharm && id === 'ray' && flash.intensity > 1) r.fuego++; if (isCharm && (!action || action.p >= action.hit)) r.luz = Math.max(r.luz, flash.intensity); r.bolas = Math.max(r.bolas, balls.length); r.yMax = Math.max(r.yMax, pos.y);
      if (i % 4 === 3) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); await new Promise(f => setTimeout(f, 5)); }
    }
    return r;
  }, n);
  const centro = async sel => { const b = await p.locator(sel).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  // En PC se usa el teclado; en móvil, los botones de la pantalla.
  const pulsa = async (tecla, boton, cuadros) => {
    if (!movil) { await p.keyboard.down(tecla); const r = await avanza(cuadros); await p.keyboard.up(tecla); return r; }
    const [x, y] = await centro(boton); await p.mouse.move(x, y); await p.mouse.down(); const r = await avanza(cuadros); await p.mouse.up(); return r;
  };
  const comprueba = (ok, texto) => { console.log(`  ${ok ? 'OK ' : 'MAL'} ${texto}`); if (!ok) fallos++; };

  const quien = () => p.evaluate(() => isCharm ? 'CHARMANDER' : classic ? 'CLÁSICO' : 'BLINDADO');
  const cambia = async () => { if (movil) await p.click('.id'); else await p.keyboard.press('KeyB'); return avanza(10); };
  const estado = () => p.evaluate(() => ({accion: action?.id || null, bolas: balls.length, energia: energy, dragon: dragon.rig.visible, mewtwo: hero.obj.visible, escala: player.scale.x}));
  await avanza(30);
  for (const forma of ['CHARMANDER', 'CLÁSICO', 'BLINDADO']) {
    if (forma !== 'CHARMANDER') await cambia();
    const nombre = await quien(), charm = forma === 'CHARMANDER';
    console.log(`${cual} · ${nombre}`);
    const e = await estado();
    comprueba(nombre === forma && e.dragon === charm && e.mewtwo === !charm, 'personaje activo y visible');
    // Golpe: cinco toques seguidos encadenan los cinco golpes del combo
    let ids = [];
    for (let k = 0; k < 5; k++) { ids.push(...(await pulsa('KeyJ', '#pad .slot.main', 3)).ids); ids.push(...(await avanza(24)).ids); }
    ids = ids.filter((v, i) => v !== ids[i - 1]);
    comprueba(['jab', 'cross', 'upper', 'kick', 'tail'].every(m => ids.includes(m)), 'combo de golpe: ' + ids.join(' > '));
    await avanza(70);
    let r = await pulsa('KeyQ', '#pad .slot.psi >> nth=0', 70); const r2 = await avanza(40);
    comprueba([...r.ids, ...r2.ids].includes('orb') && (charm ? Math.max(r.luz, r2.luz) > 1.5 : Math.max(r.bolas, r2.bolas) > 0), (charm ? 'Ascuas' : 'Bola Sombra') + ' cargada y lanzada');
    await avanza(80);
    r = await pulsa('KeyE', '#pad .slot.psi >> nth=1', 150);
    const sostenido = charm ? r.fuego : r.rayo;
    comprueba(r.ids.includes('ray') && sostenido > 100, `${charm ? 'Lanzallamas' : 'Psicorrayo'} sostenido (${sostenido} cuadros)`);
    await avanza(120);
    r = await pulsa('KeyR', '#pad .slot.psi >> nth=2', 4); r = {ids: [...r.ids, ...(await avanza(70)).ids]};
    comprueba(r.ids.includes('wave'), charm ? 'Giro Fuego' : 'Onda psi');
    await avanza(80);
    r = await pulsa('ShiftLeft', '#evade', 4); r = {ids: [...r.ids, ...(await avanza(40)).ids]};
    comprueba(r.ids.includes('dash'), 'Esquiva');
    await avanza(30);
    if (charm) {
      // Charmander salta y saluda; no levita
      if (movil) { const [x, y] = await centro('#jump'); await p.mouse.click(x, y); } else await p.keyboard.press('Space');
      r = await avanza(60);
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
    await p.screenshot({path: path.join(raiz, 'dist', `prueba-${cual}-${{CHARMANDER: 'charmander', 'CLÁSICO': 'clasico', BLINDADO: 'blindado'}[forma]}.png`)});
  }
  // Cambiar de personaje en mitad de una carga: se limpian la carga, los proyectiles y la acción
  for (let vuelta = 0; vuelta < 6; vuelta++) {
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
  comprueba(await quien() === 'CHARMANDER', 'tras dos vueltas completas vuelve a Charmander');
  comprueba(errores.length === 0, 'sin errores en la consola' + (errores.length ? ': ' + errores.join(' | ') : ''));
  await navegador.close();
}
for (const c of cuales) await probar(c);
console.log(fallos ? `${fallos} comprobaciones fallaron` : 'Todo correcto');
process.exit(fallos ? 1 : 0);
