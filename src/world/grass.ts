// Grass and wildflowers.
//
// Three rings of instanced tiles follow the camera. Every blade is placed,
// sized, coloured and bent in the vertex shader from the shared zone maps, so
// the meadow under your boots is the same meadow painted on the far hill:
// same colour, same wind gust rolling through both.

import * as THREE from 'three';
import { GLSL_COMMON, GLSL_GROUND, GLSL_HEIGHT, globalUniforms } from '../gfx/globals.ts';
import { HAND, HAND_GRASS_BLADE, HAND_GRASS_FRAG, HAND_GRASS_PARS, HAND_GRASS_SEED_FRAG, HAND_GRASS_SHAPE, HAND_GRASS_SHOW, HAND_GRASS_VERT, handGrass } from '../gfx/hand.ts';
import { makeRng } from '../core/math.ts';
import type { Quality } from '../core/engine.ts';
import type { Zone } from './layout.ts';

interface Lod {
  tile: number;
  density: number; // blades per m²
  segs: number; // 1..3
  width: number; // metres
  fadeIn: [number, number];
  fadeOut: [number, number];
  flowers: number; // flowers per m²
  /** Under a hand (src/gfx/hand.ts): blades to a clump, least and most, and the clump shares one random number. */
  clump?: [number, number];
  spread?: number;
  /** tiles each side of the lens (3 without it) */
  span?: number;
}

/** A blade of the plain look: a wedge from its root to its tip, leaning as a parabola. */
const BLADE = /* glsl */ `
    float taper = 1.0 - t * t * 0.85;
    p.xz += right * side * wid * taper;
    p.xz += bend * hgt * curve;
    p.y += hgt * (t - 0.28 * blen * blen * curve);`;

