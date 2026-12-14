#!/usr/bin/env node
// Fixtures (order 1.8): door fixtures for every fight and set piece, and save
// fixtures made by playing.
//
//   node tools/fixtures/fixture.mjs apply <door-id> [--control]
//   node tools/fixtures/fixture.mjs verify-all [--control] [--only a,b] [--workers 1]
//   node tools/fixtures/fixture.mjs load <save-id> [--control]
//   node tools/fixtures/fixture.mjs load-all [--control]
//   node tools/fixtures/fixture.mjs play <save-id> | play-all [--only a,b] [--workers N] [--stop-at KEY]
//                                   [--minutes M] [--bot /bot/bot.js]
//   node tools/fixtures/fixture.mjs record-saves --control [--minutes 90]
//   node tools/fixtures/fixture.mjs list
//
// Options: --dist <dir> (the built game; default dist/, or the main repo's
// .control/dist with --control), --url <address> (a served build instead),
// --session <name> (default nalati-bot-fix-<pid>), --shots (write each first
// frame to tools/fixtures/out/<id>.jpg).
//
// A door fixture (tools/fixtures/fixtures.json, kind "door") is a restore for
// review only (V2-BUILD 7.13). It is set from outside: the page is opened
// under the media kit's ?media mode (seeded Math.random, fixed 60 Hz clock)
// with V1's own ?fresh, ?hour and ?level, and page.js then writes through
// window.__game: the step by the game's own logic.debugStep(), the place by
// the game's own travel (every teleport goes through open ground), mounted
// or on foot, and the actors: the game's own spawn groups are let fill
// first, and only a kind still missing is spawned. Then the frame pump is
// frozen and that first frame is checked:
//   - on its own ground: within the ground's radius of its spot, in its room;
//   - its actors there: each named actor alive within its distance, in the
//     rider's room (the herd, the rivals, the stallion, the storm likewise);
//   - the player in control: alive, no conversation, panel, card or fade, not
//     held, mounted or on foot as named, and a real key (W, else S, A, D),
//     sent over the DevTools protocol as a keyboard sends it, moves him.
//
// A save fixture (tools/fixtures/saves/<id>.json, kind "save") is a real save,
// made by the bot playing the control from a new save (record-saves): every
// `nalati.` key at the start of each chapter and in the middle of each kind
// of step. `load` writes its keys into a fresh page before the game boots
// (no localStorage.clear(), ever) and checks that the game reads back its
// chapter, its step and its level.
//
// Prints one line a fixture and a last line; exits 0 when all pass. Every
// browser session and server is closed.
import { mkdirSync, readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { serveDist } from '../replay/replay.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const SAVES = join(HERE, 'saves');
const OUT = join(HERE, 'out');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const QUERY = 'q=medium&shots';
const VIEW = [402, 874, 2];

export const fixtures = () => JSON.parse(readFileSync(join(HERE, 'fixtures.json'), 'utf8'));

// ------------------------------------------------------------ the page

/**
 * Open one page in its own session. pre: script run before the game's own
 * (after the media kit's init.js); returns { P, errors, ev, close }.
 */
export async function openPage(base, session, query, pre = '', { fast = true } = {}) {
  const init = 'window.__MEDIA_OPTS = ' + JSON.stringify({ touch: true, fresh: false, virtualNow: true }) + ';\n'
    + readFileSync(join(ROOT, 'tools/media/init.js'), 'utf8') + '\n'
    // frames pumped back to back from the first one: no frame waits on the display, which a busy or covered
    // window may not paint (a frame left waiting on requestAnimationFrame stalled the pump for good)
    + (fast ? 'if (window.__media) window.__media.fast = true;\n' : '') + pre;
  const P = await connect(await browserUrlAsync(session));
  const ping = setInterval(() => { ab(session, 'get', 'url').catch(() => {}); }, 30000);
  const errors = [];
  const close = async () => { clearInterval(ping); try { P.close(); } catch { /* gone */ } await closeSession(session); };
  try {
    P.on((m) => {
      if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description?.split('\n')[0] || m.params.exceptionDetails?.text);
      // the game catches some throws and logs them: a boot that dies says so here
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(String(m.params.args?.[0]?.description || m.params.args?.[0]?.value || '').split('\n').slice(0, 2).join(' '));
    });
    await P.viewport(...VIEW);
    await P.initScript(init);
    await P.open(base + (base.includes('?') ? '&' : '?') + 'media&' + QUERY + (query ? '&' + query : ''));
    for (let i = 0; ; i++) {
      const ok = await P.eval('!!(window.__game && window.__game.hud && window.__game.world && window.__game.hud.mapImage && document.readyState === "complete")', 10000).catch(() => false);
      if (ok) break;
      if (i > 240 || (i > 40 && errors.length && !(await P.eval('!!window.__game', 10000).catch(() => false)))) throw new Error('the game did not boot' + (errors.length ? ': ' + errors[0] : ' in 120 s'));
      await sleep(500);
    }
    // a long page promise is started and polled, never awaited over the protocol
    const ev = async (expr, ms = 120000) => {
      const id = await P.eval(`(() => { const id = (window.__fixN = (window.__fixN || 0) + 1); const box = (window.__fixBox = window.__fixBox || {}); box[id] = { s: 'run' }; Promise.resolve().then(() => ${expr}).then((v) => { box[id] = { s: 'ok', v }; }, (e) => { box[id] = { s: 'err', e: String(e && e.stack || e) }; }); return id; })()`, 10000);
      const t0 = Date.now();
      for (;;) {
        const r = await P.eval(`(() => { const b = window.__fixBox[${id}]; if (b.s !== 'run') delete window.__fixBox[${id}]; return b; })()`, 10000);
        if (r.s === 'ok') return r.v;
        if (r.s === 'err') throw new Error('page: ' + r.e.split('\n').slice(0, 3).join(' | '));
        if (Date.now() - t0 > ms) {
          const at = await P.eval('({ at: window.FIX && FIX.at, frame: window.__media.frame, frozen: window.__media.frozen, fast: window.__media.fast, queue: window.__media.queue.length, fading: !!(window.__game && window.__game.fading) })', 10000).catch(() => null);
          throw new Error('timed out after ' + ms / 1000 + ' s: ' + expr.slice(0, 40) + ' ' + JSON.stringify(at));
        }
        await sleep(50);
      }
    };
    return { P, errors, ev, close };
  } catch (e) {
    await close();
    throw e;
  }
}

