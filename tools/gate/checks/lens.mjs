// Order 1.3, the lens assert, as appendix A item 6's probe (order 1.11): each
// frame, the lens is inside no rock, animal, building or body. It plays the
// scenarios of tools/gate/lens/scenarios.js on the build: a clear ride, the bow
// and the javelin drawn on foot, getting down beside a wall, the three tests
// that it can fail (a lens pushed into a rock, a body and an animal), and a
// talk under cover. Put into the page from outside, so on the control it runs
// on untouched V1, where the talk under cover fails, as A6 says.
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const name = 'lens';
export const item = 'A6';
// its scenarios are staged on the media kit's fixed clock and judged by where the lens is, not when: it runs beside
// another browser check
export const pair = true;

export async function run(ctx) {
  const { lensRun } = await import(pathToFileURL(join(ctx.root, 'tools/gate/lens.mjs')).href);
  const url = await ctx.serve();
  const r = await lensRun({ url, log: ctx.log });
  return { ok: r.ok, line: r.line };
}
