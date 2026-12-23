# Charmander y Mewtwo · Sala de entrenamiento: proyecto separado en módulos

Este proyecto genera las dos versiones del juego como **HTML autónomos**, que funcionan sin internet:

- `dist/Charmander-PC.html`
- `dist/Charmander-Movil.html`

Y un editor de la base de datos del juego: `dist/Editor-Datos.html` (ver «Base de datos y editor»).

Los personajes de partida son tres: Charmander (con el que empieza), Mewtwo clásico y Mewtwo con armadura. Se cambia con B o tocando el nombre. También están Regigigas y Gardevoir.

- **Guardia:** mantén I (en el móvil, el escudo). Si te cubres justo al recibir el golpe, el siguiente golpe tuyo es un contraataque.
- **Ruta del Alba:** en la pausa, «Jugar ruta». Todos los rivales seguidos, con tres vidas.
- **Escenario:** O, o desde la pausa. **Ataques:** N, o desde la pausa.

PC y móvil comparten todo el código. Solo cambian el ajuste `mobile` y las **mallas por plataforma**: la de Mewtwo clásico y la de Charmander.

Los archivos de partida están guardados sin cambios en `originales/`. Son solo de lectura.

## Aventura (en construcción)
`dist/Aventura-PC.html` y `dist/Aventura-Movil.html`: un bosque de prueba para explorar, sin combates. WASD para moverse, Mayús para ir más
deprisa, Espacio para saltar y B para cambiar de Pokémon. Hay seis lugares por descubrir.

## Trabajar con varias IA (Claude y Astra)

El proyecto es el archivo común; los HTML de `dist/` solo son el resultado. Las reglas están en **`PARA-IA.md`** y el historial en **`CAMBIOS.md`**.

- `node herramientas/paquete.mjs` crea `dist/Proyecto-para-IA.zip` (proyecto + HTML compilados) para dárselo a otra IA.
- Lo que devuelva (archivos cambiados con sus rutas, o un HTML editado que se pasa por `separar.mjs`, con uno o dos HTML) se junta aquí.

## Compilar

Solo hace falta **Node.js 18 o más nuevo**. No hay que instalar dependencias.

```
node herramientas/compilar.mjs           # genera dist/Charmander-PC.html, dist/Charmander-Movil.html y dist/Editor-Datos.html
node herramientas/verificar.mjs [dir]    # compila y compara dist/ byte a byte con los HTML del mismo nombre en dir
```

También funciona `npm run compilar` o `npm run verificar`.

Antes de escribir los HTML, el compilador comprueba que el JavaScript no tiene errores de sintaxis. Si los tiene, para y dice en qué versión está el error.

### Sobre verificar

`verificar` compara el resultado con los HTML del mismo nombre de la carpeta que le indiques (por defecto `originales/`). Justo después de la separación respondía «idéntico al original» en las dos versiones, lo que demostró que separar no cambió nada.

Desde que se integró el rostro corregido el juego ya no es el de `originales/`, así que cada integración se compara con su propia referencia:

- **Rostro:** el resultado es idéntico, byte a byte, a aplicar `Clasico-a-Rostro.diff` sobre los HTML originales con las mallas nuevas.
- **Charmander:** el resultado es idéntico al de `referencia/compilar.cjs` del paquete aplicado sobre nuestra versión con la mirada. La única diferencia son los saltos de línea: los archivos del paquete venían con CRLF y aquí están en LF.

## Probar en el navegador (opcional)

**GitHub Actions** (`.github/workflows/juego.yml`) lo hace solo en cada subida:
- valida la base de datos y compila;
- comprueba que la ida y vuelta da los mismos archivos;
- pasa `herramientas/probar.mjs`: personajes y ataques en PC y móvil, combate contra los tres rivales con K.O. y nueva ronda, y el
  editor de principio a fin.

Los HTML compilados y las capturas quedan como artefacto de cada ejecución.

```
npm i -D playwright && npx playwright install chromium
node herramientas/probar.mjs             # PC y móvil;  o: node herramientas/probar.mjs pc | movil
```

Prueba las dos versiones y los tres personajes. En cada combinación comprueba lo siguiente:

