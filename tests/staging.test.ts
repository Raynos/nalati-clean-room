// The staging kit (order 4.1a; play/staging.ts, play/stage-shots.ts). Proved here under node:
//   - every staged beat of chapters 1 to 4 has a clear shot for every line, at its own place on the real solid
//     world, the rider on foot and in the saddle, come at from eight ways round the speaker: the lens is in no land,
//     no prop, no body and no horse, and both faces are in the frame above the talk card with nothing between;
//   - the line between the two is never crossed within a beat;
//   - a beat's lines are found in the story's data, and every other talk takes the two-shot;
//   - the journal's heard beats follow the story, and a replay puts the beat's lines on the card;
//   - the skip goes to a talk's answers when it has them, else to its end;
//   - no talk is offered with a wolf on him, a talk breaks off when one comes, and what waited behind it is said
//     on the move; lines that come at a canter are said on the move, each for as long as it takes to read.
// Run: node tests/staging.test.ts

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { DATA } from '../src/game/data/index.ts';
import { createLogic } from '../src/game/logic.ts';
import { Director } from '../src/play/director.ts';
import type { DialogueView, DirectorHost, DirectorPlayer } from '../src/play/director-types.ts';
import { OPENING_AT, storyPosts } from '../src/play/opening.ts';
import { NPC_SPOTS } from '../src/play/placements.ts';
import { type Figure, type HorseAt, type ShotAsk, onScreen, placeShot, shotFault, sideOf } from '../src/play/stage-shots.ts';
import {
  ASIDE_SPEED, STAGED, Staging, THREAT_REACH, beatLines, beatOf, heardBeats, readTime, shotFor, threatened,
  type StagePerson, type StageSees,
} from '../src/play/staging.ts';
import { MemStorage, buildWorld, done, test } from './world-fixture.ts';

const W = await buildWorld('high');
const FOOT = 1.6;
const SADDLE = 2.45;
const PHONE = 402 / 874;

/** Where each beat is played: the speaker, how high his face is, and who else stands by. */
function placeOf(key: string): { at: { x: number; z: number }; face: number; others: Array<{ x: number; z: number }>; near: number } {
  const elder = NPC_SPOTS.elder, hunter = NPC_SPOTS.hunter, hm = NPC_SPOTS.horsemaster;
  switch (key) {
    case 'mq_arrival:0': return { at: OPENING_AT.marat, face: 0.95, others: [], near: 2.2 };
    case 'mq_arrival:3': return { at: OPENING_AT.elder, face: 1.55, others: [], near: 3 };
    case 'mq_wolves:intro': return { at: OPENING_AT.elder, face: 1.55, others: [], near: 8 };
    case 'mq_wolves:3': {
      const m = storyPosts('back', elder).get('shepherd')!;
      return { at: elder, face: 1.55, others: [m], near: 2.6 };
    }
    // Erbol speaks at the end of Sarybai's talk, from the camp's middle: the rider is at the elder's yurt
    case 'mq_horse:intro': return { at: hunter, face: 1.55, others: [elder], near: 0 };
    case 'mq_horse:1': case 'mq_horse:2': case 'mq_horse:3': return { at: hm, face: 1.55, others: [], near: 2.8 };
    default: return { at: hunter, face: 1.55, others: [], near: 2.6 };
  }
}

const stands = (x: number, z: number): boolean => !W.physics.overlapsBall(x, W.ground(x, z) + 1, z, 0.5, 2 | 16 | 64) && W.water(x, z) < 0.3;

