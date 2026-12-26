"""Prepara la música del jefe para que cambie con la pelea (aventura/musica-viva.js).

Parte de la pieza entera (160 s, 72 pulsos por minuto, 48 compases de 10/3 s) y saca las partes que se usan, cada una en un bucle justo:
  tema (compases 10-16) · ritmo (16-24) · peligro (24-34, el trozo suave) · subida (34-42) · final (42-48)
No se le añade ningún sonido: solo se deja más pareja y fuerte. Y cada parte se guarda a varias velocidades (VELOCIDADES), sin cambiar el tono,
para que la pieza corra cuando la pelea aprieta y se calme cuando se calma.

  pip install pylibrb          (Rubber Band: cambia la velocidad sin cambiar el tono)
  python3 modelado/musica/jefe.py pieza.wav carpeta      escribe los mp3 en la carpeta; van a aventura/recursos
Si cambian PARTES o VELOCIDADES, cambia también aventura/musica-viva.js.
"""
import os
import subprocess
import sys
from multiprocessing import Pool
import numpy as np
import pylibrb as rb
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, sosfiltfilt
from scipy.ndimage import maximum_filter1d, uniform_filter1d

SR, COMPAS, MARGEN = 44100, 10 / 3, .5
PARTES = [('tema', 10, 6), ('ritmo', 16, 8), ('peligro', 24, 10), ('subida', 34, 8), ('final', 42, 6)]
VELOCIDADES = [1, 1.08, 1.17, 1.27]   # 72, 78, 84 y 91 pulsos por minuto
DE = {'final': [1, 2, 3]}   # el final nunca va despacio; lo demás no llega a la última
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


def corre(x, v):   # más rápido, con el mismo tono y los golpes en su sitio
    if v == 1:
        return x
    o, a = rb.Option, np.ascontiguousarray(x.T, dtype=np.float32)
    r = rb.RubberBandStretcher(SR, 2, o.PROCESS_OFFLINE | o.ENGINE_FINER | o.CHANNELS_TOGETHER, 1 / v, 1.0)
    n, sale, paso = a.shape[1], [], 8192
    r.set_expected_input_duration(n)
    r.set_max_process_size(paso)
    for f in (r.study, r.process):
        for i in range(0, n, paso):
            f(a[:, i:i + paso], i + paso >= n)
            if f == r.process:
                sale.append(r.retrieve(max(0, r.available())))
    while r.available() > 0:
        sale.append(r.retrieve(r.available()))
    y = np.concatenate(sale, 1).T.astype(np.float64)
    m = int(round(n / v))
    return np.pad(y, ((0, max(0, m - len(y))), (0, 0)))[:m]


def arma(x, nombre, c, compases, v, movil):
    x = filtra(x, 'high', 55 if movil else 32)
    y = bucle(x, n_(c * COMPAS), n_((c + compases) * COMPAS))
    y3 = np.concatenate([y, y, y])   # tres vueltas: así los filtros, el compresor y el cambio de velocidad también dan la vuelta sin salto
    y3 = cuerpo(empareja(y3, .8 if nombre == 'peligro' else .5), .5 if movil else .22)
    y3 = y3 + (.35 if movil else .2) * filtra(y3, 'band', [1200, 6500], 1)
    y3 = aprieta(y3 * db(-16 - nivel(y3)), -17, 2.6)
    y3 = corre(y3, v)
    meta = {'peligro': -14, 'final': -11.4}.get(nombre, -12)
    for _ in range(2):
        y3 = limita(y3 * db(meta - nivel(y3)))
    n, m = n_(compases * COMPAS / v), n_(MARGEN)
    y = bucle(y3, n, 2 * n, .03)   # al correr, cada vuelta sale un pelo distinta: se funden otra vez los extremos
    return np.concatenate([y[-m:], y, y[:m]]), y


def hace(q):
    x, carpeta, nombre, c, compases, i, movil = q
    z, y = arma(x, nombre, c, compases, VELOCIDADES[i], movil)
    f = f"{carpeta}/musica-jefe-{nombre}-{i}{'-movil' if movil else ''}"
    wavfile.write(f + '.wav', SR, (np.clip(z, -1, 1) * 32767).astype(np.int16))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f + '.wav', *(['-ar', '24000'] if movil else []), '-c:a', 'libmp3lame', '-b:a', '64k' if movil else '128k', f + '.mp3'], check=True)
    os.remove(f + '.wav')
    salto, normal = np.abs(y[0] - y[-1]).max(), np.abs(np.diff(y[:n_(.05)], axis=0)).max()
    return f"{'movil' if movil else 'pc   '} {nombre:8s} x{VELOCIDADES[i]:<5} {len(y) / SR:6.2f} s  se oye {nivel(y):6.1f}  pico {20 * np.log10(np.abs(y).max()):5.1f}  la vuelta {salto:.3f} (lo normal ahí: hasta {normal:.3f})"


if __name__ == '__main__':
    _, x = wavfile.read(sys.argv[1])
    x = x.astype(np.float64) / 32768
    with Pool(3) as p:
        for t in p.imap(hace, [(x, sys.argv[2], n, c, k, i, movil) for movil in (False, True) for n, c, k in PARTES for i in DE.get(n, [0, 1, 2])]):
            print(t, flush=True)