const VK = { KeyW: 87, KeyA: 65, KeyS: 83, KeyD: 68 };

// ------------------------------------------------------------ door fixtures

/** the URL query a door fixture opens with: V1's own levers */
export const doorQuery = (fx) => ['fresh', 'hour=' + fx.hour, fx.level ? 'level=' + fx.level : ''].filter(Boolean).join('&');

/** set a door fixture on an open page and freeze its first frame; returns the page's state */
export async function setDoor(page, fx) {
  await page.P.eval(readFileSync(join(ROOT, 'tools/media/adapter.js'), 'utf8') + '\n;0');
  await page.P.eval(readFileSync(join(HERE, 'page.js'), 'utf8') + '\n;0');
  return page.ev(`FIX.apply(${JSON.stringify(fx)})`, 180000);
}

/** hold a real key down for `frames` frames of the fixed clock; how far the rider went */
async function tryKey(page, code) {
  const { P } = page;
  const before = await P.eval('FIX.where()');
  await P.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', code, key: code.slice(3).toLowerCase(), windowsVirtualKeyCode: VK[code] });
  await P.eval('FIX.run(45)');
  for (let i = 0; i < 400 && !(await P.eval('FIX.ran()')); i++) await sleep(25);
  await P.send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: code.slice(3).toLowerCase(), windowsVirtualKeyCode: VK[code] });
  await P.eval('FIX.run(2)');
  for (let i = 0; i < 100 && !(await P.eval('FIX.ran()')); i++) await sleep(25);
  const after = await P.eval('FIX.where()');
  return { key: code, moved: Math.hypot(after.x - before.x, after.z - before.z), after };
}

