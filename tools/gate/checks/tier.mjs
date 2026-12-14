// Order 1.11, appendix A item 17: no phone tier. Two loads, neither with a q=:
//   - `?tier=phone` on a desktop window: the game runs its phone tier;
//   - a phone, emulated through the protocol (402 x 874 at 3, mobile, touch,
//     an iPhone's user agent), with no tier asked: the game gives it the
//     phone tier on its own.
// The tier is the game's own engine.quality (its name, or its tier, is
// 'phone'). V1 has four levels, low to ultra, and a sharp phone gets `high`
// (src/core/engine.ts:16-33,51-61).
//
// No stand-in: the tier is chosen as the engine is built, and a tier that
// does not exist cannot be put in from outside. The pass case is the judge's
// self-test on what a game with the tier reports (tests/probes.test.ts).
import { openGame, sessionName } from '../probes/page.mjs';

export const name = 'tier';
/** it judges state only: it may run beside another such check (gate.mjs) */
export const pair = true;
export const item = 'A17';

const isPhone = (q) => q && (q.name === 'phone' || q.tier === 'phone');

/** obs: { asked: quality on ?tier=phone, phone: quality a phone is given } */
export function judge(obs) {
  const asked = isPhone(obs.asked);
  const given = isPhone(obs.phone);
  const nm = (q) => (q ? q.name + (q.tier && q.tier !== q.name ? '/' + q.tier : '') : 'none');
  if (asked && given) return { ok: true, line: `?tier=phone runs the phone tier, and a phone (402x874 at 3) is given it` };
  const why = [];
  if (!asked) why.push(`?tier=phone runs "${nm(obs.asked)}"`);
  if (!given) why.push(`a phone (402x874 at 3, touch, iPhone) is given "${nm(obs.phone)}"`);
  return { ok: false, line: `no phone tier: ${why.join('; ')}` };
}

export const selfTest = [
  { what: 'the phone tier asked for and given', ok: true, obs: { asked: { name: 'phone' }, phone: { name: 'phone' } } },
  { what: 'four levels and a sharp phone on high', ok: false, obs: { asked: { name: 'high' }, phone: { name: 'high' } } },
  { what: 'asked for but not given', ok: false, obs: { asked: { name: 'phone' }, phone: { name: 'medium' } } },
];

const READ = '({ name: __game.engine.quality.name, tier: __game.engine.quality.tier || null, maxDpr: __game.engine.quality.maxDpr })';

export async function run(ctx) {
  const url = await ctx.serve();
  const obs = {};
  for (const [k, opts] of [
    ['asked', { view: [1440, 900, 1], touch: false, query: 'tier=phone&fresh' }],
    ['phone', { view: [402, 874, 3], touch: true, phone: true, query: 'fresh' }],
  ]) {
    const page = await openGame(url, { session: sessionName('tier-' + k), quality: null, ...opts });
    try {
      obs[k] = await page.P.eval(READ);
      ctx.log?.(`${k}: ${JSON.stringify(obs[k])} at ${await page.P.eval('location.search')}`);
    } finally {
      await page.close();
    }
  }
  return judge(obs);
}
