"""Города и линии для подписей поверх рендера: долгота/широта -> единицы карты (та же проекция)."""
import json, math, os, sys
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

# id, подпись, долгота, широта, приоритет (1 видно всегда, 2 на широком экране, 3 только точка), источник
CITIES = [
    # с сайтов Трансофф
    ('moscow', 'Москва', 37.62, 55.75, 1, 'site'),
    ('obninsk', 'Обнинск', 36.61, 55.10, 1, 'site'),
    ('kaluga', 'Калуга', 36.26, 54.51, 1, 'site'),
    ('tula', 'Тула', 37.62, 54.19, 1, 'site'),
    ('yaroslavl', 'Ярославль', 39.89, 57.63, 1, 'site'),
    ('vladimir', 'Владимир', 40.41, 56.13, 1, 'site'),
    ('nn', 'Нижний Новгород', 44.0, 56.33, 2, 'site'),
    # крупные центры: «работаем со всеми регионами РФ и СНГ»
    ('spb', 'Санкт-Петербург', 30.31, 59.94, 1, 'hub'),
    ('murmansk', 'Мурманск', 33.08, 68.97, 2, 'hub'),
    ('arkhangelsk', 'Архангельск', 40.54, 64.54, 2, 'hub'),
    ('kaliningrad', 'Калининград', 20.51, 54.71, 2, 'hub'),
    ('voronezh', 'Воронеж', 39.2, 51.67, 3, 'hub'),
    ('rostov', 'Ростов-на-Дону', 39.72, 47.23, 2, 'hub'),
    ('krasnodar', 'Краснодар', 38.98, 45.04, 1, 'hub'),
    ('volgograd', 'Волгоград', 44.5, 48.71, 2, 'hub'),
    ('kazan', 'Казань', 49.11, 55.8, 1, 'hub'),
    ('samara', 'Самара', 50.15, 53.2, 2, 'hub'),
    ('ufa', 'Уфа', 55.97, 54.74, 3, 'hub'),
    ('perm', 'Пермь', 56.25, 58.01, 3, 'hub'),
    ('ekb', 'Екатеринбург', 60.6, 56.84, 1, 'hub'),
    ('chel', 'Челябинск', 61.4, 55.16, 3, 'hub'),
    ('tyumen', 'Тюмень', 65.53, 57.15, 2, 'hub'),
    ('omsk', 'Омск', 73.37, 54.99, 3, 'hub'),
    ('nsk', 'Новосибирск', 82.92, 55.03, 1, 'hub'),
    ('krsk', 'Красноярск', 92.87, 56.01, 1, 'hub'),
    ('irkutsk', 'Иркутск', 104.28, 52.29, 1, 'hub'),
    ('khabarovsk', 'Хабаровск', 135.07, 48.48, 2, 'hub'),
    ('vladivostok', 'Владивосток', 131.89, 43.12, 1, 'hub'),
    # удалённые объекты и месторождения (негабарит)
    ('surgut', 'Сургут', 73.4, 61.25, 1, 'remote'),
    ('urengoy', 'Новый Уренгой', 76.63, 66.08, 1, 'remote'),
    ('usinsk', 'Усинск', 57.56, 65.99, 2, 'remote'),
    ('norilsk', 'Норильск', 88.2, 69.35, 1, 'remote'),
    ('mirny', 'Мирный', 113.96, 62.54, 1, 'remote'),
    ('yakutsk', 'Якутск', 129.73, 62.03, 1, 'remote'),
    ('magadan', 'Магадан', 150.8, 59.56, 2, 'remote'),
    # СНГ
    ('minsk', 'Минск', 27.56, 53.9, 2, 'cis'),
    ('astana', 'Астана', 71.45, 51.17, 2, 'cis'),
    ('almaty', 'Алматы', 76.95, 43.24, 2, 'cis'),
]

# Москва и окрестности для крупного плана
TOWNS = [
    ('zelenograd', 'Зеленоград', 37.2, 55.99, 2),
    ('khimki', 'Химки', 37.43, 55.89, 2),
    ('mytishchi', 'Мытищи', 37.73, 55.91, 2),
    ('balashikha', 'Балашиха', 37.96, 55.8, 2),
    ('lyubertsy', 'Люберцы', 37.89, 55.68, 3),
    ('podolsk', 'Подольск', 37.55, 55.43, 2),
    ('odintsovo', 'Одинцово', 37.28, 55.68, 3),
    ('domodedovo', 'Домодедово', 37.77, 55.44, 3),
]

def offset(lon, lat, east_km, north_km):
    return lon + east_km / (111.32 * math.cos(math.radians(lat))), lat + north_km / 110.57

MOS = (37.6176, 55.7558)
def ring(r_km, steps=96):
    return [proj(*offset(*MOS, r_km * math.sin(a), r_km * math.cos(a))) for a in [2 * math.pi * i / steps for i in range(steps + 1)]]

# трассы: через реальные города, остальные — лучами
def ll(id_):
    c = next(x for x in CITIES if x[0] == id_); return c[2], c[3]
HIGHWAYS = [
    ('М-2', [MOS, (37.57, 55.2), ll('tula')]),
    ('М-3', [MOS, (37.0, 55.45), ll('obninsk'), ll('kaluga')]),
    ('М-7', [MOS, (38.6, 55.88), ll('vladimir')]),
    ('М-8', [MOS, (38.13, 56.3), (39.4, 57.2), ll('yaroslavl')]),
]
for name, az, km in [('М-11', 322, 140), ('М-1', 258, 120), ('М-9', 292, 120), ('М-4', 160, 140), ('М-5', 118, 140)]:
    a = math.radians(az)
    HIGHWAYS.append((name, [MOS, offset(*MOS, km * math.sin(a), km * math.cos(a))]))

def dense(pts, step_km=4):
    out = []
    for (a, b) in zip(pts, pts[1:]):
        d = math.hypot((b[0] - a[0]) * 111 * math.cos(math.radians(a[1])), (b[1] - a[1]) * 111)
        nseg = max(1, int(d / step_km))
        for i in range(nseg):
            t = i / nseg
            out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    out.append(pts[-1])
    return out

data = {
    'cities': [{'id': i, 'name': nm, 'u': proj(lo, la), 'tier': t, 'kind': kd} for i, nm, lo, la, t, kd in CITIES],
    'towns': [{'id': i, 'name': nm, 'u': proj(lo, la), 'tier': t} for i, nm, lo, la, t in TOWNS],
    'rings': {'МКАД': ring(17.5), 'ЦКАД': ring(52)},
    'highways': [{'name': nm, 'u': [proj(*p) for p in dense(pts)]} for nm, pts in HIGHWAYS],
}
json.dump(data, open(os.path.join(S, 'out', 'points.json'), 'w', encoding='utf-8'), ensure_ascii=False)
print('moscow', proj(*MOS), 'expect ~250.3,369.1')
