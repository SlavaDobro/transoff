"""Последний шаг: обрезает рендер, сохраняет webp для сайта и src/lib/map/relief.json с экранными координатами.

python scripts/relief/finish.py <рабочая папка> <папка проекта>
"""
import json, os, sys
import numpy as np
from PIL import Image

S, P = sys.argv[1], sys.argv[2]

# --- обрезка по непрозрачной части рендера (края кадра не учитываем: там бывает шум) ----------
im = Image.open(os.path.join(S, 'render', 'russia.png')).convert('RGBA')
W, H = im.size
a = np.asarray(im.getchannel('A')).copy()
a[:4, :] = 0; a[-4:, :] = 0; a[:, :4] = 0; a[:, -4:] = 0
ys, xs = np.nonzero(a > 40)
pad = 40
x0, y0 = max(0, xs.min() - pad), max(0, ys.min() - pad)
x1, y1 = min(W, xs.max() + pad), min(H, ys.max() + pad)
c = im.crop((x0, y0, x1, y1)); cw, ch = c.size

out_dir = os.path.join(P, 'static', 'map')
os.makedirs(out_dir, exist_ok=True)
c.save(os.path.join(out_dir, 'russia-2400.webp'), 'WEBP', quality=82, method=6)
c.resize((1400, round(1400 * ch / cw)), Image.LANCZOS).save(os.path.join(out_dir, 'russia-1400.webp'), 'WEBP', quality=82, method=6)
c.resize((800, round(800 * ch / cw)), Image.LANCZOS).save(os.path.join(out_dir, 'russia-800.webp'), 'WEBP', quality=80, method=6)

# --- координаты из overlay.json (доли кадра рендера) -> пиксели обрезанной картинки ------------
d = json.load(open(os.path.join(S, 'out', 'overlay.json'), encoding='utf-8'))
r = lambda v: round(float(v), 1)
def px(p): return r(p[0] * W - x0), r(p[1] * H - y0)

def path(pts, step=1, close=False):
    if step > 1:
        pts = pts[::step] + ([] if (len(pts) - 1) % step == 0 else [pts[-1]])
    s = 'M' + ' L'.join('%s,%s' % px(p) for p in pts)
    return s + ('Z' if close else '')

ov, city = d['overview'], d['city']
data = {
    'size': [cw, ch],
    'cities': [{'id': c_['id'], 'name': c_['name'], 'tier': c_['tier'], 'kind': c_['kind'],
                'x': px(c_['p'])[0], 'y': px(c_['p'])[1]} for c_ in ov['cities']],
    'arcs': {m: [{'to': a_['to'], 'd': path(a_['pts'], 2)} for a_ in arcs] for m, arcs in ov['arcs'].items()},
    'scheme': {
        'rings': [{'name': k, 'd': path(v, 1, True)} for k, v in city['rings'].items()],
        'highways': [{'name': h['name'], 'd': path(h['pts']), 'end': list(px(h['pts'][-1]))} for h in city['highways']],
        'towns': [{'id': t['id'], 'name': t['name'], 'tier': t['tier'],
                   'x': px(t['p'])[0], 'y': px(t['p'])[1]} for t in city['towns']],
    },
}
s = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
open(os.path.join(P, 'src', 'lib', 'map', 'relief.json'), 'w', encoding='utf-8').write(s)
print('crop', tuple(int(v) for v in (x0, y0, x1, y1)), 'size', cw, ch, 'json', len(s) // 1024, 'KB')
