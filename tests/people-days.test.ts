// The people's days (docs/V2-BUILD.md order 5.3): 7.9's check for all thirteen. The one clock is set to an hour,
// and each person is found where that hour says, doing what it says; in a storm, where the storm says.
//  - each of the thirteen named people has a day from 4 to 4 and a place in a storm, and nothing else moves them:
//    the same hour gives the same place, whatever came before (no time of their own);
//  - asleep at night, out by first light, at their post through the working day (where the story looks for them),
//    at the fire's outer ring for the evening meal, gone to bed by the small hours;
//  - every place a person stands is open ground, every walk between two is over open ground, and no walk is a jump
//    (a minute of the clock moves nobody further than a walk);
//  - in a storm the shepherd's family and the hunter hold the corral, the old and the young are under felt;
//  - people.ts walks each body to personAt's place from the sky's hour and the storm, and keeps the story's people
//    at their post.
// Run: node tests/people-days.test.ts

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NPCS } from '../src/game/data/npcs.ts';
import { DAY_START, PEOPLE_DAYS, SEATS, WALK, YURTS, dayHour, layWalks, personAt, walkTo, wayTo, type PersonNow } from '../src/play/people-days.ts';
import { NPC_SPOTS, CAMPFIRE } from '../src/play/placements.ts';
import { isOpen } from '../src/play/safe-ground.ts';
import { HOUR_S } from '../src/play/valley-riders.ts';
import { buildWorld, done, test } from './world-fixture.ts';

const W = await buildWorld('high');
const open = (x: number, z: number): boolean => isOpen(W.surface, x, z);
const IDS = Object.keys(NPCS);
// their walks laid over the real ground, as the game lays them
const t0 = performance.now();
layWalks(open);
console.log(`  their walks laid on open ground in ${(performance.now() - t0).toFixed(0)} ms`);
const at = (id: string, h: number, storm = false): PersonNow => personAt(id, h, storm, { x: 0, z: 0, yaw: 0, doing: 'work', habit: 'idle', speed: 0, seen: true });

test('the thirteen each have a day and a place in a storm', () => {
  assert.equal(IDS.length, 13);
  for (const id of IDS) {
    const d = PEOPLE_DAYS[id];
    assert.ok(d, `${id}: no day`);
    assert.equal(d.legs[0].from, DAY_START, `${id}: the day starts at ${DAY_START}`);
    for (let i = 1; i < d.legs.length; i++) assert.ok(d.legs[i].from > d.legs[i - 1].from, `${id}: its legs out of order`);
    assert.ok(d.legs[d.legs.length - 1].from < DAY_START + 24);
  }
  return IDS.join(', ');
});

test('the hour says where each is: asleep at night, up by first light, at the post by day, at the fire at dusk', () => {
  const lines: string[] = [];
  for (const id of IDS) {
    // the small hours: asleep, inside
    const night = at(id, 2);
    assert.equal(night.doing, 'sleep', `${id} at 2`);
    assert.ok(!night.seen, `${id} seen at 2`);
    // the working morning: at the post where the story looks for them, and seen
    const day = at(id, 10);
    assert.equal(day.doing, 'work', `${id} at 10`);
    assert.ok(day.seen && day.speed === 0, `${id} at 10 not at the post`);
    assert.ok(Math.hypot(day.x - NPC_SPOTS[id].x, day.z - NPC_SPOTS[id].z) < 0.01, `${id} at 10 is not at the post`);
    // the evening: the camp at the fire, the far ones at their own doors
    const eve = at(id, 20);
    const fire = Math.hypot(eve.x - CAMPFIRE.x, eve.z - CAMPFIRE.z);
    if (id === 'horsemaster' || id === 'eagle_hunter') assert.ok(fire > 100, `${id} at the camp's fire`);
    else {
      assert.ok(eve.doing === 'fire' || id.startsWith('child') || id === 'bard', `${id} at 20: ${eve.doing}`);
      if (eve.doing === 'fire') assert.ok(fire < 6, `${id} at 20 is ${fire.toFixed(1)} m from the fire`);
    }
    if (lines.length < 4) lines.push(`${id}: 2 ${night.doing}, 10 ${day.doing}, 20 ${eve.doing}`);
  }
  // the children are abed before the grown
  assert.equal(at('child_timur', 21).doing, 'sleep');
  assert.equal(at('elder', 21).doing, 'fire');
  // Saule plays at the fire into the night
  assert.equal(at('bard', 22).doing, 'work');
  assert.equal(at('bard', 22).habit, 'sit');
  return lines.join('; ');
});

test('no time of their own: an hour gives the same place, however it was come to', () => {
  for (const id of IDS) {
    for (const h of [0, 3.99, 4, 6.3, 12.7, 17.9, 23.5]) {
      const a = at(id, h);
      // the same hour asked after others, and a day on
      at(id, (h + 7) % 24);
      const b = at(id, h + 24);
      assert.deepEqual(a, b, `${id} at ${h}`);
    }
  }
  assert.equal(dayHour(2), 26);
  assert.equal(dayHour(28), 4);
});

