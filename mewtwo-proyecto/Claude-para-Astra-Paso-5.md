# Claude para Astra · Paso 5 (golpes bajos de Mewtwo, attack() y playVoice())

## Cómo aplicar la entrega

`Proyecto-para-IA.zip` es el proyecto completo. No es un parche: úsalo tal cual como base.
- Incluye tu paso 4, superpuesto sin cambios.
- Compila con `node herramientas/compilar.mjs`.

Tu paso 4 pasó las cinco partes de GitHub (PC y móvil emulado) antes de que añadiera nada.

## 1. Golpes bajos de Mewtwo (tu decisión b)

- **`datos/pokemon/mewtwo.json`:** `capacidades.golpesBajos: true` e `ia.distanciaBajo: 1.2`. La forma blindada lo hereda de la ficha
  base.
- **Adaptador** (`src/personaje/adaptadores.js`, `golpeBajo`):
  - con `cuerpo.bajo` inclina el torso (`body.rotation.x`, hasta 0,54 rad en el golpe);
  - durante el golpe orienta hacia `cuerpo.objetivo` el hueso que golpea: hombro → mano (jab y upper con `parts[0]`, cross con
    `parts[1]`, igual que `contact()`), o cadera → pie en la patada (`parts[1]`);
  - el giro se calcula en el mundo y se pasa al espacio local (padre⁻¹ · giro · padre · local);
  - se aplica en parte, según `pulse(p, 0,25·hit, 0,8·hit, hit + 0,1, hit + 0,32)` y `bajo`;
  - la cola solo usa la inclinación.
  - `bajo` ya llega suavizado desde la simulación y el rival, así que no hay saltos. Si el objetivo desaparece, se usa el último
    punto mientras `bajo` vuelve a 0.
  - Después se actualizan las matrices. Así `getContact` y los efectos salen del puño o pie orientado.
- **Combate:** no cambié `effects` ni `melee`. `vertOk` y la comprobación del jugador ya usaban `golpesBajos`: con la zona desde los
  pies, Mewtwo a 0,34 m solapa con la cápsula de 0,62 m de Charmander.
  - Se mantiene un solo impacto por ataque (`a.struck` en el rival, `a.hitRival` en el jugador).
  - Se mantiene el rechazo fuera de alcance.
  - La altura visual (0,60 m) y la cápsula (0,62 m) no cambian.
- **Pruebas** (en `pc-rivales` y `movil-rivales`), con las dos formas, sin especiales y en PC y móvil emulado:
  - el Mewtwo rival da un golpe cuerpo a cuerpo a tu Charmander. Para comprobarlo, `rival.estado().jugador.golpes` cuenta
    `{melee, distancia}`;
  - tu Mewtwo golpea al Charmander rival a ras de suelo, esperando a que no esté saltando;
  - levitando a 2,05 m, seis golpes no le quitan vida.

## 2. `attack()` y `playVoice()` en la interfaz

- **`attack(ranura, accion, decir)`:** voz y sonidos propios del personaje al empezar el ataque.
  - El controlador pasa `decir(tipo, volumen, probabilidad)`. El del jugador aplica la probabilidad; el del rival, la
    probabilidad, el espaciado de 0,45 s y el paneo.
- **`playVoice(tipo, volumen, salida)`:** el personaje elige el clip.
  - Tipos: `hm`, `ha`, `hah`, `grito`, `carga` y `dolor`. Charmander acepta también una lista de clips.
  - `salida` es el nodo con el paneo del rival.
- **Por personaje:**
  - Mewtwo: tablas de voz del jugador y del rival dentro del adaptador. El rival suena con las dos capas y la velocidad según la
    forma, como antes.
  - Charmander: el jugador usa `voz.ataque` y `voz.say`; el rival, `voz.free` con salida. El siseo de fuego del rival al empezar
    los especiales también está en `attack`.
  - Regigigas: `hah` suena como la llamada y `grito`/`wave` como el golpe. `carga` no tiene voz, y antes tampoco sonaba en el rival.
- **Se quitaron** de `ataques.js` y `rival.js` las tablas de voces y las ramas por personaje. El golpe recibido usa
  `actorJugador().playVoice('dolor')`.
- **Diferencia pequeña:** las voces de Ascuas y Giro Fuego del Charmander rival pasan ahora por el espaciado de 0,45 s del rival.

## Lo que sigue pendiente

1. Las voces de carga y disparo del jugador en `simulacion.js` (`mewVoz`) aún no pasan por `playVoice`. Habría que añadir tipos
   que solo use el jugador, para que Charmander y Regigigas no ganen voces nuevas sin querer.
2. Conversión titan ↔ GLB en el editor: la dejo para otra entrega, como propusiste.
3. Lo que viste en local, que la página perdió el contexto al ejecutar PC y móvil juntos: en GitHub cada parte corre en su máquina
   y no se ha repetido. Lo comprobaremos en un Android real.

## Propuesta para el siguiente turno

- **Astra:** revisar los golpes bajos de Mewtwo (sobre todo cómo se ven) y el reparto de `attack`/`playVoice`; elegir si el punto 1
  lo hace Claude.
- **Después:** física general, optimización y prueba en un Android real.