test('every staged beat of chapters 1 to 4 has a clear shot for every line, on foot and in the saddle', () => {
  const faults: string[] = [];
  const gave: string[] = [];
  let shots = 0;
  for (const beat of STAGED) {
    const lines = beatLines(DATA, beat.key);
    assert.ok(lines.length > 0, `${beat.key} has lines`);
    const P = placeOf(beat.key);
    const sp: Figure = { x: P.at.x, y: W.ground(P.at.x, P.at.z), z: P.at.z, face: P.face };
    for (const mounted of [false, true]) {
      for (let k = 0; k < 8; k++) {
        const th = (k / 8) * Math.PI * 2;
        let near = P.near || 3;
        let rx = 0, rz = 0;
        if (P.near === 0) {
          // from the elder's yurt
          rx = NPC_SPOTS.elder.x + Math.sin(th) * 2.4;
          rz = NPC_SPOTS.elder.z + Math.cos(th) * 2.4;
        } else {
          // the rider stands where he can (a yurt's wall is not a place)
          for (; near < P.near + 3; near += 0.5) {
            rx = P.at.x + Math.sin(th) * (near + (mounted ? 0.6 : 0));
            rz = P.at.z + Math.cos(th) * (near + (mounted ? 0.6 : 0));
            if (stands(rx, rz)) break;
          }
        }
        if (!stands(rx, rz)) continue;
        const rider: Figure = { x: rx, y: W.ground(rx, rz), z: rz, face: mounted ? SADDLE : FOOT };
        // in the saddle the horse stands under him square to the speaker, or facing him, whichever way he came in
        const horse: HorseAt | null = mounted ? { x: rx, y: rider.y, z: rz, yaw: Math.atan2(sp.x - rx, sp.z - rz) + (k % 2 ? Math.PI / 2 : 0) } : null;
        const others = P.others.map((o) => ({ x: o.x, y: W.ground(o.x, o.z), z: o.z }));
        // the lens as it was: behind him, his own lens
        const from = { x: rx - Math.sin(th + Math.PI) * 5, y: rider.y + 3, z: rz - Math.cos(th + Math.PI) * 5 };
        let side = 0;
        for (let i = 0; i < lines.length; i++) {
          const kind = beat.shots[Math.min(i, beat.shots.length - 1)];
          if (!side) side = sideOf(rider, sp, from);
          const ask: ShotAsk = { physics: W.physics, ground: W.ground, rider, speaker: sp, horse, others, side, aspect: PHONE, card: 0.36, from };
          let s = placeShot(ask, kind);
          if (!s.ok) {
            ask.side = side = -side;
            s = placeShot(ask, kind);
          }
          shots++;
          const where = `${beat.key} line ${i} ${kind} ${mounted ? 'saddle' : 'foot'} from ${(th * 57.3).toFixed(0)}°`;
          if (!s.ok) {
            faults.push(where + ': no clear shot');
            continue;
          }
          const why = shotFault(ask, s.pos, s.look, s.fov, s.kind);
          if (s.kind !== kind) gave.push(`${where} -> ${s.kind}`);
          if (why) faults.push(`${where}: ${why}`);
          // the beat keeps to its side of the line
          assert.equal(sideOf(rider, sp, s.pos), side, `${where}: crossed the line`);
        }
      }
    }
  }
  assert.ok(shots > 400, `shots tried: ${shots}`);
  assert.deepEqual(faults, []);
  // most lines get the shot their beat names; where a wall or the horse forbids it, the two-shot or the wide
  console.log(`  ${shots} shots, ${gave.length} gave way (${((gave.length / shots) * 100).toFixed(0)}%)`);
  assert.ok(gave.length < shots * 0.25, `${gave.length} of ${shots} gave way`);
});

test('a shot keeps both faces above the card, in the frame, on a phone and a desktop', () => {
  const sp: Figure = { x: 0, y: 0, z: 0, face: 1.55 };
  const rider: Figure = { x: 0, y: 0, z: 3, face: SADDLE };
  const flat = { overlapsBall: () => false, lineClear: () => true };
  for (const aspect of [PHONE, 874 / 402, 1440 / 900]) {
    for (const kind of ['two', 'shoulder', 'reverse', 'wide'] as const) {
      const s = placeShot({ physics: flat, ground: () => 0, rider, speaker: sp, horse: { x: 0, y: 0, z: 3, yaw: Math.PI }, others: [], side: 1, aspect, card: 0.36, from: { x: 0, y: 3, z: 9 } }, kind);
      assert.ok(s.ok, `${kind} at ${aspect.toFixed(2)}`);
      assert.equal(s.kind, kind, `${kind} is itself on open ground`);
      const o = { x: 0, y: 0, z: 0 };
      for (const f of [rider, sp]) {
        onScreen(s.pos, s.look, s.fov, aspect, { x: f.x, y: f.y + f.face, z: f.z }, o);
        const near = (kind === 'shoulder' && f === rider) || (kind === 'reverse' && f === sp);
        assert.ok(Math.abs(o.x) < (near ? 1.1 : 0.9) && o.y > -1 + 0.72 && o.y < 0.9, `${kind}: face at ${o.x.toFixed(2)}, ${o.y.toFixed(2)}`);
      }
    }
  }
});

