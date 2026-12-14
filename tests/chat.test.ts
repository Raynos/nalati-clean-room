// The chat (docs/V2-BUILD.md order 5.2): a line is said only if it is true as it is said.
//  - every line's condition, asked both ways: where it holds the chat says it, in words made from the valley as it
//    is (the call's own, the storm's quarter, the rival's name and time, the herd's place, the rider's hour); where
//    it does not, the chat never says it;
//  - every answer to a gesture that claims something (the hour, the road, the water, a race to come) is given only
//    while that is so, a plain one in its place otherwise; and every answer whose words make a claim has its check;
//  - the chat itself: the nearest rider in reach talks, a line at most every so often (a call or the storm on us
//    sooner), never the same words twice in a while, and nobody out of reach;
//  - over a thousand random valleys, whatever is said is true there;
//  - game.ts hands the valley in, says what comes back, and has the riders answer through it.
// Run: node tests/chat.test.ts

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GESTURES, RIDERS } from '../src/game/data/riders.ts';
import {
  ANSWER_CLAIM, CALL_IDS, CALL_KEPT, CALL_UP, CHAT_AGAIN, CHAT_GAP, CHAT_GAP_URGENT, CHAT_LINES, CHAT_REACH, Chat, HERD_NEAR, PLAIN_ANSWER,
  SIDE_KEPT, STORM_SEEN, answerLine, compass, lineFor, placeNear, raceDone, type ChatWorld,
} from '../src/play/chat.ts';
import { Calls, SIGN_RANGE } from '../src/play/calls.ts';
import type { RiderNow } from '../src/play/valley-riders.ts';
import { POIS } from '../src/world/layout.ts';

let passed = 0;
function test(name: string, fn: () => string | void): void {
  const line = fn();
  passed++;
  console.log(`ok - ${name}${line ? ': ' + line : ''}`);
}

const rider = (id: string, o: Partial<RiderNow> = {}): RiderNow => ({
  def: RIDERS.find((r) => r.id === id)!, present: true, doing: 'work', pose: 'ride', mounted: true, x: 0, z: 0, yaw: 0, speed: 0,
  hx: 0, hz: 0, hyaw: 0, answer: null, ...o,
});
/** A valley where nothing is to be said: past both races, by day, no herd, no storm, no call, nothing kept. */
const quiet = (o: Partial<ChatWorld> = {}, kept: Record<string, string> = {}): ChatWorld => ({
  hour: 16, day: 3, phase: 'day', player: { x: 0, z: 0 }, herd: null, storm: { active: false, x: 0, z: 0, r: 80, strength: 0 },
  call: null, kept: (k) => kept[k], race: null, nearWater: () => false, ...o,
});
const LINE = Object.fromEntries(CHAT_LINES.map((l) => [l.id, l]));
const said = (w: ChatWorld, who: RiderNow): { id: string; text: string } | null => {
  const l = lineFor(w, who);
  return l && { id: l.id, text: l.text };
};

test('in a quiet valley there is nothing to say', () => {
  for (const r of RIDERS) assert.equal(said(quiet(), rider(r.id)), null, r.id);
});

test('a call is talked of within three hundred metres of it, in its own words', () => {
  const who = rider('serik');
  const lines: string[] = [];
  for (const id of CALL_IDS) {
    const kind = Calls.kind(id)!;
    const near = quiet({ call: { id, x: SIGN_RANGE - 1, z: 0 } });
    assert.deepEqual(said(near, who), { id: 'call-up', text: CALL_UP[kind] });
    assert.ok(!LINE['call-up'].when(quiet({ call: { id, x: SIGN_RANGE + 1, z: 0 } }), who), `${id}: talked of from past ${SIGN_RANGE} m`);
    lines.push(CALL_UP[kind]);
  }
  assert.ok(!LINE['call-up'].when(quiet(), who));
  return lines.join(' / ');
});

