// A child process for a gate check, without blocking the gate (order 1.11):
// the gate runs checks side by side, so a check never waits on spawnSync.
//
//   const r = await runChild(process.execPath, [script, ...args], { cwd, timeout: 300000, signal: ctx.signal });
//   r.status, r.stdout, r.stderr
//
// A child that runs past its time, or is stopped by the gate's own time limit
// for the check (ctx.signal), is killed, and the call throws an error with
// `timeout: true`. The gate reports that as `<check>:timeout`, its own failure,
// which no expected-red line can stand for.
import { spawn } from 'node:child_process';

export class Timeout extends Error {
  constructor(msg) {
    super(msg);
    this.timeout = true;
  }
}

export function runChild(cmd, args, { cwd, timeout = 300000, signal, env } = {}) {
  return new Promise((ok, bad) => {
    const child = spawn(cmd, args, { cwd, env: env || process.env, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '', stderr = '', done = false;
    child.stdout.on('data', (d) => { stdout += d; });
    child.stderr.on('data', (d) => { stderr += d; });
    const kill = () => {
      try { child.kill('SIGTERM'); } catch { /* gone */ }
      setTimeout(() => { try { child.kill('SIGKILL'); } catch { /* gone */ } }, 5000).unref();
    };
    const stop = (why) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      kill();
      bad(new Timeout(why));
    };
    const timer = setTimeout(() => stop(`ran past ${Math.round(timeout / 1000)} s`), timeout);
    const onAbort = () => stop('stopped by the gate\'s time limit for the check');
    if (signal) {
      if (signal.aborted) onAbort();
      else signal.addEventListener('abort', onAbort, { once: true });
    }
    child.on('error', (e) => { if (done) return; done = true; clearTimeout(timer); bad(e); });
    child.on('close', (status) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      signal?.removeEventListener?.('abort', onAbort);
      ok({ status, stdout, stderr });
    });
  });
}
