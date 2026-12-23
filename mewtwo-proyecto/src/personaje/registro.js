// Registro de personajes (interfaz común v0, acordada entre Claude y Astra: ver INTERFAZ-PERSONAJES.md).
// Cada personaje se registra con su id de ficha y una fábrica: fabrica(ficha, opciones) → instancia.
// Una instancia por actor (jugador o rival), con su propio esqueleto, estado de animación y materiales con parámetros
// animados; se pueden compartir geometrías, texturas y búferes de audio que no cambian.
// Un Pokémon sin fábrica propia usa el personaje genérico (generico.js) si su modelo es del formato «piezas».
// presentacion (opcional): {clase: clase CSS de la interfaz, insignia: SVG del nombre, iconos: dibujos de los botones por ranura}.
const PERSONAJES={},PRESENTACION={};
function registraPersonaje(id,fabrica,presentacion={}){PERSONAJES[id]=fabrica;PRESENTACION[id]=presentacion}
const fabricaDe=id=>PERSONAJES[id]||(DATOS.pokemon[id].modelo?.formato==='piezas'?personajeGenerico:null);
// Un especial del catálogo con «efecto» (llamas, sismo) lo dibuja el propio personaje si lo tiene en «sabe»; si no, se usan los
// efectos comunes (esfera, rayo y onda con los colores del ataque). Los que están enteros en la ficha siguen siendo del personaje.
const efectoPropio=(actor,ataque)=>!ataque.catalogo||actor.sabe.includes(ataque.efecto);
// Lo que hace un personaje si su módulo no dice otra cosa.
// Opcionales, sin versión por defecto: quake() (onda propia al soltar «wave»), impacto(punto) (golpe que sacude el suelo),
// hit(golpe), escala() y ajusta() (al elegirlo), y saludo: {nombre, ayuda, icono (SVG), duracion, espera, curva, hace()}.
const PERSONAJE_BASE={
 forma:null,efectosPropios:false,sabe:[],setForma(){},animate(){},
 attack(){},playVoice(){},avisa(){},vozNivel:()=>0,
 updateAttack(){},stopEffects(){},getContact:()=>[],
 entra(){},sale(){},                     // al elegirlo y al dejarlo
 // sonido al caer; si devuelve false, el personaje pone también los efectos (los hace en animate con impactoAterrizaje)
 aterriza(){if(!mundo.abierto)play(efectosJugador().sonidos.caida,.9)},
 reset(){},dispose(){}
};
function creaPersonaje(id,forma,opciones={}){
 const fabrica=fabricaDe(id);if(!fabrica)throw Error('Personaje sin registrar: '+id);
 const yo=Object.setPrototypeOf(fabrica(FICHA(id,forma),{id,forma,...opciones}),PERSONAJE_BASE);if(yo.raiz)yo.raiz.userData.quien=id;return yo
}
// Estado del cuerpo: lo que recibe animate(cuerpo, dt). Es el mismo para el jugador y para el rival; lo rellena quien
// controla al actor (teclado/táctil o IA) y la simulación. Un solo reloj de pasos por actor: la simulación avanza
// fasePaso con la cadencia que da el personaje (instancia.cadence) y usa esa misma fase para pisadas y polvo.
function cuerpoNuevo(){
 return {
  tiempo:0,               // tiempo de simulación (s); se detiene en pausa
  pos:vec(),vel:vec(),    // posición y velocidad (mundo)
  adelante:vec(0,0,1),    // dirección hacia la que mira, en horizontal
  cara:0,                 // orientación (rad)
  giro:0,                 // velocidad de giro (rad/s)
  viraje:0,               // inclinación por el giro (-1..1)
  rapidez:0,              // velocidad horizontal (m/s)
  correr:0,vuelo:0,       // 0..1
  aterrizaje:0,           // 0..1: transición de la pose al aterrizar
  impactoAterrizaje:0,    // fuerza del último aterrizaje (velocidad de caída), para pisadas y polvo
  enSuelo:true,
  nado:0,agua:0,          // cuánto está nadando (0..1) y a qué altura de los pies tiene el agua (m)
  prepara:0,              // 0..1 mientras coge impulso para saltar, aún en el suelo (0 si no; ver «preparaSalto» en las fichas)
  velocidadVertical:0,
  fasePaso:0,cadencia:0,  // fase continua de la marcha (2π por zancada) y su velocidad
  inclinacion:0,          // mirar arriba o abajo (rad)
  accion:null,            // ataque en curso: {id, i, p, hit, c, …}
  carga:0,                // 0..1 recargar energía
  saludo:0,               // 0..1 intensidad del saludo
  bajo:0,objetivo:null,   // objetivo pequeño cerca (0..1) y punto de impacto deseado (mundo) o null
  aturdido:0,             // 0..1 reacción a un golpe recibido
  vozNivel:0,             // volumen de la voz que suena (para mover la boca)
  ko:0                    // 0..1 caída por K.O.
 }
}
// Todas las fichas que el juego sabe dibujar son jugables y rivales, por el «orden» de la ficha y después por nombre.
function opcionesPersonajes(){
 return Object.keys(DATOS.pokemon).filter(fabricaDe).sort((a,b)=>(DATOS.pokemon[a].orden??1e3)-(DATOS.pokemon[b].orden??1e3)||a.localeCompare(b)).flatMap(id=>{
  const formas=DATOS.pokemon[id].formas;
  return (formas?Object.keys(formas):[null]).map(forma=>{
   const ficha=FICHA(id,forma);
   return {id,forma,clave:forma&&id==='mewtwo'?forma:forma?id+'/'+forma:id,nombre:ficha.nombreForma||ficha.nombre}
  })
 })
}
