// The hand, in the engine: a slice of each of the two pages order 0.6 chose between, behind `?hand=p` and `?hand=q`
// (docs/look/hand/candidate-2.md is P, candidate-1.md is Q; docs/look/hand-slice/README.md says what each flag draws
// and what it leaves out). Without the flag every string here is empty and every shader is the text it was, so the
// game looks as it did (the graphics bible, 1.8b: new look terms in one module, spliced in, empty when off).
//
// P: one brush (nothing in the land finer than its distance over 150), three values (a lit shape, a shade shape, the
//    step between them jittered at each vertex), haze in steps (a tree takes the air at its foot), and a far body cut
//    to one shape.
// Q: a stroke everywhere: one flat colour, a hundredth of its distance wide and four times as long, lying the way the
//    thing goes (the wind on grass, the fall line on a slope, the bedding on rock, the hang of the twig on a crown),
//    with fewer values as it goes away.
//
// Nothing here is a screen pass: every mark is worked out from the fragment's own place in the world, so it rides
// with the thing it is on.

function read(): 'p' | 'q' | null {
  if (typeof location === 'undefined') return null;
  const h = new URLSearchParams(location.search).get('hand');
  return h === 'p' || h === 'q' ? h : null;
}

export const HAND: 'p' | 'q' | null = read();
const P = HAND === 'p';
const on = (s: string): string => (HAND ? s : '');

/** How the land's materials are told apart (materials.ts PaintOpts.hand). */
export type HandKind = 'leaf' | 'rock' | 'belt';

// ---------------------------------------------------------------- fragment helpers (first in GLSL_LIGHT)

const Q_STROKES = /* glsl */ `
#define HQ(thr, v) step(thr, v)
const float H_ASPECT = 4.0;
const vec2 H_WIND = vec2(0.8, 0.6);
// One stroke of a directed tiling fixed to the world. p: the fragment's place in the surface's own plane (metres);
// dir: the stroke's long axis; w: its width. Rows slide past each other like bricks laid by eye. Returns the stroke's
// centre in the same plane (xy) and its own random number (z).
vec3 hCell(vec2 p, vec2 dir, float w) {
  vec2 side = vec2(-dir.y, dir.x);
  vec2 q = vec2(dot(p, dir) / (w * H_ASPECT), dot(p, side) / w);
  // laid by a hand: a stroke's sides wander and its ends are cut on the slant, one way or the other
  vec2 wob = textureLod(uNoiseTex, p / (w * 29.0), 0.0).rg - 0.5;
  q.y += wob.x * 1.1;
  float row = floor(q.y);
  float hr = hash12(vec2(row, w * 91.7));
  float off = hr * 5.0;
  float c = floor(q.x + off + (fract(q.y) - 0.5) * (hr > 0.5 ? 0.45 : -0.45) + wob.y * 0.25);
  vec2 ctr = vec2((c + 0.5 - off) * w * H_ASPECT, (row + 0.5) * w);
  return vec3(dir * ctr.x + side * ctr.y, hash12(vec2(c, row) * 1.37 + w * 13.1));
}
// The stroke this fragment belongs to. wp: the fragment in the world; tu, tv: the world's step for a metre along the
// plane's two axes. A stroke is a hundredth of its distance wide. Sizes double; where two sizes meet, each coarse
// stroke takes its fine ones in at a distance of its own, whole (it joins its neighbour: nothing fades).
void hStroke(vec2 p, vec2 dir, vec3 wp, vec3 tu, vec3 tv, out vec3 ctr, out float rnd, out float w) {
  float a = floor(log2(max(length(wp - uCamPos), 0.7)));
  float wB = 0.01 * exp2(a + 1.0);
  vec3 sB = hCell(p, dir, wB);
  vec3 cB = wp + tu * (sB.x - p.x) + tv * (sB.y - p.y);
  float fB = log2(max(length(cB - uCamPos), 0.7)) - a;
  if (fB > 0.15 + 0.7 * fract(sB.z * 7.31 + 0.13)) { ctr = cB; rnd = sB.z; w = wB; return; }
  vec3 sA = hCell(p, dir, wB * 0.5);
  ctr = wp + tu * (sA.x - p.x) + tv * (sA.y - p.y);
  rnd = sA.z;
  w = wB * 0.5;
}
// Three values near (light, half-tone, shadow), two by 140 m: the half-tone's band closes with distance. The turn
// is narrow (a tenth of a form), so ground the sun rakes is one value, not a field of strokes changing sides.
float hLit(float t, float thr) {
  float v = t - hJit * 0.03;
  float bw = 0.022 * (1.0 - smoothstep(60.0, 140.0, hDist));
  return v < thr - bw ? 0.0 : (v < thr + bw ? 0.5 : 1.0);
}
// weather on a stroke: whole steps, each stroke on one side or the other
float hSoft(float v) { return floor(v * 3.0 + 0.5 + hJit * 0.6) / 3.0; }
float hCast(float v) { return step(0.7 + hJit * 0.12, v); }
`;

