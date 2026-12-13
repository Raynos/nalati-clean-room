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
      const bu = (wob(u0, v0, 6, 21) - 0.5) * 0.05 + (wob(u0, v0, 19, 22) - 0.5) * 0.014;
      const bv = (wob(u0, v0, 9, 23) - 0.5) * 0.022 + (wob(u0, v0, 27, 24) - 0.5) * 0.008;
      const [ra, rb, edge] = cellAt(u0 + bu, v0 + bv, DAB_U, DAB_V, 3);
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
  amb = mix(amb, vec3(luma(amb)), 0.5 * step(0.3, s.wrap));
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
${PRESS_GLSL}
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
  col = mix(col, flCol, fl * 0.55 * far);
  grassK = q3.a;
  // trodden earth: a dark and a pale, and the worn middle of a track
  float dirtW = HQ(0.47, m1.r + e * 0.45);
  float worn = HQ(0.75, m1.r + e * 0.2);
  vec3 dirt = mix(hex(138., 106., 76.), hex(176., 146., 108.), HQ(0.5, hN(xz, 0.03).g + (rnd - 0.5) * 0.06));
  dirt = mix(dirt, hex(198., 172., 134.), worn * 0.6);
  col = mix(col, dirt, dirtW);
  // river stones: patches in two values, a few damp drifts
  float gravW = HQ(0.45, m1.g + e * 0.35);
  vec3 grav = mix(hex(176., 172., 166.), hex(214., 208., 196.), HQ(0.5, hN(xz, 0.045).g + (rnd - 0.5) * 0.06));
  grav = mix(grav, hex(128., 126., 132.), HQ(0.7, hN(xz, 0.21).g) * 0.55);
  col = mix(col, grav, gravW);
  // rock: beds, each one tone
  float rockW = max(HQ(0.5, m1.b + e * 0.4), HQ(0.0, 0.52 - N.y + e * 0.14));
  float bed = floor(y * 0.8 + nBlotch * 2.6);
  float tone = mix(0.5, fract(sin(bed * 12.9898) * 43758.5453), step(hW, 0.6));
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
    col *= 1.0 + tone * mix(0.055, 0.085, bare) * (1.0 - snowW);
    // a second, rounder dab laid over the first, so no dab's whole outline is ever seen; on the river's stones it
    // is the stones themselves, a few of them dark and damp
    float peb = hDab.a;
    col *= 1.0 + (step(0.6, peb) - step(peb, 0.24)) * mix(0.03, 0.05, bare) * (1.0 - snowW);
    col *= 1.0 - step(peb, 0.1) * 0.12 * gravW * (1.0 - snowW);
  }
  col *= 1.0 - uWeather.x * 0.3 * bare;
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
  s.shadow = hCast(sunShadow(c, dot(N, uSunDir))) * hSoft(cloudShadow(vWorld));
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
  vec3 grass = mix(hex(74., 138., 46.), hex(128., 176., 58.), mix(0.25, 0.75, HQ(0.5, nBig * 0.6 + nMid * 0.4 + j * 0.1)));
  grass = mix(grass, hex(150., 164., 84.), HQ(280., y + (nMid - 0.5) * 80.));
  float ripe = hNu(xz * 0.0013 + 0.37, 0.0013).b;
  grass = mix(grass, hex(186., 182., 100.), HQ(0.62, ripe + (nBig - 0.5) * 0.3 + j * 0.1) * 0.42 * (1.0 - step(205., y)));
  // a fir stand is a band with a toothed top, never a count of trees
  float rag = hNu(xz * 0.0127 + 0.2, 0.0127).r;
  float forest = HQ(0.36, vForest + (rag - 0.5) * 0.4 + j * 0.2);
  vec3 col = mix(grass, hex(30., 64., 50.), forest);
  float rockW = max(HQ(0.0, 0.59 - N.y + (nMid - 0.5) * 0.16), HQ(0.0, y - 330. - (nBig - 0.5) * 120.));
  float tone = HQ(0.5, hN(xz + y * 1.3, 0.003).r);
  col = mix(col, mix(hex(104., 98., 128.), hex(162., 150., 150.), 0.25 + tone * 0.5), rockW);
  float snowLine = 372. + (nBig - 0.5) * 110.;
  float snowW = HQ(0.0, y - snowLine + j * 30.) * HQ(0.4, N.y);
  snowW = max(snowW, HQ(0.0, y - snowLine - 110.) * HQ(0.18, N.y));
  col = mix(col, hex(246., 249., 255.), snowW);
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
export const HAND_GRASS_PARS = on(PRESS_GLSL);

/**
 * In the grass vertex shader once the wind's lean is worked out and before the feet part it: a clump takes the wind
 * as one, and grass that was trodden lies the way the thing that trod it went.
 */
export const HAND_GRASS_SHAPE = on(/* glsl */ `
  {
    // the clump's own lean (r2 is the clump's number), each blade splayed a little from it, and the wind over both:
    // a gust lays the whole clump over, so the front is a wave you can watch cross the grass
    vec2 cl = vec2(cos(r2 * 43.0), sin(r2 * 43.0));
    bend = uWind.xy * ((0.3 + gust * 1.1) * level + flutter * 0.06 * level) + cl * 0.2 + rnd * (0.2 + r1 * 0.22);
    // its blades are not one height
    hgt *= 0.72 + fract(r1 * 9.7) * 0.5;
    // drawn wider than life, and wider with distance: far off a clump is one mark
    wid *= 1.0 + dist * 0.022;
    vec3 pr = pressAt(xz);
    hgt *= 1.0 - pr.z * 0.5;
    bend = mix(bend, pr.xy * 1.5 + cl * 0.45, pr.z);
  }
`);

/** After the blade's colours are set in the grass vertex shader: colour by the clump and the swath, never the blade. */
export const HAND_GRASS_VERT = on(/* glsl */ `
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
      // where the hollow ends and where the crest begins, up the blade: the clump's own, so no line runs through a swath
      vFl = vec3(0.2 + fract(r2 * 7.3) * 0.22, 0.56 + fract(r2 * 3.7) * 0.26, 0.0);
    }
    // the sun on the blade is lit or it is not
    lit = step(0.52 + (r2 - 0.5) * 0.08, ndl);
    vInfo.y = lit;
    vInfo.w = step(0.5 + (r2 - 0.5) * 0.3, gust);
  }
`);

/** The grass fragment's colour: three flat values up the blade. */
export const HAND_GRASS_FRAG = on(/* glsl */ `
  {
    // hollow at the root, grass on the blade, light on the crest; a gust is a band of the light value
    float crest = vFl.y - 0.34 * vInfo.w;
    vec3 halb = t < vFl.x ? vCol * vec3(0.4, 0.54, 0.58) : (t < crest ? vCol : vTip);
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
      { tile: 4, density: 90, segs: 3, width: 0.017, fadeIn: [-2, -1], fadeOut: [7, 11], flowers: 2.2, clump: [6, 10], spread: 0.13 },
      { tile: 10, span: 6, density: 14, segs: 2, width: 0.036, fadeIn: [6, 10.5], fadeOut: [44, 60], flowers: 0.5, clump: [4, 7], spread: 0.2 },
    ],
  };
}
