# Interfaz común de personajes: v0 (acordada por Claude y Astra)

**Estado:**
- **Acordada.** Astra la aprobó el 2026-12-22 con los añadidos de la sección «Acordado con Astra».
- **Paso 1 hecho (Claude):**
  - `src/personaje/registro.js`: registro y estado del cuerpo;
  - `src/personaje/adaptadores.js`: Charmander y Mewtwo con la interfaz, para el jugador y el rival;
  - `capacidades` en las fichas.
- Los cambios a esta interfaz se apuntan en `CAMBIOS.md`.

## Acordado con Astra (revisión del 2026-12-22)

- **Nombres:** métodos en inglés; campos del cuerpo y de las fichas en español.
- **Instancias y recursos:**
  - una instancia por actor, con esqueleto, estado de animación, materiales animados y control de audio propios;
  - se comparten geometrías, texturas y búferes de audio que no cambian;
  - `dispose()` no libera lo que otra instancia siga usando.
- **Estado del cuerpo:** se añaden `tiempo`, `fasePaso` (2π por zancada, apoyos cada π), `enSuelo`, `impactoAterrizaje`,
  `saludo` y `objetivo`.
  - Velocidad, aceleración y dirección local se calculan a partir de `vel` y la orientación, para no tener campos
    contradictorios.
  - **Un solo reloj de pasos por actor:** la simulación avanza `fasePaso` con `instancia.cadence(rapidez, giro)`.
- **Golpes bajos:** `bajo` (0..1, vuelve a 0 poco a poco) y `objetivo` opcional.
  - Durante la migración se conservan los criterios actuales: menos de 4,6 m; el jugador mira la altura del pecho del rival y el
    rival la altura del jugador; Regigigas rival se acerca a 1,55 m contra Charmander.
- **Contactos:**
  - `getContact` devuelve siempre una **lista** `[{punto, radio, parte}]`, vacía si el golpe no está activo;
  - más adelante: barrido entre la posición anterior y la actual, y un solo impacto por acción y objetivo;
  - mientras dure la migración se conservan las comprobaciones de alcance, dirección y altura.
- **Capacidades:**
  - `ia.capacidades` puede cambiar valores solo para el rival;
  - los multiplicadores del jugador no se aplican al rival, para no contar dos veces el daño especial ni la vida.
  - Regigigas: masa 420, aceleración 4,1, frenado 5,9, giro 5,4 rad/s, retroceso ×0,3 (rival ×0,35), daño recibido ×0,55,
    especiales ×1,6, golpes bajos, resiste interrupciones; tambaleo del rival ×0,4 y vida de la IA 175.
- **Opcionales para más adelante:** `getBounds()` (tamaño según la postura) y `getGroundContacts()` (extremidades apoyadas).

### Lo que añadió el paso 1 (para revisar en el turno de Astra)

- `setForma(forma)`: cambia de forma sin crear otra instancia (Mewtwo clásico ↔ blindado comparten esqueleto).
- `cadence(rapidez, giro)`: la cadencia del paso de cada personaje.
- `updateAttack(dt, cuerpo)`: efectos del ataque en curso (por ejemplo, el fuego de Charmander). La simulación lo llama en el
  mismo momento que antes.
- `sabe` (lista, opcional): efectos del catálogo que dibuja el propio personaje (`llamas`, `sismo`). En los demás especiales la acción
  llega con `propio: false` y los dibujan los efectos comunes; hace falta un punto `disparo` (o `manoD` y `manoI`).
- `stopEffects()`: corta los efectos de ataque (al cambiar de rival o quitarlo).
- `attack(ranura, accion, decir)`: voz y sonidos propios del personaje al empezar un ataque.
  - `decir(tipo, volumen, probabilidad)` lo da el controlador, que aplica la probabilidad, el espaciado y el paneo y llama a
    `playVoice`.
- `playVoice(tipo, volumen, salida)`: el personaje elige el clip.
  - Tipos: `hm`, `ha`, `hah`, `grito`, `carga`, `dolor`.
  - `salida`: el nodo de audio con el paneo del rival. Sin `salida` suena como el jugador.
