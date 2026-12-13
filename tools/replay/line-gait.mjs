#!/usr/bin/env node
// Line and gait in the running game (order 2.5): four replays of device
// input, and what each shows.
//
//   node tools/replay/line-gait.mjs [--record] [--only gallop-held,burst,ease,mare,screens]
//        [--no-build] [--port 26430] [--session nalati-media-41]
//
//   gallop-held  a phone's thumb to the stick's rim, then relaxed and
//                steering: the gallop kept thirty seconds, his wind unchanged
//   burst        keys and the HUD's burst: a burst that spends his wind
//   ease         the HUD's ease and Ctrl: each ease drops one gait
//   mare         Marat's lent mare asked for everything: never above a canter
//
// The rides are tools/replay/rides/<name>.json, recorded by the replay tool
// (order 1.7) from tools/replay/scripts/<name>.mjs: real key presses and
// touches through the DevTools Input domain. --record records them again on
// this build (a ride is input on frames, so a change to how he rides or to
// the camera he is steered by wants them recorded again). Each ride is then
// played back once, frame-locked, with a reader put into the page that
// writes down his speed, his wind and what he holds after every frame; the
// playback must match the ride (within half a metre each second, the same
// events), and the frames must show what the ride is for. Prints a line a
// ride and a last line; exits 0 when all four show it.
//
// `screens` is not a ride (tools/replay/screens.mjs): on each of the four
// screens (V1's HUD and ?layout=1, 2 and 3) a horse is held at a canter and
// the screen's own burst and ease are touched where they are drawn. A line a
// screen.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { closeSession } from '../media/cdp.mjs';
import { compare, play, record, serveDist } from './replay.mjs';
import { SCREENS, screen } from './screens.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const flag = (n) => args.includes('--' + n);
const say = (s) => console.log('line-gait: ' + s);
const RIDES = ['gallop-held', 'burst', 'ease', 'mare'];
const picked = opt('only') ? opt('only').split(',') : [...RIDES, 'screens'];
const only = picked.filter((n) => n !== 'screens');
const session = opt('session', 'nalati-media-41');

/** the gaits' speeds, m/s (src/actors/gait.ts), and the burst's cost of a wind of 100 (src/actors/steed.ts) */
const GAIT = { walk: 1.9, trot: 4.4, canter: 8.6, gallop: 14.8 };
const NAMES = ['stand', 'walk', 'trot', 'canter', 'gallop'];
const SPEEDS = [0, GAIT.walk, GAIT.trot, GAIT.canter, GAIT.gallop];
const BURST_COST = 34;

/** the reader, put into the page after the replay's own page side: one row a frame, and every press of the three verbs */
const READER = `
(window.__replayStart = window.__replayStart || []).push((g) => {
  const H = window.__media;
  const S = (window.__lineGait = { rows: [], presses: [], info: null });
  const press = g.input.press.bind(g.input);
  g.input.press = (b) => { if ((b === 'burst' || b === 'ease' || b === 'sprint') && !g.input.down.has(b)) S.presses.push([H.frame, b]); return press(b); };
  const old = H.post;
  H.post = (f) => {
    const s = g.steed, p = g.player, st = g.input.stick;
    S.rows.push([f, Math.abs(s.speed), s.stamina, s.holding ? 1 : 0, s.cap, s.yaw, p.mounted ? 1 : 0, s.burstT > 0 ? 1 : 0, st.active ? Math.hypot(st.x, st.y) : -1, p.pos.x, p.pos.z, g.input.keys.has('KeyW') ? 1 : 0]);
    if (!S.info) S.info = { top: s.top, mul: s.speedMul, wind: s.maxStamina, gallops: s.gallops, lent: !!g.job && !g.logic.hasFlag('unlock:horse'), horse: g.logic.hasFlag('unlock:horse') };
    if (old) old(f);
  };
});
`;

const f1 = (v) => v.toFixed(1);
const s1 = (f) => (f / 60).toFixed(1) + ' s';
const col = (rows, i) => rows.map((r) => r[i]);

