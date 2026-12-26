# La luz de la cueva, calculada de verdad: cada punto mira a su alrededor y recibe la luz de las claraboyas, de la salida y de los hongos, y la que rebota en
# las paredes (dos rebotes). Después, qué trozos se ven desde cada sitio, y el archivo. Se ejecuta dentro de forma.py, detrás de piezas.py.
from plano import AMBIENTE
macizo = np.minimum(aire, Y - suelo[:, None, :] + .02).astype(np.float32)
V_ = np.concatenate([t[0] for t in TROZOS]); N_ = np.concatenate([t[1] for t in TROZOS]); C_ = np.concatenate([t[2] for t in TROZOS]); B_ = np.concatenate([t[3] for t in TROZOS]); K_ = np.concatenate([t[4] for t in TROZOS])
o = np.cumsum([0] + [len(t[0]) for t in TROZOS]); F_ = np.concatenate([t[5] + a for t, a in zip(TROZOS, o)]); di('en total', len(V_), 'puntos', len(F_), 'triángulos')
# el suelo: una rejilla de Q×Q
Q = 256; e = LADO / Q; qx, qz = np.meshgrid(X0 + (np.arange(Q) + .5) * e, Z0 + (np.arange(Q) + .5) * e, indexing='ij'); qy = lee2(suelo, qx, qz); vale = lee2(PARED, qx, qz) > -.6
G_ = np.stack([qx[vale], qy[vale] + .3, qz[vale]], 1); PTS = np.concatenate([V_ + N_ * .22, G_]).astype(np.float32); NOR = np.concatenate([N_, np.broadcast_to([0, 1., 0], G_.shape)]).astype(np.float32); ALB = np.concatenate([C_, np.full(G_.shape, .36)]).astype(np.float32)
E1 = np.zeros((len(PTS), 3), np.float32)
celda = lambda p: ((p[:, 0] - X0) / P + .5).astype(np.int32) * (NY * NZ) + ((p[:, 1] - Y0) / P + .5).astype(np.int32) * NZ + ((p[:, 2] - Z0) / P + .5).astype(np.int32)
plano_ = macizo.ravel(); lim_ = np.array([LADO / 2 - .4, 0, LADO / 2 - .4])
def libreEntre(a, b, n):   # ¿se ven? (n pasos)
    r = np.ones(len(a), bool)
    for t in np.linspace(.04, .96, n):
        i = np.flatnonzero(r)
        if not len(i): break
        r[i] = plano_[celda(a[i] + (b[i] - a[i]) * t)] > -.08
    return r
def foco(p, color, fuerza, tam, alcance, hacia=None):
    p = np.array(p, np.float32); d = p - PTS; l2 = (d * d).sum(1); i = np.flatnonzero(l2 < alcance ** 2); d = d[i]; l = np.sqrt(l2[i]); c = (d * NOR[i]).sum(1) / l; k = lim(c * .85 + .15) * fuerza / (l2[i] + tam ** 2) * (1 - (l / alcance) ** 4)
    if hacia is not None: k = k * lim(-(d @ np.array(hacia, np.float32)) / l * 1.2 + .1)
    j = np.flatnonzero(k > .002); i, k, l = i[j], k[j], l[j]; vis = np.zeros(len(i), np.float32)
    for _ in range(3): q = p + rng.normal(size=3).astype(np.float32) * tam * .4; vis += libreEntre(PTS[i], np.broadcast_to(q, (len(i), 3)), 34) / 3
    E1[i] += (k * vis)[:, None] * np.array(color, np.float32)
