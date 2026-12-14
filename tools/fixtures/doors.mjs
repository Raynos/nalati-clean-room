#!/usr/bin/env node
// Gate 4's saves at the doors (V2-BUILD 8.10). Real saves, made by the bot and
// the game's own save writer on a snapshot of committed HEAD; listed in
// tools/fixtures/doors.json, kept as tools/fixtures/saves/door-<id>.json.
//
//   node tools/fixtures/doors.mjs build --out <dir>
//        a snapshot of HEAD (git archive) built into <dir>/dist, the bot into <dir>/dist/bot
//   node tools/fixtures/doors.mjs record --dist <dir>/dist [--minutes 180] [--load <raw save>] [--keys a:0,b:1]
//        the bot plays a new game; at each door's `from` step the game's own save is kept
//        (tools/fixtures/out/doors-raw/<quest>_<step>.<start|settled>.json); --load plays on from a raw
//        save an earlier record kept instead, --keys keeps only those steps
//   node tools/fixtures/doors.mjs place --dist <dir>/dist [--only a,b]
//        each raw save loaded into a fresh page; moved to the door's spot by the game's own travel and
//        given its hour where doors.json says so; written again by the game's own save writer as
//        tools/fixtures/saves/door-<id>.json
//   node tools/fixtures/doors.mjs check --dist <dir>/dist [--only a,b]
//        each door save loaded at 402 by 874 into a fresh page: its chapter, step and level read back, the
//        rider within the door's r of its spot (or of where it was saved), the hour, a real key moves him,
//        no page error; a first frame to tools/fixtures/out/door-<id>.jpg; the lines to tools/fixtures/out/doors-check.json
//   node tools/fixtures/doors.mjs index
//        docs/look/gates/8.10-gate4/SAVES.md: every door save, where it wakes, and its last check
//   node tools/fixtures/doors.mjs open <id> --url <served build> --session <name>
//        for a reviewer: opens the agent-browser session at 402 by 874 (device ratio 2), puts the door's
//        save in before the game boots (once: a reload after that keeps the reviewer's own progress) and
//        leaves the browser open on the game at normal speed. Drive it with agent-browser --session <name>.
//        --warn body: the game draws no beast's badge or ground warning, only its body (Gate 4 B6; for the
//        controls, all three alike); tools/fixtures/warn-body.mjs checks it
//   node tools/fixtures/doors.mjs open new|kept --url <served build> --session <name> [--from <kept file>]
//        the same with no save (a new game: the title's "Begin a new journey"), or with a save kept by `keep`
//   node tools/fixtures/doors.mjs where --session <name>
//        read only: the step, level, place, hour, mount and play time the game holds in that session
//   node tools/fixtures/doors.mjs keep --session <name> [--out <file>]
//        the game's own save, as it stands in the session, to a file (default tools/fixtures/out/kept-<session>.json)
//   node tools/fixtures/doors.mjs list
//
// The controls ctl-1, ctl-2 and ctl-3 open one door three times; the lead's key (outside the repo) says which
// one has a planted fault. A control is opened like any door and is not reloaded.
//
// --url <address> may stand for --dist anywhere: a build already served.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { serveDist } from '../replay/replay.mjs';
import { openPage } from './fixture.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const SAVES = join(HERE, 'saves');
const OUT = join(HERE, 'out');
const RAW = join(OUT, 'doors-raw');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const say = (s) => console.log('doors: ' + s);
const doors = () => JSON.parse(readFileSync(join(HERE, 'doors.json'), 'utf8')).doors;
const rawName = (key, when) => join(RAW, key.replace(':', '_') + '.' + when + '.json');
/** the save's keys written before the game reads them: every one `nalati.`, never localStorage.clear() */
const putKeys = (keys, nonce = '') => `(() => { if (!/^https?:/.test(location.protocol)) return; try {
  ${nonce ? `if (sessionStorage.getItem('nalati.door.put') === '${nonce}') return; sessionStorage.setItem('nalati.door.put', '${nonce}');` : ''}
  for (let i = localStorage.length - 1; i >= 0; i--) { const n = localStorage.key(i); if (n && n.startsWith('nalati.save')) localStorage.removeItem(n); }
  const k = ${JSON.stringify(keys)}; for (const n in k) if (n.startsWith('nalati.')) localStorage.setItem(n, k[n]);
} catch (e) { console.error(e); } })();`;

