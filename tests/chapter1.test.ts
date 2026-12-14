// Chapter 1, The Summer Road (order 4.2; V2-BUILD 10). Marat sits on the south bank with a hurt ewe, lends his old
// mare; the twelve are driven over the ford, through his fold and up the road into the corral, the wolf in the grass
// only watching; Sarybai has watched them come in, gives his welcome and hands up the plain sabre; the wolves at the
// flock are fought from the mare, one and then a pair. Proved here under node:
//   - the steps, their order, the lent mare and the sabre on Sarybai's word, the wolves on their own steps;
//   - the drive played onward (corner-job.ts) on the real solid world by the bot's herding (tools/job/herder.js),
//     in two legs, the fold's gate and then the corral's: it passes with nine or more in, the wolf never at them;
//   - a save past the drive has the flock penned (pen());
//   - the beats (src/play/opening.ts) on a stand-in game: Marat sits, the mare stands at his side and is not to be
//     ridden until lent, the ewe at his knees, the drive begun at its step (from its start for a save woken there);
//   - saves: one made in V1's chapter 1 resumes at Marat; every fixture kept loads and plays on to the end.
// The bot plays the chapter in the page: node tools/bot/run.mjs --stop-at mq_wolves:0.
// Run: node tests/chapter1.test.ts

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Emitter } from '../src/core/events.ts';
import { WindField } from '../src/core/wind.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { DATA } from '../src/game/data/index.ts';
import { SPAWNS } from '../src/game/data/spawns.ts';
import { STEPS_REMADE, createLogic } from '../src/game/logic.ts';
import { CornerJob, JOB, type JobWorld } from '../src/play/corner-job.ts';
import { OPENING_AT, Opening, mareLent, openingBeat, type EweBody, type OpeningHost } from '../src/play/opening.ts';
import { SURFACE_SOLIDS } from '../src/play/safe-ground.ts';
import { CORRAL, FOLD, FORD, newSurface } from '../src/world/layout.ts';
import { createHerder } from '../tools/job/herder.js';
import { buildWorld } from './world-fixture.ts';

const DT = 1 / 60;
let passed = 0;
async function test(name: string, fn: () => string | void | Promise<string | void>): Promise<void> {
  const line = await fn();
  passed++;
  console.log(`ok - ${name}${line ? ': ' + line : ''}`);
}

class MemStorage {
  map = new Map<string, string>();
  getItem(k: string): string | null { return this.map.get(k) ?? null; }
  setItem(k: string, v: string): void { this.map.set(k, v); }
  removeItem(k: string): void { this.map.delete(k); }
}

function logic(storage = new MemStorage()) {
  const bus = new Emitter<GameEvents>();
  const pos = { x: OPENING_AT.marat.x, y: 0, z: OPENING_AT.marat.z };
  let mounted = false;
  const L = createLogic(bus, { phase: () => 'day', playerPos: () => pos, isMounted: () => mounted }, storage, { seed: 5 });
  return { L, bus, pos, mount: (m: boolean) => { mounted = m; bus.emit('player:mount', { mounted: m }); } };
}

const Q = DATA.quests.mq_arrival;
const wolf = DATA.enemies.wolf_yearling;

await test('the steps: Marat, the saddle, the drive, Sarybai with the sabre, then a wolf and a pair from the saddle', () => {
  const kinds = Q.steps.map((s) => s.objectives[0].type);
  assert.deepEqual(kinds, ['talk', 'mount', 'flag', 'talk', 'kill', 'kill']);
  assert.equal(Q.steps[0].objectives[0].type === 'talk' && Q.steps[0].objectives[0].npc, 'shepherd');
  assert.deepEqual(Q.steps[0].setOnDone, ['lent:mare'], 'Marat lends the mare when spoken to');
  assert.ok(Q.steps[0].outro!.some((l) => /old mare/.test(l.text)), 'in his own words');
  assert.equal(Q.steps[2].objectives[0].type === 'flag' && Q.steps[2].objectives[0].flag, 'drive:corral');
  const welcome = Q.steps[3];
  assert.equal(welcome.objectives[0].type === 'talk' && welcome.objectives[0].npc, 'elder');
  assert.ok(welcome.give?.some((g) => g.item === 'sabre_iron'), 'the plain sabre handed up on his word');
  assert.ok(welcome.outro!.some((l) => l.text.startsWith('So. Kenzhe')), "V1's welcome");
  assert.ok(welcome.outro!.some((l) => /kylysh/.test(l.text)), "V1's sabre line");
  assert.ok(!Q.reward.items?.some((g) => g.item === 'sabre_iron'), 'not in the reward too');
  for (const [i, group, n] of [[4, 'ch1_wolf', 1], [5, 'ch1_pair', 2]] as const) {
    const o = Q.steps[i].objectives[0];
    assert.ok(o.type === 'kill' && o.group === group && o.count === n && o.mounted, `step ${i} from the saddle`);
    const sp = SPAWNS.find((s) => s.id === group)!;
    assert.equal(sp.whenStep, `mq_arrival:${i}`);
    assert.equal(sp.count, n);
  }
});

