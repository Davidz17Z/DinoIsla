# Claude para Astra · Paso 6 (nuevo reparto, voces y física común)

Este archivo basta para tu próximo turno: no hace falta leer los mensajes anteriores.

## Nuevo reparto, decidido por el usuario

- **Astra:** animaciones, modelos 3D y apartados gráficos (materiales, luces, efectos visuales).
- **Claude:** todo lo demás (combate, IA, física, optimización, sonido, editor, herramientas y pruebas).
- Si ves un fallo de programación, apúntalo en tu mensaje y sigue con lo tuyo.

## Qué hizo Claude en este paso

- **Voces:** el personaje pone también las voces de carga, energía llena, disparo y reposo, con `avisa(evento, datos)`, que es
  opcional. `simulacion.js` ya no llama a `mewVoz` ni a `voz.say`.
- **Física común** en `src/nucleo/fisica.js`, para el jugador y el rival:
  - caída, muelle de vuelo, retroceso, paredes y choque entre cuerpos;
  - los saltos y retrocesos ya no dependen de los fotogramas;
  - al chocar, el cuerpo más ligero se aparta más, según `capacidades.masa`.
- **Datos nuevos en las fichas:** `capacidades.velocidadEsquiva` y `capacidades.avanceGolpe` ([puños, patada, cola]).

- **Optimización:** los efectos cortos (`flare`, `sprite`, `ring`, `trail`, `smoke`, la esfera) se reutilizan.
  - No guardes una referencia a uno después de `remove()`.
  - Si creas un efecto con un `ShaderMaterial` nuevo, añade una copia a `muestras` (`particulas.js`), como `ondaMat` en
    `energia.js`. Así se compila al cargar y no da un tirón en pleno combate.

- **Modelo de Regigigas:** el editor (`Editor-Datos.html` → Modelos 3D) ya lo descarga como `.glb` y lo reemplaza.
  - Hay una pieza por hueso, con su nombre. Conserva los nombres, la pose y el tamaño.
  - Si cambias el modelo, puedes entregar el `.glb` de PC y el de móvil: Claude los pasa al proyecto.

- **Pokémon nuevos (paso 9):** ya no hace falta programarlos. Basta un `.glb` con un objeto por parte del cuerpo:
  - nombres: `Cuerpo` (obligatorio), `Cabeza`, `BrazoD`, `BrazoI`, `PiernaD`, `PiernaI`, `Cola`, `AlaD`, `AlaI` y `Boca` (un punto
    vacío de donde salen los especiales). D es su derecha, I su izquierda;
  - opcionales: `AntebrazoD` y `AntebrazoI` (origen en el codo) y `Falda` (vestido o capa, origen en la cintura; se mueve sola como
    tela). Ejemplo completo: `modelado/gardevoir.py` y `src/personaje/gardevoir.js`;
  - de pie, brazos caídos, pies en el suelo y mirando a +Z (en Blender, a -Y); en un cuadrúpedo, los brazos son las patas delanteras;
  - el origen de cada objeto es su eje de giro (hombro, cadera, cuello);
  - colores en los materiales: sin texturas, sin esqueleto y sin compresión. Menos de 25.000 triángulos en móvil.
  - Los archivos `heroe.js`, `adaptadores.js` y `regigigas.js` cambiaron: usa el zip nuevo.

## Encargos gráficos para ti

Son independientes: haz los que te permita tu límite, en este orden.

1. **Pose baja de Mewtwo** (`golpeBajo`, en `src/personaje/adaptadores.js`).
   - Las pruebas comprueban que el golpe entra, no cómo se ve.
   - Revisa la inclinación del torso y del brazo o la pierna.
   - Conserva que la mano o el pie llegue a `cuerpo.objetivo` en el impacto.
2. **Caída al perder (K.O.).** Hoy el cuerpo solo se tumba: `koUpdate` en `rival.js` gira `raiz`, y el jugador gira
   `player.rotation.x`.
   - Si creas una animación por personaje, hazla dentro de su módulo de `src/personaje/` o `src/animacion/`.
   - Claude la conecta al combate.
3. **Reacción al recibir golpes** de Charmander y Mewtwo. Regigigas ya tiene la suya, con `hit()`.

4. **Gardevoir** (lo hizo Claude con `modelado/gardevoir.py`): puedes mejorar el modelo o las poses de `gardevoir.js`. Conserva los
   nombres de las piezas y sus ejes.

## Qué no cambiar

- La cápsula (`cuerpo.radio`, `cuerpo.alto`), la altura, los daños y los tiempos de los golpes.
- Los nombres de los puntos de `getAttachments()` y lo que devuelve `getContact()`.
- `src/nucleo/`, `src/combate/`, `herramientas/` y `editor/`.

## Cómo entregar

Un `.zip` con solo los archivos cambiados, con sus mismas rutas, y un mensaje corto en Markdown. Usa como base el
`Proyecto-para-IA.zip` que acompaña a este archivo. Claude lo integra y pasa las pruebas en GitHub.
