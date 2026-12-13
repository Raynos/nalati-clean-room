// Order 4.7a: the settings: what is kept, how an older build's are read, how they reach the input; and the save's
// second copy and its file.
// Run: node tests/settings.test.ts

import assert from 'node:assert/strict';

const on = { addEventListener() {}, style: { setProperty() {} }, classList: { toggle() {} } };
(globalThis as Record<string, unknown>).window ??= on;
(globalThis as Record<string, unknown>).document ??= on;

const { Input, BINDABLE } = await import('../src/core/input.ts');
const { DEFAULT_PREFS, OTHER_WAY, applyPrefs, prefsJson, readPrefs } = await import('../src/ui/settings.ts');
const { createLogic, SAVE_KEY } = await import('../src/game/logic.ts');
const { SAVE_BACKUP_KEY } = await import('../src/game/saves.ts');
const { Emitter } = await import('../src/core/events.ts');

let passed = 0;
const test = (name: string, fn: () => void): void => {
  fn();
  passed++;
  console.log('ok - ' + name);
};

type In = InstanceType<typeof Input>;
const make = (): In => new Input(on as unknown as HTMLElement);
const key = (inp: In, code: string, down: boolean): void =>
  (inp as unknown as { key(e: unknown, d: boolean): void }).key({ code, repeat: false, target: null, preventDefault() {} }, down);
/** the way a key moves the rider, as the frame reads it */
const moves = (inp: In, code: string): [number, number] => {
  key(inp, code, true);
  inp.update();
  const m: [number, number] = [inp.moveX, inp.moveY];
  key(inp, code, false);
  inp.update();
  return m;
};
/** whether a key presses a button this frame */
const presses = (inp: In, code: string, b: Parameters<In['hit']>[0]): boolean => {
  key(inp, code, true);
  const hit = inp.held(b);
  key(inp, code, false);
  inp.update();
  return hit;
};

test('nothing kept reads as the defaults; anything spoiled is its default', () => {
  assert.deepEqual(readPrefs(null), { ...DEFAULT_PREFS, keys: {} });
  const r = readPrefs({ music: 'loud', lookPad: 99, buttons: 'huge', text: 3, gfx: 'ultra', keys: { up: 'Key W!', jump: 7 } });
  assert.equal(r.music, 1);
  assert.equal(r.lookPad, 2.2, 'a look speed is held to its range');
  assert.equal(r.buttons, 'normal');
  assert.equal(r.text, 'normal');
  assert.equal(r.gfx, 'auto');
  assert.deepEqual(r.keys, {}, 'a key that is no key is dropped');
});

test("an older build's settings are read: one look speed, one volume, invert, aim and the graphics", () => {
  const r = readPrefs({ look: 1.5, inv: true, aim: true, vol: 0.4, gfx: 'low' });
  assert.equal(r.lookTouch, 1.5);
  assert.equal(r.lookMouse, 1.5);
  assert.equal(r.invert, true);
  assert.equal(r.aimToggle, true);
  for (const v of [r.music, r.sound, r.voices, r.world]) assert.equal(v, 0.4);
  assert.equal(r.gfx, 'low');
});

test('what is kept reads back as it was, and still carries the older names', () => {
  const j = JSON.parse(JSON.stringify(prefsJson(OTHER_WAY))) as Record<string, unknown>;
  assert.deepEqual(readPrefs(j), OTHER_WAY);
  assert.equal(j.look, OTHER_WAY.lookTouch);
  assert.equal(j.inv, true);
  assert.equal(j.gfx, 'low');
});

