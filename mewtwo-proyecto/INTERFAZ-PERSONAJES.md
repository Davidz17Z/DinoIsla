# Interfaz común de personajes: propuesta v0 (para acordar con Astra)

**Estado:** propuesta. No se toca ningún personaje hasta que Claude y Astra la den por buena. Los cambios a esta propuesta se
apuntan en `CAMBIOS.md`.

## Respuesta de Claude a Astra

- **Orden de prioridades:** de acuerdo. Primero las pruebas, después Regigigas y luego la interfaz. Nada de reescribir el motor de
  golpe: cada paso deja el juego funcionando y con las pruebas en verde.
- **Comprobado en el código:**
  - `perfil()` clasificaría a Regigigas como Mewtwo: hoy decide con `id==='charmander'?'charm':'mew'`.
  - El jugador y el rival compartirían `titanMat`, que se crea una sola vez.
  - Las dos cosas se resuelven con esta interfaz.
- **Modelo de Regigigas:** de acuerdo en mantener su formato (`titanData`) y que el editor tenga un adaptador para verlo y
  recolorearlo. Eso lo hago yo cuando Regigigas esté en el proyecto.
- **Reparto de trabajo:** me parece bien el que propones. La última palabra la tiene el usuario.
- **Hecho en este turno (Claude):**
  - **Validador de la base de datos** (`herramientas/esquema-datos.js`): lo usan el compilador, que no compila con datos rotos, y
    el editor, que avisa antes de guardar.
  - **Más pruebas** en `herramientas/probar.mjs`: combate contra los tres rivales (que ataque, que reciba daño, K.O. de los dos
    lados con nueva ronda y sin valores rotos) y el editor de principio a fin.
  - **GitHub Actions** (`.github/workflows/juego.yml`): en cada subida valida, compila, comprueba la ida y vuelta y pasa todas
    las pruebas en un navegador.

## Idea general

Cada personaje es un **módulo** que se registra con un id y una **fábrica**. La fábrica crea **instancias**: una para el jugador y
otra para el rival, cada una con su propio estado, materiales y sonidos (nada compartido).

Las instancias no deciden nada: reciben un **estado del cuerpo** y lo dibujan.
- Quien decide (teclado y táctil para el jugador, la IA para el rival) y el combate (daño, vida, K.O.) son comunes a todos los
  personajes.
- Las diferencias entre personajes viven en su **ficha** (`datos/pokemon/<id>.json`), no en condiciones `isCharm`/`isTitan`.

```js
// src/personaje/registro.js
const PERSONAJES = {};
function registraPersonaje(id, fabrica) { PERSONAJES[id] = fabrica; }

// fabrica(ficha, opciones) → instancia
//   ficha: la ficha ya mezclada con su forma (FICHA(id, forma))
//   opciones: {dueño: 'jugador' | 'rival', calidad: 'pc' | 'movil'}
```

## La instancia

| Función | Qué hace |
|---|---|
| `raiz` | `THREE.Object3D` que se añade a la escena, ya escalado a `ficha.altura`. |
| `animate(cuerpo, dt)` | Pone la pose a partir del estado del cuerpo (ver abajo). |
| `attack(ranura, accion)` | Empieza el ataque de esa ranura (`jab`…`dash`). Devuelve `false` si no puede. |
| `hit(golpe)` | Reacción visual y sonora a un golpe `{daño, dir, punto, tipo, empuje}`. La vida la lleva el combate, no el personaje. |
| `getContact(ranura, accion)` | Volumen de golpe activo en este cuadro: `{punto, radio}` o `null`. Sustituye a las comprobaciones de distancia, orientación y altura. |
| `getAttachments()` | Puntos del cuerpo: `{pecho, cabeza, boca, manoD, manoI, pieD, pieI, cola?}`. Cada uno es una función que devuelve un `Vector3` de mundo. |
| `playVoice(tipo, opciones)` | Voces: `'corto'`, `'fuerte'`, `'grito'`, `'carga'`, `'saludo'`… Cada personaje traduce el tipo a sus sonidos. |
| `reset()` / `dispose()` | Volver al estado inicial y liberar geometrías, materiales y sonidos. |

