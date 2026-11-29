#!/usr/bin/env python3
"""Converte os dados originais do Criatura Crunch (PIXCEL) para formatos web.
uso: python3 convert.py RAW_DIR OUT_DIR [nome do cenario ...]"""
import sys, os, glob, json, struct, hashlib, subprocess, tempfile
from multiprocessing import Pool
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from crunchfmt import *

SHEET = 2048
SPRITE_WEBP = dict(lossless=True, quality=80, method=4)
BG_WEBP = dict(quality=94, method=6)
RAW, OUT = sys.argv[1], sys.argv[2]
ONLY = set(sys.argv[3:])

def jdump(obj, path):
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, separators=(',', ':'))

# ---------------- scripts ----------------
def jref(r):
    if r is None: return None
    o = {'k': r['kind'], 't': r['type'], 'n': r['name'], 'i': r['i2']}
    if r['kind'] == 'Sprite': o['o'] = r['owner']
    return o

def jvar(v):
    val = v['value']
    if isinstance(val, dict): val = jref(val)
    elif isinstance(val, tuple): val = list(val)
    return {'n': v['name'], 't': v['type'], 'v': val}

def jmsg(m):
    p = {}
    for prm in m['params']:
        if prm['v'] is None: continue
        kind, x = prm['v']
        p[prm['name']] = {'c': jvar(x)} if kind == 'const' else {'r': jref(x)}
    o = {'h': jref(m['handler']), 'p': p}
    if m['result']['kind'] != 'None': o['r'] = jref(m['result'])
    return o

def jhandler(h):
    return {'n': h['name'], 'params': [jvar(v) for v in h['params']],
            'locals': [jvar(v) for v in h['locals']], 'result': jvar(h['result']),
            'msgs': [jmsg(m) for m in h['messages'] if m['x8c']]}

# ---------------- media ----------------
def audio_file(path):
    if not os.path.exists(path) or os.path.getsize(path) < 8: return []
    return parse_audio_file(open(path, 'rb').read())

