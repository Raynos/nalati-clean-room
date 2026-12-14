// The inside of your yurt (order 5.8a, pass 2): what stands behind the "Your Yurt" panel while it is open. The room
// is one piece built in Blender (tools/camp/blender/inside.py, public/camp/inside-<level>.bin, fetched the first
// time the panel opens, never at the game's start): the lattice and its felt, the band, the roof poles up to the
// crown's ring, the floor's rugs, the hearth and its cauldron, the chests and quilts at the place of honour, the bed,
// the table, the tack rail and the door. Every face looks inward and the sky in the ring is the piece's own, so the
// room is closed: it is drawn last over a cleared depth, and nothing of the world outside (grass, ground, the rider
// at the door) shows in it.
//
// Its light is its own, worked out in the yurt's frame, since the world's sun and shadow maps know nothing of a
// room: the sky through the ring (each place lit by how much of the opening it sees, baked), the sun's shaft through
// the ring falling where the hour puts it, the hearth's fire (baked the same way), and a little of each thrown back
// by the room. The world is held while a panel is open, so the fire's flicker and the eye's slow turn run on this
// file's own clock.
import * as THREE from 'three';
import { parseCamp } from '../world/camp-kit.ts';
import { unpacked } from '../core/packed.ts';
import { G } from '../gfx/globals.ts';
import { col } from '../gfx/materials.ts';

/** as the yurt outside is sized (home-view.ts) */
const SCALE = 2.8 / 3;
/** inside.py's own measures: the crown's height, the ring's radius, the hearth */
const TOP = 3.4, RING = 0.672, HEARTH = [0, 0.3, 0.15];
/** inside.py's materials, in its order */
const PALETTE = [
  0xcfc4a8, // felt
  0xb3a78e, // the roof's felt
  0x7a2a1c, // lattice
  0x7c2418, // roof pole
  0x5a2e1c, // crown
  0x8e2620, // band
  0x8a7a5e, // floor felt
  0x8a2420, // rug
  0x7a5632, // wood
  0x46301e, // dark wood
  0xa02c22, // red cloth
  0x25477e, // blue cloth
  0xd8cfb6, // cream cloth
  0x1c1a19, // iron
  0xff7a22, // ember
  0x77736b, // stone
  0xc8983c, // brass
  0x2a4a8c, // door
  0x8a2a22, // chest
  0xc8922e, // ochre
  0xffffff, // sky
];

