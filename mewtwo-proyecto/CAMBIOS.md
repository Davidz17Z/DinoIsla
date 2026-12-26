# Historial de cambios

Lo más nuevo arriba. Cada IA que trabaje en el proyecto añade aquí su entrada (ver `PARA-IA.md`).

## Mapas grandes y noche (v67)

- **Mapas dibujados fuera del juego**: `herramientas/importa-mapa.mjs` convierte tres archivos (`altura.png`, `zonas.png`, `mapa.json`) en un `mapa-<id>.bin` que lee `aventura/mapas/archivo.js`. `modelado/mapa/revisa.py` dice qué falla antes de importarlo. Caben 640 × 640 m, casi tres veces más de lado que el bosque.
- **«Llanura de prueba»**: un mapa hecho con números, no es un lugar del juego. Está en Ajustes → Pruebas → Mapa, para medir y probar.
- **Terreno**: en los mapas grandes, de lejos, el dibujo del suelo se ensancha. Antes se veían rayas en las lomas.
- **Noche**: luna, estrellas, nubes, rayos de luna, luciérnagas, búhos y grillos. El agua, la cascada y las hojas tienen su color de noche. Se elige en Ajustes → Pruebas → Hora, o con `VIAJES.hora(true)`; el juego vuelve a cargar en el mismo sitio.
- **Escenas**: `mundo.ojosEnCine={fuerza,hacia}` deja que los ojos del protagonista alumbren durante una escena en la cueva.
- **Prueba nueva**: `herramientas/probar-importa.mjs`, sin navegador, también en GitHub Actions.

## Astraver nuevo, de Astra (v66)

- **Cuerpo y animaciones de Astraver** hechos por Astra («Pantera 03»): forma más de felino, aleta en la espalda y patas nuevas. Explorando va a cuatro patas (camina, trota, corre y galopa); en las peleas se pone de pie, con guardia propia, defensa propia y dos directos. Guía en `modelado/astraver/LEEME.md`.
- **Al integrarlo**: las pisadas suenan cuando se posa cada pata, el cuerpo se inclina en cuestas y curvas, y la guardia no se mezcla con las posturas de los demás ataques. Al saltar en pleno galope el antebrazo daba un latigazo de 138° en un cuadro; ahora, 38° como mucho.
- **Arreglado**: la luz calculada del bosque no valía para los árboles y rocas de la v65, y el juego volvía a la de antes. Está recalculada.
- **Coste**: mismo número de triángulos (PC 33.546; móvil 14.526). El juego pesa 0,25 MB más.

## Combate: leer, esquivar, perseguir y rematar (v65)

Mapa, personajes, ataques y partidas guardadas siguen igual. Las reglas nuevas van en `aventura/combate/nucleo` y sus números en `datos/`.

- **Arreglado**: después de caer al suelo una vez, el jugador peleaba agachado el resto del combate. Y un jefe volador casi nunca llegaba a volar.
- **Cámara**: el jugador ocupa un 38 % del alto de la pantalla (antes, un 22 %). Si una roca o un tronco estorba, prueba a mirar desde más arriba y rodeándolo, en vez de pegarse a la nuca. El follaje que tapa la acción se vuelve transparente. Al cruzarse con el rival espera, y gira despacio; la palanca conserva su dirección hasta que se mueve otra vez. Si el rival sale de la pantalla, una flecha dice por dónde está.
- **Perseguir**: un segundo toque de salto en el aire lleva hasta el rival si está a tiro. El botón cambia a «Perseguir» solo cuando se puede. Una vez por salto; gasta aguante; un obstáculo lo corta; si el rival se aparta, falla. El tutorial lo enseña.
- **Golpes con peso**: empujón y daño van por separado, el cuerpo recula hacia donde le dan, hay polvo, escombros y hojas según la fuerza, y chocar contra una roca hace daño una sola vez. El que sale lanzado puede recuperarse antes de caer.
- **Daño del jefe**: lo que avisa mucho duele más y lo menudo, menos (`golpea`, en los datos del jefe). El total de la pelea queda casi igual.
- **Vuelo Rasante**: pliega las alas y se inclina, corrige la dirección mientras se prepara y la fija 0,2 s antes. El suelo enseña por dónde va a pasar: ámbar y, al fijarse, rojo. Si falla, se queda vendido casi un segundo.
- **Plumas Doradas**: en grupos con hueco para pasar entre medias, y marcadas en el suelo antes de caer. **Batir de Alas**: aparta a quien se queda debajo.
- **El jefe** usa la altura, planea, rodea, elige por distancia, altura y energía, y se cubre si se le repite lo mismo. No lee los botones.
- **Interfaz**: barras más gruesas sobre fondo oscuro, con el daño reciente bajando despacio. Antes, por la punta fina, perder un 10 % de vida borraba un 1 % del dibujo y no se veía: ahora se corta según lo que ocupa; marca del rival pequeña y con color según lo que pasó; nombre del ataque y qué hacer, sobre fondo oscuro y sin taparse; «Cerrar» en el propio botón de Poder; tiempos de espera más grandes; lo que dice el jefe, a un lado.
- **Andar de lado y hacia atrás**: los pies siguen la dirección en que se mueve, sin patinar.
- **Bosque**: rocas hundidas en las cuestas en vez de apoyadas por un lado, árboles con más variedad de verde, altura e inclinación, sombras de contacto y más diferencia entre sol y sombra. La onda de un golpe fuerte sacude la hierba y las hojas.
- **Coste por cuadro** (navegador sin tarjeta gráfica, pelea del jefe en Baja): PC 71,5 → 72,1 mil triángulos y 67 → 63 dibujos; móvil 42,3 → 42,0 mil y 50 → 48.

## Más calidades, ajustes sueltos y una prueba de esfuerzo (v64)

Medido en un navegador sin tarjeta gráfica: vale para memoria, parones y lo que se dibuja, no para los FPS de un aparato de verdad.

- **Texturas comprimidas en el móvil (ASTC)**: el suelo, las plantas y la corteza ocupan en la tarjeta 5,2 MB en vez de 22,7, y la tarjeta mueve menos datos por punto. Si el aparato no las lee, se usan las de siempre. Los archivos `aventura/recursos/*.astc` se rehacen con `modelado/texturas/` (ver `PARA-IA.md`). La versión móvil pesa 7 MB más.
- **Calidades «Muy baja» y «Automática»** (`gui/perfiles.js`). «Muy baja» es «Baja» con menos nitidez, bosque, hierba, detalle y adornos. «Automática» elige por la gráfica, mira unos minutos cómo va y corrige para la próxima vez que se abra; nunca cambia a mitad del juego. Quien no ha elegido nada va en automática.
- **Ajustes sueltos** encima de cualquier calidad: distancia del bosque, hierba, detalle de los personajes, adornos de los ataques y límite de 40 FPS. Se aplican al momento (`DETALLE`, `recursos.js`). Los avisos de los ataques, las zonas de golpe y la IA no dependen de ellos.
- **Prueba de esfuerzo** (Ajustes → Pruebas, `gui/esfuerzo.js`): siempre las mismas seis escenas, con FPS, cuadros peores y tirones de cada una, y la prueba anterior al lado. Va en «Copiar diagnóstico». Deja la partida donde estaba; si empieza una escena de la historia o se sale del juego, se cancela.
- **Calor (app de Android)**: si el teléfono avisa de que se calienta, el juego baja la calidad poco a poco antes de que el sistema lo frene. Se puede quitar en Ajustes. Hace falta Android 10.
- **Si quien no llega es el procesador** y no el dibujo, los personajes del fondo se mueven menos veces por segundo desde más cerca. El jugador y los rivales, nunca.
- **Contador «Detallado»**: gráfica de los últimos 300 cuadros con los tirones marcados, personajes a la vista, partículas, trozos de suelo y calor.
- **Empezar la pelea del jefe**: de 143–160 ms a 121–139. La voz que solo usa un personaje se prepara cuando él pelea, y los botones táctiles ya no miden la pantalla uno por uno.
- **Arreglado**: al acabar cualquier escena, el juego dejaba de medir el procesador y la gráfica (`cine.js` quitaba el dibujo de `rendimiento.js`), así que el contador, el diagnóstico y «Medir mi equipo» daban datos viejos. Quien tenga guardado un diagnóstico anterior no debe fiarse de esas dos cifras.
- **Memoria**: ocho peleas seguidas, ocho contra el jefe, 17 personajes cambiados tres veces, menús y paseo. Mallas, texturas, programas y objetos de la página no crecen. No había fugas.

## Menos trabajo por cuadro, sobre todo en las peleas (v63)

Medido antes y después con el mismo guion, en un navegador sin tarjeta gráfica (cuenta lo que se dibuja y lo que tarda el procesador; los FPS de un equipo de verdad no se pueden medir así).

- **Problema principal**: los personajes grandes se dibujaban con casi todos sus triángulos aunque ocuparan poco en pantalla, y otra vez entera para la sombra. En las gráficas integradas y en los teléfonos medios eso es lo que manda.
- **`ligeras.js`, rehecho**: cada cuerpo tiene tres versiones ligeras y se elige por lo que ocupa en pantalla, según la calidad y el escalón, con margen para que no salte de una a otra. La sombra y las estelas usan las más ligeras. Se calculan en segundo plano (Web Worker), sin parar el juego. Sustituye a los dos sistemas anteriores (`gente.js` y `actores.js`), que lo hacían en el hilo principal.
- **Pelea del jefe**, triángulos por cuadro con sombras: PC en Baja 111.600 → 62.800; móvil en Ultra (escalón 6) 117.600 → 62.100 y 68 → 58 dibujos. **Paseando con él**: PC en Baja 137.500 → 89.600; móvil en Media 137.800 → 92.900.
- **Parones**: elegir al personaje más pesado paraba el juego 376 ms y ahora 58; empezar la pelea, 217 → 187. Los sonidos de los ataques se fabrican en segundo plano desde que se abre el juego, y `huesos.js` lee los modelos de una vez.
- **Por cuadro**: la hierba de la pelea ya no obliga a cambiar de programa dos veces, y la interfaz no vuelve a medir la pantalla en cada cuadro.
- **Contador de FPS «Detallado»** (Ajustes → Sonido y rendimiento): tiempo de cuadro, 5 % y 1 % peores, procesador, gráfica (o que no se puede medir), qué limita, dibujos, triángulos, texturas, memoria. La tecla P lo enseña o lo quita.
- **`herramientas/presupuesto.mjs`**: revisa modelos, imágenes y sonidos, y avisa al compilar si algo pasa de su presupuesto. Los números, en `PARA-IA.md` → «Rendimiento».
- **Música**: pieza nueva del autor para el jefe de prueba (`cielo`), por trozos y a cuatro velocidades. `entra`: una introducción que suena una sola vez. `funde`: partes que se funden despacio. Solo se empaqueta la música de los jefes que hay.
- **Jefes con `dice`**: hablan al llegar, y mientras no pegan ni se les pega; se puede saltar. La música rompe justo antes del primer ataque.
- **Fichas con `pokedex`** (`categoria`, `textos`): se leen en la Pokédex.
- No cambian ni las reglas del combate, ni la IA, ni las zonas de golpe, ni la imagen de cerca.

## Un jefe nuevo que vuela, y la música corre al paso de la pelea (v62)

- **Personaje nuevo del autor** (en `privado/`, no va en el repositorio): un ave enorme con sus animaciones y ataques propios. Es el rival de «Combate final (prueba)». `privado/combate/jefes.json` cambia lo que haga falta de cada jefe sin tocar los de aquí.
- **Anatomía `zancuda`** y sus posturas (`poses.js`): patas largas, a las que se llega desde el suelo. `remonta` (`anatomias.json`): de vez en cuando se levanta un rato y pelea desde el aire.
- **Movimientos nuevos** (provisionales): `ala-1`, `ala-2`, `ala-suelo`, `garra-alta`, `garra-aire`, `plumas-doradas`, `vuelo-rasante`, `haz-del-pecho`, `gran-vendaval`. Dibujo nuevo `pluma`.
- **Entrada del jefe**: con `entrada` en sus datos, baja planeando, se posa y abre las alas; mientras, ni pega ni se le pega.
- **Cámara**: con rivales de más de 3,4 m baja un poco y mira hacia arriba, para que se les vea la cabeza.
- **Caída propia**: un personaje con `capa.digno` se arrodilla él solo en vez de rodar.
- **Música del jefe**: fuera los tambores, el redoble, el pulso grave y los latidos. No suena nada encima del tema. Ahora la pieza **cambia de velocidad** con la pelea (72, 78, 84 o 91 pulsos por minuto, mismo tono): sube con los golpes, con cada fase y cuando a alguien le queda poco, y baja si los dos descansan. Cambia al empezar un compás, sin perder el sitio, y aguanta al menos dos. En los cambios de fase el tema se aleja y vuelve de golpe.
- **Memoria**: la pieza va en un archivo por trozo y velocidad, y solo se abren los que hacen falta.

## La música del jefe cambia con la pelea, y se oye (v61)

- **Por qué no se oía**: la pieza empezaba con 32 s suaves, casi todo graves que un teléfono no da, y además pasaba por el compresor de los golpes. En la banda que da un teléfono, el ambiente sonaba tan fuerte como ella.
- **`modelado/musica/jefe.py`**: saca de la pieza cinco trozos en bucle justo (72 pulsos por minuto), los deja parejos y fuertes, cuenta los graves con sus armónicos y hace los tambores y el redoble. La introducción suave ya no suena en la pelea.
- **`aventura/musica-viva.js`** (`musicaViva`): pasa de un trozo a otro al empezar un compás. Momentos: `lucha` (empieza por el tema, a todo), `fuerte` (segunda fase, con tambores), `peligro` (te queda menos del 30 % de vida) y `final` (al jefe le queda menos de un tercio). En los cambios de fase, un redoble crece y el trozo nuevo entra justo al romper.
- **Corazón**: con menos del 30 % de vida se oyen latidos al compás de la pieza, en cualquier pelea.
- **Salida propia**: la música ya no pasa por el compresor de los golpes; todo se junta en un tope final que solo actúa en los picos. Medido en el juego: unos 17 dB más en la pelea del jefe. Las demás piezas de pelea también suben, y los golpes un poco.
- **Peleas sin viento**: ni viento, ni hojas, ni vendaval, ni ventisca. La lluvia queda flojita.

## Si se cortan los gráficos, el juego se recupera solo; y el viento deja oír la música (v60)

- **Fallo grave**: cuando el teléfono le quitaba la tarjeta gráfica al juego, este se recargaba y, si aún no se la habían devuelto, se rendía al primer intento («No se ha podido abrir el juego»). Ahora guarda, avisa, se vuelve a abrir solo (varios intentos, cada vez con más calma) y sigue donde se estaba. En la app de Android, si recargar no basta, se cierra y se abre entera. Al final hay un botón «Volver a intentar» y otro «Copiar informe».
- **`aventura/cortes.js`** (`CORTES`): lleva los cortes y una «caja negra» con lo que se estaba haciendo (cada 4 s). Con dos cortes en 20 minutos baja la calidad un punto y lo dice. Todo sale en «Copiar diagnóstico», con la memoria del teléfono y los últimos cierres que apuntó Android. `src/escena/render.js` pregunta a `window.alCortarse` y `window.alVolverGrafica`; en la arena no existen y todo sigue igual.
- **Lo que no se sabe todavía**: por qué el teléfono corta los gráficos. En la emulación no hay errores ni crece la memoria, ni volando ni con los ataques del jefe. Hace falta el diagnóstico de un teléfono de verdad.
- **Sonido**: la música de las peleas y sobre todo la del jefe, más fuerte; la lluvia y el vendaval de las peleas, la mitad o menos; el viento de pasear, algo más bajo. En la pelea, todo el ambiente se aparta un poco si hay música.

