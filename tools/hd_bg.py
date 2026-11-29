# Fundos em HD (2x) com Real-ESRGAN anime 6B: lê o fundo cru (C6), amplia 4x e reduz para 1280x960
import sys, os, glob, json, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__)); sys.path.insert(0, '/tmp/claude-0/aiwork')
from crunchfmt import read_c6
import esr
RAW, OUT, MODEL = sys.argv[1:4]
pass
adv = json.load(open('/home/user/crunch/web/data/adventure.json'))
for i, sn in enumerate(adv['scenarios']):
    dst = os.path.join(OUT, 's%d.png' % i)
    if os.path.exists(dst): continue
    sdir = os.path.join(RAW, 'SCENARIO[%s]' % sn.upper())
    sc = json.load(open('/home/user/crunch/web/data/s%d/scene.json' % i))
    if not sc.get('bg'): continue
    m = glob.glob(glob.escape(sdir) + '/*.RGB.C6')
    cands = [p for p in m]
    if not cands: print('sem fundo', sn); continue
    # mesmo critério do convert.py: o fundo convertido é o que bate com bg.webp
    ref = np.array(Image.open('/home/user/crunch/web/data/s%d/bg.webp' % i).convert('RGB')).astype(int)
    best = min(cands, key=lambda p: np.abs(np.ascontiguousarray(read_c6(open(p, 'rb').read())[..., ::-1]).astype(int) - ref).mean() if read_c6(open(p, 'rb').read()).shape[:2] == ref.shape[:2] else 1e9)
    rgb = np.ascontiguousarray(read_c6(open(best, 'rb').read())[..., ::-1])
    up = esr.upscale_onnx(rgb, MODEL)
    Image.fromarray(up).resize((rgb.shape[1] * 2, rgb.shape[0] * 2), Image.LANCZOS).save(dst)
    print('ok', i, sn, flush=True)
