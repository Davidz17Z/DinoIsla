// Prepara y compila las apps: saca el juego de dist/Aventura-Movil.html (o -PC) a archivos sueltos y hace la app de Android o el programa de Windows.
// Uso: node herramientas/app.mjs [--pc] [--numero 46] [--solo-archivos] [--sin-compilar]     → dist/Aventura.apk o, con --pc, dist/Aventura.exe
// «--sin-compilar»: usa los HTML que ya hay en dist/. Android: Java 17 o más, Gradle y ANDROID_HOME (android/LEEME.md). Windows: .NET SDK 8 (pc/LEEME.md).
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2);
const pc = args.includes('--pc'), k = args.indexOf('--numero'), numero = k >= 0 ? args[k + 1] : '1';
if (!/^[1-9]\d{0,8}$/.test(numero)) { console.error('--numero tiene que ser un número entero'); process.exit(1); }
if (!args.includes('--sin-compilar')) execFileSync(process.execPath, [path.join(raiz, 'herramientas/compilar.mjs')], {stdio: 'inherit'});

const casa = path.join(raiz, pc ? 'pc/juego' : 'android/app/src/main/assets/juego');
fs.rmSync(casa, {recursive: true, force: true});
fs.mkdirSync(path.join(casa, 'recursos'), {recursive: true});
let html = fs.readFileSync(path.join(raiz, pc ? 'dist/Aventura-PC.html' : 'dist/Aventura-Movil.html'), 'utf8'), n = 0, sueltos = 0;
const saca = (nombre, datos) => { fs.writeFileSync(path.join(casa, nombre), datos); sueltos++; return nombre; };
// Dibujos y sonidos: de letras a archivos de verdad
html = html.replace(/<script type="text\/plain" (data-imagen|data-datos|data-textura|id)="([\w-]+)">([A-Za-z0-9+/=]+)<\/script>/g, (_, que, id, t) =>
  `<script type="text/plain" ${que}="${id}" data-de="${saca(`recursos/${que === 'data-textura' ? 'textura-' : ''}${id.replace(/^archivo-/, '')}.${{id: 'mp3', 'data-datos': 'bin', 'data-textura': 'bin'}[que] || 'webp'}`, Buffer.from(t, 'base64'))}"></script>`);
// El código del juego
html = html.replace(/<script type="text\/plain" data-juego>\n([\s\S]*?)<\/script>/g, (_, t) => `<script type="text/plain" data-juego data-de="${saca(`juego-${++n}.js`, t)}"></script>`);
if (n !== 2 || sueltos < 40) { console.error(`La página no tiene la forma esperada: ${n} partes de código y ${sueltos} archivos`); process.exit(1); }
// Esto tiene que estar antes que el juego: la portada mira si hay botón de salir
const presta = pc ? "{sal(){window.appFuera?.();window.chrome.webview.postMessage('sal')}}" : '{}';
html = html.replace('<meta charset="utf-8">', () => `<meta charset="utf-8"><script>window.APP_AVENTURA=${presta}</script><link rel="icon" href="data:,">`);
if (!html.includes('window.APP_AVENTURA=' + presta)) { console.error('No se encuentra dónde avisar de que es la app'); process.exit(1); }
fs.writeFileSync(path.join(casa, 'index.html'), html);
console.log(`App: ${sueltos + 1} archivos, página de ${(html.length / 1048576).toFixed(2)} MB`);
if (args.includes('--solo-archivos')) process.exit(0);

if (pc) {
  const sale = path.join(raiz, 'pc/bin/sale');
  execFileSync('dotnet', ['build', path.join(raiz, 'pc/Aventura.csproj'), '-c', 'Release', '-o', sale, `-p:Numero=${numero}`, '--nologo', '-v', 'q'], {stdio: 'inherit', env: {...process.env, DOTNET_CLI_TELEMETRY_OPTOUT: '1', DOTNET_NOLOGO: '1'}});
  const exe = path.join(raiz, 'dist/Aventura.exe');
  fs.copyFileSync(path.join(sale, 'Aventura.exe'), exe);
  console.log(`Aventura.exe: ${(fs.statSync(exe).size / 1048576).toFixed(1)} MB, versión ${numero}`);
  process.exit(0);
}

execFileSync('gradle', ['-p', path.join(raiz, 'android'), 'assembleRelease', '--console=plain', '-q', `-Pnumero=${numero}`], {stdio: 'inherit'});
const apk = path.join(raiz, 'dist/Aventura.apk');
fs.copyFileSync(path.join(raiz, 'android/app/build/outputs/apk/release/app-release.apk'), apk);
console.log(`Aventura.apk: ${(fs.statSync(apk).size / 1048576).toFixed(1)} MB, versión ${numero}${fs.existsSync(path.join(raiz, 'privado/firma/firma.properties')) ? '' : ' (firma de prueba)'}`);