## La cueva, viajes entre mapas y pelea de prueba contra un jefe (v59)

- **Mapa `cueva`** (`aventura/mapas/cueva.js`, `aventura/cueva.js`, `modelado/cueva/`): diez salas y doce pasos, con techo, puente, agua, hongos, luz calculada y un atajo que se abre desde dentro. Es oscura: alumbran la luna, los hongos y los ojos del protagonista. Guía y ficha en `CAVE_DESIGN_GUIDELINES.md`.
- **`aventura/viajes.js`** (`VIAJES`): puertas entre mapas (`MAPA.puertas`), fundido, guardado de los dos lados y recarga. A la cueva solo se entra en Modo prueba (o con la nota `cueva-abierta`).
- **Dentro**: la cámara y quien vuela respetan paredes y techo (`MAPA.dPared`, `CUEVA_.techo`), eco según la sala, gotas y un sonido grave que viene del fondo.
- **Luz de los ojos** (`luz.js`, `ojos`): sale de `raiz.userData.ojos` del actor. En la arena no cambia nada.
- **Jefes** (`combate/nucleo/jefe.js`, `combate/vista/jefe.js`, `combate/datos/jefes.json`): más vida, fases que no se pueden saltar, un temblor en cada cambio y una curva que sigue la música: cuando afloja, el jefe deja aire. Hay uno, `final`, y es solo una prueba: Menú → Combate de prueba → «Combate final (prueba)», en Modo prueba y si está ese Pokémon.
- **`PELEA.alDibujar`**: para pintar efectos propios dentro del cuadro. **`musica.prepara / pone / segundo`**: abrir una pieza antes, ponerla desde el principio y saber por dónde va.
- **Música** `jefe`: 160 s en bucle. Créditos puestos (lleva notas de trompeta con licencia CC BY 3.0).
- **Prueba nueva**: `herramientas/probar-cueva.mjs`.

## Cámara de pelea más cerca, humo ligero, aviso de ataque nuevo y paseo por el puzle (v58)

- **Cámara de la pelea**: más cerca, sigue más deprisa y se corre hacia el rival medio cuerpo como mucho. El jugador no puede salir de la parte central de la pantalla, aunque lo lancen o un árbol obligue a acercar la cámara. La cámara de mirar una pelea sin jugar no cambia.
- **Humo y polvo**: lo que frenaba las peleas. Tras un Terremoto, las nubes llegaban a pintar 12 veces la pantalla entera en un cuadro. Ahora hay un tope por cuadro (`TOPE_MANCHA`, en `efectos.js`): si se pasa, todas las manchas encogen a la vez; y lo que está pegado a la cámara se aclara.
- **Calidad automática**: peleando se tarda más en volver a subir la nitidez, para no estar cambiándola entre ataque y ataque.
- **Choques de ataques**: menos resplandor blanco, que tapaba a los dos.
- **`aventura/ensena.js`** (`ENSEÑA`): cartel «Nuevo ataque» al aprender uno, con cómo se usa según se juegue con dedos, teclado o mando; y el paseo de la cámara por las estrellas de un ENIGMA con `enseña: sí`. Una sola vez por partida: notas `ataque-<movimiento>` y `vio-<enigma>`.
- **`PELEA.empieza({…, tutorial: 'ataque'})`**: tutorial corto (lanzarlo, cargarlo, la energía) en la primera pelea con un ataque nuevo. `TUTORIAL.ATAQUE`.
- **Saludo**: en la aventura, el protagonista solo dice el nombre que ya tenga. En la arena sigue igual.

## El protagonista cobra vida, ataques de estrellas y suelo que responde (v57)

- **`src/personaje/astreo.js`**: gestos propios cuando está tranquilo (ladea la cabeza, bosteza, se mira la mano, se mece, se rasca la oreja), jadea después de correr mucho, se inclina en las cuestas y tiene su propio gesto de lanzar la chispa.
- **`aventura/atencion.js`**: `mundo.foco()` dice a quién o a qué mira: a quien le habla y, si no, a lo que tiene cerca y delante. En las conversaciones escucha de cinco maneras distintas según la frase.
- **Ataques del protagonista, dibujados de nuevo** (sin cambiar daño, alcance ni tiempos): Chispa Astral es un trozo de cielo con aros y estrellas en órbita que al chocar deja una constelación; Rapidez lanza estrellas de cinco puntas; Ataque Rápido es un cometa; las zarpas marcan tres garras; el cabezazo suelta estrellas; Doble Equipo brilla en vez de echar humo. Posturas `movimiento@astreo` en `poses.js`. Formas nuevas del dibujante: `garra`, `estrella5` y `nebulosa`; y `EFECTOS.constela`.
- **Golpe crítico** (todos): la estrella blanca tapaba a los dos; ahora es pequeña y dorada.
- **`aventura/pisadas.js`**: los pies levantan lo que pisan: polvo, briznas, hojas secas, barro o piedrecitas. Vale para el protagonista, los demás personajes y las peleas. Un solo dibujo y un número fijo de motas.
- **Pasos en la tierra**: sonido nuevo, suave y grave.
- **Guía**: pocas motas, pequeñas y tumbadas en el suelo; la columna de luz, más tenue.
- **Cámara**: se puede mirar hasta arriba del todo (`mundo.miraAlto`; la arena sigue igual).
- **Lo de prueba, fuera del juego**: los personajes y objetos `prueba-*` están en `aventura/guion-pruebas.txt`. Se compilan solo si no hay guion de la historia o con `CON_PRUEBAS=1`.

## Guía hasta la meta, puzle con la chispa, ruinas nuevas y gráficos sin recargar (v56)

- **`aventura/gui/guia.js`**: cuando la meta tiene sitio, un hilo de motas de luz va por donde se puede andar (esquiva árboles, rocas y agua honda), una columna de luz marca el sitio y una estrella en pantalla dice los metros. También sale la ruta en el mapa. Ajustes → Interfaz: siempre, solo al perderse o nunca.
- **El rumbo ya no desaparece** al explorar. Se puede poner «Al girar» o «Nunca». El texto de la meta también se queda, más tenue.
- **`aventura/chispa.js`**: disparar con la mano fuera de las peleas. Un sello con `responde: chispa` solo se enciende de un disparo. La primera vez que se toca un sello `mano` de un ENIGMA con `aprende: escena`, el protagonista descubre que sabe hacerlo.
- **`aventura/mapas/ruinas.js` y `aventura/canales.js`**: las ruinas del bosque inicial, labradas de nuevo: anillos de losas, columnas, tambores caídos, una puerta y canales por los que corre la luz de cada sello encendido.
- **`aventura/punto.js`**: si el juego se cierra o se reinicia a mitad de una escena, de una pelea de la historia o de una conversación larga, «Continuar» sigue ahí.
- **`aventura/gui/imagen.js`**: los gráficos se cambian al momento, sin recargar. Lo que se construye al cargar (detalle del bosque, texturas, bordes suaves, poner o quitar del todo las sombras) queda para la próxima vez, o con «Reiniciar ahora y volver aquí».
- **Andar con calma**: capacidad `paseo` (m/s) para quien tenga un paso propio al pasear.
- **`horno.censo`**: la cuenta de plantas de la luz calculada se hace antes de colocar las ruinas; ellas no la cambian.
- **De prueba**: el ENIGMA `prueba-chispa`, en el modo prueba.

## Salvajes que te ven venir (v55)

- **`aventura/salvajes.js`**: un PERSONAJE con `salvaje: 5 m` se pone alerta al ver al jugador, va hacia él rodeando árboles y rocas, y empieza su escena sin que nadie le hable. Si se le dice que no, le deja en paz hasta que se aleja y vuelve.
- **`[pelea Fulano nivel 3 -> si-gana, si-pierde]`** en el guion: pelea de la historia en ese mismo sitio. Da experiencia, deja la nota `salvaje-<id>` (`gana` o `pierde`) y la conversación sigue por donde toque. Quien viaja con el protagonista se aparta y mira.
- **Ataques nuevos**: `mordisco`, `aullido`, `paralizador` y los golpes básicos `dentellada-1/2` y `testarazo-1/2`, con posturas propias (y otras para cuerpos de cuatro patas bajos).
- **Arreglado en las peleas**: la malla ligera de los cuerpos (`ligeras.js`) incluía los triángulos de su sombra, que se dibujaban encima: rayas y manchas deformadas, y trabajo de más. Ahora solo lleva lo que se ve, y tanto ella como las de lejos (`aligera`, en `gente.js`) respetan el recorte de la textura.
- **De prueba**: el personaje `prueba-salvaje`, en el modo prueba. Solo reta si existe la nota `prueba-reta`.

## Compañero de viaje, mira para lanzar piedras y puzles (v54)

- **`aventura/compania.js`**: alguien del guion puede viajar con el protagonista (`[acompaña Fulano]`). Pisa por donde ha pisado el jugador y, si no puede seguirle, aparece a su lado. También lleva las `ZONA`: comentarios al pasar por un sitio, sin parar el juego.
- **`aventura/lanzar.js`**: la mira vuelve, fuera de las peleas. Se coge una piedra de un montón, la cámara se pone al hombro y unos puntos enseñan por dónde irá. En el móvil se lanza con el mismo botón de hablar: no hay botones nuevos.
- **`aventura/enigmas.js`**: puzles de luces escritos en el guion (`ENIGMA`), con sellos que se tocan o se encienden de una pedrada y se apagan al rato.
- **La meta puede llevar un sitio**: sale en el rumbo y en el mapa.
- **Objetos nuevos**: `sello`, `losa`, `monton` y `huellas`.

## Evolución, y Gardevoir con la misma luz que los demás (v53)

- **`aventura/evolucion.js`**: la evolución es una escena de cine de 14 segundos en el sitio donde está el jugador. La luz sube por el cuerpo, la silueta se recoge en una gota, crece y toma la nueva forma, y la luz se rompe en trozos. Vale para cualquier par de especies: `EVOLUCION.empieza('id')`. Se puede saltar.
- **Datos**: «evoluciona» en las fichas de especie (`[{a, nivel}]`). El nivel está apuntado, pero todavía no hace evolucionar solo.
- **Menú → Personaje**: botón «Evolucionar a…», solo en modo prueba o cuando la historia ya lo haya contado. En el guion: `[evoluciona astraver]`.
- **Gardevoir, en la aventura**: usa la luz del bosque como los demás, sin contorno de tinta, y con la sombra que se hace su propio cuerpo (`sombraPropia`, en `huesos.js`). En la Arena está igual que siempre.
- **La vitrina de los menús** tiene siempre la misma luz: antes le llegaban las nubes y la sombra del sitio donde estuviera el jugador, y cada personaje se veía más claro o más oscuro según el momento.
- **Arreglado**: en el móvil, crear por segunda vez un personaje con ojos dibujados daba un error de textura en la consola.

## La pantalla del teléfono ya no se queda en 60 (v52)

- **Lo que pasaba**: Android mira a cuántos cuadros va lo que hay en pantalla y baja la pantalla hasta ahí. En un teléfono de 120 Hz el juego empezaba a 80 y, al rato, la pantalla bajaba a 60 y ya no volvía, tampoco en pausa. Lo que pide cada superficie cuenta según lo que ocupa, y la que pedía 120 medía 2×2 puntos.
- **App de Android**: la petición sale ahora de una franja transparente que ocupa un cuarto de la pantalla. Un vigilante mide cada pocos segundos a cuánto deja ir el teléfono y, si baja, lo vuelve a pedir de otra manera (cinco en total). Cada cambio queda apuntado en Ajustes → Imagen.
- **`RENDIMIENTO.despierta()`**: cuando la pantalla vuelve a su velocidad, el juego busca otra vez cuánto puede dar, sin esperar tres minutos.

## Cuatro patas cortas, bailarina y tope de cuadros a la vista (v51)

- **Dos formas de cuerpo nuevas para las peleas**: `cuadrupedo-bajo` (patas cortas, cabeza baja) y `bailarina` (de puntillas, golpes de baile). `POSES` busca primero la postura propia y, si no la hay, la de cuatro patas.
- **Movimientos nuevos**: Latigazo ×2, Placaje, Palmada, Revés, Pirueta, Patada alta, Látigo Cepa (el golpe que más lejos llega), Hoja Afilada, Hoja Mágica (persigue), Bomba Lodo, Desarrollo y Rayo Solar. Habilidades: Espesura y Clorofila.
- **`capa.blanco` y `capa.mov`**: un cuerpo que se anima solo sabe ya a dónde apunta y qué movimiento hace, para llevar allí una liana, una cola o un tentáculo.
- **`modelo.alto`** en la ficha: la altura del cuerpo cuando algo del modelo sobresale por arriba.
- **¿Quién pone el tope de 60?**: en pausa no se dibuja nada, así que se mide cuántos cuadros deja el aparato. Sale en Ajustes → Imagen, en el contador («tope del aparato») y en el diagnóstico. En «Baja», si hace falta, prueba también con la nitidez al mínimo antes de rendirse.
- **App de Android**: mide a cuánto la deja ir el teléfono y prueba hasta cinco maneras de pedir la velocidad máxima; se queda con la mejor.
- Arreglado: una línea de `actores.js` se había quedado dentro de un comentario (cuerpos sin pecho aparte giraban el doble al pelear).

## Cuerpos de cuatro patas y más cuadros por segundo (v50)

- **Cuatro patas de verdad en las peleas**: `poses.js` y `actores.js` entienden cuerpos largos (`@cuadrupedo`): golpes con los cascos, cabezazo, pisotón desde el aire, espera, guardia y caída de costado. Un personaje puede traer su propia locomoción y dejar que la pelea se sume encima (`capa`).
- **Movimientos nuevos**: tres golpes de casco, Velocidad Extrema, Sentencia y Poder Cósmico. `cielo` en un movimiento hace que sus proyectiles caigan de arriba, con la marca en el suelo de dónde va a dar cada uno.
- **`aventura/ligeras.js`**: versiones con menos triángulos de los cuerpos y del suelo, calculadas al abrir con meshoptimizer (`aventura/meshopt.js`, MIT). Se usan para sombras, de lejos y, en móvil y en «Baja», en las peleas. Los cuerpos de una pelea pasan de 50 a 19 mil triángulos.
- **`rendimiento.js`**: con «Sin límite», «Baja» (y «Media» en el móvil) buscan ya lo que dé la pantalla (90, 120…) y no 60. Si bajar la calidad no pasa de 60, frena el teléfono: devuelve la nitidez y lo dice en el diagnóstico.
- **App de Android**: ya no se declara «juego» (Android 15 y varias marcas dejan esas apps en 60) y pide la velocidad máxima de la pantalla todo el rato.
- **Diagnóstico**: reparto de cuadros paseando y peleando, y a cuántos Hz va la pantalla de verdad, ahorro de batería y calor.
- Quienes pelean a la sombra se ven algo más claros.

## El bosque inicial, mejorado sin cambiarlo por otro (v49)

El mapa es el mismo: medidas, tres alturas, caminos, lugares, zonas de pelea y escenas. Los árboles de antes siguen en su sitio, menos los pocos que tapaban lo nuevo. La copia de antes está en `aventura/mapas/originales/`.

