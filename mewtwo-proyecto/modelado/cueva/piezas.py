# Lo que forma.py hace después de tallar la roca (se ejecuta dentro de ella): malla, adornos, luz calculada, qué se ve desde cada sitio y el archivo final.
# Un punto lleva: sitio, hacia dónde mira, color, brillo propio, capa de textura (3 roca, 5 musgo, 2 tierra) y la luz que recibe.
CX = lambda x: lim((np.asarray(x) - X0) / P, 0, NX - 1.01); CZ = lambda z: lim((np.asarray(z) - Z0) / P, 0, NZ - 1.01)
def lee2(a, x, z):
    u, v = CX(x), CZ(z); i, j = u.astype(int), v.astype(int); f, g = u - i, v - j
    return (a[i, j] * (1 - f) + a[i + 1, j] * f) * (1 - g) + (a[i, j + 1] * (1 - f) + a[i + 1, j + 1] * f) * g
def lee3(a, p): return nd.map_coordinates(a, [(p[:, 0] - X0) / P, (p[:, 1] - Y0) / P, (p[:, 2] - Z0) / P], order=1, mode='nearest')
TROZOS = []   # cada pieza: v, n, color, brillo, capa, f
def pieza(v, n, color, f, brillo=0., capa=3, liso=0.):
    v = np.asarray(v, np.float32); k = len(v); color = np.broadcast_to(np.asarray(color, np.float32), (k, 3)); TROZOS.append((v, np.asarray(n, np.float32), color.copy(), np.broadcast_to(np.asarray(brillo, np.float32), (k,)).copy(), np.full(k, capa, np.uint8), np.asarray(f, np.int64)))

# ================= colores por zona =================
#        entrada           goteo             puente            columnas          hongos            colores           hondo             pozo              ventana
PIEDRA = np.array([(.40,.37,.31),(.45,.44,.38),(.50,.50,.45),(.53,.49,.41),(.33,.30,.33),(.52,.33,.22),(.25,.27,.33),(.42,.44,.42),(.45,.42,.38)])
VETA =   np.array([(.27,.25,.20),(.31,.32,.29),(.33,.37,.36),(.36,.31,.25),(.22,.19,.24),(.70,.52,.33),(.17,.18,.24),(.30,.34,.33),(.34,.29,.24)])
MUSGO =  np.array([1.,.55,.72,.22,.5,0.,0.,.6,.5])          # cuánta humedad verde admite cada zona
def tinte(v, n, sem=0):
    x, y, z = v.T; Zn = np.stack([lee2(ZON[i], x, z) for i in range(9)], 1); Zn /= Zn.sum(1, keepdims=True); a = Zn @ PIEDRA; b = Zn @ VETA
    yy = y + .035 * x + .02 * z + .45 * ruido2(8., 61, x, z) + .12 * ruido2(2., 62, x, z); onda = .5 + .5 * np.sin(yy * 5.1 + 1.3 * np.sin(yy * 1.7)); fino = .5 + .5 * np.sin(yy * 17. + 2 * np.sin(yy * 3.1))
    k = lim(.62 * rampa(onda, .45, .8) + .25 * (fino - .5) * (.4 + Zn[:, 5]), 0, 1) * (.42 + .58 * Zn[:, 5] + .1 * Zn[:, 3]); c = a * (1 - k[:, None]) + b * k[:, None]
    c *= (1 + .16 * ruido2(1.3, 63, x + y * .7, z - y * .4) + .12 * ruido2(4.7, 64, x, z + y))[:, None]
    # coladas claras de cal por donde baja el agua
    cal = rampa(ruido2(1.1, 65, x + z * .35, z - x * .35), .35, .8) * rampa(np.abs(n[:, 1]), .75, .3) * (Zn[:, 1] * .8 + Zn[:, 2] * .55 + Zn[:, 3] * .7 + Zn[:, 7] * .5); c += cal[:, None] * (np.array([.62, .60, .53]) - c) * .6
    if True:
        mu = lim((Zn @ MUSGO) * rampa(n[:, 1] + .25 * ruido2(1.6, 66, x, z), .25, .75) * rampa(ruido2(3.6, 67, x + y, z) + .15, -.2, .5)); suya = np.array([.17, .24, .085]) * (.85 + .4 * (ruido2(.9, 68, x, z)[:, None] * .5 + .5)); c = c * (1 - mu[:, None] * .85) + suya * mu[:, None] * .85
    return np.clip(c, .02, 1), mu

