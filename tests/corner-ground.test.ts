// The ground of the corner (docs/V2-BUILD.md order 2.2; section 6, "Places"), against the real solid world:
// the ford's ten metres are never deeper than 0.35 m and still a ford; no ramp is steeper than one in four;
// the fold's gate is three metres between its posts, with a wing each side and a pen; tall grass stands where
// the wolf lies; the cast's places are on that ground; and a bot walks a sheep's body (her capsule and step,
// refusing water over her knee) from the flock's start, down the ramp, over the ford and through the gate.
// Run: node tests/corner-ground.test.ts

import assert from 'node:assert/strict';
import { SHEEP_BODY, SITES, flockSpot } from '../src/play/corner-cast.ts';
import { BODY, SURFACE_SOLIDS, openAt } from '../src/play/safe-ground.ts';
import { DROVE, FOLD, FORD, WOLF_GRASS, getPoi, newSurface } from '../src/world/layout.ts';
import { buildWorld, done, test } from './world-fixture.ts';

const W = await buildWorld('high');
const S = newSurface();
const f2 = (v: number): string => v.toFixed(2);

// ------------------------------------------------------------ the ford

/** The ford's ten metres, from the top of one ramp to the top of the other, every quarter metre. */
function fordWater(): { deepest: number; at: string; wet: number; n: number } {
  let deepest = 0;
  let at = '';
  let wet = 0;
  let n = 0;
  for (let x = FORD.x - FORD.half; x <= FORD.x + FORD.half; x += 0.25) {
    for (let z = FOLD.gate.z; z <= DROVE[0].z; z += 0.25) {
      const d = W.water(x, z);
      n++;
      if (d > 0.05) wet++;
      if (d > deepest) {
        deepest = d;
        at = `${x}, ${z}`;
      }
    }
  }
  return { deepest, at, wet, n };
}

{
  const w = fordWater();
  test(`the water over the ford's ten metres is no deeper than ${FORD.deepest} m: deepest ${f2(w.deepest)} m at (${w.at}), ${w.n} soundings, ${w.wet} wet`, () => {
    assert.ok(w.deepest <= FORD.deepest, `deepest ${w.deepest}`);
    assert.ok(w.deepest > 0.1, 'the ford is wet: a ford, not a causeway');
  });
}

test('the ford is cut, not found: the same river twenty metres up and down stream is over a sheep\'s knee', () => {
  for (const x of [FORD.x - 20, FORD.x + 20]) {
    let deep = 0;
    for (let z = FORD.north - 8; z <= FORD.south + 8; z += 0.25) deep = Math.max(deep, W.water(x, z));
    assert.ok(deep > FORD.deepest + 0.2, `x ${x}: deepest ${deep}`);
  }
});

test('along its middle the ford is wet between dry banks, in two channels round a bar', () => {
  const runs: boolean[] = [];
  for (let z = DROVE[0].z; z >= FOLD.gate.z; z -= 0.25) {
    const wet = W.water(FORD.x, z) > 0.05;
    if (runs[runs.length - 1] !== wet) runs.push(wet);
  }
  assert.deepEqual(runs, [false, true, false, true, false]);
});

// ------------------------------------------------------------ the ramps

