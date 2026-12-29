"""blender -b -P cast.py -- <robot|Runner> <out> [action:t] [az] [test]   Portrait of one robot in Neon Night light, transparent."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from neon import *
who, out = args[:2]; pose = args[2] if len(args) > 2 else 'Idle:0'; az = float(args[3]) if len(args) > 3 else 24; test = 'test' in args
if who == 'Runner':
    bpy.ops.wm.open_mainfile(filepath=SRC + '/ArtSource/Coach.blend')
    keep = {'Relay', 'Optics', 'Impeller', 'Impeller.001'}
    for o in list(bpy.data.objects):
        if o.name not in keep: bpy.data.objects.remove(o)
        else: o.matrix_world = Matrix.Diagonal((-1, 1, 1, 1)) @ Matrix.Translation((-3, 0, 0)) @ o.matrix_world   # authored mirrored, like every Coach part
    for m in bpy.data.materials:
        b = m.use_nodes and next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if b:
            b.inputs['Base Color'].default_value = m.diffuse_color; b.inputs['Metallic'].default_value = m.metallic; b.inputs['Roughness'].default_value = m.roughness
            g = dict(Hot=9, Glint=5, Quartz=2, Lens=0).get(m.name, 0) or (1.2 if m.name == 'Turn lamp' else 0)
            if m.name in ('Coated glass',): b.inputs['Emission Color'].default_value = (1, .3, .04, 1); b.inputs['Emission Strength'].default_value = 2.2
            elif g: b.inputs['Emission Color'].default_value = m.diffuse_color; b.inputs['Emission Strength'].default_value = g
    top, mid = 1.15, .5
else:
    bpy.ops.wm.open_mainfile(filepath=f'{SRC}/ArtSource/Cast/blend/{who}.blend')
    for o in list(bpy.data.objects):
        if o.type in ('LIGHT', 'CAMERA') or '_LOD1' in o.name or '_LOD2' in o.name: bpy.data.objects.remove(o)
    rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    if pose != 'none': a, t = pose.split(':'); act(rig, a, float(t))
bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
pts = []
for o in bpy.data.objects:
    if o.type == 'MESH' and not o.hide_render: e = o.evaluated_get(dg); pts += [e.matrix_world @ v.co for v in list(e.data.vertices)[::7]]
lo, hi = Vector([min(p[i] for p in pts) for i in range(3)]), Vector([max(p[i] for p in pts) for i in range(3)]); c = (lo + hi) / 2; h = hi.z - lo.z; print('BOUNDS', lo, hi)
for n, k in (('Lens', 3.2), ('Beacon', 6)):     # the eyes carry the picture
    m = bpy.data.materials.get(n); b = m and next((x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'), None)
    if b:
        s = b.inputs['Emission Strength']
        if s.is_linked:
            q = m.node_tree.nodes.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; q.inputs[1].default_value = k; m.node_tree.links.new(s.links[0].from_socket, q.inputs[0]); m.node_tree.links.new(q.outputs[0], s)
        else: s.default_value *= k
sc = gpu(24 if test else 220, (500, 600) if test else (1500, 1800)); world((.02, .012, .06)); s = h / 2
E3 = s * s
lamp(c + Vector((-3.2, .9, 1.4)) * s, c, 1.6 * s, 620 * E3, ROSE, 4 * s)                # crimson rim, left
lamp(c + Vector((3.1, 1.3, 1.0)) * s, c, 1.4 * s, 760 * E3, BLUE, 4 * s)                # indigo rim, right
lamp(c + Vector((1.4, -3.4, 2.2)) * s, c + Vector((0, 0, .2)) * s, 1.1 * s, 62 * E3, (1, .78, .62))   # small warm key so the paint still reads
lamp(c + Vector((-1.8, -2.4, -1.1)) * s, c, 1.2 * s, 105 * E3, AMBER)                    # footlight
lamp(c + Vector((.2, 1.2, 3.4)) * s, c, 1.6 * s, 260 * E3, (1, .16, .45))              # overhead pink
fov = 20; dist = max(h * 1.08, (hi - lo).xy.length * 1.02 * 1.2) / 2 / math.tan(math.radians(fov / 2)) * 1.04
camera(orbit(c, az, -3, dist), c, fov); shoot(f'{OUT}/{out}.png')