- el personaje activo y que solo se vea él;
- el combo de golpe completo: Arañazo, Garra, Mordisco, Patada y Cola de fuego en Charmander; puño, puño, gancho, patada y coletazo en Mewtwo;
- Ascuas o Bola Sombra, cargada y lanzada;
- Lanzallamas o Psicorrayo, sostenido;
- Giro Fuego u Onda psi;
- la esquiva;
- en Charmander, el salto y el saludo; en Mewtwo, levitar y bajar.

Después cambia de personaje seis veces mientras carga Ascuas, Bola Sombra, Lanzallamas o Psicorrayo. Cada vez comprueba que se anulan la acción y los proyectiles y que se repone la energía. Al final comprueba que no haya errores en la consola.

En PC usa el teclado. En móvil usa los botones de la pantalla. Deja capturas en `dist/prueba-*.png`.

## Estructura

```
originales/            HTML de partida (solo lectura)
src/orden.json         orden en que se concatenan los módulos del juego
src/ui/plantilla.html  esqueleto del documento (marcas {{estilos}}, {{three}}, {{juego}}, {{selector}})
src/ui/estilos.css     todos los estilos (al final, los de Charmander: clase .fire-mode)
src/nucleo/            base (THREE, $), plataforma y gráficos, utilidades, estado, reinicio,
                       simulación por paso (advance) y bucle con el control de rendimiento
src/escena/            render y viewport, sala, entorno (cubemaps), superficies, luces, colisión, cámara
src/personaje/         rig.js (makeRig), material.js (textura de poros poreMap + material alloy), cola.js, mirada.js (parpadeo y mirada),
                       charmander.js (createCharmander: malla, huesos y animación), heroe.js (crea los personajes)
src/animacion/         tiempos de cada movimiento, animación de los ataques (createCombat)
src/combate/           habilidades, ataques/combo/levitación, contacto con las paredes
src/efectos/           partículas e impactos, rayo/bola/estelas, energía (hilos del rayo, onda), fuego.js (piel y fuego de Charmander),
                       aura.js (aura de recarga de Mewtwo)
src/sonido/            síntesis de sonidos y mezcla con eco, tonos y siseos
src/controles/         teclado y ratón (PC), táctil: joystick y botones en arco (móvil)
src/ui/                mira (MIRA), interfaz y pausa, HUD, arranque, panel de gráficos,
                       selector-personaje.js (cambio entre los tres personajes; va en su propio <script> al final)
datos/                 BASE DE DATOS: fichas de los Pokémon (datos/pokemon/*.json), combate (datos/combate.json),
                       modelos 3D (datos/modelos/) y sonidos (datos/sonidos/); se incrustan al compilar
editor/                editor de la base de datos (plantilla, estilos y editor.js → dist/Editor-Datos.html)
vendor/three/          three.js r160 y su licencia, incluidos tal cual para no depender de internet
herramientas/          compilar, verificar, separar, probar; datos.mjs (lectura de datos/ y rutas de los recursos)
dist/                  resultado (no se sube al repositorio)
```

### Por qué el orden importa

Los módulos se concatenan en **un único script**, en el orden de `src/orden.json`. Ese orden es el del juego original: muchos módulos usan constantes definidas en los anteriores. Por ejemplo, `efectos/energia.js` necesita `beamGroup` de `efectos/particulas.js`.

Si mueves un módulo de sitio, revisa antes de qué depende.

### Lo que no se separó a propósito

`personaje/rig.js` contiene `makeRig` completa, y dentro van el esqueleto, los pesos, la geometría y la animación del cuerpo: `pose`, `settle` y el IK de piernas. Se dejó en un solo bloque, sin modificar, para no tocar el esqueleto, los pesos, los materiales ni `makeRig` mientras se corrige la cara en paralelo.

Por eso la carpeta `animacion/` solo contiene los tiempos y la animación de los ataques.

## Recursos reemplazables

| Archivo | Qué es | Se usa en |
|---|---|---|
| `datos/modelos/clasica-pc.glb` | malla clásica completa | PC |
| `datos/modelos/clasica-movil.glb` | malla clásica ligera | móvil |
| `datos/modelos/charmander-pc.glb` | Charmander completo (64 260 triángulos) | PC |
| `datos/modelos/charmander-movil.glb` | Charmander ligero (25 586 triángulos) | móvil |
| `datos/sonidos/charmander-voz.mp3` | voz de Charmander: frases recortadas, mono, 64 kbps | PC y móvil |
| `datos/sonidos/mewtwo-aura.mp3` | sonido de recarga de Mewtwo: subida (0–6 s) y tramo que se repite (6–12,5 s) | PC y móvil |
| `datos/modelos/blindada.bin` | malla con armadura | PC y móvil |
| `datos/modelos/blindada-ao.bin` | oclusión ambiental precalculada de la malla blindada | PC y móvil |

