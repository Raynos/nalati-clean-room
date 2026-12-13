// A beast's skin as it moves (tools/beasts/room: the wolf and its kin). The
// body is put through everything the game shows of it (standing, its three
// gaits, lying, the stalk, gathered to spring, the bite, the howl, fallen),
// each vertex of the hide skinned as the shader skins it, and every edge of
// the hide measured against its length at rest.
//
//   node tools/beasts/deform.ts [wolf wolf-yearling boar sheep] [--worst]
//
// A hide stretches and folds at its joints, so the limits are loose, and they
// are the first pass's own (they hold what it reached, so a later change to
// the rig or the poses that breaks the skin shows): no more than a hundredth
// of the hide's edges longer than STRETCH times or shorter than SQUASH times
// their rest in any show, and no edge more than LONGER m longer than at rest.
// An edge that shuts in the crease of a folded wrist or hock is no fault and
// is not counted. (The locks of fur ride the hide under them and are not
// measured: a lock is rooted at one place.) --worst: where the worst edges are
// at rest and what bones carry their ends.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { beastKind, makeBeast, type BeastFiles, type BeastIn } from '../../src/actors/beast-body.ts';
import { parseBody } from '../../src/actors/skin-body.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const names = args.filter((a) => !a.startsWith('--'));
const WORST = args.includes('--worst');
// (LONGER is the run's: the web of the flank before the stifle is drawn out 8 cm as the hind leg goes back at full
// stretch. It is a wolf's, 0.8 m at the withers: a taller beast is allowed as much more as it is taller.)
const STRETCH = 1.5, SQUASH = 0.38, LONGER = 0.085;

/** what the game shows of a beast: what it is asked for, how fast it goes, how long it is played before it is measured, and for how long */
const SHOWS: [string, Partial<BeastIn>, number, number, number][] = [
  ['stand', {}, 0, 30, 30],
  ['walk', {}, 1.3, 60, 120],
  ['trot', {}, 3.2, 60, 90],
  ['run', {}, 8.2, 60, 90],
  ['alert', { alert: 1 }, 0, 60, 10],
  ['stalk', { crouch: 1 }, 1.0, 90, 90],
  ['gathered', { rear: -1, crouch: 0.25, alert: 0.3, snarl: 1 }, 0, 60, 10],
  ['bite', { act: 1, snarl: 1 }, 0, 30, 10],
  ['leap', { rear: 0.42, act: 0.6, snarl: 1, air: true }, 0, 30, 10],
  ['howl', { howl: 1 }, 0, 90, 10],
  ['lying', { lie: 1 }, 0, 240, 10],
  ['fallen', { dead: 1 }, 0, 120, 10],
];

/** and of the flock's sheep, which hunts nothing: her own gaits, her head down to graze, her head up at a wolf */
const GRAZES: typeof SHOWS = [
  ['stand', {}, 0, 30, 30],
  ['walk', {}, 0.9, 60, 120],
  ['trot', {}, 2.4, 60, 90],
  ['run', {}, 6.0, 60, 90],
  ['alert', { alert: 1 }, 0, 60, 10],
  ['graze', { graze: 1 }, 0, 90, 30],
  ['grazing on', { graze: 1 }, 0.5, 90, 120],
];

/** and of the deer, which grazes and bounds away */
const BROWSES: typeof SHOWS = [
  ['stand', {}, 0, 30, 30],
  ['walk', {}, 1.3, 60, 120],
  ['trot', {}, 3.6, 60, 90],
  ['run', {}, 10.5, 60, 90],
  ['alert', { alert: 1 }, 0, 60, 10],
  ['graze', { graze: 1 }, 0, 90, 30],
  ['grazing on', { graze: 1 }, 0.6, 90, 120],
];

/** and of the ibex, at his own speeds */
const CLIMBS: typeof SHOWS = [
  ['stand', {}, 0, 30, 30],
  ['walk', {}, 1.0, 60, 120],
  ['trot', {}, 2.8, 60, 90],
  ['run', {}, 6.5, 60, 90],
  ['alert', { alert: 1 }, 0, 60, 10],
  ['graze', { graze: 1 }, 0, 90, 30],
  ['grazing on', { graze: 1 }, 0.5, 90, 120],
];

