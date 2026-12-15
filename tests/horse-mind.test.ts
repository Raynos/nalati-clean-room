// His mind (order 2.8a; V2-PLAN 3, "His mind"; the 24-hour push's A3): the REAL Steed in the real world, walked
// by his mind (play/horse-mind.ts) as game.ts walks him (play/horse-sense.ts).
//
// - Called from far off he comes from where he really is: never put down anywhere, by a way a horse takes, never
//   through rock or into the plunge under the fall, and comes to the rider's side. Called to the top of the
//   Leopard Crags at night he comes from all round, out of the wood and round the crags.
// - He notices a wolf lying up in the grass farther off than the rider is shown it (15 m), his ears on it before
//   his head, and his ears on it before he shies; then, loose, he bolts away from it and stands to watch it.
// - Loose he stands with a hind leg rested and his weight shifting, grazes, goes to water near by and drinks,
//   and never walks of his own will into water past his knees or over a bank too steep to take.
// - Patted, he drops his head and turns it to the hand.
// - Ridden, he jumps by himself what is under a metre and lined up for him, and not what is over it.
// Run: node tests/horse-mind.test.ts

import assert from 'node:assert/strict';
import { Player } from '../src/actors/player.ts';
import { GAITS, Steed } from '../src/actors/steed.ts';
import { RIDE_WATER } from '../src/actors/swim.ts';
import { QUALITIES } from '../src/core/engine.ts';
import { GROUP } from '../src/core/physics.ts';
import { MIND, NOTICE } from '../src/play/horse-mind.ts';
import { PATH, walkClear } from '../src/play/horse-path.ts';
import { HorseSense, senseGround } from '../src/play/horse-sense.ts';
import { RIDE_BODY, rideSpot } from '../src/play/safe-ground.ts';
import { buildWater } from '../src/world/water.ts';
import { horseFromDisk } from './horse-fixture.ts';
import { buildWorld, done, test } from './world-fixture.ts';

const W = await buildWorld('high');
const engine = { quality: QUALITIES.high, castShadow() {}, scene: { add() {}, remove() {} } } as any;
const DT = 1 / 60;
// the search for his way runs so many slices a frame, not so many ms: what he finds, and when, is the same however
// busy the machine is
MIND.searchSlices = 30;
horseFromDisk();
const fall = buildWater(W.zone).fallFoot;
const G = senseGround(W.physics, { ground: W.ground, wade: W.water, fallFoot: fall });
const steed = new Steed(engine, (x, z) => W.ground(x, z));
steed.water = (x, z) => W.water(x, z);
const f1 = (v: number): string => v.toFixed(1);

function loose(x: number, z: number, yaw = 0, seed = 7): HorseSense {
  Object.assign(steed, { x, y: W.ground(x, z), z, yaw, speed: 0, yawRate: 0, air: 0, vy: 0 });
  return new HorseSense(G, seed);
}

/** Frames of him loose, the rider standing at (rx, rz); `each` sees every frame. */
function run(s: HorseSense, secs: number, rx: number, rz: number, each?: (t: number) => boolean | void): void {
  for (let t = 0; t < secs; t += DT) {
    s.update(DT, steed, false, rx, rz);
    steed.update(DT);
    if (each?.(t)) return;
  }
}