{
  // the way's middle and three metres either side, every half metre, each stretch of two metres
  let worst = 0;
  let at = '';
  const grade: number[] = [];
  for (let k = 0; k < DROVE.length - 1; k++) {
    const a = DROVE[k];
    const b = DROVE[k + 1];
    const L = Math.hypot(b.x - a.x, b.z - a.z);
    const ux = (b.x - a.x) / L;
    const uz = (b.z - a.z) / L;
    grade.push(Math.abs(W.ground(b.x, b.z) - W.ground(a.x, a.z)) / L);
    for (const off of [-3, 0, 3]) {
      for (let t = 0; t + 2 <= L; t += 0.5) {
        const x = a.x + ux * t - uz * off;
        const z = a.z + uz * t + ux * off;
        const g = Math.abs(W.ground(x + ux * 2, z + uz * 2) - W.ground(x, z)) / 2;
        if (g > worst) {
          worst = g;
          at = `${x.toFixed(1)}, ${z.toFixed(1)}`;
        }
      }
    }
  }
  test(`no ramp is steeper than one in four: the south ramp falls 1 in ${(1 / grade[0]).toFixed(1)}, the north climbs 1 in ${(1 / grade[2]).toFixed(1)}, and the steepest two metres of the way are 1 in ${(1 / worst).toFixed(1)} at (${at})`, () => {
    assert.ok(worst <= FORD.steepest, `steepest ${worst} at ${at}`);
    assert.ok(grade[0] > 0.15 && grade[2] > 0.15, 'the ramps are ramps');
  });
}

// ------------------------------------------------------------ the fold

test('the fold: a gate three metres wide on the road at the bend, facing along it, a wing eight metres long each side, a dry level pen', () => {
  const { gate, posts, wings, pen } = FOLD;
  assert.ok(Math.hypot(gate.x + 5, gate.z - 142) < 0.01, 'the gate is at the bend');
  assert.ok(W.zone.roadDistAt(gate.x, gate.z) < 1.5, 'on the road (its distance is kept on the 2 m grid)');
  assert.ok(gate.fz < -0.95, 'facing north along the road');
  // three metres clear between the posts' faces, and nothing but the posts in the gap
  const clear = Math.hypot(posts[1].x - posts[0].x, posts[1].z - posts[0].z) - 2 * 0.12;
  assert.ok(Math.abs(clear - 3) < 0.05, `clear ${clear}`);
  const gy = W.ground(gate.x, gate.z);
  for (const side of [-1.15, 0, 1.15]) {
    const x = gate.x - gate.fz * side;
    const z = gate.z + gate.fx * side;
    assert.ok(!W.physics.overlapsCapsule(x, gy + 0.1, z, BODY.r, BODY.h, SURFACE_SOLIDS), `the gap is open ${side} m off its middle`);
  }
  for (const p of posts) assert.ok(W.physics.overlapsCapsule(p.x, W.ground(p.x, p.z) + 0.1, p.z, 0.1, 1.5, SURFACE_SOLIDS), 'a post is solid');
  for (const w of wings) {
    assert.ok(Math.abs(Math.hypot(w.bx - w.ax, w.bz - w.az) - 8) < 1e-6, 'a wing is eight metres');
    // the wings open toward the river, the way a flock comes
    assert.ok((w.bx - w.ax) * gate.fx + (w.bz - w.az) * gate.fz < -4, 'a wing runs back from the gate');
    for (const t of [0.1, 0.5, 0.9]) {
      const x = w.ax + (w.bx - w.ax) * t;
      const z = w.az + (w.bz - w.az) * t;
      assert.ok(W.physics.overlapsCapsule(x, W.ground(x, z) + 0.1, z, 0.1, 0.8, SURFACE_SOLIDS), 'a wing is solid');
    }
  }
  assert.ok(wings[0].bx < wings[1].bx - 10, 'the mouth is wider than ten metres');
  // the pen: east of the road, dry, level, hurdled all round but for its mouth
  assert.ok(pen.x - pen.r > gate.x + 2.6, 'east of the road');
  let lo = Infinity;
  let hi = -Infinity;
  for (let x = pen.x - pen.r; x <= pen.x + pen.r; x++) {
    for (let z = pen.z - pen.r; z <= pen.z + pen.r; z++) {
      if (Math.hypot(x - pen.x, z - pen.z) > pen.r) continue;
      assert.equal(W.water(x, z), 0);
      lo = Math.min(lo, W.ground(x, z));
      hi = Math.max(hi, W.ground(x, z));
    }
  }
  assert.ok(hi - lo < 1.5, `the pen falls ${hi - lo} m`);
  let open = 0;
  for (let k = 0; k < 72; k++) {
    const a = (k / 72) * Math.PI * 2;
    const x = pen.x + Math.sin(a) * pen.r;
    const z = pen.z + Math.cos(a) * pen.r;
    if (!W.physics.overlapsCapsule(x, W.ground(x, z) + 0.1, z, 0.12, 0.8, SURFACE_SOLIDS)) {
      open++;
      assert.ok(Math.sin(a) * pen.mx + Math.cos(a) * pen.mz > 0.9, `the ring is open at ${(a * 57.3).toFixed(0)} degrees, off its mouth`);
    }
  }
  assert.ok(open >= 2 && open <= 7, `the mouth is ${open} of 72 round the ring`);
  assert.ok(!W.physics.overlapsBall(pen.x, W.ground(pen.x, pen.z) + 1, pen.z, pen.r - 0.6, SURFACE_SOLIDS), 'nothing stands in the pen');
});

