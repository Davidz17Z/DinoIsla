# Guía de diseño del mundo

Para cuevas, además: `CAVE_DESIGN_GUIDELINES.md`.

Se lee **antes de tocar cualquier mapa, escenario o zona** y se actualiza cuando se toma una decisión nueva. Vale para todas las regiones; lo propio del bosque inicial está al final.
La historia no se escribe aquí: lo que dependa de ella se apunta como «propuesta» o «por decidir».

## 1. Reglas que no se rompen

1. **Un mapa que ya existe se mejora, no se cambia por otro.** Se conservan medidas, caminos, sitio de aparición, lugares, zonas de pelea y escenas. Antes de tocarlo se guarda una copia (`aventura/mapas/originales/`) y fotos desde puntos fijos.
2. **Calidad antes que tamaño.** Ninguna región nueva solo porque quedaría bonita: tiene que aportar al mundo, a la historia o al juego.
3. **Cada cosa tiene un porqué.** Si no se sabe decir por qué esa planta, roca o loma está ahí, sobra.
4. **La mejora se ve sin explicarla**, desde los mismos puntos y sin efectos que tapen un mal fondo.
5. **No se inventa historia** ni se enseña algo que el jugador aún no ha descubierto.
6. **Nada de números o pruebas inventados.** Lo que no se ha medido se dice.

## 2. Dirección de arte

- Ilustración viva, no foto: volúmenes claros, siluetas que se leen de lejos, color rico pero no chillón, texturas pintadas.
- Luz cálida en lo que está al sol y fría en la sombra. El color guía: lo cálido y claro llama; lo frío y oscuro frena.
- Roca con aristas y capas, madera con vetas gruesas, hojas en ramilletes. Nada de formas básicas a la vista (cubos, conos, esferas).
- Lo astral es **raro**: si aparece en todas partes, deja de ser especial. En una zona corriente no hay nada astral.

## 3. Escala

| Medida | Valor |
|---|---|
| Protagonista (Astreo) | 0,70 m. La cámara va a su altura: una brizna de 40 cm le llega al pecho |
| Astraver | 1,80 m |
| Escalón que se sube andando | 0,34 m (`terreno.SUBE`) |
| Cuesta que se sube andando | hasta 45° (`terreno.PENDIENTE` 1,02) |
| Salto del protagonista | unos 0,7 m de alto. Escalones para saltar: **0,55–0,62 m** de alto y 1,1–1,4 m entre centros |
| Camino principal | 1,8–2,5 m de paso; senda, 0,6–1 m |
| Árbol normal / joven / anciano | 7–11 m / 2–4 m / más de 14 m |
| Pared entre alturas | 6–8 m |

Todo lo que sea para personajes más grandes o más pequeños se comprueba con el tamaño de verdad de su ficha.

## 4. Composición

- En cada parada del camino: **algo cerca** (helecho, rama, piedra), **algo a media distancia** (el sitio al que se va) y **un fondo** (pared, montes, cielo).
- Un punto fuerte por vista. Si hay dos que compiten, uno se tapa o se apaga.
- Los puntos de referencia se ven **desde varios sitios** y desaparecen y reaparecen al andar.
- Ritmo: lleno → claro → lleno. Después de un sitio cerrado, uno abierto. Un claro vacío es un descanso solo si está rodeado de algo.
- Nada en fila, nada a la misma distancia, nada del mismo tamaño tres veces seguidas.

## 5. Terreno

- Tres clases de forma: la grande (alturas, valles), la media (lomas, hoyos, repisas) y la pequeña (piedras, raíces). Una zona con solo la grande parece vacía.
- Las cuestas que no se pueden subir **son roca** y se nota. Nunca una ladera lisa de hierba a 60°.
- Las paredes son de **capas** (`farallon`), con entrantes, algún pilar, plantas que cuelgan arriba y piedras caídas abajo.
- El relieve fino va en `forma.talla` y se da **después de sembrar**: así ninguna planta cambia de sitio.
- Las lomas se apagan cerca de caminos, agua, puentes, ruinas, cuevas, zonas de pelea y escenas.

