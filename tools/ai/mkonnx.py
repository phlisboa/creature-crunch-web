# Monta os modelos Real-ESRGAN em ONNX a partir dos pesos (sem torch)
import sys, numpy as np, onnx
from onnx import helper as H, numpy_helper as N, TensorProto as T
sys.path.insert(0, '/tmp/claude-0/aiwork'); import esr

def srvgg(P, path):
    nodes, inits = [], []
    n = max(int(k.split('.')[1]) for k in P) + 1
    cur = 'x'
    for i in range(n):
        w = P[f'body.{i}.weight']
        if w.ndim == 4:
            inits += [N.from_array(w, f'w{i}'), N.from_array(P[f'body.{i}.bias'], f'b{i}')]
            nodes.append(H.make_node('Conv', [cur, f'w{i}', f'b{i}'], [f'c{i}'], pads=[1, 1, 1, 1])); cur = f'c{i}'
        else:
            inits.append(N.from_array(w.reshape(-1, 1, 1), f'a{i}'))
            nodes.append(H.make_node('PRelu', [cur, f'a{i}'], [f'p{i}'])); cur = f'p{i}'
    nodes.append(H.make_node('DepthToSpace', [cur], ['ds'], blocksize=4, mode='CRD'))
    inits.append(N.from_array(np.array([1, 1, 4, 4], np.float32), 'sc')); inits.append(N.from_array(np.array([], np.float32), 'roi'))
    nodes.append(H.make_node('Resize', ['x', 'roi', 'sc'], ['base'], mode='nearest'))
    nodes.append(H.make_node('Add', ['ds', 'base'], ['y']))
    g = H.make_graph(nodes, 'srvgg', [H.make_tensor_value_info('x', T.FLOAT, [1, 3, None, None])], [H.make_tensor_value_info('y', T.FLOAT, [1, 3, None, None])], inits)
    onnx.save(H.make_model(g, opset_imports=[H.make_opsetid('', 13)], ir_version=8), path)

def rrdb(P, path):
    nodes, inits = [], []; cnt = [0]
    def conv(x, name, act=False):
        cnt[0] += 1; o = f't{cnt[0]}'
        inits.extend([N.from_array(P[name + '.weight'], name + '.w'), N.from_array(P[name + '.bias'], name + '.b')])
        nodes.append(H.make_node('Conv', [x, name + '.w', name + '.b'], [o], pads=[1, 1, 1, 1]))
        if act:
            cnt[0] += 1; o2 = f't{cnt[0]}'; nodes.append(H.make_node('LeakyRelu', [o], [o2], alpha=.2)); return o2
        return o
    def op(t, ins, **kw):
        cnt[0] += 1; o = f't{cnt[0]}'; nodes.append(H.make_node(t, ins, [o], **kw)); return o
    inits.append(N.from_array(np.array(.2, np.float32), 'k02'))
    nb = len({k.split('.')[1] for k in P if k.startswith('body.')})
    feat = conv('x', 'conv_first'); body = feat
    for i in range(nb):
        x0 = body
        for r in range(1, 4):
            pre = f'body.{i}.rdb{r}.'; xs = [body]
            for c in range(1, 5):
                xs.append(conv(op('Concat', xs, axis=1) if len(xs) > 1 else xs[0], pre + f'conv{c}', True))
            x5 = conv(op('Concat', xs, axis=1), pre + 'conv5')
            body = op('Add', [op('Mul', [x5, 'k02']), body])
        body = op('Add', [op('Mul', [body, 'k02']), x0])
    feat = op('Add', [feat, conv(body, 'conv_body')])
    inits.append(N.from_array(np.array([1, 1, 2, 2], np.float32), 'sc2')); inits.append(N.from_array(np.array([], np.float32), 'roi'))
    feat = conv(op('Resize', [feat, 'roi', 'sc2'], mode='nearest'), 'conv_up1', True)
    feat = conv(op('Resize', [feat, 'roi', 'sc2'], mode='nearest'), 'conv_up2', True)
    out = conv(conv(feat, 'conv_hr', True), 'conv_last')
    nodes.append(H.make_node('Identity', [out], ['y']))
    g = H.make_graph(nodes, 'rrdb', [H.make_tensor_value_info('x', T.FLOAT, [1, 3, None, None])], [H.make_tensor_value_info('y', T.FLOAT, [1, 3, None, None])], inits)
    onnx.save(H.make_model(g, opset_imports=[H.make_opsetid('', 13)], ir_version=8), path)

srvgg(esr.load_pth('/tmp/claude-0/ai/animevideov3.pth'), '/tmp/claude-0/ai/animevideov3.onnx')
rrdb(esr.load_pth('/tmp/claude-0/ai/anime6b.pth'), '/tmp/claude-0/ai/anime6b.onnx')
print('ok')