test('from the saddle the speaker is never seen through the horse\'s head (Gate 4 B3)', () => {
  // he rode straight at the elder and stopped: the horse's head points at him
  const sp: Figure = { x: 0, y: 0, z: 0, face: 1.55 };
  const rider: Figure = { x: 0, y: 0, z: 2.6, face: SADDLE };
  const horse: HorseAt = { x: 0, y: 0, z: 2.6, yaw: Math.PI };
  const flat = { overlapsBall: () => false, lineClear: () => true };
  const ask: ShotAsk = { physics: flat, ground: () => 0, rider, speaker: sp, horse, others: [], side: 1, aspect: PHONE, card: 0.36, from: { x: 0, y: 3, z: 8 } };
  // straight from behind the rider at his head's height is the shot V1 had: the horse's head is in the way
  assert.equal(shotFault(ask, { x: 0, y: 2.2, z: 4.4 }, { x: 0, y: 1.6, z: 0 }, 46), 'horse-in-sight');
  for (const kind of ['two', 'shoulder', 'reverse', 'wide'] as const) assert.ok(placeShot(ask, kind).ok, kind);
});

test('a beat\'s lines are found in the story, and every other talk is the two-shot', () => {
  for (const beat of STAGED) {
    const lines = beatLines(DATA, beat.key);
    lines.forEach((l, i) => {
      const b = beatOf(DATA, l);
      assert.ok(b, `${beat.key} ${i}`);
      // (a line said word for word in two beats belongs to the first)
      if (b.beat.key === beat.key) assert.equal(b.index, i);
    });
    assert.equal(shotFor(DATA, lines[0]), beat.shots[0]);
  }
  assert.equal(shotFor(DATA, { who: 'smith', text: 'The forge is hot.' }), 'two');
  // the chapters 1 to 4 have a beat for each talk step's words
  const keys = new Set(STAGED.map((b) => b.key));
  for (const k of ['mq_arrival:0', 'mq_arrival:3', 'mq_wolves:intro', 'mq_wolves:3', 'mq_horse:intro', 'mq_horse:1', 'mq_horse:3', 'mq_bow:0', 'mq_bow:5']) assert.ok(keys.has(k), k);
});

test('a line stays long enough to read at a canter', () => {
  assert.equal(readTime('Five.'), 2.6);
  const long = 'When all four of his feet leave the ground the world holds still. Loose then: the arrow flies hard and true.';
  const t = readTime(long);
  // about 150 words a minute and the time to look down to it
  assert.ok(t >= long.split(' ').length / 2.5 && t <= 9, String(t));
});

function rig() {
  const bus = new Emitter<GameEvents>();
  const p: DirectorPlayer = { x: OPENING_AT.marat.x + 1.2, y: 0, z: OPENING_AT.marat.z + 1.2, yaw: 0, mounted: false, room: null, alive: true };
  const logic = createLogic(bus, { phase: () => 'day', playerPos: () => p, isMounted: () => p.mounted }, new MemStorage(), { seed: 5 });
  logic.reset();
  const kit = new Staging(DATA, (who) => logic.speaker(who));
  const state = { threat: false, speed: 0 };
  const host: DirectorHost = {
    travel() {},
    aside: (lines) => kit.aside(lines, { mounted: p.mounted, speed: state.speed, threat: state.threat }),
    threat: () => state.threat,
  };
  const dir = new Director(logic, bus, host);
  // (read afresh: a loop that empties it does not leave it empty for good)
  const dv = (): DialogueView | null => dir.dialogue;
  return { bus, p, logic, kit, state, dir, dv };
}

test('the journal hears the beats as the story passes them, and a replay puts them on the card', () => {
  const r = rig();
  r.dir.update(0.1, r.p);
  while (r.dir.dialogue) r.dir.close();
  assert.deepEqual(heardBeats(r.logic).map((b) => b.key), []);
  r.dir.talkTo('shepherd');
  assert.equal(r.dv()?.who, 'shepherd');
  while (r.dir.dialogue) r.dir.close();
  assert.deepEqual(heardBeats(r.logic).map((b) => b.key), ['mq_arrival:0']);
  // heard again from the journal: the lines on the card, in order, nothing paid again
  const xp = r.logic.xp;
  r.dir.replay(beatLines(DATA, 'mq_arrival:0'));
  const said: string[] = [];
  for (let d = r.dv(); d; d = r.dv()) {
    said.push(d.line);
    r.dir.advance();
  }
  assert.deepEqual(said, beatLines(DATA, 'mq_arrival:0').map((l) => l.text));
  assert.equal(r.logic.xp, xp);
  assert.equal(r.logic.progress('mq_arrival')?.step, 1);
});

