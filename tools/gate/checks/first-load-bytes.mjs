// Order 1.10a, 7.18's second figure: what the opening fetches is under 25 MB,
// and no load holds the game for more than a quarter of a second once
// playing. The machine: tools/gate/first-load.mjs.
import { judgeBytes, measure, stalls } from '../first-load.mjs';

export const name = 'first-load-bytes';
export const item = null;
export const timeout = 400;
export const alone = true;
export const judge = judgeBytes;

/** readings from recorded gaps: play from 2 s to 10 s */
const seen = (g) => ({ slow: { bytes: 6e6, riding: 4000, ...stalls(g, 2000, 10000) } });

export const selfTest = [
  { what: '6 MB, no stall', ok: true, obs: { slow: { bytes: 6.02e6, stall: 0, stallBy: null, gap: 120, riding: 9000 } } },
  { what: '36 MB fetched', ok: false, obs: { slow: { bytes: 36e6, stall: 0, stallBy: null, gap: 120, riding: 30000 } } },
  { what: 'a 0.5 s hold as a fetch lands', ok: false, obs: { slow: { bytes: 6e6, stall: 512, stallBy: 'fetch /x.glb', gap: 512, riding: 9000 } } },
  { what: 'a long gap no load caused', ok: true, obs: { slow: { bytes: 6e6, stall: 80, stallBy: 'fetch /a', gap: 700, riding: 9000 } } },
  // the frame gaps as the page records them, tied or not by stalls()
  { what: 'gaps: a 520 ms gap as a fetch lands', ok: false, obs: seen({ gaps: [[1000, 1060], [3000, 3520]], decodes: [], loads: [[2500, 2950, '/act2.glb']] }) },
  { what: 'gaps: a 400 ms gap over a sound decode', ok: false, obs: seen({ gaps: [[3000, 3400]], decodes: [[2900, 3500, 'decodeAudioData']], loads: [] }) },
  { what: 'gaps: a 700 ms gap with no load near', ok: true, obs: seen({ gaps: [[3000, 3700]], decodes: [], loads: [[100, 900, '/game.js']] }) },
  { what: 'gaps: a tied gap in the machine\'s own skip', ok: true, obs: seen({ gaps: [[3000, 3600]], decodes: [], loads: [[2900, 2990, '/x']], skip: [2950, 3500] }) },
  { what: 'gaps: a tied gap before the tap', ok: true, obs: seen({ gaps: [[500, 1500]], decodes: [], loads: [[400, 1200, '/x']] }) },
  { what: 'never riding', ok: false, obs: { slow: null, error: 'slow line: no title in 60 s' } },
];

export async function run(ctx) {
  return judge(await measure(ctx));
}