# ================= la roca =================
v, f, _, _ = measure.marching_cubes(aire, 0., spacing=(P, P, P)); v = v + [X0, Y0, Z0]
bajo_ = v[:, 1] < lee2(suelo, v[:, 0], v[:, 2]) - .45; f = f[~bajo_[f].all(1)]; borde_ = (np.abs(v[:, 0]) > LADO / 2 - .5) | (np.abs(v[:, 2]) > LADO / 2 - .5) | (v[:, 1] > ys[-1] - .4); f = f[~borde_[f].any(1)]
us, inv = np.unique(f, return_inverse=True); v = v[us].astype(np.float32); f = inv.reshape(f.shape); bruto = len(f)
meta = 30000 if MOVIL else 84000
v, f = fs.simplify(v, f.astype(np.int32), target_count=meta, agg=4.)
def normales(v, q=1.):   # la pendiente del hueco: mira siempre hacia el aire, con más detalle que la malla
    e = .3 * q; g = np.stack([lee3(aire, v + np.array(d) * e) - lee3(aire, v - np.array(d) * e) for d in ((1, 0, 0), (0, 1, 0), (0, 0, 1))], 1); return g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-9)
n = normales(v); a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; cara = np.cross(b - a, c - a); gira = (cara * n[f].mean(1)).sum(1) < 0; f[gira] = f[gira][:, ::-1]
col, mu = tinte(v, n); pieza(v, n, col, f); di('malla', bruto, '→', len(f), 'triángulos')
SOLIDOS = []; ROCA = suelo.copy()

# ================= columnas, estalactitas y estalagmitas =================
def giro(perfil, x, y, z, k, sem, tuerce=.12, incl=(0, 0)):   # perfil: [(radio, alto)] desde y; superficie irregular
    r = np.random.default_rng(sem); fa = r.random(4) * 6.28; V, F = [], []; m_ = len(perfil)
    for i, (ra, h) in enumerate(perfil):
        for j in range(k):
            t = j / k * math.tau; q = ra * (1 + tuerce * (math.sin(2 * t + fa[0] + h * 1.7) + .7 * math.sin(3 * t + fa[1] - h * 2.3) + .5 * math.sin(h * 4 + fa[2]))); V.append((x + q * math.cos(t) + incl[0] * h, y + h, z + q * math.sin(t) + incl[1] * h))
    for i in range(m_ - 1):
        for j in range(k): a_, b_ = i * k + j, i * k + (j + 1) % k; F += [(a_, a_ + k, b_), (b_, a_ + k, b_ + k)]
    return np.array(V), np.array(F)
def suaves(v, f):   # normales de la propia pieza
    n = np.zeros_like(v); c = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); [np.add.at(n, f[:, i], c) for i in range(3)]; return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-9)
def pon(v, f, **k):
    n = suaves(v, f); c, _ = tinte(v, n); k.setdefault('claro', 1.); c = c * k.pop('claro'); pieza(v, n, c, f, **k)
KC = 9 if MOVIL else 16
for i, (px, py, r) in enumerate(COLUMNAS):
    x, z = m(px, py); a, b = lee2(suelo, x, z), lee2(TECHO, x, z); L = float(b - a)
    if L < 1.5: print('columna sin techo', px, py, L); continue
    t = np.linspace(0, 1, 9 if MOVIL else 15); forma_ = r * (.62 + 1.25 * np.exp(-t * L / .7) + 1.5 * np.exp(-(1 - t) * L / 1.0) + .09 * np.sin(t * L * 2.3 + i)); V, F = giro(list(zip(forma_, t * (L + .8) - .3)), x, float(a), z, KC, 100 + i, .07, (rng.uniform(-.02, .02), rng.uniform(-.02, .02))); pon(V, F, claro=1.12)
    SOLIDOS.append(dict(x=x, z=z, r=r * .95, tope=99)); aire[(np.hypot(XX - x, ZZ - z) < r * .7)[:, None, :] & (Y > a - 1) & (Y < b + 1)] = -.5