- **`WORLD_DESIGN_GUIDELINES.md`**: guía permanente para todos los mapas, con la ficha obligatoria de región y la de este bosque. Se lee antes de tocar cualquier mapa.
- **`aventura/naturaleza.js`**: piezas naturales para cualquier mapa (roca en capas, losas, cantos, tocones, árboles secos, hierba alta, tres flores, setas, nenúfares, plantas que cuelgan) y cómo repartirlas por grupos según luz, altura y agua. Tiene su propia semilla.
- **`terreno.js`**: `forma.talla` y `esculpe` dan relieve fino después de sembrar; `despeja` quita lo sólido de un sitio. El camino cambia de ancho.
- **`mapas/inicial.js`, `detalla`**: paredes de roca de verdad en las dos cuestas grandes, puertas de roca en la salida, orillas con barro, piedras, juncos y nenúfares, pantano con árboles secos, sotobosque distinto en cada altura, árboles jóvenes y tocones.
- **Para explorar**: el árbol anciano (un lugar nuevo), un claro escondido, sendas medio borradas y dos atajos de losas que se suben a saltos por el oeste.
- **Vida** (`vida.js`): mariposas en las flores y libélulas sobre los nenúfares, en una sola llamada de dibujo.
- **Montañas lejanas** con vetas y neveros. **Luz del suelo** calculada otra vez.
- **`herramientas/mapa-revisa.mjs`**: comprueba solo que nada flota ni estorba, que se llega a todo, que los atajos se suben y que hay sitio para pelear. GitHub lo pasa en cada subida.

## Las peleas otra vez: tirones y peso (v49)

Los poderes pesaban, pero no eran lo principal. Medido con la misma pelea en «Baja» de PC (sin tarjeta gráfica: vale la proporción): el dibujo baja de 251 a 160 ms y los poderes, de 35 a 9 ms de media.

- **Parones al salir una estela o una copia** (`rendimiento.js`): el motor recorría los 20.000 a 50.000 puntos del cuerpo para saber si entraba en la vista. Ahora mira unos cientos.
- **Sonidos y voces** (`combate/vista/sonido.js`): se fabrican a ratos cortos mientras se pasea, no en mitad de un golpe.
- **Poderes y suelo** (`efectos.js`, `suelo.js`): el ruido de llamas y humos se lee de una textura pequeña (`ruidoT`) en vez de calcularse en cada punto. Una partícula pegada a la cámara ya no llena la pantalla.
- **Cuerpos** en «Baja»: la mitad de triángulos al pelear. **Bosque** (`vegetacion.poda`): en «Baja» cede distancia mientras dura la pelea (un 30 % menos de dibujo). En las demás calidades del móvil no: medido, salía más caro.
- **Escalera del móvil** (`rendimiento.js`, `PASOS`): baja primero un poco la nitidez, que es lo que de verdad frena a un teléfono, y deja el bosque para el final.
- **Escalón de pelea guardado** (`cambia`): la primera vez empieza dos más abajo si el equipo ya iba justo, y lo aprendido vale para la próxima vez que se abre el juego.

## Peleas más fluidas (v48)

Medido con el mismo combate: en PC «Baja» pasa de 376 a unos 260 mil triángulos por cuadro; en el móvil, de 298 a 236 mil. El dibujo de la imagen de una pelea ya no pesa más que el de pasear.

- **Suelo de la pelea** (`combate/vista/suelo.js`, `recorta`): era una capa de 40×40 m con un dibujo caro que se calculaba entera aunque no hubiera nada. Ahora solo existen los trozos con fuego, agua, grietas o avisos.
- **Cuerpos** (`gente.luchador`): los que pelean usan la sombra sencilla y, en «Baja» y en el móvil, una malla algo más ligera; al pasear en «Baja», también el protagonista.
- **Escalón propio** (`rendimiento.js`, `cambia`): el regulador recuerda por separado la calidad que aguantan las peleas y la de pasear.
- **Sin tirones a mitad**: efectos, piezas sólidas (roca, hueso) y la sombra de la carrera se preparan antes de empezar. El filtro del sonido solo se toca si cambia.
- En «Baja», montañas lejanas con menos triángulos y el marcador sin sombras.
- **Icono del programa de PC** en el marco de la ventana y en la barra de tareas; `probar-exe.mjs` lo comprueba.

## Programa para Windows, tus datos siempre a la vista y escenas unidas (v47)

- **`pc/`**: un solo `Aventura.exe` para Windows 10 y 11, hecho con `node herramientas/app.mjs --pc`. Dibuja con WebView2, el motor de Edge que ya trae Windows. GitHub lo abre y lo prueba en un Windows de verdad (`herramientas/probar-exe.mjs`). Más en `pc/LEEME.md`.
- **Tus datos al explorar** (`combate/vista/interfaz.js`, `explora`): la misma ficha de las peleas (cara, nombre, nivel y vida), más pequeña. En el móvil, arriba a la izquierda; en PC, abajo. La vida con la que acabas una pelea de la historia se recupera en unos segundos a la vista. Con «Poca» información no sale.
- **Escenas unidas** (`caida.sigue`): si la historia tiene una escena para después de la caída, empieza al momento, sin fundido ni devolver antes los mandos.
- **«Salir del juego»** en la portada y en la pausa, solo en el programa de PC.

## La aventura, como app de Android (v46)

- **`android/`**: una app aparte de DinoIsla (`com.aventura.juego`), sin permisos y sin internet. **`herramientas/app.mjs`** saca el juego de `Aventura-Movil.html` a archivos sueltos y la compila. Cómo se usa y la firma: `android/LEEME.md`.
- **`arranque.html`**: si una etiqueta trae `data-de`, lee ese archivo en vez del texto de dentro. **`app.js`**: el botón «atrás», la pausa al salir y copiar o guardar la partida con lo que presta la app. En los HTML no hace nada.
- Los HTML siguen igual: con ellos se prueba, y son la versión para PC.

## Suelo nítido de cerca y movimiento más parejo (v45)

- **Suelo y rocas en el móvil**: con el detalle reducido, su dibujo se apagaba a unos 5 m; ahora llega a unos 11 (`terreno.lejania`, `vegetacion.js`) y se lee un punto más fino; la segunda capa y el relieve solo se leen donde cuentan (`terreno.js`). Las hojas vuelven a su filtro de antes.
- **Golpecitos** (`rendimiento.js`): tres o cuatro cuadros tarde por segundo casi no bajan la cuenta de FPS, pero se ven como tironcitos del cuerpo. El regulador los cuenta (`golpes`) y baja un escalón; si así no se reducen a la mitad, devuelve la calidad y espera dos minutos. Tras bajar por eso, tarda más en volver a probar el de arriba.
- Probado y descartado: suavizar la duración de cada paso (empeora si el aviso de cuadro llega a tiempo) y dibujar un cuadro cada dos refrescos (es un tope de 60).

## Más nitidez a los mismos FPS en el móvil (v44)

Medido en un teléfono de verdad (Mali-G57, «Ultra»): lo que pesa son los puntos de la pantalla que ocupan los árboles y el suelo. La hierba, las sombras, el agua, los personajes y el sonido casi no cuentan.

- **Suelo**: las dos capas que más pesan se eligen sin tabla (`terreno.js`); leer de una tabla con un número que cambia en cada punto es muy lento en esas gráficas. Los mapas de color y de luz, sin filtro inclinado.
- **Hojas**: lo hueco se deja lo primero, la corteza solo se lee en la madera y no buscan la sombra de los personajes (`MADERA_`, `vegetacion.js`).
- **Niebla por vértice** en todo el móvil, no solo en «Baja» (`luz.js`).
- **Fuera el modo ahorro** de la v43 y su escalón sin hierba: el teléfono dice que no ahorraban nada.
- **«Medir mi equipo»** repite la medida de referencia entre las demás (el teléfono se calienta), separa los árboles de cerca y los de lejos y mide lo que cuesta suavizar los bordes.

## Menos memoria, menos sonido y menos tirones (v43)

- **Memoria.** Los sonidos y la música venían como texto dentro de la página (unos 30 MB que nunca se soltaban): `arranque.html` los pasa a archivos y quita el texto. Las texturas sueltan su copia al llegar a la tarjeta gráfica (`sueltaDatos`, `recursos.js`). El canto de pájaros largo se queda en 30 s que se repiten sin costura (`corta`, `espacio.js`).
- **Dibujos de los personajes en el móvil**: como mucho de 1024 (512 en «Baja»), abiertos sin parar el juego y mandados a la gráfica antes de que se vean (`window.TOPE_DIBUJO`, `huesos.js`; la arena no lo usa).
- **Sonidos fabricados en otro hilo** (`taller`, `espacio.js`): alguno paraba el juego un cuarto de segundo. Si el navegador no deja, se hacen como antes.
- **El sonido cuesta menos**: en el móvil trabaja a 32 000 muestras por segundo, y la salida de los menús se duerme cuando no suena nada.
- **Materiales**: se terminan de preparar durante la carga.
- **Diagnóstico**: cuenta los tirones de más de 50 ms y dice cuánto duró el peor.

## 2026-12-24 · Claude · El móvil vuelve a ir ligero

Diagnóstico de un Mali-G57 a 2392×1080 en Ultra: 14 FPS. El 23 iba a 55 en el mismo teléfono; desde entonces la imagen y el procesador costaban casi el doble. Todo esto es solo del móvil, salvo lo que se dice:

- **Agua**: costaba la mitad de la imagen (hasta 50 lecturas por punto para el reflejo de la orilla). El móvil usa siempre `tintaLigera`, con los colores de las demás calidades.
  Su niebla se calcula en cada punto: en el mapa de prueba, donde el agua es una sola malla grande, salía un cuadrado de otro color alrededor de quien la movía (en «Baja», también en PC, desde la v38).
- **Sombras**: las de las plantas ya vienen calculadas en el suelo (`horno.js`), así que no se vuelven a dibujar; se dibujan las de los personajes, y su borde se suaviza con 4 lecturas en vez de 16.
- **Suelo** en 25 trozos en vez de 100 (en PC, igual que antes). Filtrado de sus texturas, `ANISO`, a 2 como mucho.
- **Mallas de copias vacías** (también en PC): ya no se preparan en cada cuadro.
- **Resolución dinámica**: quien la tenía apagada la encuentra encendida, una sola vez (`aventura-dinamica`); si la vuelve a apagar, se respeta.
- **Gráficas de móvil sencillas** (`FLOJA`): empiezan a media escalera de calidad y suben si pueden.
- **«Medir mi equipo»** (Ajustes → Pruebas): quita una cosa cada vez durante unos segundos y escribe en el diagnóstico cuánto tarda un cuadro sin ella. Es lo primero que hay que pedir cuando alguien dice que va lento.

## 2026-12-24 · Claude · El juego se quedaba en 20 FPS si el teléfono estaba ocupado al abrir

- `rendimiento.js` (desde la v37): si en los primeros segundos bajar la calidad no ayudaba, decidía que el dibujo no tenía la culpa, devolvía la calidad entera y no volvía a mirarlo nunca. Bastaban 3 s ocupados al abrir. Ahora compara de verdad
  (un momento con la calidad devuelta y otro quitada), se queda con lo que vaya mejor y vuelve a comparar cada cierto tiempo (6, 12, 24… hasta 120 s). La calidad recordada por ese fallo se olvida (`aventura-ritmo-4`).
- En el móvil, los sonidos grabados del bosque se abren de uno en uno.

## 2026-12-24 · Claude · El juego se quedaba en 30 FPS con el límite de 60

- Con «Límite de FPS» en 60 y un arranque lento, `bucle.js` empieza saltándose cuadros (`kStep`). Quien lo devolvía a su sitio era `govern`, que en la aventura ya no se usa desde `rendimiento.js` (v37): se quedaba en 20 o 30 para
  siempre, con cualquier calidad. Ahora `regula` nunca deja que se salte cuadros. La v39 arranca más despacio y por eso se notó ahí. La calidad que se había recordado por ese fallo se olvida (`aventura-ritmo-3`).

## 2026-12-24 · Claude · A 60 MB: música, grabaciones de pelea y luz del bosque calculada

- **Nueve piezas de música nuevas** (dieciséis en total): varias por zona sin repetir la última, la cueva y el agua tienen la suya, dos para pelear, otra contra rivales mucho más fuertes y una de calma al terminar. Se leen mientras
  suenan (`flujoDe`), así que casi no ocupan memoria. El móvil lleva versiones más ligeras (`-movil.mp3`).
- **Los golpes son grabaciones**: 22 familias con varias tomas cada una (nunca la misma dos veces seguidas) y seis chorros. Lluvia, ventisca y vendaval suenan en las peleas con ese tiempo; el bosque y la altura tienen sus pájaros.
- **Luz calculada** (`horno.js`, `herramientas/hornea-luz.mjs`): las sombras de las hojas de cada árbol sobre el suelo, en todas las calidades. En baja, que no tenía sombras, va dentro del color del suelo y no cuesta nada; en las demás
  sigue donde acaban las sombras dibujadas. Los personajes se oscurecen y se aclaran al pasar por ellas.
- **Ultra** aprovecha los equipos buenos: árboles completos y hierba hasta más lejos (62 y 30 m; antes 44 y 23), y sombras dibujadas en 28 m con un mapa de 6144.
- Todas las calidades de PC tienen ahora los árboles en el mismo sitio (`MAPA.semilla`).
- El sol ya no se cuela por el techo de la cueva.
- **Fallo arreglado**: en un equipo muy cargado, al cambiar la calidad o el mapa la página podía recargarse con lo de antes. Lo recién guardado viaja ahora también en `history.state` (`arranque.html`).

## 2026-12-24 · Claude · Calidad «baja» de verdad ligera, y hojas más baratas en todas

- Un PC con Intel HD Graphics de 2012 iba a 44 FPS en el último escalón: lo frena el sombreado de cada punto. La calidad baja (`LIGERO`, en `recursos.js`) tiene ahora uno propio: luz y niebla por vértice (`luz.js` cambia
  `ShaderLib.lambert`), suelo con cinco lecturas, agua con un tercio y rocas y corteza simples. Se ve casi igual.
- **Hojas y corteza** (todas las calidades): se leen con `texture2D` y no con `textureGrad`, que en gráficas flojas es lentísimo. Mismo dibujo. Y lo que queda detrás de los dos no calcula si los tapa.
- Medido con dibujo por software (no es una gráfica de verdad), en baja: agua 292 → 109 ms, bosque 125 → 64, pelea 304 → 168. En media, pelea 564 → 463.

## 2026-12-24 · Claude · Fluidez: un PC que arrancaba a 25–30 FPS ya no se queda ahí

- **Fallo arreglado**: `bucle.js` mide la pantalla con los primeros cuadros. Si el equipo ya arrancaba a 30, creía que la pantalla era de 30, daba todo por bueno y nunca bajaba la calidad (hasta la subía).
- **`aventura/rendimiento.js`** (`RENDIMIENTO`): escalera de ocho pasos contra los 60 FPS de verdad. Baja varios pasos de golpe si va muy lento, recuerda dónde se quedó para la próxima vez y, si bajar no sirve de nada, devuelve la
  calidad y lo dice. `mundo.regula` sustituye a `govern` solo en la aventura; la arena sigue igual.
- El detalle reducido ahora también ahorra dibujo de verdad: relieve y dibujo fino del suelo, corteza y rocas, y reflejos de la orilla (`terreno.lejania`). Antes solo acortaba distancias, que casi no pesan.
- El contador de FPS (P) enseña cuántos ms tardan la gráfica y el procesador. Ajustes → Gráficos avisa si se usa la gráfica integrada.

## 2026-12-24 · Claude · Estadísticas, niveles y escala de poder

- **Seis estadísticas de verdad** (`combate/nucleo/estadisticas.js`, `datos/estadisticas.json`): fórmulas oficiales de estadísticas, daño, experiencia y críticos; niveles 1–100, IV, EV, 25 naturalezas, etapas −6 a +6, tabla de
  tipos completa. De ellas salen los atributos que se notan peleando. Explicado en `combate/LEEME.md`.