LUNA = np.array([.66, .86, 1.12]); RAYOS = []
for c in CLARABOYAS:
    cx, cz = m(c['x'], c['y']); f = next(q for q in SALAS if q[0] == c['sala']); techo = f[5] + f[6] - 1.6; d = np.array([c['cae'][0], -1., c['cae'][1]]); d /= np.linalg.norm(d); h = techo - PTS[:, 1]   # dentro del haz
    ax, az = cx + c['cae'][0] * h, cz + c['cae'][1] * h; r = np.hypot(PTS[:, 0] - ax, PTS[:, 2] - az) / c['r']; i = np.flatnonzero((r < 1.35) & (h > -1) & (h < f[6] + 4)); w = (1 - rampa(r[i], .65, 1.3)) * lim(-(NOR[i] @ d) * .9 + .1)
    vis = libreEntre(PTS[i], np.stack([np.full(len(i), cx), np.full(len(i), techo - .2), np.full(len(i), cz)], 1).astype(np.float32), 30); E1[i] += (w * vis * 3.4)[:, None] * LUNA.astype(np.float32)
    y = techo; 
    while y > Y0 + .5 and macizo[int((cx + c['cae'][0] * (techo - y) - X0) / P), int((y - Y0) / P), int((cz + c['cae'][1] * (techo - y) - Z0) / P)] > 0: y -= .15
    px, pz = cx + c['cae'][0] * (techo - y), cz + c['cae'][1] * (techo - y); RAYOS.append([cx, techo + .8, cz, px, y, pz, c['r'], c['f']])
    foco((px, y + .5, pz), LUNA * [.95, 1., .95], 13 * c['r'] * c['f'] ** .5, .9, 24 if c['r'] > 2 else 13); foco((cx, techo - .4, cz), LUNA, 7 * c['r'], c['r'], 22 if c['r'] > 2 else 12, d)
x, z = m(*SALIDA); foco((x, 15.3, z + 1.4), (.92, 1.02, 1.1), 26, 1.4, 34)
for x, y, z, q in LUCES: foco((x, y - .1, z), (.34, .86, .92), 1.05 * q ** 1.3 + .2, .5, 5 + 7 * q)
di('luz directa', E1.max(0).round(2))
# rebotes: rayos al azar por la mitad que ve cada punto; donde dan, se lee la luz que devuelve esa pared
AMB = np.array(AMBIENTE); Zq = np.stack([lee2(ZON[i], PTS[:, 0], PTS[:, 2]) for i in range(9)], 1); amb = Zq @ AMB / Zq.sum(1, keepdims=True)
RAY = 28 if MOVIL else 44; g_ = 2; GX, GY, GZ = NX // g_ + 1, NY // g_ + 1, NZ // g_ + 1
def radiancia(E):
    i = ((PTS - [X0, Y0, Z0]) / (P * g_) + .5).astype(int); k = i[:, 0] * GY * GZ + i[:, 1] * GZ + i[:, 2]; s = np.zeros((GX * GY * GZ, 3), np.float32); w = np.zeros(GX * GY * GZ, np.float32); np.add.at(w, k, 1)
    for q in range(3): np.add.at(s[:, q], k, E[:, q] * ALB[:, q])
    s = s.reshape(GX, GY, GZ, 3); w = w.reshape(GX, GY, GZ); s = np.stack([nd.uniform_filter(s[..., q], 3) for q in range(3)], -1); w = nd.uniform_filter(w, 3); return (s / np.maximum(w, 1e-6)[..., None]).reshape(-1, 3)
dirs = rng.normal(size=(RAY, 3)); dirs /= np.linalg.norm(dirs, axis=1, keepdims=True); PASOS = np.concatenate([np.arange(.35, 4, .42), np.arange(4.4, 16, .85)])
golpes = np.full((RAY, len(PTS)), -1, np.int32); cielo_ = np.zeros((RAY, len(PTS)), bool); cerca_ = np.zeros(len(PTS), np.float32)
for r in range(RAY):
    d = NOR + dirs[r].astype(np.float32) * .98; d /= np.linalg.norm(d, axis=1, keepdims=True); vivo = np.arange(len(PTS))
    for s in PASOS:
        p = PTS[vivo] + d[vivo] * s; fuera = p[:, 1] > ys[-1] - .6; cielo_[r, vivo[fuera]] = True; dentro = (np.abs(p[:, 0]) < LADO / 2 - .5) & (np.abs(p[:, 2]) < LADO / 2 - .5) & (p[:, 1] > Y0 + .3) & ~fuera; vivo, p = vivo[dentro], p[dentro]
        da = plano_[celda(p)] < 0; j = vivo[da]; q = ((p[da] - [X0, Y0, Z0]) / (P * g_) + .5).astype(int); golpes[r, j] = q[:, 0] * GY * GZ + q[:, 1] * GZ + q[:, 2]; cerca_[j] += math.exp(-s / 1.1) / RAY; vivo = vivo[~da]
        if not len(vivo): break
