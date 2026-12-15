// Stateless GPU particles: every particle is written once (where, when, how
// fast) and the vertex shader works out the rest. One draw call for all of
// them, additive and alpha-blended alike (premultiplied output).

import * as THREE from 'three';
import { G, globalUniforms } from './globals.ts';

/** How a particle is drawn. */
export const P = {
  /** Soft round dot. */
  dot: 0,
  /** Stretched along its velocity (sparks, rain, arrow wake). */
  streak: 1,
  /** Tumbling flat shard (grass cuttings, leaves, stone chips, fur). */
  shard: 2,
  /** Puff that swells and thins (dust, breath, smoke). */
  puff: 3,
  /** Flat ring on the ground that widens (shockwaves, landings). */
  ring: 4,
  /** Additive glow. */
  glow: 5,
} as const;
export type ParticleKind = (typeof P)[keyof typeof P];

const VERT = /* glsl */ `
attribute vec4 aStart; // xyz, spawn time
attribute vec4 aVel;   // xyz, life
attribute vec4 aLook;  // rgb, kind
attribute vec4 aSize;  // size0, size1, gravity, drag
uniform float uTime;
uniform vec3 uCamPos;
uniform float uAspect;
varying vec2 vUv;
varying vec4 vColor; // rgb, alpha
varying float vKind;
varying float vT;

void main() {
  float age = uTime - aStart.w;
  float life = aVel.w;
  float t = age / life;
  vT = t;
  vKind = aLook.a;
  vUv = uv * 2.0 - 1.0;
  if (t < 0.0 || t >= 1.0 || life <= 0.0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  float drag = aSize.w;
  float tt = drag > 0.001 ? (1.0 - exp(-drag * age)) / drag : age;
  vec3 pos = aStart.xyz + aVel.xyz * tt + vec3(0.0, -0.5 * aSize.z * age * age, 0.0);
  vec3 vel = aVel.xyz * exp(-drag * age) + vec3(0.0, -aSize.z * age, 0.0);
  float size = mix(aSize.x, aSize.y, vKind > 2.5 && vKind < 4.5 ? 1.0 - (1.0 - t) * (1.0 - t) : t);
  float fade = 1.0;
  vec2 q = vUv;

  if (vKind > 3.5 && vKind < 4.5) {
    // ring: flat in the world
    vec3 wp = pos + vec3(q.x, 0.0, q.y) * size;
    gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
    fade = (1.0 - t) * (1.0 - t);
  } else {
    vec4 mv = viewMatrix * vec4(pos, 1.0);
    if (vKind > 0.5 && vKind < 1.5) {
      // streak: long axis follows the velocity on screen
      vec3 vv = (viewMatrix * vec4(vel, 0.0)).xyz;
      float sp = length(vel);
      vec2 dir = length(vv.xy) > 0.0001 ? normalize(vv.xy) : vec2(0.0, 1.0);
      vec2 nrm = vec2(-dir.y, dir.x);
      float len = size * (1.0 + sp * 0.11);
      mv.xy += dir * q.y * len + nrm * q.x * size * 0.28;
      fade = 1.0 - t * t;
    } else if (vKind > 1.5 && vKind < 2.5) {
      // shard: spins about a tumbling axis, so it flashes edge-on
      float seed = fract(aStart.w * 13.7 + aStart.x * 3.1);
      float a = seed * 6.283 + age * (6.0 + seed * 9.0);
      float flip = cos(age * (7.0 + seed * 8.0) + seed * 4.0);
      vec2 r = vec2(q.x * cos(a) - q.y * sin(a) * flip, q.x * sin(a) + q.y * cos(a) * flip);
      mv.xy += r * size * vec2(0.55, 1.0);
      fade = 1.0 - smoothstep(0.7, 1.0, t);
    } else {
      float a = fract(aStart.w * 7.3) * 6.283 + age * 0.6;
      vec2 r = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
      mv.xy += r * size;
      fade = vKind > 2.5 && vKind < 3.5 ? (1.0 - t) * smoothstep(0.0, 0.12, t) : 1.0 - t * t;
      // a puff thins away as the lens comes up to it, from four of its own widths off (4.5 m at most) to one and a
      // half (1.5 m): the dust his own horse raised went over the lens behind him as one brown smear (V2-FINISH 8)
      if (vKind > 2.5 && vKind < 3.5) fade *= smoothstep(min(size * 1.5, 1.5), min(size * 4.0, 4.5), -mv.z);
    }
    gl_Position = projectionMatrix * mv;
  }
  vColor = vec4(aLook.rgb, fade);
}
`;

