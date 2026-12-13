// The horse's body (docs/V2-BUILD.md 7.2 and 7.12, order 2.7): the three
// files in public/horse/ that every horse in the game is drawn from. This
// test reads them as the game does and fails when:
//   - a file is not the one tools/horse/room/ built and recorded (7.12: the
//     body came through its scripts, and they can be run again), or the
//     game does not load and wear these files;
//   - a level is not on the shared skeleton (tools/horse/skeleton.json), a
//     vertex has no weight, or a level's triangle count leaves 7.2's (about
//     14,000 near, 4,000 in the middle, 900 far);
//   - 7.1's check fails on this body: each gait ridden for ten strides on the
//     flat and on a 15 degree slope, up and down, on both leads: the footfall
//     order and duty within 0.03 of the table, no leg short of its footfall,
//     planted or in the air, and the part of every planted hoof that is on
//     the ground within 2 cm of where it was set down;
//   - the reins do not run from the bit to the rider's hands at every gait,
//     or to the pommel when he grazes riderless; or the seat leaves the back;
//   - a change of level is not hidden in a cross-fade of a quarter of a
//     second;
//   - sixty horses of the herd cost more than 8 draws, or a horse looked up
//     in the herd's baked table stands far from the same horse solved.
// Run: node tests/horse-body.test.ts

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GAIT_TABLE, Gait, type FootEvent, type GroundFn } from '../src/actors/gait.ts';
import { G } from '../src/gfx/globals.ts';
import { HORSE_FILES, HORSE_SKIN_FILES, HORSE_SKIN_PHONE_N, HorseBody, REACH, horseRig, useHorseFiles, whiteMark } from '../src/actors/horse-body.ts';
import { HERD_PHASES, HorseHerd, TRACK, herdLook, horsePoseTable } from '../src/actors/horse-herd.ts';
import { parseHorseGlb, type HorseGlb } from '../src/actors/horse-glb.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const text = (path: string): string => readFileSync(join(root, path), 'utf8');
const skeleton = JSON.parse(text('tools/horse/skeleton.json')) as { bones: { name: string; parent?: string | null; head: number[] }[] };
const mm = (m: number): string => (m * 1000).toFixed(1);
const fract = (v: number): number => v - Math.floor(v);

// ---------------------------------------------------------------- 7.12: the files came through the script, and the game wears them

