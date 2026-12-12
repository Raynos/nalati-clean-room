#!/usr/bin/env node
// The noticing recorder (order 1.5): play a recorded ride (tools/replay/) and
// write down each thing a rider could notice as it first comes into view (a
// find, a creature, a call, a view), with the time and the seconds between
// them. The rule is in tools/notice/page.js and docs/FEEL.md.
//
//   node tools/notice/notice.mjs [tools/replay/rides/river-road.json]
//        [--control] [--markers] [--out <file>] [--url <address>] [--dist <dir>]
//        [--port <n>] [--session <name>] [--quiet]
//
// --control plays it on untouched V1 (.control/dist), and takes the sights
// from the control's own layout (.control/src); otherwise this tree's dist/
// and src/. --markers puts in the three test markers for the ride
// (MARKERS below) through window.__game and fails unless each is listed.
// Writes the timeline and its summary as JSON (default
// tools/notice/timelines/<ride>[-control][-markers].json) and prints one line
// a notice, then one summary line starting "notice:". Exits 0 unless the ride
// failed to play or, with --markers, a marker was missed.
//
// Gaps: notices within two seconds of a moment's first are that moment (a rider takes a
// flock and its herder in one look). The gaps are the seconds from the start
// of the ride to the first moment, between moments, and from the last moment
// to the end, so a long empty stretch at either end counts. A moment in the
// first two seconds is taken as the start itself. The mean gap is the ride's
// length over the number of gaps.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { closeSession } from '../media/cdp.mjs';
import { play, serveDist } from '../replay/replay.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const MOMENT = 2;

/**
 * Three things put in for the test at known spots beside each ride's route.
 * River Road: a red post east of the road below the camp, a lone sheep west
 * of it by the Valley Sprint, and V1's cache 9 (from the high pass) moved
 * beside the Crossroads Cairn, just past where the ride stops.
 */
export const MARKERS = {
  'river-road': [
    { name: 'post', type: 'post', x: 9, z: 140 },
    { name: 'sheep', type: 'sheep', x: -20, z: 75 },
    { name: 'hoard', type: 'hoard', from: 'cache_9', x: 4, z: -6 },
  ],
};

/** the sights: the layout's named landmarks, camp, arenas, dens and barrow of radius 20 m or less, and the camp */
async function sights(srcRoot) {
  const L = await import(pathToFileURL(join(srcRoot, 'src/world/layout.ts')).href);
  return L.POIS.filter((p) => p.kind === 'camp' || (['landmark', 'arena', 'den', 'dungeon'].includes(p.kind) && p.r <= 20))
    .map((p) => ({ id: p.id, name: p.name, x: p.x, z: p.z }));
}

/** count, moments, gaps, mean and longest, from a timeline */
export function summarise(log, seconds) {
  const times = log.map((e) => e.t).sort((a, b) => a - b);
  const moments = [];
  for (const t of times) if (!moments.length || t - moments[moments.length - 1].t >= MOMENT) moments.push({ t });
  // a moment in the first two seconds is what the ride opens on: the start itself
  const marks = [0, ...moments.filter((m, i) => i > 0 || m.t >= MOMENT).map((m) => m.t), seconds];
  const gaps = [];
  for (let i = 1; i < marks.length; i++) gaps.push(Math.round((marks[i] - marks[i - 1]) * 100) / 100);
  let li = 0;
  gaps.forEach((g, i) => { if (g > gaps[li]) li = i; });
  const byClass = {};
  for (const e of log) byClass[e.cls] = (byClass[e.cls] || 0) + 1;
  const name = (i) => (i === 0 ? 'the start' : i === marks.length - 1 ? 'the end' : `${marks[i].toFixed(1)} s`);
  return {
    seconds: Math.round(seconds * 100) / 100, count: log.length, byClass, moments: moments.length, gaps,
    meanGap: Math.round((seconds / gaps.length) * 100) / 100,
    longestGap: gaps[li], longestBetween: `${name(li)} and ${name(li + 1)}`,
  };
}

