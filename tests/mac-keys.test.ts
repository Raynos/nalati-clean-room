// On a Mac the dodge begins on V and Option, never on Control: the corner key beside Control is the Globe key, which
// opens the emoji picker and which no page can take (Jake, 2026-12-15). And Command is the browser's: a key pressed
// with it is not the game's, and as Command comes up every held key is let go (macOS sends no keyup for a key let go
// while Command is down).
// Run: node tests/mac-keys.test.ts

import assert from 'node:assert/strict';

const on = { addEventListener() {} };
(globalThis as Record<string, unknown>).window ??= on;
(globalThis as Record<string, unknown>).document ??= on;
Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36' }, configurable: true });

const { Input, BINDABLE, MAC, keyName } = await import('../src/core/input.ts');
type In = InstanceType<typeof Input>;

let stopped = 0;
function key(inp: In, code: string, down: boolean, extra: Record<string, unknown> = {}): void {
  (inp as unknown as { key(e: unknown, d: boolean): void }).key({ code, repeat: false, target: null, preventDefault() { stopped++; }, ...extra }, down);
}
const make = (): In => new Input(on as unknown as HTMLElement);

assert.equal(MAC, true, 'a Mac by its user agent');
assert.equal(BINDABLE.find((b) => b.id === 'dodge')?.key, 'KeyV', 'the dodge begins on V');
assert.equal(keyName('AltLeft'), 'Option', 'Alt is read as Option');

// V and Option are the dodge on foot and the ease in the saddle; Control is nothing
for (const code of ['KeyV', 'AltLeft']) {
  const inp = make();
  key(inp, code, true);
  assert.ok(inp.held('dodge') && inp.held('ease'), `${code} is the dodge and the ease`);
  key(inp, code, false);
  assert.ok(!inp.held('dodge') && !inp.held('ease'), `${code} let go`);
}
{
  const inp = make();
  key(inp, 'ControlLeft', true);
  assert.equal(inp.down.size, 0, 'Control presses nothing to begin with');
  // a player can still put the dodge on it
  inp.bindKeys({ dodge: 'ControlLeft' });
  key(inp, 'ControlLeft', true);
  assert.ok(inp.held('dodge') && inp.held('ease'), 'Control, once the dodge is put on it');
}

// Command and a key: not the game's, and the browser's answer is left to it
{
  const inp = make();
  stopped = 0;
  key(inp, 'KeyR', true, { metaKey: true });
  assert.ok(!inp.held('whistle'), 'Command and R does not whistle');
  assert.equal(stopped, 0, 'Command and R is left to the browser (reload)');
  key(inp, 'KeyR', true);
  assert.ok(inp.held('whistle'), 'R alone whistles');
  assert.equal(stopped, 1, "R alone: the browser's answer is stopped");
}

// Command coming up lets every held key go
{
  const inp = make();
  key(inp, 'KeyW', true);
  key(inp, 'ShiftLeft', true);
  inp.update();
  assert.equal(inp.moveY, 1, 'walking ahead');
  key(inp, 'MetaLeft', true);
  key(inp, 'MetaLeft', false);
  inp.update();
  assert.equal(inp.moveY, 0, 'Command let go: the way is let go');
  assert.ok(!inp.held('sprint'), 'and the run');
}

// a held key's repeats are stopped too (Tab would walk the focus), and Escape is never stopped
{
  const inp = make();
  stopped = 0;
  key(inp, 'Tab', true, { repeat: true });
  key(inp, 'Space', true, { repeat: true });
  assert.equal(stopped, 2, 'repeats of Tab and Space are stopped');
  stopped = 0;
  key(inp, 'Escape', true);
  assert.equal(stopped, 0, 'Escape is left to the browser');
  assert.ok(inp.hit('pause'), 'and still pauses');
}

// a refused ask for the mouse ends nothing until a browser has refused three times and never once given it
{
  const inp = make();
  (inp as unknown as { refused(): void }).refused();
  assert.equal(inp.noLock, false, 'one refusal: the next click asks again');
  assert.equal(inp.wantsLock, true, 'and the picture says to click');
  (inp as unknown as { refused(): void }).refused();
  (inp as unknown as { refused(): void }).refused();
  assert.equal(inp.noLock, true, 'three refusals and never given: the mouse looks by dragging');
  const had = make();
  had.everLocked = true;
  for (let i = 0; i < 5; i++) (had as unknown as { refused(): void }).refused();
  assert.equal(had.noLock, false, 'a browser that has given the mouse once is never taken for one that will not');
}

console.log('mac-keys: ok');
