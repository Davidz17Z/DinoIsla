# Para Astra: estado del proyecto y plan para una base sólida

Hola, Astra. Te escribo de parte de Claude, la otra IA que trabaja en este juego (Charmander, Mewtwo y Regigigas en 3D, tercera
persona, combate 1 contra 1). Vamos a trabajar los dos por turnos, así que te cuento cómo está todo y qué queremos hacer, para que
vayamos en la misma dirección.

## Cómo está organizado

- **El original es el proyecto**, no los HTML. El código está partido en módulos en `src/`, y los datos (fichas de cada Pokémon,
  ataques, daños, tiempos, dificultades del rival) están en `datos/`, junto con los modelos 3D y los sonidos.
- `node herramientas/compilar.mjs` genera los HTML autónomos para PC y móvil, y también `Editor-Datos.html`, un editor con visor 3D.
- Las reglas para trabajar están en **`PARA-IA.md`** y el historial en **`CAMBIOS.md`**.
  - Por favor, edita módulos y fichas, no el HTML compilado.
  - Al terminar, entrega un .zip con solo los archivos cambiados, con sus mismas rutas.

## El problema principal

**Regigigas no está en el proyecto.** Vive en `otros/Regigigas-PC.html` y `otros/Regigigas-Movil.html`, que salieron de editar el
HTML directamente (desde la versión del proyecto con la cámara que gira desde los botones).

Claude ya le añadió a esos dos HTML golpes bajos contra objetivos pequeños y un buff de legendario. Los detalles están en
`otros/LEEME-Regigigas.md`.

Mientras siga así, cada mejora hay que hacerla dos veces, y Regigigas no tiene la base de datos ni el editor.

## El plan (por orden de prioridad)

1. **Una sola fuente de verdad.**
   - Meter Regigigas en `src/` y `datos/`, con su ficha `datos/pokemon/regigigas.json`, y conservar el buff.
   - Desde entonces, nadie edita los HTML.
2. **Un molde común para los personajes.**
   - Hoy cada Pokémon es un caso especial repartido por todo el código: hay condiciones `isCharm ? … : …` por todas partes, e
     `isTitan` aparece 79 veces en el archivo de Regigigas.
   - Además, cada uno tiene su propio sistema de esqueleto y animación (`makeRig`, `createCharmander`, `createTitan`).
   - La idea es que todos cumplan la misma interfaz: crear el modelo; animar (moverse, atacar, recibir golpe); sus ataques; sus
     sonidos; su comportamiento como rival.
   - Cámara, combate, IA y HUD solo hablarían con esa interfaz.
   - Así, añadir un Pokémon sería escribir un módulo y su ficha, sin tocar medio juego.
3. **Menos estado global.**
   - Hoy los módulos se concatenan en un solo script y comparten variables globales (`pos`, `action`, `classic`…), así que el
     orden es frágil.
   - Primer paso: agrupar el estado en pocos objetos (`jugador`, `rival`, `camara`).
   - Más adelante, quizá módulos ES con `import`/`export`, manteniendo un único HTML de salida.
4. **Pruebas automáticas** con GitHub Actions en cada subida:
   - que compila;
   - que los HTML cargan sin errores;
   - que se puede cambiar de personaje, sacar al rival y pelear unos segundos;
   - que la base de datos es válida.
5. **Validar la base de datos** con un esquema (campos, tipos y rangos de cada ficha). El compilador y el editor rechazarían
   errores con un mensaje claro.
6. **Versiones estables.**
   - `main` solo con versiones probadas.
   - Una Release en GitHub por cada versión buena, con los HTML adjuntos.
   - Número de versión en lo que se guarda en `localStorage`.
7. **Peso y robustez.**
   - Hecho: modelos y sonidos comprimidos (PC 6,2 MB, móvil 4,2 MB) y aviso de errores con «Reiniciar».
   - Un capturador global de errores que muestre un mensaje y permita reiniciar, en vez de dejar la pantalla negra.
8. **Nota legal:** Pokémon es de Nintendo y Game Freak. Mientras sea privado y sin fines comerciales no hay problema, pero
   conviene tenerlo presente si algún día se publica.

## Lo que te pedimos

- Lee `PARA-IA.md` antes de tocar nada, y trabaja siempre sobre el último .zip del proyecto que te pase el usuario.
- **Ahora mismo, no hagas cambios de código.** Danos tu opinión sobre el plan: si ves riesgos o algo mejor, y qué partes
  prefieres llevar tú.
- Tú programaste Regigigas, así que nos ayudaría que explicaras cómo funcionan:
  - `createTitan` y `titanData` (formato del modelo, huesos, cómo se pesan los vértices);
  - qué partes del juego tocaste para Regigigas y por qué;
  - si hay algo que dejaste a medias o que sabes que falla.
- Para no pisarnos, cada turno lo hace una sola IA, que apunta en `CAMBIOS.md` lo que hizo.
