# The middle and the far body: the near one's own meshes, decimated (Blender's
# collapse keeps each vertex's weights, mask and texture place), with the
# smallest things left off far away, and the fur grown again thinner (a third
# of the locks, each wider) for the middle and left off for the far.
import bpy

import lib

# the share of its triangles each thing keeps; a thing not named keeps `rest`; 0 leaves it off
LEVELS = dict(
    mid=dict(Body=0.34, Tail=0.5, Jaw=0.6, Gum=0.0, Tongue=0.0, Teeth=0.0, Claws=0.0, Eye=0.6, EyeLid=0.0, Nose=0.5, Antler=1.0, Fur=-1, rest=0.5),
    far=dict(Body=0.085, Tail=0.2, Jaw=0.3, Gum=0.0, Tongue=0.0, Teeth=0.0, Claws=0.0, Eye=0.0, EyeLid=0.0, Nose=0.0, Antler=0.5, Fur=0.0, rest=0.2),
)


def share(table, name):
    best = None
    for k, v in table.items():
        if k != 'rest' and name.startswith(k) and (best is None or len(k) > len(best[0])):
            best = (k, v)
    return best[1] if best else table['rest']


def build(near, regrow):
    """near: the near level's objects; regrow(level) -> the fur of that level."""
    out = []
    for level, table in LEVELS.items():
        entry = dict(name=level, body=[])
        for o in near:
            r = share(table, o.name)
            if r < 0:
                entry['body'] += regrow(level)
                continue
            if r == 0:
                continue
            c = lib.duplicate(o, o.name + '.' + level)
            lib.activate(c)
            m = c.modifiers.new('Decimate', 'DECIMATE')
            m.decimate_type = 'COLLAPSE'
            m.ratio = r
            m.use_collapse_triangulate = True
            bpy.ops.object.modifier_apply(modifier=m.name)
            if len(c.data.polygons):
                entry['body'].append(c)
        out.append(entry)
    return out
