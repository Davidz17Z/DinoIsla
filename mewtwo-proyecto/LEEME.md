# Mewtwo · Sala de entrenamiento: proyecto separado en módulos

Este proyecto genera las dos versiones del juego como **HTML autónomos**, que funcionan sin internet:

- `dist/Mewtwo-PC-Clasico.html`
- `dist/Mewtwo-Movil-Clasico.html`

PC y móvil comparten todo el código. Solo cambian dos cosas: el ajuste `mobile` y la **malla clásica**.

Los archivos de partida están guardados sin cambios en `originales/`. Son solo de lectura.

## Compilar

Solo hace falta **Node.js 18 o más nuevo**. No hay que instalar dependencias.

```
node herramientas/compilar.mjs           # genera dist/Mewtwo-PC-Clasico.html y dist/Mewtwo-Movil-Clasico.html
node herramientas/verificar.mjs          # compila y compara con originales/ byte a byte
```

También funciona `npm run compilar` o `npm run verificar`.

Antes de escribir los HTML, el compilador comprueba que el JavaScript no tiene errores de sintaxis. Si los tiene, para y dice en qué versión está el error.

### Sobre verificar

`verificar` compara el resultado con los HTML de `originales/`. Justo después de la separación respondía «idéntico al original» en las dos versiones, lo que demostró que separar no cambió nada.

Desde que se integró el rostro corregido responde «distinto», y eso es lo esperado. La integración se comprobó de otra forma: el resultado es idéntico, byte a byte, a aplicar `Clasico-a-Rostro.diff` sobre los HTML originales con las mallas nuevas.

## Probar en el navegador (opcional)

```
npm i -D playwright && npx playwright install chromium
node herramientas/probar.mjs             # PC y móvil;  o: node herramientas/probar.mjs pc | movil
```

Prueba las dos versiones y las dos formas, la clásica y la blindada. En cada combinación comprueba lo siguiente:

- el combo de golpe completo: puño, puño, gancho, patada y coletazo;
- la Bola Sombra cargada y lanzada;
- el Psicorrayo sostenido;
- la Onda psi;
- la esquiva;
- levitar y bajar;
- que no haya errores en la consola.

En PC usa el teclado. En móvil usa los botones de la pantalla. Deja capturas en `dist/prueba-*.png`.

## Estructura

```
originales/            HTML de partida (solo lectura)
src/orden.json         orden en que se concatenan los módulos del juego
src/ui/plantilla.html  esqueleto del documento (marcas {{estilos}}, {{three}}, {{juego}}, {{formas}})
src/ui/estilos.css     todos los estilos
src/nucleo/            base (THREE, $), plataforma y gráficos, utilidades, estado, reinicio,
                       simulación por paso (advance) y bucle con el control de rendimiento
src/escena/            render y viewport, sala, entorno (cubemaps), superficies, luces, colisión, cámara
src/personaje/         rig.js (makeRig), material.js (textura de poros poreMap + material alloy), cola.js, mirada.js (parpadeo y mirada), heroe.js (crea las dos formas),
                       formas.js (cambio clásica ⇄ blindada)
src/animacion/         tiempos de cada movimiento, animación de los ataques (createCombat)
src/combate/           habilidades, ataques/combo/levitación, contacto con las paredes
src/efectos/           partículas e impactos, rayo/bola/estelas, energía (hilos del rayo, onda)
src/sonido/            síntesis de sonidos y mezcla con eco, tonos y siseos
src/controles/         teclado y ratón (PC), táctil: joystick y botones en arco (móvil)
src/ui/                mira (MIRA), interfaz y pausa, HUD, arranque, panel de gráficos
recursos/mallas/       mallas incrustadas al compilar (ver abajo)
vendor/three/          three.js r160 y su licencia, incluidos tal cual para no depender de internet
herramientas/          compilar, verificar, separar, probar
dist/                  resultado (no se sube al repositorio)
```

### Por qué el orden importa

Los módulos se concatenan en **un único script**, en el orden de `src/orden.json`. Ese orden es el del juego original: muchos módulos usan constantes definidas en los anteriores. Por ejemplo, `efectos/energia.js` necesita `beamGroup` de `efectos/particulas.js`.

Si mueves un módulo de sitio, revisa antes de qué depende.

### Lo que no se separó a propósito

`personaje/rig.js` contiene `makeRig` completa, y dentro van el esqueleto, los pesos, la geometría y la animación del cuerpo: `pose`, `settle` y el IK de piernas. Se dejó en un solo bloque, sin modificar, para no tocar el esqueleto, los pesos, los materiales ni `makeRig` mientras se corrige la cara en paralelo.

Por eso la carpeta `animacion/` solo contiene los tiempos y la animación de los ataques.

## Recursos reemplazables

