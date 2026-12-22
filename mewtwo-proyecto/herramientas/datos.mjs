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
  return {pokemon, combate: JSON.parse(fs.readFileSync(path.join(raiz, 'datos', 'combate.json'), 'utf8'))};
}

// Recurso incrustado → ruta dentro de datos/ según las fichas (la de PC o la de móvil cuando hay dos).
export function rutas(DATOS, movil) {
  const {charmander, mewtwo} = DATOS.pokemon, plat = m => typeof m === 'string' ? m : m[movil ? 'movil' : 'pc'];
  return {
    MALLA_CHARMANDER: plat(charmander.modelo),
    TITAN_MODELO: plat(DATOS.pokemon.regigigas.modelo),
    TITAN_SONIDOS: DATOS.pokemon.regigigas.voz,
    VOZ_CHARMANDER: charmander.voz,
    MALLA_CLASICA: plat(mewtwo.formas.clasico.modelo),
    MALLA_BLINDADA: plat(mewtwo.formas.blindado.modelo),
    AO_BLINDADA: mewtwo.formas.blindado.sombreado,
    AURA_MEWTWO: mewtwo.sonidoCarga,
  };
}
