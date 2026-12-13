// The wild herd and the passive critters on the real baked zone.
// Run: node tests/ai-herd.test.ts (also imported by tests/ai.test.ts)

import assert from 'node:assert/strict';
import { CRITTER, CRITTER_STATE, Critters } from '../src/game/ai/critters.ts';
import { HERD_STATE, HORSE_ROLE, Herd, type HerdWorld, SpatialGrid } from '../src/game/ai/herd.ts';
import { HALF, getPoi, getZone } from '../src/world/layout.ts';
import { HORSE_BODY, capsuleGap } from '../src/game/bodies.ts';

const zone = getZone();
const DT = 1 / 60;

function makeWorld(): HerdWorld & { cues: Record<string, number>; wolves: Float32Array } {
  const cues: Record<string, number> = {};
  return {
    time: 0,
    heightAt: (x, z) => zone.heightAt(x, z),
    blocked: (x, z) => Math.abs(x) > HALF - 1 || Math.abs(z) > HALF - 1 || zone.waterDepthAt(x, z) > 0.6 || zone.slopeAt(x, z) > 0.7,
    player: { x: 0, z: 0, speed: 0, mounted: false, concealed: false },
    wolves: new Float32Array(16),
    wolfCount: 0,
    cue: (name) => {
      cues[name] = (cues[name] ?? 0) + 1;
    },
    cues,
  };
}

function finiteHerd(h: Herd): boolean {
  for (let i = 0; i < h.n; i++) {
    if (!Number.isFinite(h.x[i]) || !Number.isFinite(h.z[i]) || !Number.isFinite(h.yaw[i]) || !Number.isFinite(h.speed[i]) || !Number.isFinite(h.gait[i])) return false;
    if (h.gait[i] < 0 || h.gait[i] > 4 || h.state[i] > 3) return false;
  }
  return true;
}

function counts(h: Herd): number[] {
  const c = [0, 0, 0, 0];
  for (let i = 1; i < h.n; i++) c[h.state[i]]++;
  return c;
}

const results: string[] = [];

// ------------------------------------------------------------ herd: calm, stampede, regroup

