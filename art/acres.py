"""Lucky Acres exactly as the game builds it: the same meshes on the same spots as Runtime/Acres*.cs, Plots.json and
MapCrowd.bytes. Game coordinates everywhere (y is up). Left out on purpose: the holding room, backstage and everything of the ending."""
import json
from lot import *
from lot import raw, pal
import lot
TUNGSTEN, PARLOUR, KITCHEN, POOL = (1, .5, .16), (1, .62, .3), (1, .8, .55), (.05, .55, 1)
IVORY, TEAL, RED, SUN, INK = 0xffefcf, 0x11858b, 0xdf4135, 0xffbc39, 0x263345
COACH = [(.48, .012, .014), (.07, .25, .46), (.012, .29, .29), (.66, .43, .17), (.42, .018, .03), (.14, .34, .43), (.012, .25, .26)]
SWAP = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
coach, POWER = {}, [1.]
link = lambda o: bpy.context.scene.collection.objects.link(o)

# --- cars and the older props, which carry their colour in the vertices ---
def read_coach():
    for p in ('Bodies', 'Festival'):
        s = io.BytesIO((LOT.parent / 'Coach' / f'{p}.bytes').read_bytes()); n, = struct.unpack('<i', s.read(4))
        for _ in range(n): name = s.read(s.read(1)[0]).decode(); v, k = struct.unpack('<ii', s.read(8)); coach[name] = (s.read(v * 36), s.read(k * 4), v, k)
def enamel(tone=None, film=False, made={}):
    key = (tone, film)
    if key in made: return made[key]
    m = bpy.data.materials.new(f'enamel{tone}{film}'); m.use_nodes = True; t = m.node_tree; N, K = t.nodes.new, t.links.new; bs = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED')
    def math_(op, a, b=None, c=None):
        n = N('ShaderNodeMath'); n.operation = op
        for i, q in enumerate((a, b, c)):
            if q is None: continue
            if isinstance(q, (int, float)): n.inputs[i].default_value = q
            else: K(q, n.inputs[i])
        return n.outputs[0]
    def mix(f, a, b):
        n = N('ShaderNodeMix'); n.data_type = 'RGBA'; K(f, n.inputs[0])
        for i, q in ((6, a), (7, b)):
            if isinstance(q, tuple): n.inputs[i].default_value = (*q, 1)
            else: K(q, n.inputs[i])
        return n.outputs[2]
    col = N('ShaderNodeAttribute'); col.attribute_name = 'tint'; fin = N('ShaderNodeAttribute'); fin.attribute_name = 'finish'; f = N('ShaderNodeSeparateXYZ'); K(fin.outputs['Vector'], f.inputs[0]); base, rough = col.outputs['Color'], math_('SUBTRACT', 1., f.outputs[1])
    tc = N('ShaderNodeTexCoord')
    if tone is not None:   # the factory teal takes the paint of this car, flat door skins are walnut
        d = N('ShaderNodeVectorMath'); d.operation = 'DISTANCE'; K(col.outputs['Vector'], d.inputs[0]); d.inputs[1].default_value = (.0044, .4287, .4179); body = math_('LESS_THAN', d.outputs['Value'], .09)
        p = N('ShaderNodeSeparateXYZ'); K(tc.outputs['Object'], p.inputs[0]); q = N('ShaderNodeSeparateXYZ'); K(tc.outputs['Normal'], q.inputs[0])
        wood = math_('GREATER_THAN', math_('ABSOLUTE', q.outputs[0]), .8)
        for test in (math_('GREATER_THAN', p.outputs[2], .545), math_('LESS_THAN', p.outputs[2], .945), math_('GREATER_THAN', p.outputs[1], -2.45), math_('LESS_THAN', p.outputs[1], 1.12)): wood = math_('MULTIPLY', wood, test)
        w = N('ShaderNodeTexWave'); w.bands_direction = 'Z'; w.inputs['Scale'].default_value = 5; w.inputs['Distortion'].default_value = 3; K(tc.outputs['Object'], w.inputs[0])
        base = mix(body, base, mix(wood, COACH[tone % 7], mix(w.outputs[1], (.105, .028, .009), (.235, .075, .025)))); rough = math_('MULTIPLY', rough, math_('SUBTRACT', 1., math_('MULTIPLY', body, .45)))
    g = N('ShaderNodeTexImage'); g.image = bpy.data.images.load(str(LOT.parent / 'Coach' / 'Patina.png'), check_existing=True); g.image.colorspace_settings.name = 'Non-Color'; g.projection = 'BOX'; g.projection_blend = .2
    mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.52,) * 3; K(tc.outputs['Object'], mp.inputs[0]); K(mp.outputs[0], g.inputs[0]); s = N('ShaderNodeSeparateColor'); K(g.outputs[0], s.inputs[0])
    wear = math_('MAXIMUM', math_('SUBTRACT', s.outputs[2], .2), 0.); base = mix(math_('MULTIPLY', wear, .68), base, (.33, .31, .29)); rough = math_('ADD', rough, math_('MULTIPLY', wear, .28))
    K(base, bs.inputs['Base Color']); K(rough, bs.inputs['Roughness']); K(f.outputs[0], bs.inputs['Metallic']); K(base, bs.inputs['Emission Color']); K(math_('MULTIPLY', f.outputs[2], 1.25 * lot.GLOW[0]), bs.inputs['Emission Strength'])
    if film: bs.inputs['Alpha'].default_value = .72; bs.inputs['Roughness'].default_value = .06
    made[key] = m; return m
