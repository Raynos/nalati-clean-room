// The sound and score of the seals (docs/V2-BUILD.md order 7.9a): as 4.9b, for chapters 9 to 12. No event of the third
// act without a sound:
//  - every event a chapter's job tells the game (feast.ts chapter 9, host-ridge.ts chapter 10, verse.ts chapter 11),
//    read from its source, through JOB_SOUND; and the game (game.ts, seals-job.ts) hands each job's events over;
//  - the act's bodies (the Host's riders and Kara Bek, Qaisar in the ring, the Storm Walker): each one's warning and
//    its last; every cue their minds give through cueSound;
//  - the storm: each aimed bolt's warning heard as its ring goes down, in the same frame (Weather.addBolt calls the
//    host's onBoltWarn as it puts the ring in the bolts skyviews.ts draws), and each stroke heard with its flash and
//    shock; the wind, the rain and the storm's rumble as beds;
//  - the Host heard riding: a far gallop now and then from the nearest of its riders, none when none is near;
//  - sixty horses at a run: the herd's hoof thunder (herd_run) grows with the count running near, full at sixty;
//  - Saule's verse is sung (saule_verse) when she sings it;
//  - the new sounds render (not silent, no sample over -1 dBFS), and the listening page lists them (SFX_IDS);
//  - the third act's score while one of its chapters is under way, playing only notes it has.
// Run: node tests/seals-sound.test.ts

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { LOOP_IDS, SFX_IDS, type SfxId } from '../src/audio/audio.ts';
import { MusicDirector, THEMES, scaleDegree, stateKeys, stateScale, type ScoreTheme } from '../src/audio/music.ts';
import { renderKey } from '../src/audio/synth/render.ts';
import { ENEMIES } from '../src/game/data/enemies.ts';
import { SPAWNS } from '../src/game/data/spawns.ts';
import type { QuestStatus } from '../src/game/logic.ts';
import { ACTS, ActSound, JOB_SOUND, SEALS_RUN, actTheme, cueSound, herdThunder } from '../src/play/act-sound.ts';
import { VOICE } from '../src/play/opening-sound.ts';
import { FIRST_ACT, scoreTheme } from '../src/play/valley-sound.ts';

let passed = 0;
function test(name: string, fn: () => string | void): void {
  const line = fn();
  passed++;
  console.log(`ok - ${name}${line ? ': ' + line : ''}`);
}
const SRC = (p: string): string => readFileSync(new URL('../' + p, import.meta.url).pathname, 'utf8');
const has = (p: string): boolean => existsSync(new URL('../' + p, import.meta.url).pathname);
const SFX = new Set<string>(SFX_IDS);
const made = (id: string | null | undefined, what: string): void => {
  assert.ok(id, `${what}: silent`);
  assert.ok(SFX.has(id), `${what}: ${id} is not a sound the engine makes`);
};

/** A job's events, read from its source: every string said through onEvent?.( ... ) or this.event( ... ). */
function events(file: string): string[] {
  const out = new Set<string>();
  for (const m of SRC(file).matchAll(/(?:onEvent\?\.|this\.event)\(([^;\n]*)\)/g)) for (const s of m[1].matchAll(/'([a-z_]+)'/g)) out.add(s[1]);
  // ("was === 'beside' ? 'turn' : 'fight'": the beat compared against is not an event)
  out.delete('beside');
  for (const m of SRC(file).matchAll(/onEvent\?\.\('([a-z_]+)'\)/g)) out.add(m[1]);
  return [...out];
}

const JOBS: Array<[string, string, string, string]> = [
  // job, its source, who hands its events over, and how
  ['feast', 'src/play/feast.ts', 'src/play/game.ts', "this.actSound.job('feast', e);"],
  ['ridge', 'src/play/host-ridge.ts', 'src/play/seals-job.ts', "this.sound.job('ridge', e);"],
  ['verse', 'src/play/verse.ts', 'src/play/seals-job.ts', "this.sound.job('verse', e);"],
];

