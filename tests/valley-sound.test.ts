// The sound of the valley (docs/V2-BUILD.md order 5.13b): the air of each place by the hour.
//  - the marsh, the meadow, the ridge and the camp, each at the four parts of the day, at a real place of each: none
//    is silent, and each place sounds unlike the others at the same hour;
//  - the marsh's frogs wake at dusk, the meadow's grasshoppers sing in the sun and not at night, the ridge has its wind;
//  - every bed is a loop the engine makes, and the two this order made render clean (no sample over -1 dBFS, no step
//    at the seam larger than the largest inside the loop);
//  - each of the five calls' signs is heard at three hundred metres by the engine's own falloff, no fainter than a
//    wolf's howl there, as it goes up and again while it is up, where the call is now, and not after;
//  - every moment Riding tells of a race or a match (read from riding-types.ts) is heard, and game.ts hands each on;
//  - each gesture's answer is voiced where the rider is, and the three new voices render clean;
//  - the score: the first act's until its four chapters are done, then the valley's; four minutes of each by day and
//    at the gallop ask only for notes the state has rendered, the ridden horse's feet pick out the act's own tune,
//    and the two acts play different days, the valley's led more by the flute.
// Run: node tests/valley-sound.test.ts

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LOOP_IDS, SFX_IDS, STINGER_IDS, VOICE_IDS, falloff, type LoopId, type PlayOpts, type SfxId, type StingerId } from '../src/audio/audio.ts';
import { MusicDirector, THEMES, scaleDegree, stateKeys, stateScale, type ScoreTheme } from '../src/audio/music.ts';
import { renderKey, sfxDef } from '../src/audio/synth/render.ts';
import type { TimePhase } from '../src/game/contract.ts';
import { MAIN_QUESTS } from '../src/game/data/quests-main.ts';
import { HAPPENING_QUESTS } from '../src/game/data/quests-side.ts';
import { GESTURES } from '../src/game/data/riders.ts';
import type { QuestStatus } from '../src/game/logic.ts';
import { CALL, Calls, SIGN_RANGE, type CallSign, type CallState, type SignKind } from '../src/play/calls.ts';
import type { AbortReason, FinishResult, KokparCue } from '../src/play/riding-types.ts';
import {
  FIRST_ACT, GESTURE_VOICE, RideSound, SIGN_BEDS, SIGN_SOUND, SignSound, VALLEY_BEDS, scoreTheme, valleyAir, voiceAnswer,
  type ValleyAir,
} from '../src/play/valley-sound.ts';
import { POIS } from '../src/world/layout.ts';

let passed = 0;
function test(name: string, fn: () => string | void): void {
  const line = fn();
  passed++;
  console.log(`ok - ${name}${line ? ': ' + line : ''}`);
}

const at = (id: string) => POIS.find((p) => p.id === id)!;
// a real place of each kind, with its ground's height (the zone cameras' grounds, docs/look/cameras/zone.json)
const PLACES: Record<string, { x: number; z: number; h: number }> = {
  marsh: { x: at('reed_marsh').x, z: at('reed_marsh').z, h: 2 },
  meadow: { x: at('wolf_meadows').x, z: at('wolf_meadows').z, h: 4.4 },
  ridge: { x: at('leopard_crags').x, z: at('leopard_crags').z, h: 71 },
  camp: { x: at('camp').x, z: at('camp').z, h: 0.4 },
};
const PHASES: TimePhase[] = ['dawn', 'day', 'dusk', 'night'];
const air = (place: string, ph: TimePhase): ValleyAir => {
  const p = PLACES[place];
  return valleyAir(ph, p.x, p.z, p.h);
};
const total = (a: ValleyAir): number => VALLEY_BEDS.reduce((s, k) => s + a[k], 0);

test('each bed is a loop the engine makes', () => {
  for (const b of VALLEY_BEDS) assert.ok(LOOP_IDS.includes(b), `${b}: no such loop`);
});

