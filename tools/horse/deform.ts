// The horse's skin as he goes (order 2.8, the polish): plays a gait (the walk unless told) on the
// skinned body, the near level, and measures what a smooth real horse's leg
// would not do. Shared by the game (the motion) and the horse's clean room
// (the body, its skin weights), so the numbers are the same on both sides.
//
//   node tools/horse/deform.ts [--gait walk|trot|canter|gallop] [--strides 2] [--json out.json] [--worst] [--dir <folder of the three bodies>]
//
// --worst: under each failing line, where its worst stretched and worst squashed edges are at rest and what bones
// carry their ends (for finding a fault in the weights).
//
// It moves him on the flat at the gait's own pace, 960 steps a second, as
// the game poses him (the gait model's step, then the body's pose; every
// sixteenth step is a 60 Hz frame, for the skin's own numbers), and skins every
// vertex as the shader does (linear blend, three's own
// `applyBoneTransform`). Each region is a run of the leg, the shoulder, the
// haunch or the neck, named by the bone its vertices follow most; a joint is
// the vertices shared between two bones. For each, over the measured strides:
//
//   stretch / squash  how much longer or shorter an edge of the skin is than
//       at rest: the largest of all its edges and frames (and the 99th part).
//       Between joints a bone does not bend, so its skin barely does.
//   radius  at a joint, how far its vertices stand off the joint's two bones
//       (the line from the upper bone's head through the joint to the lower
//       bone's end), against the rest: the mean of the ring at its lowest
//       frame. A collapsing joint and a candy wrapper both shrink it; the
//       volume goes as its square.
//   skin jerk  the second difference of each vertex from frame to frame, in
//       the frame of the bone it follows most (mm a frame squared): a vertex
//       moving with its bone has none; skin bouncing over it, or a muscle
//       popping, has it. The 99th part of the region's vertices and frames.
//   pop  a step in a vertex's pace in the body's frame (mm/s): its second
//       difference less the mean of the steps either side of it, over the
//       step's time. The motion is played for this at 960 steps a second, so
//       that a smooth swing, however quick, reads near nothing (its part
//       falls as the cube of the step, a bend that changes at a point as the
//       step) while a corner in it keeps its size (a pace that changes in an
//       instant changes in any step). The largest.
//   angle pop  the same for each joint's angle (rad/s): a kink in the motion
//       itself (a curve read straight between its points, a seam, a leg that
//       straightens for one frame).
//
// Each number has a limit a smooth real horse's leg keeps, in LIMITS below;
// a line reads FAIL with the numbers over it. The tool exits 1 when any does.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GAIT_TABLE, Gait, setGaitSource, type GaitSource } from '../../src/actors/gait.ts';
import { GAIT_FILES, HORSE_FILES, HorseBody } from '../../src/actors/horse-body.ts';
import { parseHorseGlb, type HorseGlb } from '../../src/actors/horse-glb.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const opt = (n: string, d: string): string => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const STRIDES = Number(opt('strides', '2'));
const JSON_OUT = opt('json', '');
const GAIT = opt('gait', 'walk');
const WORST = args.includes('--worst');
const DIR = opt('dir', join(root, 'public/horse'));
const DT = 1 / 60;
const SUB = 16, HDT = DT / SUB;

/**
 * The limits a smooth real horse's leg keeps.
 *  - Skin over a joint stretches on the outside of the bend and folds on the inside: a quarter either way is a
 *    horse's knee or hock folded in the swing. Between joints the bone does not bend, and the skin moves no more
 *    than the muscle under it slides: 8%.
 *  - A joint keeps its girth: the ring around it stands at least 0.9 of its rest distance off the bones (0.81 of
 *    its volume). A horse's knee folded to the full is no thinner than it is straight.
 *  - Skin that follows its bone moves with it: in the bone's own frame, half a millimetre a frame squared at most
 *    between joints (a muscle's slide in a walk). Over a joint the skin is carried between two bones turning at
 *    the joint's own rate: a knee turns through about a radian in a fifth of a second, which moves a vertex 5 cm
 *    off it by about 2.5 mm a frame squared at the most.
 *  - Nothing pops: no vertex changes its pace in an instant by more than 30 mm/s (half a millimetre's lurch in a
 *    60 Hz frame), and no joint by more than 0.3 rad/s. A real knee folding a radian and a quarter in a quarter of a
 *    second, smoothly, reads under a thousandth of a rad/s by this measure at 960 steps a second, and a hoof
 *    swinging 20 cm under a mm/s; a leg that straightens for a frame reads hundreds of rad/s.
 */
