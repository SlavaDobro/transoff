"""Данные для глобуса: города, дуги из Москвы, схема Москвы в долготе и широте.

python scripts/relief/globe-data.py <папка проекта>   ->  src/lib/map/globe.json
"""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from places import CITIES, TOWNS, ROADS_MSK, MKAD_LL, TTK_LL, SADOVOE_LL, dense, ring_ll, smooth

P = sys.argv[1]
r = lambda v: round(v, 4)
pt = lambda p: [r(p[0]), r(p[1])]
MOS = next(c for c in CITIES if c[0] == 'moscow')[2:4]
near = lambda p, km: math.hypot((p[0] - MOS[0]) * 62.6, (p[1] - MOS[1]) * 110.6) <= km

MEZH = ['spb', 'murmansk', 'arkhangelsk', 'kaliningrad', 'minsk', 'krasnodar', 'rostov', 'volgograd', 'kazan', 'samara',
        'ekb', 'nsk', 'krsk', 'irkutsk', 'khabarovsk', 'vladivostok', 'astana', 'almaty']
NEGA = ['usinsk', 'surgut', 'urengoy', 'norilsk', 'mirny', 'yakutsk', 'magadan']

data = {
    'cities': [{'id': i, 'name': nm, 'tier': t, 'kind': kd, 'll': pt((lo, la))} for i, nm, lo, la, t, kd in CITIES],
    'towns': [{'id': i, 'name': nm, 'tier': t, 'll': pt((lo, la))} for i, nm, lo, la, t in TOWNS],
    'arcs': {'mezhgorod': MEZH, 'negabarit': NEGA},
    # кольца настоящей формы, ЦКАД условным кругом: на схеме он уходит за край кадра
    'rings': [
        {'name': 'Садовое', 'll': [pt(p) for p in smooth(SADOVOE_LL)]},
        {'name': 'ТТК', 'll': [pt(p) for p in smooth(TTK_LL)]},
        {'name': 'МКАД', 'll': [pt(p) for p in smooth(MKAD_LL)]},
        {'name': 'ЦКАД', 'll': [pt(p) for p in ring_ll(52, 96)]},
    ],
    # трассы из центра наружу, в пределах 160 км: по ним же идут огоньки доставки
    'highways': [{'name': nm, 'll': [pt(p) for p in dense(smooth(pts), 3) if near(p, 160)]} for nm, pts in ROADS_MSK],
}
s = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
open(os.path.join(P, 'src', 'lib', 'map', 'globe.json'), 'w', encoding='utf-8').write(s)
print('globe.json', len(s) // 1024, 'KB')
