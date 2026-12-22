// Base de datos del juego (carpeta datos/): lectura, formato canónico y rutas de los recursos que se incrustan.
import fs from 'node:fs';
import path from 'node:path';

// Formato con el que se guardan las fichas (así separar → compilar → separar da exactamente los mismos archivos).
export const textoFicha = o => JSON.stringify(o, null, 1) + '\n';
// Cómo va dentro del juego: en una línea y sin «<» para no cerrar el <script> por accidente.
export const textoIncrustado = o => JSON.stringify(o).replace(/</g, '\\u003c');

export function leeDatos(raiz) {
  const dir = path.join(raiz, 'datos', 'pokemon'), pokemon = {};
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort())
    pokemon[f.slice(0, -5)] = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const lista = path.join(raiz, 'datos', 'ataques.json'), ataques = fs.existsSync(lista) ? {ataques: JSON.parse(fs.readFileSync(lista, 'utf8'))} : {};   // catálogo de especiales
  return {pokemon, ...ataques, combate: JSON.parse(fs.readFileSync(path.join(raiz, 'datos', 'combate.json'), 'utf8'))};
}

// Archivos de datos/ (modelos y sonidos) que nombran las fichas para una plataforma. Donde hay {pc, movil} se toma el que toca.
export function archivosDe(DATOS, movil) {
  const rutas = new Set(), mira = v => {
    if (typeof v === 'string') { if (/^(modelos|sonidos)\/[^/]+$/.test(v)) rutas.add(v); }
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!(k === (movil ? 'pc' : 'movil') && v.pc && v.movil)) mira(x);
  };
  mira(DATOS.pokemon);
  return [...rutas].sort();
}

// Los HTML anteriores al paso 9 guardaban cada recurso en un sitio fijo del código: nombre de entonces → ruta según las fichas.
export function rutasAntiguas(DATOS, movil) {
  const {charmander, mewtwo, regigigas} = DATOS.pokemon, plat = m => typeof m === 'string' ? m : m[movil ? 'movil' : 'pc'];
  return {
    MALLA_CHARMANDER: plat(charmander.modelo), VOZ_CHARMANDER: charmander.voz,
    MALLA_CLASICA: plat(mewtwo.formas.clasico.modelo), MALLA_BLINDADA: plat(mewtwo.formas.blindado.modelo),
    AO_BLINDADA: mewtwo.formas.blindado.sombreado, AURA_MEWTWO: mewtwo.sonidoCarga,
    ...regigigas && {TITAN_MODELO: plat(regigigas.modelo), TITAN_SONIDOS: regigigas.voz},
  };
}
