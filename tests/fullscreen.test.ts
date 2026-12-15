// The game's own full screen holds Escape for the pause, and the page asks before it is left in play (Jake,
// 2026-12-15: "the camera felt fucked because i couldnt acquire mouse lock"; "all the standard web shit we need to
// turn off"). The REAL Input, src/core/fullscreen.ts and src/core/page-guard.ts on a stand-in page: its full screen,
// its keyboard lock, its history and its leaving are recorded, not a browser's. What a browser does with them (that
// Escape then reaches the page and the mouse stays taken) is Chrome's keyboard lock, and needs real hands to see.
// Run: node tests/fullscreen.test.ts

import assert from 'node:assert/strict';

const calls: string[] = [];
let full: object | null = null;
const doc = Object.assign(new EventTarget(), {
  fullscreenEnabled: true,
  documentElement: {
    requestFullscreen(o: { navigationUI?: string }) {
      calls.push(`request ${o?.navigationUI}`);
      full = doc.documentElement;
      doc.dispatchEvent(new Event('fullscreenchange'));
      return Promise.resolve();
    },
  },
  exitFullscreen() {
    calls.push('exit');
    full = null;
    doc.dispatchEvent(new Event('fullscreenchange'));
    return Promise.resolve();
  },
});
// (a getter, which Object.assign would have read once)
Object.defineProperty(doc, 'fullscreenElement', { get: () => full });
const win = new EventTarget();
const hist = {
  stack: [null as unknown] as unknown[],
  get state() {
    return this.stack[this.stack.length - 1];
  },
  pushState(s: unknown) {
    this.stack.push(s);
  },
  replaceState(s: unknown) {
    this.stack[this.stack.length - 1] = s;
  },
  backs: 0,
  back() {
    this.backs++;
  },
};
const G = globalThis as Record<string, unknown>;
G.document = doc;
G.window = win;
G.history = hist;
G.location = { href: 'http://localhost/', search: '' };
Object.defineProperty(globalThis, 'navigator', {
  value: { getGamepads: () => [], userAgent: 'Macintosh', keyboard: { lock: (c: string[]) => (calls.push(`lock ${c.join(',')}`), Promise.resolve()), unlock: () => calls.push('unlock') } },
  configurable: true,
});

const { Input, BINDABLE } = await import('../src/core/input.ts');
const { escHeld, fullscreenOn, toggleFullscreen, watchFullscreen } = await import('../src/core/fullscreen.ts');
const { guardLeave, leaveArmed, leaveState } = await import('../src/core/page-guard.ts');

let passed = 0;
function test(name: string, fn: () => void | Promise<void>): Promise<void> {
  return Promise.resolve(fn()).then(() => {
    passed++;
    console.log(`ok - ${name}`);
  });
}
const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0));
const input = new Input({ addEventListener() {} } as unknown as HTMLElement);
const key = (code: string, down: boolean): void => (input as unknown as { key(e: unknown, d: boolean): void }).key({ code, repeat: false, target: null, preventDefault() {} }, down);
watchFullscreen();
input.onFull = toggleFullscreen;

await test('Y takes the full screen in its own key event, and Escape is held while it lasts; Y again leaves it and lets Escape go', async () => {
  assert.equal(BINDABLE.find((b) => b.id === 'full')?.key, 'KeyY');
  key('KeyY', true);
  key('KeyY', false);
  await tick();
  assert.ok(fullscreenOn(), 'full screen');
  assert.equal(calls[0], 'request hide');
  assert.ok(calls.includes('lock Escape'), `Escape asked for: ${calls.join(', ')}`);
  const { escHeld: held } = await import('../src/core/fullscreen.ts');
  assert.ok(held || escHeld, 'Escape held');
  // (Escape still pauses: it is the pause's key, read as before)
  key('Escape', true);
  assert.ok(input.hit('pause'), 'Escape is the pause');
  key('Escape', false);
  input.endFrame();
  calls.length = 0;
  key('KeyY', true);
  await tick();
  assert.ok(!fullscreenOn(), 'left');
  assert.ok(calls.includes('exit') && calls.includes('unlock'), calls.join(', '));
});