- **Escala de poder**: empujar depende de fuerza y peso; las rocas tienen dureza (hay una nueva, el monolito); los choques, de la energía. Mewtwo para ataques flojos con la mente; Regigigas arrolla rocas y despierta despacio.
  Sin multiplicadores de legendario.
- **Se ve y se oye** (`vista/intensidad.js`): luz, polvo, temblor, sonido y pausa del golpe crecen con el poder y tienen tope. Los heridos resuellan y se tambalean; los pesados hacen temblar el suelo.
- **Ocho movimientos de estado** (forma `refuerzo`) y habilidades por piezas. Nadie puede quedar encadenado sin fin: tras varios golpes se sale (`temple`).
- **Progreso** (`aventura/progreso.js`): el protagonista empieza al nivel 5 y gana experiencia y esfuerzo en las peleas con `cuenta: true` (y un poco corriendo y nadando). Va con la partida.
- **Pantallas** (`gui/fuerza.js`): Personaje → Fuerza, con «Avanzado»; Pokédex, con comparación. En la pelea, el nivel junto al nombre y lo que está subido o bajado.
- **Laboratorio** (`vista/banco.js`): editor de criaturas y «Campo de pruebas de poder», con medidores; se cambia de Pokémon sin salir. «Combate de prueba» deja elegir niveles.
- La cámara se pone por delante de las rocas que tapan.
- Provisional: las cifras de Astraver y Astreo, y el tipo Astral.

## 2026-12-24 · Claude · Interfaz nueva: «Tinta y órbita»

- **Toda la interfaz de la aventura** rehecha con un mismo lenguaje (guía completa en `aventura/INTERFAZ.md`): portada, pausa, ajustes, controles, HUD, pelea, botones del móvil, diálogos y escenas. La Arena no cambia.
- **Páginas nuevas**: Personaje (el Pokémon, vivo), Pokédex (desconocido, visto o registrado; buscar y filtrar), Mapa (se dibuja con el terreno y se descubre andando; señales propias) y Diario (meta, camino y
  lo que te han dicho). `Tab` abre el mapa. Lo que se sabe va en la partida (`gui/saber.js`).
- **Pelea**: retrato, vida, energía y aliento en cuernos; los ataques se distinguen por silueta; los legendarios se presentan con su nombre sin parar la pelea.
- **Guion**: `[meta …]` y `[sin meta]` ponen y quitan lo que toca hacer.
- **Ajustes → Interfaz**: letra, contraste, menos movimiento, sin destellos, cuánta información, rumbo, velocidad de los diálogos y volumen de los menús.
- Pruebas: Personaje sale siempre (cambiar de personaje, solo en modo prueba) y se revisan también las páginas nuevas.

## 2026-12-24 · Claude · Botón «Poder» nuevo, pelear sin poderes y tutorial dentro de la pelea

- **Poder** (móvil, 4 botones): ya no se empuja hacia un lado. Un toque cambia los botones por los cuatro ataques, con su nombre; se toca uno (sin soltar, se carga) y vuelven los de siempre. El mismo botón,
  hecho ✕, los quita. Mientras se elige el tiempo afloja, como mucho segundo y medio seguido. Con teclado (Z) y mando (LB) sigue la rueda. `vista/mandos.js` (`abreMenu`) y `vista/interfaz.js` (`ponMenu`).
- **Tutorial** (`combate/vista/tutorial.js`): `PELEA.empieza({…,tutorial:true})`. Indicaciones de una en una mientras se pelea (andar, golpear, tres seguidos, bloquear, esquivar, saltar, golpe fuerte, pegar en
  el aire); no se pasa hasta hacerlo, el rival hace lo justo para practicarla y nadie cae hasta el final. Se repite desde «Combate de prueba» y se salta desde la pausa.
- **Sin poderes**: `movs:[]` deja solo golpes; desaparecen el botón, la barra de energía y la concentración.
- **Peleas dentro de una escena** (`vista/escena.js`): `lugar` con sitio propio, `puestos` (nadie se mueve al empezar ni al acabar), `nombre`, y `alAcabar(gana, sitioDelRival)` en vez del menú de final.
  En `gente.js`, `fuera` (su cuerpo lo lleva la pelea) y `publico` (mira la pelea).
- **Esquivar** una embestida sin decir hacia dónde va a un lado: hacia atrás alcanzaba igual.
- **Grietas del suelo**: placas de tierra partida; antes parecían manchas negras.

## 2026-12-24 · Claude · Controles: cuatro botones en el móvil, mando físico y todo se puede cambiar

- **`aventura/controles/`** (nueva). `entradas.js`: lista de acciones y con qué se hace cada una (teclas, ratón, mando); lo que cambia el jugador se guarda en `mewtwo-controles`. El juego pregunta por
  acciones, no por teclas. `mando.js`: mandos de Xbox, PlayStation y Bluetooth. `tactil.js`: palanca, sitios de los botones y editor para moverlos. `ajustes.js`: la página «Controles» del menú.
- **Móvil, de 9 botones a 4** (Golpear, Poder, Defensa y Saltar), con los mismos movimientos. *Poder* se empuja hacia un lado y sale ese ataque (sin soltar, se carga; volver al centro lo cancela; un toque
  repite el último; quieto, el tiempo va lento). *Defensa*: mantener bloquea, un toque o deslizar esquiva. *Saltar* hacia abajo, baja. Los 9 de antes siguen en Ajustes («9 botones»).
- **Palanca**: sale donde se pone el dedo; llevándolo más allá del borde se corre. Al explorar quedan dos botones: Saltar (dos toques, flotar; hacia abajo, bajar) e Impulso.
- **PC**: ataques con 1 2 3 4 o Q E R F; T fija al rival; Tab, concentración; C baja; V centra la cámara; Z abre la rueda de ataques. «Volver al inicio» (antes C) está en el menú.
- **Fijar al rival** (T, R3 o tocarlo en la pantalla): se anda de lado sin perderlo de vista (`l.mira='fija'`).
- **Respuesta** (`nucleo/movimientos.js`, `guardado` en `reglas.json`): esquivar gana a todo y borra el ataque que esperaba; cubrirse también lo borra; el final de un golpe se corta andando.
- **Ajustes**: sensibilidad horizontal y vertical, ejes, tamaño y transparencia, zurdos, perfiles, zona muerta, vibración y ayudas que se quitan una a una (apuntar, acercarse, cámara, tiempo lento, avisos).
- **Laboratorio**: apartado «Mandos» (qué se pulsa, dedos, palanca, tiempo de respuesta, orden guardada, objetivo) y «Practicar contra» un rival quieto, que anda, en el aire o que dispara.
- Pruebas: `probar-mandos.mjs` (parte `mandos` de GitHub Actions), con varios dedos a la vez y un mando simulado.

## 2026-12-24 · Claude · Combate: atacar saltando, saltos nuevos, copias de verdad y botones más claros

- **Saltos**: despegue, subida, punto alto, caída y aterrizaje, distintos según el cuerpo (`POSES.SALTO` en `vista/poses.js`). Toque corto, saltito; mantener, salto entero; segundo salto con voltereta.
- **Atacar en el aire**: valen todos los ataques. Los golpes tienen versión aérea (`golpesAire` en `datos/anatomias.json`), se flota un poco mientras se pega (`aire.cuelga` en `datos/reglas.json`) y los
  que van por el suelo bajan en picado y estallan al caer. Saltar ya no corta un ataque a distancia que se está armando.
- **Doble Equipo**: seis copias rodean al rival, se mueven y atacan a la vez que el de verdad y tienen sombra. La IA se fija en una cualquiera y duda; si las usa el rival, la mira no dice cuál es la buena.
  Antes las copias existían pero se dibujaban todas en el centro del mapa. Las estelas de velocidad tenían el mismo fallo. En pantalla llevan menos triángulos (`ligera` en `vista/actores.js`).
- **Ataques que no hacían lo que decían**: Onda Certera ahora persigue, Rapidez y Burbuja aciertan con casi todo, Huesomerang pega también a la vuelta y Psíquico devuelve lo que viene. Hay una prueba por
  movimiento en `herramientas/probar-combate.mjs`.
- **Control**: al armar un golpe se puede seguir andando; círculo de carga sobre el rival.
- **Botones del móvil**: abajo, redondos, lo de siempre (Golpear, Bloquear, Saltar, Esquivar); encima, alargados y con su color, los cuatro ataques, con los segundos que faltan o lo que falta. Se ilumina el
  que toca pulsar cuando el rival ataca.
- **Fuego en el suelo**: menos extendido (9 casillas en vez de 14) y más oscuro, con brasas, para que no tape a los que pelean.
- Vida y fuerza de las especies, retocadas: entre el 44 y el 56 % de victorias cada una entre expertos.

## 2026-12-24 · Claude · Combate: una animación por ataque, más control y pantalla más limpia

- **`vista/poses.js`** (nueva): cada movimiento tiene su preparación, su golpe y su salida, dichos en direcciones del cuerpo (valen para cualquier esqueleto) y movidos con muelles. También las guardias de
  espera y la victoria. El ataque sale de la mano, la boca o la cabeza según el movimiento. Las rocas y el hueso son piezas 3D.
- **Fallos**: los altos no alcanzaban a los bajos; algunos golpes fallaban con el rival pegado; Pozo Astral no dañaba a los gigantes; Ascuas no acertaba a los pequeños. Vida y fuerza de las especies, reajustadas.
- **Control**: mientras arma el golpe, se acerca al que tiene delante; las órdenes dadas un poco antes de tiempo se guardan; esquivar corta la recuperación. Un toque es golpe rápido y mantener da el fuerte.
  Se descansa solo al quedarse quieto y lejos; en el móvil se corre solo cuando el rival está lejos.
- **Claridad**: aro que se cierra sobre el rival antes de pegar (blanco: se bloquea; naranja: hay que apartarse), nombre de su ataque y hoja «Los ataques de…» con lo que hace cada uno (`ayuda` en
  `datos/movimientos.json`). La IA descansa entre tandas y avisa según el nivel (`pausa`, `avisa` y `minimo` en `datos/ia.json`). Menos polvo, destellos y temblor.
- **Móvil**: de 11 botones a 9, con su nombre y el color del tipo; «Lento» solo sale cuando se puede usar.

## 2026-12-24 · Claude · Sistema de combate nuevo (primera etapa)

- **`aventura/combate/`** (nueva): datos en JSON, reglas sin pantalla (`nucleo/`) y lo que se ve (`vista/`). Está explicado en `aventura/combate/LEEME.md`. Se entra desde el menú de pausa, «Combate de
  prueba»; los combates del guion siguen en `duelo.js`.
- **Laboratorio** (tecla N): cajas de golpe, trayectorias, estados, decisiones de la IA, daño y rendimiento; parar, avanzar paso a paso y cambiar cualquier número en marcha.
- `src/nucleo/`: `mundo.simula` (si existe, sustituye a la física de explorar) y `mundo.boton` (botones del ratón). La arena no los usa y no cambia.
- `bosque.situa(altura)` fija la altura del mapa mientras dura una pelea.
- **Arreglo en `luz.js`**: los materiales `MeshStandardMaterial` no recibían la carta de luz del bosque (faltaba `physical`) y leían otra textura; Gardevoir salía con manchas negras según el sitio.
- `vegetacion.js`: en una pelea, las ramas que tapan al rival también se deshacen (`rivalV`).
- Pruebas: `probar-combate.mjs` (sin navegador) y `probar-pelea.mjs` (parte `pelea` de GitHub Actions).

## 2026-12-24 · Claude · Texturas nuevas del bosque, sonidos grabados, música propia y carga por etiquetas

- **`aventura/recursos/`** (nueva): dibujos (`*-pc.webp` y `*-movil.webp`), sonidos y música (`*.mp3`). `compilar.mjs` los mete en los HTML de la aventura, cada uno en su etiqueta, y el juego va en
  `<script type="text/plain" data-juego>`: `aventura/arranque.html` abre las imágenes y después lo pone en marcha (`window.juegoPuesto` al acabar). Se usan con `pixelesDe('suelo-color')` y
  `sonidoDe('viento')` (`aventura/recursos.js`). Si uno falta, cada módulo usa lo que ya sabía hacer solo.
- **Suelo** (`terreno.js`): seis capas con relieve (hierba, hojarasca, tierra, roca, arena, musgo) en dos `DataArrayTexture`. El color de cada sitio lo sigue poniendo el mapa; la capa pone el dibujo. Se
  funden por la altura del dibujo y solo se leen las dos que más pesan. `mapaMezcla.a` es ahora la hojarasca. Las rocas usan las mismas capas por tres lados. `terreno.capas` y `terreno.CAPAS`.
  El dibujo se pega por el lado de la cara de verdad (no de la normal suavizada), no se lee de lejos y el móvil usa una versión corta: mide el coste con la v28 si tocas ese sombreador.
- El brillo de los hongos (`paisaje.js`) ya no se corta en recto contra la pared. «Saltar» no asoma con el juego en pausa.
- **Plantas** (`vegetacion.js`): hojas, ramas de abeto y helechos nuevos, al doble de tamaño (atlas de 2048 en PC y 1024 en el móvil), y corteza nueva. Los árboles no cambian de sitio.
- **Sonidos** (`espacio.js`): viento, hojas, arroyo, orilla, cascada, pasos y un pájaro son grabaciones (`GRABADO`); lo demás se sigue sintetizando en `HACE`.
- **Música** (`musica.js`): siete piezas propias. Portada, una por cada altura del mapa con silencios en medio, pelea (en bucle, entra y sale sola), victoria y una frase al descubrir un lugar. En las escenas
  de cine y en la cueva calla. `musica.volumen` en Ajustes.
- **Créditos** en el menú de pausa (`creditos.js`): la licencia de las grabaciones obliga a enseñarlos. Una ficha con `credito` se añade sola. Cómo se hizo todo: `modelado/bosque/`.

## 2026-12-24 · Claude · Peleas más claras, cámara de pelea fija en el jugador y personajes nadadores

- **Cámara de pelea** (`duelo.js`): fuera los planos cortos y el encuadre al punto medio. El foco es siempre el jugador, corrido un poco hacia el rival con un tope según la pantalla, y solo gira sola,
  despacio, si el rival se sale de la vista (o si el jugador lo tapa de cerca) y no se toca la cámara. `probar-bosque.mjs` comprueba que el jugador no salga de la pantalla en toda la pelea.
- **Pelea más clara y algo más fácil**: avisos más largos, combos de dos golpes (tres enfadado), más pausa entre ataques y más rato cansado. Los ataques aparecen poco a poco: embestida y lanzamiento, al
  enfadarse o si la pelea se alarga. El forcejeo sale como mucho una vez. Menos destellos, y su barra brilla mientras se le puede pegar bien.
- **`capacidades.velocidadNado`** (m/s, junto a `calado`): nada a esa velocidad, gira mejor en el agua, deja estela y salta fuera como un delfín, más alto cuanto más deprisa va. Sin ese campo todo sigue
  igual. Los del guion que lo tienen pasean también por el agua (`gente.js`) y la mueven (`agua.estela`).

## 2026-12-24 · Claude · Peleas con saltos y golpes de anime, conversaciones entre varios y bajar con dos toques

- **`duelo.js` rehecho.** El rival encadena golpes, salta encima, barre el suelo, embiste (y se atonta si choca con una roca) y, si su modelo trae `arma`, la lanza y vuelve. Cada ataque es una función
  generadora en `ACTOS`: suelta un cuadro cada vez. El jugador lo levanta por los aires si lo pilla cansado y le sigue saltando, devuelve el arma de un golpe, choca golpe con golpe (a la segunda,
  forcejeo) y tiene esquiva perfecta. En guardia el rival casi no nota los golpes: aporrear el botón pierde. A media vida se enfurece. Voltereta y caída giran el cuerpo dentro del personaje, sin tocar su sitio.
