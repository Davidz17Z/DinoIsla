"""Convierte plano.py en la cueva del juego: roca, estalactitas, columnas, raíces y hongos, con la luz ya calculada en cada punto.
Uso: python3 forma.py [pc|movil] [carpeta]   → aventura/recursos/cueva-pc.bin y cueva-movil.bin (y vista-*.npz para mirarla con mira.py)
Hace falta: numpy, scipy, scikit-image y fast-simplification. Tarda un par de minutos."""
import sys, os, json, gzip, math, time
import numpy as np
from scipy import ndimage as nd
from skimage import measure
import fast_simplification as fs
from plano import *
QUE = sys.argv[1] if len(sys.argv) > 1 else 'pc'; MOVIL = QUE == 'movil'
AQUI = os.path.dirname(os.path.abspath(__file__)); SALE = sys.argv[2] if len(sys.argv) > 2 else os.path.join(AQUI, '../../aventura/recursos')
t0 = time.time(); di = lambda *a: print(f'{time.time()-t0:5.0f} s', *a, flush=True)
rng = np.random.default_rng(1207)
lim = lambda x, a=0., b=1.: np.clip(x, a, b)
def rampa(x, a, b): t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t)

# ================= rejilla =================
P = .33; X0 = Z0 = -LADO / 2; Y0 = -1.6; NX = NZ = int(LADO / P) + 1; NY = int((27.5 - Y0) / P)
xs = X0 + np.arange(NX) * P; zs = Z0 + np.arange(NZ) * P; ys = Y0 + np.arange(NY) * P
XX, ZZ = np.meshgrid(xs, zs, indexing='ij')
def ruido3(onda, sem, forma=(NX, NY, NZ), paso=P):
    r = np.random.default_rng(sem); n = [int(math.ceil((q - 1) * paso / onda)) + 4 for q in forma]; a = r.random(n).astype(np.float32) * 2 - 1
    c = [np.arange(q) * paso / onda + 1.3 for q in forma]
    for eje, u in enumerate(c):   # interpolación suave por ejes
        i = np.floor(u).astype(int); f = u - i; f = (f * f * (3 - 2 * f)).astype(np.float32); s = [1, 1, 1]; s[eje] = -1; f = f.reshape(s)
        a = np.take(a, i, eje) * (1 - f) + np.take(a, i + 1, eje) * f
    return a.astype(np.float32)
def ruido2(onda, sem, x=None, z=None):
    x = XX if x is None else x; z = ZZ if z is None else z; r = np.random.default_rng(sem); K = int(LADO / onda) + 8; a = r.random((K, K)) * 2 - 1
    u = lim((x - X0) / onda + 2, 0, K - 2.01); v = lim((z - Z0) / onda + 2, 0, K - 2.01); i = np.floor(u).astype(int); j = np.floor(v).astype(int); f = u - i; g = v - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g)
    return (a[i, j] * (1 - f) + a[i + 1, j] * f) * (1 - g) + (a[i, j + 1] * (1 - f) + a[i + 1, j + 1] * f) * g

# ================= el plano, en metros =================
def curva(p, n=10):   # Catmull-Rom con todos los números de cada punto
    p = np.array(p, float); q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); s = []
    for i in range(1, len(q) - 2):
        for t in np.linspace(0, 1, n, endpoint=False):
            a, b, c, d = q[i - 1:i + 3]; s.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    s.append(p[-1]); return np.array(s)
FORMAS = []   # cada una sabe: s(x,z) distancia a su pared (positiva dentro), suelo, alto, radio, zona
def elipse(x, z, cx, cz, rx, rz):
    u, v = x - cx, z - cz; k = np.sqrt((u / rx) ** 2 + (v / rz) ** 2) + 1e-9; g = np.sqrt((u / rx ** 2) ** 2 + (v / rz ** 2) ** 2) / k + 1e-9; return (1 - k) / np.maximum(g, 1 / max(rx, rz))
