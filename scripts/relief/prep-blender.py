"""Готовит данные для сцены Blender из out/height.npy и масок."""
import json, os, sys, math
import numpy as np
from PIL import Image, ImageFilter

S = sys.argv[1]
O = os.path.join(S, 'out')
f = json.load(open(os.path.join(O, 'frame.json')))
H = np.load(os.path.join(O, 'height.npy'))
russia = Image.open(os.path.join(O, 'russia.png'))
land = Image.open(os.path.join(O, 'land.png'))
PX = f['px']

def gblur(a, sigma):
    """Гауссово размытие float-массива (раздельная свёртка)."""
    r = int(sigma * 3) + 1
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2); k /= k.sum()
    a = np.pad(a, r, mode='edge')
    a = np.apply_along_axis(lambda v: np.convolve(v, k, 'valid'), 0, a)
    return np.apply_along_axis(lambda v: np.convolve(v, k, 'valid'), 1, a).astype(np.float32)

def crop_units(img_or_arr, x0, y0, x1, y1):
    """Вырезает прямоугольник в единицах карты."""
    a = int((x0 - f['x0']) * PX); b = int((y0 - f['y0']) * PX)
    c = int((x1 - f['x0']) * PX); d = int((y1 - f['y0']) * PX)
    if isinstance(img_or_arr, np.ndarray):
        return img_or_arr[b:d, a:c]
    return img_or_arr.crop((a, b, c, d))

# --- плато России: сетка 1 единица карты, с запасом 8 единиц ----------------------
RX0, RY0, RX1, RY1 = -8, -8, 1608, 892
hr = crop_units(H, RX0, RY0, RX1, RY1)
mr = np.asarray(crop_units(russia, RX0, RY0, RX1, RY1)).astype(np.float32) / 255
# высота плавно сходит к краю плиты, чтобы у гор на границе не было щели
blur = np.asarray(Image.fromarray((mr * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6 * PX))).astype(np.float32) / 255
taper = np.clip((blur - 0.5) / 0.35, 0, 1)
taper = taper * taper * (3 - 2 * taper)
# лёгкое сглаживание высот: на таком масштабе шум тайлов не нужен
hs = gblur(hr.astype(np.float32), 0.6 * PX)
top = hs * taper
# в сетку 1 единица = 2 пикселя: берём каждый второй
top_grid = top[::2, ::2]
np.save(os.path.join(O, 'top_grid.npy'), top_grid.astype(np.float32))
print('top grid', top_grid.shape)

# маска России для прозрачности верхнего рельефа (полное разрешение)
crop_units(russia, RX0, RY0, RX1, RY1).save(os.path.join(O, 'top_alpha.png'))

# --- изолинии постоянной толщины ------------------------------------------------------
def contours(h, step, width_px):
    gy, gx = np.gradient(h)
    g = np.hypot(gx, gy) + 1e-3
    d = (h / step) % 1.0
    d = np.minimum(d, 1 - d) * step  # расстояние до ближайшей изолинии по высоте, м
    dist = d / g  # то же в пикселях
    line = np.clip(1 - dist / width_px, 0, 1)
    line[h < step * 0.5] = 0
    return line

c1 = contours(hs, 500.0, 0.9)
c2 = contours(hs, 1500.0, 1.2)
cont = np.maximum(c1 * 0.5, c2)
Image.fromarray((cont * 255).astype(np.uint8)).save(os.path.join(O, 'top_contours.png'))

# цвет по высоте считаем в шейдере, но высоту отдаём и текстурой (для плавности)
hn = np.clip(hs / 4000.0, 0, 1)
Image.fromarray((hn * 65535).astype(np.uint16)).save(os.path.join(O, 'top_height16.png'))

# --- земля вокруг: весь кадр, сетка 2 единицы ----------------------------------------
g = H[::4, ::4]
np.save(os.path.join(O, 'ground_grid.npy'), g.astype(np.float32))
land.save(os.path.join(O, 'ground_land.png'))
print('ground grid', g.shape)

# --- контур России для плиты ------------------------------------------------------------
geo = json.load(open(os.path.join(S, 'geo.json'), encoding='utf-8'))
ru = next(l for l in geo['lands'] if l.get('id') == '643')
rings = []
for poly in ru['polys']:
    ring = poly[0]
    xs = [p[0] for p in ring]; ys = [p[1] for p in ring]
    if (max(xs) - min(xs)) * (max(ys) - min(ys)) < 6:
        continue
    # прореживаем точки ближе 0.6 единицы
    out = [ring[0]]
    for p in ring[1:]:
        if math.hypot(p[0] - out[-1][0], p[1] - out[-1][1]) >= 0.6:
            out.append(p)
    if len(out) >= 4:
        rings.append(out)
json.dump({'rings': rings, 'top': [RX0, RY0, RX1, RY1], 'frame': f}, open(os.path.join(O, 'slab.json'), 'w'))
print('rings', len(rings), sum(len(r) for r in rings))
