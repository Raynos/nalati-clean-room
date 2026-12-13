# A still of the rocks built by rocks.py, for a look before they go into the game:
#   /opt/homebrew/bin/blender -b <rocks.blend> --python tools/rocks/blender/look.py -- <out.png>
# Each rock at its three levels in a row, lit by a low sun, in the workbench's flat studio light.
import math
import sys

import bpy
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1]
sc = bpy.context.scene
obs = [o for o in sc.objects if o.type == 'MESH' and '_' in o.name]
for o in sc.objects:
    if o.type == 'MESH' and '_' not in o.name:
        o.hide_render = True
names = sorted({o.name.split('_')[0] for o in obs})
for r, nm in enumerate(names):
    row = sorted([o for o in obs if o.name.startswith(nm + '_')], key=lambda o: -int(o.name.split('_')[1]))
    for c, o in enumerate(row):
        o.location = Vector((c * 2.6, 0, -r * 2.2))
        o.rotation_euler = (math.radians(90), 0, 0)
        for p in o.data.polygons:
            p.use_smooth = True
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
sc.collection.objects.link(cam)
cam.location = Vector((2.6, -9.5, -1.6))
cam.rotation_euler = (math.radians(88), 0, 0)
cam.data.lens = 40
sc.camera = cam
sc.render.engine = 'BLENDER_WORKBENCH'
sh = sc.display.shading
sh.light = 'STUDIO'
sh.color_type = 'SINGLE'
sh.single_color = (0.55, 0.52, 0.48)
sh.show_cavity = True
sh.show_shadows = True
sc.render.resolution_x = 1400
sc.render.resolution_y = 1100
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