// ------------------------------------------------------------ the wolf's grass

test('tall grass stands where the wolf lies, on dry turf', () => {
  let least = 1;
  for (let k = 0; k < 16; k++) {
    for (const r of [0, 2, 4]) {
      const a = (k / 16) * Math.PI * 2;
      const x = WOLF_GRASS.x + Math.cos(a) * r;
      const z = WOLF_GRASS.z + Math.sin(a) * r;
      W.zone.surfaceAt(x, z, S);
      least = Math.min(least, S.tall);
      assert.ok(S.gravel < 0.05 && S.road < 0.05, `turf at ${x}, ${z}`);
      assert.equal(W.water(x, z), 0);
    }
  }
  assert.ok(least > 0.9, `tall ${least} within four metres of him`);
  assert.ok(!W.physics.overlapsBall(WOLF_GRASS.x, W.ground(WOLF_GRASS.x, WOLF_GRASS.z) + 0.5, WOLF_GRASS.z, 3, SURFACE_SOLIDS), 'no tree or stone where he lies');
  // and it is a stand, not the bank: the ford's way and the fold's mouth are short grass or worn earth
  for (const p of [DROVE[0], DROVE[3], SITES.flock]) {
    W.zone.surfaceAt(p.x, p.z, S);
    assert.ok(S.tall < 0.2, `no tall grass at ${p.x}, ${p.z}`);
  }
});

// ------------------------------------------------------------ the cast's places

test('the cast stands on that ground: the flock on dry turf above the ramp, Marat by the gate, the far rider at the water, the wolf in his grass', () => {
  for (let i = 0; i < 12; i++) {
    const p = flockSpot(i);
    W.zone.surfaceAt(p.x, p.z, S);
    assert.equal(openAt(W.surface, p.x, p.z).why, 'open', `sheep ${i}`);
    assert.equal(W.water(p.x, p.z), 0);
    assert.ok(S.gravel < 0.05 && S.road < 0.3, `sheep ${i} is on turf`);
    assert.ok(!W.physics.overlapsBall(p.x, W.ground(p.x, p.z) + 0.6, p.z, 1, SURFACE_SOLIDS), `sheep ${i} has a metre round her`);
  }
  assert.ok(SITES.flock.z > DROVE[0].z && Math.hypot(SITES.flock.x - DROVE[0].x, SITES.flock.z - DROVE[0].z) < 10, 'the flock is above the ramp, within ten metres of its top');
  const start = getPoi('start');
  assert.ok(Math.hypot(SITES.flock.x - start.x, SITES.flock.z - start.z) < 25, 'and within twenty-five of the start');
  // Marat: on open ground outside the gap, within three metres of the east post
  assert.equal(openAt(W.surface, SITES.marat.x, SITES.marat.z).why, 'open');
  assert.ok(Math.hypot(SITES.marat.x - FOLD.posts[1].x, SITES.marat.z - FOLD.posts[1].z) < 3);
  assert.ok(Math.abs((SITES.marat.x - FOLD.gate.x) * -FOLD.gate.fz + (SITES.marat.z - FOLD.gate.z) * FOLD.gate.fx) > FOLD.gate.width / 2 + 0.5, 'not in the gateway');
  // the far-bank rider: dry, on the north shore, water within two metres, in view from the start
  const far = SITES.far;
  assert.equal(W.water(far.x, far.z), 0);
  assert.equal(openAt(W.surface, far.x, far.z).why, 'open');
  let shore = Infinity;
  for (let k = 0; k < 64; k++) {
    const a = (k / 64) * Math.PI * 2;
    for (let r = 0.1; r < shore; r += 0.1) if (W.water(far.x + Math.cos(a) * r, far.z + Math.sin(a) * r) > 0.05) shore = r;
  }
  assert.ok(shore <= 2, `water ${shore} m from him`);
  const ya = W.ground(start.x, start.z) + 1.7;
  const yb = W.ground(far.x, far.z) + 1.7;
  const len = Math.hypot(far.x - start.x, far.z - start.z);
  for (let i = 1; i < len; i++) {
    const t = i / len;
    const x = start.x + (far.x - start.x) * t;
    const z = start.z + (far.z - start.z) * t;
    assert.ok(ya + (yb - ya) * t > W.ground(x, z), `the bank hides him at ${x.toFixed(0)}, ${z.toFixed(0)}`);
  }
  assert.deepEqual(SITES.wolf, { x: WOLF_GRASS.x, z: WOLF_GRASS.z });
});

