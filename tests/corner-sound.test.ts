// The sound of the corner (docs/V2-BUILD.md order 2.11), under node on the real solid world:
//  - each gait on each ground the corner has: the steed (the game's own, its body read from public/horse/) is
//    ridden at each gait over the corner's grass, gravel, road, the ford and the bridge's boards, wired as game.ts
//    wires him (Steed.onFootfall -> Hoofbeats); every foot that comes down is heard on the same step, at that foot,
//    on the ground under it, and nothing else is heard; every one of the twenty pairs is heard;
//  - the dombra takes its beat from those footfalls: a beat a footfall pair, walk 4 a stride, trot 2, canter 3,
//    gallop 4; sparse at a walk and fuller with each gait; the state's own dombra is held while he plays it;
//  - each warning of the job (the mare, the wolf, the ewe that breaks) is sounded by one call that puts its twin
//    up in the same step, and the mare's ears go to the wolf before her warning's mark.
// The browser's own proof, in the running game with the marks read off the screen, is tools/sound/sound.mjs.
// Run: node tests/corner-sound.test.ts

import assert from 'node:assert/strict';
import { GAIT_TABLE, footfall, type FootEvent } from '../src/actors/gait.ts';
import { Steed } from '../src/actors/steed.ts';
import type { AudioEngine, PlayOpts, SfxId } from '../src/audio/audio.ts';
import { MusicDirector } from '../src/audio/music.ts';
import { QUALITIES } from '../src/core/engine.ts';
import { BEATS, CORNER_SOUND, CornerSound, GAIT_HOOF, HOOF_SOUND, Hoofbeats, groundOf, type Ground, type JobView } from '../src/play/corner-sound.ts';
import type { TwinKind } from '../src/ui/twins.ts';
import { newSurface } from '../src/world/layout.ts';
import { horseFromDisk } from './horse-fixture.ts';
import { buildWorld } from './world-fixture.ts';

const DT = 1 / 60;
let passed = 0;
function test(name: string, fn: () => string | void): void {
  const line = fn();
  passed++;
  console.log(`ok - ${name}${line ? ': ' + line : ''}`);
}

const W = await buildWorld('high');
const S = newSurface();
const groundAt = (x: number, z: number): Ground => {
  const s = W.zone.surfaceAt(x, z, S);
  return groundOf({ deck: W.props.deckAt(x, z) !== undefined, wade: W.water(x, z), gravel: s.gravel, rock: s.rock, road: s.road });
};

/** An engine that writes down what it is asked to play, and on which step. */
interface Played { frame: number; id: SfxId; o: PlayOpts }
function recorder(): { audio: AudioEngine; played: Played[]; beats: Array<{ frame: number; gait: number; beat: number; ride: number }>; frame: { n: number; ride: number } } {
  const frame = { n: 0, ride: 0 };
  const played: Played[] = [];
  const beats: Array<{ frame: number; gait: number; beat: number; ride: number }> = [];
  const audio: AudioEngine = {
    ready: true, unlock() {}, setListener() {}, loop() {}, setMusic() {}, setStride() {}, stinger() {}, setVolumes() {}, setMuted() {}, setEnclosure() {}, update() {},
    play(id, o) { played.push({ frame: frame.n, id, o: { ...o } }); },
    hoofbeat(gait, beat) { beats.push({ frame: frame.n, gait, beat, ride: frame.ride }); },
  };
  return { audio, played, beats, frame };
}

// ---------------------------------------------------------------- hooves

const engine = { quality: QUALITIES.high, castShadow() {}, scene: { add() {}, remove() {} } } as any;
horseFromDisk();
const steed = new Steed(engine, (x, z) => W.ground(x, z));
const rec = recorder();
const hooves = new Hoofbeats(rec.audio, groundAt);
const downs: Array<{ frame: number; e: FootEvent }> = [];
// as game.ts wires him; the test writes each footfall down first
steed.onFootfall = (e) => {
  if (e.down) downs.push({ frame: rec.frame.n, e: { ...e } });
  hooves.footfall(e, steed.stride.lead, steed.stride.dir);
};
hooves.ridden = true;

