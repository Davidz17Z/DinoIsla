# Cómo escribir el guion

El juego lee `guion.txt`. Es texto normal: se escribe en el Bloc de notas o en el móvil. Las líneas que empiezan por `#` son notas y el juego no las lee.

Lo principal son tres cosas: **PERSONAJE**, **OBJETO** y **ESCENA** (siempre en mayúsculas). Más abajo están **ZONA** y **ENIGMA**.

## Una conversación

```
ESCENA saludo
Charmander: Hola, {prota}.
PROTA: Hola.
(Se hace el silencio.)
```

- `Nombre: texto` es alguien hablando.
- `PROTA:` es el protagonista. `{prota}` escribe su nombre.
- Al empezar no tiene nombre: cuando habla sale `???`, y «Hola, {prota}.» se lee «Hola.»
- Entre paréntesis habla el narrador.

## Dar a elegir

```
- Sí, voy contigo. -> aceptar
- No. -> fin
```

Lo que va después de `->` es la escena que sigue. `fin` termina. Caben hasta 6 respuestas, y van siempre al final de la escena.

## Recordar cosas

```
[recuerda conoce-a-charmander]
[olvida conoce-a-charmander]
[si conoce-a-charmander -> otra-vez]
[si no conoce-a-charmander -> primera-vez]
[ir a otra-escena]
[fin]
```

Lo que se recuerda se guarda con la partida. También sirve para respuestas que solo salen a veces:

```
- ¿Y la llave? [si tiene-llave] -> llave
```

Si hace falta algo más que sí o no: `[recuerda camino = norte]` y después `[si camino = norte -> escena]`.

También se puede contar. Va bien para llevar la confianza de alguien según lo que se le contesta:

```
[suma confianza]
[suma confianza 2]
[suma confianza -1]
[si confianza >= 3 -> se-fia]
[si confianza < 2 -> no-se-fia]
```

## Decirle al jugador qué toca hacer

```
[meta Busca el puente roto]
[meta Busca el puente roto en 40, -12]
[meta Habla con Fulano -> Fulano]
[sin meta]
```

La meta sale un momento arriba a la izquierda, y se puede volver a leer en el Diario. Si se le pone un sitio, o alguien con `->`, sale con una estrella en el rumbo y en el mapa, y la guía (motas de luz por el suelo) lleva hasta allí. Es opcional. Escríbela sin contar lo que el jugador aún no sabe.

## Que alguien te acompañe

```
[acompaña Fulano]
[se queda Fulano]
```

Fulano es un PERSONAJE. Va por donde pisa el jugador y, si este nada, vuela o se aleja mucho, aparece a su lado. Se guarda con la partida. Solo acompaña uno a la vez.

## Que se diga algo al pasar por un sitio

```
ZONA puente-cerca
  sitio: 40, -12
  radio: 6
  aparece: si puente-roto
  comenta: puente-cerca

ESCENA puente-cerca
Fulano: Aquí falta algo.
```

Se oye una sola vez y sin parar el juego. En esa escena no valen las respuestas.

## Un salvaje que te corta el paso

```
PERSONAJE guardian
  nombre: Fulano
  pokemon: charmander
  sitio: 40, -12
  salvaje: 5 m si puente-roto
  habla: guardian

ESCENA guardian
[si salvaje-guardian = gana -> guardian-tranquilo]
(Te corta el paso.)
- Pelear. -> guardian-pelea
- Apartarse. -> fin

ESCENA guardian-pelea
[pelea Fulano nivel 3 -> guardian-gana, guardian-pierde]
```

`salvaje: 5 m` son los metros a los que te ve (de 2 a 15). Se acerca y empieza su escena de `habla` él solo. El `si …` es opcional: hasta que se cumpla, es uno más y solo habla si le hablan.

`[pelea …]` cierra la conversación y empieza la pelea ahí mismo. Después sigue por la primera escena si gana el protagonista, o por la segunda si pierde. Da experiencia. El resultado queda en la nota `salvaje-` más el id del personaje: `gana` o `pierde`. A quien ya has vencido no vuelve a cortarte el paso, pero se puede pelear otra vez hablando con él. Si en `[pelea …]` no se pone el nivel, es 3.

## Un puzle de luces

```
ENIGMA luces-del-puente
  dura: 40
  habla: luces-encendidas

OBJETO sello-1
  nombre: Estrella
  aspecto: sello
  sitio: 41, -10
  enigma: luces-del-puente
  responde: mano

OBJETO sello-2
  nombre: Estrella
  aspecto: sello
  sitio: 44, -10
  alza: 2.5
  enigma: luces-del-puente
  responde: piedra

OBJETO piedras
  nombre: Piedras
  aspecto: monton
  sitio: 40, -8
```

