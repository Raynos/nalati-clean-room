# A beast's three maps, baked in Cycles and finished in numpy:
#
#   public/bodies/<beast>/<beast>-n.png  rgb the relief of the sculpted body on the game mesh (a tangent-space
#       normal map) with the coat's own grain laid over it, the hair lying back in locks; a the body's own
#       shade (ambient occlusion);
#   public/bodies/<beast>/<beast>-c.png  the coat, as shares of the four colours a beast wears: r the dark of
#       its saddle and points, g the pale of its cheeks, throat and belly, b the warm of its legs and ears;
#       what is left is the coat's own colour. a is the tone (0.5 the colour as it is): clouds, locks, the
#       dark of a lip or of the skin round an eye.
#   public/bodies/<beast>/<beast>-f.png  the fur: tiles of one lock each, for the cards. r the strands' tone
#       (dark at the root, light at the tip), a the cut-out.
#
# None holds a colour: one body wears any coat. The right half lies on the same texels as the left.
import importlib
import math
import os

import bpy
import numpy as np

import beast
import cage as cage_mod
import lib
import parts as parts_mod
from beast import A

SIZE = 1024
FUR_SIZE = 512
OUT = os.path.normpath(os.path.join(lib.ROOT, '../../../public/bodies', beast.NAME))


def image(name, size, color, is_float=False):
    old = bpy.data.images.get(name)
    if old:
        bpy.data.images.remove(old)
    img = bpy.data.images.new(name, size, size, alpha=True, float_buffer=is_float)
    img.colorspace_settings.name = 'Non-Color'
    img.generated_color = color
    px = np.tile(np.array(color, dtype=np.float32), size * size)
    img.pixels.foreach_set(px)
    return img


def material(name, img):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = img
    nt.nodes.active = tex
    return m, tex


def pixels(img):
    a = np.empty(img.size[0] * img.size[1] * 4, dtype=np.float32)
    img.pixels.foreach_get(a)
    return a.reshape(img.size[1], img.size[0], 4)


def save(arr, path):
    h, w, _ = arr.shape
    img = bpy.data.images.new('out', w, h, alpha=True)
    img.colorspace_settings.name = 'Non-Color'
    img.alpha_mode = 'CHANNEL_PACKED'
    img.pixels.foreach_set(np.clip(arr, 0, 1).astype(np.float32).ravel())
    img.filepath_raw = path
    img.file_format = 'PNG'
    img.save()
    bpy.data.images.remove(img)


# ---------------------------------------------------------------- noise
def hash3(i, j, k, seed=0):
    h = (i * 374761393 + j * 668265263 + k * 2147483647 + seed * 1274126177) & 0xFFFFFFFF
    h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((h ^ (h >> 16)) & 0xFFFFFF) / float(0xFFFFFF)


def value_noise(P, scale, seed=0):
    Q = P / scale
    I = np.floor(Q).astype(np.int64)
    F = Q - I
    F = F * F * (3 - 2 * F)
    out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (F[..., 0] if dx else 1 - F[..., 0]) * (F[..., 1] if dy else 1 - F[..., 1]) * (F[..., 2] if dz else 1 - F[..., 2])
                out = out + w * hash3(I[..., 0] + dx, I[..., 1] + dy, I[..., 2] + dz, seed)
    return out


