// V1's side quests on V2's systems (docs/V2-BUILD.md order 5.4a). Done when: a bot plays every one that is kept, and
// every other line names what took its place.
//  - every one of the thirteen has its line (quests-side.ts SIDE_FATES), and what it names is there: the board's job,
//    the race, kokpar, a kind of find open to everyone, or the order still to build it (and until then it is offered);
//  - no giver offers one that was folded away; each kept one and each still to come is offered;
//  - a bot rider plays Five Lost Lambs: the screen keeps no count, the riders say where a lamb bleats, the lambs are
//    snatched from the saddle at a canter, and Marat takes them in; the valley keeps "home" for a day and the chat
//    says so;
//  - a bot rider plays The Grey Mother: rides to her den, kills her, tells Marat; the valley keeps "dead" for a day,
//    the chat says so, and Wolves at the Flock does not go up that day, and goes up again the day after.
// The fight with the Grey Mother is a stand-in (her kill is the bus's event as the encounter simulation emits it);
// the lambs are the director's real finds and riding.ts's real snatch.
// Run: node tests/side-quests.test.ts

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents, TimePhase } from '../src/game/contract.ts';
import { DATA } from '../src/game/data/index.ts';
import { EVERYDAY, JOBS } from '../src/game/data/jobs.ts';
import { NPCS } from '../src/game/data/npcs.ts';
import { SIDE_FATES, SIDE_QUESTS, sideOffered } from '../src/game/data/quests-side.ts';
import { type Logic, createLogic } from '../src/game/logic.ts';
import { CHAT_LINES, SIDE_KEPT, type ChatWorld, lineFor } from '../src/play/chat.ts';
import { Director } from '../src/play/director.ts';
import type { DirectorHost, DirectorPlayer } from '../src/play/director-types.ts';
import { PICKUPS, PICKUP_QUEST, VISTAS } from '../src/play/placements.ts';
import { RIDING, snatchLamb } from '../src/play/riding.ts';
import { RIDERS } from '../src/game/data/riders.ts';
import type { RiderNow } from '../src/play/valley-riders.ts';
import { getPoi, getZone } from '../src/world/layout.ts';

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

interface Rig { bus: Emitter<GameEvents>; L: Logic; dir: Director; p: DirectorPlayer; phase: TimePhase }

/** The real logic and director, the main story played up to and including `upTo`. */
function rig(upTo: string): Rig {
  const bus = new Emitter<GameEvents>();
  const r = { phase: 'day' } as Rig;
  const p: DirectorPlayer = { x: 70, y: 0, z: 120, yaw: 0, mounted: true, room: null, alive: true };
  const L = createLogic(bus, { phase: () => r.phase, playerPos: () => p, isMounted: () => p.mounted }, new MemStorage(), { seed: 5 });
  L.reset();
  for (let n = 0; n < 400 && L.questState(upTo) !== 'done'; n++) L.debugStep();
  assert.equal(L.questState(upTo), 'done', `the story reaches past ${upTo}`);
  while (L.level < 6) L.addXp(L.xpToNext);
  L.clock(9);
  const host: DirectorHost = { travel() {}, restUntil() {} } as unknown as DirectorHost;
  const dir = new Director(L, bus, host, { zone: getZone(), actors: [] });
  Object.assign(r, { bus, L, dir, p });
  dir.update(1 / 30, p);
  return r;
}

const offered = (L: Logic): Set<string> => {
  const out = new Set<string>();
  for (const npc of Object.keys(NPCS)) for (const o of L.talk(npc).options) if (o.kind === 'accept') out.add(o.id.slice('accept:'.length));
  return out;
};
const accept = (L: Logic, npc: string, id: string): void => {
  L.talk(npc);
  L.choose(npc, `accept:${id}`);
  assert.equal(L.questState(id), 'active', `${id} taken from ${npc}`);
};

/** The valley as the chat sees it, from the rig (lambs: the director's shown lamb finds, as game.ts hands them). */
const chatWorld = (r: Rig): ChatWorld => ({
  hour: 16, day: r.L.day, phase: 'day', player: { x: r.p.x, z: r.p.z }, herd: null, storm: { active: false, x: 0, z: 0, r: 80, strength: 0 },
  call: null, kept: (k) => r.L.kept(k), race: null, nearWater: () => false,
  lambs: () => r.dir.pickups.filter((q) => q.kind === 'lamb' && q.shown),
});
const rider = (x: number, z: number): RiderNow => ({
  def: RIDERS[0], present: true, doing: 'work', pose: 'ride', mounted: true, x, z, yaw: 0, speed: 0, hx: 0, hz: 0, hyaw: 0, answer: null,
});

