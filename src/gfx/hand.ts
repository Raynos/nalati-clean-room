// The hand: the game's look (docs/look/hand/HAND.md; Jake chose it on 2026-12-13, and the other candidate and the
// switch between them are gone). One brush (nothing in the land finer than its distance over 150), three values (a
// lit shape, a shade shape, the step between them moved by the dab it falls on), haze in steps (a tree takes the air
// at its foot), and a far body cut to few shapes.
//
// Nothing here is a screen pass: every mark is worked out from the fragment's own place in the world, so it rides
// with the thing it is on.
//
// `?hand=plain` draws the game as it was before the hand, for one purpose: tools/look/hand-bench.mjs measures the
// hand's frame against it. Nothing else may lean on it, and it goes when that measure does.

import * as THREE from 'three';
import { FORD, WATER_Y } from '../world/layout.ts';

/** The river's sheet runs between these two z (src/world/water.ts): where the ground can be wet from it. */
export const RIVER_Z: [number, number] = [96, 262];

function read(): 'p' | null {
  if (typeof location === 'undefined') return 'p';
  return new URLSearchParams(location.search).get('hand') === 'plain' ? null : 'p';
}

/** 'p': the hand (the game's look). null: the plain look, for the bench alone. */
export const HAND: 'p' | null = read();
const on = (s: string): string => (HAND ? s : '');

// ---------------------------------------------------------------- P's dabs (a texture made in code)

function dabHash(x: number, y: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + seed * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/**
 * P's brush, as a tile of dabs: flat cells with wandering sides, so a mass can be laid in strokes without a line in
 * it. r and g: a long dab's two own numbers (the same over the whole dab); b: 0 at the dab's edge to 1 inside it;
 * a: the number of a rounder dab (a pebble, a leaf) in a second layout. The ground reads it at a size set by the
 * distance (hDabAt), so a dab is a stroke on the screen wherever it lies; the texture's own mips take it to the
 * mass's mean where the ground runs edge-on to the eye, so nothing in it crawls.
 */
export function makeDabTexture(size = 256): THREE.DataTexture {
  const d = new Uint8Array(size * size * 4);
  // long dabs: DAB_U by DAB_V cells to the tile (a cell 2.2 times as long as wide); round ones DAB_R each way
  const cellAt = (u: number, v: number, nu: number, nv: number, seed: number): [number, number, number] => {
    const px = u * nu;
    const py = v * nv;
    const xi = Math.floor(px);
    const yi = Math.floor(py);
    let f1 = 9, f2 = 9, ra = 0, rb = 0;
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const gx = (((xi + i) % nu) + nu) % nu;
        const gy = (((yi + j) % nv) + nv) % nv;
        const cx = xi + i + 0.15 + 0.7 * dabHash(gx, gy, seed);
        const cy = yi + j + 0.15 + 0.7 * dabHash(gx, gy, seed + 51);
        const dd = Math.hypot(cx - px, cy - py);
        if (dd < f1) { f2 = f1; f1 = dd; ra = dabHash(gx, gy, seed + 7); rb = dabHash(gx, gy, seed + 19); }
        else if (dd < f2) f2 = dd;
      }
    return [ra, rb, Math.min(1, (f2 - f1) * 3.2)];
  };
  // a long dab is a lozenge: its rows are laid like bricks, each half a cell along from the last, and a step across
  // the rows counts for less than half a step along one, so a cell is bounded by the four cells of the rows either
  // side of it and ends in a point. A patch laid from such dabs tapers into the next; it has no square corner
  const lanceAt = (u: number, v: number, nu: number, nv: number, seed: number): [number, number, number] => {
    const px = u * nu;
    const py = v * nv;
    const yi = Math.floor(py);
    let f1 = 9, f2 = 9, ra = 0, rb = 0;
    for (let j = -2; j <= 2; j++) {
      const gy = (((yi + j) % nv) + nv) % nv;
      const off = (gy % 2) * 0.5;
      const xi = Math.floor(px - off);
      for (let i = -1; i <= 1; i++) {
        const gx = (((xi + i) % nu) + nu) % nu;
        const cx = xi + i + off + 0.5 + (dabHash(gx, gy, seed) - 0.5) * 0.44;
        const cy = yi + j + 0.5 + (dabHash(gx, gy, seed + 51) - 0.5) * 0.6;
        const dd = Math.hypot(cx - px, (cy - py) * 0.42);
        if (dd < f1) { f2 = f1; f1 = dd; ra = dabHash(gx, gy, seed + 7); rb = dabHash(gx, gy, seed + 19); }
        else if (dd < f2) f2 = dd;
      }
    }
    return [ra, rb, Math.min(1, (f2 - f1) * 4.9)];
  };
  // smooth noise that repeats with the tile: what bends a dab's sides
  const wob = (u: number, v: number, period: number, seed: number): number => {
    const x = u * period, y = v * period;
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = x - xi, fy = y - yi;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const h = (a: number, b: number): number => dabHash(((a % period) + period) % period, ((b % period) + period) % period, seed);
    return (h(xi, yi) * (1 - sx) + h(xi + 1, yi) * sx) * (1 - sy) + (h(xi, yi + 1) * (1 - sx) + h(xi + 1, yi + 1) * sx) * sy;
  };
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      // a dab's sides wander: the place is bent a little before the cells are looked up
      const u0 = (i + 0.5) / size;
      const v0 = (j + 0.5) / size;
      // (the third wander of each is at the dab's own size: a side bows in and out along its length, and an end
      // is uneven, so a patch laid from dabs has no ruled side)
      const bu = (wob(u0, v0, 6, 21) - 0.5) * 0.05 + (wob(u0, v0, 19, 22) - 0.5) * 0.014 + (wob(u0, v0, 37, 25) - 0.5) * 0.026;
      const bv = (wob(u0, v0, 9, 23) - 0.5) * 0.022 + (wob(u0, v0, 27, 24) - 0.5) * 0.008 + (wob(u0, v0, 45, 26) - 0.5) * 0.02;
      const [ra, rb, edge] = lanceAt(u0 + bu, v0 + bv, DAB_U, DAB_V * 2, 3);
      const [rc] = cellAt(u0 + bv, v0 + bu, DAB_R, DAB_R, 11);
      const o = (j * size + i) * 4;
      d[o] = ra * 255;
      d[o + 1] = rb * 255;
      d[o + 2] = edge * 255;
      d[o + 3] = rc * 255;
    }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
const DAB_U = 8;
const DAB_V = 24;
const DAB_R = 18;

/** Stones to a side of the stone tile (makeStoneTexture). */
export const STONE_N = 14;

/**
 * The river's stones, as a tile (HAND.md: "Pebbles are stones to 8 m, then patches in two values"). r: the stone's
 * own number (the same over the whole stone); g: its height, 0 in the grit between stones and at a stone's rim, up to
 * 1 on its crown. Three cells in ten are grit, so the stones lie apart. The ground reads it twice, once a little
 * toward the sun: where the height falls toward the sun the stone is lit, where it rises it is the stone's shade
 * side or the shadow it throws on the grit (the graphics bible, 4.3).
 */
