// Order 1.2, appendix A item 5: the stuck scan. It reads the game's source without a browser (this
// tree's src/, or on the control the v1-control worktree at .control/src) and fails when any ground a
// rider can reach, mounted or on foot, is a trap, or when its self-test (a pen built for the test is a
// trap, open ground is free) does not hold. The list is in tools/gate/out/stuck-scan[-control].json.
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

export const name = 'stuck-scan';
export const item = 'A5';

export async function run(ctx) {
  const args = [join(ctx.root, 'tools/gate/stuck-scan.mjs')];
  if (ctx.mode === 'control') args.push('--control');
  const r = spawnSync(process.execPath, args, { cwd: ctx.root, encoding: 'utf8', timeout: 300000 });
  const out = ((r.stdout ?? '') + (r.stderr ?? '')).trim().split('\n');
  ctx.log?.(out.join('\n'));
  if (r.error) return { ok: false, line: String(r.error.message ?? r.error) };
  const last = out.filter((l) => l.startsWith('stuck-scan:')).pop() || out.pop() || 'no output';
  return { ok: r.status === 0, line: last.replace(/^stuck-scan:\s*/, '') };
}
