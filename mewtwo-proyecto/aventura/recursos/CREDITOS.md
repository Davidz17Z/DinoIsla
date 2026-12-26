# De dónde sale lo que hay en esta carpeta

Esta lista también se ve dentro del juego (Pausa → Créditos): si cambias algo aquí, cámbialo en `aventura/creditos.js`.

| Archivos | Qué son | De quién y con qué licencia |
| --- | --- | --- |
| `suelo-*`, `plantas-*`, `corteza-*` (`.webp`) | Dibujos del suelo, las hojas y la corteza | Hechos para este juego con Blender. Guiones en `modelado/bosque/` |
| `luz-*.webp` | Dónde da el sol en el suelo del bosque y cuánto cielo se ve desde cada punto | Calculados con los árboles del propio juego (`herramientas/hornea-luz.mjs`) |
| `musica-*.mp3` (menos las de los jefes) | Las dieciséis piezas de música | Compuestas para este juego (`modelado/bosque/musica.py`). Suenan con el banco de instrumentos MuseScore General, de S. Christian Collins, basado en FluidR3 de Frank Wen (licencia MIT) |
| `musica-jefe-*.mp3` | La música del combate final de prueba | Del autor del juego (hecha con Astra). Lleva notas de trompeta «Trumpet single notes», de MTG (https://freesound.org/people/MTG/packs/20232/), editadas, afinadas y puestas en bucle. Licencia Creative Commons Reconocimiento 3.0: https://creativecommons.org/licenses/by/3.0/. Para la pelea se partió en trozos, se cambió el volumen y el timbre y se guardó a varias velocidades con `modelado/musica/jefe.py` (Rubber Band); no se le añade ningún sonido |
| `musica-cielo-*.mp3` | Otra música de combate final | Del autor del juego (hecha con Astra). Partida en trozos y guardada a varias velocidades con `modelado/musica/jefe.py` (Rubber Band); no se le añade ningún sonido |
| `viento`, `hojas`, `arroyo`, `orilla`, `salto`, `paso-*`, `pajaro`, `aves-*`, `vendaval`, `lluvia`, `ventisca`, `pelea-*`, `chorro-*` (`.mp3`) | Grabaciones de viento, agua, lluvia, pasos, pájaros, fuego, piedra y golpes | Del juego 0 A.D., © Wildfire Games (http://www.wildfiregames.com/). Cortadas, mezcladas y convertidas en bucles para este juego (`modelado/bosque/sonidos.py` y `golpes.py`) |

Las grabaciones de Wildfire Games, y estas versiones modificadas, tienen la licencia Creative Commons Reconocimiento-CompartirIgual 3.0:
http://creativecommons.org/licenses/by-sa/3.0/. Quien las reparta tiene que nombrar a Wildfire Games, poner los dos enlaces y mantener la misma licencia.
