"""Рельеф России и соседей в проекции карты сайта (conicEqualArea, rotate -100, parallels 50/70).

На выходе в папке out:
  height.npy   — высоты в метрах (float32), море = 0
  russia.png   — маска России (8 бит, сглаженная)
  land.png     — маска суши всех стран
  frame.json   — границы кадра в координатах карты и масштаб
"""
import json, math, sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

S = sys.argv[1]
geo = json.load(open(os.path.join(S, 'geo.json'), encoding='utf-8'))
out = os.path.join(S, 'out')
os.makedirs(out, exist_ok=True)

# кадр в единицах карты (Россия занимает 0..1600 × 0..884)
X0, X1, Y0, Y1 = -320.0, 1920.0, -220.0, 1120.0
PX = 2.0  # пикселей на единицу карты
W = int((X1 - X0) * PX)
H = int((Y1 - Y0) * PX)
print('size', W, H)

# --- обратная проекция ---------------------------------------------------------
k = geo['scale']; tx, ty = geo['translate']
p0, p1 = [math.radians(v) for v in geo['parallels']]
sy0 = math.sin(p0)
n = (sy0 + math.sin(p1)) / 2
c = 1 + sy0 * (2 * n - sy0)
r0 = math.sqrt(c) / n

xs = X0 + (np.arange(W) + 0.5) / PX
ys = Y0 + (np.arange(H) + 0.5) / PX
X, Y = np.meshgrid(xs, ys)
x = (X - tx) / k
# у conicEqualArea в d3 по умолчанию center([0, 33.6442]): translate совмещается с этой точкой
yc = r0 - math.sqrt(c - 2 * n * math.sin(math.radians(33.6442))) / n
y = (ty - Y) / k + yc
r0y = r0 - y
l = np.arctan2(x, np.abs(r0y)) * np.sign(r0y)
l = np.where(r0y * n < 0, l - math.pi * np.sign(x) * np.sign(r0y), l)
lam = l / n
phi = np.arcsin(np.clip((c - (x * x + r0y * r0y) * n * n) / (2 * n), -1, 1))
lon = np.degrees(lam) + 100.0  # rotate([-100, 0])
lat = np.degrees(phi)
lon = (lon + 180.0) % 360.0 - 180.0

# --- мозаика тайлов terrarium (зум 5) --------------------------------------------
Z = 5; T = 256; N = T * 2 ** Z
TX0, TX1 = 17, 33  # x=0 ставим после 31 как 32
TY0, TY1 = 2, 13
mosaic = np.zeros(((TY1 - TY0) * T, (TX1 - TX0) * T), np.float32)
for tx_ in range(TX0, TX1):
    fx = tx_ % 32
    for ty_ in range(TY0, TY1):
        p = os.path.join(S, 'terrain', f't_{fx}_{ty_}.png')
        if not os.path.exists(p):
            continue
        a = np.asarray(Image.open(p).convert('RGB')).astype(np.float32)
        e = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
        mosaic[(ty_ - TY0) * T:(ty_ - TY0 + 1) * T, (tx_ - TX0) * T:(tx_ - TX0 + 1) * T] = e

gx = (lon + 180.0) / 360.0 * N
gx = np.where(gx < TX0 * T, gx + N, gx) - TX0 * T
latc = np.clip(lat, -85, 85)
gy = (1 - np.log(np.tan(np.radians(latc)) + 1 / np.cos(np.radians(latc))) / math.pi) / 2 * N - TY0 * T

def bilinear(img, fx, fy):
    h, w = img.shape
    fx = np.clip(fx - 0.5, 0, w - 1.001)
    fy = np.clip(fy - 0.5, 0, h - 1.001)
    x0 = np.floor(fx).astype(int); y0 = np.floor(fy).astype(int)
    dx = fx - x0; dy = fy - y0
    a = img[y0, x0]; b = img[y0, x0 + 1]; c_ = img[y0 + 1, x0]; d = img[y0 + 1, x0 + 1]
    return (a * (1 - dx) + b * dx) * (1 - dy) + (c_ * (1 - dx) + d * dx) * dy

elev = bilinear(mosaic, gx, gy).astype(np.float32)
inside = (gy >= 0) & (gy < mosaic.shape[0]) & (gx >= 0) & (gx < mosaic.shape[1])
elev[~inside] = 0
elev = np.maximum(elev, 0)

# --- маски ---------------------------------------------------------------------------
SS = 2  # суперсэмплинг для гладкого края

def mask_for(pred):
    im = Image.new('L', (W * SS, H * SS), 0)
    d = ImageDraw.Draw(im)
    for land in geo['lands']:
        if not pred(land):
            continue
        for poly in land['polys']:
            for i, ring in enumerate(poly):
                pts = [((px - X0) * PX * SS, (py - Y0) * PX * SS) for px, py in ring]
                if len(pts) < 3:
                    continue
                # куски, которые проекция развернула через весь кадр (антимеридиан), пропускаем
                span = max(p[0] for p in pts) - min(p[0] for p in pts)
                if span > W * SS * 1.5:
                    continue
                d.polygon(pts, fill=255 if i == 0 else 0)
    return im.resize((W, H), Image.LANCZOS)

russia = mask_for(lambda l: l.get('id') == '643')
land = mask_for(lambda l: l['name'] != 'Antarctica')
russia.save(os.path.join(out, 'russia.png'))
land.save(os.path.join(out, 'land.png'))

landf = np.asarray(land).astype(np.float32) / 255
elev = elev * np.clip(landf * 1.5, 0, 1)
np.save(os.path.join(out, 'height.npy'), elev)

# превью для глаз
prev = (np.clip(elev / 3000, 0, 1) ** 0.6 * 255).astype(np.uint8)
Image.fromarray(prev).resize((W // 4, H // 4)).save(os.path.join(out, 'height_preview.png'))
json.dump({'x0': X0, 'x1': X1, 'y0': Y0, 'y1': Y1, 'px': PX, 'w': W, 'h': H}, open(os.path.join(out, 'frame.json'), 'w'))
print('max', float(elev.max()), 'russia px', int((np.asarray(russia) > 127).sum()))
