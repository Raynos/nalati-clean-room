// Order 1.11, appendix A item 3: level-9 ghosts at the level-3 horse step. No
// enemy four or more levels over a chapter stands beside that chapter's route.
//
// Each main chapter (the game's own main order and quest table, read through
// window.__game) is walked as the game's bot would walk it: from its giver to
// each step's mark in turn, over the bot's nav (tools/bot/nav.js on the live
// game), above ground. Its enemies are the game's spawn groups that are there
// while the chapter runs: always-on groups, the chapter's own step groups,
// groups after a quest already done, groups behind a flag a step has already
// set; side quests, bounties and happenings are left out. A group's ground is
// its circle; ghost riders ride the ghost path nearest them, end to end
// (src/game/ai/riders.ts), so theirs is that path, read from the game's source
// (src/world/layout.ts, GHOST_PATHS). Beside means within the enemy's own
// aggro distance of the route. Any phase of the day counts. A fault is an
// enemy of level >= the chapter's level + 4 beside its route. V1's second ghost
// path crosses the horse step (src/world/layout.ts:314).
//
// No stand-in: the pass case is the judge's self-test (tests/probes.test.ts).
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { openGame, sessionName, VIEWS } from '../probes/page.mjs';
import { navSource, srcFor } from '../probes/nav.mjs';

export const name = 'overlevel';
/** it judges state only: it may run beside another such check (gate.mjs) */
export const pair = true;
export const item = 'A3';

const OVER = 4;

/** obs: { chapters: [{ id, level, legs, straight }], hits: [{ chapter, level, group, enemy, elevel, gap, near: [x, z] }] } */
export function judge(o) {
  if (!o.chapters || !o.chapters.length) return { ok: false, line: 'no chapter walked' + (o.why ? ': ' + o.why : '') };
  const hits = o.hits.filter((h) => h.elevel >= h.level + OVER);
  if (!hits.length) return { ok: true, line: `no enemy ${OVER} levels over its chapter beside the route, over ${o.chapters.length} chapters` };
  const by = {};
  for (const h of hits) (by[h.chapter] = by[h.chapter] || []).push(h);
  const parts = Object.entries(by).map(([c, hs]) => `${c} (L${hs[0].level}): ${hs.map((h) => `${h.group} ${h.enemy} L${h.elevel} ${h.gap.toFixed(0)} m off at (${h.near.map(Math.round)})`).join(', ')}`);
  return { ok: false, line: `${hits.length} enemy groups ${OVER}+ levels over their chapter beside its route in ${Object.keys(by).length} of ${o.chapters.length} chapters: ${parts.join('; ')}` };
}

export const selfTest = [
  { what: 'enemies at the chapter level', ok: true, obs: { chapters: [{ id: 'mq_a', level: 3 }], hits: [{ chapter: 'mq_a', level: 3, group: 'g', enemy: 'wolf', elevel: 5, gap: 4, near: [0, 0] }] } },
  { what: 'level-9 ghosts at a level-3 step', ok: false, obs: { chapters: [{ id: 'mq_horse', level: 3 }], hits: [{ chapter: 'mq_horse', level: 3, group: 'rim_host', enemy: 'ghost', elevel: 9, gap: 12, near: [130, -110] }] } },
  { what: 'nothing walked', ok: false, obs: { chapters: [], hits: [] } },
];

