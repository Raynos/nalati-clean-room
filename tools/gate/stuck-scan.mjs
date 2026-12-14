#!/usr/bin/env node
// The stuck scan (docs/V2-BUILD.md order 1.2, appendix A item 5). From every two metres of ground a
// rider can reach, mounted and on foot, it tries to leave: eight ways, walking or riding, then the
// eight again jumping. A place is a trap if no way gains two metres in four seconds. It runs without a
// browser on the game's source, with the game's own rider, horse and solid world
// (tools/gate/stuck-world.mjs); with --control, on the control's source at .control/src.
//
//   node tools/gate/stuck-scan.mjs              this tree's src/
//   node tools/gate/stuck-scan.mjs --control    .control/src/src (tag v1-control)
//   options: --src <dir>      any source folder (holding core/, world/, play/, actors/)
//            --out <file>     where the list goes (default tools/gate/out/stuck-scan[-control].json)
//            --workers <n>    worker threads (default: cores less one, at most 16)
//            --self-test      only the self-test: a pen built for the test is a trap, open ground free
//
// Reachable ground: a flood from the rider's start (the poi 'start', where game.ts puts him) over the
// 2 m grid inside the 500 m play space. A cell is ground when safe-ground's openAt calls it open (the
// game's own test for where a rider may stand; mounted, the horse's capsule must fit too). A step from
// a cell to its neighbour is taken when the body, swept at knee and chest, meets no solid on the way,
// and the climb is no steeper than the controller climbs. Falls are taken (a pit is reached by falling
// into it); mounted, only drops the horse's brink sense lets him ride over.
//
// Prints one line, `stuck-scan: ...`, and exits 0 when there are no traps and the self-test passed,
// 1 when there are traps, 2 when the self-test or the scan itself failed.

import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DIRS, TRIAL, buildWorld, judge, makeRider, nearestThing, trial } from './stuck-world.mjs';
import { ledgeScan } from './stuck-ledges.mjs';

const here = dirname(fileURLToPath(import.meta.url));

/** The 2 m grid over the play space: cells at -248 .. 248 on each axis (safe-ground's bound is 249). */
const LIM = 248;
const N = (2 * LIM) / TRIAL.cell + 1;
const coord = (i) => -LIM + i * TRIAL.cell;
/** The eight neighbours, in DIRS order (n, ne, e, ...), as grid steps. */
const STEPS = DIRS.map((d) => [Math.round(d.x), Math.round(d.z)]);

