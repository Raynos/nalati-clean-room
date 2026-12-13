// The hands (docs/V2-BUILD.md 7.16, order 2.11a): the real Input, by keys, by a pad and by the looking thumb.
// Each line of the table reaches the game as the same button however it came: what the keys press, what each of
// a pad's buttons presses on foot and in the saddle, the taps and holds of Q and Y, the right stick's look, the
// left stick's edge on foot, and a flick of the looking thumb. The game's side of each (what the button does)
// is shown in the running game by tools/hands/hands.mjs on a phone, on keys and on a pad.
// Run: node tests/hands.test.ts

import assert from 'node:assert/strict';

const on = { addEventListener() {} };
type Pad = { connected: boolean; buttons: Array<{ pressed: boolean; value?: number }>; axes: number[] };
let pad: Pad | null = null;
Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => (pad ? [pad] : []) }, configurable: true });
const G = globalThis as Record<string, unknown>;
G.window = on;
G.document = on;
const { Input, HOLD_S, PLAY_KEYS } = await import('../src/core/input.ts');
type Btn = Parameters<InstanceType<typeof Input>['press']>[0];

let now = 0;
function make(): InstanceType<typeof Input> {
  const i = new Input(on as unknown as HTMLElement);
  i.clock = () => now;
  return i;
}
const key = (inp: InstanceType<typeof Input>, code: string, down: boolean): void =>
  (inp as unknown as { key(e: unknown, d: boolean): void }).key({ code, repeat: false, target: null, preventDefault() {} }, down);
/** one frame: what the game would read as hit() this frame */
function frame(inp: InstanceType<typeof Input>, dt = 1 / 60): Set<Btn> {
  now += dt;
  inp.update();
  const hit = new Set(inp.pressed);
  inp.endFrame();
  return hit;
}
const newPad = (): Pad => ({ connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] });

let n = 0;
function test(name: string, fn: () => void): void {
  fn();
  n++;
  console.log('ok - ' + name);
}

test('keys: every line of the table that is one key presses its verb', () => {
  const table: Array<[string, Btn[]]> = [
    ['Digit1', ['move']], ['ControlLeft', ['dodge', 'ease']], ['KeyC', ['crouch']], ['Space', ['jump']], ['ShiftLeft', ['sprint', 'burst']],
    ['KeyR', ['whistle']], ['KeyE', ['interact']], ['KeyH', ['potion']], ['KeyF', ['eagle']], ['KeyG', ['gesture']], ['Tab', ['target']],
    ['KeyM', ['map']], ['KeyB', ['bag']], ['KeyJ', ['quests']], ['Escape', ['pause']],
  ];
  for (const [code, want] of table) {
    const inp = make();
    key(inp, code, true);
    const hit = frame(inp);
    for (const b of want) assert.ok(hit.has(b), `${code} presses ${b}`);
    assert.ok(want.every((b) => inp.held(b)), `${code} held holds ${want.join(', ')}`);
    key(inp, code, false);
    frame(inp);
    assert.ok(want.every((b) => !inp.held(b)), `${code} let go lets go`);
  }
});

test('keys: Q tapped is the stance, Q held the weapon wheel (blade for bow), once', () => {
  const inp = make();
  key(inp, 'KeyQ', true);
  assert.equal(frame(inp).size, 0, 'nothing as Q goes down');
  key(inp, 'KeyQ', false);
  const tap = frame(inp);
  assert.ok(tap.has('stance') && !tap.has('swap'), 'a tap is the stance');
  key(inp, 'KeyQ', true);
  const seen: Btn[] = [];
  for (let t = 0; t < HOLD_S + 0.3; t += 1 / 60) seen.push(...frame(inp));
  key(inp, 'KeyQ', false);
  seen.push(...frame(inp));
  assert.deepEqual(seen, ['swap'], 'a hold is the wheel, once, and no stance as it comes up');
  assert.ok(PLAY_KEYS.has('KeyQ') && PLAY_KEYS.has('KeyG') && !PLAY_KEYS.has('Tab'), 'Q and G are play keys; Tab, like a modifier, is not');
});

