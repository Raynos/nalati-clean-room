// Order 1.11, appendix A item 9: Escape closes one panel a press. One real
// press of Escape (sent over the protocol as a keyboard sends it) must leave
// nothing open: no panel, no conversation, no shop, and not the pause panel
// either. Three openings, each on its own fresh page at the desktop size:
//   - the bag, opened as the I key opens it;
//   - a conversation with the smith;
//   - the smith's shop, opened from his conversation.
// V1 closes the top one and its Escape is also the pause key, so the pause
// panel opens behind it (src/core/input.ts:64, src/ui/menus.ts:343,
// src/play/game.ts:1004).
//
// The stand-in (--stand-in): an Escape that closes everything and goes no
// further, put on the window from outside.
import { openGame, sessionName, VIEWS } from '../probes/page.mjs';

export const name = 'escape';
/** it judges state only: it may run beside another such check (gate.mjs) */
export const pair = true;
export const item = 'A9';

/** obs: [{ what, before: {...open}, after: {...open} }]; open: { panel, talk, shop } */
export function judge(obs) {
  const left = (o) => [o.panel ? `the ${o.panel} panel` : '', o.talk ? 'a conversation' : '', o.shop ? 'the shop' : ''].filter(Boolean);
  const unopened = obs.filter((o) => !left(o.before).length);
  if (!obs.length) return { ok: false, line: 'nothing was opened' };
  if (unopened.length) return { ok: false, line: `could not open: ${unopened.map((o) => o.what).join(', ')}` };
  const bad = obs.filter((o) => left(o.after).length);
  return bad.length
    ? { ok: false, line: `one Escape leaves something open in ${bad.length} of ${obs.length}: ${bad.map((o) => `${o.what} -> ${left(o.after).join(' and ')}`).join('; ')}` }
    : { ok: true, line: `one Escape closes everything: ${obs.map((o) => o.what).join(', ')}` };
}

export const selfTest = [
  { what: 'all closed', ok: true, obs: [{ what: 'the bag', before: { panel: 'bag' }, after: {} }, { what: 'the shop', before: { panel: 'shop', shop: true }, after: {} }] },
  { what: 'the pause panel opens behind', ok: false, obs: [{ what: 'the bag', before: { panel: 'bag' }, after: { panel: 'pause' } }] },
  { what: 'nothing could be opened', ok: false, obs: [{ what: 'the bag', before: {}, after: {} }] },
];

const OPEN = `({ panel: __game.menus.open || '', talk: !!__game.director.dialogue, shop: !!__game.director.shop })`;
const OPENINGS = [
  ['the bag', `__game.menus.show('bag')`],
  ['a conversation', `__game.director.talkTo('smith')`],
  ['the shop', `(__game.director.talkTo('smith'), __game.director.choose('vendor'))`],
];

const STAND_IN = `(() => {
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Escape') return;
    const G = window.__game, m = G.menus, d = G.director;
    if (!m.open && !d.dialogue && !d.shop) return;
    for (let i = 0; i < 4 && m.open && m.open !== 'name'; i++) m.close();
    d.queue.length = 0;
    if (d.shop) d.closeShop();
    while (d.dialogue) d.close();
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
})(); 0`;

export async function run(ctx) {
  const url = await ctx.serve();
  const obs = [];
  for (const [what, open] of OPENINGS) {
    const page = await openGame(url, { session: sessionName('escape'), view: VIEWS.d, touch: false, query: 'fresh' });
    try {
      if (ctx.standIn) await page.P.eval(STAND_IN);
      await page.ev('PROBE.start()');
      // beside the smith, so his conversation is not left by walking off
      await page.ev(`(() => { const G = __game, sp = G.markerPos(G.logic.data.npcs.smith.poi); return PROBE.place(sp.x + 2.5, sp.z + 2.5); })()`);
      await page.P.eval(open);
      const before = await page.ev(`PROBE.frames(10).then(() => ${OPEN})`);
      await page.key('Escape');
      const after = await page.ev(`PROBE.frames(10).then(() => ${OPEN})`);
      ctx.log?.(`${what}: before ${JSON.stringify(before)} after ${JSON.stringify(after)}`);
      obs.push({ what, before, after });
    } finally {
      await page.close();
    }
  }
  return judge(obs);
}