{
  const w = makeWorld();
  const h = new Herd(300);
  const step = (sec: number, each?: () => void): void => {
    for (let k = 0; k < Math.round(sec * 60); k++) {
      w.time += DT;
      each?.();
      h.update(DT, w);
      if (k % 30 === 0) assert.ok(finiteHerd(h), `herd NaN at t=${w.time}`);
    }
  };

  // roles: the wild stallion, a stallion per band, foals with mares
  assert.equal(h.role[0], HORSE_ROLE.wild);
  let stallions = 0;
  let foals = 0;
  for (let i = 1; i < h.n; i++) {
    if (h.role[i] === HORSE_ROLE.stallion) stallions++;
    if (h.role[i] === HORSE_ROLE.foal) {
      foals++;
      assert.equal(h.role[h.mother[i]], HORSE_ROLE.mare, 'foal mother is a mare');
    }
  }
  assert.ok(stallions >= 15 && foals > 30, `bands: ${stallions} stallions, ${foals} foals`);

  // calm: grazing round the home range
  step(40);
  const base = counts(h);
  assert.equal(base[HERD_STATE.run], 0, 'nobody runs when nothing threatens');
  assert.ok(base[HERD_STATE.graze] > 150, `mostly grazing: ${base}`);
  assert.ok(Math.hypot(h.cx - h.homeX, h.cz - h.homeZ) < 25, 'herd stays on its range');
  const baseSpread = h.spread;
  assert.ok(baseSpread > 10 && baseSpread < 40, `loose bands, spread ${baseSpread.toFixed(1)}`);

  // foals stay at their mares
  let foalGap = 0;
  for (let i = 1; i < h.n; i++) if (h.role[i] === HORSE_ROLE.foal) foalGap += Math.hypot(h.x[i] - h.x[h.mother[i]], h.z[i] - h.z[h.mother[i]]);
  assert.ok(foalGap / foals < 4, `foals near mares (${(foalGap / foals).toFixed(1)} m)`);

  // a rider charges in from the east at a gallop
  const p = w.player;
  p.x = h.cx + 60;
  p.z = h.cz;
  p.mounted = true;
  p.speed = 12;
  const c0x = h.cx;
  const c0z = h.cz;
  let peakRun = 0;
  let awayDot = 0;
  step(4, () => {
    p.x -= 12 * DT;
  });
  {
    const c = counts(h);
    peakRun = c[HERD_STATE.run];
    // velocity of runners points away from the rider
    let sum = 0;
    let m = 0;
    for (let i = 1; i < h.n; i++) {
      if (h.state[i] !== HERD_STATE.run) continue;
      const ax = h.x[i] - p.x;
      const az = h.z[i] - p.z;
      const al = Math.hypot(ax, az) || 1;
      sum += (Math.sin(h.yaw[i]) * ax + Math.cos(h.yaw[i]) * az) / al;
      m++;
    }
    awayDot = sum / Math.max(1, m);
  }
  assert.ok(peakRun > 0.85 * (h.n - 1), `stampede: ${peakRun} running`);
  assert.ok(h.stampeding && (w.cues.stampede ?? 0) >= 1, 'stampede flagged and cued');
  assert.ok(awayDot > 0.5, `running away from the rider (dot ${awayDot.toFixed(2)})`);
  let galloping = 0;
  for (let i = 1; i < h.n; i++) if (h.gait[i] > 3.3) galloping++;
  assert.ok(galloping > 0.6 * h.n, `galloping gait (${galloping})`);

  // the rider reins in; the mass carries on, then settles
  p.speed = 0;
  step(10);
  const moved = Math.hypot(h.cx - c0x, h.cz - c0z);
  const dAway = Math.hypot(h.cx - p.x, h.cz - p.z);
  assert.ok(moved > 35, `the herd covered ground (${moved.toFixed(0)} m)`);
  assert.ok(dAway > 45, `and is well clear of the rider (${dAway.toFixed(0)} m)`);
  step(50);
  const after = counts(h);
  assert.equal(after[HERD_STATE.run], 0, `settled: ${after}`);
  assert.ok(!h.stampeding && (w.cues.settle ?? 0) >= 1, 'settle cued');
  assert.ok(after[HERD_STATE.graze] + after[HERD_STATE.walk] > 0.95 * (h.n - 1), `calm again: ${after}`);
  step(60);
  assert.ok(h.spread < baseSpread * 1.6 + 5, `regrouped: spread ${h.spread.toFixed(1)} vs ${baseSpread.toFixed(1)}`);
  results.push(`stampede ${peakRun}/${h.n - 1} running, moved ${moved.toFixed(0)} m, regroup spread ${h.spread.toFixed(1)} (base ${baseSpread.toFixed(1)})`);

  // a quest drives the herd through a chosen point
  p.x = -200;
  p.z = 200;
  // an open stretch of the plateau, well away from where they settled
  const gx = Math.hypot(h.cx - 150, h.cz + 160) > 35 ? 150 : 200;
  const gz = -160;
  h.driveTo(gx, gz);
  let t = 0;
  while (h.driving && t < 40) {
    step(0.5);
    t += 0.5;
  }
  assert.ok(!h.driving, 'drive arrived');
  assert.ok(Math.hypot(h.cx - gx, h.cz - gz) < h.driveR + 6, 'herd reached the drive point');
  step(8);
  assert.ok(Math.hypot(h.cx - gx, h.cz - gz) < 40, `no wild overshoot (${Math.hypot(h.cx - gx, h.cz - gz).toFixed(0)} m)`);
  results.push(`driveTo arrived in ${t} s`);

  // thunder
  step(40);
  h.spook(h.cx + 30, h.cz + 10, 1);
  step(2);
  assert.ok(counts(h)[HERD_STATE.run] > 0.8 * (h.n - 1), `thunder stampedes the herd: ${counts(h)} panic ${h.panic.toFixed(2)} spread ${h.spread.toFixed(0)}`);

  // wolves
  step(60);
  assert.equal(counts(h)[HERD_STATE.run], 0, 'calm before the wolves');
  w.wolves[0] = h.cx - 20;
  w.wolves[1] = h.cz;
  w.wolfCount = 1;
  step(2);
  assert.ok(counts(h)[HERD_STATE.run] > 0.8 * (h.n - 1), 'wolves stampede the herd');
  w.wolfCount = 0;

  // long run sanity, everybody on good ground
  step(120);
  assert.ok(finiteHerd(h), 'finite after long run');
  let onBad = 0;
  for (let i = 0; i < h.n; i++) if (w.blocked(h.x[i], h.z[i])) onBad++;
  assert.ok(onBad <= 3, `horses on blocked ground: ${onBad}`);
}