test('the storm: on us within its edge; building, in its own quarter, outside it, within sight and coming on', () => {
  const who = rider('asqar', { x: 10, z: 20 });
  // a cell drifting at 2 m/s toward him (Gate 4, B17: a cell that sits still is not "building")
  const storm = (x: number, z: number, strength = 0.6, drift = 2) => {
    const d = Math.hypot(who.x - x, who.z - z) || 1;
    return quiet({ storm: { active: true, x, z, r: 80, strength, vx: ((who.x - x) / d) * drift, vz: ((who.z - z) / d) * drift } });
  };
  // still, or drifting away: weather over there, not coming
  assert.equal(said(storm(who.x + 300, who.z, 0.6, 0), who), null, 'a still cell');
  assert.equal(said(storm(who.x + 300, who.z, 0.6, -2), who), null, 'a cell drifting away');
  assert.equal(said(quiet({ storm: { active: true, x: who.x, z: who.z - 300, r: 80, strength: 0.7 } }), who), null, 'a cell with no drift given');
  assert.equal(said(storm(40, 30), who)?.id, 'storm-here');
  const seen: string[] = [];
  for (const [dx, dz, way] of [[0, -300, 'north'], [300, 0, 'east'], [0, 300, 'south'], [-300, 0, 'west'], [250, -250, 'north-east'], [-250, 250, 'south-west']] as const) {
    const s = said(storm(who.x + dx, who.z + dz), who);
    assert.deepEqual(s, { id: 'storm-coming', text: `A storm is building to the ${way}.` });
    seen.push(way);
  }
  // not a storm at all, too weak to tell, or past sight
  assert.equal(said(quiet({ storm: { active: false, x: 10, z: -300, r: 80, strength: 0.9 } }), who), null);
  assert.equal(said(storm(10, -300, 0.1), who), null);
  assert.equal(said(storm(10, 20 - 80 - STORM_SEEN - 5), who), null);
  assert.equal(compass(0, 0, 0, -1), 'north');
  return seen.join(', ');
});

test('a race: who beat your time, in his time, today only; or that you won it', () => {
  const rivals = [{ name: 'Serik', done: true, time: 54.31 }, { name: 'Talgat', done: true, time: 55.9 }, { name: 'Baurzhan', done: false }];
  const beaten = raceDone('race_valley', 'Valley Sprint', 3, 56.2, 3, rivals);
  assert.deepEqual(beaten.beat, { name: 'Serik', time: 54.31 });
  const by = (who: string, w: ChatWorld) => said(w, rider(who));
  assert.deepEqual(by('asqar', quiet({ race: beaten })), { id: 'race-beaten', text: 'Serik beat your time on the Valley Sprint: 54.3 seconds.' });
  assert.deepEqual(by('serik', quiet({ race: beaten })), { id: 'race-beaten', text: 'I beat your time on the Valley Sprint: 54.3 seconds.' });
  // the next day nobody talks of it
  assert.equal(by('asqar', quiet({ race: beaten, day: 4 })), null);
  // he won: nobody over the line before him
  const won = raceDone('race_valley', 'Valley Sprint', 3, 50.04, 1, rivals);
  assert.equal(won.beat, null);
  assert.deepEqual(by('asqar', quiet({ race: won })), { id: 'race-won', text: 'You won the Valley Sprint in 50.0 seconds, they say.' });
  // second, and nobody ahead of him was over the line in time (cannot be): no claim either way
  assert.equal(by('asqar', quiet({ race: { ...won, place: 2 } })), null);
});

test('what a call left behind, while the valley keeps it, and not while that call is up again', () => {
  const who = rider('nurbol');
  const lines: string[] = [];
  for (const id of CALL_IDS) {
    const kind = Calls.kind(id)!;
    for (const [head, f] of Object.entries(CALL_KEPT[kind])) {
      const value = head === 'short' || head === 'out' ? `${head}:2` : head;
      const w = quiet({}, { [`call:${id}`]: value });
      assert.deepEqual(said(w, who), { id: 'call-kept', text: f(2) }, `${id} ${value}`);
      // the same call up again: it is talked of as up, not as it was
      const up = quiet({ call: { id, x: 0, z: 0 } }, { [`call:${id}`]: value });
      assert.equal(said(up, who)?.id, 'call-up');
      assert.ok(!LINE['call-kept'].when(quiet({ call: { id, x: 9999, z: 0 } }, { [`call:${id}`]: value }), who));
      lines.push(f(head === 'short' || head === 'out' ? 1 : 2));
    }
  }
  assert.ok(!LINE['call-kept'].when(quiet({}, { 'call:hap_wolf_raid': 'nonsense' }), who), 'a result with no words is not talked of');
  return lines.join(' / ');
});

