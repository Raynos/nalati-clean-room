// Taking the freed herd across the Khan's path is arcade (Jake's play, 2026-12-15: "its mostly all the horse riding
// based quests that need to be arcadey"). Chapter 16's end (src/play/sunrise.ts) is judged here by riders who ride it
// badly, from the Khan's loop where the horn is blown, 120 m from the herd on the river flats:
//
//  - the chaser: he rides straight at the herd's middle at a canter he never eases, turning as wide as a horse does,
//    and knows of the herd only what it was 0.4 s ago;
//  - the leader: he rides at the herd's middle until he is among it, then straight on to the ford at the same canter,
//    as one who thinks they will follow him.
//
// The herd must be across the Khan's path at the ford (SUNRISE_TUNE.need of it, and kept there) on every seed in well
// under a minute; and with a rider who sits where he blew the horn it must still not go.
// Run: node tests/arcade-sunrise.test.ts            (ARCADE=0 to see it without its assist)

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import { KHAN_FORD, KHAN_ROUTE } from '../src/game/ai/bosses.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { type Logic, SAVE_KEY, SAVE_VERSION, createLogic } from '../src/game/logic.ts';
import { ARCADE } from '../src/game/pressure.ts';
import { SUNRISE_AT, SUNRISE_TUNE, Sunrise } from '../src/play/sunrise.ts';

const DT = 1 / 30;
if ((globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.ARCADE === '0') ARCADE.on = false;
let passed = 0;
function test(name: string, fn: () => string | void): void {
  const line = fn();
  passed++;
  console.log(`ok - ${name}${line ? ': ' + line : ''}`);
}
class MemStorage {
  map = new Map<string, string>();
  getItem(k: string): string | null { return this.map.get(k) ?? null; }
  setItem(k: string, v: string): void { this.map.set(k, v); }
  removeItem(k: string): void { this.map.delete(k); }
}

/** The last ride, the horn blown: as chapter16.test.ts's save, with the riders a name of rank 2 brings. */
function logicAt(seed: number): Logic {
  const storage = new MemStorage();
  storage.setItem(SAVE_KEY, JSON.stringify({
    v: SAVE_VERSION, savedAt: 0, state: {
      level: 15, completions: { mq_barrow: 1 }, tracked: 'mq_khan', flags: ['khan:wake', 'khan:phase2', 'khan:phase3', 'name:1', 'name:2', 'red:valley', 'khan:horn'],
      bag: { horn_host: 1, golden_key: 1 }, quests: { mq_khan: { id: 'mq_khan', step: 3, counts: [0], done: false } },
    },
  }));
  const L = createLogic(new Emitter<GameEvents>(), { phase: () => 'dawn', playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => true }, storage, { seed });
  assert.ok(L.load());
  return L;
}

const CANTER = 8.6;
const LAG = 12;
type Way = 'chaser' | 'leader' | 'idle';
interface Out { across: number; at: number; kept: boolean; riders: number }

/** Ride it badly for `secs`: when the herd is first across his path (at), and whether it is still across at the end. */
function ride(seed: number, way: Way, secs: number): Out {
  const s = new Sunrise(logicAt(seed), { cover: () => 0, scent: () => 1, light: () => 1 }, 16 + seed * 7);
  const at = KHAN_ROUTE[11];
  const r = { x: at.x, z: at.z, yaw: -Math.PI / 2, speed: 0 };
  const seen: Array<{ x: number; z: number }> = [];
  let among = false, first = -1, t = 0;
  for (; t < secs; t += DT) {
    let mx = 0, mz = 0;
    for (const h of s.herd) {
      mx += h.x;
      mz += h.z;
    }
    const n = s.herd.length;
    const mid = n ? { x: mx / n, z: mz / n } : SUNRISE_AT.herd;
    seen.push(mid);
    const c = seen[Math.max(0, seen.length - 1 - LAG)];
    if (Math.hypot(r.x - c.x, r.z - c.z) < 6) among = true;
    let want = 0;
    if (way !== 'idle') {
      const to = way === 'leader' && among ? KHAN_FORD : c;
      const yaw = Math.atan2(to.x - r.x, to.z - r.z);
      const off = Math.atan2(Math.sin(yaw - r.yaw), Math.cos(yaw - r.yaw));
      r.yaw += Math.max(-2.2 * DT, Math.min(2.2 * DT, off));
      want = CANTER;
    }
    r.speed += Math.max(-5 * DT, Math.min(3 * DT, want - r.speed));
    r.x += Math.sin(r.yaw) * r.speed * DT;
    r.z += Math.cos(r.yaw) * r.speed * DT;
    s.update(DT, { x: r.x, z: r.z, mounted: true, speed: r.speed }, null);
    if (first < 0 && s.across >= SUNRISE_TUNE.need) first = t;
  }
  return { across: s.across, at: first, kept: s.across >= SUNRISE_TUNE.need, riders: s.riders.length };
}

const say = (o: Out): string => `${o.at >= 0 ? `across at ${o.at.toFixed(0)} s` : 'never across'}, ${o.across} across at the end${o.kept ? '' : ' (not kept)'}`;
const SEEDS = [1, 2, 3, 4, 5, 6];

for (const way of ['chaser', 'leader'] as Way[]) {
  test(`the ${way} has the herd across the Khan's path on every seed`, () => {
    const outs = SEEDS.map((seed) => ride(seed, way, 90));
    const lines = outs.map((o, i) => `seed ${SEEDS[i]}: ${say(o)}`).join('; ');
    if (ARCADE.on) {
      for (const o of outs) {
        assert.ok(o.at >= 0 && o.at < 60, `across in under a minute: ${lines}`);
        assert.ok(o.kept, `and kept there: ${lines}`);
      }
    }
    return lines;
  });
}

test('with a rider who sits where he blew the horn the herd does not go', () => {
  const o = ride(2, 'idle', 90);
  assert.equal(o.at, -1, say(o));
  return say(o);
});

console.log(`# ${passed} passed`);