const VERT = /* glsl */ `
  attribute vec4 aBake;
  varying vec3 vP;
  varying vec3 vN;
  varying vec2 vUv;
  varying vec4 vBake;
  void main() {
    vP = position;
    vN = normal;
    vUv = uv;
    vBake = aBake;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

const FRAG = /* glsl */ `
  uniform sampler2D uNoiseTex;
  uniform vec3 uPal[21];
  uniform vec3 uSky;      // the sky's light in the ring
  uniform vec3 uSun;      // the sun's (or the moon's), nothing when it is down
  uniform vec3 uSunL;     // where it stands, in the yurt's frame
  uniform vec3 uEye;      // the eye, in the yurt's frame
  uniform float uFire;
  uniform float uT;
  varying vec3 vP;
  varying vec3 vN;
  varying vec2 vUv;
  varying vec4 vBake;
  const float TOP = ${TOP.toFixed(3)};
  const float RING = ${RING.toFixed(3)};
  const vec3 HEARTH = vec3(${HEARTH.map((v) => v.toFixed(3)).join(', ')});
  float nz(vec2 p) { return texture2D(uNoiseTex, p).g; }
  // a diamond in each cell of a band or a rug: 0 at its middle, 1 at its corners
  float diamond(vec2 p) { vec2 q = abs(fract(p) - 0.5) * 2.0; return q.x + q.y; }
  void main() {
    float m = floor(vBake.g * 255.0 + 0.5);
    vec3 N = normalize(vN);
    vec3 alb = uPal[int(m)];
    float mot = nz(vUv * 0.33) * 0.6 + nz(vUv * 1.7 + 0.37) * 0.4;
    float glow = 0.0;
    float shine = 0.0;
    if (m < 1.5) {
      // felt: mottled, smoked toward the crown, the floor's dust at the wall's foot
      alb *= 0.86 + 0.22 * mot;
      alb = mix(alb, alb * vec3(0.62, 0.55, 0.47), smoothstep(1.9, 3.3, vP.y) * 0.75);
      alb = mix(alb, alb * vec3(0.8, 0.74, 0.66), (1.0 - smoothstep(0.0, 0.5, vP.y)) * 0.6);
    } else if (m < 2.5) {
      // the lattice's slats: painted red, worn to the wood, a rawhide tie at each crossing
      float tie = step(0.86, fract(vUv.y / 0.3));
      alb *= 0.8 + 0.3 * nz(vec2(vUv.x * 9.0, vUv.y * 0.7));
      alb = mix(alb, vec3(0.62, 0.5, 0.36), tie * 0.8);
    } else if (m < 4.5) {
      // the roof poles and the crown: red paint, banded dark and ochre at the foot where they are tied
      alb *= 0.82 + 0.26 * nz(vec2(vUv.x * 7.0, vUv.y * 0.6));
      float foot = (1.0 - smoothstep(1.7, 2.05, vP.y)) * step(m, 3.5);
      alb = mix(alb, mix(vec3(0.62, 0.42, 0.1), vec3(0.06, 0.05, 0.05), step(0.5, fract(vP.y * 9.0))), foot * 0.85);
    } else if (m < 5.5) {
      // the woven band: a row of diamonds, cream on red with a blue heart, between two edge lines
      float v = vUv.y;
      float d = diamond(vec2(vUv.x / 0.27, 0.0) + vec2(0.0, (v - 0.5) * 0.78 + 0.5));
      vec3 c = alb;
      c = mix(c, vec3(0.78, 0.72, 0.56), step(d, 0.78) * step(0.5, d));
      c = mix(c, vec3(0.09, 0.16, 0.36), step(d, 0.3));
      float edge = step(abs(abs(v - 0.5) - 0.41), 0.035);
      c = mix(c, vec3(0.78, 0.72, 0.56), edge);
      c = mix(c, vec3(0.62, 0.42, 0.1), step(0.47, abs(v - 0.5)));
      alb = c * (0.84 + 0.22 * mot);
    } else if (m < 6.5) {
      alb *= 0.8 + 0.3 * mot;
    } else if (m < 7.5) {
      // the felt rug: two colours changed about from cell to cell, each horned diamond outlined in cream
      vec2 p = vUv / 0.46;
      vec2 cell = floor(p);
      float flip = mod(cell.x + cell.y, 2.0);
      float d = diamond(p);
      float horn = step(d, 0.62);
      vec3 a = alb, b = vec3(0.1, 0.17, 0.34);
      vec3 c = mix(mix(a, b, flip), mix(b, a, flip), horn);
      c = mix(c, vec3(0.74, 0.68, 0.52), step(abs(d - 0.66), 0.045));
      c = mix(c, vec3(0.62, 0.42, 0.1), step(d, 0.16));
      alb = c * (0.82 + 0.26 * mot);
    } else if (m < 9.5 || (m > 16.5 && m < 18.5)) {
      // wood, bare and painted (the door and the chests): grain, and on the chests a line of ochre studs
      float grain = nz(vec2(vUv.x * 3.0, vUv.y * 0.2));
      alb *= 0.78 + 0.36 * grain;
      if (m > 17.5) {
        float d = diamond(vUv / 0.16);
        alb = mix(alb, vec3(0.62, 0.42, 0.1), step(d, 0.34) * 0.9);
        alb = mix(alb, vec3(0.09, 0.16, 0.36), step(abs(d - 0.62), 0.06) * 0.8);
      }
    } else if (m < 12.5 || (m > 18.5 && m < 19.5)) {
      // cloth: quilts and felts, stitched in lines
      alb *= 0.84 + 0.22 * mot;
      alb *= 1.0 - 0.14 * step(0.9, fract(vUv.x / 0.11));
    } else if (m < 13.5) {
      alb *= 0.7 + 0.5 * mot;
      shine = 0.35;
    } else if (m < 14.5) {
      // the coals: a bed that breathes
      float n = nz(vP.xz * 1.9 + uT * 0.02) * 0.6 + nz(vP.xz * 4.3 - uT * 0.03) * 0.4;
      glow = (0.35 + 1.5 * smoothstep(0.35, 0.8, n)) * (0.85 + 0.15 * sin(uT * 2.3 + n * 9.0));
      alb = mix(vec3(0.05, 0.03, 0.03), alb, 0.3);
    } else if (m < 15.5) {
      alb *= 0.72 + 0.4 * nz(vP.xz * 2.3 + vP.y * 1.7);
      alb = mix(alb, vec3(0.05, 0.045, 0.04), (1.0 - smoothstep(0.3, 0.5, length(vP.xz - HEARTH.xz))) * 0.7);
    } else if (m < 16.5) {
      shine = 1.0;
    }
    if (m > 19.5) {
      // the sky in the ring: its own light, brighter to the side the sun stands
      gl_FragColor = vec4(uSky * 1.25 + uSun * 0.08, 1.0);
      return;
    }

    float ao = mix(0.3, 1.0, vBake.a);
    // the sky through the ring
    vec3 toH = vec3(0.0, TOP, 0.0) - vP;
    float dH = length(toH);
    toH /= dH;
    // (the opening is a level disc: what a place gets of it falls with the slant it is seen at)
    float sky = max(dot(N, toH) * 0.7 + 0.3, 0.0) * vBake.r * max(toH.y, 0.0) * 13.5 / (1.6 + dH * dH);
    // the sun's shaft: lit where the line to the sun leaves by the ring
    float shaft = 0.0;
    if (uSunL.y > 0.06) {
      vec2 q = vP.xz + uSunL.xz * ((TOP - vP.y) / uSunL.y);
      shaft = (1.0 - smoothstep(RING * 0.8, RING * 0.98, length(q))) * max(dot(N, uSunL), 0.0) * step(vP.y, TOP - 0.2);
    }
    // the hearth
    vec3 toF = HEARTH - vP;
    float dF = length(toF);
    toF /= dF;
    float flick = 0.84 + 0.1 * sin(uT * 9.1) * sin(uT * 5.3 + 1.7) + 0.06 * sin(uT * 23.0 + vP.y * 3.0);
    float fire = max(dot(N, toF) * 0.65 + 0.35, 0.0) * mix(0.1, 1.0, vBake.b) * 2.6 / (1.0 + dF * dF) * uFire * flick;
    vec3 fireC = vec3(1.0, 0.5, 0.17);
    // what the room throws back: the floor's warm from below, the felt's grey from above
    vec3 back = (uSky * 0.09 + uSun * 0.03 * step(0.06, uSunL.y) + fireC * uFire * 0.04) * mix(vec3(1.0, 0.86, 0.7), vec3(0.9, 0.95, 1.0), N.y * 0.5 + 0.5);
    vec3 light = uSky * sky + uSun * shaft + fireC * fire + back * ao;
    vec3 c = alb * light * mix(0.55, 1.0, ao);
    // brass and iron catch the fire and the ring
    vec3 V = normalize(uEye - vP);
    vec3 R = reflect(-V, N);
    c += shine * (fireC * uFire * pow(max(dot(R, toF), 0.0), 18.0) * 0.9 + uSky * pow(max(dot(R, toH), 0.0), 30.0) * 0.6) * vBake.a;
    c += vec3(1.0, 0.42, 0.1) * glow * (0.7 + 0.5 * uFire);
    gl_FragColor = vec4(c, 1.0);
  }`;

export class YurtInside {
  readonly group = new THREE.Group();
  private mesh: THREE.Mesh | null = null;
  private mat: THREE.ShaderMaterial | null = null;
  private asked = false;
  private t = 0;
  private lite: boolean;
  private ground: (x: number, z: number) => number;
  private eye = new THREE.Vector3();
  private look = new THREE.Vector3();

  constructor(ground: (x: number, z: number) => number, lite: boolean) {
    this.ground = ground;
    this.lite = lite;
    this.group.visible = false;
  }

  /** True while the room is what the lens sees. */
  get shown(): boolean {
    return this.group.visible;
  }

  /**
   * Each frame, the world held or not. `at` is the yurt's place while its panel is open and null otherwise; `dock` is
   * the share of the screen's width the panel's sheet takes at the right (0 when it covers the middle), so the place
   * of honour is framed in what is left.
   */
  update(at: { x: number; z: number; yaw: number } | null, dt: number, cam: THREE.PerspectiveCamera, hour: number, dock = 0): void {
    if (!at) {
      this.group.visible = false;
      return;
    }
    if (!this.asked) {
      this.asked = true;
      void fetch(`${import.meta.env?.BASE_URL ?? '/'}camp/inside-${this.lite ? 'lite' : 'near'}.bin`)
        .then(async (res) => (res.ok ? this.build(await unpacked(res), cam) : undefined))
        .catch(() => undefined);
    }
    if (!this.mesh || !this.mat) return;
    this.t += Math.min(dt, 0.1);
    const g = this.group;
    g.position.set(at.x, this.ground(at.x, at.z) - 0.04, at.z);
    g.rotation.y = at.yaw;
    g.scale.setScalar(SCALE);
    g.visible = true;
    g.updateMatrixWorld(true);

    // the light: the sky in the ring, the sun or the moon down it, the hearth higher as the day goes
    const u = this.mat.uniforms;
    const sun = G.uSunColor.value, amb = G.uAmbSky.value, dir = G.uSunDir.value;
    (u.uSky.value as THREE.Color).setRGB(amb.r * 1.7 + sun.r * 0.16, amb.g * 1.7 + sun.g * 0.16, amb.b * 1.7 + sun.b * 0.16);
    (u.uSun.value as THREE.Color).setRGB(sun.r * 1.15, sun.g * 1.15, sun.b * 1.15);
    // (the sun as high as it stands, but round the room as if the door faced south, as a yurt's does: its patch
    // crosses the place of honour from the morning's side to the evening's, in the eye's sight at every hour)
    const up = Math.min(0.96, Math.max(0, dir.y));
    const az = Math.max(-1.1, Math.min(1.1, (hour - 13) * 0.2));
    const flat = Math.sqrt(1 - up * up);
    (u.uSunL.value as THREE.Vector3).set(Math.sin(az) * flat, up, Math.cos(az) * flat);
    const day = Math.min(1, Math.max(0, (amb.r + amb.g + amb.b) / 1.2));
    u.uFire.value = 1.5 - 0.8 * day;
    u.uT.value = this.t;

    // the eye: a step inside the door at a seated man's height, turning slowly over the place of honour
    const tall = cam.aspect < 1;
    const fov = tall ? 86 : 70;
    const half = Math.atan(Math.tan((fov * Math.PI) / 360) * cam.aspect);
    // (turned to the right by half the sheet's width, so the place of honour stands in the middle of what is left)
    const turn = Math.sin(this.t * 0.13) * 0.11 + Math.atan(Math.tan(half) * dock);
    this.eye.set(0.3, 1.5, 2.3);
    this.look.set(0.3 + Math.sin(Math.PI - turn) * 4, 1.3 + Math.sin(this.t * 0.09) * 0.06, 2.3 + Math.cos(Math.PI - turn) * 4);
    (u.uEye.value as THREE.Vector3).copy(this.eye);
    cam.position.copy(g.localToWorld(this.eye));
    cam.up.set(0, 1, 0);
    cam.lookAt(g.localToWorld(this.look));
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    cam.updateMatrixWorld(true);
  }

  private build(buf: ArrayBuffer, cam: THREE.PerspectiveCamera): void {
    const kit = parseCamp(buf) as unknown as Record<string, Record<string, { pos: Float32Array; nor: Float32Array; uv: Float32Array; col: Uint8Array; idx: Uint32Array } | undefined>>;
    const p = kit[this.lite ? 'lite' : 'near']?.inside ?? kit.lite?.inside ?? kit.near?.inside;
    if (!p) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(p.pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(p.nor, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(p.uv, 2));
    geo.setAttribute('aBake', new THREE.BufferAttribute(p.col, 4, true));
    geo.setIndex(new THREE.BufferAttribute(p.idx, 1));
    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        uNoiseTex: G.uNoiseTex,
        uPal: { value: PALETTE.map((h) => col(h)) },
        uSky: { value: new THREE.Color() },
        uSun: { value: new THREE.Color() },
        uSunL: { value: new THREE.Vector3(0, 1, 0) },
        uEye: { value: new THREE.Vector3() },
        uFire: { value: 1 },
        uT: { value: 0 },
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
      // (drawn with the see-through things, after all of them, though it is solid: the world's smoke and sparks
      // are drawn after the solid things and would stand in the room)
      transparent: true,
      blending: THREE.NoBlending,
    });
    const mesh = new THREE.Mesh(geo, this.mat);
    mesh.frustumCulled = false;
    // last of all, over a cleared depth: the room is closed, so it covers the world that stands in it
    mesh.renderOrder = 9000;
    mesh.onBeforeRender = (renderer, _scene, camera) => {
      if (camera === cam) renderer.clearDepth();
    };
    this.mesh = mesh;
    this.group.add(mesh);
  }
}
