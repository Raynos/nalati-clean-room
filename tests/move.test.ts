// The move down (docs/V2-BUILD.md order 7.5; 7.7), on the real solid world under node: the high camp loaded in
// the storm, the herd and the string brought down the Coiling Dragon Climb and the roads, over the river by the
// bridge and by the ford, to the road camp. The bot's driving is tools/move/drover.js, the same the browser bot
// rides by. The rider here has no horse under him: a point that turns at 2.2 rad/s and gathers 3 m/s each second.
// Run: node tests/move.test.ts   (MOVE_LOG=1 prints the ride every ten seconds)

import assert from 'node:assert/strict';
import { WindField } from '../src/core/wind.ts';
import { HOUSES, LOADS, MARES, MOVE, MoveDown, SITES, brinkDist, roadCamp, summerTrip, tripOf, type MoveSave, type MoveWorld, type Via } from '../src/game/move.ts';
import { newSurface } from '../src/world/layout.ts';
import { createDrover } from '../tools/move/drover.js';
import { buildWorld } from './world-fixture.ts';

declare const process: { env: Record<string, string | undefined>; exit(code: number): never };
const DT = 1 / 30;
const LOG = !!process.env.MOVE_LOG;
let passed = 0;
function test(name: string, fn: () => string | void): void {
  if (process.env.MOVE_ONLY && !name.includes(process.env.MOVE_ONLY)) return;
  const line = fn();
  passed++;
  console.log(`ok - ${name}${line ? ': ' + line : ''}`);
}

const W = await buildWorld('high');
const S = newSurface();
const wind = new WindField();
wind.set(Math.PI / 2, 6, 1.4, 0);
const world: MoveWorld = {
  physics: W.physics,
  ground: W.ground,
  water: W.water,
  deck: (x, z) => W.props.deckAt(x, z) !== undefined,
  tall: (x, z) => W.zone.surfaceAt(x, z, S).tall,
  scent: (fx, fz, tx, tz) => wind.scentFactor(fx, fz, tx, tz),
  light: () => 0.7,
};

interface Rider {
  x: number;
  z: number;
  yaw: number;
  speed: number;
}

/** Ride the move with the bot's driving until it is done, or for `secs`; `stop` ends it early. */
function ride(m: MoveDown, secs: number, o: { skip?: string[]; r?: Rider; stop?: (m: MoveDown) => boolean } = {}): Rider {
  const D = createDrover(m.route, { skip: o.skip });
  const hc = m.phase === 'load' ? HOUSES.elder[m.trip.from] : m.route.at(Math.max(0, m.lead - 30));
  const r = o.r ?? { x: hc.x, z: hc.z + 3, yaw: 0, speed: 0 };
  let logT = 0;
  for (let k = 0; k < secs / DT && m.phase !== 'done'; k++) {
    const taken = new Set(m.riders.map((q) => q.load));
    const cmd = D.tick({
      dt: DT, rider: r, phase: m.phase,
      loads: m.loads.map((l, i) => ({ id: l.id, x: l.x, z: l.z, roped: l.roped, taken: taken.has(i) })),
      herd: m.moving.map((h) => { const f = m.along(h.animal); return { id: h.id, x: h.animal.x, z: h.animal.z, s: f.s, off: f.off, panic: h.animal.panic }; }),
      brink: m.route.brink, river: m.route.river,
    });
    const dx = cmd.x - r.x, dz = cmd.z - r.z;
    let want = cmd.speed;
    if (Math.hypot(dx, dz) > 0.3) {
      const off = Math.atan2(Math.sin(Math.atan2(dx, dz) - r.yaw), Math.cos(Math.atan2(dx, dz) - r.yaw));
      r.yaw += Math.max(-2.2 * DT, Math.min(2.2 * DT, off));
      if (Math.abs(off) > 1.2) want = Math.min(want, 1.5);
    } else want = 0;
    r.speed += Math.max(-5 * DT, Math.min(3 * DT, want - r.speed));
    const vx = Math.sin(r.yaw) * r.speed, vz = Math.cos(r.yaw) * r.speed;
    r.x += vx * DT;
    r.z += vz * DT;
    m.step(DT, { x: r.x, z: r.z, vx, vz, mounted: true });
    if (LOG && (logT += DT) >= 10) {
      logT = 0;
      const res = m.result();
      console.log(`  t ${m.time.toFixed(0)} ${m.phase} lead ${m.lead.toFixed(0)}/${m.route.length} tail ${m.tail.toFixed(0)} held ${m.held} herd ${m.moving.length} lost ${res.lostAnimals.length} arrived ${res.arrived.length} rider ${r.x.toFixed(0)},${r.z.toFixed(0)} ${cmd.mode} riders ${m.riders.map((q) => q.slot + '@' + q.source.x.toFixed(0) + ',' + q.source.z.toFixed(0)).join(' ')} ${m.moving.map((h) => m.along(h.animal).s.toFixed(0) + (h.animal.panic > 0 ? '!' : '') + (W.water(h.animal.x, h.animal.z) > 0.1 ? 'w' + W.water(h.animal.x, h.animal.z).toFixed(1) : '') + (process.env.MOVE_LOG === '2' ? '@' + h.animal.x.toFixed(0) + ',' + h.animal.z.toFixed(0) + ':' + h.animal.pressed.toFixed(2) : '')).join(',')}`);
    }
    if (process.env.MOVE_DUMP && m.time > Number(process.env.MOVE_DUMP)) {
      for (const h of m.moving) {
        const a = h.animal as unknown as Record<string, unknown>;
        console.log(h.id, JSON.stringify({ x: h.animal.x, z: h.animal.z, ground: W.ground(h.animal.x, h.animal.z), speed: a.speed, yaw: a.yaw, panic: a.panic, upset: a.upset, eased: a.eased, pressed: a.pressed, tx: a.tx, tz: a.tz, look: a.look, way: (m as unknown as { field: { way?: (x: unknown) => unknown } }).field?.way?.(h.animal) }));
      }
      console.log('rider', r, 'cmd', cmd);
      process.exit(0);
    }
    if (o.stop?.(m)) break;
  }
  return r;
}