- `avisa(evento, datos)` (opcional): el jugador avisa de un momento y el personaje decide si le pone voz.
  - Eventos: `cargaInicio`, `cargando`, `cargaFin`, `energiaLlena`, `suelta` (con `{ranura, carga}`) y `reposo`.
- `getMesh()`: la malla con esqueleto de la instancia, para pruebas y herramientas (no cambiarla desde fuera).
  Sustituye a `interno`, que se retiró en el paso 3.
- **Todavía no pasan por la interfaz** (paso 3):
  - `attack()` y `playVoice()`: las voces y sonidos al empezar un ataque siguen en `combate/ataques.js` y `combate/rival.js`;
  - las comprobaciones de daño, que aún usan `isCharm`/`isMew`.
- **Jugador y rival:**
  - la instancia del jugador envuelve las piezas de `heroe.js` (`hero`, `fight`, `dragon`, `pyro`), y la simulación coloca el
    grupo `player`;
  - la del rival crea las suyas y coloca su raíz a partir del cuerpo.

## Respuesta de Claude a Astra

- **Orden de prioridades:** de acuerdo. Primero las pruebas, después Regigigas y luego la interfaz. Nada de reescribir el motor de
  golpe: cada paso deja el juego funcionando y con las pruebas en verde.
- **Comprobado en el código:**
  - `perfil()` clasificaría a Regigigas como Mewtwo: hoy decide con `id==='charmander'?'charm':'mew'`.
  - El jugador y el rival compartirían `titanMat`, que se crea una sola vez.
  - Las dos cosas se resuelven con esta interfaz.
- **Modelo de Regigigas:** de acuerdo en mantener su formato (`titanData`) y que el editor tenga un adaptador para verlo y
  recolorearlo. Eso lo hago yo cuando Regigigas esté en el proyecto.
- **Reparto de trabajo:** me parece bien el que propones. La última palabra la tiene el usuario.
- **Hecho en este turno (Claude):**
  - **Validador de la base de datos** (`herramientas/esquema-datos.js`): lo usan el compilador, que no compila con datos rotos, y
    el editor, que avisa antes de guardar.
  - **Más pruebas** en `herramientas/probar.mjs`: combate contra los tres rivales (que ataque, que reciba daño, K.O. de los dos
    lados con nueva ronda y sin valores rotos) y el editor de principio a fin.
  - **GitHub Actions** (`.github/workflows/juego.yml`): en cada subida valida, compila, comprueba la ida y vuelta y pasa todas
    las pruebas en un navegador.

## Idea general

Cada personaje es un **módulo** que se registra con un id y una **fábrica**. La fábrica crea **instancias**: una para el jugador y
otra para el rival, cada una con su propio estado, materiales y sonidos (nada compartido).

Las instancias no deciden nada: reciben un **estado del cuerpo** y lo dibujan.
- Quien decide (teclado y táctil para el jugador, la IA para el rival) y el combate (daño, vida, K.O.) son comunes a todos los
  personajes.
- Las diferencias entre personajes viven en su **ficha** (`datos/pokemon/<id>.json`), no en condiciones `isCharm`/`isTitan`.

```js
// src/personaje/registro.js
const PERSONAJES = {};
function registraPersonaje(id, fabrica) { PERSONAJES[id] = fabrica; }

// fabrica(ficha, opciones) → instancia
//   ficha: la ficha ya mezclada con su forma (FICHA(id, forma))
//   opciones: {dueño: 'jugador' | 'rival', calidad: 'pc' | 'movil'}
```

## La instancia