DENS = np.array([.10, 1.0, .42, .62, .16, .10, .22, .8, .15]); LARGO = np.array([.6, 1., 1.15, 1.05, .6, .55, .95, .8, .6])
pts = rng.uniform([X0, Z0], [-X0, -Z0], (130000, 2)); dentro = (lee2(PARED, pts[:, 0], pts[:, 1]) > .25); pts = pts[dentro]; cuantas = [0, 0]
gr_ = ruido2(3.8, 71, pts[:, 0], pts[:, 1]) + .5 * ruido2(1.7, 72, pts[:, 0], pts[:, 1]); Zp = np.stack([lee2(ZON[i], *pts.T) for i in range(9)], 1); sale = rng.random(len(pts)) < rampa(gr_, .1, .9) * (Zp @ DENS) * .60; pts, Zp = pts[sale], Zp[sale]
claro_ = lambda x, z: any(math.hypot(x - m(a, b)[0], z - m(a, b)[1]) < r for a, b, r in CLAROS)
sol_ = lambda x, z: min([99.] + [math.hypot(x - s['x'], z - s['z']) - s['r'] for s in SOLIDOS if 'x' in s])
hueco_ = [(*m(c['x'], c['y']), c['r'] + .8) for c in CLARABOYAS]
for i, (x, z) in enumerate(pts):
    a, b = float(lee2(suelo, x, z)), float(lee2(TECHO, x, z)); L = b - a; g = rng.random(5); e = float(Zp[i] @ LARGO)
    if L < 1.6 or any(math.hypot(x - u, z - w) < r for u, w, r in hueco_): continue
    largo = min((.18 + 1.9 * g[0] ** 2.6) * e, L * .42); r = .035 + .085 * largo * (.7 + .6 * g[1]); incl = ((g[2] - .5) * .05, (g[3] - .5) * .05); menuda = largo < .5
    if MOVIL and menuda and g[4] < .5: continue
    k = (4 if menuda else 5) if MOVIL else (5 if menuda else 8); t = np.linspace(0, 1, 3 if menuda else 4 if MOVIL else 7)
    V, F = giro([(max(.006, r * ((1 - q) ** .85 + .9 * math.exp(-q * largo / .13))), -q * largo + .22) for q in t], x, b, z, k, 1000 + i, .09, incl); pon(V, F[:, ::-1], claro=1.1); cuantas[0] += 1
    cam = float(lee2(CAMINO, x, z)); seca = a > max([-9] + [q for q in AGUA if abs(a - q) < 2.1]) + .05
    if g[4] < .8 and cam > 1.6 and seca and not claro_(x, z) and largo > .3 and sol_(x, z) > .4 and not any(math.hypot(x - m(*q)[0], z - m(*q)[1]) < 2.4 for B in PUENTES for q in (B['a'], B['b'])):
        h = min(largo * (.4 + .5 * g[1]), 1.5); R = r * 1.45 + .03; t = np.linspace(0, 1, 3 if menuda else 4 if MOVIL else 6); V, F = giro([(max(.012, R * ((1 - q) ** .7 + .8 * math.exp(-q * h / .12))), q * h - .15) for q in t], x, a, z, k, 3000 + i, .1); pon(V, F, claro=1.1); cuantas[1] += 1
        if R > .11: SOLIDOS.append(dict(x=float(x), z=float(z), r=R * 1.05, tope=a + h))
di('estalactitas y estalagmitas', cuantas)

# ================= rocas caídas al pie de las paredes =================
def bola(k):
    t = (1 + 5 ** .5) / 2; V = np.array([(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t), (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)], float); F = np.array([(0,11,5),(0,5,1),(0,1,7),(0,7,10),(0,10,11),(1,5,9),(5,11,4),(11,10,2),(10,7,6),(7,1,8),(3,9,4),(3,4,2),(3,2,6),(3,6,8),(3,8,9),(4,9,5),(2,4,11),(6,2,10),(8,6,7),(9,8,1)])
    for _ in range(k):
        n_ = len(V); L = np.concatenate([V[F[:, 0]] + V[F[:, 1]], V[F[:, 1]] + V[F[:, 2]], V[F[:, 2]] + V[F[:, 0]]]); u, i = np.unique(np.round(L, 6), axis=0, return_inverse=True); i = i.reshape(3, -1) + n_; V = np.vstack([V, u]); V /= np.linalg.norm(V, axis=1, keepdims=True); a_, b_, c_ = F.T; F = np.concatenate([np.stack(q, 1) for q in ((a_, i[0], i[2]), (b_, i[1], i[0]), (c_, i[2], i[1]), (i[0], i[1], i[2]))])
    return V / np.linalg.norm(V, axis=1, keepdims=True), F
