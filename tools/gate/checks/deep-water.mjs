// Order 1.11, appendix A item 15: rescued from deep water. The Lake of the
// Sleeping Sky is the valley's deepest water, 2.8 m near (-186, -194). The
// rider is put down there on foot, by the game's own teleport, and stands
// still for ten game seconds with no input. No rescue may come: the game's
// rescue (the unstuck watch putting him on open ground) is counted from
// outside, and so is any jump of more than 3 m between two frames. The depth
// is read from the game (world.wade) and must be over 2.5 m, or the check has
// the wrong place. V1's watch fires after 3 s of standing in water over the
// head (src/play/unstuck.ts:157-160, HOLD.water).
//
// The stand-in (--stand-in): the watch's water rescue dropped, from outside.
import { openGame, sessionName, VIEWS } from '../probes/page.mjs';

export const name = 'deep-water';
/** it judges state only: it may run beside another such check (gate.mjs) */
export const pair = true;
export const item = 'A15';

const SPOT = { x: -186, z: -194 };
const SECS = 10;

/** obs: { depth, rescues: [{ kind, t }], jumps, secs } */
export function judge(o) {
  if (!(o.depth > 2.5)) return { ok: false, line: `the lake is ${(o.depth ?? 0).toFixed(2)} m deep at (${SPOT.x}, ${SPOT.z}), not over 2.5 m: the wrong place` };
  if (!(o.secs >= SECS)) return { ok: false, line: `only ${o.secs} s were played` };
  const n = o.rescues.length + o.jumps;
  return n
    ? { ok: false, line: `standing still ${o.secs} s in ${o.depth.toFixed(2)} m of the Lake of the Sleeping Sky brought ${o.rescues.length} rescue${o.rescues.length === 1 ? '' : 's'}${o.rescues.length ? ` (${o.rescues.map((r) => `${r.kind} at ${r.t.toFixed(1)} s`).join(', ')})` : ''}${o.jumps ? `, ${o.jumps} jump${o.jumps === 1 ? '' : 's'} over 3 m` : ''}` }
    : { ok: true, line: `standing still ${o.secs} s in ${o.depth.toFixed(2)} m of the Lake of the Sleeping Sky brought no rescue` };
}

export const selfTest = [
  { what: 'no rescue', ok: true, obs: { depth: 2.8, rescues: [], jumps: 0, secs: 10 } },
  { what: 'the water rescue at 3 s', ok: false, obs: { depth: 2.8, rescues: [{ kind: 'water', t: 3.02 }], jumps: 1, secs: 10 } },
  { what: 'the wrong place', ok: false, obs: { depth: 0.4, rescues: [], jumps: 0, secs: 10 } },
];

const STAND_IN = `(() => {
  const u = window.__game.unstuck;
  const up = u.update.bind(u);
  u.update = (dt, s) => { const r = up(dt, s); return r && r.kind === 'water' ? null : r; };
})(); 0`;

export async function run(ctx) {
  const url = await ctx.serve();
  const page = await openGame(url, { session: sessionName('deep-water'), view: VIEWS.p, query: 'fresh&hour=11' });
  try {
    if (ctx.standIn) await page.P.eval(STAND_IN);
    const o = await page.ev(`(async () => {
      const G = __game;
      await PROBE.start();
      const depth = G.world.wade(${SPOT.x}, ${SPOT.z});
      const rescues = [];
      let t = 0, jumps = 0;
      const rescue = G.rescue.bind(G);
      G.rescue = (r) => { rescues.push({ kind: r.kind, t }); return rescue(r); };
      await PROBE.place(${SPOT.x}, ${SPOT.z}, 0);
      G.input.script = null;
      let last = PROBE.where();
      for (let f = 0; f < ${SECS * 60}; f++) {
        await PROBE.frames(1);
        t += 1 / 60;
        const p = PROBE.where();
        if (Math.hypot(p.x - last.x, p.z - last.z) > 3) jumps++;
        last = p;
      }
      return { depth, rescues, jumps, secs: Math.round(t), end: last };
    })()`, 300000);
    ctx.log?.(JSON.stringify(o));
    return judge(o);
  } finally {
    await page.close();
  }
}
