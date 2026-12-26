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
| `nucleo/estadisticas.js` (`COMBATE.stats`) | las fórmulas oficiales, niveles, experiencia, IV, EV, naturalezas, etapas, y los atributos que se notan peleando |
| `nucleo/habilidades.js`, `capacidades.js` | habilidades por piezas; lo que solo puede hacer quien tiene poder para ello (parar un ataque con la mente, arrollar rocas, pisar fuerte) |
| `nucleo/movimientos.js`, `ataques.js` | fases de cada movimiento y lo que queda suelto por el mundo |
| `nucleo/ia.js` | percibir, elegir, moverse; personalidades |
| `nucleo/batalla.js` | junta todo: `COMBATE.creaBatalla(...)`, `b.avanza(dt)` |
| `vista/escena.js` | `PELEA.empieza({...})`, `repite()`, `acaba()` |
| `vista/actores.js` | animación de los cuerpos por fases, inclinación, golpes por dirección, cansancio, mirada |
| `vista/poses.js` | la postura de cada movimiento (`pre`, `da`, `fin`), las guardias y la victoria. Un movimiento nuevo necesita aquí su entrada; `'movimiento@especie'` la cambia para una sola |
| `vista/ataques.js`, `efectos.js`, `suelo.js` | dibujo de ataques, partículas en una sola llamada, suelo y clima |
| `vista/intensidad.js` | cuánta luz, polvo, temblor y sonido lleva cada golpe según el poder de quien lo da (`intensidad.json`) |
| `vista/banco.js` | laboratorio: editor de criaturas y medidores |
| `vista/reacciones.js` | un renglón por aviso: efecto, sonido, cámara, voz, vibración |
| `vista/camara.js`, `sonido.js`, `mandos.js`, `interfaz.js`, `laboratorio.js` | lo que dice su nombre |
| `vista/tutorial.js` | aprender a pelear peleando: lista `PASOS`, una indicación por línea |

`vista/mandos.js` recibe **acciones** (`MANDOS_PELEA.accion('guardia', true, 'KeyB')`), nunca teclas: qué tecla o botón hace cada una está en `aventura/controles/entradas.js`.

## Estadísticas

Cinco cosas distintas, que no se mezclan:

1. **Base** (`especies.json`, `base`): de la especie, igual para todas. Las oficiales están comprobadas; las que llevan `provisional: true` (Astraver, Astreo) las decide el autor, y `sinComprobar` nombra los campos sin confirmar.
2. **Individuo** (`l.individuo`): nivel, `iv` (0–31), `ev` (0–252, 510 en total), naturaleza, habilidad y experiencia de ese ejemplar.
3. **Calculadas** (`l.stats`): fórmula oficial con sus redondeos.
   - PS = ⌊(2·base + iv + ⌊ev/4⌋)·nivel/100⌋ + nivel + 10 · las demás = ⌊(⌊(2·base + iv + ⌊ev/4⌋)·nivel/100⌋ + 5)·naturaleza⌋
4. **Etapas** (`l.etapas`, −6 a +6): duran unos segundos. `b` las cambia con `COMBATE.stats.etapa(b, l, 'atq', 2)`.
5. **Efectivas** (`l.efectivas`): calculadas × etapas × habilidad × estados. Son las que usa el daño.

De las efectivas salen los **atributos** (`l.at`: fuerza, emisión, solidez, equilibrio, agilidad, ejecución, ritmo…): cada uno es un producto de estadísticas elevadas a un exponente, comparadas con una criatura corriente del mismo
nivel (×1). Los exponentes y los topes están en `estadisticas.json` → `derivados`. No hay ningún multiplicador para legendarios: `categoria` solo la usan la presencia, la IA y las pantallas.

- **Empujón**: lo decide `stats.pulso(de, a, esFísico)`: fuerza × peso de uno contra solidez × peso del otro.
- **Romper**: cada material (`materiales.json`) tiene una dureza; por debajo de ella el golpe rebota.
- **La Velocidad** cambia arrancar, girar, atacar y recogerse, y apenas lo que se corre.
- **Quién pelea**: `creaBatalla` acepta `individuo`, `forma` y `ajustes`; `b.rehace(l, {individuo, ajustes})` lo recalcula sin parar la pelea.
- **El protagonista** (`aventura/progreso.js`): su ejemplar se guarda con la partida. Solo ganan experiencia las peleas con `cuenta: true`.
- **Pantallas** (`aventura/gui/fuerza.js`): el gráfico de seis puntas, la ficha, «Avanzado» y la comparación.

## Añadir cosas

- **Un movimiento**: una ficha en `movimientos.json` con su `forma` (`golpe, carga, proyectil, flujo, onda, barrera, ilusion, agarre, campo, muro, refuerzo`), su `clase` (`fisico, especial, estado`) y sus cuatro `tiempos` (anticipa, prepara, ejecuta, recupera).
  `dibujo` elige un aspecto propio; sin él se usa el del tipo.
- **Golpes en el aire**: `golpesAire` en `anatomias.json` dice cuáles usa cada cuerpo; el movimiento lleva `salto: true`. Lo que va por el suelo (`onda`, `muro`), lanzado en el aire, baja en picado y sale al caer.
- **Copias** (`ilusion`): el núcleo las mueve (`mueveIlusiones` en `nucleo/ataques.js`); llevan equipo, tamaño y vida para que la mira y la IA las tomen por el de verdad.
- **Una especie** que ya tenga su ficha en `datos/pokemon/`: una entrada en `especies.json` con sus seis estadísticas de base, categoría, habilidades y crecimiento (al compilar se revisa todo). Si no se han comprobado, se dice con `sinComprobar`. Las privadas van en `privado/combate/especies.json`.
- **Una habilidad**: su ficha en `habilidades.json` (qué hace en los juegos y qué hace aquí). Si solo cambia un número, basta la ficha; si no, un renglón en `nucleo/habilidades.js`.
- **Un material o una cosa que se rompe**: `materiales.json` y `objetos.json`.
- **Una forma** de una especie: `formas: {id: {base, tipos, fisico…}}` en su entrada; solo lo que cambia.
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

## Dónde se ajusta lo que se siente (v65)

| Qué | Dónde |
|---|---|
| Perseguir con el segundo salto (alcance, velocidad, cuánto corrige, aguante) | `datos/reglas.json` → `persigue` |
| Bloqueo perfecto, pausa de los golpes, memoria de los botones, recuperación, choque con paredes | `datos/reglas.json` |
| Aviso, cuándo fija la dirección, cuánto se queda vendido, empujón y daño de cada ataque | `datos/movimientos.json` |
| Altura, zonas de golpe y peso de cada tipo de cuerpo | `datos/anatomias.json` |
| Cuándo ataca, sube, rodea, se cubre o descansa el rival | `datos/ia.json` y `datos/jefes.json` |
| Lo que se ve, se oye y tiembla según la fuerza | `datos/intensidad.json` y `vista/reacciones.js` |
| Encuadre, rodeo de obstáculos y cruce | `vista/camara.js` |
| Marcas de peligro en el suelo | `vista/suelo.js` (`vias`) |

Las pruebas de `herramientas/probar-combate.mjs` comprueban estas reglas sin navegador, en segundos.
