// Base de datos del juego: fichas de cada Pokémon (nombre, tamaño, velocidad, vida, ataques, formas, rival) y
// datos de combate (tiempos de animación, esquiva, dificultades). Sale de la carpeta datos/ del proyecto al
// compilar, y el editor (dist/Editor-Datos.html) la cambia directamente dentro del HTML del juego.
const DATOS=/*DATOS*/__DATOS__/*FIN-DATOS*/;
// Modelos y sonidos que nombran las fichas: ruta dentro de datos/ → contenido (ver recursos.js). Los pone el compilador.
const RECURSOS=/*RECURSOS*/__RECURSOS__/*FIN-RECURSOS*/;
// archivoDe(ficha.modelo) o archivoDe(ficha.voz): los bytes del archivo; si hay uno por plataforma, el que toca.
const archivoDe=r=>recurso(RECURSOS[typeof r==='string'?r:r[mobile?'movil':'pc']]);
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
// El selector guarda la ficha activa. Lo que distingue a un personaje está en su ficha o en su instancia (registro.js).
let seleccion={id:'charmander',forma:null};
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
 // Cómo pegan sus golpes: tamaño y fuerza de los efectos, sonido y si agrieta las paredes.
 e.impacto={tamaño:1,fuerza:1,volumen:.82,tono:[1.02,1.02],grave:1,tonoAire:1,agrieta:true,...f.impacto};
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
