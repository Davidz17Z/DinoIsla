// Separa los dos HTML autónomos (PC y móvil) en módulos de código y recursos.
// Uso: node herramientas/separar.mjs <PC.html> <Movil.html> [--destino carpeta]
// Por defecto escribe en la carpeta del proyecto (src/, recursos/, vendor/).
// Útil también para traer cambios hechos sobre un HTML completo (por ejemplo, la cara corregida):
// sepáralo en una carpeta aparte y compara o copia solo los módulos que cambiaron.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const i = args.indexOf('--destino');
const destino = i >= 0 ? path.resolve(args.splice(i, 2)[1]) : raiz;
const [pcFile, movilFile] = args;
if (!pcFile || !movilFile) { console.error('Uso: node herramientas/separar.mjs <PC.html> <Movil.html> [--destino carpeta]'); process.exit(1); }

// Cada módulo empieza en la línea que comienza con este texto (o con cualquiera de una lista) y sigue hasta el siguiente.
// El orden es el del juego original: el compilador los concatena en este mismo orden.
export const MODULOS = [
  ['nucleo/base.js', 'const T=THREE,'],
  ['nucleo/plataforma.js', 'const mobile='],
  ['nucleo/utilidades.js', 'const TAU=Math.PI*2,'],
  ['animacion/tiempos.js', 'const moves={'],
  ['personaje/rig.js', 'function makeRig('],
  ['escena/render.js', "const canvas=$('game'),"],
  ['escena/sala.js', 'function batchRoom(){'],
  ['escena/entorno.js', '// Prefilter the room lights'],
  ['personaje/material.js', ['// Seamless, seeded grain', 'function alloy(){']],
  ['escena/superficies.js', 'function detailSurface(m){'],
  ['escena/luces.js', 'const keyLight='],
  ['sonido/sintesis.js', 'const library=new Map();'],
  ['personaje/cola.js', '// Local axes: +Z forward'],
  ['animacion/ataques.js', 'function createCombat(actor){'],
  ['combate/contacto.js', 'function touchWall('],
  ['ui/mira.js', '// ===== Mira de este Pokémon'],
  ['sonido/tonos.js', 'let audio=null,muted=false;'],
  ['sonido/voz-charmander.js', '// Voz de Charmander: frases'],
  ['efectos/particulas.js', 'const fx=[],balls=[],'],
  ['escena/colision.js', 'function wallHit(p,d){'],
  ['efectos/proyectiles.js', 'function beam(from,d,v){'],
  ['efectos/energia.js', '// Wind travelling from each palm'],
  ['personaje/mirada.js', '// Malla clásica. Los datos corresponden'],
  ['personaje/charmander.js', '// The rest pose and the axes are shared by Blender'],
  ['efectos/fuego.js', 'function salamanderSkin(){'],
  ['efectos/aura.js', '// Aura de energía de Mewtwo'],
  ['personaje/heroe.js', 'let isCharm=true,'],
  ['combate/habilidades.js', 'const skills=['],
  ['nucleo/estado.js', 'const stick={x:0,z:0};'],
  ['ui/interfaz.js', 'function say(text'],
  ['nucleo/reinicio.js', 'function reset(){'],
  ['combate/ataques.js', 'const COMBO='],
  ['combate/rival.js', '// Rival: Mewtwo variocolor controlado por una IA.'],
  ['controles/teclado-raton.js', 'let shiftAt=-1e9;'],
  ['nucleo/simulacion.js', 'function advance(dt){'],
  ['escena/camara.js', '// Cámara en tercera persona.'],
  ['ui/hud.js', 'let energyLabel=-1,energyFill=-1;'],
  ['nucleo/bucle.js', 'let camTouchAt=0'],
  ['ui/arranque.js', '// ---- mira del Pokémon (colores'],
  ['ui/graficos.js', '// ---- gráficos (PC y móvil)'],
  ['controles/tactil.js', 'if(mobile){'],
];

function falla(msg) { console.error('ERROR: ' + msg); process.exit(1); }
function indice(lineas, desde, pred, que) {
  for (let k = desde; k < lineas.length; k++) if (pred(lineas[k])) return k;
  falla('no encuentro ' + que);
}