const LIMITS = { stretchJoint: 0.25, squashJoint: 0.25, stretchBone: 0.08, squashBone: 0.08, radius: 0.9, jerkBone: 0.5, jerkJoint: 2.5, pop: 30, anglePop: 0.3 };

// ---------------------------------------------------------------- the body and the walk, as the game has them
const files: HorseGlb[] = HORSE_FILES.map((name) => {
  const bytes = readFileSync(join(DIR, name));
  return parseHorseGlb(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
});
GAIT_FILES.forEach((file, i) => setGaitSource(i + 1, JSON.parse(readFileSync(join(root, 'public', file), 'utf8')) as GaitSource));
const body = new HorseBody(files, null);
new THREE.Scene().add(body.root);
const mesh = body.mesh;
const geo = mesh.geometry;
const pos = geo.getAttribute('position');
const si = geo.getAttribute('skinIndex');
const sw = geo.getAttribute('skinWeight');
const index = geo.getIndex()!;
const N = pos.count;
const bones = body.bones;
const nameOf = (i: number): string => bones[i].name;
const bi = (n: string): number => bones.findIndex((b) => b.name === n);

// ---------------------------------------------------------------- regions: by the bone a vertex follows most, and joints by the two it shares
const top2 = new Int32Array(N * 2);
const topW = new Float32Array(N * 2);
for (let v = 0; v < N; v++) {
  const w = [0, 1, 2, 3].map((k) => [si.getComponent(v, k), sw.getComponent(v, k)]).sort((a, b) => b[1] - a[1]);
  top2[v * 2] = w[0][0]; top2[v * 2 + 1] = w[1][0];
  topW[v * 2] = w[0][1]; topW[v * 2 + 1] = w[1][1];
}
interface Region { name: string; joint: boolean; verts: number[]; line?: [number, number, number] }
const regions: Region[] = [];
const SIDES = [['L', 'left'], ['R', 'right']] as const;
const SHARE = 0.15;
const jointOf = (a: string, b: string, name: string, line: [string, string, string]): void => {
  // a joint's helper bone (h_<lower bone>: horse-glb.ts) is the joint itself: the skin it carries, with either bone
  // or alone, is the joint's skin
  const A = bi(a), B = bi(b), H = bi('h_' + b);
  const verts: number[] = [];
  for (let v = 0; v < N; v++) {
    const p = top2[v * 2], q = top2[v * 2 + 1];
    if (topW[v * 2 + 1] < SHARE) continue;
    if ((p === A && q === B) || (p === B && q === A)) verts.push(v);
    else if (H >= 0 && ((p === H && (q === A || q === B)) || (q === H && (p === A || p === B)))) verts.push(v);
  }
  if (H >= 0) for (let v = 0; v < N; v++) if (top2[v * 2] === H && topW[v * 2 + 1] < SHARE) verts.push(v);
  if (verts.length) regions.push({ name, joint: true, verts, line: [bi(line[0]), bi(line[1]), bi(line[2])] });
};
const boneOf = (names: string[], name: string): void => {
  const set = new Set(names.map(bi));
  const verts: number[] = [];
  for (let v = 0; v < N; v++) if (set.has(top2[v * 2]) && topW[v * 2] >= 1 - SHARE) verts.push(v);
  if (verts.length) regions.push({ name, joint: false, verts });
};
for (const [s, side] of SIDES) {
  const f = (b: string): string => b + '_' + s;
  jointOf('spine5', f('scapula'), `${side} fore, withers to blade`, ['spine4', 'spine5', f('scapula')]);
  boneOf([f('scapula')], `${side} fore, shoulder`);
  jointOf(f('scapula'), f('humerus'), `${side} fore, point of shoulder`, [f('scapula'), f('humerus'), f('radius')]);
  boneOf([f('humerus')], `${side} fore, upper arm`);
  jointOf(f('humerus'), f('radius'), `${side} fore, elbow`, [f('humerus'), f('radius'), f('cannon_f')]);
  boneOf([f('radius')], `${side} fore, forearm`);
  jointOf(f('radius'), f('cannon_f'), `${side} fore, knee`, [f('radius'), f('cannon_f'), f('pastern_f')]);
  boneOf([f('cannon_f')], `${side} fore, cannon`);
  jointOf(f('cannon_f'), f('pastern_f'), `${side} fore, fetlock`, [f('cannon_f'), f('pastern_f'), f('hoof_f')]);
  boneOf([f('pastern_f')], `${side} fore, pastern`);
  jointOf('spine1', f('hip'), `${side} hind, croup to hip`, ['spine2', 'spine1', f('hip')]);
  boneOf([f('hip')], `${side} hind, haunch`);
  jointOf(f('hip'), f('femur'), `${side} hind, hip joint`, [f('hip'), f('femur'), f('tibia')]);
  boneOf([f('femur')], `${side} hind, thigh`);
  jointOf(f('femur'), f('tibia'), `${side} hind, stifle`, [f('femur'), f('tibia'), f('cannon_h')]);
  boneOf([f('tibia')], `${side} hind, gaskin`);
  jointOf(f('tibia'), f('cannon_h'), `${side} hind, hock`, [f('tibia'), f('cannon_h'), f('pastern_h')]);
  boneOf([f('cannon_h')], `${side} hind, cannon`);
  jointOf(f('cannon_h'), f('pastern_h'), `${side} hind, fetlock`, [f('cannon_h'), f('pastern_h'), f('hoof_h')]);
  boneOf([f('pastern_h')], `${side} hind, pastern`);
}
jointOf('spine5', 'neck1', 'neck, root', ['spine4', 'spine5', 'neck1']);
for (let k = 1; k < 4; k++) jointOf('neck' + k, 'neck' + (k + 1), `neck, joint ${k}`, ['neck' + k, 'neck' + (k + 1), k < 3 ? 'neck' + (k + 2) : 'head']);
boneOf(['neck1', 'neck2', 'neck3', 'neck4'], 'neck, between joints');

// edges, each once, with both ends in a region
const edges: number[] = [];
{
  const seen = new Set<number>();
  for (let t = 0; t < index.count; t += 3) {
    const a = index.getX(t), b = index.getX(t + 1), c = index.getX(t + 2);
    for (const [p, q] of [[a, b], [b, c], [c, a]]) {
      const lo = Math.min(p, q), hi = Math.max(p, q), key = lo * N + hi;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push(lo, hi);
    }
  }
}
const inRegion = new Int32Array(N).fill(-1);
regions.forEach((r, k) => { for (const v of r.verts) inRegion[v] = k; });
const regionEdges: number[][] = regions.map(() => []);
for (let e = 0; e < edges.length; e += 2) {
  const a = inRegion[edges[e]], b = inRegion[edges[e + 1]];
  if (a >= 0 && a === b) regionEdges[a].push(e);
}

// ---------------------------------------------------------------- skinning, as the shader does it
const restP = new Float32Array(N * 3);
for (let v = 0; v < N; v++) { restP[v * 3] = pos.getX(v); restP[v * 3 + 1] = pos.getY(v); restP[v * 3 + 2] = pos.getZ(v); }
const _v = new THREE.Vector3();
const _inv = new THREE.Matrix4();
const _m = new THREE.Matrix4();
function skin(out: Float32Array): void {
  // in the horse's own frame (body.root's), so his travel is not in it
  _inv.copy(body.root.matrixWorld).invert();
  _m.multiplyMatrices(_inv, mesh.matrixWorld);
  for (let v = 0; v < N; v++) {
    mesh.getVertexPosition(v, _v);
    _v.applyMatrix4(_m);
    out[v * 3] = _v.x; out[v * 3 + 1] = _v.y; out[v * 3 + 2] = _v.z;
  }
}
const boneHead = (b: number, out: THREE.Vector3): THREE.Vector3 => out.setFromMatrixPosition(bones[b].matrixWorld).applyMatrix4(_inv);
const restHead = (b: number): THREE.Vector3 => {
  // the rest pose: the bone's inverse bind matrix's inverse
  const m = mesh.skeleton.boneInverses[b].clone().invert();
  return new THREE.Vector3().setFromMatrixPosition(m);
};
/** distance from p to the polyline a-b-c */
const _ab = new THREE.Vector3(), _ap = new THREE.Vector3(), _q = new THREE.Vector3();
function segDist(p: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3): number {
  _ab.subVectors(b, a); _ap.subVectors(p, a);
  const t = Math.min(1, Math.max(0, _ap.dot(_ab) / Math.max(1e-12, _ab.lengthSq())));
  return _q.copy(a).addScaledVector(_ab, t).distanceTo(p);
}
const lineDist = (p: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3): number => Math.min(segDist(p, a, b), segDist(p, b, c));

// ---------------------------------------------------------------- walk him and keep every frame
const row = GAIT_TABLE.find((r) => r.name === GAIT)!;
if (!row) throw new Error('no gait ' + GAIT);
const joints = regions.filter((r) => r.joint);
const FROM = 3;
const angleNow = (h: THREE.Vector3[]): number[] => joints.map((r) => {
  const [a, b, c] = r.line!;
  // signed, about the body's side-to-side axis (the legs' and the neck's hinge as he walks straight): an angle
  // without its sign folds back at straight, and a joint passing through straight would read as a corner
  const u = new THREE.Vector3().subVectors(h[b], h[a]), w = new THREE.Vector3().subVectors(h[c], h[b]);
  return Math.atan2(new THREE.Vector3().crossVectors(u, w).x, u.dot(w));
});
/** play him at a gait's own pace and keep every step (and every sixteenth as a 60 Hz frame) */
function play(row: (typeof GAIT_TABLE)[number]) {
  const g = new Gait(body.rig);
  const frames: Float32Array[] = [];
  const locals: Float32Array[] = [];
  const heads: THREE.Vector3[][] = [];
  const angles: number[][] = [];
  const hiFrames: Float32Array[] = [];
  const hiAngles: number[][] = [];
  let z = 0;
  let started = -1;
  for (let n = 0; g.phase < FROM + STRIDES && n < 400000; n++) {
    const dist = row.speed * HDT;
    z += dist;
    g.step({ dt: HDT, x: 0, y: 0, z, yaw: 0, speed: row.speed, dist, turn: 0, ground: () => 0, pitch: 0 });
    body.poseBones(g, { dt: HDT, x: 0, y: 0, z, yaw: 0, pitch: 0, clock: n * HDT });
    if (g.phase < FROM - 2 / 60) continue;
    if (started < 0) started = n;
    const p = new Float32Array(N * 3);
    skin(p);
    hiFrames.push(p);
    hiAngles.push(angleNow(bones.map((_, b) => boneHead(b, new THREE.Vector3()))));
    if ((n - started) % SUB) continue;
    frames.push(p);
    // each vertex in the frame of the bone it follows most
    const loc = new Float32Array(N * 3);
    const binv = bones.map((b) => new THREE.Matrix4().copy(b.matrixWorld).invert().multiply(body.root.matrixWorld));
    for (let v = 0; v < N; v++) {
      _v.set(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]).applyMatrix4(binv[top2[v * 2]]);
      loc[v * 3] = _v.x; loc[v * 3 + 1] = _v.y; loc[v * 3 + 2] = _v.z;
    }
    locals.push(loc);
    heads.push(bones.map((_, b) => boneHead(b, new THREE.Vector3())));
    angles.push(hiAngles[hiAngles.length - 1]);
  }
  return { frames, locals, heads, angles, hiFrames, hiAngles };
}
/** each region's quickest vertex (mm/s) and each joint's quickest turn (rad/s), in the body's frame */
function speeds(run: ReturnType<typeof play>): { v: number[]; w: number[] } {
  const H = run.hiFrames, n = H.length;
  const v = regions.map((r) => {
    let most = 0;
    for (const vi of r.verts) for (let f = 1; f < n - 1; f++) {
      const sp = Math.hypot(...[0, 1, 2].map((c) => H[f + 1][vi * 3 + c] - H[f - 1][vi * 3 + c])) / (2 * HDT);
      if (sp > most) most = sp;
    }
    return most * 1000;
  });
  const w = joints.map((_, j) => {
    let most = 0;
    for (let f = 1; f < n - 1; f++) most = Math.max(most, Math.abs(run.hiAngles[f + 1][j] - run.hiAngles[f - 1][j]) / (2 * HDT));
    return most;
  });
  return { v, w };
}
const run = play(row);
const { frames, locals, heads, hiFrames, hiAngles } = run;
// a quicker gait's pops are also given against the walk's limits scaled by how much quicker each region moves than
// at the walk (its quickest vertex, its joint's quickest turn), for reading only: every gait is held to the limits
const mine = speeds(run), walkSpeeds = GAIT === 'walk' ? mine : speeds(play(GAIT_TABLE[0]));
const popScale = regions.map((_, k) => (GAIT === 'walk' ? 1 : Math.max(1, mine.v[k] / Math.max(1e-9, walkSpeeds.v[k]))));
const angleScale = joints.map((_, j) => (GAIT === 'walk' ? 1 : Math.max(1, mine.w[j] / Math.max(1e-9, walkSpeeds.w[j]))));
const HF = hiFrames.length;
const F = frames.length;

