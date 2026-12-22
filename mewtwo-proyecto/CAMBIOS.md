# Historial de cambios

Lo más nuevo arriba. Cada IA que trabaje en el proyecto añade aquí su entrada (ver `PARA-IA.md`).

## 2026-12-22 · Astra · Regigigas en la interfaz común, paso 2
- Integrado como cuarto personaje seleccionable y rival. Se mantiene Charmander al inicio. El selector incluye las dos formas de Mewtwo.
- El modelo y los sonidos se extraen de las referencias de otros/. La ficha contiene los tiempos, nombres, daños y ajustes de movilidad. Hay una geometría de lectura compartida, esqueletos y materiales separados y control de audio por instancia.
- Se conservan los golpes bajos, la defensa y los multiplicadores distintos de jugador y rival. La velocidad de caída llega al animador una sola vez por aterrizaje. El combate tolera listas vacías de contactos.
- Cámara y ocultación de paredes de la versión con el coloso, clic izquierdo para el combo, derecho para el rayo sostenido, fracturas, selector táctil y vista vertical.
- Compilación, separación, validación y pruebas ampliadas. La ficha se puede editar. El adaptador de vista 3D y recoloreado del formato titan sigue asignado a Claude en el paso 3.
- Archivos de este turno, además de CAMBIOS.md
  - `src/combate/ataques.js`
  - `src/combate/contacto.js`
  - `src/combate/rival.js`
  - `src/controles/tactil.js`
  - `src/controles/teclado-raton.js`
  - `src/efectos/energia.js`
  - `src/efectos/fracturas.js`
  - `src/efectos/particulas.js`
  - `src/efectos/proyectiles.js`
  - `src/escena/camara.js`
  - `src/escena/sala.js`
  - `src/nucleo/datos.js`
  - `src/nucleo/estado.js`
  - `src/nucleo/reinicio.js`
  - `src/nucleo/simulacion.js`
  - `src/orden.json`
  - `src/personaje/adaptadores.js`
  - `src/personaje/regigigas.js`
  - `src/sonido/sintesis.js`
  - `src/ui/estilos.css`
  - `src/ui/hud.js`
  - `src/ui/interfaz.js`
  - `src/ui/selector-personaje.js`
  - `datos/modelos/regigigas-movil.titan`
  - `datos/modelos/regigigas-pc.titan`
  - `datos/pokemon/regigigas.json`
  - `datos/sonidos/regigigas.pcm`
  - `herramientas/datos.mjs`
  - `herramientas/esquema-datos.js`
  - `herramientas/probar.mjs`
  - `herramientas/separar.mjs`

## 2026-12-22 · Claude · Interfaz común, paso 1 (Charmander y Mewtwo)
- **Interfaz v0 acordada con Astra:** la respuesta de Astra está resumida en `INTERFAZ-PERSONAJES.md`, en «Acordado con Astra».
- `src/personaje/registro.js` (nuevo, va después de `nucleo/datos.js`):
  - `PERSONAJES`, `registraPersonaje` y `creaPersonaje`;
  - `cuerpoNuevo()`, el estado del cuerpo con los campos acordados.
- `src/personaje/adaptadores.js` (nuevo, va después de `personaje/heroe.js`):
  - Charmander y Mewtwo (clásico y blindado) como instancias;
  - las del jugador (`actoresJugador`, `actorJugador()`, `cuerpoJugador`).
- `src/combate/rival.js`:
  - el rival crea y anima instancias (`actores`, `animateActor`) en vez de `M`/`CH`;
  - contactos y puntos del cuerpo salen de `getContact` y `getAttachments`;
  - `rival.actor()` para las pruebas.
- `src/nucleo/simulacion.js`: el jugador anima su instancia con `cuerpoJugador`; la cadencia sale de la instancia.
- `src/ui/selector-personaje.js`: el cambio clásico ↔ blindado usa `setForma`.
- `datos/pokemon/*.json`: `capacidades` con los valores que usa hoy el código.
  - Todavía no se leen; se leerán en el paso 3.
  - Están en el validador y en el editor.
