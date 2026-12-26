# Instrucciones para cualquier IA que trabaje en este juego

Este juego lo trabajan **varias IA por turnos**: Claude y Astra (GPT). Para que los cambios de una no borren los de la otra, todas
trabajan sobre **este proyecto** (esta carpeta). Nadie trabaja sobre los HTML terminados.

## Quién hace qué

- **Astra:** animaciones, modelos 3D y apartados gráficos.
- **Claude:** todo lo demás (combate, IA, física, optimización, sonido, editor, herramientas y pruebas).

## La regla de oro

**El original es el proyecto; los HTML (`dist/*.html`) son el resultado.** Se generan con:

```
node herramientas/compilar.mjs
```

Esto crea `dist/Charmander-PC.html`, `dist/Charmander-Movil.html` y `dist/Editor-Datos.html`. Solo hace falta Node.js 18 o más nuevo,
sin instalar nada. Antes de escribir, el compilador comprueba la sintaxis.

## Dónde está cada cosa

- `src/`: el código, partido en módulos (lee `LEEME.md` → «Estructura»). Se concatenan en el orden de `src/orden.json`, y muchos
  módulos usan constantes de los anteriores.
- **`WORLD_DESIGN_GUIDELINES.md`: la guía de diseño del mundo. Léela siempre antes de tocar un mapa, un escenario o una zona, o de crear una región** (que necesita su ficha), y apunta en ella las decisiones nuevas.
- `aventura/controles/`: teclado, ratón, mando y pantalla táctil. Una acción nueva se añade en `LISTA` (`entradas.js`) y ya sale en el menú para cambiarle la tecla.
- `aventura/combate/`: el **sistema de combate** nuevo de la aventura. Lee `aventura/combate/LEEME.md` antes de tocarlo: los números van en `datos/`, las reglas en `nucleo/` y lo que se ve en `vista/`.
  Las **estadísticas** (base, nivel, naturaleza…) también están ahí; lo que crece el protagonista, en `aventura/progreso.js`. No inventes cifras oficiales: compruébalas o márcalas con `sinComprobar`.
- `datos/`: la **base de datos**: fichas de cada Pokémon (`datos/pokemon/*.json`), combate (`datos/combate.json`), modelos 3D y
  sonidos.
  - Los números y nombres (daño, vida, velocidad, recargas, textos de botones…) van aquí, **no escritos a mano en el código**.
  - El código los lee con `FICHA(id, forma)`, `fichaJugador()` y `ATQ('jab')` (en `src/nucleo/datos.js`).
  - Un escenario nuevo se hace como `src/escena/santuario.js`: mismos límites de sala, y se compila al crearlo.
