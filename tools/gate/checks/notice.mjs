// Order 1.5: the noticing recorder. It plays the River Road ride
// (tools/replay/rides/river-road.json, recorded on the control, mounted) with
// three test markers put in from outside through window.__game (a post, a
// sheep, a hoard beside the road), and fails unless each of the three is in
// the list of what the rider noticed. The timeline is in
// tools/gate/out/notice[-control].json.
import { join } from 'node:path';
import { runChild } from '../spawn.mjs';

export const name = 'notice';
// a ride played frame-locked on the fixed clock, judged by what was noticed, not when: it runs beside another browser check
export const pair = true;

export async function run(ctx) {
  const url = await ctx.serve();
  const args = [join(ctx.root, 'tools/notice/notice.mjs'), join(ctx.root, 'tools/replay/rides/river-road.json'), '--markers', '--quiet',
    '--url', url, '--session', 'nalati-bot-gate-notice-' + process.pid,
    '--out', join(ctx.root, 'tools/gate/out', ctx.mode === 'control' ? 'notice-control.json' : 'notice.json')];
  if (ctx.mode === 'control') args.push('--control');
  const r = await runChild(process.execPath, args, { cwd: ctx.root, timeout: 300000, signal: ctx.signal });
  const out = ((r.stdout || '') + (r.stderr || '')).trim().split('\n');
  ctx.log?.(out.join('\n'));
  const last = out.filter((l) => l.startsWith('notice:')).pop() || out.pop() || 'no output';
  return { ok: r.status === 0, line: last.replace(/^notice:\s*/, '') };
}
