// The herd's body (docs/V2-BUILD.md 7.2, order 2.7): every horse but the
// rider's own is an instance of the one body (horse-body.ts), at the same
// three levels: near inside 25 m, middle to 70 m, far beyond (on the phone
// near inside 7 m, middle to 26 m), a change hidden in a cross-fade of a
// quarter of a second. A herd of any size is one draw a level it has horses
// at, and one more a level for their shadows. A horse is drawn only when he
// or his shadow may be in the lens's view, and he casts only inside the
// shadow map's range: casters go first in each level, and the level's shadow
// draw stops at the last of them.
//
// Where an instance's pose comes from is the gait model's own two ways
// (gait.ts):
//   - a horse of the herd (a model made with plant: false) is looked up. The
//     vertex shader reads his bones from a table baked once, as the game
//     starts: 32 poses a stride of each gait and lead, made by riding the one
//     skeleton through a steady stride of that gait on level ground with the
//     gait model and the body's own leg solve; a round of standing poses (he
//     breathes, an ear turns); and the head going down to graze. He is given
//     two rows and a blend: the pose either side of his stride phase, and
//     across a change of gait the gait he came from.
//   - a horse seen close with a rider up (a model that plants its feet: a
//     rival, a foe's horse) is solved every frame on the one skeleton, as the
//     steed is, and his bones are written to a row of this herd's own
//     texture. So his planted feet hold, he rears and falls, and his seat is
//     where his back is. Past SOLVE_RANGE he is looked up like the herd.
// Either way the shader skins the instance by four bones a vertex, the same
// weights the steed is skinned by.
//
// The light, the coat masks and the long hair are the steed's
// (HORSE_LIGHT_GLSL, HORSE_HAIR_GLSL); coat, points, white and a seed are
// given an instance.

import * as THREE from 'three';
import type { Engine } from '../core/engine.ts';
import { G, GLSL_COMMON, GLSL_LIGHT, GLSL_SHADOW, globalUniforms } from '../gfx/globals.ts';
import { GAIT_TABLE, Gait } from './gait.ts';
import { HORSE_HAIR_GLSL, HORSE_LIGHT_GLSL, HORSE_SKIN, HORSE_SKIN_GLSL, HORSE_WHITE, HorseBody, IDLE_SECS, horseFiles, whiteMark, type HorseCoat } from './horse-body.ts';

/** Poses a stride in the table. */
export const HERD_PHASES = 32;
/** The table's tracks, HERD_PHASES poses each: standing, the gaits and leads, the head going down to graze, and a rear. */
export const TRACK = { idle: 0, walk: 1, trot: 2, canterR: 3, canterL: 4, gallopR: 5, gallopL: 6, head: 7, rear: 8 } as const;
const TRACKS = 9;
/** A horse that plants its feet is solved inside this distance of the lens, m; past it he is looked up. */
export const SOLVE_RANGE = 90;
/** The levels' far edges, m (7.2), and how far past an edge a horse goes before he changes back. */
const NEAR = 25, MID = 70, SLACK = 1.08;
/** The phone's edges: its budget is 1.5 M triangles a frame, and a herd at its own 120 horses was 3 M at the near level (FEEL.md). */
const NEAR_PHONE = 7, MID_PHONE = 26;
/**
 * The phone's herd triangles a frame, its draws and their shadows (order 7.4: the run of 160 at its nearest was
 * 2.1 M with the scene). Over it, the edges come in for the next frame and the farther horses go down a level
 * sooner; well under it they go back out to the phone's own.
 */
const TRIS_PHONE = 420_000;
/** A horse's reach from his place for the view test, m (his body, a little over), and the most his shadow adds. */
const BODY_R = 2.2, SHADOW_R = 9;
const FADE_SECS = 0.25;

const fract = (v: number): number => v - Math.floor(v);
const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
const sstep = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const trackOf = (gait: number, lead: number): number => (gait <= 0 ? TRACK.idle : gait <= 2 ? gait : 3 + (gait - 3) * 2 + (lead > 0 ? 0 : 1));

// ---------------------------------------------------------------- the one skeleton, and the table

let _puppet: HorseBody | null = null;
/** The skeleton every pose of the herd is worked out on (never drawn). */
/** A horse out of the solve longer than this (s) comes back to it on a fresh skeleton: what his legs last did is stale. */
const PUPPET_LAPSE = 0.25;

function puppet(): HorseBody {
  return (_puppet ??= new HorseBody([horseFiles()[0]], null));
}

