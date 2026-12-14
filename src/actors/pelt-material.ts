// The light on a furred beast built in Blender (tools/beasts/room): a hide
// that carries maps, cards of fur rooted all over it, and the wet and hard
// things of a head and a paw. The bodies' light (body-material.ts) with what
// a coat needs: relief, a coat painted in the maps, locks that are dark at
// the root and light at the tip, the sun let through their tips when it
// stands behind him, a soft rim, a wet nose and an eye that catches the sky.
//
// Three maps, none a colour, so one body wears any coat:
//   <name>-n.webp rgb the hide's relief (tangent space), a its own shade
//   <name>-c.webp the coat as shares of the colours he wears: r dark, g pale,
//                 b warm, the rest his coat's own; a the tone (0.5 as it is)
//   <name>-f.webp the fur's locks, a tile each: r the strands' tone, a the cut-out
//
// Vertex colour is four bytes; alpha is the kind of surface:
//   1.0 hide   the maps colour it
//   0.8 fur    a card: r how far down the lock (0 root, 1 tip), g the lock's own number;
//              its second texture place is where it is rooted on the hide
//   0.7 wet skin, 0.6 horn, 0.4 eye: r, g, b a colour, linear

import * as THREE from 'three';
import { pickQuality } from '../core/engine.ts';
import { GLSL_COMMON, GLSL_LIGHT, GLSL_SHADOW, globalUniforms } from '../gfx/globals.ts';
import { BODY_STENCIL } from '../gfx/body-stencil.ts';
import type { BodyCoat } from './body-material.ts';

/** The colours a furred beast wears: its coat, the dark of its saddle and points, the pale of its under side, the warm of its legs and ears. */
export interface PeltCoat extends BodyCoat {
  warm?: THREE.ColorRepresentation;
  /** the light its eyes give of their own (the barrow's dead: the wights' cold eye); none without it */
  glow?: THREE.ColorRepresentation;
}

export interface PeltMaps {
  n: THREE.Texture;
  c: THREE.Texture;
  f: THREE.Texture;
}

