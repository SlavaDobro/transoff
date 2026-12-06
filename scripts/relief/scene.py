# Сцена «Россия-макет» для первого экрана Трансофф. Запускается внутри Blender.
import bpy, json, math, os
import numpy as np
from mathutils import Vector

# рабочая папка с out/ и render/: задаётся переменной окружения до запуска Blender
S = os.environ['RELIEF_WORK']
O = os.path.join(S, 'out')
U = 0.01          # 1 единица карты = 0.01 м сцены
T = 0.2          # толщина плиты
EX = 1.8e-5       # высота: метры -> метры сцены (сильное преувеличение, как у физической карты)
GEX = 0.8e-5      # рельеф соседей ниже и спокойнее

def mx(u): return (u - 800) * U
def my(v): return (442 - v) * U

# --- отдельная сцена, чужое не трогаем -----------------------------------------------
scn = bpy.data.scenes.get('TransoffMap') or bpy.data.scenes.new('TransoffMap')
bpy.context.window.scene = scn
for o in list(scn.collection.all_objects):
    bpy.data.objects.remove(o, do_unlink=True)

def grid_mesh(name, heights, x0u, y0u, stepu, base):
    ny, nx = heights.shape
    xs = mx(x0u + np.arange(nx) * stepu)
    ys = my(y0u + np.arange(ny) * stepu)
    X, Y = np.meshgrid(xs, ys)
    Z = base + heights
    co = np.stack([X, Y, Z], -1).reshape(-1, 3).astype(np.float32)
    idx = np.arange(nx * ny).reshape(ny, nx)
    a = idx[:-1, :-1]; b = idx[:-1, 1:]; c = idx[1:, 1:]; d = idx[1:, :-1]
    quads = np.stack([a, d, c, b], -1).reshape(-1)  # обход против часовой при взгляде сверху
    nf = (ny - 1) * (nx - 1)
    me = bpy.data.meshes.new(name)
    me.vertices.add(nx * ny)
    me.vertices.foreach_set('co', co.ravel())
    me.loops.add(nf * 4)
    me.loops.foreach_set('vertex_index', quads.astype(np.int32))
    me.polygons.add(nf)
    me.polygons.foreach_set('loop_start', (np.arange(nf) * 4).astype(np.int32))
    me.update(calc_edges=True)
    me.validate()
    me.shade_smooth()
    ob = bpy.data.objects.new(name, me)
    scn.collection.objects.link(ob)
    return ob

def hexcol(h, a=1.0):
    h = h.lstrip('#')
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]
    return (*lin, a)

def img(name, path, noncolor=True):
    im = bpy.data.images.get(name)
    if im: bpy.data.images.remove(im)
    im = bpy.data.images.load(path)
    im.name = name
    if noncolor: im.colorspace_settings.name = 'Non-Color'
    return im

def new_mat(name):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    return m, nt

def fade_node(nt, tc):
    """0 в центре карты, 1 далеко: земля растворяется в цвете фона."""
    N = nt.nodes; L = nt.links
    sep = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sep.inputs['Vector'])
    comb = N.new('ShaderNodeCombineXYZ')
    sx = N.new('ShaderNodeMath'); sx.operation = 'MULTIPLY'; sx.inputs[1].default_value = 0.55
    L.new(sep.outputs['X'], sx.inputs[0]); L.new(sx.outputs[0], comb.inputs['X'])
    sy = N.new('ShaderNodeMath'); sy.operation = 'SUBTRACT'; sy.inputs[1].default_value = 0.3
    L.new(sep.outputs['Y'], sy.inputs[0]); L.new(sy.outputs[0], comb.inputs['Y'])
    ln = N.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; L.new(comb.outputs[0], ln.inputs[0])
    mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = 3.2; mr.inputs['From Max'].default_value = 6.5
    mr.interpolation_type = 'SMOOTHSTEP'
    L.new(ln.outputs['Value'], mr.inputs['Value'])
    return mr.outputs['Result']

# --- данные ------------------------------------------------------------------------------
slab = json.load(open(os.path.join(O, 'slab.json')))
RX0, RY0, RX1, RY1 = slab['top']
f = slab['frame']
top = np.load(os.path.join(O, 'top_grid.npy'))
ground = np.load(os.path.join(O, 'ground_grid.npy'))