/** judge a first frame against its fixture: a list of faults, empty when it passes */
export function judge(fx, s) {
  const bad = [];
  if (s.step !== (fx.expectStep || fx.step)) bad.push(`at step ${s.step}, not ${fx.expectStep || fx.step}`);
  const gr = fx.ground;
  const d = Math.hypot(s.player.x - gr.x, s.player.z - gr.z);
  if (d > (gr.r ?? 6)) bad.push(`${d.toFixed(1)} m from its ground (${gr.x}, ${gr.z}), limit ${gr.r ?? 6}`);
  if ((s.player.room || '') !== (gr.room || '')) bad.push(`in room "${s.player.room}", not "${gr.room || ''}"`);
  if (s.player.mounted !== !!fx.mounted) bad.push(fx.mounted ? 'on foot, not mounted' : 'mounted, not on foot');
  for (const a of s.actors) if (!a.ok) bad.push(`actor ${a.need}: ${a.got}`);
  const c = s.control;
  for (const [k, v] of Object.entries(c)) if (v) bad.push('not in control: ' + k + (v === true ? '' : ' ' + v));
  return bad;
}

/** apply one door fixture in a fresh page and check its first frame */
async function doorOne(base, fx, session, { shots = false } = {}) {
  const t0 = Date.now();
  const page = await openPage(base, session, doorQuery(fx));
  try {
    const s = await setDoor(page, fx);
    if (shots) {
      mkdirSync(OUT, { recursive: true });
      writeFileSync(join(OUT, fx.id + '.jpg'), await page.P.shot(VIEW[0], VIEW[1], 1, 80));
    }
    // the player in control: a real key moves him (the first that does, of W, S, A, D)
    let move = null;
    for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD']) {
      move = await tryKey(page, k);
      if (move.moved >= 0.3) break;
    }
    s.control.keys = move.moved >= 0.3 ? '' : `no key moved him (last ${move.key}: ${move.moved.toFixed(2)} m)`;
    s.move = move;
    if (page.errors.length) s.control.pageErrors = page.errors[0];
    const faults = judge(fx, s);
    return { id: fx.id, ok: faults.length === 0, faults, s, secs: (Date.now() - t0) / 1000 };
  } finally {
    await page.close();
  }
}

function doorLine(r, fx) {
  if (r.error) return `FAIL ${fx.id}: ${r.error}`;
  const s = r.s;
  const who = s.actors.map((a) => a.got).join('; ');
  return `${r.ok ? 'pass' : 'FAIL'} ${fx.id}: ${s.step} at (${s.player.x.toFixed(1)}, ${s.player.z.toFixed(1)})${s.player.room ? ' in ' + s.player.room : ''}, `
    + `${s.player.mounted ? 'mounted' : 'on foot'}, ${s.hour.toFixed(2)} h, L${s.level}; ${who}${s.ensured.length ? ' (spawned: ' + s.ensured.join(', ') + ')' : ''}; `
    + `${r.s.move.key.slice(3)} moved ${r.s.move.moved.toFixed(2)} m; ${r.secs.toFixed(0)} s`
    + (r.ok ? '' : ' -- ' + r.faults.join('; '));
}

// ------------------------------------------------------------ save fixtures

const saveFiles = () => (existsSync(SAVES) ? readdirSync(SAVES).filter((f) => f.endsWith('.json')).sort() : []);

/**
 * load one save fixture into a fresh page; { ok, faults, got }. A save that untouched V1 cannot load
 * carries `control: { fails, why }`: on the control it passes only by failing that way (expected red);
 * on any other build it must load.
 */
