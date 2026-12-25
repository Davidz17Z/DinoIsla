// Esquema de la base de datos: comprueba que las fichas tienen lo que el juego necesita, con el tipo y rango correctos.
// Lo usan el compilador (para no generar un juego roto) y el editor (avisa antes de guardar).
// validaDatos(DATOS, existe) → lista de errores en texto; vacía si todo está bien.
// «existe(ruta)» es opcional: si se da, comprueba que los archivos de modelos y sonidos existen.
function validaDatos(D, existe) {
  const errores = [];
  const mal = (ruta, txt) => errores.push(ruta + ': ' + txt);
  const esObj = v => v && typeof v === 'object' && !Array.isArray(v);
  const num = (o, k, ruta, {min = 0, max = Infinity, opcional = false} = {}) => {
    const v = o?.[k];
    if (v === undefined && opcional) return;
    if (typeof v !== 'number' || !Number.isFinite(v)) return mal(ruta + '.' + k, 'debe ser un número');
    if (v < min || v > max) mal(ruta + '.' + k, `debe estar entre ${min} y ${max === Infinity ? '∞' : max} (vale ${v})`);
  };
  const txt = (o, k, ruta, opcional = false) => {
    const v = o?.[k];
    if (v === undefined && opcional) return;
    if (typeof v !== 'string' || !v.trim()) mal(ruta + '.' + k, 'debe ser un texto no vacío');
  };
  const color = (o, k, ruta, opcional = false) => {
    const v = o?.[k];
    if (v === undefined && opcional) return;
    if (typeof v !== 'string' || !/^#[0-9a-f]{6}$/i.test(v)) mal(ruta + '.' + k, 'debe ser un color como #ff8b39');
  };
  const par = (o, k, ruta) => {
    const v = o?.[k];
    if (!Array.isArray(v) || v.length !== 2 || !v.every(x => typeof x === 'number' && x > 0) || v[0] > v[1]) mal(ruta + '.' + k, 'debe ser [mínimo, máximo], con números positivos');
  };
  const archivo = (v, ruta) => {
    if (typeof v !== 'string' || !/^(modelos|sonidos)\/[^/]+$/.test(v)) return mal(ruta, 'debe ser una ruta como modelos/archivo.glb');
    if (existe && !existe(v)) mal(ruta, `no existe el archivo datos/${v}`);
  };
  const modelo = (v, ruta) => { if (typeof v === 'string') archivo(v, ruta); else if (esObj(v)) { archivo(v.pc, ruta + '.pc'); archivo(v.movil, ruta + '.movil'); } else mal(ruta, 'falta el modelo'); };

  const IDS = ['jab', 'cross', 'upper', 'kick', 'tail', 'orb', 'ray', 'wave', 'dash'];
  const RANURAS = ['jab', 'kick', 'tail', 'orb', 'ray', 'wave']; // las que tienen botón propio
  const FISICOS = ['jab', 'cross', 'upper', 'kick', 'tail'];

  if (!esObj(D)) return ['la base de datos debe ser un objeto con «pokemon» y «combate»'];
  // ---- combate ----
  const C = D.combate;
  if (!esObj(C)) mal('combate', 'falta');
  else {
    for (const id of IDS) {
      const m = C.movimientos?.[id], r = 'combate.movimientos.' + id;
      if (!esObj(m)) { mal(r, 'falta'); continue; }
      num(m, 'duracion', r, {min: .05, max: 10});
      num(m, 'golpe', r, {min: 0, max: 1});
    }
    num(C.esquiva, 'recarga', 'combate.esquiva', {max: 30});
    const dif = C.rival?.dificultades;
    if (!esObj(dif) || !Object.keys(dif).length) mal('combate.rival.dificultades', 'falta al menos una dificultad');
    else for (const [k, d] of Object.entries(dif)) {
      const r = 'combate.rival.dificultades.' + k;
      txt(d, 'nombre', r);
      for (const p of ['esquiva', 'bloqueo', 'agresividad', 'error', 'teleporte', 'castigo']) num(d, p, r, {max: 1});
      num(d, 'reaccion', r, {min: .01, max: 5}); num(d, 'pensar', r, {min: .01, max: 5});
      num(d, 'combo', r, {min: 1, max: 5}); num(d, 'daño', r, {max: 20}); num(d, 'vida', r, {min: .01, max: 20});
      num(d, 'velocidad', r, {min: .1, max: 5}); num(d, 'seguimiento', r, {min: .01, max: 20});
    }
  }
  // ---- ventajas entre tipos y estados (opcionales) ----
  const T = validaDatos.tipos, EST = C?.estados;
  if (C?.tipos !== undefined) {
    for (const k of ['eficaz', 'poco', 'nulo']) num(C.tipos?.fuerza, k, 'combate.tipos.fuerza', {max: 10});
    if (!esObj(C.tipos?.tabla)) mal('combate.tipos.tabla', 'falta');
    else for (const [t, fila] of Object.entries(C.tipos.tabla)) {
      if (!T.includes(t)) mal('combate.tipos.tabla.' + t, 'no es un tipo');
      if (!esObj(fila)) { mal('combate.tipos.tabla.' + t, 'debe ser un objeto'); continue; }
      for (const [d, v] of Object.entries(fila)) if (!T.includes(d) || !['eficaz', 'poco', 'nulo'].includes(v)) mal(`combate.tipos.tabla.${t}.${d}`, 'debe ser un tipo con eficaz, poco o nulo');
    }
  }
  if (EST !== undefined && !esObj(EST)) mal('combate.estados', 'debe ser un objeto con un estado por nombre');
  else for (const [k, e] of Object.entries(EST || {})) {
    const r = 'combate.estados.' + k;
    if (!esObj(e)) { mal(r, 'debe ser un objeto'); continue; }
    txt(e, 'nombre', r); color(e, 'color', r); num(e, 'duracion', r, {min: .1, max: 60});
    num(e, 'descanso', r, {max: 60, opcional: true}); num(e, 'dañoPorSegundo', r, {max: 1000, opcional: true});
    num(e, 'velocidad', r, {max: 3, opcional: true}); num(e, 'golpes', r, {max: 5, opcional: true});
    if (e.quieto !== undefined && typeof e.quieto !== 'boolean') mal(r + '.quieto', 'debe ser sí o no');
    if (e.inmunes !== undefined && !(Array.isArray(e.inmunes) && e.inmunes.every(t => T.includes(t)))) mal(r + '.inmunes', 'debe ser una lista de tipos');
  }
  const estado = (a, r) => {
    if (a.estado === undefined || a.estado === null) return;
    if (!esObj(EST?.[a.estado])) mal(r + '.estado', `no existe el estado «${a.estado}»`);
    num(a, 'probabilidad', r, {max: 1});
  };
  // ---- catálogo de ataques especiales (los juegos anteriores no lo llevan) ----
  const L = D.ataques || {}, CLASES = {orb: 'proyectil', ray: 'rayo', wave: 'area'};
  const COLORES = {proyectil: ['interior', 'exterior', 'carga', 'estela', 'impacto', 'halo', 'salida', 'destello'], rayo: ['nucleo', 'centro', 'halo', 'anillo', 'impacto', 'particulas', 'carga'], area: ['centro', 'borde', 'impacto', 'destello']};
  const numerosAtaque = (a, r, clase) => {
    num(a, 'coste', r, {max: 100}); num(a, 'recarga', r, {max: 60});
    if (clase === 'proyectil') { num(a, 'daño', r, {max: 1000}); num(a, 'dañoCarga', r, {max: 1000}); num(a, 'cantidad', r, {min: 1, max: 8, opcional: true}); num(a, 'abertura', r, {max: 1, opcional: true}); num(a, 'velocidad', r, {min: .2, max: 4, opcional: true}); num(a, 'guiado', r, {max: 12, opcional: true}); }
    if (clase === 'rayo') { num(a, 'dps', r, {max: 1000}); num(a, 'gasto', r, {max: 100, opcional: true}); }
    if (clase === 'area') { num(a, 'daño', r, {max: 1000}); num(a, 'radio', r, {min: .1, max: 50}); num(a, 'radioIA', r, {min: .1, max: 50, opcional: true}); }
    for (const k of ['dañoIA', 'dañoCargaIA', 'dpsIA']) num(a, k, r, {max: 1000, opcional: true});
    num(a, 'tamaño', r, {min: .1, max: 4, opcional: true}); num(a, 'empuje', r, {max: 5, opcional: true}); num(a, 'drena', r, {max: 1, opcional: true});
    estado(a, r);
    if (a.cantidad !== undefined && !Number.isInteger(a.cantidad)) mal(r + '.cantidad', 'debe ser un número entero');
  };
  if (!esObj(L)) mal('ataques', 'debe ser un objeto con un ataque por nombre');
  else for (const [id, a] of Object.entries(L)) {
    const r = 'ataques.' + id;
    if (!esObj(a)) { mal(r, 'debe ser un objeto'); continue; }
    txt(a, 'nombre', r); txt(a, 'boton', r);
    if (!validaDatos.tipos.includes(a.tipo)) mal(r + '.tipo', 'debe ser uno de los tipos: ' + validaDatos.tipos.join(', '));
    if (!COLORES[a.clase]) { mal(r + '.clase', 'debe ser proyectil, rayo o area'); continue; }
    if (a.efecto !== undefined && !['llamas', 'sismo'].includes(a.efecto)) mal(r + '.efecto', 'debe ser llamas o sismo');
    numerosAtaque(a, r, a.clase);
    const s = a.aspecto, rs = r + '.aspecto';
    if (!esObj(s)) { mal(rs, 'falta'); continue; }
    color(s, 'color', rs, true); color(s, 'hilo', rs, true);
    for (const k of COLORES[a.clase]) color(s, k, rs, s.color !== undefined);
    for (const k of ['solar', 'luminosa']) if (s[k] !== undefined && typeof s[k] !== 'boolean') mal(rs + '.' + k, 'debe ser sí o no');
    if (s.estilo && !Object.hasOwn(validaDatos.estilos[a.clase], s.estilo)) mal(rs + '.estilo', 'debe ser ' + Object.keys(validaDatos.estilos[a.clase]).join(' o ') + ', o quedar vacío');
    if (s.sonido !== undefined && !Object.hasOwn(validaDatos.sonidos, s.sonido)) mal(rs + '.sonido', 'elige un sonido disponible');
  }
  // ---- Pokémon ----
  const P = D.pokemon;
  if (!esObj(P) || !Object.keys(P).length) { mal('pokemon', 'falta al menos un Pokémon'); return errores; }
  for (const req of ['charmander', 'mewtwo']) if (!P[req]) mal('pokemon.' + req, 'el juego lo necesita (su código aún no se puede quitar)');
  const mezcla = (a, b) => {
    if (!esObj(a) || !esObj(b)) return b === undefined ? a : b;
    const r = {...a}; for (const k in b) r[k] = mezcla(a[k], b[k]); return r;
  };
  const ficha = (f, r, forma) => {
    txt(f, 'nombre', r); num(f, 'altura', r, {min: .05, max: 50}); num(f, 'velocidad', r, {min: .1, max: 50});
    num(f, 'velocidadAire', r, {min: .1, max: 50, opcional: true}); num(f, 'vida', r, {min: 1, max: 100000});
    if (C?.tipos && f.tipo !== undefined && !String(f.tipo).split('/').every(t => T.includes(t.trim()))) mal(r + '.tipo', 'debe ser un tipo, o dos separados por «/», de: ' + T.join(', '));
    txt(f, 'energia', r); color(f, 'color', r); txt(f, 'saludo', r, true);
    if (forma) { txt(f, 'nombreForma', r); txt(f, 'etiqueta', r); }
    // Opcionales: textos, encuadre y fuerza de los golpes
    num(f, 'orden', r, {opcional: true}); txt(f, 'unidadEnergia', r, true); txt(f, 'energiaLlena', r, true);
    if (f.modelo?.formato !== undefined && !['glb', 'titan', 'piezas', 'huesos'].includes(f.modelo.formato)) mal(r + '.modelo.formato', 'debe ser glb, titan, piezas o huesos');
    if (f.modelo?.formato === 'titan' && !f.voz) mal(r + '.voz', 'falta el banco de sonidos');
    num(f.ia, 'distanciaBajo', r + '.ia', {min: .1, max: 20, opcional: true}); num(f.ia?.capacidades, 'tambaleo', r + '.ia.capacidades', {max: 5, opcional: true});
    if (f.ia?.vidaContra !== undefined) for (const k of Object.keys(f.ia.vidaContra)) num(f.ia.vidaContra, k, r + '.ia.vidaContra', {min: .05, max: 20});
    if (f.impacto !== undefined) {
      for (const k of ['tamaño', 'fuerza', 'volumen', 'grave', 'tonoAire']) num(f.impacto, k, r + '.impacto', {max: 5, opcional: true});
      if (f.impacto.agrieta !== undefined && typeof f.impacto.agrieta !== 'boolean') mal(r + '.impacto.agrieta', 'debe ser sí o no (true/false)');
      if (f.impacto.tono !== undefined) par(f.impacto, 'tono', r + '.impacto');
    }
    if (f.camara !== undefined && !esObj(f.camara)) mal(r + '.camara', 'debe ser un objeto');
    modelo(f.modelo, r + '.modelo');
    if (f.voz !== undefined) archivo(f.voz, r + '.voz');
    if (f.sonidoCarga !== undefined) archivo(f.sonidoCarga, r + '.sonidoCarga');
    if (f.sombreado !== undefined) archivo(f.sombreado, r + '.sombreado');
    if (!esObj(f.cuerpo)) mal(r + '.cuerpo', 'falta'); else for (const k of ['radio', 'alto', 'pecho']) num(f.cuerpo, k, r + '.cuerpo', {min: .01, max: 50});

    // Las versiones anteriores al paso 4 no tienen efectos. El editor puede seguir abriéndolas.
    if (existe || f.efectos !== undefined) {
      const e=f.efectos, re=r+'.efectos', rc=r+'.cuerpo';
      num(f.cuerpo,'limiteSala',rc,{min:.1,max:8.68});
      num(f.ia,'limiteSala',r+'.ia',{min:.1,max:8.68,opcional:true});
      const sombra=f.cuerpo?.sombra;
      for(const k of ['base','pie','expansion','inicio','fin','rival']) num(sombra,k,rc+'.sombra',{max:20});
      if(sombra?.inicio>=sombra?.fin)mal(rc+'.sombra.fin','debe ser mayor que el inicio');
      if(!esObj(e))mal(re,'falta el perfil de efectos');
      else {
        for(const k of ['mira','brilloMira','alApuntar','golpe','destello','salto','chispa','estela','bordeEstela']) color(e,k,re);
        num(e,'anilloSalto',re,{max:10,opcional:true});
        const sonidos=['jab','cross','upper','kick','tail','pared','aire','impulso'];
        if(f.modelo?.formato!=='titan')sonidos.push('paso','caida');
        if(e.fuego!==undefined){for(const k of ['llama','brasa'])color(e.fuego,k,re+'.fuego')}else{
          sonidos.push('carga','orb','ray','wave');
          // los colores de un especial del catálogo van con el ataque; si el ataque está entero en la ficha, van aquí
          for(const [ranura,parte] of [['ray','rayo'],['orb','esfera'],['wave','onda']])if(!f.ataques?.[ranura]?.catalogo)for(const k of COLORES[CLASES[ranura]])color(e[parte],k,re+'.'+parte);
          for(const k of ['estelaEsquiva','flotar'])color(e,k,re,true);
          if(e.esfera?.luminosa!==undefined&&typeof e.esfera.luminosa!=='boolean')mal(re+'.esfera.luminosa','debe ser sí o no');
          if(!f.ataques?.orb?.catalogo&&typeof e.esfera?.solar!=='boolean')mal(re+'.esfera.solar','debe ser sí o no');
        }
        // tamaño de sus especiales
        if(e.fuego===undefined||f.ataques?.ray?.catalogo)for(const k of ['ancho','radio'])num(e.rayo,k,re+'.rayo',{min:.01,max:5});
        if(e.fuego===undefined||f.ataques?.orb?.catalogo){num(e.esfera,'base',re+'.esfera',{min:.01,max:2});num(e.esfera,'extra',re+'.esfera',{max:2})}
        for(const k of sonidos)if(!Object.hasOwn(validaDatos.sonidos,e.sonidos?.[k]))mal(re+'.sonidos.'+k,'elige un sonido disponible');
      }
    }
    const capacidades = (o, rc) => {
      if (o === undefined) return;
      if (!esObj(o)) return mal(rc, 'debe ser un objeto');
      for (const k of ['levita', 'vuela', 'cola', 'esquivaVertical', 'teletransporte', 'golpesBajos', 'resisteInterrupciones', 'golpesSueltos', 'cuentaCombo', 'cargaEnAire']) if (o[k] !== undefined && typeof o[k] !== 'boolean') mal(rc + '.' + k, 'debe ser sí o no (true/false)');
      num(o, 'aceleracionGiro', rc, {min:.1,max:1000,opcional:true});
      num(o, 'paseo', rc, {min: .05, max: 20, opcional: true}); num(o, 'calado', rc, {max: 50, opcional: true}); num(o, 'velocidadNado', rc, {min: .1, max: 50, opcional: true}); num(o, 'salto', rc, {max: 50, opcional: true}); num(o, 'preparaSalto', rc, {max: .4, opcional: true}); num(o, 'masa', rc, {min: .1, max: 100000, opcional: true});
      for (const k of ['aceleracion', 'frenado', 'velocidadGiro']) num(o, k, rc, {min: .1, max: 100, opcional: true});
      for (const k of ['retroceso', 'dañoRecibido']) num(o, k, rc, {max: 10, opcional: true});
      num(o, 'ventanaCombo', rc, {max: 10, opcional: true}); num(o, 'aterrizajeMinimo', rc, {max: 50, opcional: true}); num(o, 'flota', rc, {max: 3, opcional: true});
      num(o, 'multiplicadorEspeciales', rc, {max: 20, opcional: true});
      num(o, 'velocidadEsquiva', rc, {max: 40, opcional: true});
      if (o.avanceGolpe !== undefined && !(Array.isArray(o.avanceGolpe) && o.avanceGolpe.length === 3 && o.avanceGolpe.every(x => typeof x === 'number' && x >= 0 && x <= 10))) mal(rc + '.avanceGolpe', 'debe ser [puños, patada, cola], tres números entre 0 y 10');
    };
    capacidades(f.capacidades, r + '.capacidades');
    if (!esObj(f.ia)) mal(r + '.ia', 'falta');
    else {
      txt(f.ia, 'nombre', r + '.ia', true); num(f.ia, 'vida', r + '.ia', {min: 1, max: 100000}); num(f.ia, 'velocidad', r + '.ia', {min: .1, max: 50, opcional: true});
      num(f.ia, 'distanciaCuerpo', r + '.ia', {min: .1, max: 20}); par(f.ia, 'distanciaLejos', r + '.ia'); color(f.ia, 'color', r + '.ia', true);
      capacidades(f.ia.capacidades, r + '.ia.capacidades');
    }
    if (!esObj(f.ataques)) return mal(r + '.ataques', 'falta');
    // Los especiales que nombran un ataque del catálogo se comprueban ya completos (catálogo + lo que cambie la ficha)
    const A = {...f.ataques};
    for (const id of Object.keys(CLASES)) {
      const k = A[id]?.catalogo, ra = r + '.ataques.' + id;
      if (k === undefined) continue;
      if (!esObj(L[k])) { mal(ra + '.catalogo', `no hay ningún ataque «${k}» en el catálogo`); return; }
      if (L[k].clase !== CLASES[id]) mal(ra + '.catalogo', `«${L[k].nombre}» es de clase ${L[k].clase} y aquí va uno de clase ${CLASES[id]}`);
      A[id] = mezcla(L[k], A[id]); numerosAtaque(A[id], ra, CLASES[id]);
    }
    for (const id of IDS) {
      const a = A[id], ra = r + '.ataques.' + id;
      if (!esObj(a)) { mal(ra, 'falta'); continue; }
      txt(a, 'nombre', ra);
      num(a, 'duracion', ra, {min: .08, max: 15, opcional: true});
      const partes = f.modelo?.formato === 'piezas' ? ['Cuerpo', 'Cabeza', 'BrazoD', 'BrazoI', 'PiernaD', 'PiernaI', 'Cola'] : ['manoD', 'manoI', 'pieD', 'pieI', 'palmas', 'pecho', 'cabeza'];
      if (a.origen !== undefined && !partes.includes(a.origen)) mal(ra + '.origen', 'debe ser una de estas partes del cuerpo: ' + partes.join(', '));
      if (RANURAS.includes(id)) { txt(a, 'boton', ra); num(a, 'coste', ra, {max: 100}); num(a, 'recarga', ra, {max: 60}); }
      if (FISICOS.includes(id)) { estado(a, ra); if (a.tipo !== undefined && a.tipo !== 'fisico' && !T.includes(a.tipo)) mal(ra + '.tipo', 'debe ser fisico o un tipo'); num(a, 'daño', ra, {max: 1000}); num(a, 'dañoIA', ra, {max: 1000, opcional: true}); num(a, 'alcance', ra, {min: .05, max: 20}); }
    }
    if (esObj(A.orb)) { num(A.orb, 'daño', r + '.ataques.orb', {max: 1000}); num(A.orb, 'dañoCarga', r + '.ataques.orb', {max: 1000}); }
    if (esObj(A.ray)) num(A.ray, 'dps', r + '.ataques.ray', {max: 1000});
    if (esObj(A.wave)) { num(A.wave, 'daño', r + '.ataques.wave', {max: 1000}); num(A.wave, 'radio', r + '.ataques.wave', {min: .1, max: 50, opcional: !!f.efectos?.fuego || !f.efectos}); }
  };
  for (const [id, f] of Object.entries(P)) {
    const r = 'pokemon.' + id;
    if (!esObj(f)) { mal(r, 'debe ser un objeto'); continue; }
    if (esObj(f.formas)) for (const [k, fo] of Object.entries(f.formas)) ficha(mezcla(f, fo), r + ' (forma ' + k + ')', true);
    else ficha(f, r, false);
  }
  // lo que el código pide expresamente
  if (P.mewtwo) {
    for (const k of ['clasico', 'blindado']) if (!P.mewtwo.formas?.[k]) mal('pokemon.mewtwo.formas.' + k, 'el juego la necesita');
    if (P.mewtwo.formas?.blindado && typeof P.mewtwo.formas.blindado.modelo !== 'string') mal('pokemon.mewtwo.formas.blindado.modelo', 'debe ser un solo archivo (el mismo en PC y móvil)');
  }
  if (P.charmander && typeof P.charmander.voz !== 'string') mal('pokemon.charmander.voz', 'falta');
  if (P.mewtwo && typeof P.mewtwo.sonidoCarga !== 'string') mal('pokemon.mewtwo.sonidoCarga', 'falta');
  return errores;
}
validaDatos.tipos = ['Normal', 'Fuego', 'Agua', 'Planta', 'Eléctrico', 'Hielo', 'Lucha', 'Veneno', 'Tierra', 'Volador', 'Psíquico', 'Bicho', 'Roca', 'Fantasma', 'Dragón', 'Siniestro', 'Acero', 'Hada'];
// Dibujos especiales de un ataque, por clase (ESTILOS en src/nucleo/datos.js). Llevan sus propios colores.
validaDatos.estilos = {proyectil: {lunar: 'Luna con destellos'}, rayo: {mental: 'Anillos psíquicos'}, area: {hada: 'Estrellas de hada'}};
validaDatos.sonidos = {
  "jab": "Directo",
  "cross": "Cruzado",
  "upper": "Gancho",
  "kick": "Patada",
  "tail": "Coletazo",
  "wall": "Golpe contra pared",
  "zarpa": "Zarpazo",
  "chomp": "Mordisco",
  "golpeS": "Golpe ligero",
  "stepS": "Paso ligero",
  "step": "Paso",
  "stepH": "Paso pesado",
  "land": "Aterrizaje",
  "swish": "Corte de aire",
  "whoosh": "Impulso",
  "charge": "Carga",
  "ray": "Rayo",
  "launch": "Lanzamiento",
  "wave": "Onda"
};
