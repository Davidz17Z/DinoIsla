// [duración, momento del impacto] de cada ataque: datos/combate.json → movimientos.
const moves=Object.fromEntries(Object.entries(DATOS.combate.movimientos).map(([k,v])=>[k,[v.duracion,v.golpe]]));
