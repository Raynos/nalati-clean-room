#!/usr/bin/env node
// The stretch watch's machine (QA A1, 2026-12-13): each frame, no skinned
// body's bone spreads or shrinks past 1.3 times its rest length (a body
// exploding into a sheet across the field, as the joust's raider's horse did).
// It opens a build, puts the watch (tools/gate/stretch/watch.js) and its
// scenarios (tools/gate/stretch/scenarios.js) into the page from outside,
// through window.__game, and plays each on a fresh load: the joust's two
// rides, a gallop by the herds, and the test that it can fail (a body
// stretched on purpose).
//
//   node tools/gate/stretch.mjs                 our build: dist/ (build it first)
//   node tools/gate/stretch.mjs --dist <dir>    any built game
//   node tools/gate/stretch.mjs --url <addr>    a served build (the dev server too)
//
// Options: --only <id,...>, --session <name>, --json <file>.
// Prints a line a scenario and a last `stretch:` line; exits 0 when every
// clean scenario is clean and the stretched body is caught.
//
// The gate's check (tools/gate/checks/stretch.mjs) calls stretchRun() below.
// The bot's runs put the same watch in (tools/bot/run.mjs), so the swarm's do.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { serveDist } from './lens.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** one scenario's line */
function judge(sc, rep, note) {
  if (!rep) return { ok: false, line: `${sc.name}: no stretch report` };
  if (rep.error) return { ok: false, line: `${sc.name}: the watch threw: ${rep.error.split('\n')[0]}` };
  if (!rep.frames) return { ok: false, line: `${sc.name}: no frames were checked` };
  if (note && note.done === false) return { ok: false, line: `${sc.name}: the scenario did not play out${note.why ? ': ' + note.why : ''}` };
  const things = Object.entries(rep.things).sort((a, b) => b[1] - a[1]);
  const first = rep.first[0];
  const one = first ? first.now[0] : null;
  const desc = things.length
    ? `${rep.bad}/${rep.frames} frames stretched: ${things.map(([k, n]) => `${k} (${n})`).join(', ')}; worst ${rep.worst}x; first at frame ${first.frame}, ${one.what} ${one.bone} from ${one.from} at ${one.share}x`
    : `${rep.frames} frames, ${rep.meshes} bodies and ${rep.herd} herd horse poses, worst ${rep.worst}x of ${rep.limit}x`;
  if (sc.expect === 'caught') return { ok: things.length > 0, line: `${sc.name}: ${things.length ? 'caught' : 'NOT caught'}: ${desc}` };
  return { ok: rep.bad === 0, line: `${sc.name}: ${desc}${note && note.rides ? ` (${note.rides})` : ''}` };
}

/** Play the scenarios. opts: url | dist, only [ids], session, log(text). Returns { ok, line, results }. */
export async function stretchRun(opts = {}) {
  const log = opts.log || (() => {});
  let server = null;
  let url = opts.url;
  if (!url) {
    if (!opts.dist || !existsSync(join(opts.dist, 'index.html'))) throw new Error(`no built game at ${opts.dist}`);
    server = await serveDist(opts.dist);
    url = server.url;
  }
  const inject = [readFileSync(join(HERE, 'stretch/watch.js'), 'utf8'), readFileSync(join(HERE, 'stretch/scenarios.js'), 'utf8'), 'true;'].join('\n');
  const list = new Function('window', readFileSync(join(HERE, 'stretch/scenarios.js'), 'utf8') + '\n;return window.STRETCH_SCENARIOS;')({});
  const only = opts.only && opts.only.length ? opts.only : null;
  const pick = list.filter((s) => !only || only.includes(s.id));
  if (!pick.length) throw new Error('no scenario matches ' + (only || []).join(','));
  const session = opts.session || 'nalati-bot-stretch-' + process.pid;
  const results = [];
  let P = null;
  try {
    P = await connect(await browserUrlAsync(session));
    const errors = [];
    P.on((m) => { if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description?.split('\n')[0] || m.params.exceptionDetails?.text); });
    await P.viewport(402, 874, 2);
    for (const sc of pick) {
      errors.length = 0;
      const t0 = Date.now();
      await P.open(url + (url.includes('?') ? '&' : '?') + 'notitle&fresh&nosave');
      for (let i = 0; i < 120 && (await P.eval('typeof window.__game')) !== 'object'; i++) await sleep(500);
      await sleep(3000);
      await P.eval(inject);
      let note = null;
      try {
        note = await P.eval(`window.STRETCH_SCENARIOS.find((s) => s.id === ${JSON.stringify(sc.id)}).run(window.__game)`, 240000);
      } catch (e) {
        note = { done: false, why: String(e.message || e).split('\n')[0] };
      }
      const report = await P.eval('window.__stretch ? window.__stretch.report() : null');
      let r = judge(sc, report, note);
      if (errors.length) r = { ok: false, line: `${r.line}; page error: ${errors[0]}` };
      results.push({ id: sc.id, name: sc.name, expect: sc.expect, ok: r.ok, line: r.line, report, note, secs: (Date.now() - t0) / 1000 });
      log(`${r.ok ? 'pass' : 'FAIL'}  ${r.line}  (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
      if (note) log(`      note: ${JSON.stringify(note)}`);
      if (report && report.first.length) log(`      first: ${JSON.stringify(report.first[0])}`);
    }
  } finally {
    try { P?.close(); } catch { /* gone */ }
    await closeSession(session);
    server?.stop();
  }
  const ok = results.every((r) => r.ok);
  const line = ok
    ? results.map((r) => (r.expect === 'caught' ? `${r.id} caught` : `${r.id} clean (worst ${r.report.worst}x)`)).join('; ')
    : results.filter((r) => !r.ok).map((r) => r.line).join(' | ');
  return { ok, line, results };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const args = process.argv.slice(2);
  const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
  const dist = opt('dist') ? resolve(opt('dist')) : join(ROOT, 'dist');
  let res;
  try {
    res = await stretchRun({ url: opt('url'), dist, session: opt('session'), only: opt('only') ? opt('only').split(',') : null, log: (s) => console.log(s) });
  } catch (e) {
    console.log(`stretch: FAIL ${String(e?.message || e).split('\n')[0]}`);
    process.exit(1);
  }
  if (opt('json')) writeFileSync(opt('json'), JSON.stringify(res, null, 2) + '\n');
  console.log(`stretch: ${res.ok ? 'PASS' : 'FAIL'} ${res.line} (on ${opt('url') || dist})`);
  process.exit(res.ok ? 0 : 1);
}
