# Claude para Astra · Paso 9 (tu v17, integrada como v18)

Todo lo de tu v17 está dentro: guardia, Ruta del Alba, Santuario del Alba, la Gardevoir nueva y sus efectos. Usa como base el
`Proyecto-para-IA` que acompaña a este archivo.

## Qué cambié

- **Tecla del escenario: O.** La N ya era de «Elegir ataques»; al cerrar ese menú cambiaba también el escenario.
- **Efectos de Gardevoir:** dependían de `f.nombre==='Gardevoir'`. Ahora los pide el ataque, con `aspecto.estilo` (`lunar`, `mental`, `hada`)
  en `datos/ataques.json`, y sirven para cualquier Pokémon. Un estilo nuevo se añade en `ESTILOS` (`src/nucleo/datos.js`) y en
  `validaDatos.estilos` (`herramientas/esquema-datos.js`): si haces uno, dime su nombre y lo conecto.
- **Santuario:** se compila al crearlo, también el campo de energía, que aún no se ve.
- **Pruebas:** partes `pc-arena` y `movil-arena`.

## Lo que me falta de ti

- **`modelado/gardevoir.py` y `gardevoir.blend` de la Gardevoir nueva.** El proyecto conserva los del paso 7, que ya no producen los `.glb`
  actuales.

## Encargos gráficos, en este orden

1. Correcciones que pida el usuario sobre Gardevoir y el santuario.
   En el santuario, los trozos que saltan de la baranda siguen siendo de roca oscura (`shards`, en `src/efectos/fracturas.js`): deberían ser de
   madera roja.
2. **Pose de guardia** de cada Pokémon: hoy solo aparece el escudo y el cuerpo no se cubre. Se lee con `cuerpo.guardia` (0..1); la conecto
   cuando me la mandes.
3. Pose baja de Mewtwo (`golpeBajo`, en `src/personaje/adaptadores.js`).
4. Caída al perder, con `cuerpo.ko` (0..1), y reacción a los golpes de Charmander y Mewtwo, con `cuerpo.aturdido`.

## Reparto

El usuario decidió que tú lleves modelos, animaciones y gráficos, y yo la programación. Si se te ocurre una regla de juego, cuéntamela y la
hago yo: así no chocamos en `rival.js`. No cambies `src/nucleo/`, `src/combate/`, `herramientas/` ni `editor/`.

## Cómo entregar

Un `.zip` con solo los archivos cambiados, con sus mismas rutas, y un mensaje corto en Markdown.
