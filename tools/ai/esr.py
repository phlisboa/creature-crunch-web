# Real-ESRGAN (RRDBNet) em numpy puro: lê o .pth sem torch e roda em CPU por blocos
import zipfile, pickle, numpy as np, sys, time
from PIL import Image

def load_pth(path):
    z = zipfile.ZipFile(path); names = z.namelist(); root = names[0].split('/')[0]
    class Storage:
        def __init__(s, dtype, key): s.dtype, s.key = dtype, key
    def rebuild(storage, offset, size, stride, *a):
        buf = np.frombuffer(z.read(f'{root}/data/{storage.key}'), dtype=storage.dtype)
        n = int(np.prod(size)) if size else 1
        return np.lib.stride_tricks.as_strided(buf[offset:], shape=size, strides=[x * buf.itemsize for x in stride]).copy() if n else np.zeros(size, storage.dtype)
    class U(pickle.Unpickler):
        def find_class(s, mod, name):
            if name == '_rebuild_tensor_v2': return rebuild
            if name in ('FloatStorage',): return np.float32
            if name == 'HalfStorage': return np.float16
            if name == 'OrderedDict': import collections; return collections.OrderedDict
            return super().find_class(mod, name)
        def persistent_load(s, pid):
            _, st, key, loc, n = pid
            dt = st if isinstance(st, type) else np.float32
            return Storage(dt, key)
    d = U(z.open(f'{root}/data.pkl')).load()
    d = d.get('params_ema', d.get('params', d))
    return {k: v.astype(np.float32) for k, v in d.items()}

def conv(x, w, b):  # x: C,H,W ; w: O,C,3,3
    C, H, W = x.shape; O = w.shape[0]
    p = np.pad(x, ((0, 0), (1, 1), (1, 1)), mode='constant')
    out = np.zeros((O, H, W), np.float32) + b[:, None, None]
    wm = w.reshape(O, C, 9)
    k = 0
    for dy in range(3):
        for dx in range(3):
            out += np.tensordot(wm[:, :, k], p[:, dy:dy + H, dx:dx + W], axes=(1, 0)); k += 1
    return out

lrelu = lambda x: np.where(x > 0, x, 0.2 * x)

def rrdbnet(img, P, nb):
    feat = conv(img, P['conv_first.weight'], P['conv_first.bias'])
    body = feat
    for i in range(nb):
        x0 = body
        for r in range(1, 4):
            pre = f'body.{i}.rdb{r}.'
            xs = [body]
            for c in range(1, 5):
                xs.append(lrelu(conv(np.concatenate(xs, 0), P[pre + f'conv{c}.weight'], P[pre + f'conv{c}.bias'])))
            x5 = conv(np.concatenate(xs, 0), P[pre + 'conv5.weight'], P[pre + 'conv5.bias'])
            body = x5 * 0.2 + body
        body = body * 0.2 + x0
    feat = feat + conv(body, P['conv_body.weight'], P['conv_body.bias'])
    up = lambda t: t.repeat(2, 1).repeat(2, 2)
    feat = lrelu(conv(up(feat), P['conv_up1.weight'], P['conv_up1.bias']))
    feat = lrelu(conv(up(feat), P['conv_up2.weight'], P['conv_up2.bias']))
    return conv(lrelu(conv(feat, P['conv_hr.weight'], P['conv_hr.bias'])), P['conv_last.weight'], P['conv_last.bias'])

