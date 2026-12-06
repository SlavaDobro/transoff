"""Текстуры глобуса в равнопромежуточной проекции (долгота/широта).

python scripts/relief/globe-texture.py <рабочая папка> <папка проекта>

Нужны: <рабочая>/terrain/t_x_y.png (тайлы terrarium z5) и <рабочая>/globe-geo.json (globe-geo.mjs).
На выходе в static/map:
  globe-base.webp — весь мир, 2048×1024: море, тёмная суша соседей, Россия в низком разрешении;
  globe-ru.webp   — Россия крупно (долгота 17..197, широта 39..83): рельеф, изолинии, граница.
Цвета рельефа те же, что у рендера Blender (scene.py).
"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates

S, P = sys.argv[1], sys.argv[2]
geo = json.load(open(os.path.join(S, 'globe-geo.json'), encoding='utf-8'))
OUT = os.path.join(P, 'static', 'map')
os.makedirs(OUT, exist_ok=True)

# --- высоты: мозаика меркаторных тайлов -------------------------------------------------
Z, T = 5, 256
N = T * 2 ** Z
TY0, TY1 = 2, 13
mosaic = np.zeros(((TY1 - TY0) * T, N), np.float32)
have = np.zeros_like(mosaic, dtype=bool)
for fx in range(32):
    for ty in range(TY0, TY1):
        p = os.path.join(S, 'terrain', f't_{fx}_{ty}.png')
        if not os.path.exists(p):
            continue
        a = np.asarray(Image.open(p).convert('RGB')).astype(np.float32)
        e = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
        sl = (slice((ty - TY0) * T, (ty - TY0 + 1) * T), slice(fx * T, (fx + 1) * T))
        mosaic[sl] = e
        have[sl] = True


def heights(lon, lat):
    """Высота в метрах и доля «есть данные» для сетки долгот/широт (градусы)."""
    gx = ((lon + 180.0) % 360.0) / 360.0 * N - 0.5
    latc = np.clip(lat, -85, 85)
    gy = (1 - np.log(np.tan(np.radians(latc)) + 1 / np.cos(np.radians(latc))) / math.pi) / 2 * N - TY0 * T - 0.5
    h = map_coordinates(mosaic, [gy, gx], order=1, mode='nearest')
    ok = map_coordinates(have.astype(np.float32), [gy, gx], order=1, mode='constant', cval=0)
    ok[(gy < 0) | (gy > mosaic.shape[0] - 1)] = 0
    return h.astype(np.float32), ok.astype(np.float32)


def grid(lon0, lon1, lat0, lat1, w, h):
    lon = lon0 + (np.arange(w) + 0.5) / w * (lon1 - lon0)
    lat = lat1 - (np.arange(h) + 0.5) / h * (lat1 - lat0)
    return np.meshgrid(lon, lat)


# --- маски стран ---------------------------------------------------------------------------
def unwrap(ring):
    out = [list(ring[0])]
    for x, y in ring[1:]:
        px = out[-1][0]
        while x - px > 180: x -= 360
        while x - px < -180: x += 360
        out.append([x, y])
    return out


def mask(polys_list, lon0, lon1, lat0, lat1, w, h, ss=2):
    """Растеризация колец в прямоугольник долгот/широт (с повтором через 360°)."""
    W, H = w * ss, h * ss
    img = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(img)
    sx = W / (lon1 - lon0); sy = H / (lat1 - lat0)
    for polys in polys_list:
        for poly in polys:
            for k, ring in enumerate(poly):
                r = unwrap(ring)
                for off in (-360, 0, 360):
                    pts = [((x + off - lon0) * sx, (lat1 - y) * sy) for x, y in r]
                    d.polygon(pts, fill=0 if k else 255)
    return np.asarray(img.resize((w, h), Image.LANCZOS)).astype(np.float32) / 255


def lines(lines_list, lon0, lon1, lat0, lat1, w, h, width=1.0, ss=2):
    W, H = w * ss, h * ss
    img = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(img)
    sx = W / (lon1 - lon0); sy = H / (lat1 - lat0)
    for line in lines_list:
        r = unwrap(line)
        for off in (-360, 0, 360):
            d.line([((x + off - lon0) * sx, (lat1 - y) * sy) for x, y in r], fill=255, width=max(1, round(width * ss)))
    return np.asarray(img.resize((w, h), Image.LANCZOS)).astype(np.float32) / 255


def rgb(hx):
    hx = hx.lstrip('#'); return np.array([int(hx[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255


def ramp(t, stops):
    t = np.clip(t, 0, 1)
    out = np.zeros(t.shape + (3,), np.float32)
    for (p0, c0), (p1, c1) in zip(stops, stops[1:]):
        m = (t >= p0) & (t <= p1)
        f = ((t - p0) / (p1 - p0))[m][:, None]
        out[m] = rgb(c0) * (1 - f) + rgb(c1) * f
    return out


RELIEF = [(0.0, '#0f2a7c'), (0.03, '#15359a'), (0.09, '#1f47bb'), (0.22, '#3a67dc'), (0.45, '#7fa3f1'), (0.75, '#cfdcfd'), (1.0, '#f7f9ff')]


def hillshade(hm, lat, deg_per_px, z=9.0, az=315, alt=42):
    """Отмывка рельефа со светом с северо-запада, как на физических картах."""
    dy_m = deg_per_px * 110540.0
    dx_m = deg_per_px * 111320.0 * np.cos(np.radians(lat))
    gy, gx = np.gradient(hm * z)
    gx = gx / dx_m; gy = -gy / dy_m
    slope = np.arctan(np.hypot(gx, gy))
    aspect = np.arctan2(gy, -gx)
    azr = math.radians(360 - az + 90); altr = math.radians(alt)
    hs = np.sin(altr) * np.cos(slope) + np.cos(altr) * np.sin(slope) * np.cos(azr - aspect)
    return np.clip(hs, 0, 1)


def contours(hm, step, width_px):
    gy, gx = np.gradient(hm)
    g = np.hypot(gx, gy) + 1e-3
    d = (hm / step) % 1.0
    d = np.minimum(d, 1 - d) * step / g
    line = np.clip(1 - d / width_px, 0, 1)
    line[hm < step * 0.5] = 0
    return line


ru = [c['polys'] for c in geo['countries'] if c.get('id') == '643']
others = [c['polys'] for c in geo['countries'] if c.get('id') != '643']
OCEAN = rgb('#050c2a')
SHELF = rgb('#0b1a55')
NEIGH = rgb('#0d1b50')
BORDER = rgb('#9cc0ff')


def paint(lon0, lon1, lat0, lat1, w, h, graticule=True):
    lon, lat = grid(lon0, lon1, lat0, lat1, w, h)
    dpp = (lon1 - lon0) / w
    hm, ok = heights(lon, lat)
    hm = gaussian_filter(np.maximum(hm, 0), 0.6)
    m_ru = mask(ru, lon0, lon1, lat0, lat1, w, h)
    m_land = np.maximum(mask(others, lon0, lon1, lat0, lat1, w, h), m_ru)
    hs = hillshade(hm, lat, dpp)
    flat = 0.5 * math.sqrt(2) * math.sin(math.radians(42)) + 0.5 * math.cos(math.radians(42))
    # где данных о высоте нет, отмывка плавно уходит в ровный тон
    okb = gaussian_filter(ok, 6)
    hs = hs * okb + math.sin(math.radians(42)) * (1 - okb)

    # море: у берегов чуть светлее, по нему сетка параллелей и меридианов
    near = gaussian_filter(m_land, 4 / dpp * 0.25)
    sea = OCEAN * (1 - near[..., None] * 0.9) + SHELF * (near[..., None] * 0.9)
    if graticule:
        g = np.zeros_like(lon)
        for step, alpha in ((15, 0.16),):
            dl = np.abs(((lon + 180) % step) - step / 2) - (step / 2 - dpp * 0.8)
            dt = np.abs(((lat + 90) % step) - step / 2) - (step / 2 - dpp * 0.8)
            g = np.maximum(g, np.clip(np.maximum(dl, dt) / (dpp * 0.8), 0, 1) * alpha)
        sea = sea * (1 - g[..., None]) + rgb('#2a4aa8') * g[..., None]

    # соседи: тёмная суша с мягкой отмывкой
    nb = NEIGH[None, None, :] * (0.6 + 0.6 * hs[..., None])

    # Россия: цвет по высоте, отмывка и изолинии — как у макета из Blender
    col = ramp(hm / 4000.0, RELIEF) * (0.6 + 0.85 * hs[..., None])
    c1 = contours(hm, 500.0, 0.9); c2 = contours(hm, 1500.0, 1.2)
    cont = np.maximum(c1 * 0.5, c2)
    col = col + rgb('#9cc0ff') * (cont[..., None] * 0.28)

    img = sea * (1 - m_land[..., None]) + nb * m_land[..., None]
    img = img * (1 - m_ru[..., None]) + col * m_ru[..., None]

    # граница России: светящаяся линия и ореол наружу
    edge = np.clip(np.abs(gaussian_filter(m_ru, 0.7) - 0.5) < 0.38, 0, 1).astype(np.float32) * (gaussian_filter(m_ru, 0.7) > 0.02)
    edge = gaussian_filter(edge, 0.5)
    halo = gaussian_filter(m_ru, 3.0) * (1 - m_ru)
    img = img + BORDER * (halo[..., None] * 0.35)
    img = img * (1 - edge[..., None] * 0.85) + BORDER * (edge[..., None] * 0.85)
    return np.clip(img, 0, 1)


def save(img, name, q):
    Image.fromarray((img * 255 + 0.5).astype(np.uint8)).save(os.path.join(OUT, name), 'WEBP', quality=q, method=6)
    print(name, img.shape[1], 'x', img.shape[0], os.path.getsize(os.path.join(OUT, name)) // 1024, 'KB')


RU = (17.0, 197.0, 39.0, 83.0)
w = 4096; h = round(w * (RU[3] - RU[2]) / (RU[1] - RU[0]))
save(paint(*RU, w, h, graticule=True), 'globe-ru.webp', 84)
save(paint(-180.0, 180.0, -90.0, 90.0, 2048, 1024), 'globe-base.webp', 82)
json.dump({'ru': RU}, open(os.path.join(S, 'out', 'globe-rect.json'), 'w'))
