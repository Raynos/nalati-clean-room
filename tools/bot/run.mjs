#!/usr/bin/env node
// Runs the playthrough bot (tools/bot/bot.js) in its own agent-browser
// session against the Vite dev server, streams its log, saves screenshots and
// the final report into tools/bot/out/, and always closes the browser.
//
// usage: node tools/bot/run.mjs [--skip] [--speed N] [--timeout S] [--minutes M]
//                               [--resume] [--load FILE] [--url http://localhost:26183]
//   --skip      on a stalled step: log BLOCKED, screenshot, logic.debugStep(), go on
//   --speed     simulation frames per animation frame (default 16)
//   --timeout   game seconds without quest progress before BLOCKED (default 900)
//   --minutes   wall-clock limit for the whole run (default 60)
//   --resume    keep the save in this session's browser (default: ?fresh)
//   --load F    carry on from the saves in F (each run ends by writing its saves to out/save-*.json)
//   --from      test setup: debugStep to this main step first (e.g. mq_bow:2)
//   --hour      test setup: set the sky hour
//   --place x,z test setup: stand the rider at x,z mounted (no settling: in the river too)
//   --ranged ID test setup: put this item in the ranged slot (e.g. jav_iron, as the game puts on a first pick-up)
//   --grind     under the next quest's level minus the slack: hunt near-level enemies first
//   --grind-slack N  levels under the quest level that are fine (default 1)
//   --session S  browser session (default nalati-bot; must start with nalati-bot)
//   --patch-bow survey: chain player.onShoot to the arrow simulation (missing in game.ts)
//   --trace     a line every 3 s on a boss fight (distance, speeds, stamina, pose)
//   --query     extra URL query (e.g. "hour=19&freeze") appended as is
//   --side      side content too: side quests, bounties, races, kokpar, happenings (side.js)
//   --side-only a,b  test: only these side jobs (ids from side.js AGENDA)
//   --accept a,b     test setup: take these quests or board jobs at once (the board deals its three at random)
//   --side-timeout S  game seconds without progress before a side job is given up (default 600)
//   --kokpar-pull B  the button kokpar pulls and grabs with: attack (default) or interact
//   --race-idle ID   test: start race ID and sit still at the start until its clock runs out
//   --stop-at KEY    end the run when this quest step begins (e.g. mq_courier:3)
//   --via V          chapter 12's crossing told the elder: bridge (default) or ford
//   --side-stop      end the run once the --side-only jobs are all through
//   --ledge-flee     test: drop off Lotus Ledge with Ak Bars on the rider, ride 76 m off, trace the leopard
//   --bot P     where the page imports the bot from (default /tools/bot/bot.js, the dev
//               server; ./bot/bot.js for a static snapshot, see snapshot.sh)

import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MEM, MEM_EVERY } from './mem.mjs';