/** The corner's five grounds, each a straight line over it (found on the map of the corner: tools-free, by scan). */
const LINES: Record<'grass' | 'gravel' | 'road' | 'water' | 'wood', { from: [number, number]; to: [number, number] }> = {
  grass: { from: [-44, 222], to: [-8, 222] },
  gravel: { from: [-50, 189], to: [-12, 189] },
  road: { from: [1.5, 240], to: [1.5, 216] },
  // the ford: north over it, water and its gravel bar by turns
  water: { from: [-18, 188], to: [-18, 162] },
  // the bridge's boards
  wood: { from: [1, 199], to: [1, 165] },
};

const GAIT_NAMES = ['stand', 'walk', 'trot', 'canter', 'gallop'];
const heardBy = new Map<string, number>();
let rides = 0;
for (const [name, L] of Object.entries(LINES)) {
  for (let g = 1; g <= 4; g++) {
    const speed = GAIT_TABLE[g - 1].speed;
    const [x0, z0] = L.from;
    const [x1, z1] = L.to;
    const len = Math.hypot(x1 - x0, z1 - z0);
    const yaw = Math.atan2(x1 - x0, z1 - z0);
    // in his gait a stride before the line begins, so the first foot on it is in his gait
    const lead = GAIT_TABLE[g - 1].stride * 1.2;
    Object.assign(steed, { x: x0 - Math.sin(yaw) * lead, z: z0 - Math.cos(yaw) * lead, yaw, speed, yawRate: 0, air: 0, vy: 0, rearT: 0 });
    steed.y = W.ground(steed.x, steed.z);
    steed.stride.warp();
    const before = downs.length;
    for (let d = -lead; d < len; d += speed * DT) {
      rec.frame.n++;
      hooves.tick(DT);
      steed.x += Math.sin(yaw) * speed * DT;
      steed.z += Math.cos(yaw) * speed * DT;
      steed.y = W.ground(steed.x, steed.z);
      steed.update(DT);
    }
    for (const d of downs.slice(before)) {
      if (d.e.gait !== g) continue;
      const k = `${GAIT_NAMES[g]} on ${groundAt(d.e.x, d.e.z)}`;
      heardBy.set(k, (heardBy.get(k) ?? 0) + 1);
    }
    rides++;
    rec.frame.ride = rides;
    void name;
  }
}

test('each hoof is heard on the step its foot comes down, at that foot, on the ground under it', () => {
  const hoofIds = new Set(Object.values(HOOF_SOUND));
  const plays = rec.played.filter((p) => hoofIds.has(p.id));
  assert.ok(downs.length > 200, `only ${downs.length} footfalls`);
  let worst = 0;
  let far = 0;
  const used = new Set<Played>();
  for (const d of downs) {
    // the play for this foot: on its step (or the next), at its place
    const p = plays.find((q) => !used.has(q) && Math.abs(q.frame - d.frame) <= 1 && Math.hypot((q.o.x ?? 0) - d.e.x, (q.o.z ?? 0) - d.e.z) < 1e-6);
    assert.ok(p, `no hoof sound within one frame of the ${['LF', 'RF', 'LH', 'RH'][d.e.foot]} footfall at frame ${d.frame} (${d.e.x.toFixed(2)}, ${d.e.z.toFixed(2)})`);
    used.add(p);
    worst = Math.max(worst, Math.abs(p.frame - d.frame));
    far = Math.max(far, Math.abs((p.o.y ?? 0) - d.e.y));
    const want = HOOF_SOUND[groundAt(d.e.x, d.e.z)];
    assert.equal(p.id, want, `the footfall at (${d.e.x.toFixed(1)}, ${d.e.z.toFixed(1)}) is on ${groundAt(d.e.x, d.e.z)}, heard as ${p.id}`);
  }
  assert.equal(plays.length, downs.length, `${plays.length} hoof sounds for ${downs.length} footfalls`);
  assert.equal(worst, 0);
  const again = downs.filter((d) => !onBeat(d.e)).length;
  return `${downs.length} footfalls in ${rides} rides (${again} set down again off the beat), ${plays.length} hoof sounds, each on its own footfall's frame (0 frames apart at worst), at its foot, on its ground`;
});

