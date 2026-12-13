// The sound of the gold (stage 8; the jobs' part of 8.9a, "as 4.9b, for chapters 13 to 16"): no event a chapter's
// job tells the game without a sound. Each job's events are read from its source (gold.ts chapter 13, meadow.ts
// chapter 14, sunrise.ts chapter 16's end, forty.ts the Forty, snow.ts The Leopard and the Snow): every literal it
// says, every beat it says as it begins ('done:<what>' as one ends), and the numbered waves and layings; each has a
// row in act-sound.ts JOB_SOUND that the engine makes, ActSound plays it, and endgame-job.ts hands the events over.
// Run: node tests/gold-sound.test.ts

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SFX_IDS, type SfxId } from '../src/audio/audio.ts';
import { FIRE_TUNE, GALLOP_FIRE, MusicDirector, THEMES, fireTune, scaleDegree, stateKeys, stateScale, type ScoreTheme } from '../src/audio/music.ts';
import { ENEMIES } from '../src/game/data/enemies.ts';
import { SPAWNS } from '../src/game/data/spawns.ts';
import type { QuestStatus } from '../src/game/logic.ts';
import { ACTS, ActSound, JOB_SOUND, actTheme, cueSound, lastChase, puzzleSound } from '../src/play/act-sound.ts';
import { VOICE, hitSound } from '../src/play/opening-sound.ts';
import { scoreTheme } from '../src/play/valley-sound.ts';

let passed = 0;
function test(name: string, fn: () => string | void): void {
  const line = fn();
  passed++;
  console.log(`ok - ${name}${line ? ': ' + line : ''}`);
}
const SRC = (p: string): string => readFileSync(new URL('../' + p, import.meta.url).pathname, 'utf8');
const SFX = new Set<string>(SFX_IDS);

/** A job's events, read from its source. */
function events(file: string, beatType?: string): string[] {
  const s = SRC(file);
  const out = new Set<string>();
  // onEvent?.('x'), this.emit('x'): the literal (a ':' and what follows it is the event's detail)
  for (const m of s.matchAll(/(?:onEvent\?\.|this\.emit)\('([a-z_]+)(:?)'(\s*\+\s*([a-z.]+))?/g)) {
    if (m[1] === 'done' && m[2]) continue; // done(): read below
    // 'wave' + n, 'laid' + this.laid: one to three
    if (!m[2] && m[3]) for (const n of [1, 2, 3]) out.add(m[1] + n);
    else out.add(m[1]);
  }
  for (const m of s.matchAll(/this\.done\('([a-z_]+)'\)/g)) out.add('done:' + m[1]);
  // the beats, said as each begins
  if (beatType) {
    const u = s.match(new RegExp(`export type ${beatType} = ([^;]+);`));
    assert.ok(u, `${file}: ${beatType}`);
    for (const m of u[1].matchAll(/'([a-z_]+)'/g)) if (m[1] !== 'idle' && m[1] !== 'done') out.add(m[1]);
  }
  return [...out];
}

const JOBS: Array<[string, string, string?]> = [
  ['gold', 'src/play/gold.ts', 'GoldBeat'],
  ['meadow', 'src/play/meadow.ts', 'MeadowBeat'],
  ['sunrise', 'src/play/sunrise.ts'],
  ['forty', 'src/play/forty.ts'],
  ['snow', 'src/play/snow.ts'],
];

test('every event the gold\'s jobs tell the game has a sound the engine makes, and ActSound plays it', () => {
  const audio = { played: [] as string[], play(id: SfxId) { this.played.push(id); }, stinger(id: string) { this.played.push(id); } };
  const s = new ActSound(audio, () => 0);
  const lines: string[] = [];
  for (const [job, file, beat] of JOBS) {
    const ev = events(file, beat);
    assert.ok(ev.length >= 1, `${job}: no events read`);
    for (const e of ev) {
      const name = JOB_SOUND[job]?.[e] ? e : e.split(':')[0];
      const def = JOB_SOUND[job]?.[name];
      assert.ok(def && (def.sfx || def.stinger), `${job}: '${e}' is silent`);
      if (def.sfx) assert.ok(SFX.has(def.sfx), `${job} ${e}: ${def.sfx} is not a sound the engine makes`);
      const before = audio.played.length;
      // as the job says it: with its detail
      s.job(job, e === 'turned' || e === 'place' || e === 'returned' ? e + ':x1' : e, { x: 5, z: 5 });
      assert.ok(audio.played.length > before, `${job} ${e}: ActSound played nothing`);
    }
    lines.push(`${job}: ${ev.join(', ')}`);
  }
  return lines.join('; ');
});

test('the gold\'s chapters 13 and 14 have each beat\'s own sound, not one for all', () => {
  for (const job of ['gold', 'meadow']) {
    const rows = Object.values(JOB_SOUND[job]).map((d) => d.sfx ?? d.stinger);
    assert.ok(new Set(rows).size >= 8, `${job}: ${new Set(rows).size} different sounds`);
  }
  // the whole event is heard before its name: 'done:horn' is the horn, not the night
  assert.equal(JOB_SOUND.meadow['done:horn'].sfx, 'horn_start');
});

test('endgame-job.ts hands every job\'s events to its ActSound', () => {
  const src = SRC('src/play/endgame-job.ts');
  for (const [job] of JOBS) assert.ok(src.includes(`this.sound.job('${job}', e);`), `endgame-job.ts does not hand ${job}'s events over`);
  assert.ok(src.includes('new ActSound(host.audio'), 'endgame-job.ts has no ActSound');
});


// ---------------------------------------------------------------- the rest of 8.9a: the bodies, the barrow, the score

const SFX_OK = (id: string | null | undefined, what: string): void => {
  assert.ok(id, `${what}: silent`);
  assert.ok(SFX.has(id), `${what}: ${id} is not a sound the engine makes`);
};

/** The last act's bodies: the barrow's (its b_ spawns), the gold's waves, the Guardian and the Khan. */
const GOLD_ENEMIES = [...new Set(SPAWNS.filter((g) => /^(b_|gold_)/.test(g.id)).map((g) => g.enemy))];

test('the wights, the Guardian and the Khan: each a warning and a last; their blows ring on bone and gilt; every cue heard', () => {
  const archs = new Set(GOLD_ENEMIES.map((id) => ENEMIES[id]?.archetype));
  for (const a of ['wight', 'wightArcher', 'guardian', 'khan'] as const) assert.ok(archs.has(a), `no ${a} in the last act's spawns`);
  for (const id of GOLD_ENEMIES) {
    const e = ENEMIES[id];
    assert.ok(e, id);
    const v = VOICE[e.archetype];
    assert.ok(v, `${id}: no voice`);
    SFX_OK(v.heard, `${id} warning`);
    SFX_OK(v.death, `${id} last`);
  }
  assert.equal(hitSound('bone', 'wight', 'sabre', 1), 'hit_bone');
  assert.equal(hitSound('armor', 'guardian', 'sabre', 1), 'hit_armor');
  assert.equal(hitSound('gold', 'khan', 'axe', 1.4), 'hit_armor');
  // every cue the dead's and the bosses' minds give is heard
  const cues = new Set<string>();
  for (const f of ['src/game/ai/dead.ts', 'src/game/ai/bosses.ts']) for (const m of SRC(f).matchAll(/cue\(a, ([^)]*)\)/g)) for (const q of m[1].matchAll(/'([a-z_0-9]+)'/g)) cues.add(q[1]);
  for (const c of cues) for (const a of ['wight', 'guardian', 'khan'] as const) SFX_OK(cueSound(c, a), `${a}'s ${c}`);
  assert.equal(cueSound('roar', 'khan'), 'khan_roar');
  return `${GOLD_ENEMIES.map((id) => `${id} (${ENEMIES[id].archetype})`).join(', ')}; cues ${[...cues].join(', ')}`;
});