- `aventura/`: el juego de aventura (`dist/Aventura-*.html`). Usa los módulos de `src/` y añade los suyos (`aventura/orden.json`).
  - En una zona abierta **el suelo bajo el jugador está siempre a 0** y es el mundo el que sube y baja (`bosque.base`). Todo lo del mundo cuelga de
    `bosque.grupo`, con alturas reales; así las animaciones y los saltos no necesitan saber nada del terreno.
  - Para añadir algo que choque: `terreno.solido({x, z, r, alto})`. Con `alto` se puede subir encima; con `bajo` se pasa por debajo (el techo de una cueva).
  - **Mapas** (`aventura/mapas/`): `inicial.js` es el bosque inicial y `prueba.js` el de pruebas. Cada uno es una ficha en `MAPAS` con sus medidas, caminos, lugares,
    forma del terreno (`forma`), lo que crece (`siembra`), las tomas de la caída y la portada. El mapa se elige al cargar (`MAPA`, guardado en `aventura-mapa`), y
    `cambiaMapa(id)` guarda y recarga. Cada mapa tiene su partida. No escribas coordenadas de un mapa fuera de su ficha.
  - **Mapas dibujados fuera** (`mapas/archivo.js`): se dibujan en `altura.png`, `zonas.png` y `mapa.json`, se revisan con `python modelado/mapa/revisa.py carpeta` y se pasan a `mapa-<id>.bin` con `node herramientas/importa-mapa.mjs carpeta [destino]`. Un `.bin` en `aventura/recursos/` o `privado/recursos/` ya es un mapa del juego. Prueba: `node herramientas/probar-importa.mjs`.
  - **Noche**: `NOCHE` (`terreno.js`) se decide al cargar. Los colores de noche están junto a los de día en `ambiente.js`, `paisaje.js`, `luz.js`, `agua.js`, `vegetacion.js` y `vida.js`. La luna está donde el sol, para que valga la luz calculada. `VIAJES.hora(true)` cambia la hora.
  - **Ir de un mapa a otro**: `viajes.js` y `MAPA.puertas`. La cueva (`mapas/cueva.js`) es un mapa con `dentro`: su roca sale de `modelado/cueva/` y sus reglas están en `CAVE_DESIGN_GUIDELINES.md`.
    Dentro, usa `DENTRO`, `MAPA.dPared(x, z)` y `CUEVA_.techo(x, z)`; nada de hierba, sol ni cielo.
  - **Jefes**: `combate/datos/jefes.json` (fases, vida, curva de la música). `PELEA.o.jefe` es su nombre en ese archivo. `privado/combate/jefes.json` cambia lo que nombre de cada uno (el rival, las fases). `entrada` (segundos): si vuela, llega bajando del cielo.
  - **Piezas naturales** (`naturaleza.js`): rocas en capas, flores, nenúfares, tocones… y cómo repartirlas (`grupos`). Un mapa las usa en `detalla`, después de `siembra`, sin mover lo que ya había; `forma.talla` da el relieve fino.
    `herramientas/mapa-revisa.mjs` dice si algo flota, estorba o no se alcanza.
  - **El agua puede estar a varias alturas**: usa `terreno.nivel(x, z)` y `terreno.hondo(x, z)` (más de 0 es bajo el agua), nunca «altura menor que 0».
    El borde del mapa es `terreno.limite(p)`. `paisaje.js` hace las cascadas, la niebla, las montañas del fondo y la luz de cada altura.
  - **El color final** está en `luz.js`: cambia trozos de los sombreadores de three (`ShaderChunk`) para todos los materiales. Un `ShaderMaterial` nuevo debe acabar con
    `#include <colorspace_fragment>` para llevar el mismo ajuste. Antes de añadir lecturas de textura al suelo o a las hojas, mide: es lo que más se dibuja.
  - **La corteza** lleva coordenadas mayores que 2 (y el corte de la madera, mayores que 200 en la segunda): el sombreador de `vegetacion.js` las reconoce y usa la
    textura de corteza en lugar del atlas. Los adornos sacan el azar de `gz()`, no de `azar()`: si gastas números de `azar()`, todo el bosque cambia de sitio.
  - **Nadar**: `bosque.js` pone `mundo.nado` (0 a 1) y `mundo.agua`; el personaje los recibe como `c.nado` y `c.agua`. `mundo.sueloEn(x,z)` da la altura del suelo
    bajo cada pata. **Cosas sueltas**: `sueltos.js`, una por casilla del suelo, siempre la misma.
  - **La luz de cada sitio** es la «carta» de `luz.js` (R cielo que se ve, G hasta qué altura cuenta, B brillo de hongos, A suelo). Llega a todos los materiales con luz por
    `vAire`; desde el juego se pregunta con `luz.cielo(x, z, y)`, `luz.sol(x, z, y)` y `luz.racha` (el viento, de 0 a 1: úsalo para todo lo que mueva el aire).
  - **El sonido del lugar** es `espacio.js`: `espacio.suena('cruje', {x, y, z, vol})` (y: altura del mapa) para algo suelto; para algo fijo, `fuente(...)` dentro de `lugar`.
    Los sonidos nuevos se escriben en `HACE`, o en `GRABADO` si son un archivo. `ambiente.volumen` lo baja en las escenas. `musica.js` lleva la música y `vida.js` hojas, luciérnagas y pájaros.
  - **Astraver**: el modelo y sus clips son de Astra; qué clip toca en cada momento y cómo cambiarlo, en `modelado/astraver/LEEME.md`. No se regenera con `herramientas/arma-astreo.mjs`.
  - **Luz calculada** (`horno.js`): sombras de hojas y claridad del cielo en el suelo, hechas antes con `herramientas/hornea-luz.mjs`. **Si cambias los árboles, rocas o terreno de `mapas/inicial.js`, deja de valer**: el juego lo
    nota (`horno.listo` es falso y la luz se hace como antes) y hay que recalcularla; pasos en `modelado/bosque/LEEME.md`. `MAPA.semilla` hace que todas las calidades tengan los mismos árboles.
  - **Música**: `SITIOS` en `musica.js` dice qué piezas suenan en cada zona; se leen a la vez que suenan (`flujoDe`). Los golpes grabados están en la tabla `GRABA` de `combate/vista/sonido.js`. La del jefe cambia con la pelea: `musica-viva.js` (trozos, momentos y velocidades; un archivo por trozo y velocidad; **no ponerle sonidos encima**, el autor no los quiere), `modelado/musica/jefe.py` (cómo se hacen) y `combate/vista/jefe.js` (qué toca en cada momento y a qué velocidad).
  - **Archivos de la aventura** (`aventura/recursos/`): texturas, sonidos y música. Cómo entran y cómo se leen: `recursos.js` y `arranque.html`. Apunta el origen y la licencia de lo nuevo en
    `recursos/CREDITOS.md` y en `creditos.js`. Una textura del suelo nueva debe tener la misma claridad media que las demás (ver `modelado/bosque/junta.py`).
  - El terreno del bosque de prueba no debe cambiar: `probar-bosque.mjs` prueba en él todo lo de la aventura, y `probar-mapa.mjs` prueba el bosque inicial.
  - **Interfaz**: `estilo.js` tiene las letras, los colores y las formas de todas las pantallas; `menu.js`, el menú de pausa; `sonidos.js`, sus sonidos (`SONIDOS.toca`). Lo nuevo usa esas mismas piezas: nada de tarjetas
    oscuras redondeadas, brillos ni otra paleta. Al jugar, la pantalla se queda limpia.
  - **Escenas de cine**: `cine.js` es el director (sirve para cualquier escena) y `caida.js` la escena del principio. Para una nueva, copiar la forma de
    `caida.js`: `planos` (`dura`, `entra()`, `va(t, u, dt)`) y `sonidos`. La cámara se pone en `cine.toma` y los fundidos en `cine.velo`.
  - **`privado/`** (opcional, no está en GitHub y no debe subirse): personajes que solo van en los juegos compilados en local. Lo lee `compilar.mjs`; se mueven con `src/personaje/huesos.js`. Las escenas van en `privado/escenas/*.js`.
  - La interfaz (menús, HUD, iconos, botones, barras): `aventura/estilo.js`, `menu.js` y `aventura/gui/`. Antes de tocarla, lee `aventura/INTERFAZ.md`.
  - Peleas en el mundo: `aventura/duelo.js` (cada ataque del rival está en `ACTOS`; barras, avisos y mira en `interfaz-duelo.js`). Escenas: `cine.js`, con `cine.di` para los subtítulos y `gente.guia` para mover a los personajes.
  - Evolución: `aventura/evolucion.js`. Los pares salen de «evoluciona» en las especies. La silueta es la misma malla con otro material que lleva cada punto a una gota de luz; no hay que preparar nada por personaje.
  - Explorar: compañero y zonas en `compania.js`, lanzar con mira en `lanzar.js`, puzles en `enigmas.js`, disparar con la mano en `chispa.js`, cartel de ataque nuevo y paseo por los puzles en `ensena.js`. Todo se escribe en el guion. Un objeto con `v.usa()` hace eso al pulsar «hablar», y `v.usable()` dice si se ofrece.
  - Guía hasta la meta: `gui/guia.js` (rejilla de 2 m y camino más corto; el sitio sale de `SABER.sitio`). Escenas a medias: `punto.js`; una escena nueva que dure debe usar `PUNTO.pon` y `PUNTO.registra`. Gráficos: `gui/imagen.js`.
  - Ruinas: `mapas/ruinas.js` hace la piedra y `canales.js` la luz de los sellos. `MAPA.remata` las coloca después de contar las plantas (`horno.censo`): no hay que recalcular la luz.
  - Salvajes: `salvajes.js` (campo `salvaje` y orden `[pelea …]` del guion). Mientras acechan los mueve `v.mando`, como a cualquiera en una escena; para no chocar preguntan a `gente.pisable`.
  - `pisadas.js`: lo que levantan los pies (`PISADAS.en`, `PISADAS.golpe`; el tipo de suelo, `PISADAS.suelo`). `atencion.js`: a qué mira el protagonista (`mundo.foco()`), que `astreo.js` convierte en gestos. `mundo.miraAlto`: hasta dónde sube la mirada (sin él, el límite de la arena).
  - Lo de prueba (`prueba-*`) está en `aventura/guion-pruebas.txt`: entra solo si no hay guion privado (GitHub Actions) o con `CON_PRUEBAS=1`.
  - **Personajes, objetos y conversaciones** salen de `aventura/guion.txt` (cómo se escribe: `aventura/COMO-ESCRIBIR-EL-GUION.md`). `guion.js` lo lee,
    `gente.js` los coloca en el mundo y los pasea, `objetos.js` hace los carteles y piedras, `dialogo.js` lleva la conversación y `interfaz-dialogo.js` la dibuja. El guion lo escribe el usuario: no inventes historia.
  - **El protagonista** (`prota.js`): su nombre (`prota.nombre`, vacío al empezar) y el modo prueba (`prota.prueba`). Para enseñar cómo se llama usa siempre
    `prota.nombre`, no el de la ficha. Las pruebas que cambian de personaje necesitan `prota.ponPrueba(true)`.
