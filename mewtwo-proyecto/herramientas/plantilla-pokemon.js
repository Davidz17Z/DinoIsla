// Plantilla de un Pokémon nuevo. La usan el editor (botón «＋ Pokémon») y herramientas/nuevo-pokemon.mjs.
// · fichaNueva({nombre, altura, tipo, color, modelo}): una ficha completa y equilibrada para esa altura.
// · muñecoGLB(color): un modelo provisional del formato «piezas», para empezar a jugar antes de tener el modelo de verdad.
// · revisaPiezas(bytes): informe de un .glb del formato «piezas»: [['mal'|'ojo'|'bien', texto]].
const PIEZAS_MODELO = ['Cuerpo', 'Cabeza', 'BrazoD', 'BrazoI', 'PiernaD', 'PiernaI', 'Cola', 'AlaD', 'AlaI', 'Boca', 'AntebrazoD', 'AntebrazoI', 'Falda'];

// Especiales del catálogo para un tipo («Agua» o «Psíquico / Hada»): el primero de cada clase que coincida o, si no hay, uno normal.
function especialesPara(tipo, catalogo) {
  const tipos = String(tipo).split('/').map(t => t.trim()).concat('Normal'), r = {};
  for (const [ranura, clase] of [['orb', 'proyectil'], ['ray', 'rayo'], ['wave', 'area']]) {
    const ids = Object.keys(catalogo || {}).filter(k => catalogo[k].clase === clase);
    const id = tipos.map(t => ids.find(k => catalogo[k].tipo === t)).find(Boolean) || ids[0];
    if (id) r[ranura] = {catalogo: id};
  }
  return r;
}