const VERT = /* glsl */ `
${GLSL_COMMON}
attribute vec4 aColor;
attribute vec2 uv2;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec4 vColor;
varying vec2 vUv;
varying vec2 vUv2;
#include <skinning_pars_vertex>
void main() {
  vec3 transformed = position;
  vec3 objectNormal = normal;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 wp = modelMatrix * vec4(transformed, 1.0);
  vNormal = normalize(mat3(modelMatrix) * objectNormal);
  vWorld = wp.xyz;
  vColor = aColor;
  vUv = uv;
  vUv2 = uv2;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_SHADOW}
${GLSL_LIGHT}
varying vec3 vWorld;
varying vec3 vNormal;
varying vec4 vColor;
varying vec2 vUv;
varying vec2 vUv2;
uniform sampler2D uPeltN;
uniform sampler2D uPeltC;
uniform sampler2D uPeltF;
uniform vec3 uCoat;
uniform vec3 uPoints;
uniform vec3 uWhite;
uniform vec3 uWarm;
uniform vec3 uGlow;
uniform float uHole;
uniform vec4 uTint;
uniform float uOpacity;
uniform float uShort;
float band(float kind, float k) { return step(k - 0.05, kind) * step(kind, k + 0.05); }
vec3 relief(vec3 N, vec3 world, vec2 uv, vec3 texel) {
  vec3 t = texel * 2.0 - 1.0;
  vec3 dp1 = dFdx(world), dp2 = dFdy(world);
  vec2 du1 = dFdx(uv), du2 = dFdy(uv);
  vec3 dp2perp = cross(dp2, N), dp1perp = cross(N, dp1);
  vec3 T = dp2perp * du1.x + dp1perp * du2.x;
  vec3 B = dp2perp * du1.y + dp1perp * du2.y;
  float inv = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-12));
  // the bake's green is up the texture and the file's v runs down it
  return normalize(T * (t.x * inv) - B * (t.y * inv) + N * t.z);
}
void main() {
  float kind = vColor.a;
  float isFur = band(kind, 0.8);
  float isHide = step(0.95, kind);
  float isWet = band(kind, 0.7);
  float isHorn = band(kind, 0.6);
  float isEye = band(kind, 0.4);
  float pelt = isFur + isHide;
  float dither = fract(dot(gl_FragCoord.xy, vec2(0.7548777, 0.5698403)));
  // the dissolve's grain, as the horse's (horse-body.ts): a fine even scatter with no ruled rows in it
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec4 lock = texture2D(uPeltF, vUv);
  // a lock is cut out by its strands; the cut is broken up a little so its edge is soft at any distance
  if (isFur > 0.5 && lock.a < 0.38 + 0.24 * dither) discard;
  {
    // As the horse (riderWindow in horse-body.ts; the two are kept alike by hand). Where a beast covers the rider a
    // hole his own size opens in it: a cone from the lens that is 0.6 m wide and 0.9 m tall where he is, soft over
    // its outer part; nothing within 1.7 m of him, and nothing in a staged shot (uNearFade is 0 there). And a
    // beast the lens is pressed against dissolves, from 1.5 m of it.
    vec3 cf = uFocus.xyz - uCamPos;
    float fl = max(length(cf), 0.001);
    vec3 cd = cf / fl;
    vec3 rel = vWorld - uCamPos;
    float along = dot(rel, cd);
    vec3 off = rel - cd * along;
    vec3 across = normalize(vec3(cd.z, 0.0, -cd.x) + vec3(1e-4, 0.0, 0.0));
    vec3 up = cross(across, cd);
    float d = length(vec2(dot(off, across) / 0.30, dot(off, up) / 0.45)) / max(along / fl, 0.05);
    float hole = uHole * min(uFocus.w, uNearFade) * (1.0 - smoothstep(0.55, 1.0, d)) * step(0.0, along) * (1.0 - smoothstep(fl - 2.6, fl - 1.7, along));
    hole = max(hole, uNearFade * (1.0 - smoothstep(0.5, 1.5, length(rel))));
    hole = max(hole, 1.0 - uOpacity);
    if (hole > grain) discard;
  }
  // the normal the light sees: the hide's own, with its relief; a card of fur has the coat's under it, whichever of
  // its faces is shown (docs/look/LIGHT.md: the one light, a Surface for every material)
  vec3 Ng = normalize(vNormal);
  if (!gl_FrontFacing && isFur < 0.5) Ng = -Ng;
  vec4 nm = texture2D(uPeltN, vUv2);
  vec4 cm = texture2D(uPeltC, vUv2);
  vec3 Nm = relief(Ng, vWorld, vUv, nm.xyz);
  vec3 N = isHide > 0.5 ? Nm : Ng;
  float soft = min(pelt, 1.0);
  float t = vColor.r * isFur;
  // the coat that grows here: quiet colours, the light makes them rich
  float dark = cm.r, pale = cm.g, warm = cm.b;
  vec3 alb = uCoat * max(0.0, 1.0 - dark - pale - warm) + uPoints * dark + uWhite * pale + uWarm * warm;
  alb *= 0.3 + 1.4 * cm.a;
  // a lock: dark at its root, light at its tip, each strand and each lock its own; where the coat is dark its tips are black
  float strand = mix(1.0, lock.r, isFur);
  // (a card's blue says how close its hair lies: close hair is even, and has no black tips of its own)
  float sleek = vColor.b * isFur;
  alb *= mix(1.0, mix(0.5 + 0.7 * strand, 0.84 + 0.24 * strand, sleek) * (0.9 + 0.2 * vColor.g), isFur);
  alb = mix(alb, uPoints * 0.8, isFur * dark * smoothstep(0.5, 1.0, t) * 0.5 * (1.0 - 0.7 * sleek));
  // the grizzle: pale bands near the tips of the guard hairs, where the coat is neither black nor white
  alb = mix(alb, uWhite * (0.55 + 0.3 * strand), isFur * (1.0 - dark) * (1.0 - pale) * smoothstep(0.25, 0.8, t) * (1.0 - smoothstep(0.8, 1.0, t) * 0.5) * 0.3 * step(0.45, vColor.g));
  // the hide under long locks is their roots: darker than what lies over it (the hide's green says how deep it lies)
  alb *= mix(1.0, 0.72, isHide * vColor.g * (1.0 - uShort));
  alb = mix(vColor.rgb, alb, soft);

  Surface s = surface(alb, N);
  s.rough = mix(0.5, 0.9, soft);
  s.rough = mix(s.rough, 0.28, max(isWet * 0.85, isEye));
  s.wrap = 0.3 * soft + 0.15 * isFur;
  s.sheen = soft * (0.4 + 0.35 * t);
  // the sun comes through the tips of a lock that stands between it and the eye: along his outline as the sun sees
  // him, not on his far side, where he is himself in the way (his own shadow is too coarse to say so)
  s.thin = isFur * t * 0.6 * (1.0 - smoothstep(0.1, 0.6, -dot(Ng, uSunDir)));
  // his own shade (where a leg meets the trunk, the jaw the throat), and the roots of a lock shut in by the locks round it
  s.ao = mix(1.0, nm.a, 0.9 * soft) * mix(1.0, mix(0.66, 0.9, sleek) + mix(0.34, 0.1, sleek) * smoothstep(0.0, 0.6, t), isFur);
  s.shadow = cloudShadow(vWorld) * sunShadow(vWorld + Ng * 0.06, dot(Ng, uSunDir));
  vec3 col = lightSurface(s, vWorld);
  float key = lightKey(s);
  vec3 V = normalize(uCamPos - vWorld);
  // an eye has one small catch of light high on it whichever way he faces, by the key that reaches it (in the
  // shade the eye still holds the sky: the light gives that to anything smooth)
  vec3 Hc = normalize(V + normalize(vec3(uSunDir.x * 0.6, 0.9, uSunDir.z * 0.6)));
  col += isEye * (vec3(0.5) + uSunColor * 0.5) * pow(saturate(dot(N, Hc)), 300.0) * key;
  col += moonRim(alb, N, vWorld);
  // the dead's eye burns with its own cold light, in any dark
  col += isEye * uGlow;
  // a hit: the light flares on the body, most at its edges, so it reads struck and keeps its form (Gate 4, B9: it
  // went flat white for a frame and the beast was erased)
  col = mix(col, col * 1.7 + uTint.rgb * (0.06 + 0.5 * pow(1.0 - saturate(abs(dot(N, V))), 2.0)), uTint.w);
  gl_FragColor = vec4(applyHaze(col, vWorld), 1.0);
}`;

