# Guía de diseño de cuevas

Completa `WORLD_DESIGN_GUIDELINES.md`. Sale de lo aprendido al construir la primera (`cueva`). Lo que se decide de la historia no va aquí.

## 1. El plano, primero y a mano

- Se dibuja en `modelado/cueva/plano.py`: salas, galerías (con alto, ancho y pendiente en cada punto), puentes, agua y luces. Nada de laberintos al azar.
- **Entrada → galerías → salas medianas → una sala que se recuerda → un final que lo justifica.** Cada sala, distinta de las demás por su forma, su altura, su luz o su agua.
- Vueltas que se cierran: a la sala central se llega por tres sitios. Al menos un **atajo que se abre desde dentro** y dos rincones escondidos con pista (una corriente, una luz, un paso estrecho). Sin marcador automático.
- Uno se orienta por lo que ve: el puente, los hongos, el rayo de luna. No por carteles.

## 2. Medidas

| Qué | Cuánto |
|---|---|
| Galería normal | 4 a 6 m de ancho, 4 a 5,5 m de alto |
| Paso estrecho a un secreto | 2,3 m como mínimo |
| Sala | 10 a 38 m; techo de 5 a 15 m |
| Sitio para pelear | un círculo libre de 9 m de radio, con dos o tres coberturas |
| Hueco libre de roca a lo largo de cada paso (`tubo`) | el cuerpo más grande que pasa, y algo más |

## 3. Luz

- **De noche, oscura de verdad.** Lo que se ve lo explica algo: luna por una grieta, hongos, los ojos del protagonista.
- La luz va calculada en los vértices (`luz.py`). Después, una curva: lo oscuro baja mucho más que lo claro. Sin esa curva, la cueva se ve plana y gris.
- Los hongos alumbran poco lo de alrededor. Nada de cristales de neón.
- En pelea la luz de los ojos sube (×1,6): los dos tienen que verse también en el móvil.

## 4. Sonido

Gotas sueltas y sin ritmo; eco según el tamaño de la sala; el agua se oye antes de verse. Un sonido que guía sube y se hace más seguido al acercarse.

## 5. Cámara, choques y vuelo

- La cámara nunca entra en la roca ni pasa del techo: `MAPA.dPared(x, z)` (metros hasta la pared) y `CUEVA_.techo(x, z)`.
- Quien vuela tampoco pasa del techo. Las paredes se deslizan, no paran en seco.
- Los puentes acaban a ras de suelo: un escalón de 20 cm ya atasca a alguien pequeño.

## 6. Rendimiento

- La roca va en trozos y solo se dibujan los que se ven desde donde estás. Medido: 50 a 90 mil triángulos y 21 a 39 dibujos en «Baja».
- Ninguna luz de verdad más: la de los ojos es un cálculo dentro del sombreador que ya hay.

## 7. Entrar y salir

- Se carga aparte (`viajes.js`), con su texto de carga. La partida guarda los dos lados: al salir se está donde se entró y siguen vistos los sitios de dentro.
- Al recargar dentro, se sigue dentro.

## 8. Cómo se comprueba

`node herramientas/probar-cueva.mjs` (lo lanza GitHub): todos los pasos se andan enteros, se pelea sin atravesar paredes, se sale bien y no se entra cuando está cerrada. Cómo se ve y se siente: jugándola en un PC y en un teléfono.

## 9. Errores que se evitan

Pasillos iguales · luz pareja · hongos o cristales que lo iluminan todo · puentes con escalón · hierba o piedras del bosque que se cuelan dentro · flechas que dicen por dónde ir · peleas en un pasillo.

---

# Ficha: la cueva (`cueva`)

- **Medidas**: 150 × 150 m de plano, 3932 m² de suelo libre, 10 salas y 12 pasos. **Entrada**: una grieta al fondo de la cueva pequeña del bosque. Hoy, solo en Modo prueba.
- **Salas**: la entrada, la galería del goteo, el puente de piedra (la central, con el agua debajo), las columnas, el jardín de hongos, los colores, lo más hondo (con una pintura) y dos escondidas.
- **Atajo**: un derrumbe entre el goteo y lo más hondo; cede empujando desde dentro.
- **Peleas**: columnas, hongos, colores y hondo.
- **Se rehace** con `python3 modelado/cueva/forma.py pc` y `movil` (unos 50 s cada uno).
- **Falta**: Pokémon que vivan dentro, rocas que se rompan según la fuerza y ataques que cambien el agua o las plantas.