await test('a full screen the browser ends itself (Escape held two seconds) lets Escape go', async () => {
  key('KeyY', true);
  await tick();
  calls.length = 0;
  full = null;
  doc.dispatchEvent(new Event('fullscreenchange'));
  assert.ok(calls.includes('unlock'), calls.join(', '));
});

await test('the full screen key works in a panel too, and moves with the keys page', async () => {
  input.blocked = true;
  calls.length = 0;
  key('KeyY', true);
  await tick();
  assert.ok(fullscreenOn());
  key('KeyY', false);
  key('KeyY', true);
  await tick();
  assert.ok(!fullscreenOn());
  input.blocked = false;
  input.bindKeys({ full: 'KeyN' });
  calls.length = 0;
  key('KeyY', true);
  key('KeyN', true);
  await tick();
  assert.deepEqual(calls.filter((c) => c.startsWith('request')), ['request hide'], 'N, not Y');
  input.bindKeys({ full: 'KeyY' });
  key('KeyN', true);
  await tick();
});

await test('in play a close asks first, once a key has been pressed in the page; never out of play, with the pointer out, or for his own reload', () => {
  let play = true;
  let backs = 0;
  guardLeave({ inPlay: () => play, onBack: () => backs++ });
  const send = (t: EventTarget, type: string, props: Record<string, unknown> = {}): Event => {
    const e = new Event(type, { cancelable: true });
    Object.defineProperty(e, 'isTrusted', { value: true });
    for (const [k, v] of Object.entries(props)) Object.defineProperty(e, k, { value: v });
    t.dispatchEvent(e);
    return e;
  };
  const leave = (): boolean => send(win, 'beforeunload').defaultPrevented;
  assert.ok(!leave(), 'no key pressed yet (a phone): the close does not ask');
  send(win, 'keydown', { code: 'KeyW', isComposing: false });
  assert.ok(leave(), 'in play: the close asks');
  play = false;
  assert.ok(!leave(), 'out of play: it does not');
  play = true;
  send(doc, 'mouseout', { relatedTarget: null });
  assert.ok(!leave(), 'the pointer out of the page (the toolbar): it does not');
  send(doc, 'mouseover');
  assert.ok(leave());
  send(win, 'keydown', { code: 'KeyR', metaKey: true, isComposing: false });
  assert.ok(!leave(), 'his own reload: it does not');
  assert.ok(leaveArmed({ inPlay: () => true, onBack() {} }, performance.now() + 2000), 'armed again after');
  // the back: one entry pushed over the first
  assert.equal(hist.stack.length, 2);
  hist.stack.pop();
  send(win, 'popstate');
  assert.equal(backs, 1, 'in play the back pauses');
  assert.equal(hist.stack.length, 2, 'and the entry is pushed again');
  assert.equal(leaveState.turned, 1);
  play = false;
  hist.stack.pop();
  send(win, 'popstate');
  assert.equal(hist.backs, 1, 'out of play the back goes on');
});

await test('on a Mac the pause\'s line of keys names the keys as they are: the dodge on V (not Ctrl, beside the Globe key), full screen on Y', async () => {
  const { Menus } = await import('../src/ui/menus.ts');
  const line = (Menus.prototype as unknown as { keysLine(this: unknown): string }).keysLine.call({ d: { input } });
  assert.ok(line.includes('<kbd>V</kbd> dodge'), line);
  assert.ok(line.includes('<kbd>Y</kbd> full screen'), line);
  assert.ok(line.includes('<kbd>WASD</kbd> move'), line);
  assert.ok(!line.includes('Ctrl'), line);
  input.bindKeys({ dodge: 'KeyX' });
  assert.ok((Menus.prototype as unknown as { keysLine(this: unknown): string }).keysLine.call({ d: { input } }).includes('<kbd>X</kbd> dodge'));
});

console.log(`# ${passed} passed`);
