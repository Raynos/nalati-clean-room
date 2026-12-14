#!/usr/bin/env node
// The summer goes on (order 8.7): three days of the clock after the ending, by a bot in the running game.
//
//   node tools/summer/summer.mjs [--dist <built dir>] [--no-build] [--port 26547] [--session nalati-summer] [--out <dir>]
//
// The game is built from this checkout (into --dist, default dist/) and served; one fresh page under the media kit's
// ?media mode (seeded, fixed 60 Hz clock) is stepped through the story to the Khan's fall by the game's own debugStep,
// the end card closed by its button, and the camp stood at the road camp as chapter 12 leaves it. Then three days of
// the clock (tools/summer/page.js), each looked at in the game:
//   - the wild herd's pasture by the hour (day 1: the herd seen walking to the tarn at dawn and to the Running Ground
//     by day; each day its home at dawn, noon, dusk and night);
//   - the board's three jobs, and the rivals' top paces in each race, faster each day;
//   - the calls: two a day, each put up as the game puts one up (its sign and the rider who takes the flank), and on
//     day 3 the sixth, the Storm Walker on the Table, with the riders gathered round him and his weather, brought down;
//   - the camp's move each dawn: day 1 on point (told to the elder; it waits for him, and the drover rides it in by
//     the game's own stick, tools/move/page.js), days 2 and 3 on its own while he is away;
//   - the barrow entered again by its door (day 2), its dead at 20; V1's rares on their places (day 3).
// One line for each thing seen, a shot of the point move, the Walker and the barrow in --out, and a last line; exits 0
// when each was seen as it should be, with no page error.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeSession } from '../media/cdp.mjs';
import { serveDist } from '../replay/replay.mjs';
import { openPage } from '../fixtures/fixture.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const flag = (n) => args.includes('--' + n);
const say = (s) => console.log('summer: ' + s);
const dist = resolve(opt('dist', join(ROOT, 'dist')));
const out = resolve(opt('out', join(ROOT, 'tools/summer/out')));
const session = opt('session', 'nalati-summer');
mkdirSync(out, { recursive: true });

if (!flag('no-build')) {
  say(`building this checkout into ${dist} ...`);
  execFileSync(join(ROOT, 'node_modules/.bin/vite'), ['build', '--logLevel', 'warn', '--outDir', dist, '--emptyOutDir'], { cwd: ROOT, stdio: 'inherit' });
}
const rev = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
const server = await serveDist(dist, Number(opt('port', 26547)));
for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, async () => { await closeSession(session); server.stop(); process.exit(130); });

const droverSrc = readFileSync(join(ROOT, 'tools/move/drover.js'), 'utf8').replace('export function createDrover', 'window.createDrover = function createDrover');
const fails = [];
const check = (ok, line) => {
  say(`${ok ? 'ok  ' : 'FAIL'} ${line}`);
  if (!ok) fails.push(line);
};
const J = (v) => JSON.stringify(v);

