// El lugar donde se juega. Aquí están los valores de la sala cerrada; una zona abierta (aventura/bosque.js) los cambia.
// En una zona abierta la altura del suelo bajo el jugador es siempre 0 y es el mundo el que sube y baja:
// así las animaciones, los saltos y los efectos funcionan igual en cualquier terreno.
const mundo={
 abierto:false,
 limita:enSala,           // (posición, límite, ...velocidades): no deja salir ni atravesar cosas
 vuelo:null,              // (dt, volando) → altura a la que tiende quien vuela; sin ella, 2,05 m
 alivia:null,             // (1 menos detalle, −1 más) → true si cambió algo; lo pide bucle.js cuando el equipo no llega
 paso:null,               // (dt): después de mover al jugador
 pisada:null,             // (fuerza, pie) → true si el lugar pone su propio sonido de pasos
 caida:null,              // (m/s): al tocar el suelo
 sueloEn:null,            // (x, z) → altura del suelo en ese punto (m, 0 bajo el jugador) o null: para que cada pata pise donde toca
 sacude:null,             // (): se está sacudiendo el agua
 aturdido:0,              // el jugador encaja un golpe (0 a 1)
 nado:0,agua:0,           // cuánto está nadando (0 a 1) y a qué altura de los pies le llega el agua (m)
 ritmo:1,                 // multiplica la velocidad al moverse
 agarre:{acelera:1,frena:1,gira:1},   // cuánto responde el cuerpo: menos de 1, más inercia (en el aire, volando deprisa…)
 cuesta:{x:0,z:0},        // inclinación del cuerpo en las pendientes
 encuadre:v=>v,           // cambia el encuadre de la cámara
 bajoCamara:()=>.115,     // altura mínima de la cámara
 fov:0,                   // grados que se suman al campo de visión
 sol:[-3.6,7.4,3.8],      // posición de la luz principal respecto al jugador
 centro:'Centro de la sala',
 inicio:[0,0],            // dónde se empieza y se vuelve con C
 mira:null,               // hacia dónde se gira el jugador si está quieto (rad): al hablar con alguien
 plano:null,              // (dt, punto): mueve la cámara y el punto al que mira, para una conversación
 simula:null,             // (dt): sustituye a la simulación normal mientras hay otra cosa en marcha (aventura/combate)
 boton:null,              // (evento del ratón) → true si ya lo ha usado una pelea
 tecla:null,              // (evento) → true si ya la ha usado una conversación
 alto:null,               // (): cuánto se ha movido el mundo hacia abajo (m), para dejar quietas las sombras
 pelea:false,             // hay una pelea en el mundo abierto (aventura/duelo.js)
 cine:false,              // hay una escena en marcha: los mandos y el marcador esperan
 dibuja:null,             // (): dibuja otra cosa en lugar de este lugar (el espacio, el cielo…)
 alCambiar:null           // (ficha): al elegir otro personaje
};