// ------------------------------------------------------------ build

function build(out) {
  const sh = (cmd, a, o = {}) => execFileSync(cmd, a, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], ...o });
  const snap = join(out, 'snap');
  rmSync(snap, { recursive: true, force: true });
  rmSync(join(out, 'dist'), { recursive: true, force: true });
  mkdirSync(snap, { recursive: true });
  sh('bash', ['-c', `git archive HEAD | tar -x -C "${snap}"`]);
  symlinkSync(join(ROOT, 'node_modules'), join(snap, 'node_modules'));
  const rev = sh('git', ['rev-parse', '--short', 'HEAD']).trim();
  writeFileSync(join(snap, 'REV'), rev + '\n');
  const vite = join(ROOT, 'node_modules/.bin/vite');
  sh(vite, ['build', '--outDir', join(out, 'dist'), '--emptyOutDir', '--logLevel', 'warn'], { cwd: snap });
  writeFileSync(join(out, 'dist', 'REV'), rev + '\n');
  // the bot as it is at HEAD too, bundled against HEAD's tables
  sh(vite, ['build', '--config', join(snap, 'tools/bot/vite.bot.mjs'), '--logLevel', 'warn'], { cwd: snap, env: { ...process.env, BOT_OUT: out } });
  say(`built HEAD ${rev} into ${join(out, 'dist')} (bot in dist/bot/bot.js)`);
}

const revOf = async (base) => {
  try { return (await (await fetch(new URL('REV', base))).text()).trim(); } catch { return '?'; }
};

// ------------------------------------------------------------ record

async function record(base, session, minutes, { load = null, only = null } = {}) {
  const keys = [...new Set(doors().map((d) => d.from))].filter((k) => !only || only.includes(k));
  // --load: the bot plays on from a raw save kept by an earlier record (a run that stopped part-way)
  const from = load ? JSON.parse(readFileSync(load, 'utf8')) : null;
  const page = await openPage(base, session, from ? '' : 'fresh', from ? putKeys(from.keys) : '', { fast: false });
  mkdirSync(RAW, { recursive: true });
  const rev = await revOf(base);
  const kept = new Set();
  try {
    await page.P.eval('window.__DOOR_KEYS = ' + JSON.stringify(keys) + ';\n' + readFileSync(join(HERE, 'doors-page.js'), 'utf8') + '\n;0');
    const r = await page.P.eval(`import('${new URL('bot/bot.js', base).pathname}').then((m) => m.start({ speed: 16 })).catch((e) => 'ERR ' + e.stack)`, 60000);
    if (String(r).startsWith('ERR')) throw new Error(r);
    const t0 = Date.now();
    let lines = 0;
    let st = null;
    for (;;) {
      await sleep(3000);
      for (const sv of await page.P.eval('window.__doors.drain()', 30000)) {
        sv.rev = rev;
        writeFileSync(rawName(sv.key, sv.when), JSON.stringify(sv, null, 1) + '\n');
        if (sv.when === 'settled') kept.add(sv.key);
        say(`kept ${sv.key} (${sv.when}) L${sv.level} at ${sv.at.x}, ${sv.at.z}${sv.at.room ? ' in ' + sv.at.room : ''}, ${sv.hour} h, ${sv.botSecs} s of play`);
      }
      st = await page.P.eval('({ lines: window.__bot.lines.slice(' + lines + '), running: window.__bot.running, done: window.__bot.done, t: window.__bot.t, key: window.__bot.cur && window.__bot.cur.key, errors: window.__doors.errors.slice(0, 3) })', 30000);
      lines += st.lines.length;
      for (const l of st.lines) if (/STEP |BLOCKED|BOT ERROR|DIED|died/.test(l)) say('bot ' + l.slice(0, 160));
      if (st.errors.length) say('page side: ' + st.errors[0]);
      if (keys.every((k) => kept.has(k))) { say('every door kept'); break; }
      if (!st.running || st.done) break;
      if (Date.now() - t0 > minutes * 60000) { say(`wall-clock limit (${minutes} min) reached`); break; }
    }
    const missing = keys.filter((k) => !existsSync(rawName(k, 'start')));
    return { missing, t: st?.t, key: st?.key, errors: page.errors };
  } finally {
    await page.close();
  }
}