function judge(name, d) {
  const rows = d.rows, info = d.info;
  if (!rows.length || !info) return { ok: false, text: 'the reader saw no frame' };
  const at = (f) => rows.find((r) => r[0] >= f) ?? rows[rows.length - 1];
  const pressed = (b) => d.presses.filter((p) => p[1] === b).map((p) => p[0]);
  if (name === 'gallop-held') {
    const asked = pressed('sprint')[0];
    const i0 = rows.findIndex((r) => r[1] >= info.top - 0.01);
    if (i0 < 0) return { ok: false, text: `he never reached the gallop (fastest ${f1(Math.max(...col(rows, 1)))} m/s)` };
    const span = rows.slice(i0, i0 + 1800);
    const low = Math.min(...col(span, 1)), high = Math.max(...col(span, 1));
    const windLow = Math.min(...col(span, 2)), windHigh = Math.max(...col(span, 2));
    const tilts = col(span, 8).filter((t) => t >= 0);
    let turned = 0;
    for (let i = 1; i < span.length; i++) turned += Math.abs(Math.atan2(Math.sin(span[i][5] - span[i - 1][5]), Math.cos(span[i][5] - span[i - 1][5])));
    const held = span.every((r) => r[3] === 1);
    const others = pressed('burst').length + pressed('ease').length;
    const ok = span.length === 1800 && low >= info.top - 0.4 && high <= info.top + 0.01 && windLow === info.wind && windHigh === info.wind && held && turned > Math.PI * 2 && Math.max(...tilts) < 0.93 && others === 0;
    return {
      ok,
      text: `the thumb at the stick's rim asked for the gallop at ${s1(asked)}; he reached it at ${s1(rows[i0][0])} and kept it ${s1(span.length)} at ${f1(low)} to ${f1(high)} m/s, `
        + `the thumb relaxed to ${Math.min(...tilts).toFixed(2)}-${Math.max(...tilts).toFixed(2)} of the stick and steering (his heading turned ${f1(turned)} rad, ${f1(turned / (Math.PI * 2))} times round); `
        + `his wind was ${f1(windLow)} of ${f1(info.wind)} on every one of the ${span.length} frames; no burst and no ease was pressed`,
    };
  }
  if (name === 'burst') {
    const asks = pressed('burst');
    if (asks.length < 2) return { ok: false, text: `the burst was pressed ${asks.length} times, not twice` };
    const [a, b] = asks;
    const before = at(b - 1), after = at(b);
    const spent = before[2] - after[2];
    const surge = rows.filter((r) => r[0] > b && r[7] === 1);
    const peak = Math.max(...surge.map((r) => r[1]), 0);
    const free = rows.filter((r) => r[0] >= a && r[0] < b).every((r) => r[2] === info.wind);
    const back = rows.find((r) => r[0] > b + 2 && r[2] > after[2] + 1e-9);
    const ok = free && at(a)[3] === 1 && Math.abs(spent - BURST_COST) < 1e-6 && peak > info.top * 1.1 && before[1] >= info.top - 0.3;
    return {
      ok,
      text: `Shift under the gallop at ${s1(a)} asked for the gallop and cost nothing (wind ${f1(at(b - 1)[2])} of ${f1(info.wind)} until the burst); `
        + `the HUD's burst at ${s1(b)}, at ${f1(before[1])} m/s, spent ${f1(spent)} of his wind (${f1(before[2])} to ${f1(after[2])}) and he surged to ${f1(peak)} m/s for ${s1(surge.length)}; `
        + `his wind began to come back at ${back ? s1(back[0]) : 'no frame of the ride'}`,
    };
  }
  if (name === 'ease') {
    const eases = pressed('ease');
    if (eases.length !== 4) return { ok: false, text: `the ease was pressed ${eases.length} times, not four` };
    // the gait he is in: the one whose speed he is within 0.1 m/s of, just before each ease and at the ride's end
    const gaitOf = (v) => SPEEDS.findIndex((s) => Math.abs(v - s * info.mul) < 0.1);
    const marks = [...eases.map((f) => at(f - 1)), rows[rows.length - 1]];
    const gaits = marks.map((r) => gaitOf(r[1]));
    const steps = gaits.slice(1).map((g, i) => gaits[i] - g);
    const w = rows.filter((r) => r[0] >= eases[0] && r[0] <= eases[3] + 60).every((r) => r[11] === 1);
    const spent = rows.some((r, i) => i > 0 && r[2] < rows[i - 1][2] - 1e-9);
    const ok = gaits[0] === 4 && gaits.every((g) => g >= 0) && steps.every((s) => s === 1) && w && !spent;
    return {
      ok,
      text: `${marks.map((r, i) => `${gaits[i] >= 0 ? NAMES[gaits[i]] : '?'} ${f1(r[1])}`).join(' -> ')} m/s: one gait an ease, eased at ${eases.map(s1).join(', ')} `
        + `(the first by the HUD's ease, the rest by Ctrl), W held throughout; no wind was spent`,
    };
  }
  if (name === 'mare') {
    const fastest = Math.max(...col(rows, 1));
    const rim = pressed('sprint'), asks = pressed('burst');
    const mounted = rows.every((r) => r[6] === 1);
    const wind = Math.min(...col(rows, 2));
    const cantered = rows.filter((r) => Math.abs(r[1] - GAIT.canter * info.mul) < 0.01).length;
    const ok = info.lent && !info.horse && !info.gallops && mounted && rim.length >= 1 && asks.length >= 2 && fastest <= GAIT.canter * info.mul + 1e-6 && cantered > 120 && rows.every((r) => r[3] === 0) && wind === info.wind;
    return {
      ok,
      text: `on Marat's lent mare (no horse owned: ${!info.horse}), the thumb at the stick's rim from ${s1(rim[0] ?? 0)} and the burst asked ${asks.length} times (${asks.map(s1).join(', ')}): `
        + `her fastest over ${rows.length} frames was ${fastest.toFixed(2)} m/s, a canter (${f1(GAIT.canter * info.mul)}), which she held ${s1(cantered)}; she never held a gallop, and her wind was ${f1(wind)} of ${f1(info.wind)} throughout`,
    };
  }
  return { ok: false, text: 'no such ride' };
}