for n, px, py, rx, ry, f, h, z in SALAS:
    cx, cz = m(px, py); FORMAS.append(dict(n=n, tipo='sala', c=(cx, cz), r=(rx * E, ry * E), f=f, h=h, zona=(z, z), caja=(cx - rx * E - 3, cx + rx * E + 3, cz - ry * E - 3, cz + ry * E + 3)))
LINEAS = {}
for n, za, zb, p in GALERIAS:
    c = curva([(*m(a, b), f, w, h) for a, b, f, w, h in p]); LINEAS[n] = c
    FORMAS.append(dict(n=n, tipo='via', c=c, zona=(za, zb), caja=(c[:, 0].min() - 6, c[:, 0].max() + 6, c[:, 1].min() - 6, c[:, 1].max() + 6)))
def linea(c, x, z):   # distancia a la línea y sus valores (suelo, ancho, alto, avance) en el punto más cercano
    d2 = np.full(x.shape, 1e9); val = np.zeros((4,) + x.shape)
    for i in range(len(c) - 1):
        a, b = c[i], c[i + 1]; ux, uz = b[0] - a[0], b[1] - a[1]; t = lim(((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz + 1e-9)); q = (x - a[0] - ux * t) ** 2 + (z - a[1] - uz * t) ** 2; k = q < d2; d2 = np.where(k, q, d2)
        for j in range(3): val[j] = np.where(k, a[2 + j] + (b[2 + j] - a[2 + j]) * t, val[j])
        val[3] = np.where(k, (i + t) / (len(c) - 1), val[3])
    return np.sqrt(d2), val
BORDE = 1.15 * ruido2(7.5, 1) + .55 * ruido2(3.1, 2) + .22 * ruido2(1.4, 3)
def evalua(F, x, z, borde):
    if F['tipo'] == 'sala':
        s = elipse(x, z, *F['c'], *F['r']); return s + borde * 1.15, np.full(x.shape, F['f']), np.full(x.shape, F['h']), np.full(x.shape, min(F['r'])), np.zeros(x.shape)
    d, v = linea(F['c'], x, z); return v[1] - d + borde * np.minimum(.62, v[1] * .24), v[0], v[2], v[1], v[3]
di('plano')

# ================= suelo =================
S = np.full((NX, NZ), -99., np.float32); peso = np.zeros((NX, NZ)); suelo = np.zeros((NX, NZ)); ZON = np.zeros((9, NX, NZ))
smax = np.full((NX, NZ), -1e9); EV = []
for F in FORMAS:
    a, b, c, d = F['caja']; i0, i1 = max(0, int((a - X0) / P)), min(NX, int((b - X0) / P) + 2); j0, j1 = max(0, int((c - Z0) / P)), min(NZ, int((d - Z0) / P) + 2)
    sl = (slice(i0, i1), slice(j0, j1)); s, f, h, r, t = evalua(F, XX[sl], ZZ[sl], BORDE[sl]); EV.append((sl, s, f, h, r, t)); S[sl] = np.maximum(S[sl], s)
def mezcla(suave):
    peso = np.zeros((NX, NZ)); v = np.zeros((NX, NZ)); z = np.zeros((9, NX, NZ))
    for F, (sl, s, f, h, r, t) in zip(FORMAS, EV):
        w = np.exp(lim((s - S[sl]) * suave, -60, 0)); alto = F['n'].startswith('atajo')
        peso[sl] += w; v[sl] += w * f; a, b = F['zona']; z[a][sl] += w * (1 - rampa(t, .3, .7)); z[b][sl] += w * rampa(t, .3, .7)
    return v / np.maximum(peso, 1e-9), z / np.maximum(peso, 1e-9)
suelo, _ = mezcla(1.15); duro, _ = mezcla(7.); _, ZON = mezcla(.55)
cx, cz = m(521, 462); q = 1 - rampa(np.hypot(XX - cx, ZZ - cz), 6.5, 9); suelo = suelo * (1 - q) + duro * q    # bajo el puente del atajo, el borde cae a pico
# fuera de las formas, el suelo sigue el más cercano (la pared lo tapa)
fuera = S < -2.5; ij = nd.distance_transform_edt(fuera, return_distances=False, return_indices=True); suelo = suelo[ij[0], ij[1]]; ZON = ZON[:, ij[0], ij[1]]
CAMINO = np.full((NX, NZ), 99.)
for n, c in LINEAS.items():
    d, _ = linea(c, XX, ZZ); CAMINO = np.minimum(CAMINO, d)
relieve = .55 * ruido2(5.2, 11) + .24 * ruido2(2.1, 12); llano = rampa(CAMINO, .6, 2.6)
suelo += relieve * (.35 + .65 * llano) * .62 + .95 * np.exp(-np.maximum(S, 0) / .75) * (.55 + .45 * ruido2(2.7, 13)) * rampa(CAMINO, .7, 1.9)
# escalones de roca: el suelo se aplana en repisas donde sube deprisa
esc = suelo / .62; suelo = suelo * .45 + .55 * .62 * (np.floor(esc) + rampa(esc - np.floor(esc), .55, 1.))
def cuenca(px, py, rx, ry, hondo, nivel, orla=1.5):
    global suelo
    x, z = m(px, py); k = np.hypot((XX - x) / (rx * E), (ZZ - z) / (ry * E)) + .13 * ruido2(3.3, 21); d = (k - 1) * min(rx, ry) * E
    orilla = nivel + .12 + .28 * rampa(d, .2, 2.4); w = 1 - rampa(d, .4, 2.6); suelo = suelo * (1 - w) + np.minimum(suelo, orilla) * w; suelo = np.where(d < .3, np.minimum(suelo, nivel + .1 - (hondo + .1) * rampa(-d, -.3, orla)), suelo)
for q in LAGO: cuenca(*q, AGUA[0])
c = curva([(*m(a, b), w) for a, b, w in ARROYO]); d2 = np.full((NX, NZ), 1e9); an = np.zeros((NX, NZ))
for a, b in zip(c[:-1], c[1:]):
    u = b[:2] - a[:2]; t = lim(((XX - a[0]) * u[0] + (ZZ - a[1]) * u[1]) / (u @ u)); d = np.hypot(XX - a[0] - u[0] * t, ZZ - a[1] - u[1] * t); k = d < d2; d2 = np.where(k, d, d2); an = np.where(k, a[2] + (b[2] - a[2]) * t, an)
dA = d2 - an + .3 * ruido2(2.2, 22); k = dA < .6; suelo = np.where(k, np.minimum(suelo, AGUA[0] + .16 - .72 * rampa(-dA, -.5, .9)), suelo); w = (1 - rampa(dA, .5, 1.8)); suelo = np.where(~k, suelo * (1 - w) + np.maximum(suelo, AGUA[0] + .17) * w, suelo)
cx, cz = m(CASCADA['x'], CASCADA['y']); bajo = rampa(ZZ - cz, -.1, .5) * (1 - rampa(ZZ - cz, 2.2, 3.2)) * (1 - rampa(np.abs(XX - cx), 1.5, 2.3)); suelo = suelo * (1 - bajo) + np.minimum(suelo, AGUA[1] - .7) * bajo
cuenca(*POZA, AGUA[1], 1.1); cuenca(*POZO, AGUA[2], 1.1)
for B in PUENTES[:1]:   # los apoyos del puente de la sala quedan firmes
    for (px, py), y in ((B['a'], B['ya']), (B['b'], B['yb'])):
        x, z = m(px, py); w = 1 - rampa(np.hypot(XX - x, ZZ - z), 1.1, 2.6); suelo = suelo * (1 - w) + (y - .1) * w
suelo = nd.gaussian_filter(suelo, .8 / P * .33)
di('suelo', suelo.min().round(2), suelo.max().round(2))

# ================= roca =================
aire = np.full((NX, NY, NZ), -9., np.float32)
Y = ys[None, :, None]
for F, (sl, s, f, h, r, t) in zip(FORMAS, EV):
    f_ = f[:, None, :]; h_ = h[:, None, :]; s_ = s[:, None, :]; r_ = np.minimum(r, 9.)[:, None, :] * (.62 if F['tipo'] == 'sala' else .8)
    u = lim((Y - f_ - .12 * h_) / (h_ * .88)); d = s_ - r_ * (1 - np.sqrt(1 - u * u * .999)); d = np.where(Y > f_ + h_, np.minimum(d, (f_ + h_ - Y)), d); d = np.where(Y < f_ - 2.8, -2., d)
    aire[sl[0], :, sl[1]] = np.maximum(aire[sl[0], :, sl[1]], d.astype(np.float32))
aire = nd.gaussian_filter(aire, .9)
di('aire')
zon3 = lambda i: ZON[i][:, None, :].astype(np.float32)
aire += ruido3(4.6, 31) * .85 + ruido3(1.9, 32) * .42 + ruido3(.95, 33) * .17
# estratos: repisas horizontales algo inclinadas; muy marcadas en las paredes de colores y las columnas, casi nada en lo más hondo (roca lisa, antigua)
incl = (YY := Y + .10 * XX[:, None, :] * .35 + .05 * ZZ[:, None, :] * .4 + .5 * ruido3(8., 34)); banda = np.abs(((incl / 1.05) % 1) - .5) * 2; fuerza = .10 + .30 * zon3(5) + .16 * zon3(3) + .10 * zon3(2) - .06 * zon3(6)
aire += (rampa(banda, .25, .85) - .5) * fuerza * 1.7
# grietas verticales
gr = np.abs(ruido3(3.4, 35, paso=P)); aire += .55 * np.exp(-(gr / .055) ** 2) * (.4 + .6 * rampa(ruido3(9., 36), -.1, .4))
del gr, banda, incl
# por donde se camina cabe siempre un cuerpo: los pasos estrechos lo son, pero nadie se queda enganchado
tubo = (1.12 + .14 * ruido2(1.7, 37))[:, None, :] - np.hypot(CAMINO[:, None, :], np.maximum(0, np.abs(Y - suelo[:, None, :] - 1.05) - .5)); aire = np.maximum(aire, tubo.astype(np.float32)); del tubo
# claraboyas
for c in CLARABOYAS:
    cx, cz = m(c['x'], c['y']); f = next(q for q in SALAS if q[0] == c['sala']); techo = f[5] + f[6] - 1.6
    ax = cx + c['cae'][0] * (Y - techo) * -1; az = cz + c['cae'][1] * (Y - techo) * -1
    d = c['r'] * (1 + .25 * ruido3(1.6, 41)) - np.hypot(XX[:, None, :] - ax, ZZ[:, None, :] - az); aire = np.where(Y > techo - .5, np.maximum(aire, d.astype(np.float32)), aire)
# puentes de roca
def puente(B):
    ax, az = m(*B['a']); bx, bz = m(*B['b']); return ax, az, bx, bz, math.hypot(bx - ax, bz - az)
def altoPuente(B, t): return B['ya'] + (B['yb'] - B['ya']) * t + B['sube'] * np.sin(np.pi * lim(t)) ** .8
for B in PUENTES:
    ax, az, bx, bz, L = puente(B); ux, uz = (bx - ax) / L, (bz - az) / L; t = (XX - ax) * ux + (ZZ - az) * uz; l = np.abs((XX - ax) * uz - (ZZ - az) * ux) + .22 * ruido2(1.8, 51); u = t / L
    top = altoPuente(B, u)[:, None, :]; gr_ = (B['grueso'] * (1 + 1.6 * np.abs(2 * lim(u) - 1) ** 2.2))[:, None, :]; an = B['ancho'] + .5 * np.abs(2 * lim(u) - 1) ** 3
    roca = np.minimum(np.minimum((an - l)[:, None, :], top - Y), (Y - (top - gr_)) + .25 * ruido3(1.5, 52)); roca = np.minimum(roca, (np.minimum(t + .6, L + .6 - t))[:, None, :]); cerca = ((l < 3) & (t > -1.5) & (t < L + 1.5))[:, None, :]
    aire = np.where(cerca, np.minimum(aire, -roca.astype(np.float32)), aire)
    alto_ = altoPuente(B, u); sube = (l < an + .25) & (t > -1.6) & (t < L + 1.6) & (alto_ > suelo) & (alto_ - suelo < 1.2); suelo = np.where(sube, alto_ - .03, suelo)   # en los apoyos, el suelo llega hasta el puente
# la sala del mural: pared lisa detrás de la pintura
mx, mz = m(MURAL['x'], MURAL['y']); w = (1 - rampa(np.abs(XX - mx), MURAL['ancho'] * .5, MURAL['ancho'] * .5 + 1.6))[:, None, :] * (1 - rampa(np.abs(Y - MURAL['base'] - MURAL['alto'] / 2), MURAL['alto'] / 2, MURAL['alto'] / 2 + 1.2)) * (1 - rampa(np.abs(ZZ - mz), 2.2, 3.4))[:, None, :]
arco = .035 * (XX - mx) ** 2; plana = (ZZ - mz - arco)[:, None, :] + .10 * ruido3(2.4, 53) + .22 * lim((Y - 3) / 4); aire = aire * (1 - w) + lim(plana, -2, 2) * w
for a in (0, -1): aire[a] = -1; aire[:, :, a] = -1
aire = np.where(Y < suelo[:, None, :] - 1.3, -1, aire); aire = aire.astype(np.float32)
# lo que no toca nada (rocas flotando) fuera
roca = aire < 0; et, n = nd.label(roca); mayor = np.bincount(et.ravel())[1:].argmax() + 1; suelta = roca & (et != mayor); aire[suelta] = .3
et, n = nd.label(aire > 0); ok = et[int((m(*INICIO)[0] - X0) / P), int((14.5 - Y0) / P), int((m(*INICIO)[1] - Z0) / P)]; aire[(aire > 0) & (et != ok)] = -.3; del et, roca, suelta
di('roca', n)

# ---- por columnas: techo, y cuánto falta hasta la pared a la altura de alguien pequeño ----
ks = lim(((suelo + .55 - Y0) / P), 0, NY - 1).astype(int); IJ = np.indices((NX, NZ)); libre = np.zeros((NX, NZ), bool); alto = np.zeros((NX, NZ), np.float32)
vivo = np.ones((NX, NZ), bool)
for k in range(NY * 1):
    kk = ks + k; v = kk < NY; a = np.where(v, aire[IJ[0], np.minimum(kk, NY - 1), IJ[1]], -1) > 0; vivo &= a; alto += vivo * P
    if not vivo.any(): break
TECHO = suelo + .55 + alto; TECHO = np.where(alto > 0, TECHO, suelo)
libre = alto > .75
lb, n = nd.label(libre); ii = lambda px, py: (int((m(px, py)[0] - X0) / P), int((m(px, py)[1] - Z0) / P)); libre = lb == lb[ii(*INICIO)]; 
PARED = nd.distance_transform_edt(libre) * P - nd.distance_transform_edt(~libre) * P
di('columnas: suelo libre', round(libre.sum() * P * P), 'm²')
for n, x, y, *_ in SALAS: print('   ', n, 'libre' if libre[ii(x, y)] else 'CERRADA', 'pared', PARED[ii(x, y)].round(1), 'alto', alto[ii(x, y)].round(1))
np.savez_compressed(os.path.join(os.environ.get('TMP_CUEVA', '/tmp'), f'cueva-base-{QUE}.npz'), suelo=suelo, techo=TECHO, pared=PARED, libre=libre, S=S, camino=CAMINO, zon=ZON)
exec(open(os.path.join(AQUI, 'piezas.py'), encoding='utf8').read())