test('the skip goes to the answers if there are any, else ends the talk', () => {
  const r = rig();
  r.dir.update(0.1, r.p);
  while (r.dir.dialogue) r.dir.close();
  r.dir.talkTo('shepherd');
  assert.ok((r.dv()?.total ?? 0) > 1);
  r.dir.skip();
  assert.equal(r.dir.dialogue, null);
  assert.equal(r.logic.progress('mq_arrival')?.step, 1, 'the step is taken as it would be');
  // a talk with answers: skipped to them, not past them
  r.dir.replay([{ who: 'shepherd', text: 'One.' }, { who: 'shepherd', text: 'Two.' }]);
  r.dir.skip();
  assert.equal(r.dir.dialogue, null);
  r.p.x = NPC_SPOTS.elder.x;
  r.p.z = NPC_SPOTS.elder.z + 1.5;
  r.dir.talkTo('elder');
  // the elder at the start of chapter 1's welcome has a job to offer only later; a talk with a real answer is made here
  r.dir.close();
  (r.dir as unknown as { session: unknown }).session = {
    npc: 'elder', lines: [{ who: 'elder', text: 'One.' }, { who: 'elder', text: 'Two.' }], index: 0,
    options: [{ id: 'accept:x', text: 'Take it', kind: 'accept' }, { id: 'bye', text: 'Farewell', kind: 'bye' }], vendor: false,
  };
  r.dir.skip();
  const d = r.dv();
  assert.equal(d?.index, 1, 'skipped to the answers');
  assert.equal(d?.options.length, 2);
});

test('no talk with a wolf on him; a talk breaks off when one comes; lines at a canter are said on the move', () => {
  const r = rig();
  r.dir.update(0.1, r.p);
  while (r.dir.dialogue) r.dir.close();
  // (here the director's talk spot is his post: the game moves it with him)
  r.p.x = NPC_SPOTS.shepherd.x + 1;
  r.p.z = NPC_SPOTS.shepherd.z + 1;
  r.p.yaw = Math.atan2(-1, -1);
  r.dir.update(0.1, r.p);
  assert.equal(r.dir.prompt?.icon, 'talk', 'Marat is offered');
  r.state.threat = true;
  r.dir.update(0.1, r.p);
  assert.ok(r.dir.prompt?.icon !== 'talk', 'not with a wolf on him');
  r.state.threat = false;
  r.dir.talkTo('shepherd');
  // a scripted talk waits behind his
  r.bus.emit('dialogue', { lines: [{ who: 'elder', text: 'Come up to the corral.' }] });
  // the wolf comes: the kit says break off, and the waiting line goes on the move
  const wolf = { x: r.p.x + 6, z: r.p.z, alive: true, aggro: true, room: '' };
  assert.ok(threatened([wolf], { x: r.p.x, z: r.p.z, room: '' }, 99));
  assert.ok(!threatened([{ ...wolf, x: r.p.x + THREAT_REACH + 1 }], { x: r.p.x, z: r.p.z, room: '' }, 99));
  assert.ok(threatened([], { x: r.p.x, z: r.p.z, room: '' }, 0.5), 'a blow just taken');
  r.state.threat = true;
  const sees: StageSees = {
    dialogue: r.dir.dialogue, people: [{ id: 'shepherd', x: OPENING_AT.marat.x, y: W.ground(OPENING_AT.marat.x, OPENING_AT.marat.z), z: OPENING_AT.marat.z, face: 0.95, shown: true }] as StagePerson[],
    rider: { x: r.p.x, y: W.ground(r.p.x, r.p.z), z: r.p.z, face: FOOT, yaw: 0, mounted: false, speed: 0, room: '' },
    horse: null, foes: [wolf], hurtAgo: 99, physics: W.physics, ground: W.ground, aspect: PHONE, cam: { x: r.p.x + 4, y: 3, z: r.p.z + 4 },
  };
  const does = r.kit.update(sees);
  assert.ok(does.breakOff);
  assert.equal(does.shot, null, 'the lens comes back');
  r.dir.breakOff();
  assert.equal(r.dir.dialogue, null);
  assert.deepEqual(r.kit.asides.map((a) => a.text), ['Come up to the corral.']);
  assert.equal(r.kit.asides[0].who, 'Grandfather Sarybai');
  // at a canter the next lines come on the move, and each stays its reading time
  r.state.threat = false;
  r.p.mounted = true;
  r.state.speed = ASIDE_SPEED + 3;
  r.bus.emit('dialogue', { lines: [{ who: 'player', text: 'Hoofbeats before I saw him.' }] });
  assert.equal(r.dir.dialogue, null, 'no card at a canter');
  assert.equal(r.kit.asides.length, 2);
  let t = 0;
  while (r.kit.aside1(0.1)?.text === 'Come up to the corral.') t += 0.1;
  assert.ok(Math.abs(t - readTime('Come up to the corral.')) < 0.15, String(t));
  assert.equal(r.kit.asides[0].me, true);
  // at a walk, a card as ever
  r.state.speed = 1.5;
  r.bus.emit('dialogue', { lines: [{ who: 'elder', text: 'Slow.' }] });
  assert.equal(r.dv()?.line, 'Slow.');
});

