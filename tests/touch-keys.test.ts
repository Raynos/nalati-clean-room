// Appendix A item 14: a stray key after a touch keeps touch prompts; a desktop
// keyboard used for play still switches prompts to key names.
// Run: node tests/touch-keys.test.ts

import assert from 'node:assert/strict';

const on = { addEventListener() {} };
(globalThis as Record<string, unknown>).window ??= on;
(globalThis as Record<string, unknown>).document ??= on;

const { Input, PLAY_KEYS } = await import('../src/core/input.ts');

function make(): InstanceType<typeof Input> {
  return new Input(on as unknown as HTMLElement);
}
function key(inp: InstanceType<typeof Input>, code: string, down: boolean): void {
  (inp as unknown as { key(e: unknown, d: boolean): void }).key({ code, repeat: false, target: null, preventDefault() {} }, down);
}

// a phone: after a touch, stray keys leave the last device as touch
for (const code of ['AudioVolumeUp', 'AudioVolumeDown', 'MediaPlayPause', 'ShiftLeft', 'ShiftRight', 'ControlLeft', 'AltLeft', 'MetaLeft', 'Tab', 'KeyZ']) {
  const inp = make();
  inp.touch = true;
  key(inp, code, true);
  key(inp, code, false);
  assert.equal(inp.touch, true, `${code} after a touch must keep touch prompts`);
}

// a key released after a touch (held from before) does not switch either
{
  const inp = make();
  inp.touch = true;
  key(inp, 'KeyW', false);
  assert.equal(inp.touch, true, 'a keyup alone keeps touch prompts');
}

// a desktop: a movement or action key switches prompts to keys
for (const code of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'Space', 'KeyE', 'KeyQ', 'Digit1', 'Escape']) {
  const inp = make();
  inp.touch = true;
  key(inp, code, true);
  assert.equal(inp.touch, false, `${code} must switch prompts to keys`);
}

// the list itself: movement plus every bound non-modifier key
assert.ok(!PLAY_KEYS.has('ShiftLeft') && !PLAY_KEYS.has('AudioVolumeUp'));
assert.ok(PLAY_KEYS.has('KeyW') && PLAY_KEYS.has('KeyM') && PLAY_KEYS.has('KeyP'));

console.log('touch-keys: stray keys keep touch prompts; play keys switch to keys');
