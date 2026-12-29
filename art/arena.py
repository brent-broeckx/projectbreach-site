"""blender -b --factory-startup -P arena.py -- <air|street|pool|row> <out> [dark|half|full] [test|draft] [haze]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from neon import *
bpy.ops.wm.read_factory_settings(use_empty=True)
import lot; from lot import *; from acres import dress, lawn
view, out = args[:2]; state = args[2] if len(args) > 2 else 'full'; test = 'test' in args; far = view == 'air'
k = dict(dark=0., half=.45, full=1.)[state]; lot.GLOW[0] = .02 + 1.5 * k
if far: lot.WET = .2
dress(k, rig=not far)
sc = gpu(28 if test else 32 if 'draft' in args else 96, (960, 540) if test else (2880, 1620), clear=False, exposure=.5 if far else .35); sc.cycles.caustics_reflective = sc.cycles.caustics_refractive = False; w = world((.010, .010, .05), 1.)
if 'haze' in args:
    n = w.node_tree; v = n.nodes.new('ShaderNodeVolumeScatter'); v.inputs['Color'].default_value = (.85, .85, 1, 1); v.inputs['Density'].default_value = .002 if far else .0035; v.inputs['Anisotropy'].default_value = .35; n.links.new(v.outputs[0], next(q for q in n.nodes if q.type == 'OUTPUT_WORLD').inputs['Volume']); sc.cycles.volume_bounces = 0
s = bpy.data.lights.new('Moon', 'SUN'); s.energy = .22 if k else 1.1; s.color = (.28, .34, 1); s.angle = .05; o = bpy.data.objects.new('Moon', s); o.rotation_euler = (math.radians(48), 0, math.radians(35)); sc.collection.objects.link(o)
if k:
    # Coloured washes over the set: crimson on the avenue, indigo on the homes, pink on the pool, amber at every door.
    for x, z, c, w in ((-74, -39, BLUE, 1), (-44, -34, ROSE, .8), (-74, 0, VIOLET, 1), (-44, 5, BLUE, 1), (-74, 40, ROSE, .8), (-44, 45, VIOLET, 1), (78, -40, ROSE, .8), (81, 40, BLUE, 1), (46, -40, ROSE, 1), (56, 40, VIOLET, 1)): spot((x * .9, z - 6, 34), (x, z, 0), 60000 * k * w, c, 52)
    for z in (-60, -40, -20): spot((0, z - 8, 30), (0, z + 6, 0), 42000 * k, ROSE, 40)
    spot((-26, -30, 26), (0, 0, 22), 90000 * k, ROSE, 46); spot((28, -26, 20), (0, 0, 22), 90000 * k, BLUE, 46); spot((0, 20, 44), (0, 61, 6), 130000 * k, (1, .06, .2), 70); spot((0, -30, 12), (0, 0, 27), 26000 * k, AMBER, 40)
    for x, z in ((-74, -46.5), (-44, -41.5), (-74, -7.5), (-44, -2.5), (-74, 32.5), (-44, 37.5), (78, -47.5), (81, 32.5), (18, -56), (46, -40), (56, 40)): point((x, z, 2.3), 900 * k, AMBER, .5)
    for x in (47, 53, 59, 65, 70): [point((x, z, -2.2), 1500 * k, (.02, .55, 1), .4) for z in (-6, 6)]
    for x, z in ((-44, 14.5), (-87, 40), (62, -39)): point((x, z, -.8), 500 * k, (.02, .55, 1), .3)
    beams = [((d * 104, z, 31), (d * 30, z * .4 - 6, 0), c) for d in (-1, 1) for z, c in ((-40, ROSE), (14, BLUE), (66, VIOLET))] + [((x, 84, 48), (x * .45, 10, 0), c) for x, c in ((-60, BLUE), (-22, ROSE), (22, ROSE), (60, BLUE))]
    for a, b, c in beams: beam(b, a, 5, .4, c, .10 * k); spot(a, b, 120000 * k, c, 18)
if view == 'pool':
    spot((62, -26, 16), (80, 8, 7), 90000 * k, ROSE, 44); spot((98, -8, 10), (80, 8, 9), 50000 * k, VIOLET, 50); point((78, 4, 2.6), 900 * k, AMBER, .5); spot((50, -30, 14), (52, -15, 0), 16000 * k, ROSE, 60)
if view == 'row': spot((-66, -16, 9), (-46, 3, 2), 14000 * k, ROSE, 60); spot((-40, -16, 12), (-40, 4, 2), 9000 * k, VIOLET, 60)
if view == 'air' and k:
    # The floodlights of the set, warm white from the masts, so paint, lawns and roofs keep their own colour under the neon.
    for d in (-1, 1):
        for z in (-40, 14, 66): spot((d * 103, z, 31), (d * 42, z * .8, 0), 95000 * k, (1, .74, .52), 96, 1, 1.5)
        spot((d * 44.6, 89, 31), (d * 22, 30, 0), 65000 * k, (1, .74, .52), 90, 1, 1.5); spot((d * 60, 40, 44), (d * 84, 96, 6), 90000 * k, (ROSE, BLUE)[d > 0], 80, 1, 2); spot((d * 70, 0, 44), (d * 118, 0, 6), 90000 * k, (BLUE, ROSE)[d > 0], 100, 1, 2)
    for x, z, c in ((-59, -36, ROSE), (-59, 3, VIOLET), (-59, 42, ROSE), (59, -42, BLUE), (59, 0, VIOLET), (68, 40, ROSE), (-22, -48, BLUE), (22, -48, ROSE), (0, 34, ROSE)): spot((x, z - 14, 50), (x, z, 0), 150000 * k, c, 74, 1, 2)
    lamp((0, -20, 80), (0, 0, 0), 120, 34000 * k, (.42, .32, 1))
if far:   # no lamp may glare back at the lens from the wet road
    for l in bpy.data.objects:
        if l.type == 'LIGHT': l.visible_glossy = False
if view == 'air': camera((0, -98, 56), (0, 0, 5), 74)
elif view == 'street': camera((-5.2, -61, 1.1), (1.5, 0, 14.5), 58)
elif view == 'pool': camera((49.4, -13.3, 1.7), (78, 7, 6), 62)
elif view == 'row': camera((-50.3, -11.6, 1.3), (-28, 4.5, 6.2), 66)
if not far: lawn(sc.camera.location, 48)   # as in the game, blades only stand close to the eye
for a in args:   # crop=left,bottom,right,top looks at one part, from 0 to 1
    if a.startswith('crop='): r = sc.render; r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_min_y, r.border_max_x, r.border_max_y = map(float, a[5:].split(','))
shoot(f'{OUT}/{out}.png')
