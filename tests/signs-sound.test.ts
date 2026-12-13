// The sound and score of the signs (docs/V2-BUILD.md order 6.9a): as 4.9b, for chapters 5 to 8. No event of the
// second act without a sound:
//  - the leopards, the stones and the men in red: each one's warning, its cry when hurt (or the blow on its stone),
//    its last, and its own blow; the lance and the axe on each;
//  - every cue an enemy's mind gives (ai/*.ts, w.cue and engage), the thrown rider's among them, through cueSound,
//    which combat.ts plays; each of the act's warnings has its twin on screen where combat.ts plays it;
//  - every event a chapter's job tells the game (mares.ts, move-up.ts), read from its source, through JOB_SOUND,
//    and game.ts hands each job's events to ActSound;
//  - the camp on the move: its loads, its camels and its riders' calls, from the nearest load;
//  - the new sounds render (not silent, no sample over -1 dBFS), and the listening page plays them (it lists SFX_IDS);
//  - the second act's score, while one of its chapters is under way, playing only notes it has.
// Run: node tests/signs-sound.test.ts

import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { SFX_IDS, VOICE_IDS, type SfxId } from '../src/audio/audio.ts';
import { MusicDirector, THEMES, scaleDegree, stateKeys, stateScale, type ScoreTheme } from '../src/audio/music.ts';
import { renderKey } from '../src/audio/synth/render.ts';
import type { Archetype } from '../src/game/contract.ts';
import { ENEMIES } from '../src/game/data/enemies.ts';
import type { QuestStatus } from '../src/game/logic.ts';
import { ACTS, ActSound, COLUMN, JOB_SOUND, actTheme, cueSound, eventName } from '../src/play/act-sound.ts';
import { VOICE, hitSound, strikeSound, swingSound } from '../src/play/opening-sound.ts';
import { FIRST_ACT, scoreTheme } from '../src/play/valley-sound.ts';

let passed = 0;
function test(name: string, fn: () => string | void): void {
  const line = fn();
  passed++;
  console.log(`ok - ${name}${line ? ': ' + line : ''}`);
}
const SRC = (p: string): string => readFileSync(new URL('../' + p, import.meta.url).pathname, 'utf8');
const SFX = new Set<string>(SFX_IDS);
const made = (id: string | null | undefined, what: string): void => {
  assert.ok(id, `${what}: silent`);
  assert.ok(SFX.has(id), `${what}: ${id} is not a sound the engine makes`);
};