// ------------------------------------------------------------ place

/** read the raw save a door is made from: the settled one, else the one at the step's start */
function rawFor(d) {
  for (const when of ['settled', 'start']) if (existsSync(rawName(d.from, when))) return JSON.parse(readFileSync(rawName(d.from, when), 'utf8'));
  throw new Error(`no raw save for ${d.from}: run record first`);
}

const stateOf = `(() => {
  const g = window.__game, L = g.logic, p = g.player;
  const main = L.active().find((q) => L.data.quests[q.id].kind === 'main');
  const near = g.combat.enc.actors.filter((a) => a.alive && !a.room).map((a) => ({ id: a.def.id, d: Math.hypot(a.x - p.pos.x, a.z - p.pos.z) }))
    .filter((a) => a.d < 150).sort((a, b) => a.d - b.d).slice(0, 6).map((a) => a.id + '@' + a.d.toFixed(0));
  return { chapter: main ? main.id : 'none', step: main ? main.step : -1, level: L.level, x: p.pos.x, z: p.pos.z, room: p.room || '',
    hour: g.world.sky.hour, horse: L.hasFlag('unlock:horse'), fading: !!g.fading, near, title: g.front.open || '', dialogue: !!g.director.dialogue,
    mounted: p.mounted, horseOff: p.mounted ? 0 : Math.hypot(g.steed.x - p.pos.x, g.steed.z - p.pos.z),
    // the calls that could go up here now (Happenings.eligible: its quest open, its phase, its level, within its range)
    calls: Object.keys(L.data.happenings).filter((id) => g.happenings.eligible(id, g.world.sky.phase, p.pos.x, p.pos.z)), callIn: Math.round(g.happenings.wait) };
})()`;