test('every gait is heard on every ground the corner has', () => {
  const grounds: Ground[] = ['grass', 'gravel', 'road', 'water', 'wood'];
  const missing: string[] = [];
  const counts: string[] = [];
  for (let g = 1; g <= 4; g++) {
    for (const gr of grounds) {
      const k = `${GAIT_NAMES[g]} on ${gr}`;
      const n = heardBy.get(k) ?? 0;
      if (n < 3) missing.push(`${k} (${n})`);
      counts.push(`${n}`);
    }
  }
  assert.deepEqual(missing, [], 'pairs heard fewer than three times');
  return `20 of 20 pairs, each heard 3 times or more (walk, trot, canter, gallop on grass, gravel, road, water, wood: ${counts.join(' ')})`;
});

/** A foot down on its beat (7.1's table), not set down again off it where the ground fell away under it. */
function onBeat(e: FootEvent): boolean {
  const due = footfall(e.gait, 1, 1, e.foot);
  return Math.abs(e.phase - due - Math.round(e.phase - due)) < 0.05;
}

test('the gait shapes the hoof: a walk sets it down, a gallop strikes', () => {
  const byGait = [0, 0, 0, 0, 0].map(() => [] as number[]);
  const hoofIds = new Set(Object.values(HOOF_SOUND));
  for (const d of downs) {
    const p = rec.played.find((q) => hoofIds.has(q.id) && q.frame === d.frame && q.o.x === d.e.x && q.o.z === d.e.z);
    if (p && d.e.foot < 2 && onBeat(d.e)) byGait[d.e.gait].push(p.o.vol ?? 1);
  }
  const mean = byGait.map((v) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0));
  for (let g = 2; g <= 4; g++) assert.ok(mean[g] > mean[g - 1], `${GAIT_NAMES[g]} no heavier than ${GAIT_NAMES[g - 1]}`);
  assert.ok(Math.abs(mean[1] - GAIT_HOOF[1].vol) < 1e-9);
  return `a fore hoof's level walk ${mean[1].toFixed(2)}, trot ${mean[2].toFixed(2)}, canter ${mean[3].toFixed(2)}, gallop ${mean[4].toFixed(2)}`;
});

test('the score takes a beat a footfall: walk 4 a stride, trot 2, canter 3, gallop 4, in order', () => {
  const seen: string[] = [];
  for (let g = 1; g <= 4; g++) {
    let strides = 0;
    for (let ride = 1; ride <= rides; ride++) {
      const bs = rec.beats.filter((b) => b.gait === g && b.ride === ride).map((b) => b.beat);
      if (!bs.length) continue;
      // from the stride's first foot on, the beats run 0, 1, .. n-1 and round again
      const run = bs.slice(bs.indexOf(0));
      const want = Array.from({ length: run.length }, (_, i) => i % BEATS[g]);
      assert.deepEqual(run, want, `${GAIT_NAMES[g]}'s beats ${run.join(',')}`);
      strides += Math.floor(run.length / BEATS[g]);
    }
    assert.ok(strides >= 10, `${GAIT_NAMES[g]}: ${strides} strides`);
    // each beat on the frame of a footfall
    for (const b of rec.beats.filter((q) => q.gait === g)) assert.ok(downs.some((d) => d.frame === b.frame), 'a beat on no footfall\'s frame');
    seen.push(`${GAIT_NAMES[g]} ${BEATS[g]}`);
  }
  return seen.join(', ') + ' beats a stride, each on a footfall\'s frame';
});

// ---------------------------------------------------------------- the dombra

/** A context that keeps time and makes nodes that take anything. */
function fakeCtx(): { ctx: BaseAudioContext; t: { now: number } } {
  const t = { now: 0 };
  const node = (): any => new Proxy(function () {}, {
    get: (_o, k) => (k === 'value' ? 0 : k === 'then' ? undefined : k === 'duration' ? 1.8 : node()),
    set: () => true,
    apply: () => node(),
  });
  const ctx = new Proxy({}, {
    get: (_o, k) => (k === 'currentTime' ? t.now : k === 'sampleRate' ? 48000 : () => node()),
  }) as unknown as BaseAudioContext;
  return { ctx, t };
}