Para cambiar una malla, usa el editor (pestaña «Modelos 3D») o sustituye el archivo por otro del mismo formato y vuelve a compilar. Qué archivo usa cada personaje lo dicen las fichas (`modelo`, `voz`, `sonidoCarga`, `sombreado`); `herramientas/datos.mjs` traduce esas rutas a las marcas del código.

La malla clásica es un `.glb` (glTF binario) que lee `makeRig(bytes, true)`.

La blindada usa el formato propio que lee `makeRig(bytes)`: una cabecera de 20 bytes, JSON y datos. Su archivo de oclusión va emparejado con ella: si cambias la malla blindada, cambia también la oclusión.

## Traer cambios hechos sobre los HTML completos (por ejemplo, la cara)

Si alguien modifica los HTML completos en vez de los módulos, puedes recuperar los cambios así:

1. Sepáralos en una carpeta aparte:

   ```
   node herramientas/separar.mjs Nuevo-PC.html Nuevo-Movil.html --destino ../importado
   ```

2. Compara la carpeta `../importado` con `src/` y `datos/`. Lo normal es que solo cambien `src/personaje/rig.js`, `src/personaje/material.js` o las mallas.
3. Copia esos archivos al proyecto.
4. Compila.

El separador avisa en dos casos:

- si PC y móvil difieren en algo más que la malla clásica;
- si falta el inicio de algún módulo. Los módulos se reconocen por cómo empieza su primera línea: mira `MODULOS` en `herramientas/separar.mjs`.

## Rostro corregido (integrado)

Se integró el paquete «Rostro modular» siguiendo su `PARA-CLAUDE.md`. Se partió de los HTML Clásico, así que se aplicaron sus cambios de código además de las mallas:

- **`datos/modelos/clasica-pc.glb` y `clasica-movil.glb`:** el cuerpo clásico con la cara nueva. La armadura y su oclusión no se tocaron.
- **`src/personaje/rig.js`:**
  - acabado de ojos y piel;
  - oclusión de los párpados;
  - variación sutil del color de la piel;
  - pesos de las piernas, con la rodilla repartida entre muslo y pantorrilla (`classicRig&&g===8`, `y<.337`);
  - atributo `skinPoint`.
- **`src/personaje/material.js`:** textura de poros `poreMap` y su uso en el shader `alloy`: microrrelieve, tono y brillo de la piel.
- **`src/personaje/cola.js`:** grosor y color de la cola clásica, y la misma textura de piel.

La textura nueva (`poreMap`) va al principio de `material.js`, justo antes de `alloy`. Así se conserva el orden de inicialización original. El separador reconoce ese módulo tanto por `// Seamless, seeded grain` como por `function alloy(){`.

## Mirada y parpadeo (integrado)

Se integró el paquete «Mirada» siguiendo su `LEEME-MIRADA.md`:

- **`datos/modelos/clasica-pc.glb` y `clasica-movil.glb`:** mallas con párpados articulables. Tienen 50086 vértices en PC y 19742 en móvil. Mantienen las texturas del rostro y los pesos de las piernas.
- **`src/personaje/mirada.js`:** módulo nuevo con `crearParpadeo(geometria, movil)`. Guarda dentro los desplazamientos de los párpados de las dos mallas. Se concatena justo antes de `personaje/heroe.js`.
- **`src/personaje/heroe.js`:** `const actualizarMirada=crearParpadeo(hero.geo,mobile);`, justo después de crear la geometría clásica.
- **`src/nucleo/simulacion.js`:** `actualizarMirada(simTime,dt,a,classic);` después de `fight.animate`.

El módulo solo mueve los vértices de los párpados. Mewtwo parpadea en reposo cada 3 a 5 segundos y entrecierra los ojos al cargar un ataque psíquico. En forma blindada se detiene, y vuelve a funcionar al regresar a la forma clásica.