def write_mp3(snd, path):
    fmt, pcm = snd
    with tempfile.NamedTemporaryFile(suffix='.raw', delete=False) as t:
        t.write(pcm); tn = t.name
    sf = {8: 'u8', 16: 's16le'}[fmt['bits']]
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', sf, '-ar', str(fmt['rate']), '-ac', str(fmt['ch']),
                    '-i', tn, '-c:a', 'libmp3lame', '-b:a', '80k', path], check=True)
    os.unlink(tn)
    return round(len(pcm) / (fmt['rate'] * fmt['ch'] * fmt['bits'] // 8), 3)

class Packer:
    """shelf packer em folhas SHEET x SHEET"""
    def __init__(s): s.sheets = []; s.new()
    def new(s):
        s.cur = Image.new('RGBA', (SHEET, SHEET), (0, 0, 0, 0)); s.sheets.append(s.cur)
        s.x = s.y = s.rowh = 0; s.usedh = 0
    def add(s, im):
        w, h = im.size
        if s.x + w > SHEET: s.x = 0; s.y += s.rowh + 1; s.rowh = 0
        if s.y + h > SHEET: s.trim(); s.new()
        s.cur.paste(im, (s.x, s.y)); pos = (len(s.sheets) - 1, s.x, s.y)
        s.x += w + 1; s.rowh = max(s.rowh, h); s.usedh = max(s.usedh, s.y + h)
        return pos
    def trim(s):
        s.sheets[-1] = s.cur.crop((0, 0, SHEET, max(1, s.usedh)))
    def done(s):
        s.trim(); return s.sheets

def unpremul(rgba):
    # os dados originais vêm em ordem B,G,R (DIB do Windows): trocar para R,G,B
    a = rgba[..., 3:4].astype(np.float32)
    rgb = rgba[..., 2::-1].astype(np.float32)
    out = np.where(a > 0, np.clip(rgb * 255.0 / np.maximum(a, 1), 0, 255), 0)
    return np.concatenate([out.astype(np.uint8), rgba[..., 3:4]], axis=2)

def pack_images(imgs):
    """shelf por altura decrescente; devolve folhas e posicoes [sheet,x,y]"""
    order = sorted(range(len(imgs)), key=lambda i: (-imgs[i].size[1], -imgs[i].size[0]))
    shelves = []  # por folha: lista de [y, h, x]
    sheets_h = []; placed = [None] * len(imgs)
    for i in order:
        w, h = imgs[i].size
        done = False
        for si, sh in enumerate(shelves):
            for row in sh:
                if h <= row[1] and row[2] + w <= SHEET:
                    placed[i] = (si, row[2], row[0]); row[2] += w + 1; done = True; break
            if done: break
            top = sheets_h[si]
            if top + h <= SHEET:
                sh.append([top, h, w + 1]); placed[i] = (si, 0, top); sheets_h[si] = top + h + 1; done = True; break
        if not done:
            shelves.append([[0, h, w + 1]]); sheets_h.append(h + 1); placed[i] = (len(shelves) - 1, 0, 0)
    sheets = []
    for si, sh in enumerate(shelves):
        W = max(r[2] - 1 for r in sh); H = sheets_h[si] - 1
        sheets.append(Image.new('RGBA', (max(1, W), max(1, H)), (0, 0, 0, 0)))
    for i, (si, x, y) in enumerate(placed):
        sheets[si].paste(imgs[i], (x, y))
    return sheets, placed

def convert_videos(vf, outdir, tag):
    vids = parse_video_file(open(vf, 'rb').read())
    seen = {}; imgs = []
    jv = []
    for v in vids:
        layers = []
        for L in v['layers']:
            imgids = []
            for im in L['images']:
                if not im['bw'] or not im['bh']: imgids.append(-1); continue
                key = hashlib.md5(im['rgba'] + struct.pack('<II', im['bw'], im['bh'])).digest()
                if key not in seen:
                    a = np.frombuffer(im['rgba'], np.uint8).reshape(im['bh'], im['bw'], 4)
                    seen[key] = len(imgs); imgs.append(Image.fromarray(unpremul(a), 'RGBA'))
                imgids.append(seen[key])
            fr = []
            for f in L['frames']:
                img = -1 if f['img'] == 65535 or f['img'] >= len(imgids) else imgids[f['img']]
                fr.append([f['rect'][0], f['rect'][1], img, f['dur']])
            layers.append(fr)
        ticks = max([sum(f[3] for f in l) for l in layers] + [len(v['C'])])
        pause = [i for i, c in enumerate(v['C']) if c]
        jv.append({'ticks': ticks, 'pause': pause, 'layers': layers})
    sheets, placed = pack_images(imgs) if imgs else ([], [])
    atlas = [[p[0], p[1], p[2], im.size[0], im.size[1]] for p, im in zip(placed, imgs)]
    names = []
    for i, sh in enumerate(sheets):
        n = '%s_%d.webp' % (tag, i)
        sh.save(os.path.join(outdir, n), 'WEBP', **SPRITE_WEBP)
        names.append(n)
    return {'sheets': names, 'atlas': atlas, 'videos': jv}

def bg_file(sdir, bg):
    for cand in (bg + '.RGB.C6', bg.upper() + '.RGB.C6'):
        p = os.path.join(sdir, cand)
        if os.path.exists(p): return p
    m = glob.glob(glob.escape(sdir) + '/*.RGB.C6')
    return m[0] if len(m) == 1 else None

def convert_scenario(job):
    idx, sn = job
    sdir = os.path.join(RAW, 'SCENARIO[%s]' % sn.upper())
    outdir = os.path.join(OUT, 's%d' % idx); os.makedirs(outdir, exist_ok=True)
    sf = glob.glob(glob.escape(sdir) + '/*.SCENARIO.AUTHOR')[0]
    s = scenario(open(sf, 'rb').read())
    j = {'name': s['name'], 'vars': [jvar(v) for v in s['vars']],
         'handlers': [jhandler(h) for h in s['handlers']], 'audios': [], 'sprites': [], 'bg': None}
    bf = bg_file(sdir, s['bg']) if s['bg'] else None
    if bf:
        rgb = np.ascontiguousarray(read_c6(open(bf, 'rb').read())[..., ::-1])
        Image.fromarray(rgb, 'RGB').save(os.path.join(outdir, 'bg.webp'), 'WEBP', **BG_WEBP)
        j['bg'] = 'bg.webp'
    elif s['bg']:
        print('!! bg nao encontrado', sn, s['bg'])
    sa = audio_file(os.path.join(sdir, s['name'].upper() + '.AUDIO.AUTHOR'))
    if len(sa) != len(s['audios']): print('!! audio count', sn, len(sa), len(s['audios']))
    for k, name in enumerate(s['audios']):
        if k < len(sa):
            fn = 'sa%d.mp3' % k; dur = write_mp3(sa[k], os.path.join(outdir, fn))
            j['audios'].append({'n': name, 'f': fn, 'd': dur})
        else: j['audios'].append({'n': name, 'f': None, 'd': 0})
    for si, sp in enumerate(s['sprites']):
        js = {'name': sp['name'], 'z': sp['x24'], 'vars': [jvar(v) for v in sp['vars']],
              'handlers': [jhandler(h) for h in sp['handlers']], 'rect': sp['tail'][:4], 'tail': sp['tail'][4],
              'audios': [], 'videos': [], 'sheets': [], 'atlas': []}
        base = os.path.join(sdir, sp['name'].upper())
        aa = audio_file(base + '.AUDIO.AUTHOR')
        if len(aa) != len(sp['audios']): print('!! audio count', sn, sp['name'], len(aa), len(sp['audios']))
        for k, name in enumerate(sp['audios']):
            if k < len(aa):
                fn = 'p%d_a%d.mp3' % (si, k); dur = write_mp3(aa[k], os.path.join(outdir, fn))
                js['audios'].append({'n': name, 'f': fn, 'd': dur})
            else: js['audios'].append({'n': name, 'f': None, 'd': 0})
        if sp['videos']:
            cv = convert_videos(base + '.VIDEO.RGB.AUTHOR', outdir, 'p%d' % si)
            if len(cv['videos']) != len(sp['videos']): print('!! video count', sn, sp['name'])
            for name, v in zip(sp['videos'], cv['videos']): v['n'] = name
            js['videos'] = cv['videos']; js['sheets'] = cv['sheets']; js['atlas'] = cv['atlas']
        j['sprites'].append(js)
    jdump(j, os.path.join(outdir, 'scene.json'))
    return sn

def main():
    os.makedirs(OUT, exist_ok=True)
    ad = adventure(open(os.path.join(RAW, 'CRUNCH.ADVENTURE.AUTHOR'), 'rb').read())
    adir = os.path.join(OUT, 'adv'); os.makedirs(adir, exist_ok=True)
    ja = {'name': ad['name'], 'start': jref(ad['start']), 'scenarios': ad['scenarios'],
          'vars': [jvar(v) for v in ad['vars']], 'handlers': [jhandler(h) for h in ad['handlers']], 'audios': []}
    jobs = [(i, n) for i, n in enumerate(ad['scenarios']) if not ONLY or n in ONLY]
    with Pool(4) as pool:
        res = pool.imap_unordered(convert_scenario, jobs)
        if not ONLY or 'ADV' in ONLY:
            aa = audio_file(os.path.join(RAW, 'CRUNCH.AUDIO.AUTHOR'))
            print('adv audio', len(aa), len(ad['audios']))
            for k, name in enumerate(ad['audios']):
                fn = 'a%d.mp3' % k; dur = write_mp3(aa[k], os.path.join(adir, fn))
                ja['audios'].append({'n': name, 'f': 'adv/' + fn, 'd': dur})
            jdump(ja, os.path.join(OUT, 'adventure.json'))
        for sn in res: print('ok', sn, flush=True)

if __name__ == '__main__':
    main()