# --- земля вокруг ---------------------------------------------------------------------------
g = grid_mesh('Ground', ground * GEX, f['x0'], f['y0'], 2.0, 0.0)
m, nt = new_mat('M_Ground')
N = nt.nodes; L = nt.links
outn = N.new('ShaderNodeOutputMaterial')
bsdf = N.new('ShaderNodeBsdfPrincipled')
tc = N.new('ShaderNodeTexCoord')
tl = N.new('ShaderNodeTexImage'); tl.image = img('ground_land', os.path.join(O, 'ground_land.png')); tl.extension = 'EXTEND'
mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'
mix.inputs['A'].default_value = hexcol('#040b28')
mix.inputs['B'].default_value = hexcol('#0a1642')
L.new(tc.outputs['Generated'], tl.inputs['Vector'])
L.new(tl.outputs['Color'], mix.inputs['Factor'])
fade = fade_node(nt, tc)
mix2 = N.new('ShaderNodeMix'); mix2.data_type = 'RGBA'
mix2.inputs['B'].default_value = hexcol('#040b28')
L.new(fade, mix2.inputs['Factor'])
L.new(mix.outputs['Result'], mix2.inputs['A'])
L.new(mix2.outputs['Result'], bsdf.inputs['Base Color'])
bsdf.inputs['Roughness'].default_value = 0.85
L.new(bsdf.outputs['BSDF'], outn.inputs['Surface'])
g.data.materials.append(m)

# --- море до горизонта --------------------------------------------------------------------
bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, -0.003))
sea = bpy.context.active_object; sea.name = 'Sea'
if sea.name not in scn.collection.objects: scn.collection.objects.link(sea)
m, nt = new_mat('M_Sea')
N = nt.nodes; L = nt.links
outn = N.new('ShaderNodeOutputMaterial'); bsdf = N.new('ShaderNodeBsdfPrincipled')
bsdf.inputs['Base Color'].default_value = hexcol('#040b28'); bsdf.inputs['Roughness'].default_value = 0.9
L.new(bsdf.outputs['BSDF'], outn.inputs['Surface'])
sea.data.materials.append(m)

# --- плита: контур России, выдавленный вниз -----------------------------------------------------
cu = bpy.data.curves.new('SlabCurve', 'CURVE')
cu.dimensions = '2D'
cu.fill_mode = 'BOTH'
cu.extrude = T / 2
cu.bevel_depth = 0.0035
cu.bevel_resolution = 2
for ring in slab['rings']:
    sp = cu.splines.new('POLY')
    sp.points.add(len(ring) - 1)
    for i, (u, v) in enumerate(ring):
        sp.points[i].co = (mx(u), my(v), 0, 1)
    sp.use_cyclic_u = True
slab_ob = bpy.data.objects.new('Slab', cu)
slab_ob.location.z = T / 2 - 0.0035
scn.collection.objects.link(slab_ob)
m, nt = new_mat('M_Slab')
N = nt.nodes; L = nt.links
outn = N.new('ShaderNodeOutputMaterial')
bsdf = N.new('ShaderNodeBsdfPrincipled')
bsdf.inputs['Base Color'].default_value = hexcol('#0a1c57')
bsdf.inputs['Roughness'].default_value = 0.32
bsdf.inputs['Coat Weight'].default_value = 0.4
L.new(bsdf.outputs['BSDF'], outn.inputs['Surface'])
cu.materials.append(m)

# --- светящаяся кромка по границе ---------------------------------------------------------------
ec = bpy.data.curves.new('EdgeCurve', 'CURVE')
ec.dimensions = '3D'
ec.bevel_depth = 0.0045
ec.bevel_resolution = 1
for ring in slab['rings']:
    sp = ec.splines.new('POLY')
    sp.points.add(len(ring) - 1)
    for i, (u, v) in enumerate(ring):
        sp.points[i].co = (mx(u), my(v), 0, 1)
    sp.use_cyclic_u = True
edge = bpy.data.objects.new('Edge', ec)
edge.location.z = T + 0.0015
scn.collection.objects.link(edge)
m, nt = new_mat('M_Edge')
N = nt.nodes; L = nt.links
outn = N.new('ShaderNodeOutputMaterial'); em = N.new('ShaderNodeEmission')
em.inputs['Color'].default_value = hexcol('#9cc0ff'); em.inputs['Strength'].default_value = 2.2
L.new(em.outputs['Emission'], outn.inputs['Surface'])
ec.materials.append(m)

