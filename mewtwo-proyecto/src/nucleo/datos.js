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
// Un especial de la ficha nombra un ataque del catálogo (datos/ataques.json): {"catalogo":"bola-sombra"}. Lo que la ficha escriba
// además ahí (daño, origen, nombre…) vale solo para ese Pokémon. Sin «catalogo», el ataque está entero en la ficha.
function conCatalogo(f){
 if(!DATOS.ataques||!f?.ataques)return f;
 const at={...f.ataques};
 for(const k in at){const c=DATOS.ataques[at[k].catalogo];if(c)at[k]=mezclaDatos(c,at[k])}
 return {...f,ataques:at}
}
const fichas={};
function FICHA(id,forma){
 const k=id+'/'+(forma||''),p=DATOS.pokemon[id];
 return fichas[k]||(fichas[k]=conCatalogo(mezclaDatos(p,forma&&p.formas?.[forma]||{})))
}
// El selector guarda la ficha activa. Lo que distingue a un personaje está en su ficha o en su instancia (registro.js).
let seleccion={id:'charmander',forma:null};
const idJugador=()=>seleccion.id;
const fichaJugador=()=>FICHA(seleccion.id,seleccion.forma);
const ATQ=(id,f=fichaJugador())=>f.ataques?.[id]||{};
const colorDatos=c=>parseInt(String(c).replace('#',''),16);
// Colores de un especial del catálogo a partir de uno solo (aspecto.color). Lo que el aspecto indique aparte manda.
const mezclaColor=(c,hacia,k)=>[16,8,0].reduce((r,s)=>r|Math.round((c>>s&255)+(hacia-(c>>s&255))*k)<<s,0);
const PALETA={
 esfera:(c,claro,muyClaro)=>({solar:false,luminosa:true,interior:muyClaro,exterior:c,carga:claro,estela:c,impacto:c,halo:c,salida:muyClaro,destello:claro}),
 rayo:(c,claro,muyClaro)=>({nucleo:muyClaro,centro:claro,halo:c,anillo:claro,impacto:claro,particulas:claro,carga:muyClaro,hilo:c}),
 onda:(c,claro,muyClaro)=>({centro:claro,borde:c,impacto:claro,destello:muyClaro})
};
const cacheEfectos=new WeakMap();
function efectosDe(f){
 if(cacheEfectos.has(f))return cacheEfectos.get(f);
 // Convertir colores solo al seleccionar la ficha. No procesar cadenas en cada fotograma.
 const convierte=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,typeof v==='string'&&v[0]==='#'?colorDatos(v):typeof v==='object'?convierte(v):v]));
 const e=convierte(f.efectos);
 // Los especiales del catálogo traen sus colores y su sonido; la ficha pone el tamaño (esfera.base, rayo.ancho…).
 e.sonidos={carga:'charge',orb:'launch',ray:'ray',wave:'wave',...e.sonidos};
 for(const [ranura,clave] of [['orb','esfera'],['ray','rayo'],['wave','onda']]){
  const a=f.ataques?.[ranura];if(!a?.aspecto)continue;
  const {color,sonido,...suyo}=convierte(a.aspecto),t=a.tamaño??1,q=e[clave]={...e[clave]};
  if(color!==undefined)Object.assign(q,PALETA[clave](color,mezclaColor(color,255,.45),mezclaColor(color,255,.8)));
  Object.assign(q,suyo);if(sonido)e.sonidos[ranura]=sonido;
  for(const k of ['base','extra','ancho'])if(q[k]!==undefined)q[k]*=t
 }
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
 [nucleo,centro,halo].forEach((col,i)=>grupo.children[i].material.color.setHex(col));
 const hilos=grupo.children[3]?.material.uniforms;   // hilos de energía (energia.js); el rayo del rival no los lleva
 if(!hilos)return;
 if(e.rayo.hilo===undefined){hilos.tonoA.value.setRGB(.17,.31,1);hilos.tonoB.value.setRGB(.95,.34,1)}
 else{hilos.tonoA.value.setHex(e.rayo.hilo);hilos.tonoB.value.setHex(centro)}
}
