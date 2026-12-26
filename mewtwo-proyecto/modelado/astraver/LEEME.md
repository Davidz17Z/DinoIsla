# Astraver «Pantera 03»

El cuerpo y las animaciones de Astraver que usa el juego son de Astra (26 de diciembre de 2026), hechos sobre el modelo anterior.

- `Astraver.glb`: el editable, en metros, con 39 acciones. Para trabajar en Blender.
- `datos/modelos/astraver-pc.glb` y `astraver-movil.glb`: los que carga el juego, con 12 clips cada uno. **No se regeneran con `herramientas/arma-astreo.mjs astraver`**: eso devolvería el cuerpo de antes.
- `src/personaje/astreo.js` (`leerClips`, `andarAstraver`): lee los clips y los mezcla con la animación calculada. Todo lo que no tiene clip (saltar, nadar, atacar con poder, saludar, caer) sigue calculado.

Qué clip toca y cuándo:

| Situación | Clip |
| --- | --- |
| Explorando, según la velocidad (cortes en 1,2, 2,15 y 3,65 m/s) | `Caminar`, `Trotar`, `Correr`, `CorrerRapido`, a cuatro patas |
| Pasar de pie a cuatro patas y al revés | `Guardia_Caminar`, `Guardia_Correr`, `Caminar_Guardia`, `Correr_Guardia` |
| Peleando, quieto | `Guardia_Reposo`; con la defensa puesta, `Guardia_Defensa` |
| Primer y segundo golpe del combo | `Golpe1_Puno`, `Golpe2_Puno`; el impacto cae cuando pega el golpe de verdad |

Lo añadido al integrarlo en la aventura:

- `c.quieto` y `c.defensa` (los pone `aventura/combate/vista/actores.js`): la guardia solo sale cuando el cuerpo no está en otra cosa, para que no se sume a la postura de un ataque o de una esquiva.
- `pisaAstral`: el punto del ciclo en que se posa cada pata, medido en los clips. De ahí salen el sonido y el polvo de las pisadas. Si cambian los ciclos, hay que volver a medirlo.
- `acerca`: cambia de una postura a otra poco a poco desde el cuadro anterior, para que ningún hueso dé la vuelta de golpe.
- `inclinarAstral`: el cuerpo sigue la cuesta y se tumba en las curvas.

Si llega otro modelo: mismos 26 huesos y nombres, mismo orden de zonas de color y los datos de los ojos en `extras`.

Forma base generada con Meshy, CC BY 4.0. Adaptación, esqueleto y animaciones del proyecto.