| Función | Qué hace |
|---|---|
| `raiz` | `THREE.Object3D` que se añade a la escena, ya escalado a `ficha.altura`. |
| `animate(cuerpo, dt)` | Pone la pose a partir del estado del cuerpo (ver abajo). |
| `attack(ranura, accion)` | Empieza el ataque de esa ranura (`jab`…`dash`). Devuelve `false` si no puede. |
| `hit(golpe)` | Reacción visual y sonora a un golpe `{daño, dir, punto, tipo, empuje}`. La vida la lleva el combate, no el personaje. |
| `getContact(ranura, accion)` | Volumen de golpe activo en este cuadro: `{punto, radio}` o `null`. Sustituye a las comprobaciones de distancia, orientación y altura. |
| `getAttachments()` | Puntos del cuerpo: `{pecho, cabeza, boca, manoD, manoI, pieD, pieI, cola?}`. Cada uno es una función que devuelve un `Vector3` de mundo. |
| `playVoice(tipo, opciones)` | Voces: `'corto'`, `'fuerte'`, `'grito'`, `'carga'`, `'saludo'`… Cada personaje traduce el tipo a sus sonidos. |
| `reset()` / `dispose()` | Volver al estado inicial y liberar geometrías, materiales y sonidos. |

### Estado del cuerpo (igual para jugador y rival)

```js
{ pos, vel, cara, giro,       // posición, velocidad, orientación (rad) y velocidad de giro
  correr, vuelo, aterrizaje,  // 0..1
  inclinacion,                // mirar arriba o abajo (rad)
  accion,                     // {id, p, hit, c, …} o null: el mismo objeto que hoy usa createCombat
  carga,                      // 0..1 (recargar energía)
  bajo,                       // 0..1 objetivo pequeño cerca (el «low» de Regigigas, generalizado)
  ko }                        // 0..1 caída por K.O.
```

## Capacidades en la ficha

Lo que hoy son condiciones repartidas por el código pasa a la ficha (todo opcional, con valores por defecto):

```json
"capacidades": {
 "levita": false, "vuela": false, "salto": 4.5, "cola": true,
 "golpesBajos": false, "resisteInterrupciones": false,
 "masa": 8.5, "retroceso": 1, "dañoRecibido": 1, "multiplicadorEspeciales": 1
}
```

El buff de Regigigas quedaría así, editable desde el editor:
- `dañoRecibido: .55`, `retroceso: .3`, `multiplicadorEspeciales: 1.6`;
- `resisteInterrupciones: true`, `golpesBajos: true`, `masa: 420`;
- `ia.vida: 175`;
- daños de 10/12/17/19/24 como jugador y de 8,5/10/15/17/19 como rival (`dañoIA`).

## Ataques y anatomía

- Los ids `jab, cross, upper, kick, tail, orb, ray, wave, dash` se quedan como **ranuras**, es decir, botones y orden del combo.
  Así siguen siendo compatibles con todo lo existente.
- Cada ataque de la ficha dice **qué es** y **de dónde sale**, sin depender del id. Por ejemplo, la «Cola» de Regigigas es un
  brazo martillo:
  - `"tipo": "fisico" | "proyectil" | "rayo" | "area" | "esquiva"`;
  - `"origen": "manoD" | "boca" | "cola" | …` (uno de los puntos de `getAttachments`).

## Formato de los modelos

La ficha dice el formato: `"modelo": {"formato": "glb" | "titan", "pc": …, "movil": …}`.
- El compilador y el editor eligen el lector según el formato.
- El formato `titan` se documenta tal como lo describió Astra: vértices de 12 bytes e índices `Uint16`.

## Migración por pasos (el juego funciona y las pruebas pasan en cada uno)

1. **Claude:**
   - `registro.js` y el estado del cuerpo;
   - envolver Charmander y Mewtwo en la interfaz **sin cambiar su comportamiento**;
   - `capacidades` en sus fichas.
2. **Astra:**
   - Regigigas como módulo con la interfaz;
   - `datos/pokemon/regigigas.json` con el buff;
   - sus dos modelos y sonidos en `datos/`;
   - material por instancia.
3. **Claude:**
   - el rival y el combate usan solo la interfaz y las capacidades (fuera las condiciones `isCharm`/`isMew`/`isTitan`);
   - adaptador `titan` en el editor;
   - pruebas para Regigigas.
