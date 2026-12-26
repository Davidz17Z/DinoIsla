"""Prepara la música del jefe para que cambie con la pelea (aventura/musica-viva.js).

Parte de la pieza entera (160 s, 72 pulsos por minuto, 48 compases de 10/3 s) y saca las partes que se usan, cada una en un bucle justo:
  tema (compases 10-16) · ritmo (16-24) · peligro (24-34, el trozo suave, vuelto tenso) · subida (34-42) · final (42-48)
y añade dos cosas hechas aquí con números, sin grabaciones: tambores (2 compases) y crece (1, para los cambios de fase).
También la deja más fuerte y pareja y le da cuerpo a los graves donde un altavoz de teléfono sí llega.

  python3 modelado/musica/jefe.py pieza.wav carpeta      escribe jefe-pc.wav y jefe-movil.wav; ffmpeg los pasa a mp3 (ver al final)
Orden y duración de los trozos: PARTES. Si cambia, cambia también en aventura/musica-viva.js.
"""
import sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, sosfiltfilt
from scipy.ndimage import maximum_filter1d, uniform_filter1d

SR, COMPAS, MARGEN = 44100, 10 / 3, .5
PARTES = [('tema', 10, 6), ('ritmo', 16, 8), ('peligro', 24, 10), ('subida', 34, 8), ('final', 42, 6), ('tambores', None, 2), ('crece', None, 1)]
azar = np.random.default_rng(72)
db = lambda v: 10 ** (v / 20)
n_ = lambda s: int(round(s * SR))


def filtra(x, tipo, hz, orden=2, ida=False):
    s = butter(orden, hz, tipo, fs=SR, output='sos')
    return (sosfiltfilt if ida else sosfilt)(s, x, axis=0)


def pesa(x):   # más o menos lo que se oye: sin graves profundos y con algo más de agudo
    y = filtra(x, 'high', 60)
    return y + .58 * filtra(y, 'high', 1500, 1)


def nivel(x, f=pesa):
    return 10 * np.log10((f(x) ** 2).mean() + 1e-12)


def limita(x, techo=.89):
    v = n_(.004)
    g = np.minimum(1, techo / np.maximum(maximum_filter1d(np.abs(x).max(1), 2 * v + 1), 1e-9))
    g = uniform_filter1d(-maximum_filter1d(-g, 1), v)
    y, a, k = np.empty_like(g), 1., np.exp(-1 / (SR * .09))   # baja de golpe y sube con calma
    for i, q in enumerate(g):
        a = q if q < a else 1 - (1 - a) * k if 1 - (1 - a) * k < q else q
        y[i] = a
    return np.clip(x * y[:, None], -techo, techo)


def aprieta(x, umbral, razon, sube=.015, baja=.18):
    paso = 64
    e = np.sqrt(np.maximum(uniform_filter1d((pesa(x) ** 2).mean(1), n_(.02)), 1e-10))[::paso]
    o, a, k1, k2 = np.empty_like(e), e[0], np.exp(-paso / SR / sube), np.exp(-paso / SR / baja)
    for i, q in enumerate(e):
        a = q + (a - q) * (k1 if q > a else k2)
        o[i] = a
    g = np.minimum(0, (umbral - 20 * np.log10(o)) * (1 - 1 / razon))
    return x * db(np.interp(np.arange(len(x)), np.arange(len(g)) * paso, g))[:, None]


def cuerpo(x, cuanto):   # los graves, contados con sus armónicos: el oído pone la nota aunque el altavoz no llegue
    g = filtra(x, 'band', [45, 180])
    h = filtra(np.tanh(g / (np.sqrt((g ** 2).mean()) * 2.2 + 1e-9)), 'band', [190, 1100])
    return x + h * cuanto * np.sqrt((x ** 2).mean()) / (np.sqrt((h ** 2).mean()) + 1e-9)


