"""blender -b -P runner_glb.py   The Runner as a small GLB for the live scene at the top of the page."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from neon import *
bpy.ops.wm.open_mainfile(filepath=SRC + '/ArtSource/Coach.blend'); keep = {'Relay': 'body', 'Optics': 'optics', 'Impeller': 'fan0', 'Impeller.001': 'fan1'}
for o in list(bpy.data.objects):
    if o.name not in keep: bpy.data.objects.remove(o); continue
    M = Matrix.Diagonal((-1, 1, 1, 1)) @ Matrix.Translation((-3, 0, -.53)) @ o.matrix_world; piv = M.translation.copy(); o.data = o.data.copy(); o.data.transform(M.to_3x3().to_4x4()); o.data.flip_normals(); o.matrix_world = Matrix.Translation(piv); o.name = keep[o.name]
    print(o.name, len(o.data.polygons), piv, [s.material.name for s in o.material_slots])
for m in bpy.data.materials:
    b = m.use_nodes and next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if b: b.inputs['Base Color'].default_value = m.diffuse_color; b.inputs['Metallic'].default_value = m.metallic; b.inputs['Roughness'].default_value = m.roughness
bpy.ops.export_scene.gltf(filepath=OUT + '/runner.glb', export_format='GLB', export_apply=True, export_animations=False, export_yup=True)
