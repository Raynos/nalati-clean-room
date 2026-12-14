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
  // three loads: the median is judged, so one slow title among three passes, and two fail
  { what: 'titles 4.8, 6.2, 4.9 s (median 4.9 s)', ok: true, obs: { slow: { title: 4800, riding: 9000 }, slows: [{ title: 4800, riding: 9000 }, { title: 6200, riding: 9500 }, { title: 4900, riding: 9100 }] } },
  { what: 'titles 4.8, 6.2, 5.6 s (median 5.6 s)', ok: false, obs: { slow: { title: 4800, riding: 9000 }, slows: [{ title: 4800, riding: 9000 }, { title: 6200, riding: 9500 }, { title: 5600, riding: 9100 }] } },
  { what: 'riding 9 s, never, never', ok: false, obs: { slow: { title: 3000, riding: 9000 }, slows: [{ title: 3000, riding: 9000 }, { title: 3000, riding: null }, { title: 3100, riding: null }], error: 'slow line, load 2: no riding' } },
];

export async function run(ctx) {
  return judge(await measure(ctx));
}