const VERT = /* glsl */ `
${GLSL_COMMON}
${GLSL_HEIGHT}
${GLSL_GROUND}
uniform mat4 uShadowMatrix;
uniform vec4 uShadowParams;
uniform vec4 uPushers[4];
uniform vec4 uFade;   // fadeIn0, fadeIn1, fadeOut0, fadeOut1
uniform float uWidth;

attribute vec4 aBlade;  // xz in tile, r1, r2
attribute vec3 aVert;   // side (-1,0,1), t (0 root..1 tip), kind (0 blade, 1 flower head)
attribute vec3 aTile;   // world x, z of tile origin, unused

varying vec3 vCol;
varying vec3 vTip;
varying vec4 vInfo;     // t, lit, cloud, gust
varying vec3 vShadowCoord;
varying vec3 vWorld;
varying vec3 vFl;       // flower head: the corner (-1..1) and 1 + a random turn; 0 on a blade

mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
${HAND_GRASS_PARS}
void main() {
  vec2 xz = aTile.xy + aBlade.xy;
  float r1 = aBlade.z;
  float r2 = aBlade.w;
  float t = aVert.y;
  float kind = aVert.z;

  vec2 uv = worldUv(xz);
  vec4 m2 = texture2D(uMask2, uv);
  vec4 m3 = texture2D(uMask3, uv);

  // terrain height and slope normal from the same four texels
  vec2 f = (xz - uWorld.x) / uWorld.w;
  f = clamp(f, vec2(0.0), vec2(uWorld.z - 1.001));
  ivec2 ii = ivec2(floor(f));
  vec2 ft = f - vec2(ii);
  float h00 = texelFetch(uHeightTex, ii, 0).r;
  float h10 = texelFetch(uHeightTex, ii + ivec2(1, 0), 0).r;
  float h01 = texelFetch(uHeightTex, ii + ivec2(0, 1), 0).r;
  float h11 = texelFetch(uHeightTex, ii + ivec2(1, 1), 0).r;
  float gy = mix(mix(h00, h10, ft.x), mix(h01, h11, ft.x), ft.y);
  vec3 gN = normalize(vec3(-(mix(h10 - h00, h11 - h01, ft.y)) / uWorld.w, 1.0, -(mix(h01 - h00, h11 - h10, ft.x)) / uWorld.w));

  vec3 root = vec3(xz.x, gy, xz.y);
  float dist = length(root - uCamPos);

  // ring membership: blades thin out by their own random number, no popping
  float vis = smoothstep(uFade.x, uFade.y, dist + (r2 - 0.5) * (uFade.y - uFade.x))
            * (1.0 - smoothstep(uFade.z, uFade.w, dist + (r2 - 0.5) * (uFade.w - uFade.z) * 0.8));
  float cover = m3.a;
  float flowerMask = m2.g;
  // worn ground thins in tufts and bare patches, not as an even stubble: a slow noise decides
  // where the grass holds on, and it matters most where the cover is half gone
  float patchN = texture2D(uNoiseTex, xz * 0.085).r * 0.6 + texture2D(uNoiseTex, xz * 0.27 + 0.37).g * 0.4;
  float coverP = cover + (patchN - 0.5) * 1.5 * (1.0 - abs(cover * 2.0 - 1.0));
  float show = kind > 0.5 ? step(r1 * 0.92 + 0.04, flowerMask) : step(r1 * 0.3 + 0.36, coverP);
  show *= step(abs(xz.x), 306.0) * step(abs(xz.y), 306.0);${HAND_GRASS_SHOW}
  vis *= show;

  // height by biome
  float tall = m2.r;
  float hgt = mix(0.42, 1.2, tall);
  hgt *= mix(1.0, 0.72, m3.r) * mix(1.0, 0.6, m3.b) * mix(1.0, 0.55, m2.b) * mix(1.0, 1.25, m2.a * (1.0 - tall));
  hgt *= 0.62 + r2 * 0.76;
  if (kind > 0.5) hgt = hgt * 0.75 + 0.12 + r2 * 0.14;
  hgt *= vis;
  // no blade stands across the lens: within arm's reach of the camera, and tall enough to reach it, the grass lies down
  hgt *= max(smoothstep(0.45, 1.5, length(xz - uCamPos.xz)), smoothstep(hgt + 0.25, hgt + 0.9, uCamPos.y - gy));
  float wid = uWidth * (0.75 + r1 * 0.6) * mix(1.0, 1.5, tall) * smoothstep(0.0, 0.4, vis) * (1.0 + dist * 0.012);

  // facing: mostly toward the camera so no blade ever turns edge-on and vanishes
  vec2 toCam = normalize(uCamPos.xz - xz + 1e-4);
  vec2 rnd = vec2(cos(r1 * 6.2831 * 7.0), sin(r1 * 6.2831 * 7.0));
  vec2 face = normalize(mix(rnd, toCam, 0.62));
  vec2 right = vec2(-face.y, face.x);

  // wind: the one wind's gust fronts rolling through, and a quick shiver; the
  // blade leans with the base strength (V1's look at 2.5 m/s) and more in a gust
  float gust = windGust(xz);
  float level = windLevel(uWind.z);
  float flutter = sin(uTime * (2.6 + r1 * 2.4) + r1 * 37.0 + xz.x * 0.7) * 0.5 + 0.5;
  float lean = (0.1 + gust * 0.62 + flutter * 0.09) * level + r2 * 0.12;
  vec2 bend = uWind.xy * lean + rnd * 0.12;
${HAND_GRASS_SHAPE}
  // things walking through push the grass aside and press it down
  float press = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 pu = uPushers[i];
    vec2 dp = xz - pu.xz;
    float d = length(dp);
    float k = (1.0 - smoothstep(pu.w * 0.3, pu.w, d)) * step(abs(pu.y - gy), 2.5);
    bend += (dp / max(d, 0.05)) * k * 0.9;
    press = max(press, k);
  }
  hgt *= 1.0 - press * 0.45;

  float blen = length(bend);
  float curve = t * t;
  vec3 p = root;
  float side = aVert.x;
  if (kind > 0.5) {
    // flower head: a small rosette on a stalk that nods with the wind
    vec3 top = root + vec3(bend.x, 0.0, bend.y) * hgt * 0.55 + vec3(0.0, hgt * (1.0 - 0.18 * blen * blen), 0.0);
    float hs = (0.05 + r2 * 0.04) * step(0.001, vis) * (uWidth / 0.045);
    vFl = vec3(side, t * 2.0 - 1.0, 1.0 + r1);
    // aVert.x in {-1,1}, t in {0,1} encode the quad corner; cross quads by r1 parity
    vec2 q = vec2(side, t * 2.0 - 1.0) * hs;
    vec3 camR = vec3(right.x, 0.0, right.y);
    p = top + camR * q.x + vec3(0.0, 1.0, 0.0) * q.y * 0.8 + vec3(face.x, 0.0, face.y) * q.y * 0.5;
    t = 1.0;
  } else {
    vFl = vec3(0.0);
${HAND ? HAND_GRASS_BLADE : BLADE}
    // lay blades back along the slope a little so hillsides look combed
    p.xz += gN.xz * hgt * t * 0.35;
  }

  // colour: the ground palette, a touch of its own, lighter and warmer at the tip
  float nn = texture2D(uNoiseTex, xz * 0.013).r * 0.55 + texture2D(uNoiseTex, xz * 0.06).g * 0.45;
  vec3 base = grassColor(xz, m2, m3, nn);
  base *= 0.9 + r2 * 0.24;
  vec3 tip = base * mix(1.22, 1.45, r1) + vec3(0.02, 0.025, 0.0);
  tip = mix(tip, hex(226., 208., 120.), tall * (0.18 + r1 * 0.34)); // seed heads
  base *= 1.0 - tall * 0.3; // depth: tall grass is dark down in the stems
  if (kind > 0.5) {
    float hsel = fract(m3.g * 3.1 + r1 * 0.35 + floor(xz.x * 0.045) * 0.13 + floor(xz.y * 0.045) * 0.21);
    vec3 fc = hex(255., 214., 48.);                                   // buttercup
    fc = mix(fc, hex(170., 96., 224.), step(0.36, hsel));             // cranesbill violet
    fc = mix(fc, hex(250., 248., 240.), step(0.6, hsel));             // edelweiss
    fc = mix(fc, hex(238., 74., 46.), step(0.8, hsel));               // poppy
    fc = mix(fc, hex(92., 148., 240.), step(0.9, hsel));              // forget-me-not
    base = fc; tip = fc * 1.15;
  }
  vCol = base;
  vTip = tip;

  // light like the hillside it grows on, so forms stay big and simple
  vec3 N = normalize(gN + vec3(bend.x, 0.0, bend.y) * 0.35);
  float ndl = dot(N, uSunDir) * 0.5 + 0.5;
  float lit = smoothstep(0.2, 0.9, ndl);
  vInfo = vec4(t, lit, cloudShadow(root), gust);
  vec4 sc = uShadowMatrix * vec4(root + vec3(0.0, hgt * 0.5, 0.0), 1.0);
  vShadowCoord = sc.xyz;
  vWorld = p;${HAND_GRASS_VERT}
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;

const FRAG = /* glsl */ `
${GLSL_COMMON}
uniform highp sampler2DShadow uShadowMap;
uniform vec4 uShadowParams;
varying vec3 vCol;
varying vec3 vTip;
varying vec4 vInfo;
varying vec3 vShadowCoord;
varying vec3 vWorld;
varying vec3 vFl;       // flower head: the corner (-1..1) and 1 + a random turn; 0 on a blade
void main() {
  float t = vInfo.x;
  vec3 alb = mix(vCol * 0.74, vTip, smoothstep(0.0, 1.0, t));${HAND_GRASS_SEED_FRAG}
  if (vFl.z > 0.5 && vFl.z < 2.5) {
    // a flower, not a scrap of paper: five petals round an eye
    float fr = length(vFl.xy);
    float fa = atan(vFl.y, vFl.x);
    if (fr > 0.46 + 0.54 * abs(cos(fa * 2.5 + vFl.z * 9.0))) discard;
    alb *= 0.74 + 0.36 * fr;
    alb = mix(mix(vec3(1.0, 0.72, 0.12), vec3(0.16, 0.1, 0.07), step(alb.b, 0.3)), alb, smoothstep(0.2, 0.3, fr));
  }
  float sh = 1.0;
  vec3 sp = vShadowCoord;
  if (sp.x > 0.0 && sp.x < 1.0 && sp.y > 0.0 && sp.y < 1.0 && sp.z < 1.0) {
    float fade = smoothstep(uShadowParams.y, uShadowParams.z, length(vWorld.xz - uCamPos.xz));
    sh = mix(texture(uShadowMap, vec3(sp.xy, sp.z - 0.0035)), 1.0, fade);
  }
  float shadow = sh * vInfo.z;
  vec3 V = normalize(uCamPos - vWorld);
  vec3 amb = mix(uAmbGround, uAmbSky, 0.78) * mix(0.78, 1.0, t);
  vec3 col = alb * (amb + uSunColor * vInfo.y * shadow);
  // back-light: looking into the sun the meadow glows from inside
  float back = pow(saturate(dot(-V, uSunDir) * 0.5 + 0.5), 3.0);
  col += alb * uSunColor * back * t * 0.55 * shadow;
  // gust sheen: the bright band you watch travel across the valley
  col += alb * uSunColor * vInfo.w * t * t * 0.42 * shadow * windLevel(uWind.z);
  col += alb * fireLight(vWorld, vec3(0.0, 1.0, 0.0), 1.0) * mix(0.35, 0.62, t);
  col += alb * vec3(0.75, 0.82, 1.0) * uWeather.y * 2.0;${HAND_GRASS_FRAG}
  gl_FragColor = vec4(applyHaze(col, vWorld), 1.0);
}`;

function buildTileGeometry(lod: Lod, densityMul: number, seed: number): THREE.InstancedBufferGeometry {
  const rng = makeRng(seed);
  const area = lod.tile * lod.tile;
  const blades = Math.floor(area * lod.density * densityMul);
  const flowers = Math.floor(area * lod.flowers * densityMul);
  const vPer = lod.segs * 2 + 1;
  const iPer = (lod.segs * 2 - 1) * 3;
  const nv = blades * vPer + flowers * 4;
  const ni = blades * iPer + flowers * 6;
  const aBlade = new Float32Array(nv * 4);
  const aVert = new Float32Array(nv * 3);
  const idx = new Uint32Array(ni);
  let v = 0;
  let q = 0;
  // blades come in loose tufts: reads as painted clumps rather than a lawn
  let cx = 0;
  let cz = 0;
  let left = 0;
  // under a hand a clump shares its height, its lean and its colour: one number for all its blades
  let shared = 0;
  for (let b = 0; b < blades; b++) {
    if (left <= 0) {
      cx = rng() * lod.tile;
      cz = rng() * lod.tile;
      if (lod.clump) {
        left = lod.clump[0] + Math.floor(rng() * (lod.clump[1] - lod.clump[0] + 1));
        shared = rng();
      } else left = 1 + Math.floor(rng() * 3);
    }
    left--;
    const spread = lod.spread ?? 0.05 + lod.width * 2.4;
    let x: number;
    let z: number;
    let r1: number;
    if (lod.clump) {
      // a clump is a fan: each blade is rooted on the side of the clump's heart that it leans to (the shader's
      // `rnd` is the way r1 points), the long outer blades farthest out (its `out` is how far)
      r1 = rng();
      const th = r1 * Math.PI * 2 * 7;
      const out = (r1 * 9.7) % 1;
      const rad = spread * (0.25 + 0.75 * out) * (0.8 + rng() * 0.4);
      x = cx + Math.cos(th) * rad;
      z = cz + Math.sin(th) * rad;
    } else {
      x = cx + (rng() - 0.5) * spread * 2;
      z = cz + (rng() - 0.5) * spread * 2;
      r1 = rng();
    }
    const r2 = lod.clump ? Math.min(1, Math.max(0, shared + (rng() - 0.5) * 0.14)) : rng();
    const v0 = v;
    for (let s = 0; s < lod.segs; s++) {
      const t = s / lod.segs;
      for (const side of [-1, 1]) {
        aBlade.set([x, z, r1, r2], v * 4);
        aVert.set([side, t, 0], v * 3);
        v++;
      }
    }
    aBlade.set([x, z, r1, r2], v * 4);
    aVert.set([0, 1, 0], v * 3);
    v++;
    for (let s = 0; s < lod.segs - 1; s++) {
      const a = v0 + s * 2;
      idx[q++] = a; idx[q++] = a + 1; idx[q++] = a + 2;
      idx[q++] = a + 1; idx[q++] = a + 3; idx[q++] = a + 2;
    }
    const a = v0 + (lod.segs - 1) * 2;
    idx[q++] = a; idx[q++] = a + 1; idx[q++] = a + 2;
  }
  for (let f = 0; f < flowers; f++) {
    const x = rng() * lod.tile;
    const z = rng() * lod.tile;
    const r1 = rng();
    const r2 = rng();
    const v0 = v;
    for (const [sx, t] of [[-1, 0], [1, 0], [-1, 1], [1, 1]] as const) {
      aBlade.set([x, z, r1, r2], v * 4);
      aVert.set([sx, t, 1], v * 3);
      v++;
    }
    idx[q++] = v0; idx[q++] = v0 + 1; idx[q++] = v0 + 2;
    idx[q++] = v0 + 1; idx[q++] = v0 + 3; idx[q++] = v0 + 2;
  }
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('aBlade', new THREE.BufferAttribute(aBlade, 4));
  geo.setAttribute('aVert', new THREE.BufferAttribute(aVert, 3));
  // three needs a position attribute to size the draw; reuse aVert
  geo.setAttribute('position', new THREE.BufferAttribute(aVert, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  return geo;
}

interface Ring {
  lod: Lod;
  geo: THREE.InstancedBufferGeometry;
  attr: THREE.InstancedBufferAttribute;
  mesh: THREE.Mesh;
  span: number; // tiles each side
}

export class Grass {
  readonly group = new THREE.Group();
  private rings: Ring[] = [];
  private frustum = new THREE.Frustum();
  private pm = new THREE.Matrix4();
  private box = new THREE.Box3();
  private zone: Zone;

  constructor(zone: Zone, q: Quality) {
    this.zone = zone;
    const R = q.grassRange;
    const lods: Lod[] = handGrass()?.lods ?? [
      { tile: 8, density: 105, segs: 2, width: 0.0125, fadeIn: [-2, -1], fadeOut: [13, 22], flowers: 2.6 },
      { tile: 20, density: 17, segs: 1, width: 0.034, fadeIn: [10, 20], fadeOut: [42, 58], flowers: 1.1 },
      { tile: R / 3, density: 2.4, segs: 1, width: 0.12, fadeIn: [38, 58], fadeOut: [R * 0.72, R], flowers: 0 },
    ];
    lods.forEach((lod, i) => {
      const geo = buildTileGeometry(lod, q.grass, 100 + i);
      const span = lod.span ?? 3;
      const count = (span * 2 + 1) * (span * 2 + 1);
      const attr = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
      attr.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('aTile', attr);
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          ...globalUniforms(),
          uFade: { value: new THREE.Vector4(lod.fadeIn[0], lod.fadeIn[1], lod.fadeOut[0], lod.fadeOut[1]) },
          uWidth: { value: lod.width },
        },
        vertexShader: VERT,
        fragmentShader: FRAG,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      mesh.matrixAutoUpdate = false;
      this.group.add(mesh);
      this.rings.push({ lod, geo, attr, mesh, span });
    });
  }

  update(camera: THREE.PerspectiveCamera): void {
    this.pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.pm);
    const cx = camera.position.x;
    const cz = camera.position.z;
    for (const ring of this.rings) {
      const ts = ring.lod.tile;
      const bx = Math.floor(cx / ts);
      const bz = Math.floor(cz / ts);
      const arr = ring.attr.array as Float32Array;
      let n = 0;
      for (let j = -ring.span; j <= ring.span; j++) {
        for (let i = -ring.span; i <= ring.span; i++) {
          const x0 = (bx + i) * ts;
          const z0 = (bz + j) * ts;
          if (x0 > 310 || z0 > 310 || x0 + ts < -310 || z0 + ts < -310) continue;
          // tile vs ring distance
          const nx = Math.max(x0 - cx, 0, cx - (x0 + ts));
          const nz = Math.max(z0 - cz, 0, cz - (z0 + ts));
          if (Math.hypot(nx, nz) > ring.lod.fadeOut[1]) continue;
          const hy = this.zone.heightAt(x0 + ts * 0.5, z0 + ts * 0.5);
          const pad = ts * 0.9 + 6;
          this.box.min.set(x0, hy - pad, z0);
          this.box.max.set(x0 + ts, hy + pad, z0 + ts);
          if (!this.frustum.intersectsBox(this.box)) continue;
          arr[n * 3] = x0;
          arr[n * 3 + 1] = z0;
          arr[n * 3 + 2] = 0;
          n++;
        }
      }
      ring.geo.instanceCount = n;
      ring.attr.needsUpdate = true;
      ring.mesh.visible = n > 0;
    }
  }
}