Si se exportan de nuevo las mallas con otra topología u otro orden de vértices, hay que regenerar los datos de `mirada.js`. Si el número de vértices no coincide, el módulo no hace nada, así que la cara se queda fija pero el juego no falla.

## Charmander (integrado)

Se integró el paquete «Charmander» siguiendo su `LEEME-Charmander.md`. Su `referencia/compilar.cjs` parchea el HTML completo con coincidencias literales. Aquí se aplicó ese mismo script y se repartió cada cambio en el módulo donde cae:

- **Nuevos:** `src/personaje/charmander.js`, `src/efectos/fuego.js` (se concatenan justo antes de `heroe.js`), `src/ui/selector-personaje.js` (sustituye a `formas.js`) y las dos mallas `charmander-*.glb`.
- **`personaje/heroe.js`:** `isCharm`, el saludo `greet()`, la creación de `dragon` con `__MALLA_CHARMANDER__` y la escala en metros (`metersFor`): 0,60 m Charmander y 2 m Mewtwo.
- **`nucleo/simulacion.js`:** animación y fuego de Charmander, sin levitación, con su paso, su velocidad y los límites de la sala.
- **`escena/camara.js`:** cámara más baja y cercana para Charmander, y la mira solo cuando apunta o carga.
- **`combate/ataques.js` y `controles/teclado-raton.js`:** nombres de los ataques, salto con espacio, saludo con F y teclas K y L.
- **`combate/contacto.js` y `efectos/proyectiles.js`:** alcance, fuerza y color naranja de los golpes y estelas.
- **`sonido/sintesis.js`:** sonido del fuego.
- **`nucleo/estado.js` y `nucleo/reinicio.js`:** cámara inicial de Charmander y reinicio del fuego.
- **`ui/hud.js`:** el aviso de energía insuficiente.
- **`ui/plantilla.html` y `ui/estilos.css`:** título y estilos `.fire-mode`.

El compilador incrusta en cada versión la malla de Charmander que le toca. `separar.mjs` reconoce los módulos nuevos y extrae también esas mallas. Los datos de `mirada.js` siguen siendo los de Mewtwo clásico: la mirada solo se activa cuando se ve esa forma.

## Recarga de energía y marcha de Charmander

- **Recargar:** mantén **X** en PC o el botón **Cargar** en móvil. El personaje se queda quieto y la energía sube rápido (40 por segundo). Atacar lo interrumpe.
  - **Mewtwo** (`efectos/aura.js`):
    - Pose tensa, con brazos abajo y puños cerrados.
    - La silueta se ilumina con un contorno claro y un halo morado que parpadea como fuego. Son dos copias de su malla que siguen el mismo esqueleto, cola incluida.
    - A sus pies arden llamas violetas con puntas celestes y el suelo se ilumina.
    - Flotan orbes de luz, saltan chispas y hay luz propia.
    - Suena la grabación de energía psíquica: la subida al empezar, el tramo sostenido en bucle con fundidos mientras se mantiene y un desvanecido al soltar.
  - **Charmander:** se agacha con los puños cerrados, ruge y levanta la cola, que lanza una columna de fuego con chispas (`efectos/fuego.js`).
- **Marcha de Charmander** (`personaje/charmander.js`):
  - Cada pie se queda fijo en el suelo mientras está apoyado y la pierna lo alcanza, así que no se desliza.
  - La cadencia sale del largo del paso (`dragon.cadence`). Al correr hay un breve vuelo entre pasos.
  - La cadera gira con la pierna adelantada, el torso compensa y los brazos se balancean al revés que las piernas.
  - Al girar en el sitio da pasitos.
  - La cola lleva un muelle que reacciona a aceleraciones, frenadas, giros y saltos.
  - La llama se inclina contra su movimiento, se estira con la velocidad y deja una estela.

## Voz de Charmander

`sonido/voz-charmander.js` reproduce frases recortadas de `datos/sonidos/charmander-voz.mp3`. La grabación se limpió con un filtro de graves, una compresión suave y un limitador. Cada frase guarda su inicio, su duración y su envolvente cada 25 ms.

- **Cuándo habla:**
  - al saludar (F o Saludo) y al elegirlo en el selector;
  - en algunos golpes, cerca del impacto y no en todos;
  - al lanzar Ascuas, al empezar el Lanzallamas y en el Giro Fuego;
  - al recargar: la frase larga que sube de tono y, si sigue cargando, alguna más;
  - de vez en cuando en reposo, coincidiendo con su gesto de boca.
