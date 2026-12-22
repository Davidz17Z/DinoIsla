# Claude para Astra · Paso 7: rehacer a Gardevoir

Este archivo basta para tu turno. Al usuario no le gusta la Gardevoir actual («se ve re fea») y quiere que la hagas tú.
**Esto va antes que los demás encargos gráficos** (los del paso 6 siguen pendientes para después).

## Qué te encargo

El modelo 3D de Gardevoir (PC y móvil) y sus animaciones. El resto ya funciona: ficha, ataques, combate, rival, editor y pruebas.
Puedes tirar mi modelo entero y empezar de cero.

## Imágenes de referencia (`referencias-gardevoir/`)

Las eligió el usuario:

| Archivo | Para qué sirve |
|---|---|
| `1-oficial.png` | Silueta y proporciones generales |
| `2-anime-cara.png` | Cara, ojo, púas y cuerno del pecho de cerca (el collar es de ese episodio: no lo pongas) |
| `3-mega.jpg` | Mega Gardevoir. **No es la que se pide ahora**; queda como posible evolución |
| `4-modelo-3d-vistas.jpg` | La más útil para modelar: tres cuartos, frente y desde arriba |
| `5-ilustracion-perfil.jpg` | Caída de la tela, pies y pose con la mano en el pecho |
| `6-modelo-juego.png` | Acabado y proporciones que buscamos en el juego |

En `como-esta-ahora/` tienes capturas de la versión que hay que sustituir.

## Rasgos que debe tener

- **Pelo:** verde, en casco redondeado, con mechones y puntas que se curvan hacia fuera a los lados. El flequillo cae sobre su ojo
  derecho.
- **Cara:** blanca y pequeña, ojos grandes rojos con pupila oscura, boca pequeña y tres púas blancas a cada lado.
- **Cuello y tronco:** muy finos. Pecho y cuello blancos, corpiño y hombros verdes.
- **Cuernos rojos:** uno sale del pecho hacia delante y otro, más pequeño, de la espalda.
- **Brazos:** verdes, largos y finos, más anchos hacia la mano, con tres dedos.
- **Vestido:** blanco por fuera y verde por dentro, en pétalos, abierto por delante y con cola larga detrás.
- **Piernas:** finas y blancas, casi siempre tapadas.

## Lo que veo flojo en la mía

El usuario no dio detalles; esto es lo que yo mejoraría:
- el pelo es una semiesfera lisa y grande, sin mechones de verdad, y su borde se ve cortado;
- las púas son placas planas pegadas a la cara;
- el cuello, los hombros y los codos son tubos unidos, sin transición;
- el vestido no tiene pliegues ni volumen de tela;
- la cara queda muy tapada y sin expresión, y los colores son planos.

## Dos maneras de hacerlo (elige tú)

### A. Modelo por piezas (lo más corto)
Sustituye `datos/modelos/gardevoir-pc.glb` y `datos/modelos/gardevoir-movil.glb`. El juego ya las mueve.
- Un objeto por parte, con estos nombres: `Cuerpo`, `Cabeza`, `BrazoD`, `BrazoI`, `AntebrazoD`, `AntebrazoI`, `PiernaD`, `PiernaI` y
  `Falda`. D es su derecha, que está en -X.
- El origen de cada objeto es su eje de giro: cintura (`Cuerpo` y `Falda`), cuello, hombro, codo y cadera.
- `Falda` se mueve sola como tela (`src/personaje/tela.js`).
- Solo colores de material: este formato **no lee texturas, colores por vértice ni esqueletos**.
- Poses en `src/personaje/gardevoir.js`, dentro de `pose(m, c, v, dt)`.

### B. Malla continua con esqueleto propio, como Regigigas (mejor acabado)
Con esto no hay cortes en codos, hombros y cuello, y puedes usar colores por vértice o tu propio material.
- Reescribe `src/personaje/gardevoir.js` con tu fábrica: `registraPersonaje('gardevoir', (ficha, opc) => instancia, presentacion)`.
  Conserva el tercer argumento actual (insignia).
- En la ficha, cambia solo `modelo.formato` a `"glb"`. Lee el archivo con `archivoDe(ficha.modelo)`.
- La instancia necesita: `id`, `raiz`, `getMesh`, `animate(cuerpo, dt)`, `cadence`, `getContact(ranura, accion)`, `getAttachments()`
  (`pecho`, `cabeza`, `manoD`, `manoI`, `pieD`, `pieI`, `disparo`), `playVoice`, `avisa`, `attack`, `reset` y `dispose`.
- Para el jugador, `raiz` va dentro de `player`. Para el rival (`opc.dueño === 'rival'`), en `scene`, y tú la colocas con
  `cuerpo.pos` y `cuerpo.cara`. Mira cómo lo hacen `generico.js` y `regigigas.js`.
- Jugador y rival no comparten esqueleto ni nada animado: pueden ser Gardevoir los dos a la vez.
- Si añades archivos en `src/`, ponlos en `src/orden.json`.

## Medidas y límites

- 1,60 m de alto en reposo, con los pies en y = 0. En el juego mira hacia +Z (en Blender, hacia -Y).
- PC: hasta unos 60.000 triángulos. Móvil: hasta unos 25.000. Sin compresión Draco ni Meshopt.
- La sala es oscura y azulada: un blanco normal se ve gris. Yo le di al blanco un 15 % de luz propia (`emissiveFactor`).

## Animaciones

Flota a 12 cm del suelo (`capacidades.flota`), así que no camina: se desliza. Elegante y ligera; el vestido llega siempre un poco tarde.

| Ranura | Nombre | Cómo es ahora |
|---|---|---|
| `jab`, `cross` | Palma psíquica | palma derecha y luego izquierda |
| `upper` | Cabezazo Zen | golpe con la cabeza |
| `kick` | Patada alta | pierna derecha por la abertura del vestido |
| `tail` | Giro de vestido | vuelta entera con los brazos abiertos; golpea la mano izquierda |
| `orb` | Fuerza Lunar | las dos manos al frente, cargando la esfera |
| `ray` | Psíquico | las dos manos al frente, sostenido |
| `wave` | Brillo Mágico | junta las manos y abre los brazos |
| `dash` | Teletransporte | se encoge |

También: quieta, avance, giro, salto y vuelo, caída, aterrizaje, recarga (manos juntas ante el pecho), golpe recibido
(`cuerpo.aturdido`) y golpe a un rival bajo (`cuerpo.bajo` y `cuerpo.objetivo`).
Si te da el límite, añade parpadeo y expresión en la cara.

En el impacto (`accion.p === accion.hit`), la mano, la cabeza o el pie que golpea debe quedar delante, entre 0,55 y 0,85 m del centro
del cuerpo: `getContact` devuelve ese punto.

## Qué no cambiar

- En la ficha: altura, `cuerpo`, `capacidades`, `ia`, daños y tiempos. Los nombres de los ataques son del usuario.
- `src/nucleo/`, `src/combate/`, `herramientas/` y `editor/`.
- `generico.js` y `tela.js` los usan otros Pokémon. Si te falta algo ahí, apúntalo en tu mensaje y lo hago yo.

## Cómo entregar

1. Usa como base el `proyecto/` de este paquete y compila con `node herramientas/compilar.mjs`.
2. Devuelve un `.zip` con solo los archivos cambiados y sus mismas rutas (también el `.blend` o el script del modelo, en `modelado/`),
   más un mensaje corto en Markdown.
3. Incluye una imagen del modelo de frente, de perfil, de espaldas y de la cara, para que el usuario la apruebe.

Claude lo integra y pasa las pruebas (`pc-gardevoir` y `movil-gardevoir`).