// ------------------------------------------------------------ no horse on a face
// Under the game's own rule for blocked ground (a cliff is a rise of 1.25 m in a metre: 51 degrees), the herd
// still keeps off every face steeper than 35 degrees: grazing, in a stampede, and when it settles after.
{
  const w = makeWorld();
  w.blocked = (x, z) => {
    if (Math.abs(x) > 246 || Math.abs(z) > 246 || zone.waterDepthAt(x, z) > 0.9) return true;
    const y = zone.heightAt(x, z);
    return Math.max(Math.abs(zone.heightAt(x + 1, z) - y), Math.abs(zone.heightAt(x, z + 1) - y)) > 1.25;
  };
  const h = new Herd(300, { seed: 1234 });
  h.remove(0);
  let worst = 0;
  const run = (sec: number): void => {
    for (let k = 0; k < Math.round(sec * 60); k++) {
      w.time += DT;
      h.update(DT, w);
      if (k % 60 === 0) for (let i = 1; i < h.n; i++) worst = Math.max(worst, zone.slopeAt(h.x[i], h.z[i]));
    }
  };
  run(180);
  h.spook(h.x[40], h.z[40], 1);
  run(120);
  const deg = (worst * 180) / Math.PI;
  assert.ok(deg < 35.5, `a horse stood on a face of ${deg.toFixed(1)} degrees`);
  results.push(`no horse on a face: the steepest ground under any of 299, grazing and stampeding, ${deg.toFixed(1)} degrees`);
}

// ------------------------------------------------------------ the wild stallion

{
  // a fast, upright approach makes him bolt
  const w = makeWorld();
  const h = new Herd(60, { seed: 5 });
  for (let k = 0; k < 120; k++) {
    w.time += DT;
    h.update(DT, w);
  }
  const p = w.player;
  const sx = h.x[0];
  const sz = h.z[0];
  p.x = sx + 45;
  p.z = sz;
  p.speed = 5;
  let boltD = 0;
  for (let k = 0; k < 60 * 10 && !h.stallionFleeing; k++) {
    w.time += DT;
    const dx = h.x[0] - p.x;
    const dz = h.z[0] - p.z;
    const d = Math.hypot(dx, dz);
    p.x += (dx / d) * 5 * DT;
    p.z += (dz / d) * 5 * DT;
    h.update(DT, w);
    boltD = d;
  }
  assert.ok(h.stallionFleeing, 'stallion bolts from a running approach');
  assert.ok(boltD > 15, `he bolts early (${boltD.toFixed(1)} m)`);
  assert.equal(h.state[0], HERD_STATE.run);
  assert.ok((w.cues.whinny ?? 0) >= 1, 'whinny cued');
  results.push(`stallion bolts at ${boltD.toFixed(1)} m from a running approach`);
}
{
  // a slow, low approach through the grass reaches him
  const w = makeWorld();
  const h = new Herd(60, { seed: 5 });
  for (let k = 0; k < 120; k++) {
    w.time += DT;
    h.update(DT, w);
  }
  const p = w.player;
  p.x = h.x[0] + 40;
  p.z = h.z[0];
  p.speed = 1.2;
  p.concealed = true;
  let reached = false;
  for (let k = 0; k < 60 * 60 && !reached; k++) {
    w.time += DT;
    const dx = h.x[0] - p.x;
    const dz = h.z[0] - p.z;
    const d = Math.hypot(dx, dz);
    if (d > 2) {
      p.x += (dx / d) * 1.2 * DT;
      p.z += (dz / d) * 1.2 * DT;
    }
    h.update(DT, w);
    assert.ok(!h.stallionFleeing, 'a slow concealed approach never spooks him');
    reached = h.stallionReachable;
  }
  assert.ok(reached, 'the player reached the stallion');
  assert.ok(h.stallionCalm > 0.25, `calm enough (${h.stallionCalm.toFixed(2)})`);
  h.remove(0);
  w.time += DT;
  h.update(DT, w);
  assert.equal(h.active[0], 0);
  results.push('stallion tolerates a slow concealed approach');
}

