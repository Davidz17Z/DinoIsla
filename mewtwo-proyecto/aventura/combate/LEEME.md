# Sistema de combate

Combate en tiempo real para la aventura. Se prueba en el juego: menú de pausa → **Combate de prueba**. Con **N** (o el botón «Laboratorio» del móvil) se abre el laboratorio.

## Cómo está repartido

- `datos/*.json`: todos los números y las listas. Se cambian aquí, sin tocar código. `herramientas/combate.mjs` revisa al compilar que lo que se nombra exista.
- `nucleo/*.js`: las reglas, en JavaScript puro (sin three.js ni pantalla). Pasos fijos de 1/60 s y azar con semilla: la misma semilla y las mismas órdenes dan la misma pelea a cualquier velocidad.
- `vista/*.js`: lo que se ve, se oye y se pulsa. Lee el núcleo y nunca decide daño ni reglas.

El jugador y la IA rellenan lo mismo: `luchador.orden` (`mx, mz, corre, salta, sube, baja, mov, manten, guardia, esquiva, cancela, concentra, respira, forzar, apunta, hacia`). La IA no lee los botones: ve la pelea con
retraso (`reaccion` en `ia.json`) y se equivoca según su nivel.

| Archivo | Qué hace |
|---|---|
| `nucleo/base.js` | vectores, azar, avisos (`b.avisos.oye('impacto', …)`), ajustes |
| `nucleo/choques.js` | qué pasa cuando se encuentran dos ataques, según sus propiedades (`elementos.json`), no por parejas de movimientos |
| `nucleo/entorno.js` | casillas del suelo (agua, hielo, fuego, carga), objetos, nubes, tiempo que hace |
| `nucleo/cuerpos.js`, `impactos.js`, `estados.js` | movimiento, golpes recibidos, equilibrio, estados |
| `nucleo/movimientos.js`, `ataques.js` | fases de cada movimiento y lo que queda suelto por el mundo |
| `nucleo/ia.js` | percibir, elegir, moverse; personalidades |
| `nucleo/batalla.js` | junta todo: `COMBATE.creaBatalla(...)`, `b.avanza(dt)` |
| `vista/escena.js` | `PELEA.empieza({...})`, `repite()`, `acaba()` |
| `vista/actores.js` | animación de los cuerpos por fases, inclinación, golpes por dirección, cansancio, mirada |
| `vista/poses.js` | la postura de cada movimiento (`pre`, `da`, `fin`), las guardias y la victoria. Un movimiento nuevo necesita aquí su entrada; `'movimiento@especie'` la cambia para una sola |
| `vista/ataques.js`, `efectos.js`, `suelo.js` | dibujo de ataques, partículas en una sola llamada, suelo y clima |
| `vista/reacciones.js` | un renglón por aviso: efecto, sonido, cámara, voz, vibración |
| `vista/camara.js`, `sonido.js`, `mandos.js`, `interfaz.js`, `laboratorio.js` | lo que dice su nombre |
| `vista/tutorial.js` | aprender a pelear peleando: lista `PASOS`, una indicación por línea |

`vista/mandos.js` recibe **acciones** (`MANDOS_PELEA.accion('guardia', true, 'KeyB')`), nunca teclas: qué tecla o botón hace cada una está en `aventura/controles/entradas.js`.

## Añadir cosas

- **Un movimiento**: una ficha en `movimientos.json` con su `forma` (`golpe, carga, proyectil, flujo, onda, barrera, ilusion, agarre, campo, muro`) y sus cuatro `tiempos` (anticipa, prepara, ejecuta, recupera).
  `dibujo` elige un aspecto propio; sin él se usa el del tipo.
- **Golpes en el aire**: `golpesAire` en `anatomias.json` dice cuáles usa cada cuerpo; el movimiento lleva `salto: true`. Lo que va por el suelo (`onda`, `muro`), lanzado en el aire, baja en picado y sale al caer.
- **Copias** (`ilusion`): el núcleo las mueve (`mueveIlusiones` en `nucleo/ataques.js`); llevan equipo, tamaño y vida para que la mira y la IA las tomen por el de verdad.
- **Una especie** que ya tenga su ficha en `datos/pokemon/`: una entrada en `especies.json`. Las privadas van en `privado/combate/especies.json`.
- **Un lugar**: una línea en `escenarios.json`.

## Provisional

- El tipo **Astral** es neutro contra todos y los movimientos astrales son de prueba. Sus ventajas y las características de Astraver y Astreo **las decide el autor**: no las fijes.
- El equilibrio está sin cerrar. `node herramientas/probar-combate.mjs ZZ --equilibrio 5` lo mide.
- Las animaciones son las de cada personaje, mezcladas y retocadas por código; los sonidos de combate están sintetizados.
- El núcleo admite más de dos luchadores y las pruebas lo comprueban con dos contra dos; en pantalla solo hay uno contra uno. No hay todavía jefes con fases ni conexión con la historia (los combates del guion siguen en `duelo.js`).

## Pruebas

- `node herramientas/probar-combate.mjs`: las reglas, sin navegador (unos segundos).
- `node herramientas/probar-mandos.mjs [pc|movil]`: dedos, teclado y mando simulados; formas de pantalla; ajustes.
- `node herramientas/probar-pelea.mjs [pc|movil]`: en navegador, con teclas y botones. `FOTOS=carpeta` guarda capturas.