const P_STEPS = /* glsl */ `
#define HQ(thr, v) hAa(thr, v)
// A lit shape and a shade shape; the turn between them is a step, moved by the jitter its vertices carry.
float hLit(float t, float thr) { return hAa(thr, t - hJit * 0.09); }
// weather is the one soft edge; a cast shadow is cut clean
float hSoft(float v) { return v; }
// (cut at 0.7 lit, not half: light through a crown is leaf dabs, and half would lose them)
float hCast(float v) { return hAa(0.7, v); }
`;

/** Fragment only (it uses derivatives): goes first in GLSL_LIGHT. */
export const HAND_FRAG = on(/* glsl */ `
#define HAND_${P ? 'P' : 'Q'} 1
float hJit = 0.0;        // the jitter on this fragment's light step, -0.5..0.5 (P: its vertices'; Q: its stroke's)
float hDist = 0.0;       // metres from the lens
float hW = 0.1;          // the mark's width here, metres (P: the finest mark, distance / 150; Q: the stroke's width)
float hLitK = 1.0;       // 0: a far stand of trees is one dark belt
vec3 hHaze = vec3(0.0);  // where the air is read: the stroke's centre, or a tree's foot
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
${P ? P_STEPS : Q_STROKES}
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
#ifdef HAND_P
  // the fill on leaves and grass greyed by half: violet light on green is black (candidate-2, the graphics bible 2.10)
  amb = mix(amb, vec3(luma(amb)), 0.5 * step(0.3, s.wrap));
#endif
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

/** The ground's colours as flat shapes: V1's own palette (src/world/terrain.ts), none of its dressing finer than the mark. */
const GROUND = /* glsl */ `
uniform float uGrassRange;
vec3 handGround(vec2 xz, float y, vec3 N, float dist, float rnd, out float wrap, out float ao, out float grassK) {
  vec2 uv = worldUv(xz);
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
  // under the blades the hollow; past them the canopy itself
  vec3 col = grass * mix(0.74, 1.0, far);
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
#ifdef HAND_P
  float bed = floor(y * 0.8 + nBlotch * 2.6);
  float tone = mix(0.5, fract(sin(bed * 12.9898) * 43758.5453), step(hW, 0.6));
#else
  float tone = rnd;
#endif
  // (a bed differs from the bed beside it by less than the rock differs from the grass)
  vec3 rock = mix(hex(92., 92., 112.), hex(152., 148., 148.), 0.22 + floor(tone * 2.999) * 0.28);
  col = mix(col, rock, rockW);
  float snowW = HQ(0.47, m1.a + e * 0.3) * HQ(0.52, N.y);
  col = mix(col, hex(244., 247., 255.), snowW);
  float bare = max(dirtW, max(gravW, rockW)) * (1.0 - snowW);
  col *= 1.0 - uWeather.x * 0.3 * bare;
  wrap = mix(0.55, 0.12, max(rockW, max(dirtW * 0.7, gravW * 0.6)));
  wrap = mix(wrap, 0.35, snowW);
  ao = 1.0 - q2.b * 0.75;
  return col;
}
`;

/** Q: the plane a stroke lies in on open ground and on a rock face, and the way it points. */
const Q_GROUND_STROKE = /* glsl */ `
  float slope = length(N.xz);
  vec2 fall = slope > 1e-4 ? N.xz / slope : vec2(1.0, 0.0);
  // the fall line, in sixteenths of a turn, so a whole slope is combed one way
  float ang = floor(atan(fall.y, fall.x) / 0.3927 + 0.5) * 0.3927;
  vec2 fq = vec2(cos(ang), sin(ang));
  vec2 p; vec2 dir; vec3 tu; vec3 tv;
  if (N.y < 0.8) {
    // too steep to comb from above: the stroke lies in the face's own plane. Rock takes the bedding, level across
    // the face; a grass slope takes the fall line
    vec2 cq = vec2(-fq.y, fq.x);
    p = vec2(dot(vWorld.xz, cq), vWorld.y);
    dir = N.y < 0.6 ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    tu = vec3(cq.x, 0.0, cq.y);
    float k = N.y / max(slope, 0.2);
    tv = vec3(-fq.x * k, 1.0, -fq.y * k);
  } else {
    // open ground: the wind combs the flat, the fall line combs a slope
    p = vWorld.xz;
    dir = slope < H_FLAT ? H_WIND : fq;
    tu = vec3(1.0, -N.x / max(N.y, 0.3), 0.0);
    tv = vec3(0.0, -N.z / max(N.y, 0.3), 1.0);
  }
  vec3 c; float rnd;
  hStroke(p, dir, vWorld, tu, tv, c, rnd, hW);
  hDist = length(c - uCamPos);
  hJit = rnd - 0.5;
  hHaze = c;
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
#define H_FLAT 0.14
void main() {
  if (abs(vWorld.x - uHoleA.x) < uHoleA.z && abs(vWorld.z - uHoleA.y) < uHoleA.w) discard;
  if (length(vWorld.xz - uHoleB.xy) < uHoleB.z) discard;
  vec3 N = normalize(vNormal);
${P ? /* glsl */ `
  // one brush: nothing finer than the distance over 150
  hDist = length(vWorld - uCamPos);
  hW = hDist / 150.0;
  hJit = vJit;
  hHaze = vWorld;
  vec3 c = vWorld;
  float rnd = 0.5;
` : Q_GROUND_STROKE}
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
#define H_FLAT 0.1
void main() {
  vec3 N = normalize(vNormal);
${P ? /* glsl */ `
  hDist = length(vWorld - uCamPos);
  hW = hDist / 150.0;
  hHaze = vWorld;
  vec3 c = vWorld;
  float rnd = 0.5;
` : Q_GROUND_STROKE}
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
#ifdef HAND_P
  float tone = HQ(0.5, hN(xz + y * 1.3, 0.003).r);
#else
  float tone = step(0.5, rnd);
#endif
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
export const HAND_PAINT_FRAG = on(
  P
    ? /* glsl */ `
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
`
    : /* glsl */ `
#ifdef HAND_LAND
        {
          vec3 rel = vWorld - vHOrigin;
#ifdef HAND_ROCK
          // rock: the bedding, level
          vec2 hp = vec2(rel.x * 0.8 + rel.z * 0.6, vWorld.y);
          vec2 hdir = vec2(1.0, 0.0);
          vec3 htu = vec3(0.8, 0.0, 0.6);
#else
          // a crown and its trunk: the hang of the twig, a little off plumb, wrapped round the tree
          float hr = max(vHSize * 0.09, 0.4);
          vec2 hp = vec2(atan(rel.z, rel.x) * hr, vWorld.y);
          vec2 hdir = vec2(0.176, -0.984);
          vec3 htu = normalize(vec3(-rel.z, 0.0, rel.x) + 1e-5);
#endif
          vec3 hc; float hrnd;
          hStroke(hp, hdir, vWorld, htu, vec3(0.0, 1.0, 0.0), hc, hrnd, hW);
          hDist = length(hc - uCamPos);
          hJit = hrnd - 0.5;
          hHaze = hc;
          // a stroke differs from the strokes beside it by less than the form differs from what is behind it
          s.albedo *= 1.0 + (fract(hrnd * 13.7) - 0.5) * 0.16;
          float hcl = cloudShadow(vWorld);
          s.shadow = hCast(sh / max(hcl, 0.02)) * hSoft(hcl);
        }
#endif
`,
);

/** P, in the beasts' fragment before paintLight: a far body is its coat in one value and its tack as the accent. */
export const HAND_QUAD_FRAG = P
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

/** After the blade's colours are set in the grass vertex shader: colour by the clump and the swath, never the blade. */
export const HAND_GRASS_VERT = on(/* glsl */ `
  {
    float hb = textureLod(uNoiseTex, xz * 0.013, 1.5).r;
    vec4 q2 = vec4(step(0.5, m2.r), m2.g, 0.6 * step(0.3, m2.b), step(0.5, m2.a));
    vec4 q3 = vec4(step(0.5, m3.r), step(0.55, m3.g), step(0.5, m3.b), m3.a);
    vec3 hbase = grassColor(xz, q2, q3, mix(0.22, 0.78, step(0.5, hb)));
    // a clump shares its colour (r2 is the clump's own number under a hand)
    hbase *= 0.93 + r2 * 0.14;
    if (kind < 0.5) {
      vCol = hbase;
      vTip = mix(hbase * 1.34 + vec3(0.02, 0.025, 0.0), hex(226., 208., 120.), q2.r * 0.3);
    }
    // the sun on the blade is lit or it is not
    lit = step(0.52 + (r2 - 0.5) * 0.08, ndl);
    vInfo.y = lit;
    vInfo.w = step(0.5 + (r2 - 0.5) * 0.3, gust);
  }
`);

/** The grass fragment's colour under a hand: three flat values up the blade. */
export const HAND_GRASS_FRAG = on(/* glsl */ `
  {
    // hollow at the root, grass on the blade, light on the crest; a gust is a band of the light value
    float crest = ${P ? 'mix(0.84, 0.46, vInfo.w)' : 'mix(0.72, 0.3, vInfo.w)'};
    vec3 halb = t < 0.24 ? vCol * 0.62 : (t < crest ? vCol : vTip);
    if (vFl.z > 0.5) halb = alb;
    float hsh = step(0.5, sh) * ${P ? 'vInfo.z' : 'floor(vInfo.z * 3.0 + 0.5) / 3.0'};
    vec3 hamb = mix(uAmbGround, uAmbSky, 0.85);
    ${P ? 'hamb = mix(hamb, vec3(luma(hamb)), 0.5);' : ''}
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
}

/**
 * The grass rings under a hand, and how far the ground counts as under blades.
 * P: blades inside 5 m, drawn wider than life; then one card a clump to 60 m (three broad teeth on one root); beyond,
 *    the ground's own swaths.
 * Q: clumps of five to nine blades 2.5 cm wide; clumps of three broad blades from 12 m; blades stop at 40 m.
 */
export function handGrass(): { lods: HandLod[]; range: number } | null {
  if (HAND === 'p') {
    return {
      range: 60,
      lods: [
        { tile: 4, density: 46, segs: 2, width: 0.02, fadeIn: [-2, -1], fadeOut: [4, 6], flowers: 2.2, clump: [3, 5] },
        { tile: 20, density: 10, segs: 1, width: 0.055, fadeIn: [3.5, 6], fadeOut: [48, 60], flowers: 0.5, clump: [3, 4], spread: 0.1 },
      ],
    };
  }
  if (HAND === 'q') {
    return {
      range: 40,
      lods: [
        { tile: 8, density: 56, segs: 2, width: 0.0125, fadeIn: [-2, -1], fadeOut: [9, 13], flowers: 2.4, clump: [5, 9] },
        { tile: 20, density: 8, segs: 1, width: 0.05, fadeIn: [8, 13], fadeOut: [32, 40], flowers: 1.0, clump: [3, 3] },
      ],
    };
  }
  return null;
}

// ---------------------------------------------------------------- sky (sky.ts)

/** Q: a cloud is two values with a hard edge (an edge is hard or it is gone). After the cloud's light is worked out. */
export const HAND_SKY_CLOUD =
  HAND === 'q'
    ? /* glsl */ `
    dens = hAa(th + 0.03, shape);
    lit = step(0.5, lit);
`
    : '';
export const HAND_SKY_PARS =
  HAND === 'q'
    ? /* glsl */ `
float hAa(float thr, float v) { float w = max(fwidth(v), 1e-5) * 0.75; return smoothstep(thr - w, thr + w, v); }
`
    : '';