def upscale(rgb, P, nb, tile=128, pad=10):
    H, W, _ = rgb.shape; x = rgb.transpose(2, 0, 1).astype(np.float32) / 255
    out = np.zeros((3, H * 4, W * 4), np.float32)
    for y0 in range(0, H, tile):
        for x0 in range(0, W, tile):
            ya, yb, xa, xb = max(0, y0 - pad), min(H, y0 + tile + pad), max(0, x0 - pad), min(W, x0 + tile + pad)
            r = rrdbnet(x[:, ya:yb, xa:xb], P, nb)
            ty, tx = (y0 - ya) * 4, (x0 - xa) * 4
            h, w = (min(H, y0 + tile) - y0) * 4, (min(W, x0 + tile) - x0) * 4
            out[:, y0 * 4:y0 * 4 + h, x0 * 4:x0 * 4 + w] = r[:, ty:ty + h, tx:tx + w]
    return (np.clip(out, 0, 1).transpose(1, 2, 0) * 255 + .5).astype(np.uint8)

if __name__ == '__main__':
    model, src, dst = sys.argv[1:4]
    P = load_pth(model); nb = len({k.split('.')[1] for k in P if k.startswith('body.')})
    im = np.array(Image.open(src).convert('RGB'))
    t = time.time(); o = upscale(im, P, nb); print('nb', nb, 'tempo', round(time.time() - t, 1), 's')
    Image.fromarray(o).save(dst)

def srvgg(img, P):
    n = max(int(k.split('.')[1]) for k in P) + 1
    x = img
    i = 0
    while i < n:
        w = P[f'body.{i}.weight']
        if w.ndim == 4:
            x = conv(x, w, P[f'body.{i}.bias'])
        else:
            a = w[:, None, None]; x = np.where(x > 0, x, a * x)
        i += 1
    C, H, W = x.shape; r = 4
    out = x.reshape(3, r, r, H, W).transpose(0, 3, 1, 4, 2).reshape(3, H * r, W * r)
    return out + img.repeat(r, 1).repeat(r, 2)

def upscale_fast(rgb, P, tile=160, pad=8):
    H, W, _ = rgb.shape; x = rgb.transpose(2, 0, 1).astype(np.float32) / 255
    out = np.zeros((3, H * 4, W * 4), np.float32)
    for y0 in range(0, H, tile):
        for x0 in range(0, W, tile):
            ya, yb, xa, xb = max(0, y0 - pad), min(H, y0 + tile + pad), max(0, x0 - pad), min(W, x0 + tile + pad)
            r = srvgg(x[:, ya:yb, xa:xb], P)
            ty, tx = (y0 - ya) * 4, (x0 - xa) * 4
            h, w = (min(H, y0 + tile) - y0) * 4, (min(W, x0 + tile) - x0) * 4
            out[:, y0 * 4:y0 * 4 + h, x0 * 4:x0 * 4 + w] = r[:, ty:ty + h, tx:tx + w]
    return (np.clip(out, 0, 1).transpose(1, 2, 0) * 255 + .5).astype(np.uint8)

_S = {}
def upscale_onnx(rgb, model, tile=256, pad=10):
    import onnxruntime as ort
    if model not in _S:
        o = ort.SessionOptions(); o.intra_op_num_threads = 4
        _S[model] = ort.InferenceSession(model, o, providers=['CPUExecutionProvider'])
    s = _S[model]
    H, W = rgb.shape[:2]; x = rgb.transpose(2, 0, 1).astype(np.float32)[None] / 255
    out = np.zeros((3, H * 4, W * 4), np.float32)
    for y0 in range(0, H, tile):
        for x0 in range(0, W, tile):
            ya, yb, xa, xb = max(0, y0 - pad), min(H, y0 + tile + pad), max(0, x0 - pad), min(W, x0 + tile + pad)
            r = s.run(None, {'x': np.ascontiguousarray(x[:, :, ya:yb, xa:xb])})[0][0]
            ty, tx = (y0 - ya) * 4, (x0 - xa) * 4
            h, w = (min(H, y0 + tile) - y0) * 4, (min(W, x0 + tile) - x0) * 4
            out[:, y0 * 4:y0 * 4 + h, x0 * 4:x0 * 4 + w] = r[:, ty:ty + h, tx:tx + w]
    return (np.clip(out, 0, 1).transpose(1, 2, 0) * 255 + .5).astype(np.uint8)
