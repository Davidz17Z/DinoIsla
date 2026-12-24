// Datos y núcleo del combate, para el compilador y para las pruebas sin navegador.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

export const NUCLEO = ['base', 'choques', 'entorno', 'cuerpos', 'estados', 'impactos', 'movimientos', 'ataques', 'ia', 'batalla'].map(m => `combate/nucleo/${m}.js`);

// Junta aventura/combate/datos/*.json (y las especies de privado/, si hay) y revisa que todo lo que se nombra exista.
export function datosCombate(raiz, privado = null) {
  const dir = path.join(raiz, 'aventura/combate/datos'), lee = f => JSON.parse(fs.readFileSync(f, 'utf8')), d = {};
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) { const j = lee(path.join(dir, f)); delete j.nota; d[f.slice(0, -5)] = j; }
  const suyas = privado && path.join(privado, 'combate/especies.json');
  if (suyas && fs.existsSync(suyas)) Object.assign(d.especies, lee(suyas));
  d.tipos = lee(path.join(raiz, 'datos/combate.json')).tipos.tabla;
  const mal = [], tipo = t => t === 'propio' || d.elementos[t];
  for (const [id, m] of Object.entries(d.movimientos)) {
    if (!tipo(m.tipo)) mal.push(`movimiento ${id}: el tipo «${m.tipo}» no está en elementos.json`);
    if (!Array.isArray(m.tiempos) || m.tiempos.length !== 4 || m.tiempos.some(t => !(t > 0))) mal.push(`movimiento ${id}: «tiempos» son cuatro números mayores que 0`);
    if (m.estado && !d.estados[m.estado.id]) mal.push(`movimiento ${id}: no existe el estado «${m.estado.id}»`);
    if (!['golpe', 'carga', 'proyectil', 'flujo', 'onda', 'barrera', 'ilusion', 'agarre', 'campo', 'muro'].includes(m.forma)) mal.push(`movimiento ${id}: forma «${m.forma}» desconocida`);
  }
  for (const [id, e] of Object.entries(d.especies)) {
    for (const m of [...e.ligero, e.fuerte, e.aereo, ...e.movimientos]) if (!d.movimientos[m]) mal.push(`especie ${id}: no existe el movimiento «${m}»`);
    for (const t of [...e.tipos, e.golpe]) if (!d.elementos[t]) mal.push(`especie ${id}: el tipo «${t}» no está en elementos.json`);
    if (!d.anatomias[e.anatomia]) mal.push(`especie ${id}: no existe la anatomía «${e.anatomia}»`);
    if (!d.ia.personalidades[e.personalidad]) mal.push(`especie ${id}: no existe la personalidad «${e.personalidad}»`);
  }
  for (const [mapa, l] of Object.entries(d.escenarios)) for (const e of l) for (const o of e.objetos || []) if (!d.objetos[o]) mal.push(`escenario ${mapa}/${e.id}: no existe el objeto «${o}»`);
  if (mal.length) throw new Error('Datos del combate con errores:\n  · ' + mal.join('\n  · '));
  return d;
}

// El núcleo suelto, sin juego alrededor
export function cargaNucleo(raiz, privado = null) {
  const src = NUCLEO.map(m => fs.readFileSync(path.join(raiz, 'aventura', m), 'utf8')).join('\n').replace('__COMBATE__', () => JSON.stringify(datosCombate(raiz, privado)));
  return vm.runInThisContext(`(()=>{${src}\nreturn COMBATE})()`, {filename: 'combate-nucleo.js'});
}