function read(name: string): BeastFiles {
  const bytes = readFileSync(join(ROOT, 'public/bodies', name + '.glb'));
  const file = parseBody(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
  return { kind: beastKind(name), file, more: {} };
}

let bad = 0;
for (const name of names.length ? names : ['wolf', 'wolf-yearling', 'boar', 'leopard', 'sheep', 'deer', 'ibex']) {
  const files = read(name);
  const glb = files.file.glb;
  const longest = LONGER * Math.max(1, (Number(files.file.extras.marks?.height) || 0.8) / 0.8);
  const n = glb.position.length / 3;
  // the hide's edges (mask alpha 1), once each
  const edges: number[] = [];
  const seen = new Set<number>();
  const hide = (v: number): boolean => glb.color[v * 4 + 3] > 0.95;
  for (let i = 0; i < glb.index.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const a = glb.index[i + k], b = glb.index[i + ((k + 1) % 3)];
      if (!hide(a) || !hide(b)) continue;
      const key = Math.min(a, b) * n + Math.max(a, b);
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push(a, b);
    }
  }
  const rest = new Float32Array(edges.length / 2);
  const P = glb.position;
  const len = (X: Float32Array, a: number, b: number): number => Math.hypot(X[a * 3] - X[b * 3], X[a * 3 + 1] - X[b * 3 + 1], X[a * 3 + 2] - X[b * 3 + 2]);
  for (let e = 0; e < rest.length; e++) rest[e] = len(P, edges[e * 2], edges[e * 2 + 1]);
  console.log(`${name}: ${glb.index.length / 3} triangles, ${edges.length / 2} edges of hide`);
  const out = new Float32Array(n * 3);
  const _v = new THREE.Vector3(), _s = new THREE.Vector3(), _m = new THREE.Matrix4();
  for (const [show, ask, speed, lead, frames] of files.kind.name === 'sheep' ? GRAZES : files.kind.name === 'deer' ? BROWSES : files.kind.name === 'ibex' ? CLIMBS : SHOWS) {
    const body = makeBeast(files, null, undefined, 0.3);
    const mesh = body.mesh, bones = mesh.skeleton.bones, inv = mesh.skeleton.boneInverses;
    const dt = 1 / 60;
    let z = 0;
    const ratios: number[] = [];
    let most = 1, least = 1, mostAt = 0, leastAt = 0, longer = 0;
    for (let f = 0; f < lead + frames; f++) {
      z += speed * dt;
      body.pose({ dt, x: 0, y: 0, z, yaw: 0, ...(f < 20 ? {} : ask) });
      if (f < lead) continue;
      const mats = bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, inv[i]));
      for (let v = 0; v < n; v++) {
        if (!hide(v)) continue;
        _v.set(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]);
        _s.set(0, 0, 0);
        for (let k = 0; k < 4; k++) {
          const w = glb.weights[v * 4 + k];
          if (w > 0) _s.addScaledVector(new THREE.Vector3().copy(_v).applyMatrix4(_m.copy(mats[glb.joints[v * 4 + k]])), w);
        }
        out[v * 3] = _s.x; out[v * 3 + 1] = _s.y; out[v * 3 + 2] = _s.z;
      }
      for (let e = 0; e < rest.length; e++) {
        if (rest[e] < 1e-5) continue;
        const r = len(out, edges[e * 2], edges[e * 2 + 1]) / rest[e];
        ratios.push(r);
        if (r > most) { most = r; mostAt = e; }
        longer = Math.max(longer, (r - 1) * rest[e]);
        if (r < least) { least = r; leastAt = e; }
      }
    }
    ratios.sort((a, b) => a - b);
    const hi = ratios[Math.floor(ratios.length * 0.99)], lo = ratios[Math.floor(ratios.length * 0.01)];
    const ok = hi <= STRETCH && lo >= SQUASH && longer <= longest;
    if (!ok) bad++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${show.padEnd(9)} a hundredth of the hide's edges past ${hi.toFixed(2)} and under ${lo.toFixed(2)} of their rest; the worst ${most.toFixed(2)} and ${least.toFixed(2)}, none more than ${(longer * 1000).toFixed(0)} mm longer`);
    if (WORST || !ok) {
      for (const [what, e] of [['stretched', mostAt], ['squashed', leastAt]] as const) {
        const a = edges[e * 2], b = edges[e * 2 + 1];
        const carried = (v: number): string => [0, 1, 2, 3].filter((k) => glb.weights[v * 4 + k] > 0.02).map((k) => `${glb.bones[glb.joints[v * 4 + k]].name} ${glb.weights[v * 4 + k].toFixed(2)}`).join(', ');
        console.log(`       worst ${what}: at (${[0, 1, 2].map((k) => P[a * 3 + k].toFixed(3)).join(', ')}), ${(rest[e] * 1000).toFixed(0)} mm at rest; ends on ${carried(a)} | ${carried(b)}`);
      }
    }
    body.dispose();
  }
}
console.log(bad ? `FAIL ${bad} shows` : 'ok the hide holds through every show');
process.exit(bad ? 1 : 0);