let code = 1;
let page = null;
try {
  page = await openPage(server.url, session, 'fresh&hour=12');
  for (const f of ['tools/gate/probes/probe.js']) await page.P.eval(readFileSync(join(ROOT, f), 'utf8') + '\n;0');
  await page.P.eval(droverSrc + '\n;0');
  await page.P.eval(readFileSync(join(ROOT, 'tools/move/page.js'), 'utf8') + '\n;0');
  await page.P.eval(readFileSync(join(HERE, 'page.js'), 'utf8') + '\n;0');
  const ev = (expr, ms = 600000) => page.ev(expr, ms);
  /** a shot when the page asks for one (window.SUMMER_SHOT), while a step runs */
  const shooting = async (expr, ms) => {
    let done = false;
    const run = ev(expr, ms).finally(() => { done = true; });
    // (handled now: a page lost while the shots are polled rejects it before it is returned, and node would end there,
    // with the server and the browser left up and no last line)
    run.catch(() => {});
    while (!done) {
      const want = await page.P.eval('(() => { const s = window.SUMMER_SHOT; window.SUMMER_SHOT = null; return s; })()', 10000).catch(() => null);
      if (want) {
        const jpg = await page.P.shot(402, 874, 1).catch(() => null);
        if (jpg) writeFileSync(join(out, `${want}.jpg`), jpg);
      }
      await new Promise((r) => setTimeout(r, 400));
    }
    return run;
  };

  const s = await ev('SUMMERBOT.setup()');
  check(s.fallen && s.front === '' && s.site === 'road', `after the Khan (level ${s.level}, day ${s.day}): the end card closed, the camp at the road camp (${s.staged} move ${s.phase})`);

  const paces = [];
  // each day by the clock: the move at dawn, the herd at 7 and 12, the board, the day's calls from 13, the barrow,
  // the Walker or the rares, the herd at 19 and 23, and a call of the night
  const PLAN = {
    1: { calls: [['hap_wolf_raid', [44, 104], 13], ['hap_stampede', [190, -150], 14]], point: true },
    2: { calls: [['hap_caravan', [118, 20], 13], ['hap_storm_front', [180, -130], 14]], point: false, barrow: 15 },
    3: { calls: [], night: [['hap_ghost_procession', [150, -80], 23.5]], point: false, walker: 13, rares: 15 },
  };
  for (let d = 1; d <= 3; d++) {
    const P = PLAN[d];
    const calls = async (list) => {
      for (const [id, where, h] of list) {
        const c = await ev(`SUMMERBOT.call(${J(id)}, ${J(where)}, ${h})`);
        check(c.up && c.kind && c.sign && (c.flank || c.gathered.length), `day ${d}: the call ${id} went up at ${h}h (${c.kind}, its sign ${c.sign}), ${c.flank ? c.flank + ' took the flank' : c.gathered.length + ' gathered'}; given up, it keeps '${c.kept}'`);
      }
    };
    // the camp's move at dawn
    const m = await shooting(`SUMMERBOT.campMove(${P.point})`, 3 * 3600 * 1000);
    const moved = m.last && m.site && m.site !== m.from && m.blob === m.site && m.staged && m.staged.trip === m.site && m.staged.phase === 'done';
    // (the elder offers the other of the two: on point when he is not, off it when he is)
    const told = (m.options.includes('point:on') || m.options.includes('point:off')) && m.answered;
    // (on point he rides it in the saddle, and brings the herd in: all but two of those that set out, as under node)
    const rode = !P.point || (m.saddled && m.ride && m.ride.phase === 'done' && m.ride.strokes === 0 && m.ride.arrived >= m.ride.set - 2);
    check(moved && told && rode && m.last.point === P.point && m.waitedBeforeDawn,
      `day ${d}: the camp moved ${m.from} -> ${m.site} ${P.point ? 'with him on point' : 'on its own while he was away'}${m.ride ? ` (rode it in ${m.ride.secs} s${m.saddled ? ' in the saddle' : ' NOT in the saddle'}: ${m.ride.arrived} of the ${m.ride.set} of the herd in, lost ${m.ride.lost.join(', ') || 'none'}, ${m.ride.strokes} strokes of thunder)` : ''}; the board now at ${m.board}; ${m.staged && m.staged.beasts} of the camp's beasts stand there`);
    // the herd's pasture by the hour (dawn and noon; dusk and night below)
    const homes = [];
    for (const h of [7, 12]) homes.push(await ev(`SUMMERBOT.pasture(${h}, ${d === 1})`));
    // the board and the rivals
    const br = await ev('SUMMERBOT.boardAndRivals()');
    paces.push(br.rivals);
    const faster = d === 1 || Object.keys(br.rivals).every((id) => paces[d - 2][id] && br.rivals[id].every((v, i) => v > paces[d - 2][id][i]));
    check(br.board.length >= 3 && faster && Object.keys(br.rivals).length > 0, `day ${d}: the board deals ${br.board.length} (${br.board.join(', ')}); the rivals' top paces ${J(br.rivals)}${d > 1 ? (faster ? ', each faster than yesterday' : ', NOT faster') : ''}`);
    // the calls of the day
    await calls(P.calls);
    if (P.barrow) {
      const b = await shooting(`SUMMERBOT.barrow(${P.barrow})`, 600000);
      check(!!b.room && b.at20, `day ${d}: the barrow entered again by its door (${b.room}): ${b.dead.join(', ')}`);
    }
    if (P.walker) {
      const w = await shooting(`SUMMERBOT.walker(${P.walker})`, 600000);
      const ring = w.ring.length >= 3 && w.ring.every((r) => Math.abs(r.d - 30) < 8);
      check(w.up && w.kind === 'walker' && !!w.walker && w.walker.level === 20 && ring && w.forced && w.storm > 0.2 && w.felled && w.kept === 'felled' && w.after === 0,
        `day ${d}: the sixth call: the Storm Walker (${w.walker ? `${w.walker.id} at ${w.walker.level}, at ${w.walker.at}` : 'NOT out'}) on the Table in his weather (${w.forced ? 'a storm held on him' : 'NO storm held'}, rain ${w.storm} where he stands), ${w.ring.length} riders gathered round him (${w.ring.map((r) => `${r.id} ${r.d} m`).join(', ')}); brought down, it keeps '${w.kept}', and the riders go back`);
    }
    if (P.rares) {
      const r = await ev(`SUMMERBOT.rares(${P.rares})`);
      check(r.every((q) => q.out), `day ${d}: V1's rares on their places: ${r.map((q) => `${q.id} ${q.out ? q.enemy : 'NOT out'}`).join(', ')}`);
    }
    for (const h of [19, 23]) homes.push(await ev(`SUMMERBOT.pasture(${h}, false)`));
    const at = new Set(homes.map((p) => p.home.join(',')));
    const walked = homes.filter((p) => p.herd).every((p) => p.off < 45);
    check(at.size >= 3 && walked, `day ${d}: the herd's pasture by the hour ${homes.map((p) => `${p.hour}h ${p.home}${p.herd ? ` (the herd at ${p.herd}, ${p.off} m off after ${p.secs} s${p.ran ? `, back from a Stampede (${p.ran})` : ''})` : ''}`).join('; ')}`);
    await calls(P.night ?? []);
  }
  const banners = await ev('SUMMERBOT.banners()');
  const said = banners.filter((b) => /camp|Storm Walker|Happening|Call/i.test(b.kind + ' ' + b.text)).map((b) => `d${b.day} ${b.hour}h ${b.kind}: ${b.text}${b.sub ? ' (' + b.sub + ')' : ''}`);
  writeFileSync(join(out, 'banners.txt'), said.join('\n') + '\n');
  check(!page.errors.length, page.errors.length ? `page error: ${page.errors[0]}` : 'no page error');
  say(`${fails.length ? 'FAIL' : 'PASS'} three days of the clock after the ending on build ${rev}: ${fails.length ? fails.length + ' not seen' : 'the herd\'s pasture, the board, the rivals, the calls and the Walker, the camp\'s moves, the barrow and the rares'}; shots and banners in ${out}`);
  code = fails.length ? 1 : 0;
} catch (e) {
  say('FAIL ' + (e?.stack || e));
} finally {
  if (page) await page.close().catch(() => {});
  await closeSession(session).catch(() => {});
  server.stop();
}
process.exit(code);