- **Cámara y pantalla de pelea**: encuadra a los dos, planos cortos en los momentos fuertes, contador de golpes, avisos, rayas de impacto (como mucho tres por segundo) y estelas (`creaEstela`).
- **La mira** vuelve en las peleas y se enciende con el rival a tiro. Fuera de ellas, para puzles: `mundo.mirilla(true)` y `mundo.mirilla(false)`.
- **Dos toques de Espacio** (o el botón de levitar) mientras se vuela bajan hasta el suelo. Antes, en PC, el segundo toque volvía a subir.
- **Guion**: `[suma nota n]`, `[si nota >= n -> x]`, `[si nota < n -> x]`, `[gesto Fulano cual]`, `[cara Fulano cual]`. Si habla otro que está cerca, la cámara cambia a él y, si es pequeño, se le acerca.
- `gente.salta(v,x,z,segundos,alCaer)`: un salto de verdad para las escenas. `actor.habla:true`: usa su voz al empezar cada frase.
- El destello de la esquiva va ahora con el tamaño del personaje en la aventura. La arena no cambia.

## 2026-12-23 · Claude · Peleas en el mundo, volar con alas y más calidad en los personajes con huesos

- **`aventura/duelo.js`** y **`interfaz-duelo.js`** (nuevos): pelea contra un personaje del guion sin salir del mapa. `duelo.empieza(gente.busca('Fulano'),{vida,daño,x,z,radio,
  alGanar,alPerder})`. El rival rodea, avisa con un destello, ataca y se cansa un momento. Se golpea con clic o J (en el móvil, el botón grande), se esquiva con el impulso y lo
  que va bajo se salta. Perder no es el final: decide la escena. Mientras dura, `rival` contesta por el duelo; la sala de combate no cambia.
- **Personajes dirigidos** (`gente.js`): `v.mando(v,dt)` los lleva desde una escena o una pelea, `gente.guia` los mueve a un sitio (andando o volando), `v.enEscena` los deja ver
  en el cine y `v.forzado` los hace salir aunque el guion diga que no. Reciben ya golpes, saltos y altura.
- **Subtítulos en el cine**: `cine.di(quien,texto)` dentro de un plano.
- **Volar sin levitar**: una ficha con `vuela:true, levita:false` despega manteniendo Espacio (o con dos toques), sube con Espacio, baja con Q y se posa. Los pequeños vuelan más bajo y miran adelante en las
  cuestas. Los del guion que vuelan y tienen `pasea` van a veces por el aire.
- **`huesos.js`**: `modelo.suave` redondea la malla al cargar, `_SOMBRA` lleva la sombra propia de cada vértice, `modelo.luz` da borde de cielo y brillo suave, y `modelo.caras`
  cambia los dibujos de ojos y boca (`K.cara`).
- **`privado/escenas/*.js`**: se añade al final del todo, para escenas que usan el cine, la gente y los duelos.

## 2026-12-23 · Claude · Personajes con esqueleto propio y carpeta privada

- **`src/personaje/huesos.js`** (nuevo): carga un `.glb` con huesos, pesos y texturas (formato `huesos` en la ficha) y da las herramientas para moverlo: giros en los ejes
  del cuerpo, brazos que apuntan a donde se diga, piernas que llevan el pie a su sitio y un paso (`creaPaso`) en el que el pie apoyado no patina.
- **Carpeta `privado/`** (no está en GitHub): si existe, `compilar.mjs` añade sus fichas (`privado/pokemon`), modelos (`privado/modelos`), código (`privado/*.js`) y
  personajes (`privado/guion.txt`) a los juegos de aventura, nunca a la arena. Sin ella todo compila igual. `SIN_PRIVADO=1` la ignora. El paquete zip sí la lleva.
- **Una sola paleta para todos** (`luz.js`, `PALETA`): en la aventura cada personaje pasa por el mismo tratamiento: blancos crema, negros de tinta, verdes musgo, amarillos
  ocre, rojos granate, un grano suave de pincel y el color del suelo subiendo por los pies. Astreo y Astraver llevan menos de la mitad. La arena no cambia.
- La luz de cada sitio llega ahora a todos los materiales, también a Astreo. Gardevoir ya no saca un color roto en la cola del vestido cuando le falta luz.

## 2026-12-23 · Claude · Astreo se mueve como un animal, nadar, árboles nuevos y física

- **Astreo a cuatro patas** (`astreo.js`): trote, medio galope y galope que se funden según la velocidad. Cada pata se clava en el suelo mientras apoya y se adapta a la
  cuesta; la espalda se encoge antes de pisar con las de atrás y se estira al soltarlas; se tumba en las curvas y mantiene la cabeza quieta. La cadera y los hombros son
  dos masas con su propio rebote. De pie, los pies también se adaptan a la cuesta. Al salir del agua se sacude.
- **Nadar**: Astreo a lo perrito y Astraver a braza. El agua empuja como un muelle: al caer se hunde y vuelve a subir. Lo da el campo `calado` de la ficha; quien no lo
  tiene (Charmander, Regigigas) sigue sin poder entrar en lo hondo.
- **Árboles** (`vegetacion.js`): corteza con relieve (placas, grietas y musgo), troncos irregulares con raíces, abedules con sus rayas, abetos sin escalones, hojas más
  pequeñas y rocas con grano y liquen. Ningún árbol ha cambiado de sitio.
- **Cosas sueltas** (`sueltos.js`, nuevo): piñas y piedras que ruedan al darles, bajan cuestas, rebotan y flotan o se hunden. Chocar corriendo contra un árbol hace
  rebotar y caer hojas.
- **Arreglos**: Gardevoir, Mewtwo, Charmander y Regigigas reciben la luz de cada sitio (antes brillaban en la sombra y parecían de metal); el rojo de Gardevoir al
  cargar energía es mucho más suave; volar, caer y aterrizar suenan más graves y bajos.
- La arena no cambia, salvo la forma de galopar de Astreo, que allí no se usa.

## 2026-12-23 · Claude · Luz, ambiente, sonido con sitio y sensaciones

- **Luz de cada sitio** (`luz.js`, la «carta»): bajo los árboles, al pie de las paredes y en la cueva llega menos cielo; los hongos alumbran el suelo, los troncos y a
  quien pasa. Las **nubes** dan sombra al pasar. El **ojo se adapta**: al entrar en la cueva tarda en ver y al salir deslumbra. Se calcula al cargar y se lee por vértice.
- **Rayos de sol** donde hay claros entre las copas; se apagan con las nubes. Resplandor al mirar al sol si nada lo tapa.
- **Vida** (`vida.js`): hojas que se lleva el viento, luciérnagas en la niebla, pájaros que salen volando al correr cerca. Los hongos se encienden al acercarse.
- **Sonido con sitio** (`espacio.js`, nuevo): cada cosa suena desde donde está, más apagada de lejos o detrás de una loma, con eco de bosque o de cueva. Cascadas, arroyo,
  orilla, hongos, grillos, siete clases de aves, ranas, gotas, crujidos y hojas. El viento que se oye es el mismo que mueve los árboles.
- **Pasos según el suelo**: hierba, hojarasca, tierra, roca y barro. Caer fuerte hace vibrar el móvil y calla a los pájaros.
- **Música** (`musica.js`, nuevo): pocas notas y mucho silencio, distinta en cada altura. Se compone sola, sin archivos.
- Ajustes nuevos: Música, Escucho con (altavoces o auriculares) y Vibración.
- Arreglado: el humo del golpe, en la escena, tenía un borde recto. La arena no cambia.

## 2026-12-23 · Claude · Mejores gráficos en la aventura, con el mismo gasto

- **Color de película** (`aventura/luz.js`): lo que está al sol ya no se quema en amarillo neón, las sombras tienen cuerpo y los verdes son más naturales.
- **Niebla** que se aclara hacia el sol y se posa en lo bajo, y un borde de luz en los personajes.
- **Suelo** con briznas de hierba dibujadas en lugar de manchas, y **hierba** más fina y con más hojas por mata.
- **Agua** que refleja la orilla, las paredes, los árboles y el cielo, con ondas.
- **Nubes** con luz y sombra, y las sierras del fondo con relieve en lugar de siluetas lisas.
- El suelo deja de leer texturas que no se notan (roca donde no hay roca), y con eso se paga lo nuevo. No hay pasadas extra de imagen. La arena no cambia.

## 2026-12-23 · Claude · El bosque inicial (primera versión en 3D)

- **Mapa nuevo**, con el diseño que aprobó el usuario: tres alturas unidas por caminos, un río con dos cascadas, laguna, poza, pantano, hongos que brillan, cueva,
  ruinas, mirador y un paso de salida. Al fondo, montañas nevadas, un volcán que echa humo y un mar de nubes. Son 9 lugares.
- Cada altura tiene su luz y su aire: abajo, mañana; en medio, niebla fría; arriba, sol y cielo limpio.
- La escena de la caída pasa ahora aquí y termina en el cráter, con el surco que deja al caer.
- **El bosque de prueba sigue**, igual que estaba: Menú → Ajustes → Pruebas → Mapa. Cada mapa guarda su propia partida; las de antes son las del de prueba.
- Por dentro: los mapas son fichas en `aventura/mapas/`; el agua puede estar a varias alturas; la cámara se acerca en la cueva y junto a las paredes.
- En el guion, `sitio` es ahora del bosque inicial, y `sitio en bosque-prueba` el del otro.
- Prueba nueva: `herramientas/probar-mapa.mjs` (parte `mapa`): camina los caminos enteros y comprueba que se llega a pie a todos los lugares.

## 2026-12-23 · Claude · Imagen del usuario en la pantalla de carga

- La pantalla de carga usa la **imagen que hizo el usuario** (Z-Image-Turbo, en Hugging Face): la cámara baja del cielo a la laguna mientras la estrella cae.
  Está en `aventura/imagenes`: `bosque-noche.webp` y `estrella.webp`, que es la misma estrella recortada para poder moverla. Pesan 76 KB entre las dos.

## 2026-12-23 · Claude · Pantalla de carga de la aventura

- Al abrir la aventura se veía la interfaz de la arena (Mewtwo, «Santuario del Alba»). Ahora hay una **pantalla de carga** propia (`aventura/carga.html`, la mete
  `compilar.mjs` al principio del HTML): está desde el primer instante, se mueve aunque el juego esté ocupado y se quita cuando el bosque ya está dibujado.
  Si algo falla al abrir, lo dice.
- **El suelo se prepara en la mitad de tiempo** (`dCamino` y `ruido` en `aventura/terreno.js`), con el mismo resultado punto por punto.

## 2026-12-23 · Claude · Astreo corre a cuatro patas, su nombre y el modo prueba

- **Astreo galopa** (`cuatroPatas` en `src/personaje/astreo.js`): al correr se pone a cuatro, dobla y estira la espalda, se tumba en las curvas, salta como un
  cachorro y cae con las manos. Al frenar se levanta. Quieto un buen rato, se sacude. Solo en la aventura (`mundo.abierto`): en la arena está igual, y Astraver también.
- **El nombre lo pone la historia** (`aventura/prota.js`): empieza sin ninguno. En el guion, `[nombre Lumo]` y `[sin nombre]`; se guarda con la partida.
- **Modo prueba** (Menú, Ajustes, Pruebas): deja elegir a todos los personajes, cambiar el nombre a mano y ver a la gente de prueba del guion (`prueba-…`).
  Apagado, solo se juega con Astreo. Astraver se podrá usar sin él cuando el guion diga `[recuerda evolucion]`.

## 2026-12-23 · Claude · Los árboles ya no cambian al acercarse

- **El mismo árbol a cualquier distancia** (`aventura/vegetacion.js`): la versión sencilla sale de la forma de la completa (`forma`), y la tarjeta de lejos se
  retrata desde ocho lados y enseña el que toca. Antes eran tres árboles distintos.
- **Sin salto**: de una versión a otra se pasa fundiéndolas (`FUNDE`, `conFundido`), y el detalle automático baja y sube poco a poco (`suave`).
- Al girar rápido, los árboles del borde ya no llegan un cuadro tarde. El bosque está igual: cada árbol sigue en su sitio.
- **La partida se guarda en dos sitios** (`aventura/partida.js`): Chrome, con el juego abierto como archivo, da a veces un `localStorage` vacío o atrasado, y
  parecía que la partida se había perdido (ya pasaba antes). Ahora va también a IndexedDB y al abrir manda la más nueva (`partida.lista`, `partida.copiada`).

## 2026-12-23 · Claude · Pruebas automáticas más rápidas

- **19 partes a la vez** en lugar de 15, con las mismas comprobaciones: las largas van en trozos (`pc-personajes-1`…, `tramo()` en `probar.mjs` y
  `probar-bosque.mjs`) y las cortas, juntas con `+` (`movil-ataques+editor`).
- **No se repite lo que ya pasó**: cada parte anota la huella de lo que probó (juego compilado, pruebas y navegador). Si se toca solo `aventura/`, la arena no
  se vuelve a probar. Para forzarlo todo basta con cambiar `juego.yml`.

## 2026-12-23 · Claude · Movimiento parejo en pantallas rápidas, y menús con animación y sonido

- **Personajes «a saltitos»** en pantallas de 90 y 120 Hz, al andar y al volar: las sombras se rehacían 60 veces por segundo, y en los cuadros de en medio el
  cuerpo ya se había movido pero su sombra no. Ahora se rehacen en todos (`aventura/bosque.js`). Si el equipo no llega, dan sombra menos plantas.
- El cuadro de sombras avanza de punto en punto (`src/escena/luces.js`, gancho `mundo.alto`): su borde ya no tiembla al caminar.
- El juego usa el tiempo real de cada cuadro (`src/nucleo/bucle.js`), sin redondearlo.
- **Joystick**: no se suelta si la pantalla cambia de tamaño o entra en completa con el dedo puesto.
- **Animaciones** de menús, portada, diálogos, botones y nombres de lugares, en `aventura/estilo.js`: solo posición, tamaño y transparencia. Para lo nuevo,
  `ESTILO.anima(elementos)`. Si el sistema pide menos movimiento, no se mueven.
- **Sonidos** de los menús y los diálogos en `aventura/sonidos.js`: `SONIDOS.toca('elige')`. Hechos con notas, sin archivos; obedecen a «Sonido: No». Al hablar,
  cada personaje suena con su tono (`SONIDOS.voz(nombre)`).

## 2026-12-23 · Claude · Ritmo de cuadros: sin tirones al volar en el móvil

- **Cuadros perdidos** (`src/nucleo/bucle.js`): el ritmo de la pantalla se mide al abrir. Si entonces el teléfono iba cargado, una pantalla de 120 Hz se daba
  por una de 60 y después se tiraba 1 de cada 4 cuadros al azar. Ahora se corrige enseguida, y sin límite de FPS no se salta ninguno.
- **Cámara y vuelo** (`src/escena/camara.js`, `muelleFisica` en `src/nucleo/fisica.js`): usan la solución exacta de cada tramo, así que no dan saltitos cuando
  los cuadros duran distinto. Quien mueva `look` a mano debe mover también `camAntes` (como hace `mueveMundo` en `aventura/bosque.js`).
- El nombre de un lugar nuevo ya no hace recolocar la página en cada cuadro.

## 2026-12-23 · Claude · Pantalla completa siempre, en el móvil

- `aventura/pantalla.js`: con «Pantalla completa: Siempre» (así viene; se cambia en Ajustes) entra con el primer toque y vuelve a entrar si se sale. El navegador
  no deja hacerlo sin un toque. Con «Siempre» se esconde el botón de pantalla completa.

## 2026-12-23 · Claude · Interfaz nueva de la aventura

