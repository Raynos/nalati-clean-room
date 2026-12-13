// The sound of the opening (docs/V2-BUILD.md order 4.9b): no event of the opening is silent.
//  - each strike, guard and hit of the sabre and the bow on each kind of body the opening has (every wolf, boar and
//    man of the enemy table), and each body's own blow, its warning, its cry and its last;
//  - a step on each ground, on foot and on the horse;
//  - the camp by the hour, and the steppe's own air away from it;
//  - each screen's actions;
//  - what the story tells the player: each such event, emitted on a real bus, is heard (StorySound), or is played by
//    the file the table names;
//  - the score: each state the opening plays is one the director has, and the ride is its beat (corner-sound.test);
//  - every sound named is one the engine makes, so the listening page (listen.ts, built from the same lists) plays it;
//  - the sounds this order made (the man's three, the camp at its work) render: not silent, no sample over -1 dBFS,
//    and the camp's loop has no step at its seam larger than the largest inside it.
// The warnings' twins (each heard warning puts its mark up in the same frame) are tests/fair.test.ts and
// tests/corner-sound.test.ts; this test checks each body of the opening has a warning to give.
// Run: node tests/opening-sound.test.ts

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { LOOP_IDS, MUSIC_STATE_IDS, SFX_IDS, STINGER_IDS, VOICE_IDS, type SfxId, type StingerId } from '../src/audio/audio.ts';
import { renderKey } from '../src/audio/synth/render.ts';
import { Emitter } from '../src/core/events.ts';
import type { Archetype, GameEvents, TimePhase, WeaponClass } from '../src/game/contract.ts';
import { ENEMIES } from '../src/game/data/enemies.ts';
import {
  CAMP_BY_HOUR, CAMP_MUSIC, GUARD_SOUND, OPENING_BODY, SCREEN_SOUND, STEP_SOUND, STORY_SOUND, StorySound, VOICE,
  campAir, campNear, footGround, footSound, hitLayer, hitSound, strikeSound, swingSound, type FootGround,
} from '../src/play/opening-sound.ts';
import { POIS } from '../src/world/layout.ts';

let passed = 0;
function test(name: string, fn: () => string | void): void {
  const line = fn();
  passed++;
  console.log(`ok - ${name}${line ? ': ' + line : ''}`);
}

const SFX = new Set<string>(SFX_IDS);
const made = (id: string | null | undefined, what: string): void => {
  assert.ok(id, `${what}: silent`);
  assert.ok(SFX.has(id), `${what}: ${id} is not a sound the engine makes`);
};