- `editor/`: el editor de la base de datos.
- `herramientas/`: compilar, separar y verificar.
- `otros/`: versiones sueltas que todavía no están en el proyecto, como `Regigigas-Movil.html`.

## Cómo trabajar

1. Cambia los **módulos de `src/`** y las **fichas de `datos/`**, no los HTML.
2. Respeta el formato:
   - saltos de línea Unix (LF);
   - no reindentes ni reformatees archivos enteros;
3. Si añades un módulo, ponlo en `src/orden.json`.
4. Si añades un **Pokémon**:
   - créalo con `node herramientas/nuevo-pokemon.mjs <id> "<Nombre>" --altura 1 --tipo Agua --color "#4f9dff" --modelo pc.glb --movil movil.glb`;
   - el modelo es un `.glb` con un objeto por parte del cuerpo (nombres en `src/personaje/generico.js`) y el juego lo mueve solo;
   - para darle animaciones propias, añade un módulo en `src/personaje/` con
     `registraPersonaje('<id>', (ficha, opc) => { const p = personajeGenerico(ficha, opc); …; return p })`;
   - no escribas condiciones por personaje en el resto del código: lo que cambia va en la ficha o en su módulo.
   - sus especiales (Q, E y R) se eligen del catálogo `datos/ataques.json`: `"ray": {"catalogo": "rayo-hielo"}`. Un ataque nuevo se añade
     ahí, con `clase` (`proyectil`, `rayo` o `area`), `tipo`, valores y `aspecto.color`. `aspecto.estilo` le da un dibujo especial. Si un personaje lo dibuja a su manera, el ataque
     lleva `efecto` y el módulo lo pone en `sabe`.
   - las ventajas entre tipos y los estados están en `datos/combate.json` (`tipos`, `estados`); un ataque deja un estado con `estado` y
     `probabilidad`.