// Devuelve las piezas de un HTML: plantilla, estilos, licencia y código de three.js, módulos y recursos.
function trocear(file) {
  const html = fs.readFileSync(file, 'utf8');
  const L = html.split('\n');
  const st = indice(L, 0, l => l === '<style>', '<style>');
  const stFin = indice(L, st, l => l.trim() === '</style>', '</style>');
  const lic = indice(L, stFin, l => l.startsWith('</main><script>/*'), 'la licencia de three.js');
  const licFin = indice(L, lic, l => l.startsWith('*/</script><script>'), 'el final de la licencia');
  const threeFin = indice(L, licFin, l => l === '</script><script>', 'el final de three.js');
  const juegoFin = indice(L, threeFin + 1, l => l === '</script><script>', 'el final del juego');
  const selectorFin = indice(L, juegoFin + 1, l => l.startsWith('</script></body></html>'), 'el final del documento');

  const plantilla = [
    ...L.slice(0, st + 1), '{{estilos}}' + L[stFin], ...L.slice(stFin + 1, lic),
    '</main><script>/*{{licencia-three}}*/</script><script>{{three}}</script><script>',
    '{{juego}}</script><script>', '{{selector}}' + L.slice(selectorFin).join('\n'),
  ].join('\n');
  const bloque = (a, b) => L.slice(a, b).map(l => l + '\n').join('');
  const piezas = {
    estilos: bloque(st + 1, stFin),
    licencia: L[lic].slice('</main><script>/*'.length) + '\n' + bloque(lic + 1, licFin),
    three: L[licFin].slice('*/</script><script>'.length) + '\n' + bloque(licFin + 1, threeFin),
    selector: bloque(juegoFin + 1, selectorFin),
  };

  // módulos del juego
  const juego = L.slice(threeFin + 1, juegoFin);
  const inicios = [];
  let desde = 0;
  for (const [nombre, ancla] of MODULOS) {
    const anclas = [].concat(ancla);
    const k = juego.findIndex((l, n) => n >= desde && anclas.some(a => l.startsWith(a)));
    if (k < 0) falla(`no encuentro el inicio de ${nombre} («${anclas.join('» o «')}») en ${path.basename(file)}`);
    inicios.push(k); desde = k + 1;
  }
  if (inicios[0] !== 0) falla('el juego no empieza por ' + MODULOS[0][1]);
  const modulos = {};
  MODULOS.forEach(([nombre], n) => { modulos[nombre] = juego.slice(inicios[n], inicios[n + 1] ?? juego.length).map(l => l + '\n').join(''); });

  // recursos binarios incrustados en base64
  const recursos = {};
  const saca = (nombre, re, clave) => {
    const m = modulos[nombre].match(re);
    if (!m) falla(`no encuentro ${clave} en ${nombre}`);
    recursos[clave] = m[2];
    modulos[nombre] = modulos[nombre].replace(m[0], () => m[1] + '__' + clave + '__' + m[3]);
  };
  const movil = modulos['nucleo/plataforma.js'].match(/^const mobile=(true|false),/);
  if (!movil) falla('no encuentro const mobile=true|false');
  modulos['nucleo/plataforma.js'] = modulos['nucleo/plataforma.js'].replace(/^const mobile=(true|false),/, 'const mobile=__MOVIL__,');
  saca('nucleo/plataforma.js', /(baked=Uint8Array\.from\(atob\(")([A-Za-z0-9+/=]+)("\))/, 'AO_BLINDADA');
  saca('personaje/heroe.js', /(function originalHero\(\)\{return makeRig\(Uint8Array\.from\(atob\(')([A-Za-z0-9+/=]+)('\))/, 'MALLA_BLINDADA');
  saca('personaje/heroe.js', /(const mallaClasica=Uint8Array\.from\(atob\(')([A-Za-z0-9+/=]+)('\))/, 'MALLA_CLASICA');
  saca('efectos/aura.js', /(Uint8Array\.from\(atob\(')([A-Za-z0-9+/=]+)('\),c=>)/, 'AURA_MEWTWO');
  saca('sonido/voz-charmander.js', /(Uint8Array\.from\(atob\(')([A-Za-z0-9+/=]+)('\),c=>)/, 'VOZ_CHARMANDER');
  saca('personaje/heroe.js', /(const dragon=createCharmander\(T,Uint8Array\.from\(atob\(')([A-Za-z0-9+/=]+)('\))/, 'MALLA_CHARMANDER');
  return {plantilla, piezas, modulos, recursos, movil: movil[1] === 'true'};
}

const pc = trocear(pcFile), mv = trocear(movilFile);
if (pc.movil || !mv.movil) falla('el primer archivo debe ser el de PC (mobile=false) y el segundo el de móvil (mobile=true)');

// Todo lo que no sean las mallas de Mewtwo clásico y de Charmander tiene que ser común: si no, se avisa en vez de elegir uno.
const distintos = [];
for (const k of ['plantilla']) if (pc[k] !== mv[k]) distintos.push(k);
for (const k in pc.piezas) if (pc.piezas[k] !== mv.piezas[k]) distintos.push(k);
for (const k in pc.modulos) if (pc.modulos[k] !== mv.modulos[k]) distintos.push('src/' + k);
for (const k of ['AO_BLINDADA', 'MALLA_BLINDADA', 'VOZ_CHARMANDER', 'AURA_MEWTWO']) if (pc.recursos[k] !== mv.recursos[k]) distintos.push(k);
if (distintos.length) falla('PC y móvil difieren en algo más que las mallas por plataforma: ' + distintos.join(', '));

const escribe = (rel, datos) => { const f = path.join(destino, rel); fs.mkdirSync(path.dirname(f), {recursive: true}); fs.writeFileSync(f, datos); };
escribe('src/ui/plantilla.html', pc.plantilla);
escribe('src/ui/estilos.css', pc.piezas.estilos);
escribe('src/ui/selector-personaje.js', pc.piezas.selector);
escribe('vendor/three/LICENSE', pc.piezas.licencia);
escribe('vendor/three/three.min.js', pc.piezas.three);
for (const [k, v] of Object.entries(pc.modulos)) escribe('src/' + k, v);
const bin = b64 => Buffer.from(b64, 'base64');
escribe('recursos/mallas/clasica-pc.glb', bin(pc.recursos.MALLA_CLASICA));
escribe('recursos/mallas/clasica-movil.glb', bin(mv.recursos.MALLA_CLASICA));
escribe('recursos/mallas/charmander-pc.glb', bin(pc.recursos.MALLA_CHARMANDER));
escribe('recursos/mallas/charmander-movil.glb', bin(mv.recursos.MALLA_CHARMANDER));
escribe('recursos/mallas/blindada.bin', bin(pc.recursos.MALLA_BLINDADA));
escribe('recursos/mallas/blindada-ao.bin', bin(pc.recursos.AO_BLINDADA));
escribe('recursos/sonidos/charmander-voz.mp3', bin(pc.recursos.VOZ_CHARMANDER));
escribe('recursos/sonidos/mewtwo-aura.mp3', bin(pc.recursos.AURA_MEWTWO));
// comprobación: el base64 se puede reconstruir exactamente
for (const r of [pc.recursos.MALLA_CLASICA, mv.recursos.MALLA_CLASICA, pc.recursos.MALLA_CHARMANDER, mv.recursos.MALLA_CHARMANDER, pc.recursos.MALLA_BLINDADA, pc.recursos.AO_BLINDADA, pc.recursos.VOZ_CHARMANDER, pc.recursos.AURA_MEWTWO])
  if (bin(r).toString('base64') !== r) falla('un recurso no se puede reconstruir byte a byte');

escribe('src/orden.json', JSON.stringify({
  nota: 'Orden en que se concatenan los módulos del juego. No lo cambies sin revisar dependencias: muchos módulos usan constantes de los anteriores.',
  juego: MODULOS.map(([n]) => n),
}, null, 1) + '\n');
console.log(`Separado en ${destino}: ${MODULOS.length} módulos del juego + plantilla, estilos, selector, three.js y 8 recursos.`);
