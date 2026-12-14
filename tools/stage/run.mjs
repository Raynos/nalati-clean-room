#!/usr/bin/env node
// The staging kit's run (order 4.1a): every staged beat of chapters 1 to 4, played in the page on a phone (402 x 874)
// with the lens watch on (tools/gate/lens/watch.js): the beat started as play starts it, each line held and
// pictured with the shot the kit took, then heard again from the journal; once on foot (every line stepped through
// live, the replay skipped) and once in the saddle (the live talk skipped, the replay stepped through). Then a line said
// at a canter on his own horse: no card, the line low on the screen and under no thumb.
//
// usage: node tools/stage/run.mjs --dist DIR [--port 26680] [--session nalati-stage-run] [--out DIR] [--only k,k]
//                                 [--pass foot|saddle|both] [--view p]
// Prints a line a beat and a last line `stage run: N beats, M lines, lens bad B` ; exit 1 if anything failed.

import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const val = (n, d) => {
  const i = args.indexOf(n);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : d;
};
const dist = val('--dist', '');
if (!dist) throw new Error('--dist DIR: a build of the game');
const port = Number(val('--port', '26680'));
const session = val('--session', 'nalati-stage-run');
const out = val('--out', join(ROOT, 'tools/stage/out'));
const only = val('--only', '') ? val('--only', '').split(',') : null;
const passes = val('--pass', 'both') === 'both' ? ['foot', 'saddle'] : [val('--pass', 'both')];
const view = val('--view', 'p');
mkdirSync(out, { recursive: true });
const src = (p) => readFileSync(join(ROOT, p), 'utf8');
const adapter = new Function('window', src('tools/media/adapter.js') + '\n;return window.MEDIA_ADAPTER;')({});
const [W, Hh, dpr] = adapter.views[view];
const init = 'window.__MEDIA_OPTS = ' + JSON.stringify(adapter.init || {}) + ';\n' + src('tools/media/init.js');
const boot = `MEDIA.shots = [{ id: 'stage/boot', hour: 10.5, async setup(M, A) { await window.__stage.boot(); } }]; true;`;
const inject = ['(() => {' + src('tools/media/runner.js') + '\n})();', src('tools/media/adapter.js'), src('tools/gate/lens/watch.js'), src('tools/stage/page.js'), boot].join('\n');

// chapters 1 to 4's staged beats in the story's order (mq_horse:intro is said in mq_wolves:3's talk, after its lines)
const ORDER = ['mq_arrival:0', 'mq_arrival:3', 'mq_wolves:intro', 'mq_wolves:3', 'mq_horse:1', 'mq_horse:2', 'mq_horse:3', 'mq_bow:0', 'mq_bow:1', 'mq_bow:5'];
/**
 * No horse to sit: before Marat lends her (chapter 1's first beat), and in chapter 3 from his mare given back until
 * the stallion is broken (Kozhakhmet is met on foot; the stallion's stop is said on the bronc, riding.ts).
 */
const FOOT_ONLY = new Set(['mq_arrival:0', 'mq_horse:1', 'mq_horse:2']);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const serveOut = mkdtempSync(join(tmpdir(), 'stage-'));
const server = spawn(process.execPath, [join(ROOT, 'tools/media/serve.mjs'), '--dir', dist, '--port', String(port), '--out', serveOut], { stdio: 'ignore' });
const url = `http://127.0.0.1:${port}/`;
for (let i = 0; ; i++) {
  try { if ((await fetch(url, { method: 'HEAD' })).ok) break; } catch { /* not up */ }
  if (i > 150) throw new Error('no server at ' + url);
  await sleep(100);
}

