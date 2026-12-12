// Order 1.7: a recorded ride plays back the same. The ride
// (tools/replay/rides/first-minute.json, a minute recorded from device input
// on the control) is played three times under ?media on the built game, and
// on the control in control mode; each run must be within half a metre of
// the recording at every second and raise the same events in the same order.
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

export const name = 'replay';

export async function run(ctx) {
  const url = await ctx.serve();
  const args = [join(ctx.root, 'tools/replay/replay.mjs'), 'play', join(ctx.root, 'tools/replay/rides/first-minute.json'),
    '--times', '3', '--url', url, '--session', 'nalati-bot-gate-replay-' + process.pid];
  if (ctx.mode === 'control') args.push('--control');
  const r = spawnSync(process.execPath, args, { cwd: ctx.root, encoding: 'utf8', timeout: 300000 });
  const out = ((r.stdout || '') + (r.stderr || '')).trim().split('\n');
  ctx.log?.(out.join('\n'));
  const last = out.filter((l) => l.startsWith('replay:')).pop() || out.pop() || (r.error ? String(r.error.message) : 'no output');
  return { ok: r.status === 0, line: last.replace(/^replay:\s*/, '') };
}