test('every event the third act\'s jobs tell the game has a sound, ActSound plays it, and the game hands it over', () => {
  const audio = { played: [] as string[], play(id: SfxId) { this.played.push(id); }, stinger(id: string) { this.played.push(id); } };
  const s = new ActSound(audio, () => 0);
  const lines: string[] = [];
  for (const [job, file, by, line] of JOBS) {
    if (!has(file)) {
      lines.push(`${job}: no ${file} yet`);
      continue;
    }
    const ev = events(file);
    assert.ok(ev.length >= 3, `${job}: ${ev}`);
    for (const e of ev) {
      const def = JOB_SOUND[job]?.[e];
      assert.ok(def && (def.sfx || def.stinger), `${job}: '${e}' is silent`);
      if (def.sfx) made(def.sfx, `${job} ${e}`);
      const before = audio.played.length;
      s.job(job, e);
      assert.ok(audio.played.length > before, `${job} ${e}: ActSound played nothing`);
    }
    // a job the game stages is handed over (chapter 11's, once seals-job.ts stages it)
    if (job !== 'verse' || SRC(by).includes('new Verse(')) assert.ok(SRC(by).includes(line), `${by} does not hand ${job}'s events over`);
    lines.push(`${job}: ${ev.join(', ')}`);
  }
  assert.equal(JOB_SOUND.verse.sung.sfx, 'saule_verse', 'Saule sings the verse');
  return lines.join('; ');
});

/** The third act's bodies: whatever its chapters' spawns field, by the chapters' groups and the Storm Walker. */
const ACT_ENEMIES = [...new Set(SPAWNS.filter((g) => /^(feast_|ridge_|q_storm|verse_)/.test(g.id)).map((g) => g.enemy))];

test('the act\'s bodies: the Host, Kara Bek, Qaisar and the Storm Walker each have a warning and a last; every cue is heard', () => {
  assert.ok(ACT_ENEMIES.length >= 3, `${ACT_ENEMIES}`);
  for (const id of ACT_ENEMIES) {
    const e = ENEMIES[id];
    assert.ok(e, id);
    const v = VOICE[e.archetype];
    assert.ok(v, `${id}: no voice`);
    made(v.heard, `${id} warning`);
    made(v.death, `${id} last`);
  }
  for (const c of ['warcry', 'appear', 'fade', 'dissolve', 'wail', 'horn', 'thrown']) made(cueSound(c, 'ghostRider'), `the Host's ${c}`);
  for (const c of ['roar', 'kneel', 'stomp', 'gale', 'lightning']) made(cueSound(c, 'giant'), `the Storm Walker's ${c}`);
  return ACT_ENEMIES.map((id) => `${id} (${ENEMIES[id].archetype})`).join(', ');
});