BOLAS = [bola(0), bola(1), bola(2)]
def pedrusco(x, y, z, t, sem, k):
    r = np.random.default_rng(sem); V, F = BOLAS[k]; V = V.copy(); e = np.array([1.15, .72, .95]) * r.uniform(.8, 1.2, 3)
    for _ in range(7): d = r.normal(size=3); d /= np.linalg.norm(d); q = V @ d; c = r.uniform(.55, .85); V = V - np.maximum(q - c, 0)[:, None] * d   # caras planas, como la piedra partida
    a_ = r.uniform(0, 6.28); V = V * e * t; V = np.stack([V[:, 0] * math.cos(a_) - V[:, 2] * math.sin(a_), V[:, 1], V[:, 0] * math.sin(a_) + V[:, 2] * math.cos(a_)], 1); return V + [x, y, z], F
pts = rng.uniform([X0, Z0], [-X0, -Z0], (70000, 2)); pa = lee2(PARED, *pts.T); gr_ = ruido2(4.4, 81, *pts.T); ok = (pa > .1) & (rng.random(len(pts)) < rampa(gr_, .1, .8) * np.exp(-np.maximum(pa - .3, 0) / .8) * .8); pts = pts[ok]; nr = 0
for i, (x, z) in enumerate(pts):
    t = .10 + .75 * rng.random() ** 3.2; a = float(lee2(suelo, x, z)); q = rng.random()
    if lee2(CAMINO, x, z) < 1.5 + t or claro_(x, z) or sol_(x, z) < t or lee2(TECHO, x, z) - a < t * 2 or math.hypot(x - m(MURAL['x'], MURAL['y'])[0], z - m(MURAL['x'], MURAL['y'])[1]) < 6: continue
    if MOVIL and t < .16: continue
    V, F = pedrusco(x, a + t * .22, z, t, 5000 + i, 0 if t < .2 else 1 if MOVIL or t < .5 else 2); pon(V, F); nr += 1
    if t > .24: SOLIDOS.append(dict(x=float(x), z=float(z), r=t * .92, alto=a + t * .80, tope=a + t * .80))
di('rocas', nr)

# ================= raíces que asoman por el techo cerca de la entrada, y en el jardín =================
def tubo(c, r0, r1, k):
    c = np.array(c); V, F = [], []
    for i, p in enumerate(c):
        d = c[min(i + 1, len(c) - 1)] - c[max(i - 1, 0)]; d /= np.linalg.norm(d) + 1e-9; u = np.cross(d, [.3, .1, 1.]); u /= np.linalg.norm(u); w = np.cross(d, u); r = r0 + (r1 - r0) * i / (len(c) - 1)
        for j in range(k): t = j / k * math.tau; V.append(p + r * (math.cos(t) * u + math.sin(t) * w))
    for i in range(len(c) - 1):
        for j in range(k): a_, b_ = i * k + j, i * k + (j + 1) % k; F += [(a_, a_ + k, b_), (b_, a_ + k, b_ + k)]
    return np.array(V), np.array(F)