- **Una sola regla**: al explorar y al hablar, solo letras sobre la imagen; en los menús y en lo que se elige, las formas de Astreo (azul, crema, amarillo de
  sus ojos y puntas de sus cuernos). Letras, colores y formas están en `aventura/estilo.js`: lo nuevo debe usarlas de ahí (`--oro`, `--hoja-azul`, `.panel`…).
- **Menú de pausa** (`aventura/menu.js`): Seguir, Partida, Personaje, Controles y Ajustes. Con ratón, dedo o flechas; Esc vuelve atrás. `togglePause(true,
  'CONTROLES')` y los demás títulos siguen abriendo su página.
- **Pantalla limpia**: el nombre, los FPS, el sonido y los gráficos pasan al menú. El contador de FPS empieza apagado (Ajustes o tecla P) y la ayuda de abajo se
  va sola a los 16 s.
- **Lugares**: al descubrir uno sale su nombre en grande. Gancho nuevo: `mundo.alLlegar(nombre, nuevo)`.
- **Móvil**: palanca y botones con el mismo estilo, sin letreros. Probado también en pantallas bajas y de pie.
- **Letras** libres (licencia OFL) dentro del juego, en `aventura/letras`: Marcellus y Alegreya Sans. La arena no cambia.

## 2026-12-23 · Claude · Escena del principio: la caída

- **Director de escenas** (`aventura/cine.js`, lo que tapa la pantalla en `aventura/interfaz-cine.js`): una escena es una lista de planos y otra de sonidos.
  Lleva la cámara, los cortes, los fundidos, los párpados y el botón «Saltar» (E). Al acabar, la cámara pasa a ser la del juego sin corte.
- **La caída** (`aventura/caida.js`): 12 planos, 67 s. Es una **demostración**, no la historia definitiva. No explica qué cae ni por qué. El espacio y el mar
  de nubes son escenas aparte que se crean al empezar y se borran al terminar.
- **Cráter** en `12, -14.8` (`terreno.CRATER`): ahí empieza una partida nueva. Los árboles y rocas que caían encima se quitan solos.
- **Actuar** (`aventura/animaciones.js`): `actor.postura` acepta los canales del cuerpo de Astreo; con `null` vuelve suave a su animación normal.
- **Portada**: la primera vez sale «Empezar» (el navegador no deja sonar nada sin un toque). En Pausa → Partida se puede volver a ver la escena sin perder nada.
- **Ganchos nuevos en `mundo`**: `cine` (hay una escena en marcha) y `dibuja` (dibujar otro lugar en vez del mapa). Con una escena no se guarda la partida.

## 2026-12-23 · Claude · Solo se dibuja lo que se ve, personajes que pasean y cartel nuevo

- **Dibujar solo lo que se ve** (`aventura/vegetacion.js`): el margen fuera de la pantalla baja mucho, lo que tapa una loma no se manda dibujar (plantas y
  trozos de suelo) y tampoco se calculan sombras que no caen a la vista. Para preguntar por algo propio: `vegetacion.enVista(x, z, radio, y, alto, sombra)`.
  Las sombras se rehacen 60 veces por segundo como mucho, y 30 si el equipo no llega (`bosque.js`).
- **Personajes** (`aventura/gente.js`): si la cámara no los ve, ni se dibujan ni se mueven sus huesos. Las mallas ligeras se preparan al crearlos (antes, en
  mitad del juego) y dejan enteros los ojos y la boca: antes los de Gardevoir salían rotos.
- **Sombras con malla propia**: personajes, protagonista y árboles algo alejados usan una versión sencilla solo para la sombra (`conSuSombra` en
  `gente.js`, `s2` en `vegetacion.js`).
- **Pasean** por su zona. En el guion: `pasea: no`, `pasea: 4` (metros) o nada (3 metros). Se paran y miran cuando el jugador se acerca.
- **Cartel** de tablas con textura, relieve, clavos y musgo (`aventura/objetos.js`). Lo tallado es adorno. Un aspecto nuevo se añade ahí y en `guion.js`.

## 2026-12-23 · Claude · Hablar con personajes y mirar objetos

- **Guion en texto** (`aventura/guion.txt`, guía en `aventura/COMO-ESCRIBIR-EL-GUION.md`): personajes, objetos y escenas con respuestas, saltos y notas que
  se guardan con la partida. El compilador lo revisa y dice la línea de cada error. Lo que trae ahora es **de prueba**, no es la historia.
- **En el mundo** (`aventura/gente.js`): cualquier Pokémon del juego puede ser un personaje. Tiene su propio esqueleto, choca, se gira hacia quien se acerca y
  puede aparecer o desaparecer según las notas. Lejos se mueve con menos detalle; a más de 62 m no se dibuja.
- **Conversación** (`aventura/dialogo.js`, `aventura/interfaz-dialogo.js`): E o el botón «Hablar»; el texto sale poco a poco y la cámara encuadra a los dos.
  `dialogo.abre(personaje, escena)` la empieza desde el código y `dialogo.alTerminar` avisa al acabar.
- **Ganchos nuevos en `mundo`**: `mira` (hacia dónde se gira el jugador quieto), `plano` (cámara) y `tecla` (quién usa antes una tecla). En la arena no se usan.

## 2026-12-23 · Claude · Guardar la partida y salto nuevo del protagonista

- **Partida** (`aventura/partida.js` la lógica, `aventura/interfaz-partida.js` las pantallas): se guarda sola cada 8 s, al descubrir un lugar, al cambiar de
  personaje, al pausar y al salir. Guarda sitio, cámara, personaje, energía, lugares y tiempo. Al abrir pregunta «Continuar / Nueva partida». En la pausa,
  «Partida» permite guardar a mano, llevarla a otro sitio (código o archivo), empezar otra y recuperar la anterior.
  Lo que necesite recordar la historia: `partida.anota('clave', valor)` y `partida.recuerda('clave')`. Si cambia el formato, sube `VERSION` y convierte en `revisa`.
  Si cambia el mapa, cambia `MAPA`: el jugador aparecerá al principio, pero conserva lo demás. `eligePersonaje(id, forma)` cambia de personaje desde el código.
- **Salto** (`src/personaje/astreo.js`, `momento`): impulso, despegue con los pies agarrados al suelo hasta estirar la pierna, vuelo, búsqueda del suelo y
  amortiguación con la fuerza real de la caída. Distinto parado (dos piernas), corriendo (zancada: sale con una pierna y cae con la otra), saltito, caída
  larga (bracea) y caída fuerte (mano al suelo). Los brazos giran alrededor del hombro y el codo tiene un tope de giro.
- **Fichas**: `capacidades.preparaSalto` (s), lo que tarda en despegar; corriendo es la mitad. Sin ese dato todo sigue igual. El personaje lo ve en `c.prepara`.
- **Bosque**: al saltar y caer se levanta polvo en lugar del aro de luz (`mundo.polvo`). En la arena sigue el aro.
- **Ratón (PC)**: abrir y cerrar un menú muy deprisa ya no deja el juego en pausa por su cuenta.

## 2026-12-23 · Claude · Astreo y Astraver, con los modelos de Meshy

- **Forma nueva**: el usuario generó los dos cuerpos con Meshy («Moonhorn Mascot» para Astreo). Llevan licencia **CC BY 4.0**: si el juego se publica,
  hay que citar a Meshy en los créditos. Los originales (30–40 MB) no están en el proyecto.
- **Cómo se montan**: `herramientas/base-meshy.py` (Blender) aligera la malla, limpia los colores y separa los brazos de Astreo de la barriga;
  `herramientas/arma-astreo.mjs` corta por el borde de cada color, pone el esqueleto y escribe `datos/modelos/{astreo,astraver}-{pc,movil}.glb`.
  Las medidas de los ojos están en `herramientas/ojos-astreo.json`. Se retira `esculpe-astreo.mjs`.
- **Sin pelo por mechones** (lo pidió el usuario): una sola malla `Piel`, lisa, con un grano muy suave de terciopelo. Pesa menos y dibuja mucho menos.
- Los movimientos son los mismos, con las puntas de cuernos y antenas ajustadas al cuerpo nuevo.

## 2026-12-23 · Claude · El protagonista: Astreo y Astraver

- **Dos personajes nuevos** a partir de las hojas del usuario: Astreo (forma inicial, 0,70 m) y Astraver (evolución, 1,80 m). La aventura empieza
  con Astreo (`aventura/bosque.js`); la arena sigue empezando con Charmander.
- **Modelos** (`herramientas/esculpe-astreo.mjs`): se esculpen por fórmula y se guardan en `datos/modelos/astreo-*.glb` y `astraver-*.glb` con dos mallas,
  `Piel` y `Pelaje`. El largo y el peinado del pelo van en el atributo `_PEINE`. Para cambiarlos se edita ese archivo y se vuelve a ejecutar; el editor
  de datos no admite cargar otro `.glb` en ellos y lo dice.
- **Movimiento y materiales** (`src/personaje/astreo.js`, los dos con el mismo código): pelaje por capas (menos capas de lejos y en calidad baja), ojos
  con brillo, parpadeo y mirada, pies que se quedan clavados al apoyar, cuernos y aleta con muelles, y todos los golpes, carga, salto y saludo.
- **Provisional, a falta de que el usuario lo decida:** tipo Normal, los especiales (Rapidez, Hiperrayo, Estruendo), las estadísticas y la voz. No hay
  todavía evolución dentro del juego: se cambia de uno a otro con el selector.
- `probar-bosque.mjs`: altura de los dos, que el pie apoyado no patine, y fotos quieto, corriendo y saltando.

## Agua con olas, marcha de Charmander y mejor vista a lo lejos

- **Agua** (`aventura/agua.js`, nuevo; antes era un plano dentro de `ambiente.js`): alrededor del jugador hay una simulación de olas en una
  rejilla que lo sigue. El agua se aparta delante del cuerpo, deja estela, rebota en las orillas y se calma sola. La fuerza sale de la ficha
  (`cuerpo.radio`, `altura`, `capacidades.masa`): Regigigas levanta olas de medio metro, espuma y salpicones; Charmander, pequeñas. Quien
  levita cerca del agua hace círculos y, si avanza, estela. `agua.golpe` y `agua.salpica` sirven para cualquier otra cosa que caiga al agua.
- **Charmander**: cada pie sigue un camino continuo (talón, planta, dedos, recogida) y la pierna lo persigue; antes se soltaba a media
  pisada. La cabeza va firme, los brazos bracean al revés que las piernas, y el peso se echa delante al arrancar y atrás al frenar.
- **A lo lejos**: menos niebla (y menos aún volando alto), pinos con cuerpo, laderas con hierba y matorral en vez de roca gris estirada, y
  árboles lejanos retratados con luz y sombra.
- `probar-bosque.mjs`: comprueba las olas de los tres tamaños y que el agua se calma.

## 2026-12-23 · Claude · Movimiento más natural y mejores gráficos
- **Cola de Mewtwo:** en el bosque se doblaba contra las paredes de la sala, que allí no existen (`deflect` en `animacion/ataques.js`). Ya no.
- **Vuelo (`personaje/planeo.js`):** muelles comunes para quien levita: el cuerpo se tumba al avanzar, se ladea en las curvas y se echa atrás al
  frenar; brazos, piernas, cola, pelo y vestido llegan más tarde. Lo usan Mewtwo, Gardevoir y el personaje genérico. En los golpes no actúa.
- **Carrera de Charmander:** `stride(rapidez)` alarga la zancada en vez de añadir pasos (en el bosque, de 8,5 a 4,7 por segundo) y el pie apoyado
  sigue sin patinar. Recoge la pierna al pasar, se inclina más al correr y se ladea en las curvas.
- **Física:** `mundo.agarre` (`acelera`, `frena`, `gira`): inercia al volar, poco control en el salto, más lento cuesta arriba y en el agua, picados más
  rápidos. En la arena vale 1. La caída encoge más o menos el cuerpo según su fuerza (`fuerzaCaida`), también en la arena.
- **Bosque:** suelo con grano y relieve de cerca, roca con capas y musgo, pinos más tupidos, agua con más color, hierba a contraluz, rachas de viento
  visibles y aire bajo quien vuela.
- **Pruebas:** pasos por segundo y patinaje de Charmander; Mewtwo y Gardevoir volando deprisa, en curva, frenando y flotando.

## 2026-12-23 · Claude · Sin límite de FPS
- Los FPS llegan a lo que dé la pantalla (también en la arena); el límite de 30 o 60 sigue en Gráficos para quien lo quiera. El 60 que quedó guardado
  de antes se ignora. La calidad automática solo se recorta para llegar a 60.
- El diagnóstico dice el límite, los ajustes y el detalle del bosque.

## 2026-12-23 · Claude · Aventura: más fluido y vuelo libre
- **Dibujo:** hierba por casillas de 4 m (solo las que se ven, y más sencilla de lejos); árboles en tres versiones, la última una imagen plana que se
  retrata al cargar; las sombras usan mallas propias; se pinta de cerca a lejos y el cielo al final. De 699.000 a unos 165.000 triángulos en PC.
- **Detalle automático:** `mundo.alivia(±1)`. Si el equipo no llega, `bucle.js` quita detalle (cuatro niveles) antes que nitidez. Se recuerda.
- **Vuelo:** quien tiene `vuela` sube con Espacio hasta 38 m sobre el agua y baja con Q (en el móvil, su botón). Los árboles tienen `tope`: por encima no chocan.
- **Contador de FPS** arriba a la derecha (P, o en Gráficos): media y peor momento de cada medio segundo.
- **Aviso** si el navegador dibuja sin tarjeta gráfica; el panel de gráficos dice cuál usa y a cuántos FPS va.

## 2026-12-23 · Claude · Aventura: bosque de prueba
- **Cambio de rumbo (decisión del usuario):** el juego será de historia y aventura, serio y misterioso, con combates de vez en cuando. El usuario
  está escribiendo el guion: no inventes personajes, misiones ni historia hasta que lo entregue.
- **Juego nuevo, aparte:** `dist/Aventura-PC.html` y `dist/Aventura-Movil.html`. La arena (v18) sigue igual.
- **`aventura/`:** `terreno.js` (alturas, río, caminos, choques), `vegetacion.js` (árboles, rocas, hierba), `ambiente.js` (cielo, agua, luz, sonido),
  `bosque.js` (lo une y pone las reglas para moverse) e `interfaz.js` (pantalla sin combate). Todo se genera al cargar: no hay modelos ni texturas aparte.
- **`src/nucleo/mundo.js`:** lo que cambia de un lugar a otro (límites, cámara, luz, velocidad). Por defecto son los valores de la sala.
- **Seis lugares por descubrir:** el claro, el vado, la laguna, el mirador, el árbol viejo y el círculo de piedras.
- **Pruebas:** `herramientas/probar-bosque.mjs`, partes `pc-bosque` y `movil-bosque`.

## 2026-12-23 · Claude · Versión 18 (integra la v17 de Astra)
- **Tecla del escenario:** pasa de N a **O**. La N ya abría «Elegir ataques», y al cerrar ese menú cambiaba también el escenario.
- **Efectos de hada:** van con el ataque y no con el nombre «Gardevoir». `aspecto.estilo` (`lunar`, `mental` o `hada`) en `datos/ataques.json`,
  `ESTILOS` en `src/nucleo/datos.js` y una lista en el editor. Llevan sus propios colores; al quitarlo se usan los del catálogo.
- **Santuario:** sus materiales se compilan al crearlo, también los que aún no se ven, para que el primer impacto no dé un tirón.
- **Vida del rival:** lleva fondo oscuro; sobre el cielo claro del santuario no se leía.
- **Pruebas:** partes `pc-arena` y `movil-arena` (escenarios, guardia, contraataque y ruta completa).
- **Pendiente de Astra:** `modelado/gardevoir.py` y `gardevoir.blend` son los del paso 7. Los `.glb` nuevos no salen de ellos: no los regeneres
  con ese programa hasta que entregue los suyos.