/** The rider's bodies as player.ts declares them (read from the source, so each tree gives its own). */
function bodies(src) {
  const text = readFileSync(join(src, 'actors/player.ts'), 'utf8');
  const num = (re, what) => {
    const m = re.exec(text);
    if (!m) throw new Error(`stuck-scan: cannot read ${what} from ${src}/actors/player.ts`);
    return Number(m[1]);
  };
  return {
    foot: { r: num(/const FOOT = \{ r: ([\d.]+)/, 'FOOT.r'), h: num(/const FOOT = \{ r: [\d.]+, h: ([\d.]+)/, 'FOOT.h') },
    mounted: { r: num(/const RIDE = \{ r: ([\d.]+)/, 'RIDE.r'), h: num(/const RIDE = \{ r: [\d.]+, h: ([\d.]+)/, 'RIDE.h') },
    step: num(/createCharacter\(\{[^}]*stepHeight: ([\d.]+)/, 'stepHeight'),
    maxSlope: num(/createCharacter\(\{[^}]*maxSlope: ([\d.]+)/, 'maxSlope'),
  };
}

// ------------------------------------------------------------------ worker

if (!isMainThread) {
  const { src, tier } = workerData;
  const w = await buildWorld(src, tier);
  const r = makeRider(w);
  const B = bodies(src);
  const G = w.GROUP;
  const solids = w.sg.SURFACE_SOLIDS;
  const SLIM = 0.05;
  const climb = (d) => d * Math.tan(B.maxSlope) + B.step;

  /** Open ground for a mode, and the feet height there (NaN when not open). */
  const openY = (mode, x, z) => {
    const o = w.sg.openAt(w.surface, x, z);
    if (o.why !== 'open') return Number.NaN;
    if (mode === 'mounted' && w.physics.overlapsCapsule(x, o.y + 0.1, z, B.mounted.r - SLIM, B.mounted.h - SLIM, solids)) return Number.NaN;
    return o.y;
  };
  /** The body swept from a to b at knee and chest meets no solid (mounted, trees part for the horse). */
  const sweepClear = (mode, ax, ay, az, bx, by, bz) => {
    const b = B[mode];
    const rad = b.r - SLIM;
    const mask = mode === 'mounted' ? solids & ~G.TRUNK : solids;
    const dx = bx - ax;
    const dy = by - ay;
    const dz = bz - az;
    const len = Math.hypot(dx, dy, dz);
    for (const h of [B.step + rad, b.h - rad - SLIM]) {
      if (w.physics.sphereCast(ax, ay + h, az, dx, dy, dz, rad, len, mask) < len - 1e-3) return false;
    }
    return true;
  };

  parentPort.on('message', (m) => {
    if (m.type === 'cells') {
      // for each cell of these rows: feet height when open, per mode, and the steps out of it
      const out = { type: 'cells', rows: m.rows, foot: [], mounted: [] };
      for (const iz of m.rows) {
        const z = coord(iz);
        for (const mode of ['foot', 'mounted']) {
          const ys = new Float32Array(N);
          const edges = new Uint8Array(N);
          for (let ix = 0; ix < N; ix++) {
            const x = coord(ix);
            const y = openY(mode, x, z);
            ys[ix] = y;
            if (Number.isNaN(y)) continue;
            let bits = 0;
            STEPS.forEach(([sx, sz], k) => {
              const bx = x + sx * TRIAL.cell;
              const bz = z + sz * TRIAL.cell;
              if (Math.abs(bx) > LIM || Math.abs(bz) > LIM) return;
              const by = w.ground(bx, bz);
              const d = Math.hypot(bx - x, bz - z);
              const rise = by - y;
              if (rise > climb(d)) return;
              // the horse's brink sense (player.ts moveMounted): he will not ride over a fall like this
              if (mode === 'mounted' && -rise >= d * 1.2 + 0.6) return;
              if (sweepClear(mode, x, y, z, bx, by, bz)) bits |= 1 << k;
            });
            edges[ix] = bits;
          }
          out[mode].push({ ys, edges });
        }
      }
      parentPort.postMessage(out);
    } else if (m.type === 'judge') {
      const res = [];
      for (const [mode, x, z] of m.cells) {
        const j = judge(r, mode, x, z);
        res.push(j.trap ? { mode, x, z, trap: true } : { mode, x, z, trap: false, jump: j.jump });
      }
      parentPort.postMessage({ type: 'judge', res });
    } else if (m.type === 'bye') {
      process.exit(0);
    }
  });
  parentPort.postMessage({ type: 'ready' });
}

// ------------------------------------------------------------------ self-test

/**
 * A pen built for the test is a trap and open ground is free, both mounted and on foot, judged by the
 * same trial the scan uses on the same world. The pen: four walls 3.5 m high round a spot of open,
 * level ground with no solid within 10 m, 1.6 m from the spot to each wall's face, so no way out, the
 * diagonals included, reaches two metres.
 */
export async function selfTest(src, tier = 'high', world = null) {
  const w = world ?? (await buildWorld(src, tier));
  const r = makeRider(w);
  const start = w.getPoi('start');
  let spot = null;
  for (let ring = 0; ring < 60 && !spot; ring++) {
    for (let k = 0; k < 16 && !spot; k++) {
      const a = (k / 16) * Math.PI * 2;
      const x = Math.round(start.x + Math.cos(a) * ring * 4);
      const z = Math.round(start.z + Math.sin(a) * ring * 4);
      if (w.sg.openAt(w.surface, x, z).why !== 'open' || w.water(x, z) > 0) continue;
      const y = w.ground(x, z);
      let level = true;
      for (const [dx, dz] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) if (Math.abs(w.ground(x + dx, z + dz) - y) > 0.4) level = false;
      if (level && nearestThing(w, x, z, 10).dist === null) spot = { x, y, z };
    }
  }
  if (!spot) return { ok: false, line: 'self-test: no open level ground near the start to build the pen on' };
  // the rider moves at all: on ba9726d Player.update read rig.moveYaw, which the scan's stand-in rig lacked, so every
  // try drove him with NaN and the scan ran out its time instead of saying so. A rider who is NaN, or does not get
  // TRIAL.gain m on open level ground in a try, fails here at once, plainly.
  for (const mode of ['foot', 'mounted']) {
    trial(r, mode, spot.x, spot.z, { x: 0, z: 1 });
    const p = r.player.pos;
    if (![p.x, p.y, p.z].every(Number.isFinite)) {
      return { ok: false, spot, line: `self-test FAILED at (${spot.x}, ${spot.z}): the rider ${mode === 'mounted' ? 'in the saddle ' : ''}is at NaN after a try on open level ground (does Player.update read a rig or input field that tools/gate/stuck-world.mjs's stand-ins lack?)` };
    }
    const d = Math.hypot(p.x - spot.x, p.z - spot.z);
    if (d < TRIAL.gain) return { ok: false, spot, line: `self-test FAILED at (${spot.x}, ${spot.z}): the rider ${mode === 'mounted' ? 'in the saddle ' : ''}went ${d.toFixed(2)} m in a ${TRIAL.seconds} s try on open level ground (wants ${TRIAL.gain} m)` };
  }
  const said = [];
  let ok = true;
  for (const mode of ['foot', 'mounted']) {
    const j = judge(r, mode, spot.x, spot.z);
    said.push(`open ${mode} ${j.trap ? 'TRAP' : 'free'}`);
    if (j.trap) ok = false;
  }
  const IN = 1.6;
  const T = 0.2;
  const cy = spot.y + 1;
  const walls = [
    w.physics.addStaticBox(spot.x + IN + T, cy, spot.z, T, 2.5, IN + 2 * T),
    w.physics.addStaticBox(spot.x - IN - T, cy, spot.z, T, 2.5, IN + 2 * T),
    w.physics.addStaticBox(spot.x, cy, spot.z + IN + T, IN + 2 * T, 2.5, T),
    w.physics.addStaticBox(spot.x, cy, spot.z - IN - T, IN + 2 * T, 2.5, T),
  ];
  for (const mode of ['foot', 'mounted']) {
    const j = judge(r, mode, spot.x, spot.z);
    said.push(`pen ${mode} ${j.trap ? 'trap' : `FREE (${j.way}${j.jump ? ', jumping' : ''})`}`);
    if (!j.trap) ok = false;
  }
  for (const h of walls) h.remove();
  return { ok, spot, line: `self-test ${ok ? 'passed' : 'FAILED'} at (${spot.x}, ${spot.z}): ${said.join(', ')}` };
}

// ------------------------------------------------------------------ main

/** Group trap cells into places: cells of either mode that touch (8-neighbours) are one place. */
function places(traps) {
  const key = (x, z) => `${x},${z}`;
  const at = new Map();
  for (const t of traps) {
    const k = key(t.x, t.z);
    if (!at.has(k)) at.set(k, []);
    at.get(k).push(t);
  }
  const seen = new Set();
  const out = [];
  for (const k of at.keys()) {
    if (seen.has(k)) continue;
    const q = [k];
    seen.add(k);
    const cells = [];
    while (q.length) {
      const c = q.pop();
      cells.push(...at.get(c));
      const [x, z] = c.split(',').map(Number);
      for (const [sx, sz] of STEPS) {
        const n = key(x + sx * TRIAL.cell, z + sz * TRIAL.cell);
        if (at.has(n) && !seen.has(n)) {
          seen.add(n);
          q.push(n);
        }
      }
    }
    const n = cells.length;
    const cx = cells.reduce((s, c) => s + c.x, 0) / n;
    const cz = cells.reduce((s, c) => s + c.z, 0) / n;
    const modes = [...new Set(cells.map((c) => c.mode))].sort();
    const whats = new Map();
    for (const c of cells) whats.set(c.near.what, (whats.get(c.near.what) ?? 0) + 1);
    const near = [...whats.entries()].sort((a, b) => b[1] - a[1]).map((e) => e[0]);
    out.push({ x: Math.round(cx), z: Math.round(cz), cells: n, modes, near, list: cells.map((c) => [c.mode, c.x, c.z]) });
  }
  return out.sort((a, b) => b.cells - a.cells || a.x - b.x || a.z - b.z);
}

function controlSrc(from) {
  const common = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: from }).toString().trim();
  return join(dirname(common), '.control/src/src');
}

/** Run the scan. Returns the report (also written to `out`). */
export async function scan({ src, out, workers, tier = 'high', log = () => {} }) {
  const T0 = Date.now();
  const w = await buildWorld(src, tier);
  const st = await selfTest(src, tier, w);
  log(st.line);
  // a rider who cannot leave open ground makes every cell a trap, slowly: say so now, not after the whole grid
  if (!st.ok) {
    return { src, when: new Date().toISOString(), tier, selfTest: { ok: false, line: st.line }, traps: [], places: [], seconds: Math.round((Date.now() - T0) / 100) / 10, line: `SELF-TEST FAILED, no scan: ${st.line}` };
  }

  const nw = Math.max(1, Math.min(16, workers ?? availableParallelism() - 1));
  const pool = [];
  const self = fileURLToPath(import.meta.url);
  await Promise.all(Array.from({ length: nw }, () => new Promise((ok, bad) => {
    const wk = new Worker(self, { workerData: { src, tier } });
    wk.once('error', bad);
    wk.once('message', (m) => (m.type === 'ready' ? ok() : bad(new Error('worker said ' + m.type))));
    pool.push(wk);
  })));
  log(`${nw} workers ready in ${((Date.now() - T0) / 1000).toFixed(1)}s`);

  /** Hand out jobs to the pool, one at a time to each idle worker, and collect every answer. */
  const run = (jobs, onAnswer) => new Promise((done, fail) => {
    let next = 0;
    let open = 0;
    const give = (wk) => {
      if (next >= jobs.length) {
        if (open === 0) done();
        return;
      }
      open++;
      wk.postMessage(jobs[next++]);
    };
    for (const wk of pool) {
      wk.removeAllListeners('message');
      wk.removeAllListeners('error');
      wk.on('error', fail);
      wk.on('message', (m) => {
        open--;
        onAnswer(m);
        give(wk);
        if (next >= jobs.length && open === 0) done();
      });
    }
    for (const wk of pool) give(wk);
  });

  // the ground table, two rows a job
  const grid = { foot: { ys: new Float32Array(N * N), edges: new Uint8Array(N * N) }, mounted: { ys: new Float32Array(N * N), edges: new Uint8Array(N * N) } };
  const rowJobs = [];
  for (let iz = 0; iz < N; iz += 2) rowJobs.push({ type: 'cells', rows: iz + 1 < N ? [iz, iz + 1] : [iz] });
  await run(rowJobs, (m) => {
    m.rows.forEach((iz, k) => {
      for (const mode of ['foot', 'mounted']) {
        grid[mode].ys.set(m[mode][k].ys, iz * N);
        grid[mode].edges.set(m[mode][k].edges, iz * N);
      }
    });
  });
  const tGround = Date.now();
  log(`ground table in ${((tGround - T0) / 1000).toFixed(1)}s`);

  // the flood from the start
  const start = w.getPoi('start');
  const reach = {};
  const toJudge = [];
  for (const mode of ['foot', 'mounted']) {
    const { ys, edges } = grid[mode];
    const open = (i) => !Number.isNaN(ys[i]);
    // the nearest open cell to the start
    let s0 = -1;
    let best = Infinity;
    for (let i = 0; i < N * N; i++) {
      if (!open(i)) continue;
      const d = Math.hypot(coord(i % N) - start.x, coord((i / N) | 0) - start.z);
      if (d < best) {
        best = d;
        s0 = i;
      }
    }
    const seen = new Uint8Array(N * N);
    const q = [s0];
    seen[s0] = 1;
    while (q.length) {
      const i = q.pop();
      const ix = i % N;
      const iz = (i / N) | 0;
      for (let k = 0; k < 8; k++) {
        if (!(edges[i] & (1 << k))) continue;
        const jx = ix + STEPS[k][0];
        const jz = iz + STEPS[k][1];
        if (jx < 0 || jz < 0 || jx >= N || jz >= N) continue;
        const j = jz * N + jx;
        if (seen[j] || !open(j)) continue;
        seen[j] = 1;
        q.push(j);
      }
    }
    let n = 0;
    let nOpen = 0;
    let walled = 0;
    for (let i = 0; i < N * N; i++) {
      if (open(i)) nOpen++;
      if (open(i) && edges[i] !== 255) walled++;
      if (!seen[i]) continue;
      n++;
      toJudge.push([mode, coord(i % N), coord((i / N) | 0)]);
    }
    reach[mode] = { open: nOpen, reached: n, walled, from: [coord(s0 % N), coord((s0 / N) | 0)] };
  }
  log(`flood: foot ${reach.foot.reached} of ${reach.foot.open} open cells (${reach.foot.walled} with a step refused), mounted ${reach.mounted.reached} of ${reach.mounted.open} (${reach.mounted.walled})`);

  // judge every reached cell, 200 a job
  const traps = [];
  const byJump = [];
  const judgeJobs = [];
  for (let i = 0; i < toJudge.length; i += 200) judgeJobs.push({ type: 'judge', cells: toJudge.slice(i, i + 200) });
  await run(judgeJobs, (m) => {
    for (const j of m.res) {
      if (j.trap) traps.push(j);
      else if (j.jump) byJump.push({ mode: j.mode, x: j.x, z: j.z });
    }
  });
  for (const wk of pool) wk.postMessage({ type: 'bye' });
  await Promise.all(pool.map((wk) => new Promise((d) => { wk.once('exit', d); setTimeout(() => { wk.terminate(); d(); }, 2000); })));

  // what each trap is next to
  for (const t of byJump) t.near = nearestThing(w, t.x, t.z).what;
  for (const t of traps) {
    t.y = Math.round(w.ground(t.x, t.z) * 100) / 100;
    const nt = nearestThing(w, t.x, t.z);
    t.near = { what: nt.what, dist: nt.dist === null ? null : Math.round(nt.dist * 100) / 100 };
    delete t.trap;
  }
  // the climbs (order 6.1): every hold on every marked ledge, and each top (stuck-ledges.mjs)
  const ledges = await ledgeScan(w, src);
  if (ledges) traps.push(...ledges.traps);
  log(ledges ? `ledges: ${ledges.holds} holds on ${ledges.ledges} ledges (${ledges.byDrop} let go, ${ledges.byClimb} climbed out), ${ledges.tops.length} tops, ${ledges.traps.length} traps` : 'ledges: none in this tree');
  traps.sort((a, b) => a.mode.localeCompare(b.mode) || a.x - b.x || a.z - b.z);
  const pl = places(traps);
  const secs = (Date.now() - T0) / 1000;
  const count = (m) => traps.filter((t) => t.mode === m).length;
  const report = {
    src,
    when: new Date().toISOString(),
    rule: `a trap: from the spot at rest, none of ${DIRS.length} ways (walking or riding, then jumping) gains ${TRIAL.gain} m in ${TRIAL.seconds} s`,
    grid: { cell: TRIAL.cell, from: -LIM, to: LIM, start: [start.x, start.z] },
    tier,
    selfTest: { ok: st.ok, line: st.line },
    reach,
    freedOnlyByJumping: byJump,
    ledges: ledges ? { routes: ledges.routes, ledges: ledges.ledges, holds: ledges.holds, byDrop: ledges.byDrop, byClimb: ledges.byClimb, tops: ledges.tops } : null,
    traps,
    places: pl,
    seconds: Math.round(secs * 10) / 10,
  };
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(report, null, 1) + '\n');
  const rel = out.startsWith(process.cwd() + '/') ? out.slice(process.cwd().length + 1) : out;
  report.line = `${traps.length} traps (foot ${count('foot')}, mounted ${count('mounted')}${ledges ? `, ledge ${count('ledge')}` : ''}) in ${pl.length} places over ${reach.foot.reached} foot and ${reach.mounted.reached} mounted cells (${byJump.length} more leave only by jumping)${ledges ? ` and ${ledges.holds} holds on ${ledges.ledges} ledges` : ''}; ${st.ok ? 'self-test passed' : 'SELF-TEST FAILED'}; ${secs.toFixed(0)}s; ${rel}`;
  return report;
}

if (isMainThread && process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
  const control = args.includes('--control');
  const repo = resolve(here, '../..');
  const src = resolve(opt('src', control ? controlSrc(repo) : join(repo, 'src')));
  if (!existsSync(join(src, 'actors/player.ts'))) {
    console.log(`stuck-scan: no game source at ${src}`);
    process.exit(2);
  }
  if (args.includes('--self-test')) {
    const st = await selfTest(src);
    console.log('stuck-scan: ' + st.line);
    process.exit(st.ok ? 0 : 2);
  }
  const out = resolve(opt('out', join(here, 'out', control ? 'stuck-scan-control.json' : 'stuck-scan.json')));
  const workers = opt('workers') ? Number(opt('workers')) : undefined;
  const t = Date.now();
  const report = await scan({ src, out, workers, log: (s) => console.log(`  ${((Date.now() - t) / 1000).toFixed(1).padStart(6)}s  ${s}`) });
  for (const p of report.places.slice(0, 40)) console.log(`  place (${p.x}, ${p.z}) ${p.cells} cell(s) ${p.modes.join('+')} near ${p.near.join(', ')}`);
  if (report.places.length > 40) console.log(`  ... ${report.places.length - 40} more places in the file`);
  console.log('stuck-scan: ' + report.line);
  process.exit(!report.selfTest.ok ? 2 : report.traps.length ? 1 : 0);
}