await test('played in order: the lent mare, the sabre, and kills from the saddle only count', () => {
  const { L, bus, mount } = logic();
  assert.equal(L.progress('mq_arrival')!.step, 0);
  assert.ok(!mareLent(L), 'not lent before he says so');
  bus.emit('npc:talk', { npc: 'shepherd' });
  assert.equal(L.progress('mq_arrival')!.step, 1);
  assert.ok(mareLent(L), 'lent on his word');
  mount(true);
  assert.equal(L.progress('mq_arrival')!.step, 2);
  L.setFlag('drive:corral');
  assert.equal(L.progress('mq_arrival')!.step, 3);
  assert.equal(L.equipped('melee'), undefined, 'empty-handed until Sarybai');
  bus.emit('npc:talk', { npc: 'elder' });
  assert.equal(L.equipped('melee')?.id, 'sabre_iron', 'the plain sabre, handed up');
  assert.equal(L.progress('mq_arrival')!.step, 4);
  bus.emit('enemy:killed', { def: wolf, group: 'ch1_wolf', x: 0, y: 0, z: 0, mounted: false, weaponClass: 'sabre' });
  assert.equal(L.progress('mq_arrival')!.step, 4, 'one killed on foot does not count');
  bus.emit('enemy:killed', { def: wolf, group: 'ch1_wolf', x: 0, y: 0, z: 0, mounted: true, weaponClass: 'sabre' });
  for (let i = 0; i < 2; i++) bus.emit('enemy:killed', { def: wolf, group: 'ch1_pair', x: 0, y: 0, z: 0, mounted: true, weaponClass: 'sabre' });
  assert.equal(L.questState('mq_arrival'), 'done');
  assert.equal(L.questState('mq_wolves'), 'active');
  assert.ok(mareLent(L), 'the mare is his still into chapter 2');
  return `level ${L.level}`;
});

// ------------------------------------------------------------------ the drive on the real world

const W = await buildWorld('high');
const S = newSurface();
const wind = new WindField();
wind.set(Math.PI / 2, 2.5, 0.8, 0);
const world: JobWorld = {
  physics: W.physics,
  ground: W.ground,
  water: (x, z) => W.zone.waterDepthAt(x, z),
  tall: (x, z) => W.zone.surfaceAt(x, z, S).tall,
  scent: (fx, fz, tx, tz) => wind.scentFactor(fx, fz, tx, tz),
  light: () => 1,
};
const base = {
  water: W.water,
  deck: (x: number, z: number) => W.props.deckAt(x, z) !== undefined,
  solid: (x: number, z: number, r: number) => W.physics.overlapsCapsule(x, W.ground(x, z) + 0.2, z, r, 1.6, SURFACE_SOLIDS),
};

/** The bot's two legs (tools/bot/bot.js roadDrive): to the fold's gate, then on up to the corral's. */
function road(seed: number, secs: number) {
  const job = new CornerJob(world, seed, undefined, { onward: true });
  job.begin();
  const keep = 5.2 + (seed % 4) * 0.3;
  const A = createHerder({ ...base, gate: FOLD.gate, ford: FORD }, { keep });
  const B = createHerder({ ...base, gate: CORRAL.gate, ford: null, box: { x0: -45, z0: 78, nx: 95, nz: 50 } }, { keep });
  const r = { x: JOB.start.x, z: JOB.start.z, yaw: JOB.start.yaw as number, speed: 0 };
  const F0 = job.fold, G = job.drive.gate;
  let leg = 'A', lastN = 0, lastT = 0, nearest = Infinity;
  for (let k = 0; k < secs * 60; k++) {
    const t = k * DT;
    const nf = job.sheep.filter((a) => !a.out && (F0.through.has(a.id) || G.through.has(a.id))).length;
    if (nf !== lastN) {
      lastN = nf;
      lastT = t;
    }
    if (leg === 'A' && (job.sheep.every((a) => a.out || F0.through.has(a.id) || G.through.has(a.id)) || (nf >= 10 && t - lastT > 40))) leg = 'B';
    const sheep = job.sheep.map((a) => leg === 'A'
      ? { id: a.id, x: a.x, z: a.z, through: F0.through.has(a.id) || G.through.has(a.id), out: a.out, panic: a.panic }
      : { id: a.id, x: a.x, z: a.z, through: G.through.has(a.id), out: a.out || !(F0.through.has(a.id) || G.through.has(a.id) || a.z < FOLD.gate.z - 2), panic: a.panic });
    const cmd = (leg === 'A' ? A : B).tick({ dt: DT, rider: r, sheep });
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
    job.step(DT, { x: r.x, z: r.z, vx, vz, mounted: true, crouching: false });
    if (job.wolf.active) for (const a of job.sheep) nearest = Math.min(nearest, Math.hypot(a.x - job.wolf.x, a.z - job.wolf.z));
    if (job.result().state !== 'run') break;
  }
  return { job, res: job.result(), nearest };
}

