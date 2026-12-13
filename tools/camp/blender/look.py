# A still of the camp's pieces built by camp.py, for a look before they go into the game:
#   /opt/homebrew/bin/blender -b <camp.blend> --python tools/camp/blender/look.py -- <out.png> [near|lite]
# The near pieces in a row (the balbal and the small things drawn larger), in the workbench's studio light.
import math
import sys

import bpy
from mathutils import Vector

ARGS = sys.argv[sys.argv.index('--') + 1:]
OUT = ARGS[0]
LV = ARGS[1] if len(ARGS) > 1 else 'near'
sc = bpy.context.scene
row = [('yurt', 1.0, 2, 1), ('yurt-summer', 8.5, 2, 1), ('arba', 13.5, 0, 1), ('balbal', 17.0, 0, 2.2), ('hurdle', 18.5, 0, 1), ('post', 21.4, 0, 1), ('rail', 21.4, 0, 1), ('trough', 24.0, 0, 1)]
for o in sc.objects:
    o.hide_render = True
for name, x, z, s in row:
    o = bpy.data.objects.get(name + '_' + LV)
    if not o:
        continue
    o.hide_render = False
    o.location = Vector((x, z, 0))
    o.scale = (s, s, s)
    o.rotation_euler = (math.radians(90), 0, math.radians({'yurt': 20, 'yurt-summer': -30, 'arba': 55, 'trough': 30}.get(name, 0)))
    if name == 'rail':
        o.location = Vector((x, z, 0.9))
        o.scale = (2.2, 1, 1)
    for p in o.data.polygons:
        p.use_smooth = True
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
sc.collection.objects.link(cam)
cam.location = Vector((11.5, -17, 7.5))
cam.rotation_euler = (math.radians(72), 0, 0)
cam.data.lens = 26
sc.camera = cam
sc.render.engine = 'BLENDER_WORKBENCH'
sh = sc.display.shading
sh.light = 'STUDIO'
sh.color_type = 'SINGLE'
sh.single_color = (0.62, 0.58, 0.52)
sh.show_cavity = True
sh.show_shadows = True
sc.render.resolution_x = 2000
sc.render.resolution_y = 900
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
