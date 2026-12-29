"""blender -b -P wreck.py -- <first> <last> [test]   A Demolition robot coming apart, drawn as a sequence the page scrubs with the scroll."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from neon import *
import random
from mathutils import Euler
a, b = int(args[0]), int(args[1]); test = 'test' in args; N = 48
bpy.ops.wm.open_mainfile(filepath=SRC + '/ArtSource/Cast/blend/Demolition_parts.blend'); rnd = random.Random(11)
for o in list(bpy.data.objects):
    if o.type != 'MESH': bpy.data.objects.remove(o)
hit = Vector((0, -.35, 1.05)); bits = []
def solid(o, pow_, spin): 
    n = len(o.data.vertices); c = sum((v.co for v in o.data.vertices), Vector()) / n; c = o.matrix_world @ c; d = c - hit
    d = Vector((d.x * 1.5 + rnd.uniform(-.25, .25), d.y * .7 - rnd.uniform(.0, .6), d.z * 1.1 + rnd.uniform(-.1, .35)))
    if d.length < .2: d += Vector((rnd.uniform(-.4, .4), -.4, .4))
    bits.append((o, o.matrix_world.copy(), c, d.normalized() * pow_ * (.7 + .6 * rnd.random()), Vector([rnd.uniform(-1, 1) for _ in range(3)]) * spin))
# Break the big shells into their loose pieces so the burst has small, medium and large scraps.
parts = {o.name: o for o in bpy.data.objects}
for n in ('chest', 'head', 'base', 'waist'):
    o = parts.pop(n); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.separate(type='LOOSE'); bpy.ops.object.mode_set(mode='OBJECT')
    loose = [q for q in bpy.context.selected_objects]; big = sorted(loose, key=lambda q: -max(q.dimensions)); core = big[0]
    for q in big[1:]:
        if max(q.dimensions) < .07 and rnd.random() < .75 or 'nose' in q.name: q.parent = core; q.matrix_parent_inverse = core.matrix_world.inverted(); continue
        solid(q, 1.7 if max(q.dimensions) < .25 else 1.15, 5)
    solid(core, .42 if n == 'chest' else .85, 1.1)
for n, o in parts.items(): solid(o, dict(ram=1.5, lens=1.5, beacon=1.9).get(n, 1.25), 2.4)
for n, k in (('Lens', 3.2), ('Beacon', 6)):
    m = bpy.data.materials.get(n); q = m and next((x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'), None)
    if q and not q.inputs['Emission Strength'].is_linked: q.inputs['Emission Strength'].default_value *= k
sc = gpu(20 if test else 72, (480, 480) if test else (1280, 1280)); world((.02, .012, .06)); c = Vector((0, 0, 1.0))
lamp((-3.2, 1.0, 2.4), c, 1.6, 640, ROSE, 4); lamp((3.1, 1.3, 2.0), c, 1.4, 800, BLUE, 4); lamp((1.4, -3.6, 3.2), c, 1.1, 80, (1, .78, .62)); lamp((-1.8, -2.6, -.1), c, 1.2, 110, AMBER); lamp((.2, 1.2, 4.4), c, 1.6, 270, (1, .16, .45))
core = bpy.data.lights.new('Blast', 'POINT'); core.color = (1, .42, .08); core.shadow_soft_size = .25; co = bpy.data.objects.new('Blast', core); co.location = (0, -.1, 1.05); sc.collection.objects.link(co)
camera((1.9, -7.6, 1.15), (0, 0, 1.02), 27)
for f in range(a, b + 1):
    t = f / (N - 1); u = 0 if t < .06 else (t - .06) / .94; e = 1 - (1 - u) ** 2.6; core.energy = 0 if u <= 0 else 1500 * math.exp(-u * 3.2) + 60
    for o, M, p, d, w in bits:
        o.matrix_world = Matrix.Translation(p + d * e * .74 + Vector((0, 0, -.12 * u * u))) @ Euler(w * e * .8).to_matrix().to_4x4() @ Matrix.Translation(-p) @ M
    shoot(f'{OUT}/wreck{"_t" if test else ""}/{f:03d}.png')