test('the barrow\'s air: its drone and its score under the mounds, its doors, the ossuary\'s stones, the grille and the niche', () => {
  const game = SRC('src/play/game.ts');
  assert.ok(game.includes("audio.loop('cave_drone', below ?"), 'no drone under the mounds');
  assert.ok(game.includes(": below ? 'dungeon'"), 'no barrow score');
  const door = game.slice(game.indexOf('onDoor: (id) => {'), game.indexOf('onPickup: (p) => {'));
  assert.ok(door.includes("audio.play('door_stone'"), 'a door opens unheard');
  // the Khan tears out of his mound
  assert.ok(game.includes("audio.play('mound_burst', { x: b.x, y: b.y, z: b.z, vol: 1 });"), 'the mound bursts unheard');
  assert.deepEqual(puzzleSound('barrow', 'work'), ['stone_step']);
  assert.deepEqual(puzzleSound('barrow', 'solved'), ['lever', 'door_stone']);
  for (const id of ['circle', 'crags', 'veil', 'barrow']) for (const s of puzzleSound(id, 'solved')) SFX_OK(s, `${id} solved`);
  const pz = SRC('src/play/puzzles.ts');
  assert.ok(pz.includes("this.game.sound?.(id, 'work');") && pz.includes("this.game.sound?.(id, 'solved');"), 'puzzles.ts does not say its parts worked and solved');
  assert.ok(game.includes('sound: (id, what) => puzzleSound(id, what)'), 'game.ts does not hear the puzzles');
});

test('the horn, and the sunrise: the Host\'s horn blown; the Khan\'s fall to the victory; the sun up over the camp', () => {
  assert.equal(JOB_SOUND.sunrise.horn.sfx, 'horn_start');
  assert.ok(SRC('src/play/sunrise.ts').includes("this.emit('horn');"), 'sunrise.ts does not say the horn');
  assert.equal(JOB_SOUND.sunrise.unload.stinger, 'dawn');
  const game = SRC('src/play/game.ts');
  const fall = game.slice(game.indexOf("if (e.def.id !== 'altyn_khan') return;"), game.indexOf("if (e.def.id !== 'altyn_khan') return;") + 300);
  assert.ok(fall.includes("audio.stinger('victory')") && fall.includes("audio.play('gold_shatter'"), 'the Khan falls unheard');
  assert.ok(game.includes("this.fallenT > 0 ? 'victory'"), 'no victory score as he falls');
});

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

