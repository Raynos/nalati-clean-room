# Build the zone's trees and their maps, in Blender by script (docs/DECISIONS.md, trees; docs/look/trees/README.md).
#
#   blender -b --factory-startup -P tools/flora/build.py -- [what...] [--out <dir>] [--preview <dir>] [--blend <dir>]
#
#   what            maps (the atlases and bark), trees (every kind), or kinds by name: poplar poplar-b elm spruce
#                   spruce-b spruce-c. Nothing named: everything.
#   --out <dir>     where the game's files go (default public/flora)
#   --preview <dir> also render each tree named, level by level, in Blender (EEVEE) into <dir>: to look at a build
#                   before it is ported. The maps' PNGs are left there too
#   --blend <dir>   also save each tree named as a .blend there, its three levels side by side
#
# Nothing is read from anywhere: every mesh is grown here (mesh.py) and every map is drawn here (tiles.py,
# raster.py). Every tree is grown first, because a tree's far level wears a picture of its own near level, and that
# picture is one of the maps. What is written (the load budget, docs/FEEL.md: what the game waits for before its
# title is the far level and the colour maps, a phone's at half the size; the rest comes after the title, and the
# normal maps only where they are drawn):
#   <atlas>_base.webp, <atlas>_nrm.webp   broadleaf and conifer, 2048 x 1024: colour and coverage; normal, occlusion, thin
#   <atlas>_base-1k.webp                  the same colour at 1024 x 512, the phone tier's
#   bark_<kind>_base.webp, _nrm.webp      poplar and spruce, 512 x 1024, tiling
#   bark_<kind>_base-s.webp               the same colour at 256 x 512, the phone tier's
#   trees-far.bin, -mid.bin, -near.bin    every kind's far, middle and near level (the format is below;
#                                         src/world/trees.ts reads it)
#
# A level's file, little-endian: the bytes 'NTRS', a uint32 2, a uint32 n, n bytes of JSON (padded with spaces to a
# multiple of 4), then the parts' arrays one after another, each padded to 4 bytes. The JSON is the level (0 near,
# 1 middle, 2 far) and its trees: each its kind, its sizes, and its parts ('wood', 'leaf'), and for each part the
# byte offset (from the end of the JSON) and count of:
#   pos   float32 x 3   metres over the tree's height (a tree is 1 tall, its foot at the origin)
#   nrm   int8 x 4      the normal, x 127 (the fourth is 0)
#   uv    float32 x 2
#   col   uint8 x 4     rgb a tint; a 255 where the atlas is read, 0 where the vertex is plain-coloured
#   tree  uint8 x 4     bend, sway, phase, occlusion, x 255
#   idx   uint16 or uint32 (the JSON says which)
import json
import os
import struct
import subprocess
import sys
import time

import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import mesh as M      # noqa: E402
import tiles as T     # noqa: E402

ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def opt(name, default):
    if '--' + name in argv:
        i = argv.index('--' + name)
        v = argv[i + 1]
        del argv[i:i + 2]
        return v
    return default


OUT = os.path.abspath(opt('out', os.path.join(ROOT, 'public', 'flora')))
PREVIEW = opt('preview', '')
BLEND = opt('blend', '')
WHAT = argv or ['maps', 'trees']
TREES = [k for k in M.KINDS if 'trees' in WHAT or k in WHAT]
os.makedirs(OUT, exist_ok=True)
if PREVIEW:
    os.makedirs(PREVIEW, exist_ok=True)


def log(*a):
    print('flora:', *a, flush=True)


# ------------------------------------------------------------------------------------------------ images

def save_png(arr, path):
    """An h x w x 4 float image (top row first, values as stored) to a PNG, bytes untouched."""
    h, w = arr.shape[:2]
    img = bpy.data.images.new('flora-out', w, h, alpha=True)
    img.alpha_mode = 'STRAIGHT'
    img.pixels.foreach_set(np.flipud(arr).astype(np.float32).ravel())
    img.filepath_raw = path
    img.file_format = 'PNG'
    img.save()
    bpy.data.images.remove(img)


def save_webp(arr, name, quality):
    """Through a PNG to a WebP that keeps the colour under the cut-out (-exact), so mips do not fringe."""
    png = os.path.join(PREVIEW or OUT, name + '.png')
    save_png(arr, png)
    subprocess.run(['cwebp', '-quiet', '-q', str(quality), '-alpha_q', '100', '-exact', '-m', '6', png, '-o', os.path.join(OUT, name + '.webp')], check=True)
    if not PREVIEW:
        os.remove(png)


