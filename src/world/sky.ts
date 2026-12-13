// Sky dome, sun and moon, painted clouds, and the time-of-day palette that
// drives every light and haze uniform in the game.

import * as THREE from 'three';
import { G, GLSL_COMMON, globalUniforms } from '../gfx/globals.ts';
import { HAND_SKY_CLOUD, HAND_SKY_PARS } from '../gfx/hand.ts';
import { clamp01, lerp, smoothstep } from '../core/math.ts';
import { WIND_UNIT } from '../core/wind.ts';
import type { TimePhase } from '../game/contract.ts';

interface Key {
  h: number;
  sun: [number, number, number]; // HDR key light colour
  ambSky: [number, number, number];
  ambGround: [number, number, number];
  fog: [number, number, number];
  fogSun: [number, number, number];
  zenith: [number, number, number];
  horizon: [number, number, number];
  cloudLit: [number, number, number];
  cloudShade: [number, number, number];
  fogDensity: number;
  stars: number;
  exposure: number;
}

const c = (hex: number, mul = 1): [number, number, number] => {
  const col = new THREE.Color(hex); // sRGB hex -> linear working space
  return [col.r * mul, col.g * mul, col.b * mul];
};

// Hand-keyed palettes. Warm key, cool fill; shadows live in blue and violet.
const KEYS: Key[] = [
  { h: 0, sun: c(0x8fb0ff, 0.42), ambSky: c(0x2c3f7a, 0.55), ambGround: c(0x1c2440, 0.5), fog: c(0x1b2a52), fogSun: c(0x3a4f8a), zenith: c(0x070b1e), horizon: c(0x1d2c56), cloudLit: c(0x5b6ea8), cloudShade: c(0x141a36), fogDensity: 0.0016, stars: 1, exposure: 1.25 },
  { h: 4.6, sun: c(0x8fb0ff, 0.4), ambSky: c(0x2f4380, 0.55), ambGround: c(0x1c2440, 0.5), fog: c(0x22315c), fogSun: c(0x44508a), zenith: c(0x080c22), horizon: c(0x24305c), cloudLit: c(0x5b6ea8), cloudShade: c(0x161c3a), fogDensity: 0.0017, stars: 1, exposure: 1.25 },
  { h: 5.7, sun: c(0xff8a5c, 0.9), ambSky: c(0x5a5aa0, 0.75), ambGround: c(0x3a3050, 0.6), fog: c(0x8d7fb0), fogSun: c(0xffa070), zenith: c(0x2b3a78), horizon: c(0xf0a088), cloudLit: c(0xffb090), cloudShade: c(0x4a3f70), fogDensity: 0.0019, stars: 0.25, exposure: 1.1 },
  { h: 6.6, sun: c(0xffb070, 2.3), ambSky: c(0x6f84d6, 0.9), ambGround: c(0x4a4466, 0.6), fog: c(0xa9b6e0), fogSun: c(0xffc890), zenith: c(0x2f62c4), horizon: c(0xf2c8b0), cloudLit: c(0xffe2c0), cloudShade: c(0x6c74b8), fogDensity: 0.0017, stars: 0, exposure: 1 },
  { h: 7.4, sun: c(0xffcf98, 2.7), ambSky: c(0x6f9bea, 1.0), ambGround: c(0x55546e, 0.62), fog: c(0x9cc4f2), fogSun: c(0xffe0b8), zenith: c(0x1a5ad2), horizon: c(0xa4d0fa), cloudLit: c(0xfffaf2), cloudShade: c(0x7c90d0), fogDensity: 0.00125, stars: 0, exposure: 1 },
  { h: 12, sun: c(0xfff0d6, 2.9), ambSky: c(0x74a4f0, 1.05), ambGround: c(0x5c5e72, 0.62), fog: c(0xaad0f6), fogSun: c(0xf4eede), zenith: c(0x1858d2), horizon: c(0xa2d2fc), cloudLit: c(0xffffff), cloudShade: c(0x8498d6), fogDensity: 0.0011, stars: 0, exposure: 1 },
  { h: 16.5, sun: c(0xffe0b0, 2.8), ambSky: c(0x6f9bea, 1.0), ambGround: c(0x58566e, 0.62), fog: c(0xa8c8f0), fogSun: c(0xffe2b8), zenith: c(0x2060cc), horizon: c(0xb0d2f4), cloudLit: c(0xfff2dc), cloudShade: c(0x7c8ccc), fogDensity: 0.0012, stars: 0, exposure: 1 },
  { h: 18.6, sun: c(0xffa860, 2.5), ambSky: c(0x6a78cc, 0.9), ambGround: c(0x4c4264, 0.6), fog: c(0xb0a8d8), fogSun: c(0xffb070), zenith: c(0x2f55b0), horizon: c(0xf8b888), cloudLit: c(0xffc890), cloudShade: c(0x6a5c9c), fogDensity: 0.0016, stars: 0, exposure: 1 },
  { h: 19.7, sun: c(0xff6a3a, 1.5), ambSky: c(0x5a4fa0, 0.8), ambGround: c(0x3a2c50, 0.6), fog: c(0x8a6aa8), fogSun: c(0xff7a48), zenith: c(0x242f7c), horizon: c(0xf07a5a), cloudLit: c(0xff8a60), cloudShade: c(0x3e2f66), fogDensity: 0.002, stars: 0.15, exposure: 1.08 },
  { h: 20.6, sun: c(0x7f8fe0, 0.32), ambSky: c(0x3c468e, 0.7), ambGround: c(0x26244a, 0.55), fog: c(0x3a3a78), fogSun: c(0x7a4a78), zenith: c(0x0f1640), horizon: c(0x4a3a78), cloudLit: c(0x6a5a98), cloudShade: c(0x1c1c44), fogDensity: 0.002, stars: 0.6, exposure: 1.2 },
  { h: 21.6, sun: c(0x8fb0ff, 0.42), ambSky: c(0x2c3f7a, 0.55), ambGround: c(0x1c2440, 0.5), fog: c(0x1b2a52), fogSun: c(0x3a4f8a), zenith: c(0x070b1e), horizon: c(0x1d2c56), cloudLit: c(0x5b6ea8), cloudShade: c(0x141a36), fogDensity: 0.0016, stars: 1, exposure: 1.25 },
  { h: 24, sun: c(0x8fb0ff, 0.42), ambSky: c(0x2c3f7a, 0.55), ambGround: c(0x1c2440, 0.5), fog: c(0x1b2a52), fogSun: c(0x3a4f8a), zenith: c(0x070b1e), horizon: c(0x1d2c56), cloudLit: c(0x5b6ea8), cloudShade: c(0x141a36), fogDensity: 0.0016, stars: 1, exposure: 1.25 },
];