test('each place at each hour has its air, and no two places sound alike', () => {
  const lines: string[] = [];
  for (const ph of PHASES) {
    const seen = new Set<string>();
    for (const place of Object.keys(PLACES)) {
      const a = air(place, ph);
      assert.ok(total(a) > 0.3, `${place} at ${ph} is near silent: ${JSON.stringify(a)}`);
      for (const k of VALLEY_BEDS) assert.ok(a[k] >= 0 && a[k] <= 1.2, `${place} at ${ph}: ${k} ${a[k]}`);
      // which beds lead there
      const lead = VALLEY_BEDS.filter((k) => a[k] >= 0.3).sort().join('+');
      assert.ok(!seen.has(lead), `${place} at ${ph} sounds like another place: ${lead}`);
      seen.add(lead);
      if (ph === 'day') lines.push(`${place} ${lead}`);
    }
  }
  return 'by day: ' + lines.join(', ');
});

test('the marsh wakes at dusk, the meadow sings in the sun, the ridge has its wind', () => {
  assert.ok(air('marsh', 'night').marsh > air('marsh', 'day').marsh * 3);
  assert.ok(air('meadow', 'day').meadow_insects > 0.4 && air('meadow', 'night').meadow_insects === 0);
  assert.ok(air('meadow', 'night').crickets_night > 0.3 && air('meadow', 'day').crickets_night === 0);
  for (const ph of PHASES) assert.ok(air('ridge', ph).wind_high > 0.4 && air('meadow', ph).wind_high === 0);
  // the camp is heard only at the camp, the marsh only at the marsh
  for (const ph of PHASES) {
    assert.equal(air('meadow', ph).camp_life, 0);
    assert.equal(air('meadow', ph).marsh, 0);
  }
});

const SR = 24000;
test('the marsh and the meadow\'s insects render clean', () => {
  const lines: string[] = [];
  for (const id of ['marsh', 'meadow_insects']) {
    const x = renderKey('l:' + id, SR).ch[0];
    let peak = 0;
    let sum = 0;
    let big = 0;
    for (let i = 0; i < x.length; i++) {
      assert.ok(Number.isFinite(x[i]));
      peak = Math.max(peak, Math.abs(x[i]));
      sum += x[i] * x[i];
      if (i) big = Math.max(big, Math.abs(x[i] - x[i - 1]));
    }
    const db = 20 * Math.log10(peak);
    assert.ok(Math.sqrt(sum / x.length) > 0.003, `${id}: silent`);
    assert.ok(db <= -1, `${id}: peak ${db.toFixed(1)} dBFS`);
    assert.ok(Math.abs(x[0] - x[x.length - 1]) <= big, `${id}: a step at the seam`);
    lines.push(`${id} ${(x.length / SR).toFixed(1)} s, peak ${db.toFixed(1)} dBFS`);
  }
  return lines.join('; ');
});

// ---------------------------------------------------------------- the calls' signs

const SFXS = new Set<string>(SFX_IDS);
const carries = (id: SfxId, vol: number, d: number): number => {
  const def = sfxDef(id)!;
  return 20 * Math.log10(Math.max(1e-9, falloff(def, d) * vol * 10 ** (def.db / 20)));
};
/** the least a sign may be heard at SIGN_RANGE: as loud as the far sound the valley already had, a wolf's howl there */
const FAINTEST = carries('wolf_howl', 1, SIGN_RANGE);

test('each call\'s sign is heard from three hundred metres', () => {
  const calls = HAPPENING_QUESTS.filter((q) => Calls.kind(q.id));
  assert.equal(calls.length, 6, 'the five calls, and the Storm Walker\'s after the Khan (order 8.7)');
  const lines: string[] = [];
  for (const q of calls) {
    const kind = CALL[Calls.kind(q.id)!].sign;
    const s = SIGN_SOUND[kind];
    assert.ok(s, `${q.id}: its sign (${kind}) has no sound`);
    assert.ok(SFXS.has(s.sfx), `${q.id}: ${s.sfx} is not a sound the engine makes`);
    const db = carries(s.sfx, s.vol, SIGN_RANGE);
    assert.ok(db >= FAINTEST, `${q.id}: ${s.sfx} at ${SIGN_RANGE} m is ${db.toFixed(1)} dB, under a wolf's howl there (${FAINTEST.toFixed(1)})`);
    assert.ok(carries(s.sfx, s.vol, SIGN_RANGE * 1.2) > -90, `${q.id}: ${s.sfx} stops short of ${SIGN_RANGE * 1.2} m`);
    if (s.bed) {
      assert.ok(LOOP_IDS.includes(s.bed.loop), `${q.id}: ${s.bed.loop} is no loop`);
      assert.ok(falloff(s.bed, SIGN_RANGE) * s.bed.vol > 0.08, `${q.id}: its bed is lost at ${SIGN_RANGE} m`);
    }
    lines.push(`${q.title} (${kind}) ${s.sfx} ${db.toFixed(0)} dB`);
  }
  return `${lines.join(', ')}; a howl at ${SIGN_RANGE} m ${FAINTEST.toFixed(0)} dB`;
});