// ------------------------------------------------------------ bodies keep apart (clip QA B)
// No two horses overlap deeper than about 0.3 m, grazing or in a stampede, and none overlaps the rider: his horse's
// capsule as he gallops through the herd, or his body as he walks among it (src/game/bodies.ts).
{
  const w = makeWorld();
  const h = new Herd(300, { seed: 1234 });
  h.remove(0);
  const g = [0, 0];
  const foal = (i: number): number => (h.role[i] === HORSE_ROLE.foal ? 0.65 : 1);
  let worstHH = 0;
  let worstP = 0;
  const look = (): void => {
    for (let i = 1; i < h.n; i++) {
      if (!h.active[i]) continue;
      for (let j = i + 1; j < h.n; j++) {
        if (!h.active[j]) continue;
        if (Math.abs(h.x[i] - h.x[j]) > 4 || Math.abs(h.z[i] - h.z[j]) > 4) continue;
        capsuleGap(h.x[i], h.z[i], h.yaw[i], HORSE_BODY.half * foal(i), h.x[j], h.z[j], h.yaw[j], HORSE_BODY.half * foal(j), g);
        worstHH = Math.max(worstHH, HORSE_BODY.r * (foal(i) + foal(j)) - Math.hypot(g[0], g[1]));
      }
      const p = w.player;
      const ph = p.mounted ? HORSE_BODY.half : 0;
      capsuleGap(p.x, p.z, p.yaw ?? 0, ph, h.x[i], h.z[i], h.yaw[i], HORSE_BODY.half * foal(i), g);
      worstP = Math.max(worstP, (p.mounted ? HORSE_BODY.r : 0.32) + HORSE_BODY.r * foal(i) - Math.hypot(g[0], g[1]));
    }
  };
  w.player.x = 1e4;
  for (let k = 0; k < 60 * 60; k++) {
    w.time += DT;
    h.update(DT, w);
    if (k % 20 === 0 && k >= 120) look(); // (laid out in bands at the start, they part in a second or two)
  }
  const calm = worstHH;
  // gallop straight through the middle of the herd, then walk into it on foot
  w.player.mounted = true;
  w.player.speed = 12;
  w.player.yaw = 0;
  w.player.x = h.cx;
  w.player.z = h.cz - 60;
  for (let k = 0; k < 60 * 10; k++) {
    w.time += DT;
    w.player.z += 12 * DT;
    h.update(DT, w);
    if (k % 3 === 0) look();
  }
  for (let k = 0; k < 60 * 30; k++) {
    w.time += DT;
    h.update(DT, w);
  }
  w.player.mounted = false;
  w.player.speed = 1.2;
  w.player.x = h.cx;
  w.player.z = h.cz - 20;
  for (let k = 0; k < 60 * 20; k++) {
    w.time += DT;
    w.player.z += 1.2 * DT;
    h.update(DT, w);
    if (k % 3 === 0) look();
  }
  // (about 0.3 m: the deepest left, 0.36 m, are two held on a 34 degree face, where neither may be pushed higher)
  assert.ok(worstHH <= 0.4, `two horses overlapped ${worstHH.toFixed(2)} m`);
  assert.ok(worstP <= 0.05, `a horse overlapped the rider ${worstP.toFixed(2)} m`);
  results.push(`bodies apart: horses overlap at most ${worstHH.toFixed(2)} m (grazing ${calm.toFixed(2)}), the rider ${Math.max(0, worstP).toFixed(2)} m`);
}

// ------------------------------------------------------------ a grid before its first build

{
  // Riding asks its grid who is near the rider before the herd's first step (a load beside the herd): a grid not
  // yet built must find no one, not chain horse 0 to itself and never return (the mid-tame save froze so)
  const g = new SpatialGrid(161);
  const xs = new Float32Array(161), zs = new Float32Array(161);
  assert.equal(g.query(191.2, -139.4, 12, xs, zs, new Int32Array(64)), 0);
  assert.equal(g.query(0, 0, 12, xs, zs, new Int32Array(64)), 0);
  results.push('a grid not yet built finds no one');
}

