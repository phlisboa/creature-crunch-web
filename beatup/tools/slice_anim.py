#!/usr/bin/env python3
"""
Clip pipeline: turns one-action-per-image frame sheets into a game atlas with many frames per action.

Input : art/raw/anim/<hero>/<sheet>.png. Each image holds the frames of ONE sheet (see SHEETS below),
        in reading order (left->right, top->bottom), all facing right, on flat green #00FF00 (or white).
Output: src/assets/art/<hero>_anim.png + .json  (frames "<clip>_<i>", clip lists, idleHeight)
        The game picks them up automatically (src/gfx/painted.js). Missing sheets just fall back to the
        procedural animation built from the 6 base poses.

Usage:  python3 tools/slice_anim.py diogenes            # all sheets of one hero
        python3 tools/slice_anim.py diogenes --preview  # also writes art/raw/anim/<hero>/_preview.png
Needs:  pip install pillow numpy scipy

Scaling: each sheet is scaled so its tallest STANDING frame matches the idle height (REL table gives the
expected height of each sheet's tallest frame relative to standing idle). Fine-tune per sheet with
art/raw/anim/<hero>/scale.json, e.g. {"pulo": 1.05, "dano": 0.95}.
"""
import argparse, json, os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

# sheet file name (Portuguese, as in art/PROMPTS.md) -> list of (clip, frames). Loops accept any count.
SHEETS = {
    'parado':   [('idle', 0)],
    'andar':    [('walk', 0)],
    'correr':   [('run', 0)],
    'pulo':     [('jump_squat', 1), ('jump_rise', 2), ('jump_apex', 1), ('jump_fall', 1), ('land', 1)],  # agachar, impulso, subida, apice, queda, aterrissar
    'combo':    [('jab', 2), ('cross', 2), ('upper', 2), ('kick', 2)],
    'aereo':    [('jkick', 3), ('dash', 3)],
    'dano':     [('hurt', 2), ('knock_rise', 1), ('knock_fall', 1), ('bounce', 1), ('down', 1)],
    'levantar': [('getup', 0)],
    'agarrao':  [('grab', 1), ('knee', 2), ('throw', 3)],
    'especial': [('special', 0)],
    'vitoria':  [('victory', 0)],
}
REL = {'parado': 1.0, 'andar': 1.0, 'correr': 0.97, 'pulo': 1.02, 'combo': 1.0, 'aereo': 0.95, 'dano': 1.0,
       'levantar': 1.0, 'agarrao': 1.0, 'especial': 1.05, 'vitoria': 1.05}
IDLE_H = 260      # px height of a standing frame in the atlas (game shows ~150 px)
MAX_W = 4096      # atlas width limit (WebGL safe)


def background_mask(rgb):
    r, g, b = [rgb[..., i].astype(int) for i in range(3)]
    edge = np.concatenate([rgb[:6].reshape(-1, 3), rgb[-6:].reshape(-1, 3), rgb[:, :6].reshape(-1, 3), rgb[:, -6:].reshape(-1, 3)])
    cr, cg, cb = np.median(edge, 0)
    if cg > 140 and cr < 130 and cb < 130:
        return (g - np.maximum(r, b)) > 55, 'green'
    dist = np.abs(r - cr) + np.abs(g - cg) + np.abs(b - cb)
    lab, _ = ndimage.label(dist < 60)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    return np.isin(lab, list(border)), 'light'


