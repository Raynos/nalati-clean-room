// Order 1.11, appendix A item 10: a bought coat does not show. The two coats
// the valley sells, of two colours (the smith's blue quilted shapan, the
// trader's white felt one), are bought through the game's own buy() (the purse
// is filled first, from outside, as staging) and put on through its own
// equip(), one after the other, at level 8 (V1's ?level). After each, the
// rider's body is read from the scene: every mesh under the player's body, its
// vertex colours summed and its material's own colours (a tint). A coat on the body changes
// the body, so the two must read as two different bodies. V1 builds the
// rider once in a blue coat and never looks at the coat slot again
// (src/play/game.ts:161,625-628, src/actors/humanoid.ts:814).
//
// The stand-in (--stand-in): on each change of gear, the body's mesh is given
// the colours of the game's own body built for the coat's look, from outside.
import { openGame, sessionName, VIEWS } from '../probes/page.mjs';

export const name = 'coat';
export const item = 'A10';

/** [vendor, coat]: every coat a vendor sells in V1, each a different look */
const COATS = [['smith', 'coat_quilted'], ['trader', 'coat_felt']];

/** obs: [{ coat, bought, worn, body }] */
export function judge(obs) {
  const notWorn = obs.filter((o) => !o.bought || !o.worn);
  if (obs.length < 2) return { ok: false, line: 'fewer than two coats tried' };
  if (notWorn.length) return { ok: false, line: `could not buy and put on: ${notWorn.map((o) => `${o.coat} (${o.why || (o.bought ? 'not equipped' : 'not bought')})`).join(', ')}` };
  const bodies = new Set(obs.map((o) => o.body));
  return bodies.size === obs.length
    ? { ok: true, line: `each bought coat is on the body: ${obs.map((o) => o.coat).join(', ')} make ${obs.length} different bodies` }
    : { ok: false, line: `a bought coat is not on the body: ${obs.map((o) => o.coat).join(', ')} bought and worn, and the body reads the same ${obs.length - bodies.size + 1} times` };
}

export const selfTest = [
  { what: 'three coats, three bodies', ok: true, obs: [{ coat: 'a', bought: true, worn: true, body: 'x' }, { coat: 'b', bought: true, worn: true, body: 'y' }, { coat: 'c', bought: true, worn: true, body: 'z' }] },
  { what: 'three coats, one body', ok: false, obs: [{ coat: 'a', bought: true, worn: true, body: 'x' }, { coat: 'b', bought: true, worn: true, body: 'x' }, { coat: 'c', bought: true, worn: true, body: 'x' }] },
  { what: 'not bought', ok: false, obs: [{ coat: 'a', bought: false, worn: false, body: 'x', why: 'Not enough tenge' }, { coat: 'b', bought: true, worn: true, body: 'y' }] },
];

const STAND_IN = `(() => {
  const G = window.__game, P = G.player;
  G.bus.on('gear:change', () => {
    const c = G.logic.equipped('coat');
    if (!c || !c.look) return;
    const fresh = new P.human.constructor(c.look, G.engine);
    P.human.mesh.geometry = fresh.mesh.geometry;
  });
})(); 0`;

/** the rider's body as the scene draws it: vertex colours and material colours of every mesh under it */
const BODY = `(() => {
  const out = [];
  const root = __game.player.human.root;
  root.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    const at = (o.geometry && o.geometry.attributes) || {};
    const c = at.color || at.aColor || Object.entries(at).find(([k]) => /colou?r/i.test(k))?.[1];
    let r = 0, g = 0, b = 0;
    if (c) for (let i = 0; i < c.count; i++) { r += c.getX(i); g += c.getY(i); b += c.getZ(i); }
    const mats = [];
    const m = o.material;
    if (m) {
      if (m.color) mats.push(m.color.getHexString());
      // its own colours (a tint, a colour), not the sky's and fog's it shares with every surface
      if (m.uniforms) for (const [k, u] of Object.entries(m.uniforms)) {
        if (!/tint|colou?r/i.test(k) || /sun|amb|fog|sky/i.test(k) || !u || !u.value) continue;
        const v = u.value;
        mats.push(k + ':' + (v.isColor ? v.getHexString() : v.toArray ? v.toArray().map((x) => x.toFixed(3)).join(',') : String(v)));
      }
    }
    out.push([o.name || o.type, c ? c.count : 0, r.toFixed(1), g.toFixed(1), b.toFixed(1), mats.join(',')].join('/'));
  });
  return out.sort().join(' | ');
})()`;

export async function run(ctx) {
  const url = await ctx.serve();
  const page = await openGame(url, { session: sessionName('coat'), view: VIEWS.p, query: 'fresh&level=8' });
  try {
    if (ctx.standIn) await page.P.eval(STAND_IN);
    await page.ev('PROBE.start()');
    const obs = [];
    for (const [vendor, coat] of COATS) {
      const o = await page.ev(`(async () => {
        const L = __game.logic;
        if (L.tenge < 3000) L.addTenge(3000 - L.tenge);
        const r = L.buy('${vendor}', '${coat}');
        const bought = !!(r && r.ok) || L.count('${coat}') > 0;
        if (bought) L.equip('${coat}');
        await PROBE.frames(20);
        const worn = (L.equipped('coat') || {}).id === '${coat}' || L.equipped('coat') === L.data.items['${coat}'];
        return { coat: '${coat}', bought, worn, why: r && r.reason, body: ${BODY} };
      })()`);
      ctx.log?.(`${coat}: bought ${o.bought} worn ${o.worn} ${o.why || ''} body ${o.body.slice(0, 300)}`);
      obs.push(o);
    }
    return judge(obs);
  } finally {
    await page.close();
  }
}
