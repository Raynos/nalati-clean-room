// Order 1.10a, 7.18's third figure: page memory stays under 1,200 MB (the page's
// renderer and GPU process footprints, as the operating system counts them).
// The machine: tools/gate/first-load.mjs.
import { judgeMemory, measure } from '../first-load.mjs';

export const name = 'first-load-memory';
export const item = null;
export const timeout = 400;
export const alone = true;
export const judge = judgeMemory;

const run1 = (memory) => ({ memory, memoryAt: 'riding', renderer: memory * 0.6, gpu: memory * 0.4, memoryHow: 'footprint', heap: 150e6 });
export const selfTest = [
  { what: '1000 MB', ok: true, obs: { slow: run1(1000e6), open: run1(1000e6) } },
  { what: '1300 MB on the open line', ok: false, obs: { slow: run1(420e6), open: run1(1300e6) } },
  { what: 'not read', ok: false, obs: { slow: { title: 3000 }, error: 'slow line: no riding' } },
  // three loads of the slowed line: the median is judged, so one full collection late among three passes, and two fail
  { what: '1108, 1225, 1150 MB (median 1150 MB)', ok: true, obs: { slow: run1(1108e6), slows: [run1(1108e6), run1(1225e6), run1(1150e6)], open: run1(900e6) } },
  { what: '1108, 1225, 1210 MB (median 1210 MB)', ok: false, obs: { slow: run1(1108e6), slows: [run1(1108e6), run1(1225e6), run1(1210e6)], open: run1(900e6) } },
  { what: '1000 MB, then two loads not read', ok: false, obs: { slow: run1(1000e6), slows: [run1(1000e6), { title: 3000 }, { title: 3000 }], error: 'slow line, load 2: no riding' } },
];

export async function run(ctx) {
  return judge(await measure(ctx));
}
