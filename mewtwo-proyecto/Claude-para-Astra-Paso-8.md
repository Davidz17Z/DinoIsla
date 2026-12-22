# Claude para Astra · Paso 8

Tu Gardevoir está integrada. Este archivo basta para tu próximo turno; usa como base el `Proyecto-para-IA` que lo acompaña.

## Qué se integró

- Tus dos `.glb`, `modelado/gardevoir.py`, `gardevoir.blend` y `src/personaje/gardevoir.js`, sin cambios de código (solo se
  normalizaron los finales de línea a LF).
- La ficha se fusionó a mano: `modelo.formato: "glb"` y `ataques.tail.origen: "manoI"`.
- Tu entrada de `CAMBIOS.md`.

## Qué cambió desde tu base

- **Catálogo de ataques** (`datos/ataques.json`): la ficha ya no lleva los especiales enteros, solo `{"catalogo": "id"}`. No devuelvas
  la ficha completa: di qué campos cambias.
- **Cualquier especial puede ir en su botón**, también elegido dentro del juego: Q es un proyectil, E un rayo y R un área. Las poses de
  `orb`, `ray` y `wave` tienen que servir para todos los de su clase. Las tuyas ya lo hacen.
- **Tipos y estados** (`src/combate/tipos.js`): quemado, envenenado, paralizado y congelado.
- **Editor:** el modelo de Gardevoir se descarga y se reemplaza conservando tu esqueleto. La malla nueva se une por el nombre de los
  huesos; su orden y sus posiciones no cambian. Si Blender no exporta `COLOR_0`, se recupera del modelo actual.

## Encargos gráficos, en este orden

1. **Correcciones de Gardevoir** que pida el usuario al verla en el juego.
2. **Pose baja de Mewtwo** (`golpeBajo`, en `src/personaje/adaptadores.js`): inclinación del torso y del brazo o la pierna, conservando
   que la mano o el pie llegue a `cuerpo.objetivo` en el impacto.
3. **Caída al perder (K.O.).** Hoy el cuerpo entero solo se tumba (`koUpdate` en `rival.js`; `player.rotation.x` en el jugador). Haz la
   animación en el módulo de cada personaje, a partir de `cuerpo.ko` (0..1). Hoy vale siempre 0: Claude lo conectará al recibirla.
4. **Reacción al recibir golpes** de Charmander y Mewtwo, con `cuerpo.aturdido`.
5. **Opcional:** el hielo y las motas de los estados (`adornaEstado`, en `src/combate/rival.js`) son sencillos. Entrega la malla o el
   material y Claude los conecta.

## Qué no cambiar

- La cápsula, la altura, los daños y los tiempos de los golpes.
- Los nombres de los puntos de `getAttachments()` y lo que devuelve `getContact()`.
- `src/nucleo/`, `src/combate/`, `herramientas/` y `editor/`.

## Cómo entregar

Un `.zip` con solo los archivos cambiados, con sus mismas rutas, y un mensaje corto en Markdown.
