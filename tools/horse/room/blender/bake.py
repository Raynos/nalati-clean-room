# The horse's two textures, baked in Cycles and finished in numpy:
#
#   public/horse/horse-n.png  the relief of the sculpted body (blender/sculpt.py
#       DETAIL, and what four more subdivisions round off) on the game mesh,
#       as a tangent-space normal map;
#   public/horse/horse-m.png  r the coat's tone (0.5 is the coat's own colour:
#       a lighter belly, a darker top line, dapples over the barrel and the
#       quarters, the hair's grain), g the body's own shade (ambient
#       occlusion), b dark skin (the nostril, round the eye, the lips), a the
#       long hair's strands (the cut-out of a mane's or a tail's card).
#
# Neither holds a colour: one body wears any coat. His right half lies on the
# same texels as his left.
import math
import os

import bpy
import numpy as np

import anatomy as A
import cage as cage_mod
import lib
import parts as parts_mod
import rig
import sculpt

N_SIZE = 2048
M_SIZE = 1024
OUT = os.path.normpath(os.path.join(lib.ROOT, '../../../public/horse'))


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


# ---------------------------------------------------------------- noise, for the coat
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


def cells(P, scale, seed=0):
    """The distance to the nearest of a scatter of points, over the scatter's spacing: 0 at a point."""
    Q = P / scale
    I = np.floor(Q).astype(np.int64)
    best = np.full(Q.shape[:-1], 9.0)
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for dz in (-1, 0, 1):
                J = I + np.array((dx, dy, dz))
                c = np.stack([J[..., k] + 0.15 + 0.7 * hash3(J[..., 0], J[..., 1], J[..., 2], seed + k) for k in range(3)], axis=-1)
                best = np.minimum(best, np.linalg.norm(Q - c, axis=-1))
    return best


