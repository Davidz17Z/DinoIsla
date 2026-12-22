// Base de datos del juego: fichas de cada Pokémon (nombre, tamaño, velocidad, vida, ataques, formas, rival) y
// datos de combate (tiempos de animación, esquiva, dificultades). Sale de la carpeta datos/ del proyecto al
// compilar, y el editor (dist/Editor-Datos.html) la cambia directamente dentro del HTML del juego.
const DATOS=/*DATOS*/__DATOS__/*FIN-DATOS*/;
// Une una ficha con los cambios de una de sus formas (lo de la forma manda; las listas se reemplazan enteras).
function mezclaDatos(a,b){
 if(!b||typeof b!=='object'||Array.isArray(b)||!a||typeof a!=='object'||Array.isArray(a))return b===undefined?a:b;
 const r={...a};for(const k in b)r[k]=mezclaDatos(a[k],b[k]);return r
}
const fichas={};
function FICHA(id,forma){
 const k=id+'/'+(forma||''),p=DATOS.pokemon[id];
 return fichas[k]||(fichas[k]=mezclaDatos(p,forma&&p.formas?.[forma]||{}))
}
// El selector guarda la ficha activa. Los indicadores antiguos quedan para los animadores especializados.
let isTitan=false,seleccion={id:'charmander',forma:null};
const idJugador=()=>seleccion.id;
const fichaJugador=()=>FICHA(seleccion.id,seleccion.forma);
const ATQ=(id,f=fichaJugador())=>f.ataques?.[id]||{};
const colorDatos=c=>parseInt(String(c).replace('#',''),16);
const cacheEfectos=new WeakMap();
function efectosDe(f){
 if(cacheEfectos.has(f))return cacheEfectos.get(f);
 // Convertir colores solo al seleccionar la ficha. No procesar cadenas en cada fotograma.
 const convierte=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,typeof v==='string'&&v[0]==='#'?colorDatos(v):typeof v==='object'?convierte(v):v]));
 const e=convierte(f.efectos);
 e.rgbCentro=new T.Color(e.estela);e.rgbBorde=new T.Color(e.bordeEstela);
 cacheEfectos.set(f,e);return e
}
const efectosJugador=()=>efectosDe(fichaJugador());
const radioEsfera=(e,c)=>e.esfera.base+e.esfera.extra*c;
function colorRayo(grupo,e){
 if(!e.rayo)return;
 const {nucleo,centro,halo}=e.rayo;
 [nucleo,centro,halo].forEach((col,i)=>grupo.children[i].material.color.setHex(col))
}