async function placeOne(base, d, session) {
  const raw = rawFor(d);
  const page = await openPage(base, session, '', putKeys(raw.keys), { fast: false });
  try {
    const P = page.P;
    const before = await P.eval(stateOf);
    if (d.spot) {
      const s = d.spot;
      const face = s.face || [s.x, s.z - 1];
      const yaw = Math.atan2(face[0] - s.x, face[1] - s.z);
      await P.eval(`(async () => {
        const g = window.__game;
        for (let i = 0; i < 100 && g.fading; i++) await new Promise((r) => setTimeout(r, 100));
        g.travel({ x: ${s.x}, y: g.world.ground(${s.x}, ${s.z}), z: ${s.z}, yaw: ${yaw}, room: null });
        for (let i = 0; i < 100 && !g.fading; i++) await new Promise((r) => setTimeout(r, 20));
        for (let i = 0; i < 200 && g.fading; i++) await new Promise((r) => setTimeout(r, 50));
        g.player.yaw = ${yaw}; g.rig.yaw = ${yaw} + Math.PI;
        return 1;
      })()`, 60000);
    }
    if (d.hour !== undefined) await P.eval(`window.__game.world.sky.hour = ${d.hour}; 1`);
    // a door that wakes in the saddle: the rider is seated on his own horse where he stands, and the save keeps it
    if (d.wake === 'saddle') {
      const up = await P.eval(`(() => {
        const g = window.__game, p = g.player, s = g.steed;
        if (!p.mounted && p.canRide) { s.x = p.pos.x; s.z = p.pos.z; s.y = g.world.ground(s.x, s.z); s.yaw = p.yaw; s.speed = 0; p.mount(); }
        return p.mounted;
      })()`);
      if (!up) throw new Error(`door-${d.id} wakes in the saddle, but the rider cannot be seated (no horse yet?)`);
    }
    await sleep(1500);
    const keys = await P.eval(`(() => {
      const g = window.__game;
      g.notePlace(); g.logic.save();
      const k = {};
      for (let i = 0; i < localStorage.length; i++) { const n = localStorage.key(i); if (n && n.startsWith('nalati.')) k[n] = localStorage.getItem(n); }
      return k;
    })()`);
    const after = await P.eval(stateOf);
    const where = JSON.parse(keys['nalati.save.v2']).state.blobs.where;
    const q = (await import(new URL('../../src/game/data/index.ts', import.meta.url).href)).DATA.quests[after.chapter];
    const sv = {
      id: 'door-' + d.id, kind: 'save', why: `gate 4's save at the door: ${d.title}`, door: d.id, what: d.what, act: d.act, mode: d.mode, title: d.title,
      chapter: after.chapter, step: after.step, stepText: q?.steps[after.step]?.text ?? '',
      stepKind: q?.steps[after.step] ? [...new Set(q.steps[after.step].objectives.map((o) => o.type))].join('+') : '',
      level: after.level, botSecs: raw.botSecs, at: { x: +where.x.toFixed(2), z: +where.z.toFixed(2), room: '' }, hour: +where.hour.toFixed(2),
      spot: d.spot ? { x: d.spot.x, z: d.spot.z, r: d.spot.r } : null, rev: raw.rev, made: new Date().toISOString(),
      from: { key: raw.key, when: raw.when, at: raw.at, hour: raw.hour, mounted: raw.mounted }, keys,
    };
    writeFileSync(join(SAVES, sv.id + '.json'), JSON.stringify(sv, null, 1) + '\n');
    return { ok: !page.errors.length && after.chapter + ':' + after.step === d.step, before, after, sv, errors: page.errors };
  } finally {
    await page.close();
  }
}

// ------------------------------------------------------------ check

async function realKeyMoves(P) {
  const VK = { KeyW: 87, KeyS: 83 };
  for (const code of ['KeyW', 'KeyS']) {
    const a = await P.eval('({ x: window.__game.player.pos.x, z: window.__game.player.pos.z })');
    const ev = { code, key: code.slice(3).toLowerCase(), windowsVirtualKeyCode: VK[code], nativeVirtualKeyCode: VK[code] };
    await P.send('Input.dispatchKeyEvent', { type: 'keyDown', ...ev });
    await sleep(900);
    await P.send('Input.dispatchKeyEvent', { type: 'keyUp', ...ev });
    await sleep(200);
    const b = await P.eval('({ x: window.__game.player.pos.x, z: window.__game.player.pos.z })');
    const m = Math.hypot(b.x - a.x, b.z - a.z);
    if (m > 0.3) return { code, m };
  }
  return null;
}