Hay que tener todos los sellos encendidos a la vez. `responde: mano` se toca; `responde: piedra` se enciende de una pedrada, apuntando con la mira; `responde: chispa`, disparando con la mano (solo se puede cuando ya sabe: nota `sabe-chispa`). Con `aprende: una-escena` en el ENIGMA, la primera vez que se toca un sello de mano descubre que sabe hacerlo y luego se cuenta esa escena. `dura` son los segundos que tarda cada uno en apagarse (0: no se apagan) y `alza`, a qué altura está. Al lograrlo empieza la escena de `habla` y queda la nota `luces-del-puente`, que vale para `[si luces-del-puente -> …]`. Con `enseña: sí`, la primera vez que el jugador llega, la cámara recorre las estrellas una por una y acaba en la losa (dura unos segundos y se puede saltar; queda la nota `vio-luces-del-puente`). Con un OBJETO de `aspecto: losa` y el mismo `enigma`, la cámara va a él al encenderse.

## Conversaciones entre varios

Si en una escena habla otro personaje que está cerca (con el mismo nombre que en su ficha), la cámara cambia a él. Para que se muevan mientras hablan:

```
[gesto Fulano mano]
[cara Fulano enfado]
[cara Fulano]
```

Los gestos y las caras dependen de cada modelo; si no tiene ese, no pasa nada. `[cara Fulano]` a solas le devuelve la suya.

## El nombre del protagonista

```
[nombre Lumo]
[sin nombre]
```

Se lo pone el guion cuando toque, y puede cambiar las veces que haga falta. Al cerrar la conversación, el nombre nuevo sale en grande. Para que algo dependa de cómo se llama: `[si nombre-prota = Lumo -> escena]`.

## Que el protagonista evolucione

```
[evoluciona astraver]
```

Empieza la escena de la evolución en el sitio donde está y, al terminar, la conversación sigue por la línea siguiente. Desde entonces la partida deja jugar con su nueva forma. En qué momento pasa lo decide la historia.

## Lo de prueba

Los personajes y objetos cuyo nombre empieza por `prueba-` están en otro archivo, `aventura/guion-pruebas.txt`, y no van en el juego que se entrega. Para tenerlos, se compila con `CON_PRUEBAS=1` y se enciende el modo prueba (Menú, Ajustes, Pruebas).

## Poner a alguien en el mundo

```
PERSONAJE vigia
  nombre: Gardevoir
  pokemon: gardevoir
  sitio: 12, -30
  mira: 180
  pasea: 4
  aparece: si puente-abierto
  habla: vigia-saludo
```

- `pokemon`: por ahora hay astreo, astraver, charmander, gardevoir, mewtwo y regigigas. Mewtwo con armadura es `mewtwo/blindado`.
- `sitio`: metros en el mapa del bosque inicial. El primer número crece hacia el este y el segundo hacia el sur; el centro es `0, 0`. Si ahí hay una roca o
  agua, se pone en el hueco libre más cercano. Para orientarte:

  | Lugar | Sitio aproximado |
  |---|---|
  | El cráter (donde se empieza) | `-61, 54` |
  | La laguna, orilla sur | `-3, 55` |
  | El pantano | `-52, 8` |
  | Los hongos | `54, -9` |
  | Las ruinas | `74, 2` |
  | La cascada | `24, -12` |
  | La cueva | `6, -43` |
  | El mirador | `-60, -68` |

- `sitio en bosque-prueba`: solo si también lo quieres en el bosque de prueba, y dónde. Si no se pone, allí no sale.
- `mira`: hacia dónde mira, en grados. Si no se pone, mira hacia donde se empieza.
- `pasea`: si se mueve por su zona.
  - `pasea: no` se queda quieto en su sitio.
  - `pasea: 4` pasea sin alejarse más de 4 metros (de 1 a 20).
  - Si no se pone, pasea hasta 3 metros.
  - Siempre se para y mira cuando te acercas o le hablas.
- `aparece`: si no se pone, está siempre.
- `habla`: la escena con la que empieza.

## Poner un objeto

```
OBJETO carta
  nombre: Carta
  accion: Leer
  aspecto: cartel
  sitio: 3, 4
  habla: carta-texto
```

- `aspecto`: `cartel`, `piedra`, `huellas`, `sello`, `losa`, `monton` o `nada`. Con `nada` no se dibuja: sirve para algo que ya está en el mapa, como un árbol.
- `accion`: lo que pone el botón (Leer, Tocar, Abrir…).

Si algo está mal escrito, al compilar se dice en qué línea está y qué falta.
