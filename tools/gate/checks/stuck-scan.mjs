// Order 1.2, appendix A item 5: the stuck scan. It reads the game's source without a browser (this
// tree's src/, or on the control the v1-control worktree at .control/src) and fails when any ground a
// rider can reach, mounted or on foot, is a trap, or when its self-test (a pen built for the test is a
// trap, open ground is free) does not hold. The list is in tools/gate/out/stuck-scan[-control].json.
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { runChild } from '../spawn.mjs';

export const name = 'stuck-scan';
export const item = 'A5';
/** no browser: the gate runs it beside the browser checks */
export const browser = false;
/**
 * Worker threads inside the gate: half the cores, at most 8 (GATE_STUCK_WORKERS to choose), so the
 * browser checks running beside it keep their share of a shared machine.
 */
const WORKERS = Number(process.env.GATE_STUCK_WORKERS) || Math.max(2, Math.min(8, Math.floor(availableParallelism() / 2)));

export async function run(ctx) {
  const args = [join(ctx.root, 'tools/gate/stuck-scan.mjs'), '--workers', String(WORKERS)];
  if (ctx.mode === 'control') args.push('--control');
  const r = await runChild(process.execPath, args, { cwd: ctx.root, timeout: 420000, signal: ctx.signal });
  const out = ((r.stdout ?? '') + (r.stderr ?? '')).trim().split('\n');
  ctx.log?.(out.join('\n'));
  const last = out.filter((l) => l.startsWith('stuck-scan:')).pop() || out.pop() || 'no output';
  return { ok: r.status === 0, line: last.replace(/^stuck-scan:\s*/, '') };
}