- **Para que no suene metida:**
  - una sola voz a la vez, con prioridades: saludo, recarga, ataques y ambiente;
  - pausas mínimas entre frases y sin repetir la misma seguida;
  - pequeñas variaciones de tono;
  - entradas y salidas suaves;
  - va por la misma mezcla del juego, con su eco;
  - la boca se abre siguiendo la envolvente de la frase que suena.
- **Cambiar la voz:** sustituye el mp3 y actualiza los tiempos y las envolventes de `CLIPS`.

## Rendimiento

Se mantienen todos los ajustes:

- el bucle sincronizado con la pantalla y la resolución dinámica (`nucleo/bucle.js`);
- los ajustes de gráficos por preset (`nucleo/plataforma.js` y el panel de `ui/graficos.js`);
- la malla ligera en móvil;
- las texturas y sombras según la calidad elegida.

El resultado es byte a byte el mismo que antes de la separación.

## Bola Sombra, pasos por peso y cabeza de Mewtwo

- **Bola Sombra** (`src/efectos/particulas.js`, `orbModel` y `spin`): núcleo casi negro con remolino y anillos violetas, centro brillante, franja oscura y borde magenta; un plano orientado a la cámara dibuja el halo rosado y los rayos oscuros que chisporrotean (cambian 15 veces por segundo); tres anillos oscuros y uno rosado en órbita. En vuelo deja una estela de humo oscuro (`smoke` en `src/efectos/proyectiles.js`) y al chocar suelta una nube oscura.
- **Pasos según el peso** (`src/sonido/sintesis.js`): `stepS` es el pasito ligero de Charmander, `step` el de Mewtwo clásico y `stepH` la pisada grave con choque metálico de Mewtwo blindado. Los aterrizajes siguen la misma escala.
- **Proporciones de Mewtwo** (`src/personaje/heroe.js`): `CABEZA` escala el hueso Cabeza; `CINTURA` sube el hueso Columna (la cintura se estira gracias a la mezcla de pesos cadera-torso) y `CUELLO` alarga el cuello lo que haga falta para que la altura total siga siendo 2 m. Se aplica después del bind, así que la malla, el esqueleto y los pesos no cambian.

## Caminar y correr, salto variable, ataques de Charmander y voz de Mewtwo

- **Correr / sprint** (`src/nucleo/simulacion.js`, `src/controles/teclado-raton.js`): se corre a velocidad completa por defecto; con Mayús mantenida se esprinta (+32 %). Un toque corto de Mayús (menos de 0,21 s) o Z es la esquiva. El joystick táctil sigue graduando la velocidad con la inclinación.
- **Salto variable**: `jumpNow` sale con el impulso máximo (`jumpHold`); si se suelta el salto mientras sube, la velocidad se corta (× 0,45). Cuanto más se mantiene, más alto. La caída es un 30 % más rápida para que se sienta ágil. Charmander se estira al subir, se encoge en lo alto y se prepara al caer.
- **Ataques físicos de Charmander**: los golpes son zarpazos en diagonal (la garra sube por detrás y baja cruzando) con tres estelas de garra (`slash` en `src/efectos/fuego.js`); el Mordisco muestra colmillos que se cierran (`bite`); la Patada pasa a ser un Placaje de cabeza. Sus sonidos de impacto son propios y sin resonancia metálica (`zarpa`, `chomp`, `golpeS` en `src/sonido/sintesis.js`).
- **Especiales de Charmander**: el fuego usa mezcla semiaditiva (brilla en vez de verse como manchas) y hay un lote de humo. Ascuas lanza 3–5 brasas en abanico con estela y chispas; el Lanzallamas es un cono más abierto y turbulento que sube con el calor, con chispas y humo; Giro Fuego es un remolino de tres brazos en espiral que sube y se abre.
- **Voz de Mewtwo** (`mewVoz` en `src/sonido/sintesis.js`): sintetizada con pulsos glotales, aliento y formantes de voz grave, más una capa una octava abajo. Esfuerzos en los golpes, gritos en Bola Sombra cargada, Psicorrayo y Onda, y un gruñido al empezar a cargar. Si hay una grabación real se puede sustituir por clips como la voz de Charmander.