const here = dirname(fileURLToPath(import.meta.url));
/** the stretch watch (QA A1, tools/gate/stretch/watch.js), put into the page beside the bot */
const STRETCH = readFileSync(join(here, '../gate/stretch/watch.js'), 'utf8');
/** the bodies watch (QA B, tools/gate/bodies/watch.js): no body through another */
const BODIES = readFileSync(join(here, '../gate/bodies/watch.js'), 'utf8');
/** the lens watch (QA C, tools/gate/lens/watch.js): the camera in no hillside and no trunk */
const LENS = readFileSync(join(here, '../gate/lens/watch.js'), 'utf8');
const OUT = join(here, 'out');
mkdirSync(OUT, { recursive: true });
const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const val = (n, d) => {
  const i = args.indexOf(n);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : d;
};
const opts = {
  skip: flag('--skip'),
  speed: Number(val('--speed', 16)),
  stepTimeout: Number(val('--timeout', 900)),
};
if (val('--from', '')) opts.from = val('--from', '');
if (flag('--patch-bow')) opts.patchBow = true;
if (flag('--grind')) opts.grind = true;
if (flag('--trace')) opts.trace = true;
if (val('--nodrink-once', '')) opts.noDrinkOnce = val('--nodrink-once', '');
if (flag('--khan-fall')) opts.khanFall = true;
if (flag('--side')) opts.side = true;
if (val('--side-only', '')) opts.sideOnly = val('--side-only', '');
if (val('--accept', '')) opts.accept = val('--accept', '');
if (val('--side-timeout', '')) opts.sideTimeout = Number(val('--side-timeout', '600'));
if (val('--kokpar-pull', '')) opts.kokparPull = val('--kokpar-pull', 'attack');
if (val('--race-idle', '')) opts.raceIdle = val('--race-idle', '');
if (val('--stop-at', '')) opts.stopAt = val('--stop-at', '');
// a picture S seconds into each step, and every 30 s after (a board of the beats)
if (val('--step-shots', '')) opts.stepShots = Number(val('--step-shots', '2'));
if (flag('--side-stop')) opts.sideStop = true;
if (flag('--ledge-flee')) opts.ledgeFlee = true;
if (val('--grind-slack', '')) opts.grindSlack = Number(val('--grind-slack', '1'));
if (val('--hour', '')) opts.hour = Number(val('--hour', ''));
if (val('--place', '')) opts.place = val('--place', '').split(',').map(Number);
if (val('--ranged', '')) opts.ranged = val('--ranged', '');
// chapter 12's crossing, told the elder (order 7.7): bridge (default) or ford
if (val('--via', '')) opts.via = val('--via', '');
const minutes = Number(val('--minutes', 60));
const base = val('--url', 'http://localhost:26183');
const query = val('--query', '');
const botPath = val('--bot', '/tools/bot/bot.js');
// a second bot session must also start with nalati-bot, or nalati-sf (the swarm-faults lane's); the developer's nalati-main is never touched
const session = val('--session', 'nalati-bot');
if (!/^nalati-(bot|sf)/.test(session)) throw new Error('--session must start with nalati-bot or nalati-sf');
const env = { ...process.env, AGENT_BROWSER_SESSION: session };
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const logPath = join(OUT, `run-${stamp}.log`);
const logLines = [];

