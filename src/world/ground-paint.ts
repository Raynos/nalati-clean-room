// The ground's paint: what the terrain mesh shows at each place (meadow, trodden earth, the river's stones, rock,
// snow), the river's stone tile, and the ground's own vertex shader. Moved here from src/gfx/hand.ts for the zone
// remaster's ground pass (docs/REMASTER-ZONE.md, item 4); the light, the haze and the brush it reads stay there.

import * as THREE from 'three';
import { PRESS_GLSL, RIVER_Z } from '../gfx/hand.ts';
import { FORD, WATER_Y } from './layout.ts';

function stoneHash(x: number, y: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + seed * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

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
          const cx = xi + a + 0.2 + 0.6 * stoneHash(gx, gy, 101);
          const cy = yi + b + 0.2 + 0.6 * stoneHash(gx, gy, 151);
          // a stone is longer one way than the other, each its own way
          const ang = stoneHash(gx, gy, 131) * Math.PI;
          const ca = Math.cos(ang), sa = Math.sin(ang);
          const dx = px - cx, dy = py - cy;
          const dd = Math.hypot((dx * ca + dy * sa) * 0.82, (dy * ca - dx * sa) * 1.22);
          if (dd < f1) { f2 = f1; f1 = dd; id = stoneHash(gx, gy, 107); big = stoneHash(gx, gy, 113); }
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
