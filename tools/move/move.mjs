#!/usr/bin/env node
// The move down (order 7.5), brought down by a seeded bot in the running game, by each crossing.
//
//   node tools/move/move.mjs [--via bridge,ford] [--seed 1] [--skip elder:door,...] [--dist <built dir>]
//       [--no-build] [--port 26450] [--session nalati-media-75] [--secs 1500]
//
// The game is built from this checkout (into --dist, default dist/) and served; each run opens a fresh page under
// the media kit's ?media mode (seeded Math.random, fixed 60 Hz clock) and sets the door fixture `move-down` or
// `move-down-ford` (tools/fixtures), which is how the move is reached until chapter 12 (order 7.7):
// Game.startJob('move') stages the herd, the string of loads and the camp's two riders at the high camp with the
// storm forced on. Then tools/move/page.js rides the player's horse by the game's own stick, steered by
// tools/move/drover.js (the same driving tests/move.test.ts runs under node): it ropes loads at the high camp,
// then keeps the back of the herd down the Coiling Dragon Climb and the roads, over the river and into the road
// camp. `--skip` names loads the bot leaves unroped (they are lost).
//
// When the move is done the game is saved and the page reloaded without ?fresh: the save puts the road camp back
// as it was left. A run passes when the move is done in the time; the loads that came are all dry by the bridge
// and all wet by the ford; after the reload the road camp holds exactly the loads and the herd the move kept (what
// was lost is not there); and the mares that arrived are named in the save's own blob. One line a run and a
// last line; exits 0 when every run passes, with no page error.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeSession } from '../media/cdp.mjs';
import { serveDist } from '../replay/replay.mjs';
import { doorQuery, fixtures, openPage, setDoor } from '../fixtures/fixture.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const flag = (n) => args.includes('--' + n);
const say = (s) => console.log('move: ' + s);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const vias = String(opt('via', 'bridge,ford')).split(',');
const seed = Number(opt('seed', 1));
const skip = opt('skip', '') ? String(opt('skip')).split(',') : [];
const session = opt('session', 'nalati-media-75');
const secs = Number(opt('secs', 1500));
const dist = resolve(opt('dist', join(ROOT, 'dist')));

const droverSrc = readFileSync(join(HERE, 'drover.js'), 'utf8').replace('export function createDrover', 'window.createDrover = function createDrover');

async function open(base, sess, via) {
  const fx = structuredClone(fixtures().doors.find((f) => f.id === (via === 'ford' ? 'move-down-ford' : 'move-down')));
  fx.before[0].seed = seed;
  const page = await openPage(base, sess, doorQuery(fx));
  try {
    const first = await setDoor(page, fx);
    await page.P.eval(droverSrc + '\n;0');
    await page.P.eval(readFileSync(join(HERE, 'page.js'), 'utf8') + '\n;0');
    return { page, first, fx };
  } catch (e) {
    await page.close();
    throw e;
  }
}

/** the road camp as the page holds it after a reload: the move put back from the save */
async function reloaded(page, base, fx) {
  await page.P.open(base + '?media&q=medium&shots&hour=' + fx.hour);
  for (let i = 0; i < 240; i++) {
    const ok = await page.P.eval('!!(window.__game && window.__game.move && window.__game.hud && document.readyState === "complete")', 10000).catch(() => false);
    if (ok) break;
    await sleep(500);
  }
  const back = await page.P.eval(`(() => {
    const G = window.__game, J = G.move && G.move.job;
    if (!J) return null;
    const raw = JSON.parse(localStorage.getItem('nalati.save.v2') || 'null');
    const blob = raw && raw.state && raw.state.blobs ? raw.state.blobs.move : null;
    return {
      phase: J.phase,
      loads: J.loads.map((l) => ({ id: l.id, state: l.state, arrived: l.arrived })),
      herd: J.herd.map((h) => ({ id: h.id, state: h.state })),
      mares: blob ? blob.mares : null,
      blobPhase: blob ? blob.phase : null,
    };
  })()`);
  if (!back) return back;
  // the camp stays (order 8.4's flag, set when the Khan falls): the loads come off and the camp is pitched there
  back.stays = await page.P.eval(`(async () => {
    const G = window.__game;
    G.logic.setFlag('camp:stays');
    await new Promise((r) => setTimeout(r, 1500));
    return { off: G.move.stays, site: G.logic.kept('site') };
  })()`, 20000).catch((e) => ({ error: String(e) }));
  return back;
}

