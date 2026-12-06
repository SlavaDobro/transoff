"""Города и линии для подписей поверх рендера: долгота/широта -> единицы карты (та же проекция)."""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
S = sys.argv[1]
g = json.load(open(os.path.join(S, 'geo.json'), encoding='utf-8'))
k = g['scale']; tx, ty = g['translate']
p0, p1 = [math.radians(v) for v in g['parallels']]
sy0 = math.sin(p0); n = (sy0 + math.sin(p1)) / 2; c = 1 + sy0 * (2 * n - sy0); r0 = math.sqrt(c) / n
yc = r0 - math.sqrt(c - 2 * n * math.sin(math.radians(33.6442))) / n

def proj(lon, lat):
    l = math.radians(((lon - 100 + 180) % 360) - 180) * n
    r = math.sqrt(c - 2 * n * math.sin(math.radians(lat))) / n
    return tx + k * r * math.sin(l), ty - k * (r0 - r * math.cos(l) - yc)

from places import CITIES, TOWNS, MOS, HIGHWAYS, dense, ring_ll

def ring(r_km):
    return [proj(*p) for p in ring_ll(r_km)]

data = {
    'cities': [{'id': i, 'name': nm, 'u': proj(lo, la), 'tier': t, 'kind': kd} for i, nm, lo, la, t, kd in CITIES],
    'towns': [{'id': i, 'name': nm, 'u': proj(lo, la), 'tier': t} for i, nm, lo, la, t in TOWNS],
    'rings': {'МКАД': ring(17.5), 'ЦКАД': ring(52)},
    'highways': [{'name': nm, 'u': [proj(*p) for p in dense(pts)]} for nm, pts in HIGHWAYS],
}
json.dump(data, open(os.path.join(S, 'out', 'points.json'), 'w', encoding='utf-8'), ensure_ascii=False)
print('moscow', proj(*MOS), 'expect ~250.3,369.1')
