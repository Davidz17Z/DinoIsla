// Añade un Pokémon al proyecto: crea su ficha y copia su modelo. Al compilar ya se puede jugar con él y elegirlo como rival.
// Uso: node herramientas/nuevo-pokemon.mjs <id> "<Nombre>" [--altura 1.2] [--tipo Agua] [--color #4fa8ff] [--modelo pc.glb] [--movil movil.glb]
// Sin --modelo pone un muñeco provisional. El modelo es un .glb con una pieza por parte del cuerpo (nombres en plantilla-pokemon.js).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {leeDatos, textoFicha} from './datos.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), op = {};
for (let i = 0; i < args.length;) if (args[i].startsWith('--')) { op[args[i].slice(2)] = args[i + 1]; args.splice(i, 2); } else i++;
const [id, nombre] = args, falla = t => { console.error(t); process.exit(1); };
if (!id || !nombre) falla('Uso: node herramientas/nuevo-pokemon.mjs <id> "<Nombre>" [--altura m] [--tipo T] [--color #rrggbb] [--modelo pc.glb] [--movil movil.glb]');
if (!/^[a-z][a-z0-9-]*$/.test(id)) falla('El id va en minúsculas, sin espacios ni acentos (por ejemplo, mr-mime).');
const ficha = path.join(raiz, 'datos', 'pokemon', id + '.json');
if (fs.existsSync(ficha)) falla('Ya existe datos/pokemon/' + id + '.json');
const altura = Number(op.altura ?? 1), color = op.color ?? '#6fc3ff';
if (!(altura >= .2 && altura <= 6)) falla('La altura debe estar entre 0.2 y 6 metros.');
if (!/^#[0-9a-f]{6}$/i.test(color)) falla('El color debe ser como #4fa8ff.');

const P = vm.runInNewContext(fs.readFileSync(path.join(raiz, 'herramientas', 'plantilla-pokemon.js'), 'utf8') + ';({fichaNueva,muñecoGLB,revisaPiezas})', {TextEncoder, TextDecoder});
const trae = f => {
  const u = fs.readFileSync(f), lista = P.revisaPiezas(u);
  for (const [t, x] of lista) console.log(`  ${{mal: 'ERROR', ojo: 'Ojo', bien: 'Bien'}[t]}: ${x}`);
  if (lista.some(([t]) => t === 'mal')) process.exit(1);
  return u;
};
const pc = op.modelo ? trae(op.modelo) : P.muñecoGLB(color), movil = op.movil ? trae(op.movil) : null;
const modelo = {pc: `modelos/${id}${movil ? '-pc' : ''}.glb`, movil: `modelos/${id}${movil ? '-movil' : ''}.glb`};
fs.writeFileSync(path.join(raiz, 'datos', modelo.pc), pc);
if (movil) fs.writeFileSync(path.join(raiz, 'datos', modelo.movil), movil);
fs.writeFileSync(ficha, textoFicha(P.fichaNueva({nombre, altura, tipo: op.tipo, color, modelo, catalogo: leeDatos(raiz).ataques})));
console.log(`${nombre} añadido: datos/pokemon/${id}.json y datos/${modelo.pc}${op.modelo ? '' : ' (muñeco provisional)'}. Ahora: node herramientas/compilar.mjs`);