def coach_mesh(name):
    key = 'coach ' + name
    if key in meshes: return meshes[key]
    vb, ib, v, k = coach[name]; r = np.frombuffer(vb, np.dtype([('p', '<f4', 3), ('n', '<f4', 3), ('c', 'u1', 4), ('u', '<f4', 2)])); f = np.frombuffer(ib, '<u4').reshape(-1, 3)[:, ::-1]
    me = bpy.data.meshes.new(key); me.vertices.add(v); me.vertices.foreach_set('co', r['p'][:, [0, 2, 1]].ravel()); me.loops.add(k); me.loops.foreach_set('vertex_index', f.ravel().astype(np.int32)); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, k, 3, dtype=np.int32)); me.update(calc_edges=True)
    me.polygons.foreach_set('use_smooth', np.ones(len(f), bool)); c = r['c'].astype('f4') / 255; c[:, :3] = np.where(c[:, :3] <= .04045, c[:, :3] / 12.92, ((c[:, :3] + .055) / 1.055) ** 2.4)
    me.attributes.new('tint', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', c[:, :3].ravel()); me.attributes.new('finish', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', np.column_stack((r['u'], c[:, 3] * 4.25)).astype('f4').ravel())
    me.normals_split_custom_set_from_vertices(r['n'][:, [0, 2, 1]]); me.materials.append(enamel()); meshes[key] = me; return me

# --- placing ---
def euler(yaw=0, pitch=0, roll=0):   # Unity turns around z, then x, then y
    y, p, r = (math.radians(q) for q in (yaw, pitch, roll)); return Matrix(((math.cos(y), 0, math.sin(y)), (0, 1, 0), (-math.sin(y), 0, math.cos(y)))) @ Matrix(((1, 0, 0), (0, math.cos(p), -math.sin(p)), (0, math.sin(p), math.cos(p)))) @ Matrix(((math.cos(r), -math.sin(r), 0), (math.sin(r), math.cos(r), 0), (0, 0, 1)))
def look(d): f = Vector(d).normalized(); r = Vector((0, 1, 0)).cross(f).normalized(); u = f.cross(r); return Matrix((r, u, f)).transposed()
def at(p, turn=None, s=(1, 1, 1)): return Matrix.Translation(p) @ (turn or Matrix.Identity(3)).to_4x4() @ Matrix.Diagonal((*s, 1))
def put(name, m):
    o = bpy.data.objects.new(name, mesh(name) if name in raw else coach_mesh(name)); o.matrix_world = SWAP @ m @ SWAP; link(o); return o
def P(name, x, y, z, yaw=0, s=1):
    if name in ('Surfboard', 'RailSeat') or name in raw or name in coach: return put(name, at((x, y, z), euler(yaw), (s, s, s)))
    raise KeyError(name)
def near(k, x, z, s=1): return P(k, x, 0, z, (x * 71 + z * 37) % 360, s * (.92 + .16 * ((x * .37 + z * .73) % 1)))
def palm(x, z, k): return near(('PalmA', 'PalmB', 'PalmC')[k], x, z)
def hedges(x, z, n, yaw=0):
    a = math.radians(yaw)
    for i in range(n): d = (i - (n - 1) / 2) * 2.95; P('Hedge', x + d * math.cos(a), 0, z - d * math.sin(a), yaw + i % 2 * 180)
def flat(rgb, made={}):
    if rgb not in made:
        c = [((rgb >> s & 255) / 255) for s in (16, 8, 0)]; c = [q / 12.92 if q <= .04045 else ((q + .055) / 1.055) ** 2.4 for q in c]; m = bpy.data.materials.new(f'flat{rgb:x}'); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = .45; made[rgb] = m
    return made[rgb]
def cube(mat, made={}):
    if mat.name not in made: bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; made[mat.name] = o.data; o.data.materials.append(mat); bpy.data.objects.remove(o)
    return made[mat.name]
