# Small things every stage of the build uses: the frame change between the
# game and Blender, the scene, and inspection renders.
import math
import os
import sys

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
BUILD = os.path.join(ROOT, 'build')
if HERE not in sys.path:
    sys.path.insert(0, HERE)


def B(p):
    """A place in the game's frame (x his left, y up, z his nose) in Blender's (z up, his nose toward -y)."""
    return Vector((p[0], -p[2], p[1]))


def G(v):
    """A Blender place in the game's frame."""
    return (v[0], v[2], -v[1])


def args():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    out = {}
    k = None
    for x in a:
        if x.startswith('--'):
            k = x[2:]
            out[k] = True
        elif k:
            out[k] = x
            k = None
    return out


def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def open_blend(name):
    bpy.ops.wm.open_mainfile(filepath=os.path.join(BUILD, name))


def save_blend(name):
    os.makedirs(BUILD, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(BUILD, name), check_existing=False)


def activate(obj, also=()):
    bpy.ops.object.select_all(action='DESELECT')
    for o in also:
        o.select_set(True)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def link(obj, coll=None):
    (coll or bpy.context.scene.collection).objects.link(obj)
    return obj


def apply_modifiers(obj):
    activate(obj)
    for m in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)


def duplicate(obj, name):
    o = obj.copy()
    o.data = obj.data.copy()
    o.name = name
    o.data.name = name
    link(o)
    return o


# ---------------------------------------------------------------- inspection renders
VIEWS = {
    # name: (direction the lens looks from, in the game's frame), ortho
    'left': (1, 0, 0), 'right': (-1, 0, 0), 'front': (0, 0, 1), 'back': (0, 0, -1), 'top': (0, 1, 0.001),
    'q-front': (0.75, 0.25, 0.65), 'q-back': (0.75, 0.3, -0.65), 'under': (0.4, -0.8, 0.3),
}


def clay(name='Clay', color=(0.55, 0.5, 0.46, 1)):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = color
    b.inputs['Roughness'].default_value = 0.62
    return m


def render_views(out_prefix, views, target=(0, 0.95, 0.2), span=2.7, res=(1400, 1000), samples=24, hide=(), mat=None, objects=None):
    """Still inspection renders (Cycles, a key and a fill, a grey ground). target: where the lens looks, game frame; span: metres across."""
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.cycles.device = 'CPU'
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.film_transparent = False
    sc.view_settings.view_transform = 'Standard'
    world = bpy.data.worlds.get('InspectWorld') or bpy.data.worlds.new('InspectWorld')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs[0].default_value = (0.42, 0.44, 0.48, 1)
    world.node_tree.nodes['Background'].inputs[1].default_value = 0.55
    sc.world = world
    made = []
    for nm, rot, power in (('InspKey', (math.radians(52), 0, math.radians(35)), 3.2), ('InspFill', (math.radians(70), 0, math.radians(-140)), 0.8)):
        d = bpy.data.lights.new(nm, 'SUN')
        d.energy = power
        d.angle = math.radians(8)
        o = link(bpy.data.objects.new(nm, d))
        o.rotation_euler = rot
        made.append(o)
    cam_d = bpy.data.cameras.new('InspCam')
    cam_d.type = 'ORTHO'
    cam = link(bpy.data.objects.new('InspCam', cam_d))
    made.append(cam)
    sc.camera = cam
    for o in hide:
        o.hide_render = True
    if mat is not None:
        for o in (objects or [o for o in sc.objects if o.type == 'MESH']):
            if not o.data.materials:
                o.data.materials.append(mat)
    for v in views:
        name, sp, tg = (v, span, target) if isinstance(v, str) else v
        d = Vector(B(VIEWS[name])).normalized()
        t = B(tg)
        cam.location = t + d * 8
        cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
        cam_d.ortho_scale = sp
        sc.render.filepath = f'{out_prefix}-{name}.png' if isinstance(v, str) else f'{out_prefix}-{name}-{sp}.png'
        bpy.ops.render.render(write_still=True)
    for o in made:
        bpy.data.objects.remove(o, do_unlink=True)
    for o in hide:
        o.hide_render = False
