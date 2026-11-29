# Acrescenta aos scene.json as "caixas de clique" editadas pelo autor (array B do video),
# usadas pelo PIXRUN quando diferem do retangulo calculado da imagem (array A).
import sys, os, json, glob
sys.path.insert(0, os.path.dirname(__file__))
from crunchfmt import parse_video_file
RAW, OUT = sys.argv[1], sys.argv[2]
stats = [0, 0]
for sj in sorted(glob.glob(OUT + '/s*/scene.json')):
    d = json.load(open(sj)); sdir = None
    cands = [p for p in glob.glob(RAW + '/SCENARIO[[]*') if os.path.basename(p)[9:-1] == d['name'].upper()]
    if not cands: print('!! sem raw', d['name']); continue
    sdir = cands[0]; changed = False
    for sp in d['sprites']:
        if not sp['videos']: continue
        vs = parse_video_file(open(os.path.join(sdir, sp['name'].upper() + '.VIDEO.RGB.AUTHOR'), 'rb').read())
        for jv, v in zip(sp['videos'], vs):
            runs = []
            for t, (a, b) in enumerate(zip(v['A'], v['B'])):
                if a[:4] == b[:4]: continue
                r = list(b[:4])
                if runs and runs[-1][1] == t - 1 and runs[-1][2:] == r: runs[-1][1] = t
                else: runs.append([t, t] + r)
            if runs: jv['hot'] = runs; stats[0] += 1; changed = True
            elif 'hot' in jv: del jv['hot']; changed = True
            stats[1] += 1
    if changed:
        with open(sj + '.tmp', 'w') as f: json.dump(d, f, separators=(',', ':'))
        os.replace(sj + '.tmp', sj)
print('videos com caixa propria: %d de %d' % tuple(stats))
