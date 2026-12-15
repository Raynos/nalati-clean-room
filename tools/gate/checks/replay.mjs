// Order 1.7: a recorded ride plays back the same. The ride
// (tools/replay/rides/first-minute.json, a minute recorded from device input
// on the control) is played three times under ?media on the built game, and
// on the control in control mode; each run must be within half a metre of
// the recording at every second and raise the same events in the same order.
import { join } from 'node:path';
import { runChild } from '../spawn.mjs';

export const name = 'replay';
// it judges where the rider is on each frame of the fixed clock, frame-locked, not when: three playbacks at once at
// load 88 read the same 0.002 m (2026-12-14), so it runs beside another browser check
export const pair = true;

export async function run(ctx) {
  const url = await ctx.serve();
  const args = [join(ctx.root, 'tools/replay/replay.mjs'), 'play', join(ctx.root, 'tools/replay/rides/first-minute.json'),
    '--times', '3', '--url', url, '--session', 'nalati-bot-gate-replay-' + process.pid];
  if (ctx.mode === 'control') args.push('--control');
  const r = await runChild(process.execPath, args, { cwd: ctx.root, timeout: 300000, signal: ctx.signal });
  const out = ((r.stdout || '') + (r.stderr || '')).trim().split('\n');
  ctx.log?.(out.join('\n'));
  const last = out.filter((l) => l.startsWith('replay:')).pop() || out.pop() || 'no output';
  return { ok: r.status === 0, line: last.replace(/^replay:\s*/, '') };
}