## 2026-12-22 · Astra · Versión 17 (Santuario del Alba)
- **Guardia** (`src/combate/guardia.js`): I o el botón del escudo. Deja pasar el 22 % del daño y gasta energía. En los primeros 180 ms bloquea del
  todo y abre 860 ms para un contraataque (daño ×1,45).
- **Ruta del Alba** (`ruta`, en `src/combate/rival.js`): todos los rivales seguidos, por altura, con tres vidas y récord guardado.
- **Santuario del Alba** (`src/escena/santuario.js`): segundo escenario, con barandas que se rompen. Mismos límites que la sala.
- **Gardevoir:** modelos, material, vestido y animaciones mejorados; efectos y sonidos propios (`magiaHada`, en `src/efectos/particulas.js`).

## 2026-12-22 · Claude · Gardevoir de Astra, integrada
- **Ficha:** se conservan los ataques del catálogo y los tipos; de la entrega de Astra solo cambian `modelo.formato` (`glb`) y el origen del giro (`manoI`).
- **Editor, modelos con esqueleto:** el `.glb` se descarga tal cual y, al reemplazarlo, la malla nueva se une al esqueleto del juego por el
  nombre de cada hueso. Antes habría perdido el esqueleto. Recupera el sombreado si Blender no lo exporta y rechaza archivos a los que les
  falte algún hueso. El visor enseña los colores de vértice.
- **Pruebas:** la ida y vuelta por el editor, y miniaturas de frente y de la patada.

## 2026-12-22 · Astra · Gardevoir, paso 7
- `modelado/gardevoir.py` y `modelado/gardevoir.blend` generan y conservan la forma normal con 67 huesos. Los modelos `gardevoir-pc.glb` y
  `gardevoir-movil.glb` tienen 50 980 y 19 684 triángulos.
- `src/personaje/gardevoir.js` usa un esqueleto independiente por personaje, una geometría compartida, brazos con cinemática inversa,
  parpadeo, postura baja, nueve acciones y resortes amortiguados en seis paños y puntas del pelo. La pose, el vuelo y los contactos se
  calculan en el juego.
- `datos/pokemon/gardevoir.json` cambia el formato a `glb` y el origen del giro a `manoI`, equivalente de `BrazoI` en el esquema con
  esqueleto. No cambian el daño, los tiempos, las capacidades ni el tamaño.
- Pruebas locales de Gardevoir en Chrome, 16 de PC y 16 de móvil emulado. Queda probar en Android físico.

## 2026-12-22 · Claude · Paso 12 (elegir ataques dentro del juego)
- **Menú «Elegir ataques»:** en la pausa, o con N en PC. Se eligen Q, E y R para ti y, aparte, para el rival. También «Al azar» y «Volver a los suyos».
  Se aplica al momento y se guarda en el dispositivo por Pokémon (`localStorage`, `mewtwoAtaques`).
- **Código:** `src/ui/ataques.js` (menú) y `fichaCon(id, forma, quien)` en `src/nucleo/datos.js` (ficha con lo elegido). `FICHA` sigue
  dando la ficha tal cual; lo que dependa de los ataques en juego debe leer `fichaJugador()`, `ATQ()` o `C.ataques` en el rival.
- **Si la ficha cambia de ataque** en el editor, lo elegido en el juego para ese botón deja de valer.
- **Fuego de Charmander:** lee el daño de su dueño (`own.ataque`), no de la ficha común.

## 2026-12-22 · Claude · Paso 11 (ventajas entre tipos y estados)
- **Ventajas entre tipos** (`tipos` en `datos/combate.json`): la tabla de los juegos, con daño ×1,5 si es muy eficaz, ×0,65 si es poco
  eficaz y ×0,3 donde en los juegos no afecta. Con dos tipos se multiplican. Vale para ti y para el rival.
- **Estados** (`estados` en `datos/combate.json`): quemado, envenenado, paralizado y congelado. Uno a la vez, con descanso al terminar.
  - Un ataque lo deja con `estado` y `probabilidad` (en los rayos, por cada segundo). Lo llevan 9 ataques del catálogo.
  - Los tipos de `inmunes` no lo reciben. Bloquear y esquivar también protegen.
- **Golpes:** pueden llevar `tipo` y `estado`. Tienen tipo Mordisco (Siniestro), Cola de fuego (Fuego) y los tres primeros de Gardevoir (Psíquico).
- **Rival:** a distancia usa más el especial que te hace más daño.
- **Pantalla:** el estado y «¡Muy eficaz!» salen junto a cada barra de vida; motas de color y bloque de hielo sobre el cuerpo.
- **Código:** reglas en `src/combate/tipos.js`; daño, estados y dibujo en `src/combate/rival.js`.
- **Editor:** tabla de tipos y estados en «Combate y rival», uno o dos tipos por Pokémon y estado en cada ataque. Si se abre el propio editor en vez del juego, lo dice.
- **Compatibilidad:** sin `tipos` ni `estados` (juegos anteriores) el daño no cambia.
- **Para Astra:** el hielo y las motas son sencillos (`adornaEstado`); se pueden mejorar.

## 2026-12-22 · Claude · Paso 10 (catálogo de ataques)
- **`datos/ataques.json`:** cada ataque especial está una sola vez, con su tipo, sus valores y sus colores. La ficha solo dice cuál usa:
  `"orb": {"catalogo": "bola-sombra"}`. Lo que la ficha añada ahí (daño, `origen`, `duracion`…) vale solo para ese Pokémon.
  - 32 ataques: los 12 que ya había, con los mismos valores y colores, y 20 nuevos.
  - Clases: `proyectil` (Q), `rayo` (E) y `area` (R). Cada una va en su botón.
  - Un ataque nuevo necesita un solo color (`aspecto.color`); los demás tonos se calculan (`PALETA`, en `src/nucleo/datos.js`).
- **Opciones nuevas:** `cantidad` y `abertura` (varios proyectiles en abanico), `velocidad`, `guiado` (persigue), `tamaño`, `empuje`,
  `gasto` (energía al mantener un rayo) y `drena` (recupera vida). Valen igual para el jugador y para el rival.
- **Ficha:** los colores de los especiales pasan de `efectos` al catálogo. En la ficha queda su tamaño (`esfera.base`, `rayo.ancho`…).
- **Efectos propios:** `efecto: "llamas"` lo dibuja Charmander y `efecto: "sismo"`, Regigigas (lista `sabe` de su módulo). Los demás
  usan los efectos comunes, y ellos también si llevan otro ataque.
- **Editor:** pestaña «Ataques» (cambiar, crear, duplicar y borrar) y, en cada Pokémon, una lista para elegir Q, E y R.
- **Aviso en el editor** si el juego abierto es anterior y no tiene catálogo.
- **Pokémon nuevos:** salen con ataques de su tipo; si no hay, con los normales.
- **Compatibilidad:** los juegos y fichas anteriores, con el ataque entero en la ficha, siguen funcionando.
- **Pruebas:** partes `pc-ataques` y `movil-ataques`: se lanzan los 32 y todos tienen que hacer daño.
- **Límites:** los proyectiles comunes son esferas.

## 2026-12-22 · Claude · Gardevoir
- **Modelo provisional:** al usuario no le gusta cómo se ve. Astra hará el modelo y las animaciones (`Claude-para-Astra-Paso-7.md`).
- **Pokémon nuevo:** Gardevoir (1,6 m), jugable y rival. Ficha `datos/pokemon/gardevoir.json`, modelos `gardevoir-pc.glb` (39.000
  triángulos) y `gardevoir-movil.glb` (12.000).
  - Modelo hecho con Blender desde `modelado/gardevoir.py`: se cambia una medida y se vuelve a crear.
  - Poses y voz en `src/personaje/gardevoir.js`, sobre el personaje genérico.
  - Ataques: Palma psíquica, Cabezazo Zen, Patada alta, Giro de vestido, Fuerza Lunar, Psíquico y Brillo Mágico.
- **Para cualquier Pokémon por piezas:**
  - `Falda`: se mueve como tela, con huesos y muelles (`src/personaje/tela.js`);
  - `AntebrazoD` y `AntebrazoI`: codos;
  - `opc.pose(metas, cuerpo, tiempos, dt)`: cambia los giros de cada pieza antes de aplicarlos.
- **Ficha:** `efectos.esfera.luminosa` (esfera de luz en vez de oscura), `capacidades.flota` (altura a la que flota) y `efectos.flotar` (color del brillo). Mewtwo sigue igual.
- **Pruebas:** partes `pc-gardevoir` y `movil-gardevoir`, con miniaturas en el registro de GitHub.

## 2026-12-22 · Claude · Paso 9 (base para Pokémon nuevos)
- **Un Pokémon nuevo ya no necesita código:** con su ficha y un `.glb` por piezas (`modelo.formato: "piezas"`) camina, salta,
  golpea, lanza especiales, saluda y sirve de rival. Lo mueve `src/personaje/generico.js`.
  - Piezas: Cuerpo (obligatoria), Cabeza, BrazoD, BrazoI, PiernaD, PiernaI, Cola, AlaD, AlaI y Boca.
  - Se crea desde el editor (pestaña «＋ Pokémon») o con `node herramientas/nuevo-pokemon.mjs`. Las dos vías usan
    `herramientas/plantilla-pokemon.js`: ficha según la altura, muñeco provisional y revisión del modelo.
- **Sin menciones fijas a personajes:** desaparecen `isCharm`, `isTitan`, `isMew` y `giant`.
  - A la ficha: `impacto` (tamaño, fuerza y sonido de los golpes), `orden`, `unidadEnergia`, `energiaLlena`, `ia.vidaContra`,
    `efectos.anilloSalto`, `efectos.estelaEsquiva`, `camara` (opcional) y, en `capacidades`, `golpesSueltos`, `cuentaCombo`,
    `ventanaCombo`, `cargaEnAire` y `aterrizajeMinimo`.
  - Al módulo del personaje: `saludo`, `aterriza`, `entra`, `sale`, `vozNivel`, `escala`, `ajusta`, el punto `disparo` y su
    presentación (insignia, dibujos de los botones y clase CSS). `PERSONAJE_BASE` pone los valores por defecto.
  - La cámara se calcula con la altura de la ficha (`camaraDe`, en `camara.js`).
- **Recursos por ruta:** los modelos y sonidos van juntos en `RECURSOS` (`datos.js`) y se leen con `archivoDe(ficha.modelo)`. El
  compilador incluye los que nombren las fichas.
- **Módulos marcados:** el HTML lleva `//#modulo nombre` delante de cada uno, así que un módulo nuevo solo se añade a
  `src/orden.json`. `separar` y el editor siguen abriendo los juegos anteriores.
- **Diferencias pequeñas de comportamiento:** los efectos de Mewtwo salen 3 cm más arriba (altura del pecho de su ficha), la estela
  de los golpes de Charmander es un 7 % más fina y la cámara de K.O. mira algo más alto a Mewtwo.
- **Pruebas:** partes `pc-nuevo` y `movil-nuevo`, con un proyecto sin Regigigas y con un Pokémon creado por la herramienta; y el alta
  desde el editor.
- **Límites:** el formato por piezas no usa texturas ni esqueletos.

## 2026-12-22 · Claude · Paso 8 (Regigigas: descargar y reemplazar el modelo en el editor)
- **Editor:** Regigigas se descarga como `.glb` y se reemplaza con otro, igual que los demás.
  - `titanAGLB`: una pieza por hueso, con el nombre del hueso, y un material por color de la paleta.
  - `glbATitan`: cada pieza va al hueso que lleva su nombre (acepta `.001` de Blender). Una pieza nueva se une a la parte más cercana.
    Un material nuevo se ve como metal o como piedra, según su valor metálico.
  - Rechaza lo que el juego no puede usar: sin nombres de hueso, más de 65.535 vértices o fuera de los 4 m.
  - Los huesos no cambian: el modelo nuevo tiene que mantener la pose y el tamaño.
- **Formatos:** `glb` y `titan` tienen las mismas funciones, `exporta` e `importa`; los botones ya no distinguen el formato.
- **Pruebas:** descargar y volver a cargar da los mismos triángulos, el juego guardado con ese modelo arranca, y casos de piezas
  renombradas, nuevas y rechazadas.
- **Sigue pendiente:** prueba en un Android real.

## 2026-12-22 · Claude · Paso 7 (optimización y diagnóstico)
- **Tirones al atacar:** three.js borra de la GPU un programa cuando se destruye su último material, y los efectos creaban y
  destruían materiales todo el tiempo. En cada ataque se volvían a compilar.
  - `sueltaMaterial` conserva un material por programa y `bucle.js` los compila todos al cargar (`renderer.compile`).
  - Medido en GitHub con Charmander: de 13 programas compilados en los primeros ataques y 6 al repetirlos, a 0 y 0.
- **Efectos reutilizados** (`particulas.js`): destellos, humo, anillos, estelas, marcas y esferas salen de una reserva y vuelven a
  ella con `remove()`. No guardes una referencia a un efecto después de `remove()`.
- **Peso:** los modelos y sonidos van comprimidos con gzip. PC de 10,40 a 6,2 MB; móvil de 6,76 a 4,2 MB.
  - `src/nucleo/recursos.js` (nuevo) los lee con `recurso()`. El compilador comprueba que cada uno se recupera idéntico.
  - En `datos/` siguen los archivos originales. `separar` y el editor leen los HTML nuevos y los anteriores. Un modelo cambiado en el
    editor se guarda sin comprimir, y el juego lo lee igual.
- **PC a 60 fps:** un paso de simulación por cuadro en vez de dos.
- **Diagnóstico** (`src/nucleo/diagnostico.js`, nuevo): un error muestra un aviso con «Reiniciar» y «Seguir». En Gráficos,
  «Copiar diagnóstico» da los FPS, la gráfica, los cortes de la GPU y los errores.
- **Quitado:** `expandingWave`, que no se usaba.
- **Pruebas:** repetir los ataques no compila programas, el aviso de error y el diagnóstico. Escriben también las medidas de arranque
  y de simulación, que solo se pueden comparar dentro de la misma máquina.
- **Sigue pendiente:** conversión titan ↔ GLB en el editor y prueba en un Android real.

## 2026-12-22 · Claude · Paso 6 (nuevo reparto, voces y física común)
- **Reparto decidido por el usuario:** Astra lleva las animaciones, los modelos 3D y los gráficos; Claude, todo lo demás
  (`PARA-IA.md`).
- **Voces:** las de carga, energía llena, disparo y reposo pasan a `avisa(evento, datos)` en cada personaje. `simulacion.js` ya no
  llama a `mewVoz` ni a `voz.say`. El siseo del Charmander del jugador al empezar un especial pasa a su `attack()`.
- **`src/nucleo/fisica.js` (nuevo):** una sola física para el jugador y el rival.
  - Los saltos y retrocesos miden lo mismo a cualquier ritmo de fotogramas. Antes el móvil saltaba un poco menos y retrocedía un poco
    más que el PC.
  - Al chocar, el más ligero se aparta más, según la masa. Antes el jugador se apartaba siempre un 25 % y el rival un 75 %.
  - Si uno está contra la pared, cede el otro. Un solapamiento grande se deshace a 14 m/s, no de golpe.
  - La pared frena también la velocidad y el retroceso del rival.
- **Datos en vez de condiciones por personaje:** `velocidadEsquiva`, `avanceGolpe` y el giro del rival, con los valores de antes
  (la esquiva de Regigigas pasa de 5,40 a 5,42 m/s en el rival).
