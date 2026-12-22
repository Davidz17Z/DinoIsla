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
// Ficha del personaje que lleva el jugador (isCharm y classic viven en estado.js; solo se usa una vez arrancado).
let isTitan=false;
const idJugador=()=>isTitan?'regigigas':isCharm?'charmander':'mewtwo';
const fichaJugador=()=>FICHA(idJugador(),isCharm||isTitan?null:classic?'clasico':'blindado');
const ATQ=(id,f=fichaJugador())=>f.ataques?.[id]||{};
const colorDatos=c=>parseInt(String(c).replace('#',''),16);