async function loadOne(base, sv, session, control = false) {
  if (control && sv.control?.fails) {
    try {
      await loadPlain(base, sv, session);
      return { ok: false, faults: ['loaded on the control, which was recorded as failing: ' + sv.control.why], got: null };
    } catch (e) {
      const msg = String(e?.message || e);
      return msg.includes(sv.control.fails)
        ? { ok: true, faults: [], got: null, expected: 'fails on V1 as recorded: ' + sv.control.why }
        : { ok: false, faults: ['failed otherwise than recorded: ' + msg.split('\n')[0]], got: null };
    }
  }
  return loadPlain(base, sv, session, control ? null : await expected(sv));
}

/**
 * What a V2 build must read back from a save written before it (docs/DECISIONS.md, 2026-12-13): the save's
 * own chapter, step and level, but for the carries the build was made to do, stated here from the game's
 * tables and not from its code:
 * - V2-BUILD 7.13: a chapter put into the chain later counts as finished for a save past it (one that has
 *   finished or holds a chapter after it); a chapter in hand whose chapters before it are not all finished
 *   is put down for the first one the save has not finished, at its first step.
 * - Steps put into a chapter after saves were made in it (logic.ts STEPS_ADDED): a save at or past where
 *   they went in is on as many steps more.
 * - Order 8.8 (levels:20): a save without the flag is lifted to the level the chapter it has reached means
 *   a rider to have (progression.ts arrivalLevel), the top with the story told; it never loses one.
 */
async function expected(sv) {
  const src = (p) => import(new URL(`../../src/${p}`, import.meta.url).href);
  const [{ DATA }, { CHAIN_INSERTS }, { arrivalLevel, MAX_LEVEL }, { STEPS_ADDED, STEPS_REMADE, LEVELS_20 }] = await Promise.all([
    src('game/data/index.ts'), src('game/data/quests-chapters.ts'), src('game/progression.ts'), src('game/logic.ts'),
  ]);
  const st = JSON.parse(sv.keys['nalati.save.v2'] ?? 'null')?.state ?? {};
  const Q = DATA.quests, order = DATA.mainOrder, flags = new Set(st.flags || []);
  const held = (id) => !!st.quests?.[id] && !st.quests[id].done;
  const done = (id) => (st.completions?.[id] || 0) > 0;
  const fin = (id) => done(id) || (CHAIN_INSERTS.some((c) => c.quest === id) && order.slice(order.indexOf(id) + 1).some((l) => done(l) || held(l)));
  const inOrder = !Q[sv.chapter] || (Q[sv.chapter].requires || []).every(fin);
  let want;
  if (inOrder) {
    const add = STEPS_ADDED[sv.chapter];
    let step = add && !flags.has(add.flag) && sv.step >= add.at ? Math.min(sv.step + add.n, Q[sv.chapter].steps.length - 1) : sv.step;
    // a chapter whose steps were made anew (orders 4.2, 4.3: logic.ts STEPS_REMADE): its old step to the new one
    const re = STEPS_REMADE[sv.chapter];
    if (re && !flags.has(re.flag)) step = re.to[Math.max(0, Math.min(sv.step, re.to.length - 1))];
    want = { chapter: sv.chapter, step };
  } else want = { chapter: order.find((id) => !fin(id)) || 'none', step: 0 };
  let level = sv.level;
  if (!flags.has(LEVELS_20)) {
    const i = order.findIndex((id) => !fin(id));
    level = Math.max(level, i < 0 ? MAX_LEVEL : arrivalLevel(i, Q[order[i]].level));
  }
  return { ...want, level, carried: !inOrder };
}

