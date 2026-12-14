// Order 1.11, appendix A item 4: the tracker points into the cliff. On the
// Coiling Dragon climb, the horse chapter's two walking steps (to the Rim of
// the Sky, then across to the Horse-Master's yurt on the Sky Meadow), the
// rider is put down on foot at each bend of the climb's road and the HUD's
// tracker read: the quest mark it shows (its minimap mark, which the compass
// and distance follow). The way to go is the route the game's own bot would
// walk from there to the step's goal (tools/bot/nav.js over the live game: its
// ground, water, colliders and the horse's brink rule), taken 12 m along. The
// tracker must point within 60 degrees of it at every bend. V1's tracker is a
// straight line to the goal, with no waymark on the switchback
// (src/play/game.ts:722-743).
//
// No stand-in: a stand-in tracker would be the probe's own route. The pass
// case is the judge's self-test (tests/probes.test.ts).
import { openGame, sessionName, VIEWS } from '../probes/page.mjs';
import { navSource, srcFor } from '../probes/nav.mjs';

export const name = 'tracker';
/** it judges state only: it may run beside another such check (gate.mjs) */
export const pair = true;
export const item = 'A4';

const LIMIT = 60;
const AHEAD = 12;
/** the Coiling Dragon climb's road bends (src/world/layout.ts, road 'sky'), by the step walked there */
const SPOTS = [
  ['mq_horse:0', [[21, -140], [44, -128], [66, -104], [84, -82]]],
  ['mq_horse:1', [[112, -84], [98, -84], [88, -108], [76, -134], [86, -152], [104, -140], [120, -122]]],
];

/** obs: [{ step, at: [x, z], tracker: [x, z] | null, way: [x, z] | null, goal }] */
export function judge(obs) {
  if (!obs.length) return { ok: false, line: 'no spot was read' };
  const ang = (o) => {
    const a = Math.atan2(o.tracker[0] - o.at[0], o.tracker[1] - o.at[1]);
    const b = Math.atan2(o.way[0] - o.at[0], o.way[1] - o.at[1]);
    let d = Math.abs(a - b) % (2 * Math.PI);
    if (d > Math.PI) d = 2 * Math.PI - d;
    return (d * 180) / Math.PI;
  };
  const lost = obs.filter((o) => !o.tracker || !o.way);
  if (lost.length) return { ok: false, line: `no ${lost[0].tracker ? 'route' : 'tracker'} at ${lost.map((o) => `${o.step} (${o.at})`).join(', ')}` };
  const rows = obs.map((o) => ({ ...o, d: ang(o) }));
  const bad = rows.filter((o) => o.d > LIMIT);
  const worst = rows.reduce((m, o) => (o.d > m.d ? o : m), rows[0]);
  return bad.length
    ? { ok: false, line: `the tracker points more than ${LIMIT} degrees off the way to go at ${bad.length} of ${rows.length} bends of the Coiling Dragon: ${bad.map((o) => `${o.step} at (${o.at}) ${o.d.toFixed(0)} deg`).join('; ')}` }
    : { ok: true, line: `the tracker points within ${LIMIT} degrees of the way to go at all ${rows.length} bends of the Coiling Dragon (worst ${worst.d.toFixed(0)} deg)` };
}

export const selfTest = [
  { what: 'along the route', ok: true, obs: [{ step: 's', at: [0, 0], tracker: [10, 10], way: [5, 7] }, { step: 's', at: [0, 0], tracker: [0, 10], way: [3, 8] }] },
  { what: 'into the cliff', ok: false, obs: [{ step: 's', at: [88, -108], tracker: [150, -150], way: [103, -91] }] },
  { what: 'no route', ok: false, obs: [{ step: 's', at: [0, 0], tracker: [10, 10], way: null }] },
];

export async function run(ctx) {
  const url = await ctx.serve();
  const nav = await navSource(srcFor(ctx));
  const page = await openGame(url, { session: sessionName('tracker'), view: VIEWS.p, query: 'fresh&hour=11' });
  try {
    await page.P.eval(`window.__navText = ${JSON.stringify(nav)}; 0`);
    const obs = await page.ev(`(async () => {
      const nav = await import(URL.createObjectURL(new Blob([window.__navText], { type: 'text/javascript' })));
      const G = __game;
      const grid = nav.buildSurface(G);
      const out = [];
      for (const [step, spots] of ${JSON.stringify(SPOTS)}) {
        PROBE.toStep(step);
        const q = step.split(':')[0];
        const goal = G.markerPos(G.logic.markerFor(q));
        for (const [x, z] of spots) {
          await PROBE.place(x, z);
          await PROBE.frames(40);
          const p = G.player.pos;
          const m = G.hs.markers.find((k) => k.kind === 'quest');
          const path = goal ? grid.path(p.x, p.z, goal.x, goal.z) : null;
          let way = null;
          if (path && path.length > 1) {
            // ${AHEAD} m along the route
            let left = ${AHEAD}, a = { x: p.x, z: p.z };
            for (const b of path.slice(1)) {
              const d = Math.hypot(b.x - a.x, b.z - a.z);
              if (d >= left) { way = [a.x + (b.x - a.x) * left / d, a.z + (b.z - a.z) * left / d]; break; }
              left -= d; a = b; way = [b.x, b.z];
            }
          }
          out.push({ step, at: [Math.round(p.x), Math.round(p.z)], tracker: m ? [m.x, m.z] : null, way: way && way.map((v) => Math.round(v * 10) / 10), goal: goal && [goal.x, goal.z] });
        }
      }
      return out;
    })()`, 180000);
    for (const o of obs) ctx.log?.(JSON.stringify(o));
    return judge(obs);
  } finally {
    await page.close();
  }
}