// ---------------------------------------------------------------- the numbers
const restHeads = bones.map((_, b) => restHead(b));
const pct = (a: number[], q: number): number => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * (s.length - 1)))]; };
interface Line { region: string; joint: boolean; verts: number; stretch: number; squash: number; stretch99: number; squash99: number; radius: number; jerk: number; pop: number; anglePop: number; popLimit: number; anglePopLimit: number; fails: string[] }
const lines: Line[] = [];
const worstOf = new Map<string, string>();
const P = new THREE.Vector3();
regions.forEach((r, k) => {
  // stretch and squash
  const st: number[] = [], sq: number[] = [];
  let worstSt = 0, worstSq = 0, eSt = -1, eSq = -1;
  for (const e of regionEdges[k]) {
    const a = edges[e], b = edges[e + 1];
    const L0 = Math.hypot(restP[a * 3] - restP[b * 3], restP[a * 3 + 1] - restP[b * 3 + 1], restP[a * 3 + 2] - restP[b * 3 + 2]);
    if (L0 < 1e-5) continue;
    for (let f = 1; f < F - 1; f++) {
      const p = frames[f];
      const L = Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]);
      const ratio = L / L0;
      if (ratio >= 1) st.push(ratio - 1); else sq.push(1 - ratio);
      if (ratio - 1 > worstSt) { worstSt = ratio - 1; eSt = e; }
      if (1 - ratio > worstSq) { worstSq = 1 - ratio; eSq = e; }
    }
  }
  // the joint's girth
  let radius = 1;
  if (r.joint) {
    const [a, b, c] = r.line!;
    const rest = r.verts.map((v) => lineDist(P.set(restP[v * 3], restP[v * 3 + 1], restP[v * 3 + 2]), restHeads[a], restHeads[b], restHeads[c]));
    for (let f = 1; f < F - 1; f++) {
      const h = heads[f], p = frames[f];
      let sum = 0, cnt = 0;
      r.verts.forEach((v, i) => {
        if (rest[i] < 0.01) return;
        sum += lineDist(P.set(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]), h[a], h[b], h[c]) / rest[i];
        cnt++;
      });
      if (cnt) radius = Math.min(radius, sum / cnt);
    }
  }
  // skin jerk in the bone's frame, and pops in the body's
  const jerk: number[] = [];
  let pop = 0;
  const d2 = (A: Float32Array[], f: number, v: number): [number, number, number] => [0, 1, 2].map((c) => A[f + 1][v * 3 + c] - 2 * A[f][v * 3 + c] + A[f - 1][v * 3 + c]) as [number, number, number];
  for (const v of r.verts) {
    for (let f = 1; f < F - 1; f++) {
      const [x, y, zz] = d2(locals, f, v);
      jerk.push(Math.hypot(x, y, zz) * 1000);
    }
    for (let f = 3; f < HF - 3; f++) {
      const c0 = d2(hiFrames, f, v), a1 = d2(hiFrames, f - 2, v), b1 = d2(hiFrames, f + 2, v);
      const pv = (Math.hypot(c0[0] - (a1[0] + b1[0]) / 2, c0[1] - (a1[1] + b1[1]) / 2, c0[2] - (a1[2] + b1[2]) / 2) * 1000) / HDT;
      if (pv > pop) pop = pv;
    }
  }
  let anglePop = 0;
  const j = joints.indexOf(r);
  if (j >= 0) {
    const A = hiAngles.map((x) => x[j]);
    const dd = (f: number): number => A[f + 1] - 2 * A[f] + A[f - 1];
    for (let f = 3; f < HF - 3; f++) anglePop = Math.max(anglePop, Math.abs(dd(f) - (dd(f - 2) + dd(f + 2)) / 2) / HDT);
  }
  const L: Line = {
    region: r.name, joint: r.joint, verts: r.verts.length,
    stretch: st.length ? Math.max(...st) : 0, squash: sq.length ? Math.max(...sq) : 0,
    stretch99: pct(st, 0.99), squash99: pct(sq, 0.99), radius, jerk: pct(jerk, 0.99), pop, anglePop,
    popLimit: LIMITS.pop * popScale[k], anglePopLimit: j >= 0 ? LIMITS.anglePop * angleScale[j] : LIMITS.anglePop, fails: [],
  };
  if (WORST) {
    const end = (v: number): string => '(' + [0, 1, 2].map((c) => restP[v * 3 + c].toFixed(3)).join(', ') + ') '
      + [0, 1, 2, 3].map((c) => [nameOf(si.getComponent(v, c)), sw.getComponent(v, c)] as [string, number]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).map((x) => x[0] + ' ' + x[1].toFixed(2)).join(' ');
    const show = (e: number): string => e < 0 ? '-' : end(edges[e]) + '  --  ' + end(edges[e + 1]);
    worstOf.set(r.name, '      stretch ' + show(eSt) + '\n      squash  ' + show(eSq));
  }
  const lim = LIMITS;
  if (L.stretch > (r.joint ? lim.stretchJoint : lim.stretchBone)) L.fails.push('stretch');
  if (L.squash > (r.joint ? lim.squashJoint : lim.squashBone)) L.fails.push('squash');
  if (r.joint && L.radius < lim.radius) L.fails.push('radius');
  if (L.jerk > (r.joint ? lim.jerkJoint : lim.jerkBone)) L.fails.push('skin jerk');
  if (L.pop > lim.pop) L.fails.push('pop');
  if (r.joint && L.anglePop > lim.anglePop) L.fails.push('angle pop');
  lines.push(L);
});