async function loadPlain(base, sv, session, want = null) {
  // the save's keys go in before the game reads them: every one of them `nalati.`, nothing cleared
  const pre = `(() => { if (!/^https?:/.test(location.protocol)) return; try { const k = ${JSON.stringify(sv.keys)}; for (const n in k) if (n.startsWith('nalati.')) localStorage.setItem(n, k[n]); } catch (e) { console.error(e); } })();`;
  const page = await openPage(base, session, '', pre);
  try {
    const got = await page.P.eval(`(() => {
      const g = window.__game, L = g.logic;
      // what this build must read back (expected(): the save's own, but for the carries it was made to do);
      // on the control, the save's own
      const want = ${JSON.stringify(want ?? { chapter: sv.chapter, step: sv.step, level: sv.level, carried: false })};
      const p = L.progress(want.chapter);
      const main = L.active().find((q) => L.data.quests[q.id].kind === 'main');
      // a save from another world (its stamp not this build's) has its place dropped by design (docs/SAVES.md): it
      // wakes at the chapter's safe place, the game's own home spot
      const home = L.samePlace ? null : g.homeSpot();
      return { chapter: main ? main.id : 'none', step: p ? p.step : -1, done: p ? p.done : false, level: L.level, want, carried: want.carried,
        x: g.player.pos.x, z: g.player.pos.z, room: g.player.room || '', horse: L.hasFlag('unlock:horse'), home };
    })()`);
    const faults = [];
    if (got.chapter !== got.want.chapter) faults.push(`chapter ${got.chapter}, ${got.carried ? 'carried by 7.13 to' : 'saved'} ${got.want.chapter}`);
    if (got.step !== got.want.step) faults.push(`step ${got.step}, ${got.carried ? 'carried by 7.13 to' : 'saved'} ${got.want.step}${got.want.step !== sv.step && !got.carried ? ` (saved ${sv.step}, steps put in since)` : ''}`);
    if (got.level !== got.want.level) faults.push(`level ${got.level}, saved ${sv.level}${got.want.level !== sv.level ? `, lifted by 8.8 to ${got.want.level}` : ''}`);
    const w = JSON.parse(sv.keys['nalati.save.v2'] ?? 'null')?.state?.blobs?.where ?? null;
    if (got.home) {
      const d = Math.hypot(got.x - got.home.x, got.z - got.home.z);
      got.fromHome = +d.toFixed(2);
      if (d > 10) faults.push(`from another world, woke ${d.toFixed(1)} m from the chapter's safe place (${got.home.x.toFixed(1)}, ${got.home.z.toFixed(1)})`);
    } else if (w) {
      const d = Math.hypot(got.x - w.x, got.z - w.z);
      got.fromSaved = +d.toFixed(2);
      if (d > 10) faults.push(`woke ${d.toFixed(1)} m from the saved place (${w.x.toFixed(1)}, ${w.z.toFixed(1)})`);
    }
    if (page.errors.length) faults.push('page error: ' + page.errors[0]);
    return { ok: faults.length === 0, faults, got };
  } finally {
    await page.close();
  }
}

/**
 * 7.13's check, "a bot plays on from it to the end": the save's keys go in before the game boots, as
 * `load` puts them, and the bot plays on from what the game reads back until the game is complete (or
 * the step --stop-at names begins). { ok, key, t, complete, blocked, died, errors }
 */