export function makeStoneTexture(size = 256): THREE.DataTexture {
  const d = new Uint8Array(size * size * 4);
  const n = STONE_N;
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const px = ((i + 0.5) / size) * n;
      const py = ((j + 0.5) / size) * n;
      const xi = Math.floor(px);
      const yi = Math.floor(py);
      let f1 = 9, f2 = 9, id = 0, big = 0;
      for (let b = -1; b <= 1; b++)
        for (let a = -1; a <= 1; a++) {
          const gx = (((xi + a) % n) + n) % n;
          const gy = (((yi + b) % n) + n) % n;
          const cx = xi + a + 0.2 + 0.6 * dabHash(gx, gy, 101);
          const cy = yi + b + 0.2 + 0.6 * dabHash(gx, gy, 151);
          // a stone is longer one way than the other, each its own way
          const ang = dabHash(gx, gy, 131) * Math.PI;
          const ca = Math.cos(ang), sa = Math.sin(ang);
          const dx = px - cx, dy = py - cy;
          const dd = Math.hypot((dx * ca + dy * sa) * 0.82, (dy * ca - dx * sa) * 1.22);
          if (dd < f1) { f2 = f1; f1 = dd; id = dabHash(gx, gy, 107); big = dabHash(gx, gy, 113); }
          else if (dd < f2) f2 = dd;
        }
      // grit between the stones; a stone is round in plan, its crown nearly flat and its shoulder round, and it
      // stops short of the stone beside it
      const stone = big > 0.3;
      const r0 = 0.3 + 0.16 * big;
      const dome = Math.max(0, 1 - (f1 / r0) * (f1 / r0)) * Math.min(1, Math.max(0, (f2 - f1) * 7));
      const h = stone ? 1 - (1 - dome) * (1 - dome) : 0;
      const o = (j * size + i) * 4;
      d[o] = id * 255;
      d[o + 1] = h * 255;
      d[o + 2] = 0;
      d[o + 3] = 255;
    }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

/** How the land's materials are told apart (materials.ts PaintOpts.hand). */
export type HandKind = 'leaf' | 'rock' | 'belt';

// ---------------------------------------------------------------- fragment helpers (first in GLSL_LIGHT)

const P_STEPS = /* glsl */ `
#define HQ(thr, v) hAa(thr, v)
// A lit shape and a shade shape; the turn between them is a step, moved by the jitter its vertices carry.
float hLit(float t, float thr) { return hAa(thr, t - hJit * 0.09); }
// weather is the one soft edge; a cast shadow is cut clean
float hSoft(float v) { return v; }
// (cut at 0.7 lit, not half: light through a crown is leaf dabs, and half would lose them; on the ground the cut
// moves with the dab it falls on, so a shadow's edge is laid in strokes and is not a ruled line)
float hCast(float v) { return hAa(0.7 + hJit * 0.3, v); }
// The dab under a place on a surface (makeDabTexture). p: the place in the surface's plane, metres; dir: the way the
// dab's long side lies; w: a stroke's width here. Sizes double. Each size is laid at its own offset, so the coarse
// dabs of one distance are the fine dabs of the next and nothing moves at the line between them; inside it each
// coarse dab takes its fine ones in at a distance of its own.
uniform sampler2D uDabTex;
uniform sampler2D uTreeShadeTex;
uniform float uFarShade;
vec4 hDabAt(vec2 p, vec2 dir, float w) {
  float L = log2(max(w, 0.002) * 48.0);
  float a = floor(L);
  float f = L - a;
  float tile = exp2(a) * 0.5;
  vec2 q = vec2(dot(p, dir), dot(p, vec2(-dir.y, dir.x)));
  vec2 gx = dFdx(q);
  vec2 gy = dFdy(q);
  vec2 oA = fract(vec2(a * 0.37, a * 0.71));
  vec2 oB = fract(vec2((a + 1.0) * 0.37, (a + 1.0) * 0.71));
  vec4 A = textureGrad(uDabTex, q / tile + oA, gx / tile, gy / tile);
  vec4 B = textureGrad(uDabTex, q / (tile * 2.0) + oB, gx / (tile * 2.0), gy / (tile * 2.0));
  return f > 0.2 + 0.6 * B.g ? B : A;
}
`;

/** Fragment only (it uses derivatives): goes first in GLSL_LIGHT. */
export const HAND_FRAG = on(/* glsl */ `
float hJit = 0.0;        // the jitter on this fragment's light step, -0.5..0.5 (its vertices' and its dab's)
float hDist = 0.0;       // metres from the lens
float hW = 0.1;          // the finest mark's width here, metres (distance / 150)
float hLitK = 1.0;       // 0: a far stand of trees is one dark belt
vec3 hHaze = vec3(0.0);  // where the air is read: the fragment, or a tree's foot
vec4 hDab = vec4(0.5, 0.5, 1.0, 0.5);  // the dab this fragment lies in (hDabAt)
float hDabW = 0.1;       // a stroke's width here, metres
const vec2 H_COMB = vec2(0.8, 0.6);     // the way the ground's dabs lie, along the prevailing wind
float hAa(float thr, float v) { float w = max(fwidth(v), 1e-5) * 0.75; return smoothstep(thr - w, thr + w, v); }
// paint noise no finer than the mark: read at the level whose texel is the mark's width
vec4 hNu(vec2 uv, float k) { return textureLod(uNoiseTex, uv, max(log2(hW * k * 256.0), 0.0)); }
vec4 hN(vec2 p, float k) { return hNu(p * k, k); }
vec3 hHazeAt(vec3 wp) {
#ifdef HAND_LAND
  return hHaze;
#else
  return wp;
#endif
}
${P_STEPS}
`);

/** After the Paint struct, before paintLight: the land's light under a hand. */
export const HAND_LIGHT_FN = on(/* glsl */ `
#ifdef HAND_LAND
// Gouache is flat and matte: a lit value and a shade value, no rim, no sheen, no gloss. The shade side is one colour
// whichever way it faces, so it takes the colour of its own cast shadow and the edge between them is lost.
vec3 handPaintLight(Paint s, vec3 wp) {
  float t = dot(s.N, uSunDir) * 0.5 + 0.5;
  // (V1's turn is centred near 0.56; soft things, grass and leaves, turn later, as its wrap did)
  float lit = hLit(t, mix(0.565, 0.47, s.wrap)) * s.shadow * hLitK;
  vec3 amb = mix(uAmbGround, uAmbSky, 0.85) * mix(0.55, 1.0, s.ao);
  // the fill on leaves and grass greyed by half: violet light on green is black (HAND.md, the graphics bible 2.10)
  // (green things only: bark and timber keep the sky's own fill, so a trunk's shade side is cool beside its lit one)
  amb = mix(amb, vec3(luma(amb)), 0.5 * step(0.3, s.wrap) * step(s.albedo.r, s.albedo.g));
  vec3 col = s.albedo * (amb + uSunColor * lit);
  col += s.albedo * fireLight(wp, s.N, s.wrap);
  col += s.albedo * vec3(0.75, 0.82, 1.0) * uWeather.y * 2.2;
  return col;
}
#endif
`);

/** First line of paintLight's body. */
export const HAND_LIGHT_CALL = on(/* glsl */ `
#ifdef HAND_LAND
  return handPaintLight(s, wp);
#endif
`);

/** The haze's place at the end of a paint fragment: the fragment itself without a hand. */
export const HAND_HAZE_AT = HAND ? 'hHazeAt(vWorld)' : 'vWorld';



// ---------------------------------------------------------------- the ground (terrain.ts)