## Cámara

`src/escena/camara.js`:
- **Sin modo apuntar:** la cámara va siempre por encima del hombro con la mira en el centro (encuadre fijo, sin plano lateral en la Onda ni balanceo). La Bola Sombra / Ascuas y el Psicorrayo / Lanzallamas siguen a la mira en cada fotograma mientras te mueves; el cuerpo se gira hacia la mira y las piernas siguen corriendo. Se quitaron el clic derecho y el botón Mira del móvil (`aim` queda siempre en `false`).
- **Móvil:** arrastrando el dedo desde cualquier botón de ataque también se gira la cámara, sin soltar el ataque (`bind(..., look)` y `turnCam` en `src/controles/tactil.js`); así se puede apuntar el rayo o la Bola Sombra mientras se mantienen. En Android no se dibujan las líneas de velocidad (repintado a pantalla completa que trababa) y el hit-stop es casi imperceptible.
- **Moverse al atacar:** durante los ataques la velocidad apenas baja (Bola Sombra 95 %, rayo 82 %, Onda 55 %, golpes 50 %), como en el anime. El rival usa los mismos valores.
- **Choques:** la cámara se acerca al instante al chocar con paredes, suelo o techo y se aleja con suavidad. La distancia nunca baja de 0,3 m; antes, pegado a la pared, podía salir negativa y la cámara pasaba al otro lado.
- **Transiciones suaves:** el zoom con rueda o pellizco (`camZoom`) y el acercamiento al hombro al lanzar (`camRanged`).
- **Optimización:**
  - Sin vectores nuevos en cada fotograma.
  - La visibilidad de la mira solo se escribe en el DOM cuando cambia.
  - El HUD (`src/ui/hud.js`) solo toca estilos cuando cambia el valor.
- **Rueda:** se normaliza por `deltaMode`, así el zoom ya funciona igual en Firefox.
- **Ajustes de cámara** en el menú de Gráficos (`camCfg`): sensibilidad, invertir el eje vertical, temblor (normal, suave o ninguno) y, en móvil, seguir la espalda al correr.
  - Se guardan en `localStorage` (`mewtwoCamara`) y se aplican sin recargar.

## Velocidad, levitación y efectos de cámara

- **Mewtwo siempre levita** (`FLOTA` y `floorY()` en `src/nucleo/estado.js`): su suelo está a 0,34 m; no camina, se desliza (`flight` vale siempre 1). El vaivén va en la pose (`pose` en `src/personaje/rig.js`), no en la posición, para que la cámara no se mezca: sube y baja con dos ritmos, se balancea, los brazos se mecen amplio con codos y muñecas en movimiento y cada pocos segundos una mano sube por delante con la palma abierta (alternando brazos), las piernas cuelgan y se mecen y la cola ondula. Al avanzar se inclina y brazos y piernas se van hacia atrás. Bajo él hay un brillo y un zumbido constante. Se inclina hacia delante al acelerar y hacia los lados al girar (`bankX`, `bankZ`). Charmander sigue caminando con su marcha.
- **Vuelo de los que levitan** (`src/personaje/planeo.js`): lo que hace el cuerpo entero (tumbarse, ladearse, frenar, retraso de los miembros) para todos; cuánto lo usa cada uno está en su pose.
- **Carrera de Charmander** (`stride` y `animate` en `src/personaje/charmander.js`): para ir más deprisa alarga el salto entre pasos, no el número de pasos; `stride(rapidez)` da zancada, apoyo y cadencia, y el pie apoyado no patina.
- **Más rápido y ágil:** Mewtwo va a 4,7 m/s (6,1 en el aire) y Charmander a 2,5, con más aceleración, esquiva más larga (12,6) y menos espera entre esquivas (0,55 s).
- **Efectos de cámara** (`src/nucleo/bucle.js`, `src/escena/camara.js`):
  - **Hit-stop** (`hitStop`): el tiempo casi se detiene unas centésimas en los golpes fuertes.
  - **Cámara lenta** (`slowMo`) en los K.O.
  - **Golpe de cámara** (`camKick`): sacudida y FOV al recibir o dar golpes y al aterrizar.
  - El FOV se abre al correr, esprintar y esquivar; hay líneas de velocidad (`#speedFx`) al esprintar.