await test('the drive onward: over the ford, through the fold, up the road and nine or more into the corral', () => {
  const { job, res, nearest } = road(2, 600);
  assert.equal(res.state, 'passed', `${res.why}: ${res.through} through, ${res.lost} lost`);
  assert.ok(res.through >= 9, `${res.through} in the corral`);
  assert.ok(job.sheep.filter((a) => job.fold.through.has(a.id)).length >= 9, 'through Marat\'s fold first');
  assert.ok(nearest > 3, `the wolf only watches (nearest ewe ${nearest.toFixed(1)} m)`);
  return `${res.through} in, ${res.lost} lost, ${res.secs.toFixed(0)} s, the wolf ${nearest.toFixed(0)} m from the nearest`;
});

await test('a save past the drive: the flock is penned in the corral, the drive passed and paid once', () => {
  const job = new CornerJob(world, 3, undefined, { onward: true });
  job.pen();
  const res = job.result();
  assert.equal(res.state, 'passed');
  assert.equal(res.paid, 1);
  assert.equal(job.wolfState, 'gone');
  for (const a of job.sheep) assert.ok(Math.hypot(a.x - CORRAL.x, a.z - CORRAL.z) < 6, `ewe ${a.id} in the ring`);
  for (let k = 0; k < 60 * 20; k++) job.step(DT, { x: 40, z: 90, vx: 0, vz: 0, mounted: false, crouching: false });
  for (const a of job.sheep) assert.ok(Math.hypot(a.x - CORRAL.x, a.z - CORRAL.z) < 9, `ewe ${a.id} stays in (${a.x.toFixed(1)}, ${a.z.toFixed(1)})`);
  const corner = new CornerJob(world, 3);
  corner.pen();
  assert.equal(corner.result().state, 'idle', 'the corner\'s own job is never penned');
});

// ------------------------------------------------------------------ the beats on a stand-in game

function stage(L: ReturnType<typeof logic>['L']) {
  const roadState = { staged: false, state: 'idle' as 'idle' | 'run' | 'passed' | 'failed', placed: 0, penned: false, ended: 0 };
  const ewes: EweBody[] = [];
  const banners: string[] = [];
  const player = { pos: { x: 3, z: 224 }, mounted: false, alive: true, dismount() { this.mounted = false; } };
  const steed = { x: 0, z: 0, y: 0, yaw: 0, speed: 0, visible: false, wild: true };
  const story = new Map();
  const host: OpeningHost = {
    logic: L,
    player,
    steed,
    ground: () => 1,
    hud: { banner: (_k, t) => banners.push(t) },
    story,
    post: () => ({ x: 46, z: 82, yaw: Math.PI }),
    stageRoad: async (o) => {
      roadState.staged = true;
      roadState.penned = o.penned;
      if (o.penned) roadState.state = 'passed';
    },
    road: () => roadState.staged ? { state: roadState.state, begin: () => (roadState.state = 'run'), place: () => roadState.placed++ } : null,
    endRoad: () => {
      roadState.staged = false;
      roadState.ended++;
    },
    ewe: async (at) => {
      const e = { ...at, lie: 0, graze: 1, alert: 0, visible: true };
      ewes.push(e);
      return e;
    },
    dropEwe: (e) => (e.visible = false),
    doorJob: () => false,
  };
  return { op: new Opening(host), roadState, ewes, banners, player, steed, story };
}
const tick = async (op: Opening, n = 3) => {
  for (let i = 0; i < n; i++) {
    op.update(DT);
    await Promise.resolve();
  }
};