/** The ground a call is tested on: pairs whose straight line crosses rock, a bank or the plunge. */
function blockedPairs(): Array<{ hx: number; hz: number; rx: number; rz: number }> {
  const out: Array<{ hx: number; hz: number; rx: number; rz: number }> = [];
  let seed = 11;
  const r = (): number => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 4000 && out.length < 6; k++) {
    const rx = (r() - 0.5) * 420, rz = (r() - 0.5) * 420;
    const a = r() * Math.PI * 2, d = 120 + r() * 140;
    const hx = rx + Math.sin(a) * d, hz = rz + Math.cos(a) * d;
    if (Math.abs(hx) > 235 || Math.abs(hz) > 235) continue;
    const rs = rideSpot(W.surface, rx, rz, 1), hs = rideSpot(W.surface, hx, hz, 1);
    if (!rs || !hs || W.water(hs.x, hs.z) > 0.3 || W.water(rs.x, rs.z) > 0.3) continue;
    // (the rider in the open: within a thicket he comes to its edge, as near as the trees let him)
    let open = G.roomy(rs.x, rs.z);
    for (let k = 0; k < 12 && open; k++) open = G.roomy(rs.x + Math.sin(k * 0.52) * 5, rs.z + Math.cos(k * 0.52) * 5);
    if (!open) continue;
    if (walkClear(G, hs.x, hs.z, rs.x, rs.z)) continue;
    out.push({ hx: hs.x, hz: hs.z, rx: rs.x, rz: rs.z });
  }
  return out;
}

test('called from far off, he comes from where he is, by a way a horse takes, to the rider\'s side', () => {
  const pairs = blockedPairs();
  assert.ok(pairs.length >= 4, `pairs with rock, a bank or water between them: ${pairs.length}`);
  for (const p of pairs) {
    const s = loose(p.hx, p.hz);
    const t0 = performance.now();
    s.call(steed, p.rx, p.rz);
    let lx = steed.x, lz = steed.z, jump = 0, inRock = 0, plunge = 0, arrived = -1, first = '';
    const far = Math.hypot(p.hx - p.rx, p.hz - p.rz);
    run(s, far / GAITS.trot + 70, p.rx, p.rz, (t) => {
      // never put down: each frame's step is within his top speed
      jump = Math.max(jump, Math.hypot(steed.x - lx, steed.z - lz) / DT);
      lx = steed.x;
      lz = steed.z;
      if (!G.fits(steed.x, steed.z) && !first) first = `${f1(steed.x)}, ${f1(steed.z)} at ${f1(t)} s`;
      if (!G.fits(steed.x, steed.z)) inRock++;
      if (G.noSwim(steed.x, steed.z)) plunge++;
      if (Math.hypot(steed.x - p.rx, steed.z - p.rz) < 4.2 && Math.abs(steed.speed) < 0.3) {
        arrived = t;
        return true;
      }
    });
    const ms = performance.now() - t0;
    console.log(`  # from (${f1(p.hx)}, ${f1(p.hz)}) to (${f1(p.rx)}, ${f1(p.rz)}), ${f1(far)} m: came in ${f1(arrived)} s, fastest step ${f1(jump)} m/s, frames in rock ${inRock}${first ? ' (first ' + first + ')' : ''}, in the plunge ${plunge}; first way ${s.mind.path.length} corners (${f1(ms)} ms in all)`);
    assert.ok(jump <= GAITS.gallop + 0.5, `never put down: fastest step ${f1(jump)} m/s`);
    assert.equal(plunge, 0, 'never into the plunge');
    assert.equal(inRock, 0, `never through rock, a trunk or a wall: ${first}`);
    assert.ok(arrived >= 0, `came to the rider's side (ended ${f1(Math.hypot(steed.x - p.rx, steed.z - p.rz))} m off)`);
  }
});

test('whistled at night from the top of the Leopard Crags, he comes from all round, through the wood and round the crags, to be mounted', () => {
  // where the bot stood at mq_eagle:2 in two of the 23 fixtures' plays when he never came: he stood shut in a wood
  // (no cell round him roomy) or below the crags (no way inside the near box), and the rider waited all night. His
  // mind has no night of its own: called in the dark he comes as he does by day.
  const sum: string[] = [];
  for (const [rx, rz] of [[-135.6, -203.3], [-142.1, -200.3]]) {
    for (let a = 0; a < 8; a++) {
      for (const d of [40, 120]) {
        const hs = rideSpot(W.surface, rx + Math.sin(a * 0.785) * d, rz + Math.cos(a * 0.785) * d, 1);
        if (!hs || W.water(hs.x, hs.z) > 0.3) continue;
        const s = loose(hs.x, hs.z);
        s.call(steed, rx, rz);
        let came = -1;
        run(s, 110, rx, rz, (t) => {
          // the bot mounts within 3 m of him, standing
          if (Math.hypot(steed.x - rx, steed.z - rz) < 3 && Math.abs(steed.speed) < 0.3) {
            came = t;
            return true;
          }
        });
        const off = Math.hypot(steed.x - rx, steed.z - rz);
        sum.push(`(${f1(hs.x)}, ${f1(hs.z)}) ${came >= 0 ? f1(came) + ' s' : 'NOT, ' + f1(off) + ' m off'}`);
        assert.ok(came >= 0, `called to (${rx}, ${rz}) from (${f1(hs.x)}, ${f1(hs.z)}): he ended ${f1(off)} m off at (${f1(steed.x)}, ${f1(steed.z)})`);
      }
    }
  }
  console.log(`  # came to be mounted from ${sum.length}: ${sum.join('; ')}`);
});