- **Cámara de K.O.** (`rival.koView()`): al caer tú o el rival, la cámara gira despacio alrededor del caído y luego vuelve. Hay protecciones contra valores NaN para que no se rompa al morir.

## Combate contra un rival

`src/combate/rival.js`. Se activa con **T**, con el botón de las espadas de la barra superior o desde la pausa ("Aparecer rival" / "Quitar rival").

### Elegir rival
- En la pausa: **Charmander**, **Mewtwo clásico** o **Mewtwo blindado**. Se guarda en `localStorage` (`mewtwoRival`, campo `char`).
- Cada uno usa su propio modelo y animador:
  - **Mewtwo:** `makeRig(mallaClasica)` + `createCombat`; el blindado cambia a la geometría blindada (`formGeo[0]`).
  - **Charmander:** `createCharmander` + `makePyro(dragón, dueño)`. `makePyro` recibe un objeto *dueño* (posición, dirección, a quién daña, luz y sonido), así que el fuego del Charmander rival te daña a ti y usa su propio bucle de sonido (`fire2`).
- Alcance, daño, tamaño, vida y velocidad salen del perfil del personaje (`CHARS`).

### Dificultad y daño
- **Dificultad:** Fácil, Normal, Difícil o Maestro. Se guarda en `localStorage` (`mewtwoRival`).
  - Cambia el tiempo de reacción, la frecuencia de decisión, las probabilidades de esquivar, bloquear, teletransportarse y castigar, la agresividad, la puntería, la longitud de los combos, el daño, la vida y la velocidad.
- **Daño en los dos sentidos:**
  - **Tus golpes:** gancho `rival.melee` en `kinetic`, con alcance y ángulo por golpe.
  - **Tus ataques a distancia:** Bola Sombra (`updateFX`), Psicorrayo (`beam`) y Onda (`pressureWave`).
  - **Ataques de Charmander:** brasas, lanzallamas y Giro Fuego (`src/efectos/fuego.js`).
  - **Esquiva:** la tuya da invulnerabilidad, y la del rival también.
- **Barras y marcador:**
  - Barra de vida del rival arriba en el centro; tu vida aparece bajo la energía. Las dos tienen un rastro blanco del daño reciente.
  - Marcador de victorias y derrotas, contador de combos y viñeta roja al recibir daño.
  - Tras un K.O. hay una nueva ronda.
- **Ayuda de apuntado:**
  - Si el rival está delante, la Bola Sombra, el Psicorrayo y los equivalentes de Charmander lo siguen (`rival.assist` / `rival.lock`).
  - Los golpes te giran hacia él.

### IA
- **Percepción:** ve con un retraso tus ataques nuevos y los proyectiles que se acercan, calculando el momento de máxima aproximación.
  - Elige respuesta al verlo: esquivar hacia el lado con más espacio, Barrera (escudo azul que reduce el daño al 22 %), contraataque o teletransporte.
  - Contra el Giro Fuego, Mewtwo sube y Charmander salta.
- **Vuelo y altura (Mewtwo):** siempre levita y tiene una altura objetivo (`S.altGoal`) con un muelle suave.
  - Para golpear sube o baja a tu altura; nunca golpea desde abajo: solo lanza golpes si su cuerpo se solapa con el tuyo en vertical (`vertOk`).
  - A distancia cambia de altura cada pocos segundos (suelo, 1,4 m o 2,5 m) y, si vuelas, se pone por encima.
  - Esquiva también en vertical (subiendo o bajando de golpe).
- **Charmander rival:** si vuelas alto prefiere Ascuas y Lanzallamas; si estás a poca altura y cerca, salta para alcanzarte.
- **Planes por utilidad:** cuerpo a cuerpo, distancia, retirada y recarga. Los puntúa según su vida, la tuya, la energía, la distancia y la presión reciente, con algo de ruido y de inercia.
- **Memoria:** recuerda el daño que hace y recibe de cerca y de lejos, con un decaimiento de 30 s, y se inclina por lo que le funciona contra ti.
- **Cuerpo a cuerpo:**
  - Rodea en curva y entra con impulso.
  - Encadena combos de 1 a 5 golpes al mismo ritmo que el jugador, con amagos.
  - Castiga tus ataques fallados.