## 6. Materiales y encuentros

- Nunca un corte limpio entre dos materiales: el borde se rompe con ruido y con cosas encima (piedras, hierba, hojas).
- Agua → barro o arena → piedras y juncos → hierba. Camino → tierra pisada → piedras medio enterradas → hierba.
- Musgo donde hay sombra y humedad; hojarasca bajo las copas; roca en lo empinado.
- Las piedras se entierran entre un cuarto y la mitad. Nada apoyado «de punta» ni flotando.

## 7. Vegetación

- En **grupos** (`grupos` de `naturaleza.js`): más densa en el centro, suelta en los bordes. Nunca repartida por igual.
- Cada planta donde crecería: al sol, hierba alta y margaritas; en la niebla y la sombra, campanillas; arriba, espigas; al pie de árboles grandes y tocones, setas; en agua quieta, nenúfares; en orilla blanda, juncos; en orilla empinada, peñas.
- **Edades mezcladas**: jóvenes al borde de los claros, adultos, alguno seco (en el pantano), tocones y troncos caídos en lo viejo.
- Cada altura o zona tiene su flor y su árbol más frecuente: se tiene que saber dónde se está sin mirar el mapa.

## 8. Caminos

- **Principal**: claro, ancho, lleva a todo lo necesario. **Secundario**: se intuye. **Senda**: medio borrada (`SENDAS`), lleva a un secreto o a un atajo.
- Sin flechas ni marcas: guían la luz, el color del suelo, un hueco entre árboles, algo que asoma.
- Un atajo ahorra camino pero **nunca** es la única forma de llegar. Todo lugar obligatorio se alcanza andando.
- Un secreto siempre tiene una pista a la vista (un rayo de sol, unas flores, una losa que sobresale).
- Los bordes del mapa son naturales: monte, roca, agua o un corte. Nunca una pared invisible en medio de un prado.

## 9. Luz y aire

- La luz del suelo se **calcula** con los árboles de verdad (`hornea-luz.mjs`). Si cambian árboles, rocas, paredes o terreno hay que repetirla.
- Cada zona tiene su aire: cuánta niebla, de qué color y hasta dónde se ve. Los rayos de sol, pocos y con motivo.
- Un sitio oscuro necesita algo que se lea contra lo oscuro (hongos, un claro al fondo).
- Hora y tiempo: hoy cada mapa tiene los suyos fijos. No se simula lo que no existe; si algún día hay día y noche, la luz calculada necesita una por hora.

## 10. Sonido y música

- Cada sitio se reconoce con los ojos cerrados: agua con su distancia, viento arriba, eco en la cueva, silencio en la niebla.
- Los sonidos fijos salen de su sitio (`espacio.js`). Los pasos dependen del suelo.
- La música cambia por zonas (`SITIOS` en `musica.js`) y deja hueco: no suena todo el tiempo.

## 11. Vida

- Primero el sitio, después quien vive en él: dónde come, dónde se esconde, por dónde pasa. Un Pokémon parado en medio de un prado no es un habitante.
- Vida pequeña con motivo: mariposas donde hay flores al sol, libélulas sobre los nenúfares, luciérnagas en la niebla, pájaros que se asustan al correr (`vida.js`).
- **Por hacer**, y con el autor: qué Pokémon viven en cada zona, sus costumbres y sus horas.

## 12. Lo que cuenta el sitio

- Huellas de algo que pasó: un árbol arrancado, un surco, unas columnas caídas. Se enseña; no se explica con un cartel.
- Si una huella diría algo nuevo de la historia, es **propuesta** hasta que el autor la acepte.

## 13. Explorar con las habilidades de cada Pokémon

Volar, nadar, trepar, cavar, romper, alumbrar… abren atajos y secretos, no el camino principal. Hoy funcionan andar, saltar, nadar y volar. Al añadir una nueva:

- Se apunta en las capacidades de la ficha, nunca con el nombre de un Pokémon escrito en el mapa.
- El mapa dice **qué pide** el obstáculo, y cualquiera que pueda hacerlo pasa.
- Siempre se puede salir de donde se ha entrado.

## 14. Peleas en el mapa

- Las zonas están en `combate/datos/escenarios.json`. Cada una necesita unos **11 m de radio casi despejados** (`DESPEJADO` en el mapa), sin cuestas fuertes y con sitio para la cámara.
- Cobertura baja en el borde, no en el centro. Alguna salida vertical (piedra, loma).
- El fondo no compite con la pelea: ni flores altas ni luces en el centro.

## 15. Romper cosas

Clases: **decorativa** (hierba, flores: no participa), **que reacciona** (se mueve o suena), **rompible** (roca, tronco, arbusto: `combate/datos/objetos.json`, con material, masa y aguante), **rompible a medias** (peñasco → rocas → cascotes), **de estructura** (paredes, puentes, árboles del mapa) y **protegida** (lo que hace falta para avanzar).

- Se rompe según la fuerza del ataque y el material, no por un guion.
- Las dos últimas no se rompen. Nada de lo que se rompe puede cerrar un camino.
- Lo roto en una pelea vuelve a estar al repetirla. Si algún día algo debe quedar roto para siempre, se guarda en la partida con un nombre fijo.

## 16. Rendimiento

- Lo de lejos tiene menos detalle y lo pequeño deja de dibujarse (`corte`). Las plantas pequeñas no hacen sombra calculada.
- Todo lo repetido se dibuja junto (`capa`). Una pieza nueva son 1 o 2 llamadas de dibujo.
- Tope al mejorar un mapa: **+15 % de triángulos** en «Baja» y en móvil, medido desde los mismos puntos.
- En calidad baja se quita adorno, **nunca** caminos, coberturas, atajos ni nada con lo que se choque.

## 17. Preparado para crecer

- Todo lo del mapa vive en su ficha de `MAPAS` (`aventura/mapas/`): medidas, caminos, lugares, luz, agua. Ningún sistema general lleva coordenadas de un mapa.
- Los lugares tienen `id` fijo: la partida guarda esos nombres. No se cambian ni se reutilizan.
- Cada región deja preparado por dónde se entra y se sale, con un borde que se pueda abrir.
- Las piezas nuevas van en `naturaleza.js` para que sirvan en otros mapas, y con números al azar propios (una semilla): el mismo mapa siempre sale igual.
- Lo que venga de fuera se apunta con su licencia en `recursos/CREDITOS.md` y en `creditos.js`.

## 18. Errores que se evitan

Prados lisos y vacíos · árboles iguales o en rejilla · piedras al azar · caminos rectos y de ancho constante · la misma textura repetida a la vista · cosas flotando o metidas unas en otras · bordes cuadrados · paredes invisibles · agua cortada a cuchillo contra la hierba · color saturado en todo · luz plana · niebla o brillos para tapar un fondo pobre · adornos sin motivo · un mapa enorme con poco dentro.

## 19. Cómo se comprueba

| Qué | Con qué |
|---|---|
| Nada flota, nada estorba, se llega a todo, los atajos se suben, sitio para pelear, sin zonas vacías | `node herramientas/mapa-revisa.mjs pc` y `movil` |
| Caminos enteros, cámara, agua, sonido, luz, guardar y volver, fotos | `node herramientas/probar-mapa.mjs` (lo lanza GitHub) |
| La cueva: pasos, peleas, entrar y salir | `node herramientas/probar-cueva.mjs` (lo lanza GitHub) |
| Peleas en el mapa | `node herramientas/probar-pelea.mjs` (lo lanza GitHub) |
| Que se vea bien y se sienta bien | Jugándolo en un PC y en un teléfono de verdad. Esto no lo sustituye ninguna prueba |

