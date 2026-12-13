// The puzzles (docs/V2-BUILD.md order 6.1a): the hour and its shadows at the stone circle, wind on the crags, water
// in the cave behind the fall and the stones in the barrow. Done when a bot solves each: here a bot stands at each
// part and presses the prompt's button (PuzzleRoom.input, as the game calls it), reading only what the world shows
// (where a shadow falls, which way the wind blows at a stone, whether the basin falls, where the stones lie), and
// each pays its prize once. And each is a puzzle: left as it starts, or done at the wrong hour or in the wrong
// wind, it stays shut.
// Run: node tests/puzzles.test.ts

import assert from 'node:assert/strict';
import * as THREE from 'three';
import { WindField } from '../src/core/wind.ts';
import { Sky } from '../src/world/sky.ts';
import { getZone } from '../src/world/layout.ts';
import { PUZZLE, SHADOW_HOUR, solveStones, sunAt } from '../src/game/puzzles.ts';
import { PRIZES, makePuzzles } from '../src/game/data/puzzles.ts';
import { PuzzleRoom } from '../src/play/puzzles.ts';

const zone = getZone();
const DT = 1 / 60;
/** game hours a real second (the sky's: a day in 22 minutes) */
const HOURS_PER_S = 24 / (22 * 60);
let passed = 0;
function test(name: string, fn: () => string | void): void {
  const line = fn();
  passed++;
  console.log(`ok - ${name}${line ? ': ' + line : ''}`);
}

const input: any = { pressed: new Set<string>(), hit(b: string) { return this.pressed.has(b); } };
const player: any = { pos: new THREE.Vector3(), room: '', mounted: false, alive: true, climbing: false };

interface Run {
  room: PuzzleRoom;
  flags: Set<string>;
  items: string[];
  blobs: Map<string, unknown>;
  hour: number;
  wind: WindField;
}
function fresh(flags: string[] = [], blobs = new Map<string, unknown>()): Run {
  const run = { flags: new Set(flags), items: [] as string[], blobs, hour: 12, wind: new WindField() } as Run;
  run.wind.set(1.0, 3, 0.9, 0);
  run.room = new PuzzleRoom(player, makePuzzles((x, z) => zone.heightAt(x, z)), {
    hour: () => run.hour, wind: () => run.wind,
    setFlag: (f) => run.flags.add(f), hasFlag: (f) => run.flags.has(f), give: (it) => run.items.push(it),
    banner: () => {}, getBlob: <T>(k: string) => run.blobs.get(k) as T, setBlob: (k, v) => run.blobs.set(k, JSON.parse(JSON.stringify(v))),
  }, null);
  return run;
}
/** Stand at (x, z) in a room and press the prompt's button: true when it worked a part. */
function press(run: Run, x: number, y: number, z: number, room = ''): boolean {
  player.pos.set(x, y, z);
  player.room = room;
  input.pressed.add('interact');
  const did = run.room.input(input);
  input.pressed.clear();
  return did;
}
function tick(run: Run, secs: number, each?: () => void): void {
  for (let i = 0; i < secs * 60; i++) {
    run.hour = (run.hour + DT * HOURS_PER_S) % 24;
    run.wind.t += DT;
    each?.();
    run.room.update(DT);
  }
}

test('the shadows fall from the sky\'s own sun', () => {
  const v = new THREE.Vector3();
  for (const h of [3, 7, 12, 18.6, 19.3, 21]) {
    Sky.sunAt(h, v);
    const s = sunAt(h);
    assert.ok(Math.abs(s.x - v.x) + Math.abs(s.y - v.y) + Math.abs(s.z - v.z) < 1e-6, `at ${h}`);
  }
});

// ------------------------------------------------------------------ the circle

