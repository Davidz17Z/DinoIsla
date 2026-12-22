// Comprueba src/nucleo/fisica.js sin navegador (tarda menos de un segundo): node herramientas/probar-fisica.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const codigo = 'const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));\n' + fs.readFileSync(path.join(raiz, 'src/nucleo/fisica.js'), 'utf8');
const F = vm.runInNewContext(codigo + '\n;({FISICA,caeFisica,muelleFisica,enSala,empujaFisica,separaCuerpos})');
const fichas = Object.fromEntries(['charmander', 'mewtwo', 'regigigas'].map(id => [id, JSON.parse(fs.readFileSync(path.join(raiz, `datos/pokemon/${id}.json`), 'utf8'))]));
let mal = 0;
const comprueba = (ok, txt) => { console.log((ok ? '  OK  ' : '  MAL ') + txt); if (!ok) mal++; };
const pasos = [1 / 120, 1 / 67, 1 / 30, .05], cerca = (v, tol) => Math.max(...v) - Math.min(...v) <= tol, cm = v => v.map(x => x.toFixed(3)).join(' · ');

console.log('Mismo resultado a 120, 67, 30 y 20 pasos por segundo');
for (const [id, f] of Object.entries(fichas)) {
  const v0 = f.capacidades.salto, ideal = v0 * v0 / (2 * F.FISICA.gravedad), dura = v0 / F.FISICA.gravedad;
  // altura del cuerpo en un mismo instante, ya bajando
  const y = pasos.map(dt => { let y = 0, vy = v0, t = dura * 1.5; while (t > 1e-9) { const q = Math.min(dt, t); ({y, vy} = F.caeFisica(y, vy, q)); t -= q; } return y; });
  comprueba(cerca(y, 1e-6) && y[0] > 0 && y[0] < ideal, `salto de ${id}: altura a mitad de la bajada ${cm(y)} m (máxima ${ideal.toFixed(2)} m)`);
}
const lejos = pasos.map(dt => { const p = {x: 0, z: 0}, k = {x: 3, z: 4}; for (let t = 0; t < 3; t += dt) F.empujaFisica(p, k, dt); return Math.hypot(p.x, p.z); });
comprueba(cerca(lejos, .005) && Math.abs(lejos[0] - 5 / 7) < .005, `retroceso de un empuje de 5 m/s: ${cm(lejos)} m`);
const vuelo = pasos.map(dt => { let y = .34, vy = 0; for (let t = 0; t < 6; t += dt) ({y, vy} = F.muelleFisica(y, vy, 2.05, 27, 8.3, dt)); return y; });
comprueba(vuelo.every(y => Math.abs(y - 2.05) < .01), `el vuelo se queda a su altura: ${cm(vuelo)} m`);

console.log('Choque entre cuerpos');
const cuerpo = (id, x, y = 0, z = 0) => { const f = fichas[id]; return {pos: {x, y, z}, radio: f.cuerpo.radio, alto: f.cuerpo.alto, masa: f.capacidades.masa, limite: f.cuerpo.limiteSala}; };
const lejania = (a, b) => Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z);
for (const [i, j] of [['charmander', 'regigigas'], ['charmander', 'mewtwo'], ['mewtwo', 'mewtwo']]) {
  const a = cuerpo(i, .3), b = cuerpo(j, 0);
  for (let k = 0; k < 60; k++) F.separaCuerpos(a, b, 1 / 60);
  const ma = Math.abs(a.pos.x - .3), mb = Math.abs(b.pos.x);
  comprueba(Math.abs(lejania(a, b) - a.radio - b.radio) < 1e-6 && (i === j ? Math.abs(ma - mb) < 1e-9 : ma > mb * 5), `${i} contra ${j}: se separan (${ma.toFixed(2)} m y ${mb.toFixed(2)} m)`);
}
{
  const a = cuerpo('charmander', 8.4), b = cuerpo('regigigas', 6.5);
  a.pos.x = a.limite; b.pos.x = a.limite - .8; b.limite = a.limite;
  for (let k = 0; k < 60; k++) F.separaCuerpos(a, b, 1 / 60);
  comprueba(a.pos.x <= a.limite && Math.abs(lejania(a, b) - a.radio - b.radio) < 1e-6, 'acorralado contra la pared, el pesado cede y nadie se sale de la sala');
  const c = cuerpo('mewtwo', 0, 4), d = cuerpo('charmander', .1);
  comprueba(!F.separaCuerpos(c, d, 1 / 60) && c.pos.x === 0, 'volando por encima no se empujan');
  const p = {x: 9, z: -9}, v = {x: 2, z: 3}; F.enSala(p, 7, v);
  comprueba(p.x === 7 && p.z === -7 && v.x === 0 && v.z === 3, 'la pared frena solo la velocidad que va contra ella');
}
console.log(mal ? `\n${mal} comprobaciones fallaron` : '\nTodo correcto');
process.exit(mal ? 1 : 0);
