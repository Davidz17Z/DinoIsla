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
// Especiales elegidos dentro del juego (ui/ataques.js), por Pokémon y aparte para ti y para el rival. Se guardan en el dispositivo:
// {jugador:{charmander:{orb:['rapidez','ascuas']}}} = usa Rapidez en lugar de Ascuas. Si la ficha cambia de ataque (editor), manda la ficha.
const RANURA_CLASE={orb:'proyectil',ray:'rayo',wave:'area'};
function leeElegidos(){
 try{const e=JSON.parse(localStorage.getItem('mewtwoAtaques'));if(e&&typeof e==='object')return {jugador:{...e.jugador},rival:{...e.rival}}}catch{}
 return {jugador:{},rival:{}}
}
let elegidos=leeElegidos();
const fichasElegidas={jugador:{},rival:{}};
function fichaCon(id,forma,quien){
 const base=FICHA(id,forma),mias=elegidos[quien][id];if(!mias||!DATOS.ataques)return base;
 const k=id+'/'+(forma||''),hecha=fichasElegidas[quien][k];if(hecha)return hecha;
 const ataques={...base.ataques};
 for(const r in RANURA_CLASE){
  const [nuevo,antes]=Array.isArray(mias[r])?mias[r]:[],c=Object.hasOwn(DATOS.ataques,nuevo)?DATOS.ataques[nuevo]:null,suyo=base.ataques[r];
  if(!c||c.clase!==RANURA_CLASE[r]||antes!==(suyo.catalogo||''))continue;
  ataques[r]={...c,catalogo:nuevo,elegido:nuevo};
  for(const x of ['duracion','origen'])if(suyo[x]!==undefined)ataques[r][x]=suyo[x]   // la animación sigue siendo la del Pokémon
 }
 return fichasElegidas[quien][k]={...base,ataques}
}
function eligeAtaques(quien,id,cambios){
 const mias={...elegidos[quien][id]},base=FICHA(id,Object.keys(DATOS.pokemon[id].formas||{})[0]).ataques;
 for(const [r,k] of Object.entries(cambios)){const suyo=base[r].catalogo||'';if(k&&k!==suyo)mias[r]=[k,suyo];else delete mias[r]}
 if(Object.keys(mias).length)elegidos[quien][id]=mias;else delete elegidos[quien][id];
 fichasElegidas[quien]={};
 try{localStorage.setItem('mewtwoAtaques',JSON.stringify(elegidos))}catch{}
}
// El selector guarda la ficha activa. Lo que distingue a un personaje está en su ficha o en su instancia (registro.js).
let seleccion={id:'charmander',forma:null};
const idJugador=()=>seleccion.id;
const fichaJugador=()=>fichaCon(seleccion.id,seleccion.forma,'jugador');
const ATQ=(id,f=fichaJugador())=>f.ataques?.[id]||{};
const colorDatos=c=>parseInt(String(c).replace('#',''),16);
// Colores de un especial del catálogo a partir de uno solo (aspecto.color). Lo que el aspecto indique aparte manda.
const mezclaColor=(c,hacia,k)=>[16,8,0].reduce((r,s)=>r|Math.round((c>>s&255)+(hacia-(c>>s&255))*k)<<s,0);
const PALETA={
 esfera:(c,claro,muyClaro)=>({solar:false,luminosa:true,interior:muyClaro,exterior:c,carga:claro,estela:c,impacto:c,halo:c,salida:muyClaro,destello:claro}),
 rayo:(c,claro,muyClaro)=>({nucleo:claro,centro:c,halo:c,anillo:c,impacto:c,particulas:c,carga:claro,hilo:c}),
 onda:(c,claro,muyClaro)=>({centro:c,borde:c,impacto:c,destello:claro})
};
// Dibujos especiales de un ataque (aspecto.estilo) y su sonido al lanzarlo; los hace magiaHada, en particulas.js.
const ESTILOS={esfera:{lunar:'lunaSale'},rayo:{mental:'psiSale'},onda:{hada:'brilloAbre'}};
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
  const {color,sonido,estilo,...suyo}=convierte(a.aspecto),t=a.tamaño??1,q=e[clave]={...e[clave]};
  if(color!==undefined)Object.assign(q,PALETA[clave](color,mezclaColor(color,255,.45),mezclaColor(color,255,.8)));
  Object.assign(q,suyo);if(sonido)e.sonidos[ranura]=sonido;
  if(ESTILOS[clave][estilo]){q[estilo]=true;if(!sonido)e.sonidos[ranura]=ESTILOS[clave][estilo]}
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