if (!flag('no-build')) {
  say('building this checkout into dist/ ...');
  execFileSync(join(ROOT, 'node_modules/.bin/vite'), ['build', '--logLevel', 'warn'], { cwd: ROOT, stdio: 'inherit' });
}
const rev = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
const server = await serveDist(join(ROOT, 'dist'), Number(opt('port', 26430)));
for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, async () => { await closeSession(session); server.stop(); process.exit(130); });
let passed = 0;
try {
  for (const name of only) {
    const file = join(HERE, 'rides', name + '.json');
    let line;
    try {
      if (flag('record') || !existsSync(file)) {
        const script = (await import(pathToFileURL(join(HERE, 'scripts', name + '.mjs')).href)).default;
        const ride = await record({ base: server.url, script, session });
        ride.control = false;
        ride.script = relative(ROOT, join(HERE, 'scripts', name + '.mjs'));
        if (ride.errors.length || ride.pageErrors.length) throw new Error('recording: page error: ' + [...ride.errors, ...ride.pageErrors][0]);
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, JSON.stringify(ride, null, 1) + '\n');
        say(`recorded ${relative(ROOT, file)}: ${ride.frames} frames, ${ride.input.length} inputs`);
        await closeSession(session);
      }
      const ride = JSON.parse(readFileSync(file, 'utf8'));
      const run = await play({ base: server.url, ride, session, extra: READER, peek: 'JSON.stringify(window.__lineGait)' });
      await closeSession(session);
      const c = compare(ride, run, 0.5);
      const errors = [...run.errors, ...run.pageErrors];
      const j = judge(name, JSON.parse(run.peek));
      const same = `the playback is the ride (${ride.frames} frames, worst ${c.worst.toFixed(3)} m off, ${c.events} events the same)`;
      const differs = `the playback DIFFERS from the ride (worst ${c.worst.toFixed(3)} m at ${c.worstS} s${c.diff ? `, event ${c.diff.i} ride "${c.diff.ride}" run "${c.diff.run}"` : ''})`;
      const ok = j.ok && c.ok && !errors.length;
      line = { ok, text: `${ok ? 'pass' : 'FAIL'} ${name}: ${j.text}; ${c.ok ? same : differs}${errors.length ? '; page error: ' + errors[0] : ''}` };
    } catch (e) {
      line = { ok: false, text: `FAIL ${name}: ${String(e?.message || e).split('\n')[0]}` };
      await closeSession(session).catch(() => {});
    }
    say(line.text);
    if (line.ok) passed++;
  }
  if (picked.includes('screens')) {
    for (let layout = 0; layout < SCREENS.length; layout++) {
      let line;
      try {
        line = await screen(server.url, layout, session + '-s' + layout);
      } catch (e) {
        line = { ok: false, text: 'FAIL screens, ' + SCREENS[layout] + ': ' + String(e?.message || e).split('\n')[0] };
      }
      say(line.text);
      if (line.ok) passed++;
    }
  }
} finally {
  await closeSession(session).catch(() => {});
  server.stop();
}
const total = only.length + (picked.includes('screens') ? SCREENS.length : 0);
const what = [
  only.length ? only.length + ' of the replays (a gallop kept thirty seconds while steering with his wind unchanged, a burst that spends it, an ease that drops one gait, the mare never above a canter)' : '',
  picked.includes('screens') ? 'the burst and the ease touched on each of the four screens' : '',
].filter(Boolean).join(', and ');
say((passed === total ? 'PASS ' : 'FAIL ') + passed + ' of ' + total + ' on build ' + rev + ': ' + what);
process.exit(passed === total ? 0 : 1);
