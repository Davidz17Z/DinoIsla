// Datos y núcleo del combate, para el compilador y para las pruebas sin navegador.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

export const NUCLEO = ['base', 'estadisticas', 'habilidades', 'choques', 'entorno', 'cuerpos', 'estados', 'impactos', 'movimientos', 'ataques', 'capacidades', 'ia', 'jefe', 'batalla'].map(m => `combate/nucleo/${m}.js`);

// Junta aventura/combate/datos/*.json (y las especies y los jefes de privado/, si hay) y revisa que todo lo que se nombra exista.
export function datosCombate(raiz, privado = null) {
  const dir = path.join(raiz, 'aventura/combate/datos'), lee = f => JSON.parse(fs.readFileSync(f, 'utf8')), d = {};
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) { const j = lee(path.join(dir, f)); delete j.nota; d[f.slice(0, -5)] = j; }
  const suyas = privado && path.join(privado, 'combate/especies.json');
  if (suyas && fs.existsSync(suyas)) Object.assign(d.especies, lee(suyas));
  // y los jefes: privado/combate/jefes.json cambia lo que nombre de cada pelea (el rival, sus fases…), sin tocar los de aquí
  const jefes = privado && path.join(privado, 'combate/jefes.json');
  if (jefes && fs.existsSync(jefes)) for (const [id, j] of Object.entries(lee(jefes))) d.jefes[id] = {...d.jefes[id], ...j};
  d.tipos = lee(path.join(raiz, 'datos/combate.json')).tipos.tabla;
  const mal = [], tipo = t => t === 'propio' || d.elementos[t];
  for (const [id, m] of Object.entries(d.movimientos)) {
    if (!tipo(m.tipo)) mal.push(`movimiento ${id}: el tipo «${m.tipo}» no está en elementos.json`);
    if (!Array.isArray(m.tiempos) || m.tiempos.length !== 4 || m.tiempos.some(t => !(t > 0))) mal.push(`movimiento ${id}: «tiempos» son cuatro números mayores que 0`);
    if (m.estado && !d.estados[m.estado.id]) mal.push(`movimiento ${id}: no existe el estado «${m.estado.id}»`);
    if (!['golpe', 'carga', 'proyectil', 'flujo', 'onda', 'barrera', 'ilusion', 'agarre', 'campo', 'muro', 'refuerzo'].includes(m.forma)) mal.push(`movimiento ${id}: forma «${m.forma}» desconocida`);
  }
  for (const [id, e] of Object.entries(d.especies)) {
    for (const m of [...e.ligero, e.fuerte, e.aereo, ...e.movimientos]) if (!d.movimientos[m]) mal.push(`especie ${id}: no existe el movimiento «${m}»`);
    for (const t of [...e.tipos, e.golpe]) if (!d.elementos[t]) mal.push(`especie ${id}: el tipo «${t}» no está en elementos.json`);
    if (!d.anatomias[e.anatomia]) mal.push(`especie ${id}: no existe la anatomía «${e.anatomia}»`);
    if (!d.ia.personalidades[e.personalidad]) mal.push(`especie ${id}: no existe la personalidad «${e.personalidad}»`);
  }
  // Estadísticas: las seis, de 1 a 255; y que todo lo que se nombra exista
  const E = d.estadisticas, claves = Object.keys(E.claves);
  for (const [id, e] of Object.entries(d.especies)) {
    for (const [forma, x] of [['', e], ...Object.entries(e.formas || {})]) {
      const base = {...e.base, ...x.base}, donde = `especie ${id}${forma ? '/' + forma : ''}`;
      for (const k of claves) if (!(Number.isInteger(base[k]) && base[k] >= 1 && base[k] <= 255)) mal.push(`${donde}: «base.${k}» es un número entero de 1 a 255`);
      for (const k of Object.keys(base)) if (!claves.includes(k)) mal.push(`${donde}: «base.${k}» no es una estadística (${claves.join(', ')})`);
    }
    if (!E.categorias[e.categoria]) mal.push(`especie ${id}: no existe la categoría «${e.categoria}»`);
    if (e.naturaleza && !E.naturalezas[e.naturaleza]) mal.push(`especie ${id}: no existe la naturaleza «${e.naturaleza}»`);
    for (const h of [...e.habilidades || [], ...e.oculta ? [e.oculta] : []]) if (!d.habilidades[h]) mal.push(`especie ${id}: no existe la habilidad «${h}»`);
    for (const x of e.evoluciona || []) if (!d.especies[x.a]) mal.push(`especie ${id}: evoluciona a «${x.a}», que no está`);
    if (e.crece && !['rapida', 'media', 'parabolica', 'lenta', 'erratica', 'fluctuante'].includes(e.crece)) mal.push(`especie ${id}: no existe el crecimiento «${e.crece}»`);
  }
  for (const [id, m] of Object.entries(d.movimientos)) if (!['fisico', 'especial', 'estado'].includes(m.clase)) mal.push(`movimiento ${id}: «clase» es fisico, especial o estado`);
  for (const [id, o] of Object.entries(d.objetos)) if (!d.materiales[o.material]) mal.push(`objeto ${id}: no existe el material «${o.material}»`);
  for (const [mapa, l] of Object.entries(d.escenarios)) for (const e of l) for (const o of e.objetos || []) if (!d.objetos[o]) mal.push(`escenario ${mapa}/${e.id}: no existe el objeto «${o}»`);
  for (const [id, j] of Object.entries(d.jefes || {})) for (const [i, f] of j.fases.entries()) { for (const m of f.movimientos) if (!d.movimientos[m]) mal.push(`jefe ${id}, fase ${i + 1}: no existe el movimiento «${m}»`); if (!d.climas[f.clima]) mal.push(`jefe ${id}, fase ${i + 1}: no existe el tiempo «${f.clima}»`); }
  for (const [id, j] of Object.entries(d.jefes || {})) for (const q of [j.yo, ...privado ? [j.rival] : []]) if (!d.especies[q]) mal.push(`jefe ${id}: no existe la especie «${q}»`);
  if (mal.length) throw new Error('Datos del combate con errores:\n  · ' + mal.join('\n  · '));
  return d;
}

// El núcleo suelto, sin juego alrededor
export function cargaNucleo(raiz, privado = null) {
  const src = NUCLEO.map(m => fs.readFileSync(path.join(raiz, 'aventura', m), 'utf8')).join('\n').replace('__COMBATE__', () => JSON.stringify(datosCombate(raiz, privado)));
  return vm.runInThisContext(`(()=>{${src}\nreturn COMBATE})()`, {filename: 'combate-nucleo.js'});
}