test('no jumps: a minute of the clock moves nobody further than a walk, all day', () => {
  const step = 1 / 60;
  let walks = 0;
  for (const id of IDS) {
    let prev = at(id, DAY_START);
    for (let h = DAY_START + step; h <= DAY_START + 24 + 1e-9; h += step) {
      const p = at(id, h);
      const moved = Math.hypot(p.x - prev.x, p.z - prev.z);
      assert.ok(moved <= WALK * step * HOUR_S + 1e-6, `${id} jumped ${moved.toFixed(2)} m at ${h.toFixed(2)}`);
      if (p.speed > 0 && prev.speed === 0) walks++;
      prev = p;
    }
  }
  return `${walks} walks in a day`;
});

test('every place a person stands or sleeps by, and every walk between, is open ground', () => {
  const bad: string[] = [];
  const spots = new Set<string>();
  let walked = 0;
  for (const id of IDS) {
    const d = PEOPLE_DAYS[id];
    const places = [...d.legs.map((l) => l.at), d.storm.at];
    for (const s of places) {
      const key = `${s.x.toFixed(2)},${s.z.toFixed(2)}`;
      if (spots.has(key)) continue;
      spots.add(key);
      if (!open(s.x, s.z)) bad.push(`${id} at (${s.x.toFixed(1)}, ${s.z.toFixed(1)})`);
    }
    for (let i = 0; i < d.legs.length; i++) {
      const pts = wayTo(id, i).pts;
      walked += wayTo(id, i).len;
      seg: for (let q = 1; q < pts.length; q++) {
        const a = pts[q - 1], b = pts[q];
        const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.25);
        for (let k = 1; k < n; k++) {
          const x = a.x + ((b.x - a.x) * k) / n, z = a.z + ((b.z - a.z) * k) / n;
          if (!open(x, z)) {
            bad.push(`${id}'s walk at ${d.legs[i].from} through (${x.toFixed(1)}, ${z.toFixed(1)})`);
            break seg;
          }
        }
      }
    }
  }
  // a walk to the storm's place from anywhere in the day is open too
  for (const id of ['shepherd', 'elder', 'kokpar_master']) {
    const from = at(id, 13);
    const w = walkTo(from, PEOPLE_DAYS[id].storm.at, open);
    for (let q = 1; q < w.pts.length; q++) {
      const a = w.pts[q - 1], b = w.pts[q];
      const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.25);
      for (let k = 1; k < n; k++) if (!open(a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n)) bad.push(`${id}'s walk to the storm`);
    }
  }
  assert.deepEqual(bad, []);
  return `${spots.size} places, ${walked.toFixed(0)} m walked a day by the thirteen`;
});

test('the fire\'s outer ring is clear of the riders\' inner ring and of Saule', () => {
  for (const s of SEATS) {
    assert.ok(Math.hypot(s.x - CAMPFIRE.x, s.z - CAMPFIRE.z) > 3.3 + 1.2);
    assert.ok(Math.hypot(s.x - NPC_SPOTS.bard.x, s.z - NPC_SPOTS.bard.z) > 1.5);
  }
  // one seat each
  const taken = new Map<string, string>();
  for (const id of IDS) for (const l of PEOPLE_DAYS[id].legs) {
    if (l.doing !== 'fire' && l.doing !== 'eat') continue;
    const k = SEATS.indexOf(l.at);
    if (k < 0) continue;
    const who = taken.get(String(k));
    assert.ok(!who || who === id, `seat ${k}: ${who} and ${id}`);
    taken.set(String(k), id);
  }
});

test('a storm: the corral held, the old and the young under felt, each where the storm says at any hour', () => {
  const lines: string[] = [];
  for (const id of IDS) {
    const s = PEOPLE_DAYS[id].storm;
    for (const h of [3, 9, 15, 21]) {
      const p = at(id, h, true);
      assert.ok(p.x === s.at.x && p.z === s.at.z && p.doing === s.doing && p.seen === !s.at.inside, `${id} in a storm at ${h}`);
    }
    lines.push(`${id} ${s.doing}${s.at.inside ? ' (in)' : ''}`);
  }
  for (const id of ['shepherd', 'child_timur', 'hunter']) assert.ok(Math.hypot(at(id, 9, true).x - 70, at(id, 9, true).z - 108) < 13, `${id} not at the corral`);
  for (const id of ['elder', 'bard', 'child_aruzhan']) assert.ok(!at(id, 9, true).seen, `${id} out in the storm`);
  assert.ok(at('healer', 9, true).seen, 'the healer waits at her door for the hurt');
  assert.ok(YURTS.elder.inside);
  return lines.join(', ');
});

test('people.ts walks each body to its place by the sky\'s hour and the storm, and keeps the story\'s people at their post', () => {
  const src = readFileSync(new URL('../src/play/people.ts', import.meta.url).pathname, 'utf8');
  assert.ok(/personAt\(p\.id, hour, /.test(src), 'people.ts does not ask personAt');
  assert.ok(/p\.wanted/.test(src), 'the story\'s people are not kept at their post');
  const game = readFileSync(new URL('../src/play/game.ts', import.meta.url).pathname, 'utf8');
  assert.ok(/this\.people\.update\(dt, player\.pos\.x, player\.pos\.y, player\.pos\.z, engine\.camera\.position, world\.sky\.hour\)/.test(game), 'game.ts does not hand people the hour');
  assert.ok(/this\.people\.stormAt = /.test(game) && /layWalks\(/.test(game), 'game.ts does not give people the storm or lay their walks');
});

done();
