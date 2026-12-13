// The song (order 5.10): the journal is Saule's song. A bot plays a save through the main chain with deeds between
// the chapters (a medal, a kokpar, a call kept, a rare brought down, finds and a tune, a side quest), saves, loads it
// in a fresh game, and the song there has a verse for each chapter done and a line for each deed, each in the verse
// of the chapter it was done in, and the horse's firsts in theirs.
// Run: node tests/song.test.ts

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { DATA } from '../src/game/data/index.ts';
import { SAVE_KEY, createLogic } from '../src/game/logic.ts';
import { FIRSTS } from '../src/play/firsts.ts';
import { AFTER, CALL_LINES, CHAPTERS, FIND_LINES, Song } from '../src/play/song.ts';

let passed = 0;
function test(name: string, fn: () => string | void): void {
  const line = fn();
  passed++;
  console.log(`ok - ${name}${line ? ': ' + line : ''}`);
}

class MemStorage {
  map = new Map<string, string>();
  getItem(k: string): string | null { return this.map.get(k) ?? null; }
  setItem(k: string, v: string): void { this.map.set(k, v); }
  removeItem(k: string): void { this.map.delete(k); }
}

function game(storage: MemStorage) {
  const bus = new Emitter<GameEvents>();
  const L = createLogic(bus, { phase: () => 'night', playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => true }, storage, { seed: 5 });
  if (!L.load()) L.reset();
  return { L, bus, song: new Song(L, bus) };
}

/** Play the main chain's next chapter through to its end (the logic's own step, as the debug key does). */
function playChapter(L: ReturnType<typeof game>['L'], id: string): void {
  // (a chapter with no giver, or not yet a link of the chain, is taken up as its own beat takes it up)
  if (!L.progress(id)) L.accept(id);
  for (let k = 0; k < 40 && !(L.completions(id) > 0); k++) L.debugStep(id);
  assert.ok(L.completions(id) > 0, `${id} played through`);
}

test('every chapter of the plan has a verse, and each built one is found by its title', () => {
  assert.equal(CHAPTERS.length, 16);
  for (const c of CHAPTERS) assert.ok(c.verse.length >= 2, `chapter ${c.n} has its verse`);
  const built = CHAPTERS.filter((c) => Object.values(DATA.quests).some((q) => q.title === c.title));
  // (a first whose chapter is not built yet, chapter 14's, is sung into the chapter being made when it is learned)
  for (const f of FIRSTS) if (DATA.quests[f.quest]) assert.ok(CHAPTERS.some((c) => c.title === DATA.quests[f.quest].title), `first ${f.id}: its chapter is in the song`);
  return `${built.length} of 16 built: ${built.map((c) => c.n).join(', ')}`;
});

test('a played save: a verse for each chapter done, and a line for each deed, in the chapter it was done in', () => {
  const storage = new MemStorage();
  const g = game(storage);
  const want: Array<{ ch: number; text: string }> = [];
  const rare = Object.values(DATA.enemies).find((e) => e.tier === 'rare')!;
  const side = Object.values(DATA.quests).find((q) => q.kind === 'side')!;
  const chain = CHAPTERS.map((c) => ({ c, id: g.song.questOf(c.n) })).filter((x) => x.id) as Array<{ c: (typeof CHAPTERS)[number]; id: string }>;
  // the bot plays the chain to the storm (chapter 12), with deeds between
  const upTo = chain.filter((x) => x.c.n <= 12);
  for (const { c, id } of upTo) {
    // a deed or two in each chapter, before it is done
    switch (c.n) {
      case 2:
        g.bus.emit('world:pickup', { kind: 'cache', id: 'cache_1' });
        want.push({ ch: 2, text: FIND_LINES.cache });
        break;
      case 4:
        g.bus.emit('activity:done', { activity: 'race_valley', score: 1, medal: 'gold' });
        want.push({ ch: 4, text: 'You rode the Valley Sprint and took the gold.' });
        g.song.call('hap_wolf_raid', 'whole');
        want.push({ ch: 4, text: CALL_LINES.whole });
        // a call lost is not sung
        g.song.call('hap_stampede', 'over');
        break;
      case 5:
        g.bus.emit('activity:done', { activity: 'kokpar', score: 3, medal: 'silver' });
        want.push({ ch: 5, text: 'You carried the goat over the line in the camp\'s kokpar, and took the silver.' });
        g.bus.emit('world:pickup', { kind: 'tune', id: 'tune_3' });
        want.push({ ch: 5, text: 'A herder on a stone played you a tune I did not know, and now I know it.' });
        break;
      case 8:
        g.bus.emit('enemy:killed', { def: rare, x: 0, y: 0, z: 0, mounted: true, weaponClass: 'bow' });
        want.push({ ch: 8, text: `${rare.name} fell to you, from the saddle.` });
        g.bus.emit('quest:done', { quest: side });
        want.push({ ch: 8, text: `You saw "${side.title}" through.` });
        break;
    }
    playChapter(g.L, id);
  }
  // the same deed twice is one line
  g.bus.emit('world:pickup', { kind: 'cache', id: 'cache_2' });
  g.bus.emit('activity:done', { activity: 'race_valley', score: 1, medal: 'gold' });
  g.L.save();
  // a fresh game from the save
  const h = game(storage);
  assert.ok(storage.getItem(SAVE_KEY));
  const verses = h.song.verses();
  const done = upTo.map((x) => x.c.n);
  for (const n of done) {
    const v = verses.find((x) => x.n === n);
    assert.ok(v && v.done, `chapter ${n} done has its verse`);
    assert.deepEqual(v.verse, CHAPTERS[n - 1].verse);
  }
  for (const v of verses) if (v.done) assert.ok(done.includes(v.n), `no verse for chapter ${v.n}, not played`);
  for (const w of want) {
    const v = verses.find((x) => x.n === w.ch);
    assert.ok(v?.lines.includes(w.text), `chapter ${w.ch} sings "${w.text}"`);
  }
  // the firsts the chain taught are in their chapters' verses
  let firsts = 0;
  for (const f of FIRSTS) {
    if (!h.L.hasFlag('first:' + f.id)) continue;
    const n = h.song.chapterOf(f.quest);
    assert.ok(verses.find((x) => x.n === n)?.lines.includes(f.words), `first ${f.id} in chapter ${n}`);
    firsts++;
  }
  assert.ok(firsts >= 3, 'the whistle, the reins and the water at least');
  const lines = verses.reduce((s, v) => s + v.lines.length, 0);
  assert.equal(lines, want.length + firsts, 'a line a deed, and no more');
  for (const v of verses) console.log(`  ${v.n}. ${v.title}${v.done ? '' : ' (being made)'}: ${v.lines.length} line(s)`);
  return `${done.length} verses, ${want.length} deeds and ${firsts} firsts sung after a reload`;
});

test('once every built chapter is done, what is done goes in the last verse: the summer goes on', () => {
  const g = game(new MemStorage());
  for (const c of CHAPTERS) {
    const id = g.song.questOf(c.n);
    if (id) playChapter(g.L, id);
  }
  assert.equal(g.song.now(), AFTER.n);
  g.bus.emit('activity:done', { activity: 'race_sky', score: 1, medal: 'bronze' });
  const v = g.song.verses().find((x) => x.n === AFTER.n);
  assert.ok(v?.lines.includes('You rode the Sky Circuit and took the bronze.'));
});

console.log(`song: ${passed} ok`);
