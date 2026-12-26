// Saca las texturas del mundo tal como el juego las sube a la tarjeta en el móvil, para comprimirlas con comprime.py.
//   node modelado/texturas/vuelca.mjs carpeta-de-salida     (antes: compilar; hace falta Playwright)
import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import {fileURLToPath} from 'node:url';
const {chromium} = createRequire(process.env.PLAYWRIGHT || '/')('playwright'), raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), sale = process.argv[2];
fs.mkdirSync(sale, {recursive: true});
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']}), p = await b.newPage({viewport: {width: 640, height: 320}});
p.setDefaultTimeout(90000);
await p.addInitScript(() => { window.VUELCA = {}; Object.defineProperty(window, 'TEXTURAS_AVENTURA', {get: () => null, set() {}}); });   // sin las que ya haya hechas
await p.goto('file://' + path.join(raiz, 'dist/Aventura-Movil.html')); await p.waitForFunction(() => window.juegoPuesto);
for (const n of await p.evaluate(() => Object.keys(VUELCA))) {
  const {datos, ...que} = await p.evaluate(n => { const v = VUELCA[n]; let t = ''; for (let i = 0; i < v.datos.length; i += 32768) t += String.fromCharCode(...v.datos.subarray(i, i + 32768)); return {...v, datos: btoa(t)}; }, n);
  fs.writeFileSync(path.join(sale, n + '.bin'), Buffer.from(datos, 'base64')); fs.writeFileSync(path.join(sale, n + '.json'), JSON.stringify(que)); console.log(n, que);
}
await b.close();