test('the kit stages a talk round its speaker, keeps its side, and lets the lens go at its end', () => {
  const r = rig();
  r.dir.update(0.1, r.p);
  while (r.dir.dialogue) r.dir.close();
  const M = OPENING_AT.marat;
  const my = W.ground(M.x, M.z);
  r.p.x = M.x + Math.sin(M.yaw) * 2;
  r.p.z = M.z + Math.cos(M.yaw) * 2;
  r.dir.talkTo('shepherd');
  const people: StagePerson[] = [{ id: 'shepherd', x: M.x, y: my, z: M.z, face: 0.95, shown: true }];
  const sees = (): StageSees => ({
    dialogue: r.dir.dialogue, people, horse: null, foes: [], hurtAgo: 99, physics: W.physics, ground: W.ground, aspect: PHONE,
    rider: { x: r.p.x, y: W.ground(r.p.x, r.p.z), z: r.p.z, face: FOOT, yaw: 0, mounted: false, speed: 0, room: '' },
    cam: { x: r.p.x + 3, y: my + 3, z: r.p.z + 3 },
  });
  const sides = new Set<number>();
  for (let i = 0; i < 3; i++) {
    const d = r.kit.update(sees());
    assert.ok(d.shot && d.shot.ok, `line ${i}`);
    assert.equal(d.facing, 'shepherd');
    assert.ok(d.turnTo !== null, 'on foot he turns to Marat');
    sides.add(sideOf({ x: r.p.x, z: r.p.z }, M, d.shot.pos));
    r.dir.advance();
  }
  assert.equal(sides.size, 1, 'one side of the line');
  assert.deepEqual(r.kit.said.filter((s) => s.startsWith('mq_arrival:0')).map((s) => s.split(':').slice(2).join(':')), ['0:wide', '1:two', '2:shoulder']);
  assert.ok(r.kit.said.includes('pose:ewe-across-knees'));
  // his farewell, and the lens is let go
  while (r.dir.dialogue) r.dir.close();
  const end = r.kit.update(sees());
  assert.equal(end.shot, null);
  assert.equal(end.facing, null);
});

test('one spoken to inside his yurt is staged once he comes out to his door, not left to the lens he had', () => {
  const r = rig();
  r.dir.update(0.1, r.p);
  while (r.dir.dialogue) r.dir.close();
  const M = OPENING_AT.marat;
  const my = W.ground(M.x, M.z);
  r.p.x = M.x + Math.sin(M.yaw) * 2;
  r.p.z = M.z + Math.cos(M.yaw) * 2;
  r.dir.talkTo('shepherd');
  // inside as the talk opens (people.ts: not shown), out at his door the frame after (spoken to, he is seen)
  const people: StagePerson[] = [{ id: 'shepherd', x: M.x, y: my, z: M.z, face: 0.95, shown: false }];
  const sees = (): StageSees => ({
    dialogue: r.dir.dialogue, people, horse: null, foes: [], hurtAgo: 99, physics: W.physics, ground: W.ground, aspect: PHONE,
    rider: { x: r.p.x, y: W.ground(r.p.x, r.p.z), z: r.p.z, face: FOOT, yaw: 0, mounted: false, speed: 0, room: '' },
    cam: { x: r.p.x + 3, y: my + 3, z: r.p.z + 3 },
  });
  const first = r.kit.update(sees());
  assert.equal(first.shot, null, 'not to be seen yet: no shot');
  r.kit.update(sees());
  people[0].shown = true;
  const next = r.kit.update(sees());
  assert.ok(next.shot && next.shot.ok, 'staged once he is out');
  assert.equal(next.facing, 'shepherd');
  assert.equal(r.kit.said.filter((s) => s.endsWith(':none')).length, 1, 'the unseen line is said once');
});

done();