test('a sign is heard as it goes up and again while it is up, where the call is; its bed by distance; then quiet', () => {
  type Heard = { id: string; x?: number; z?: number };
  const heard: Heard[] = [];
  const beds = new Map<string, number>();
  const sink = { play: (id: SfxId, o?: PlayOpts) => heard.push({ id, x: o?.x, z: o?.z }), loop: (id: LoopId, v: number) => beds.set(id, v) };
  const ss = new SignSound(sink, () => 0);
  const lines: string[] = [];
  for (const kind of Object.keys(SIGN_SOUND) as SignKind[]) {
    const def = SIGN_SOUND[kind];
    const sign: CallSign = { id: 'hap_' + kind, kind, x: 300, z: 0, top: 20, range: SIGN_RANGE };
    // the stampede's herd has run on 40 m from where its sign went up: it is heard where it is
    const on = kind === 'dust' ? ({ id: sign.id, kind: 'stampede', front: { x: 260, z: 0, heading: 0, speed: 5 } } as unknown as CallState) : null;
    heard.length = 0;
    const T = 60;
    for (let t = 0; t < T; t += 0.1) ss.update(0.1, sign, on, 0, 0);
    assert.ok(heard.length >= Math.floor(T / def.every), `${kind}: heard ${heard.length} times in ${T} s`);
    assert.ok(heard.every((h) => h.id === def.sfx), `${kind}: ${heard.map((h) => h.id).join(',')}`);
    const where = on ? on.front : sign;
    assert.ok(heard.every((h) => h.x === where.x && h.z === where.z), `${kind}: heard away from the call`);
    if (def.bed) assert.ok((beds.get(def.bed.loop) ?? 0) > 0.08, `${kind}: its bed is not heard at ${where.x} m`);
    // the call ends: no more, and the bed goes
    ss.update(0.1, null, null, 0, 0);
    const n = heard.length;
    for (let t = 0; t < 30; t += 0.1) ss.update(0.1, null, null, 0, 0);
    assert.equal(heard.length, n, `${kind}: heard after its sign came down`);
    for (const b of SIGN_BEDS) assert.equal(beds.get(b), 0, `${kind}: ${b} left on`);
    lines.push(`${kind} ${n} times a minute`);
  }
  return lines.join(', ');
});

// ---------------------------------------------------------------- the races and kokpar