function play(theme: ScoreTheme, state: 'gallop' | 'camp' | 'explore_day', secs: number): string[] {
  const { ctx, t } = fakeCtx();
  const keys: string[] = [];
  const host = { ctx, get: (key: string) => { keys.push(key); return { duration: 1.8 } as AudioBuffer; }, want() {} };
  const dir = new MusicDirector(host, (ctx as any).createGain(), (ctx as any).createGain(), (ctx as any).createGain());
  dir.seed = 11;
  dir.setTheme(theme);
  dir.setState(state, state === 'gallop' ? 1 : 0.3);
  for (let s = 0; s < secs; s += 0.05) {
    t.now += 0.05;
    dir.update(0.05);
  }
  return keys;
}

test('the last chase runs to the tune Saule plays at the fire; the gold\'s score while its chapters are under way', () => {
  // the tune: sixteen notes, four a bar, laid whole over four bars
  assert.equal(FIRE_TUNE.flat().length, 16);
  const ft = fireTune(6);
  assert.deepEqual(ft.map((n) => n.d), FIRE_TUNE.flat());
  assert.equal(ft[ft.length - 1].step + ft[ft.length - 1].len, 24);
  assert.ok(SRC('src/audio/music.ts').includes("return { notes: fireTune(spb), inst: 'dombra', bars: 4 };"), 'Saule does not play it at the fire');
  // the chase: from the last ride's start until he is broken, the gallop's score, before the boss's
  const beats = [...SRC('src/play/sunrise.ts').match(/export type SunriseBeat = ([^;]+);/)![1].matchAll(/'([a-z]+)'/g)].map((m) => m[1]);
  assert.deepEqual(beats.filter(lastChase), ['chase', 'ford', 'again', 'bay']);
  const game = SRC('src/play/game.ts');
  const at = game.indexOf(": lastChase(this.endgame.sunrise.beat) ? 'gallop'");
  assert.ok(at > 0 && at < game.indexOf(": boss ? 'boss'"), 'the last chase is not the gallop\'s score');
  // on the gallop the gold's strum plays the fire tune, in order, bar after bar; another act's does not
  const { root, scale } = stateScale('gallop');
  const want = GALLOP_FIRE.flat().map((d) => `m:dombra:${scaleDegree(scale, root, d)}:`);
  const mel = (theme: ScoreTheme): string[] => play(theme, 'gallop', 40).filter((k) => k.startsWith('m:dombra:') && !/^m:dombra:(50|57):/.test(k)).map((k) => k.replace(/\d$/, ''));
  const runs = (ks: string[]): number => {
    let n = 0;
    for (let i = 0; i + want.length <= ks.length; i++) if (want.every((w, j) => ks[i + j] === w)) n++;
    return n;
  };
  const gold = runs(mel('gold'));
  assert.ok(gold >= 3, `the fire tune heard whole ${gold} times in 40 s of the chase`);
  assert.equal(runs(mel('seals')), 0, 'the seals\' gallop plays the fire tune');
  assert.deepEqual(THEMES.gold.kui, FIRE_TUNE, 'the feet pick out another tune');
  // the gold's score while one of its chapters is under way
  assert.deepEqual([...ACTS.gold!], ['ch13_gold', 'ch14_meadow', 'mq_barrow', 'mq_khan']);
  const st = (active: string | null) => (id: string): QuestStatus => (id === active ? 'active' : 'done' as QuestStatus);
  for (const id of ACTS.gold!) assert.equal(actTheme(st(id), scoreTheme(st(id))), 'gold', `${id} under way`);
  assert.equal(actTheme(st(null), scoreTheme(st(null))), 'valley', 'the act done');
  const day = play('gold', 'explore_day', 240).filter((k) => /^m:(flute|dombra):/.test(k));
  assert.ok(day.length > 40, `the gold's day: ${day.length} notes`);
  // every note it plays is one its state has rendered (the day and the chase), and the fire tune's every note is one
  // the camp's dombra has (its other phrases leave the camp's range by a step in every act: the camp's, not the gold's)
  const camp = stateScale('camp');
  for (const d of FIRE_TUNE.flat()) assert.ok(stateKeys('camp').includes(`m:dombra:${scaleDegree(camp.scale, camp.root, d)}:0`), `the fire tune's ${d} is not rendered`);
  for (const state of ['explore_day', 'gallop'] as const) {
    const have = new Set([...stateKeys(state), ...stateKeys('title').filter((k) => /^m:dombra:(50|57):/.test(k))]);
    for (const k of new Set(play('gold', state, 120))) if (/^m:(flute|dombra|kobyz):/.test(k)) assert.ok(have.has(k) || have.has(k.replace(/:(\d)$/, (_m, x) => ':' + (1 - +x))), `gold ${state}: ${k} is not rendered`);
  }
  return `the fire tune whole ${gold} times in 40 s of the chase; the day ${day.length} notes`;
});

console.log(`gold-sound: ${passed} passed`);
