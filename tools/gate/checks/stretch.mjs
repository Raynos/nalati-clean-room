// QA A1 (2026-12-13), the stretch watch: each frame, no skinned body's bone
// spreads or shrinks past 1.3 times its rest length. It plays the scenarios of
// tools/gate/stretch/scenarios.js on the build (the joust's two rides, a
// gallop by the herds, and a body stretched on purpose, which must be caught).
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const name = 'stretch';
/** it judges state only: it may run beside another such check (gate.mjs) */
export const pair = true;

export async function run(ctx) {
  const { stretchRun } = await import(pathToFileURL(join(ctx.root, 'tools/gate/stretch.mjs')).href);
  const url = await ctx.serve();
  const r = await stretchRun({ url, log: ctx.log });
  return { ok: r.ok, line: r.line };
}