let _flat: PeltMaps | null = null;
function plain(r: number, g: number, b: number, a: number): THREE.DataTexture {
  const t = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1, THREE.RGBAFormat);
  t.needsUpdate = true;
  return t;
}
/** Maps of nothing: no relief, the coat's own colour, whole cards (a body made where there is no page to fetch from). */
function flatMaps(): PeltMaps {
  return (_flat ??= { n: plain(128, 128, 255, 255), c: plain(0, 0, 0, 128), f: plain(255, 255, 255, 255) });
}

const _maps = new Map<string, Promise<PeltMaps>>();
const _furs = new Map<string, Promise<THREE.Texture>>();
/**
 * A beast's maps: `<base><dir>/<dir>-n.webp`, `-c.webp` (on the phone `-n-512.webp`, `-c-512.webp`) and the fur's
 * locks, fetched once. The locks are
 * `<dir>-f.webp`, or `<base><fur>.webp` where the body names a file it shares with other beasts: that one is fetched
 * and held once for all of them.
 */
export function loadPeltMaps(base: string, dir: string, fur?: string): Promise<PeltMaps> {
  let m = _maps.get(dir);
  if (!m) {
    const loader = new THREE.TextureLoader();
    const one = (file: string, aniso: number): Promise<THREE.Texture> => loader.loadAsync(`${base}${file}.webp`).then((t) => {
      t.name = `${file}.webp`;
      t.flipY = false;
      t.colorSpace = THREE.NoColorSpace;
      t.premultiplyAlpha = false;
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.anisotropy = aniso;
      t.needsUpdate = true;
      return t;
    });
    // the phone wears the relief and the coat at half size (512: a quarter of the memory); the locks are small already
    const size = pickQuality().tier === 'phone' ? '-512' : '';
    const locks = fur ?? `${dir}/${dir}-f`;
    let f = _furs.get(locks);
    if (!f) {
      f = one(locks, 2);
      _furs.set(locks, f);
      f.catch(() => _furs.delete(locks));
    }
    m = Promise.all([one(`${dir}/${dir}-n${size}`, 4), one(`${dir}/${dir}-c${size}`, 4), f]).then(([n, c, f]) => ({ n, c, f }));
    _maps.set(dir, m);
    m.catch(() => _maps.delete(dir));
  }
  return m;
}

/**
 * `hole`: a beast between the lens and the rider opens up. `short`: 1 for a level with no fur on it (the hide is
 * then the coat itself, not the roots under it).
 */
export function peltMaterial(coat: PeltCoat, maps: PeltMaps | null, hole = true, short = 0): THREE.ShaderMaterial {
  const m = maps ?? flatMaps();
  const mat = new THREE.ShaderMaterial({
    ...BODY_STENCIL,
    uniforms: {
      ...globalUniforms(),
      uPeltN: { value: m.n },
      uPeltC: { value: m.c },
      uPeltF: { value: m.f },
      uCoat: { value: new THREE.Color(coat.coat) },
      uPoints: { value: new THREE.Color(coat.points) },
      uWhite: { value: new THREE.Color(coat.white ?? 0xd8d0bc) },
      uWarm: { value: new THREE.Color(coat.warm ?? coat.coat) },
      uGlow: { value: new THREE.Color(coat.glow ?? 0x000000) },
      uShort: { value: short },
      uHole: { value: hole ? 1 : 0 },
      uTint: { value: new THREE.Vector4(1, 1, 1, 0) },
      uOpacity: { value: 1 },
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    side: THREE.DoubleSide,
  });
  mat.name = 'pelt';
  return mat;
}

let _depth: THREE.ShaderMaterial | null = null;
/** The shadow pass of a furred body: its hide and parts; the fur's cards cast none (they lie within the hide's own shadow). */
export function peltDepth(): THREE.ShaderMaterial {
  if (!_depth) {
    _depth = new THREE.ShaderMaterial({
      vertexShader: /* glsl */ `
        attribute vec4 aColor;
        #include <skinning_pars_vertex>
        void main() {
          vec3 transformed = position;
          #include <skinbase_vertex>
          #include <skinning_vertex>
          gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(transformed, 1.0);
          if (aColor.a > 0.75 && aColor.a < 0.85) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        }`,
      fragmentShader: `void main() { gl_FragColor = vec4(1.0); }`,
      side: THREE.DoubleSide,
      colorWrite: false,
    });
  }
  return _depth;
}