/** The second act's bodies: the leopards, the stones and the men in red, every one in the enemy table. */
const ACT_BODY: Archetype[] = ['leopard', 'stone', 'raider'];
const BODIES = Object.values(ENEMIES).filter((e) => ACT_BODY.includes(e.archetype));
const MATERIAL = (a: Archetype) => (a === 'stone' ? 'stone' : 'flesh') as 'stone' | 'flesh';
const AI = 'src/game/ai/';
const AI_FILES = readdirSync(new URL('../' + AI, import.meta.url).pathname).filter((f) => f.endsWith('.ts'));
const STRIKES = [...new Set(AI_FILES.flatMap((f) => [...SRC(AI + f).matchAll(/strike(?:At|Line)?\(a, w, '([a-z]+)'/g)].map((m) => m[1])))];
const CUES = [...new Set(AI_FILES.flatMap((f) => [...SRC(AI + f).matchAll(/(?:cue\(a, |engage\(a, w, )'([a-z_0-9]+)'/g)].map((m) => m[1])))];

test('the leopards, the stones and the men in red: a warning, a cry or the blow on its stone, a last, and each blow', () => {
  const lines: string[] = [];
  for (const e of BODIES) {
    const v = VOICE[e.archetype];
    assert.ok(v, `${e.id}: no voice`);
    made(v.heard, `${e.id} warning`);
    made(v.death, `${e.id} last`);
    // a throat cries; a stone has none, and its hurt is the blow on its stone
    if (e.archetype === 'stone') made(hitSound('stone', e.archetype, 'sabre', 1), `${e.id} hurt`);
    else {
      made(v.hurt, `${e.id} hurt`);
      assert.ok(VOICE_IDS.has(v.hurt!) && VOICE_IDS.has(v.death!), `${e.id}: its cries are voices (the voices setting)`);
    }
    for (const k of STRIKES) {
      const s = strikeSound(k, e.archetype);
      if (s) made(s, `${e.id} ${k}`);
    }
  }
  for (const k of ['claw', 'bite', 'slam', 'thrust', 'slash', 'charge']) made(strikeSound(k, 'leopard'), `a blow of kind ${k}`);
  lines.push(`${BODIES.length} enemies: ${BODIES.map((e) => e.id).join(', ')}`);
  return lines.join('; ');
});

test('the lance and the axe: the swing, the couched lance, and each landing on each body', () => {
  made(swingSound('spear', false), 'the lance');
  made(swingSound('axe', true), 'the axe');
  made('lance_impact', 'the couched lance landing');
  for (const e of BODIES) for (const cls of ['spear', 'axe'] as const) for (const s of [0.6, 1.4]) made(hitSound(MATERIAL(e.archetype), e.archetype, cls, s), `${cls} on ${e.id}`);
  const combat = SRC('src/play/combat.ts');
  assert.ok(combat.includes("this.audio.play('lance_impact'"), 'combat.ts does not play the lance landing');
});

test('every cue an enemy\'s mind gives is heard (the thrown rider too), and combat.ts plays it by its body', () => {
  const missing = CUES.filter((c) => !ACT_BODY.concat(['wolf', 'boar', 'ghostRider', 'giant', 'khan', 'wight', 'guardian'] as Archetype[]).some((a) => cueSound(c, a)));
  assert.deepEqual(missing, [], 'cues without a sound');
  for (const c of CUES) made(cueSound(c, 'raider'), `cue ${c}`);
  assert.equal(cueSound('roar', 'leopard'), 'leopard_roar');
  assert.equal(cueSound('stomp', 'stone'), 'stone_step');
  assert.equal(cueSound('warcry', 'raider'), 'horn_start');
  assert.equal(cueSound('thrown', 'raider'), 'man_fall');
  const combat = SRC('src/play/combat.ts');
  assert.ok(combat.includes('const sfx = cueSound(name, k);'), 'combat.ts does not play the cue through cueSound');
  // the act's warnings, each with its twin on screen in the same frame: the stones' waking and stamp, and the
  // leopard's roar, put up dust and a shock where they are (combat.ts onCue)
  for (const w of ['wake', 'stomp', 'slam', 'roar']) assert.ok(combat.includes(`case '${w}':`), `${w}: no twin on screen in combat.ts onCue`);
  return `${CUES.length} cues: ${CUES.join(', ')}`;
});

/** Each chapter job's events, read from its source: onEvent?.('x' or 'x:' + ..., done('x'), UpEvent's types. */
function jobEvents(): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  if (existsSync(new URL('../src/play/mares.ts', import.meta.url).pathname)) {
    const s = SRC('src/play/mares.ts');
    out.mares = [...new Set([...s.matchAll(/onEvent\?\.\('([a-z_]+)/g), ...s.matchAll(/this\.done\('([a-z_]+)'/g)].map((m) => m[1]))];
  }
  const up = SRC('src/game/move-up.ts').match(/export type UpEvent = ([^\n]+)/);
  if (up) out.moveUp = [...up[1].matchAll(/type: '([a-z_]+)'/g)].map((m) => m[1]);
  return out;
}

test('every event the chapters\' jobs tell the game has a sound, and game.ts hands them over', () => {
  const ev = jobEvents();
  assert.ok(ev.mares && ev.mares.length >= 8, `the mares' events: ${ev.mares}`);
  assert.ok(ev.moveUp && ev.moveUp.length >= 5, `the move's events: ${ev.moveUp}`);
  const audio = { played: [] as string[], play(id: SfxId) { this.played.push(id); }, stinger(id: string) { this.played.push(id); } };
  const s = new ActSound(audio, () => 0);
  const lines: string[] = [];
  for (const [job, names] of Object.entries(ev)) {
    for (const n of names) {
      const def = JOB_SOUND[job]?.[n];
      assert.ok(def && (def.sfx || def.stinger), `${job}: '${n}' is silent`);
      if (def.sfx) made(def.sfx, `${job} ${n}`);
      const before = audio.played.length;
      s.job(job, job === 'moveUp' ? ({ type: n } as never) : n + (n === 'cut' || n === 'turned' ? ':m3' : ''), { x: 10, z: 10 });
      assert.ok(audio.played.length > before, `${job} ${n}: ActSound played nothing`);
    }
    lines.push(`${job}: ${names.join(', ')}`);
  }
  assert.equal(eventName('cut:m3'), 'cut');
  const game = SRC('src/play/game.ts');
  assert.ok(game.includes("this.actSound.job('mares', e);"), 'game.ts does not hand the mares\' events over');
  assert.ok(game.includes("this.actSound.job('moveUp', e);"), 'game.ts does not hand the move\'s events over');
  // the act's other chapters have no job of their own: the Lotus Ride and the eagle are heard through the story's
  // sounds (StorySound), the eagle's cries and the call signs; the stones through combat's
  const own = ['mq_courier', 'mq_eagle', 'mq_stones'];
  lines.push(`no job of their own (story, eagle, combat): ${own.join(', ')}`);
  return lines.join('; ');
});

test('the camp on the move: its loads creak, a camel groans and a rider calls, from the nearest load; not when far', () => {
  const audio = { played: [] as string[], play(id: SfxId) { this.played.push(id); }, stinger() {} };
  const s = new ActSound(audio, () => 0);
  const move = { done: false, loadAt: (k: number) => ({ x: 100, z: 100 + k * 4 }) };
  for (let t = 0; t < 12; t += 1 / 30) s.column(1 / 30, move, 105, 104);
  for (const id of ['load_creak', 'camel_groan', 'man_call']) assert.ok(audio.played.includes(id), `${id} not heard in 12 s`);
  const n = audio.played.length;
  for (let t = 0; t < 12; t += 1 / 30) s.column(1 / 30, move, 100 + COLUMN.near + 40, 100);
  move.done = true;
  for (let t = 0; t < 12; t += 1 / 30) s.column(1 / 30, move, 105, 104);
  assert.equal(audio.played.length, n, 'heard from too far, or after the move is done');
  const game = SRC('src/play/game.ts');
  assert.ok(game.includes('this.actSound.column(dt, this.moveUp, player.pos.x, player.pos.z);'), 'game.ts does not play the moving camp');
  return `${n} sounds in 12 s beside the string`;
});

test('the new sounds render: not silent, no sample over -1 dBFS', () => {
  const lines: string[] = [];
  for (const id of ['leopard_yowl', 'camel_groan', 'load_creak']) {
    for (const v of [0, 1, 2]) {
      const x = renderKey(`s:${id}:${v}`, 48000).ch[0];
      let pk = 0;
      let sum = 0;
      for (const a of x) {
        assert.ok(Number.isFinite(a));
        pk = Math.max(pk, Math.abs(a));
        sum += a * a;
      }
      const db = 20 * Math.log10(pk);
      assert.ok(Math.sqrt(sum / x.length) > 0.003, `${id}:${v}: silent`);
      assert.ok(db <= -1, `${id}:${v}: peak ${db.toFixed(1)} dBFS`);
      if (v === 0) lines.push(`${id} ${(x.length / 48000).toFixed(1)} s, ${db.toFixed(1)} dBFS`);
    }
  }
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

/** Play a state under an act's score: the notes asked for, and the feet's tune at a trot. */
export function playTheme(theme: ScoreTheme, state: 'explore_day' | 'gallop', secs: number): { keys: string[]; feet: number[] } {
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

test('the second act\'s score while one of its chapters is under way; each note one the state has; the feet its tune', () => {
  const ids = ACTS.signs!;
  const st = (active: string | null, done: string[]) => (id: string): QuestStatus => (id === active ? 'active' : done.includes(id) ? 'done' : 'locked' as QuestStatus);
  const open = (q: (id: string) => QuestStatus) => actTheme(q, scoreTheme(q));
  assert.equal(open(st('mq_horse', [])), 'rider', 'in the first act');
  assert.equal(open(st(null, [...FIRST_ACT])), 'valley', 'between the acts');
  for (const id of ids) assert.equal(open(st(id, [...FIRST_ACT])), 'signs', `${id} under way`);
  assert.equal(open(st(null, [...FIRST_ACT, ...ids])), 'valley', 'the act done');
  const game = SRC('src/play/game.ts');
  assert.ok(game.includes('actTheme((id) => this.logic.questState(id), scoreTheme((id) => this.logic.questState(id)))'), 'game.ts does not set the act\'s score');
  const lines: string[] = [];
  for (const state of ['explore_day', 'gallop'] as const) {
    const have = new Set([...stateKeys(state), ...stateKeys('title').filter((k) => /^m:dombra:(50|57):/.test(k))]);
    const { keys, feet } = playTheme('signs', state, 240);
    const notes = keys.filter((k) => /^m:(flute|dombra|kobyz):/.test(k));
    assert.ok(notes.length > 50, `signs ${state}: ${notes.length} notes`);
    for (const k of keys) assert.ok(have.has(k) || have.has(k.replace(/:(\d)$/, (_m, b) => ':' + (1 - +b))), `signs ${state}: ${k} is not rendered`);
    if (state === 'explore_day') {
      const { root, scale } = stateScale('explore_day');
      assert.ok(feet.length >= 6 && feet.every((m) => THEMES.signs.kui.some((row) => scaleDegree(scale, root, row[1]) === m)), `the feet played ${feet.join(',')}`);
      const other = playTheme('valley', state, 240).keys.filter((k) => /^m:(flute|dombra|kobyz):/.test(k));
      assert.ok(notes.join(' ') !== other.join(' '), 'the signs play the valley\'s day');
      lines.push(`${notes.length} notes in 4 min by day, ${Math.round((notes.filter((k) => k.startsWith('m:flute:')).length / notes.length) * 100)}% flute`);
    }
  }
  return lines.join('; ');
});

console.log(`signs-sound: ${passed} passed`);