const fresh = (via: Via, seed = 3): MoveDown => new MoveDown(world, via, seed);
/** A move without its assist (MOVE_ARCADE): the rules that lose an animal are tested as they are (the bad riders are tests/arcade-move.test.ts). */
const bare = (via: Via, seed = 3): MoveDown => {
  const m = fresh(via, seed);
  m.arcade = false;
  return m;
};

test('the two routes, and their marks', () => {
  const out: string[] = [];
  for (const via of ['bridge', 'ford'] as const) {
    const m = fresh(via);
    const R = m.route;
    assert.ok(R.length > 650 && R.length < 760, `${via}: ${R.length} m`);
    assert.ok(R.river[0] > 0 && R.river[1] > R.river[0], `${via}: river ${R.river}`);
    assert.ok(R.brink[0] > 0 && R.brink[1] - R.brink[0] > 20, `${via}: brink ${R.brink}`);
    out.push(`${via} ${R.length} m, river ${R.river[0]}-${R.river[1]}, brink ${R.brink[0]}-${R.brink[1]}`);
    m.dispose();
  }
  return out.join('; ');
});

const kept: Partial<Record<Via, MoveSave>> = {};
for (const via of ['bridge', 'ford'] as const) {
  test(`the bot brings the camp down by the ${via}`, () => {
    const m = fresh(via);
    ride(m, 1500);
    const res = m.result();
    assert.equal(res.phase, 'done', `${via}: ${res.phase} at ${m.time.toFixed(0)} s, lead ${m.lead.toFixed(0)}`);
    assert.equal(res.lost, 0, `${via}: loads lost ${res.loadLost}`);
    if (via === 'bridge') assert.equal(res.wet, 0, 'the bridge keeps the loads dry');
    else assert.equal(res.wet, LOADS.length, 'the ford wets every load');
    assert.ok(res.arrived.length >= 10, `${via}: arrived ${res.arrived.length} of ${m.herd.length}, lost ${JSON.stringify(res.lostAnimals)}`);
    kept[via] = JSON.parse(JSON.stringify(m.save())) as MoveSave;
    m.dispose();
    return `${m.time.toFixed(0)} s; ${res.dry} dry, ${res.wet} wet; ${res.arrived.length} of ${m.herd.length} arrived; lost ${res.lostAnimals.map((l) => l.id + ' (' + l.why + ')').join(', ') || 'none'}`;
  });
}

test('the road camp after a reload: the mares that arrived are named, the loads dry by the bridge and wet by the ford', () => {
  const out: string[] = [];
  for (const via of ['bridge', 'ford'] as const) {
    const s = kept[via]!;
    const camp = roadCamp(JSON.parse(JSON.stringify(s)) as MoveSave)!;
    assert.ok(camp, `${via}: no road camp`);
    const mares = s.mares;
    assert.ok(mares.length > 0 && mares.every((n) => MARES.some((m) => m.name === n)), `${via}: mares ${mares}`);
    assert.equal(camp.herd.filter((h) => h.id.startsWith('mare:')).length, mares.length);
    for (const l of camp.loads) assert.equal(l.state, via === 'bridge' ? 'dry' : 'wet', `${via}: ${l.id} ${l.state}`);
    out.push(`${via}: ${mares.join(', ')}`);
  }
  return out.join('; ');
});

