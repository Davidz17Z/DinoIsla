"""El plano de la cueva, dibujado a mano: salas, galerías, alturas, agua y luces. Lo leen forma.py (que lo convierte en roca) y nadie más.
Las medidas del dibujo van en puntos del plano; m() las pasa a metros del juego (x a la derecha, z hacia abajo; la entrada queda al sur)."""
E = .17
def m(px, py): return ((px - 410) * E, (py - 470) * E)
LADO = 150; N = 200          # igual que en aventura/mapas/cueva.js

# (nombre, x, y, radio x, radio y [puntos], suelo, alto [metros], zona)
SALAS = [
 ('entrada',   420, 800, 30, 34, 13.2, 5.0, 0),
 ('goteo',     345, 690, 47, 37, 12.0, 6.5, 1),
 ('puente',    375, 415, 114, 75, 9.0, 15.0, 2),
 ('columnas',  606, 566, 70, 60, 7.0, 8.6, 3),
 ('hongos',    662, 330, 60, 51, 4.5, 7.2, 4),
 ('colores',   166, 214, 63, 48, 11.0, 8.2, 5),
 ('hondo',     445, 145, 75, 56, 1.0, 9.6, 6),
 ('cruce',     523, 462, 25, 25, 8.7, 8.4, 2),
 ('pozo',      78, 458, 31, 28, 12.0, 5.2, 7),
 ('ventana',   748, 170, 29, 26, 9.0, 6.2, 8),
]
# galerías: [(x, y, suelo, medio ancho, alto), …] y zona de cada extremo
GALERIAS = [
 ('boca',     0, 0, [(424,884,13.5,2.7,4.4),(420,850,13.4,2.3,4.0),(430,790,13.2,2.7,4.2),(400,730,12.6,2.0,3.9),(345,690,12.0,2.8,4.4)]),
 ('baja',     1, 2, [(345,690,12.0,2.6,4.6),(250,650,11.4,2.3,4.3),(170,580,10.6,2.9,5.2),(190,480,9.8,2.1,4.4),(290,430,9.1,3.0,5.4)]),
 ('este',     1, 3, [(345,690,12.0,2.4,4.4),(470,684,10.4,2.8,5.2),(570,644,8.4,2.1,4.4),(606,566,7.0,3.0,5.0)]),
 ('arroyo',   3, 2, [(606,566,7.0,3.2,6.0),(566,486,8.6,3.0,5.6),(470,440,8.8,3.3,6.0),(400,420,8.9,3.2,6.0)]),
 ('raices',   3, 4, [(606,566,7.0,2.6,4.6),(690,520,6.3,2.2,4.3),(722,425,5.2,2.8,5.0),(662,330,4.5,2.6,4.8)]),
 ('cornisa',  2, 5, [(360,400,9.0,2.6,5.0),(330,300,10.2,2.1,4.4),(250,240,10.9,2.5,4.8),(166,214,11.0,2.6,5.0)]),
 ('bajada',   4, 6, [(662,330,4.5,2.4,4.6),(600,250,3.0,2.1,4.3),(530,212,2.0,2.7,5.0),(445,148,1.0,3.0,5.4)]),
 ('vetas',    5, 6, [(166,214,11.0,2.4,4.6),(230,130,8.0,2.0,4.4),(330,108,4.0,2.5,4.9),(445,145,1.0,3.0,5.4)]),
 ('alpozo',   1, 7, [(165,560,10.4,1.5,3.0),(95,540,11.5,1.15,2.5),(78,458,12.0,1.5,3.0)]),
 ('ventana',  4, 8, [(645,305,4.5,1.4,3.0),(722,252,6.6,1.1,2.5),(748,172,9.0,1.5,3.0)]),
 ('atajo-n',  6, 6, [(445,178,1.2,1.6,3.2),(475,280,5.6,1.35,2.9),(520,365,10.0,1.5,3.1),(523,441,13.1,1.6,3.3)]),
 ('atajo-s',  2, 1, [(520,483,13.2,1.6,3.3),(470,570,13.1,1.35,2.9),(425,640,12.6,1.5,3.1),(372,684,12.0,1.6,3.4)]),
]
# puentes de roca: extremos, alto de los extremos, cuánto sube en medio, medio ancho y grueso
PUENTES = [
 dict(id='sala',  a=(335,470), b=(408,364), ya=9.55, yb=9.75, sube=3.1, ancho=1.25, grueso=1.0),
 dict(id='atajo', a=(523,434), b=(520,490), ya=13.1, yb=13.2, sube=.25, ancho=1.05, grueso=.95),
]
# agua: niveles y cuencas. Lago de la sala del puente y arroyo (8.3), que cae a la poza de la sala de las columnas (6.45); y el pozo del secreto (11.6)
AGUA = [8.3, 6.45, 11.62]
LAGO = [(372,418,61,33,1.9), (330,428,34,22,1.1)]                  # x, y, radios, hondo
ARROYO = [(420,424,1.7),(470,444,1.3),(524,462,1.35),(560,482,1.2),(580,508,1.15),(586,514,1.2)]
POZA = (594,534,21,15,1.05)
CASCADA = dict(x=588, y=517, ancho=2.3)
POZO = (72,452,15,12,.95)
# luz que entra por arriba: x, y en el techo, radio, hacia dónde cae (metros de lado por metro de bajada) y fuerza
CLARABOYAS = [
 dict(x=398, y=392, r=2.5, cae=(.05,.20), f=1.0, sala='puente'),
 dict(x=640, y=590, r=.75, cae=(-.22,-.10), f=.42, sala='columnas'),
 dict(x=150, y=232, r=.60, cae=(.10,-.16), f=.34, sala='colores'),
 dict(x=436, y=176, r=.80, cae=(-.02,-.42), f=.5, sala='hondo'),
 dict(x=80, y=470, r=.55, cae=(-.05,-.28), f=.32, sala='pozo'),
 dict(x=752, y=160, r=1.25, cae=(-.10,.12), f=.5, sala='ventana'),
]
MURAL = dict(x=446, y=92, alto=4.4, ancho=9.5, base=1.5)            # en la pared del norte de lo más hondo
INICIO = (424, 838)
SALIDA = (424, 862)
# columnas que unen suelo y techo: x, y, radio (la sala de las columnas guarda el centro libre)
COLUMNAS = [(556,548,.62),(561,592,.85),(585,616,.55),(622,618,.95),(655,600,.6),(664,560,.8),(648,526,.5),(612,516,.45),
 (292,452,.75),(462,372,.9),(300,384,.6),(448,462,.5),(318,664,.5),(368,716,.42),(392,176,.95),(498,168,.8),(484,112,.55),(204,196,.6),(690,356,.5)]
# hongos grandes que dan luz: x, y, alto
HONGOS = [(628,300,1.9),(640,292,1.1),(698,304,2.3),(706,316,1.2),(690,362,1.5),(700,352,.8),(634,362,1.7),(626,350,.9),(662,372,1.2),(672,288,1.0),(612,326,1.3),(716,334,.9),
 (712,398,.9),(728,440,.7),(606,268,.8),(590,236,.55),(652,316,.45),(676,340,.5)]
DERRUMBE = (404,664)                      # las rocas que cierran el atajo, junto a la galería del goteo
# suelo libre para pelear: x, y, radio en metros
CLAROS = [(606,572,6.8),(445,142,5.),(664,332,4.6),(170,216,4.8)]
# claridad de fondo de cada zona (nunca hay negro: el ojo se acostumbra a la oscuridad): entrada, goteo, puente, columnas, hongos, colores, hondo, pozo, ventana
AMBIENTE = [(.13,.15,.16),(.11,.14,.16),(.11,.14,.17),(.14,.14,.14),(.10,.13,.17),(.17,.135,.11),(.105,.115,.16),(.11,.15,.17),(.13,.15,.17)]
