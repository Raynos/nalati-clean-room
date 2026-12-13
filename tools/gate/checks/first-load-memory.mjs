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
];

export async function run(ctx) {
  return judge(await measure(ctx));
}
