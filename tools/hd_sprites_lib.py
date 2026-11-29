# Sprites em HD 2x por IA (realesr-animevideov3, estável entre quadros de animação):
# amplia 4x, reduz para 2x; o alfa é o original ampliado (contornos e colisão iguais ao jogo).
import sys, os, json, numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, '/tmp/claude-0/aiwork')
import esr
MODEL = '/tmp/claude-0/ai/animevideov3.onnx'
PAD = 6

def fill_transparent(rgba):
    # espalha as cores das bordas para os pixels transparentes (evita a IA puxar preto para dentro)
    a = rgba[..., 3:4].astype(np.float32) / 255
    rgb = rgba[..., :3].astype(np.float32)
    acc, wacc = rgb * a, a.copy()
    out = rgb.copy()
    im_a = Image.fromarray((a[..., 0] * 255).astype(np.uint8))
    for r in (1, 2, 4, 8, 16):
        k = ImageFilter.BoxBlur(r)
        ca = np.array(im_a.filter(k)).astype(np.float32)[..., None] / 255
        cs = np.stack([np.array(Image.fromarray(np.clip(acc[..., i], 0, 255).astype(np.uint8)).filter(k)).astype(np.float32) for i in range(3)], -1)
        m = (wacc[..., 0] < .5) & (ca[..., 0] > 0.01)
        out[m] = (cs / np.maximum(ca, 1e-3))[m]
        wacc[m] = 1
    return np.clip(out, 0, 255).astype(np.uint8)

def hd(rgba):
    h, w = rgba.shape[:2]
    if rgba[..., 3].max() == 0 or h < 2 or w < 2:
        return np.array(Image.fromarray(rgba, 'RGBA').resize((w * 2, h * 2), Image.LANCZOS))
    rgb = fill_transparent(rgba)
    rgb = np.pad(rgb, ((PAD, PAD), (PAD, PAD), (0, 0)), mode='edge')
    up = esr.upscale_onnx(rgb, MODEL)
    big = np.array(Image.fromarray(up).resize(((w + 2 * PAD) * 2, (h + 2 * PAD) * 2), Image.LANCZOS))[PAD * 2:PAD * 2 + h * 2, PAD * 2:PAD * 2 + w * 2]
    a = np.array(Image.fromarray(rgba[..., 3]).resize((w * 2, h * 2), Image.LANCZOS)).astype(np.float32) / 255
    a = np.clip((a - .5) * 1.15 + .5, 0, 1)   # borda um pouco mais firme, sem serrilhar
    return np.dstack([big, (a * 255 + .5).astype(np.uint8)])