// ------------------------------------------------------------ herd timing

{
  const w = makeWorld();
  const h = new Herd(300, { seed: 77 });
  for (let k = 0; k < 120; k++) {
    w.time += DT;
    h.update(DT, w);
  }
  const t0 = performance.now();
  const STEPS = 900;
  for (let k = 0; k < STEPS; k++) {
    w.time += DT;
    if (k === 300) h.spook(h.cx + 30, h.cz, 1);
    h.update(DT, w);
  }
  const ms = (performance.now() - t0) / STEPS;
  assert.ok(ms < 2, `300 horses: ${ms.toFixed(3)} ms per step`);
  results.push(`300 horses: ${ms.toFixed(3)} ms/step (calm + stampede)`);
}

// ------------------------------------------------------------ critters

function finiteCritters(c: Critters): boolean {
  for (let i = 0; i < c.n; i++) if (!Number.isFinite(c.x[i]) || !Number.isFinite(c.z[i]) || !Number.isFinite(c.yaw[i]) || !Number.isFinite(c.speed[i]) || !Number.isFinite(c.gait[i])) return false;
  return true;
}

{
  const w = makeWorld();
  const c = new Critters(128);
  const corral = getPoi('corral');
  const first = c.addFlock(24);
  const lamb = c.add(CRITTER.sheep, corral.x, corral.z);
  const deer = c.add(CRITTER.deer, 150, -40, 20);
  const ibex = c.add(CRITTER.ibex, -104, -196, 16);
  const marmot = c.add(CRITTER.marmot, 160, -150);
  const step = (sec: number, each?: () => void): void => {
    for (let k = 0; k < Math.round(sec * 60); k++) {
      w.time += DT;
      each?.();
      c.update(DT, w);
    }
    assert.ok(finiteCritters(c), 'critters finite');
  };
  w.player.x = -100;
  w.player.z = 0;
  step(20);

  const flockStats = (): { cx: number; cz: number; spread: number; running: number } => {
    let sx = 0;
    let sz = 0;
    for (let i = first; i < first + 24; i++) {
      sx += c.x[i];
      sz += c.z[i];
    }
    const cx = sx / 24;
    const cz = sz / 24;
    let sp = 0;
    let running = 0;
    for (let i = first; i < first + 24; i++) {
      sp += Math.hypot(c.x[i] - cx, c.z[i] - cz);
      if (c.state[i] === CRITTER_STATE.run) running++;
    }
    return { cx, cz, spread: sp / 24, running };
  };
  const calm = flockStats();
  assert.ok(Math.hypot(calm.cx - corral.x, calm.cz - corral.z) < 10, 'flock by the corral');
  assert.ok(calm.spread < 7, `tight flock (${calm.spread.toFixed(1)})`);

  // a wolf comes in: scatter
  w.wolves[0] = calm.cx - 12;
  w.wolves[1] = calm.cz;
  w.wolfCount = 1;
  step(2.5);
  const scat = flockStats();
  assert.ok(scat.running > 18, `sheep flee (${scat.running})`);
  assert.ok(scat.spread > calm.spread * 1.5, `scattered (${scat.spread.toFixed(1)} vs ${calm.spread.toFixed(1)})`);
  assert.ok((w.cues.scatter ?? 0) >= 1, 'scatter cued');
  let away = 0;
  for (let i = first; i < first + 24; i++) if (c.x[i] > w.wolves[0] + 12) away++;
  assert.ok(away > 18, 'away from the wolf');
  w.wolfCount = 0;
  step(40);
  const back = flockStats();
  assert.equal(back.running, 0, 'calm again');
  assert.ok(Math.hypot(back.cx - corral.x, back.cz - corral.z) < 12 && back.spread < 8, `regrouped at the corral (spread ${back.spread.toFixed(1)})`);
  results.push(`sheep: spread ${calm.spread.toFixed(1)} -> ${scat.spread.toFixed(1)} -> ${back.spread.toFixed(1)}`);

  // deer bolt from a walker at 20 m and bound away
  w.player.x = c.x[deer] + 20;
  w.player.z = c.z[deer];
  w.player.speed = 1.4;
  step(2);
  assert.equal(c.state[deer], CRITTER_STATE.run, 'deer bolts');
  assert.ok(c.gait[deer] > 3, 'bounding');
  step(4);
  assert.ok(Math.hypot(c.x[deer] - w.player.x, c.z[deer] - w.player.z) > 40, 'deer got clear');

  // ibex flee uphill
  const ih0 = zone.heightAt(c.x[ibex], c.z[ibex]);
  w.player.x = c.x[ibex] + 8;
  w.player.z = c.z[ibex] + 4;
  step(3);
  assert.ok(zone.heightAt(c.x[ibex], c.z[ibex]) > ih0 - 1, 'ibex does not flee downhill');

  // marmot: whistle, dive, pop up again later
  w.player.x = 160 + 15;
  w.player.z = -150;
  w.player.speed = 1.4;
  step(1.5);
  assert.ok((w.cues.whistle ?? 0) >= 1, 'marmot whistles');
  for (let k = 0; k < 60 * 6 && c.state[marmot] !== CRITTER_STATE.hidden; k++) {
    w.time += DT;
    const dx = c.x[marmot] - w.player.x;
    const dz = c.z[marmot] - w.player.z;
    const d = Math.hypot(dx, dz);
    if (d > 3) {
      w.player.x += (dx / d) * 1.4 * DT;
      w.player.z += (dz / d) * 1.4 * DT;
    }
    c.update(DT, w);
  }
  assert.equal(c.state[marmot], CRITTER_STATE.hidden, 'marmot dives');
  assert.ok((w.cues.dive ?? 0) >= 1, 'dive cued');
  w.player.x = 0;
  w.player.z = 0;
  step(12);
  assert.ok(Number(c.state[marmot]) !== CRITTER_STATE.hidden && (w.cues.popup ?? 0) >= 1, 'marmot pops up once alone');

  // lost lamb: pinned, found, follows, delivered
  c.pin(lamb, -20, 60);
  w.player.x = -40;
  w.player.z = 60;
  w.player.speed = 1.4;
  step(10);
  assert.ok(c.isPinned(lamb) && Math.hypot(c.x[lamb] + 20, c.z[lamb] - 60) < 0.01, 'lamb waits at its pin');
  assert.ok((w.cues.bleat ?? 0) >= 1, 'lamb bleats');
  for (let k = 0; k < 60 * 20 && !c.isFollowing(lamb); k++) {
    w.time += DT;
    w.player.x += 1.4 * DT;
    c.update(DT, w);
  }
  assert.ok(c.isFollowing(lamb) && c.followers === 1, 'touched lamb follows');
  assert.ok((w.cues.lamb_found ?? 0) >= 1, 'lamb_found cued');
  // walk the player toward the corral; the lamb keeps up
  w.player.speed = 4;
  let maxGap = 0;
  for (let k = 0; k < 60 * 30; k++) {
    w.time += DT;
    const dx = corral.x - w.player.x;
    const dz = corral.z - w.player.z;
    const d = Math.hypot(dx, dz);
    if (d > 3) {
      w.player.x += (dx / d) * 4 * DT;
      w.player.z += (dz / d) * 4 * DT;
    }
    c.update(DT, w);
    maxGap = Math.max(maxGap, Math.hypot(c.x[lamb] - w.player.x, c.z[lamb] - w.player.z));
  }
  assert.ok(c.isFollowing(lamb) && maxGap < 8, `lamb kept up (max gap ${maxGap.toFixed(1)} m)`);
  assert.ok(Math.hypot(c.x[lamb] - corral.x, c.z[lamb] - corral.z) < 8, 'lamb at the corral');
  c.deliver(lamb);
  assert.ok(!c.isFollowing(lamb) && Number(c.followers) === 0, 'delivered');
  step(10);
  assert.ok(finiteCritters(c), 'critters finite at the end');
  results.push('marmot whistle/dive/popup, deer bolt, ibex uphill, lamb pin/follow/deliver');
}

console.log(`ai-herd: ok\n  ${results.join('\n  ')}`);
