// Order 1.5: the noticing recorder. It plays the River Road ride
// (tools/replay/rides/river-road.json, recorded on the control, mounted) with
// three test markers put in from outside through window.__game (a post, a
// sheep, a hoard beside the road), and fails unless each of the three is in
// the list of what the rider noticed. The timeline is in
// tools/gate/out/notice[-control].json.
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

export const name = 'notice';

export async function run(ctx) {
  const url = await ctx.serve();
  const args = [join(ctx.root, 'tools/notice/notice.mjs'), join(ctx.root, 'tools/replay/rides/river-road.json'), '--markers', '--quiet',
    '--url', url, '--session', 'nalati-bot-gate-notice-' + process.pid,
    '--out', join(ctx.root, 'tools/gate/out', ctx.mode === 'control' ? 'notice-control.json' : 'notice.json')];
  if (ctx.mode === 'control') args.push('--control');
  const r = spawnSync(process.execPath, args, { cwd: ctx.root, encoding: 'utf8', timeout: 300000 });
  const out = ((r.stdout || '') + (r.stderr || '')).trim().split('\n');
  ctx.log?.(out.join('\n'));
  const last = out.filter((l) => l.startsWith('notice:')).pop() || out.pop() || (r.error ? String(r.error.message) : 'no output');
  return { ok: r.status === 0, line: last.replace(/^notice:\s*/, '') };
}