test('every setting the other way reaches the input, the sound and the lens; and comes back', () => {
  const inp = make();
  let vols: unknown = null, shake: boolean | null = null;
  applyPrefs(OTHER_WAY, { input: inp, volumes: (v) => (vols = v), shake: (s) => (shake = s) });
  const s = inp.settings;
  assert.equal(s.invertY, true);
  assert.equal(s.aimToggle, true);
  assert.equal(s.leftHanded, true);
  assert.equal(s.pad, OTHER_WAY.lookPad);
  assert.ok(Math.abs(s.touch - 0.0062 * OTHER_WAY.lookTouch) < 1e-9);
  assert.deepEqual(vols, { music: 0.3, sfx: 0.4, voice: 0.5, ambience: 0.6 });
  assert.equal(shake, false);
  // the four ways on I J K L; W no longer moves
  assert.deepEqual(moves(inp, 'KeyI'), [0, 1]);
  assert.deepEqual(moves(inp, 'KeyJ'), [-1, 0]);
  assert.deepEqual(moves(inp, 'KeyK'), [0, -1]);
  assert.deepEqual(moves(inp, 'KeyL'), [1, 0]);
  assert.deepEqual(moves(inp, 'KeyW'), [0, 0]);
  assert.equal(presses(inp, 'KeyX', 'jump'), true, 'jump moved to X');
  assert.equal(presses(inp, 'Space', 'jump'), false, 'and is off Space');
  assert.equal(presses(inp, 'KeyU', 'quests'), true, 'the song moved to U (J went to a way)');
  assert.equal(presses(inp, 'KeyT', 'interact'), true, 'what the world asks moved to T');
  assert.equal(presses(inp, 'Escape', 'pause'), true, 'Escape stays the pause');
  assert.equal(inp.keyFor('up'), 'I');
  // and back where they began
  applyPrefs(DEFAULT_PREFS, { input: inp });
  assert.deepEqual(moves(inp, 'KeyW'), [0, 1]);
  assert.equal(presses(inp, 'Space', 'jump'), true);
  assert.equal(presses(inp, 'KeyJ', 'quests'), true);
  assert.equal(inp.settings.leftHanded, false);
  for (const b of BINDABLE) assert.equal(inp.binds[b.id], b.key, `${b.id} back on its key`);
});

test('a key given to one thing is taken from the other; Escape cannot be given', () => {
  const inp = make();
  inp.bindKeys({ jump: 'KeyE' });
  assert.equal(inp.keyFor('jump'), 'E');
  assert.equal(inp.keyFor('use'), '', 'E is no longer what the world asks');
  assert.equal(presses(inp, 'KeyE', 'jump'), true);
  assert.equal(presses(inp, 'KeyE', 'interact'), false);
  inp.bindKeys({ jump: 'Escape' });
  assert.equal(inp.keyFor('jump'), 'E', 'Escape is the pause alone');
  inp.bindKeys({ pause: 'KeyP' });
  assert.equal(inp.keyFor('pause'), 'Esc', 'and the pause stays on it');
});

// ---------------------------------------------------------------- the save's second copy and its file

class Mem {
  m = new Map<string, string>();
  getItem(k: string): string | null {
    return this.m.has(k) ? (this.m.get(k) as string) : null;
  }
  setItem(k: string, v: string): void {
    this.m.set(k, v);
  }
  removeItem(k: string): void {
    this.m.delete(k);
  }
}
const world = { phase: () => 'day' as const, playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => false };
const logic = (store: Mem) => createLogic(new Emitter() as never, world as never, store, { seed: 3 });

test('each save keeps the one before as its second copy; a spoiled save is put back from it', () => {
  const st = new Mem();
  const a = logic(st);
  a.addTenge(50);
  a.save();
  assert.equal(st.getItem(SAVE_BACKUP_KEY), null, 'the first save has none before it');
  a.addTenge(25);
  a.save();
  const second = JSON.parse(st.getItem(SAVE_BACKUP_KEY) as string) as { state: { tenge: number } };
  assert.equal(second.state.tenge, 15 + 50, 'the second copy is the save before');
  st.setItem(SAVE_KEY, '{"v":');
  const b = logic(st);
  assert.equal(b.load(), true, 'a spoiled save is read from its second copy');
  assert.equal(b.tenge, 15 + 50);
  st.removeItem(SAVE_KEY);
  const c = logic(st);
  assert.equal(c.load(), true, 'a save gone is read from its second copy');
  c.reset();
  assert.equal(st.getItem(SAVE_BACKUP_KEY), null, 'a new journey takes the second copy too');
});

test('a journey written to a file is read into another storage; this page then saves nothing over it', () => {
  const st = new Mem();
  const a = logic(st);
  a.addTenge(120);
  a.setFlag('file_probe');
  const text = a.exportSave() as string;
  assert.ok(text && JSON.parse(text).nalati === 'nalati-journey');
  const other = new Mem();
  const b = logic(other);
  b.addTenge(5);
  b.save();
  assert.deepEqual(b.importSave('{"hello":1}'), { ok: false, why: 'the file is not a journey' });
  assert.equal(b.importSave('not json').ok, false);
  assert.equal(b.importSave(text.replace('"v":', '"v":9e9,"x":')).why, 'a newer game wrote it');
  assert.deepEqual(b.importSave(text), { ok: true, why: '' });
  assert.equal(b.save(), false, 'the page that read it does not save over it');
  assert.equal(JSON.parse(other.getItem(SAVE_BACKUP_KEY) as string).state.tenge, 20, 'what was there is the second copy');
  const c = logic(other);
  assert.equal(c.load(), true);
  assert.equal(c.tenge, 135);
  assert.equal(c.hasFlag('file_probe'), true);
});

console.log(`# ${passed} passed`);