function judge(via, r, back, errors) {
  const came = r.loadLost.length;
  const loadsOk = via === 'bridge' ? r.wet === 0 && r.dry === 10 - came : r.dry === 0 && r.wet === 10 - came;
  const skipped = skip.every((id) => r.loadLost.includes(id));
  let backOk = !!back && back.phase === 'done' && back.blobPhase === 'done';
  if (backOk) {
    for (const l of back.loads) if ((l.state === 'lost') !== r.loadLost.includes(l.id) || (l.state !== 'lost' && !l.arrived)) backOk = false;
    for (const h of back.herd) if ((h.state === 'arrived') !== r.arrived.includes(h.id)) backOk = false;
  }
  const named = !!back && Array.isArray(back.mares) && back.mares.length > 0 && back.mares.length === r.mares.length && back.mares.every((n) => r.mares.includes(n));
  const stays = !!back && back.stays && back.stays.off === true && back.stays.site === 'road';
  const ok = r.phase === 'done' && loadsOk && skipped && backOk && named && stays && !errors.length;
  return {
    ok,
    text: `${ok ? 'pass' : 'FAIL'} ${via}, seed ${seed}: ${r.phase} at ${r.secs.toFixed(0)} s; loads ${r.dry} dry, ${r.wet} wet, ${r.lost} lost${r.loadLost.length ? ' (' + r.loadLost.join(', ') + ')' : ''}; `
      + `${r.arrived.length} of 12 of the herd arrived, lost ${r.lostAnimals.map((l) => l.id + ' (' + l.why + ')').join(', ') || 'none'}; ${r.strokes} strokes of thunder; `
      + `after the reload the road camp ${backOk ? 'holds what the move kept and nothing it lost' : 'DIFFERS: ' + JSON.stringify(back)}; the save names ${named ? back.mares.join(', ') : 'NO mares'}; `
      + `${stays ? 'with camp:stays the loads come off and the camp is pitched at the road camp' : 'camp:stays NOT taken: ' + JSON.stringify(back && back.stays)}; `
      + (errors.length ? 'page error: ' + errors[0] : 'no page error'),
  };
}

if (!flag('no-build')) {
  say(`building this checkout into ${dist} ...`);
  execFileSync(join(ROOT, 'node_modules/.bin/vite'), ['build', '--logLevel', 'warn', '--outDir', dist, '--emptyOutDir'], { cwd: ROOT, stdio: 'inherit' });
}
const rev = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
const server = await serveDist(dist, Number(opt('port', 26450)));
const sessions = new Set();
for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, async () => { for (const s of sessions) await closeSession(s); server.stop(); process.exit(130); });
let code = 1;
try {
  let passed = 0;
  for (let i = 0; i < vias.length; i++) {
    const via = vias[i], sess = session + '-' + (i + 1);
    sessions.add(sess);
    let res;
    try {
      const { page, fx } = await open(server.url, sess, via);
      try {
        const b = await page.P.eval(`MOVEBOT.begin(${JSON.stringify({ secs, skip })})`);
        say(`${via}: begun, ${b.herd} of the herd, ${b.loads} loads, the storm ${b.storm || 'off'}`);
        const r = await page.ev('MOVEBOT.run()', 6 * 3600 * 1000);
        const back = await reloaded(page, server.url, fx);
        res = judge(via, r, back, page.errors);
      } finally {
        await page.close();
      }
    } catch (e) {
      res = { ok: false, text: `FAIL ${via}, seed ${seed}: ${String(e?.message || e).split('\n')[0]}` };
    }
    say(res.text);
    if (res.ok) passed++;
  }
  say(`${passed === vias.length ? 'PASS' : 'FAIL'} ${passed} of ${vias.length} crossings on build ${rev}: the camp at the road camp, the loads dry by the bridge and wet by the ford, the road camp after a reload as the move left it, and the mares that came named in the save`);
  code = passed === vias.length ? 0 : 1;
} catch (e) {
  say('FAIL ' + (e?.stack || e));
} finally {
  for (const s of sessions) await closeSession(s).catch(() => {});
  server.stop();
}
process.exit(code);
