# Modelo de Gardevoir por piezas (1,6 m), hecho con Blender como módulo de Python (pip install bpy).
# Uso: python gardevoir.py <carpeta de salida> [--imagen]
# Crea gardevoir-pc.glb y gardevoir-movil.glb. Con --imagen, además, gardevoir.png (vistas) y gardevoir.blend para retocarlo a mano.
# En Blender mira hacia -Y. Su derecha (D) es -X. Medidas en metros.
import bpy, sys, math, os
import numpy as np
from math import pi, radians as rad

SALIDA = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '.')
IMAGEN = '--imagen' in sys.argv

def lineal(h):
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in v] + [1]
COLORES = {'Verde': ('#98d692', .55), 'Verde linea': ('#57a562', .7), 'Verde interior': ('#6cbd76', .75), 'Blanco': ('#f3f3f8', .5),
           'Rojo': ('#ea5264', .4), 'Iris': ('#d8203c', .25), 'Negro': ('#1b1420', .3)}
LUZ = {'Blanco': .17, 'Verde': .05, 'Rojo': .05}   # un poco de luz propia: la sala es oscura y el blanco se vería gris
suave = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
def curva(xs, ys, x):   # interpolación suave entre puntos, sin escalones ni rebotes (cúbica monótona)
    x, xs, ys = np.asarray(x, float), np.asarray(xs, float), np.asarray(ys, float)
    i = np.clip(np.searchsorted(xs, x) - 1, 0, len(xs) - 2); h = np.diff(xs); d = np.diff(ys) / h; m = np.zeros(len(xs))
    for k in range(1, len(xs) - 1):
        if d[k - 1] * d[k] > 0: a, b = 2 * h[k] + h[k - 1], h[k] + 2 * h[k - 1]; m[k] = (a + b) / (a / d[k - 1] + b / d[k])
    m[0], m[-1] = d[0], d[-1]; t = np.clip((x - xs[i]) / h[i], 0, 1)
    return (2*t**3 - 3*t**2 + 1) * ys[i] + (t**3 - 2*t**2 + t) * h[i] * m[i] + (3*t**2 - 2*t**3) * ys[i + 1] + (t**3 - t**2) * h[i] * m[i + 1]

