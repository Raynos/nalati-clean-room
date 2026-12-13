// The end and the credits (order 8.4a). Done when a test finds every line of docs/CREDITS.md on the screen: the
// roll the game shows (src/ui/screen/credits.ts creditsHtml, fed the file by src/ui/credits-md.ts), read as the
// player reads it (its text, tags gone), holds every line of the file, each table row cell by cell. Over it,
// Saule's song as it stands at the end. And the roll is wired: after the last card, and from the title.
// Run: node tests/credits.test.ts

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { SAVE_KEY, SAVE_VERSION, createLogic } from '../src/game/logic.ts';
import { CHAPTERS, Song } from '../src/play/song.ts';
import { titleHtml } from '../src/ui/screen/title.ts';
import { cells, creditsHtml, isRule, plain } from '../src/ui/screen/credits.ts';

const SRC = (p: string): string => readFileSync(new URL('../' + p, import.meta.url).pathname, 'utf8');
let passed = 0;
function test(name: string, fn: () => void): void {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}
class MemStorage {
  map = new Map<string, string>();
  getItem(k: string): string | null { return this.map.get(k) ?? null; }
  setItem(k: string, v: string): void { this.map.set(k, v); }
  removeItem(k: string): void { this.map.delete(k); }
}
/** What the screen says: the roll's text, its tags gone and its entities read. */
const screen = (html: string): string =>
  html.replace(/<br\/?>/g, '\n').replace(/<[^>]+>/g, '\n').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');

test('every line of docs/CREDITS.md is on the screen, each table row cell by cell', () => {
  const md = SRC('docs/CREDITS.md');
  const text = screen(creditsHtml(md, []));
  let lines = 0;
  for (const line of md.split('\n')) {
    if (!line.trim() || isRule(line)) continue;
    lines++;
    const parts = line.trim().startsWith('|') ? cells(line) : [plain(line)];
    for (const p of parts) assert.ok(text.includes(p), `on the screen: ${p.slice(0, 80)}`);
  }
  assert.ok(lines >= 20, `${lines} lines`);
  console.log(`# ${lines} lines of docs/CREDITS.md found`);
});

test('the roll is over Saule\'s song: each chapter done has its verse', () => {
  const bus = new Emitter<GameEvents>();
  const storage = new MemStorage();
  const probe = createLogic(bus, { phase: () => 'day', playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => false }, new MemStorage(), { seed: 1 });
  // the summer done: every main chapter
  const completions: Record<string, number> = {};
  for (const q of Object.values(probe.data.quests)) if (q.kind === 'main') completions[q.id] = 1;
  storage.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION, savedAt: 0, state: { level: 15, completions, flags: ['game:complete'] } }));
  const L = createLogic(bus, { phase: () => 'day', playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => false }, storage, { seed: 1 });
  assert.ok(L.load());
  const song = new Song(L, bus);
  const verses = song.verses();
  assert.ok(verses.filter((v) => v.done).length >= 12, `${verses.length} verses`);
  const text = screen(creditsHtml(SRC('docs/CREDITS.md'), verses));
  assert.ok(text.includes('Saule\'s song'));
  for (const v of verses) {
    assert.ok(text.includes(v.title), v.title);
    for (const l of v.verse) assert.ok(text.includes(l), l);
  }
  assert.ok(CHAPTERS.length >= 16);
  song.dispose();
});

test('the roll is wired: the game hands it the file and the song, after the last card and from the title', () => {
  assert.ok(/docs\/CREDITS\.md\?raw/.test(SRC('src/ui/credits-md.ts')));
  const game = SRC('src/play/game.ts');
  assert.ok(/creditsOf = \(\) => creditsHtml\(CREDITS_MD, this\.song\.verses\(\)\)/.test(game));
  assert.ok(/showCredits\(/.test(game), 'after the last card');
  assert.ok(/\['Your name', calledName\(L\)\], \['Riders at the horn', String\(hornRiders\(L\)\)\]/.test(game), 'the summer\'s tally');
  assert.ok(titleHtml(null).includes('data-a="credits"') && titleHtml({ level: 15, where: 'Aq Bulaq' }).includes('data-a="credits"'), 'the title opens them');
  assert.ok(/b\.dataset\.a === 'credits'/.test(SRC('src/ui/front.ts')));
});

console.log(`credits: ${passed} passed`);