const FRAG = /* glsl */ `
precision highp float;
uniform vec3 uLight;
varying vec2 vUv;
varying vec4 vColor;
varying float vKind;
varying float vT;

void main() {
  float d = length(vUv);
  float a = 0.0;
  float add = 0.0;
  vec3 col = vColor.rgb;
  if (vKind < 0.5) {
    a = smoothstep(1.0, 0.55, d);
    col *= uLight;
  } else if (vKind < 1.5) {
    a = smoothstep(1.0, 0.0, abs(vUv.x)) * smoothstep(1.0, 0.2, abs(vUv.y));
    add = 1.0;
  } else if (vKind < 2.5) {
    a = step(abs(vUv.x) + abs(vUv.y) * 0.75, 0.95);
    col *= uLight * (0.8 + 0.2 * vUv.y);
  } else if (vKind < 3.5) {
    float n = 0.75 + 0.25 * sin(vUv.x * 5.0 + vT * 3.0) * sin(vUv.y * 4.0 - vT * 2.0);
    a = smoothstep(1.0, 0.25, d) * n * 0.6;
    col *= uLight * (0.86 + 0.2 * vUv.y);
  } else if (vKind < 4.5) {
    float w = mix(0.22, 0.06, vT);
    a = smoothstep(1.0, 1.0 - w * 0.5, d) * smoothstep(1.0 - w * 2.0, 1.0 - w, d);
    add = 0.6;
  } else {
    a = pow(max(0.0, 1.0 - d), 2.2);
    add = 1.0;
  }
  a *= vColor.a;
  if (a < 0.004) discard;
  gl_FragColor = vec4(col * a, a * (1.0 - add));
}
`;

export class Particles {
  readonly mesh: THREE.Mesh;
  readonly capacity: number;
  private aStart: THREE.InstancedBufferAttribute;
  private aVel: THREE.InstancedBufferAttribute;
  private aLook: THREE.InstancedBufferAttribute;
  private aSize: THREE.InstancedBufferAttribute;
  private head = 0;
  private dirtyFrom = -1;
  private dirtyTo = -1;
  private wrapped = false;
  private light = new THREE.Vector3(1, 1, 1);

  constructor(capacity = 1536) {
    this.capacity = capacity;
    const geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    const mk = (): THREE.InstancedBufferAttribute => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
      a.setUsage(THREE.DynamicDrawUsage);
      return a;
    };
    this.aStart = mk();
    this.aVel = mk();
    this.aLook = mk();
    this.aSize = mk();
    geo.setAttribute('aStart', this.aStart);
    geo.setAttribute('aVel', this.aVel);
    geo.setAttribute('aLook', this.aLook);
    geo.setAttribute('aSize', this.aSize);
    geo.instanceCount = capacity;
    const gu = globalUniforms();
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: gu.uTime, uCamPos: gu.uCamPos, uAspect: { value: 1 }, uLight: { value: this.light } },
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 20;
  }

  /** One particle. Colour is linear rgb; sizes are half-extents in metres. */
  emit(kind: ParticleKind, x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size0: number, size1: number, r: number, g: number, b: number, gravity = 0, drag = 0, delay = 0): void {
    const i = this.head;
    const o = i * 4;
    const S = this.aStart.array as Float32Array;
    const V = this.aVel.array as Float32Array;
    const L = this.aLook.array as Float32Array;
    const Z = this.aSize.array as Float32Array;
    S[o] = x;
    S[o + 1] = y;
    S[o + 2] = z;
    S[o + 3] = G.uTime.value + delay;
    V[o] = vx;
    V[o + 1] = vy;
    V[o + 2] = vz;
    V[o + 3] = life;
    L[o] = r;
    L[o + 1] = g;
    L[o + 2] = b;
    L[o + 3] = kind;
    Z[o] = size0;
    Z[o + 1] = size1;
    Z[o + 2] = gravity;
    Z[o + 3] = drag;
    if (this.dirtyFrom < 0) this.dirtyFrom = i;
    this.dirtyTo = i;
    this.head = i + 1;
    if (this.head >= this.capacity) {
      this.head = 0;
      this.wrapped = true;
    }
  }

  /** Call once a frame, before rendering. */
  update(): void {
    // light on the lit kinds: sun plus sky, kept soft
    const s = G.uSunColor.value;
    const a = G.uAmbSky.value;
    this.light.set(0.42 * s.r + 0.75 * a.r, 0.42 * s.g + 0.75 * a.g, 0.42 * s.b + 0.75 * a.b);
    if (this.dirtyFrom < 0) return;
    for (const at of [this.aStart, this.aVel, this.aLook, this.aSize]) {
      at.clearUpdateRanges();
      if (this.wrapped) at.addUpdateRange(0, this.capacity * 4);
      else at.addUpdateRange(this.dirtyFrom * 4, (this.dirtyTo - this.dirtyFrom + 1) * 4);
      at.needsUpdate = true;
    }
    this.dirtyFrom = -1;
    this.wrapped = false;
  }
}