def sstep(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def box(a, n, axis):
    """A running mean of 2n + 1 along an axis (the ends held)."""
    if n <= 0:
        return a
    pad = [(0, 0)] * a.ndim
    pad[axis] = (n, n)
    c = np.cumsum(np.pad(a, pad, mode='edge'), axis=axis, dtype=np.float64)
    c = np.concatenate([np.zeros_like(np.take(c, [0], axis=axis)), c], axis=axis)
    idx = np.arange(a.shape[axis])
    return (np.take(c, idx + 2 * n + 1, axis=axis) - np.take(c, idx, axis=axis)) / (2 * n + 1)


def grain(size, seed):
    """The coat's locks over the whole map, lying along u (every sheet runs nose to tail or down a leg along u):
    a height, -1..1. Fine hair, the locks it gathers into, and the breaks between locks."""
    rng = np.random.default_rng(seed)
    out = np.zeros((size, size))
    for along, across, amt in ((10, 0, 0.35), (26, 1, 0.45), (60, 3, 0.35)):
        f = rng.uniform(-1, 1, (size, size))
        f = box(box(box(f, along, 1), along // 2, 1), across, 0)
        out += amt * f / max(1e-6, float(np.abs(f).std()) * 2.2)
    return np.clip(out, -1, 1)


# ---------------------------------------------------------------- the coat
def coat_of(P, Nrm, part, have):
    """The shares of dark, pale and warm, and the tone, of each texel from its place and its way out (the game's
    frame; |x| used: both sides alike). part: 0 hull and legs and ears, 1 the jaw, 2 the tail."""
    S = importlib.import_module('coat_' + beast.NAME)
    return S.coat(P, Nrm, part, have, dict(noise=value_noise, sstep=sstep, A=A))


# ---------------------------------------------------------------- the fur's locks
def fur_map(size):
    rng = np.random.default_rng(3)
    out = np.zeros((size, size, 4), dtype=np.float32)
    C, R = parts_mod.FUR_COLS, parts_mod.FUR_ROWS
    tw, th = size // C, size // R
    T = ((np.arange(th) + 0.5) / th)[:, None]              # 0 the root .. 1 the tip
    U = ((np.arange(tw) + 0.5) / tw)[None, :]
    for tile in range(C * R):
        tu, tv = tile % C, tile // C
        n = 11 + tile % 5
        alpha = np.zeros((th, tw))
        tone = np.zeros((th, tw))
        for j in range(n):
            c0 = 0.10 + 0.80 * (j + 0.5 + rng.uniform(-0.3, 0.3)) / n
            ends = 1.0 - 0.45 * rng.uniform(0, 1) ** 1.6
            hold = ends * rng.uniform(0.2, 0.5)
            half = (0.62 / n) * rng.uniform(0.75, 1.35)
            c = c0 + 0.07 * rng.uniform(-1, 1) * T * T + 0.015 * np.sin(T * rng.uniform(4, 8) + rng.uniform(0, 6))
            wd = half * np.clip(1 - np.clip((T - hold) / max(1e-3, ends - hold), 0, 1) ** 1.5, 0, 1)
            a = np.clip((wd - np.abs(U - c)) * tw * 0.9 + 0.5, 0, 1) * (T < ends)
            own = rng.uniform(0.75, 1.1)
            tone = np.where(a > alpha, own, tone)
            alpha = np.maximum(alpha, a)
        # the root is whole across the lock, and fades to nothing at the card's sides
        edge = np.clip(np.minimum(U - 0.04, 0.96 - U) * 14, 0, 1)
        root = np.clip((0.22 - T) / 0.12, 0, 1) * edge
        tone = np.where(root > alpha, 0.9, tone)
        alpha = np.maximum(alpha, root) * edge
        # dark at the root, light at the tip
        tone = tone * (0.42 + 0.58 * sstep(0.0, 0.85, T))
        r0 = size - (tv + 1) * th
        # the root at the tile's top (v up): rows run from the tip up to the root
        out[r0:r0 + th, tu * tw:(tu + 1) * tw, 0] = tone[::-1]
        out[r0:r0 + th, tu * tw:(tu + 1) * tw, 3] = alpha[::-1]
    out[..., 1] = out[..., 0]
    out[..., 2] = out[..., 0]
    return out


def rect_mask(size, rect):
    u0, v0, u1, v1 = rect
    m = np.zeros((size, size), dtype=bool)
    m[int(v0 * size):int(math.ceil(v1 * size)), int(u0 * size):int(math.ceil(u1 * size))] = True
    return m


def run(game, high, body, made, say):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 1
    sc.render.bake.margin = 6
    os.makedirs(OUT, exist_ok=True)

    low = lib.duplicate(body, 'BakeLow')
    low.vertex_groups.clear()
    hi = lib.duplicate(high, 'BakeHigh')
    lib.apply_modifiers(hi)
    extra = []
    for o in made:
        if o.name in ('Jaw', 'Tail'):
            c = lib.duplicate(o, 'Bake' + o.name)
            c.vertex_groups.clear()
            extra.append(c)
    keep = [low, hi] + extra
    for o in sc.objects:
        o.hide_render = o not in keep
        o.hide_set(o not in keep)

    n_img = image('bake_n', SIZE, (0.5, 0.5, 1.0, 1.0))
    ao_img = image('bake_ao', SIZE, (1.0, 1.0, 1.0, 1.0))
    pos_img = image('bake_pos', SIZE, (0.0, 0.0, 0.0, 0.0), is_float=True)
    nor_img = image('bake_nor', SIZE, (0.0, 0.0, 0.0, 0.0), is_float=True)
    spare = image('bake_spare', 16, (0, 0, 0, 1))
    left, left_tex = material('BakeLeft', n_img)
    right, _ = material('BakeRight', spare)
    for o in [low] + extra:
        o.data.materials.clear()
        o.data.materials.append(left)
        o.data.materials.append(right)
    for p in low.data.polygons:
        p.material_index = 0 if p.center.x >= 0 else 1

    # 1. the relief: from the sculpted body to the game mesh
    for o in extra:
        o.hide_render = True
    lib.activate(low, also=[hi])
    bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT', use_selected_to_active=True, cage_extrusion=0.012, max_ray_distance=0.03, margin=6, use_clear=False)
    say('baked the relief')
    hi.hide_render = True
    for o in extra:
        o.hide_render = False

    # 2. where each texel is and which way it faces: as light
    nt = left.node_tree
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    emit = nt.nodes.new('ShaderNodeEmission')
    outn = [n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'][0]
    nt.links.new(emit.outputs['Emission'], outn.inputs['Surface'])
    for img, sock in ((pos_img, 'Position'), (nor_img, 'Normal')):
        nt.links.new(geo.outputs[sock], emit.inputs['Color'])
        left_tex.image = img
        for o in [low] + extra:
            lib.activate(o)
            bpy.ops.object.bake(type='EMIT', margin=6, use_clear=False)
    say('baked the places')

    # 3. its own shade
    bsdf = nt.nodes.new('ShaderNodeBsdfDiffuse')
    nt.links.new(bsdf.outputs['BSDF'], outn.inputs['Surface'])
    left_tex.image = ao_img
    sc.cycles.samples = 48
    for o in [low] + extra:
        lib.activate(o)
        bpy.ops.object.bake(type='AO', margin=6, use_clear=False)
    say('baked the shade')

    N = pixels(n_img)
    AO = pixels(ao_img)[..., 0]
    PP = pixels(pos_img)
    NN = pixels(nor_img)
    have = PP[..., 3] > 0.5
    P = np.stack([PP[..., 0], PP[..., 2], -PP[..., 1]], axis=-1)
    Nrm = np.stack([NN[..., 0], NN[..., 2], -NN[..., 1]], axis=-1)
    part = np.zeros(have.shape, dtype=np.int32)
    part[rect_mask(SIZE, parts_mod.UV_JAW)] = 1
    part[rect_mask(SIZE, parts_mod.UV_TAIL)] = 2
    dark, pale, warm, tone, lie = coat_of(P, Nrm, part, have)

    # the coat's grain: locks lying along each sheet, as relief and as tone; none where the hair is close (lie 0)
    g = grain(SIZE, 17)
    gv, gu = np.gradient(g)
    k = 1.5 * lie
    wild = N[..., 2] < 0.75
    N[wild] = (0.5, 0.5, 1.0, 1.0)
    nx, ny, nz = N[..., 0] * 2 - 1 - gu * k, N[..., 1] * 2 - 1 - gv * k, N[..., 2] * 2 - 1
    ln = np.sqrt(nx * nx + ny * ny + nz * nz)
    shade = np.where(have, np.clip(0.3 + 0.7 * AO / max(1e-6, np.percentile(AO[have], 85)), 0, 1), 1.0)
    # the lower jaw is baked shut under the upper lip, and is seen with the mouth open as well: half its shade
    shade = np.where(part == 1, 0.5 + 0.5 * shade, shade)
    Nout = np.stack([nx / ln * 0.5 + 0.5, ny / ln * 0.5 + 0.5, nz / ln * 0.5 + 0.5, shade], axis=-1)
    Nout[~have, :3] = (0.5, 0.5, 1.0)
    tone = tone + 0.13 * g * lie
    Cout = np.stack([dark, pale, warm, np.clip(tone, 0.02, 1)], axis=-1)
    # the patch of nothing, for what has no place of its own
    u, v = parts_mod.UV_PLAIN
    r = int(0.03 * SIZE)
    pu, pv = int(u * SIZE), int(v * SIZE)
    Nout[pv - r:pv + r, pu - r:pu + r] = (0.5, 0.5, 1.0, 1.0)
    Cout[pv - r:pv + r, pu - r:pu + r] = (0.0, 0.0, 0.0, 0.5)
    # past each sheet's edge the map carries the edge's own values on (a mip must not bleed nothing in)
    for arr in (Nout, Cout):
        fill = have.copy()
        fill[pv - r:pv + r, pu - r:pu + r] = True
        for _ in range(12):
            for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
                src = np.roll(fill, (dy, dx), axis=(0, 1))
                take = src & ~fill
                arr[take] = np.roll(arr, (dy, dx), axis=(0, 1))[take]
                fill = fill | take
    name = beast.NAME
    save(Nout, os.path.join(OUT, name + '-n.png'))
    save(Cout, os.path.join(OUT, name + '-c.png'))
    save(fur_map(FUR_SIZE), os.path.join(OUT, name + '-f.png'))
    say('wrote public/bodies/%s/%s-n.png, -c.png (%d) and -f.png (%d); %d%% of the map is hide' % (name, name, SIZE, FUR_SIZE, int(have.mean() * 100)))
    for o in [low, hi] + extra:
        bpy.data.objects.remove(o, do_unlink=True)
    for o in sc.objects:
        o.hide_set(False)
