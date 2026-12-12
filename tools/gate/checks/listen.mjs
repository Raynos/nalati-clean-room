// Order 1.10: the listening page lists every sound in the game, and each one
// played there is heard (tools/gate/listen.mjs). V1 has no listening page, so
// on the control this check is not run.
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

export const name = 'listen';

export async function run(ctx) {
  if (ctx.mode === 'control') return { ok: true, line: 'not on the control (V1 has no listening page)' };
  const url = await ctx.serve();
  const r = spawnSync(process.execPath, [join(ctx.root, 'tools/gate/listen.mjs'), '--url', url, '--session', 'nalati-bot-gate-listen-' + process.pid],
    { cwd: ctx.root, encoding: 'utf8', timeout: 540000 });
  const out = ((r.stdout || '') + (r.stderr || '')).trim().split('\n');
  ctx.log?.(out.join('\n'));
  const last = out.filter((l) => l.startsWith('listen: PASS') || l.startsWith('listen: FAIL')).pop() || out.pop() || (r.error ? String(r.error.message) : 'no output');
  return { ok: r.status === 0, line: last.replace(/^listen:\s*(PASS|FAIL)\s*/, '') };
}
