#!/usr/bin/env node
// V1's feel numbers (order 0.8): measures the horse of untouched V1 (the
// control, .control/dist) and prints every figure, run by run, with the
// spread of the runs. docs/FEEL.md holds the figures and says how each is
// taken.
//
//   pnpm feel                       every figure, three runs (the order's check)
//   node tools/feel/feel.mjs turn   one group; groups: gaits stop gallop turn
//                                   camera latency
//   --runs <n>      runs (default 3); each is a fresh browser and a fresh save
//   --json <file>   also write every run's raw figures there
//
// Exits 0 when every figure's runs agree within one part in twenty
// ((max - min) / mean <= 0.05), 1 when one does not, 2 on a failure to run.
//
// The machine (lib.mjs, page.js): V1 served by `vite preview` on the first free
// port above 26184; an agent-browser session nalati-bot-<pid>-<run> under the
// media kit's ?media mode (fresh save, seeded Math.random, fixed 60 Hz clock)
// at the phone view, 402 by 874; the horse unlocked through the game's own
// logic.debugStep(); input from outside, through V1's input object (the stick,
// as the bot gives it) and real key events over the DevTools protocol.
import { writeFileSync } from 'node:fs';
import { openGame, serveControl } from './lib.mjs';

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const runs = Number(opt('runs', '3'));
const jsonOut = opt('json', null);
const GROUPS = ['gaits', 'stop', 'gallop', 'turn', 'camera', 'latency'];
const valued = new Set([opt('runs'), opt('json')].filter(Boolean));
let groups = args.filter((a) => !a.startsWith('--') && !valued.has(a));
for (const g of groups) if (!GROUPS.includes(g)) { console.log(`feel: no group '${g}' (${GROUPS.join(', ')})`); process.exit(2); }
if (!groups.length) groups = GROUPS;
const GAITS = ['walk', 'trot', 'canter', 'gallop'];
const say = (s) => process.stdout.write(s + '\n');

/** one run: every asked group, as rows { figure, unit, value } */
async function oneRun(G) {
  const rows = [];
  const put = (figure, unit, value) => rows.push({ figure, unit, value });
  const raw = {};
  if (groups.includes('gaits')) {
    raw.gaits = [];
    for (const k of GAITS) {
      const r = await G.eval(`FEEL.gait('${k}')`);
      raw.gaits.push(r);
      put(`${k} speed`, 'm/s', r.speed);
      put(`${k} stride`, 'm', r.stride);
      put(`${k} leg cycle`, 'Hz', r.cycleHz);
    }
  }
  if (groups.includes('stop')) {
    raw.stop = [];
    for (const k of GAITS) {
      const r = await G.eval(`FEEL.stop('${k}')`);
      raw.stop.push(r);
      put(`stop from ${k}`, 'm', r.dist);
      put(`stop from ${k}, time`, 's', r.secs);
    }
  }
  if (groups.includes('gallop')) {
    await G.eval('FEEL.ready()');
    await G.key('rawKeyDown', 'ShiftLeft', 'Shift');
    await G.key('rawKeyDown', 'KeyW', 'w');
    const r = await G.eval(`FEEL.go('gallop')`);
    await G.key('keyUp', 'KeyW', 'w');
    await G.key('keyUp', 'ShiftLeft', 'Shift');
    raw.gallop = r;
    for (const k of GAITS) put(`to ${k} speed (W+Shift)`, 's', r[k].secs);
    put('to gallop speed, ground', 'm', r.gallop.dist);
  }
  if (groups.includes('turn')) {
    raw.turn = [];
    for (const k of GAITS) {
      const r = await G.eval(`FEEL.turn('${k}')`);
      raw.turn.push(r);
      put(`turn circle at ${k}`, 'm', r.diameter);
      put(`turn rate at ${k}`, 'deg/s', (Math.abs(r.yawRate) * 180) / Math.PI);
    }
  }
  if (groups.includes('camera')) {
    raw.camera = {};
    for (const view of ['p', 'd']) {
      if (view !== 'p') await G.view(view);
      raw.camera[view] = [];
      for (const k of ['stand', ...GAITS]) {
        const r = await G.eval(`FEEL.camera('${k}')`);
        raw.camera[view].push(r);
        put(`camera ${view} ${k} distance`, 'm', r.dist);
        put(`camera ${view} ${k} boom`, 'm', r.boom);
        put(`camera ${view} ${k} fov`, 'deg', r.fov);
      }
    }
    await G.view('p');
  }
  if (groups.includes('latency')) {
    raw.latency = {};
    await G.eval('FEEL.ready()');
    await G.key('rawKeyDown', 'KeyW', 'w');
    raw.latency.key = await G.eval(`FEEL.go('latency')`);
    await G.key('keyUp', 'KeyW', 'w');
    await G.eval('FEEL.ready()');
    await G.eval('FEEL.stickNow(1)');
    raw.latency.stick = await G.eval(`FEEL.go('latency')`);
    await G.eval('FEEL.letGo()');
    for (const how of ['key', 'stick']) put(`input to motion (${how})`, 'ms', (raw.latency[how].ground * 1000) / 60);
  }
  return { rows, raw };
}

