// Order 0.7: the build keeps its frame times and shows them with its commit.
// V1 has no frame log, so on the control this check is not run.
import { join } from 'node:path';
import { runChild } from '../spawn.mjs';

export const name = 'frame-log';

export async function run(ctx) {
  if (ctx.mode === 'control') return { ok: true, line: 'not on the control (V1 has no frame log)' };
  const r = await runChild(process.execPath, [join(ctx.root, 'tools/gate/frame-log.mjs'), '--no-build', '--hold', '3'],
    { cwd: ctx.root, timeout: 120000, signal: ctx.signal });
  const out = (r.stdout + r.stderr).trim().split('\n');
  ctx.log?.(out.join('\n'));
  const last = out.filter((l) => l.startsWith('frame-log:')).pop() || out.pop() || 'no output';
  return { ok: r.status === 0, line: last.replace(/^frame-log:\s*/, '') };
}
