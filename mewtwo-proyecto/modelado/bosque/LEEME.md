# Cómo se hicieron los dibujos, los sonidos y la música del bosque

No hace falta nada de esto para compilar: lo que usa el juego ya está en `aventura/recursos/`. Es para cuando se quiera cambiar algo.

- `suelo.py <capa> <lado> <muestras> <carpeta>`: con el Python de Blender (`bpy`), hace cada capa del suelo con geometría de verdad (briznas, hojas, piedras). Salen el color y la forma.
- `hojas.py <hojas|pino|helecho> <lado> <muestras> <carpeta>`: los ramilletes de hojas, en gris.
- `corteza.py`: la corteza. `junta.py`: lo empaqueta todo en los `.webp` (PC a 1024 y móvil a 512). Los dos leen las carpetas `f/` y `h/` de los pasos anteriores.
- `musica.py <pieza>…` escribe los `.mid` (necesita `mido`) y `musica.sh <pieza>…` los toca con FluidSynth y el banco MuseScore General. Luego, a mp3 con `musica-mp3.sh pieza:LUFS:segundos…` (iguala el volumen y hace también la versión ligera del móvil, `-movil.mp3`).
- `sonidos.py`: corta y convierte en bucles las grabaciones de 0 A.D. (en una carpeta `0ad/`; las trae el paquete `0ad-data` de Debian y Ubuntu). Ver `aventura/recursos/CREDITOS.md`.
- `golpes.py`: de las mismas grabaciones, los golpes de las peleas (varias tomas seguidas en un archivo, una por casilla), los chorros y las bases largas en estéreo.
- `luz.py <carpeta> <recursos>`: pasa a `.webp` la luz calculada con `node herramientas/hornea-luz.mjs pc|movil carpeta lado soles cielos`. Las de ahora: PC 3072/64 (sol) y 1024/96 (cielo); móvil 1024/64 y 512/96. Hay que
  repetirlo si cambian los árboles, las rocas o el terreno de `mapas/inicial.js`, y poner la cuenta nueva en `aventura/horno.js`.
