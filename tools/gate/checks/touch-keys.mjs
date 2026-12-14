// Order 1.11, appendix A item 14: key names on a phone. On a phone (402 x 874,
// touch), a finger on the screen first (a real touch, sent over the protocol),
// then one stray key event (a volume key, as a phone's own buttons or a
// keyboard cover send it). The game's prompts must stay touch prompts:
//   - its "last device was touch" flag (input.touch, which picks the thumbs'
//     guide over the key list and the touch aim cone) still says touch;
//   - the pause panel shows the thumbs' guide, not the key list.
// V1 clears the flag on any key event (src/core/input.ts:87).
//
// The stand-in (--stand-in): a key that is not one of the game's keys leaves
// the flag as it was, put on the input from outside.
import { openGame, sessionName, VIEWS } from '../probes/page.mjs';

export const name = 'touch-keys';
/** it judges state only: it may run beside another such check (gate.mjs) */
export const pair = true;
export const item = 'A14';

/** obs: { touched, afterKey, guide, keyList } */
export function judge(o) {
  if (!o.touched) return { ok: false, line: 'the touch did not land: the game never read a touch' };
  const why = [];
  if (!o.afterKey) why.push('the game now reads the last device as a keyboard (input.touch false)');
  if (!o.guide || o.keyList) why.push(`the pause panel shows ${o.keyList ? 'the key list' : 'no thumbs\' guide'}`);
  return why.length
    ? { ok: false, line: `after a touch, one stray key (${o.key}): ${why.join('; ')}` }
    : { ok: true, line: `after a touch, one stray key (${o.key}) leaves touch prompts: the flag says touch, the pause panel shows the thumbs' guide` };
}

export const selfTest = [
  { what: 'touch kept', ok: true, obs: { key: 'AudioVolumeUp', touched: true, afterKey: true, guide: true, keyList: false } },
  { what: 'the flag cleared', ok: false, obs: { key: 'AudioVolumeUp', touched: true, afterKey: false, guide: true, keyList: false } },
  { what: 'key names in the panel', ok: false, obs: { key: 'AudioVolumeUp', touched: true, afterKey: true, guide: false, keyList: true } },
  { what: 'no touch landed', ok: false, obs: { key: 'AudioVolumeUp', touched: false, afterKey: false, guide: false, keyList: false } },
];

const STAND_IN = `(() => {
  const inp = window.__game.input;
  const GAME = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyC', 'ControlLeft', 'AltLeft', 'KeyV',
    'KeyE', 'KeyQ', 'KeyR', 'KeyF', 'KeyH', 'Digit1', 'Digit2', 'Digit3', 'KeyM', 'KeyI', 'KeyB', 'KeyJ', 'KeyL', 'Escape', 'KeyP']);
  const key = inp.key.bind(inp);
  inp.key = (e, down) => { const t = inp.touch; key(e, down); if (!GAME.has(e.code)) inp.touch = t; };
})(); 0`;

const KEY = 'AudioVolumeUp';

export async function run(ctx) {
  const url = await ctx.serve();
  const page = await openGame(url, { session: sessionName('touch-keys'), view: VIEWS.p, touch: true, query: 'fresh' });
  try {
    if (ctx.standIn) await page.P.eval(STAND_IN);
    await page.ev('PROBE.start()');
    await page.P.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    // a tap in the look zone (right half, upper part of the screen), as a thumb lands to look
    const [w, h] = page.view;
    const pt = { x: Math.round(w * 0.75), y: Math.round(h * 0.3), id: 1 };
    await page.P.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt] });
    await page.ev('PROBE.frames(3)');
    await page.P.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const touched = await page.ev('PROBE.frames(3).then(() => __game.input.touch)');
    await page.key(KEY);
    const afterKey = await page.ev('PROBE.frames(3).then(() => __game.input.touch)');
    const panel = await page.ev(`(__game.menus.show('pause'), PROBE.frames(4)).then(() => {
      const pn = document.querySelector('.pn-sheet');
      const vis = (el) => !!el && !el.hidden && getComputedStyle(el).display !== 'none' && el.getClientRects().length > 0;
      return { guide: vis(pn && pn.querySelector('.thumbs')), keyList: vis(pn && pn.querySelector('.keys')) };
    })`);
    const o = { key: KEY, touched, afterKey, ...panel };
    ctx.log?.(JSON.stringify(o));
    return judge(o);
  } finally {
    await page.close();
  }
}