// ------------------------------------------------------------ the sheep's body

const DT = 1 / 60;
const WALK = 0.9; // a sheep's walk, m/s (beast-body.ts SHEEP.gaits[0])

interface Walk {
  arrived: boolean;
  secs: number;
  dist: number;
  deepest: number;
  steepest: number;
  through: boolean;
  why: string;
  x: number;
  z: number;
}

/**
 * Walk a sheep's body from `from` through `marks` at a walk: her capsule on the character controller, her step,
 * her steepest slope, gravity. She will not put a foot in water over her knee: such a step is not taken. She has
 * arrived when she stands within 0.6 m of the last mark; she has failed when she gains under a metre in four seconds.
 */
function walk(from: { x: number; z: number }, marks: Array<{ x: number; z: number }>): Walk {
  const b = W.physics.createCharacter({ radius: SHEEP_BODY.r, height: SHEEP_BODY.h, stepHeight: SHEEP_BODY.step, maxSlope: SHEEP_BODY.slope, snap: 0.3 });
  b.teleport(from.x, W.ground(from.x, from.z) + 0.05, from.z);
  const out: Walk = { arrived: false, secs: 0, dist: 0, deepest: 0, steepest: 0, through: false, why: '', x: from.x, z: from.z };
  let vy = 0;
  let k = 0;
  let side = 0;
  let checkAt = 0;
  let checkX = from.x;
  let checkZ = from.z;
  // the steepest metre she walks, by the ground under her at each metre's ends
  let lastX = from.x;
  let lastZ = from.z;
  const g = FOLD.gate;
  for (let f = 0; f < 600 * 60 && k < marks.length; f++) {
    const p = b.position;
    const m = marks[k];
    const dx = m.x - p.x;
    const dz = m.z - p.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.6) {
      k++;
      continue;
    }
    const sx = (dx / d) * WALK * DT;
    const sz = (dz / d) * WALK * DT;
    if (W.water(p.x + (dx / d) * SHEEP_BODY.r, p.z + (dz / d) * SHEEP_BODY.r) > SHEEP_BODY.wade) {
      out.why = `water ${f2(W.water(p.x + (dx / d) * SHEEP_BODY.r, p.z + (dz / d) * SHEEP_BODY.r))} m deep ahead`;
      break;
    }
    vy = b.grounded ? -1 : Math.max(-50, vy - 9.81 * DT);
    const got = b.move(sx, vy * DT, sz);
    out.dist += Math.hypot(got.x, got.z);
    out.secs += DT;
    out.deepest = Math.max(out.deepest, W.water(p.x, p.z));
    const gone = Math.hypot(p.x - lastX, p.z - lastZ);
    if (gone >= 1) {
      out.steepest = Math.max(out.steepest, Math.abs(W.ground(p.x, p.z) - W.ground(lastX, lastZ)) / gone);
      lastX = p.x;
      lastZ = p.z;
    }
    // the gate: its line crossed the right way, between the posts (7.4: a line with a width and a facing)
    const s = (p.x - g.x) * g.fx + (p.z - g.z) * g.fz;
    if (side < 0 && s >= 0 && Math.abs((p.x - g.x) * -g.fz + (p.z - g.z) * g.fx) < g.width / 2) out.through = true;
    side = s;
    if (out.secs - checkAt >= 4) {
      if (Math.hypot(p.x - checkX, p.z - checkZ) < 1) {
        out.why = `stopped at (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`;
        break;
      }
      checkAt = out.secs;
      checkX = p.x;
      checkZ = p.z;
    }
  }
  out.arrived = k >= marks.length;
  out.x = b.position.x;
  out.z = b.position.z;
  b.remove();
  return out;
}

