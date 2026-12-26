"""Comprime en ASTC las texturas que saca vuelca.mjs, con sus tamaños reducidos (mipmaps), y dice cuánto se parecen a las de antes.
   python3 modelado/texturas/comprime.py carpeta-con-lo-volcado aventura/recursos        (hace falta: numpy, astc-encoder-py)
   Cada archivo: 7 enteros de 32 bits (ancho, alto, capas, niveles, bloque, srgb, 0) y después, nivel a nivel, los bloques de todas las capas."""
import json, os, struct, sys
from multiprocessing import Pool
import numpy as np
from astc_encoder import ASTCConfig, ASTCContext, ASTCImage, ASTCProfile, ASTCSwizzle, ASTCType, ASTCConfigFlags

BLOQUE = {'suelo-color': 4, 'suelo-forma': 4, 'plantas': 5, 'corteza': 4}
QUALITY = 98


def a_lineal(c): return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def a_srgb(c): return np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 0) ** (1 / 2.4) - .055)


def mitad(x):  # x: alto, ancho, 4 (lineal, de 0 a 1)
    h, w = x.shape[:2]
    return x.reshape(h // 2, 2, w // 2, 2, 4).mean((1, 3))


def hace(entra, sale, n):
    q = json.load(open(f'{entra}/{n}.json')); W, H, C, srgb = q['ancho'], q['alto'], q['capas'], q['srgb']; B = BLOQUE[n]
    d = np.fromfile(f'{entra}/{n}.bin', np.uint8).reshape(C, H, W, 4).copy()
    if n == 'suelo-forma': d[..., 2:] = 0, 255   # la altura ya va con el color: aquí nadie la lee, y sin ella el relieve sale mejor
    perfil = ASTCProfile.LDR_SRGB if srgb else ASTCProfile.LDR
    ctx = ASTCContext(ASTCConfig(perfil, B, B, 1, QUALITY, ASTCConfigFlags(0))); lee = ASTCContext(ASTCConfig(perfil, B, B, 1, QUALITY, ASTCConfigFlags(0)))
    niveles = int(np.log2(min(W, H))) + 1; partes = []; error = []
    capas = [c.astype(np.float64) / 255 for c in d]
    if srgb:
        for c in capas: c[..., :3] = a_lineal(c[..., :3])
    for k in range(niveles):
        for c in capas:
            v = c.copy()
            if srgb: v[..., :3] = a_srgb(v[..., :3])
            px = np.clip(np.round(v * 255), 0, 255).astype(np.uint8); h, w = px.shape[:2]
            z = ctx.compress(ASTCImage(ASTCType.U8, w, h, 1, px.tobytes()), ASTCSwizzle.from_str('RGBA')); partes.append(z)
            assert len(z) == -(-w // B) * -(-h // B) * 16
            if not k:
                r = ASTCImage(ASTCType.U8, w, h); lee.decompress(z, r, ASTCSwizzle.from_str('RGBA')); e = np.frombuffer(r.data, np.uint8).reshape(h, w, 4).astype(float) - px
                error.append([10 * np.log10(255 ** 2 / max(1e-9, (e[..., i] ** 2).mean())) for i in range(4)])
        if k < niveles - 1: capas = [mitad(c) for c in capas]
    f = f'{sale}/{n}-movil.astc'
    with open(f, 'wb') as g:
        g.write(struct.pack('<7I', W, H, C, niveles, B, int(srgb), 0)); [g.write(z) for z in partes]
    antes = sum(max(1, W >> k) * max(1, H >> k) * 4 * C for k in range(niveles))
    print(f'{n:12} {W}x{H}x{C} bloque {B}  {antes / 1048576:.1f} MB -> {os.path.getsize(f) / 1048576:.2f} MB   parecido (dB) r g b a:', ' '.join(f'{min(e[i] for e in error):.1f}' for i in range(4)))


if __name__ == '__main__':
    with Pool(min(4, os.cpu_count())) as p: p.starmap(hace, [(sys.argv[1], sys.argv[2], n) for n in BLOQUE])