5. Compila (`node herramientas/compilar.mjs`; valida la base de datos) y prueba los HTML de `dist/`.
   - Al subir a GitHub, **GitHub Actions** vuelve a compilar, comprueba que `separar` da los mismos archivos y pasa
     `herramientas/probar.mjs` en un navegador.
   - Si cambias algo que las pruebas comprueban, actualiza la prueba en el mismo turno.
6. Apunta lo que hiciste **arriba del todo** en `CAMBIOS.md`: fecha, quién (Claude o Astra), archivos y qué cambió.
7. Entrega un `.zip` con **solo los archivos cambiados o nuevos**, con sus mismas rutas (por ejemplo `src/combate/rival.js`,
   `datos/pokemon/mewtwo.json`, `CAMBIOS.md`).

## Rendimiento

El juego tiene que ir fluido en una gráfica integrada antigua y en un teléfono medio. Importa más que cada cuadro tarde lo mismo que un pico de FPS. Vale para todo lo que se añada.

**Presupuesto por cuadro** (con sombras, en la peor escena):

| | PC en Baja | Móvil | PC en Alta y Ultra |
|---|---|---|---|
| Triángulos | 100 mil | 100 mil | 400 mil |
| Dibujos | 90 | 80 | 200 |
| Procesador | 6 ms | 6 ms | 5 ms |