def crea(q):
    """q: calidad (1 = PC). Devuelve los objetos de cada pieza."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mats = {}
    for n, (c, r) in COLORES.items():
        m = mats[n] = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
        b.inputs['Base Color'].default_value = lineal(c); b.inputs['Roughness'].default_value = r; m.diffuse_color = lineal(c)
        if n in LUZ: b.inputs['Emission Color'].default_value = [x * LUZ[n] for x in lineal(c)[:3]] + [1]; b.inputs['Emission Strength'].default_value = 1
    N = lambda n, minimo=6: max(minimo, int(round(n * q)))
    partes = {}

    def malla(pieza, verts, caras, mat, idx=None, solido=0, interior=None):
        me = bpy.data.meshes.new(pieza); me.from_pydata([tuple(map(float, v)) for v in verts], [], caras)
        nombres = [mat] if isinstance(mat, str) else mat
        if interior: nombres = nombres + [interior]
        for n in nombres: me.materials.append(mats[n])
        o = bpy.data.objects.new(pieza, me); bpy.context.collection.objects.link(o)
        for i, p in enumerate(me.polygons):
            p.use_smooth = True
            if idx is not None: p.material_index = idx[i]
        bpy.context.view_layer.objects.active = o
        w = o.modifiers.new('une', 'WELD'); w.merge_threshold = 1e-5
        if solido:
            s = o.modifiers.new('grosor', 'SOLIDIFY'); s.thickness = abs(solido); s.offset = -1 if solido > 0 else 1
            s.use_even_offset = False
            if interior: s.material_offset = 1
        for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
        partes.setdefault(pieza, []).append(o); return o

    def rejilla(pieza, P, mat, cierra=False, idx=None, fuera=None, **k):
        """P[fila][columna] → malla de cuadros. fuera: punto interior desde el que las caras deben mirar hacia fuera."""
        P = np.asarray(P); f, c = P.shape[:2]; caras, ids = [], []
        for i in range(f - 1):
            for j in range(c if cierra else c - 1):
                a, b = i * c + j, i * c + (j + 1) % c; caras.append((a, b, b + c, a + c)); ids.append(idx(i, j) if idx else 0)
        V = P.reshape(-1, 3)
        if fuera is not None:
            s = 0
            for a, b, d, e in caras[::7]:
                s += np.dot(np.cross(V[d] - V[a], V[e] - V[b]), V[[a, b, d, e]].mean(0) - np.asarray(fuera))
            if s < 0: caras = [t[::-1] for t in caras]
        return malla(pieza, V, caras, mat, ids if idx else None, **k)

    def tubo(pieza, centros, rx, ry, mat, giro=0, n=14):
        """Tubo a lo largo de unos centros (sobre todo vertical), con radios por anillo."""
        n = N(n, 8); t = np.linspace(0, 2 * pi, n, endpoint=False); cg, sg = math.cos(giro), math.sin(giro); P = []
        for c, a, b in zip(np.asarray(centros), rx, ry):
            x, y = a * np.cos(t), b * np.sin(t); P.append(np.stack([c[0] + x * cg - y * sg, c[1] + x * sg + y * cg, np.full(n, c[2])], 1))
        return rejilla(pieza, P, mat, cierra=True, fuera=np.asarray(centros).mean(0))

    def lente(pieza, borde, centro, a3d, grosor, mat, plano=6, anillos=5):
        """Pieza plana de bordes finos a partir de su contorno 2D. a3d(u, v, w) la coloca."""
        B, c = np.asarray(borde, float), np.asarray(centro, float); r = np.linspace(0, 1, N(anillos, 3) + 1)
        for lado in (1, -1):
            P = []
            for k in r:
                w = lado * grosor / 2 * max(0, 1 - k ** plano) ** .5
                P.append([a3d(*(c + (b - c) * k), w) for b in B])
            P = np.asarray(P); med = np.asarray(a3d(c[0], c[1], 0))
            rejilla(pieza, P, mat, cierra=True, fuera=med - (np.asarray(a3d(c[0], c[1], 1)) - med) * lado * .05)

    def redondea(pts, n):
        """Curva cerrada suave (Catmull-Rom) por unos puntos; los marcados con True quedan en pico."""
        P = [np.array(p[:2], float) for p in pts]; pico = [len(p) > 2 for p in pts]; L = len(P); s = []
        for i in range(L):
            a, b, c, d = P[i - 1], P[i], P[(i + 1) % L], P[(i + 2) % L]
            mb = (c - b) * .6 if pico[i] else (c - a) / 2; mc = (c - b) * .6 if pico[(i + 1) % L] else (d - b) / 2
            for t in np.linspace(0, 1, n, endpoint=False):
                s.append((2*t**3 - 3*t**2 + 1) * b + (t**3 - 2*t**2 + t) * mb + (-2*t**3 + 3*t**2) * c + (t**3 - t**2) * mc)
        return np.array(s)

    # ---------- cara ----------
    CC = np.array([0, -.012, 1.375])
    def cara(az, el, k=1.):
        baja = np.maximum(0, -np.sin(el)); est = 1 - .36 * baja ** 1.4
        return CC + k * np.array([.138 * np.sin(az) * np.cos(el) * est, -.142 * np.cos(az) * np.cos(el) * est ** .5, .14 * np.sin(el) * (1 + .1 * baja)])
    rejilla('Cabeza', [[cara(a, e) for a in np.linspace(0, 2 * pi, N(36), endpoint=False)] for e in np.linspace(-pi / 2, pi / 2, N(24))], 'Blanco', cierra=True, fuera=CC)
    def parche(borde, centro, k, mat, anillos=4):
        rejilla('Cabeza', [[cara(*(centro + (b - centro) * t), k) for b in borde] for t in np.linspace(0, 1, anillos)], mat, cierra=True, fuera=CC)
    def recorta(rx, ry, c, borde, n=24, margen=.96):
        """Elipse centrada en c que no se sale del ojo."""
        s = []
        for t in np.linspace(0, 2 * pi, n, endpoint=False):
            d = np.array([math.cos(t), math.sin(t)]); r = 1 / math.hypot(d[0] / rx, d[1] / ry)
            for i in range(len(borde)):
                a, b = borde[i], borde[(i + 1) % len(borde)]; M = np.array([d, a - b]).T
                if abs(np.linalg.det(M)) > 1e-9:
                    u, w = np.linalg.solve(M, a - c)
                    if u > 0 and 0 <= w <= 1: r = min(r, u * margen)
            s.append(c + d * r)
        return np.array(s)
    n = N(5, 3)
    for s in (-1, 1):
        # contorno del ojo en ángulos (hacia fuera, hacia arriba): ceja inclinada hacia la nariz y parte baja redonda
        ojo = redondea([(.21, .02, True), (.40, .17), (.66, .29), (.80, .27, True), (.80, .02), (.66, -.25), (.46, -.33), (.27, -.18)], n) + [0, -.05]
        linea = redondea([(.17, .02, True), (.39, .235), (.66, .365), (.90, .37, True), (.835, .02), (.68, -.275), (.45, -.355), (.25, -.19)], n) + [0, -.05]
        c = np.array([.50, -.06]); e = lambda b: b * [s, 1]
        parche(e(linea), e(c), 1.006, 'Negro'); parche(e(ojo), e(c), 1.014, 'Blanco')
        ic = np.array([.49, -.08])
        parche(e(recorta(.165, .27, ic, ojo)), e(ic), 1.021, 'Iris'); parche(e(recorta(.055, .17, ic, ojo)), e(ic), 1.028, 'Negro')
        bc = np.array([.42, .02]); parche(e(recorta(.04, .055, bc, ojo, 10)), e(bc), 1.035, 'Blanco', 2)
        # púas blancas de la cara, por encima del pelo
        borde = redondea([(-.01, .075), (.06, .085), (.168, .13, True), (.105, .035, True), (.158, .025, True), (.085, -.025, True), (.115, -.065, True), (.04, -.08), (-.01, -.06)], N(4, 2))
        lente('Cabeza', borde, (.045, 0), lambda u, v, w, s=s: (s * (.108 + u * .93), -.089 - .9 * u + 6.2 * u * u + w, 1.375 + v), .014, 'Blanco')
    boca = np.array([(-.07, 0), (0, .012), (.07, 0), (0, -.006)]); parche(boca + [.0, -.78], np.array([.0, -.777]), 1.006, 'Negro', 3)

    # ---------- pelo: un casco cuyo borde baja en el flequillo, sube en los ojos y cae a los lados ----------
    CP = np.array([0, .018, 1.395]); G = lambda *x: [rad(v) for v in x]
    AZ = G(-180, -145, -105, -80, -66, -44, -26, -9, 7, 24, 42, 62, 78, 105, 145, 180)
    BA = G(124, 131, 143, 136, 98, 98, 113, 126, 108, 86, 81, 84, 132, 143, 131, 124)
    def pelo(a, v, k=1.):
        f = v * float(curva(AZ, BA, a)); frente = math.exp(-(a / rad(38)) ** 2); lado = math.exp(-((abs(a) - rad(105)) / rad(34)) ** 2)
        r = .203 * k * (1 + .055 * frente * math.sin(f) + .10 * lado * float(suave((f - rad(85)) / rad(55))) + .03 * float(suave((abs(a) - rad(120)) / rad(50))) * math.sin(f))
        for g in RAYAS: r *= 1 - .022 * math.exp(-((a - g(v)) / rad(4)) ** 2) * float(suave(v / .25))
        z = math.cos(f)
        return CP + r * np.array([math.sin(a) * math.sin(f), -math.cos(a) * math.sin(f), z * (1.2 if z < 0 else 1)])
    RAYAS = [lambda v: rad(-52 + 14 * v), lambda v: rad(-2 - 6 * v * v), lambda v: rad(34 - 18 * v), lambda v: rad(100 - 24 * v), lambda v: rad(-108 + 20 * v), lambda v: rad(158), lambda v: rad(-158)]
    rejilla('Cabeza', [[pelo(a, v) for a in np.linspace(-pi, pi, N(120, 48), endpoint=False)] for v in np.linspace(0, 1, N(34, 14))], 'Verde', cierra=True, fuera=CP, solido=.012)
    for g in RAYAS[:5]:   # líneas del peinado
        vs = np.linspace(.12, .97, N(24, 10)); rejilla('Cabeza', [[pelo(g(v) + d * rad(1.1) * math.sin(pi * min(1, .15 + v)) ** .5, v, 1.0045) for d in (-1, 0, 1)] for v in vs], 'Verde linea', fuera=CP)

    # ---------- tronco ----------
    filas = np.unique(np.concatenate([np.linspace(.90, .985, 5), np.linspace(.985, 1.045, N(6, 4)), np.linspace(1.045, 1.166, N(13, 7)), np.linspace(1.166, 1.275, N(9, 5))]).round(5))
    zs = [.90, .985, 1.045, 1.10, 1.135, 1.166, 1.19, 1.275]
    rx, ry = curva(zs, [.036, .054, .069, .086, .082, .052, .030, .027], filas), curva(zs, [.032, .045, .056, .063, .056, .042, .029, .027], filas)
    ancho = np.radians(curva(zs, [24, 24, 24, 34, 48, 78, 90, 90], filas)); k1, k2 = N(12, 6), N(22, 10); P = []
    for z, a, b, w in zip(filas, rx, ry, ancho):
        t = np.concatenate([np.linspace(-w, w, k1, endpoint=False), np.linspace(w, 2 * pi - w, k2, endpoint=False)]); P.append(np.stack([a * np.sin(t), -b * np.cos(t), np.full(len(t), z)], 1))
    rejilla('Cuerpo', P, ['Verde', 'Blanco'], cierra=True, fuera=(0, 0, 1.08), idx=lambda i, j: int(filas[i] >= 1.1655 or filas[i] < .9845 or (j < k1 and filas[i] >= 1.0445)))
    # cuernos del pecho: uno delante y otro, más corto, detrás
    cuerno = redondea([(0, .035), (.075, .05), (.135, .058, True), (.128, .005), (.085, -.055), (.02, -.085, True), (-.012, -.02)], N(6, 3))
    lente('Cuerpo', cuerno, (.055, .0), lambda u, v, w: (w, -.045 - u, 1.10 + v), .042, 'Rojo', 2.5)
    lente('Cuerpo', cuerno, (.055, .0), lambda u, v, w: (w, .040 + u * .72, 1.10 + v * .8), .038, 'Rojo', 2.5)

    # ---------- brazos: finos en el hombro y anchos en la mano ----------
    for lado, s in (('D', -1), ('I', 1)):
        H = np.array([s * .082, 0, 1.132]); d = np.array([s * math.sin(rad(15)), 0, -math.cos(rad(15))]); en = lambda t: H + d * t
        t = np.concatenate([[-.026, -.024, -.017, -.008], np.linspace(.005, .25, N(9, 5)), [.262, .270, .273]])
        r = np.concatenate([[.001, .012, .021, .0245], curva([0, .06, .25], [.0255, .021, .0205], np.linspace(.005, .25, N(9, 5))), [.0175, .010, .001]])
        tubo('Brazo' + lado, [en(x) for x in t], r, r, 'Verde')
        t = np.concatenate([[.227, .230, .238], np.linspace(.25, .50, N(11, 6)), [.515, .525]])
        a = np.concatenate([[.001, .010, .0175], curva([.25, .33, .45, .50], [.0205, .025, .037, .036], np.linspace(.25, .50, N(11, 6))), [.030, .001]])
        b = np.concatenate([[.001, .010, .0175], curva([.25, .33, .45, .50], [.0205, .020, .019, .016], np.linspace(.25, .50, N(11, 6))), [.012, .001]])
        g = s * rad(35); tubo('Antebrazo' + lado, [en(x) for x in t], a, b, 'Verde', g)
        ej = np.array([math.cos(g), math.sin(g), 0])
        for q0, ab, L in ((-1, -.20, .105), (0, 0, .135), (1, .20, .105)):
            k = np.linspace(0, 1, N(7, 5)); base = en(.485) + ej * q0 * .0215; dd = d + ej * ab
            rr = .0145 * np.sqrt(np.clip(1 - k ** 2.2, .0005, 1)) * (1 - .25 * k); tubo('Antebrazo' + lado, [base + dd * L * x for x in k], rr, rr * .75, 'Verde', g, 9)
        # ---------- piernas ----------
        C = np.array([s * .036, 0, .90]); zz = np.concatenate([[.955, .95, .935], np.linspace(.92, .10, N(14, 7))]); k = np.linspace(0, 1, len(zz))
        r = np.concatenate([[.001, .012, .020], curva([.10, .22, .46, .52, .92], [.0145, .019, .024, .026, .024], np.linspace(.92, .10, N(14, 7)))])
        tubo('Pierna' + lado, [(C[0], .012 * math.sin(pi * x), z) for x, z in zip(k, zz)], r, r, 'Blanco')
        k = np.linspace(0, 1, N(9, 6)); P = []
        for x in k:   # pie fino en punta
            w = .021 * math.sqrt(max(.0005, 1 - x ** 2.4)); h = .019 * math.sqrt(max(.0005, 1 - x ** 2)); t = np.linspace(0, 2 * pi, N(12, 8), endpoint=False)
            cy, cz = .012 - .115 * x, .105 - .085 * x ** .75; P.append(np.stack([C[0] + w * np.cos(t), cy + h * .5 * np.sin(t), cz + h * np.sin(t)], 1))
        rejilla('Pierna' + lado, P, 'Blanco', cierra=True, fuera=(C[0], -.04, .055))

    # ---------- vestido: cinco pétalos, abierto por delante y con cola detrás ----------
    AB = rad(17); PLI = [AB + rad(x) for x in (0, 72, 141, 219, 288, 360)]
    def falda(j, v):
        abre = rad(17) * float(suave((v - .16) / .84)); a = AB + abre + j * (2 * pi - 2 * abre)
        pli = sum(math.exp(-((a - p) / rad(8)) ** 2) for p in PLI[1:-1]); petalo = 0
        for p, q2 in zip(PLI, PLI[1:]):
            if p <= a <= q2: petalo = math.sin(pi * (a - p) / (q2 - p))
        tras = max(0., -math.cos(a)); sx = .0525 + .2475 * v ** 1.12; sy = .0435 + (.165 * v ** 1.1 if math.cos(a) > 0 else .17 * v + .50 * v ** 2.6)
        k = 1 + v * (.07 * petalo - .17 * pli); z = .988 - v * (.925 + .03 * petalo ** 2 - .05 * pli - .01 * tras)
        return (math.sin(a) * sx * k, -math.cos(a) * sy * k, z)
    rejilla('Falda', [[falda(j, v) for j in np.linspace(0, 1, N(110, 50))] for v in np.linspace(0, 1, N(26, 13))], 'Blanco', fuera=(0, .05, .5), solido=.009, interior='Verde interior')

    # ---------- une cada pieza y pone su origen en el eje de giro ----------
    EJES = {'Cuerpo': (0, 0, .985), 'Cabeza': (0, 0, 1.225), 'Falda': (0, 0, .985)}
    for l, s in (('D', -1), ('I', 1)):
        EJES |= {'Brazo' + l: (s * .082, 0, 1.132), 'Antebrazo' + l: (s * (.082 + .25 * math.sin(rad(15))), 0, 1.132 - .25 * math.cos(rad(15))), 'Pierna' + l: (s * .036, 0, .90)}
    objetos = {}
    for pieza, os_ in partes.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in os_: o.select_set(True)
        bpy.context.view_layer.objects.active = os_[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = pieza
        bpy.context.scene.cursor.location = EJES[pieza]; bpy.ops.object.origin_set(type='ORIGIN_CURSOR'); objetos[pieza] = o
    return objetos

def exporta(ruta):
    bpy.ops.export_scene.gltf(filepath=ruta, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=False, export_animations=False, export_skins=False,
                              export_morph=False, export_cameras=False, export_lights=False, export_extras=False)
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    print(os.path.basename(ruta), sum(len(o.data.loop_triangles) or sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'), 'triángulos', os.path.getsize(ruta) // 1024, 'KB')

def imagen():
    import tempfile
    e = bpy.context.scene; e.render.engine = 'CYCLES'; e.cycles.device = 'CPU'; e.cycles.samples = 14; e.cycles.use_denoising = False
    e.view_settings.view_transform = 'Standard'
    w = e.world = bpy.data.worlds.new('m'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.35, .38, .45, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .7
    l = bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN')); l.data.energy = 2.4; l.rotation_euler = (rad(48), 0, rad(-28)); e.collection.objects.link(l)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.type = 'ORTHO'; e.collection.objects.link(cam); e.camera = cam
    ims = []
    for k, (az, alto, zc, an, al) in enumerate([(0, 8, .8, 430, 560), (35, 8, .8, 430, 560), (90, 4, .8, 430, 560), (180, 10, .8, 430, 560), (0, 4, 1.38, 560, 460), (32, 4, 1.38, 560, 460), (-38, 4, 1.38, 560, 460)]):
        a, h = rad(az), rad(alto); d = np.array([math.sin(a) * math.cos(h), -math.cos(a) * math.cos(h), math.sin(h)])
        cam.location = np.array([0, .12 if k < 4 else 0, zc]) + d * 5; cam.rotation_euler = (pi / 2 - h, 0, a); cam.data.ortho_scale = 1.8 if k < 4 else .62
        e.render.resolution_x, e.render.resolution_y = an, al; e.render.filepath = os.path.join(tempfile.gettempdir(), f'gv{k}.png'); bpy.ops.render.render(write_still=True); ims.append(e.render.filepath)
    from PIL import Image
    I = [Image.open(f).convert('RGB') for f in ims]; H = Image.new('RGB', (1720, 1020))
    for k, i in enumerate(I): H.paste(i, (k * 430, 0) if k < 4 else ((k - 4) * 575, 560))
    H.save(os.path.join(SALIDA, 'gardevoir.png'))

os.makedirs(SALIDA, exist_ok=True)
crea(.52); exporta(os.path.join(SALIDA, 'gardevoir-movil.glb'))
crea(1); exporta(os.path.join(SALIDA, 'gardevoir-pc.glb'))
if IMAGEN: bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SALIDA, 'gardevoir.blend')); imagen()
