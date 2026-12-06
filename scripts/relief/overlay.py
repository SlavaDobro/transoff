# Камеры, прозрачный фон с тенью и экспорт экранных координат подписей. Запускается в Blender после scene.py.
import bpy, json, math, os
import numpy as np
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

# рабочая папка с out/ и render/: задаётся переменной окружения до запуска Blender
S = os.environ['RELIEF_WORK']
O = os.path.join(S, 'out')
scn = bpy.data.scenes['TransoffMap']
U = 0.01; T = 0.2; EX = 1.8e-5
def mx(u): return (u - 800) * U
def my(v): return (442 - v) * U

slab = json.load(open(os.path.join(O, 'slab.json')))
RX0, RY0, RX1, RY1 = slab['top']
top = np.load(os.path.join(O, 'top_grid.npy'))
mask = np.load(os.path.join(O, 'top_grid.npy'))  # высоты; внутри России > 0 почти везде
pts = json.load(open(os.path.join(O, 'points.json'), encoding='utf-8'))
russia_px = None
try:
    import struct
except Exception:
    pass

# маска России из картинки прозрачности рельефа
im = bpy.data.images['top_alpha']
w, h = im.size
px = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(px)
alpha = px.reshape(h, w, 4)[::-1, :, 0]  # строки сверху вниз
def inside(u, v):
    x = int((u - RX0) * w / (RX1 - RX0)); y = int((v - RY0) * h / (RY1 - RY0))
    return 0 <= x < w and 0 <= y < h and alpha[y, x] > 0.5

def surface(u, v):
    if inside(u, v):
        x = min(max(int(round(u - RX0)), 0), top.shape[1] - 1)
        y = min(max(int(round(v - RY0)), 0), top.shape[0] - 1)
        return T + 0.0008 + float(top[y, x]) * EX
    return 0.0

def world(u, v, lift=0.0):
    return Vector((mx(u), my(v), surface(u, v) + lift))

# --- прозрачный фон, тень остаётся ---------------------------------------------------------
for name in ('Ground', 'Sea'):
    ob = scn.objects[name]
    ob.is_shadow_catcher = True
scn.render.film_transparent = True

# --- камера крупного плана ------------------------------------------------------------------
mos = pts['cities'][0]['u']
tula = next(c for c in pts['cities'] if c['id'] == 'tula')['u']
km = math.dist(mos, tula) / 165.0  # единиц карты на км
tgt = bpy.data.objects.get('CityTarget') or bpy.data.objects.new('CityTarget', None)
if tgt.name not in scn.collection.objects: scn.collection.objects.link(tgt)
c_u = (mos[0] + 12 * km, mos[1] + 25 * km)
tgt.location = (mx(c_u[0]), my(c_u[1]), T)
camd = bpy.data.cameras.get('CamCity') or bpy.data.cameras.new('CamCity')
camd.lens = 42
cam2 = bpy.data.objects.get('CamCity') or bpy.data.objects.new('CamCity', camd)
if cam2.name not in scn.collection.objects: scn.collection.objects.link(cam2)
span = 560 * km * U  # ширина кадра в метрах сцены
tilt = math.radians(32)
dist = (span / 2) / math.tan(math.atan(36 / 2 / camd.lens))
cam2.location = (tgt.location.x, tgt.location.y - dist * math.sin(tilt), T + dist * math.cos(tilt))
cam2.constraints.clear()
cc = cam2.constraints.new('TRACK_TO'); cc.target = tgt; cc.track_axis = 'TRACK_NEGATIVE_Z'; cc.up_axis = 'UP_Y'

bpy.context.view_layer.update()

def screen(cam, co):
    p = world_to_camera_view(scn, cam, co)
    return [round(p.x, 5), round(1 - p.y, 5)]

def arc(cam, a, b, height):
    out = []
    for i in range(49):
        t = i / 48
        u = a[0] + (b[0] - a[0]) * t; v = a[1] + (b[1] - a[1]) * t
        base = surface(a[0], a[1]) * (1 - t) + surface(b[0], b[1]) * t
        z = max(base, surface(u, v)) + height * 4 * t * (1 - t)
        out.append(screen(cam, Vector((mx(u), my(v), z))))
    return out

cam = scn.objects['Cam']
cities = {c['id']: c for c in pts['cities']}
MEZH = ['spb', 'murmansk', 'arkhangelsk', 'kaliningrad', 'minsk', 'krasnodar', 'rostov', 'volgograd', 'kazan', 'samara', 'ekb', 'nsk', 'krsk', 'irkutsk', 'khabarovsk', 'vladivostok', 'astana', 'almaty']
NEGA = ['usinsk', 'surgut', 'urengoy', 'norilsk', 'mirny', 'yakutsk', 'magadan']

def arcs(ids):
    res = []
    for i in ids:
        b = cities[i]['u']
        d = math.dist(mos, b) * U
        res.append({'to': i, 'pts': arc(cam, mos, b, 0.05 + 0.16 * d ** 0.85)})
    return res

overview = {
    'size': [scn.render.resolution_x, scn.render.resolution_y],
    'cities': [{**{k: c[k] for k in ('id', 'name', 'tier', 'kind')}, 'p': screen(cam, world(*c['u']))} for c in pts['cities']],
    'arcs': {'mezhgorod': arcs(MEZH), 'negabarit': arcs(NEGA)},
}
city = {
    # схема Москвы считается в той же камере: при переключении она приближается вместе с картой
    'cities': [{**{k: c[k] for k in ('id', 'name', 'tier', 'kind')}, 'p': screen(cam, world(*c['u']))} for c in pts['cities'] if c['kind'] == 'site'],
    'towns': [{'id': t['id'], 'name': t['name'], 'tier': t['tier'], 'p': screen(cam, world(*t['u']))} for t in pts['towns']],
    'rings': {k: [screen(cam, world(u, v)) for u, v in r] for k, r in pts['rings'].items()},
    'highways': [{'name': hw['name'], 'pts': [screen(cam, world(u, v)) for u, v in hw['u']]} for hw in pts['highways']],
}
json.dump({'overview': overview, 'city': city}, open(os.path.join(O, 'overlay.json'), 'w', encoding='utf-8'), ensure_ascii=False)
result = {'km': km, 'moscow': overview['cities'][0]['p'], 'n': len(overview['cities'])}
