#!/usr/bin/env python3
"""
Painted-sprite pipeline: turns an AI/hand-painted POSE SHEET into a game atlas.

Input : a sheet with 6 poses in a 3x2 grid (idle, walk, attack1, attack2, hurt, down),
        all facing right, on a flat green (#00FF00) or white background.
Output: <out>.png  (horizontal strip of trimmed RGBA frames)
        <out>.json (frame rects + foot anchors), read by the game at boot.

Usage:  python3 tools/slice_sheet.py raw/diogenes.png public/art/diogenes --height 300
Needs:  pip install pillow numpy scipy
"""
import argparse, json
import numpy as np
from PIL import Image
from scipy import ndimage

POSES = ['idle', 'walk', 'attack1', 'attack2', 'hurt', 'down']


def background_mask(rgb):
    r, g, b = [rgb[..., i].astype(int) for i in range(3)]
    corners = np.concatenate([rgb[:8, :8].reshape(-1, 3), rgb[-8:, -8:].reshape(-1, 3), rgb[:8, -8:].reshape(-1, 3)])
    cr, cg, cb = corners.mean(0)
    if cg > 150 and cr < 120 and cb < 120:  # chroma green
        greenness = g - np.maximum(r, b)
        bg = greenness > 60
        return bg, 'green'
    # white / light background: flood fill from the borders over near-background pixels
    dist = np.abs(r - cr) + np.abs(g - cg) + np.abs(b - cb)
    cand = dist < 60
    lab, _ = ndimage.label(cand)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    return np.isin(lab, list(border)), 'light'


def despill(rgba, kind):
    if kind != 'green':
        return rgba
    r, g, b = [rgba[..., i].astype(int) for i in range(3)]
    lim = np.maximum(r, b) + 10
    rgba[..., 1] = np.minimum(g, lim).astype(np.uint8)
    return rgba


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('sheet'); ap.add_argument('out')
    ap.add_argument('--height', type=int, default=300, help='target height in px of the idle pose')
    ap.add_argument('--order', default='', help='comma list to remap detected order, e.g. 0,1,2,3,4,5')
    a = ap.parse_args()

    img = Image.open(a.sheet).convert('RGB')
    rgb = np.array(img)
    bg, kind = background_mask(rgb)
    fg = ~bg
    fg = ndimage.binary_opening(fg, iterations=1)
    # merge nearby pieces (lantern, fists, sparks) into one figure
    merged = ndimage.binary_dilation(fg, iterations=max(6, rgb.shape[1] // 120))
    lab, n = ndimage.label(merged)
    objs = ndimage.find_objects(lab)
    blobs = []
    for i, sl in enumerate(objs):
        area = (lab[sl] == i + 1).sum()
        blobs.append((area, i + 1, sl))
    blobs.sort(reverse=True)
    blobs = blobs[:6]
    if len(blobs) < 6:
        raise SystemExit(f'found only {len(blobs)} figures; expected 6')
    # grid order: rows by vertical centre, then left->right
    H = rgb.shape[0]
    def key(bl):
        sl = bl[2]; cy = (sl[0].start + sl[0].stop) / 2; cx = (sl[1].start + sl[1].stop) / 2
        return (0 if cy < H / 2 else 1, cx)
    blobs.sort(key=key)
    if a.order:
        idx = [int(x) for x in a.order.split(',')]
        blobs = [blobs[i] for i in idx]

    alpha_full = (fg * 255).astype(np.uint8)
    alpha_full = np.array(Image.fromarray(alpha_full).filter(__import__('PIL.ImageFilter', fromlist=['x']).GaussianBlur(0.7)))
    rgba_full = np.dstack([rgb, alpha_full])
    rgba_full = despill(rgba_full, kind)

    crops = []
    for (_, lid, sl) in blobs:
        m = (lab[sl] == lid)
        c = rgba_full[sl].copy()
        c[..., 3] = np.where(m, c[..., 3], 0)
        ys, xs = np.nonzero(c[..., 3] > 20)
        c = c[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        crops.append(c)

    scale = a.height / crops[0].shape[0]
    frames, x = [], 0
    imgs = []
    for name, c in zip(POSES, crops):
        im = Image.fromarray(c, 'RGBA')
        w, h = max(1, round(im.width * scale)), max(1, round(im.height * scale))
        im = im.resize((w, h), Image.LANCZOS)
        al = np.array(im)[..., 3] > 40
        # foot anchor: centre of opaque pixels in the bottom 8% band (standing foot / feet)
        band = al[int(h * 0.92):, :]
        cols = np.nonzero(band.any(0))[0]
        fx = float(cols.mean()) if len(cols) and name != 'down' else w / 2
        frames.append({'name': name, 'x': x, 'y': 0, 'w': w, 'h': h, 'ax': round(fx / w, 4), 'ay': 1.0})
        imgs.append(im); x += w + 2
    strip = Image.new('RGBA', (x, max(i.height for i in imgs)), (0, 0, 0, 0))
    for f, im in zip(frames, imgs):
        strip.paste(im, (f['x'], 0))
    strip.save(a.out + '.png', optimize=True)
    with open(a.out + '.json', 'w') as fh:
        json.dump({'frames': frames, 'idleHeight': a.height}, fh)
    print(f'{a.out}: {len(frames)} frames, strip {strip.size}, bg={kind}')


if __name__ == '__main__':
    main()
