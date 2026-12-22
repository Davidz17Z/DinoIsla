# Regigigas-Movil.html y Regigigas-PC.html

Versiones del juego con Regigigas que trajo el usuario (hechas por Astra; no salen de `src/`: se editó directamente el HTML).
Las dos llevan exactamente los mismos cambios. Entre ellas solo cambian el modo móvil y las mallas (en PC, Regigigas lleva su modelo de 36 748 vértices; en móvil, el de 16 594).

Cambios hechos aquí:
- **Golpes contra objetivos pequeños:** el chequeo de altura impedía que el rival Regigigas golpeara a un Charmander (sus golpes empezaban a 0,8 m y Charmander mide 0,62 m) y los tuyos pasaban por muy poco. Ahora Regigigas golpea desde el suelo.
- **Golpes bajos:** `createTitan().animate(..., low)`. Si el objetivo es pequeño y está cerca (`titanLow` para el jugador, `S.low` para el rival), se agacha, inclina el torso y descarga puños y patada hacia el suelo. El rival se acerca más (1,55 m) contra Charmander.
- **Buff de legendario (jugando con Regigigas):** golpes de 10/12/17/19/24; Onda Certera, Hiperrayo y Terremoto ×1,6; recibe el 55 % del daño; no le cortan los ataques; casi no retrocede. Cada golpe que conecta agrieta el suelo, levanta polvo y frena el tiempo un instante.
- **Buff del rival Regigigas:** vida ×1,75, golpes de 8,5 a 19, no se le interrumpen los ataques, retrocede y se tambalea mucho menos; sus golpes también agrietan el suelo.