// the opening's bodies, from the enemy table: every wolf, boar and man in it
const BODIES = Object.values(ENEMIES).filter((e) => OPENING_BODY[e.archetype]);
const WEAPONS: WeaponClass[] = ['sabre', 'bow'];
// the blows the enemies' minds strike with (src/game/ai/*.ts strike(a, w, kind, ...)), read from the source
const AI = new URL('../src/game/ai/', import.meta.url).pathname;
const STRIKE_KINDS = [...new Set(readdirSync(AI).filter((f) => f.endsWith('.ts')).flatMap((f) =>
  [...readFileSync(AI + f, 'utf8').matchAll(/strike\(a, w, '([a-z]+)'/g)].map((m) => m[1])))];

test('each kind of body the opening has is in the table', () => {
  const kinds = new Set(BODIES.map((e) => OPENING_BODY[e.archetype]));
  assert.deepEqual([...kinds].sort(), ['boar', 'man', 'wolf']);
  return `${BODIES.length} enemies: ${BODIES.map((e) => e.id).join(', ')}`;
});

test('each body: its warning before a blow, its cry when hurt, its last; every throat sound is a voice', () => {
  for (const e of BODIES) {
    const v = VOICE[e.archetype];
    assert.ok(v, `${e.id}: no voice`);
    for (const k of ['heard', 'hurt', 'death'] as const) {
      made(v[k], `${e.id} ${k}`);
      assert.ok(VOICE_IDS.has(v[k]!), `${e.id} ${k}: ${v[k]} is a throat's sound but not in VOICE_IDS (the voices setting)`);
    }
  }
});

test('each strike, guard and hit of the sabre and the bow on each body', () => {
  let n = 0;
  for (const e of BODIES) {
    for (const cls of WEAPONS) {
      // the player's strike
      made(swingSound(cls, false), `${cls} strike`);
      made(swingSound(cls, true), `${cls} heavy strike`);
      // the blow landing, light and heavy, and on the man's guard
      for (const strength of [0.6, 1.4]) {
        made(hitSound('flesh', e.archetype, cls, strength), `${cls} on ${e.id}`);
        const layer = hitLayer(e.archetype, cls);
        if (layer) made(layer, `${cls} on ${e.id}, under it`);
        n++;
      }
      made(hitSound('flesh', e.archetype, cls, 1, true), `${cls} on ${e.id}'s guard`);
    }
  }
  made(GUARD_SOUND.parry, 'the player parries');
  made(GUARD_SOUND.blocked, 'the player takes it on the guard');
  // the bodies differ: a wolf, a boar's hide and a man's coat do not all sound the same under the sabre
  const sabre = (a: Archetype) => [hitSound('flesh', a, 'sabre', 0.6), hitLayer(a, 'sabre')].join('+');
  assert.equal(new Set([sabre('wolf'), sabre('boar'), sabre('raider')]).size, 3, 'the sabre sounds the same on all three bodies');
  return `${n} hits, each with its strike and guard`;
});

test('each blow the enemies strike is heard', () => {
  assert.ok(STRIKE_KINDS.length >= 5, `read only ${STRIKE_KINDS.length} strike kinds from the minds`);
  for (const k of STRIKE_KINDS) {
    for (const e of BODIES) made(strikeSound(k, e.archetype), `${e.id}'s ${k}`);
  }
  return STRIKE_KINDS.join(', ');
});

test('a step on each ground, on foot and on the horse', () => {
  const grounds = Object.keys(STEP_SOUND) as FootGround[];
  for (const g of grounds) {
    made(footSound(g, false), `a step on ${g}`);
    made(footSound(g, true), `a hoof on ${g}`);
  }
  // the ground is read from the place as the game reads it
  const plain = { deck: false, wade: 0, snow: 0, gravel: 0, rock: 0, road: 0 };
  assert.equal(footGround({ ...plain, deck: true, wade: 1 }), 'wood');
  assert.equal(footGround({ ...plain, wade: 0.4 }), 'water');
  assert.equal(footGround({ ...plain, snow: 0.8, rock: 0.8 }), 'snow');
  assert.equal(footGround({ ...plain, gravel: 0.9 }), 'gravel');
  assert.equal(footGround({ ...plain, rock: 0.9 }), 'stone');
  assert.equal(footGround({ ...plain, road: 0.9 }), 'road');
  assert.equal(footGround(plain), 'grass');
  return grounds.join(', ');
});

test('the camp by the hour, and the steppe away from it', () => {
  const camp = POIS.find((p) => p.id === 'camp')!;
  const phases: TimePhase[] = ['dawn', 'day', 'dusk', 'night'];
  const lines: string[] = [];
  for (const ph of phases) {
    const inside = campAir(ph, campNear(camp.x, camp.z));
    const far = campAir(ph, campNear(camp.x + 400, camp.z));
    assert.ok(inside.camp_life > 0, `the camp is silent at ${ph}`);
    assert.equal(far.camp_life, 0, `the camp is heard 400 m off at ${ph}`);
    // something of the steppe is always under it
    assert.ok(far.birds_day + far.crickets_night > 0, `the steppe is silent at ${ph}`);
    assert.ok(inside.birds_day >= far.birds_day && inside.crickets_night >= far.crickets_night);
    lines.push(`${ph} ${inside.camp_life.toFixed(2)}`);
  }
  // the camp is different by the hour, not one bed at one level
  assert.ok(new Set(phases.map((p) => JSON.stringify(CAMP_BY_HOUR[p]))).size === 4);
  for (const id of ['camp_life', 'birds_day', 'crickets_night', 'fire'] as const) assert.ok(LOOP_IDS.includes(id), `${id}: no such loop`);
  assert.ok((MUSIC_STATE_IDS as readonly string[]).includes(CAMP_MUSIC));
  return 'the camp at its work: ' + lines.join(', ');
});

test('each screen\'s actions', () => {
  for (const [k, id] of Object.entries(SCREEN_SOUND)) made(id, `the screens: ${k}`);
});

test('what the story tells the player is heard, once', () => {
  const bus = new Emitter<GameEvents>();
  const heard: Array<{ sfx?: SfxId; stinger?: StingerId }> = [];
  const story = new StorySound(bus, { play: (sfx) => heard.push({ sfx }), stinger: (stinger) => heard.push({ stinger }) });
  const quest = { id: 'mq_test', kind: 'main', reward: {} } as unknown as GameEvents['quest:started']['quest'];
  const payload: Record<string, unknown> = {
    'quest:started': { quest },
    'quest:step': { quest, step: 1 },
    'quest:progress': { quest, progress: {} },
    'quest:done': { quest },
    'item:gain': { item: { id: 'x' }, count: 1 },
    'tenge:change': { amount: 5, total: 5 },
  };
  const own: string[] = [];
  for (const [ev, s] of Object.entries(STORY_SOUND)) {
    if (s.stinger) assert.ok(STINGER_IDS.includes(s.stinger), `${ev}: ${s.stinger} is no stinger`);
    if (s.sfx) made(s.sfx, ev);
    if (s.by !== 'story') {
      // played where it happens: that file plays it
      const src = readFileSync(new URL('../src/play/' + s.by, import.meta.url).pathname, 'utf8');
      const id = s.stinger ?? s.sfx!;
      assert.ok(src.includes(`'${id}'`), `${ev}: ${s.by} does not play ${id}`);
      continue;
    }
    own.push(ev);
    const n = heard.length;
    story.update(2);
    bus.emit(ev as keyof GameEvents, payload[ev] as never);
    assert.equal(heard.length, n + 1, `${ev}: heard ${heard.length - n} times`);
    const h = heard[n];
    assert.ok(h.sfx === s.sfx && h.stinger === s.stinger, `${ev}: heard ${JSON.stringify(h)}`);
  }
  // a quest done pays its reward in the same step: the stinger is heard, not the reward over it
  const n = heard.length;
  story.update(2);
  bus.emit('quest:done', { quest });
  bus.emit('tenge:change', { amount: 40, total: 45 });
  bus.emit('item:gain', { item: { id: 'x' } as never, count: 1 });
  assert.equal(heard.length, n + 1);
  // money spent is not a reward
  story.update(2);
  bus.emit('tenge:change', { amount: -10, total: 35 });
  assert.equal(heard.length, n + 1);
  story.dispose();
  return own.join(', ');
});

test('the score: each state the opening plays is the director\'s', () => {
  for (const st of ['title', 'camp', 'explore_day', 'explore_dusk', 'explore_night', 'gallop', 'combat'] as const) {
    assert.ok(MUSIC_STATE_IDS.includes(st), `${st}: no such state`);
  }
});

// ---------------------------------------------------------------- the new sounds, rendered

const SR = 24000;
function check(key: string, loop: boolean): string {
  const r = renderKey(key, SR);
  const x = r.ch[0];
  let peak = 0;
  let sum = 0;
  let bigStep = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i];
    assert.ok(Number.isFinite(v), `${key}: not a number at ${i}`);
    peak = Math.max(peak, Math.abs(v));
    sum += v * v;
    if (i > 0) bigStep = Math.max(bigStep, Math.abs(v - x[i - 1]));
  }
  const rms = Math.sqrt(sum / x.length);
  const db = 20 * Math.log10(peak);
  assert.ok(rms > 0.003, `${key}: silent (rms ${rms})`);
  assert.ok(db <= -1, `${key}: peak ${db.toFixed(1)} dBFS, over -1`);
  if (loop) {
    const seam = Math.abs(x[0] - x[x.length - 1]);
    assert.ok(seam <= bigStep, `${key}: a step of ${seam} at the seam, the largest inside ${bigStep}`);
  }
  return `${key} ${(x.length / SR).toFixed(2)} s, peak ${db.toFixed(1)} dBFS`;
}

test('the man\'s three voices and the camp at its work render, clean', () => {
  const lines: string[] = [];
  for (const id of ['man_grunt', 'man_hurt', 'man_fall']) for (const v of [0, 1, 2]) lines.push(check(`s:${id}:${v}`, false));
  lines.push(check('l:camp_life', true));
  return lines.filter((_, i) => i % 3 === 0).join('; ');
});

console.log(`opening-sound: ${passed} passed`);