async function checkOne(base, d, session) {
  const file = join(SAVES, 'door-' + d.id + '.json');
  if (!existsSync(file)) return { ok: false, faults: ['no save ' + relative(ROOT, file)] };
  const sv = JSON.parse(readFileSync(file, 'utf8'));
  const page = await openPage(base, session, '', putKeys(sv.keys), { fast: false });
  try {
    const P = page.P;
    await sleep(2500);
    const got = await P.eval(stateOf);
    const faults = [];
    const [wq, ws] = d.step.split(':');
    if (got.chapter !== wq || got.step !== Number(ws)) faults.push(`reads back ${got.chapter}:${got.step}, not ${d.step}`);
    if (got.level !== sv.level) faults.push(`level ${got.level}, saved ${sv.level}`);
    const to = d.spot ?? { x: sv.at.x, z: sv.at.z, r: 10 };
    const off = Math.hypot(got.x - to.x, got.z - to.z);
    if (off > (to.r ?? 10)) faults.push(`woke ${off.toFixed(1)} m from ${d.spot ? 'the door' : 'where it was saved'} (${to.x}, ${to.z})`);
    const dh = Math.abs(((got.hour - sv.hour + 36) % 24) - 12);
    if (dh > 0.5) faults.push(`the hour ${got.hour.toFixed(2)}, saved ${sv.hour}`);
    if (d.what === 'call' && got.calls.length !== 1) faults.push(`${got.calls.length} calls can go up here (${got.calls.join(' ') || 'none'}), not one`);
    if (d.wake === 'saddle' && !got.mounted) faults.push('wakes on foot, not in the saddle');
    if (got.horse && got.horseOff > 8) faults.push(`the horse is ${got.horseOff.toFixed(0)} m off on waking`);
    const shot = await P.shot(402, 874, 1, 80);
    mkdirSync(OUT, { recursive: true });
    writeFileSync(join(OUT, 'door-' + d.id + '.jpg'), shot);
    const moved = got.title || got.dialogue ? null : await realKeyMoves(P);
    if (!moved && !got.title && !got.dialogue) faults.push('a real key (W, S) does not move the rider');
    if (page.errors.length) faults.push('page error: ' + page.errors[0]);
    return { ok: !faults.length, faults, got, off, moved, sv };
  } finally {
    await page.close();
  }
}

// ------------------------------------------------------------ the index

const CHECKED = join(OUT, 'doors-check.json');
const INDEX = join(ROOT, 'docs/look/gates/8.10-gate4/SAVES.md');

/** docs/look/gates/8.10-gate4/SAVES.md: every door save, where it wakes, and its last check */
function writeIndex() {
  const checked = existsSync(CHECKED) ? JSON.parse(readFileSync(CHECKED, 'utf8')) : {};
  const out = ['# Gate 4: the saves at the doors', '',
    'Written by `node tools/fixtures/doors.mjs index` from `tools/fixtures/doors.json`, the saves',
    'in `tools/fixtures/saves/door-*.json` and the last `doors.mjs check`. Every save is a real',
    'save, made by the bot playing a new game and written by the game\'s own save writer; a save',
    'keeps no race, fight or barrow room, so each wakes on the surface; it keeps the saddle, so a',
    'door marked "wakes in the saddle" wakes mounted and every other on foot with the horse beside.',
    'Open one for play with',
    '`node tools/fixtures/doors.mjs open <door> --url <served build> --session <name>`.', '',
    'The controls `ctl-1`, `ctl-2` and `ctl-3` open the door act1-foot; which one has a planted',
    'fault is in the lead\'s key, outside the repo.', ''];
  for (const d of doors()) {
    const f = join(SAVES, 'door-' + d.id + '.json');
    out.push(`## ${d.id}`, '', d.title + '.', '');
    if (!existsSync(f)) { out.push('- No save yet.', ''); continue; }
    const sv = JSON.parse(readFileSync(f, 'utf8'));
    const h = Math.floor(sv.hour), m = Math.round((sv.hour - h) * 60);
    const played = Math.round((JSON.parse(sv.keys['nalati.save.v2']).state.playTime || 0) / 60);
    out.push(`- Save: \`tools/fixtures/saves/door-${d.id}.json\`, made at ${sv.rev} by the bot (${played} min of play from a new game)`
      + (d.spot ? ', then moved to the door by the game\'s travel' : '') + '.');
    out.push(`- Wakes: ${sv.chapter}:${sv.step}, "${sv.stepText}", level ${sv.level}, at ${sv.at.x}, ${sv.at.z}, ${String(h).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}${d.wake === 'saddle' ? ', wakes in the saddle' : ''}.`);
    out.push(`- Act ${d.act}, ${d.mode}. ${d.meet}`);
    if (d.fault) out.push(`- **Fault:** ${d.fault}`);
    const c = checked[d.id];
    if (c) out.push(`- Check on ${c.rev}: ${c.ok ? 'pass' : 'FAIL (' + c.faults.join('; ') + ')'}`
      + (c.off !== null ? `; woke ${c.off.toFixed(1)} m from its spot` : '') + (c.moved ? `; ${c.moved.code} moves him` : '')
      + (c.calls.length && d.what === 'call' ? `; the call that can go up: ${c.calls.join(', ')}` : '')
      + (c.near.length ? `; near on waking: ${c.near.join(', ')} (kind@metres)` : '') + '.');
    else out.push('- Not checked yet.');
    out.push('');
  }
  writeFileSync(INDEX, out.join('\n'));
  say('wrote ' + relative(ROOT, INDEX));
}