// catalogo (opcional): los ataques de datos/ataques.json. Sin él (juegos anteriores), los especiales van enteros en la ficha.
function fichaNueva({nombre, altura = 1, tipo = 'Normal', color = '#6fc3ff', modelo, catalogo}) {
  const n = (x, d = 2) => +x.toFixed(d);
  // Valores según la altura, entre Charmander (0,6 m), Mewtwo (2 m) y Regigigas (3,7 m)
  const por = (a, b, c, d) => {
    const h = Math.max(.3, Math.min(5, altura));
    return n(h <= 2 ? a + (b - a) * Math.max(0, h - .6) / 1.4 : b + (c - b) * (h - 2) / 1.7, d);
  };
  const h = altura, rgb = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
  const mezcla = (hacia, k) => '#' + rgb.map(v => Math.round(v + (hacia - v) * k).toString(16).padStart(2, '0')).join('');
  const claro = mezcla(255, .45), muyClaro = mezcla(255, .8), oscuro = mezcla(0, .35), noche = mezcla(0, .8);
  const alcance = f => n(por(.82, 1.35, 2.53) * f);
  const golpe = (nombre, daño, f, mas = {}) => ({nombre, ...mas, daño, dañoIA: daño, alcance: alcance(f)});
  return {
    nombre, tipo, nota: 'Ficha creada con la plantilla. Unidades: metros, segundos y puntos.',
    altura: h, velocidad: por(2.6, 4.2, 2.3), vida: 100, energia: 'ENERGÍA', color,
    efectos: {
      mira: claro, brilloMira: color, alApuntar: muyClaro, golpe: claro, destello: muyClaro, salto: claro, chispa: claro, estela: muyClaro, bordeEstela: oscuro,
      anilloSalto: por(.334, .84, .84), estelaEsquiva: color,
      sonidos: h < 1.2
        ? {jab: 'golpeS', cross: 'golpeS', upper: 'golpeS', kick: 'golpeS', tail: 'golpeS', pared: 'golpeS', aire: 'swish', impulso: 'whoosh', paso: 'stepS', caida: 'stepS', carga: 'charge', orb: 'launch', ray: 'ray', wave: 'wave'}
        : {jab: 'jab', cross: 'cross', upper: 'upper', kick: 'kick', tail: 'tail', pared: 'wall', aire: 'swish', impulso: 'whoosh', paso: h > 2.6 ? 'stepH' : 'step', caida: 'land', carga: 'charge', orb: 'launch', ray: 'ray', wave: 'wave'},
      rayo: {...!catalogo && {nucleo: '#ffffff', centro: claro, halo: color, anillo: claro, impacto: claro, particulas: claro, carga: muyClaro}, ancho: por(.55, 1, 2), radio: por(.45, .71, 1.2)},
      esfera: {...!catalogo && {solar: false, interior: noche, exterior: claro, carga: claro, estela: color, impacto: color, halo: color, salida: muyClaro, destello: claro}, base: por(.08, .151, .265, 3), extra: por(.11, .204, .216, 3)},
      ...!catalogo && {onda: {centro: claro, borde: oscuro, impacto: claro, destello: muyClaro}},
    },
    impacto: {tamaño: por(.55, 1, 1), fuerza: por(.55, 1, 1.42), agrieta: h >= 1.2},
    saludo: '¡' + nombre + '!',
    modelo: {formato: 'piezas', ...modelo},
    cuerpo: {
      radio: por(.23, .37, .97), alto: n(h), pecho: n(h * .55), limiteSala: por(8.4, 7.72, 6.54),
      sombra: {base: por(.94, 2.43, 3.65), pie: por(.31, .76, 1.27), expansion: .32, inicio: .255, fin: .624, rival: por(.32, .85, 1.88)},
    },
    capacidades: {
      levita: false, vuela: false, salto: por(4.55, 5.2, 4.27), cola: true, golpesBajos: h >= 1.2, golpesSueltos: true, resisteInterrupciones: h >= 3,
      masa: n(8.5 * Math.pow(h / .6, 2.2), 1), aceleracion: por(11, 9.5, 4.1), frenado: por(12.5, 8, 5.9), velocidadGiro: por(12.7, 12.7, 5.4),
      retroceso: por(1, 1, .3), dañoRecibido: por(.92, 1, .55), multiplicadorEspeciales: 1, aceleracionGiro: por(96, 96, 33),
      velocidadEsquiva: por(6.43, 9, 5.42), avanceGolpe: [por(.51, 1, .72), 1, por(.51, 1, .72)], esquivaVertical: false, teletransporte: false,
    },
    ia: {
      nombre, vida: Math.round(por(88, 100, 160)), velocidad: por(2.6, 4.2, 2.3), distanciaCuerpo: por(.8, 1.3, 2.23), distanciaBajo: por(.8, 1.2, 1.55),
      distanciaLejos: [por(3, 4.2, 4.4), por(5.4, 7.2, 7.5)], color: claro,
    },
    ataques: {
      jab: golpe('Golpe', 4, 1, {boton: 'Golpe', coste: 0, recarga: .03}), cross: golpe('Golpe', 5, 1.02), upper: golpe('Cabezazo', 8, .98),
      kick: golpe('Patada', 9, 1.12, {boton: 'Patada', coste: 0, recarga: 1.13}), tail: golpe('Coletazo', 10, 1.22, {boton: 'Cola', coste: 0, recarga: 1.73}),
      orb: {nombre: 'Esfera', boton: 'Esfera', daño: 9, dañoCarga: 11, coste: 18, recarga: 1.19},
      ray: {nombre: 'Rayo', boton: 'Rayo', dps: 18, coste: 12, recarga: .15},
      wave: {nombre: 'Onda', boton: 'Onda', daño: 16, radio: por(2.6, 4.8, 4.8), radioIA: por(2.1, 3.8, 4.8), coste: 35, recarga: 3.56},
      ...especialesPara(tipo, catalogo),
      dash: {nombre: 'Esquiva'},
    },
  };
}