const report = { beats: [], canter: null, lensBad: 0, lines: 0, fails: [] };
const fail = (s) => { report.fails.push(s); console.log('  FAIL ' + s); };
let P;
try {
  for (const pass of passes) {
    P = await connect(await browserUrlAsync(session));
    await P.viewport(W, Hh, dpr);
    await P.initScript(init);
    await P.open(url + '?media&' + adapter.query({}, view));
    await P.eval(inject);
    const st = await P.eval(`MEDIA.start('stage/boot', ${JSON.stringify(view)}, { fast: true, real: 3 }), MEDIA.done`, 300000);
    if (st !== 'done') throw new Error('boot: ' + st + ' ' + (await P.eval('MEDIA.error')));
    const saddle = pass === 'saddle';
    for (const key of ORDER) {
      if (only && !only.includes(key)) continue;
      if (saddle && FOOT_ONLY.has(key)) continue;
      const b = { key, pass, lines: [], replay: [], skip: null, lens: null };
      const set = await P.eval(`__stage.beat(${JSON.stringify(key)}, ${saddle})`);
      if (!set.dialogue) { fail(`${key} ${pass}: no talk came`); report.beats.push(b); continue; }
      if (saddle && !set.mounted) b.note = 'not in the saddle (no horse here)';
      const tag = `${key.replace(':', '-')}-${pass}`;
      // live: on foot every line is held and pictured; in the saddle the first is, then skipped
      let ln = await P.eval('__stage.line()');
      for (let i = 0; i < 12 && ln.index >= 0; i++) {
        b.lines.push({ i: ln.index, who: ln.who, shot: ln.shot, cine: ln.cine });
        writeFileSync(join(out, `${tag}-live-${ln.index}.jpg`), await P.shot(W, Hh, 1, 82));
        if (saddle) break;
        if (ln.index >= ln.total - 1) break;
        ln = await P.eval('__stage.next()');
      }
      if (saddle) {
        b.skip = await P.eval('__stage.skip()');
        if (b.skip.dialogue || b.skip.cine) fail(`${key} ${pass}: the skip left ${b.skip.dialogue ? 'the card' : 'the staged lens'}`);
      }
      await P.eval('__stage.close()');
      // heard again from the journal
      const rp = await P.eval(`__stage.replay(${JSON.stringify(key)})`);
      if (!rp.ok) fail(`${key} ${pass}: no replay (${JSON.stringify(rp.rows ?? rp)})`);
      else if (!saddle) {
        b.replay.push({ i: rp.index, shot: rp.shot, cine: rp.cine });
        writeFileSync(join(out, `${tag}-replay-0.jpg`), await P.shot(W, Hh, 1, 82));
        b.skip = await P.eval('__stage.skip()');
        if (b.skip.dialogue || b.skip.cine) fail(`${key} ${pass}: the replay's skip left ${b.skip.dialogue ? 'the card' : 'the staged lens'}`);
      } else {
        let r = rp;
        for (let i = 0; i < 12; i++) {
          b.replay.push({ i: r.index, shot: r.shot, cine: r.cine });
          writeFileSync(join(out, `${tag}-replay-${r.index}.jpg`), await P.shot(W, Hh, 1, 82));
          if (r.index < 0 || r.index >= r.total - 1) break;
          r = await P.eval('__stage.next()');
        }
        await P.eval('__stage.close()');
      }
      b.lens = await P.eval('__stage.lens()');
      report.lensBad += b.lens.bad;
      report.lines += b.lines.length + b.replay.length;
      const shots = b.lines.map((l) => l.shot || '-').join(' ');
      const unstaged = b.lines.filter((l) => !l.cine).length;
      console.log(`${key} ${pass}${b.note ? ' (' + b.note + ')' : ''}: live ${shots}${unstaged ? ` (${unstaged} unstaged)` : ''}; replay ${b.replay.map((l) => l.shot || '-').join(' ')}; skip ${b.skip && !b.skip.dialogue && !b.skip.cine ? 'clean' : 'FAIL'}; lens ${b.lens.bad}/${b.lens.frames} bad${b.lens.bad ? ' ' + JSON.stringify(b.lens.things) : ''}`);
      if (b.lens.bad) fail(`${key} ${pass}: lens in ${JSON.stringify(b.lens.things)} ${JSON.stringify(b.lens.first)}`);
      report.beats.push(b);
    }
    if (saddle || passes.length === 1) {
      // a line said at a canter, on a phone
      // (chapter 4's words after the reins let lie, said by Erbol as the horse runs on)
      const lines = [
        { who: 'hunter', text: 'He held it. Nothing in his mouth and he held it. That is his first, and yours.' },
        { who: 'hunter', text: 'When all four of his feet leave the ground the world holds still. Loose then: the arrow flies hard and true.' },
      ];
      const c = await P.eval(`__stage.canter(${JSON.stringify(lines)})`);
      writeFileSync(join(out, `canter-line.jpg`), await P.shot(W, Hh, 1, 82));
      await P.eval('__stage.stop()');
      report.canter = c;
      console.log(`canter: ${c.speed.toFixed(1)} m/s gait ${c.gait}; card ${c.card ? 'UP' : 'none'}; line ${c.on ? 'on' : 'OFF'} at ${c.rect.join(',')} of ${c.W}x${c.H}; under a thumb: ${c.under}`);
      if (c.card || !c.on || c.under) fail('canter line: ' + JSON.stringify(c));
    }
    P.close();
    await closeSession(session);
  }
} finally {
  try { P?.close(); } catch { /* gone */ }
  await closeSession(session);
  server.kill();
  writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 1));
}
console.log(`stage run: ${report.beats.length} beats, ${report.lines} lines, lens bad ${report.lensBad}, ${report.fails.length} failed`);
process.exit(report.fails.length ? 1 : 0);