test('a load not roped when the camp leaves is lost (the player ropes none: the two riders cannot rope all ten in time), and its yurt stands without it at the road camp', () => {
  const m = fresh('bridge', 5);
  ride(m, MOVE.loadSecs + 2, { skip: LOADS.map((l) => l.id), stop: (q) => q.phase === 'road' });
  const lost = m.result().loadLost;
  assert.ok(lost.length > 0, 'something is left');
  // the rest of the move is the bot's, done
  ride(m, 1500);
  const s = JSON.parse(JSON.stringify(m.save())) as MoveSave;
  const camp = roadCamp(s)!;
  for (const id of lost) assert.ok(!camp.loads.some((l) => l.id === id), `${id} is not at the road camp`);
  const elder = camp.yurts.find((y) => y.house === 'elder')!;
  if (lost.includes('elder:door')) assert.ok(elder.missing.includes('door'), 'the elder\'s yurt stands without its door');
  m.dispose();
  return `lost ${lost.join(', ')}; the elder's yurt without ${elder.missing.join(', ') || 'nothing'}`;
});

test('a save in mid-river resumes there', () => {
  const m = fresh('ford', 7);
  ride(m, 1500, { stop: (q) => q.phase === 'road' && q.loads.some((l) => l.state === 'wet') && q.loads.some((l) => l.state === 'dry' && l.roped) });
  const s = JSON.parse(JSON.stringify(m.save())) as MoveSave;
  const wetNow = m.loads.filter((l) => l.state === 'wet').length;
  m.dispose();
  const n = fresh('ford', 7);
  n.load(s);
  assert.equal(n.phase, 'road');
  assert.equal(n.lead, s.lead);
  assert.equal(n.loads.filter((l) => l.state === 'wet').length, wetNow);
  const inRiver = n.loads.filter((l) => l.roped && l.s >= n.route.river[0] - 2 && l.s <= n.route.river[1] + 2);
  assert.ok(inRiver.length > 0, 'a beast stands in the river');
  for (const h of n.herd) assert.ok(Math.hypot(h.animal.x - s.herd[h.id].x, h.animal.z - s.herd[h.id].z) < 0.01);
  // and goes on from there to the road camp
  ride(n, 1500);
  assert.equal(n.phase, 'done');
  assert.equal(n.result().wet, LOADS.length);
  n.dispose();
  return `${wetNow} wet at the save, ${inRiver.length} in the river; on to the road camp, ${LOADS.length} wet`;
});

test('one left eighty metres behind the last rider is lost, with the sign at sixty', () => {
  const m = bare('bridge', 9);
  ride(m, 1500, { stop: (q) => q.phase === 'road' && q.lead > 300 });
  const h = m.moving[m.moving.length - 1];
  // back up the road from the hindmost of the riders (the camp's two ride with the string's tail when the herd is
  // ahead of it), to where none of them is within a hundred metres (on the climb the legs lie close)
  const riders = [m.player, ...m.riders.map((q) => q.source)];
  const last = Math.min(...riders.map((q) => m.route.find(q.x, q.z).s));
  let bs = last - 90;
  const far = (s: number): boolean => { const p = m.route.at(s); return riders.every((q) => Math.hypot(q.x - p.x, q.z - p.z) > 100); };
  while (bs > 0 && !far(bs)) bs -= 5;
  assert.ok(bs > 0, 'a place out of sight behind the riders');
  const back = m.route.at(bs);
  // she is taken back up the road, out of everyone's sight, and stays (taken, not walked: where she was is forgotten,
  // as a reload forgets it)
  h.animal.x = back.x;
  h.animal.z = back.z;
  (m as unknown as { hint: Map<number, number> }).hint.delete(h.animal.id);
  for (let k = 0; k < 90; k++) {
    h.animal.x = back.x;
    h.animal.z = back.z;
    m.step(DT, { x: m.player.x, z: m.player.z, vx: 0, vz: 0, mounted: true });
  }
  assert.equal(h.state, 'lost');
  assert.equal(h.why, 'behind');
  const sign = m.events.find((e) => e.type === 'sign' && e.why === 'behind' && e.ids.includes(h.id));
  const lost = m.events.find((e) => e.type === 'lost' && e.id === h.id);
  assert.ok(sign && lost && sign.t <= lost.t, 'the sign comes first');
  m.dispose();
  return `${h.id} lost (behind)`;
});

