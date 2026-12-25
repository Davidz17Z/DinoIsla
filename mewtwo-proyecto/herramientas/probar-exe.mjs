// Prueba dist/Aventura.exe en un Windows de verdad (GitHub Actions): se abre, se juega, pantalla completa, salir y volver con la partida guardada.
// Uso, en Windows: node herramientas/probar-exe.mjs     (hace falta playwright y haber hecho antes herramientas/app.mjs --pc)
import fs from 'node:fs';
import path from 'node:path';
import {spawn, execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), exe = path.join(raiz, 'dist/Aventura.exe'), PUERTO = 9333;
let mal = 0;
const comprueba = (si, que, extra = '') => { console.log((si ? 'bien  ' : 'MAL   ') + que + (extra === '' ? '' : ' · ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)))); if (!si) mal++; };
const espera = ms => new Promise(f => setTimeout(f, ms));
const ps = t => execFileSync('powershell', ['-NoProfile', '-Command', t], {encoding: 'utf8'}).trim();
const imagen = (jpg, n) => console.log(jpg.toString('base64').match(/.{1,3000}/g).map((t, i) => `IMAGEN exe-${n} ${i} ${t}`).join('\n'));
// La pantalla entera del ordenador: así se ve también la ventana
const pantalla = n => { const f = path.join(process.env.RUNNER_TEMP || '.', n + '.jpg'); ps(`Add-Type -AssemblyName System.Windows.Forms,System.Drawing;$b=[System.Windows.Forms.Screen]::PrimaryScreen.Bounds;$i=New-Object System.Drawing.Bitmap $b.Width,$b.Height;$g=[System.Drawing.Graphics]::FromImage($i);$g.CopyFromScreen(0,0,0,0,$i.Size);$i.Save('${f}',[System.Drawing.Imaging.ImageFormat]::Jpeg)`); imagen(fs.readFileSync(f), n); };
const tecla = t => ps(`(New-Object -ComObject WScript.Shell).AppActivate('Aventura')|Out-Null;Start-Sleep -Milliseconds 300;Add-Type -AssemblyName System.Windows.Forms;[System.Windows.Forms.SendKeys]::SendWait('${t}')`);

async function abre() {
  const t = Date.now(), p = spawn(exe, [], {stdio: 'ignore', env: {...process.env, AVENTURA_PRUEBA: `--remote-debugging-port=${PUERTO} --enable-unsafe-swiftshader`}});
  let fin = null; p.on('exit', c => { fin = c; });
  let b = null, nota = '';
  for (let i = 0; i < 60 && !b && fin === null; i++) { await espera(500); b = await chromium.connectOverCDP(`http://127.0.0.1:${PUERTO}`, {timeout: 20000}).catch(e => { nota = e.message; return null; }); }
  if (!b) { pantalla('no-abre'); throw Error('no se abre; salida ' + fin + ' · ' + nota); }
  // La ventana conecta antes de abrir el juego: se espera a que esté su página
  const busca = () => b.contexts().flatMap(c => c.pages()).find(g => g.url().startsWith('https://aventura.invalid/'));
  let g; for (let i = 0; i < 80 && !(g = busca()); i++) await espera(250);
  if (!g) { pantalla('sin-pagina'); throw Error('no aparece la página del juego: ' + b.contexts().flatMap(c => c.pages()).map(g => g.url()).join(' ')); }
  const errores = [];
  g.on('pageerror', e => errores.push(e.message)); g.on('console', m => m.type() === 'error' && errores.push(m.text().slice(0, 200)));
  g.on('response', r => r.status() >= 400 && errores.push(r.status() + ' ' + r.url()));
  return {p, b, g, errores, t, get fin() { return fin; }};
}
const portada = g => g.waitForFunction(() => { const c = document.getElementById('partida'); return window.juegoPuesto && c && !c.hidden; }, null, {timeout: 180000, polling: 300});
const pulsa = (g, t) => g.evaluate(t => { const b = [...document.querySelectorAll('#partida button,#menu button')].find(b => b.textContent.trim() === t && b.offsetParent); b?.click(); return !!b; }, t);

// El icono: el centro es la estrella dorada (si Windows no lo entiende, pone uno blanco cualquiera)
const icono = ps(`Add-Type -AssemblyName System.Drawing;$c=[System.Drawing.Icon]::ExtractAssociatedIcon('${exe}').ToBitmap().GetPixel(16,16);"$($c.R) $($c.G) $($c.B)"`).split(' ').map(Number);
comprueba(icono[0] > 180 && icono[2] < 150, 'el .exe lleva su icono', icono);
let v = await abre();
await portada(v.g);
console.log('portada en', Date.now() - v.t, 'ms');
comprueba(await v.g.evaluate(() => location.origin === 'https://aventura.invalid' && isSecureContext), 'el juego se abre desde dentro del programa');
comprueba(await v.g.evaluate(() => ARCHIVOS_AVENTURA.size > 40 && [...ARCHIVOS_AVENTURA.values()].every(b => b.size > 500)), 'están todos los sonidos');
await v.g.evaluate(() => localStorage.setItem('mewtwoGraficos', JSON.stringify({preset: 'baja'}))); await v.g.reload(); await portada(v.g); await espera(1500);
pantalla('portada');
const talla = () => v.g.evaluate(() => [innerWidth, innerHeight, screen.width, screen.height]);
const llena = await talla(); comprueba(llena[0] === llena[2] && llena[1] === llena[3], 'empieza a pantalla completa', llena);
tecla('{F11}'); await espera(1500); const ventana = await talla(); comprueba(ventana[0] < ventana[2], 'F11 la pone en una ventana', ventana); pantalla('ventana');
// El icono de la ventana (el pequeño y el grande) también es la estrella dorada, no uno cualquiera
const iconos = ps(`Add-Type -AssemblyName System.Drawing;Add-Type -Name U -Namespace W -MemberDefinition '[DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr v,int q,IntPtr a,IntPtr b);[DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr v,int q);';$v=(Get-Process Aventura).MainWindowHandle;foreach($k in 0,1){$h=[W.U]::SendMessage($v,0x7F,[IntPtr]$k,[IntPtr]::Zero);if($h -eq [IntPtr]::Zero){'nada'}else{$m=[System.Drawing.Icon]::FromHandle($h).ToBitmap();$c=$m.GetPixel([int]($m.Width/2),[int]($m.Height/2));"$($m.Width):$($c.R),$($c.G),$($c.B)"}};'estilo '+[W.U]::GetWindowLong($v,-20).ToString('x')+' '+[W.U]::GetWindowLong($v,-16).ToString('x')`).split(/\s*\n/);
comprueba(iconos.slice(0, 2).every(t => { const c = (t.split(':')[1] || '').split(',').map(Number); return c[0] > 180 && c[2] < 170; }), 'la ventana lleva el icono del juego', iconos);
const oscuros = +ps(`Add-Type -AssemblyName System.Drawing,UIAutomationClient,UIAutomationTypes;$v=(Get-Process Aventura).MainWindowHandle;$r=[System.Windows.Automation.AutomationElement]::FromHandle($v).Current.BoundingRectangle;$i=New-Object System.Drawing.Bitmap 34,24;$g=[System.Drawing.Graphics]::FromImage($i);$g.CopyFromScreen([int]$r.X+8,[int]$r.Y+5,0,0,$i.Size);$n=0;foreach($x in 0..33){foreach($y in 0..23){$c=$i.GetPixel($x,$y);if($c.R -lt 60 -and $c.B -lt 90){$n++}}};$n`);
comprueba(oscuros > 80, 'y se ve en su borde de arriba', oscuros);   // a 16 puntos la estrella es casi toda fondo azul noche; el marco es claro
tecla('{F11}'); await espera(1500); const otra = await talla(); comprueba(otra[0] === otra[2] && otra[1] === otra[3], 'F11 la vuelve a llenar', otra);
// Abrirlo otra vez, con otro nombre de archivo, no abre un segundo juego
const copia = path.join(process.env.RUNNER_TEMP || '.', 'Aventura-v0.exe'); fs.copyFileSync(exe, copia);
const segundo = await new Promise(f => { const p = spawn(copia, [], {stdio: 'ignore'}); p.on('exit', c => f(c)); setTimeout(() => { f('sigue abierto'); p.kill(); }, 15000); });
comprueba(segundo === 0 && v.fin === null, 'abrirlo dos veces no abre dos juegos', String(segundo));
comprueba(await pulsa(v.g, 'Empezar sin la escena'), 'se empieza'); await espera(5000);
const juega = await v.g.evaluate(() => ({activa: partida.activa, paused, ficha: getComputedStyle(document.getElementById('peleaY')).display, quien: document.querySelector('#peleaY b').textContent}));
comprueba(juega.activa && !juega.paused && juega.ficha !== 'none' && /Nv\./.test(juega.quien), 'se juega y se ven los datos del personaje', juega); pantalla('jugando');
await v.g.evaluate(() => { partida.anota('prueba-exe', 7); togglePause(true); }); await espera(1200); pantalla('pausa');
const id = await v.g.evaluate(() => partida.foto().id), antes = v.errores;
comprueba(await pulsa(v.g, 'Salir del juego'), 'hay un botón para salir'); for (let i = 0; i < 40 && v.fin === null; i++) await espera(250);
comprueba(v.fin === 0, 'el botón cierra el programa', String(v.fin)); await v.b.close().catch(() => {}); await espera(2500);

v = await abre(); await portada(v.g); await espera(1000);
const vuelve = await v.g.evaluate(() => ({id: partida.foto().id, nota: partida.recuerda('prueba-exe'), dice: document.getElementById('partidaBotones').textContent}));
comprueba(vuelve.id === id && vuelve.nota === 7 && /Continuar/.test(vuelve.dice), 'al volver a abrirlo sigue la partida', vuelve); pantalla('vuelve');
comprueba(antes.length + v.errores.length === 0, 'sin errores', [...antes, ...v.errores].slice(0, 4));
v.p.kill();
console.log(mal ? `Programa de Windows: ${mal} mal` : 'Programa de Windows: todo bien');
process.exit(mal ? 1 : 0);