// ------------------------------------------------------------ open, for a reviewer

/**
 * The controls (V2-BUILD 8, "The controls"): ctl-1, ctl-2 and ctl-3 are one door three times. The key, kept out of
 * the repo, says which of them has a fault planted from outside through window.__game (tools/compare/faults.js);
 * the other two are the same twice. The reviewer is never told which.
 */
const KEYS = join(process.env.HOME || '', 'projects/game-demos/nalati-side/keys/8.10-gate4.json');
const CONTROL = /^ctl-\d$/;
function plantFor(id) {
  if (!CONTROL.test(id)) return null;
  if (!existsSync(KEYS)) throw new Error('a control door needs its key, which the lead keeps');
  return JSON.parse(readFileSync(KEYS, 'utf8')).controls?.[id]?.plant ?? null;
}
const doorFor = (id) => {
  if (CONTROL.test(id)) {
    const k = existsSync(KEYS) ? JSON.parse(readFileSync(KEYS, 'utf8')) : null;
    const of = k?.controls?.[id]?.door;
    if (!of) throw new Error('no control ' + id);
    return { ...doors().find((x) => x.id === of), id, of };
  }
  return doors().find((x) => x.id === id);
};

/** what the game reads back, read only: nothing is written and no method of the game is called */
async function where(session) {
  const P = await connect(await browserUrlAsync(session));
  try {
    const got = await P.eval(`(() => { const g = window.__game; if (!g) return null; const s = ${stateOf}; return { ...s, mounted: g.player.mounted, hp: Math.round(g.player.hp), time: Math.round(JSON.parse(localStorage.getItem('nalati.save.v2') || '{}').state?.playTime || 0), complete: g.logic.hasFlag('game:complete') }; })()`);
    if (!got) return say('no game on the page in session ' + session);
    say(`${got.chapter}:${got.step} L${got.level} at ${got.x.toFixed(1)}, ${got.z.toFixed(1)}${got.room ? ' in ' + got.room : ''}, ${got.hour.toFixed(2)} h, `
      + `${got.mounted ? 'mounted' : 'on foot'}, hp ${got.hp}, ${got.time} s of play${got.complete ? ', game:complete' : ''}`);
  } finally {
    P.close();
  }
}

/** the game's own save as it stands in the session, to a file, so a long run can go on in a new browser */
async function keep(session, file) {
  const P = await connect(await browserUrlAsync(session));
  try {
    const keys = await P.eval(`(() => { const k = {}; for (let i = 0; i < localStorage.length; i++) { const n = localStorage.key(i); if (n && n.startsWith('nalati.save')) k[n] = localStorage.getItem(n); } return k; })()`);
    if (!keys['nalati.save.v2']) throw new Error('no save in session ' + session + ' yet');
    writeFileSync(file, JSON.stringify({ kind: 'kept', made: new Date().toISOString(), keys }, null, 1) + '\n');
    say('kept the save of session ' + session + ' in ' + file);
  } finally {
    P.close();
  }
}