function ab(...a) {
  return execFileSync('agent-browser', a, { env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 120000 }).trim();
}
function evalJs(js) {
  const out = ab('eval', js);
  try {
    return JSON.parse(out);
  } catch {
    return out;
  }
}
function say(s) {
  console.log(s);
  logLines.push(s);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function inject(fresh) {
  // notitle: skip the "Ride out" title card (it blocks input until tapped)
  const q = ['notitle', fresh ? 'fresh' : '', query].filter(Boolean).join('&');
  ab('open', `${base}/?${q}`);
  ab('set', 'viewport', '402', '874', '2');
  for (let i = 0; i < 60; i++) {
    const ok = evalJs('typeof window.__game');
    if (ok === 'object') break;
    await sleep(500);
  }
  await sleep(1500);
  // the stretch watch (QA A1): every frame, no body's bone past 1.3 times its rest length
  say(`stretch watch: ${evalJs(STRETCH + '\n;window.__stretch.install()')}`);
  // the bodies watch (QA B): no two horses deeper than 0.3 m into each other, none into a man on foot
  say(`bodies watch: ${evalJs(BODIES + '\n;window.__bodies.install()')}`);
  // the lens watch (QA C): the camera's near plane in no hillside and no tree's trunk
  say(`lens watch: ${evalJs(LENS + '\n;window.__lensWatch.install()')}`);
  // no ?v= on the URL: side.js imports '/tools/bot/bot.js' as is, and a second copy of bot.js has no game (g null);
  // the page was just loaded, so its module map holds no older bot
  const r = evalJs(`import('${botPath}').then((m) => m.start(${JSON.stringify(opts)})).catch((e) => 'ERR ' + e.stack)`);
  say(`bot: ${typeof r === 'string' ? r : JSON.stringify(r)}`);
}

async function main() {
  try {
    ab('close');
  } catch {
    // no session yet
  }
  for (let i = 0; ; i++) {
    await sleep(1500);
    try {
      ab('open', 'about:blank');
      break;
    } catch (e) {
      if (i > 5) throw e;
    }
  }
  try {
    // no hot reload in this session: a save in the editor must not restart the run
    ab('network', 'route', '**/@vite/client', '--abort');
  } catch (e) {
    say('could not block the Vite client: ' + e.message);
  }
  // --load FILE: the game's saves (a save-*.json this runner wrote at a run's end) put in the browser before the game
  // loads, so a run carries on from where another stopped (as --resume does in a browser that was never closed)
  const loadFile = val('--load', '');
  if (loadFile) {
    let saves = JSON.parse(readFileSync(loadFile, 'utf8'));
    if (typeof saves === 'string') saves = JSON.parse(saves);
    // a page of the same origin that is not the game, so nothing saves over them before the game reads them
    ab('open', `${base}/tools/bot/run.sh`);
    say(`loaded saves from ${loadFile}: ${evalJs(`(() => { const s = ${JSON.stringify(saves)}; for (const k of Object.keys(s)) localStorage.setItem(k, s[k]); return Object.keys(s).join(', '); })()`)}`);
  }
  await inject(!flag('--resume') && !loadFile);
  const t0 = Date.now();
  let last = null;
  let reloads = 0;
  let memAt = 0;
  for (;;) {
    await sleep(2500);
    // the page's memory once a minute (mem.mjs), so a browser that dies can be read for growth
    if (Date.now() - memAt >= MEM_EVERY) {
      memAt = Date.now();
      try {
        say('mem: ' + evalJs(MEM));
      } catch (e) {
        say('mem failed: ' + e.message);
      }
    }
    let poll;
    try {
      poll = evalJs('window.__bot ? window.__bot.poll() : "NOBOT"');
    } catch (e) {
      say('poll failed: ' + e.message);
      continue;
    }
    if (poll === 'NOBOT') {
      // the page reloaded under us: carry on from the save
      reloads++;
      say(`page reloaded (${reloads}); re-injecting from the save`);
      if (reloads > 5) break;
      await inject(false);
      continue;
    }
    const p = typeof poll === 'string' ? JSON.parse(poll) : poll;
    for (const l of p.lines) say(l);
    for (const s of p.shots) {
      const file = join(OUT, `${stamp}-${s.name}.jpg`);
      writeFileSync(file, Buffer.from(s.data.split(',')[1], 'base64'));
      say(`screenshot ${file}`);
    }
    last = p.status;
    const st = p.status;
    process.stdout.write(`  .. t=${st.t}s ${st.step} ${st.doing} pos=${st.pos} hp=${st.hp}/${st.maxHp} L${st.lvl} h=${st.hour} fps=${st.fps}\n`);
    if (st.done || !st.running) break;
    if (Date.now() - t0 > minutes * 60000) {
      say('wall-clock limit reached');
      evalJs('window.__bot.stop()');
      await sleep(500);
      break;
    }
  }
  let report = null;
  try {
    report = evalJs('window.__bot ? window.__bot.report() : null');
    if (typeof report === 'string') report = JSON.parse(report);
  } catch (e) {
    say('report failed: ' + e.message);
  }
  if (report) {
    writeFileSync(join(OUT, `report-${stamp}.json`), JSON.stringify(report, null, 2));
    say('');
    say(`game time ${report.t}s, deaths ${report.deaths}, potions ${report.potions}, damage taken ${report.dmg}, level ${report.level}, complete ${report.complete}`);
    say('step                  secs  qL  L0>L1 deaths  dmg  pots result');
    for (const s of report.steps) {
      say(`${s.key.padEnd(20)} ${String(Math.round(s.secs)).padStart(5)} ${String(s.qlevel).padStart(3)} ${String(s.lvl0).padStart(3)}>${String(s.lvl1).padEnd(3)} ${String(s.deaths).padStart(5)} ${String(s.dmg).padStart(5)} ${String(s.potions).padStart(4)} ${s.result}${s.grind ? ' (grind ' + s.grind + 's)' : ''}`);
      for (const n of s.notes) say(`    - ${n}`);
    }
    if (report.side) say('SIDE ' + JSON.stringify(report.side));
  }
  try {
    const st = evalJs('window.__stretch ? JSON.stringify(window.__stretch.report()) : null');
    const s = typeof st === 'string' ? JSON.parse(st) : st;
    if (s) {
      if (report) writeFileSync(join(OUT, `report-${stamp}.json`), JSON.stringify({ ...report, stretch: s }, null, 2));
      say(`${s.bad || s.error ? 'STRETCH FAIL' : 'stretch ok'}: ${s.bad}/${s.frames} frames with a body stretched past ${s.limit}x, worst ${s.worst}x${s.first.length ? '; first ' + JSON.stringify(s.first[0]) : ''}${s.error ? '; the watch threw: ' + s.error.split('\n')[0] : ''}`);
      if (s.bad || s.error) process.exitCode = 1;
    }
  } catch (e) {
    say('stretch report failed: ' + e.message);
  }
  try {
    const bt = evalJs('window.__bodies ? JSON.stringify(window.__bodies.report()) : null');
    const b = typeof bt === 'string' ? JSON.parse(bt) : bt;
    if (b) {
      writeFileSync(join(OUT, `bodies-${stamp}.json`), JSON.stringify(b, null, 2));
      say(`${b.bad || b.error ? 'BODIES FAIL' : 'bodies ok'}: ${b.bad}/${b.frames} frames with a body through another (horses ${b.limit.horse} m, a man on foot ${b.limit.foot} m), worst ${b.worst} m${b.warn ? `; warned ${b.warn} frames of the herd jostling (to ${b.warnWorst} m, under ${b.limit.herdDeep} m and ${b.limit.herdHeld} s)` : ''}${b.first.length ? '; first ' + JSON.stringify(b.first[0]) : ''}${b.error ? '; the watch threw: ' + b.error.split('\n')[0] : ''}`);
      if (b.bad || b.error) process.exitCode = 1;
    }
  } catch (e) {
    say('bodies report failed: ' + e.message);
  }
  try {
    const lt = evalJs('window.__lensWatch ? JSON.stringify(window.__lensWatch.report()) : null');
    const l = typeof lt === 'string' ? JSON.parse(lt) : lt;
    if (l) {
      writeFileSync(join(OUT, `lens-${stamp}.json`), JSON.stringify(l, null, 2));
      say(`${l.bad || l.error ? 'LENS FAIL' : 'lens ok'}: ${l.bad}/${l.frames} frames with the lens in something (${Object.entries(l.things).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'}), deepest under the land ${l.worst} m; by mode ${JSON.stringify(l.modes || {})} (each kind's worst frames and cells: lens-${stamp}.json)${l.first.length ? '; first ' + JSON.stringify(l.first[0]) : ''}${l.error ? '; the watch threw: ' + l.error.split('\n')[0] : ''}`);
      if (l.bad || l.error) process.exitCode = 1;
    }
  } catch (e) {
    say('lens report failed: ' + e.message);
  }
  void last;
}

main()
  .catch((e) => say('runner error: ' + (e.stack || e)))
  .finally(() => {
    try {
      // the game's saves as the run left them, for a later run's --load
      const s = evalJs('JSON.stringify(Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith("nalati.")).map((k) => [k, localStorage.getItem(k)])))');
      if (s && s !== '{}') {
        const f = join(OUT, `save-${stamp}.json`);
        writeFileSync(f, typeof s === 'string' ? s : JSON.stringify(s));
        say('saves kept: ' + f);
      }
    } catch (e) {
      say('saves not kept: ' + e.message);
    }
    try {
      ab('close');
    } catch {
      // already closed
    }
    writeFileSync(logPath, logLines.join('\n') + '\n');
    console.log('log: ' + logPath);
  });