async function main() {
  const args = process.argv.slice(2);
  const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
  const flag = (n) => args.includes('--' + n);
  const control = flag('control');
  const withMarkers = flag('markers');
  const say = (s) => console.log('notice: ' + s);
  const file = resolve(args[0] && !args[0].startsWith('--') ? args[0] : join(ROOT, 'tools/replay/rides/river-road.json'));
  const ride = JSON.parse(readFileSync(file, 'utf8'));
  const mainRoot = resolve(execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: ROOT, encoding: 'utf8' }).trim(), '..');
  const dist = resolve(opt('dist', control ? join(mainRoot, '.control/dist') : join(ROOT, 'dist')));
  const srcRoot = control ? join(mainRoot, '.control/src') : ROOT;
  const session = opt('session', 'nalati-bot-notice-' + process.pid);
  const markers = withMarkers ? MARKERS[ride.name] : [];
  if (withMarkers && !markers) { say(`FAIL no markers for the ride "${ride.name}"`); process.exit(2); }
  const out = resolve(opt('out', join(HERE, 'timelines', `${ride.name}${control ? '-control' : ''}${withMarkers ? '-markers' : ''}.json`)));
  const shown = (f) => (f.startsWith(ROOT + '/') ? relative(ROOT, f) : f);
  const where = control ? 'the control' : opt('url') ? 'the build at ' + opt('url') : shown(dist);

  let server = null;
  let code = 1;
  try {
    const opts = { sights: await sights(srcRoot), markers };
    const extra = 'window.__NOTICE_OPTS = ' + JSON.stringify(opts) + ';\n' + readFileSync(join(HERE, 'page.js'), 'utf8');
    let base = opt('url');
    if (!base) { server = await serveDist(dist, Number(opt('port', 0))); base = server.url; }
    const run = await play({ base, ride, session, extra, peek: 'window.__notice.result()' });
    const r = run.peek;
    if (!r) throw new Error('the recorder never started');
    const log = r.log.slice().sort((a, b) => a.t - b.t);
    const summary = summarise(log, r.seconds);
    const tests = r.tests.map((m) => ({ ...m, listed: !!m.id && log.some((e) => e.id === m.id), ...(m.id && r.why[m.id] ? { notInView: r.why[m.id] } : {}) }));
    const errors = [...r.errors, ...run.errors, ...run.pageErrors];
    const last = run.track[run.track.length - 1];
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, JSON.stringify({
      ride: shown(file), on: where, mounted: !!last?.mounted, recorded: new Date().toISOString(),
      summary, tests, errors, rule: r.rule, sights: opts.sights.length, timeline: log,
    }, null, 1) + '\n');
    if (!flag('quiet')) {
      let prev = 0;
      for (const e of log) {
        console.log(`  ${e.t.toFixed(2).padStart(6)} s  +${(e.t - prev).toFixed(1).padStart(4)}  ${e.cls.padEnd(8)} ${e.kind.padEnd(11)} ${e.label}${e.dist !== undefined ? ` (${Math.round(e.dist)} m)` : ''}${e.test ? '  [test]' : ''}`);
        prev = e.t;
      }
    }
    if (errors.length) say('page errors: ' + errors.slice(0, 3).join(' | '));
    const missed = tests.filter((m) => !m.listed);
    const testLine = withMarkers ? `; test markers ${tests.length - missed.length} of ${tests.length} listed${missed.length ? ' (missed: ' + missed.map((m) => m.name).join(', ') + ')' : ''}` : '';
    for (const m of missed) say(`missed ${m.name}: ${m.notInView ? Object.entries(m.notInView).map(([k, v]) => `${k} (nearest ${v.dist} m at ${v.t} s)`).join(', ') : 'never within range'}`);
    const ok = !withMarkers || (missed.length === 0 && tests.length === 3);
    say(`${withMarkers ? (ok ? 'PASS ' : 'FAIL ') : ''}${ride.name} on ${where}, ${last?.mounted ? 'mounted' : 'on foot'}, ${summary.seconds} s: `
      + `${summary.count} noticed in ${summary.moments} moments (${Object.entries(summary.byClass).map(([k, v]) => `${v} ${k}`).join(', ')}), `
      + `mean gap ${summary.meanGap} s, longest gap ${summary.longestGap} s (${summary.longestBetween})${testLine}; ${shown(out)}`);
    code = ok ? 0 : 1;
  } catch (e) {
    say('FAIL ' + String(e?.message || e).split('\n')[0]);
  } finally {
    await closeSession(session);
    server?.stop();
  }
  process.exit(code);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