**Presupuesto de cada recurso** (`node herramientas/presupuesto.mjs --todo`; al compilar avisa solo de lo que se pasa): personaje, 40 mil triángulos en móvil y 80 mil en PC, 5 materiales, 90 huesos, texturas de 2048 px (el móvil las encoge a 1024 al abrirlas); sonido, 2,5 MB.

- **Mide antes y después**, con lo mismo delante. Contador «Detallado», «Medir mi equipo» y «Copiar diagnóstico» en Ajustes. No des por hecha una mejora que no se haya medido, ni digas FPS de un aparato que no has probado.
- **Nada pesado en el hilo principal mientras se juega**: ni mallas, ni sonidos, ni texturas. Web Worker (`ligeras.js`, `combate/vista/sonido.js`) o detrás de la pantalla de carga.
- **Ningún material nuevo a mitad de una pelea**: compilar su programa para el juego. Se hacen al cargar y se guardan.
- **En el cuadro no se crean objetos** (vectores, listas, textos): se reutilizan. Nada de `innerWidth`, `getBoundingClientRect` ni cambios en la página si el valor es el mismo.
- **Lo que se repite va en copias** (`InstancedMesh`) o de una reserva. Un material compartido entre copias con y sin color, o con y sin sombra, cambia de programa en cada cuadro.
- **La calidad baja por escalones** (`rendimiento.js`): primero distancia, sombra y detalle; al final, nitidez. Nunca la IA, las reglas, las zonas de golpe, los avisos de los ataques ni los mandos. La simulación del combate va a paso fijo y no depende de los FPS.
- **Baja sigue siendo ligera**; lo nuevo y vistoso, para Alta y Ultra.
- **Lo que sea adorno pasa por `DETALLE`** (`recursos.js`): `lejos`, `hierba`, `cuerpos`, `efectos`, de .25 a 2. `DETALLE.oye(f)` avisa al cambiar.
- **Antes de dar por buena una mejora grande**, «Prueba de esfuerzo» en Ajustes → Pruebas, antes y después y en el mismo aparato (`ESFUERZO.corre()` desde la consola).

**Texturas ASTC del móvil.** Si cambian las del suelo, las plantas o la corteza, o el código que las monta (`terreno.js`, `vegetacion.js`), hay que rehacerlas, o en el móvil se verán las antiguas:

```
node herramientas/compilar.mjs
node modelado/texturas/vuelca.mjs /tmp/crudo
python3 modelado/texturas/comprime.py /tmp/crudo aventura/recursos
node herramientas/compilar.mjs
```

## Si solo puedes editar el HTML terminado

Se puede recuperar, pero hay que cumplir esto:

- edita un HTML compilado de `dist/`, no uno viejo;
- no lo reformatees: mantén las líneas como están y no toques las líneas `//#modulo …`;
- no toques las marcas `/*DATOS*/ … /*FIN-DATOS*/` ni `/*RECURSOS*/ … /*FIN-RECURSOS*/`;
- si es posible, haz el mismo cambio en PC y en móvil.

Después se pasa al proyecto con:

```
node herramientas/separar.mjs Charmander-PC.html Charmander-Movil.html --destino ../importado
```

Con un solo HTML basta `node herramientas/separar.mjs Charmander-Movil.html --destino ../importado`. Luego se comparan los cambios
con el proyecto.

## No romper

- **La cara de Charmander:** la malla `Rostro continuo` debe tener 8632 vértices (PC) o 3248 (móvil).
- **Mewtwo:** los grupos se llaman `NN | Nombre` y el juego no dibuja los grupos con número mayor que 8.
- **Antes de entregar:** `node herramientas/compilar.mjs` tiene que terminar sin errores.
