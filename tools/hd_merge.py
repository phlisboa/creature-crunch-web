# Junta a arte HD em data/: sN/bg@2x.webp + sprites @2x e marca "hd":1 no scene.json
import sys, os, json, shutil
from PIL import Image
DATA, HD = sys.argv[1:3]
adv = json.load(open(os.path.join(DATA, 'adventure.json'))); n = 0
for i in range(len(adv['scenarios'])):
    sd, hs = os.path.join(DATA, 's%d' % i), os.path.join(HD, 'sprites', 's%d' % i)
    js = os.path.join(sd, 'scene.json'); sc = json.load(open(js))
    if sc.get('hd') or not os.path.exists(os.path.join(hs, 'done')): continue
    bgp = os.path.join(HD, 'bg', 's%d.png' % i)
    if sc.get('bg') and not os.path.exists(bgp): continue
    if sc.get('bg'): Image.open(bgp).save(os.path.join(sd, 'bg@2x.webp'), 'WEBP', quality=92, method=6)
    for f in os.listdir(hs):
        if f.endswith('@2x.webp'): shutil.copy(os.path.join(hs, f), os.path.join(sd, f))
    sc['hd'] = 1
    with open(js, 'w', encoding='utf-8') as fo: json.dump(sc, fo, ensure_ascii=False, separators=(',', ':'))
    n += 1; print('hd', i, adv['scenarios'][i])
print('total', n)