di('rayos')
ET = E1 + amb.astype(np.float32) * .5
for _ in range(3):
    R = radiancia(ET); s = np.zeros_like(E1)
    for r in range(RAY): k = golpes[r]; s += np.where(k[:, None] >= 0, R[np.maximum(k, 0)], 0) + cielo_[r][:, None] * (LUNA * 1.6).astype(np.float32)
    ET = E1 + s / RAY * 1.15 + amb.astype(np.float32) * (1 - lim(cerca_ * 1.5, 0, .82))[:, None]
di('rebotes', np.percentile(ET, [5, 50, 95, 99.5]).round(3))
# Al archivo va ya con contraste: lejos de las claraboyas y de los hongos, casi a oscuras (ahí manda la luz de los ojos del personaje, luz.js); los claros no se queman
l_ = ET @ [.3, .5, .2]; ET = ET * ((.85 * (1 - np.exp(-.65 * l_ ** 1.15)) + .008) / np.maximum(l_, 1e-4))[:, None].astype(np.float32); l_ = ET @ [.3, .5, .2]; ET = ET * (.13 + .87 * rampa(l_, .10, .60))[:, None].astype(np.float32); seta = np.flatnonzero(B_ > .02); ET[seta] *= (.12 / np.maximum(.12, ET[seta].max(1)))[:, None]   # el hongo no se alumbra a sí mismo
di('en el archivo', np.percentile(ET, [5, 50, 95, 99.5]).round(3))
LUZ = ET[:len(V_)]; carta = np.zeros((Q, Q, 3), np.float32); carta[vale] = ET[len(V_):]; ij = nd.distance_transform_edt(~vale, return_distances=False, return_indices=True); carta = carta[ij[0], ij[1]]; carta = np.stack([nd.gaussian_filter(carta[..., i], .8) for i in range(3)], -1)

# ================= trozos de 15 m y qué se ve desde cada casilla de 5 m =================
T_ = 10; lado = LADO / T_; ce = V_[F_].mean(1); tk = lim(((ce[:, 0] - X0) / lado).astype(int), 0, T_ - 1) + lim(((ce[:, 2] - Z0) / lado).astype(int), 0, T_ - 1) * T_
R_ = 30; lr = LADO / R_; ve = np.zeros((R_ * R_, T_ * T_), bool); dian = {}
sf = np.stack([qx, qy + .25, qz], -1)
for t in range(T_ * T_):
    q = np.unique(F_[tk == t]); p = V_[q] + N_[q] * .35 if len(q) else np.zeros((0, 3)); i, j = t % T_, t // T_; w = slice(int(i * Q / T_), int((i + 1) * Q / T_)), slice(int(j * Q / T_), int((j + 1) * Q / T_)); h = sf[w][vale[w]]
    p = np.concatenate([p, h]); 
    if len(p): dian[t] = p[rng.choice(len(p), min(len(p), 90), replace=False)].astype(np.float32)
