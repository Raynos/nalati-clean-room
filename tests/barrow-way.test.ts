// The step's mark under the mounds (Gate 4, boss-guardian and last-fifteen): it leads on door by door to the room
// the step is in, never through a wall; walking at it from anywhere in the barrow arrives; and its distance falls as
// he goes on, where it had pointed back at the barrow's door in the field and risen as he went deeper. And nothing
// standing in a room leaves a notch narrower than the rider to wedge in (he froze at 125.4, 48.7 in the hall).
import assert from 'node:assert/strict';
import { BOXES, ENTRY, OBSTACLES, boxFloor } from '../src/play/dungeon-plan.ts';
import { barrowWay, roomGoal } from '../src/play/barrow-way.ts';
import { test, done } from './world-fixture.ts';

const GRILLE = new Set(['d_hall_e']);
const ROOMS = ['hall_forty', 'ossuary', 'chasm', 'guardian_vault', 'gold_chamber'];
const goalOf = (room: string) => roomGoal(room)!;
const onFloor = (x: number, z: number): boolean =>
  BOXES.some((b) => Math.abs(x - b.x) <= b.w / 2 + 0.06 && Math.abs(z - b.z) <= b.d / 2 + 0.06) ||
  // the gap in the span is jumped
  (Math.abs(z - 44) < 0.8 && x > 160.9 && x < 163.6);
/** a floor box's own room, for a point on it (in the air over the span's gap: the chasm, at the span's height) */
const roomOn = (x: number, z: number): { room: string; y: number } => {
  const b = BOXES.find((c) => Math.abs(x - c.x) <= c.w / 2 && Math.abs(z - c.z) <= c.d / 2);
  return b ? { room: b.room, y: boxFloor(b, x, z) } : { room: 'chasm', y: -9 };
};

test('in the ossuary the way to the chasm leads out of its door, not to the barrow door in the field', () => {
  const w = barrowWay(139.7, -7, 21.3, 'ossuary', goalOf('chasm'))!;
  assert.deepEqual([w.x, w.z], [133, 31]);
  // the way: to the ossuary's door, up the passage to the hall, across it to the east door, down to the span
  assert.ok(w.dist > 55 && w.dist < 65, `dist ${w.dist.toFixed(1)}`);
});

test('in the hall the way to the vault leads through the east door; to the ossuary, while the grille is down, its door', () => {
  // (the mark is the farthest door on the way in clear sight: the chasm's, seen through the east door)
  const v = barrowWay(125.4, -7, 48.7, 'hall_forty', goalOf('guardian_vault'))!;
  assert.deepEqual([v.x, v.z], [149, 44]);
  const o = barrowWay(125.4, -7, 48.7, 'hall_forty', goalOf('ossuary'), GRILLE)!;
  assert.deepEqual([o.x, o.z], [133, 37]);
  // the hall's own step (the pack, and cross it) is done past the east door: its mark is there
  const h = barrowWay(ENTRY.x, ENTRY.y, ENTRY.z, 'antechamber', goalOf('hall_forty'), GRILLE)!;
  assert.deepEqual([h.x, h.z], [118, 46]);
});

test('a goal on the grass leads out by the dromos stair', () => {
  const w = barrowWay(133, -7, 26, 'ossuary', { x: 30, z: 120 })!;
  assert.deepEqual([w.x, w.z], [133, 37]);
  const a = barrowWay(112, -6, 47, 'antechamber', { x: 30, z: 120 })!;
  assert.deepEqual([a.x, a.z], [112, 58.8]);
  assert.ok(a.dist > Math.hypot(30 - 112, 120 - 68.5), `dist ${a.dist.toFixed(1)}`);
});

test('from every floor of the barrow the mark is in sight, and walking at it arrives with the distance falling', () => {
  let walks = 0;
  for (const b of BOXES) {
    for (const fx of [-0.4, 0, 0.4]) {
      for (const fz of [-0.4, 0, 0.4]) {
        const x0 = b.x + fx * b.w;
        const z0 = b.z + fz * b.d;
        for (const room of ROOMS) {
          const goal = goalOf(room);
          let x = x0;
          let z = z0;
          let last = Infinity;
          let arrived = false;
          for (let i = 0; i < 600; i++) {
            const at = roomOn(x, z);
            const w = barrowWay(x, at.y, z, at.room, goal);
            assert.ok(w, `no way from ${x.toFixed(1)},${z.toFixed(1)} to ${room}`);
            // no wall between him and the mark
            for (let k = 1; k <= 20; k++) {
              const px = x + ((w.x - x) * k) / 20;
              const pz = z + ((w.z - z) * k) / 20;
              assert.ok(onFloor(px, pz), `from ${x.toFixed(1)},${z.toFixed(1)} (${at.room}) to ${room} the mark ${w.x},${w.z} is through a wall at ${px.toFixed(1)},${pz.toFixed(1)}`);
            }
            // the distance falls as he goes on (a metre of give where the mark steps back from a farther door as he
            // comes past a jamb: the readout is in 5 m; it had risen 10 m going on into the next room)
            assert.ok(w.dist <= last + 1, `the distance rose from ${last.toFixed(2)} to ${w.dist.toFixed(2)} at ${x.toFixed(1)},${z.toFixed(1)} going to ${room}`);
            last = Math.min(last, w.dist);
            if (Math.hypot(goal.x - x, goal.z - z) < 0.6) {
              arrived = true;
              break;
            }
            const d = Math.hypot(w.x - x, w.z - z);
            const s = Math.min(0.5, d);
            x += ((w.x - x) / d) * s;
            z += ((w.z - z) / d) * s;
          }
          assert.ok(arrived, `walking at the mark from ${x0.toFixed(1)},${z0.toFixed(1)} never reached ${room}`);
          walks++;
        }
      }
    }
  }
  assert.ok(walks > 300);
});

test('nothing standing in a room leaves an open gap narrower than the rider, to another thing or to its wall', () => {
  // the rider is 0.64 m across; a gap is shut (under 2 cm) or has room to pass (0.9 m)
  const bad: string[] = [];
  const half = (o: (typeof OBSTACLES)[number]) => (o.kind === 'sarcophagus' ? { x: 0.66, z: 1.25 } : { x: o.r, z: o.r });
  const open = (g: number): boolean => g > 0.02 && g < 0.9;
  OBSTACLES.forEach((a, i) => {
    for (const b of OBSTACLES.slice(i + 1)) {
      if (b.room !== a.room) continue;
      const g = Math.hypot(a.x - b.x, a.z - b.z) - Math.max(half(a).x, half(a).z) - Math.max(half(b).x, half(b).z);
      if (open(g)) bad.push(`${a.kind} ${a.x},${a.z} and ${b.kind} ${b.x},${b.z}: ${g.toFixed(2)} m`);
    }
    const box = BOXES.find((c) => c.id === a.room)!;
    const h = half(a);
    for (const g of [a.x - h.x - (box.x - box.w / 2), box.x + box.w / 2 - a.x - h.x, a.z - h.z - (box.z - box.d / 2), box.z + box.d / 2 - a.z - h.z]) {
      if (open(g)) bad.push(`${a.kind} ${a.x},${a.z} and its wall: ${g.toFixed(2)} m`);
    }
  });
  assert.deepEqual(bad, []);
});

test('on the grass there is no barrow way', () => {
  assert.equal(barrowWay(112, 8, 68, '', goalOf('hall_forty')), null);
});

done();
