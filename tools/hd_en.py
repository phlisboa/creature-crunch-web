# HD da versão em inglês: reaproveita o HD do português onde a imagem é idêntica e usa a IA só no que mudou
import sys, os, json, shutil, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__)); sys.path.insert(0, '/tmp/claude-0/aiwork')
PT, EN = sys.argv[1:3]
SPR, BGM = '/tmp/claude-0/ai/animevideov3.onnx', '/tmp/claude-0/ai/anime6b.onnx'
sys.argv = [sys.argv[0], EN, '/tmp/none', SPR]
import importlib.util
spec = importlib.util.spec_from_file_location('hs', os.path.join(os.path.dirname(__file__), 'hd_sprites_lib.py'))
hs = importlib.util.module_from_spec(spec); spec.loader.exec_module(hs)
import esr
same = lambda a, b: os.path.exists(b) and (lambda x, y: x.shape == y.shape and (x == y).all())(np.asarray(Image.open(a)), np.asarray(Image.open(b)))
adv = json.load(open(os.path.join(EN, 'adventure.json')))
for i, n in enumerate(adv['scenarios']):
    e, p = os.path.join(EN, 's%d' % i), os.path.join(PT, 's%d' % i)
    sc = json.load(open(os.path.join(e, 'scene.json')))
    if sc.get('bg'):
        if same(os.path.join(e, 'bg.webp'), os.path.join(p, 'bg.webp')): shutil.copy(os.path.join(p, 'bg@2x.webp'), os.path.join(e, 'bg@2x.webp'))
        else:
            rgb = np.array(Image.open(os.path.join(e, 'bg.webp')).convert('RGB'))
            up = esr.upscale_onnx(rgb, BGM)
            Image.fromarray(up).resize((rgb.shape[1] * 2, rgb.shape[0] * 2), Image.LANCZOS).save(os.path.join(e, 'bg@2x.webp'), 'WEBP', quality=92, method=6)
            print('IA fundo', i, n, flush=True)
    for sp in sc['sprites']:
        for si, sname in enumerate(sp['sheets']):
            dst = os.path.join(e, sname.replace('.webp', '@2x.webp'))
            if same(os.path.join(e, sname), os.path.join(p, sname)): shutil.copy(os.path.join(p, sname.replace('.webp', '@2x.webp')), dst); continue
            sheet = np.array(Image.open(os.path.join(e, sname)).convert('RGBA'))
            out = np.zeros((sheet.shape[0] * 2, sheet.shape[1] * 2, 4), np.uint8)
            for (sj, x, y, w, h) in sp['atlas']:
                if sj == si: out[y * 2:(y + h) * 2, x * 2:(x + w) * 2] = hs.hd(sheet[y:y + h, x:x + w])
            Image.fromarray(out, 'RGBA').save(dst, 'WEBP', quality=90, method=5, alpha_quality=100)
            print('IA sprites', i, n, sname, flush=True)
    sc['hd'] = 1
    with open(os.path.join(e, 'scene.json'), 'w', encoding='utf-8') as fo: json.dump(sc, fo, ensure_ascii=False, separators=(',', ':'))
print('fim')