test('every moment of a race and a match is heard', () => {
  const heard: string[] = [];
  const sink = { play: (id: SfxId) => heard.push(id), stinger: (id: StingerId) => heard.push('stinger:' + id) };
  const rs = new RideSound(sink, () => 0);
  // the host's moments for the courses and the match, read from riding-types.ts: RideSound has each
  const types = readFileSync(new URL('../src/play/riding-types.ts', import.meta.url).pathname, 'utf8');
  const host = types.slice(types.indexOf('// ---- races, courier, kokpar'), types.indexOf('}', types.indexOf('// ---- races, courier, kokpar')));
  const moments = [...host.matchAll(/(on[A-Z]\w+)\?\(/g)].map((m) => m[1]);
  assert.ok(moments.length >= 6, moments.join(','));
  const cues = (types.match(/export type KokparCue = ([^;]+);/)?.[1] ?? '').match(/'(\w+)'/g)!.map((c) => c.slice(1, -1)) as KokparCue[];
  assert.ok(cues.length >= 6, cues.join(','));
  const lines: string[] = [];
  const once = (what: string, fn: () => void): void => {
    const n = heard.length;
    fn();
    assert.ok(heard.length > n, `${what}: silent`);
    for (const h of heard.slice(n)) {
      if (h.startsWith('stinger:')) assert.ok(STINGER_IDS.includes(h.slice(8) as StingerId), `${what}: ${h}`);
      else assert.ok(SFXS.has(h), `${what}: ${h} is not a sound the engine makes`);
    }
    lines.push(`${what} ${heard.slice(n).join('+')}`);
  };
  const result = (medal: FinishResult['medal']): FinishResult => ({ activity: 'race_lake', score: 60, medal, best: 60, newBest: true, place: 1 });
  for (const m of moments) {
    assert.ok(typeof (rs as unknown as Record<string, unknown>)[m] === 'function', `${m}: RideSound does not hear it`);
    if (m === 'onCountdown') {
      for (const act of ['race_lake', 'kokpar']) for (const n of [3, 2, 1, 0]) once(`${act} ${n}`, () => rs.onCountdown(act, n));
    } else if (m === 'onFinish') {
      once('finish with a medal', () => rs.onFinish(result('gold')));
      once('finish without', () => rs.onFinish(result('none')));
    } else if (m === 'onAbort') {
      for (const r of ['dismounted', 'off-route', 'died', 'left-field', 'time', 'cancelled'] as AbortReason[]) once(`abort ${r}`, () => rs.onAbort());
    } else if (m === 'onCue') {
      for (const c of cues) once(`kokpar ${c}`, () => rs.onCue(c, 10, 10));
    } else if (m === 'onCheckpoint') once('checkpoint', () => rs.onCheckpoint());
    else if (m === 'onMissed') once('missed', () => rs.onMissed());
    else throw new Error(`${m}: a moment this test does not know`);
  }
  // the three of kokpar that were never played before are played now
  for (const id of ['kokpar_grab', 'kokpar_score', 'crowd_cheer', 'checkpoint', 'finish', 'countdown']) assert.ok(heard.includes(id), `${id} is never played`);
  // game.ts's host hands each moment to RideSound
  const game = readFileSync(new URL('../src/play/game.ts', import.meta.url).pathname, 'utf8');
  for (const m of moments) assert.ok(game.includes(`rideSound.${m}(`), `game.ts does not hand ${m} to RideSound`);
  return lines.filter((l) => /3|0|medal|goal|grab|end/.test(l)).join(', ');
});

// ---------------------------------------------------------------- the greetings

test('each gesture\'s answer is voiced, and the voices render clean', () => {
  for (const g of GESTURES) {
    const v = GESTURE_VOICE[g];
    assert.ok(v && SFXS.has(v.sfx), `${g}: no voice`);
    assert.ok(VOICE_IDS.has(v.sfx), `${g}: ${v.sfx} is not under the voices' volume`);
  }
  const heard: Array<[SfxId, PlayOpts | undefined]> = [];
  voiceAnswer({ play: (id, o) => heard.push([id, o]) }, 'greet', 5, 1, 7);
  assert.equal(heard.length, 1);
  assert.ok(heard[0][1]!.x === 5 && heard[0][1]!.z === 7, 'heard where the rider is');
  const game = readFileSync(new URL('../src/play/game.ts', import.meta.url).pathname, 'utf8');
  assert.ok(/const who = this\.riders\.gesture\([^)]*\);\s*if \(who\) voiceAnswer\(/.test(game), 'game.ts does not voice the rider who answers');
  const lines: string[] = [];
  for (const id of ['man_greet', 'man_call', 'crow_flock']) {
    for (const v of [0, 1, 2]) {
      const x = renderKey(`s:${id}:${v}`, SR).ch[0];
      let peak = 0;
      let sum = 0;
      for (const s of x) {
        assert.ok(Number.isFinite(s));
        peak = Math.max(peak, Math.abs(s));
        sum += s * s;
      }
      const db = 20 * Math.log10(peak);
      assert.ok(Math.sqrt(sum / x.length) > 0.003, `${id}:${v}: silent`);
      assert.ok(db <= -1, `${id}:${v}: peak ${db.toFixed(1)} dBFS`);
      if (v === 0) lines.push(`${id} ${(x.length / SR).toFixed(1)} s, peak ${db.toFixed(1)} dBFS`);
    }
  }
  return lines.join('; ');
});

// ---------------------------------------------------------------- the score

/** A context that keeps time and makes nodes that take anything (as tests/corner-sound.test.ts). */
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

/** Play a state for `secs` under an act's score: the notes asked for, and the feet's tune when ridden at a trot. */
function play(theme: ScoreTheme, state: 'explore_day' | 'gallop', secs: number, seed = 7): { keys: string[]; feet: number[] } {
  const { ctx, t } = fakeCtx();
  const keys: string[] = [];
  const buf = { duration: 1.8 } as AudioBuffer;
  const host = { ctx, get: (key: string) => { keys.push(key); return buf; }, want() {} };
  const dir = new MusicDirector(host, (ctx as any).createGain(), (ctx as any).createGain(), (ctx as any).createGain());
  dir.seed = seed;
  dir.setTheme(theme);
  dir.setState(state, state === 'gallop' ? 0.9 : 0.3);
  for (let s = 0; s < secs; s += 0.05) {
    t.now += 0.05;
    dir.update(0.05);
  }
  // then ridden at a trot for eight strides
  const feet: number[] = [];
  if (state === 'explore_day') {
    for (let s = 0; s < 8; s++) for (const b of [0, 1]) {
      t.now += 0.3;
      const n = dir.rideLog.length;
      dir.hoofbeat(2, b);
      dir.update(0.3);
      if (b === 1 && dir.rideLog.length > n) feet.push(dir.rideLog[dir.rideLog.length - 1][1]);
    }
  }
  return { keys, feet };
}

test('the score: the first act\'s until its chapters are done, then the open valley\'s; each plays only notes it has', () => {
  // which act: the first act's four chapters, done
  const state = (done: number) => (id: string): QuestStatus => (FIRST_ACT.indexOf(id as never) < done ? 'done' : 'active');
  for (let d = 0; d < FIRST_ACT.length; d++) assert.equal(scoreTheme(state(d)), 'rider', `${d} chapters done`);
  assert.equal(scoreTheme(state(4)), 'valley');
  assert.deepEqual(MAIN_QUESTS.slice(0, 4).map((q) => q.id), [...FIRST_ACT], 'the first act is the first four chapters');
  // the game sets it with the state
  const game = readFileSync(new URL('../src/play/game.ts', import.meta.url).pathname, 'utf8');
  assert.ok(game.includes('scoreTheme((id) => this.logic.questState(id))'), 'game.ts does not set the act\'s score');
  const lines: string[] = [];
  const melody: Record<string, string> = {};
  for (const theme of ['rider', 'valley'] as ScoreTheme[]) {
    for (const st of ['explore_day', 'gallop'] as const) {
      // the open strings, D3 and A3, are warm in every state (music.ts OPEN_LO, OPEN_HI: the title's keys)
      const have = new Set([...stateKeys(st), ...stateKeys('title').filter((k) => /^m:dombra:(50|57):/.test(k))]);
      const { keys, feet } = play(theme, st, 240);
      const notes = keys.filter((k) => /^m:(flute|dombra|kobyz):/.test(k));
      assert.ok(notes.length > 50, `${theme} ${st}: ${notes.length} notes in four minutes`);
      // every note asked for is one the state rendered (the dombra may take either stroke)
      for (const k of keys) assert.ok(have.has(k) || have.has(k.replace(/:(\d)$/, (_m, b) => ':' + (1 - +b))), `${theme} ${st}: ${k} is not rendered`);
      if (st === 'explore_day') {
        melody[theme] = notes.join(' ');
        const flutes = notes.filter((k) => k.startsWith('m:flute:')).length / notes.length;
        lines.push(`${theme}: ${notes.length} notes in 4 min by day, ${(flutes * 100).toFixed(0)}% flute`);
        // the feet pick out the act's own tune: the trot's second beat is the act's row's second degree
        const { root, scale } = stateScale('explore_day');
        const kui = THEMES[theme].kui;
        assert.ok(feet.length >= 6, `${theme}: the feet played ${feet.length}`);
        assert.ok(feet.every((m) => kui.some((row) => scaleDegree(scale, root, row[1]) === m)), `${theme}: the feet played ${feet.join(',')}`);
      }
    }
  }
  assert.ok(melody.rider !== melody.valley, 'the two acts play the same day');
  // the first act's dombra leads; the valley's flute leads and leaves room
  const share = (theme: string) => melody[theme].split(' ').filter((k) => k.startsWith('m:flute:')).length / melody[theme].split(' ').length;
  assert.ok(share('valley') > share('rider'), `the valley's flute ${share('valley').toFixed(2)}, the rider's ${share('rider').toFixed(2)}`);
  return lines.join('; ');
});

console.log(`valley-sound: ${passed} passed`);
