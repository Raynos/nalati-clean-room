#!/usr/bin/env node
// Run one gate check (or several) by hand, outside the gate (order 1.11).
//
//   node tools/gate/probes/run.mjs <check> [<check> ...] [--control] [--stand-in] [--dist <dir>] [--url <addr>]
//
//   --control    on untouched V1 (.control/dist; the stuck scan's source at .control/src)
//   --stand-in   put the check's fault-free stand-in into the page from outside, so the
//                check can be shown passing before the fix lands (checks that have one)
//   --dist       any built game (default dist/, or .control/dist with --control)
//   --url        a served build instead
//
// Prints the gate's line for each and exits 0 when all pass. Serves the build on a free
// port above 26184 and stops it at the end.
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { serveDist } from '../../replay/replay.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../../..');
const args = process.argv.slice(2);
const flag = (n) => args.includes('--' + n);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const names = args.filter((a, i) => !a.startsWith('--') && !['--dist', '--url'].includes(args[i - 1]));
const control = flag('control');

const mainRoot = dirname(execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: ROOT }).toString().trim());
const dist = opt('dist') ? resolve(opt('dist')) : control ? join(mainRoot, '.control/dist') : join(ROOT, 'dist');
const OUT = join(ROOT, 'tools/gate/out');
mkdirSync(OUT, { recursive: true });

let server = null;
const serve = async () => {
  if (opt('url')) return opt('url');
  if (!server) server = await serveDist(dist);
  return server.url;
};

let bad = 0;
try {
  for (const n of names) {
    const m = await import(pathToFileURL(join(ROOT, 'tools/gate/checks', n + '.mjs')).href);
    const ctx = {
      mode: control ? 'control' : 'branch', root: ROOT, dist, serve, standIn: flag('stand-in'),
      log: (s) => { appendFileSync(join(OUT, `${n}${flag('stand-in') ? '-standin' : ''}.log`), s + '\n'); if (flag('verbose')) console.log('   ' + s); },
    };
    const t = Date.now();
    let r;
    try { r = await m.run(ctx); } catch (e) { r = { ok: false, line: 'threw: ' + String(e?.message ?? e).split('\n')[0] }; }
    if (!r.ok) bad++;
    console.log(`${r.ok ? 'pass' : 'FAIL'}  ${(m.name || n).padEnd(14)} ${(m.item || '').padEnd(4)} ${((Date.now() - t) / 1000).toFixed(1).padStart(6)}s  ${r.line}`);
  }
} finally {
  server?.stop();
}
process.exit(bad ? 1 : 0);