test('the storm: each aimed bolt\'s warning heard as its ring goes down, each stroke with its flash; wind, rain, rumble', () => {
  const sky = SRC('src/play/skylife.ts');
  // the ring is pushed into the bolts (drawn by skyviews.ts in the frame) and the host is told in the same call
  const add = sky.slice(sky.indexOf('private addBolt('), sky.indexOf('private boltHits('));
  assert.ok(add.includes('this.bolts.push(b)') && add.includes("this.host.onBoltWarn?.(x, z)"), 'addBolt does not tell the host of the warning');
  assert.ok(SRC('src/play/skyviews.ts').includes("bolt.state === 'warn'"), 'the warning ring is not drawn');
  const game = SRC('src/play/game.ts');
  assert.ok(/onBoltWarn: \(x, z\) => audio\.play\('bolt_warn'/.test(game), 'game.ts does not play the warning');
  const bolt = game.slice(game.indexOf('onBolt: (x, z) => {'), game.indexOf('onBolt: (x, z) => {') + 900);
  for (const k of ['lightning_crack', 'thunder_far', 'thunder_near', 'fx.shock']) assert.ok(bolt.includes(k), `a stroke without ${k}`);
  for (const k of ["audio.loop('rain'", "audio.loop('storm_rumble'", "audio.loop('wind'"]) assert.ok(game.includes(k), `no ${k}`);
});

test('the Host heard riding: a far gallop now and then from the nearest of its riders; none when none is near', () => {
  const audio = { played: [] as Array<[string, number]>, play(id: SfxId, o?: { x?: number }) { this.played.push([id, o?.x ?? NaN]); }, stinger() {} };
  const s = new ActSound(audio, () => 0);
  const riders = [{ x: 140, y: 30, z: 0 }, { x: 60, y: 30, z: 0 }];
  for (let t = 0; t < 30; t += 1 / 30) s.host(1 / 30, riders, 0, 0);
  const n = audio.played.length;
  assert.ok(n >= 4 && n <= 6, `${n} gallops in 30 s`);
  assert.ok(audio.played.every(([id, x]) => id === 'ghost_gallop_far' && x === 60), 'from the nearest');
  for (let t = 0; t < 30; t += 1 / 30) s.host(1 / 30, riders, 0, -(SEALS_RUN.near + 200));
  for (let t = 0; t < 30; t += 1 / 30) s.host(1 / 30, [], 0, 0);
  assert.equal(audio.played.length, n, 'heard from too far, or with none riding');
  assert.ok(SRC('src/play/seals-job.ts').includes('this.sound.host(dt, riding, r.x, r.z);'), 'seals-job.ts does not play the Host riding');
  return `${n} in 30 s`;
});

test('sixty horses at a run: the herd\'s hoof thunder grows with the count running near, full at sixty, none far or still', () => {
  const N = 161;
  const h = { n: N, x: new Float32Array(N), z: new Float32Array(N), gait: new Float32Array(N), active: new Uint8Array(N).fill(1) };
  assert.equal(herdThunder(h, 0, 0), 0, 'a herd at a stand');
  for (let i = 0; i < 30; i++) h.gait[i] = 4;
  const thirty = herdThunder(h, 0, 0);
  for (let i = 0; i < 90; i++) h.gait[i] = 3.2;
  assert.ok(Math.abs(thirty - 0.5) < 0.02 && herdThunder(h, 0, 0) === 1, `thirty ${thirty}, ninety ${herdThunder(h, 0, 0)}`);
  assert.equal(herdThunder(h, SEALS_RUN.herdNear + 50, 0), 0, 'far off');
  assert.ok(SRC('src/play/game.ts').includes("audio.loop('herd_run', below ? 0 : herdThunder(this.riding.herd, player.pos.x, player.pos.z));"), 'game.ts does not play the herd');
  assert.ok(LOOP_IDS.includes('herd_run'));
});

test('the new sounds render: not silent, no sample over -1 dBFS; the listening page lists them', () => {
  const lines: string[] = [];
  for (const key of ['s:bolt_warn', 's:saule_verse', 'l:herd_run']) {
    for (const v of key.startsWith('l:') ? [0] : [0, 1, 2]) {
      const x = renderKey(`${key}:${v}`, 48000).ch[0];
      let pk = 0;
      let sum = 0;
      for (const a of x) {
        assert.ok(Number.isFinite(a));
        pk = Math.max(pk, Math.abs(a));
        sum += a * a;
      }
      const db = 20 * Math.log10(pk);
      assert.ok(Math.sqrt(sum / x.length) > 0.003, `${key}:${v}: silent`);
      assert.ok(db <= -1, `${key}:${v}: peak ${db.toFixed(1)} dBFS`);
      if (v === 0) lines.push(`${key.slice(2)} ${(x.length / 48000).toFixed(1)} s, ${db.toFixed(1)} dBFS`);
    }
  }
  for (const id of ['bolt_warn', 'saule_verse']) assert.ok(SFX.has(id), `${id} is not listed`);
  const page = SRC('src/audio/listen.ts');
  assert.ok(page.includes('SFX_IDS') && page.includes('LOOP_IDS'), 'the listening page does not list every sound');
  return lines.join('; ');
});

// ---------------------------------------------------------------- the score

function fakeCtx(): { ctx: BaseAudioContext; t: { now: number } } {
  const t = { now: 0 };
  const node = (): any => new Proxy(function () {}, {
    get: (_o, k) => (k === 'value' ? 0 : k === 'then' ? undefined : k === 'duration' ? 1.8 : node()),
    set: () => true,
    apply: () => node(),
  });
  const ctx = new Proxy({}, { get: (_o, k) => (k === 'currentTime' ? t.now : k === 'sampleRate' ? 48000 : () => node()) }) as unknown as BaseAudioContext;
  return { ctx, t };
}

function playTheme(theme: ScoreTheme, state: 'explore_day' | 'explore_night' | 'gallop', secs: number): { keys: string[]; feet: number[] } {
  const { ctx, t } = fakeCtx();
  const keys: string[] = [];
  const host = { ctx, get: (key: string) => { keys.push(key); return { duration: 1.8 } as AudioBuffer; }, want() {} };
  const dir = new MusicDirector(host, (ctx as any).createGain(), (ctx as any).createGain(), (ctx as any).createGain());
  dir.seed = 7;
  dir.setTheme(theme);
  dir.setState(state, state === 'gallop' ? 0.9 : 0.3);
  for (let s = 0; s < secs; s += 0.05) {
    t.now += 0.05;
    dir.update(0.05);
  }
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

test('the third act\'s score while one of its chapters is under way; each note one the state has; the feet its tune', () => {
  const ids = ACTS.seals!;
  assert.deepEqual([...ids], ['ch9_feast', 'mq_riders', 'ch11_verse', 'mq_storm']);
  const st = (active: string | null, done: string[]) => (id: string): QuestStatus => (id === active ? 'active' : done.includes(id) ? 'done' : 'locked' as QuestStatus);
  const open = (q: (id: string) => QuestStatus) => actTheme(q, scoreTheme(q));
  for (const id of ids) assert.equal(open(st(id, [...FIRST_ACT])), 'seals', `${id} under way`);
  assert.equal(open(st(null, [...FIRST_ACT, ...ids])), 'valley', 'the act done');
  assert.equal(open(st('mq_stones', [...FIRST_ACT])), 'signs', 'the second act is still its own');
  const lines: string[] = [];
  // (a theme is the day's and the gallop's: by night, at dusk and in camp every act plays the same score)
  for (const state of ['explore_day', 'gallop'] as const) {
    const have = new Set([...stateKeys(state), ...stateKeys('title').filter((k) => /^m:dombra:(50|57):/.test(k))]);
    const { keys, feet } = playTheme('seals', state, 240);
    const notes = keys.filter((k) => /^m:(flute|dombra|kobyz):/.test(k));
    assert.ok(notes.length > 40, `seals ${state}: ${notes.length} notes`);
    for (const k of keys) assert.ok(have.has(k) || have.has(k.replace(/:(\d)$/, (_m, b) => ':' + (1 - +b))), `seals ${state}: ${k} is not rendered`);
    if (state === 'explore_day') {
      const { root, scale } = stateScale('explore_day');
      assert.ok(feet.length >= 6 && feet.every((m) => THEMES.seals.kui.some((row) => scaleDegree(scale, root, row[1]) === m)), `the feet played ${feet.join(',')}`);
      for (const other of ['valley', 'signs'] as const) {
        const o = playTheme(other, state, 240).keys.filter((k) => /^m:(flute|dombra|kobyz):/.test(k));
        assert.ok(notes.join(' ') !== o.join(' '), `the seals play the ${other}' day`);
      }
    }
    lines.push(`${state} ${notes.length} notes, ${Math.round((notes.filter((k) => k.startsWith('m:kobyz:')).length / notes.length) * 100)}% kobyz`);
  }
  return lines.join('; ');
});

console.log(`seals-sound: ${passed} passed`);