test('the herd is talked of by the place it is near, and not where no place is near', () => {
  const who = rider('daulet');
  let named = 0;
  for (const p of POIS) {
    const at = placeNear(p.x, p.z);
    if (!at) continue;
    const s = said(quiet({ herd: { x: p.x, z: p.z } }), who)!;
    assert.equal(s.id, 'herd');
    assert.equal(s.text, `The wild herd is near ${at.name}.`);
    // that place is the nearest the chat may name, and it is within reach of the herd
    const q = POIS.find((x) => x.id === at.id)!;
    assert.ok(Math.hypot(q.x - p.x, q.z - p.z) - q.r < HERD_NEAR);
    named++;
  }
  // never a secret, a door under the mounds, or a person's yurt
  for (const p of POIS.filter((x) => x.kind === 'secret' || x.kind === 'dungeon' || x.kind === 'npc')) {
    assert.ok(placeNear(p.x, p.z)?.id !== p.id, `${p.id} is named`);
  }
  // far out past every place: nothing
  assert.equal(said(quiet({ herd: { x: 2000, z: 2000 } }), who), null);
  assert.ok(!LINE.herd.when(quiet(), who));
  return `${named} places`;
});

test('his own race is talked of before it, while he is about his day, and not after', () => {
  const lines: string[] = [];
  for (const r of RIDERS) {
    const who = rider(r.id);
    if (r.race === null) {
      assert.ok(!LINE['my-race'].when(quiet({ hour: 9 }), who));
      continue;
    }
    const at = r.race === 0 ? 11 : 15;
    assert.deepEqual(said(quiet({ hour: at - 2 }), who), { id: 'my-race', text: `I ride the sprint at ${at === 11 ? 'eleven' : 'three'}.` });
    assert.ok(!LINE['my-race'].when(quiet({ hour: at + 0.1 }), who), `${r.id} after his race`);
    assert.ok(!LINE['my-race'].when(quiet({ hour: at - 2 }), rider(r.id, { doing: 'fire' })), `${r.id} at the fire`);
    if (lines.length < 2) lines.push(`${r.name} at ${at - 2}`);
  }
  return lines.join(', ');
});

test('the hour: dawn, dusk away from the fire, and the fire', () => {
  assert.equal(said(quiet({ phase: 'dawn', hour: 5.5 }), rider('ermek'))?.id, 'dawn');
  assert.equal(said(quiet({ phase: 'dusk', hour: 19 }), rider('ermek'))?.id, 'dusk');
  assert.ok(said(quiet({ phase: 'dusk', hour: 19 }), rider('ermek', { doing: 'fire' }))?.id !== 'dusk');
  assert.equal(said(quiet({ phase: 'night', hour: 21 }), rider('ermek', { doing: 'fire' }))?.id, 'fire');
  assert.ok(!LINE.fire.when(quiet({ phase: 'night', hour: 21 }), rider('ermek', { doing: 'go' })));
  assert.ok(!LINE.dawn.when(quiet(), rider('ermek')) && !LINE.dusk.when(quiet(), rider('ermek')));
});

