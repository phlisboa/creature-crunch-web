#!/usr/bin/env python3
"""
Builds a 6-pose sheet (3x2, green background) from single-figure images, for characters
that only have 1-3 standalone illustrations. Feed the result to slice_sheet.py.

Usage: python3 tools/compose_sheet.py out.png idle.png walk.png attack1.png attack2.png hurt.png down.png
       Any argument may be "same:<n>" (reuse image n) or "rot:<n>:<deg>" (reuse image n rotated).
"""
import sys
import numpy as np
from PIL import Image
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from slice_sheet import background_mask


def cutout(path):
    rgb = np.array(Image.open(path).convert('RGB'))
    bg, _ = background_mask(rgb)
    a = np.where(bg, 0, 255).astype(np.uint8)
    im = Image.fromarray(np.dstack([rgb, a]), 'RGBA')
    return im.crop(im.getbbox())


def main():
    out, specs = sys.argv[1], sys.argv[2:8]
    imgs = []
    for s in specs:
        if s.startswith('same:'):
            imgs.append(imgs[int(s[5:])].copy())
        elif s.startswith('rot:'):
            _, n, deg = s.split(':')
            imgs.append(imgs[int(n)].rotate(float(deg), expand=True, resample=Image.BICUBIC))
        else:
            imgs.append(cutout(s))
    cw = max(i.width for i in imgs) + 260
    ch = max(i.height for i in imgs) + 260
    sheet = Image.new('RGBA', (cw * 3, ch * 2), (0, 255, 0, 255))
    for k, im in enumerate(imgs):
        x, y = (k % 3) * cw + (cw - im.width) // 2, (k // 3) * ch + (ch - im.height) - 40
        sheet.alpha_composite(im, (x, y))
    sheet.convert('RGB').save(out)
    print(out, sheet.size)


if __name__ == '__main__':
    main()