test('6.1a the circle: a bot turns each Watcher until its hand\'s shadow would fall on its mark at dusk, waits for the low sun, and the circle opens', () => {
  const run = fresh();
  const C = run.room.all.circle;
  // as it starts: at no hour of the day does it open
  for (let h = 0; h < 24; h += 0.01) assert.ok(C.onMound(h) < 3, `left as it is, it opens at ${h.toFixed(2)}`);
  // the bot, at each Watcher, presses until the shadow of its hand points at its mark (it reads the shadow as the
  // low sun throws it; before dusk the shadow is short and falls short of the mark, on the same line)
  let presses = 0;
  C.watchers.forEach((w, i) => {
    for (let k = 0; k < 8 && !C.onMark(i, SHADOW_HOUR); k++) {
      assert.ok(press(run, w.x + 0.8, w.y, w.z), 'the prompt works the Watcher');
      presses++;
    }
    assert.ok(C.onMark(i, SHADOW_HOUR), `Watcher ${i} turned to its mark`);
  });
  // noon: nothing
  run.hour = 12;
  tick(run, 10);
  assert.ok(!C.solved, 'at noon the shadows are short: shut');
  // into the evening
  run.hour = 18.4;
  let openedAt = -1;
  tick(run, 90, () => { if (C.solved && openedAt < 0) openedAt = run.hour; });
  assert.ok(C.solved, 'the circle opens at dusk');
  assert.ok(openedAt >= 19 && openedAt < 21, `in the dusk (${openedAt.toFixed(2)})`);
  assert.ok(run.flags.has(PRIZES.circle.flag) && run.items.filter((i) => i === PRIZES.circle.item).length === 1, 'paid once');
  tick(run, 5);
  assert.equal(run.items.length, 1, 'and not again');
  return `${presses} presses, opened at ${openedAt.toFixed(2)}`;
});

test('6.1a the circle: of the 512 ways to turn the three, only one opens it, at any hour; the turns are kept in the save', () => {
  const run = fresh();
  const C = run.room.all.circle;
  C.watchers.forEach((w, i) => { while (!C.onMark(i, SHADOW_HOUR)) C.act(i); });
  const right = C.save();
  let opens = 0;
  for (let m = 0; m < 512; m++) {
    C.load([m & 7, (m >> 3) & 7, (m >> 6) & 7]);
    let any = false;
    for (let h = 15; h < 21 && !any; h += 0.005) any = C.onMound(h) === 3;
    if (any) {
      opens++;
      assert.deepEqual(C.save(), right, `a wrong way opens it: ${C.save()}`);
    }
  }
  assert.equal(opens, 1);
  C.load(right);
  C.act(1);
  run.room.keep();
  const again = fresh([], run.blobs);
  assert.deepEqual(again.room.all.circle.save(), C.save(), 'turns kept');
});

// ------------------------------------------------------------------ the crags

test('6.1a the crags: a bot turns each holed stone to the wind where it stands, and the three sing in one gust', () => {
  const run = fresh();
  const W = run.room.all.crags;
  // left as they are, through a long windy spell: nothing (they must be turned to the crag's wind)
  tick(run, 60);
  assert.ok(!W.solved, 'left as they are, shut');
  let presses = 0;
  W.stones.forEach((s, i) => {
    // the bot reads the wind at the stone (the grass, the snow) and turns the hole to it
    for (let k = 0; k < 8 && !W.lined(i, run.wind); k++) {
      assert.ok(press(run, s.x + 0.6, s.y, s.z - 0.6), 'the prompt works the stone');
      presses++;
    }
    assert.ok(W.lined(i, run.wind), `stone ${i} turned to the wind`);
  });
  let secs = 0;
  for (; secs < 120 && !W.solved; secs++) tick(run, 1);
  assert.ok(W.solved, 'the three sing together in a gust');
  assert.ok(run.flags.has(PRIZES.crags.flag) && run.items.includes(PRIZES.crags.item), 'the cache is paid');
  return `${presses} presses, sang ${secs} s later`;
});