let _table: Float32Array | null = null;
let _tableTex: THREE.DataTexture | null = null;

/**
 * The baked table: TRACKS * HERD_PHASES poses, a pose 12 numbers a bone (the top three rows of its skin matrix
 * in the body's own frame). Made once.
 */
export function horsePoseTable(): Float32Array {
  if (_table) return _table;
  const b = puppet(), n = b.bones.length, P = HERD_PHASES;
  const data = new Float32Array(TRACKS * P * n * 12);
  const at = (track: number, k: number): number => (track * P + k) * n * 12;
  const still = { dt: 1 / 60, x: 0, y: 0, z: 0, yaw: 0, speed: 0, dist: 0, turn: 0 };
  // standing: a round of the small bones' motion, and the head from where he carries it down to the grass
  {
    const g = new Gait(b.rig);
    for (let i = 0; i < 30; i++) g.step(still);
    for (let k = 0; k < P; k++) {
      b.poseBones(g, { dt: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, head: 0.35, clock: (k / P) * IDLE_SECS });
      b.writeSkin(data, at(TRACK.idle, k));
      b.poseBones(g, { dt: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, head: 0.35 - (1.35 * k) / (P - 1), clock: 0 });
      b.writeSkin(data, at(TRACK.head, k));
    }
    // a rear, from standing to all the way up
    for (let k = 0; k < P; k++) {
      const rear = k / (P - 1);
      for (let i = 0; i < 3; i++) g.step({ ...still, rear, time: 0 });
      b.poseBones(g, { dt: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, head: 0.35, rear, clock: 0 });
      b.writeSkin(data, at(TRACK.rear, k));
    }
  }
  // each gait and lead: three strides to settle, then the fourth, a pose every 32nd of it
  for (let gi = 0; gi < 4; gi++) {
    for (const lead of gi >= 2 ? [1, -1] : [1]) {
      const track = trackOf(gi + 1, lead);
      const g = new Gait(b.rig);
      g.lead = lead;
      const speed = GAIT_TABLE[gi].speed, dist = GAIT_TABLE[gi].stride / P, dt = dist / speed;
      const got = new Uint8Array(P);
      let z = 0;
      for (let i = 0; i < 5 * P; i++) {
        z += dist;
        g.step({ dt, x: 0, y: 0, z, yaw: 0, speed, dist, turn: 0 });
        if (i < 3 * P) continue;
        const k = Math.round(fract(g.phase) * P) % P;
        if (got[k]) continue;
        got[k] = 1;
        b.poseBones(g, { dt, x: 0, y: 0, z, yaw: 0, pitch: 0, head: gi === 3 ? 0.2 : 0.35, clock: 0 });
        b.writeSkin(data, at(track, k));
      }
      if (got.includes(0)) throw new Error(`the herd's table has no pose at every phase of ${GAIT_TABLE[gi].name}`);
    }
  }
  _table = data;
  return data;
}

function tableTexture(): THREE.DataTexture {
  if (_tableTex) return _tableTex;
  const n = puppet().bones.length;
  _tableTex = poseTexture(horsePoseTable(), n * 3, TRACKS * HERD_PHASES);
  return _tableTex;
}