| Archivo | Qué es | Se usa en |
|---|---|---|
| `recursos/mallas/clasica-pc.glb` | malla clásica completa | PC |
| `recursos/mallas/clasica-movil.glb` | malla clásica ligera | móvil |
| `recursos/mallas/blindada.bin` | malla con armadura | PC y móvil |
| `recursos/mallas/blindada-ao.bin` | oclusión ambiental precalculada de la malla blindada | PC y móvil |

Para cambiar una malla, sustituye el archivo por otro del mismo formato, con el mismo nombre, y vuelve a compilar. Si quieres otro nombre o una tercera versión, edita `SALIDAS` al principio de `herramientas/compilar.mjs`.

La malla clásica es un `.glb` (glTF binario) que lee `makeRig(bytes, true)`.

La blindada usa el formato propio que lee `makeRig(bytes)`: una cabecera de 20 bytes, JSON y datos. Su archivo de oclusión va emparejado con ella: si cambias la malla blindada, cambia también la oclusión.

## Traer cambios hechos sobre los HTML completos (por ejemplo, la cara)

Si alguien modifica los HTML completos en vez de los módulos, puedes recuperar los cambios así:

1. Sepáralos en una carpeta aparte:

   ```
   node herramientas/separar.mjs Nuevo-PC.html Nuevo-Movil.html --destino ../importado
   ```

2. Compara la carpeta `../importado` con `src/` y `recursos/`. Lo normal es que solo cambien `src/personaje/rig.js`, `src/personaje/material.js` o las mallas.
3. Copia esos archivos al proyecto.
4. Compila.

El separador avisa en dos casos:

- si PC y móvil difieren en algo más que la malla clásica;
- si falta el inicio de algún módulo. Los módulos se reconocen por cómo empieza su primera línea: mira `MODULOS` en `herramientas/separar.mjs`.

## Rostro corregido (integrado)

Se integró el paquete «Rostro modular» siguiendo su `PARA-CLAUDE.md`. Se partió de los HTML Clásico, así que se aplicaron sus cambios de código además de las mallas:

- **`recursos/mallas/clasica-pc.glb` y `clasica-movil.glb`:** el cuerpo clásico con la cara nueva. La armadura y su oclusión no se tocaron.
- **`src/personaje/rig.js`:**
  - acabado de ojos y piel;
  - oclusión de los párpados;
  - variación sutil del color de la piel;
  - pesos de las piernas, con la rodilla repartida entre muslo y pantorrilla (`classicRig&&g===8`, `y<.337`);
  - atributo `skinPoint`.
- **`src/personaje/material.js`:** textura de poros `poreMap` y su uso en el shader `alloy`: microrrelieve, tono y brillo de la piel.
- **`src/personaje/cola.js`:** grosor y color de la cola clásica, y la misma textura de piel.

La textura nueva (`poreMap`) va al principio de `material.js`, justo antes de `alloy`. Así se conserva el orden de inicialización original. El separador reconoce ese módulo tanto por `// Seamless, seeded grain` como por `function alloy(){`.

## Mirada y parpadeo (integrado)

Se integró el paquete «Mirada» siguiendo su `LEEME-MIRADA.md`:

- **`recursos/mallas/clasica-pc.glb` y `clasica-movil.glb`:** mallas con párpados articulables. Tienen 50086 vértices en PC y 19742 en móvil. Mantienen las texturas del rostro y los pesos de las piernas.
- **`src/personaje/mirada.js`:** módulo nuevo con `crearParpadeo(geometria, movil)`. Guarda dentro los desplazamientos de los párpados de las dos mallas. Se concatena justo antes de `personaje/heroe.js`.
- **`src/personaje/heroe.js`:** `const actualizarMirada=crearParpadeo(hero.geo,mobile);`, justo después de crear la geometría clásica.
- **`src/nucleo/simulacion.js`:** `actualizarMirada(simTime,dt,a,classic);` después de `fight.animate`.

El módulo solo mueve los vértices de los párpados. Mewtwo parpadea en reposo cada 3 a 5 segundos y entrecierra los ojos al cargar un ataque psíquico. En forma blindada se detiene, y vuelve a funcionar al regresar a la forma clásica.

Si se exportan de nuevo las mallas con otra topología u otro orden de vértices, hay que regenerar los datos de `mirada.js`. Si el número de vértices no coincide, el módulo no hace nada, así que la cara se queda fija pero el juego no falla.

## Rendimiento

Se mantienen todos los ajustes:

- el bucle sincronizado con la pantalla y la resolución dinámica (`nucleo/bucle.js`);
- los ajustes de gráficos por preset (`nucleo/plataforma.js` y el panel de `ui/graficos.js`);
- la malla ligera en móvil;
- las texturas y sombras según la calidad elegida.

El resultado es byte a byte el mismo que antes de la separación.
