"""Shared Blender setup for the website art: Neon Night light, camera and render helpers.
Nothing here touches Unity. Every script opens the game's own source models read only and never saves them."""
import bpy, math, sys, os
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__)).replace('\\', '/')
SRC = os.path.abspath(HERE + '/../../projectbreach').replace('\\', '/')
OUT = HERE + '/out'
# The game's Neon Night picture: crimson carpet, hot amber lamps, electric indigo air.
ROSE, AMBER, BLUE, ICE, VIOLET = (1, .035, .16), (1, .34, .05), (.10, .13, 1), (.55, .66, 1), (.42, .08, 1)
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []

def gpu(samples=64, size=(1000, 1000), clear=True, look='AgX - High Contrast', exposure=0.):
    sc = bpy.context.scene
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices: d.use = d.type == 'OPTIX'
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'; sc.cycles.samples = samples
    sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = .02
    sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'; sc.cycles.denoising_use_gpu = True
    sc.cycles.transparent_max_bounces = 24; sc.cycles.sample_clamp_indirect = 6; sc.render.use_persistent_data = True
    sc.render.resolution_x, sc.render.resolution_y = size; sc.render.resolution_percentage = 100
    sc.render.film_transparent = clear; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = look; sc.view_settings.exposure = exposure
    im = sc.render.image_settings; im.file_format = 'PNG'; im.color_mode = 'RGBA' if clear else 'RGB'; im.color_depth = '8'
    sc.render.use_compositing = False; sc.render.use_sequencer = False
    return sc

def world(color=(.012, .006, .035), strength=1.):
    w = bpy.data.worlds.new('Neon'); bpy.context.scene.world = w; w.use_nodes = True
    t = w.node_tree; t.nodes.clear(); b = t.nodes.new('ShaderNodeBackground'); o = t.nodes.new('ShaderNodeOutputWorld')
    b.inputs[0].default_value = (*color, 1); b.inputs[1].default_value = strength; t.links.new(b.outputs[0], o.inputs[0]); return w

def lamp(loc, target, size, watts, color, size_y=None, spread=None, name='Neon'):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = watts; l.color = color; l.size = size
    if size_y: l.shape = 'RECTANGLE'; l.size_y = size_y
    if spread: l.spread = math.radians(spread)
    o = bpy.data.objects.new(name, l); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o); return o

def camera(eye, target, fov=24, roll=0, shift=(0, 0)):
    sc = bpy.context.scene; c = bpy.data.objects.new('Lens', bpy.data.cameras.new('Lens')); sc.collection.objects.link(c); sc.camera = c
    c.data.angle = math.radians(fov); c.data.clip_start = .02; c.data.clip_end = 2000; c.data.shift_x, c.data.shift_y = shift; c.location = eye
    c.rotation_euler = ((Vector(target) - Vector(eye)).to_track_quat('-Z', 'Y').to_matrix() @ Matrix.Rotation(math.radians(roll), 3, 'Z')).to_euler(); return c

def orbit(target, az, el, dist):
    a, e = math.radians(az), math.radians(el); return Vector(target) + Vector((math.cos(e) * math.sin(a), -math.cos(e) * math.cos(a), math.sin(e))) * dist

def shoot(path):
    sc = bpy.context.scene; sc.render.filepath = path; bpy.ops.render.render(write_still=True); print('SHOT', path, flush=True)

def act(rig, name, frame):
    ad = rig.animation_data_create(); a = bpy.data.actions[name]; ad.action = a
    if hasattr(ad, 'action_suitable_slots') and ad.action_suitable_slots: ad.action_slot = ad.action_suitable_slots[0]
    s, e = a.frame_range; bpy.context.scene.frame_set(int(s + (e - s) * frame)); return a