const LEVELS = ['near', 'mid', 'far'] as const;
// He is built in Blender by the scripts in tools/horse/room/ (./build.sh there), which a test cannot run. Its pack
// step writes what it made, by its bytes, into tools/horse/room/files.json: the files in public/ are held to that,
// so a file changed by hand, or built and not recorded, fails here.
const MADE = JSON.parse(text('tools/horse/room/files.json')) as Record<string, string>;
const FILES_OF: Record<(typeof LEVELS)[number], string> = { near: 'horse.glb', mid: 'horse-mid.glb', far: 'horse-far.glb' };
assert.deepEqual(LEVELS.map((l) => FILES_OF[l]), HORSE_FILES, 'the game loads the files the script writes, nearest first');
const files: HorseGlb[] = [];
for (const name of [...HORSE_FILES, ...HORSE_SKIN_FILES, HORSE_SKIN_PHONE_N]) {
  const path = join(root, 'public/horse', name);
  assert.ok(existsSync(path), `public/horse/${name} is there (tools/horse/room/build.sh)`);
  const bytes = readFileSync(path);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), MADE[name], `public/horse/${name} is the file tools/horse/room/ made and recorded, byte for byte`);
  if (name.endsWith('.glb')) files.push(parseHorseGlb(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer));
}
{
  const game = text('src/play/game.ts'), steed = text('src/actors/steed.ts'), body = text('src/actors/horse-body.ts');
  assert.ok(/fetch\(import\.meta\.env\.BASE_URL \+ 'horse\/' \+ name\)/.test(body), 'the body is fetched from public/horse/');
  assert.ok(/await Promise\.all\(\[World\.create\(engine(, onProgress)?\), Physics\.create\(\), loadHorseFiles\(\)\]\)/.test(game), 'the game reads the body as it starts');
  assert.ok(/this\.body = new HorseBody\(horseFiles\(\), engine, coat\);/.test(steed), 'the steed wears it');
  assert.ok(/engine\.scene\.add\(this\.steed\.body\.root\);/.test(game), 'and it is in the scene');
  for (const path of ['src/play/ridingviews.ts', 'src/play/actorviews.ts']) assert.ok(/new HorseHerd\(/.test(text(path)), `${path} draws its horses from it`);
  assert.ok(!/[?&]horse=|wearBody/.test(game + steed), 'no flag picks a body: there is one');
  assert.ok(!existsSync(join(root, 'public/horse/a.glb')) && !existsSync(join(root, 'public/horse/b.glb')), 'the candidates are gone from public/');
}
console.log('ok   the three bodies and the two textures in public/horse/ are what tools/horse/room/ made and recorded, byte for byte; the game reads them as it starts, the steed and the herds wear them, and no flag picks a body');

// ---------------------------------------------------------------- 7.2: the skeleton and the counts

useHorseFiles(files);
const WANT = { near: [13000, 14500], mid: [3600, 4400], far: [780, 1000] } as const;
const counts: { level: string; file: string; body: number; tack: number; reins: number; all: number; verts: number }[] = [];
files.forEach((glb, k) => {
  const lod = LEVELS[k];
  // the skeleton's own bones, first and in its order; after them the joints' helpers the file names (a helper stands
  // at the head of the bone it helps and hangs from that bone's parent: horse-body.ts poses it each frame)
  const helpers = glb.marks?.helpers ?? [];
  assert.equal(glb.bones.length, skeleton.bones.length + helpers.length, `${lod}: ${skeleton.bones.length} bones and ${helpers.length} helpers`);
  helpers.forEach((h, i) => {
    const have = glb.bones[skeleton.bones.length + i], of = glb.bones.find((b) => b.name === h.of);
    assert.ok(of && have.name === h.bone, `${lod}: helper ${i} is ${h.bone}, of ${h.of}`);
    assert.equal(have.parent, of.parent, `${lod}: ${h.bone} hangs from what ${h.of} hangs from`);
    for (let c = 0; c < 3; c++) assert.ok(Math.abs(have.head[c] - of.head[c]) < 2e-3, `${lod}: ${h.bone} stands at ${h.of}'s head`);
    assert.ok(h.share > 0 && h.share < 1, `${lod}: ${h.bone} takes a share of the turn`);
  });
  skeleton.bones.forEach((b, i) => {
    const have = glb.bones[i];
    assert.equal(have.name, b.name, `${lod}: bone ${i} is ${b.name}`);
    assert.equal(have.parent < 0 ? null : glb.bones[have.parent].name, b.parent ?? null, `${lod}: ${b.name} hangs from ${b.parent}`);
    for (let c = 0; c < 3; c++) assert.ok(Math.abs(have.head[c] - b.head[c]) < 2e-3, `${lod}: ${b.name} is where the skeleton has it`);
  });
  for (let v = 0; v < glb.weights.length / 4; v++) {
    const sum = glb.weights[v * 4] + glb.weights[v * 4 + 1] + glb.weights[v * 4 + 2] + glb.weights[v * 4 + 3];
    assert.ok(Math.abs(sum - 1) < 1e-3, `${lod}: vertex ${v} has its weights`);
  }
  const p = glb.marks?.parts;
  assert.ok(p && glb.marks?.pommel && glb.marks?.stirrup, `${lod}: the file says which triangles are body, tack and reins, and where the pommel and the stirrup are`);
  const all = glb.index.length / 3;
  assert.equal(p.body + p.tack + p.reins, all, `${lod}: body, tack and reins are the whole file`);
  assert.ok(all >= WANT[lod][0] && all <= WANT[lod][1], `${lod}: ${all} triangles is not 7.2's count (${WANT[lod][0]} to ${WANT[lod][1]})`);
  counts.push({ level: lod, file: HORSE_FILES[k], body: p.body, tack: p.tack, reins: p.reins, all, verts: glb.position.length / 3 });
});
assert.ok(files[0].marks?.bit && files[1].marks?.bit, 'the near and middle bodies have a bit for the reins to run from');
// the small bones are weighted, so driving them moves skin
for (const name of ['jaw', 'ear_L', 'ear_R', 'ribs', 'tail3']) {
  const i = files[0].bones.findIndex((b) => b.name === name);
  let n = 0;
  for (let v = 0; v < files[0].joints.length; v++) if (files[0].joints[v] === i && files[0].weights[v] > 0.05) n++;
  assert.ok(n > 6, `the near body has skin on ${name} (${n} weights)`);
}
{
  // the mask: long hair carries how free it is, and the coat carries the white markings' order
  const c = files[0].color;
  let hair = 0, freeMax = 0, white = 0, eye = 0, iron = 0;
  for (let v = 0; v < c.length / 4; v++) {
    const kind = c[v * 4 + 3];
    if (kind > 0.7 && kind < 0.9) { hair++; freeMax = Math.max(freeMax, c[v * 4]); }
    if (kind > 0.9 && c[v * 4 + 2] > 0.3) white++;
    if (kind > 0.35 && kind < 0.5) eye++;
    if (kind > 0.25 && kind < 0.35) iron++;
  }
  assert.ok(hair > 300 && freeMax > 0.9, `the mane and tail are long hair that is free at its tips (${hair} vertices, ${freeMax.toFixed(2)})`);
  assert.ok(white > 100 && eye > 10 && iron > 10, `the coat has white markings to show (${white}), and there is an eye (${eye}) and a bit (${iron})`);
  assert.ok(whiteMark(0, 0.5) > 1 && whiteMark(0.9, 0.5) < 0.4 && whiteMark(0.3, 0.5) > whiteMark(0.6, 0.5), 'a coat with no white shows none, and more white shows more markings');
}
console.log('     level  file            body    tack  reins   file all  vertices');
for (const c of counts) console.log(`ok   ${c.level.padEnd(6)} ${c.file.padEnd(14)} ${String(c.body).padStart(5)}  ${String(c.tack).padStart(6)}  ${String(c.reins).padStart(5)}  ${String(c.all).padStart(9)}  ${String(c.verts).padStart(8)}`);

// ---------------------------------------------------------------- 7.1's check, on this body

const TOL = 0.03; // of a stride
const HOLD = 0.02; // m
const STRIDES = 10;
const DT = 1 / 60;
const SLOPE = (15 * Math.PI) / 180;
const around = (a: number, b: number): number => Math.abs(fract(a - b + 0.5) - 0.5);
const body = new HorseBody(files, null);
const scene = new THREE.Scene();
scene.add(body.root);
const grounds: Array<{ name: string; ground: GroundFn; pitch: number }> = [
  { name: 'flat', ground: () => 0, pitch: 0 },
  { name: '15 deg up', ground: (_x, z) => z * Math.tan(SLOPE), pitch: SLOPE },
  { name: '15 deg down', ground: (_x, z) => -z * Math.tan(SLOPE), pitch: -SLOPE },
];
/** The table's footfalls for a lead: phase of each foot, LF RF LH RH. */
const bookDown = (gi: number, lead: number): number[] => {
  const d = GAIT_TABLE[gi].down;
  return lead < 0 && gi >= 2 ? [d[1], d[0], d[3], d[2]] : d.slice();
};
console.log('     gait    ground        lead   phase err  duty err  hoof held  short planted / swing   longest leg');
let worstHold = 0, worstStretch = 1;
const part = [0, 0, 0];
for (let gi = 0; gi < 4; gi++) {
  for (const gr of grounds) {
    for (const lead of gi >= 2 ? [1, -1] : [1]) {
      const label = `${GAIT_TABLE[gi].name}, ${gr.name}, ${lead > 0 ? 'right' : 'left'} lead`;
      const speed = GAIT_TABLE[gi].speed;
      const g = new Gait(body.rig);
      g.lead = lead;
      const downs: FootEvent[][] = [[], [], [], []], ups: FootEvent[][] = [[], [], [], []];
      // each planted hoof: which part of it is on the ground (toe, sole or heel), and where that part was first set down
      const set: ({ kind: number; p: number[] } | null)[] = [null, null, null, null];
      let z = 0, hold = 0, shortDown = 0, shortUp = 0, stretch = 1;
      const from = 3, to = from + STRIDES;
      for (let n = 0; g.phase < to + 0.7 && n < 100000; n++) {
        const dist = speed * DT;
        z += dist;
        const y = gr.ground(0, z);
        g.step({ dt: DT, x: 0, y, z, yaw: 0, speed, dist, turn: 0, ground: gr.ground, pitch: gr.pitch });
        for (const e of g.events) {
          const stride = Math.floor(e.phase - bookDown(g.gait - 1, g.lead)[e.foot] - (e.down ? 0 : GAIT_TABLE[g.gait - 1].duty) + 1e-6);
          if (stride >= from && stride < to) (e.down ? downs : ups)[e.foot].push({ ...e });
        }
        body.poseBones(g, { dt: DT, x: 0, y, z, yaw: 0, pitch: gr.pitch, clock: n * DT });
        if (g.phase < from) continue;
        for (let f = 0; f < 4; f++) {
          const F = g.feet[f];
          assert.ok(Number.isFinite(body.short[f] + body.roll[f] + body.stretch[f]), `${label}: foot ${f} is somewhere`);
          stretch = Math.max(stretch, body.stretch[f]);
          if (!F.down || F.free) { set[f] = null; shortUp = Math.max(shortUp, body.short[f]); continue; }
          shortDown = Math.max(shortDown, body.short[f]);
          const kind = body.roll[f] < -1e-4 ? -1 : body.roll[f] > 1e-4 ? 1 : 0;
          body.contact(f, part);
          const s = set[f];
          if (!s || s.kind !== kind) set[f] = { kind, p: part.slice() };
          else hold = Math.max(hold, Math.hypot(part[0] - s.p[0], part[1] - s.p[1], part[2] - s.p[2]));
        }
      }
      assert.equal(g.gait, gi + 1, `${label}: he is in gait ${g.gait}`);
      assert.equal(g.lead, lead, `${label}: he kept his lead`);
      const want = bookDown(gi, lead);
      let phaseErr = 0, dutyErr = 0;
      for (let f = 0; f < 4; f++) {
        assert.equal(downs[f].length, STRIDES, `${label}: foot ${f} came down ${downs[f].length} times in ${STRIDES} strides`);
        assert.equal(ups[f].length, STRIDES, `${label}: foot ${f} went up ${ups[f].length} times in ${STRIDES} strides`);
        for (let k = 0; k < STRIDES; k++) {
          phaseErr = Math.max(phaseErr, around(downs[f][k].phase, want[f]));
          dutyErr = Math.max(dutyErr, Math.abs(ups[f][k].phase - downs[f][k].phase - GAIT_TABLE[gi].duty));
        }
      }
      assert.ok(phaseErr <= TOL, `${label}: a foot came down ${phaseErr.toFixed(3)} of a stride from the table's phase`);
      assert.ok(dutyErr <= TOL, `${label}: duty is ${dutyErr.toFixed(3)} from the table's`);
      // the order: every stride's footfalls, sorted by when they happened, are the table's order (feet that land together in either order)
      const all = downs.flat().sort((a, b) => a.phase - b.phase);
      const order = [0, 1, 2, 3].sort((a, b) => want[a] - want[b]);
      for (let k = 0; k < all.length; k++) {
        const fits = order.filter((f) => want[f] === want[order[k % 4]]);
        assert.ok(fits.includes(all[k].foot), `${label}: footfall ${k} was foot ${all[k].foot}, out of the table's order`);
      }
      assert.ok(shortDown < 1e-3, `${label}: a planted leg was ${mm(shortDown)} mm short of its footfall`);
      assert.ok(shortUp < 1e-3, `${label}: a leg in its swing was ${mm(shortUp)} mm short of where the model has the hoof`);
      assert.ok(hold <= HOLD, `${label}: the part of a planted hoof on the ground was ${mm(hold)} mm from where it was set down`);
      assert.ok(stretch <= REACH.stretch + 1e-6, `${label}: a leg lengthened to ${stretch.toFixed(3)} of itself (the most is ${REACH.stretch})`);
      worstHold = Math.max(worstHold, hold);
      worstStretch = Math.max(worstStretch, stretch);
      console.log(`ok   ${GAIT_TABLE[gi].name.padEnd(7)} ${gr.name.padEnd(13)} ${(lead > 0 ? 'right' : 'left').padEnd(6)} ${phaseErr.toFixed(3).padStart(8)}  ${dutyErr.toFixed(3).padStart(8)}  ${mm(hold).padStart(6)} mm  ${mm(shortDown).padStart(8)} / ${mm(shortUp)} mm  ${stretch.toFixed(3).padStart(12)}`);
    }
  }
}
console.log(`ok   7.1's check on the body: ten strides of each gait and lead on the flat and on a 15 degree slope, up and down: order and duty are the table's, no leg is short planted or in its swing, the worst planted hoof is ${mm(worstHold)} mm from where it was set down, and no leg is longer than ${worstStretch.toFixed(3)} of itself`);

// a stand: every bone where the skeleton has it
{
  const g = new Gait(body.rig);
  for (let i = 0; i < 90; i++) {
    g.step({ dt: DT, x: 0, y: 0, z: 0, yaw: 0, speed: 0, dist: 0, turn: 0 });
    body.poseBones(g, { dt: DT, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, clock: 0 });
  }
  const v = new THREE.Vector3();
  let off = 0;
  files[0].bones.forEach((b, i) => {
    if (b.name.startsWith('ear')) return;
    body.bones[i].getWorldPosition(v);
    off = Math.max(off, Math.hypot(v.x - b.head[0], v.y - b.head[1], v.z - b.head[2]));
  });
  assert.ok(off < 2e-3, `standing, a bone is ${mm(off)} mm from its place at rest`);
  console.log(`ok   standing, every bone is within ${mm(off)} mm of its place at rest`);
}

// off the gaits: grazing, a rear, a buck, a jump and a death leave no number that is not one, and no leg short on the ground
{
  const g = new Gait(body.rig);
  const run = (name: string, secs: number, o: { head?: number; rear?: number; dead?: number; air?: boolean; speed?: number }): void => {
    let z = 0;
    for (let i = 0; i < secs * 60; i++) {
      const speed = o.speed ?? 0;
      z += speed * DT;
      g.step({ dt: DT, x: 0, y: o.air ? 0.6 : 0, z, yaw: 0, speed, dist: speed * DT, turn: 0, rear: o.rear, dead: o.dead, air: o.air, time: i * DT });
      body.poseBones(g, { dt: DT, x: 0, y: o.air ? 0.6 : 0, z, yaw: 0, pitch: 0, head: o.head, rear: o.rear, dead: o.dead, clock: i * DT });
      for (const b of body.bones) assert.ok(Number.isFinite(b.matrixWorld.elements[12] + b.matrixWorld.elements[13] + b.matrixWorld.elements[0]), `${name}: bone ${b.name} is somewhere`);
    }
  };
  const head = new THREE.Vector3();
  // his mouth: the bit's place, carried by the head
  const hd = files[0].bones.findIndex((b) => b.name === 'head'), bit = files[0].marks!.bit!, poll = files[0].bones[hd].head;
  const mouth = (): number => head.set(0, bit[1] - poll[1], bit[2] - poll[2]).applyMatrix4(body.bones[hd].matrixWorld).y;
  run('carried', 1, { head: 0.35 });
  const carried = mouth();
  run('grazing', 1, { head: -1 });
  const grazing = mouth();
  assert.ok(carried > 1.3 && grazing < 0.2 && grazing > 0.04, `grazing, his mouth goes down to the grass (${grazing.toFixed(2)} m up, from ${carried.toFixed(2)})`);
  run('a rear', 1, { rear: 0.9 });
  body.bonePos('spine5', head);
  assert.ok(head.y > 1.55, `rearing, his withers go up (${head.y.toFixed(2)} m, from 1.27)`);
  run('a buck', 0.5, { rear: -0.3 });
  run('a jump', 0.5, { air: true, speed: 8.6 });
  run('down again', 1, {});
  run('a death', 2, { dead: 1 });
  body.bonePos('spine3', head);
  assert.ok(head.y < 0.75, `dead, he lies on his side (his back is ${head.y.toFixed(2)} m up)`);
  console.log(`ok   grazing his mouth is ${grazing.toFixed(2)} m over the grass (carried, ${carried.toFixed(2)} m), rearing his withers are up, dead he lies on his side; a buck and a jump leave every bone a place`);
}

// ---------------------------------------------------------------- the seat, the reins and the levels

{
  body.setTack(true);
  await body.seatRider('coat_blue', null);
  const rider = body.rider!;
  const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion();
  const pos = body.reins.geometry.attributes.position as THREE.BufferAttribute;
  const rings = pos.count / 4 / 2;
  /** the middle of a ring of a rein as it is drawn, in the world */
  const ring = (side: number, i: number, out: THREE.Vector3): THREE.Vector3 => {
    out.set(0, 0, 0);
    for (let c = 0; c < 4; c++) out.add(w.fromBufferAttribute(pos, (side * rings + i) * 4 + c));
    return out.multiplyScalar(0.25).applyMatrix4(body.root.matrixWorld);
  };
  const bit = files[0].marks!.bit!, pommel = files[0].marks!.pommel!, seat = files[0].marks!.seat;
  const hd = files[0].bones.findIndex((b) => b.name === 'head'), s4 = files[0].bones.findIndex((b) => b.name === 'spine4');
  const through = (bone: number, x: number, y: number, z: number, out: THREE.Vector3): THREE.Vector3 => {
    const r = files[0].bones[bone].head;
    return out.set(x - r[0], y - r[1], z - r[2]).applyMatrix4(body.bones[bone].matrixWorld);
  };
  G.uCamPos.value.set(0, 1.6, -4);
  let hands = 0, bits = 0, seatOff = 0, seatLift = 0;
  for (const speed of [0, ...GAIT_TABLE.map((r) => r.speed)]) {
    const g = new Gait(body.rig);
    let z = 0;
    for (let i = 0; i < 360; i++) {
      z += speed * DT;
      G.uCamPos.value.set(3, 1.6, z);
      g.step({ dt: DT, x: 0, y: 0, z, yaw: 0, speed, dist: speed * DT, turn: 0 });
      body.pose(g, { dt: DT, x: 0, y: 0, z, yaw: 0, pitch: 0, speed });
      if (i < 60) continue;
      assert.ok(body.reins.visible, 'tacked and near, his reins are drawn');
      for (let side = 0; side < 2; side++) {
        (side === 0 ? rider.human.gripL : rider.human.gripR).getWorldPosition(v);
        hands = Math.max(hands, v.distanceTo(ring(side, rings - 1, w.clone())), v.distanceTo(body.reinEnd[side]));
        through(hd, side === 0 ? bit[0] : -bit[0], bit[1], bit[2], v);
        bits = Math.max(bits, v.distanceTo(ring(side, 0, new THREE.Vector3())));
      }
      // the seat is on the back: between the two bones of the spine it lies over
      body.seat(v, q);
      const a = through(files[0].bones.findIndex((b) => b.name === 'spine3'), seat[0], seat[1], seat[2], new THREE.Vector3());
      const b = through(s4, seat[0], seat[1], seat[2], new THREE.Vector3());
      seatOff = Math.max(seatOff, Math.max(0, v.distanceTo(a) + v.distanceTo(b) - a.distanceTo(b)));
      seatLift = Math.max(seatLift, Math.abs(v.y - seat[1]));
      rider.human.root.getWorldPosition(w);
      assert.ok(w.distanceTo(v) < 1e-6, 'the rider sits on the seat');
    }
  }
  assert.ok(hands <= 0.03, `a rein's end was ${mm(hands)} mm from the hand that holds it (7.2: within 3 cm)`);
  assert.ok(bits <= 0.002, `a rein left the bit by ${mm(bits)} mm`);
  assert.ok(seatOff < 1e-3 && seatLift > 0.01, `the seat rides the back (off it by ${mm(seatOff)} mm; it rises and falls ${mm(seatLift)} mm)`);
  // riderless and grazing: the reins lie from the bit to the pommel
  await body.seatRider(null);
  const g = new Gait(body.rig);
  let lie = 0;
  G.uCamPos.value.set(3, 1.6, 0);
  for (let i = 0; i < 240; i++) {
    g.step({ dt: DT, x: 0, y: 0, z: 0, yaw: 0, speed: 0, dist: 0, turn: 0 });
    body.pose(g, { dt: DT, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, head: -1 });
    if (i < 120) continue;
    assert.ok(body.reins.visible, 'riderless and near, his reins are still drawn');
    for (let side = 0; side < 2; side++) {
      through(s4, 0, pommel[1], pommel[2], v);
      lie = Math.max(lie, v.distanceTo(ring(side, rings - 1, new THREE.Vector3())));
      through(hd, side === 0 ? bit[0] : -bit[0], bit[1], bit[2], v);
      bits = Math.max(bits, v.distanceTo(ring(side, 0, new THREE.Vector3())));
    }
  }
  assert.ok(lie <= 0.03 && bits <= 0.002, `riderless and grazing, a rein ends ${mm(lie)} mm from the pommel and ${mm(bits)} mm from the bit`);
  // bare, he wears nothing
  body.setTack(false);
  body.pose(g, { dt: DT, x: 0, y: 0, z: 0, yaw: 0, pitch: 0 });
  assert.ok(!body.reins.visible, 'a bare horse has no reins');
  assert.deepEqual(body.levelTriangles(), counts.map((c) => c.body), 'a bare horse draws the body\'s triangles only');
  body.setTack(true);
  body.pose(g, { dt: DT, x: 0, y: 0, z: 0, yaw: 0, pitch: 0 });
  const drawn = body.levelTriangles();
  assert.ok(drawn[0] >= 13000 && drawn[0] <= 14500, `tacked and near he is ${drawn[0]} triangles (7.2: about 14,000)`);
  console.log(`ok   the reins run from the bit (within ${mm(bits)} mm) to the rider's hands (within ${mm(hands)} mm) at a stand and at every gait, and to the pommel (within ${mm(lie)} mm) when he grazes riderless; the seat rides the back (it rises and falls ${mm(seatLift)} mm)`);
  console.log(`ok   the steed draws ${drawn.join(', ')} triangles tacked (the nearest with the reins to the hands) and ${counts.map((c) => c.body).join(', ')} bare`);

  // the levels: near inside 25 m, the middle to 70 m, far beyond; a change is a cross-fade of a quarter of a second
  const at = (d: number): void => { G.uCamPos.value.set(d, 1.2, 0); };
  const step = (): void => body.pose(g, { dt: DT, x: 0, y: 0, z: 0, yaw: 0, pitch: 0 });
  at(5);
  for (let i = 0; i < 30; i++) step();
  assert.equal(body.level, 0);
  for (const [d, level] of [[24, 0], [40, 1], [69, 1], [90, 2], [72, 2], [60, 1], [10, 0]] as const) {
    at(d);
    let frames = 0, both = 0;
    for (let i = 0; i < 60; i++) {
      step();
      const shown = body.meshes.filter((m) => m.visible).length;
      if (shown === 2) both++;
      assert.ok(shown >= 1 && shown <= 2, 'one level is drawn, or two in a cross-fade');
      frames++;
    }
    assert.equal(body.level, level, `at ${d} m he is drawn at level ${level}`);
    assert.ok(both === 0 || Math.abs(both * DT - 0.25) <= 2 * DT, `a change of level took ${(both * DT).toFixed(3)} s of cross-fade (7.2: a quarter of a second)`);
    assert.ok(frames === 60 && body.meshes.filter((m) => m.visible).length === 1, 'after the fade one level is drawn');
  }
  console.log('ok   near inside 25 m, the middle to 70 m, far beyond, with a little slack so he does not flicker at an edge; a change of level is a cross-fade of a quarter of a second');
}

// ---------------------------------------------------------------- the herd

{
  const table = horsePoseTable();
  const bones = files[0].bones.length, P = HERD_PHASES;
  assert.equal(table.length, Object.keys(TRACK).length * P * bones * 12, 'the table has 32 poses of every track');
  assert.ok(table.every(Number.isFinite), 'every number of the table is a number');
  // a horse looked up in the table against the same horse solved: where is each planted hoof's bone?
  const solver = new HorseBody([files[0]], null);
  const skin = new Float32Array(bones * 12);
  const hoof = ['hoof_f_L', 'hoof_f_R', 'hoof_h_L', 'hoof_h_R'].map((n) => files[0].bones.findIndex((b) => b.name === n));
  let worst = 0;
  for (let gi = 0; gi < 4; gi++) {
    const g = new Gait(horseRig()), speed = GAIT_TABLE[gi].speed;
    let z = 0;
    for (let i = 0; i < 600; i++) {
      z += speed * DT;
      g.step({ dt: DT, x: 0, y: 0, z, yaw: 0, speed, dist: speed * DT, turn: 0 });
      if (i < 300) continue;
      solver.poseBones(g, { dt: DT, x: 0, y: 0, z, yaw: 0, pitch: 0, head: gi === 3 ? 0.2 : 0.35, clock: 0 });
      solver.writeSkin(skin, 0);
      const u = fract(g.phase) * P, lo = Math.floor(u) % P, f = u - Math.floor(u);
      const track = gi < 2 ? gi + 1 : 3 + (gi - 2) * 2;
      hoof.forEach((b, foot) => {
        if (!g.feet[foot].down) return;
        const r = files[0].bones[b].head;
        const at = (o: Float32Array, base: number): number[] => [0, 1, 2].map((row) => o[base + row * 4] * r[0] + o[base + row * 4 + 1] * r[1] + o[base + row * 4 + 2] * r[2] + o[base + row * 4 + 3]);
        const a = at(table, ((track * P + lo) * bones + b) * 12), c = at(table, ((track * P + ((lo + 1) % P)) * bones + b) * 12), s = at(skin, b * 12);
        worst = Math.max(worst, Math.hypot(a[0] + (c[0] - a[0]) * f - s[0], a[1] + (c[1] - a[1]) * f - s[1], a[2] + (c[2] - a[2]) * f - s[2]));
      });
    }
  }
  assert.ok(worst < 0.04, `a planted hoof looked up in the table is ${mm(worst)} mm from the same hoof solved`);

  // sixty horses, from under the lens out to 120 m: three levels, and no more than 8 draws with their shadows
  const SIXTY = 60;
  G.uCamPos.value.set(0, 1.6, 0);
  // an engine that only counts what is asked of it: a shadow proxy a level, as the game's engine makes
  let proxies = 0;
  const engine = { castShadow: () => { proxies++; return new THREE.Mesh(); }, removeShadow: () => {} } as unknown as ConstructorParameters<typeof HorseHerd>[1];
  const herd = new HorseHerd(SIXTY, engine, { tack: false });
  const strides = Array.from({ length: SIXTY }, (_, i) => new Gait(horseRig(), { plant: false, phase: i * 0.618 }));
  herd.count = SIXTY;
  const look = herdLook();
  for (let fr = 0; fr < 30; fr++) {
    G.uTime.value = fr * DT;
    for (let i = 0; i < SIXTY; i++) {
      const x = (i % 10) * 6 - 27, z = 4 + Math.floor(i / 10) * 23, speed = i % 3 ? GAIT_TABLE[i % 4].speed : 0;
      if (fr === 0) herd.setCoat(i, { coat: 0x7a4526, points: 0x15100d, white: 0.4 }, i / SIXTY);
      strides[i].step({ dt: DT, x, y: 0, z, yaw: 0, speed, dist: speed * DT, turn: 0 });
      look.head = i % 3 ? 0.35 : -1;
      herd.place(i, x, 0, z, 0);
      herd.setStride(i, strides[i], look, speed);
    }
    herd.commit();
  }
  const per = herd.levelCounts();
  assert.equal(per.reduce((a, b) => a + b, 0), SIXTY, 'every horse is drawn once');
  assert.ok(per.every((n) => n > 0), `the sixty are spread over the three levels (${per.join(', ')})`);
  assert.equal(proxies, 3, 'a shadow proxy a level');
  assert.ok(herd.drawCalls() <= 8, `sixty horses cost ${herd.drawCalls()} draws (7.2: no more than 8)`);
  const tris = herd.levels.reduce((sum, L, k) => sum + L.triangles * per[k], 0);
  // a solved horse (a rider up, near the lens) is one more row of the herd's own texture, not one more draw
  const ridden = new Gait(horseRig());
  ridden.step({ dt: DT, x: 3, y: 0, z: 9, yaw: 0, speed: 0, dist: 0, turn: 0 });
  herd.place(0, 3, 0, 9, 0);
  herd.setStride(0, ridden, herdLook(), 0);
  herd.commit();
  assert.ok(herd.drawCalls() <= 8, 'with a horse solved among them, still no more than 8 draws');
  const sp = new THREE.Vector3(), sq = new THREE.Quaternion();
  herd.seat(0, sp, sq);
  const seat = files[0].marks!.seat;
  assert.ok(Math.hypot(sp.x - 3 - seat[0], sp.y - seat[1], sp.z - 9 - seat[2]) < 0.02, 'a solved horse\'s seat is on his back');
  console.log(`ok   the herd: sixty horses at three levels (${per[0]} near, ${per[1]} in the middle, ${per[2]} far) are ${herd.drawCalls()} draws with their shadows and ${tris} triangles; a planted hoof looked up in the baked table is within ${mm(worst)} mm of the same hoof solved`);
}
