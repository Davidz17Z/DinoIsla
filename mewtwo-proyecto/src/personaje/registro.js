// Registro de personajes (interfaz común v0, acordada entre Claude y Astra: ver INTERFAZ-PERSONAJES.md).
// Cada personaje se registra con su id de ficha y una fábrica: fabrica(ficha, opciones) → instancia.
// Una instancia por actor (jugador o rival), con su propio esqueleto, estado de animación y materiales con parámetros
// animados; se pueden compartir geometrías, texturas y búferes de audio que no cambian.
const PERSONAJES={};
function registraPersonaje(id,fabrica){PERSONAJES[id]=fabrica}
function creaPersonaje(id,forma,opciones={}){
 const fabrica=PERSONAJES[id];if(!fabrica)throw Error('Personaje sin registrar: '+id);
 return fabrica(FICHA(id,forma),{forma,...opciones})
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
// Solo las fichas con fábrica 3D registrada son jugables. Las dos listas usan las mismas formas.
function opcionesPersonajes(){
 return Object.keys(PERSONAJES).filter(id=>DATOS.pokemon[id]).sort((a,b)=>(a==='charmander'?-1:b==='charmander'?1:a.localeCompare(b))).flatMap(id=>{
  const formas=DATOS.pokemon[id].formas;
  return (formas?Object.keys(formas):[null]).map(forma=>{
   const ficha=FICHA(id,forma);
   return {id,forma,clave:forma&&id==='mewtwo'?forma:forma?id+'/'+forma:id,nombre:ficha.nombreForma||ficha.nombre}
  })
 })
}
