// The burst and the ease on each of the four screens (order 2.5), for
// tools/replay/line-gait.mjs: V1's HUD and the three candidates behind
// ?layout=1, 2 and 3. On each a horse is held at a canter on the feel
// machines' lane and the screen's own burst and ease are touched where they
// are drawn, by touches through the DevTools Input domain: under the gallop
// the burst asks for the gallop, at the gallop it is the burst, and the ease
// brings him back to a canter.
import { openPage } from '../fixtures/fixture.mjs';

export const SCREENS = ['V1', 'Felt', 'Brass', 'Tack'];
const BURST_COST = 34;
const f1 = (v) => v.toFixed(1);

/** the page side: the horse at a canter on the lane, where a verb's place is drawn, and what the horse holds now */
const PAGE = `
window.__lg = {
  // n frames of the fixed clock, then the pump is held: nothing runs while the machine reads or touches
  frames(n) { return new Promise((ok) => { const H = window.__media, old = H.post; let k = n; H.post = (f) => { if (old) old(f); if (--k <= 0) { H.post = old; H.freeze(); ok(f); } }; H.thaw(); }); },
  setup() {
    window.__media.freeze();
    const g = window.__game, L = g.logic;
    for (let i = 0; i < 200 && L.questState('mq_horse') !== 'done'; i++) L.debugStep();
    g.steed.name = 'Aqboz';
    L.setBlob('horse.name', 'Aqboz');
    const d = g.director;
    d.queue.length = 0;
    if (d.session || d.dialogue) d.close();
    d.queue.length = 0;
    g.menus.close();
    g.combat.enc.clear();
    // and none is brought back: a blow in passing is no part of this ride
    g.combat.enc.scan = () => {};
    const x = 100, z = 0, yaw = Math.PI / 2, p = g.player, s = g.steed, y = g.world.ground(x, z);
    if (p.mounted) p.dismount();
    p.teleport(x, y + 0.1, z, yaw);
    p.yaw = yaw;
    g.rig.yaw = yaw + Math.PI;
    Object.assign(s, { x, y, z, yaw, speed: 0, visible: true });
    p.mount();
    g.input.script = { moveY: 1 };
  },
  place(verb) {
    const h = window.__game.hud;
    const el = h.pad ? h.pad[verb === 'ease' ? 'dodge' : 'burst'].el : (h.keys.find((k) => k.verb === verb) || {}).el;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), shown: r.width > 0 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none', hit: !!top && (top === el || el.contains(top)) };
  },
  now() { const s = window.__game.steed; return { speed: Math.abs(s.speed), wind: s.stamina, max: s.maxStamina, holding: s.holding, burst: s.burstT > 0, cap: s.cap }; },
};0`;

/** one screen: the burst touched under the gallop, the burst touched at the gallop, the ease touched; { ok, text } */
export async function screen(base, layout, session) {
  const page = await openPage(base, session, 'fresh' + (layout ? '&layout=' + layout : ''));
  const { P } = page;
  try {
    await P.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await P.eval(PAGE);
    await P.eval('window.__lg.setup()');
    const frames = (n) => page.ev('window.__lg.frames(' + n + ')', 60000);
    const now = () => P.eval('window.__lg.now()');
    const touch = async (verb) => {
      const at = await P.eval('window.__lg.place(' + JSON.stringify(verb) + ')');
      if (!at || !at.shown || !at.hit) throw new Error('the place of the ' + verb + ' is not on the screen (' + JSON.stringify(at) + ')');
      await P.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: at.x, y: at.y, id: 7, radiusX: 4, radiusY: 4, force: 1 }] });
      await frames(4);
      await P.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await frames(2);
      return at;
    };
    await frames(150);
    const canter = await now();
    const b1 = await touch('burst');
    const asked = await now();
    await frames(170);
    const gallop = await now();
    await touch('burst');
    const burst = await now();
    await frames(60);
    const surging = await now();
    const e1 = await touch('ease');
    await frames(120);
    const eased = await now();
    const ok = Math.abs(canter.speed - 8.6) < 0.05 && !canter.holding && asked.holding && asked.wind === canter.wind && gallop.speed > 14.7 && gallop.wind === gallop.max
      && burst.burst && Math.abs(gallop.wind - burst.wind - BURST_COST) < 1e-6 && surging.speed > 16.5 && !eased.holding && Math.abs(eased.speed - 8.6) < 0.05 && !page.errors.length;
    const name = SCREENS[layout] + (layout ? ' (?layout=' + layout + ')' : ' (the HUD with no ?layout)');
    return {
      ok,
      text: (ok ? 'pass' : 'FAIL') + ' screens, ' + name + ': at a canter (' + f1(canter.speed) + ' m/s) its burst, touched at (' + b1.x + ', ' + b1.y + '), asked for the gallop '
        + '(held: ' + asked.holding + '; ' + f1(gallop.speed) + ' m/s, wind ' + f1(gallop.wind) + ' of ' + f1(gallop.max) + '); touched again it was the burst (wind ' + f1(burst.wind) + ', ' + f1(surging.speed) + ' m/s a second on); '
        + 'its ease, touched at (' + e1.x + ', ' + e1.y + '), brought him back to a canter (' + f1(eased.speed) + ' m/s, held: ' + eased.holding + ')' + (page.errors.length ? '; page error: ' + page.errors[0] : ''),
    };
  } finally {
    await page.close();
  }
}