async function playOn(base, sv, session, { minutes, stopAt, botUrl, say }) {
  const pre = `(() => { if (!/^https?:/.test(location.protocol)) return; try { const k = ${JSON.stringify(sv.keys)}; for (const n in k) if (n.startsWith('nalati.')) localStorage.setItem(n, k[n]); } catch (e) { console.error(e); } })();`;
  const page = await openPage(base, session, '', pre, { fast: false });
  const blocked = [];
  let died = 0;
  let st = null;
  let key = null;
  try {
    const opts = { speed: 16, ...(stopAt ? { stopAt } : {}) };
    const r = await page.P.eval(`import('${botUrl}').then((m) => m.start(${JSON.stringify(opts)})).catch((e) => 'ERR ' + e.stack)`, 60000);
    if (String(r).startsWith('ERR')) throw new Error(String(r).split('\n')[0]);
    const t0 = Date.now();
    let lines = 0;
    for (;;) {
      await sleep(3000);
      st = await page.P.eval('({ lines: window.__bot.lines.slice(' + lines + '), running: window.__bot.running, done: window.__bot.done, t: window.__bot.t, key: window.__bot.cur && window.__bot.cur.key })', 30000);
      lines += st.lines.length;
      for (const l of st.lines) {
        if (/BLOCKED/.test(l)) blocked.push(l.slice(0, 160));
        if (/DIED/.test(l)) died++;
        const m = /STEP (\S+):/.exec(l);
        if (m) key = m[1];
        if (/STEP mq_|BLOCKED|BOT ERROR|DIED/.test(l)) say(`  ${sv.id} ${l.slice(0, 150)}`);
      }
      if (!st.running || st.done) break;
      if (Date.now() - t0 > minutes * 60000) { blocked.push(`wall-clock limit (${minutes} min) at ${st.key}`); break; }
    }
    const complete = await page.P.eval('window.__game.logic.hasFlag("game:complete")');
    // the step reached, from the bot's own STEP lines (its current step is cleared when a run ends)
    key = key ?? st?.key;
    const ok = (stopAt ? key === stopAt || complete : complete) && !blocked.length && !page.errors.length;
    return { ok, key, t: st?.t, complete, blocked, died, errors: page.errors };
  } finally {
    await page.close();
  }
}

/** the bot plays the control from a new save; snapshots land in tools/fixtures/saves */
async function recordSaves(base, session, minutes) {
  const page = await openPage(base, session, 'fresh', '', { fast: false });
  const say = (s) => console.log('fixture: ' + s);
  let written = 0;
  try {
    await page.P.eval(readFileSync(join(HERE, 'saves-page.js'), 'utf8') + '\n;0');
    const r = await page.P.eval(`import('${new URL('bot/bot.js', base).pathname}').then((m) => m.start({ speed: 16 })).catch((e) => 'ERR ' + e.stack)`, 60000);
    say('bot: ' + r);
    if (String(r).startsWith('ERR')) throw new Error(r);
    mkdirSync(SAVES, { recursive: true });
    const t0 = Date.now();
    let lines = 0;
    let st = null;
    for (;;) {
      await sleep(3000);
      const snaps = await page.P.eval('window.__saves.drain()', 30000);
      for (const sv of snaps) {
        writeFileSync(join(SAVES, sv.id + '.json'), JSON.stringify(sv, null, 1) + '\n');
        written++;
        say(`save ${sv.id}: ${sv.chapter}:${sv.step} (${sv.stepKind}) L${sv.level} at ${sv.botSecs} s of play`);
      }
      st = await page.P.eval('({ lines: window.__bot.lines.slice(' + lines + '), running: window.__bot.running, done: window.__bot.done, t: window.__bot.t, key: window.__bot.cur && window.__bot.cur.key, errors: window.__saves.errors.slice(0, 3) })', 30000);
      lines += st.lines.length;
      for (const l of st.lines) if (/STEP |BLOCKED|BOT ERROR|died|honest run/.test(l)) say('bot ' + l);
      if (st.errors.length) say('page side: ' + st.errors[0]);
      if (!st.running || st.done) break;
      if (Date.now() - t0 > minutes * 60000) { say(`wall-clock limit (${minutes} min) reached`); break; }
    }
    const complete = await page.P.eval('window.__game.logic.hasFlag("game:complete")');
    return { written, complete, t: st?.t, key: st?.key, errors: page.errors };
  } finally {
    await page.close();
  }
}

// ------------------------------------------------------------ the command