test('he notices a wolf in the grass before the rider is shown it, his ears first, and shies only after his ears', () => {
  // a meadow: flat, dry, clear for 40 m round
  const at = rideSpot(W.surface, 120, 40, 20)!;
  const s = loose(at.x, at.z, 0);
  run(s, 3, at.x + 2, at.z + 2);
  const wolf = { kind: 'wolf' as const, x: at.x + 60, z: at.z + 5, hidden: true };
  let noticed = -1, earsUp = -1, headRound = -1, shied = -1, bolted = -1, stood = -1;
  let t = 0;
  for (; t < 30; t += DT) {
    // the wolf comes in at 5 m/s, lying up in the grass until 12 m, then shows
    const d = Math.hypot(wolf.x - steed.x, wolf.z - steed.z);
    if (d > 8) {
      wolf.x -= (5 * DT * (wolf.x - steed.x)) / d;
      wolf.z -= (5 * DT * (wolf.z - steed.z)) / d;
    }
    wolf.hidden = d > 12;
    s.things.length = 0;
    s.things.push({ ...wolf });
    s.update(DT, steed, false, at.x + 2, at.z + 2);
    steed.update(DT);
    const b = steed.body;
    if (noticed < 0 && s.mind.attend) noticed = Math.hypot(wolf.x - steed.x, wolf.z - steed.z);
    if (earsUp < 0 && b.prick > 0.8) earsUp = t;
    if (headRound < 0 && b.heed > 0.8) headRound = t;
    if (shied < 0 && s.mind.act === 'shy') shied = t;
    if (bolted < 0 && s.mind.act === 'bolt') bolted = t;
    if (bolted >= 0 && stood < 0 && s.mind.act === 'stand') stood = t;
    if (stood >= 0 && t > stood + 1) break;
  }
  console.log(`  # noticed at ${f1(noticed)} m (shown to the rider at 15), ears up ${f1(earsUp)} s, head round ${f1(headRound)} s, shied ${f1(shied)} s, bolted ${f1(bolted)} s, stood ${f1(stood)} s, ${f1(Math.hypot(wolf.x - steed.x, wolf.z - steed.z))} m from it`);
  assert.ok(noticed > 15 && noticed <= NOTICE.wolfHidden + 1, `noticed at ${f1(noticed)} m`);
  assert.ok(earsUp >= 0 && headRound > earsUp, 'ears before head');
  assert.ok(shied > earsUp + MIND.earsFirst - 0.05, `ears on it ${f1(shied - earsUp)} s before the shy`);
  assert.ok(bolted > shied && stood > bolted, 'shied, bolted, then stood');
  assert.ok(s.mind.attend !== null, 'standing, he watches it');
});

