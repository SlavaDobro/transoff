"""Данные для глобуса: города, дуги из Москвы, кольца и трассы в долготе и широте.

python scripts/relief/globe-data.py <папка проекта>   ->  src/lib/map/globe.json
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from places import CITIES, TOWNS, HIGHWAYS, dense, ring_ll

P = sys.argv[1]
r = lambda v: round(v, 4)
pt = lambda p: [r(p[0]), r(p[1])]

MEZH = ['spb', 'murmansk', 'arkhangelsk', 'kaliningrad', 'minsk', 'krasnodar', 'rostov', 'volgograd', 'kazan', 'samara',
        'ekb', 'nsk', 'krsk', 'irkutsk', 'khabarovsk', 'vladivostok', 'astana', 'almaty']
NEGA = ['usinsk', 'surgut', 'urengoy', 'norilsk', 'mirny', 'yakutsk', 'magadan']

data = {
    'cities': [{'id': i, 'name': nm, 'tier': t, 'kind': kd, 'll': pt((lo, la))} for i, nm, lo, la, t, kd in CITIES],
    'towns': [{'id': i, 'name': nm, 'tier': t, 'll': pt((lo, la))} for i, nm, lo, la, t in TOWNS],
    'arcs': {'mezhgorod': MEZH, 'negabarit': NEGA},
    'rings': [{'name': 'МКАД', 'll': [pt(p) for p in ring_ll(17.5, 72)]}, {'name': 'ЦКАД', 'll': [pt(p) for p in ring_ll(52, 96)]}],
    'highways': [{'name': nm, 'll': [pt(p) for p in dense(pts, 8)]} for nm, pts in HIGHWAYS],
}
s = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
open(os.path.join(P, 'src', 'lib', 'map', 'globe.json'), 'w', encoding='utf-8').write(s)
print('globe.json', len(s) // 1024, 'KB')
