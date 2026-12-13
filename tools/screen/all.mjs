#!/usr/bin/env node
// Every screen (order 4.7): a replay that opens, uses and closes each one on
// a phone upright (402 by 874), the phone on its side and a desktop (1440 by
// 900), and shoots each while it is open.
//
//   node tools/screen/all.mjs --dist <built game> --port <p> --session <name> [--out docs/look/screen/all] [--views p,l,d] [--only a,b]
//
// One page a view, under ?media, staged at the courier's ride
// (tools/screen/page.js, SCR.stage), then each screen of tools/screen/all-page.js
// in turn: opened as a player opens it, used once, shot to
// <out>/<screen>-<view>.jpg, closed as a player closes it. Prints a line a
// screen and view, writes <out>/all.json and <out>/board-<view>.jpg (the
// stills of a view, four across), and exits 0 when every screen opened, was
// used and closed on every view with no page error, and the top's boxes (the
// feed, chat, a job's card, the banner, the minimap, the target frame, the
// way) were never drawn over one another.
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openGame, VIEWS } from '../gate/probes/page.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const DIST = resolve(opt('dist', join(ROOT, 'dist')));
const PORT = Number(opt('port', 26504));
const SESSION = opt('session', 'nalati-screens-1');
const OUT = resolve(opt('out', join(ROOT, 'docs/look/screen/all')));
const VIEWS_RUN = opt('views', 'p,l,d').split(',');
const ONLY = opt('only', '') ? opt('only', '').split(',') : null;

async function serve() {
  const vite = join(ROOT, 'node_modules/.bin/vite');
  const child = spawn(vite, ['preview', '--outDir', DIST, '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
  const url = `http://127.0.0.1:${PORT}/`;
  for (let i = 0; i < 80; i++) {
    try { if ((await fetch(url)).ok) return { url, child }; } catch { /* not yet */ }
    await sleep(250);
  }
  child.kill();
  throw new Error('vite preview did not answer at ' + url);
}

async function runView(url, view) {
  const [w, h] = VIEWS[view];
  const page = await openGame(url, { session: `${SESSION}-${view}`, view: VIEWS[view], touch: view !== 'd', query: 'fresh&title&hour=10.5&loadhold' });
  const { P } = page;
  const rows = [];
  try {
    await P.eval(readFileSync(join(HERE, 'page.js'), 'utf8') + '\n;0');
    await P.eval(readFileSync(join(HERE, 'all-page.js'), 'utf8') + '\n;0');
    await page.ev('SCR.stage()', 180000);
    await page.ev('PROBE.frames(2).then(() => { window.__loading.set(1, true); window.__loading.release(); return PROBE.secs(1.2); })');
    await P.eval(`(() => { const b = document.querySelector('.fr-title.on button[data-a="ride"]'); if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })), b.click(); return 0; })()`);
    await page.ev('PROBE.secs(1)');
    await P.eval(`(() => { const G = window.__game; if (G.front.open === 'title') G.front.closeTitle(); return 0; })()`);
    const names = (await P.eval('ALL.names')).filter((n) => !ONLY || ONLY.includes(n));
    for (const n of names) {
      const t0 = Date.now();
      const a = await page.ev(`ALL.go(${JSON.stringify(n)})`, 90000);
      await P.eval('window.__media.freeze()');
      await sleep(500);
      writeFileSync(join(OUT, `${n}-${view}.jpg`), await P.shot(w, h, view === 'd' ? 1 : 0.75, 84));
      await P.eval('window.__media.thaw()');
      const b = await page.ev(`ALL.end(${JSON.stringify(n)})`, 90000);
      // the top's boxes (the feed, chat, a job's card, the banner, the minimap, the target frame, the way) are never
      // drawn over one another while the screen was open
      const over = await P.eval('ALL.overlaps()');
      const ok = !!(a.opened && a.used && b.closed) && !over.length;
      const row = { view, screen: n, ok, opened: !!a.opened, used: !!a.used, closed: !!b.closed, overlaps: over, note: [a.note, b.note, over.length ? 'OVERLAP ' + over.join(', ') : ''].filter(Boolean).join('; '), ms: Date.now() - t0 };
      rows.push(row);
      console.log(`${ok ? 'ok  ' : 'FAIL'} ${view} ${n.padEnd(9)} opened ${row.opened ? 'y' : 'n'} used ${row.used ? 'y' : 'n'} closed ${row.closed ? 'y' : 'n'}  ${row.note}`);
    }
    if (page.errors.length) rows.push({ view, screen: 'page', ok: false, note: 'page error: ' + page.errors[0] });
  } catch (e) {
    rows.push({ view, screen: 'run', ok: false, note: String(e?.message || e).split('\n')[0] });
    console.log(`FAIL ${view} the run: ${rows[rows.length - 1].note}`);
  } finally {
    await page.close();
  }
  return rows;
}

function board(view, rows) {
  const shots = rows.filter((r) => r.view === view && r.screen !== 'run' && r.screen !== 'page').map((r) => join(OUT, `${r.screen}-${view}.jpg`));
  if (!shots.length) return;
  const across = view === 'd' ? 3 : view === 'l' ? 3 : 6;
  const tile = view === 'd' ? '720x450' : view === 'l' ? '656x302' : '302x656';
  try {
    execFileSync('montage', [...shots, '-tile', `${across}x`, '-geometry', `${tile}+6+6`, '-background', '#131935', '-quality', '80', join(OUT, `board-${view}.jpg`)]);
  } catch (e) {
    console.log('no board for ' + view + ': ' + String(e.message).split('\n')[0]);
  }
}

mkdirSync(OUT, { recursive: true });
const { url, child } = await serve();
const rows = [];
try {
  for (const v of VIEWS_RUN) {
    const r = await runView(url, v);
    rows.push(...r);
    board(v, r);
  }
} finally {
  child.kill();
}
writeFileSync(join(OUT, 'all.json'), JSON.stringify(rows, null, 1));
const bad = rows.filter((r) => !r.ok);
console.log(`${rows.length - bad.length} of ${rows.length} screens opened, used and closed${bad.length ? '; not: ' + bad.map((r) => `${r.screen}-${r.view}`).join(', ') : ''}`);
process.exit(bad.length ? 1 : 0);