export const HAND_TERRAIN_VERT = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
varying float vJit;
void main() {
  vWorld = position;
  vNormal = normal;
  // the step's jitter, one number a vertex (P), carried by the mesh so it never moves with the lens
  vec3 p3 = fract(vec3(position.xzx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  vJit = fract((p3.x + p3.y) * p3.z) - 0.5;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}`;

/** The pressed grass, as the grass's vertex shader and the ground's fragment read it. */
const PRESS_GLSL = /* glsl */ `
uniform sampler2D uPressTex;
uniform vec4 uPress;
// xy: the way the thing that pressed the grass here was going; z: how far it is pressed, 0..1
vec3 pressAt(vec2 xz) {
  vec4 pr = texture2D(uPressTex, xz * uPress.z);
  vec2 off = abs(xz - uPress.xy);
  float k = pr.b * (1.0 - smoothstep(uPress.w - 4.0, uPress.w, max(off.x, off.y)));
  return vec3(pr.rg * 2.0 - 1.0, k * k * (3.0 - 2.0 * k));
}
`;

/** The ground's colours as flat shapes: V1's own palette (src/world/terrain.ts), none of its dressing finer than the mark. */
const GROUND = /* glsl */ `
uniform float uGrassRange;
uniform sampler2D uStoneTex;
${PRESS_GLSL}
// One size of the river's stones (makeStoneTexture), read at a tile of so many metres: each stone a lit top, a shade
// side and the shadow it throws, and nothing finer. few: only stones whose number is above it are there at this
// size. A stone is a mark while it is wider than the finest mark here, and is the patch's own colour past that.
// ls: x how far this place is a lit top, y how far a shade side or a thrown shadow.
void hStones(vec2 xz, float tile, vec2 off, float few, float grit, float gravW, vec2 sun2, inout vec3 grav, inout vec2 ls) {
  float cell = tile / ${STONE_N}.0;
  float k = gravW * (1.0 - smoothstep(cell * 0.3, cell * 0.62, hW));
  vec2 su = xz / tile + off;
  vec4 sa = texture2D(uStoneTex, su);
  vec4 sb = texture2D(uStoneTex, su + sun2 * (0.26 / ${STONE_N}.0));
  float here = HQ(0.1, sa.g) * step(few, sa.r);
  float sunward = HQ(0.1, sb.g) * step(few, sb.r);
  // a stone is paler than the grit it lies in; one in seven is warm, one in ten dark and damp
  float tone = floor(sa.r * 2.999);
  vec3 sc = mix(hex(178., 174., 170.), hex(230., 224., 212.), tone * 0.5);
  sc = mix(sc, hex(200., 180., 152.), step(0.86, fract(sa.r * 7.31)) * 0.7);
  sc = mix(sc, hex(122., 120., 128.), step(0.9, fract(sa.r * 5.37)));
  grav = mix(grav * (1.0 - grit * k), sc, here * k);
  float dh = sa.g * step(few, sa.r) - sb.g * step(few, sb.r);
  ls.x = max(ls.x, HQ(0.07, dh) * here * k);
  ls.y = max(ls.y, HQ(0.07, -dh) * max(here, sunward) * k);
}
#define WATER_LEVEL ${WATER_Y.toFixed(2)}
#define RIVER_Z0 ${RIVER_Z[0].toFixed(1)}
#define RIVER_Z1 ${RIVER_Z[1].toFixed(1)}
vec3 handGround(vec2 xz, float y, vec3 N, float dist, float rnd, out float wrap, out float ao, out float grassK) {
  // a seam between two grounds wanders a stroke wide: each dab reads the maps a little to its own side
  vec2 uv = worldUv(xz + (hDab.rg - 0.5) * hDabW * 1.1);
  float ml = max(log2(hW / 1.5), 0.0);
  vec4 m1 = textureLod(uMask1, uv, ml);
  vec4 m2 = textureLod(uMask2, uv, ml);
  vec4 m3 = textureLod(uMask3, uv, ml);
  // swaths of 5 to 15 m share a hue: the blotch without its two finest octaves
  float nBlotch = textureLod(uNoiseTex, xz * 0.013, max(log2(hW * 0.013 * 256.0), 1.5)).r;
  float e = hN(xz, 0.06).g - 0.5 + (rnd - 0.5) * 0.25;
  // the biomes meet at edges, not in washes
  vec4 q2 = vec4(HQ(0.5, m2.r + e * 0.3), m2.g, 0.6 * HQ(0.3, m2.b + e * 0.2), HQ(0.5, m2.a + e * 0.3));
  vec4 q3 = vec4(HQ(0.5, m3.r + e * 0.3), HQ(0.55, m3.g + e * 0.1), HQ(0.5, m3.b + e * 0.3), HQ(0.5, m3.a + e * 0.3));
  // two greens a swath
  vec3 grass = grassColor(xz, q2, q3, mix(0.22, 0.78, HQ(0.5, nBlotch + (rnd - 0.5) * 0.1)));
  float far = smoothstep(uGrassRange * 0.6, uGrassRange, dist);
  // under the blades the hollow; past them the canopy itself. Where the grass was trodden it lies flat and shows
  // its side to the sky: a road of the lit value behind a flock
  vec3 col = grass * mix(vec3(0.42, 0.56, 0.6), vec3(1.0), max(far, pressAt(xz).z * 0.8));
  // flowers in drifts: flat patches
  float fl = HQ(0.56, m2.g * 0.62 + hN(xz, 0.05).g * 0.5) * step(0.08, m2.g);
  vec3 flCol = mix(hex(250., 208., 62.), hex(168., 104., 214.), step(0.5, m3.g));
  flCol = mix(flCol, hex(244., 242., 236.), step(0.68, m3.g));
  // (flowers drift on the meadow, not down the river's cut bank: its face is turf from the brow to the shelf)
  float bankTurf = (xz.y > RIVER_Z0 && xz.y < RIVER_Z1 ? 1.0 - smoothstep(5.0, 8.0, y - (WATER_LEVEL)) : 0.0) * HQ(0.36, length(N.xz) / max(N.y, 0.2));
  col = mix(col, flCol, fl * 0.55 * far * (1.0 - bankTurf));
  grassK = q3.a;
  // trodden earth: a dark and a pale, and the worn middle of a track
  // (beside a track the earth shows in scoops between the fans of the verge, not as a strip along it)
  float dirtW = HQ(mix(0.58, 0.47, HQ(0.56, hN(xz + 17.3, 0.13).b)), m1.r + e * 0.45);
  // the drove way to the ford is bare earth down its trodden middle, along a line that wanders (the grass stands
  // off it: HAND_GRASS_SHOW)
  {
    // (it is never a strip: it swells into scoops and narrows to a thread, and its sides are laid dab by dab)
    // (its noise is read only near its line; the cut itself is made outside the branch, where a derivative is sound)
    float dv = -1.0;
    if (xz.y > ${FORD.south.toFixed(1)} && xz.y < 216.0 && abs(xz.x - (${(FORD.x - 0.45).toFixed(2)})) < 3.2) {
      float dD = abs(xz.x - (${(FORD.x - 0.45).toFixed(2)}) + (textureLod(uNoiseTex, xz * 0.031 + 0.4, 2.0).r - 0.5) * 2.2) - mix(0.12, 0.62, smoothstep(0.34, 0.66, textureLod(uNoiseTex, vec2(xz.y * 0.023, 0.37), 3.0).g)) * smoothstep(216.0, 208.0, xz.y);
      dv = -dD - 0.03 + (hDab.g - 0.5) * 0.3 + e * 0.3;
    }
    dirtW = max(dirtW, HQ(0.0, dv));
  }
  float worn = HQ(0.66, m1.r + e * 0.2);
  vec3 dirt = mix(hex(138., 106., 76.), hex(176., 146., 108.), HQ(0.5, hN(xz, 0.03).g + (rnd - 0.5) * 0.06));
  dirt = mix(dirt, hex(198., 172., 134.), worn * 0.6);
  col = mix(col, dirt, dirtW);
  // the river's cut bank: where the meadow turns down to the bars, the face is a patch of its own, the grass's
  // dark value with the earth showing where it is steepest, so the brow and the foot can be told from it
  // (the swath of the brow rolls down the face in one piece and the earth shows only where the face is steepest;
  // the bar's gravel stops at the face's foot, so the bank ends on a shelf and is not bitten into from below)
  vec4 nGrav = hN(xz, 0.045);
  float bank = 0.0;
  float bankReach = 0.0;
  float bankFace = 0.0;
  {
    float tanS = length(N.xz) / max(N.y, 0.2);
    float reach = xz.y > RIVER_Z0 && xz.y < RIVER_Z1 ? 1.0 - smoothstep(5.0, 8.0, y - (WATER_LEVEL)) : 0.0;
    float face = HQ(0.36, tanS + (hDab.g - 0.5) * 0.14) * reach * (1.0 - dirtW);
    col = mix(col, mix(col * vec3(0.86, 0.9, 0.88), hex(128., 104., 78.), HQ(1.5, tanS + (hDab.r - 0.5) * 0.16)), face);
    bankFace = face;
    // (a bar's own flank is under 0.8 m: it keeps its gravel)
    // (the gravel's top edge on the face wanders in long waves, so the swath's ends come down to it at different
    // heights and its hem is not level)
    bank = face * HQ(1.15, y - (WATER_LEVEL) + (hDab.g - 0.5) * 0.24 - (nGrav.r - 0.5) * 1.7);
    bankReach = reach * HQ(1.15, y - (WATER_LEVEL));
  }
  // river stones: patches in two values, a few damp drifts; a patch ends dab by dab, never along a ruled curve
  // (and above a bar's height the shelf's own top edge wanders in long waves, so the turf comes down to the
  // gravel at different heights and its hem is not level)
  float hemK = (xz.y > RIVER_Z0 && xz.y < RIVER_Z1 ? 1.0 : 0.0) * smoothstep(0.6, 1.4, y - (WATER_LEVEL));
  float gravW = HQ(0.45 + hemK * (nGrav.r - 0.5) * 0.6, m1.g + e * 0.35) * (1.0 - bank);
  vec3 grav = mix(hex(176., 172., 166.), hex(214., 208., 196.), HQ(0.5, nGrav.g + (rnd - 0.5) * 0.3));
  grav = mix(grav, hex(128., 126., 132.), HQ(0.7, hN(xz, 0.21).g + (hDab.g - 0.5) * 0.22) * 0.55);
  // near the lens they are stones (HAND.md: stones to 8 m, then patches): pebbles in their grit, a few cobbles
  // among them that go on being stones a little farther, and here and there one the size of a saddle
  {
    vec2 sun2 = normalize(uSunDir.xz + vec2(1e-4));
    vec2 ls = vec2(0.0);
    // (under the river the bar is one value: a stone is drawn where it is dry or wet, not where it is sunk)
    float dryW = gravW * (xz.y > RIVER_Z0 && xz.y < RIVER_Z1 ? HQ(0.0, y - (WATER_LEVEL) + 0.03) : 1.0);
    hStones(xz, 1.25, vec2(0.0), 0.0, 0.09, dryW, sun2, grav, ls);
    hStones(xz, 3.4, vec2(0.37, 0.61), 0.84, 0.0, dryW, sun2, grav, ls);
    hStones(xz, 8.6, vec2(0.71, 0.23), 0.94, 0.0, dryW, sun2, grav, ls);
    grav *= 1.0 + ls.x * 0.08 - ls.y * 0.28;
  }
  col = mix(col, grav, gravW);
  // rock: beds, each one tone
  // (the cut bank is earth where it is steep, never rock: the bank block above)
  float rockW = max(HQ(0.5, m1.b + e * 0.4) * (1.0 - bankFace), HQ(0.0, 0.52 - N.y + e * 0.14) * (1.0 - bankReach));
  float bed = floor(y * 0.8 + nBlotch * 2.6);
  // (far off, where the beds are not drawn, a face takes its tone from the way it turns: a spur's face is two
  // slopes either side of its fold, a tone apart)
  float tone = mix(mix(0.17, 0.5, HQ(0.0, N.x + (nBlotch - 0.5) * 0.3)), fract(sin(bed * 12.9898) * 43758.5453), step(hW, 0.6));
  // (a bed differs from the bed beside it by less than the rock differs from the grass)
  vec3 rock = mix(hex(92., 92., 112.), hex(152., 148., 148.), 0.22 + floor(tone * 2.999) * 0.28);
  col = mix(col, rock, rockW);
  float snowW = HQ(0.47, m1.a + e * 0.3) * HQ(0.52, N.y);
  col = mix(col, hex(244., 247., 255.), snowW);
  float bare = max(dirtW, max(gravW, rockW)) * (1.0 - snowW);
  {
    // laid in strokes: each dab is the mass's dark, its middle or its light, and never far from it. Bare ground
    // carries more of it than grass, which has its blades; snow carries none
    float tone = step(0.7, hDab.r) - step(hDab.r, 0.26);
    col *= 1.0 + tone * mix(0.055, 0.085, bare) * (1.0 - 0.5 * dirtW) * (1.0 - snowW);
    // trodden earth is laid in a few broad sweeps, four strokes wide, that its small dabs sit inside: a road is
    // one plane, not a pavement of patches
    vec4 sweepD = hDabAt(xz + vec2(13.1, 7.7), H_COMB, hDabW * 4.0);
    col *= 1.0 + (step(0.62, sweepD.r) - step(sweepD.r, 0.3)) * 0.06 * dirtW * (1.0 - snowW);
    // a second, rounder dab laid over the first, so no dab's whole outline is ever seen; on the river's stones it
    // is the stones themselves, a few of them dark and damp
    float peb = hDab.a;
    col *= 1.0 + (step(0.6, peb) - step(peb, 0.24)) * mix(0.03, 0.05, bare) * (1.0 - snowW);
    col *= 1.0 - step(peb, 0.1) * 0.12 * gravW * (1.0 - snowW);
  }
  col *= 1.0 - uWeather.x * 0.3 * bare;
  {
    // the waterline: the bar is wet a stroke's width up from the river, and under it (HAND.md: "a crisp waterline
    // with a wet band one stroke wide"). The band's width is on the ground, so its height goes by the bank's slope
    float rise = y - (${WATER_Y.toFixed(2)});
    float slope = length(N.xz) / max(N.y, 0.2);
    float bandH = clamp(hDabW * 0.9 * slope, 0.015, 0.2) * (0.55 + 0.9 * hDab.g);
    float wet = (1.0 - HQ(0.0, rise - bandH)) * step(${RIVER_Z[0].toFixed(1)}, xz.y) * step(xz.y, ${RIVER_Z[1].toFixed(1)});
    col *= mix(vec3(1.0), vec3(0.6, 0.65, 0.72), wet * mix(0.45, 1.0, bare));
  }
  wrap = mix(0.55, 0.12, max(rockW, max(dirtW * 0.7, gravW * 0.6)));
  wrap = mix(wrap, 0.35, snowW);
  ao = 1.0 - q2.b * 0.75;
  return col;
}
`;

export function handTerrainFrag(common: string, shadow: string, light: string, ground: string): string {
  return /* glsl */ `
#define HAND_LAND 1
${common}
${shadow}
${light}
${ground}
${GROUND}
varying vec3 vWorld;
varying vec3 vNormal;
varying float vJit;
uniform vec4 uHoleA;
uniform vec4 uHoleB;
void main() {
  if (abs(vWorld.x - uHoleA.x) < uHoleA.z && abs(vWorld.z - uHoleA.y) < uHoleA.w) discard;
  if (length(vWorld.xz - uHoleB.xy) < uHoleB.z) discard;
  vec3 N = normalize(vNormal);
  // one brush: nothing finer than the distance over 150
  hDist = length(vWorld - uCamPos);
  hW = hDist / 150.0;
  hHaze = vWorld;
  vec3 c = vWorld;
  // a stroke is a fortieth of its distance on the screen, so it is wider on ground that runs edge-on to the eye
  hDabW = hDist / 40.0 / sqrt(max(abs(dot(N, (uCamPos - vWorld) / max(hDist, 0.01))), 0.06));
  hDab = hDabAt(vWorld.xz, H_COMB, hDabW);
  hJit = vJit * 0.4 + (hDab.g - 0.5) * 0.9;
  float rnd = hDab.r;
  float wrap; float ao; float grassK;
  vec3 col = handGround(c.xz, c.y, N, hDist, rnd, wrap, ao, grassK);
  // a gust is a band of the lit value crossing the swath; the far ground runs the same band
  float far = smoothstep(uGrassRange * 0.6, uGrassRange, hDist);
  col *= 1.0 + HQ(0.5 + hJit * 0.3, windGust(vWorld.xz)) * 0.3 * far * grassK;
  Paint s;
  s.albedo = col;
  s.N = N;
  // past the shadow map's reach the standing trees' shadows come from the flora's mask (flora.ts): the far tier
  float shFar = smoothstep(uShadowParams.y, uShadowParams.z, length(c.xz - uCamPos.xz));
  float shSun = sunShadow(c, dot(N, uSunDir));
  // (read only past the map's reach, and at the mip whose texel is the mark's size: a far pixel's neighbours lie
  // metres apart on the mask, and read at its full size every one of them was a miss in the GPU's texture cache.
  // That one read was the dearest thing rounds 5 to 7 added: 0.6 ms of the phone's GPU frame at A1. Below the
  // high tier the ground does not read it at all, uFarShade 0: there the grass alone carries the far shade)
  if (shFar * uFarShade > 0.0) shSun -= shFar * textureLod(uTreeShadeTex, worldUv(c.xz), max(log2(hW * uWorld.y * 1024.0) + 0.5, 0.0)).r;
  s.shadow = hCast(shSun) * hSoft(cloudShadow(vWorld));
  s.ao = ao;
  s.wrap = wrap;
  s.sheen = 0.0;
  s.gloss = 0.0;
  gl_FragColor = vec4(applyHaze(paintLight(s, vWorld), hHaze), 1.0);
}`;
}

/** The far country: a slope one colour a plane, firs a dark belt, the snow in two values, no texture. */
export function handBackFrag(common: string, light: string): string {
  return /* glsl */ `
#define HAND_LAND 1
${common}
${light}
varying vec3 vWorld;
varying vec3 vNormal;
varying float vForest;
varying float vGully;
void main() {
  vec3 N = normalize(vNormal);
  hDist = length(vWorld - uCamPos);
  hW = hDist / 150.0;
  hHaze = vWorld;
  vec3 c = vWorld;
  float rnd = 0.5;
  vec2 xz = c.xz;
  float y = c.y;
  float j = rnd - 0.5;
  float nBig = hN(xz, 0.0009).r;
  float nMid = hN(xz, 0.0047).g;
  // (a range is folded: the ground in a gully takes its dark value and a spur its light one, whatever the hour,
  // so the folds that run down from a saddle can be told apart when the sun is on both their sides)
  float fold = (vGully - 0.42) * 0.9;
  vec3 grass = mix(hex(74., 138., 46.), hex(128., 176., 58.), mix(0.25, 0.75, HQ(0.5, nBig * 0.4 + nMid * 0.3 + 0.15 - fold + j * 0.1)));
  grass = mix(grass, hex(150., 164., 84.), HQ(280., y + (nMid - 0.5) * 80.));
  float ripe = hNu(xz * 0.0013 + 0.37, 0.0013).b;
  grass = mix(grass, hex(186., 182., 100.), HQ(0.62, ripe + (nBig - 0.5) * 0.3 + j * 0.1) * 0.42 * (1.0 - step(205., y)));
  // a fir stand is a band with a toothed top, never a count of trees
  float rag = hNu(xz * 0.0127 + 0.2, 0.0127).r;
  float forest = HQ(0.36, vForest + (rag - 0.5) * 0.4 + j * 0.2);
  vec3 col = mix(grass, hex(30., 64., 50.), forest);
  float rockW = max(HQ(0.0, 0.59 - N.y + (nMid - 0.5) * 0.16), HQ(0.0, y - 330. - (nBig - 0.5) * 120.));
  float tone = HQ(0.5, hN(xz + y * 1.3, 0.003).r * 0.5 + 0.25 - fold);
  col = mix(col, mix(hex(104., 98., 128.), hex(162., 150., 150.), 0.25 + tone * 0.5), rockW);
  // the snow lies lower in a gully than on the spur beside it: tongues of it run down the range's flanks
  float snowLine = 372. + (nBig - 0.5) * 110. - vGully * 170.;
  float snowW = HQ(0.0, y - snowLine + j * 30.) * HQ(0.4 - vGully * 0.14, N.y);
  snowW = max(snowW, HQ(0.0, y - snowLine - 110.) * HQ(0.18, N.y));
  // (and it is folded like the ground under it: the snow in a gully's bed is its shade value, so a summit's face
  // is shoulders with a recess between them and not one blank plane)
  col = mix(col, mix(hex(186., 200., 232.), hex(246., 249., 255.), HQ(0.5, 1.02 - vGully + (nMid - 0.5) * 0.14)), snowW);
  Paint s;
  s.albedo = col;
  s.N = N;
  s.shadow = hSoft(cloudShadow(vWorld));
  s.ao = 1.0 - forest * 0.3;
  s.wrap = mix(mix(0.5, 0.1, rockW), 0.3, snowW);
  s.sheen = 0.0;
  s.gloss = 0.0;
  gl_FragColor = vec4(applyHaze(paintLight(s, vWorld), hHaze), 1.0);
}`;
}

// ---------------------------------------------------------------- water (water.ts)

/**
 * The river, the lake, the tarn and the stream under the hand, in the water's fragment after the fall's own part
 * (HAND.md, "Water"): three flat values (jade in the channel, the bar's own colour seen through the shallows, the
 * low sky where the water is seen at a grazing angle), a crisp waterline, and glints as accents: few, toward the
 * sun, riding the flow, bunched where the bed breaks the surface. No field of white strokes. The edge between two
 * values is moved by the dab it falls on, and the dabs lie along the flow and travel with it.
 * It reads: xz, depth, flow, t, V, dist (src/world/water.ts).
 */
export const HAND_WATER = on(/* glsl */ `
  {
    hDist = dist;
    hW = dist / 150.0;
    float still = uMode > 0.5 ? 0.0 : 1.0;
    // a stroke on the water: a fortieth of its distance on the screen, so longer where the water runs edge-on
    float wS = dist / 40.0 / sqrt(max(V.y, 0.06));
    // two layers of dabs ride the flow at their own paces, so the water is never one sheet sliding. The place each
    // is read at is bent by a slow noise that rides the flow too, so a stroke's sides curve and no two are one shape
    // (a stream's strokes are laid in its own run, metres along it and across it: its way turns, and the world's
    // coordinates turned with it would shear every stroke; the river's are laid in the world)
    bool run = uMode > 0.5;
    vec2 wp = run ? vec2(vAlong, vAcross) : xz;
    vec2 wd = run ? vec2(1.0, 0.0) : flow;
    vec2 drift = wd * t;
    vec2 bendW = (texture2D(uNoiseTex, (wp - drift * 0.3) * 0.043).rg - 0.5) * 2.6 + (texture2D(uNoiseTex, (wp - drift * 0.6) * 0.19 + 0.31).gb - 0.5) * 0.7;
    vec4 da = hDabAt(wp - drift * 0.5 + bendW, wd, wS);
    vec4 db = hDabAt(wp - drift * 0.85 + bendW * 0.8 + vec2(31.7, 17.3), wd, wS * 0.6);
    float sh = cloudShadow(vWorld);
    vec3 lightCol = uAmbSky * 0.85 + uSunColor * 0.5 * sh * saturate(uSunDir.y * 2.0 + 0.2);
    // the channel: jade, each dab its dark, its middle or its light
    float tone = step(0.7, da.r) - step(da.r, 0.26);
    // (and the bed's depth: where the channel is deep the water is its deep colour, a darker thread down the reach)
    float deepK = still > 0.5 ? HQ(0.62, depth + (da.g - 0.5) * 0.22) : 0.0;
    vec3 col = mix(uShallow, uDeep, mix(0.66, 1.0, deepK)) * (1.0 - deepK * 0.14) * (1.0 + tone * 0.06) * lightCol;
    float alpha = 0.94;
    // the shallows: the bar's own colour, seen through. Where they end wanders with the bed and a little with the dab
    float wander = texture2D(uNoiseTex, xz * 0.11 + 0.7).b - 0.5;
    // (the bed's depth is read a little wide for it, so the shallows' edge rounds the bed's facets and is not
    // their corners; the shallows are one reach along a bar's flank and round its point)
    float depthS = depth;
    if (still > 0.5) depthS = vWorld.y - 0.25 * (terrainHeight(xz + vec2(1.2, 0.0)) + terrainHeight(xz - vec2(1.2, 0.0)) + terrainHeight(xz + vec2(0.0, 1.2)) + terrainHeight(xz - vec2(0.0, 1.2)));
    float chan = still > 0.5 ? HQ(0.13, depthS - wander * 0.06 - (da.g - 0.5) * 0.04) : 1.0;
    col = mix(uShallow * lightCol, col, chan);
    // (the shallows are a value of their own, not a glass over the bar: its stones do not show through them)
    alpha = mix(0.88, alpha, chan);
    // the low sky, where the water is seen at a grazing angle; nearer, a few strokes of it ride the flow. A stroke
    // of sky is set in from its dab's sides, so it is a lens of light on the jade and never a tile
    float fres = pow(1.0 - saturate(V.y), 4.0);
    float inset = 1.0 - smoothstep(0.0, 0.5, db.b);
    float sky = HQ(0.56, fres + (db.g - 0.5) * 0.5 + step(0.9, db.r) * 0.1 * saturate(uSpeed) - inset * 0.3 * (1.0 - fres));
    vec3 skyCol = mix(uFogColor, uAmbSky * 1.6, saturate(V.y * 1.4));
    col = mix(col, mix(col, skyCol, 0.72), sky);
    alpha = mix(alpha, 0.94, sky * 0.85);
    // a stream: fast water carries strokes of white. Where its bed drops it is a fall: a pale sheet from the lip
    // down, white strands on it that run the way it falls, and an apron of white water spread at its foot
    if (uMode > 0.5) {
      vec3 white = vec3(0.96, 0.98, 1.0) * (uAmbSky * 0.9 + uSunColor * 0.6 * sh);
      float rope = HQ(0.66, da.g * 0.7 + db.r * 0.3 - (1.0 - smoothstep(0.0, 0.5, da.b)) * 0.2) * saturate(uSpeed - 0.4);
      col = mix(col, white, rope);
      float bedHere = terrainHeight(xz);
      float drop = smoothstep(0.13, 0.3, (terrainHeight(xz - flow * 1.6) - terrainHeight(xz + flow * 1.6)) / 3.2);
      // (a fall faces the lens: its strands are sized by its distance alone, not stretched as flat water's are)
      vec4 dsA = hDabAt(vec2(vAlong - uTime * 4.0, vAcross * 3.4), vec2(1.0, 0.0), max(dist / 70.0, 0.1));
      float strand = HQ(0.5, dsA.g + (dsA.r - 0.5) * 0.3);
      col = mix(col, mix(hex(128., 184., 222.) * lightCol, white, strand), drop);
      float apron = smoothstep(0.14, 0.34, (terrainHeight(xz - flow * 3.2) - bedHere) / 3.2) * (1.0 - drop);
      vec4 dap = hDabAt(wp - drift * 0.5, wd, max(dist / 110.0, 0.08));
      col = mix(col, white, HQ(0.78 - apron * 0.55, dap.g * 0.6 + dap.r * 0.4) * step(0.02, apron));
      alpha = mix(alpha, 0.97, max(drop, apron));
    }
    // glints are accents: few, toward the sun, riding the flow, and in bunches where the bed breaks the surface.
    // Never an even scatter
    {
      vec4 dg = hDabAt(wp - drift * 0.7 + bendW * 0.5 + vec2(7.3, 51.9), wd, dist / 115.0);
      float sunSide = smoothstep(0.0, 0.85, dot(-normalize(V.xz + vec2(1e-4)), normalize(uSunDir.xz + vec2(1e-4))));
      float riffle = still * (1.0 - smoothstep(0.05, 0.2, depth));
      // (the middle of a run is one surface: its broken strokes are at the bars' edges, where the bed lifts it)
      float few = 0.2 * riffle * (0.25 + 0.75 * sunSide);
      float wink = step(0.3, fract(floor(dg.a * 255.0 + 0.5) * 0.618 + uTime * 0.8));
      float gl = step(1.0 - few, dg.a) * wink * step(0.4, sh) * step(0.05, uSunDir.y);
      col = mix(col, vec3(1.0, 0.97, 0.88) * (uAmbSky * 0.9 + uSunColor * 0.95), gl);
      alpha = max(alpha, gl);
    }
    // a crisp waterline: one pale line where the water meets the bar
    if (still > 0.5) {
      float fw = max(fwidth(depth), 1e-4);
      float line = 1.0 - smoothstep(fw * 0.9, fw * 1.9, depth);
      col = mix(col, vec3(0.9, 0.95, 1.0) * (uAmbSky * 0.9 + uSunColor * 0.5 * sh), line * 0.8);
      alpha = max(alpha, line * 0.8);
    }
    col += vec3(0.75, 0.82, 1.0) * uWeather.y * 0.8;
    gl_FragColor = vec4(applyHaze(col, vWorld), alpha);
    return;
  }
`);

// ---------------------------------------------------------------- trees and rocks (materials.ts)

export const HAND_PAINT_VERT_PARS = on(/* glsl */ `
#ifdef HAND_LAND
      varying float vHJit;
      varying vec3 vHOrigin;
      varying float vHSize;
#endif
`);

export const HAND_PAINT_VERT = on(/* glsl */ `
#ifdef HAND_LAND
        vHJit = hash12(position.xz * 91.7 + position.y * 37.3 + origin.xz * 0.37) - 0.5;
        vHOrigin = origin;
        vHSize = length(m[1].xyz);
#endif
`);

export const HAND_PAINT_FRAG_PARS = HAND_PAINT_VERT_PARS;

/** Before paintLight in the paint fragment: `sh` is the cast and cloud shadow, `s` the Paint. */
export const HAND_PAINT_FRAG = on(/* glsl */ `
#ifdef HAND_LAND
        {
          hDist = length(vWorld - uCamPos);
          hJit = vHJit;
          // haze in steps: a tree is one cut shape in the air, read at its own middle
          hHaze = vec3(vHOrigin.x, vHOrigin.y + vHSize * 0.5, vHOrigin.z);
          float hc = cloudShadow(vWorld);
          s.shadow = hCast(sh / max(hc, 0.02)) * hc;
#ifdef HAND_BELT
          // past 300 m firs are one belt, the land's darkest value
          hLitK = step(length(vHOrigin - uCamPos), 300.0);
#endif
        }
#endif
#ifdef SKINNED
        // a body under three strokes across (50 px on the phone) is one cut shape with no interior
        if (length(vWorld - uCamPos) > 23.0) {
          s.N = uSunDir;
          s.shadow = cloudShadow(vWorld);
          s.sheen = 0.0;
          s.gloss = 0.0;
        }
#endif
`);

/** In the beasts' fragment before paintLight: a far body is its coat in one value and its tack as the accent. */
export const HAND_QUAD_FRAG = HAND
  ? /* glsl */ `
  // a body under three strokes across (three fortieths of its distance; 50 px on the phone) is one cut shape with
  // one accent and no interior. A horse is about two hip heights long.
  if (length(vWorld - uCamPos) > uBodyY * 26.6) {
    s.albedo = mix(vCoat.rgb, tack, isTack) * vData.x;
    N = uSunDir;
    s.N = N;
    s.shadow = cloudShadow(vWorld);
    s.ao = 1.0;
    s.sheen = 0.0;
    s.gloss = 0.0;
  }
`
  : '';

// ---------------------------------------------------------------- grass (grass.ts)

/** Before the grass vertex shader's main. */
export const HAND_GRASS_PARS = on('uniform sampler2D uTreeShadeTex;\n' + PRESS_GLSL);

/**
 * In the grass vertex shader once the wind's lean is worked out and before the feet part it: a clump takes the wind
 * as one, and grass that was trodden lies the way the thing that trod it went.
 */
export const HAND_GRASS_SHAPE = on(/* glsl */ `
  {
    // the clump's own lean (r2 is the clump's number), each blade splayed a little from it, and the wind over both:
    // a gust lays the whole clump over, so the front is a wave you can watch cross the grass
    vec2 cl = vec2(cos(r2 * 43.0), sin(r2 * 43.0));
    // the wind is the lean: a clump's own lean and each blade's splay are small beside it, so a swath is combed one
    // way and its blades fan a little about that way
    // (rnd is the way from the clump's heart to this blade's root, and outK how far out it stands: grass.ts)
    float outK = fract(r1 * 9.7);
    // (tall grass is fine and combed: its blades splay less than a short clump's, and all go the wind's way)
    // (and no blade splays against the wind: a fan opens across it and down it, so its leaves bow one way from
    // their root and none rakes back across the fan behind)
    vec2 wdir = normalize(uWind.xy + vec2(1e-4));
    vec2 splay = rnd * (0.1 + outK * 0.36) * mix(1.0, 0.62, tall);
    splay -= wdir * min(0.0, dot(splay, wdir)) * 0.85;
    bend = uWind.xy * min((0.8 + gust * 1.3) * level + flutter * 0.06 * level, 1.05) + cl * mix(0.15, 0.07, tall) + splay;
    // its blades are not one height: the outer ones are long and lie over, the heart stands shorter
    // (in tall grass the outer blades are the low ones: they arc out under the heart's, so a bunch opens)
    hgt *= mix(0.68 + outK * 0.64, 1.16 - outK * 0.46, tall);
    // at a verge the grass is low: it comes up to its height over the first of its cover, so a road's edge is fans
    // lying on the earth, not a hedge of points
    hgt *= mix(0.3, 1.0, smoothstep(0.3, 0.94, coverP));
    // and a meadow stands in drifts: a slow noise scoops hollows in it, where whole clumps are low and what lies
    // behind them shows over their tips
    hgt *= mix(0.24, 1.0, smoothstep(0.38, 0.52, texture2D(uNoiseTex, xz * 0.047 + 0.19).g));
    // drawn wider than life, and wider with distance: far off a clump is one mark. Near the lens a blade is a leaf's
    // width, and a tall blade is no wider than a short one
    wid *= (1.0 + dist * 0.022) * mix(1.0, 0.62, tall) * mix(0.6, 1.0, smoothstep(0.6, 3.5, dist));
    // beside the drove way's trodden middle the fans stand low, and come up to their height a pace off it
    hgt *= droveLow;
    vec3 pr = pressAt(xz);
    hgt *= 1.0 - pr.z * 0.5;
    bend = mix(bend, pr.xy * 1.5 + cl * 0.45, pr.z);
  }
`);

/**
 * A blade under the hand, in place of the plain look's wedge: narrow at the root, widest a third of the way up,
 * drawn out to a point, and bent over the way it leans in an arc, so a clump is a fan and not a row of spikes.
 */
export const HAND_GRASS_BLADE = /* glsl */ `
    // (narrow at the foot too: a blade rooted up the slope from another does not show a square end against it)
    float taper = (0.03 + 0.97 * smoothstep(0.0, 0.3, t)) * (1.0 - pow(smoothstep(0.4, 1.0, t), 1.5));
    p.xz += right * side * wid * taper;
    // (a leaf leaves its root steeply and bows over at its top, and a fan's outer leaves bow lower than its heart's:
    // outB is how far out of the fan the blade stands, grass.ts)
    float outB = fract(r1 * 9.7);
    p.xz += bend * hgt * pow(t, mix(1.7, 2.3, outB)) * (1.0 + 0.28 * outB);
    p.y += hgt * (t - 0.5 * min(blen * blen, 1.5) * t * t - 0.2 * outB * t * t * t);`;

/**
 * In the grass vertex shader once a blade or a flower is known to show or not, before that is used: where the grass
 * stands tall, most of the flowers' places are stalks gone to seed, and those show whatever the flower map says.
 */
export const HAND_GRASS_SHOW = on(/* glsl */ `
  float seedK = 0.0;
  // (one place in three of the flowers', so a few stalks stand over the fans)
  if (kind > 0.5 && m2.r > 0.55 && fract(r1 * 31.7) < 0.35) {
    seedK = 1.0;
    show = step(r1 * 0.3 + 0.36, coverP) * step(abs(xz.x), 306.0) * step(abs(xz.y), 306.0);
  }
  // the grass comes out over a verge's lip: low blades (HAND_GRASS_SHAPE) stand where the cover is thinner than
  // the plain look's blades ask, so the edge of a road is fans lying over the earth
  if (kind < 0.5) show = step(r1 * 0.3 + 0.19, coverP) * step(abs(xz.x), 306.0) * step(abs(xz.y), 306.0);
  // the drove way to the ford is trodden bare down its middle, along a line that wanders (the ground paints the
  // earth there: handGround). Nothing stands on it, and the fans beside it stand low
  float droveLow = 1.0;
  if (xz.y > ${FORD.south.toFixed(1)} && xz.y < 216.0 && abs(xz.x - (${(FORD.x - 0.45).toFixed(2)})) < 3.2) {
    float droveK = smoothstep(216.0, 208.0, xz.y);
    float droveD = abs(xz.x - (${(FORD.x - 0.45).toFixed(2)}) + (textureLod(uNoiseTex, xz * 0.031 + 0.4, 2.0).r - 0.5) * 2.2) - mix(0.12, 0.62, smoothstep(0.34, 0.66, textureLod(uNoiseTex, vec2(xz.y * 0.023, 0.37), 3.0).g)) * smoothstep(216.0, 208.0, xz.y);
    show *= step(0.0, droveD + (r1 - 0.5) * 0.24);
    droveLow = mix(1.0, mix(0.45, 1.0, smoothstep(0.0, 0.8, droveD)), droveK);
  }
`);

/** After the blade's colours are set in the grass vertex shader: colour by the clump and the swath, never the blade. */
export const HAND_GRASS_VERT = on(/* glsl */ `
  {
    // past the shadow map's reach a blade is in a standing tree's shade or out of it, whole (flora.ts's far tier)
    float shFar = smoothstep(uShadowParams.y, uShadowParams.z, length(root.xz - uCamPos.xz));
    if (shFar > 0.0) vInfo.z *= 1.0 - shFar * step(0.4, textureLod(uTreeShadeTex, worldUv(root.xz), 1.0).r);
  }
  {
    float hb = textureLod(uNoiseTex, xz * 0.013, 1.5).r;
    vec4 q2 = vec4(step(0.5, m2.r), m2.g, 0.6 * step(0.3, m2.b), step(0.5, m2.a));
    vec4 q3 = vec4(step(0.5, m3.r), step(0.55, m3.g), step(0.5, m3.b), m3.a);
    vec3 hbase = grassColor(xz, q2, q3, mix(0.22, 0.78, step(0.5, hb)));
    // a clump shares its colour (r2 is the clump's own number)
    hbase *= 0.8 + r2 * 0.36;
    if (kind < 0.5) {
      vCol = hbase;
      vTip = mix(hbase * vec3(1.62, 1.5, 1.1) + vec3(0.03, 0.035, 0.0), hex(226., 208., 120.), q2.r * 0.3);
      // three values a swath, laid blade by blade: every blade's foot is in the hollow; then one blade in three is
      // the light of the crest for most of its length, one in five stays in the hollow's shade, and the rest are the
      // grass's own colour with a light tip. So the light is strokes among the green, not a band across every blade
      float pick = fract(r1 * 13.7 + r2 * 3.1);
      // (z carries the place across the blade, under a half so it is still a blade to the fragment)
      vFl = vec3(0.1 + fract(r2 * 7.3) * 0.14, pick > 0.66 ? 0.3 + fract(r1 * 5.3) * 0.2 : (pick < 0.2 ? 2.0 : 0.8 + fract(r1 * 5.3) * 0.15), side * 0.45);
      if (pick < 0.2) vCol *= vec3(0.74, 0.82, 0.84);
    }
    // the sun on the blade is lit or it is not
    lit = step(0.52 + (r2 - 0.5) * 0.08, ndl);
    vInfo.y = lit;
    vInfo.w = step(0.5 + (r2 - 0.5) * 0.3, gust);
    if (seedK > 0.5) {
      // a stalk gone to seed: it stands a little over the blades and bows the way they lean; the flower's four
      // corners are its foot and its tip, and the fragment cuts the stalk and the head out of that strip
      float sH = mix(0.42, 1.2, m2.r) * (1.02 + r2 * 0.3) * vis;
      sH *= max(smoothstep(0.45, 1.5, length(xz - uCamPos.xz)), smoothstep(sH + 0.25, sH + 0.9, uCamPos.y - gy));
      // (the strip is three and a bit heads wide: the fragment bows the stalk across it, out of the fan it is in)
      vec3 tipP = root + vec3(bend.x, 0.0, bend.y) * sH * 0.5 + vec3(0.0, sH * (1.0 - 0.2 * min(blen * blen, 1.0)), 0.0);
      float hw = (0.027 + r2 * 0.018) * 5.4 * (1.0 + dist * 0.035) * step(0.001, vis);
      p = mix(root, tipP, aVert.y) + vec3(right.x, 0.0, right.y) * side * hw;
      vWorld = p;
      vFl = vec3(side, aVert.y, 3.0 + r1);
      vCol = hbase * vec3(1.2, 1.12, 0.8);
      vTip = mix(hex(222., 196., 124.), hex(190., 152., 92.), step(0.5, fract(r1 * 3.7)));
    }
  }
`);

/**
 * In the grass fragment before the flower is cut out: a stalk gone to seed, one notched shape on a thin stalk
 * (vFl.z of 3 or more marks it; x is across the strip, y up it).
 */
export const HAND_GRASS_SEED_FRAG = on(/* glsl */ `
  if (vFl.z > 2.5) {
    // (x across the strip with the head's side positive, y up it)
    float way = fract(vFl.z * 7.0) < 0.5 ? -1.0 : 1.0;
    float x = vFl.x * way;
    float y = vFl.y;
    // the stalk bows: it leaves its foot at one side of the strip and leans over more and more as it climbs
    float nod = smoothstep(0.35, 1.0, y);
    float sc = -0.75 + 0.2 * y + 0.6 * nod * nod;
    bool stalk = y < 0.945 && abs(x - sc) * 5.4 < 0.13;
    // the head hangs from the bowed tip, out and down: round where it leaves the stalk, its outer side stepped (the
    // spikelets), drawn in to its end
    float u = (0.945 - y) / 0.15;
    float dx = x - (0.01 + 0.44 * pow(saturate(u), 0.7));
    float outer = 0.2 * (1.0 - 0.27 * floor(saturate(u) * 2.999)) * (1.0 - smoothstep(0.86, 1.0, u)) * smoothstep(-0.02, 0.1, u) + 0.02;
    bool head = u > 0.0 && u < 1.0 && dx < outer && dx > -(0.04 + 0.05 * (1.0 - u));
    if (!stalk && !head) discard;
    alb = head ? vTip * (0.86 + 0.14 * step(0.05, dx)) : vCol;
  }
`);

/** The grass fragment's colour: three flat values up the blade. */
export const HAND_GRASS_FRAG = on(/* glsl */ `
  {
    // hollow at the root, grass on the blade, light on the crest; a gust is a band of the light value
    // (each value ends in a point down the blade's middle, as a stroke does, never square across the blade)
    float mid = abs(vFl.z) < 0.5 ? 1.0 - abs(vFl.z) / 0.45 : 0.0;
    float crest = vFl.y - 0.34 * vInfo.w - 0.2 * mid;
    // (the blade's own colour runs down its middle to the root, so a fan is seen to stand on its root)
    vec3 halb = t < vFl.x * (1.0 - 0.94 * mid) ? vCol * vec3(0.4, 0.54, 0.58) : (t < crest ? vCol : vTip);
    if (vFl.z > 0.5) halb = alb;
    float hsh = step(0.5, sh) * vInfo.z;
    vec3 hamb = mix(uAmbGround, uAmbSky, 0.85);
    hamb = mix(hamb, vec3(luma(hamb)), 0.5);
    col = halb * (hamb + uSunColor * vInfo.y * hsh);
    col += halb * fireLight(vWorld, vec3(0.0, 1.0, 0.0), 1.0) * 0.5;
    col += halb * vec3(0.75, 0.82, 1.0) * uWeather.y * 2.0;
  }
`);

export interface HandLod {
  tile: number;
  density: number;
  segs: number;
  width: number;
  fadeIn: [number, number];
  fadeOut: [number, number];
  flowers: number;
  /** blades to a clump, least and most; a clump shares a root, a height, a lean and a colour */
  clump: [number, number];
  /** half the clump's width at the root, metres (the ring's own rule without it) */
  spread?: number;
  /** tiles each side of the lens (3 without it) */
  span?: number;
}

/**
 * The grass rings, and how far the ground counts as under blades: blades inside 5 m, drawn wider than life; then one
 * card a clump to 60 m; beyond, the ground's own swaths. Null on the plain look, which keeps its own rings.
 */
export function handGrass(): { lods: HandLod[]; range: number } | null {
  if (!HAND) return null;
  return {
    range: 60,
    lods: [
      { tile: 4, density: 90, segs: 4, width: 0.017, fadeIn: [-2, -1], fadeOut: [7, 11], flowers: 2.2, clump: [6, 10], spread: 0.09 },
      { tile: 10, span: 6, density: 14, segs: 2, width: 0.036, fadeIn: [6, 10.5], fadeOut: [44, 60], flowers: 0.5, clump: [4, 7], spread: 0.2 },
    ],
  };
}
