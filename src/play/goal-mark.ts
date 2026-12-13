// What the eagle has found, picked out on the ground (order 6.3): seen from her height, 30 to 150 m up, a warm pool of
// light lies on the place with rings going out from it, and a soft shaft stands over it. It is worn by the world, not
// the HUD: it lies on the ground's own shape, comes up in half a second and goes with the view. One draw, and only
// while the view holds.
import * as THREE from 'three';
import { globalUniforms } from '../gfx/globals.ts';

/** the pool's reach, m, at 60 m from the lens (it grows with the distance, so it is the same mark from any height) */
const REACH = 12;
const RINGS = 7;
const SEGS = 40;
/** the shaft: its foot, its top, its height, m */
const SHAFT = { foot: 1.3, top: 3.2, tall: 30 };
const IN = 0.5;
const OUT = 0.4;

interface Sought { pos: { x: number; y: number; z: number }; look: { x: number; y: number; z: number } }

export class GoalMark {
  readonly mesh: THREE.Mesh;
  /** a place held lit for the look tool's boards (tools/look/shoot-cameras.mjs stage.mark): x, z and the lens's distance */
  held: { x: number; z: number; dist: number } | null = null;
  private readonly pos: THREE.BufferAttribute;
  private readonly discN = (RINGS + 1) * SEGS;
  private readonly uA = { value: 0 };
  private at = { x: NaN, z: NaN, s: 0 };

  constructor() {
    const p: number[] = [];
    const q: number[] = [];
    const idx: number[] = [];
    // the pool: rings of points, laid on the ground when it is shown
    for (let r = 0; r <= RINGS; r++) for (let s = 0; s < SEGS; s++) {
      const a = (s / SEGS) * Math.PI * 2;
      const rr = (r / RINGS) * REACH;
      p.push(Math.sin(a) * rr, 0, Math.cos(a) * rr);
      q.push(r / RINGS, 0, 0);
    }
    for (let r = 0; r < RINGS; r++) for (let s = 0; s < SEGS; s++) {
      const a = r * SEGS + s, b = r * SEGS + ((s + 1) % SEGS), c = a + SEGS, d = b + SEGS;
      idx.push(a, b, c, b, d, c);
    }
    // the shaft: an open tube, wider at its top
    const base = p.length / 3;
    for (let h = 0; h <= 1; h++) for (let s = 0; s < SEGS; s++) {
      const a = (s / SEGS) * Math.PI * 2;
      const rr = h ? SHAFT.top : SHAFT.foot;
      p.push(Math.sin(a) * rr, h * SHAFT.tall, Math.cos(a) * rr);
      q.push(h, 1, a);
    }
    for (let s = 0; s < SEGS; s++) {
      const a = base + s, b = base + ((s + 1) % SEGS);
      idx.push(a, b, a + SEGS, b, b + SEGS, a + SEGS);
    }
    const g = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(p), 3);
    g.setAttribute('position', this.pos);
    g.setAttribute('aP', new THREE.BufferAttribute(new Float32Array(q), 3));
    g.setIndex(idx);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: globalUniforms().uTime, uA: this.uA },
      vertexShader: /* glsl */ `
        attribute vec3 aP;
        varying vec3 vP; varying float vF;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vec3 n = normalize(mat3(modelViewMatrix) * vec3(sin(aP.z), 0.0, cos(aP.z)));
          vF = abs(dot(n, normalize(-mv.xyz)));
          vP = aP;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        precision highp float;
        uniform float uTime; uniform float uA;
        varying vec3 vP; varying float vF;
        void main() {
          float a;
          if (vP.y > 0.5) {
            // the shaft: bright at its foot, gone at its top, soft at its edges
            a = pow(clamp(1.0 - vP.x, 0.0, 1.0), 1.3) * pow(clamp(vF, 0.0, 1.0), 1.2) * 0.8;
          } else {
            // the pool: a warm heart, and two rings going out from it and thinning as they go
            float r = vP.x;
            a = exp(-r * r * 7.0) * 0.5;
            for (int k = 0; k < 2; k++) {
              float ph = fract(uTime * 0.42 + float(k) * 0.5);
              a += (1.0 - smoothstep(0.0, 0.07, abs(r - ph * 0.92))) * (1.0 - ph * ph) * 0.9;
            }
            a *= 1.0 - smoothstep(0.86, 1.0, r);
          }
          a *= uA;
          gl_FragColor = vec4(vec3(1.0, 0.72, 0.34) * a * 1.9, a);
        }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = 6;
  }

  /** Each frame: `v` is the eagle's view while it holds (its lens and what it looks at), else null. */
  update(dt: number, v: Sought | null, ground: (x: number, z: number) => number, scene: THREE.Object3D): void {
    const h = this.held;
    const x = v ? v.look.x : h ? h.x : NaN;
    const z = v ? v.look.z : h ? h.z : NaN;
    const on = !Number.isNaN(x);
    this.uA.value = Math.min(1, Math.max(0, this.uA.value + (on ? dt / IN : -dt / OUT)));
    if (on) {
      const y = ground(x, z);
      const dist = v ? Math.hypot(v.pos.x - x, v.pos.y - y, v.pos.z - z) : h!.dist;
      if (x !== this.at.x || z !== this.at.z) {
        // laid on the ground once, where it is shown: each point of the pool at the ground's height under it
        const s = Math.min(1.8, Math.max(0.55, dist / 60));
        this.at = { x, z, s };
        const a = this.pos.array as Float32Array;
        for (let i = 0; i < this.discN; i++) a[i * 3 + 1] = (ground(x + a[i * 3] * s, z + a[i * 3 + 2] * s) - y + 0.7) / s;
        this.pos.needsUpdate = true;
        this.mesh.position.set(x, y, z);
        this.mesh.scale.setScalar(s);
        if (!this.mesh.parent) scene.add(this.mesh);
      }
    }
    this.mesh.visible = this.uA.value > 0.001;
  }
}
