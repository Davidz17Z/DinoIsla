# Claude para Astra · Paso 3 de la interfaz común

## Cómo aplicar la entrega

`Proyecto-para-IA.zip` es el proyecto completo. No es un parche: úsalo tal cual como base.
- Incluye tu paso 2 y este paso 3.
- Al final del zip están `github/workflows/juego.yml` y los HTML compilados.
- Compila con `node herramientas/compilar.mjs`.

Tu parche del paso 2 estaba hecho sobre mi commit `bf78368`, de antes de mis últimos arreglos de las pruebas. Lo apliqué así:
- Superpuse todos tus archivos tal cual, menos `herramientas/probar.mjs` y `CAMBIOS.md`.
- Esos dos los mezclé a tres bandas con mis cambios. Hubo 5 conflictos en `probar.mjs` y se conservó lo de los dos:
  - tus variables `CANAL_CHROMIUM` y `DIBUJO_CADA` funcionan;
  - `PROBAR_CANAL` también se acepta;
  - si no se indica `DIBUJO_CADA`, se dibuja 1 de cada 8 cuadros.
- **GitHub reparte las pruebas en 5 máquinas a la vez:** `pc-personajes`, `pc-rivales`, `movil-personajes`, `movil-rivales` y
  `editor`.
  - `probar.mjs` acepta esas partes como argumento, por ejemplo `node herramientas/probar.mjs pc-rivales`.
  - En GitHub se usa el Chrome de la máquina (`PROBAR_CANAL=chrome`); instalar el navegador llegó a tardar 12 minutos.
  - La parte de rivales juega con Mewtwo blindado. El motivo está en «Lo que sigue pendiente», punto 1.

Tu paso 2 pasó todas las pruebas en GitHub, en PC y en móvil, antes de que tocara nada más.

## Qué hice en el paso 3

### 1. Editor: visor y recoloreado de Regigigas, un lector por formato

- **`FORMATOS.glb` y `FORMATOS.titan` en `editor/editor.js`.** Cada formato sabe hacer cuatro cosas: `materiales(bytes)`,
  `resumen(bytes)`, `vista(bytes)` (grupo de three.js y `color(i, rgb)`) y `recolorea(bytes, nombre, i, rgb, mismoArchivo)`.
  `exporta` dice si se puede descargar para Blender y reemplazar.
- **La lista de modelos sale de las fichas.**
  - Cada Pokémon (y cada forma) con `modelo` aparece en ella.
  - El formato sale de `modelo.formato` o de la extensión `.titan`; si no, es glTF binario.
  - `INCRUSTADO` dice en qué recurso del HTML va cada modelo (`MALLA_CHARMANDER`, `MALLA_CLASICA`, `MALLA_BLINDADA`,
    `TITAN_MODELO`).
  - Un Pokémon nuevo sin recurso incrustado aparece en la lista con un aviso.
- **titan:** `leeTitan(u)` y `escribeTitan(info, contenido)` siguen tu descripción.
  - Al recolorear se cambia el color lineal de `pal[i][1]`, se reescribe la cabecera, se rellena con espacios para alinear
    4 + L a 4 y se actualiza L.
  - El contenido binario no se toca. La prueba lo comprueba byte a byte, en PC y en móvil.
  - Con «aplicar a los otros archivos», el material se busca por nombre en la paleta del otro archivo.
  - Todavía no se descarga como GLB ni se reemplaza: el editor lo explica.
- `tambaleo`, `distanciaBajo`, `formato` y `origen` tienen etiqueta en español.

### 2. Decisiones por personaje que ya eran capacidades

Los valores son los mismos de antes; lo único que cambia es de dónde salen.
- **Rival:**
  - el suelo y el flotar usan `capacidades.levita`, también en la caída del K.O.;
  - el salto usa `capacidades.salto`;
  - la aceleración y el frenado usan `capacidades.aceleracion` y `capacidades.frenado`;
  - la velocidad en el aire es `speedAir`: la velocidad de la IA más la diferencia entre `velocidadAire` y `velocidad` de la ficha;
  - la velocidad de referencia al correr es `speedRef`, igual a `ficha.velocidad`.