Nota de calidad (0 a 100): arte e identidad 15 · composición 10 · terreno y recursos 10 · exploración y caminos 15 · peleas 15 · vida 10 · lo que cuenta el sitio 5 · choques y navegación 10 · rendimiento en PC y móvil 10. Cada nota lleva al lado lo que se ha visto o medido.

## 20. Ficha de cada región (obligatoria antes de construirla)

```
Nombre provisional:            Propósito en la historia:
Identidad del lugar:           Bioma:
Geografía:                     Medidas:
Tiempo de exploración:         Puntos de referencia:
Caminos principales:           Caminos secundarios:
Secretos:                      Pokémon que viven ahí:
Peligros:                      Habilidades para explorar:
Zonas de pelea:                Cosas que se rompen:
Conexiones:                    Luz:
Colores:                       Música:
Sonido del ambiente:           Recursos que hacen falta:
Presupuesto de rendimiento:
```

---

# Ficha: bosque inicial (`bosque-inicial`)

- **Nombre provisional:** Bosque inicial. **Propósito en la historia:** el comienzo del juego; el detalle lo decide el autor.
- **Identidad:** un bosque en tres escalones. Abajo, luz y agua; en medio, niebla; arriba, cielo abierto. **Bioma:** bosque templado húmedo.
- **Geografía:** dos paredes de roca de 6 a 8 m separan las tres alturas (agua a 0, 7 y 14,5 m). El río baja del norte y cae dos veces.
- **Medidas:** 230 × 230 m, unos 26.900 m² pisables. **Caminos:** 650 m de principales y 150 m de sendas.
- **Tiempo de exploración (estimado, sin medir con jugadores):** 3 o 4 minutos siguiendo el camino; de 10 a 15 viéndolo todo.
- **Puntos de referencia:** el cráter, la laguna con su cascada, los hongos que brillan, las ruinas, el pantano, la cueva tras la cascada, el árbol anciano, el mirador y la salida.
- **Secundarios:** el lado oeste de la laguna, la senda del árbol anciano, la del claro, las que bajan a las losas.
- **Secretos:** el claro de flores (pista: un rayo de sol y una senda casi borrada) y dos atajos de losas por las paredes del oeste (pista: escalones que sobresalen de la roca).
- **Pokémon que viven ahí:** por decidir con el autor. **Peligros:** ninguno fuera de las peleas.
- **Habilidades:** saltar (losas), nadar (laguna y pantano), volar (todo).
- **Zonas de pelea:** el claro, la arboleda, la orilla del pantano, el altiplano. **Se rompe:** roca, peñasco, tronco, arbusto.
- **Conexiones:** la salida, al noroeste. Los demás bordes son monte y roca y se pueden abrir.
- **Luz:** sol bajo de mañana, calculada en el suelo; niebla en medio. **Colores:** verdes con tierra dorada abajo, verde azulado en medio, verde claro y malva arriba.
- **Música y sonido:** una pieza por zona; agua, viento, pájaros, eco en la cueva.
- **Recursos:** los que ya hay. Las piezas nuevas se generan en `naturaleza.js`, sin archivos ni licencias de fuera.
- **Presupuesto:** hasta 200 mil triángulos y 135 llamadas por vista a pie en «Baja» y en móvil.

## Decisiones tomadas en este mapa

1. Las tres alturas, los caminos y los nueve lugares de siempre no se tocan. El árbol anciano es el décimo.
2. Todo lo añadido va en `detalla`, después de `siembra`, con su propia semilla (4911). Se puede quitar esa función y queda el bosque de antes.
3. Una flor por altura: margaritas abajo, campanillas en la niebla, espigas arriba.
4. Paredes con `farallon`; el hueco de caminos, cascadas y cueva se respeta solo.
5. Las losas van pegadas a la pared a 3,55 m de su línea: más adentro se choca con la roca.
6. Copia del mapa anterior: `aventura/mapas/originales/bosque-inicial-v48.js` (no se compila; para volver a él, copiarlo sobre `inicial.js` y recalcular la luz).