test('loose, he stands with a leg rested, grazes and drinks, and never walks into deep water or over a bank', () => {
  // by the river: water within his drinking reach
  let at: { x: number; z: number } | null = null;
  for (let k = 0; k < 4000 && !at; k++) {
    const x = -200 + (k % 80) * 5, z = -200 + Math.floor(k / 80) * 8;
    const w = W.water(x, z);
    if (w < 0.1 || w > 0.4) continue;
    const s = rideSpot(W.surface, x + 8, z, 3);
    if (s && W.water(s.x, s.z) === 0) at = s;
  }
  assert.ok(at, 'a dry spot by the water');
  const s = loose(at.x, at.z, 0, 3);
  const seen = new Map<string, number>();
  let deepest = 0, rested = 0, steepest = 0;
  let px = steed.x, pz = steed.z;
  run(s, 400, at.x + 30, at.z + 30, () => {
    seen.set(s.mind.act, (seen.get(s.mind.act) ?? 0) + DT);
    if (W.water(steed.x, steed.z) > deepest + 0.05 && W.water(steed.x, steed.z) > 0.5) console.log('  # DEEP', s.mind.act, s.mind.actT.toFixed(1), steed.x.toFixed(1), steed.z.toFixed(1), W.water(steed.x, steed.z).toFixed(2), (s.mind as any).goal.x.toFixed(1), (s.mind as any).goal.z.toFixed(1));
    deepest = Math.max(deepest, W.water(steed.x, steed.z));
    if (Math.abs(s.mind.idle.rest) > 0.8) rested += DT;
    const run1 = Math.hypot(steed.x - px, steed.z - pz);
    if (run1 > 0.5) {
      steepest = Math.max(steepest, Math.abs(W.ground(steed.x, steed.z) - W.ground(px, pz)) / run1);
      px = steed.x;
      pz = steed.z;
    }
  });
  const sum = [...seen].map(([k, v]) => `${k} ${f1(v)} s`).join(', ');
  console.log(`  # ${sum}; a leg rested ${f1(rested)} s; deepest water ${deepest.toFixed(2)} m; steepest step ${deepest >= 0 ? steepest.toFixed(2) : ''}`);
  for (const a of ['stand', 'graze', 'drink']) assert.ok((seen.get(a) ?? 0) > 5, `${a}: ${f1(seen.get(a) ?? 0)} s`);
  assert.ok(rested > 5, 'a hind leg rested');
  assert.ok(deepest <= MIND.wade + 0.05, `deepest ${deepest.toFixed(2)} m`);
  assert.ok(steepest <= PATH.steep + 0.15, `steepest ${steepest.toFixed(2)}`);
});

test('patted, he drops his head and turns it to the hand', () => {
  const at = rideSpot(W.surface, 120, 40, 20)!;
  const s = loose(at.x, at.z, 0);
  run(s, 2, at.x + 30, at.z);
  const hx = at.x - 1.2, hz = at.z + 0.9;
  s.mind.pat(hx, hz);
  let head = 1, heed = 0;
  run(s, 2, hx, hz, () => {
    head = steed.anim.head;
    heed = Math.max(heed, steed.body.heed);
  });
  console.log(`  # head carried ${head.toFixed(2)}, turned to the hand ${heed.toFixed(2)}, ears back ${s.mind.idle.pat.toFixed(2)}`);
  assert.equal(s.mind.act, 'patted');
  assert.ok(head < 0.3 && heed > 0.5 && s.mind.idle.pat > 0.8);
});