test('the dombra is played by riding: sparse at a walk, fuller with each gait, the state\'s own held meanwhile', () => {
  const { ctx, t } = fakeCtx();
  const notes: Array<{ key: string; at: number }> = [];
  const buf = { duration: 1.8 } as AudioBuffer;
  const host = { ctx, get: (key: string) => { notes.push({ key, at: t.now }); return buf; }, want() {} };
  const dir = new MusicDirector(host, (ctx as any).createGain(), (ctx as any).createGain(), (ctx as any).createGain());
  dir.setState('explore_day', 0.3);
  const rate: number[] = [];
  for (let g = 1; g <= 4; g++) {
    const before = dir.rideLog.length;
    const T = GAIT_TABLE[g - 1];
    const n0 = dir.rideStride;
    const t0 = t.now;
    for (let s = 0; s < 8; s++) {
      for (let b = 0; b < BEATS[g]; b++) {
        t.now += 1 / T.rate / BEATS[g];
        dir.hoofbeat(g, b);
        dir.update(1 / T.rate / BEATS[g]);
      }
    }
    // the log keeps the last 64: count this gait's own
    const mine = dir.rideLog.filter((r) => r[0] > t0 && r[2] === g).length;
    void before;
    void n0;
    rate.push(mine / (t.now - t0));
  }
  for (let g = 1; g < 4; g++) assert.ok(rate[g] > rate[g - 1], `${GAIT_NAMES[g + 1]} no fuller than ${GAIT_NAMES[g]}: ${rate.map((r) => r.toFixed(1)).join(', ')}`);
  // while he plays, the state's own dombra is held; once he has stopped, it comes back
  assert.ok(dir.ridden('explore_day'));
  t.now += 2;
  dir.update(2);
  assert.ok(!dir.ridden('explore_day'));
  // the gallop's tune is not his to play: there he is its beat (Section.lock), not a second dombra
  dir.setState('gallop', 0.8);
  const n = dir.rideLog.length;
  t.now += 0.1;
  dir.hoofbeat(4, 0);
  assert.equal(dir.rideLog.length, n);
  void notes;
  return `dombra notes a second from his footfalls: walk ${rate[0].toFixed(1)}, trot ${rate[1].toFixed(1)}, canter ${rate[2].toFixed(1)}, gallop ${rate[3].toFixed(1)}`;
});

// ---------------------------------------------------------------- warnings

test('each warning is sounded and its twin put up in the same step; the mare\'s ears come before her mark', () => {
  const r = recorder();
  const shown: Array<{ frame: number; kind: TwinKind }> = [];
  const twins = { show: (kind: TwinKind) => shown.push({ frame: r.frame.n, kind }), follow() {} };
  const sheep = Array.from({ length: 12 }, (_, i) => ({ id: i, x: -18 + (i % 4), z: 200 + Math.floor(i / 4), speed: 0, alert: 0, panic: 0, out: false }));
  const broke: Array<{ id: number }> = [];
  let attends = false;
  const job: JobView = { sheep, wolf: { x: -30, z: 205, active: true }, wolfState: 'lie', broke, mareAttends: () => attends };
  const cs = new CornerSound(r.audio, twins, { ground: () => 0, wade: () => 0, mare: { x: 0, z: 0 }, mareHead: () => ({ x: 0, y: 1.7, z: 1 }) }, job);
  let earsAt = -1;
  for (let f = 1; f <= 600; f++) {
    r.frame.n = f;
    if (f === 60) {
      attends = true;
      earsAt = f;
    }
    if (f === 200) job.wolfState = 'show';
    if (f === 230) {
      sheep[0].panic = 3;
      broke.push({ id: 0 });
    }
    if (f === 300) job.wolfState = 'run';
    cs.update(DT);
  }
  const warns = r.played.filter((p) => p.o.warn);
  assert.deepEqual(warns.map((w) => w.o.warn), ['mare', 'wolf', 'ewe']);
  for (const w of warns) {
    const m = shown.find((s) => s.kind === w.o.warn);
    assert.ok(m, `no twin for ${w.o.warn}`);
    assert.equal(m.frame, w.frame, `${w.o.warn}: sounded at ${w.frame}, its twin up at ${m.frame}`);
  }
  const mare = warns.find((w) => w.o.warn === 'mare')!;
  assert.ok(mare.frame > earsAt, 'the mare\'s mark came before her ears');
  const lag = (mare.frame - earsAt) / 60;
  assert.ok(Math.abs(lag - CORNER_SOUND.mareAfter) < 2 / 60, `her blow ${lag.toFixed(2)} s after her ears`);
  return warns.map((w) => `${w.o.warn} (${w.id}) sounded and shown at frame ${w.frame}`).join('; ') + `; her ears went at frame ${earsAt}`;
});

console.log(`# ${passed} passed`);