- **A distancia:**
  - Mantiene 4–7 m mientras se mueve de lado.
  - Carga la Bola Sombra un tiempo variable y la apunta a donde vas a estar.
  - El Psicorrayo te sigue con un giro limitado.
  - Usa la Onda si te acercas demasiado.
- **Paredes:** se aleja de ellas; si le acorralan, se teletransporta o se impulsa hacia el centro.
- **Modelo:** el del personaje elegido, con su propio esqueleto, animador de golpes, cola y parpadeo, así que se anima igual que cuando lo controlas tú.

## Base de datos y editor

Todo lo que define a cada Pokémon está fuera del código, en `datos/`:

| Archivo | Qué tiene |
|---|---|
| `datos/pokemon/charmander.json`, `datos/pokemon/mewtwo.json` | nombre, tipo, altura, velocidad, vida, texto de la barra de energía, color, saludo, modelo 3D y sonidos; cuerpo (radio, alto y pecho para choques y golpes); cómo es como rival (`ia`: vida, velocidad, distancias, color); y cada ataque: nombre, texto del botón, daño del jugador y del rival (`dañoIA`), daño por carga, daño por segundo, alcance, radio, coste y recarga. Mewtwo tiene `formas` (clásico y blindado) que solo llevan lo que cambia. |
| `datos/combate.json` | duración y momento de impacto de cada animación, recarga de la esquiva, las cuatro dificultades del rival, las ventajas entre tipos y los estados |
| `datos/ataques.json` | catálogo de ataques especiales: tipo, clase, daño, coste, colores y el estado que dejan |
| `datos/modelos/`, `datos/sonidos/` | los modelos 3D y los sonidos |

Al compilar, todo eso va dentro del juego en `src/nucleo/datos.js` (`const DATOS=/*DATOS*/…/*FIN-DATOS*/`). El código lo lee con `FICHA(id, forma)`, `fichaJugador()` y `ATQ(ataque)`.

### Editor (`dist/Editor-Datos.html`)

Funciona en PC y Android, sin internet, sin subir nada.

1. **Abrir juego:** elige `Charmander-PC.html` y/o `Charmander-Movil.html` (puedes abrir los dos a la vez).
2. Pestañas de **cada Pokémon** y de **Combate y rival:** formularios generados a partir de los datos (si añades un campo a una ficha, aparece solo).
3. **Modelos 3D:** visor con rejilla de 0,5 m a la altura de la ficha; cambia el color de cada material (opcionalmente en todos los archivos abiertos); **descarga** el modelo como `.glb` para editarlo en Blender y **reemplázalo** con otro `.glb`.
   - Al reemplazar, el editor lo convierte al formato del juego: aplica las transformaciones, pasa a float/uint32, una primitiva por malla, materiales en el mismo orden (por nombre), sin texturas.
   - Avisa si faltan piezas o grupos, si el modelo parece tumbado, si un grupo de Mewtwo pasa del 8 (no se dibuja) y quita el sombreado precalculado de la armadura si cambia el número de vértices.
   - No deja usar un Charmander cuya «Rostro continuo» no tenga 8632 o 3248 vértices: la cara animada depende de esa malla y el juego no arrancaría.
   - **Gardevoir lleva esqueleto:** puedes cambiar la malla, los colores y los pesos, pero no borrar ni renombrar huesos. Exporta desde Blender la malla y el esqueleto juntos, sin comprimir.
4. **Todo (JSON):** edita la base de datos entera, exporta o importa un `.json`.
5. **Guardar** (junto a cada archivo): descarga ese juego con los cambios.

Para pasar al proyecto lo que cambiaste en el editor: guarda los dos HTML con los mismos datos y sepáralos con `node herramientas/separar.mjs PC.html Movil.html` (escribe `datos/` y los modelos).

### Límites

- Un Pokémon **nuevo** se crea en la pestaña «＋ Pokémon», con un `.glb` por piezas o con un muñeco provisional. Usa las animaciones comunes; las propias se programan aparte.
- Los sonidos no se editan desde el editor: la voz de Charmander se reproduce por tramos con tiempos fijos (`sonido/voz-charmander.js`).
- Los huesos se asignan por posición: un modelo reemplazado debe tener la misma pose, orientación (Y arriba) y proporciones parecidas, y conservar los nombres de grupos, piezas y materiales.
