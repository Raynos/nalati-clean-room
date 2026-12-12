// Order 1.10a, 7.18's fourth figure: a minute in the background returns to
// play, and a lost drawing context is rebuilt without a reload. The machine:
// tools/gate/first-load.mjs.
import { judgeReturn, measure } from '../first-load.mjs';

export const name = 'first-load-return';
export const item = null;
export const timeout = 400;
export const alone = true;
export const judge = judgeReturn;

const bg = (ok, why = '') => ({ ok, why, held: 60000, moved: ok ? 4.2 : 0 });
const cx = (ok, why = '') => ({ ok, why, draws: ok ? 900 : 0 });
export const selfTest = [
  { what: 'back to play and rebuilt', ok: true, obs: { slow: { background: bg(true), context: cx(true) } } },
  { what: 'stuck after the background', ok: false, obs: { slow: { background: bg(false, 'W held 2 s moved 0 m'), context: cx(true) } } },
  { what: 'the context never comes back', ok: false, obs: { slow: { background: bg(true), context: cx(false, 'the context did not come back') } } },
  { what: 'reloaded to rebuild', ok: false, obs: { slow: { background: bg(true), context: cx(false, 'the page reloaded') } } },
  { what: 'not run', ok: false, obs: { slow: { title: 3000 }, error: 'slow line: no riding' } },
];

export async function run(ctx) {
  return judge(await measure(ctx));
}
