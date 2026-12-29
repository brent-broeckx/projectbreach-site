"""blender -b -P guns.py -- <gun> <out> [build] [sight] [test]   Gun in Neon Night light, transparent. Uses the Weapon lab's own loader."""
import sys, os; HERE_ = os.path.dirname(os.path.abspath(__file__)); A_ = sys.argv[sys.argv.index('--') + 1:]; W = os.path.abspath(HERE_ + '/../../projectbreach/ArtSource/WeaponLab/scripts')
sys.argv = sys.argv[:sys.argv.index('--') + 1] + ['none']; sys.path[:0] = [HERE_, W]
from stills import *
import neon as X
a = A_; g, out = a[:2]; build = tuple(int(c) for c in a[2]) if len(a) > 2 else (0, 0, 0, 0); sight = a[3] if len(a) > 3 and a[3] != "none" else None; test = "test" in a
o, p = gun(g, sight, build=build); bpy.context.view_layer.update(); obs = o + p
pts = [q.matrix_world @ Vector(v) for q in obs for v in q.bound_box]; lo = Vector([min(v[i] for v in pts) for i in range(3)]); hi = Vector([max(v[i] for v in pts) for i in range(3)]); c = (lo + hi) / 2; s = max(hi - lo) / 2; print('BOUNDS', lo, hi)
sc = X.gpu(28 if test else 220, (800, 400) if test else (2200, 1100), exposure=.2); X.world((.03, .02, .09)); E = s * s
def L(d, size, w, col, sy=None): X.lamp(c + Vector(d) * s, c, size * s, w * E, col, sy and sy * s)
L((-2.4, -.3, .9), 1.5, 78, (1, .84, .78), 2.8)   # key, on the side we see
L((-.7, -2.6, .9), .9, 420, X.ROSE, 2.2); L((-1.2, 2.5, .8), .9, 420, X.BLUE, 2.2); L((.9, .1, 2.2), .5, 420, X.ICE, 3.6); L((-1.5, -.8, -1.7), .7, 170, X.AMBER, 2.8)
look.camera(sc, obs, -66, 9, 20, 1.05, (sc.render.resolution_x, sc.render.resolution_y)); X.shoot(f'{X.OUT}/{out}.png')