const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
  gl_Position = p.xyww;
}`;

const SKY_FRAG = /* glsl */ `
${GLSL_COMMON}
varying vec3 vDir;
uniform vec3 uZenith, uHorizon, uCloudLit, uCloudShade, uSunPos, uMoonPos;
uniform float uStars, uSunVis;
${HAND_SKY_PARS}
float cloudDetail(vec2 p) {
  vec2 uv = p * 0.00042 + uCloud.xy;
  float e = texture2D(uCloudTex, uv * 6.3 - uCloud.xy * 1.7).b;
  return e;
}

void main() {
  vec3 dir = normalize(vDir);
  float h = dir.y;
  float hh = max(h, 0.0);
  // base gradient, painted in three bands
  vec3 sky = mix(uHorizon, uZenith, pow(hh, 0.5));
  sky = mix(sky, uZenith * 0.8, smoothstep(0.5, 1.0, hh) * 0.5);

  float sd = dot(dir, uSunPos);
  float md = dot(dir, uMoonPos);
  // sun bloom in the air
  // near the sun the air itself lights up; far from it the blue stays clean
  vec3 glowCol = mix(uHorizon, uFogSun, 0.6);
  sky = mix(sky, glowCol, pow(saturate(sd), 14.0) * 0.45 * uSunVis);
  sky += uFogSun * pow(saturate(sd), 90.0) * 0.6 * uSunVis;

  // stars
  if (uStars > 0.01 && h > 0.0) {
    vec2 sp = dir.xz / (0.35 + hh) * 190.0;
    vec2 cell = floor(sp);
    float rnd = hash12(cell);
    vec2 off = vec2(hash12(cell + 7.1), hash12(cell + 3.7)) - 0.5;
    float d = length(fract(sp) - 0.5 - off * 0.7);
    float tw = 0.7 + 0.3 * sin(uTime * (1.5 + rnd * 3.0) + rnd * 40.0);
    float star = smoothstep(0.09, 0.0, d) * step(0.86, rnd) * tw;
    sky += vec3(0.85, 0.9, 1.0) * star * uStars * 2.2 * smoothstep(0.0, 0.25, h);
    // the Milky Way: a soft band of paint
    float band = exp(-pow(dot(dir, normalize(vec3(0.6, 0.35, -0.72))) * 3.4, 2.0));
    sky += vec3(0.16, 0.2, 0.36) * band * uStars * (0.35 + 0.65 * texture2D(uNoiseTex, dir.xz * 1.6).r);
  }

  // moon
  float moon = smoothstep(0.99915, 0.99935, md);
  float crater = texture2D(uNoiseTex, dir.xy * 9.0).r;
  sky += vec3(0.95, 0.98, 1.1) * moon * (1.2 + crater * 0.9) * (1.0 - uSunVis) * 1.6;
  sky += vec3(0.25, 0.35, 0.6) * pow(saturate(md), 90.0) * (1.0 - uSunVis) * 0.5;

  // sun disc
  float disc = smoothstep(0.99965, 0.9998, sd);
  sky += uSunColor * disc * 7.0 * uSunVis;

  // clouds on a deck above the valley
  if (h > 0.004) {
    float t = (420.0 - uCamPos.y) / max(h, 0.02);
    vec2 p = uCamPos.xz + dir.xz * t;
    float far = saturate(t / 9000.0);
    vec2 cuv = p * 0.00042 + uCloud.xy;
    float raw = texture2D(uCloudTex, cuv).r;
    float bil = texture2D(uCloudTex, cuv * 3.1 + vec2(0.31, 0.17) - uCloud.xy * 0.5).g;
    float det = cloudDetail(p);
    // billows bite into the edge so the silhouette is cauliflower, not fog
    float shape = raw + (bil - 0.5) * 0.2 + (det - 0.5) * 0.09;
    float th = 1.0 - uCloud.z;
    float dens = smoothstep(th - 0.01, th + 0.07, shape);
    float core = smoothstep(th + 0.02, th + 0.3, shape);
    // light: the side facing the sun is thin and bright, the far side and the belly go to shade
    float toward = texture2D(uCloudTex, cuv + uSunDir.xz * 0.045).r;
    float lit = saturate(0.78 - core * 0.55 + (raw - toward) * 3.2 + (bil - 0.5) * 0.5);
    lit = smoothstep(0.2, 0.75, lit);
${HAND_SKY_CLOUD}    vec3 cc = mix(uCloudShade, uCloudLit, lit);
    cc *= 1.0 + 0.5 * uSunVis * lit;
    // silver lining toward the sun
    cc += uFogSun * pow(saturate(sd), 10.0) * (1.0 - dens * 0.6) * 0.9 * uSunVis;
    // storm clouds are heavy slate
    cc = mix(cc, cc * vec3(0.32, 0.34, 0.44), uWeather.w);
    float fadeFar = 1.0 - smoothstep(0.35, 1.0, far);
    // high cirrus: thin combed streaks far above the cumulus
    vec2 cu = (uCamPos.xz + dir.xz * (2400.0 / max(h, 0.05))) * 0.00007 + uCloud.xy * 0.4;
    float ci = texture2D(uCloudTex, cu * vec2(1.0, 3.2)).b * texture2D(uCloudTex, cu * 0.37 + 0.2).a;
    sky = mix(sky, uCloudLit * (1.0 + 0.3 * uSunVis), smoothstep(0.3, 0.62, ci) * 0.42 * smoothstep(0.03, 0.3, h) * (1.0 - uWeather.w));
    sky = mix(sky, cc, dens * fadeFar);
  }

  // haze band welding sky to the far hills
  vec3 fc = mix(uFogColor, uFogSun, pow(saturate(sd), 5.0) * 0.75);
  float band = exp(-max(h, 0.0) * 9.0);
  sky = mix(sky, fc, band * 0.92);
  if (h < 0.0) sky = fc;
  sky += vec3(0.75, 0.82, 1.0) * uWeather.y * 1.6;
  gl_FragColor = vec4(sky, 1.0);
}`;

export class Sky {
  readonly mesh: THREE.Mesh;
  /** Hours 0..24. */
  hour = 8.7;
  /** Game hours per real second. */
  rate = 24 / (22 * 60);
  /** Extra darkness multiplier applied by storms (0..1). */
  storm = 0;
  exposure = 1;
  private uniforms: Record<string, THREE.IUniform>;
  private sunPos = new THREE.Vector3();
  private moonPos = new THREE.Vector3();
  private tmp: Key = { ...KEYS[0] };
  private cloudOffset = new THREE.Vector2(0.13, 0.42);

  constructor() {
    this.uniforms = {
      ...globalUniforms(),
      uZenith: { value: new THREE.Color() },
      uHorizon: { value: new THREE.Color() },
      uCloudLit: { value: new THREE.Color() },
      uCloudShade: { value: new THREE.Color() },
      uSunPos: { value: this.sunPos },
      uMoonPos: { value: this.moonPos },
      uStars: { value: 0 },
      uSunVis: { value: 1 },
    };
    const geo = new THREE.IcosahedronGeometry(1, 4);
    const mat = new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, depthTest: true });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -1000;
    this.update(0);
  }

  get phase(): TimePhase {
    const h = this.hour;
    if (h >= 5 && h < 7) return 'dawn';
    if (h >= 7 && h < 19) return 'day';
    if (h >= 19 && h < 21) return 'dusk';
    return 'night';
  }

  /** Direction toward the sun for a given hour (may be below the horizon). */
  static sunAt(hour: number, out: THREE.Vector3): THREE.Vector3 {
    const a = ((hour - 6) / 14) * Math.PI;
    // rises east-south-east, culminates in the south, sets west-south-west
    out.set(Math.cos(a), Math.sin(a) * 1.05, 0.62 * Math.max(0, Math.sin(a)) + 0.32);
    if (hour < 6 || hour > 20) {
      // under the earth
      const n = hour < 6 ? (hour + 4) / 10 : (hour - 20) / 10;
      out.set(-Math.cos(n * Math.PI), -Math.sin(n * Math.PI) * 0.9 - 0.02, 0.3);
    }
    return out.normalize();
  }

  private sample(h: number): Key {
    let i = 0;
    while (i < KEYS.length - 2 && KEYS[i + 1].h <= h) i++;
    const a = KEYS[i];
    const b = KEYS[i + 1];
    const t = clamp01((h - a.h) / (b.h - a.h));
    const o = this.tmp;
    const mix3 = (k: 'sun' | 'ambSky' | 'ambGround' | 'fog' | 'fogSun' | 'zenith' | 'horizon' | 'cloudLit' | 'cloudShade'): void => {
      o[k] = [lerp(a[k][0], b[k][0], t), lerp(a[k][1], b[k][1], t), lerp(a[k][2], b[k][2], t)];
    };
    mix3('sun');
    mix3('ambSky');
    mix3('ambGround');
    mix3('fog');
    mix3('fogSun');
    mix3('zenith');
    mix3('horizon');
    mix3('cloudLit');
    mix3('cloudShade');
    o.fogDensity = lerp(a.fogDensity, b.fogDensity, t);
    o.stars = lerp(a.stars, b.stars, t);
    o.exposure = lerp(a.exposure, b.exposure, t);
    return o;
  }

  update(dt: number): void {
    this.hour = (this.hour + dt * this.rate + 24) % 24;
    const h = this.hour;
    const k = this.sample(h);
    Sky.sunAt(h, this.sunPos);
    Sky.sunAt((h + 12) % 24, this.moonPos);
    // the moon rides a little higher and to the north-east so ridges silhouette
    this.moonPos.set(this.moonPos.x * 0.8 + 0.25, Math.abs(this.moonPos.y) * 0.9 + 0.28, -0.55).normalize();
    const sunUp = smoothstep(-0.04, 0.06, this.sunPos.y);
    // key light: the sun by day, the moon by night; swap while both are dim
    const light = G.uSunDir.value;
    if (sunUp > 0.5) light.copy(this.sunPos);
    else light.copy(this.moonPos);
    if (light.y < 0.12) {
      light.y = 0.12;
      light.normalize();
    }
    const st = this.storm;
    const dim = (1 - st * 0.72) * 0.6;
    G.uSunColor.value.setRGB(k.sun[0] * dim, k.sun[1] * dim, k.sun[2] * dim);
    G.uAmbSky.value.setRGB(k.ambSky[0], k.ambSky[1], k.ambSky[2]).multiplyScalar((1 - st * 0.35) * 0.95);
    G.uAmbGround.value.setRGB(k.ambGround[0], k.ambGround[1], k.ambGround[2]).multiplyScalar((1 - st * 0.3) * 0.95);
    const fog = G.uFogColor.value.setRGB(k.fog[0], k.fog[1], k.fog[2]);
    fog.lerp(new THREE.Color(0.2, 0.23, 0.32), st * 0.75);
    G.uFogSun.value.setRGB(k.fogSun[0], k.fogSun[1], k.fogSun[2]).lerp(fog, st * 0.8);
    G.uFog.value.x = k.fogDensity * (1 + st * 2.2);
    G.uWeather.value.z = k.stars;
    G.uWeather.value.w = st;
    (this.uniforms.uZenith.value as THREE.Color).setRGB(k.zenith[0], k.zenith[1], k.zenith[2]).multiplyScalar(1 - st * 0.6);
    (this.uniforms.uHorizon.value as THREE.Color).setRGB(k.horizon[0], k.horizon[1], k.horizon[2]).lerp(fog, st * 0.7);
    (this.uniforms.uCloudLit.value as THREE.Color).setRGB(k.cloudLit[0], k.cloudLit[1], k.cloudLit[2]);
    (this.uniforms.uCloudShade.value as THREE.Color).setRGB(k.cloudShade[0], k.cloudShade[1], k.cloudShade[2]);
    this.uniforms.uStars.value = k.stars * (1 - st);
    this.uniforms.uSunVis.value = sunUp * (1 - st * 0.9);
    this.exposure = k.exposure;

    // clouds drift with the wind
    const w = G.uWind.value;
    const lv = Math.min(w.z / WIND_UNIT, 1.8);
    this.cloudOffset.x += w.x * dt * 0.0016 * (0.6 + lv);
    this.cloudOffset.y += w.y * dt * 0.0016 * (0.6 + lv);
    G.uCloud.value.x = this.cloudOffset.x;
    G.uCloud.value.y = this.cloudOffset.y;
  }
}