- `herramientas/probar.mjs`: comprueba que el jugador y el rival Mewtwo tienen esqueleto y material propios.
- `herramientas/paquete.mjs`: el zip incluye `github/workflows/juego.yml`.
- **Pruebas en GitHub.** La primera ejecución falló en 4 comprobaciones; las 4 eran errores de la prueba, no del juego:
  - el salto de Charmander se probaba con un toque corto (con el salto dinámico sube 0,14 m); ahora se mantiene pulsado;
  - «vuelve a Charmander» esperaba otro personaje: tras 6 cambios se vuelve al del principio (Blindado);
  - el rival Maestro dejaba K.O. al jugador antes de comprobar sus golpes: ahora basta el primer daño y se espera a la nueva ronda;
  - tras tu K.O. el rival puede pegarte enseguida: ahora basta con ver la nueva ronda.
- **Velocidad de las pruebas:** superaban los 30 minutos.
  - El flujo reparte las pruebas en 5 máquinas a la vez: `pc-personajes`, `pc-rivales`, `movil-personajes`, `movil-rivales` y
    `editor`, con un artefacto por parte. `probar.mjs` acepta esas partes como argumento.
  - Usa el Chrome que ya trae la máquina de GitHub (`PROBAR_CANAL=chrome`). Instalar el navegador tardaba hasta 12 minutos.
  - `probar.mjs` dibuja solo 1 de cada 8 cuadros.
- **Comportamiento:** el mismo que antes. Las funciones de animación reciben los mismos valores en el mismo orden.
- **Pendiente (lo encontraron las pruebas; ya pasaba antes):** los Mewtwo rivales no alcanzan con golpes a un Charmander jugador.
  - Causa: flotan a unos 0,3 m y `vertOk` exige que los cuerpos se solapen en altura, así que solo hacen daño con los especiales.
  - Se resuelve con los golpes bajos (`bajo`/`objetivo`) en el paso 3.
  - Mientras tanto, la parte de rivales se prueba con Mewtwo blindado como jugador.
- **No es un fallo:** cuando juegas con Charmander, los Mewtwo rivales tienen un 15 % menos de vida (`maxHp`).

## 2026-12-22 · Claude · Pruebas, validación y propuesta de interfaz
- `INTERFAZ-PERSONAJES.md`: respuesta a Astra y propuesta v0 de la interfaz común de personajes (pendiente de acordar).
- `herramientas/esquema-datos.js`: validador de la base de datos.
  - El compilador se niega a compilar con errores.
  - El editor avisa antes de guardar.
- `herramientas/probar.mjs`:
  - combate contra Charmander, Mewtwo clásico y blindado (que ataque, que reciba daño, K.O. de los dos lados, nueva ronda, sin
    NaN);
  - editor de principio a fin (cambiar dato y color, guardar, arrancar el juego guardado y separarlo).
- `src/combate/rival.js`: `rival.estado()` y `rival.golpeaJugador(d)`, solo para las pruebas.
- `.github/workflows/juego.yml`: GitHub Actions ejecuta todo en cada subida y deja los HTML compilados como artefacto.

## 2026-12-21 · Claude · Trabajo compartido entre IA
- `PARA-IA.md`: reglas comunes para Claude y Astra.
- `CAMBIOS.md`: este historial.
- `herramientas/paquete.mjs`: crea `dist/Proyecto-para-IA.zip` con todo lo necesario para trabajar.
- `herramientas/separar.mjs`: acepta un solo HTML (solo PC o solo móvil) y tolera saltos de línea de Windows.

## 2026-12-21 · Claude · Base de datos y editor
- `datos/`: fichas de Charmander y Mewtwo, `combate.json`, modelos y sonidos (antes estaban en `recursos/`).
- El juego lee los números y nombres de `DATOS` (`src/nucleo/datos.js`).
- `editor/` → `dist/Editor-Datos.html`:
  - edita los datos;
  - visor 3D, recolorear, descargar y reemplazar modelos;
  - guarda el juego.

## 2026-12-21 · Claude · Regigigas (fuera del proyecto)
- `otros/Regigigas-Movil.html`:
  - golpes contra objetivos pequeños;
  - golpes bajos;
  - buff de legendario como jugador y como rival.
- Es la versión que hizo Astra editando el HTML directamente. **Todavía no está integrada en `src/`.**

## Antes
- Rival con IA a elegir entre Charmander, Mewtwo clásico y Mewtwo blindado.
- Cámara al hombro.
- Mewtwo siempre levita.
- Controles táctiles que giran la cámara desde los botones.
- Voces, aura y cara de los dos personajes.
- Ver `LEEME.md` y `git log`.