- **Arreglos:**
  - Charmander derrotado en pleno salto ya no se queda flotando;
  - el rival derrotado conserva el último empujón;
  - tras perder no se puede saltar, volar ni activar la levitación hasta la siguiente ronda.
- **Pruebas:** `herramientas/probar-fisica.mjs` (sin navegador, en GitHub) y, en el navegador, que los cuerpos no se atraviesan.
- **Sigue pendiente:** conversión titan ↔ GLB en el editor, optimización y prueba en un Android real.

## 2026-12-22 · Claude · Interfaz común, paso 5 (golpes bajos de Mewtwo, attack() y playVoice())
- **Paso 4 de Astra:** se superpuso tal cual (misma base) y pasó las cinco partes de GitHub.
- **Golpes bajos de Mewtwo** (solución b, acordada con Astra):
  - `mewtwo.json`: `capacidades.golpesBajos: true` e `ia.distanciaBajo: 1.2`. Vale para las dos formas, porque la blindada hereda
    de la ficha base;
  - adaptador (`golpeBajo`): con `cuerpo.bajo` (0..1, ya suavizado) inclina el torso. Durante el golpe orienta hacia
    `cuerpo.objetivo` el brazo que golpea (hombro → mano; jab y upper con la derecha, cross con la izquierda) o la pierna de la
    patada (cadera → pie);
  - el giro se aplica en parte, según una curva alrededor del momento del impacto, así que no hay saltos al entrar ni al salir;
    si el objetivo desaparece, se usa el último punto mientras `bajo` vuelve a 0;
  - se conservan la altura visual de Charmander (0,60 m), su cápsula (0,62 m) y el rechazo fuera de alcance: volando a 2,05 m no
    se golpea a un objetivo en el suelo.
- **`attack(ranura, accion, decir)` y `playVoice(tipo, volumen, salida)` en las tres instancias:**
  - quien controla al actor decide cuándo y con qué probabilidad, espaciado y paneo;
  - el personaje elige el clip;
  - se quitaron del controlador del jugador (`ataques.js`) y del rival (`rival.js`) las tablas de voces por personaje, así que
    ningún sonido se reproduce dos veces;
  - tipos de voz: `hm`, `ha`, `hah`, `grito`, `carga` y `dolor`; Charmander acepta además una lista de clips;
  - Regigigas: `hah` suena como la llamada (antes lo traducía el rival) y `carga` ya no tiene voz (antes tampoco sonaba en el rival).
- **`rival.estado().jugador.golpes`:** `{melee, distancia}`, para comprobar golpes sin especiales.
- **Pruebas:** con las dos formas de Mewtwo contra Charmander:
  - el Mewtwo rival da un golpe cuerpo a cuerpo a tu Charmander;
  - tu Mewtwo golpea al Charmander rival a ras de suelo;
  - volando no lo golpea.
- **Diferencia pequeña en el sonido:** las voces de Ascuas y Giro Fuego del Charmander rival pasan por el espaciado de 0,45 s
  del rival, que antes se saltaban.
- **Sigue pendiente:**
  - las voces de carga y disparo del jugador en `simulacion.js` (`mewVoz`) todavía no pasan por `playVoice`;
  - la conversión titan ↔ GLB.

## 2026-12-22 · Astra · Paso 4, efectos y selección desde las fichas

- Partí del ZIP completo de Claude con el paso 3. Se mantienen sus pruebas divididas, los nombres de las cuatro opciones, el orden de los ataques y los valores de daño y vida.
- En datos/pokemon/*.json se configuran los colores de los efectos comunes, los sonidos de combate, la sombra, los límites de sala y la aceleración del giro. Los efectos propios de fuego y los de energía tienen parámetros distintos. Las formas heredan los valores comunes. Mewtwo blindado cambia el paso en su propia ficha.
- En editor/editor.js y herramientas/esquema-datos.js hay selectores de color y listas de sonidos con etiquetas en español. El compilador y el editor comprueban los datos. Los HTML anteriores sin la sección de efectos siguen siendo editables.
- En src/nucleo/datos.js, src/personaje/{registro,adaptadores,heroe}.js y src/ui/{selector-personaje.js,estilos.css} se usa el registro y las fichas para listar las formas jugables y sus controles. La selección ya no depende de cuatro posiciones fijas.
- En src/combate/{ataques,contacto,rival}.js, src/efectos/{energia,fuego,particulas,proyectiles}.js y src/nucleo/simulacion.js cada ataque usa los efectos del lanzador. Se comparten los contactos físicos del rival sin repetir los del fuego. Esquiva vertical y teletransporte dependen de capacidades. Se mantienen los pasos y voces muestreados de Regigigas.
- herramientas/probar.mjs comprueba la ficha activa y guarda un color de Hiperrayo y un sonido de puñetazo en una copia. Comprueba ambos al volver a jugar.
- Para Claude queda la pose baja de los dos Mewtwo contra objetivos pequeños, además de la interfaz de ataques y voces. No se ha ampliado artificialmente el alcance de los golpes.

## 2026-12-22 · Claude · Interfaz común, paso 3 (editor titan, capacidades y pruebas)
- **Parche de Astra del paso 2:** se superpuso sobre `bf78368`. `probar.mjs` y `CAMBIOS.md` se mezclaron a tres bandas con los
  arreglos posteriores de las pruebas (partes en paralelo y Chrome de la máquina).
  - `probar.mjs` acepta las variables de las dos IA: `PROBAR_CANAL` o `CANAL_CHROMIUM`, y `DIBUJO_CADA` (8 si no se indica).
- **Editor (`editor/editor.js`):**
  - un lector por formato (`FORMATOS.glb` y `FORMATOS.titan`) con materiales, resumen, vista 3D y recoloreado;
  - la lista de modelos sale de las fichas; `INCRUSTADO` dice en qué recurso del HTML va cada uno;
  - Regigigas: visor y colores. Al recolorear se reescribe la cabecera y se alinea a 4; el contenido binario no cambia.
    Todavía no se puede descargar para Blender ni reemplazar;
  - etiquetas para `tambaleo`, `distanciaBajo`, `formato` y `origen`.
- **Capacidades en vez de preguntar por el personaje.** Mismos valores que antes.
  - Rival (`src/combate/rival.js`): suelo, flotar, caída en el K.O., salto, aceleración y frenado, velocidad en el aire
    (`speedAir`) y velocidad de referencia al correr (`speedRef`).
  - Jugador (`src/nucleo/simulacion.js`): la velocidad en el aire depende de `capacidades.levita`.
  - `charmander.json`: `ia.capacidades.salto: 4.6` (el Charmander rival ya saltaba con 4,6 y el jugador con 4,55).
- **Daño recibido de Charmander aplicado una sola vez.** En el paso 2 se multiplicaba por 0,92 dos veces (`isCharm?.92` y
  `capacidades.dañoRecibido`). Ahora queda solo la capacidad; también se aplica al rayo, que antes no la tenía.
- **`interno` retirado.** Las pruebas usan `getMesh()`.
- **Pruebas:**
  - Regigigas contra Charmander en los dos sentidos: el rival te golpea y tus golpes le hacen daño;
  - editor: visor y recoloreado de Regigigas, guardado, y separar devuelve el color nuevo.
- **Sigue pendiente:**
  - los Mewtwo rivales no alcanzan con golpes a un Charmander jugador (ver la entrada del paso 1);
  - quedan decisiones por personaje que no son capacidades: colores y sonidos de efectos, tamaño de la sombra, límites de la
    sala, la forma de golpear de Charmander (`charmHits`) y la esquiva y el teletransporte de Mewtwo.

## 2026-12-22 · Astra · Regigigas en la interfaz común, paso 2
- Integrado como cuarto personaje seleccionable y rival. Se mantiene Charmander al inicio. El selector incluye las dos formas de Mewtwo.
- El modelo y los sonidos se extraen de las referencias de otros/. La ficha contiene los tiempos, nombres, daños y ajustes de movilidad. Hay una geometría de lectura compartida, esqueletos y materiales separados y control de audio por instancia.
- Se conservan los golpes bajos, la defensa y los multiplicadores distintos de jugador y rival. La velocidad de caída llega al animador una sola vez por aterrizaje. El combate tolera listas vacías de contactos.
- Cámara y ocultación de paredes de la versión con el coloso, clic izquierdo para el combo, derecho para el rayo sostenido, fracturas, selector táctil y vista vertical.
- Compilación, separación, validación y pruebas ampliadas. La ficha se puede editar. El adaptador de vista 3D y recoloreado del formato titan sigue asignado a Claude en el paso 3.
- Archivos de este turno, además de CAMBIOS.md
  - `src/combate/ataques.js`
  - `src/combate/contacto.js`
  - `src/combate/rival.js`
  - `src/controles/tactil.js`
  - `src/controles/teclado-raton.js`
  - `src/efectos/energia.js`
  - `src/efectos/fracturas.js`
  - `src/efectos/particulas.js`
  - `src/efectos/proyectiles.js`
  - `src/escena/camara.js`
  - `src/escena/sala.js`
  - `src/nucleo/datos.js`
  - `src/nucleo/estado.js`
  - `src/nucleo/reinicio.js`
  - `src/nucleo/simulacion.js`
  - `src/orden.json`
  - `src/personaje/adaptadores.js`
  - `src/personaje/regigigas.js`
  - `src/sonido/sintesis.js`
  - `src/ui/estilos.css`
  - `src/ui/hud.js`
  - `src/ui/interfaz.js`
  - `src/ui/selector-personaje.js`
  - `datos/modelos/regigigas-movil.titan`
  - `datos/modelos/regigigas-pc.titan`
  - `datos/pokemon/regigigas.json`
  - `datos/sonidos/regigigas.pcm`
  - `herramientas/datos.mjs`
  - `herramientas/esquema-datos.js`
  - `herramientas/probar.mjs`
  - `herramientas/separar.mjs`

## 2026-12-22 · Claude · Interfaz común, paso 1 (Charmander y Mewtwo)
- **Interfaz v0 acordada con Astra:** la respuesta de Astra está resumida en `INTERFAZ-PERSONAJES.md`, en «Acordado con Astra».
- `src/personaje/registro.js` (nuevo, va después de `nucleo/datos.js`):
  - `PERSONAJES`, `registraPersonaje` y `creaPersonaje`;
  - `cuerpoNuevo()`, el estado del cuerpo con los campos acordados.
- `src/personaje/adaptadores.js` (nuevo, va después de `personaje/heroe.js`):
  - Charmander y Mewtwo (clásico y blindado) como instancias;
  - las del jugador (`actoresJugador`, `actorJugador()`, `cuerpoJugador`).
- `src/combate/rival.js`:
  - el rival crea y anima instancias (`actores`, `animateActor`) en vez de `M`/`CH`;
  - contactos y puntos del cuerpo salen de `getContact` y `getAttachments`;
  - `rival.actor()` para las pruebas.
- `src/nucleo/simulacion.js`: el jugador anima su instancia con `cuerpoJugador`; la cadencia sale de la instancia.
- `src/ui/selector-personaje.js`: el cambio clásico ↔ blindado usa `setForma`.
- `datos/pokemon/*.json`: `capacidades` con los valores que usa hoy el código.
  - Todavía no se leen; se leerán en el paso 3.
  - Están en el validador y en el editor.
- `herramientas/probar.mjs`: comprueba que el jugador y el rival Mewtwo tienen esqueleto y material propios.
- `herramientas/paquete.mjs`: el zip incluye `github/workflows/juego.yml`.
- **Pruebas en GitHub.** La primera ejecución falló en 4 comprobaciones; las 4 eran errores de la prueba, no del juego:
  - el salto de Charmander se probaba con un toque corto (con el salto dinámico sube 0,14 m); ahora se mantiene pulsado;
  - «vuelve a Charmander» esperaba otro personaje: tras 6 cambios se vuelve al del principio (Blindado);
  - el rival Maestro dejaba K.O. al jugador antes de comprobar sus golpes: ahora basta el primer daño y se espera a la nueva ronda;
  - tras tu K.O. el rival puede pegarte enseguida: ahora basta con ver la nueva ronda.
- **Velocidad de las pruebas:** superaban los 30 minutos.
  - El flujo reparte las pruebas en 5 máquinas a la vez: `pc-personajes`, `pc-rivales`, `movil-personajes`, `movil-rivales` y
    `editor`, con un artefacto por parte. `probar.mjs` acepta esas partes como argumento.
  - Usa el Chrome que ya trae la máquina de GitHub (`PROBAR_CANAL=chrome`). Instalar el navegador tardaba hasta 12 minutos.
  - `probar.mjs` dibuja solo 1 de cada 8 cuadros.
- **Comportamiento:** el mismo que antes. Las funciones de animación reciben los mismos valores en el mismo orden.
- **Pendiente (lo encontraron las pruebas; ya pasaba antes):** los Mewtwo rivales no alcanzan con golpes a un Charmander jugador.
  - Causa: flotan a unos 0,3 m y `vertOk` exige que los cuerpos se solapen en altura, así que solo hacen daño con los especiales.
  - Se resuelve con los golpes bajos (`bajo`/`objetivo`) en el paso 3.
  - Mientras tanto, la parte de rivales se prueba con Mewtwo blindado como jugador.
- **No es un fallo:** cuando juegas con Charmander, los Mewtwo rivales tienen un 15 % menos de vida (`maxHp`).

## 2026-12-22 · Claude · Pruebas, validación y propuesta de interfaz
- `INTERFAZ-PERSONAJES.md`: respuesta a Astra y propuesta v0 de la interfaz común de personajes (pendiente de acordar).
- `herramientas/esquema-datos.js`: validador de la base de datos.
  - El compilador se niega a compilar con errores.
  - El editor avisa antes de guardar.
- `herramientas/probar.mjs`:
  - combate contra Charmander, Mewtwo clásico y blindado (que ataque, que reciba daño, K.O. de los dos lados, nueva ronda, sin
    NaN);
  - editor de principio a fin (cambiar dato y color, guardar, arrancar el juego guardado y separarlo).
- `src/combate/rival.js`: `rival.estado()` y `rival.golpeaJugador(d)`, solo para las pruebas.
- `.github/workflows/juego.yml`: GitHub Actions ejecuta todo en cada subida y deja los HTML compilados como artefacto.

## 2026-12-21 · Claude · Trabajo compartido entre IA
- `PARA-IA.md`: reglas comunes para Claude y Astra.
- `CAMBIOS.md`: este historial.
- `herramientas/paquete.mjs`: crea `dist/Proyecto-para-IA.zip` con todo lo necesario para trabajar.
- `herramientas/separar.mjs`: acepta un solo HTML (solo PC o solo móvil) y tolera saltos de línea de Windows.

## 2026-12-21 · Claude · Base de datos y editor
- `datos/`: fichas de Charmander y Mewtwo, `combate.json`, modelos y sonidos (antes estaban en `recursos/`).
- El juego lee los números y nombres de `DATOS` (`src/nucleo/datos.js`).
- `editor/` → `dist/Editor-Datos.html`:
  - edita los datos;
  - visor 3D, recolorear, descargar y reemplazar modelos;
  - guarda el juego.

## 2026-12-21 · Claude · Regigigas (fuera del proyecto)
- `otros/Regigigas-Movil.html`:
  - golpes contra objetivos pequeños;
  - golpes bajos;
  - buff de legendario como jugador y como rival.
- Es la versión que hizo Astra editando el HTML directamente. **Todavía no está integrada en `src/`.**

## Antes
- Rival con IA a elegir entre Charmander, Mewtwo clásico y Mewtwo blindado.
- Cámara al hombro.
- Mewtwo siempre levita.
- Controles táctiles que giran la cámara desde los botones.
- Voces, aura y cara de los dos personajes.
- Ver `LEEME.md` y `git log`.
