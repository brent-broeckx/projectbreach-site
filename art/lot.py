"""Loads the game's Lot packs (made by ArtSource/Lot*.py) into Blender. acres.py puts them in place.
Unity x,y,z becomes Blender x,z,y. cache/ holds the surface library cut into tiles (see README)."""
from neon import *
import struct, io, numpy as np
from pathlib import Path
LOT = Path(SRC + '/Assets/Breach/Resources/Lot'); pal = np.frombuffer((LOT / 'Palette.bytes').read_bytes(), '<f4').reshape(3, 512, 4)
mats, meshes, raw = {}, {}, {}
GLOW = [1.]; WET = .5   # rain on asphalt, slabs and studio floor, so the neon has something to land on
def img(kind, i):
    n = f'{kind}{i:02d}'; im = bpy.data.images.get(n)
    if not im: im = bpy.data.images.load(f'{HERE}/cache/{kind}/{i:02d}.png'); im.name = n; im.alpha_mode = 'CHANNEL_PACKED'; im.colorspace_settings.name = 'sRGB' if kind == 'color' else 'Non-Color'
    return im
def finish(i):
    if i in mats: return mats[i]
    a, b, c = pal[0, i], pal[1, i], pal[2, i]; m = bpy.data.materials.new(f'fin{i}'); m.use_nodes = True; t = m.node_tree; N, K = t.nodes.new, t.links.new; bs = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED')
    uv = N('ShaderNodeUVMap'); mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (float(b[1]),) * 3; K(uv.outputs[0], mp.inputs[0])
    col = N('ShaderNodeTexImage'); col.image = img('color', int(b[0])); det = N('ShaderNodeTexImage'); det.image = img('detail', int(b[0])); K(mp.outputs[0], col.inputs[0]); K(mp.outputs[0], det.inputs[0])
    tint = N('ShaderNodeMix'); tint.data_type = 'RGBA'; tint.blend_type = 'MULTIPLY'; K(col.outputs[1], tint.inputs[0]); K(col.outputs[0], tint.inputs[6]); tint.inputs[7].default_value = (*[float(q) for q in a[:3]], 1); K(tint.outputs[2], bs.inputs['Base Color'])
    sep = N('ShaderNodeSeparateColor'); K(det.outputs[0], sep.inputs[0]); rg = N('ShaderNodeMath'); rg.operation = 'MULTIPLY_ADD'; rg.use_clamp = True; K(sep.outputs[2], rg.inputs[0]); rg.inputs[1].default_value = .85 * float(c[2]); rg.inputs[2].default_value = float(b[3]) - .425 * float(c[2]) - (WET if int(b[0]) in (1, 2, 31) else 0); K(rg.outputs[0], bs.inputs['Roughness'])
    com = N('ShaderNodeCombineColor'); K(sep.outputs[0], com.inputs[0]); K(sep.outputs[1], com.inputs[1]); com.inputs[2].default_value = 1; nm = N('ShaderNodeNormalMap'); nm.inputs[0].default_value = float(c[0]) * .8; K(com.outputs[0], nm.inputs[1]); K(nm.outputs[0], bs.inputs['Normal'])
    bs.inputs['Metallic'].default_value = float(b[2])
    if a[3] > 0: bs.inputs['Emission Color'].default_value = (*[float(q) for q in a[:3]], 1); bs.inputs['Emission Strength'].default_value = float(a[3]) * GLOW[0]
    mats[i] = m; return m
def read(*packs):
    for p in packs:
        s = io.BytesIO((LOT / f'{p}.bytes').read_bytes()); n, = struct.unpack('<i', s.read(4))
        for _ in range(n):
            name = s.read(s.read(1)[0]).decode(); v, k = struct.unpack('<ii', s.read(8)); raw[name] = (s.read(v * 44), s.read(k * 4), v, k)
