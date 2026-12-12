// Order 1.10a, 7.18's first figure: the title inside five seconds, and riding
// inside twenty, on the proxy phone over a line slowed to 10 Mbit/s. A budget,
// not an appendix A fault. The machine and how each figure is read:
// tools/gate/first-load.mjs (one measurement, shared by the four first-load
// checks).
import { judgeTime, measure } from '../first-load.mjs';

export const name = 'first-load';
export const item = null;
export const timeout = 400;
export const alone = true;
export const judge = judgeTime;

export const selfTest = [
  { what: 'title at 2 s, riding at 9 s', ok: true, obs: { slow: { title: 2000, riding: 9000 }, open: { title: 900, riding: 3000 } } },
  { what: 'title at 7 s', ok: false, obs: { slow: { title: 7000, riding: 9000 } } },
  { what: 'riding at 24 s', ok: false, obs: { slow: { title: 4000, riding: 24000 } } },
  { what: 'never riding', ok: false, obs: { slow: { title: 4000, riding: null }, error: 'slow line: no riding' } },
  { what: 'no title', ok: false, obs: { slow: null, error: 'slow line: no title in 60 s' } },
];

export async function run(ctx) {
  return judge(await measure(ctx));
}