test('ridden at a trot, he jumps by himself what is under a metre, and not what is over it', () => {
  const input: any = { moveX: 0, moveY: 0, blocked: false, pressed: new Set<string>(), down: new Set<string>(),
    hit(b: string) { return this.pressed.has(b); }, held(b: string) { return this.down.has(b); } };
  const rig: any = { yaw: 0, bodyYaw: 0, view: 0, fp: 0, pitch: -0.1, wantAim: false, wantFirst: false,
    aimDir(v: any) { v.x = 0; v.y = 0; v.z = -1; return v; }, forward(v: any) { v.x = 0; v.y = 0; v.z = -1; return v; } };
  const player = new Player(engine, W.physics, 'coat_blue', { tall: () => 0, water: (x, z) => W.water(x, z) });
  player.steed = steed;
  player.groundAt = (x, z) => W.zone.heightAt(x, z);
  player.noSwimAt = (x, z) => G.noSwim(x, z);
  /** At a trot from 9 m off straight at (x, z) over flat ground: did he jump, and get 5 m past it? */
  const at = (x: number, z: number, only?: number): { jumped: boolean; past: boolean } | null => {
    for (const a of only !== undefined ? [only] : [0, 1.57, 3.14, 4.71, 0.8, 2.4, 3.9, 5.5]) {
      const sx = x - Math.sin(a) * 9, sz = z - Math.cos(a) * 9, ex = x + Math.sin(a) * 6, ez = z + Math.cos(a) * 6;
      if (Math.abs(W.ground(sx, sz) - W.ground(ex, ez)) > 0.8 || W.water(sx, sz) > 0.1 || W.water(ex, ez) > 0.1) continue;
      if (!rideSpot(W.surface, sx, sz, 0.01) || !rideSpot(W.surface, ex, ez, 0.01)) continue;
      if (!player.mounted) {
        player.mounted = true;
        player.body.setSize(RIDE_BODY.r, RIDE_BODY.h);
      }
      player.teleport(sx, W.ground(sx, sz) + 0.05, sz, a);
      Object.assign(steed, { x: sx, y: W.ground(sx, sz), z: sz, yaw: a, speed: GAITS.trot, yawRate: 0, air: 0, vy: 0, rearT: 0 });
      steed.slack();
      // the stick: on the camera's forward (0, -1) is the heading a; this rig's yaw is 0, so the world push is (moveX, -moveY)
      input.moveX = Math.sin(a) * 0.52;
      input.moveY = -Math.cos(a) * 0.52;
      let jumped = false, past = false;
      for (let t = 0; t < 6; t += DT) {
        W.physics.step(DT);
        player.update(DT, input, rig);
        steed.update(DT);
        if (steed.air > 0) jumped = true;
        if ((player.pos.x - x) * Math.sin(a) + (player.pos.z - z) * Math.cos(a) > 5) {
          past = true;
          break;
        }
      }
      return { jumped, past };
    }
    return null;
  };
  // a rail across a flat meadow, as a fence is: 0.8 m high, he takes it; 1.25 m, he does not
  /** an open flat run north and south of (x, z): no solid, no water, within 0.6 m of level, 12 m either way and 4 across */
  const flat = (x0: number, z0: number): { x: number; z: number } => {
    for (let k = 0; k < 2000; k++) {
      const x = x0 + (k % 40) * 3, z = z0 + Math.floor(k / 40) * 3, y = W.ground(x, z);
      let ok = true;
      for (let dz = -12; dz <= 12 && ok; dz += 1) for (const dx of [-3, 0, 3]) {
        if (Math.abs(W.ground(x + dx, z + dz) - y) > 0.6 || W.water(x + dx, z + dz) > 0 || !G.fits(x + dx, z + dz)) ok = false;
      }
      if (ok) return { x, z };
    }
    throw new Error('no open flat run');
  };
  const spot = flat(60, 40);
  const rail = (h: number, x: number, z: number) => W.physics.addStaticBox(x, W.ground(x, z) + h / 2, z, 3, h / 2, 0.1, 0, GROUP.STATIC);
  const lowRail = rail(0.8, spot.x, spot.z);
  const low = at(spot.x, spot.z, 0);
  lowRail.remove();
  console.log(`  # a rail 0.8 m high: jumped ${low?.jumped}, past ${low?.past}`);
  assert.ok(low && low.jumped && low.past, 'jumped the low rail and went on');
  const spot2 = flat(spot.x + 20, spot.z);
  rail(1.25, spot2.x, spot2.z);
  const high = at(spot2.x, spot2.z, 0);
  console.log(`  # a rail 1.25 m high: jumped ${high?.jumped}, past ${high?.past}`);
  // (arcade, V2-FINISH 6: he held at it, stopped, until 2026-12-15; now he does not jump it and goes round its end)
  assert.ok(high && !high.jumped, 'never jumped the high rail');
});

done();