// Muñeco de elipsoides (1 m de alto, mirando a +Z)
function muñecoGLB(color = '#6fc3ff') {
  const lineal = hex => [1, 3, 5].map(i => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return +(v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).toFixed(5); });
  const c = lineal(color), mat = (name, rgb, roughnessFactor) => ({name, pbrMetallicRoughness: {baseColorFactor: [...rgb, 1], metallicFactor: 0, roughnessFactor}});
  const json = {
    asset: {version: '2.0', generator: 'Plantilla de Pokémon'}, scene: 0, scenes: [{nodes: []}], nodes: [], meshes: [], accessors: [], bufferViews: [], buffers: [],
    materials: [mat('Piel', c, .62), mat('Vientre', c.map(v => +(v + (1 - v) * .7).toFixed(5)), .7), mat('Ojos', [.01, .01, .02], .25)],
  };
  const trozos = []; let largo = 0;
  const pon = (arr, type, componentType, mas = {}) => {
    const b = new Uint8Array(arr.buffer); json.bufferViews.push({buffer: 0, byteOffset: largo, byteLength: b.length}); trozos.push(b); largo += b.length;
    json.accessors.push({bufferView: json.bufferViews.length - 1, componentType, count: arr.length / (type === 'VEC3' ? 3 : 1), type, ...mas}); return json.accessors.length - 1;
  };
  // centro relativo al eje de la pieza y radios
  const bola = ([x, y, z], [a, b, d], material) => {
    const P = [], N = [], I = [], L = 16, M = 10;
    for (let j = 0; j <= M; j++) for (let i = 0; i <= L; i++) {
      const t = Math.PI * j / M, f = 2 * Math.PI * i / L, u = [Math.sin(t) * Math.sin(f), Math.cos(t), Math.sin(t) * Math.cos(f)], m = [u[0] / a, u[1] / b, u[2] / d], l = Math.hypot(...m);
      P.push(x + a * u[0], y + b * u[1], z + d * u[2]); N.push(m[0] / l, m[1] / l, m[2] / l);
      if (j < M && i < L) { const k = j * (L + 1) + i; if (j) I.push(k, k + L + 1, k + 1); if (j < M - 1) I.push(k + 1, k + L + 1, k + L + 2); }
    }
    return {attributes: {POSITION: pon(Float32Array.from(P), 'VEC3', 5126, {min: [x - a, y - b, z - d], max: [x + a, y + b, z + d]}), NORMAL: pon(Float32Array.from(N), 'VEC3', 5126)}, indices: pon(Uint32Array.from(I), 'SCALAR', 5125), material};
  };
  const pieza = (name, translation, primitives) => {
    const n = {name, translation}; if (primitives) { json.meshes.push({name, primitives}); n.mesh = json.meshes.length - 1; }
    json.nodes.push(n); json.scenes[0].nodes.push(json.nodes.length - 1);
  };
  pieza('Cuerpo', [0, .4, 0], [bola([0, 0, 0], [.15, .2, .13], 0), bola([0, -.01, .03], [.11, .16, .115], 1)]);
  pieza('Cabeza', [0, .58, 0], [bola([0, .22, .01], [.17, .2, .16], 0), bola([-.07, .25, .145], [.025, .04, .02], 2), bola([.07, .25, .145], [.025, .04, .02], 2), bola([0, .16, .13], [.07, .045, .06], 1)]);
  for (const [k, s] of [['D', -1], ['I', 1]]) {
    pieza('Brazo' + k, [s * .15, .52, 0], [bola([s * .02, -.1, 0], [.04, .13, .045], 0)]);
    pieza('Pierna' + k, [s * .08, .28, 0], [bola([0, -.12, 0], [.06, .15, .065], 0), bola([0, -.245, .04], [.06, .035, .09], 1)]);
  }
  pieza('Cola', [0, .3, -.1], [bola([0, .02, -.15], [.04, .045, .17], 0)]);
  const texto = new TextEncoder().encode(JSON.stringify({...json, buffers: [{byteLength: largo}]})), L = texto.length + (4 - texto.length % 4) % 4;
  const u = new Uint8Array(28 + L + largo), dv = new DataView(u.buffer);
  [0x46546c67, 2, u.length, L, 0x4e4f534a].forEach((v, i) => dv.setUint32(i * 4, v, true));
  u.fill(32, 20, 20 + L); u.set(texto, 20); dv.setUint32(20 + L, largo, true); dv.setUint32(24 + L, 0x004e4942, true);
  let o = 28 + L; for (const t of trozos) { u.set(t, o); o += t.length; }
  return u;
}