def sstep(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def coat(P, have):
    """Tone (0.5 the coat's own) and dark skin, from each texel's place on him (game frame; |x| used: both sides)."""
    x, y, z = np.abs(P[..., 0]), P[..., 1], P[..., 2]
    Pm = np.stack([x, y, z], axis=-1)
    tone = np.full(y.shape, 0.5)
    trunk = sstep(0.72, 0.9, y)
    # a lighter belly, flanks and inside of the legs; a darker top line
    tone += 0.15 * sstep(1.02, 0.78, y) * trunk * sstep(-0.9, -0.6, z) * sstep(0.85, 0.6, z)
    tone -= 0.07 * sstep(0.16, 0.02, x) * sstep(1.25, 1.36, y) * sstep(0.62, 0.3, z)
    tone -= 0.14 * sstep(1.0, 1.32, y) * trunk
    # sooty over the shoulder, the neck's top and the quarter, in clouds
    tone -= 0.10 * sstep(0.45, 0.75, value_noise(Pm, 0.42, 21)) * trunk
    # dapples over the barrel and the quarters: pale rings of the coat round darker middles
    d = cells(Pm, 0.085, 3)
    flat = Pm.reshape(-1, 3)
    relief = (sculpt.height(flat, sculpt.MASSES) * 2.2 + sculpt.height(flat, sculpt.DETAIL) * 11.0).reshape(y.shape)
    tone += np.clip(relief, -0.16, 0.16)
    region = sstep(0.95, 1.08, y) * sstep(1.42, 1.3, y) * sstep(0.5, 0.25, z) * sstep(-0.9, -0.75, z) * sstep(0.08, 0.18, x)
    tone += region * (0.04 * sstep(0.28, 0.5, d) - 0.018 * sstep(0.3, 0.05, d))
    # the coat is never one flat tone: broad clouds, and the hair's grain lying back along him
    tone += 0.10 * (value_noise(Pm, 0.16, 1) - 0.5) + 0.05 * (value_noise(Pm, 0.045, 2) - 0.5)
    tone += 0.03 * (value_noise(Pm * np.array((1.0, 1.0, 0.22)), 0.006, 5) - 0.5)
    # the legs' hair is short and close: plainer
    # dark skin: the nostril, round the eye, the lips
    dark = np.zeros(y.shape)
    for at, r0, r1, amt in ((A.NOSTRIL, 0.016, 0.034, 1.0), (A.EYE['at'], 0.022, 0.045, 0.75)):
        dd = np.linalg.norm(Pm - np.array(at), axis=-1)
        dark = np.maximum(dark, amt * sstep(r1, r0, dd))
    dy, dz = y - A.POLL[0], z - A.POLL[1]
    a = dy * A._H[0] + dz * A._H[1]
    b = -(dy * A._N[0] + dz * A._N[1])
    onhead = (a > 0.3) & (z > 1.1)
    dark = np.maximum(dark, np.where(onhead, 0.8 * sstep(0.5, 0.56, a) * sstep(0.02, 0.06, b), 0))
    # the legs' black does not stop at a line: it rises in streaks past the knee and the hock
    top = np.where(z > 0, 0.70, 0.80)
    streak = value_noise(Pm * np.array((1.0, 0.22, 1.0)), 0.018, 9)
    rise = np.clip(sstep(top, top - 0.24, y) * 1.25 + (streak - 0.5) * 0.9, 0, 1) * (y < 0.84) * sstep(top - 0.34, top - 0.26, y)
    dark = np.maximum(dark, 0.9 * rise)
    return np.where(have, tone, 0.5), np.where(have, dark, 0.0)


def hair_tone(tone):
    """The long hair's own strands of tone, laid along the cards: dark brown-black, some locks lighter, the tips
    weathered. Written into the tone where the hair's cards take their texels."""
    size = tone.shape[0]
    u0, v0, u1, v1 = parts_mod.UV_HAIR
    x0, x1, y0, y1 = int(u0 * size), int(u1 * size), int(v0 * size), int(v1 * size)
    w, h = x1 - x0, y1 - y0
    rng = np.random.default_rng(11)

    def run_of(n):
        c = rng.uniform(0, 1, w + 2 * n)
        return np.convolve(c, np.ones(2 * n + 1) / (2 * n + 1), mode='same')[n:n + w]

    fine, lock = run_of(1), run_of(9)
    lock = (lock - lock.min()) / max(float(np.ptp(lock)), 1e-6)
    T = (1 - (np.arange(h) + 0.5) / h)[:, None]
    out = tone.copy()
    out[y0:y1, x0:x1] = np.clip(0.07 + 0.20 * lock[None, :] + 0.14 * (fine[None, :] - 0.5) + 0.14 * T * T, 0, 1)
    return out


def strands(size):
    """The long hair's cut-out: whole at the root, strands parting to points at the tip. 1 where there is hair."""
    out = np.ones((size, size), dtype=np.float32)
    u0, v0, u1, v1 = parts_mod.UV_HAIR
    x0, x1, y0, y1 = int(u0 * size), int(u1 * size), int(v0 * size), int(v1 * size)
    w, h = x1 - x0, y1 - y0
    rng = np.random.default_rng(7)
    tile_w = w / parts_mod.HAIR_TILES
    T = (1 - (np.arange(h) + 0.5) / h)[:, None]            # 0 at the root (the rect's top) to 1 at the tip
    U = ((np.arange(w) + 0.5) / tile_w)[None, :]
    patch = np.zeros((h, w), dtype=np.float32)
    for tile in range(parts_mod.HAIR_TILES):
        n = 20 + tile % 5
        for j in range(n):
            c0 = tile + 0.12 + 0.76 * (j + 0.5) / n
            sway = 0.05 * rng.uniform(-1, 1)
            ends = 1.02 - 0.55 * rng.uniform(0, 1) ** 1.8
            # whole (each lock overlapping the next) down to where it parts, then drawn to a point
            hold = ends * rng.uniform(0.35, 0.6)
            half = (1.15 / n) * rng.uniform(0.7, 1.3)
            c = c0 + sway * T * T + 0.02 * np.sin(T * rng.uniform(5, 9) + rng.uniform(0, 6))
            wd = half * np.clip(1 - np.clip((T - hold) / (ends - hold), 0, 1) ** 1.6, 0, 1)
            patch = np.maximum(patch, np.clip(1.0 - (np.abs(U - c) - wd) / (0.6 / tile_w) * 0.5 - 0.5, 0, 1) * (T < ends))
        # the root is whole across the card
        inside = (U > tile + 0.04) & (U < tile + 0.96)
        patch = np.maximum(patch, inside * np.clip((0.15 - T) / 0.09, 0, 1))
    out[y0:y1, x0:x1] = patch
    return out


def hoof_relief(n_img):
    """The hoof's wall: growth rings and fine lines down it, as relief."""
    size = n_img.shape[0]
    u0, v0, u1, v1 = parts_mod.UV_HOOF
    x0, x1, y0, y1 = int(u0 * size), int(u1 * size), int(v0 * size), int(v1 * size)
    V = (np.arange(y1 - y0)[:, None] / (y1 - y0))
    U = (np.arange(x1 - x0)[None, :] / (x1 - x0))
    hgt = 0.5 * np.sin(V * 46) * 0.4 + 0.5 * np.sin(U * 520 + np.sin(V * 9) * 2) * 0.25
    gy, gx = np.gradient(hgt)
    nx, ny = -gx * 2.2, -gy * 2.2
    nz = np.ones_like(nx)
    l = np.sqrt(nx * nx + ny * ny + nz * nz)
    n_img[y0:y1, x0:x1, 0] = nx / l * 0.5 + 0.5
    n_img[y0:y1, x0:x1, 1] = ny / l * 0.5 + 0.5
    n_img[y0:y1, x0:x1, 2] = nz / l * 0.5 + 0.5


def run(game, high, body, say):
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
    for o in sc.objects:
        o.hide_render = o not in (low, hi)
        o.hide_set(o not in (low, hi))

    n_img = image('bake_n', N_SIZE, (0.5, 0.5, 1.0, 1.0))
    ao_img = image('bake_ao', M_SIZE, (1.0, 1.0, 1.0, 1.0))
    pos_img = image('bake_pos', M_SIZE, (0.0, 0.0, 0.0, 0.0), is_float=True)
    spare = image('bake_spare', 16, (0, 0, 0, 1))
    left, left_tex = material('BakeLeft', n_img)
    right, _ = material('BakeRight', spare)
    low.data.materials.clear()
    low.data.materials.append(left)
    low.data.materials.append(right)
    for p in low.data.polygons:
        p.material_index = 0 if p.center.x >= 0 else 1

    # 1. the relief: from the sculpted body to the game mesh
    lib.activate(low, also=[hi])
    bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT', use_selected_to_active=True, cage_extrusion=0.03, max_ray_distance=0.07, margin=6, use_clear=False)
    say('baked the relief')

    # 2. where each texel is on him: his place as light
    nt = left.node_tree
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    emit = nt.nodes.new('ShaderNodeEmission')
    outn = [n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'][0]
    nt.links.new(geo.outputs['Position'], emit.inputs['Color'])
    nt.links.new(emit.outputs['Emission'], outn.inputs['Surface'])
    left_tex.image = pos_img
    lib.activate(low)
    hi.hide_render = True
    bpy.ops.object.bake(type='EMIT', margin=6, use_clear=False)
    say('baked the places')

    # 3. his own shade
    bsdf = nt.nodes.new('ShaderNodeBsdfDiffuse')
    nt.links.new(bsdf.outputs['BSDF'], outn.inputs['Surface'])
    left_tex.image = ao_img
    sc.cycles.samples = 48
    bpy.ops.object.bake(type='AO', margin=6, use_clear=False)
    say('baked the shade')

    N = pixels(n_img)
    AO = pixels(ao_img)[..., 0]
    PP = pixels(pos_img)
    have = PP[..., 3] > 0.5
    # Blender's place to the game's
    P = np.stack([PP[..., 0], PP[..., 2], -PP[..., 1]], axis=-1)
    tone, dark = coat(P, have)
    # the shade: only the deeper half of it is kept (the game's light has its own form shadow)
    shade = np.where(have, np.clip(0.35 + 0.65 * AO / max(1e-6, np.percentile(AO[have], 85)), 0, 1), 1.0)
    M = np.stack([hair_tone(tone), shade, dark, strands(M_SIZE)], axis=-1)
    # where the rays from the game mesh found the wrong skin (a leg's rim against the trunk) the relief is laid flat
    wild = N[..., 2] < 0.78
    N[wild] = (0.5, 0.5, 1.0, 1.0)
    hoof_relief(N)
    N[..., 3] = 1
    save(N, os.path.join(OUT, 'horse-n.png'))
    save(M, os.path.join(OUT, 'horse-m.png'))
    say('wrote public/horse/horse-n.png (%d) and horse-m.png (%d); %d%% of the mask is hide' % (N_SIZE, M_SIZE, int(have.mean() * 100)))
    for o in (low, hi):
        bpy.data.objects.remove(o, do_unlink=True)
    for o in sc.objects:
        o.hide_set(False)
