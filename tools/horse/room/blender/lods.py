# The middle and the far body: the near one's own meshes, decimated (Blender's
# collapse keeps each vertex's weights, mask and texture place), with the
# smallest things left off far away. Same bones, same textures.
import bpy

import lib

# the share of its triangles each thing keeps; a thing not named keeps `rest`; 0 leaves it off
LEVELS = dict(
    mid=dict(Body=0.238, Mane=0.42, Tail=0.45, Forelock=0.5, Dock=0.5, Pad=0.3, Saddle=0.3, Girth=0.4, rest=0.4,
             Eye=0.5, Hoof=0.5, BitRing=0.0, Stirrup_=0.25, ThroatLatch=0.0, Browband=0.3, Crown=0.3, Noseband=0.3, Cheek=0.3, Rein=0.4),
    far=dict(Body=0.057, Mane=0.1, Tail=0.12, Forelock=0.0, Dock=0.0, Pad=0.1, Saddle=0.1, Girth=0.0, rest=0.12,
             Eye=0.0, Hoof=0.2, BitRing=0.0, Stirrup=0.0, ThroatLatch=0.0, Browband=0.0, Crown=0.0, Noseband=0.0, Cheek=0.0, Rein=0.0, Flap=0.12),
)


def share(table, name):
    best = None
    for k, v in table.items():
        if k != 'rest' and name.startswith(k) and (best is None or len(k) > len(best[0])):
            best = (k, v)
    return best[1] if best else table['rest']


def build(parts):
    out = []
    for level, table in LEVELS.items():
        entry = dict(name=level, body=[], tack=[], reins=[])
        for part in ('body', 'tack', 'reins'):
            for o in parts[part]:
                r = share(table, o.name)
                if r <= 0:
                    continue
                c = lib.duplicate(o, o.name + '.' + level)
                lib.activate(c)
                m = c.modifiers.new('Decimate', 'DECIMATE')
                m.decimate_type = 'COLLAPSE'
                m.ratio = r
                m.use_collapse_triangulate = True
                bpy.ops.object.modifier_apply(modifier=m.name)
                if len(c.data.polygons):
                    entry[part].append(c)
        out.append(entry)
    return out