function revisaPiezas(u) {
  const lista = [], mal = t => { lista.push(['mal', t]); return lista; };
  let g;
  try {
    const dv = new DataView(u.buffer, u.byteOffset, u.byteLength);
    if (dv.getUint32(0, true) !== 0x46546c67) return mal('No es un archivo .glb (glTF binario).');
    g = JSON.parse(new TextDecoder().decode(u.subarray(20, 20 + dv.getUint32(12, true))));
  } catch (e) { return mal('No se puede leer: ' + e.message); }
  if ((g.extensionsRequired || []).length) return mal('Usa una compresión que el juego no lee (' + g.extensionsRequired.join(', ') + '). En Blender, exporta sin comprimir.');
  if ((g.buffers || []).some(b => b.uri)) return mal('Los datos van en otro archivo. En Blender, exporta en formato glTF binario (.glb).');
  const limpio = t => String(t || '').replace(/\.\d{3,}$/, '').normalize('NFD').replace(/[\u0300-\u036f\s_-]/g, '').toLowerCase();
  const nodos = [], mira = i => { const n = g.nodes[i]; nodos.push(n); (n.children || []).forEach(mira); };
  (g.scenes?.[g.scene || 0]?.nodes || []).forEach(mira);
  const estan = PIEZAS_MODELO.filter(p => nodos.some(n => limpio(n.name) === limpio(p)));
  if (!estan.includes('Cuerpo')) return mal('Falta la pieza «Cuerpo». Nombra así el objeto del tronco en Blender. Objetos del archivo: ' + (nodos.map(n => n.name).filter(Boolean).slice(0, 12).join(', ') || 'ninguno con nombre') + '.');
  const mallas = nodos.filter(n => n.mesh != null), prims = mallas.flatMap(n => g.meshes[n.mesh].primitives), cuenta = i => g.accessors[i]?.count || 0;
  if (!prims.length) return mal('No tiene ninguna malla.');
  if (prims.some(p => g.accessors[p.attributes.POSITION].componentType !== 5126)) return mal('Guarda las posiciones en un formato que el juego no lee. Exporta sin «cuantizar».');
  const tri = prims.reduce((t, p) => t + (p.indices != null ? cuenta(p.indices) : cuenta(p.attributes.POSITION)) / 3, 0);
  const faltan = PIEZAS_MODELO.filter(p => !estan.includes(p) && !/^(Ala|Boca|Cola|Antebrazo|Falda)/.test(p));
  if (faltan.length) lista.push(['ojo', 'No tiene ' + faltan.join(', ') + ': esas partes no se moverán por separado.']);
  if (tri > 60000) lista.push(['ojo', Math.round(tri).toLocaleString('es') + ' triángulos son muchos para un móvil. Lo ideal es menos de 25.000.']);
  if (prims.length > 60) lista.push(['ojo', 'Tiene ' + prims.length + ' trozos (cada pieza y cada material cuentan). Únelos en Blender para que vaya más fluido.']);
  if ((g.materials || []).some(m => m.pbrMetallicRoughness?.baseColorTexture)) lista.push(['ojo', 'Lleva texturas: de momento el juego solo usa el color de cada material.']);
  if ((g.skins || []).length) lista.push(['ojo', 'Lleva un esqueleto: el juego no usa sus animaciones, mueve las piezas por su nombre.']);
  lista.push(['bien', 'Piezas: ' + estan.join(', ') + ' · ' + Math.round(tri).toLocaleString('es') + ' triángulos.']);
  return lista;
}
