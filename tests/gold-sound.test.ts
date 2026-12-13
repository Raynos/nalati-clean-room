// The sound of the gold (stage 8; the jobs' part of 8.9a, "as 4.9b, for chapters 13 to 16"): no event a chapter's
// job tells the game without a sound. Each job's events are read from its source (gold.ts chapter 13, meadow.ts
// chapter 14, sunrise.ts chapter 16's end, forty.ts the Forty, snow.ts The Leopard and the Snow): every literal it
// says, every beat it says as it begins ('done:<what>' as one ends), and the numbered waves and layings; each has a
// row in act-sound.ts JOB_SOUND that the engine makes, ActSound plays it, and endgame-job.ts hands the events over.
// Run: node tests/gold-sound.test.ts

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SFX_IDS, type SfxId } from '../src/audio/audio.ts';
import { ActSound, JOB_SOUND } from '../src/play/act-sound.ts';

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

console.log(`gold-sound: ${passed} passed`);