def bar(p, size, rgb, turn=None): o = bpy.data.objects.new('Bar', cube(flat(rgb))); o.matrix_world = SWAP @ at(p, turn, size) @ SWAP; link(o); return o
def glass(made=[]):
    if not made:
        m = bpy.data.materials.new('pane'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N, K = t.nodes.new, t.links.new; g = N('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = .03; tr = N('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (.82, .92, .9, 1); fr = N('ShaderNodeFresnel'); fr.inputs[0].default_value = 1.5; x = N('ShaderNodeMixShader'); K(fr.outputs[0], x.inputs[0]); K(tr.outputs[0], x.inputs[1]); K(g.outputs[0], x.inputs[2]); o = N('ShaderNodeOutputMaterial'); K(x.outputs[0], o.inputs[0]); made.append(m)
    return made[0]
def pane(p, size, yaw=0): o = bpy.data.objects.new('Pane', cube(glass())); o.matrix_world = SWAP @ at(p, euler(yaw), size) @ SWAP; link(o); return o
def lit(x, y, z, color, strength, size=.12):
    """A practical of the set. strength is the game's own number."""
    if POWER[0]: point((x, z, y), strength * 26 * POWER[0], color, size)
def car(x, y, z, tone, yaw=180, s=(2.42 / 2.42, 1.96 / 1.97, 1.)):
    m = at((x, y, z), euler(yaw), s)
    for name, q in [('Coach', at((0, 0, 0))), ('Windows', at((0, 0, 0)))] + [('Wheel', at((d * 1.019, .437, w), euler(180 if d < 0 else 0))) for d in (1, -1) for w in (1.67, -1.72)]:
        o = put(name, m @ q)
        if name != 'Wheel': o.material_slots[0].link = 'OBJECT'; o.material_slots[0].material = enamel(tone) if name == 'Coach' else enamel(None, True)
    return m
def estate(x, z, tone, yaw=180, y=0):
    m = car(x, -.09, z, tone, yaw)
    if tone % 2 == 0: put('Surfboard', m @ at((0, 2.02, -.4)))
def bank(p, aim, s): put('LampBank', at(p, look(Vector(p) - Vector(aim)), (s, s, s)))
def fence(x, z, n=3):
    for i in range(n):
        a = x + (i - (n - 1) / 2) * 3; P('Picket', a, .53, z, 180); P('PicketPost', a + 1.5, 0, z)
        if i == 0: P('PicketPost', a - 1.5, 0, z)
def flags(a, b, sag=1.): pennants(a, b, sag)

# --- the districts, in the order of the game ---
def auditorium():
    for d in (1, -1):
        for part in ('Stands', 'Shell', 'ShellRibs'): prop(part, flip=d)
        for x, y, z, yaw, s in ((130.6, 20, -34, 90, 1.5), (130.6, 20, 38, 90, 1.5), (31, 17, 98.6, 0, 1.25), (99, 17, 107.6, 24, 1.25)): P('Rainbow', x * d, y, z, yaw * d, s)
        for z in (-40, 14, 66): P('Mast', 105.4 * d, -.05, z); bank((104.5 * d, 32.35, z), (20 * d, 0, z * .6), 1.25); bank((104.5 * d, 29.35, z), (50 * d, 0, z), 1.25)
        P('Mast', 44.6 * d, -.05, 90.4); bank((44.6 * d, 32.6, 89.6), (10 * d, 0, 20), 1.25); bank((44.6 * d, 29.6, 89.6), (30 * d, 0, 30), 1.25)
    P('EastSign', 111.02, 2.6, -6, 90); P('SignArch', -67, 16, 107.4, 0, 1.9); P('SignCloud', 67, 16, 107.4, 0, 1.9); P('SignArch', 0, 17, -104.6, 180, 1.4)
def trusses():
    for z in (-46, -8, 30, 68):
        y = 46 if z == 68 else 52
        for j in range(-8, 9): P('Truss', j * 12, y, z)
        for j in range(-7, 8, 2):
            bank((j * 12, y - 2.6, z - .6), (j * 5, 0, z * .45 - 14), 1.15)
            for x, yaw in ((5.4, j * 20), (-5.4, 160 + j * 20)): put('Fresnel', at((j * 12 + x, y - 1.5, z), euler(yaw, -48), (1.5,) * 3))
    for j in range(-7, 8): P('Truss', j * 12, 45, -98.6)
    for j in range(-7, 8, 2): P('Fresnel', j * 12, 43.6, -98.4, 180, 2.4)
    for d in (-1, 1): [P('Truss', 88 * d, 47, j * 12, 90) for j in range(-6, 7)]
def bunting():
    for i in range(8): a = math.radians(i * 45 + 22.5); flags((9.8 * math.sin(a), 19.6, 9.8 * math.cos(a)), (44 * math.sin(a), 14.5, 44 * math.cos(a)))
    for z in (-49, -34): flags((-10.9, 8.6, z), (10.9, 8.6, z), 1.2)
    for d in (-1, 1):
        flags((11 * d, 9.4, -51), (34 * d, 9.4, -52))
        for a, b, s in (((105, 20, -40), (105, 20, 14), 1.3), ((105, 20, 14), (105, 20, 66), 1.3), ((105, 22, 66), (44.6, 22, 90), 1.3), ((44.6, 21, 89), (16, 19, 58), 1.2), ((105, 24, -40), (16, 15, -68), 1.3), ((60, 13, -20), (105, 18, 14), 1.2), ((30, 9, -20), (64, 9, -20), 1), ((30, 9, 24), (64, 9, 24), 1)): flags((a[0] * d, *a[1:]), (b[0] * d, *b[1:]), s)
def gate():
    P('Arch', 0, 0, -67)
    for d in (-1, 1):
        prop('GateWing', z=-67, flip=d); P('Drum', 6.35 * d, -.05, -69.6, 0, 1.2); P('DrumFlowers', 6.35 * d, -.03, -69.6, d * 70, 1.2)
        for a, n in ((-81, 6), (-64.8, 3)):
            for i in range(n): P('Stanchion', 3.98 * d, -.05, a + i * 2); i < n - 1 and P('Rope', 3.98 * d, -.05, a + i * 2)
        P('Drum', 10.7 * d, -.05, -67.9, 0, .8); P('PalmC', 10.7 * d, .55, -67.9, d * 50, .62); lit(1.9 * d, 5.2, -66.9, TUNGSTEN, 14); lit(3.1 * d, .8, -72.4, TUNGSTEN, 40)
def roads():
    P('Ground', 0, 0, 0); P('Carpet', 0, 0, 0); gate()
    for d in (-1, 1):
        for z in (-50, -43, -36, -29): palm(d * 10.9, z, z & 1)
        for z in (-46, -39, -32): P('Standard', d * 2.9, 0, z)
        for z in range(-49, -24, 4): P('BedWarm' if z % 8 == 0 or z == -49 else 'BedPink', d * 2.75, 0, z, 90, .92)
        for z in (-46, -32): P('CobraLamp', d * 10.05, 0, z + .5, 180 if d > 0 else 0); lit(d * 7.6, 5.6, z + .5, TUNGSTEN, 22)
        P('Bench', d * 13.2, 0, -40, -90 * d); P('Hydrant', d * 10.3, 0, -52.2)
        for z in range(-52, 84, 13): near('PalmB' if z % 2 == 0 else 'TreeB', 107 * d, z)
        for z in range(-46, 80, 13):
            hedges(109.2 * d, z, 3, 90); near('Bougain' if z % 3 == 0 else 'Hibiscus', 106.2 * d, z + 3.5); P('Bench', 103.6 * d, 0, z + 6, -90 * d)
            if z % 2 == 0: P('Standard', 102.4 * d, 0, z)
        for a, b in ((17, 42), (48, 72), (78, 101)):
            n = (b - a) // 3
            if d * a == 17:
                for i in range(6): P('BlockWall', 19.1 + i * 4.15, 0, -65.7, 0, .92); near('Paradise', 18 + i * 4.15, -65, .95); near('Agave' if i % 2 == 0 else 'Agapanthus', 20.1 + i * 4.15, -65, .9)
            else: hedges((a + b) / 2 * d, -65.4, n)
            for i in range(n): P('BedPink' if i % 3 == 1 else 'BedWarm', (a + 1.9 + i * 3) * d, 0, -64.3)
            palm((a + 4) * d, -64.9, 2); palm((b - 4) * d, -64.9, 0)
        for k, x, z, s in (('TreeA', 20.5, 17, 1), ('TreeB', 20.4, -16.8, 1), ('RockA', 22, 14.4, .7), ('Agave', 21.2, -13.6, 1), ('BedGold', 22, -11, .9), ('Daisies', 21.4, 12.2, 1), ('Agave', 22.8, 13.4, .8)): near(k, d * x, z, s)
    for k, x, z, s in (('TreeA', -19.8, -33.5, 1), ('TreeC', -19.5, -47.5, .86), ('Roses', -14, -35, 1), ('RockB', -13.4, -32, .8), ('Agave', -14.6, -31.2, 1), ('Bougain', -21.3, -36.4, .9), ('PalmC', -13.6, -49, 1)): near(k, x, z, s)
    P('Bench', -16.8, 0, -42.2, 180); hedges(-22.6, -46, 3, 90)
def tower():
    P('Tower', 0, 0, 0)
    for i in range(4):
        P('PlazaBed', 0, 0, 0, i * 90)
        for k in range(3): a = math.radians(i * 90 + 27 + k * 18); r = 11.2 + .35 * (k % 2); near('RockA' if k == 1 else 'Agave', r * math.sin(a), r * math.cos(a), .62 if k == 1 else .95)
        for q in (20, 70): a = math.radians(i * 90 + q); P('Standard', 12.75 * math.sin(a), 0, 12.75 * math.cos(a), 0, .72)
def homes():
    plans = {h['key']: h for h in json.loads((LOT / 'Plots.json').read_text('utf-8'))['homes']}
    for key, ax, az in (('HouseSun', -74, -39), ('HouseCream', -44, -34), ('HouseRose', -74, 0), ('HouseBlue', -44, 5), ('HouseSalmon', -74, 40), ('HouseMint', -44, 45), ('HouseTeal', 78, -40), ('HouseCoral', 81, 40)):
        h = plans[key]; P(key, ax, 0, az); P(key + 'In', ax, 0, az)
        for p in h['props']:
            P(p['k'], ax + p['x'], p['y'], az + p['z'], p['yaw'], p['s'])
            if p['k'] == 'CeilingFan': P('FanBlades', ax + p['x'], p['y'], az + p['z'], p['yaw'], p['s'])
        for p in h['panes']:
            x, y, z, yaw = ax + p['x'], p['y'], az + p['z'], p['yaw']
            if p['label'] == 'Garden fence': P('Picket', x, y, z, yaw + 180); continue
            if p['label'] == 'Garage door': P('GarageDoor', x, y, z, yaw); continue
            if p['frame']: P(p['frame'], x, y, z, yaw)
            if p['glass']: o = P(p['glass'], x, y, z, yaw); o.material_slots[0].link = 'OBJECT'; o.material_slots[0].material = glass()
            else: pane((x, y, z), (p['w'] - .05, p['h'] - .05, .012), yaw)
        l = h['lamps']
        for i in range(0, len(l), 6): lit(ax + l[i], l[i + 1], az + l[i + 2], (PARLOUR, TUNGSTEN, KITCHEN)[int(l[i + 5])], l[i + 3])
    for p in json.loads((LOT / 'Pools.json').read_text('utf-8'))['pools']:
        x0, x1, z0, z1 = p['hole']; water(x0, z0, x1, z1)
        if p['name']: P('Pool' + p['name'], 0, 0, 0); lit(*p['lamp'], POOL, 20, .3)
        if p['name'] == 'Blue': P('BeachBall', p['x'] + 1.7, .01, p['z'] + .1)
def neighborhood():
    homes()
    for x, z, k in ((-69.2, -50, 2), (-39.2, -16, 5), (-69.2, 29.8, 1), (85.8, 29.8, 4)): estate(x, z, k); near('Agave', x + 2.8, z + .6, .8)
    for x, z in ((-66.45, -45.9), (-36.45, -1.9), (-66.45, 33.1), (88.55, 33.1), (-35.3, -39.9), (-85.9, 11.4), (-35.4, 38.7), (86.6, -46.2)): P('Cooler', x, 0, z, 180)
    for i in range(4): estate(-35 - i * 6, -51.4, i + 3)
    estate(12.6, -60.8, 6, 112); near('TreeA', 90, 34)
    for x, z in ((-64.6, -31), (-64.7, 48), (-53.6, -12), (-33.6, -12), (-33.6, 48), (34, -51), (66, -51.5)): palm(x, z, int(abs(x)) % 3)
    for x, z in ((-91, 17), (91, 44), (-34.2, 8)): near('Bougain', x, z, 1.05)
    for x, z, y in ((-50, -13.6, 30), (-52, -13, -10), (72, 30.6, -10)): P('LawnChair', x, 0, z, 180 + y)
    for x, z in ((-79, -15.2), (-80, -15.3), (-78.6, -15.9), (-88.6, 30.6)): P('Flamingo', x, 0, z, x * 40 + z * 7)
    hedges(91.6, 41, 3, 90)
    for x, z in ((-65, 9.8), (-65, -46), (-34, -42), (34.4, 30)): P('Bin', x, 0, z)
    for z in (-50, -31, -16, 2, 15, 30, 49):
        for x in (-54.4, -32.7, 32.7):
            if not (x > 0 and -20 < z < 20 and z not in (-16, 15)): P('Standard', x, 0, z); lit(x, 5.2, z, TUNGSTEN, 9)
    # The party on the lawn of HouseMint.
    for a in (-51.75, -46.25, -43.25, -40.25, -37.25): P('Picket', a, .53, 27.9, 180); [P('PicketPost', a + 1.5 * d, 0, 27.9) for d in (-1, 1)]
    P('Oak', -53.7, 0, 33.6, -12, .95); P('PartyTable', -52, 0, 30.6, 8); P('Balloons', -53.4, -.05, 30.1); P('ParasolRed', -42.6, 0, 33.4); P('Ivy', -52.6, 0, 27.72); P('Mailbox', -47.4, 0, 27.2)
    for x, z, y in ((-52.4, 32.1, 172), (-50.6, 31.8, 200), (-44.1, 33, 70), (-41.1, 33.8, -75)): P('LawnChair', x, 0, z, y)
    for k, a, b in (('Paradise', -53.6, 37.4), ('Agapanthus', -36, 29.3), ('Agapanthus', -37.3, 29.2), ('Hibiscus', -35, 30.4), ('Agapanthus', -38.6, 29.4), ('Paradise', -34.6, 32.6)): near(k, a, b)
def garage():
    P('Garage', 18, 0, -50)
    for d in (-1, 1): P('Service', 18 + 3 * d, 0, -52, 180); lit(18 + 2.9 * d, 2.6, -52, KITCHEN, 14); lit(18 + 2.9 * d, 2.6, -47, KITCHEN, 14); lit(18 + 3.4 * d, 3, -58, TUNGSTEN, 20)
    for k, x, z, y in (('TyreRack', 13.6, -45.15, 0), ('OilRack', 16.1, -45.1, 0), ('ToolChest', 19.4, -45.1, 0), ('Workbench', 21.9, -45.1, 0), ('Stool', 21.2, -46.1, 0), ('Stool', 22.4, -46.3, 0), ('OilDrum', 17.8, -45.3, 0), ('OilDrum', 12.8, -46.9, 0), ('OilDrum', 12.8, -47.6, 40)): P(k, x, .015, z, y)
    for z in (-53.5, -51, -48.6, -46.2): near('Paradise', 25, z, .9); near('Agave' if z < -50 else 'Roses', 10.9, z)
    P('BlockWall', 9.95, 0, -55.6, 90, .82); palm(10.9, -44.6, 1); palm(25, -44.4, 0); palm(21.5, -41, 1); near('TreeA', 20.4, -33); near('RockC', 13.4, -31.4); near('Agave', 14.6, -30.6); hedges(18, -42.9, 3); near('Bougain', 12.6, -36, .95)
def club():
    for n in ('Coping', 'Basin', 'PoolGear', 'DiveTower', 'DeckBase', 'Launch'): P(n, 0, 0, 0)
    for z in (-8, -4, 4, 8): P('LaneRope', 58, .115, z)
    for i in range(3): P('PoolRail', 47 + i * 9, .11, -11.3); P('PoolRail', 51 + i * 9, .11, 11.3, 180)
    P('LifeRing', 46.1, .62, -12.12, 20)
    for i, (x, z) in enumerate(((43, 15.2), (51, -15.2), (59, 15.2), (67, -15.2), (75, 15.2), (83, -15.2))): P('Parasol' if i % 3 == 1 else 'ParasolRed', x, 0, z, i * 25); P('SideTable', x + 2.1, 0, z + .6); P('RailSeat', x + 1.3, .02, z, 180 if z > 0 else 0); P('RailSeat', x - 1.35, .02, z + .1, 172 if z > 0 else 8)
    for z in (-9, 0, 9): P('CabanaTent', 36.4, .01, z, -90); P('RailSeat', 36.2, .02, z - .6, 90); P('RailSeat', 39.6, .02, z + .9, 84); lit(36.4, 2.2, z, TUNGSTEN, 12)
    for x, z, k in ((34.6, -17, 1), (34.6, 17, 0), (92.4, -16.5, 0), (92.4, 16.4, 1), (92.6, 0, 0), (66.5, 16.9, 2), (48, 17, 2), (75.6, -17, 2), (34.5, 4.6, 2), (88.6, -8, 2)): palm(x, z, k)
    for x, z in ((74.2, 3.7), (88.4, 3.2), (88.4, 11.2), (40.6, -16.4), (58.4, 17.2), (72.4, -15.6), (86, 16.6)): P('Drum', x, 0, z, 0, .62); P('Paradise' if x > 60 else 'Agave', x, .5, z, x * 30, .95)
    P('Guard', 41, 0, 3.6, -90)
    for i in range(4): P('RailSeat', 91, .02, -12 + i * 3, -90); hedges(93.6, -13 + i * 8.8, 2, 90)
    for x, n in ((43, 5), (61, 6), (82, 5)): hedges(x, 18.3, n)
    for x in (44, 52.4, 60.8, 69.2, 77.6): P('BlockWall', x, 0, -18.6)
    for x in (48.2, 56.6, 65, 73.4): P('BedPink', x, 0, -18.6)
    lit(79, 2.2, .6, TUNGSTEN, 20); lit(82.4, 8, 7, TUNGSTEN, 30); lit(82.6, 5, 7, TUNGSTEN, 30)
    for i, (x, z) in enumerate(((46, -38), (56, 39))):
        P('PumpHouse' if i else 'Pavilion', x, 0, z)
        for d in (-1, 1):
            fence(x + 6 * d, z - 8); P('Cooler', x + 5 * d, 0, z + 3, 180); P('LifeRing', x + 6.82 * d, 1.62, z, 90); lit(x + 3.4 * d, 3.4, z, TUNGSTEN, 26)
            if not i: P('Chester', x + 4 * d, 0, z, -90 * d)
    P('BarSet', 46, 1.18, -34.5); P('FilterTank', 51.6, 0, 40.2, 180); P('FilterTank', 51.4, 0, 36.6, 160, .82); P('Boiler', 50.4, 0, 43.4, 180); P('Pipes', 49.25, 0, 38.4, 90); P('Pipes', 62.8, 0, 36.6, -90); P('Valve', 53.6, 0, 41.9, 20); P('PumpMotor', 60.6, 0, 40.4, 70); P('Valve', 60.8, 0, 37.4, 200, .9)
    for k, x, z in (('Paradise', 47, 31.4), ('Paradise', 65, 31.4), ('Agave', 47.4, 46.4), ('Agave', 64.8, 46.4), ('Hibiscus', 38.6, -46.2), ('Paradise', 54, -46.4), ('Roses', 54.4, -31.4), ('Paradise', 37.4, -31.4), ('Bougain', 36, 34), ('TreeA', 37.6, 42), ('TreeB', 37.8, 30.4)): near(k, x, z)
    for x in (47.6, 64.6): P('BlockWall', x, 0, 48.6, 0, .9)
    hedges(38.2, -49.9, 2); hedges(60, -29.2, 3)
    for i in range(-3, 4): P('PumpLeaf', 56 + i * 2, 1.83, 44.5, 180)
    # The lift to the boards.
    X, Z = 80.6, 9.32; bar((X, 3.05, Z), (1.72, .1, 1.66), SUN); bar((X, 14.2, 10.24), (1.9, .2, .24), TEAL)
    for d in (-1, 1): bar((X + .74 * d, 8.6, 10.24), (.13, 11.2, .13), TEAL)
    for i, y in enumerate((6.18, 9.18, 12.18)):
        for a, b in ((76.8 + i, 79.62), (81.58, 83.3)):
            for h in (.35, .68, 1): bar(((a + b) / 2, y + h, 8.36), (b - a, .05, .05), IVORY)
            for x in (a, b): bar((x, y + .5, 8.36), (.06, 1, .06), IVORY)
def studio():
    P('PrizeHouse', 0, 0, 0); P('PrizeMarquee', 0, 0, 0); P('PrizeDrape', 0, 0, 54.2); P('BoothShell', 0, 0, 0)
    for d in (-1, 1):
        for x in (3.4, 6.6, 9.8): P('PrizeColumn', x * d, 0, 53.2); lit((x + .2) * d, .5, 51.7, TUNGSTEN, 20)
        for j in range(6):
            z = 26 + j * 5; P('PourBox' if j % 2 else 'StoneBox', 12 * d, 0, z); P('Flight', 7 * d, .54, z, 180)
            for k, x, y, w, yaw, s in ((('Bougain', 12, .7, .2, 61, .86), ('Hibiscus', 11.2, .78, -.8, 43, 1), ('Hibiscus', 12.8, .78, -.8, 23, 1)) if j % 2 else (('Paradise', 12.5, .78, .4, 77, 1.05), ('Agave', 11.4, .78, -.7, 31, .9), ('Agapanthus', 11.4, .78, .8, 50, 1))): P(k, x * d, y, z + w, j * yaw, s)
        for k in range(5): near('Paradise' if k % 2 else 'Bush', (12.6 + k * 3.6) * d, 55.6)
        hedges(20.4 * d, 53.9, 4); P('BedGold', 17.4 * d, 0, 50.6); P('BedPink', 20.4 * d, 0, 50.6); palm(23.2 * d, 48.5, 1); palm(26.5 * d, 57.2, 0); P('Standard', 15.6 * d, 0, 47.5); P('Standard', 15.6 * d, 0, 31)
        for x, y, z, s in ((14, 3, 55.9, 13), (22, 3, 56.2, 13), (5, 7.3, 51.5, 30), (7, 12.6, 53.6, 40)): lit(x * d, y, z, TUNGSTEN, s)
        for k, x, z, s in (('Paradise', 5.4, 58.4, .9), ('TreeA', 45, 64, 1), ('TreeB', 38, 66.5, 1), ('TreeC', 33.4, 61.2, .9)): near(k, x * d, z, s)
        P('Drum', 5.4 * d, 0, 58.4, 0, .42)
        for x in (52, 60, 69, 78, 87): near('PalmA' if x % 2 else 'TreeA', x * d, 72 + x % 3 * 5)
        for x in range(50, 92, 9): P('BedWarm', x * d, 0, 62.6)
        P('Bench', 56 * d, 0, 64.4); P('Bench', 74 * d, 0, 64.4)
        for i in range(3): P('StageLeaf', d * (3.25 + 2.55 * i), 2.25, 55, 180)
        for x, z in ((8.7, -73.4), (10, 49)): P('Dolly', x * d, -.05 if z < 0 else 0, z); P('Telecast', x * d, .82 if z < 0 else .87, z, -115 if d > 0 else 115)
        for (ax, az), (bx, bz), yaw, bays, crew in (((29.2 * d, 60.7), (46.5 * d, 60.7), 0, 4, 1), ((46.5 * d, 60.7), (46.5 * d, 90.2), -90 * d, 7, 2)):   # the wall around the back
            w = math.hypot(bx - ax, bz - az) / bays
            for i in range(bays): t = (i + .5) / bays; put('LotWallCrew' if i == crew else 'LotWall', at((ax + (bx - ax) * t, 0, az + (bz - az) * t), euler(yaw), (w / 4.26, 1, 1))); t = (i + 1) / bays; P('LotPier', ax + (bx - ax) * t, 0, az + (bz - az) * t, yaw)
        P('BlockWall', 13.4 * d, 0, 23.2)
    estate(-20.2, 42.4, 4, 118); P('Mailbox', -9.8, 0, 28.6, 20); near('Daisies', -10, 30.2); P('Rostrum', 0, 0, 34); lit(0, 5.8, 31.2, TUNGSTEN, 30)
def stunts():
    P('CaseFrame', 0, 0, -10.65); pane((0, 1.56, -10.65), (4.6, 3.12, .09)); pane((0, 1.87, -8.45), (4.7, 2.5, .09)); [pane((2.45 * d, 1.87, -9.56), (.09, 2.5, 2.04)) for d in (-1, 1)]; P('Laureate', 0, .72, -9.55, 180)
    # The prize wagon at the start of its round, and the podiums of the first seven shows.
    m = car(-46, 0, -47.25, 0, -90, (2.04 / 2.42, 1.63 / 1.97, 4.52 / 5.48)); put('Laureate', at((-46, 1.66, -47.25), euler(90), (.5,) * 3)); bar((-45.65, 1.62, -47.25), (.62, .09, 1.14), 0xe99532)
    for i, (x, y, z) in enumerate(((-44, 0, -46), (-74, 0, 0), (-49, 0, 32), (46, 0, -38), (79, 3, 7), (56, 0, 39), (0, .34, 34))):
        if i < 6: P('Spotlight', x, y, z, 180)
        P('Podium', x, y + (.12 if i < 6 else 0), z, 180)
    for x, y, z in ((-79.7, 1.6, 5.5), (-51.1, 1.6, 37.7), (46, 1.6, -33), (83.4, 4.6, 7), (56, 1.6, 44)): P('Target', x, y, z, 180); P('BonusSign', x, y + .95, z, 180); bar((x, y - .99, z), (.12, .72, .12), INK)

# --- twelve and a half thousand people, each in the seat the game gives them ---
SHIRTS = [(.55, .035, .02), (.72, .3, .035), (.72, .6, .38), (.02, .2, .2), (.17, .035, .015), (.03, .07, .2), (.55, .14, .08), (.16, .2, .03), (.03, .03, .045), (.45, .09, .22)]
def crowd():
    vb, ib, v, k = raw['Fan']; r = np.frombuffer(vb, np.dtype([('p', '<f4', 3), ('n', '<f4', 3), ('c', 'u1', 4), ('i', '<f4', 2), ('u', '<f4', 2)])); f = np.frombuffer(ib, '<u4').reshape(-1, 3)[:, ::-1]; ids = np.floor(r['i'][:, 0] * 256).astype(int)[f[:, 0]] - 252; rng = np.random.default_rng(7)
    seats = np.frombuffer((LOT / 'MapCrowd.bytes').read_bytes(), '<f4').reshape(-1, 4)
    def paint(name, stops):   # every person picks an own colour
        m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = .8; i = t.nodes.new('ShaderNodeObjectInfo'); c = t.nodes.new('ShaderNodeValToRGB'); c.color_ramp.interpolation = 'CONSTANT'
        while len(c.color_ramp.elements) < len(stops): c.color_ramp.elements.new(.5)
        for j, q in enumerate(stops): c.color_ramp.elements[j].position = j / len(stops); c.color_ramp.elements[j].color = (*q, 1)
        t.links.new(i.outputs['Random'], c.inputs[0]); t.links.new(c.outputs[0], b.inputs['Base Color']); return m
    mats_ = [paint('skin', [(.62, .33, .19), (.09, .042, .024), (.4, .2, .11), (.2, .1, .055), (.55, .28, .16)]), paint('shirt', SHIRTS), paint('trousers', [(.02, .03, .07), (.09, .05, .03)]), paint('hair', [(.012, .008, .006), (.24, .12, .035), (.07, .028, .01), (.3, .05, .012)])]
    lamp_ = glow('phone', (.75, .85, 1), 11)   # they burn brightest in the dark
    poses = []
    for j in range(10):   # arms down, clapping, up, or one hand with a phone
        p = r['p'].copy(); phone = j >= 8; cheer = [0, 0, .15, .3, .85, 1, .95, .6, 0, 0][j]
        for side, mark in ((-1, 0), (1, 127)):
            on = (r['c'][:, 2] > 127) & ((r['c'][:, 1] < 64) == (mark == 0)); o = np.array((side * .21, 1.36, 0), 'f4'); a = -(2.4 if phone and side > 0 else cheer * (1.5 + .6 * rng.uniform(-1, 1))) - .12; q = p[on] - o; c, s = math.cos(a), math.sin(a); q = np.column_stack((q[:, 0] + side * (.16 * cheer - .06 * (1 - cheer)), q[:, 1] * c - q[:, 2] * s, q[:, 1] * s + q[:, 2] * c)); p[on] = q + o
        me = bpy.data.meshes.new(f'fan{j}'); co, tri, mi = p[:, [0, 2, 1]], f, ids
        if phone: n = len(co); h = np.array((.28, .42, 1.92)); co = np.vstack((co, h + np.array([(x, y, z) for x in (-.05, .05) for y in (-.012, .012) for z in (-.09, .09)]))); tri = np.vstack((f, n + np.array(((0, 1, 3), (0, 3, 2), (4, 6, 7), (4, 7, 5), (0, 4, 5), (0, 5, 1), (2, 3, 7), (2, 7, 6), (1, 5, 7), (1, 7, 3), (0, 2, 6), (0, 6, 4))))); mi = np.append(ids, [4] * 12)
        me.from_pydata(co.tolist(), [], tri.tolist()); [me.materials.append(m) for m in (*mats_, lamp_)]; me.polygons.foreach_set('material_index', mi.astype(np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(tri), bool)); me.update(); poses.append(me)
    for x, y, z, yaw in seats:
        o = bpy.data.objects.new('fan', poses[int(rng.integers(8)) if rng.random() > .11 else 8 + int(rng.integers(2))]); o.location = (x, z, y + max(0, rng.normal(0, .05))); o.rotation_euler = (0, 0, -(yaw + .35 * (rng.random() - .5))); o.scale = (1, 1, .93 + .13 * rng.random()); link(o)

def lawn(eye, reach):
    """Blades on every lawn the game's surface map marks, up to reach metres from the camera."""
    m = np.frombuffer((LOT / 'Map.bytes').read_bytes(), 'u1').reshape(704, 896) == 2; rng = np.random.default_rng(3); mat = bpy.data.materials.new('blades'); mat.use_nodes = True; t = mat.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = .7
    tc = t.nodes.new('ShaderNodeSeparateXYZ'); co = t.nodes.new('ShaderNodeTexCoord'); t.links.new(co.outputs['Object'], tc.inputs[0]); rp = t.nodes.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].color = (.045, .085, .012, 1); rp.color_ramp.elements[1].color = (.25, .29, .06, 1); rp.color_ramp.elements[1].position = .09; t.links.new(tc.outputs[2], rp.inputs[0]); t.links.new(rp.outputs[0], b.inputs['Base Color'])
    def tuft(size, n):
        co, tri = [], []
        for _ in range(n):
            x, y = rng.random(2) * size; h, w, a, l = rng.uniform(.055, .115), rng.uniform(.006, .011), rng.random() * 6.28, rng.uniform(.01, .05); s = np.array((math.cos(a) * w, math.sin(a) * w, 0)); fw = np.array((-math.sin(a) * l, math.cos(a) * l, 0)); q = np.array((x, y, 0)); i = len(co); up = np.array((0, 0, h))
            co += [q - s, q + s, q + fw * .35 + up * .55 - s * .8, q + fw * .35 + up * .55 + s * .8, q + fw + up]; tri += [(i, i + 1, i + 2), (i + 1, i + 3, i + 2), (i + 2, i + 3, i + 4)]
        me = bpy.data.meshes.new('blades'); me.from_pydata([c.tolist() for c in co], [], tri); me.materials.append(mat); return me
    big, small = [tuft(1, 330) for _ in range(6)], [tuft(.25, 22) for _ in range(6)]
    def sow(me, x, y): o = bpy.data.objects.new('blades', me); o.location = (x, y, .002); link(o)
    for cz in range(176):
        for cx in range(224):
            if math.hypot(cx - 111.5 - eye[0], cz - 87.5 - eye[1]) > reach: continue
            q = m[cz * 4:cz * 4 + 4, cx * 4:cx * 4 + 4]
            if q.all(): sow(big[rng.integers(6)], cx - 112, cz - 88)
            elif q.any(): [sow(small[rng.integers(6)], cx - 112 + i / 4, cz - 88 + j / 4) for j in range(4) for i in range(4) if q[j, i]]

def dress(power=1., rig=True):
    """The whole lot. power is how far the practical lamps are up. The aerial looks down past the trusses, so it goes without the rig."""
    POWER[0] = power; read('Arena', 'Civic', 'Streets', 'Homes', 'Rooms', 'Addresses', 'Club', 'Prize', 'Yards', 'Green', 'Stunt'); read_coach()
    for part in (auditorium, *([trusses] if rig else []), bunting, roads, tower, neighborhood, garage, club, studio, stunts, crowd): part()
    print('SET', len(bpy.context.scene.objects), 'objects', len(meshes), 'meshes', flush=True)