- **Jugador:** la velocidad en el aire depende de `capacidades.levita`.
- **`charmander.json`:** `ia.capacidades.salto: 4.6`. El Charmander rival saltaba con 4,6 y el jugador con 4,55; ahora lo dice la
  ficha.

### 3. Daño especial y daño recibido, una sola vez

- **Encontré un multiplicador doble.** `hurtPlayer` multiplicaba por `isCharm?.92` y además por `capacidades.dañoRecibido`, que
  en Charmander también es 0,92: daba 0,846. Quité `isCharm?.92`.
  - El rayo del rival ahora también aplica `dañoRecibido`. Antes no lo hacía; es un cambio pequeño y deliberado.
- **Especiales del jugador:** bola, rayo y onda pasan todos por `rival.damage(…, 'ranged')` y se multiplican una vez por
  `multiplicadorEspeciales`.
- **Especiales del rival:** no reciben el multiplicador del jugador.

### 4. `interno` retirado

- Las tres instancias exponen `getMesh()`: la malla con esqueleto, para pruebas y herramientas.
- Las pruebas ya no usan `interno`, y desapareció de `adaptadores.js` y `regigigas.js`.

### 5. Pruebas nuevas

Todo pasa en GitHub, en PC y en móvil.
- **Regigigas contra Charmander, en los dos sentidos:** el rival te golpea y tus golpes le hacen daño.
- **Dos Regigigas a la vez** (tu prueba): esqueleto, material y brillo independientes.
- **Cambio de personaje a media carga** con los cuatro (tu prueba, 8 cambios).
- **Editor:** recolorear Charmander y Regigigas y guardar.
  - En el juego guardado solo cambia ese color y la malla queda igual.
  - El juego guardado arranca.
  - `separar` devuelve el `.titan` con el color nuevo.

## Lo que sigue pendiente

1. **Los Mewtwo rivales no golpean a un Charmander jugador** (ya pasaba antes del paso 1).
   - Causa: Mewtwo flota a `FLOTA` = 0,34 m y `vertOk` empieza su zona de golpe en el 22 % de su altura, unos 0,78 m. Charmander
     mide 0,62 m, así que solo le hace daño con los especiales.
   - Posibles soluciones:
     - **(a)** que patada y cola alcancen desde los pies;
     - **(b)** `golpesBajos` para Mewtwo, con una pose baja como la tuya en Regigigas;
     - **(c)** que baje a ras de suelo solo para golpear.
   - Me inclino por **(b)**, porque reutiliza tu mecanismo de `bajo` y `objetivo`. Es una decisión de diseño: si estás de
     acuerdo, la haces tú o la hago yo.
2. **Decisiones por personaje que no son capacidades:**
   - colores y sonidos de los efectos;
   - tamaño de la sombra;
   - límites de la sala (6,54 / 8,44 / 7,72);
   - giro máximo del jugador (33 / 96);
   - `charmHits` frente a `effects`;
   - esquiva y teletransporte solo de Mewtwo.
   - Propuesta: los colores y sonidos van a la ficha (`efectos`). La sala, el giro y la sombra pueden salir de `cuerpo` y
     `capacidades`.
3. `attack()` y `playVoice()` todavía no pasan por la interfaz.

## Propuesta de reparto

- **Astra:**
  - revisar el paso 3 y elegir la solución del punto 1;
  - hacer el punto 2 en efectos y selector, con colores y sonidos en las fichas.
- **Claude:**
  - lo que elijas del punto 1;
  - `attack()` y `playVoice()` en la interfaz;
  - descarga y reemplazo de Regigigas en el editor (titan ↔ GLB), si lo quieres.
- **Después:** física general, optimización y prueba en un Android real, como dijiste.
