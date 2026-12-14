// Order 1.11, appendix A item 8: right-click aim is a hold. A setting must
// make it a toggle. At the desktop size, the pause panel is opened and its
// settings read: a row whose label speaks of aiming, with a switch. The probe
// turns it on as a player would (a click on the switch), closes the panel and
// clicks the right mouse button twice, each click a press and a release sent
// over the protocol as a mouse sends them. After the first click the rider is
// still aiming (the game's own held('aim')); after the second he is not.
// The mouse is taken as captured (input.locked), as a click on the canvas
// captures it; a browser driven over the protocol cannot grant pointer lock.
// V1 has no such setting, and aim is pressed and released with the button
// (src/core/input.ts:109,172).
//
// The stand-in (--stand-in): a switch "Right-click aims: toggle" added to the
// pause panel and an aim that toggles while it is on, from outside.
import { openGame, sessionName, VIEWS } from '../probes/page.mjs';

export const name = 'aim-toggle';
/** it judges state only: it may run beside another such check (gate.mjs) */
export const pair = true;
export const item = 'A8';

/** obs: { rows: [labels], setting: label | null, turnedOn, afterFirst, afterSecond } */
export function judge(o) {
  if (!o.setting) return { ok: false, line: `no setting makes right-click aim a toggle: the pause panel's settings are ${o.rows.length ? o.rows.map((r) => `"${r}"`).join(', ') : 'none'}` };
  if (!o.turnedOn) return { ok: false, line: `the setting "${o.setting}" did not turn on when clicked` };
  if (!o.afterFirst) return { ok: false, line: `with "${o.setting}" on, a right click (press and release) leaves the rider not aiming` };
  if (o.afterSecond) return { ok: false, line: `with "${o.setting}" on, a second right click does not end the aim` };
  return { ok: true, line: `"${o.setting}" makes right-click aim a toggle: one click aims, the next lets go` };
}

export const selfTest = [
  { what: 'a toggle', ok: true, obs: { rows: ['Look speed', 'Right-click aims: toggle'], setting: 'Right-click aims: toggle', turnedOn: true, afterFirst: true, afterSecond: false } },
  { what: 'no setting', ok: false, obs: { rows: ['Look speed', 'Sound'], setting: null } },
  { what: 'still a hold', ok: false, obs: { rows: ['Aim toggle'], setting: 'Aim toggle', turnedOn: true, afterFirst: false, afterSecond: false } },
];

const STAND_IN = `(() => {
  const G = window.__game, inp = G.input;
  const T = (window.__aimToggle = { on: false });
  new MutationObserver(() => {
    const body = document.querySelector('.pn-sheet .pn-body');
    if (!body || body.querySelector('[data-probe-aim]') || !body.querySelector('.set')) return;
    const row = document.createElement('div');
    row.className = 'set';
    row.innerHTML = '<label>Right-click aims: toggle</label><button class="tg' + (T.on ? ' on' : '') + '" data-probe-aim></button>';
    row.querySelector('button').addEventListener('click', (e) => { T.on = !T.on; e.currentTarget.classList.toggle('on', T.on); e.stopPropagation(); });
    body.insertBefore(row, body.firstChild);
  }).observe(document.body, { childList: true, subtree: true });
  const press = inp.press.bind(inp), release = inp.release.bind(inp);
  inp.press = (b) => { if (b === 'aim' && T.on && inp.down.has('aim')) { release('aim'); return; } press(b); };
  inp.release = (b) => { if (b === 'aim' && T.on) return; release(b); };
})(); 0`;

/** the pause panel's settings: each row's label, whether it has a switch, and whether that is on */
const ROWS = `[...document.querySelectorAll('.pn-sheet .set')].map((r) => {
  const l = r.querySelector('label');
  const sw = r.querySelector('button.tg, input[type=checkbox], .seg button');
  return { label: (l ? l.textContent : r.textContent).trim(), switch: !!sw, on: !!(sw && (sw.classList.contains('on') || sw.checked)) };
})`;

export async function run(ctx) {
  const url = await ctx.serve();
  const page = await openGame(url, { session: sessionName('aim-toggle'), view: VIEWS.d, touch: false, query: 'fresh' });
  try {
    if (ctx.standIn) await page.P.eval(STAND_IN);
    await page.ev('PROBE.start()');
    const rows = await page.ev(`(__game.menus.show('pause'), PROBE.frames(4)).then(() => ${ROWS})`);
    const row = rows.find((r) => /\baim/i.test(r.label) && r.switch);
    const o = { rows: rows.map((r) => r.label), setting: row ? row.label : null, turnedOn: false, afterFirst: false, afterSecond: false };
    if (row) {
      // the switch, clicked where it is on the screen
      const at = await page.P.eval(`(() => {
        const r = [...document.querySelectorAll('.pn-sheet .set')].find((x) => (x.querySelector('label') || x).textContent.trim() === ${JSON.stringify(row.label)});
        const b = r.querySelector('button.tg, input[type=checkbox], .seg button').getBoundingClientRect();
        return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
      })()`);
      await page.P.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: at.x, y: at.y, button: 'left', clickCount: 1 });
      await page.P.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: at.x, y: at.y, button: 'left', clickCount: 1 });
      const after = await page.ev(`PROBE.frames(3).then(() => ${ROWS})`);
      o.turnedOn = !!after.find((r) => r.label === row.label && r.on);
      await page.ev(`(__game.menus.close(), PROBE.frames(4))`);
      const [w, h] = page.view;
      const click = async () => {
        await page.P.eval('__game.input.locked = true');
        await page.P.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: w / 2, y: h / 2, button: 'right', buttons: 2, clickCount: 1 });
        await page.ev('PROBE.frames(4)');
        await page.P.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: w / 2, y: h / 2, button: 'right', buttons: 0, clickCount: 1 });
        return page.ev(`PROBE.frames(4).then(() => __game.input.held('aim'))`);
      };
      o.afterFirst = await click();
      o.afterSecond = await click();
    }
    ctx.log?.(JSON.stringify(o));
    return judge(o);
  } finally {
    await page.close();
  }
}