export async function run(ctx) {
  const url = await ctx.serve();
  const src = srcFor(ctx);
  const nav = await navSource(src);
  const { GHOST_PATHS } = await import(pathToFileURL(join(src, 'src/world/layout.ts')).href);
  const ghostPaths = (GHOST_PATHS || []).map((pts) => pts.map((p) => [p.x, p.z]));
  const page = await openGame(url, { session: sessionName('overlevel'), view: VIEWS.p, query: 'fresh&hour=11' });
  try {
    await page.P.eval(`window.__navText = ${JSON.stringify(nav)}; window.__ghostPaths = ${JSON.stringify(ghostPaths)}; 0`);
    const o = await page.ev(`(async () => {
      const nav = await import(URL.createObjectURL(new Blob([window.__navText], { type: 'text/javascript' })));
      const G = __game, D = G.logic.data;
      const grid = nav.buildSurface(G);
      const pos = (id) => { try { return G.markerPos(id); } catch (e) { return null; } };
      const groupById = Object.fromEntries(D.spawns.map((g) => [g.id, g]));
      const npcAt = (id) => (D.npcs[id] ? pos(D.npcs[id].poi) : null);
      /** a step's mark: its marker, else the first objective's place or person */
      const mark = (s) => {
        if (s.marker) { const g = groupById[s.marker]; if (g && g.room) return null; return pos(s.marker); }
        for (const ob of s.objectives) { if (ob.poi) return pos(ob.poi); if (ob.npc) return npcAt(ob.npc); }
        return null;
      };
      // the route's points, every 4 m
      const dense = (a, b, out) => { const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 4)); for (let i = 1; i <= n; i++) out.push({ x: a.x + (b.x - a.x) * i / n, z: a.z + (b.z - a.z) * i / n }); };
      const order = D.mainOrder;
      const flagsBy = (upto) => { const f = new Set(); for (const id of order.slice(0, upto)) for (const s of D.quests[id].steps) for (const x of [...(s.setOnStart || []), ...(s.setOnDone || [])]) f.add(x); return f; };
      const ghostAt = (x, z) => { let best = null, bd = Infinity; for (const p of window.__ghostPaths) for (const [px, pz] of p) { const d = Math.hypot(px - x, pz - z); if (d < bd) { bd = d; best = p; } } return best; };
      const chapters = [], hits = [];
      let prevEnd = null;
      for (let ci = 0; ci < order.length; ci++) {
        const q = D.quests[order[ci]];
        const before = flagsBy(ci), during = flagsBy(ci + 1);
        const pts = [];
        const start = (q.giver && npcAt(q.giver)) || prevEnd;
        if (start) pts.push(start);
        for (const s of q.steps) { const m = mark(s); if (m) pts.push(m); }
        const route = [];
        let legs = 0, straight = 0;
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i];
          const path = grid.path(a.x, a.z, b.x, b.z);
          legs++;
          if (!path || path.length < 2) { straight++; route.push(a); dense(a, b, route); continue; }
          route.push(path[0]);
          for (let k = 1; k < path.length; k++) dense(path[k - 1], path[k], route);
        }
        if (pts.length) prevEnd = pts[pts.length - 1];
        chapters.push({ id: q.id, level: q.level, legs, straight, points: route.length });
        if (!route.length) continue;
        for (const g of D.spawns) {
          if (g.room) continue;
          if (g.whenStep && g.whenStep.split(':')[0] !== q.id) continue;
          if (g.afterQuest && order.indexOf(g.afterQuest) < 0) continue;
          if (g.afterQuest && order.indexOf(g.afterQuest) >= ci) continue;
          if (g.whenFlag && !during.has(g.whenFlag)) continue;
          if (g.unlessFlag && before.has(g.unlessFlag)) continue;
          const e = D.enemies[g.enemy];
          if (!e) continue;
          const c = g.poi ? pos(g.poi) : { x: g.x ?? 0, z: g.z ?? 0 };
          if (!c) continue;
          const reach = e.aggro ?? 20;
          const patrol = e.archetype === 'ghostRider' ? ghostAt(c.x, c.z) : null;
          let gap = Infinity, near = null;
          for (const r of route) {
            let d;
            if (patrol) { d = Infinity; for (const [px, pz] of patrol) d = Math.min(d, Math.hypot(px - r.x, pz - r.z)); }
            else d = Math.max(0, Math.hypot(c.x - r.x, c.z - r.z) - g.radius);
            if (d < gap) { gap = d; near = [r.x, r.z]; }
          }
          if (gap <= reach) hits.push({ chapter: q.id, level: q.level, group: g.id, enemy: g.enemy, elevel: e.level, gap, near, patrol: !!patrol });
        }
      }
      return { chapters, hits };
    })()`, 240000);
    for (const c of o.chapters) ctx.log?.(`chapter ${JSON.stringify(c)}`);
    for (const h of o.hits) ctx.log?.(`beside ${JSON.stringify(h)}`);
    return judge(o);
  } finally {
    await page.close();
  }
}
