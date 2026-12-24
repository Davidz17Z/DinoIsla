# Pasa a webp la luz calculada por herramientas/hornea-luz.mjs.  python3 luz.py carpeta_de_los_gris carpeta_de_recursos   (necesita Pillow y numpy)
import sys, os, numpy as np
from PIL import Image, ImageFilter
de, a = sys.argv[1:3]
for cual, calidad in (('pc', 90), ('movil', 84)):
    for que in ('sol', 'cielo'):
        f = os.path.join(de, f'luz-{que}-{cual}.gris')
        if not os.path.exists(f): continue
        d = np.fromfile(f, np.uint8); n = int(len(d) ** .5); im = Image.fromarray(d.reshape(n, n))
        if que == 'cielo': im = im.filter(ImageFilter.GaussianBlur(1.2))   # el cielo no tiene bordes: así se quita el grano de las pasadas
        s = os.path.join(a, f'luz-{que}-{cual}.webp'); im.convert('RGB').save(s, quality=calidad, method=6)
        print(s, n, os.path.getsize(s) // 1024, 'KB', 'media', round(float(d.mean()), 1))
