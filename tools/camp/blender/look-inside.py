# A still of the yurt's inside built by inside.py, for a look at its forms before it goes into the game:
#   /opt/homebrew/bin/blender -b <inside.blend> --python tools/camp/blender/look-inside.py -- <out.png> [near|lite] [view]
# Views: door (from the door to the place of honour, the default), up (the roof and the crown), back (from the
# place of honour to the door), left and right (the two sides). Each material in a flat colour of its own, in the
# workbench's studio light: forms only, not the game's light.
import math
import sys

import bpy
from mathutils import Vector

ARGS = sys.argv[sys.argv.index('--') + 1:]
OUT = ARGS[0]
LV = ARGS[1] if len(ARGS) > 1 else 'near'
VIEW = ARGS[2] if len(ARGS) > 2 else 'door'
COLOURS = [
    (0.74, 0.69, 0.6), (0.62, 0.57, 0.5), (0.4, 0.17, 0.1), (0.55, 0.14, 0.1), (0.25, 0.16, 0.1), (0.6, 0.2, 0.15), (0.45, 0.4, 0.34), (0.5, 0.12, 0.1),
    (0.45, 0.3, 0.18), (0.25, 0.17, 0.11), (0.6, 0.13, 0.1), (0.12, 0.2, 0.4), (0.8, 0.75, 0.62), (0.08, 0.08, 0.08), (0.9, 0.4, 0.1), (0.4, 0.38, 0.35),
    (0.75, 0.55, 0.2), (0.15, 0.3, 0.5), (0.55, 0.15, 0.12), (0.75, 0.55, 0.2),
]
sc = bpy.context.scene
for o in sc.objects:
    o.hide_render = o.name != 'inside_' + LV
ob = bpy.data.objects['inside_' + LV]
ob.rotation_euler = (math.radians(90), 0, 0)
me = ob.data
mats = [bpy.data.materials.new('m%d' % i) for i in range(len(COLOURS))]
for i, mt in enumerate(mats):
    mt.diffuse_color = (*COLOURS[i], 1)
    mt.use_backface_culling = True
    me.materials.append(mt)
idx = me.attributes['mat'].data
for p in me.polygons:
    p.material_index = min(len(mats) - 1, idx[p.index].value)
# the game's (x, y, z) is Blender's (x, -z, y) here
G = lambda x, y, z: Vector((x, -z, y))
views = {
    'door': (G(0.0, 1.55, 2.55), G(0.0, 1.25, -1.5), 14),
    'up': (G(0.0, 0.5, 1.6), G(0.0, 3.3, -0.2), 14),
    'back': (G(0.0, 1.5, -2.2), G(0.0, 1.2, 2.0), 14),
    'left': (G(1.6, 1.5, 0.8), G(-2.5, 1.0, -0.6), 16),
    'right': (G(-1.6, 1.5, 0.8), G(2.5, 0.9, -0.9), 16),
}
pos, at, lens = views[VIEW]
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
sc.collection.objects.link(cam)
cam.location = pos
cam.rotation_euler = (at - pos).to_track_quat('-Z', 'Y').to_euler()
cam.data.lens = lens
cam.data.clip_start = 0.05
sc.camera = cam
sc.render.engine = 'BLENDER_WORKBENCH'
sh = sc.display.shading
sh.light = 'STUDIO'
sh.color_type = 'MATERIAL'
sh.show_cavity = True
sh.show_backface_culling = True
sh.show_shadows = False
sc.render.resolution_x = 1600
sc.render.resolution_y = 900
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
