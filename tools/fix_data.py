# Correções de roteiro aplicadas aos scene.json (PT e EN), para bugs do jogo original que o port herdava.
import json, sys, os
D = sys.argv[1]
adv = json.load(open(os.path.join(D, 'adventure.json')))
def scene(n):
    p = os.path.join(D, 's%d' % adv['scenarios'].index(n), 'scene.json'); return p, json.load(open(p))
def save(p, s): json.dump(s, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
def sprite(s, n): return next(x for x in s['sprites'] if x['name'] == n)
def handler(o, n): return next(x for x in o['handlers'] if x['n'] == n)

# 1) Foyer (chefe): na versão em inglês o vídeo "Western" não tem a pausa final -> o jogo trava com a caixa de areia
p, s = scene('Foyer')
for v in sprite(s, 'Dogs')['videos']:
    if v['n'] == 'Western' and not v['pause']: v['pause'] = [v['ticks'] - 1]; print('Foyer: pausa final no Western')
save(p, s)

# 2) Piscina, entrada pelo escorregador depois do guardião: o cursor voltava assim que o Wesley caía na água,
#    com ele ainda andando até a posição; um clique nessa hora duplicava o Wesley. Agora volta quando ele chega.
p, s = scene('Pool')
h = handler(sprite(s, 'Entrance'), 'ChuteEntrance')
m = [x for x in h['msgs'] if x['h']['n'] == 'ShowCursor'][-1]
r = m['p']['AfterVideoChannel'].get('r', {})
if r.get('n') == 'VideoChannel':
    m['p']['AfterVideoChannel'] = {'r': {'k': 'Local', 't': 2, 'n': 'FromPoolToHP', 'i': [l['n'] for l in h['locals']].index('FromPoolToHP')}}
    print('Piscina: cursor só depois do Wesley chegar (escorregador)')
save(p, s)