/** open the session at 402 by 874 on the game: with a door's save, a kept save, or none (a new game) */
async function open(base, session, { keys = null, plant = null, label, warn = null }) {
  const url = await browserUrlAsync(session);
  // the session's own viewport, kept by agent-browser after this command lets go (an override of this
  // connection would go with it)
  await ab(session, 'set', 'viewport', '402', '874', '2');
  const P = await connect(url);
  try {
    // the save goes in on this one load (the nonce): a reload later keeps the reviewer's own progress
    const nonce = Math.random().toString(36).slice(2);
    if (keys) await P.initScript(putKeys(keys, nonce));
    if (plant) await P.initScript(readFileSync(join(ROOT, 'tools/compare/faults.js'), 'utf8')
      + `\n;(function plantWhenUp() { const g = window.__game; if (g && g.combat && g.steed && g.hud) { try { window.COMPARE_FAULTS.plant(${JSON.stringify(plant)}, g); } catch (e) { console.warn(e); } } else setTimeout(plantWhenUp, 200); })();`);
    // --warn body (Gate 4 B6): the game draws no beast's badge or ground warning, only its body (game.ts ?warn=body)
    const at = new URL('/', base);
    if (warn) at.searchParams.set('warn', warn);
    await P.open(at.href);
    for (let i = 0; i < 240; i++) {
      if (await P.eval('!!(window.__game && window.__game.hud && document.readyState === "complete")', 10000).catch(() => false)) break;
      await sleep(500);
    }
    const got = await P.eval(stateOf);
    say(`open ${label} in session ${session} at 402 by 874: ${got.chapter}:${got.step} L${got.level} at ${got.x.toFixed(1)}, ${got.z.toFixed(1)}, ${got.hour.toFixed(2)} h`
      + (got.title ? `; the title is up: choose ${keys ? '"Ride on"' : '"Begin a new journey"'}` : ''));
  } finally {
    P.close();
  }
}

// ------------------------------------------------------------ the command