def mesh(name):
    if name in meshes: return meshes[name]
    vb, ib, v, k = raw[name]; r = np.frombuffer(vb, np.dtype([('p', '<f4', 3), ('n', '<f4', 3), ('c', 'u1', 4), ('i', '<f4', 2), ('u', '<f4', 2)])); f = np.frombuffer(ib, '<u4').reshape(-1, 3)[:, ::-1]
    me = bpy.data.meshes.new(name); me.vertices.add(v); me.vertices.foreach_set('co', r['p'][:, [0, 2, 1]].ravel()); me.loops.add(k); me.loops.foreach_set('vertex_index', f.ravel().astype(np.int32))
    me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, k, 3, dtype=np.int32)); me.update(calc_edges=True)
    ids = (np.floor(r['i'][:, 0] * 256).astype(int) + np.where(r['i'][:, 1] > .6, 256, 0))[f[:, 0]]; u, inv = np.unique(ids, return_inverse=True)
    for q in u: me.materials.append(finish(int(q)))
    me.polygons.foreach_set('material_index', inv.astype(np.int32).ravel()); me.polygons.foreach_set('use_smooth', np.ones(len(f), bool))
    l = me.uv_layers.new(name='UVMap'); l.uv.foreach_set('vector', r['u'][f.ravel()].ravel()); me.attributes.new('custom_normal', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', r['n'][:, [0, 2, 1]].ravel()); me.update(); meshes[name] = me; return me
def prop(name, x=0, y=0, z=0, yaw=0, s=1, flip=1):
    """Game coordinates: y is up."""
    o = bpy.data.objects.new(name, mesh(name)); o.location = (x, z, y); o.rotation_euler = (0, 0, math.radians(-yaw)); o.scale = (s * flip, s, s) if not isinstance(s, tuple) else s; bpy.context.scene.collection.objects.link(o); return o
def glow(name, color, strength):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); e = t.nodes.new('ShaderNodeEmission'); o = t.nodes.new('ShaderNodeOutputMaterial'); e.inputs[0].default_value = (*color, 1); e.inputs[1].default_value = strength; t.links.new(e.outputs[0], o.inputs[0]); return m
def beam(a, b, r0, r1, color, strength):
    """A soft shaft of light: bright along its spine, fading with distance."""
    a, b = Vector(a), Vector(b); d = b - a; bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=r0, radius2=r1, depth=d.length, end_fill_type='NOTHING', location=(a + b) / 2); o = bpy.context.object
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); bpy.ops.object.shade_smooth()
    m = bpy.data.materials.new('beam'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N, K = t.nodes.new, t.links.new
    tc = N('ShaderNodeTexCoord'); sp = N('ShaderNodeSeparateXYZ'); K(tc.outputs['Generated'], sp.inputs[0]); f = N('ShaderNodeMapRange'); f.inputs[1].default_value = 1; f.inputs[2].default_value = 0; f.interpolation_type = 'SMOOTHERSTEP'; K(sp.outputs[2], f.inputs[0])
    lw = N('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .5; inv = N('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1; K(lw.outputs[1], inv.inputs[1]); pw = N('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 2.6; K(inv.outputs[0], pw.inputs[0])
    mu = N('ShaderNodeMath'); mu.operation = 'MULTIPLY'; K(f.outputs[0], mu.inputs[0]); K(pw.outputs[0], mu.inputs[1]); st = N('ShaderNodeMath'); st.operation = 'MULTIPLY'; st.inputs[1].default_value = strength; K(mu.outputs[0], st.inputs[0])
    e = N('ShaderNodeEmission'); e.inputs[0].default_value = (*color, 1); K(st.outputs[0], e.inputs[1]); tr = N('ShaderNodeBsdfTransparent'); ad = N('ShaderNodeAddShader'); K(e.outputs[0], ad.inputs[0]); K(tr.outputs[0], ad.inputs[1]); out = N('ShaderNodeOutputMaterial'); K(ad.outputs[0], out.inputs[0])
    o.data.materials.append(m); o.visible_shadow = o.visible_diffuse = o.visible_glossy = False; return o
def spot(p, aim, watts, color, angle=50, blend=.6, size=.4):
    l = bpy.data.lights.new('Spot', 'SPOT'); l.energy = watts; l.color = color; l.spot_size = math.radians(angle); l.spot_blend = blend; l.shadow_soft_size = size; o = bpy.data.objects.new('Spot', l); o.location = p; o.rotation_euler = (Vector(aim) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o); return o
def point(p, watts, color, size=.3):
    l = bpy.data.lights.new('Point', 'POINT'); l.energy = watts; l.color = color; l.shadow_soft_size = size; o = bpy.data.objects.new('Point', l); o.location = p; bpy.context.scene.collection.objects.link(o); return o
def water(x0, z0, x1, z1, y=-.12, tint=(.02, .5, .75)):
    bpy.ops.mesh.primitive_plane_add(size=1, location=((x0 + x1) / 2, (z0 + z1) / 2, y)); o = bpy.context.object; o.scale = (x1 - x0, z1 - z0, 1); m = bpy.data.materials.new('water'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N, K = t.nodes.new, t.links.new
    tc = N('ShaderNodeTexCoord'); no = N('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = .9; no.inputs['Detail'].default_value = 3; no.inputs['Distortion'].default_value = 1.2; K(tc.outputs['Object'], no.inputs[0]); ge = N('ShaderNodeNewGeometry'); K(ge.outputs['Position'], no.inputs[0])
    bu = N('ShaderNodeBump'); bu.inputs[0].default_value = .35; bu.inputs[1].default_value = .3; K(no.outputs[0], bu.inputs['Height']); gl = N('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .03; K(bu.outputs[0], gl.inputs['Normal']); tr = N('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (.35, .85, .95, 1)
    fr = N('ShaderNodeFresnel'); fr.inputs[0].default_value = 1.33; K(bu.outputs[0], fr.inputs[1]); mx = N('ShaderNodeMixShader'); K(fr.outputs[0], mx.inputs[0]); K(tr.outputs[0], mx.inputs[1]); K(gl.outputs[0], mx.inputs[2]); out = N('ShaderNodeOutputMaterial'); K(mx.outputs[0], out.inputs[0]); o.data.materials.append(m); return o
def pennants(a, b, sag=1.):
    a, b = Vector((a[0], a[2], a[1])), Vector((b[0], b[2], b[1])); d = b - a; k = d.length / 24; o = prop('Pennants'); o.location = (a + b) / 2; o.scale = (k, 1, max(.8, k * .72) * sag); o.rotation_euler = d.to_track_quat('X', 'Z').to_euler(); return o