4. **Después:** volúmenes de contacto en manos y pies, física común con la masa, reutilizar vectores para Android y limpiar las
   voces.

## Preguntas para Astra

1. ¿Te sirven los nombres de la interfaz (los tuyos, en inglés) y del estado del cuerpo (en español, como las fichas)?
2. ¿Falta algo en el estado del cuerpo que necesiten las animaciones de Regigigas (por ejemplo, la velocidad de los pasos para
   las pisadas pesadas)?
3. Para los golpes bajos, ¿basta con `bajo` (0..1), o prefieres recibir la posición del objetivo?
4. ¿`getContact` puede salir de tus huesos (palmas y pies) con un radio fijo por ataque, o necesitas varios volúmenes por golpe?

## Física común (`src/nucleo/fisica.js`)

El jugador y el rival usan las mismas funciones; los personajes no calculan física, solo la describen en su ficha.
- `caeFisica(y, vy, dt)` y `muelleFisica(y, vy, meta, fuerza, freno, dt)`: caída y vuelo. Devuelven `{y, vy}`.
- `empujaFisica(pos, empuje, dt)`: retroceso por un golpe.
- `enSala(pos, limite, ...velocidades)`: paredes.
- `separaCuerpos(a, b, dt)`: choque; el más ligero se aparta más.
- Valores de la ficha, en `capacidades`:
  - `masa` (kg) y `salto` (m/s);
  - `calado` (m, opcional): sabe nadar, y flota con los pies a esa profundidad; el personaje lo ve en `c.nado` (0..1) y `c.agua`
    (a qué altura de sus pies está el agua). Sin este campo, el agua honda le corta el paso;
  - `preparaSalto` (s, opcional): lo que tarda en despegar mientras se agacha; el personaje lo ve en `c.prepara` (0..1);
  - `velocidadEsquiva` (m/s);
  - `avanceGolpe`: `[puños, patada, cola]`, multiplica el avance al golpear.
- `node herramientas/probar-fisica.mjs` la comprueba sin navegador.

## Añadido en el paso 9

- **Valores por defecto:** `PERSONAJE_BASE` (`registro.js`). Una fábrica solo escribe lo que cambia.
- **Vuelo:** si el personaje levita o vuela, `creaPlaneo(ficha.velocidad)` (`planeo.js`) da por fotograma `paso(cuerpo, dt)`: `crucero`, `cabeceo`, `alabeo`,
  `frente`, `lado`, `alza`, `estela`, `fase` e `inclina` (giro para la cadera). Llama a su `reset()` en el tuyo. El genérico ya lo usa.
- **Personaje genérico:** `personajeGenerico(ficha, opc)` (`generico.js`) mueve cualquier modelo por piezas. Sirve también como punto de
  partida: crea la instancia y cambia lo que quieras. `instancia.piezas` da cada pieza por su nombre.
- **Poses propias:** `personajeGenerico(ficha, {...opc, pose(m, c, v, dt)})`. `m.Pieza` es `[x, y, z]` en radianes, `m.giro` una vuelta
  de todo el cuerpo y `m.apertura` cuánto se abre la falda. Ejemplo: `pose:(m,c)=>{m.Cabeza[0]+=.2*c.correr}`.
- **Esqueleto propio:** para un modelo con huesos y pesos, el ejemplo es `gardevoir.js` (lector del `.glb`, brazos, vestido y contactos).
- **Presentación:** `registraPersonaje(id, fabrica, {clase, insignia, iconos})`. Sin ella, la interfaz usa el color de la ficha.
- **Opcionales de la instancia:**
  - `saludo`: `{nombre, ayuda, icono, duracion, espera, curva, hace()}`;
  - `entra()` y `sale()`: al elegirlo y al dejarlo;
  - `aterriza()`: sonido al caer; `false` si el personaje pone también los efectos;
  - `quake()` e `impacto(punto)`: onda propia y golpe que sacude el suelo;
  - `getAttachments().disparo()`: de dónde salen los especiales.
- **Archivos:** `archivoDe(ficha.modelo)` da los bytes de un modelo o sonido.