// ---------------------------------------------------------------- the thirteen lines

test('every one of the thirteen has its line, and what it names is there', () => {
  assert.equal(SIDE_QUESTS.length, 13);
  assert.deepEqual(Object.keys(SIDE_FATES).sort(), SIDE_QUESTS.map((q) => q.id).sort());
  const kinds = new Set(PICKUPS.map((p) => p.kind));
  const tally: Record<string, number> = {};
  for (const [id, f] of Object.entries(SIDE_FATES)) {
    tally[f.fate] = (tally[f.fate] ?? 0) + 1;
    assert.ok(f.into.length > 10, `${id} says in words what took its place`);
    switch (f.fate) {
      case 'kept':
        assert.equal(f.ref, id);
        assert.ok(f.keeps, `${id}: kept, it leaves something in the valley`);
        assert.ok(SIDE_KEPT[id]?.[f.keeps!], `${id}: the chat has words for what it leaves`);
        break;
      case 'board':
        assert.ok(JOBS.some((j) => j.id === f.ref) && EVERYDAY.has(f.ref) && DATA.quests[f.ref], `${id}: the board's job ${f.ref}`);
        break;
      case 'race':
      case 'kokpar':
        assert.ok(DATA.activities[f.ref], `${id}: the activity ${f.ref}`);
        break;
      case 'find':
      case 'gathering':
        if (f.ref === 'vista') assert.ok(VISTAS.length >= 5, 'the five high places stand');
        else {
          assert.ok(kinds.has(f.ref), `${id}: finds of kind ${f.ref} are placed`);
          assert.equal(PICKUP_QUEST[f.ref], undefined, `${id}: ${f.ref} is open to everyone, not held for a quest`);
        }
        break;
      case 'story':
        assert.equal(DATA.quests[f.ref]?.kind, 'side', `${id}: told in the side story ${f.ref}`);
        assert.ok(sideOffered(f.ref), `${id}: its story ${f.ref} is offered`);
        break;
      case 'later':
        assert.ok(/^\d+\.\d+$/.test(f.ref), `${id}: names its order`);
        assert.ok(sideOffered(id), `${id}: offered until ${f.ref}`);
        break;
    }
  }
  return Object.entries(tally).map(([k, n]) => `${k} ${n}`).join(', ');
});

test('no giver offers one that was folded away; each kept one and each still to come is offered', () => {
  const r = rig('mq_eagle');
  const on = offered(r.L);
  for (const [id, f] of Object.entries(SIDE_FATES)) {
    const want = f.fate === 'kept' || f.fate === 'later';
    assert.equal(on.has(id), want, `${id} (${f.fate}) ${want ? 'is' : 'is not'} offered`);
  }
  return [...on].sort().join(', ');
});

// ---------------------------------------------------------------- the bot plays the two kept