# --- рельеф на плите -----------------------------------------------------------------------------
t = grid_mesh('Relief', top * EX, RX0, RY0, 1.0, T + 0.0008)
m, nt = new_mat('M_Relief')
N = nt.nodes; L = nt.links
outn = N.new('ShaderNodeOutputMaterial')
tc = N.new('ShaderNodeTexCoord')
th = N.new('ShaderNodeTexImage'); th.image = img('top_height', os.path.join(O, 'top_height16.png')); th.extension = 'EXTEND'
ta = N.new('ShaderNodeTexImage'); ta.image = img('top_alpha', os.path.join(O, 'top_alpha.png')); ta.extension = 'EXTEND'
tcn = N.new('ShaderNodeTexImage'); tcn.image = img('top_contours', os.path.join(O, 'top_contours.png')); tcn.extension = 'EXTEND'
for n_ in (th, ta, tcn): L.new(tc.outputs['Generated'], n_.inputs['Vector'])
ramp = N.new('ShaderNodeValToRGB')
cr = ramp.color_ramp
stops = [(0.0, '#0f2a7c'), (0.03, '#15359a'), (0.09, '#1f47bb'), (0.22, '#3a67dc'), (0.45, '#7fa3f1'), (0.75, '#cfdcfd'), (1.0, '#f7f9ff')]
cr.elements[0].position, cr.elements[0].color = stops[0][0], hexcol(stops[0][1])
cr.elements[1].position, cr.elements[1].color = stops[-1][0], hexcol(stops[-1][1])
for p, c in stops[1:-1]:
    e = cr.elements.new(p); e.color = hexcol(c)
L.new(th.outputs['Color'], ramp.inputs['Fac'])
bsdf = N.new('ShaderNodeBsdfPrincipled')
L.new(ramp.outputs['Color'], bsdf.inputs['Base Color'])
bsdf.inputs['Roughness'].default_value = 0.62
# изолинии светятся тонкими линиями
emc = N.new('ShaderNodeMix'); emc.data_type = 'RGBA'; emc.blend_type = 'MULTIPLY'
emc.inputs['Factor'].default_value = 1.0
emc.inputs['B'].default_value = hexcol('#9cc0ff')
L.new(tcn.outputs['Color'], emc.inputs['A'])
L.new(emc.outputs['Result'], bsdf.inputs['Emission Color'])
bsdf.inputs['Emission Strength'].default_value = 0.9
trans = N.new('ShaderNodeBsdfTransparent')
ms = N.new('ShaderNodeMixShader')
L.new(ta.outputs['Color'], ms.inputs['Fac'])
L.new(trans.outputs['BSDF'], ms.inputs[1])
L.new(bsdf.outputs['BSDF'], ms.inputs[2])
L.new(ms.outputs['Shader'], outn.inputs['Surface'])
t.data.materials.append(m)

# --- свет ------------------------------------------------------------------------------------------
def sun(name, direction, strength, color, angle_deg):
    ld = bpy.data.lights.new(name, 'SUN')
    ld.energy = strength
    ld.color = hexcol(color)[:3]
    ld.angle = math.radians(angle_deg)
    ob = bpy.data.objects.new(name, ld)
    ob.rotation_euler = Vector(direction).normalized().to_track_quat('-Z', 'Y').to_euler()
    scn.collection.objects.link(ob)
    return ob

sun('Key', (0.6, -0.42, -0.55), 4.2, '#e6eeff', 2)
sun('Fill', (-0.4, 0.6, -0.5), 0.35, '#5f8bff', 10)

world = bpy.data.worlds.get('TransoffWorld') or bpy.data.worlds.new('TransoffWorld')
world.use_nodes = True
bg = world.node_tree.nodes.get('Background')
bg.inputs['Color'].default_value = hexcol('#070f33')
bg.inputs['Strength'].default_value = 0.35
scn.world = world

# --- камера ---------------------------------------------------------------------------------------
target = bpy.data.objects.new('CamTarget', None)
target.location = (0.25, 0.45, 0)
scn.collection.objects.link(target)
camd = bpy.data.cameras.new('Cam')
camd.lens = 42
cam = bpy.data.objects.new('Cam', camd)
tilt = math.radians(38)
dist = 21.0
cam.location = (target.location.x, target.location.y - dist * math.sin(tilt), dist * math.cos(tilt))
c = cam.constraints.new('TRACK_TO'); c.target = target; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
scn.collection.objects.link(cam)
scn.camera = cam

# --- рендер ----------------------------------------------------------------------------------------
r = scn.render
r.engine = 'CYCLES'
r.resolution_x, r.resolution_y = 2400, 1500
r.resolution_percentage = 100
r.film_transparent = False
scn.cycles.device = 'GPU'
scn.cycles.samples = 96
scn.cycles.use_denoising = True
scn.view_settings.view_transform = 'Standard'
scn.view_settings.look = 'None'
r.image_settings.file_format = 'PNG'

result = {'ok': True, 'objects': [o.name for o in scn.collection.all_objects]}
