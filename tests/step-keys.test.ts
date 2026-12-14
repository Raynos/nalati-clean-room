// A step names its key (Gate 4, B20: played on keys at a phone's size, the lock was found in the pause panel). The
// logic's line for a step says which bindable thing it asks of the hands (logic.ts ObjectiveLine.verb), and the HUD
// (src/ui/screen/quiet.ts) prints that thing's key beside the line where keys are played:
//   - getting down at the grass: the ease held at a stand (dodge's key);
//   - wolves slain on foot: the next enemy's lock (target);
//   - mounting: the use key; the eagle's mark: the eagle's key;
//   - a talk, a place to reach, a kill from the saddle: nothing.
// Run: node tests/step-keys.test.ts

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Emitter } from '../src/core/events.ts';
import { BINDABLE } from '../src/core/input.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { QUESTS } from '../src/game/data/quests.ts';
import { SAVE_KEY, SAVE_VERSION, createLogic, stepVerb } from '../src/game/logic.ts';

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

/** the logic loaded at a quest's step */
function at(quest: string, step: number) {
  const storage = new MemStorage();
  storage.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION, savedAt: 0, state: { flags: ['unlock:horse'], completions: { mq_arrival: 1 }, quests: { [quest]: { step, counts: {}, done: false } }, active: [quest] } }));
  const logic = createLogic(new Emitter<GameEvents>(), { phase: () => 'day', playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => false }, storage, { seed: 5 });
  assert.ok(logic.load());
  return logic.objectiveLines(quest);
}

test('the wolves\' chapter: down at the grass names the ease, the wolves on foot the lock, the way home nothing', () => {
  const steps = QUESTS.mq_wolves.steps.map((s) => s.objectives.map(stepVerb));
  assert.deepEqual(steps, [['dodge'], ['target'], ['target'], [undefined]]);
  // and the logic's own line carries it
  const down = at('mq_wolves', 0);
  assert.equal(down[0].verb, 'dodge', JSON.stringify(down));
  // every verb a line names, over all the tale's steps, is a thing that can be bound, so it has a key
  const named = new Map<string, number>();
  for (const q of Object.values(QUESTS)) for (const s of q.steps) for (const o of s.objectives) {
    const v = stepVerb(o);
    if (v) named.set(v, (named.get(v) ?? 0) + 1);
  }
  for (const v of named.keys()) assert.ok(BINDABLE.some((b) => b.id === v), v);
  // a talk, a place to reach and a kill from the saddle ask nothing of a line (the prompt names the talk's key)
  assert.equal(stepVerb({ type: 'talk', npc: 'elder' }), undefined);
  assert.equal(stepVerb({ type: 'kill', count: 2, mounted: true }), undefined);
  return [...named].map(([v, n]) => `${v} on ${n} lines`).join(', ');
});

test('the HUD prints the key of a line\'s thing where keys are played, and a phone\'s places carry theirs', () => {
  const q = readFileSync(new URL('../src/ui/screen/quiet.ts', import.meta.url).pathname, 'utf8');
  assert.ok(/this\.input\.keyFor\(l\.verb\)/.test(q), 'the way\'s line does not name its key');
  assert.ok(q.includes("set(root, 'keys', keysOn ? '1' : '0')"), 'the places do not know keys are played');
  assert.ok(q.includes('<kbd class="k"></kbd>'), 'a place has no key cap');
});

console.log(`step-keys: ${passed} passed`);