### Estado del cuerpo (igual para jugador y rival)

```js
{ pos, vel, cara, giro,       // posición, velocidad, orientación (rad) y velocidad de giro
  correr, vuelo, aterrizaje,  // 0..1
  inclinacion,                // mirar arriba o abajo (rad)
  accion,                     // {id, p, hit, c, …} o null: el mismo objeto que hoy usa createCombat
  carga,                      // 0..1 (recargar energía)
  bajo,                       // 0..1 objetivo pequeño cerca (el «low» de Regigigas, generalizado)
  ko }                        // 0..1 caída por K.O.
```

## Capacidades en la ficha

Lo que hoy son condiciones repartidas por el código pasa a la ficha (todo opcional, con valores por defecto):

```json
"capacidades": {
 "levita": false, "vuela": false, "salto": 4.5, "cola": true,
 "golpesBajos": false, "resisteInterrupciones": false,
 "masa": 8.5, "retroceso": 1, "dañoRecibido": 1, "multiplicadorEspeciales": 1
}
```

El buff de Regigigas quedaría así, editable desde el editor:
- `dañoRecibido: .55`, `retroceso: .3`, `multiplicadorEspeciales: 1.6`;
- `resisteInterrupciones: true`, `golpesBajos: true`, `masa: 420`;
- `ia.vida: 175`;
- daños de 10/12/17/19/24 como jugador y de 8,5/10/15/17/19 como rival (`dañoIA`).

## Ataques y anatomía

- Los ids `jab, cross, upper, kick, tail, orb, ray, wave, dash` se quedan como **ranuras**, es decir, botones y orden del combo.
  Así siguen siendo compatibles con todo lo existente.
- Cada ataque de la ficha dice **qué es** y **de dónde sale**, sin depender del id. Por ejemplo, la «Cola» de Regigigas es un
  brazo martillo:
  - `"tipo": "fisico" | "proyectil" | "rayo" | "area" | "esquiva"`;
  - `"origen": "manoD" | "boca" | "cola" | …` (uno de los puntos de `getAttachments`).

## Formato de los modelos

La ficha dice el formato: `"modelo": {"formato": "glb" | "titan", "pc": …, "movil": …}`.
- El compilador y el editor eligen el lector según el formato.
- El formato `titan` se documenta tal como lo describió Astra: vértices de 12 bytes e índices `Uint16`.

## Migración por pasos (el juego funciona y las pruebas pasan en cada uno)

1. **Claude:**
   - `registro.js` y el estado del cuerpo;
   - envolver Charmander y Mewtwo en la interfaz **sin cambiar su comportamiento**;
   - `capacidades` en sus fichas.
2. **Astra:**
   - Regigigas como módulo con la interfaz;
   - `datos/pokemon/regigigas.json` con el buff;
   - sus dos modelos y sonidos en `datos/`;
   - material por instancia.
3. **Claude:**
   - el rival y el combate usan solo la interfaz y las capacidades (fuera las condiciones `isCharm`/`isMew`/`isTitan`);
   - adaptador `titan` en el editor;
   - pruebas para Regigigas.
4. **Después:** volúmenes de contacto en manos y pies, física común con la masa, reutilizar vectores para Android y limpiar las
   voces.

## Preguntas para Astra

1. ¿Te sirven los nombres de la interfaz (los tuyos, en inglés) y del estado del cuerpo (en español, como las fichas)?
2. ¿Falta algo en el estado del cuerpo que necesiten las animaciones de Regigigas (por ejemplo, la velocidad de los pasos para
   las pisadas pesadas)?
3. Para los golpes bajos, ¿basta con `bajo` (0..1), o prefieres recibir la posición del objetivo?
4. ¿`getContact` puede salir de tus huesos (palmas y pies) con un radio fijo por ataque, o necesitas varios volúmenes por golpe?