def empareja(x, cuanto, ventana=2.5):   # lo suave sube y lo fuerte baja, despacio
    e = np.sqrt(uniform_filter1d((pesa(x) ** 2).mean(1), n_(ventana), mode='nearest') + 1e-10)
    return x * (np.sqrt((e ** 2).mean()) / e)[:, None] ** cuanto


def bucle(x, a, b, junta=.14):   # el final se funde con lo que sonaba justo antes del principio: al dar la vuelta no hay salto
    y, m = x[a:b].copy(), n_(junta)
    if a >= m:
        u = np.linspace(0, 1, m)[:, None]
        y[-m:] = y[-m:] * np.cos(u * np.pi / 2) + x[a - m:a] * np.sin(u * np.pi / 2)
    return y


# ---- instrumentos ----
def pon(o, t, s, v=1., lado=0.):
    i = n_(t) % len(o)
    k = (np.arange(len(s)) + i) % len(o)   # lo que se sale por el final entra por el principio
    np.add.at(o, k, np.stack([s * v * min(1, 1 - lado), s * v * min(1, 1 + lado)], 1))


def tambor(f=74, dura=.9, piel=.5):
    t = np.arange(n_(dura)) / SR
    fase = 2 * np.pi * np.cumsum(f * (1 + 1.1 * np.exp(-t * 34))) / SR
    c = np.sin(fase) * np.exp(-t * 5.2) + .5 * np.sin(fase * 1.59) * np.exp(-t * 9) + .3 * np.sin(fase * 2.92) * np.exp(-t * 15)
    r = filtra(azar.standard_normal(len(t)), 'band', [380, 2400]) * np.exp(-t * 30) * piel * 5   # el golpe de la piel: lo que se oye en un teléfono
    c += (.5 * np.sin(fase * 5.4) + .35 * np.sin(fase * 8.1)) * np.exp(-t * 20)
    return np.tanh((c * .8 + r) * 1.7) * np.minimum(1, t / .0015) * np.minimum(1, (dura - t) / .05)


def cuerda(hz, dura):   # nota corta de cuerdas graves, para el pulso de «peligro»
    t = np.arange(n_(dura)) / SR
    s = sum(((hz * d * t + p) % 1 * 2 - 1) for d, p in ((.996, .1), (1, .47), (1.005, .8))) / 3
    s = filtra(s, 'low', 1500, 1) - filtra(s, 'low', 90, 1)
    return s * np.minimum(1, t / .008) * np.exp(-t * 7) * np.minimum(1, (dura - t) / .03)


def pulso(compases):
    o = np.zeros((n_(COMPAS * compases), 2))
    ac = [1, .5, .62, .5, .85, .5, .62, .72]
    for c in range(compases):
        for i in range(16):   # semicorcheas; la octava de arriba entra a mitad y aprieta
            t = (c + i / 16) * COMPAS
            pon(o, t, cuerda(146.83 if i % 4 else 73.42 * 2, .24), .55 * ac[i % 8], -.25)
            if c >= compases // 2:
                pon(o, t, cuerda(293.66 if i % 8 < 6 else 277.18, .2), .28 * ac[i % 8], .3)
    return o


def tambores():
    o, q = np.zeros((n_(2 * COMPAS), 2)), COMPAS / 16
    for i, v in [(0, 1), (3, .5), (6, .72), (8, .95), (11, .5), (12, .6), (14, .72), (16, 1), (19, .5), (22, .72), (24, .95), (26, .6), (27, .6), (28, .8), (29, .7), (30, .85), (31, .9)]:
        pon(o, i * q, tambor(70 if v > .9 else 92, .9, .5), v, (-1) ** i * .18)
    for i in range(32):
        r = filtra(azar.standard_normal(n_(.07)), 'high', 5200) * np.exp(-np.arange(n_(.07)) / SR * 70)
        pon(o, i * q, r, .16 if i % 2 else .1, .35)
    return o