function poseTexture(data: Float32Array, w: number, h: number): THREE.DataTexture {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
  t.minFilter = THREE.NearestFilter;
  t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------- the material

const HERD_SKIN = /* glsl */ `
uniform sampler2D uTable;
uniform sampler2D uSolved;
attribute vec4 skinIndex;
attribute vec4 skinWeight;
attribute vec4 aRows; // table rows: the pose before and after his phase, and the same of the gait he is changing from; or his row of uSolved
attribute vec4 aMix;  // how far between the first pair, between the second, how much of the second pair, and 1 when he is solved
mat4 poseRow(sampler2D t, float row, float bone) {
  ivec2 at = ivec2(int(bone + 0.5) * 3, int(row + 0.5));
  vec4 a = texelFetch(t, at, 0), b = texelFetch(t, at + ivec2(1, 0), 0), c = texelFetch(t, at + ivec2(2, 0), 0);
  return mat4(a.x, b.x, c.x, 0.0, a.y, b.y, c.y, 0.0, a.z, b.z, c.z, 0.0, a.w, b.w, c.w, 1.0);
}
mat4 boneAt(float bone) {
  if (aMix.w > 0.5) return poseRow(uSolved, aRows.x, bone);
  mat4 m = poseRow(uTable, aRows.x, bone);
  if (aMix.x > 0.001) m = m * (1.0 - aMix.x) + poseRow(uTable, aRows.y, bone) * aMix.x;
  if (aMix.z > 0.001) {
    mat4 n = poseRow(uTable, aRows.z, bone);
    if (aMix.y > 0.001) n = n * (1.0 - aMix.y) + poseRow(uTable, aRows.w, bone) * aMix.y;
    m = m * (1.0 - aMix.z) + n * aMix.z;
  }
  return m;
}
mat4 herdSkin() {
  mat4 m = boneAt(skinIndex.x) * skinWeight.x;
  if (skinWeight.y > 0.0) m += boneAt(skinIndex.y) * skinWeight.y;
  if (skinWeight.z > 0.0) m += boneAt(skinIndex.z) * skinWeight.z;
  if (skinWeight.w > 0.0) m += boneAt(skinIndex.w) * skinWeight.w;
  return m;
}`;

const HERD_VERT = /* glsl */ `
${GLSL_COMMON}
attribute vec4 aColor;
attribute vec3 aCoat;
attribute vec3 aPoints;
attribute vec4 aLook; // white mark, seed, flash, speed
attribute vec2 aFade;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec4 vColor;
varying vec3 vCoat;
varying vec3 vPoints;
varying vec4 vLook;
varying vec2 vFade;
varying vec2 vUv;
varying float vRestY;
${HERD_SKIN}
${HORSE_HAIR_GLSL}
void main() {
  mat4 skin = herdSkin();
  vec3 p = (skin * vec4(position, 1.0)).xyz;
  float v = aLook.w;
  // the long hair streams back with his speed and stirs in the wind
  p = horseHair(p, position, aColor, vec4(0.0, min(0.035, v * 0.003), -min(0.13, v * 0.011), 0.012 + 0.012 * uWind.w + min(0.03, v * 0.003)), aLook.y * 40.0);
  mat4 place = modelMatrix * instanceMatrix;
  vec4 wp = place * vec4(p, 1.0);
  vNormal = normalize(mat3(place) * (mat3(skin) * normal));
  vWorld = wp.xyz;
  vColor = aColor;
  vCoat = aCoat;
  vPoints = aPoints;
  vLook = aLook;
  vFade = aFade;
  vUv = uv;
  vRestY = position.y;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const HERD_FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_SHADOW}
${GLSL_LIGHT}
varying vec3 vWorld;
varying vec3 vNormal;
varying vec4 vColor;
varying vec3 vCoat;
varying vec3 vPoints;
varying vec4 vLook;
varying vec2 vFade;
uniform vec3 uWhite;
uniform vec4 uSpirit; // rgb glow colour, a amount (ghost horses)
uniform sampler2D uSkinM;
varying vec2 vUv;
varying float vRestY;
${HORSE_LIGHT_GLSL}
${HORSE_SKIN_GLSL}
void main() {
  if (horseFaded(vFade)) discard;
  if (horseHole(vWorld) > horseGrain()) discard;
  // the skin's tone, shade and the hair's cut-out, as the one body has them (horse-body.ts); a herd goes
  // without the relief and the sheen: one more read of a texture a horse, not three and a shadow
  vec4 skin = texture2D(uSkinM, vUv);
  if (vColor.a > 0.7 && vColor.a < 0.9 && skin.a < 0.5) discard;
  vec3 N = normalize(vNormal);
  if (!gl_FrontFacing) N = -N;
  vec3 alb = horseSkin(horseAlbedo(vColor, vCoat, vPoints, uWhite, vLook.x), vColor, skin, vPoints, 1.0);
  vec3 col = horseLight(alb, vColor, N, vWorld);
  // a blow landed: he flashes white (V1's); a ghost's horse is its glow
  col = mix(col, vec3(2.4, 2.2, 1.9), vLook.z);
  if (uSpirit.a > 0.0) {
    // (Gate 4, B9: a ghost's horse was 72% one flat glow, brighter than the living horses beside it and with no form
    // of its own.) He is lit from within as a pale horse is by the moon: a lit side toward the hour's key and a shade
    // side that meet across the barrel, the belly and the inside of the legs dim, the rim the brightest, the tack and
    // the long hair a step under the coat; the legs go to a flat pale mist toward the hooves, over the cold pool his
    // glow lays on the ground (the fire slots, game.ts)
    float rim = pow(1.0 - saturate(dot(N, normalize(uCamPos - vWorld))), 3.0);
    vec3 K = normalize(vec3(uSunDir.x, max(uSunDir.y, 0.35), uSunDir.z));
    float key = saturate(dot(N, K) * 0.62 + 0.38);
    float ao = mix(0.4, 1.0, smoothstep(-0.8, 0.35, N.y));
    float form = (0.06 + 0.5 * key * key + 0.12 * saturate(N.y)) * ao * mix(0.62, 1.0, step(0.95, vColor.a));
    float mist = 1.0 - smoothstep(0.12, 0.62, vRestY);
    form = mix(form, 0.3, mist * 0.7);
    col = mix(col, uSpirit.rgb * (form + rim * 0.75), uSpirit.a);
  }
  gl_FragColor = vec4(applyHaze(col, vWorld), 1.0);
}`;

const HERD_DEPTH_VERT = /* glsl */ `
${HERD_SKIN}
void main() {
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * (herdSkin() * vec4(position, 1.0));
}`;

// ---------------------------------------------------------------- the herd

/** What a horse of the herd is given besides his stride: V1's QuadAnim has these. */
export interface HerdLook {
  /** -1 grazing .. 1 alert */
  head: number;
  /** into the turn, -1..1 */
  turn: number;
  /** V1's rear (over 0) or buck */
  rear: number;
  /** 0..1 as he falls */
  dead: number;
  /** struck: 0..1 */
  flash: number;
}

interface Level {
  mesh: THREE.InstancedMesh;
  rows: THREE.InstancedBufferAttribute;
  mix: THREE.InstancedBufferAttribute;
  coat: THREE.InstancedBufferAttribute;
  points: THREE.InstancedBufferAttribute;
  look: THREE.InstancedBufferAttribute;
  fade: THREE.InstancedBufferAttribute;
  triangles: number;
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _p = new THREE.Vector3();
const _c = new THREE.Color();
const _vp = new THREE.Matrix4();
const _planes = new Float32Array(24);

/** The lens's six planes (normalised; a point is inside where every plane's sum is over nought). */
function viewPlanes(cam: THREE.Camera): Float32Array {
  _vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  const m = _vp.elements;
  let k = 0;
  for (const row of [0, 1, 2]) for (const s of [1, -1]) {
    const a = m[3] + s * m[row], b = m[7] + s * m[row + 4], c = m[11] + s * m[row + 8], d = m[15] + s * m[row + 12];
    const n = Math.hypot(a, b, c) || 1;
    _planes[k++] = a / n; _planes[k++] = b / n; _planes[k++] = c / n; _planes[k++] = d / n;
  }
  return _planes;
}
/** Whether a ball of radius r at x, y, z reaches into the lens's view. */
function inView(P: Float32Array, x: number, y: number, z: number, r: number): boolean {
  for (let k = 0; k < 24; k += 4) if (P[k] * x + P[k + 1] * y + P[k + 2] * z + P[k + 3] < -r) return false;
  return true;
}

export class HorseHerd {
  /** Add this to the scene: the three levels hang from it. */
  readonly mesh = new THREE.Group();
  readonly material: THREE.ShaderMaterial;
  readonly capacity: number;
  /** The levels, nearest first: each one instanced mesh. */
  readonly levels: Level[] = [];
  /** The near level's far edge, m (7.2's 25; order 3.1's load test moves it, behind its ?runnear probe). */
  near = NEAR;
  /** The middle level's far edge, m. */
  mid = MID;
  /** The herd's triangles a frame at most (the phone's; none elsewhere), and what it drew in the last. */
  budget = Infinity;
  triangles = 0;
  /** the edges as the budget has brought them in, a share of `near` and `mid` */
  private squeeze = 1;
  private n = 0;
  private camera: THREE.Camera | null;
  private shadowRange: number;
  private casting: number[] = [0, 0, 0];
  private order: Int32Array;
  private seen: Uint8Array;
  private shadows: boolean;
  // a horse's own numbers, by slot
  private at: Float32Array; // x, y, z, yaw, scale, pitch, roll
  private rowsOf: Float32Array;
  private mixOf: Float32Array;
  private coatOf: Float32Array;
  private pointsOf: Float32Array;
  private lookOf: Float32Array;
  private seatP: Float32Array;
  private seatQ: Float32Array;
  private level: Int8Array;
  private from: Int8Array;
  private fadeT: Float32Array;
  private fresh: Uint8Array;
  /** how much of each horse is drawn, 0..1 (setShare) */
  private shareOf: Float32Array;
  /**
   * Each horse solved near the lens poses on a skeleton of his own. The solve carries each leg's last poses on (the
   * pace a hoof leaves the ground with, its swing through the air), so one skeleton shared by several horses carried
   * one horse's legs into the next one's and flung a leg metres out (the joust's smeared horse). A horse new to the
   * lens, or new to his place in the herd, starts on a fresh one.
   */
  private puppets: (HorseBody | undefined)[] = [];
  /** The clock when each horse was last solved, s. */
  private puppetAt: Float64Array;
  private solved: Float32Array;
  private solvedTex: THREE.DataTexture;
  private solvedDirty = false;
  private last = -1;
  private bonesN: number;

  constructor(capacity: number, engine: Engine | null, opts: { tack?: boolean; spirit?: THREE.Vector4 } = {}) {
    this.capacity = capacity;
    this.shadows = !!engine;
    this.camera = engine?.camera ?? null;
    this.shadowRange = engine?.quality?.shadowRange ?? Infinity;
    if (engine?.quality?.tier === 'phone') { this.near = NEAR_PHONE; this.mid = MID_PHONE; this.budget = TRIS_PHONE; }
    this.order = new Int32Array(capacity);
    this.seen = new Uint8Array(capacity);
    const files = horseFiles();
    const n = (this.bonesN = files[0].bones.length);
    this.at = new Float32Array(capacity * 7);
    this.rowsOf = new Float32Array(capacity * 4);
    this.mixOf = new Float32Array(capacity * 4);
    this.coatOf = new Float32Array(capacity * 3);
    this.pointsOf = new Float32Array(capacity * 3);
    this.lookOf = new Float32Array(capacity * 4);
    this.seatP = new Float32Array(capacity * 3);
    this.seatQ = new Float32Array(capacity * 4);
    this.level = new Int8Array(capacity);
    this.from = new Int8Array(capacity).fill(-1);
    this.fadeT = new Float32Array(capacity).fill(1);
    this.fresh = new Uint8Array(capacity).fill(1);
    this.shareOf = new Float32Array(capacity).fill(1);
    this.puppetAt = new Float64Array(capacity).fill(-1e9);
    this.solved = new Float32Array(capacity * n * 12);
    this.solvedTex = poseTexture(this.solved, n * 3, capacity);
    const pose = { uTable: { value: tableTexture() }, uSolved: { value: this.solvedTex } };
    this.material = new THREE.ShaderMaterial({
      uniforms: { ...globalUniforms(), ...pose, uSkinM: HORSE_SKIN.uSkinM, uWhite: { value: HORSE_WHITE }, uSpirit: { value: opts.spirit ?? new THREE.Vector4(0, 0, 0, 0) } },
      vertexShader: HERD_VERT,
      fragmentShader: HERD_FRAG,
      side: THREE.DoubleSide,
    });
    const depth = engine
      ? new THREE.ShaderMaterial({ uniforms: pose, vertexShader: HERD_DEPTH_VERT, fragmentShader: `void main() { gl_FragColor = vec4(1.0); }`, side: THREE.DoubleSide, colorWrite: false })
      : null;
    // where his trunk and neck are, for whatever asks whether the lens is inside a horse (tools/gate/lens)
    const bone = (name: string): number[] => files[0].bones.find((b) => b.name === name)!.head;
    const s1 = bone('spine1'), s5 = bone('spine5'), nk = bone('neck1'), hd = bone('head');
    const parts = [[0, s1[1] - 0.22, s1[2], 0, s5[1] - 0.28, s5[2], 0.27, 0.27], [0, nk[1] - 0.1, nk[2], 0, hd[1] - 0.08, hd[2], 0.17, 0.11]];
    for (const f of files) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(f.position, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(f.normal, 3));
      geo.setAttribute('aColor', new THREE.BufferAttribute(f.color, 4));
      geo.setAttribute('uv', new THREE.BufferAttribute(f.uv ?? new Float32Array((f.position.length / 3) * 2), 2));
      geo.setAttribute('skinIndex', new THREE.BufferAttribute(f.joints, 4));
      geo.setAttribute('skinWeight', new THREE.BufferAttribute(f.weights, 4));
      geo.setIndex(new THREE.BufferAttribute(f.index, 1));
      const p = f.marks?.parts ?? { body: f.index.length / 3, tack: 0, reins: 0 };
      // a tacked horse of the herd wears the reins laid to the pommel; a bare one leaves the tack undrawn
      const triangles = p.body + (opts.tack ? p.tack + p.reins : 0);
      geo.setDrawRange(0, triangles * 3);
      const inst = (size: number): THREE.InstancedBufferAttribute => new THREE.InstancedBufferAttribute(new Float32Array(capacity * size), size).setUsage(THREE.DynamicDrawUsage);
      const L = { rows: inst(4), mix: inst(4), coat: inst(3), points: inst(3), look: inst(4), fade: inst(2) };
      geo.setAttribute('aRows', L.rows);
      geo.setAttribute('aMix', L.mix);
      geo.setAttribute('aCoat', L.coat);
      geo.setAttribute('aPoints', L.points);
      geo.setAttribute('aLook', L.look);
      geo.setAttribute('aFade', L.fade);
      const mesh = new THREE.InstancedMesh(geo, this.material, capacity);
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.userData.horseParts = parts;
      this.mesh.add(mesh);
      this.levels.push({ mesh, ...L, triangles });
      const k = this.levels.length - 1;
      if (engine && depth) engine.castShadow(mesh, depth, (proxy) => { (proxy as THREE.InstancedMesh).count = Math.min(this.casting[k], mesh.count); });
    }
  }

  get count(): number {
    return this.n;
  }
  set count(n: number) {
    for (let i = this.n; i < n; i++) this.fresh[i] = 1;
    this.n = n;
  }

  /** Place horse i. `pitch` tilts him to the slope (nose up +). Before setStride. */
  place(i: number, x: number, y: number, z: number, yaw: number, scale = 1, pitch = 0, roll = 0): void {
    const A = this.at, o = i * 7;
    A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = yaw; A[o + 4] = scale; A[o + 5] = pitch; A[o + 6] = roll;
  }

  /** Horse i's coat. A slot given another horse is given his coat, so this also starts him at his level without a fade. */
  setCoat(i: number, look: HorseCoat, seed: number): void {
    _c.set(look.coat);
    this.coatOf.set([_c.r, _c.g, _c.b], i * 3);
    _c.set(look.points);
    this.pointsOf.set([_c.r, _c.g, _c.b], i * 3);
    this.lookOf[i * 4] = whiteMark(look.white ?? 0, seed);
    this.lookOf[i * 4 + 1] = seed;
    this.fresh[i] = 1;
    this.shareOf[i] = 1;
  }

  /** How much of horse i is drawn, 0..1: under 1 it thins out through the screen's pattern (a horse of the Host going
   * out of the world on its run). A slot given a coat is whole again. */
  setShare(i: number, share: number): void {
    this.shareOf[i] = share;
  }

  /**
   * Horse i's pose, from his stride (after the model's step, and after place). A model that plants its feet is
   * solved on the skeleton while he is near the lens; the herd's (plant: false) is looked up in the table.
   */
  setStride(i: number, g: Gait, a: HerdLook, speed = 0): void {
    const A = this.at, o = i * 7;
    const x = A[o], y = A[o + 1], z = A[o + 2], yaw = A[o + 3], scale = A[o + 4], pitch = A[o + 5];
    const seed = this.lookOf[i * 4 + 1];
    const time = G.uTime.value as number;
    this.lookOf[i * 4 + 2] = a.flash;
    this.lookOf[i * 4 + 3] = Math.abs(speed) / scale;
    const R = this.rowsOf, M = this.mixOf, r = i * 4;
    const cam = G.uCamPos.value;
    if (g.plant && Math.hypot(cam.x - x, cam.y - y, cam.z - z) < SOLVE_RANGE) {
      let b = this.puppets[i];
      if (!b || this.fresh[i] || Math.abs(time - this.puppetAt[i]) > PUPPET_LAPSE) b = this.puppets[i] = new HorseBody([horseFiles()[0]], null);
      this.puppetAt[i] = time;
      b.poseBones(g, { dt: 0, x, y, z, yaw, pitch, scale, head: a.head, lean: a.turn, rear: a.rear, dead: a.dead, clock: time + seed * 40 });
      // (the stretch watch's hook, tools/gate/stretch/watch.js: set only in the gate's and the bot's runs)
      (globalThis as { __stretchHorse?: (body: HorseBody, slot: number) => void }).__stretchHorse?.(b, i);
      b.writeSkin(this.solved, i * this.bonesN * 12);
      this.solvedDirty = true;
      b.seat(_p, _q);
      this.seatP.set([_p.x, _p.y, _p.z], i * 3);
      this.seatQ.set([_q.x, _q.y, _q.z, _q.w], i * 4);
      R[r] = i; R[r + 1] = i; R[r + 2] = 0; R[r + 3] = 0;
      M[r] = 0; M[r + 1] = 0; M[r + 2] = 0; M[r + 3] = 1;
      A[o + 6] = 0;
      return;
    }
    // ---- looked up: the pose either side of his phase, and what he is changing from
    const P = HERD_PHASES;
    const idle = time / IDLE_SECS + seed * 7;
    const cyc = (track: number, phase: number, k: number): void => {
      const u = fract(phase) * P, lo = Math.floor(u) % P;
      R[r + k] = track * P + lo; R[r + k + 1] = track * P + ((lo + 1) % P); M[r + (k >> 1)] = u - Math.floor(u);
    };
    const lin = (track: number, u: number, k: number): void => {
      const v = clamp(u, 0, 1) * (P - 1), lo = Math.min(P - 2, Math.floor(v));
      R[r + k] = track * P + lo; R[r + k + 1] = track * P + lo + 1; M[r + (k >> 1)] = v - lo;
    };
    const ch = g.change;
    let blend = 0;
    if (g.gait === 0) cyc(TRACK.idle, idle, 0);
    else cyc(trackOf(g.gait, g.lead), g.phase, 0);
    if (ch.weight > 0.001) {
      if (ch.gait === 0) cyc(TRACK.idle, idle, 2);
      else cyc(trackOf(ch.gait, ch.lead), g.phase, 2);
      blend = ch.weight;
    } else if (a.rear > 0.02) {
      lin(TRACK.rear, a.rear, 2);
      blend = sstep(0, 0.1, a.rear);
    } else if (g.gait === 0) {
      // standing, his head goes down to graze
      const down = (0.35 - a.head) / 1.35;
      if (down > 0.01) { lin(TRACK.head, down, 2); blend = sstep(0, 0.12, down); }
    } else if (ch.slow < 0.999) {
      // a walk slower than the table's is that much of a stand
      cyc(TRACK.idle, idle, 2);
      blend = 1 - ch.slow;
    }
    M[r + 2] = blend;
    M[r + 3] = 0;
    if (blend === 0) { R[r + 2] = R[r]; R[r + 3] = R[r + 1]; M[r + 1] = 0; }
    // far off he falls as one piece
    const over = 1.5 * sstep(0.1, 1, a.dead);
    A[o + 6] = over;
    // the saddle at rest, through his place
    const seat = horseFiles()[0].marks!.seat;
    _e.set(-pitch, yaw, over, 'YXZ');
    _q.setFromEuler(_e);
    _p.set(seat[0], seat[1], seat[2]).multiplyScalar(scale).applyQuaternion(_q);
    this.seatP.set([x + _p.x, y + _p.y + a.dead * 0.24 * scale, z + _p.z], i * 3);
    this.seatQ.set([_q.x, _q.y, _q.z, _q.w], i * 4);
  }

  /** World transform of horse i's saddle, as he was last posed. */
  seat(i: number, pos: THREE.Vector3, quat: THREE.Quaternion): void {
    pos.fromArray(this.seatP, i * 3);
    quat.fromArray(this.seatQ, i * 4);
  }

  /** Sort the horses into their levels by how far the lens is, and hand the frame's numbers to the GPU. */
  commit(): void {
    const cam = G.uCamPos.value, now = G.uTime.value as number;
    const dt = this.last < 0 ? 0 : clamp(now - this.last, 0, 0.1);
    this.last = now;
    const top = this.levels.length - 1;
    const used = [0, 0, 0];
    const A = this.at;
    // the lens's view, for the horses in it (the last frame's lens, as the herd's distances are)
    const planes = this.camera ? viewPlanes(this.camera) : null;
    // how long a horse's shadow can be, by the sun's height
    const shadowLen = Math.min(SHADOW_R, 1.6 / Math.max(0.15, (G.uSunDir.value as THREE.Vector3).y));
    let nCast = 0, nSeen = 0;
    for (let i = 0; i < this.n; i++) {
      const o = i * 7;
      const d = Math.hypot(cam.x - A[o], cam.y - A[o + 1] - 1.2, cam.z - A[o + 2]);
      const casts = this.shadows && d < this.shadowRange + BODY_R;
      const r = (BODY_R + (casts ? shadowLen : 0)) * A[o + 4];
      this.seen[i] = !planes || d < r || inView(planes, A[o], A[o + 1] + 1.2 * A[o + 4], A[o + 2], r) ? (casts ? 2 : 1) : 0;
      if (this.seen[i] === 2) this.order[nCast++] = i;
      const lv = this.level[i];
      const near = this.near * this.squeeze, mid = this.mid * this.squeeze;
      const want = Math.min(top, d < near * (lv === 0 ? SLACK : 1) ? 0 : d < mid * (lv <= 1 ? SLACK : 1) ? 1 : 2);
      if (this.fresh[i]) {
        this.fresh[i] = 0;
        this.level[i] = want;
        this.from[i] = -1;
        this.fadeT[i] = 1;
      } else if (want !== lv && this.fadeT[i] >= 1) {
        this.from[i] = lv;
        this.level[i] = want;
        this.fadeT[i] = 0;
      }
      if (this.fadeT[i] < 1) this.fadeT[i] = Math.min(1, this.fadeT[i] + dt / FADE_SECS);
    }
    // the casters first in each level, so a level's shadow draw is its first few
    for (let i = 0; i < this.n; i++) if (this.seen[i] === 1) this.order[nCast + nSeen++] = i;
    for (let j = 0; j < nCast + nSeen; j++) {
      const i = this.order[j];
      // the one coming in is drawn where the screen's pattern is under its share, the one going where it is over
      // (a horse going out of the world, setShare, is drawn under its own share of the pattern, at one level)
      const t = this.fadeT[i], own = this.shareOf[i];
      this.put(this.level[i], used[this.level[i]]++, i, t * own, 0);
      if (t < 1 && this.from[i] >= 0 && own >= 1) this.put(this.from[i], used[this.from[i]]++, i, 1 - t, 1);
      if (j === nCast - 1) for (let k = 0; k <= top; k++) this.casting[k] = used[k];
    }
    if (!nCast) this.casting.fill(0);
    // the budget: over it the edges come in for the next frame, well under it they go back out
    let tris = 0;
    this.levels.forEach((L, k) => (tris += (used[k] + (this.shadows ? this.casting[k] : 0)) * L.triangles));
    this.triangles = tris;
    if (tris > this.budget) this.squeeze = Math.max(0.15, this.squeeze * 0.75);
    else if (tris < this.budget * 0.7) this.squeeze = Math.min(1, this.squeeze * 1.01);
    this.levels.forEach((L, k) => {
      L.mesh.count = used[k];
      if (!used[k]) return;
      L.mesh.instanceMatrix.needsUpdate = true;
      L.rows.needsUpdate = true;
      L.mix.needsUpdate = true;
      L.coat.needsUpdate = true;
      L.points.needsUpdate = true;
      L.look.needsUpdate = true;
      L.fade.needsUpdate = true;
    });
    if (this.solvedDirty) {
      this.solvedTex.needsUpdate = true;
      this.solvedDirty = false;
    }
  }

  private put(level: number, k: number, i: number, share: number, going: number): void {
    const L = this.levels[level], A = this.at, o = i * 7;
    const over = A[o + 6];
    _e.set(-A[o + 5], A[o + 3], over, 'YXZ');
    _q.setFromEuler(_e);
    _p.set(A[o], A[o + 1] + (over / 1.5) * 0.24 * A[o + 4], A[o + 2]);
    _s.setScalar(A[o + 4]);
    _m.compose(_p, _q, _s);
    _m.toArray(L.mesh.instanceMatrix.array, k * 16);
    const c4 = (src: Float32Array, dst: THREE.InstancedBufferAttribute, size: number): void => {
      const d = dst.array as Float32Array;
      for (let j = 0; j < size; j++) d[k * size + j] = src[i * size + j];
    };
    c4(this.rowsOf, L.rows, 4);
    c4(this.mixOf, L.mix, 4);
    c4(this.coatOf, L.coat, 3);
    c4(this.pointsOf, L.points, 3);
    c4(this.lookOf, L.look, 4);
    const F = L.fade.array as Float32Array;
    F[k * 2] = share;
    F[k * 2 + 1] = going;
  }

  /** Draws this herd costs this frame: one a level that has horses, and one more a level for their shadows. */
  drawCalls(): number {
    let n = 0;
    for (const L of this.levels) if (L.mesh.count > 0) n += this.shadows ? 2 : 1;
    return n;
  }

  /** Horses drawn at each level this frame (one in a cross-fade is in two). */
  levelCounts(): number[] {
    return this.levels.map((L) => L.mesh.count);
  }

  dispose(engine: Engine | null): void {
    for (const L of this.levels) {
      engine?.removeShadow(L.mesh);
      L.mesh.geometry.dispose();
    }
    this.mesh.removeFromParent();
    this.material.dispose();
    this.solvedTex.dispose();
  }
}

/** A horse's look at rest: head carried, nothing else. */
export const herdLook = (): HerdLook => ({ head: 0.35, turn: 0, rear: 0, dead: 0, flash: 0 });