test('one that panics within six metres of the brink goes over; the herd coming up on it is the sign', () => {
  const m = bare('ford', 11);
  ride(m, 1500, { stop: (q) => q.moving.some((h) => brinkDist(h.animal.x, h.animal.z) < MOVE.brink) });
  const h = m.moving.find((q) => brinkDist(q.animal.x, q.animal.z) < MOVE.brink)!;
  assert.ok(m.events.some((e) => e.type === 'sign' && e.why === 'brink'), 'the brink was signed');
  h.animal.panic = 3;
  m.step(DT, { x: m.player.x, z: m.player.z, vx: 0, vz: 0, mounted: true });
  assert.equal(h.state, 'lost');
  assert.equal(h.why, 'brink');
  const calm = m.moving.filter((q) => brinkDist(q.animal.x, q.animal.z) < MOVE.brink && q.animal.panic <= 0);
  m.dispose();
  return `${h.id} over the brink; ${calm.length} calm beside it kept`;
});

test('in the storm, one not gathered when the string reaches the river is lost, named before it', () => {
  const m = bare('bridge', 13);
  // early on the road (the herd goes on ahead of the string, and is over the river before the string is near it)
  ride(m, 1500, { stop: (q) => q.phase === 'road' && q.lead > 60 });
  const h = m.moving[0];
  // she is off on her own on the far side of the road, out of the body of the herd, and is not fetched
  const at = m.route.at(m.along(h.animal).s);
  const away = { x: h.animal.x - at.dz * 30, z: h.animal.z + at.dx * 30 };
  let reached = false;
  for (let k = 0; k < 20000 && !reached; k++) {
    h.animal.x = away.x;
    h.animal.z = away.z;
    m.step(DT, { x: m.player.x, z: m.player.z, vx: 0, vz: 0, mounted: true });
    reached = m.lead >= m.route.river[0];
  }
  assert.ok(reached, 'the string reaches the river');
  assert.equal(h.state, 'lost');
  assert.equal(h.why, 'storm');
  const sign = m.events.find((e) => e.type === 'sign' && e.why === 'storm' && e.ids.includes(h.id));
  assert.ok(sign, 'she was named before the river');
  m.dispose();
  return `${h.id} lost (storm), named ${(m.route.river[0] - 0).toFixed(0)} m along`;
});

// the summer (order 8.7): the camp goes on moving with the grass, up to the high camp and back down to the road camp,
// by the same route either way and in calm weather; what the move down lost does not set out
for (const [to, via] of [['high', 'bridge'], ['road', 'ford']] as const) {
  test(`in the summer the bot brings the camp ${to === 'high' ? 'up to the high camp' : 'down to the road camp'} by the ${via}, with no thunder`, () => {
    const herd = MARES.flatMap((q) => ['mare:' + q.id, ...(q.foal ? ['foal:' + q.id] : [])]).filter((id) => id !== 'mare:qasqa');
    const loads = LOADS.map((l) => l.id).filter((id) => id !== 'elder:door');
    const m = new MoveDown(world, via, 17, summerTrip(to, { herd, loads }));
    assert.equal(m.route.at(0).x === SITES[m.trip.from].x || Math.hypot(m.route.at(0).x - SITES[m.trip.from].x, m.route.at(0).z - SITES[m.trip.from].z) < 20, true, 'the route sets out from the camp it leaves');
    ride(m, 1800);
    const res = m.result();
    assert.equal(res.phase, 'done', `${to}: ${res.phase} at ${m.time.toFixed(0)} s, lead ${m.lead.toFixed(0)}`);
    assert.ok(!m.events.some((e) => e.type === 'thunder'), 'no thunder in the summer');
    assert.deepEqual(res.loadLost, ['elder:door'], 'only what was lost before is not with it');
    const end = SITES[to];
    for (const h of m.herd.filter((q) => q.state === 'arrived')) assert.ok(Math.hypot(h.animal.x - end.x, h.animal.z - end.z) < MOVE.arrive + 8, `${h.id} is in at ${to}`);
    assert.ok(res.arrived.length >= herd.length - 2, `${to}: arrived ${res.arrived.length} of ${herd.length}, lost ${JSON.stringify(res.lostAnimals)}`);
    assert.ok(!res.arrived.includes('mare:qasqa'), 'one lost before does not come');
    // kept, and put back done at the camp it went to
    const s = JSON.parse(JSON.stringify(m.save())) as MoveSave;
    assert.equal(s.move, 'summer');
    assert.equal(s.to, to);
    const n = new MoveDown(world, via, 17, tripOf(s));
    n.load(s);
    for (const l of n.loads.filter((q) => q.state !== 'lost')) assert.ok(Math.hypot(l.x - HOUSES[l.house][to].x, l.z - HOUSES[l.house][to].z) < 4, `${l.id} roped at its place at ${to}`);
    m.dispose();
    n.dispose();
    return `${m.time.toFixed(0)} s; ${res.arrived.length} of ${herd.length} in; lost ${res.lostAnimals.map((l) => l.id + ' (' + l.why + ')').join(', ') || 'none'}`;
  });
}

console.log(`${passed} passed`);