def figures(path):
    """Return RGBA crops of every figure in reading order."""
    rgb = np.array(Image.open(path).convert('RGB'))
    bg, kind = background_mask(rgb)
    fg = ndimage.binary_opening(~bg, iterations=1)
    H, W = fg.shape
    merged = ndimage.binary_dilation(fg, iterations=max(5, W // 160))
    lab, n = ndimage.label(merged)
    objs = ndimage.find_objects(lab)
    areas = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
    big = max(areas) if n else 0
    blobs = [(objs[i], i + 1) for i in range(n) if areas[i] > big * 0.12]
    # reading order: cluster rows by vertical centre
    blobs.sort(key=lambda b: (b[0][0].start + b[0][0].stop) / 2)
    rows, cur = [], []
    for b in blobs:
        cy = (b[0][0].start + b[0][0].stop) / 2
        if cur and abs(cy - np.mean([(c[0][0].start + c[0][0].stop) / 2 for c in cur])) > H * 0.18:
            rows.append(cur); cur = []
        cur.append(b)
    if cur: rows.append(cur)
    ordered = [b for row in rows for b in sorted(row, key=lambda b: b[0][1].start)]
    alpha = np.array(Image.fromarray((fg * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7)))
    rgba = np.dstack([rgb, alpha])
    if kind == 'green':  # despill
        r, g, b = [rgba[..., i].astype(int) for i in range(3)]
        rgba[..., 1] = np.minimum(g, np.maximum(r, b) + 10).astype(np.uint8)
    crops = []
    for sl, lid in ordered:
        c = rgba[sl].copy()
        c[..., 3] = np.where(lab[sl] == lid, c[..., 3], 0)
        ys, xs = np.nonzero(c[..., 3] > 20)
        crops.append(c[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
    return crops, kind


def assign(sheet, n):
    """List of clip names, one per detected frame."""
    spec = SHEETS[sheet]
    if len(spec) == 1:
        return [spec[0][0]] * n
    want = sum(c for _, c in spec)
    out = [name for name, c in spec for _ in range(c)]
    if n != want:
        print(f'  ! {sheet}: expected {want} frames, found {n}; mapping proportionally', file=sys.stderr)
        out = [out[min(want - 1, int(i * want / n))] for i in range(n)]
    return out


FOOT_ANCHOR = {'combo', 'agarrao', 'vitoria'}  # attacks: keep the feet planted; others: follow the torso


def anchor_x(a, sheet):
    """Horizontal anchor (0..w). Attack sheets: centre between the feet. Others: median column of the
    torso band (15-60% of the height), which stays put across run/jump frames even when limbs swing."""
    h = a.shape[0]
    op = a > 40
    if sheet in FOOT_ANCHOR:
        band = op[int(h * 0.9):]
    else:
        band = op[int(h * 0.15): max(int(h * 0.15) + 1, int(h * 0.6))]
    w = band.sum(0).astype(float)
    if w.sum() == 0: return a.shape[1] / 2
    c = np.cumsum(w)
    return float(np.searchsorted(c, c[-1] / 2))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('hero')
    ap.add_argument('--root', default=os.path.join(os.path.dirname(__file__), '..'))
    ap.add_argument('--preview', action='store_true')
    a = ap.parse_args()
    src = os.path.join(a.root, 'art', 'raw', 'anim', a.hero)
    out = os.path.join(a.root, 'src', 'assets', 'art', a.hero + '_anim')
    tune = {}
    if os.path.exists(os.path.join(src, 'scale.json')):
        tune = json.load(open(os.path.join(src, 'scale.json')))
    frames, imgs, clips = [], [], {}
    for sheet in SHEETS:
        # one image per sheet, or split in parts: correr.png + correr_2.png (+ _3 ...), joined in order
        parts = []
        for suffix in [''] + [f'_{i}' for i in range(2, 6)]:
            for ext in ('.png', '.jpg', '.jpeg', '.webp'):
                if os.path.exists(os.path.join(src, sheet + suffix + ext)):
                    parts.append(os.path.join(src, sheet + suffix + ext)); break
        if not parts:
            continue
        crops, kind = [], ''
        for path in parts:
            c, kind = figures(path); crops += c
        if not crops: print(f'  ! {sheet}: no figures found'); continue
        names = assign(sheet, len(crops))
        # scale: tallest frame of the sheet -> IDLE_H * REL
        tallest = max(c.shape[0] for c in crops)
        k = IDLE_H * REL.get(sheet, 1.0) * tune.get(sheet, 1.0) / tallest
        count = {}
        for name, c in zip(names, crops):
            im = Image.fromarray(c, 'RGBA')
            im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
            i = count.get(name, 0); count[name] = i + 1
            fname = f'{name}_{i}'
            ax = anchor_x(np.array(im)[..., 3], sheet) / im.width
            frames.append({'name': fname, 'w': im.width, 'h': im.height, 'ax': round(ax, 4), 'ay': 1.0})
            imgs.append(im)
            clips.setdefault(name, []).append(fname)
        print(f'{sheet}: {len(crops)} frames ({kind}) -> {", ".join(f"{n}x{c}" for n, c in count.items())}')
    if not frames:
        raise SystemExit(f'no sheets found in {src}')
    # shelf packing
    x = y = rowh = 0
    for f, im in zip(frames, imgs):
        if x + f['w'] > MAX_W: x = 0; y += rowh + 2; rowh = 0
        f['x'], f['y'] = x, y
        x += f['w'] + 2; rowh = max(rowh, f['h'])
    atlas = Image.new('RGBA', (MAX_W if y else x, y + rowh), (0, 0, 0, 0))
    for f, im in zip(frames, imgs):
        atlas.paste(im, (f['x'], f['y']))
    atlas.save(out + '.png', optimize=True)
    json.dump({'frames': frames, 'clips': clips, 'idleHeight': IDLE_H}, open(out + '.json', 'w'))
    print(f'{out}.png {atlas.size}, {len(frames)} frames, clips: {", ".join(clips)}')
    if a.preview:
        # contact sheet with the foot anchor marked, to eyeball alignment
        cell = IDLE_H + 20
        cols = 8
        pv = Image.new('RGBA', (cols * 200, ((len(imgs) + cols - 1) // cols) * cell), (40, 40, 48, 255))
        from PIL import ImageDraw
        d = ImageDraw.Draw(pv)
        for i, (f, im) in enumerate(zip(frames, imgs)):
            cx, by = (i % cols) * 200 + 100, (i // cols) * cell + cell - 10
            pv.alpha_composite(im, (int(cx - f['ax'] * f['w']), by - f['h']))
            d.line([(cx, by - IDLE_H), (cx, by)], fill=(255, 0, 0, 120)); d.text((cx - 95, by - IDLE_H - 8), f['name'], fill='white')
        pv.save(os.path.join(src, '_preview.png'))


if __name__ == '__main__':
    main()