const f2 = (v: number): string => v.toFixed(2);
console.log(`deform: the ${GAIT}, ${STRIDES} strides, ${F} frames at 60 Hz, ${N} vertices; limits: stretch/squash ${LIMITS.stretchJoint} at a joint, ${LIMITS.stretchBone} between; radius ${LIMITS.radius}; skin jerk ${LIMITS.jerkJoint} / ${LIMITS.jerkBone} mm; pop ${LIMITS.pop} mm/s; angle pop ${LIMITS.anglePop} rad/s (at ${SUB * 60} steps a second)`);
for (const L of lines) {
  const ok = L.fails.length === 0;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${L.region.padEnd(31)} stretch ${f2(L.stretch)} (${f2(L.stretch99)})  squash ${f2(L.squash)} (${f2(L.squash99)})  ${L.joint ? `radius ${f2(L.radius)}` : '           '}  skin jerk ${L.jerk.toFixed(2).padStart(5)} mm  pop ${L.pop.toFixed(1).padStart(6)} mm/s${GAIT === 'walk' ? '' : ` (scaled ${L.popLimit.toFixed(0)})`}${L.joint ? `  angle pop ${L.anglePop.toFixed(2).padStart(6)} rad/s${GAIT === 'walk' ? '' : ` (scaled ${L.anglePopLimit.toFixed(2)})`}` : ''}${ok ? '' : '   over: ' + L.fails.join(', ')}`);
  if (WORST && !ok) console.log(worstOf.get(L.region));
}
const failed = lines.filter((L) => L.fails.length).length;
console.log(`deform: ${lines.length - failed} of ${lines.length} regions within their limits`);
const popsOver = (rel: boolean): number => lines.filter((L) => L.pop > (rel ? L.popLimit : LIMITS.pop) || (L.joint && L.anglePop > (rel ? L.anglePopLimit : LIMITS.anglePop))).length;
const worst = (f: (L: Line) => number): number => Math.max(...lines.map(f));
// The whole hide: every edge of his coat (the mask's kind 1), in a region or not, over the stride. The regions above
// are cut by which bones carry a vertex, so two bodies weighted differently are not cut alike; this line is the same
// edges whatever carries them, for setting one weighting beside another.
{
  const kind = geo.getAttribute('aColor');
  const all: number[] = [];
  let over = 0, count = 0;
  for (let e = 0; e < edges.length; e += 2) {
    const a = edges[e], b = edges[e + 1];
    if (kind.getW(a) < 0.9 || kind.getW(b) < 0.9) continue;
    const L0 = Math.hypot(restP[a * 3] - restP[b * 3], restP[a * 3 + 1] - restP[b * 3 + 1], restP[a * 3 + 2] - restP[b * 3 + 2]);
    if (L0 < 1e-5) continue;
    let most = 0;
    for (let f = 1; f < F - 1; f++) {
      const q = frames[f];
      most = Math.max(most, Math.abs(Math.hypot(q[a * 3] - q[b * 3], q[a * 3 + 1] - q[b * 3 + 1], q[a * 3 + 2] - q[b * 3 + 2]) / L0 - 1));
    }
    all.push(most);
    count++;
    if (most > LIMITS.stretchJoint) over++;
  }
  all.sort((x, y) => x - y);
  const at = (q: number): string => (all.length ? all[Math.min(all.length - 1, Math.floor(q * all.length))] : 0).toFixed(2);
  console.log(`deform: the whole hide, ${count} edges: an edge's most stretch or squash is ${at(0.5)} at the middle, ${at(0.9)} at 9 in 10, ${at(0.99)} at 99 in 100, ${at(0.999)} at 999 in 1000, ${all.length ? all[all.length - 1].toFixed(2) : '0'} at the worst; ${over} over ${LIMITS.stretchJoint} (${((100 * over) / Math.max(1, count)).toFixed(1)}%)`);
}
console.log(`deform: pops: worst ${worst((L) => L.pop).toFixed(1)} mm/s, ${worst((L) => L.anglePop).toFixed(2)} rad/s; ${popsOver(false)} regions over the walk's limits` +
  (GAIT === 'walk' ? '' : `, ${popsOver(true)} over the limits scaled by each region's speed (worst ${worst((L) => L.pop / L.popLimit).toFixed(2)} and ${worst((L) => (L.joint ? L.anglePop / L.anglePopLimit : 0)).toFixed(2)} of them)`));
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify({ limits: LIMITS, frames: F, lines }, null, 1) + '\n');
process.exit(failed ? 1 : 0);
