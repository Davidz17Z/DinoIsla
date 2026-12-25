# La interfaz: «Tinta y órbita»

Guía para quien toque los menús, el HUD o los botones de la aventura. (La Arena, en `src/`, tiene la suya y no se cambia.)

## La idea

El mundo del juego se cuenta como lo contaría alguien que mira el cielo y toma notas: **tinta de medianoche** maciza y **papel de marfil**, con un solo gesto que se repite en todas partes: **un trazo de
órbita que acaba en punta de cuerno y una estrella de cuatro puntas**. Ese trazo es el borde de los menús, la barra de vida, la brújula, el subrayado de lo elegido, el logotipo y el cartel de un lugar.

- **Sin** cristal esmerilado, degradados de adorno, bordes de neón, tarjetas repetidas, emojis ni iconos de librería. Nada de desenfoques permanentes.
- **El oro es para lo elegido o lo que se puede hacer ya.** Si todo es dorado, no significa nada.
- Cada pantalla tiene su composición: arco (pausa), escaparate (Personaje, Pokédex), pergamino con niebla (Mapa), papel (Diario), pincelada (diálogo), cuernos (pelea).
- En pantalla, al jugar, no hay nada que no haga falta en ese momento.

| Color | Uso | | Color | Uso |
|---|---|---|---|---|
| noche `#0b1226` | fondo de menús, botones | | hoja `#9dbf7c` | vida |
| hondo `#141f3c`, azul `#2a3a63` | segundas capas | | agua `#86bcc4` | aliento |
| crema `#efe5cc`, papel `#e4d8b9` | texto, papel | | astral `#ab9ae6` | energía, concentración |
| oro `#e3bb63` | elegido, disponible | | brasa `#e5835a` | peligro, sin recursos |

`--acento` cambia con la región. Letras: **Almendra** (títulos y nombres), **Alegreya** (lo que se narra o se dice), **Alegreya Sans** (lo que se lee deprisa). Las tres con licencia OFL, en `letras/`.

## Las piezas

| Archivo | Qué es |
|---|---|
| `estilo.js` | Tokens (colores, tiempos, trazos como variables CSS), menús en arco, foco, transiciones. `ESTILO.C`, `ESTILO.anima`, `ESTILO.orbita` |
| `gui/trazo.js` | El pincel y **todos los iconos**, dibujados con él: `TRAZO.icono('mapa')`, `.familia(forma)`, `.elemento(tipo)`, `.estado(id)`, y las siluetas de los botones |
| `gui/botones.js` | Botones táctiles y barras: `BOTONES.viste`, `.ataque`, `.cuerno`, `.valor` |
| `gui/preferencias.js` | Lo que elige cada jugador: letra, contraste, movimiento, destellos, cantidad de información, volumen. `GUI.cfg`, `GUI.pon` |
| `gui/saber.js` | Lo que el jugador sabe: Pokémon vistos y registrados, zonas pisadas del mapa, señales, meta, diario |
| `gui/escaparate.js` | El Pokémon vivo dentro de un menú y los retratos (se dibujan con el propio modelo; no hay imágenes) |
| `gui/fuerza.js` | Las seis estadísticas: gráfico de seis puntas (`FUERZA.astro`), nivel y naturaleza, «Avanzado» y comparación. Quien se compara va en azul **y** a trazos |
| `gui/hud.js` | Rumbo, meta, notas, cartel de lugar y botones al explorar |
| `gui/guia.js` | La guía hasta la meta: camino, motas, columna de luz y estrella con los metros |
| `gui/imagen.js` | Ajustes → Imagen: aplicar los gráficos sin recargar |
| `gui/personaje.js`, `pokedex.js`, `mapa.js`, `diario.js`, `ajustes.js` | Las páginas |
| `menu.js` | Une las páginas: `MENU.pagina('RUTA', {titulo, icono, caja, abre, cierra, tecla})`, `MENU.ve('MAPA')` |

**Una página nueva** se registra con `MENU.pagina` y se añade a `grandes()` en `menu.js`. Los archivos de `gui/` van dentro de `(()=>{…})()`: si se dejan en un bloque `{…}`, sus funciones se vuelven globales
y pisan a las de `src/` que se llamen igual.

**Botones de la pelea**: se reconocen por la silueta antes que por el dibujo. Golpear es una zarpa; Defensa, un escudo; Saltar, una hoja; Poder, un astro; Esquivar, una huella. Cada familia de ataque tiene
su placa (cuerpo a cuerpo, proyectil, defensa, zona, astral). Estados: `pressed`, `ya`, `espera` (con `--r`, el borde se rellena), `no`, `pide`.

**Barras**: `BOTONES.valor(o, 0..1)`. Lo perdido queda un momento en claro y se va; al subir, sube en verde. No hay números salvo con «Información: toda».

**Tiempos**: tocar 90 ms, elegir 150, panel 220, pantalla 300. Todo se puede interrumpir y todo se apaga con «Menos movimiento».

## Accesibilidad

En Ajustes → Interfaz: tamaño de letra, contraste, menos movimiento, sin destellos, cantidad de información, rumbo, guía hasta la meta, meta y velocidad de los diálogos. En Controles: mano izquierda, posición, tamaño y
transparencia de cada botón. Todo se maneja con teclado y con mando. Elementos y estados llevan icono y nombre, no solo color.

## Antes y después

Las notas las pone quien hizo el rediseño mirando capturas, con los pesos pedidos (identidad 20, funcionalidad 20, composición 15, ergonomía móvil 15, legibilidad 10, coherencia 10, animación 5, rendimiento 5).
**No son medidas**: la ergonomía y el rendimiento en un teléfono de verdad no se han probado, y por eso ahí no se pasa de 11 de 15 ni de 3 de 5.

| Pantalla | Antes | Ahora | Por qué, y qué le falta |
|---|---|---|---|
| Portada | 52 | 80 | Paisaje vivo, logotipo con órbita. Título provisional: el juego no tiene nombre |
| Pausa | 55 | 82 | Arco propio y accesos a todo lo que existe. En pantallas de 360 de alto queda justa |
| Personaje | 25 | 83 | Era una lista de modo prueba; ahora el Pokémon está vivo |
| Pokédex | – | 81 | Nueva. Con los Pokémon que hay parece vacía |
| Mapa | – | 84 | Nuevo: se dibuja con el terreno de verdad y la niebla se quita al andar |
| Diario | – | 74 | Nuevo. Mucho papel en blanco hasta que haya historia |
| Exploración | 48 | 80 | Rumbo solo al girar, meta solo al cambiar, botones con silueta |
| Pelea | 50 | 83 | Vida, energía y aliento legibles; retrato; ataques distintos entre sí |
| Diálogo | 58 | 82 | Pincelada, nombre con su elemento, narración aparte, historial en el Diario |
| Ajustes y Controles | 45 | 73 | Por capítulos. Siguen siendo listas: es lo menos especial de la interfaz |

## Lo que falta, y por qué

- **Inventario y Equipo**: el juego todavía no tiene objetos que guardar ni compañeros. No hay botones que no lleven a nada; se añadirán cuando exista lo que enseñan.
- **Golpe crítico**: el combate no lo tiene, así que la interfaz no lo distingue. Sí distingue eficaz, poco eficaz y sin efecto.
- **Nombre y logotipo del juego**: «Aventura» es provisional.
- **Teléfono de verdad**: todo se ha mirado en pantallas simuladas (1920×1080, 1280×720, 1180×820, 915×412, 640×360 y 412×915).