test('a lost lamb is talked of by the place it bleats near, only while one is out; a kept side quest, for its day', () => {
  const who = rider('serik', { x: 60, z: 110 });
  const corral = POIS.find((p) => p.id === 'corral')!;
  const lamb = quiet({ lambs: () => [{ x: corral.x + 3, z: corral.z }] });
  assert.equal(said(lamb, who)?.id, 'lamb-out');
  assert.ok(/^One of Marat's lambs is bleating out near .+\.$/.test(said(lamb, who)!.text));
  assert.ok(!LINE['lamb-out'].when(quiet({ lambs: () => [] }), who), 'none out');
  assert.ok(!LINE['lamb-out'].when(quiet(), who), 'no lambs handed in');
  // a lamb far from any named place: nobody can say where
  assert.ok(!LINE['lamb-out'].when(quiet({ lambs: () => [{ x: 5000, z: 5000 }] }), who));
  const lines: string[] = [said(lamb, who)!.text];
  for (const [id, words] of Object.entries(SIDE_KEPT)) {
    for (const [value, text] of Object.entries(words)) {
      assert.deepEqual(said(quiet({}, { [`side:${id}`]: value }), who), { id: 'side-kept', text });
      assert.ok(!LINE['side-kept'].when(quiet({}, { [`side:${id}`]: 'something else' }), who));
      lines.push(text);
    }
  }
  assert.ok(!LINE['side-kept'].when(quiet(), who));
  return lines.join(' / ');
});

test('every line has its test above', () => {
  const tested = ['call-up', 'storm-here', 'storm-coming', 'race-beaten', 'race-won', 'call-kept', 'lamb-out', 'side-kept', 'herd', 'my-race', 'dawn', 'dusk', 'fire'];
  assert.deepEqual(CHAT_LINES.map((l) => l.id).sort(), [...tested].sort());
  return `${CHAT_LINES.length} lines`;
});

// ---------------------------------------------------------------- the answers

test('an answer that claims something is given only while it is so; a plain one otherwise', () => {
  const cases: Record<string, [ChatWorld, ChatWorld]> = {
    'erzhan.greet': [quiet({ nearWater: () => true }), quiet()],
    'erzhan.whip': [quiet({ hour: 10 }), quiet({ hour: 16 })],
    'baurzhan.greet': [quiet({ hour: 6 }), quiet({ hour: 13 })],
    'baurzhan.whip': [quiet({ hour: 13 }), quiet({ hour: 9 })],
    'serik.greet': [quiet(), quiet({}, { 'call:hap_caravan': 'robbed' })],
    'talgat.greet': [quiet(), quiet({ call: { id: 'hap_ghost_procession', x: 0, z: 0 } })],
    'talgat.whip': [quiet({ hour: 9 }), quiet({ hour: 13 })],
    'mukhtar.whip': [quiet({ hour: 9 }), quiet({ hour: 12 })],
  };
  assert.deepEqual(Object.keys(ANSWER_CLAIM).sort(), Object.keys(cases).sort(), 'each claim has its case');
  for (const [key, [yes, no]] of Object.entries(cases)) {
    const [id, kind] = key.split('.') as [string, (typeof GESTURES)[number]];
    const who = rider(id);
    assert.equal(answerLine(yes, who, kind), who.def.says[kind], `${key} while true`);
    assert.equal(answerLine(no, who, kind), PLAIN_ANSWER[kind], `${key} while false`);
  }
  // the serik's road is not quiet while the ambush is up, either
  assert.equal(answerLine(quiet({ call: { id: 'hap_caravan', x: 0, z: 0 } }), rider('serik'), 'greet'), PLAIN_ANSWER.greet);
  // every answer whose words claim the hour, the day, the road, the place or a race to come has its check
  const CLAIMS = /early|noon|tomorrow|today|quiet|late|water|\bhere\b/i;
  for (const r of RIDERS) {
    for (const g of GESTURES) {
      if (CLAIMS.test(r.says[g])) assert.ok(ANSWER_CLAIM[`${r.id}.${g}`], `${r.id}.${g} "${r.says[g]}" claims something and has no check`);
      else assert.equal(answerLine(quiet({ hour: 3 }), rider(r.id), g), r.says[g]);
    }
  }
  return `${Object.keys(ANSWER_CLAIM).length} answers held to the valley`;
});

// ---------------------------------------------------------------- the chat

test('the nearest rider in reach talks, every so often, never the same words twice in a while', () => {
  const near = rider('qairat', { x: 10, z: 0 });
  const far = rider('ermek', { x: CHAT_REACH + 5, z: 0 });
  const away = rider('serik', { x: 2, z: 0, present: false, doing: 'away' });
  const racing = rider('baurzhan', { x: 1, z: 0, doing: 'race' });
  const heard: Array<{ who: string; text: string; t: number }> = [];
  const chat = new Chat();
  let t = 0;
  chat.onSay = (who, text) => heard.push({ who, text, t });
  const w = quiet({ herd: { x: -120, z: 70 }, phase: 'dawn', hour: 5.5 });
  for (; t < 600; t += 0.5) chat.update(0.5, w, [far, away, racing, near]);
  assert.ok(heard.length >= 2, `${heard.length} lines in ten minutes`);
  assert.ok(heard.every((h) => h.who === 'Qairat'), heard.map((h) => h.who).join(','));
  for (let i = 1; i < heard.length; i++) assert.ok(heard[i].t - heard[i - 1].t >= CHAT_GAP - 0.5, 'too soon');
  for (const h of heard) assert.ok(heard.filter((x) => x.text === h.text && Math.abs(x.t - h.t) < CHAT_AGAIN).length === 1, `"${h.text}" again`);
  // nobody in reach: nothing
  const c2 = new Chat();
  let n = 0;
  c2.onSay = () => n++;
  for (let s = 0; s < 120; s += 0.5) c2.update(0.5, w, [far, away]);
  assert.equal(n, 0);
  // a call is said soon after a line, not a whole gap later
  const c3 = new Chat();
  const got: string[] = [];
  c3.onSay = (_w, text) => got.push(text);
  for (let s = 0; s < 1; s += 0.5) c3.update(0.5, w, [near]);
  const called = quiet({ call: { id: 'hap_wolf_raid', x: 0, z: 0 } });
  let s = 0;
  for (; s < CHAT_GAP && got.length < 2; s += 0.5) c3.update(0.5, called, [near]);
  assert.equal(got[1], CALL_UP.wolves);
  assert.ok(s <= CHAT_GAP_URGENT + 0.5, `the call waited ${s} s`);
  return heard.map((h) => h.text).join(' / ');
});

test('a fact is told once in five minutes by anybody, whatever its words are now; a call once while it is up; nothing in a fight', () => {
  // (Gate 4, B17) the herd moves from place to place and rider to rider takes over: its place is not told again
  const a = rider('nurbol', { x: 5, z: 0 }), b = rider('talgat', { x: 6, z: 0 });
  const places = POIS.filter((p) => placeNear(p.x, p.z)?.id === p.id).slice(0, 6);
  assert.ok(places.length >= 3);
  const chat = new Chat();
  const heard: Array<{ who: string; text: string; t: number }> = [];
  let t = 0;
  chat.onSay = (who, text) => heard.push({ who, text, t });
  for (; t < CHAT_AGAIN - 1; t += 1) {
    const p = places[Math.floor(t / 40) % places.length];
    chat.update(1, quiet({ herd: { x: p.x, z: p.z } }), [t % 80 < 40 ? a : b, t % 80 < 40 ? b : a]);
  }
  const herd = heard.filter((h) => h.text.startsWith('The wild herd is near'));
  assert.equal(herd.length, 1, herd.map((h) => `${h.who} at ${h.t}: ${h.text}`).join(' / '));
  // after five minutes it may be told again, in its words then
  for (let s = 0; s < 60; s++, t++) chat.update(1, quiet({ herd: { x: places[0].x, z: places[0].z } }), [a]);
  assert.equal(heard.filter((h) => h.text.startsWith('The wild herd is near')).length, 2);
  // a call: told as it goes up, not again while it stays up (the horn says the rest), told again when it goes up anew
  const c = new Chat();
  const got: string[] = [];
  c.onSay = (_w, text) => got.push(text);
  const up = quiet({ call: { id: 'hap_wolf_raid', x: 0, z: 0 } });
  for (let s = 0; s < CHAT_AGAIN * 2; s++) c.update(1, up, [a, b]);
  assert.equal(got.filter((x) => x === CALL_UP.wolves).length, 1, got.join(' / '));
  for (let s = 0; s < 10; s++) c.update(1, quiet(), [a]);
  for (let s = 0; s < 10; s++) c.update(1, up, [a]);
  assert.equal(got.filter((x) => x === CALL_UP.wolves).length, 2);
  // busy (a fight, a bout): nothing at all, not even a call
  const f = new Chat();
  let n = 0;
  f.onSay = () => n++;
  for (let s = 0; s < 120; s++) f.update(1, up, [a], true);
  assert.equal(n, 0);
  return `${herd[0].who}: "${herd[0].text}", once in ${CHAT_AGAIN} s across ${places.length} places and two riders`;
});

test('over a thousand random valleys, whatever is said is true there as it is said', () => {
  let seed = 7;
  const rnd = (): number => ((seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32);
  const pick = <T>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)];
  const chat = new Chat();
  let last: { id: string; text: string; w: ChatWorld; who: RiderNow } | null = null;
  const riders = RIDERS.map((r) => rider(r.id));
  const ids: Record<string, number> = {};
  for (let i = 0; i < 1000; i++) {
    for (const r of riders) {
      r.x = (rnd() - 0.5) * 120;
      r.z = (rnd() - 0.5) * 120;
      r.doing = pick(['work', 'board', 'fire', 'to-fire', 'race', 'water'] as const);
    }
    const id = pick(CALL_IDS);
    const w = quiet({
      hour: rnd() * 24, day: 3, phase: pick(['dawn', 'day', 'dusk', 'night'] as const),
      herd: rnd() < 0.5 ? { x: (rnd() - 0.5) * 500, z: (rnd() - 0.5) * 500 } : null,
      storm: { active: rnd() < 0.4, x: (rnd() - 0.5) * 1500, z: (rnd() - 0.5) * 1500, r: 80, strength: rnd(), vx: (rnd() - 0.5) * 8, vz: (rnd() - 0.5) * 8 },
      call: rnd() < 0.2 ? { id, x: (rnd() - 0.5) * 800, z: (rnd() - 0.5) * 800 } : null,
      race: rnd() < 0.3 ? raceDone('race_sky', 'Sky Circuit', pick([2, 3]), 80, 2, [{ name: 'Talgat', done: true, time: 70 + rnd() * 20 }]) : null,
    }, rnd() < 0.3 ? { [`call:${pick(CALL_IDS)}`]: pick(['whole', 'short:3', 'turned', 'over', 'through', 'robbed', 'in', 'out:1', 'followed', 'seen', 'lost']) } : {});
    const s = chat.update(CHAT_GAP, w, riders);
    if (!s) continue;
    const who = riders.find((r) => r.def.name === s.who)!;
    const line = LINE[s.id];
    assert.ok(line.when(w, who), `"${s.text}" said where it is not true`);
    assert.equal(line.say(w, who), s.text);
    assert.ok(Math.hypot(who.x, who.z) < CHAT_REACH);
    ids[s.id] = (ids[s.id] ?? 0) + 1;
    last = { ...s, w, who };
  }
  assert.ok(last);
  assert.ok(Object.keys(ids).length >= 8, JSON.stringify(ids));
  return Object.entries(ids).map(([k, v]) => `${k} ${v}`).join(', ');
});

test('game.ts hands the valley in, says what comes back, and the riders answer through it', () => {
  const game = readFileSync(new URL('../src/play/game.ts', import.meta.url).pathname, 'utf8');
  assert.ok(/this\.chat\.onSay = \(who, text\) => this\.hud\.say\(who, text\);/.test(game), 'the chat is not said on the HUD');
  assert.ok(/this\.chat\.update\(rawDt, this\.chatNow\(\), this\.riders\.sim\.now, this\.combat\.inCombat\)/.test(game), 'the chat is not stepped, or not told when a fight is on');
  assert.ok(/this\.riders\.sim\.answerLine = \(who, kind\) => answerLine\(this\.chatNow\(\), who, kind\);/.test(game), 'answers are not held to the valley');
  assert.ok(/this\.lastRace = raceDone\(/.test(game), 'the race ridden is not kept for the chat');
  const sim = readFileSync(new URL('../src/play/valley-riders.ts', import.meta.url).pathname, 'utf8');
  assert.ok(sim.includes('this.answerLine?.(pick, kind) ?? pick.def.says[kind]'), 'the riders do not answer through answerLine');
});

console.log(`chat: ${passed} passed`);