def build_maps(grown):
    t0 = time.time()
    log('the broadleaf atlas')
    base, nm = T.broadleaf({k: g[2] for k, g in grown.items() if g[1]['atlas'] == 'broadleaf'}, log)
    save_webp(base, 'broadleaf_base', 86)
    save_webp(nm, 'broadleaf_nrm', 88)
    save_webp(T.halve(base, nm)[0], 'broadleaf_base-1k', 84)
    log('the conifer atlas')
    base, nm = T.conifer({k: g[2] for k, g in grown.items() if g[1]['atlas'] == 'conifer'}, log)
    save_webp(base, 'conifer_base', 86)
    save_webp(nm, 'conifer_nrm', 88)
    save_webp(T.halve(base, nm)[0], 'conifer_base-1k', 84)
    for kind in ('poplar', 'spruce'):
        log('bark', kind)
        base, nm = T.bark(kind, 512, 1024, 7)
        save_webp(base, f'bark_{kind}_base', 88)
        save_webp(nm, f'bark_{kind}_nrm', 90)
        save_webp(T.halve(base, nm)[0], f'bark_{kind}_base-s', 86)
    log('maps in %.0f s' % (time.time() - t0))


# ------------------------------------------------------------------------------------------------ the .tree file

def pack(grown, level):
    """One level of every kind, as one file."""
    blob = bytearray()
    trees = []

    def put(a):
        off = len(blob)
        b = a.tobytes()
        blob.extend(b)
        blob.extend(b'\0' * ((4 - len(b) % 4) % 4))
        return off

    for kind, (builds, info, _) in grown.items():
        H = info['height']
        head = dict(info)
        # (in the file a tree is one unit tall: these are shares of its height)
        head['crown_radius'] = info['crown_radius'] / H
        head['trunk_radius'] = info['trunk_radius'] / H
        for name in ('wood', 'leaf'):
            pos, nrm, uv, col, tree, idx = builds[level][name].arrays()
            if not len(idx):
                continue
            n4 = np.zeros((len(nrm), 4), np.int8)
            n4[:, :3] = np.clip(np.round(nrm * 127), -127, 127)
            wide = len(pos) > 65535
            head[name] = dict(
                verts=int(len(pos)), tris=int(len(idx) // 3),
                pos=put((pos / H).astype('<f4')), nrm=put(n4), uv=put(uv.astype('<f4')),
                col=put(np.clip(np.round(col * 255), 0, 255).astype(np.uint8)), tree=put(np.clip(np.round(tree * 255), 0, 255).astype(np.uint8)),
                idx=put(idx.astype('<u4' if wide else '<u2')), wide=wide)
        trees.append(head)
    js = json.dumps(dict(level=level, trees=trees)).encode('utf-8')
    js += b' ' * ((4 - len(js) % 4) % 4)
    return b'NTRS' + struct.pack('<II', 2, len(js)) + js + bytes(blob)


# ------------------------------------------------------------------------------------------------ in Blender

def to_object(name, m, image):
    """A level's part as a Blender mesh object with its uv, its tint, its own normals and its map on it."""
    pos, nrm, uv, col, tree, idx = m.arrays()
    me = bpy.data.meshes.new(name)
    # the game is +y up, Blender +z up
    me.from_pydata(np.stack([pos[:, 0], -pos[:, 2], pos[:, 1]], axis=1).tolist(), [], idx.reshape(-1, 3).tolist())
    me.update()
    uvl = me.uv_layers.new(name='uv')
    loops = np.zeros(len(me.loops), np.int32)
    me.loops.foreach_get('vertex_index', loops)
    uvl.data.foreach_set('uv', uv[loops].ravel())
    ca = me.color_attributes.new(name='tint', type='FLOAT_COLOR', domain='POINT')
    ca.data.foreach_set('color', np.concatenate([col[:, :3] * tree[:, 3:4], col[:, 3:4]], axis=1).ravel())
    me.normals_split_custom_set_from_vertices(np.stack([nrm[:, 0], -nrm[:, 2], nrm[:, 1]], axis=1).tolist())
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = image
    tint = nt.nodes.new('ShaderNodeVertexColor')
    tint.layer_name = 'tint'
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.blend_type = 'MULTIPLY'
    mix.inputs[0].default_value = 1.0
    nt.links.new(tex.outputs['Color'], mix.inputs[6])
    nt.links.new(tint.outputs['Color'], mix.inputs[7])
    # plain-coloured wood inside a leaf part: the tint alone, and solid
    solid = nt.nodes.new('ShaderNodeMix')
    solid.data_type = 'RGBA'
    nt.links.new(tint.outputs['Alpha'], solid.inputs[0])
    nt.links.new(tint.outputs['Color'], solid.inputs[6])
    nt.links.new(mix.outputs[2], solid.inputs[7])
    nt.links.new(solid.outputs[2], bsdf.inputs['Base Color'])
    amix = nt.nodes.new('ShaderNodeMix')
    amix.data_type = 'FLOAT'
    nt.links.new(tint.outputs['Alpha'], amix.inputs[0])
    amix.inputs[2].default_value = 1.0
    nt.links.new(tex.outputs['Alpha'], amix.inputs[3])
    cut = nt.nodes.new('ShaderNodeMath')
    cut.operation = 'GREATER_THAN'
    cut.inputs[1].default_value = 0.42
    nt.links.new(amix.outputs[0], cut.inputs[0])
    nt.links.new(cut.outputs[0], bsdf.inputs['Alpha'])
    bsdf.inputs['Roughness'].default_value = 0.9
    bsdf.inputs['Specular IOR Level'].default_value = 0.0
    for attr, value in (('surface_render_method', 'DITHERED'), ('use_backface_culling', False)):
        try:
            setattr(mat, attr, value)
        except Exception:
            pass
    me.materials.append(mat)
    return ob


def load_image(name):
    for p in ((os.path.join(PREVIEW, name + '.png') if PREVIEW else ''), os.path.join(OUT, name + '.webp')):
        if p and os.path.exists(p):
            return bpy.data.images.load(p, check_existing=True)
    return None


def render_views(kind, builds, info):
    """Each level from the side at a distance, and level 0 from under the crown: PNGs into the preview folder."""
    import mathutils
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scn = bpy.context.scene
    scn.render.engine = 'BLENDER_EEVEE'
    scn.render.resolution_x = 700
    scn.render.resolution_y = 1000
    world = bpy.data.worlds.new('sky')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs[0].default_value = (0.42, 0.6, 0.95, 1)
    world.node_tree.nodes['Background'].inputs[1].default_value = 0.9
    scn.world = world
    sun = bpy.data.lights.new('sun', 'SUN')
    sun.energy = 4.5
    so = bpy.data.objects.new('sun', sun)
    so.rotation_euler = (0.85, 0.0, 0.9)
    scn.collection.objects.link(so)
    cam = bpy.data.cameras.new('cam')
    cam.sensor_fit = 'HORIZONTAL'
    co = bpy.data.objects.new('cam', cam)
    scn.collection.objects.link(co)
    scn.camera = co
    atlas = load_image(info['atlas'] + '_base')
    bark = load_image('bark_' + info['bark'] + '_base')
    H = info['height']
    wide = max(info['crown_radius'] * 2.4, H * 0.5)

    def shoot(name, at, to, lens):
        co.location = at
        co.rotation_euler = (mathutils.Vector(to) - co.location).to_track_quat('-Z', 'Y').to_euler()
        cam.lens = lens
        scn.render.filepath = os.path.join(PREVIEW, name)
        bpy.ops.render.render(write_still=True)

    for level, build in enumerate(builds):
        obs = [to_object(f'{kind}-{level}-{part}', build[part], bark if part == 'wood' else atlas) for part in ('wood', 'leaf') if build[part].tris()]
        # the side: the whole tree in the frame, the eye at 1.6 m
        # (a 50 mm lens on a 36 mm film, upright: the frame is 0.72 of the distance wide and 1.03 of it high)
        back = max(H * 1.12 / 1.03, wide * 1.1 / 0.72)
        shoot(f'{kind}-level{level}.png', (0.0, -back, H * 0.5), (0.0, 0.0, H * 0.5), 50)
        if level == 0:
            shoot(f'{kind}-under.png', (1.4, -2.6, 1.6), (0.0, 0.0, H * 0.6), 20)
            shoot(f'{kind}-near.png', (wide * 0.2, -wide * 0.9, 1.6), (0.0, 0.0, H * 0.45), 28)
        if BLEND:
            for o in obs:
                o.location.x += level * wide * 1.4
        else:
            for o in obs:
                bpy.data.objects.remove(o)
    if BLEND:
        os.makedirs(BLEND, exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(BLEND, kind + '.blend'))


t_all = time.time()
grown = {kind: M.build(kind) for kind in M.KINDS}
if 'maps' in WHAT:
    build_maps(grown)
if TREES:
    # (a level's file holds every kind, so naming one kind still writes all three files whole)
    for level, name in enumerate(('near', 'mid', 'far')):
        data = pack(grown, level)
        with open(os.path.join(OUT, f'trees-{name}.bin'), 'wb') as f:
            f.write(data)
        log(f'trees-{name}.bin: {len(data) / 1024:.0f} KB')
for kind in TREES:
    builds, info, _ = grown[kind]
    counts = '; '.join('level %d: %s' % (i, ' + '.join(f"{b[p].tris()} {p}" for p in ('wood', 'leaf') if b[p].tris())) for i, b in enumerate(builds))
    log(f'{kind}: {counts}; crown {info["crown_radius"] * 2:.1f} m across on {info["height"]:.0f} m')
    if PREVIEW:
        render_views(kind, builds, info)
log('done in %.0f s' % (time.time() - t_all))