{
  const g = FOLD.gate;
  // the drove: the flock's start, the top of the south ramp, the ford's two ends, the gate, three metres through it
  const way = [DROVE[0], DROVE[1], DROVE[2], { x: g.x - g.fx * 3, z: g.z - g.fz * 3 }, { x: g.x + g.fx * 3, z: g.z + g.fz * 3 }];
  const w = walk(SITES.flock, way);
  test(`a sheep's body walks from the flock's start to the fold's gate and through it: ${w.dist.toFixed(0)} m in ${w.secs.toFixed(0)} s at a walk, water to ${f2(w.deepest)} m, steepest metre 1 in ${(1 / Math.max(w.steepest, 1e-6)).toFixed(1)}`, () => {
    assert.ok(w.arrived, w.why || 'did not arrive');
    assert.ok(w.through, 'she crossed the gate\'s line between its posts, going north');
    assert.ok(w.deepest <= SHEEP_BODY.wade && w.deepest > 0.1, `water ${w.deepest}`);
    assert.ok(w.steepest <= FORD.steepest, `steepest metre ${w.steepest}`);
    // at a walk all the way: nothing held her up
    assert.ok(w.secs < (w.dist / WALK) * 1.05 + 1, `${w.secs} s for ${w.dist} m`);
  });
}

test('the same body is turned by what should turn it: the river beside the ford, the bank beside the ramp, a wing of the fold', () => {
  // twenty metres upstream of the ford, straight at the far bank: the water is over her knee
  const river = walk({ x: FORD.x - 20, z: FORD.south + 8 }, [{ x: FORD.x - 20, z: FORD.north - 10 }]);
  assert.ok(!river.arrived && /water/.test(river.why), `the river: ${river.why}`);
  // up the north bank as the river left it, ten metres west of the ramp: too steep for her
  const bank = walk({ x: FORD.x - 10, z: 154 }, [{ x: FORD.x - 10, z: 140 }]);
  assert.ok(!bank.arrived && /stopped/.test(bank.why) && bank.z > 144, `the bank: ${bank.why || 'climbed'}`);
  // through the west wing from outside it, toward the gate's mouth
  const wing = FOLD.wings[0];
  const mx = (wing.ax + wing.bx) / 2;
  const mz = (wing.az + wing.bz) / 2;
  const nx = -(wing.bz - wing.az) / 8;
  const nz = (wing.bx - wing.ax) / 8;
  const out = (FOLD.gate.x - mx) * nx + (FOLD.gate.z - mz) * nz > 0 ? -1 : 1;
  const hurdle = walk({ x: mx + nx * out * 3, z: mz + nz * out * 3 }, [{ x: mx - nx * out * 3, z: mz - nz * out * 3 }]);
  assert.ok(!hurdle.arrived && /stopped/.test(hurdle.why), `the wing: ${hurdle.why}`);
});

done();