async function main() {
  const args = process.argv.slice(2);
  const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
  const cmd = args[0];
  const arg = args[1] && !args[1].startsWith('--') ? args[1] : null;
  const only = opt('only') ? opt('only').split(',') : null;
  const list = doors().filter((d) => !only || only.includes(d.id));
  if (cmd === 'list') {
    for (const d of doors()) say(`${d.id.padEnd(18)} ${d.what.padEnd(7)} act ${d.act} ${String(d.mode).padEnd(8)} ${d.step.padEnd(14)} ${d.title}`);
    return 0;
  }
  if (cmd === 'build') {
    build(resolve(opt('out', join(OUT, 'doors-build'))));
    return 0;
  }
  if (cmd === 'index') {
    writeIndex();
    return 0;
  }
  if (cmd === 'where' || cmd === 'keep') {
    if (!opt('session')) { say(cmd + ' needs --session <name>'); return 2; }
    try {
      if (cmd === 'where') await where(opt('session'));
      else await keep(opt('session'), resolve(opt('out', join(OUT, 'kept-' + opt('session') + '.json'))));
      return 0;
    } catch (e) { say('FAIL ' + String(e?.message || e).split('\n')[0]); return 1; }
  }
  const session = opt('session', 'nalati-bot-doors-' + process.pid);
  let server = null;
  let base = opt('url');
  for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, async () => { if (cmd !== 'open') await closeSession(session); server?.stop(); process.exit(130); });
  try {
    if (!base) {
      if (!opt('dist')) throw new Error('give --dist <built game> or --url <served build>');
      server = await serveDist(resolve(opt('dist')), Number(opt('port', 0)));
      base = server.url;
    }
    if (cmd === 'record') {
      const r = await record(base, session, Number(opt('minutes', '180')), { load: opt('load') ? resolve(opt('load')) : null, only: opt('keys') ? opt('keys').split(',') : null });
      say(`${r.missing.length ? 'FAIL' : 'done'}: the bot ended at ${r.key ?? '-'} after ${Math.round(r.t ?? 0)} s of play`
        + (r.missing.length ? '; no save at ' + r.missing.join(', ') : '') + (r.errors.length ? '; page error: ' + r.errors[0] : ''));
      return r.missing.length ? 1 : 0;
    }
    if (cmd === 'place') {
      let n = 0;
      for (const d of list) {
        let r;
        try { r = await placeOne(base, d, session); } catch (e) { r = { ok: false, error: String(e?.message || e).split('\n')[0] }; }
        if (r.ok) n++;
        say(`${r.ok ? 'made' : 'FAIL'} door-${d.id}: ` + (r.error ?? `${r.after.chapter}:${r.after.step} L${r.after.level} at ${r.sv.at.x}, ${r.sv.at.z}, ${r.sv.hour} h`
          + ` (raw ${r.sv.from.when} at ${r.sv.from.at.x}, ${r.sv.from.at.z}${r.sv.from.at.room ? ' in ' + r.sv.from.at.room : ''}); near: ${r.after.near.join(' ') || '-'}`
          + (d.what === 'call' ? `; calls that can go up here: ${r.after.calls.join(' ') || 'none'}` : '')
          + (r.errors.length ? '; page error: ' + r.errors[0] : '')));
      }
      say(`${n === list.length ? 'PASS' : 'FAIL'} ${n} of ${list.length} door saves made`);
      return n === list.length ? 0 : 1;
    }
    if (cmd === 'check') {
      let n = 0;
      const rev = await revOf(base);
      const lines = existsSync(CHECKED) ? JSON.parse(readFileSync(CHECKED, 'utf8')) : {};
      for (const d of list) {
        let r;
        try { r = await checkOne(base, d, session); } catch (e) { r = { ok: false, faults: [String(e?.message || e).split('\n')[0]] }; }
        if (r.ok) n++;
        lines[d.id] = { rev, ok: r.ok, faults: r.faults, near: r.got?.near ?? [], calls: r.got?.calls ?? [], moved: r.moved ?? null, off: r.off ?? null };
        mkdirSync(OUT, { recursive: true });
        writeFileSync(CHECKED, JSON.stringify(lines, null, 1) + '\n');
        say(`${r.ok ? 'pass' : 'FAIL'} door-${d.id}: ` + (r.got ?`${r.got.chapter}:${r.got.step} L${r.got.level} at ${r.got.x.toFixed(1)}, ${r.got.z.toFixed(1)} (${r.off.toFixed(1)} m off), ${r.got.hour.toFixed(2)} h, `
          + `${r.moved ? r.moved.code + ' moves him ' + r.moved.m.toFixed(1) + ' m' : 'no move'}; near: ${r.got.near.join(' ') || '-'}`
          + (d.what === 'call' ? `; calls that can go up here: ${r.got.calls.join(' ') || 'none'}, the first in ${r.got.callIn} s` : '') : '')
          + (r.ok ? '' : ' -- ' + r.faults.join('; ')));
      }
      say(`${n === list.length ? 'PASS' : 'FAIL'} ${n} of ${list.length} door saves load at 402 by 874 on ${rev}: chapter, step, level, place and hour, and a real key moves the rider`);
      return n === list.length ? 0 : 1;
    }
    if (cmd === 'open') {
      if (server) throw new Error('open needs --url: serve the build yourself so it outlives this command');
      if (!opt('session')) throw new Error('open needs --session <name>: the browser stays open for you to drive');
      if (arg === 'new') {
        await open(base, session, { label: 'a new game', warn: opt('warn') });
      } else if (arg === 'kept') {
        const f = opt('from');
        if (!f || !existsSync(f)) throw new Error('open kept needs --from <file written by doors.mjs keep>');
        await open(base, session, { keys: JSON.parse(readFileSync(f, 'utf8')).keys, label: 'the kept save ' + f, warn: opt('warn') });
      } else {
        const d = arg && doorFor(arg);
        if (!d) throw new Error('no door ' + arg + ' (doors.mjs list)');
        const sv = JSON.parse(readFileSync(join(SAVES, 'door-' + (d.of ?? d.id) + '.json'), 'utf8'));
        await open(base, session, { keys: sv.keys, plant: plantFor(arg), label: 'door ' + arg, warn: opt('warn') });
      }
      return 0;
    }
    say('usage: doors.mjs build | record | place | check | open <id> | list (see the head of tools/fixtures/doors.mjs)');
    return 2;
  } catch (e) {
    say('FAIL ' + String(e?.message || e).split('\n')[0]);
    return 1;
  } finally {
    if (cmd !== 'open') await closeSession(session);
    server?.stop();
  }
}

main().then((code) => process.exit(code));
