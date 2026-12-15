// Combat and movement effects: what makes a hit read as a hit. Built on the
// particle pool, plus two small mesh pools: sword arcs and ground warnings.

import * as THREE from 'three';
import { GLSL_HEIGHT, globalUniforms } from './globals.ts';
import { P, Particles } from './particles.ts';
import type { WindField } from '../core/wind.ts';
import { OFF_BODIES } from './body-stencil.ts';

export type HitMaterial = 'flesh' | 'stone' | 'bone' | 'ghost' | 'armor' | 'gold';

const rnd = (a = 1): number => (Math.random() * 2 - 1) * a;
const r01 = (): number => Math.random();

// ---------------------------------------------------------------- sword arcs

const ARC_VERT = /* glsl */ `
uniform vec4 uShape; // inner radius, outer radius, half arc, direction
varying vec2 vUv;
void main() {
  vUv = uv;
  float th = (uv.x * 2.0 - 1.0) * uShape.z;
  float r = mix(uShape.x, uShape.y, uv.y);
  // a shallow cone, not a flat disc: it shows its face from any camera
  vec3 p = vec3(sin(th) * r, (uv.y - 0.7) * uShape.y * 0.16, cos(th) * r);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;
const ARC_FRAG = /* glsl */ `
precision highp float;
uniform vec4 uShape;
uniform vec3 uColor;
uniform float uT;
varying vec2 vUv;
void main() {
  float u = vUv.x * 2.0 - 1.0;
  u *= uShape.w;
  // the bright head sweeps across; the tail thins behind it
  // (Gate 4, B8: it was a white solid wedge, lit from the hand out to the point and cut square at its head. It is
  // the path of the blade's last third: a thin crescent, brightest at the edge, narrower and fainter down its
  // tail, soft at its head and at the fan's rim and ends, and two thirds as bright)
  float head = mix(-1.25, 1.6, uT);
  float s = head - u;
  float tail = s > 0.0 ? exp(-s * 5.5) : smoothstep(-0.14, 0.0, s);
  float rim = smoothstep(1.0, 0.95, vUv.y);
  float edge = smoothstep(mix(0.62, 0.9, clamp(s * 0.9, 0.0, 1.0)), 0.97, vUv.y) * rim;
  float core = pow(vUv.y, 16.0) * smoothstep(1.0, 0.97, vUv.y);
  float a = tail * (edge * 0.4 + core * 0.9) * (1.0 - smoothstep(0.5, 1.0, uT));
  a *= smoothstep(1.0, 0.7, abs(vUv.x * 2.0 - 1.0));
  vec3 col = mix(uColor, vec3(1.0, 0.98, 0.92), core * 0.8 + tail * 0.25);
  gl_FragColor = vec4(col * a * 1.5, 0.0);
}
`;

interface Arc {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  t: number;
  dur: number;
}

// ---------------------------------------------------------------- ground warnings

const TEL_VERT = /* glsl */ `
uniform vec4 uWorld;
uniform vec3 uCamPos;
${GLSL_HEIGHT}
uniform vec4 uPlace; // x, z, yaw, half extent
uniform float uFlatY;
varying vec2 vP;
void main() {
  vec2 l = position.xz * uPlace.w;
  vP = l;
  float c = cos(uPlace.z), s = sin(uPlace.z);
  vec2 w = uPlace.xy + vec2(l.x * c + l.y * s, -l.x * s + l.y * c);
  float y = uFlatY > -9000.0 ? uFlatY : terrainHeight(w);
  vec3 wp = vec3(w.x, y + 0.09, w.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
  // drawn where it lies, but depth-tested up to 2.4 m nearer so grass taller than a saddle does not bury it
  // (0.9 m hid it in the Wolf Meadows: V2-PLAN Appendix A2); a rise of ground between still does
  vec3 toCam = uCamPos - wp;
  float dist = length(toCam);
  vec4 near = projectionMatrix * viewMatrix * vec4(wp + toCam / max(dist, 0.001) * min(2.4, dist * 0.5), 1.0);
  gl_Position.z = near.z / near.w * gl_Position.w;
}
`;
const TEL_FRAG = /* glsl */ `
precision highp float;
uniform vec4 uKind; // shape (0 circle, 1 cone, 2 line), size, width, progress
uniform float uTime;
uniform vec3 uAmbSky;
varying vec2 vP;
float telHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float telNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(telHash(i), telHash(i + vec2(1.0, 0.0)), f.x), mix(telHash(i + vec2(0.0, 1.0)), telHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
// (Gate 4, B8: a warning was a hard glowing slab: an even fill cut square at its edges, which went near white
// from end to end at its last moment, and blazed at night. It is a mark painted on the ground: its fill is a
// dry brush's strokes with the ground showing between them, feathered at its edges, a thin line along its
// sides and none across a lane's ends; at the last moment its line and its front go pale and its fill does
// not; and it is a third as strong by night, when the frame's exposure is up and the ground under it is dark.)
void main() {
  float size = uKind.y;
  float t = uKind.w;
  float inside = 0.0;
  float edge = 0.0;
  float along = 0.0; // 0..1 from the source outward
  float d = length(vP);
  vec2 q = vP * 1.5;
  if (uKind.x < 0.5) {
    inside = 1.0 - smoothstep(size - 0.35, size, d);
    edge = 1.0 - smoothstep(0.0, 0.09, abs(d - size + 0.12));
    along = d / size;
  } else if (uKind.x < 1.5) {
    float ang = abs(atan(vP.x, vP.y));
    float ha = uKind.z * 0.5;
    float side = (ha - ang) * d; // metres in from the cone's side
    inside = (1.0 - smoothstep(size - 0.35, size, d)) * smoothstep(0.0, 0.3, side);
    edge = max((1.0 - smoothstep(0.0, 0.09, abs(d - size + 0.12))) * step(ang, ha), (1.0 - smoothstep(0.0, 0.08, abs(side - 0.1))) * step(d, size));
    along = d / size;
  } else {
    float ax = uKind.z * 0.5 - abs(vP.x); // metres in from the lane's side
    float ends = smoothstep(0.0, 0.6, vP.y) * (1.0 - smoothstep(size - 0.6, size, vP.y));
    inside = smoothstep(0.0, 0.3, ax) * ends;
    edge = (1.0 - smoothstep(0.0, 0.08, abs(ax - 0.1))) * ends;
    along = vP.y / size;
    q = vec2(vP.x * 4.5, vP.y * 0.55); // the strokes run the lane's length
  }
  float stroke = mix(0.4, 1.0, smoothstep(0.3, 0.72, telNoise(q) * 0.65 + telNoise(q * 2.7 + 7.3) * 0.35));
  float fill = inside * (1.0 - smoothstep(t - 0.03, t, along));
  float front = inside * (1.0 - smoothstep(0.0, 0.06, abs(along - t)));
  float pulse = 0.8 + 0.2 * sin(uTime * 14.0);
  float a = (inside * 0.1 + fill * 0.24) * stroke + edge * 0.5 * pulse + front * 0.55;
  float flash = smoothstep(0.86, 1.0, t);
  vec3 col = mix(vec3(1.0, 0.16, 0.06), vec3(1.0, 0.5, 0.14), fill * 0.5 + front);
  col = mix(col, vec3(1.0, 0.9, 0.75), flash * (edge * 0.75 + 0.12));
  a *= 1.0 + flash * (0.25 + edge * 0.5);
  a *= smoothstep(0.0, 0.08, t);
  a *= mix(0.34, 1.0, smoothstep(0.04, 0.2, uAmbSky.g));
  if (a < 0.01) discard;
  gl_FragColor = vec4(col * a, a * 0.45);
}
`;

interface Tel {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  id: number;
}

export interface TelegraphLike {
  id: number;
  shape: 'circle' | 'cone' | 'line';
  x: number;
  y: number;
  z: number;
  yaw: number;
  size: number;
  width: number;
  t: number;
  dur: number;
}

export class Fx {
  readonly particles: Particles;
  /** The one wind (set by the game): dust and smoke leave on it. */
  wind: WindField | null = null;
  private readonly w = { x: 0, z: 0 };
  readonly group = new THREE.Group();
  private arcs: Arc[] = [];
  private tels: Tel[] = [];
  private arcGeo: THREE.PlaneGeometry;
  private telGeo: THREE.PlaneGeometry;

  constructor(capacity = 1536) {
    this.particles = new Particles(capacity);
    this.group.add(this.particles.mesh);
    this.arcGeo = new THREE.PlaneGeometry(1, 1, 28, 1);
    this.telGeo = new THREE.PlaneGeometry(2, 2, 14, 14);
    this.telGeo.rotateX(-Math.PI / 2);
    // (one arc and one warning made now and hidden, so the engine's warm links their programs before the title: the
    // first warning laid on the ground in a ride linked its program as it was drawn, 67 to 108 ms in one frame)
    this.arc(0, -999, 0, 0, 0, 1, 1, 1);
    this.arcs[0].t = this.arcs[0].dur;
    this.arcs[0].mesh.visible = false;
    this.telegraphs([{ id: 0, shape: 'circle', x: 0, y: -999, z: 0, yaw: 0, size: 1, width: 1, t: 0, dur: 1 }]);
    this.telegraphs([]);
  }

  // ---- particles ----------------------------------------------------------

  /** Sparks and debris where a weapon lands. (dx, dz) is the direction of the blow. */
  hit(kind: HitMaterial, x: number, y: number, z: number, dx: number, dz: number, strength = 1): void {
    const p = this.particles;
    const n = Math.round(7 + strength * 7);
    // the white pop every hit shares
    p.emit(P.glow, x, y, z, 0, 0, 0, 0.11, 0.25 + strength * 0.35, 0.9 + strength * 0.7, 1.4, 1.25, 1.0);
    p.emit(P.ring, x, y, z, 0, 0, 0, 0.2, 0.1, 0.7 + strength * 0.5, 1.0, 0.9, 0.7);
    for (let i = 0; i < n; i++) {
      const sp = 4 + r01() * 7 * strength;
      const vx = dx * sp * 0.55 + rnd(3.2);
      const vy = 1.2 + r01() * 4.5;
      const vz = dz * sp * 0.55 + rnd(3.2);
      if (kind === 'flesh') {
        if (i % 3 === 0) p.emit(P.streak, x, y, z, vx, vy, vz, 0.22 + r01() * 0.18, 0.07, 0.02, 1.3, 1.0, 0.75, 9, 2.5);
        else p.emit(P.dot, x, y, z, vx * 0.7, vy, vz * 0.7, 0.35 + r01() * 0.3, 0.035 + r01() * 0.03, 0.01, 0.55, 0.05, 0.05, 16, 1.5);
      } else if (kind === 'stone') {
        if (i % 2 === 0) p.emit(P.shard, x, y, z, vx * 0.6, vy, vz * 0.6, 0.5 + r01() * 0.4, 0.05 + r01() * 0.05, 0.02, 0.5, 0.5, 0.52, 18, 0.8);
        else p.emit(P.streak, x, y, z, vx, vy, vz, 0.2 + r01() * 0.15, 0.06, 0.01, 1.6, 1.2, 0.6, 12, 2);
      } else if (kind === 'bone') {
        if (i % 2 === 0) p.emit(P.shard, x, y, z, vx * 0.6, vy, vz * 0.6, 0.5 + r01() * 0.4, 0.04 + r01() * 0.04, 0.02, 0.82, 0.78, 0.66, 18, 0.8);
        else p.emit(P.puff, x, y, z, vx * 0.15, 0.4 + r01(), vz * 0.15, 0.6, 0.12, 0.5, 0.55, 0.5, 0.42, -0.4, 2);
      } else if (kind === 'ghost') {
        p.emit(P.glow, x + rnd(0.2), y + rnd(0.2), z + rnd(0.2), vx * 0.3, vy * 0.5, vz * 0.3, 0.5 + r01() * 0.4, 0.16, 0.02, 0.35, 0.75, 1.2, -2, 2.5);
      } else if (kind === 'gold') {
        p.emit(P.streak, x, y, z, vx, vy, vz, 0.3 + r01() * 0.25, 0.07, 0.01, 1.8, 1.25, 0.35, 10, 1.8);
      } else {
        p.emit(P.streak, x, y, z, vx * 1.2, vy, vz * 1.2, 0.18 + r01() * 0.2, 0.06, 0.01, 1.7, 1.35, 0.8, 10, 2);
      }
    }
  }

  /** A puff of dust or snow kicked up from the ground. */
  dust(x: number, y: number, z: number, amount: number, r = 0.62, g = 0.54, b = 0.42, spread = 0.4): void {
    const p = this.particles;
    const n = Math.max(1, Math.round(amount * 4));
    // it drifts off downwind
    const w = this.windHere(x, z, 0.6);
    for (let i = 0; i < n; i++) {
      p.emit(P.puff, x + rnd(spread), y + 0.05 + r01() * 0.15, z + rnd(spread), w.x + rnd(1.1), 0.5 + r01() * 0.9, w.z + rnd(1.1), 0.7 + r01() * 0.6, 0.12 + r01() * 0.1, 0.45 + amount * 0.35 + r01() * 0.3, r, g, b, -0.2, 1.6);
    }
  }

  /** The one wind over (x, z) times k, m/s (still air when the game has given none). */
  windHere(x: number, z: number, k: number): { x: number; z: number } {
    const w = this.w;
    if (!this.wind) {
      w.x = 0;
      w.z = 0;
      return w;
    }
    this.wind.at(x, z, w);
    w.x *= k;
    w.z *= k;
    return w;
  }

  /** Blades of grass and petals flying off a cut or a hoof. */
  cuttings(x: number, y: number, z: number, n: number, vx = 0, vz = 0, r = 0.3, g = 0.5, b = 0.12): void {
    const p = this.particles;
    for (let i = 0; i < n; i++) {
      const k = 0.75 + r01() * 0.5;
      p.emit(P.shard, x + rnd(0.5), y + 0.15 + r01() * 0.4, z + rnd(0.5), vx * 0.4 + rnd(2.4), 1.6 + r01() * 3.2, vz * 0.4 + rnd(2.4), 0.7 + r01() * 0.6, 0.035 + r01() * 0.03, 0.03, r * k, g * k, b * k, 9, 1.4);
    }
  }

  /** Water thrown up by feet and hooves. */
  splash(x: number, y: number, z: number, amount: number): void {
    const p = this.particles;
    const n = Math.round(4 + amount * 8);
    for (let i = 0; i < n; i++) {
      p.emit(P.streak, x + rnd(0.3), y, z + rnd(0.3), rnd(2.2), 2 + r01() * 3.5 * amount, rnd(2.2), 0.4 + r01() * 0.3, 0.05, 0.02, 0.75, 0.9, 1.0, 14, 0.6);
    }
    p.emit(P.ring, x, y + 0.03, z, 0, 0, 0, 0.7, 0.15, 0.7 + amount * 0.8, 0.8, 0.95, 1.0);
  }

  /** A widening ring on the ground: landings, stomps, shockwaves. */
  shock(x: number, y: number, z: number, radius: number, r = 1, g = 0.85, b = 0.6, life = 0.45): void {
    this.particles.emit(P.ring, x, y + 0.08, z, 0, 0, 0, life, radius * 0.15, radius, r, g, b);
  }

  /** What is left when something dies: a burst and a few rising motes. */
  death(kind: HitMaterial, x: number, y: number, z: number, size = 1): void {
    const p = this.particles;
    this.hit(kind, x, y, z, 0, 0, 1.4);
    for (let i = 0; i < 10; i++) {
      const col = kind === 'ghost' ? [0.4, 0.8, 1.3] : kind === 'gold' ? [1.6, 1.15, 0.4] : [1.2, 1.0, 0.7];
      p.emit(P.glow, x + rnd(0.5 * size), y + rnd(0.4 * size), z + rnd(0.5 * size), rnd(0.5), 0.8 + r01() * 1.4, rnd(0.5), 0.9 + r01() * 0.7, 0.07, 0.01, col[0], col[1], col[2], -0.6, 0.8, r01() * 0.25);
    }
    this.dust(x, y - 0.4 * size, z, 1.2 * size);
  }

  /**
   * A rider of the Host laid in the air over his saddle (7.2): the pale light in him goes out, and what he was goes
   * up as mist, a metre and a half in under a second.
   */
  laid(x: number, y: number, z: number): void {
    const p = this.particles;
    p.emit(P.glow, x, y, z, 0, 0.3, 0, 0.4, 0.55, 0.04, 0.7, 1.1, 1.5);
    for (let i = 0; i < 14; i++) {
      const up = 1.5 + r01() * 1.3;
      p.emit(P.glow, x + rnd(0.3), y - 0.5 + r01() * 0.9, z + rnd(0.3), rnd(0.5), up, rnd(0.5), 0.6 + r01() * 0.35, 0.14 + r01() * 0.08, 0.42 + r01() * 0.2, 0.2, 0.34, 0.5, 0, 1.4, r01() * 0.18);
    }
    for (let i = 0; i < 8; i++) p.emit(P.glow, x + rnd(0.4), y - 0.3 + r01() * 0.7, z + rnd(0.4), rnd(0.8), 0.6 + r01() * 1.6, rnd(0.8), 0.7 + r01() * 0.5, 0.035, 0.008, 0.6, 1.0, 1.4, -0.5, 1, r01() * 0.3);
  }

  /**
   * A hoof dug in where a horse checks at what will not give (a balbal awake, 6.7): the ground goes ahead of it, low
   * and forward, clods and torn turf first and the dust rolling after. (dx, dz) is the way he was going; `hard` 0..1
   * is how fast he came; `turf` 0..1 is how much of what flies is grass (a meadow) and not earth.
   */
  check(x: number, y: number, z: number, dx: number, dz: number, hard: number, turf = 0.5): void {
    const p = this.particles;
    const w = this.windHere(x, z, 0.25);
    // (thrown high enough to clear a meadow's grass, or they are not seen)
    const clods = Math.round(6 + hard * 12);
    for (let i = 0; i < clods; i++) {
      const sp = 1.8 + r01() * 4 * (0.4 + hard);
      const k = 0.75 + r01() * 0.5;
      const green = r01() < turf;
      p.emit(P.shard, x + rnd(0.25), y + 0.1 + r01() * 0.2, z + rnd(0.25), dx * sp + rnd(1.6), 2.6 + r01() * 3.6 * (0.5 + hard * 0.5), dz * sp + rnd(1.6), 0.7 + r01() * 0.5, 0.05 + r01() * 0.06, 0.035, (green ? 0.34 : 0.3) * k, (green ? 0.46 : 0.22) * k, (green ? 0.14 : 0.13) * k, 12, 0.9);
    }
    // (the dust goes up with them, over the grass's heads, and is gone in a second: less of it on turf than on a road)
    const puffs = Math.round((3 + hard * 5) * (1.1 - turf * 0.4));
    for (let i = 0; i < puffs; i++) {
      const sp = 0.9 + r01() * 2.2 * (0.3 + hard);
      p.emit(P.puff, x + dx * 0.15 + rnd(0.3), y + 0.15 + r01() * 0.3, z + dz * 0.15 + rnd(0.3), dx * sp + w.x + rnd(0.5), 0.7 + r01() * 1.1 * (0.5 + hard), dz * sp + w.z + rnd(0.5), 0.75 + r01() * 0.5, 0.14 + r01() * 0.08, 0.42 + hard * 0.42 + r01() * 0.2, 0.38, 0.4, 0.33, -0.1, 1.9, r01() * 0.1);
    }
  }

  /** Grit shaken off a standing stone that did not move: it sifts down the stone's face from (x, y, z), its shoulder. */
  sift(x: number, y: number, z: number, r = 0.4): void {
    const p = this.particles;
    for (let i = 0; i < 12; i++) {
      const a = r01() * 6.283, k = 0.8 + r01() * 0.4;
      p.emit(P.dot, x + Math.cos(a) * r, y - r01() * 0.5, z + Math.sin(a) * r, Math.cos(a) * 0.25, -0.2 - r01() * 0.4, Math.sin(a) * 0.25, 0.6 + r01() * 0.5, 0.016 + r01() * 0.014, 0.01, 0.52 * k, 0.5 * k, 0.47 * k, 7, 0.6, r01() * 0.25);
    }
    for (let i = 0; i < 4; i++) {
      const a = r01() * 6.283;
      p.emit(P.puff, x + Math.cos(a) * r, y - 0.1 - r01() * 0.5, z + Math.sin(a) * r, Math.cos(a) * 0.2, -0.5 - r01() * 0.3, Math.sin(a) * 0.2, 0.8 + r01() * 0.4, 0.08, 0.2 + r01() * 0.1, 0.42, 0.4, 0.37, 0.25, 1.4, r01() * 0.2);
    }
  }

  /** Thin wake behind a flying arrow. Call every frame with the two ends. */
  wake(x: number, y: number, z: number, vx: number, vy: number, vz: number, r = 1, g = 0.95, b = 0.8, size = 0.03): void {
    this.particles.emit(P.streak, x, y, z, vx * 0.02, vy * 0.02, vz * 0.02, 0.16, size, size * 0.3, r * 0.5, g * 0.5, b * 0.5, 0, 0);
  }

  /** A glint to say: something is here, take it. */
  sparkle(x: number, y: number, z: number, r = 1.4, g = 1.1, b = 0.5): void {
    const p = this.particles;
    for (let i = 0; i < 8; i++) p.emit(P.glow, x + rnd(0.3), y + rnd(0.3), z + rnd(0.3), rnd(0.8), 0.8 + r01() * 1.6, rnd(0.8), 0.6 + r01() * 0.5, 0.08, 0.0, r, g, b, -0.5, 1.2, r01() * 0.15);
    p.emit(P.ring, x, y, z, 0, 0, 0, 0.5, 0.1, 0.9, r, g, b);
  }

  /** Gold rising around the body: a level gained, a medal won. */
  fountain(x: number, y: number, z: number, r = 1.6, g = 1.2, b = 0.45): void {
    const p = this.particles;
    for (let i = 0; i < 46; i++) {
      const a = r01() * 6.283;
      const d = 0.4 + r01() * 0.5;
      p.emit(P.streak, x + Math.cos(a) * d, y + r01() * 0.4, z + Math.sin(a) * d, Math.cos(a) * 0.6, 2.4 + r01() * 3.2, Math.sin(a) * 0.6, 0.8 + r01() * 0.7, 0.06, 0.0, r, g, b, -0.5, 0.6, r01() * 0.4);
    }
    p.emit(P.ring, x, y + 0.1, z, 0, 0, 0, 0.7, 0.3, 3.2, r, g, b);
    p.emit(P.glow, x, y + 1, z, 0, 0, 0, 0.5, 1.2, 3.2, r * 0.6, g * 0.6, b * 0.6);
  }

  /** The ground torn open from below: clods and turf thrown high, a ring of dust, gold light in the wound. */
  erupt(x: number, y: number, z: number, size = 1): void {
    const p = this.particles;
    for (let i = 0; i < 70; i++) {
      const a = r01() * 6.283;
      const d = r01() * 2.2 * size;
      const out = 2 + r01() * 7;
      const earth = r01() < 0.7;
      const k = 0.7 + r01() * 0.5;
      p.emit(P.shard, x + Math.cos(a) * d, y + 0.2, z + Math.sin(a) * d, Math.cos(a) * out, 9 + r01() * 13, Math.sin(a) * out, 1.6 + r01() * 1.2, (0.16 + r01() * 0.3) * size, 0.05,
        earth ? 0.34 * k : 0.3 * k, earth ? 0.25 * k : 0.42 * k, earth ? 0.17 * k : 0.14 * k, 15, 0.15, r01() * 0.18);
    }
    for (let i = 0; i < 44; i++) {
      const a = r01() * 6.283;
      p.emit(P.streak, x + Math.cos(a) * 0.8, y + 0.4, z + Math.sin(a) * 0.8, Math.cos(a) * (1 + r01() * 5), 10 + r01() * 16, Math.sin(a) * (1 + r01() * 5), 1.1 + r01() * 0.9, 0.09, 0.0, 1.9, 1.35, 0.45, 9, 0.3, r01() * 0.3);
    }
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * 6.283 + r01() * 0.2;
      const o = 4 + r01() * 5;
      p.emit(P.puff, x + Math.cos(a) * 1.5, y + 0.3, z + Math.sin(a) * 1.5, Math.cos(a) * o, 1 + r01() * 2.5, Math.sin(a) * o, 1.8 + r01() * 1.2, 0.8 * size, 3.6 * size, 0.5, 0.42, 0.32, -0.3, 1.3);
    }
    for (let i = 0; i < 9; i++) p.emit(P.puff, x + rnd(1.2), y + 0.5 + i * 0.5, z + rnd(1.2), rnd(0.8), 5 + r01() * 5, rnd(0.8), 2.2 + r01(), 1.2 * size, 4.4 * size, 0.42, 0.35, 0.27, -0.4, 1.0, i * 0.04);
    p.emit(P.ring, x, y + 0.25, z, 0, 0, 0, 0.9, 1, 16 * size, 1.7, 1.25, 0.5);
    p.emit(P.ring, x, y + 0.25, z, 0, 0, 0, 1.3, 0.5, 26 * size, 0.9, 0.7, 0.4, 0, 0, 0.12);
    p.emit(P.glow, x, y + 1.5, z, 0, 0, 0, 0.6, 3, 13 * size, 1.5, 1.1, 0.45);
    for (let i = 0; i < 10; i++) p.emit(P.glow, x + rnd(0.5), y + 0.5 + i * 1.3, z + rnd(0.5), 0, 2.5, 0, 1.5, 2.6 - i * 0.16, 0.3, 1.3, 0.92, 0.32, 0, 0, i * 0.03);
  }

  // ---- sword arcs -----------------------------------------------------------

  /**
   * A crescent of light following a blade. Centre at (x,y,z); `yaw` is the
   * model yaw the swing faces; `tilt` rolls the plane of the cut (0 = flat,
   * 1.57 = straight down); dir +1 sweeps right-to-left as the swinger sees it.
   */
  arc(x: number, y: number, z: number, yaw: number, tilt: number, range: number, arc: number, dir: number, color = 0xfff0d0, dur = 0.2): void {
    let a = this.arcs.find((q) => q.t >= q.dur);
    if (!a) {
      if (this.arcs.length >= 8) return;
      const mat = new THREE.ShaderMaterial({
        uniforms: { uShape: { value: new THREE.Vector4() }, uColor: { value: new THREE.Color() }, uT: { value: 0 } },
        vertexShader: ARC_VERT,
        fragmentShader: ARC_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneFactor,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(this.arcGeo, mat);
      mesh.frustumCulled = false;
      mesh.renderOrder = 21;
      mesh.rotation.order = 'YXZ';
      this.group.add(mesh);
      a = { mesh, mat, t: 1, dur: 1 };
      this.arcs.push(a);
    }
    a.t = 0;
    a.dur = dur;
    a.mesh.visible = true;
    a.mesh.position.set(x, y, z);
    a.mesh.rotation.set(0, yaw, tilt);
    (a.mat.uniforms.uShape.value as THREE.Vector4).set(range * 0.3, range * 0.86, arc * 0.5, dir);
    (a.mat.uniforms.uColor.value as THREE.Color).set(color);
    a.mat.uniforms.uT.value = 0;
  }

  // ---- ground warnings ------------------------------------------------------

  /** Mirror the live list of warnings; `flatY` is the floor height underground, else undefined. */
  telegraphs(list: readonly TelegraphLike[], flatY?: number): void {
    for (const t of this.tels) t.mesh.visible = false;
    for (let i = 0; i < list.length && i < 12; i++) {
      const s = list[i];
      let t = this.tels[i];
      if (!t) {
        const mat = new THREE.ShaderMaterial({
          // (not over a body that stands in it: src/gfx/body-stencil.ts)
          ...OFF_BODIES,
          uniforms: { ...globalUniforms(), uPlace: { value: new THREE.Vector4() }, uKind: { value: new THREE.Vector4() }, uFlatY: { value: -9999 } },
          vertexShader: TEL_VERT,
          fragmentShader: TEL_FRAG,
          transparent: true,
          depthWrite: false,
          blending: THREE.CustomBlending,
          blendSrc: THREE.OneFactor,
          blendDst: THREE.OneMinusSrcAlphaFactor,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        });
        const mesh = new THREE.Mesh(this.telGeo, mat);
        mesh.frustumCulled = false;
        mesh.renderOrder = 6;
        this.group.add(mesh);
        t = { mesh, mat, id: -1 };
        this.tels[i] = t;
      }
      t.mesh.visible = true;
      (t.mat.uniforms.uPlace.value as THREE.Vector4).set(s.x, s.z, s.yaw, s.size + 0.4);
      (t.mat.uniforms.uKind.value as THREE.Vector4).set(s.shape === 'circle' ? 0 : s.shape === 'cone' ? 1 : 2, s.size, s.width, Math.min(1, s.t / Math.max(0.01, s.dur)));
      t.mat.uniforms.uFlatY.value = flatY ?? -9999;
    }
  }

  update(dt: number): void {
    this.particles.update();
    for (const a of this.arcs) {
      if (a.t >= a.dur) {
        a.mesh.visible = false;
        continue;
      }
      a.t += dt;
      a.mat.uniforms.uT.value = Math.min(1, a.t / a.dur);
    }
  }
}