async function main() {
  const args = process.argv.slice(2);
  const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
  const flag = (n) => args.includes('--' + n);
  const cmd = args[0];
  const arg = args[1] && !args[1].startsWith('--') ? args[1] : null;
  const control = flag('control');
  const mainRoot = resolve(execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: ROOT, encoding: 'utf8' }).trim(), '..');
  const dist = resolve(opt('dist', control ? join(mainRoot, '.control/dist') : join(ROOT, 'dist')));
  const session = opt('session', 'nalati-bot-fix-' + process.pid);
  const where = control ? 'the control' : opt('url') ? 'the build at ' + opt('url') : relative(ROOT, dist) || dist;
  const say = (s) => console.log('fixture: ' + s);

  if (cmd === 'list') {
    for (const fx of fixtures().doors) say(`${fx.id.padEnd(24)} ${fx.what.padEnd(10)} ${fx.step.padEnd(14)} ${fx.ground.place}`);
    for (const f of saveFiles()) { const sv = JSON.parse(readFileSync(join(SAVES, f), 'utf8')); say(`${sv.id.padEnd(24)} save       ${sv.chapter}:${sv.step} ${sv.stepKind}`); }
    process.exit(0);
  }

  let server = null;
  const sessions = new Set();
  let code = 1;
  // killed from outside: still close every browser and the server
  for (const sig of ['SIGINT', 'SIGTERM']) {
    process.once(sig, async () => { for (const s of sessions) await closeSession(s); server?.stop(); process.exit(130); });
  }
  try {
    let base = opt('url');
    if (!base) { server = await serveDist(dist, Number(opt('port', 0))); base = server.url; }
    if (cmd === 'apply' || cmd === 'verify-all') {
      const all = fixtures().doors;
      let list = all;
      if (cmd === 'apply') {
        list = all.filter((f) => f.id === arg);
        if (!list.length) throw new Error('no door fixture ' + arg);
      } else if (opt('only')) {
        const want = opt('only').split(',');
        list = all.filter((f) => want.includes(f.id));
      }
      const workers = cmd === 'apply' ? 1 : Math.max(1, Number(opt('workers', '1')));
      const results = new Array(list.length);
      let next = 0;
      await Promise.all(Array.from({ length: Math.min(workers, list.length) }, async (_, w) => {
        const sess = session + '-' + (w + 1);
        sessions.add(sess);
        while (next < list.length) {
          const i = next++;
          const fx = list[i];
          let r;
          try { r = await doorOne(base, fx, sess, { shots: flag('shots') || cmd === 'apply' }); } catch (e) { r = { id: fx.id, ok: false, error: String(e?.message || e).split('\n')[0] }; }
          results[i] = r;
          say(doorLine(r, fx));
          if (cmd === 'apply' && r.s) say('state ' + JSON.stringify({ step: r.s.step, player: r.s.player, actors: r.s.actors, control: r.s.control, events: r.s.events.slice(-12) }));
        }
      }));
      const passed = results.filter((r) => r.ok).length;
      say(`${passed === list.length ? 'PASS' : 'FAIL'} ${passed} of ${list.length} door fixture${list.length === 1 ? '' : 's'} on ${where}: each first frame on its own ground, its actors there, the player in control`);
      code = passed === list.length ? 0 : 1;
    } else if (cmd === 'load' || cmd === 'load-all') {
      const files = cmd === 'load' ? [arg + '.json'] : saveFiles();
      if (!files.length) throw new Error('no save fixtures in ' + relative(ROOT, SAVES));
      let passed = 0;
      sessions.add(session);
      for (const f of files) {
        const file = join(SAVES, f);
        if (!existsSync(file)) throw new Error('no save fixture ' + relative(ROOT, file));
        const sv = JSON.parse(readFileSync(file, 'utf8'));
        let r;
        try { r = await loadOne(base, sv, session, control); } catch (e) { r = { ok: false, faults: [String(e?.message || e).split('\n')[0]], got: null }; }
        if (r.ok) passed++;
        say(`${r.ok ? 'pass' : 'FAIL'} ${sv.id}: saved at ${sv.chapter}:${sv.step} (${sv.stepKind}) L${sv.level}; `
          + (r.expected ? r.expected : '')
          + (r.got ? `reads back ${r.got.chapter}:${r.got.step} L${r.got.level}${r.got.carried ? ' (carried by 7.13)' : ''}${r.got.fromSaved !== undefined ? `, ${r.got.fromSaved} m from the saved place` : ''}${r.got.fromHome !== undefined ? `, from another world: ${r.got.fromHome} m from the chapter's safe place` : ''}` : '')
          + (r.ok ? '' : ' -- ' + r.faults.join('; ')));
      }
      const red = files.filter((f) => control && JSON.parse(readFileSync(join(SAVES, f), 'utf8')).control?.fails).length;
      say(`${passed === files.length ? 'PASS' : 'FAIL'} ${passed} of ${files.length} save fixture${files.length === 1 ? '' : 's'} on ${where}: ${files.length - red} load and read back their chapter, step and level`
        + (red ? `, ${red} fail${red === 1 ? 's' : ''} as V1 was recorded to fail` : ''));
      code = passed === files.length ? 0 : 1;
    } else if (cmd === 'play' || cmd === 'play-all') {
      // the bot is harness, bundled beside the game: BOT_SRC=. BOT_DIST=<dist> vite build --config tools/bot/vite.bot.mjs
      const botUrl = opt('bot', '/bot/bot.js');
      let files = cmd === 'play' ? [arg + '.json'] : saveFiles();
      if (opt('only')) files = files.filter((f) => opt('only').split(',').includes(f.replace(/\.json$/, '')));
      const workers = Math.max(1, Number(opt('workers', '1')));
      const results = new Array(files.length);
      let next = 0;
      await Promise.all(Array.from({ length: Math.min(workers, files.length) }, async (_, w) => {
        const sess = workers === 1 ? session : session.replace(/\d+$/, (n) => String(Number(n) + w));
        sessions.add(sess);
        while (next < files.length) {
          const i = next++;
          const sv = JSON.parse(readFileSync(join(SAVES, files[i]), 'utf8'));
          let r;
          try {
            r = await playOn(base, sv, sess, { minutes: Number(opt('minutes', '60')), stopAt: opt('stop-at'), botUrl, say });
          } catch (e) { r = { ok: false, blocked: [String(e?.message || e).split('\n')[0]], errors: [], died: 0 }; }
          results[i] = r;
          say(`${r.ok ? 'pass' : 'FAIL'} ${sv.id}: from ${sv.chapter}:${sv.step}, the bot played to ${r.complete ? 'the end' : r.key ?? '-'} in ${Math.round(r.t ?? 0)} s of play, ${r.died} death${r.died === 1 ? '' : 's'}`
            + (r.blocked.length ? '; ' + r.blocked[0] : '') + (r.errors.length ? '; page error: ' + r.errors[0] : ''));
        }
      }));
      const passed = results.filter((r) => r.ok).length;
      say(`${passed === files.length ? 'PASS' : 'FAIL'} ${passed} of ${files.length} save fixture${files.length === 1 ? '' : 's'} on ${where}: the bot plays on from each to ${opt('stop-at') ? opt('stop-at') : 'the end'}`);
      code = passed === files.length ? 0 : 1;
    } else if (cmd === 'record-saves') {
      sessions.add(session);
      const r = await recordSaves(base, session, Number(opt('minutes', '90')));
      say(`${r.written ? 'done' : 'FAIL'}: ${r.written} save fixtures written to ${relative(ROOT, SAVES)} on ${where}; the bot ended at ${r.key ?? '-'} after ${Math.round(r.t ?? 0)} s of play, `
        + `game complete: ${r.complete}${r.errors.length ? ', page errors: ' + r.errors[0] : ''}`);
      code = r.written ? 0 : 1;
    } else {
      say('usage: fixture.mjs apply <id> | verify-all | load <save-id> | load-all | record-saves | list (see the head of tools/fixtures/fixture.mjs)');
      code = 2;
    }
  } catch (e) {
    say('FAIL ' + String(e?.message || e).split('\n')[0]);
  } finally {
    for (const s of sessions) await closeSession(s);
    server?.stop();
  }
  process.exit(code);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