test('a bot rider plays Five Lost Lambs: no count, the riders say where, snatched at a canter, home for a day', () => {
  const r = rig('mq_arrival');
  accept(r.L, 'shepherd', 'sq_lambs');
  r.dir.refreshPickups();
  const lines = r.L.objectiveLines('sq_lambs');
  assert.deepEqual(lines.map((l) => [l.have, l.need]), [[0, 1]], 'the screen keeps no count');
  const out = () => r.dir.pickups.filter((q) => q.kind === 'lamb' && q.shown);
  assert.ok(out().length >= 5, 'the lambs are out in the grass');
  // a rider in the camp says where one bleats
  const told = lineFor(chatWorld(r), rider(70, 120));
  assert.equal(told?.id, 'lamb-out');
  const canter = RIDING.kokpar.snatchSpeed - 3;
  const DT = 1 / 30;
  const said: string[] = [told!.text];
  let t = 0;
  // ride to the nearest lamb still out, at a canter, and snatch it up from the saddle
  while (r.L.progress('sq_lambs')?.step === 0 && t < 900) {
    const lambs = out();
    let to = lambs[0];
    for (const l of lambs) if (Math.hypot(l.x - r.p.x, l.z - r.p.z) < Math.hypot(to.x - r.p.x, to.z - r.p.z)) to = l;
    const d = Math.hypot(to.x - r.p.x, to.z - r.p.z);
    const step = Math.min(d, canter * DT);
    r.p.x += ((to.x - r.p.x) / d) * step;
    r.p.z += ((to.z - r.p.z) / d) * step;
    r.dir.update(DT, r.p);
    const got = snatchLamb(r.dir.pickups, { x: r.p.x, z: r.p.z, speed: canter, mounted: true });
    if (got) {
      assert.ok(r.dir.snatch(got.id), `${got.id} snatched`);
      const now = lineFor(chatWorld(r), rider(r.p.x, r.p.z));
      if (now && !said.includes(now.text)) said.push(now.text);
    }
    t += DT;
  }
  assert.equal(r.L.pickupCount('lamb'), 5, 'five lambs taken up');
  assert.equal(r.L.progress('sq_lambs')?.step, 1, 'bring them to Marat');
  // nothing more bleats once his quest has what it wants
  assert.equal(out().length, 0);
  assert.ok(lineFor(chatWorld(r), rider(r.p.x, r.p.z))?.id !== 'lamb-out');
  // ride them home and hand them over
  const corral = getPoi('corral');
  r.p.x = corral.x;
  r.p.z = corral.z;
  r.dir.update(DT, r.p);
  r.L.talk('shepherd');
  assert.equal(r.L.questState('sq_lambs'), 'done');
  assert.equal(r.L.kept('side:sq_lambs'), 'home');
  const home = lineFor(chatWorld(r), rider(corral.x, corral.z));
  assert.equal(home?.id, 'side-kept');
  assert.equal(home?.text, SIDE_KEPT.sq_lambs.home);
  // a day later it is forgotten
  r.L.clock(23.9);
  r.L.clock(10);
  assert.equal(r.L.kept('side:sq_lambs'), undefined);
  return `${t.toFixed(0)} s in the saddle; ${said.join(' / ')}`;
});

test('a bot rider plays The Grey Mother: her den, her death, Marat told; the flock let be for a day', () => {
  const r = rig('mq_wolves');
  accept(r.L, 'shepherd', 'sq_grey_mother');
  assert.equal(r.L.markerFor('sq_grey_mother'), 'wolf_den');
  // ride out to her den at a canter
  const den = getPoi('wolf_den');
  let t = 0;
  for (; Math.hypot(den.x - r.p.x, den.z - r.p.z) > 6 && t < 600; t += 1 / 10) {
    const d = Math.hypot(den.x - r.p.x, den.z - r.p.z);
    r.p.x += ((den.x - r.p.x) / d) * Math.min(d, 0.9);
    r.p.z += ((den.z - r.p.z) / d) * Math.min(d, 0.9);
  }
  assert.ok(t < 600, 'reached her den');
  // the fight (stand-in): she falls, as the encounter simulation says it
  const def = DATA.enemies.grey_mother;
  r.bus.emit('enemy:killed', { def, group: 'den_mother', x: den.x, y: 0, z: den.z, mounted: false, weaponClass: 'sabre' });
  assert.equal(r.L.progress('sq_grey_mother')?.step, 1, 'tell Marat');
  r.L.talk('shepherd');
  assert.equal(r.L.questState('sq_grey_mother'), 'done');
  assert.equal(r.L.kept('side:sq_grey_mother'), 'dead');
  const w = chatWorld(r);
  const said = CHAT_LINES.find((l) => l.id === 'side-kept')!;
  assert.ok(said.when(w, rider(70, 108)));
  assert.equal(said.say(w, rider(70, 108)), SIDE_KEPT.sq_grey_mother.dead);
  // the wolves do not come at the flock that day
  r.L.clock(13);
  assert.equal(r.L.startHappening('hap_wolf_raid'), false, 'no wolf raid the day she died');
  assert.equal(r.L.questState('hap_wolf_raid'), 'available');
  // the next morning, past the day kept, they may again
  r.L.clock(23.9);
  r.L.clock(9.5);
  r.L.clock(13.5);
  assert.equal(r.L.kept('side:sq_grey_mother'), undefined);
  assert.equal(r.L.startHappening('hap_wolf_raid'), true, 'the wolves come again the next day');
  return `${t.toFixed(0)} s to her den; "${SIDE_KEPT.sq_grey_mother.dead}"`;
});

console.log(`\n${passed} passed`);