test('6.1a the crags: one stone off the wind and they never sing together; turned to the open wind, not the crag\'s, neither', () => {
  const run = fresh();
  const W = run.room.all.crags;
  W.stones.forEach((s, i) => { while (!W.lined(i, run.wind)) W.act(i); });
  W.act(2);
  W.act(2);
  tick(run, 120);
  assert.ok(!W.solved, 'one off the wind: shut');
  // each hole turned to the wind as it blows in the open (no reading of the crag): the bent ones are off
  const run2 = fresh();
  const W2 = run2.room.all.crags;
  W2.stones.forEach((s, i) => { while (Math.abs(Math.sin(((s.turn * Math.PI) / 4) - run2.wind.angle)) > 0.3) W2.act(i); });
  tick(run2, 120);
  assert.ok(!W2.solved, 'the open wind is not the crag\'s');
});

// ------------------------------------------------------------------ the Veil

test('6.1a the Veil: a bot works the spout, the channel stone and the plug, watching the basin, until it drains and the cache shows', () => {
  const run = fresh();
  const V = run.room.all.veil;
  tick(run, 20);
  assert.ok(!V.solved && V.level > 0.9, 'as it is the fall keeps it full');
  // the bot tries each way of setting the three, watching the level for a few seconds, and keeps the one that drains
  let tried = 0;
  let found = '';
  for (let m = 0; m < 8 && !found; m++) {
    const want = [m & 1, (m >> 1) & 1, (m >> 2) & 1];
    const parts = V.parts();
    const have = [V.spout, V.channel, V.plug];
    for (let k = 0; k < 3; k++) if (have[k] !== want[k]) assert.ok(press(run, parts[k].x, parts[k].y, parts[k].z), `the prompt works part ${k}`);
    const was = V.level;
    tick(run, 6);
    tried++;
    if (V.level < was - 0.05) found = want.join('');
  }
  assert.equal(found, '111', 'only the fall turned aside, the channel turned out and the plug drawn drain it');
  for (let s = 0; s < 60 && !V.solved; s++) tick(run, 1);
  assert.ok(V.solved && run.items.includes(PRIZES.veil.item), 'drained, and the cache paid');
  return `${tried} settings tried`;
});

// ------------------------------------------------------------------ the barrow

test('6.1a the ossuary: a bot pushes the two stones onto the Forty\'s marks, standing behind each push, and the niche opens', () => {
  const run = fresh();
  const B = run.room.all.barrow;
  const path = solveStones(B);
  assert.ok(path && path.length > 2, 'it has an answer, and not a trivial one');
  for (const step of path!) {
    const [c, r] = B.stones[step.i];
    const stone = B.cellAt(c, r);
    // he stands a flag behind the stone, the way he pushes it
    const ok = press(run, stone.x - step.dc * B.floor.cell * 0.9, B.floor.y, stone.z - step.dr * B.floor.cell * 0.9, 'ossuary');
    assert.ok(ok, 'the prompt works the stone');
  }
  run.room.update(DT);
  assert.ok(B.solved, `the marks are covered (${JSON.stringify(B.stones)})`);
  assert.ok(run.flags.has(PRIZES.barrow.flag) && run.items.includes(PRIZES.barrow.item), 'paid');
  // above ground the ossuary's stones are not worked
  const r2 = fresh();
  const s0 = r2.room.all.barrow.cellAt(...r2.room.all.barrow.stones[0]);
  assert.ok(!press(r2, s0.x - 1.2, s0.y, s0.z, ''), 'not from outside the room');
  return `${path!.length} pushes`;
});

test('6.1a every puzzle pays once: a save that holds its flag finds it done and pays nothing', () => {
  const run = fresh(Object.values(PRIZES).map((p) => p.flag));
  tick(run, 2);
  assert.equal(run.items.length, 0);
  for (const id of ['circle', 'crags', 'veil', 'barrow'] as const) assert.ok(run.room.all[id].solved, id);
  assert.equal(run.room.prompt(), '', 'nothing more to work');
  void PUZZLE;
});

console.log(`# ${passed} passed`);