test('a pad: each button presses its verb on foot and in the saddle (the standard mapping)', () => {
  const both: Array<[number, Btn[]]> = [[2, ['interact']], [5, ['move']], [6, ['aim', 'block']], [7, ['attack', 'fire']], [8, ['menu']], [9, ['pause']],
    [11, ['target']], [12, ['eagle']], [13, ['whistle']], [14, ['potion']], [15, ['gesture']]];
  for (const saddle of [false, true]) {
    const rows: Array<[number, Btn[]]> = [...both, [0, saddle ? ['burst'] : ['jump']], [1, saddle ? ['ease'] : ['dodge']]];
    for (const [i, want] of rows) {
      const inp = make();
      inp.saddle = saddle;
      pad = newPad();
      frame(inp);
      pad.buttons[i].pressed = true;
      const hit = frame(inp);
      assert.ok(want.every((b) => hit.has(b)), `button ${i} ${saddle ? 'in the saddle' : 'on foot'} presses ${want.join(', ')} (got ${[...hit].join(', ')})`);
      assert.ok(inp.pad && inp.padLast, 'the pad is the device');
      for (let k = 0; k < 30; k++) frame(inp);
      assert.ok(want.every((b) => inp.held(b)), `button ${i} held holds`);
      pad.buttons[i].pressed = false;
      frame(inp);
      assert.ok(want.every((b) => !inp.held(b)), `button ${i} let go lets go`);
      pad = null;
    }
  }
  // a trigger read by its value alone
  const inp = make();
  pad = newPad();
  frame(inp);
  pad.buttons[7].value = 0.8;
  assert.ok(frame(inp).has('attack'), 'RT by its value is the strike');
  pad = null;
});

test('a pad: Y tapped is the stance, held the wheel', () => {
  const inp = make();
  pad = newPad();
  frame(inp);
  pad.buttons[3].pressed = true;
  frame(inp);
  pad.buttons[3].pressed = false;
  assert.ok(frame(inp).has('stance'));
  pad.buttons[3].pressed = true;
  const seen: Btn[] = [];
  for (let t = 0; t < HOLD_S + 0.3; t += 1 / 60) seen.push(...frame(inp));
  pad.buttons[3].pressed = false;
  seen.push(...frame(inp));
  assert.deepEqual(seen, ['swap']);
  pad = null;
});

test('a pad: the right stick looks; the left stick\'s edge is a run on foot and not in the saddle', () => {
  const inp = make();
  pad = newPad();
  frame(inp);
  pad.axes[2] = 1;
  let x = 0;
  for (let k = 0; k < 60; k++) {
    now += 1 / 60;
    inp.update();
    x += inp.lookX;
    inp.endFrame();
  }
  assert.ok(x > 2 && x < 3.2, `a second at full right turns about 2.6 rad (${x.toFixed(2)})`);
  pad.axes[2] = 0;
  pad.axes[1] = -1;
  frame(inp);
  assert.ok(inp.held('sprint') && inp.moveY > 0.99, 'on foot the stick at its edge is a run');
  inp.saddle = true;
  frame(inp);
  assert.ok(!inp.held('sprint'), 'in the saddle its edge is a canter, not the rim (order 2.5)');
  pad = null;
  frame(inp);
});

test('the looking thumb: a flick is the next enemy, a slow look is not', () => {
  const inp = make();
  const pe = (type: string, x: number, y: number, t: number): void => {
    const self = inp as unknown as Record<string, (e: unknown) => void>;
    const e = { pointerType: 'touch', pointerId: 7, clientX: x, clientY: y, timeStamp: t, type, button: 0 };
    if (type === 'pointerdown') self.pdown(e);
    else if (type === 'pointermove') self.pmove(e);
    else self.pup(e);
  };
  G.window = { innerWidth: 402, innerHeight: 874, addEventListener() {} };
  pe('pointerdown', 300, 300, 1000);
  pe('pointermove', 340, 300, 1060);
  pe('pointerup', 390, 300, 1120);
  assert.ok(frame(inp).has('target'), 'a 90 px flick in 120 ms');
  pe('pointerdown', 300, 300, 2000);
  pe('pointermove', 340, 300, 2300);
  pe('pointerup', 390, 300, 2600);
  assert.ok(!frame(inp).has('target'), 'the same sweep over 600 ms is a look');
  G.window = on;
});

delete G.window;
delete G.document;
console.log(`hands: ${n} of ${n}: keys, a pad and the looking thumb press the table's verbs`);