for c in range(R_ * R_):
    x0, z0 = X0 + (c % R_) * lr, Z0 + (c // R_) * lr; o_ = rng.uniform([x0 - .5, z0 - .5], [x0 + lr + .5, z0 + lr + .5], (60, 2)); o_ = np.clip(o_, X0 + 1, -X0 - 1); o_ = o_[lee2(PARED, *o_.T) > .15][:9]
    if not len(o_): continue
    a, b = lee2(suelo, *o_.T), lee2(TECHO, *o_.T); ojo = np.stack([o_[:, 0], a + np.minimum((b - a) * np.linspace(.12, .8, len(o_)), 9), o_[:, 1]], 1).astype(np.float32); cen = o_.mean(0)
    for t, p in dian.items():
        q = np.hypot(X0 + (t % T_ + .5) * lado - cen[0], Z0 + (t // T_ + .5) * lado - cen[1])
        if q < 16: ve[c, t] = True; continue
        if q > 75: continue
        A = np.repeat(ojo, len(p), 0); ve[c, t] = libreEntre(A, np.tile(p, (len(ojo), 1)), 70).any()
di('visibilidad: de media', ve[ve.any(1)].sum(1).mean().round(1), 'trozos de', len(dian))

# ================= el archivo =================
SOL_P = []   # puentes: tramos por los que se camina, con la altura de verdad de la roca
for B in PUENTES:
    ax, az, bx, bz, L = puente(B); k = max(4, int(L / 1.15)); al = []
    for i in range(k + 1):
        t = -.02 + 1.04 * i / k; x, z = ax + (bx - ax) * t, az + (bz - az) * t; y0 = float(altoPuente(B, np.array(lim(t)))); s = [lee3(aire, np.array([[x + ox, y, z + oz]]))[0] for ox, oz in ((0, 0),) for y in np.arange(y0 + 1.2, y0 - 1.2, -.04)]; w = next((y0 + 1.2 - .04 * j for j, q in enumerate(s) if q < 0), y0); al.append((x, z, max(float(w), float(lee2(suelo, x, z)) - .1)))
    for i in range(k): p, q = al[i], al[i + 1]; g = B['grueso'] * (1 + 1.6 * abs(2 * (i + .5) / k - 1) ** 2.2); SOL_P.append(dict(a=[p[0], p[1]], b=[q[0], q[1]], r=B['ancho'] + .02, altoA=p[2], altoB=q[2], bajo=min(p[2], q[2]) - g, tope=max(p[2], q[2])))
v201 = np.linspace(X0, -X0, N + 1); g201 = np.meshgrid(v201, v201, indexing='ij'); de = lambda a: lee2(a, *g201).T   # filas en z, como en el juego
fino = 2 * N; vf = X0 + (np.arange(fino) + .5) * LADO / fino; gf = np.meshgrid(vf, vf, indexing='ij'); pf = lee2(PARED, *gf).T
vx = np.stack([gf[0].T.ravel()[::4], np.zeros(fino * fino // 4), gf[1].T.ravel()[::4]], 1)
col, mu = tinte(np.stack([g201[0].T.ravel(), de(suelo).ravel(), g201[1].T.ravel()], 1), np.broadcast_to([0, 1., 0], ((N + 1) ** 2, 3))); hu = np.stack([de(ZON[i]).ravel() for i in range(9)], 1)
BUF = []; CAB = dict(version=1, rejilla=N + 1, fino=fino, carta=Q, trozos=[], partes=T_, casillas=R_)
def mete(n, a): a = np.ascontiguousarray(a); r = (-len(b''.join(BUF)) if False else 0); q = sum(map(len, BUF)); BUF.append(a.tobytes()); BUF.append(b'\0' * (-a.nbytes % 4)); CAB[n] = [q, a.nbytes] if n else None; return q
u16 = lambda a, lo, hi: np.round(lim((a - lo) / (hi - lo)) * 65535).astype(np.uint16); u8 = lambda a, k=255.: np.round(lim(a * k / 255.) * 255).astype(np.uint8)
CAB['alto'] = [Y0, 32.]; mete('suelo', u16(de(suelo), Y0, 32.)); mete('techo', u16(de(TECHO), Y0, 32.)); mete('pared', u8((pf + 2) / 14)); mete('luz', u8(np.sqrt(carta.transpose(1, 0, 2) / 4)))
mete('color', u8(np.sqrt(np.clip(col, 0, 1)).reshape(N + 1, N + 1, 3))); mete('zona', u8(np.stack([mu, hu[:, 0] + .5 * hu[:, 4], hu.argmax(1) / 255.], 1).reshape(N + 1, N + 1, 3))); mete('ve', np.packbits(ve, axis=1, bitorder='little'))
# mural: el trozo de pared, con sus coordenadas de dibujo
def guarda(sel, extra=None):
    q, inv = np.unique(F_[sel], return_inverse=True); assert len(q) < 65536; p = V_[q]; lo, hi = p.min(0) - .01, p.max(0) + .01; d = dict(n=len(q), t=int(len(F_[sel])), lo=lo.round(3).tolist(), hi=hi.round(3).tolist())
    # orden de los puntos según salen en los triángulos: comprime mejor
    f = inv.reshape(-1); _, pri = np.unique(f, return_index=True); ord_ = np.argsort(pri); nuevo = np.empty(len(q), int); nuevo[ord_] = np.arange(len(q)); f = nuevo[f].astype(np.uint16); q = q[ord_]; p = V_[q]
    d['p'] = mete('', np.stack([u16(p[:, i], lo[i], hi[i]) for i in range(3)] + [np.zeros(len(q), np.uint16)], 1)); d['nk'] = mete('', np.concatenate([np.round(N_[q] * 127).astype(np.int8).view(np.uint8), K_[q][:, None]], 1)); d['c'] = mete('', np.concatenate([u8(np.sqrt(C_[q])), u8(B_[q])[:, None]], 1)); d['l'] = mete('', np.concatenate([u8(np.sqrt(LUZ[q] / 4)), np.full((len(q), 1), 255, np.uint8)], 1)); d['i'] = mete('', f)
    return d
orden_ = np.lexsort((ce[:, 1], ce[:, 2] // 3, ce[:, 0] // 3)); 
for t in range(T_ * T_):
    s = orden_[tk[orden_] == t]
    if len(s): CAB['trozos'].append(dict(k=t, **guarda(s)))
mx, mz = m(MURAL['x'], MURAL['y']); p = V_[F_]; e_ = np.abs(p[:, :, 0] - mx).max(1) < MURAL['ancho'] / 2 + .9; s = np.flatnonzero(e_ & (np.abs(p[:, :, 2] - mz).max(1) < 2.6) & (p[:, :, 1].min(1) > MURAL['base'] - .9) & (p[:, :, 1].max(1) < MURAL['base'] + MURAL['alto'] + 1) & (N_[F_][:, :, 2].mean(1) > .45) & (F_.max(1) < len(TROZOS[0][0]))); CAB['mural'] = dict(x=mx, z=mz, y=MURAL['base'], ancho=MURAL['ancho'], alto=MURAL['alto'], **guarda(s)); CAB.pop('', None)
r3 = lambda q: {k: ([round(float(w), 3) for w in v] if isinstance(v, (list, tuple)) else round(float(v), 3)) for k, v in q.items()}
CAB['solidos'] = [r3(q) for q in SOLIDOS]; CAB['puentes'] = [r3(q) for q in SOL_P]; CAB['luces'] = [[round(float(w), 2) for w in q] for q in LUCES]; CAB['rayos'] = [[round(float(w), 2) for w in q] for q in RAYOS]
CAB['salas'] = [[n, *[round(q, 2) for q in m(x, y)], round(rx * E, 2), round(ry * E, 2), f, h, z] for n, x, y, rx, ry, f, h, z in SALAS]; CAB['vias'] = {n: [[round(float(q[0]), 2), round(float(q[1]), 2)] for q in c[::3]] + [[round(float(c[-1][0]), 2), round(float(c[-1][1]), 2)]] for n, c in LINEAS.items()}
CAB['cuencas'] = [[AGUA[0], *m(a, b), c * E, d * E] for a, b, c, d, _ in LAGO] + [[AGUA[1], *m(*POZA[:2]), POZA[2] * E, POZA[3] * E], [AGUA[2], *m(*POZO[:2]), POZO[2] * E, POZO[3] * E]]; CAB['arroyo'] = [[*m(a, b), w] for a, b, w in ARROYO]
CAB['sitios'] = dict(inicio=m(*INICIO), salida=m(*SALIDA), derrumbe=m(*DERRUMBE), cascada=[*m(CASCADA['x'], CASCADA['y']), CASCADA['ancho']], agua=AGUA)
j = json.dumps(CAB, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); datos = b'CUEV' + np.array([len(j)], np.uint32).tobytes() + j + b''.join(BUF); sale = os.path.join(SALE, f'cueva-{QUE}.bin'); open(sale, 'wb').write(datos)
di(sale, f'{len(datos)/1e6:.2f} MB, comprimido {len(gzip.compress(datos, 9))/1e6:.2f} MB, {len(CAB["trozos"])} trozos, {len(F_)} triángulos, {len(SOLIDOS)} sólidos')
np.savez_compressed(os.path.join(os.environ.get('TMP_CUEVA', '/tmp'), f'cueva-base-{QUE}.npz'), suelo=suelo, techo=TECHO, pared=PARED, libre=libre)