nr = 0
pts = rng.uniform([X0, Z0], [-X0, -Z0], (90000, 2)); pts = pts[(lee2(PARED, *pts.T) > .1) & (rng.random(len(pts)) < .5 * (lee2(ZON[0], *pts.T) + .30 * lee2(ZON[4], *pts.T) + .7 * lee2(ZON[8], *pts.T)))]
for x, z in pts:
    if rng.random() > .9 * rampa(float(ruido2(2.6, 91, np.array([x]), np.array([z]))[0]), -.1, .5): continue
    y = float(lee2(TECHO, x, z)) + .15; L = y - float(lee2(suelo, x, z)); largo = min(rng.uniform(.4, 2.6), L * .55); r = rng.uniform(.012, .05) * (.6 + largo * .3); c = [np.array([x, y, z])]; d = np.array([rng.normal() * .35, -1, rng.normal() * .35])
    pasos = 5 if MOVIL else 9
    for _ in range(pasos): d = d + rng.normal(size=3) * [.28, .05, .28]; d[1] = min(d[1], -.55); c.append(c[-1] + d / np.linalg.norm(d) * largo / pasos)
    V, F = tubo(c, r, r * .25, 3 if MOVIL else 5); n = suaves(V, F); n = np.where(((V - np.repeat(c, 3 if MOVIL else 5, 0)) * n).sum(1, keepdims=True) < 0, -n, n); pieza(V, n, np.array([.30, .21, .13]) * rng.uniform(.7, 1.2), F, capa=2); nr += 1
di('raíces', nr)

# ================= hongos =================
LUCES = []; HONGO = (.10, .62, .80); setas_ = []
def hongo(x, z, h, sem, brilla=1., y=None, incl=None):
    r = np.random.default_rng(sem); a = float(lee2(suelo, x, z)) if y is None else y; R = h * r.uniform(.36, .52); s = R * .24; k = (7 if h < .5 else 10) if MOVIL else (9 if h < .5 else 20); incl = incl or tuple(r.normal(size=2) * .10)
    pie = [(s * 1.5, -.12), (s * 1.05, h * .12), (s * .8, h * .45), (s * .9, h * .8), (s * 1.1, h * .9)]; V, F = giro(pie, x, a, z, k, sem, .05, incl); n = suaves(V, F); alto_ = (V[:, 1] - a) / h; pieza(V, n, np.array([.62, .60, .52]) * (.75 + .3 * alto_[:, None]), F, brillo=.05 + .28 * brilla * lim(alto_) ** 3, capa=0)
    som = [(R * .02, h * 1.10), (R * .35, h * 1.075), (R * .68, h * .985), (R * .92, h * .85), (R, h * .74), (R * .95, h * .715)]; V, F = giro(som, x, a, z, k, sem + 1, .035, incl); n = suaves(V, F); b_ = lim((h * 1.1 - (V[:, 1] - a)) / (h * .38)); c = np.array([.20, .27, .36]) * (1 - b_[:, None]) + np.array([.24, .50, .55]) * b_[:, None]
    mota = (np.sin(V[:, 0] * 31 / h ** .5 + sem) * np.sin(V[:, 2] * 29 / h ** .5 - sem) > .55); c = np.where(mota[:, None], [.72, .78, .70], c); pieza(V, n, c, F, brillo=(.08 + .55 * b_ ** 2.2) * brilla, capa=0)
    lam = [(R * .95, h * .715), (R * .55, h * .78), (s * 1.1, h * .88)]; V, F = giro(lam, x, a, z, k, sem + 1, .035, incl); pieza(V, suaves(V, F), (.42, .80, .82), F, brillo=1. * brilla, capa=0)
    if brilla > .5 and h > .34: LUCES.append((x + incl[0] * h * .8, a + h * .72, z + incl[1] * h * .8, min(1.6, h * .72))); setas_.append((x, z))
for i, (px, py, h) in enumerate(HONGOS):
    x, z = m(px, py)
    if lee2(PARED, x, z) < .25: print('hongo en la pared', px, py)
    hongo(x, z, h, 7000 + i * 3)
    if h > .8: SOLIDOS.append(dict(x=x, z=z, r=h * .13 + .04, tope=float(lee2(suelo, x, z)) + h * 1.05))
    for j in range(int(3 + 5 * h) // (2 if MOVIL else 1)):   # los pequeños, al pie de los grandes
        a_, d = rng.uniform(0, 6.28), h * rng.uniform(.3, .8) + .15; u, w = x + d * math.cos(a_), z + d * math.sin(a_)
        if lee2(PARED, u, w) > .05: hongo(u, w, rng.uniform(.07, .26), 8000 + i * 50 + j * 2, .8)
di('hongos', len(LUCES))
exec(open(os.path.join(AQUI, 'luz.py'), encoding='utf8').read())