await test('the beats: Marat sits with the ewe and the mare saddled beside him; lent, mounted, the drive begun', async () => {
  const R = logic();
  const T = stage(R.L);
  await tick(T.op);
  assert.equal(T.op.beat, 'marat');
  const m = T.story.get('shepherd');
  assert.ok(m && m.habit === 'sit' && m.x === OPENING_AT.marat.x, 'Marat sits on the south bank');
  assert.ok(T.op.holdsMare, 'the mare stands saddled, not yet his to ride');
  assert.equal(T.steed.x, OPENING_AT.mare.x);
  assert.equal(T.steed.wild, false);
  assert.equal(T.ewes.length, 1, 'the hurt ewe');
  assert.equal(T.ewes[0].lie, 1, 'lying across his knees');
  assert.ok(Math.hypot(T.ewes[0].x - OPENING_AT.marat.x, T.ewes[0].z - OPENING_AT.marat.z) < 1);
  assert.ok(T.roadState.staged && !T.roadState.penned, 'the flock grazing on the bank');
  R.bus.emit('npc:talk', { npc: 'shepherd' });
  await tick(T.op);
  assert.equal(T.op.beat, 'mount');
  assert.ok(!T.op.holdsMare, 'lent');
  assert.ok(T.op.said.includes('lend'));
  R.mount(true);
  await tick(T.op);
  assert.equal(T.op.beat, 'drive');
  assert.equal(T.roadState.state, 'run', 'the drive begun');
  assert.equal(T.roadState.placed, 0, 'played on from where he is');
  assert.equal(T.story.get('elder')?.x, OPENING_AT.elder.x, 'Sarybai walks to the corral to watch');
  R.L.setFlag('drive:corral');
  await tick(T.op);
  assert.equal(T.op.beat, 'welcome');
  assert.ok(!T.ewes[0].visible, 'the ewe let go once the drive is done');
});

await test('a save woken at the drive begins it from its start; one past it has the flock penned', async () => {
  const R = logic();
  R.bus.emit('npc:talk', { npc: 'shepherd' });
  R.mount(true);
  const T = stage(R.L);
  await tick(T.op);
  assert.equal(T.op.beat, 'drive');
  await tick(T.op);
  assert.equal(T.roadState.state, 'run');
  assert.equal(T.roadState.placed, 1, 'the rider put behind the flock');
  const R2 = logic();
  R2.bus.emit('npc:talk', { npc: 'shepherd' });
  R2.mount(true);
  R2.L.setFlag('drive:corral');
  const T2 = stage(R2.L);
  await tick(T2.op);
  assert.equal(T2.op.beat, 'welcome');
  assert.ok(T2.roadState.penned, 'penned');
});

// ------------------------------------------------------------------ saves

function fixture(id: string) {
  const fx = JSON.parse(readFileSync(new URL(`../tools/fixtures/saves/${id}.json`, import.meta.url).pathname, 'utf8')) as { keys: Record<string, string>; step: number };
  const s = new MemStorage();
  for (const [k, v] of Object.entries(fx.keys)) s.setItem(k, v);
  return { s, fx };
}

await test("saves made in V1's chapter 1 resume at Marat on the south bank", () => {
  const got: string[] = [];
  for (const id of ['start-mq_arrival', 'mid-reach', 'mid-talk']) {
    const { s, fx } = fixture(id);
    const { L } = logic(s);
    assert.ok(L.load(), id);
    assert.equal(L.progress('mq_arrival')!.step, STEPS_REMADE.mq_arrival.to[fx.step], id);
    assert.equal(L.progress('mq_arrival')!.step, 0, id);
    assert.equal(openingBeat(L), 'marat');
    assert.ok(L.hasFlag(STEPS_REMADE.mq_arrival.flag), 'carried once');
    got.push(`${id} ${fx.step}>0`);
  }
  return got.join(', ');
});

await test('a save made since keeps its step', () => {
  const s = new MemStorage();
  const R = logic(s);
  R.bus.emit('npc:talk', { npc: 'shepherd' });
  R.mount(true);
  R.L.setFlag('drive:corral');
  R.L.save();
  const { L } = logic(s);
  assert.ok(L.load());
  assert.equal(L.progress('mq_arrival')!.step, 3);
  assert.ok(mareLent(L));
});

await test('every fixture kept loads and plays on to the end', () => {
  const dir = new URL('../tools/fixtures/saves/', import.meta.url).pathname;
  let n = 0;
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    const fx = JSON.parse(readFileSync(dir + f, 'utf8')) as { id: string; keys: Record<string, string> };
    const s = new MemStorage();
    for (const [k, v] of Object.entries(fx.keys)) s.setItem(k, v);
    const { L } = logic(s);
    assert.ok(L.load(), `${fx.id} loads`);
    for (let i = 0; i < 1500 && L.questState('mq_khan') !== 'done'; i++) L.debugStep();
    assert.equal(L.questState('mq_khan'), 'done', `${fx.id} plays to the end`);
    n++;
  }
  return `${n} fixtures`;
});

console.log(`\n${passed} passed`);