let srv = null;
let code = 0;
try {
  srv = await serveControl();
  say(`feel: V1 (control ${srv.rev}) at ${srv.url}, ${runs} run(s): ${groups.join(' ')}`);
  const all = [];
  for (let i = 0; i < runs; i++) {
    const t0 = Date.now();
    const G = await openGame(srv.url, { run: i + 1 });
    try {
      const r = await oneRun(G);
      r.setup = G.setup;
      all.push(r);
      say(`run ${i + 1}: ${r.rows.length} figures in ${((Date.now() - t0) / 1000).toFixed(0)} s (lane ${G.setup.ground.lane} m, disc ${G.setup.ground.disc} m of height; ${G.session})`);
      if (G.errors.length) say(`  page errors: ${G.errors.slice(0, 3).join(' | ')}`);
    } finally {
      await G.close();
    }
  }
  // the table: each figure, its runs, the mean and the spread
  const w = 34;
  say('');
  say(`${'figure'.padEnd(w)} ${'unit'.padEnd(6)} ${all.map((_, i) => ('run ' + (i + 1)).padStart(8)).join(' ')} ${'spread'.padStart(7)}`);
  let bad = 0;
  for (let j = 0; j < all[0].rows.length; j++) {
    const { figure, unit } = all[0].rows[j];
    const vs = all.map((r) => r.rows[j].value);
    const mean = vs.reduce((a, b) => a + b, 0) / vs.length;
    const spread = mean === 0 ? (Math.max(...vs) === Math.min(...vs) ? 0 : Infinity) : (Math.max(...vs) - Math.min(...vs)) / Math.abs(mean);
    const ok = spread <= 0.05;
    if (!ok) bad++;
    say(`${figure.padEnd(w)} ${unit.padEnd(6)} ${vs.map((v) => v.toFixed(3).padStart(8)).join(' ')} ${(spread * 100).toFixed(2).padStart(6)}%${ok ? '' : '  OVER 5%'}`);
  }
  if (jsonOut) writeFileSync(jsonOut, JSON.stringify({ control: srv.rev, runs: all }, null, 1));
  say('');
  if (runs < 2) say(`feel: ${all[0].rows.length} figures, one run (no spread to check)`);
  else if (bad) { say(`feel: FAIL ${bad} of ${all[0].rows.length} figures spread over one part in twenty across ${runs} runs`); code = 1; }
  else say(`feel: PASS ${all[0].rows.length} figures, ${runs} runs agree within one part in twenty`);
} catch (e) {
  say('feel: could not run: ' + String(e?.message || e).split('\n')[0]);
  code = 2;
} finally {
  srv?.stop();
}
process.exit(code);