def crece():
    n, d = n_(COMPAS), COMPAS
    t = np.arange(n) / SR
    u = t / d
    o = np.zeros((n, 2))
    r = azar.standard_normal((n, 2))
    capas = [filtra(r, 'band', [a, a * 2.4]) * np.exp(-((u - c) / .24) ** 2)[:, None] for a, c in ((250, .25), (700, .55), (1900, .85), (4200, 1.05))]
    o += .5 * sum(capas) * (u ** 1.4)[:, None]
    for f, l in ((73.42, 0), (146.83, -.3), (220, .3), (293.66, 0)):   # la nota de la pieza, que sube una octava
        fase = 2 * np.pi * np.cumsum(f * 2 ** (u ** 2)) / SR
        s = np.tanh(2 * np.sin(fase) + np.sin(2 * fase)) * u ** 1.6 * .22 * (.75 + .25 * np.sin(2 * np.pi * np.cumsum(5 + 13 * u) / SR))
        o += np.stack([s * (1 - l), s * (1 + l)], 1)
    k, x = 0, 0.
    while x < d - .06:   # redoble que corre cada vez más
        pon(o, x, tambor(84, .4, .8)[:n_(max(.06, min(.4, d - x)))], .25 + .6 * (x / d) ** 1.3, (-1) ** k * .3)
        x += .42 * (1 - x / d) ** .9 + .055
        k += 1
    o[-n_(.05):] *= np.linspace(1, 0, n_(.05))[:, None]
    return o


def arma(x, movil):
    x = filtra(x, 'high', 55 if movil else 32)
    trozos = []
    for nombre, c, compases in PARTES:
        if c is None:
            y = {'tambores': tambores, 'crece': crece}[nombre]()
            y = limita(y * db({'tambores': -14, 'crece': -12.5}[nombre] - nivel(y)))
        else:
            y = bucle(x, n_(c * COMPAS), n_((c + compases) * COMPAS))
            y3 = np.concatenate([y, y, y])   # tres vueltas: así los filtros y el compresor también dan la vuelta sin salto
            if nombre == 'peligro':
                y3 = empareja(y3, .8)
                p = pulso(compases)
                y3 = y3 * db(-20 - nivel(y3)) + np.concatenate([p, p, p]) * db(-25 - nivel(p))
            else:
                y3 = empareja(y3, .5)
            y3 = cuerpo(y3, .5 if movil else .22)
            y3 = y3 + (.35 if movil else .2) * filtra(y3, 'band', [1200, 6500], 1)
            y3 = y3 * db(-16 - nivel(y3))
            y3 = aprieta(y3, -17, 2.6)
            meta = {'peligro': -13.2, 'final': -11.4}.get(nombre, -12)
            y3 = limita(y3 * db(meta - nivel(y3)))
            y3 = limita(y3 * db(meta - nivel(y3)))
            y = y3[len(y):2 * len(y)]
        m = n_(MARGEN)
        if nombre == 'crece':
            trozos += [np.zeros((m, 2)), y, np.zeros((m, 2))]
        else:
            v = np.concatenate([y] * 2)
            trozos += [v[len(y) - m:len(y)], y, y[:m]]
        print(('movil ' if movil else 'pc    ') + f'{nombre:9s} {len(y) / SR:6.2f} s  se oye {nivel(y):6.1f}  en teléfono {nivel(y, lambda q: filtra(q, "high", 420)):6.1f}  pico {20 * np.log10(np.abs(y).max()):5.1f}')
    return np.concatenate(trozos)


if __name__ == '__main__':
    _, x = wavfile.read(sys.argv[1])
    x = x.astype(np.float64) / 32768
    for movil in ([False, True] if len(sys.argv) < 4 else [sys.argv[3] == 'movil']):
        wavfile.write(f"{sys.argv[2]}/jefe-{'movil' if movil else 'pc'}.wav", SR, (np.clip(arma(x, movil), -1, 1) * 32767).astype(np.int16))
    # ffmpeg -i jefe-pc.wav -c:a libmp3lame -b:a 128k musica-jefe.mp3 · ffmpeg -i jefe-movil.wav -ar 24000 -c:a libmp3lame -b:a 64k musica-jefe-movil.mp3
