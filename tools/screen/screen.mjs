#!/usr/bin/env node
// The screens (order 2.12), in brass: the replay that runs the title, the
// loading screen, the open ride and one fight, the open-ride test, the test of
// whose health is whose, and the stills, clip and board of the screens.
//
//   node tools/screen/screen.mjs replay [--views p,l,d] [--safe] [--no-shots]
//   node tools/screen/screen.mjs clips
//   node tools/screen/screen.mjs boards
//
// Options: --dist <dir> (the built game; default dist/), --url <address> (a
// served build instead), --port <n>, --session <name> (default
// nalati-media-51), --out <dir> (default docs/look/screen/brass-final).
//
// replay: for each of the media kit's three views (a phone at 402 by 874, the
// phone on its side, a desktop at 1440 by 900) one page is opened under ?media
// (seeded Math.random, fixed 60 Hz clock) with ?title and ?loadhold. Behind
// the held loading screen the story is brought to the courier's ride by the
// game's own steps and the rider is put in the saddle on open ground
// (tools/screen/page.js). Then, as a player meets them: the loading screen
// (shot at 62%), let go; the title; a real click on its way in; three seconds
// up the valley at a canter (the open ride: the test of two readouts and a
// clear middle third is made here); and a fight on foot with three wolves
// (the test of whose health is whose is made here). Each is shot as a still
// to <out>/<screen>-<view>.jpg. With --safe the phone views are run again
// with an iPhone 16 Pro's safe-area insets (62 px top and 34 px bottom
// upright; 62 px each side and 21 px bottom on its side), shot to
// <out>/<screen>-<view>-safe.jpg, and each screen is checked to keep its
// type and buttons inside them. Prints a line a run and a last line; exits 0
// when every run went through its four screens with no page error, its open
// ride showed two readouts and nothing in the middle third, and its fight
// showed each health named and apart.
//
// clips: one ten-second portrait clip, <out>/clip-p.mp4 (H.264, 402 by 874,
// 30 fps, muted): the loading screen filling, the title, the click, the ride
// breaking into a gallop, and three wolves met from the saddle at the end of
// it. The clock is stepped two frames a video frame and each one is a
// screenshot of the frozen page; the page's own CSS animations are stepped
// with it. The order is the order the game runs: the world is built before
// the title's live view can be drawn, so the loading screen comes first.
//
// boards: <out>/board.jpg, the twelve stills (and the safe-area ones, when
// shot), a view a row. ImageMagick draws it. V1's frames go on no board.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeSession } from '../media/cdp.mjs';
import { serveDist } from '../replay/replay.mjs';
import { openGame, VIEWS } from '../gate/probes/page.mjs';
import { judgeWhose } from './whose.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SCREENS = ['loading', 'title', 'ride', 'fight'];
const VIEW_NAMES = { p: 'portrait 402x874', l: 'landscape 874x402', d: 'desktop 1440x900' };

/** judge an open ride: obs is SCR.quiet()'s */
export function judge(obs) {
  const faults = [];
  if (obs.readouts.length !== 2) faults.push(`${obs.readouts.length} readouts (${obs.readouts.join(', ') || 'none'}), not 2`);
  if (obs.mid.length) faults.push(`${obs.mid.length} thing${obs.mid.length === 1 ? '' : 's'} in the middle third: ${obs.mid.slice(0, 3).map((m) => `${m.el} at ${m.box.join(',')}`).join('; ')}`);
  return faults;
}

const query = (hold = true) => ['fresh', 'title', 'hour=10.5', hold ? 'loadhold' : ''].filter(Boolean).join('&');
/** an iPhone 16 Pro's safe-area insets (402 x 874), upright and on its side */
export const SAFE = { p: { top: 62, bottom: 34, left: 0, right: 0 }, l: { top: 0, bottom: 21, left: 62, right: 62 } };

async function open(base, view, session, safe = null) {
  const before = safe ? (P) => P.send('Emulation.setSafeAreaInsetsOverride', { insets: { ...safe, topMax: safe.top, bottomMax: safe.bottom, leftMax: safe.left, rightMax: safe.right } }) : undefined;
  const page = await openGame(base, { session, view: VIEWS[view], touch: view !== 'd', query: query(), before });
  await page.P.eval(readFileSync(join(HERE, 'page.js'), 'utf8') + '\n;0');
  return page;
}

async function click(P, x, y) {
  await P.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await P.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await P.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
}

/** one view: its four screens, the open-ride test, the stills */
async function runOne(base, view, session, out, shots, safe = null) {
  const [w, h] = VIEWS[view];
  const r = { view, safe: !!safe, ok: false, faults: [], screens: [] };
  const dir = out;
  const tag = view + (safe ? '-safe' : '');
  mkdirSync(dir, { recursive: true });
  const page = await open(base, view, session, safe);
  const { P } = page;
  const shot = async (name) => {
    await P.eval('window.__media.freeze()');
    await sleep(900);
    if (shots) writeFileSync(join(dir, `${name}-${tag}.jpg`), await P.shot(w, h, 1, 90));
    if (safe) {
      const over = await P.eval(`SCR.inside(${JSON.stringify(safe)})`);
      r.inside = (r.inside || 0) + 1;
      if (over.length) r.faults.push(`${name}: ${over.length} thing${over.length === 1 ? '' : 's'} under the insets: ${over.slice(0, 3).map((o) => `${o.el} "${o.text}" over the ${o.over.join(' and ')} at ${o.box.join(',')}`).join('; ')}`);
    }
    r.screens.push(name);
  };
  try {
    if (safe) {
      // the insets are the page's own: env() reads them as a phone's browser gives them
      r.insets = await P.eval(`(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.appendChild(d); const c = getComputedStyle(d); const v = { top: parseFloat(c.paddingTop), right: parseFloat(c.paddingRight), bottom: parseFloat(c.paddingBottom), left: parseFloat(c.paddingLeft) }; d.remove(); return v; })()`);
      if (['top', 'right', 'bottom', 'left'].some((k) => r.insets[k] !== safe[k])) throw new Error('the insets did not take: env() reads ' + JSON.stringify(r.insets));
    }
    r.start = await page.ev('SCR.stage()', 180000);
    // ---- the loading screen, still up over the staged game
    const ld = await P.eval(`(() => { const e = document.getElementById('loading'); if (!e) return null; window.__loading.set(0.62, true); const b = e.getBoundingClientRect(); return { cover: (b.width * b.height) / (innerWidth * innerHeight), text: e.innerText.trim().slice(0, 60), bar: !!e.querySelector('[role=progressbar]') }; })()`);
    if (!ld || ld.cover < 0.99 || !ld.bar) r.faults.push('no loading screen over the page: ' + JSON.stringify(ld));
    else await shot('loading');
    // ---- let go: the title under it
    // (let go on a running clock: its timer is then the fixed clock's, as the media kit keeps timers)
    await page.ev('PROBE.frames(2).then(() => { window.__loading.set(1, true); window.__loading.release(); return PROBE.secs(1.2); })');
    const t = await P.eval(`({ loading: !!document.getElementById('loading'), open: window.__game.front.open, btn: SCR.rideButton() })`);
    if (t.loading) r.faults.push('the loading screen did not lift');
    if (t.open !== 'title' || !t.btn) r.faults.push('no title card: front.open is "' + t.open + '"');
    else {
      await shot('title');
      await P.eval('window.__media.thaw()');
      await click(P, t.btn.x, t.btn.y);
      await page.ev('PROBE.frames(4)');
      const after = await P.eval('window.__game.front.open');
      if (after !== '') r.faults.push('a click on "' + t.btn.text + '" did not start the ride');
    }
    // ---- the open ride, and its test
    r.ride = await page.ev('SCR.ride(3.2)', 60000);
    await P.eval('window.__media.freeze()');
    await sleep(700);
    r.quiet = await P.eval('SCR.quiet()');
    if (!r.ride.mounted || r.ride.combat || r.ride.prompt) r.faults.push('not an open ride: ' + JSON.stringify(r.ride));
    r.faults.push(...judge(r.quiet));
    await shot('ride');
    // ---- one fight
    await P.eval('window.__media.thaw()');
    r.fight = await page.ev('SCR.fight()', 60000);
    if (!r.fight.combat) r.faults.push('no fight: ' + JSON.stringify(r.fight));
    await shot('fight');
    r.whose = judgeWhose(await P.eval('SCR.whose()'));
    if (!r.whose.ok) r.faults.push(r.whose.line);
    if (page.errors.length) r.faults.push('page error: ' + page.errors[0]);
    r.ok = r.faults.length === 0 && r.screens.length === SCREENS.length;
  } catch (e) {
    r.faults.push(String(e?.message || e).split('\n')[0]);
  } finally {
    r.errors = page.errors.slice(0, 5);
    await page.close();
  }
  return r;
}

/** the ten-second portrait clip */
async function clipOne(base, session, out) {
  const view = 'p';
  const [w, h] = VIEWS[view];
  const fps = 30, secs = 10, per = 2, n = fps * secs;
  const dir = out;
  const frames = join(dir, 'clip-frames');
  rmSync(frames, { recursive: true, force: true });
  mkdirSync(frames, { recursive: true });
  const r = { ok: false, faults: [], marks: {} };
  const page = await open(base, view, session);
  const { P } = page;
  try {
    await page.ev('SCR.stage()', 180000);
    await P.eval('window.__media.freeze(); window.__loading.set(0.06, true); SCR.css(); 0');
    let clicked = false, burst = false, wolves = false, released = false;
    for (let i = 0; i < n; i++) {
      const t = i / fps;
      // the load: the bar fills as the world's own steps report (a tenth at a time), then the screen lifts
      if (t <= 1.25) await P.eval(`window.__loading.set(${(0.06 + 0.94 * Math.min(1, Math.round((t / 1.15) * 10) / 10)).toFixed(3)}, true); 0`);
      if (!released && t >= 1.4) { released = true; r.marks.lift = t; await P.eval('window.__media.thaw(); window.__loading.release(); window.__media.freeze(); 0'); }
      if (!clicked && t >= 3.5) {
        clicked = true;
        r.marks.click = t;
        const b = await P.eval('SCR.rideButton()');
        if (!b) r.faults.push('no title card to click at ' + t.toFixed(2) + ' s');
        else await click(P, b.x, b.y);
        await P.eval('MEDIA_ADAPTER.stick({ moveY: 1 }); 0');
      }
      // the wolves are met at the end of the gallop: put on the grass ahead, the reins let go, so the fight is in the frame
      if (!wolves && t >= 6.2) { wolves = true; await P.eval('SCR.wolves(17, 3); MEDIA_ADAPTER.stick(null); 0'); }
      if (!burst && t >= 4.9) { burst = true; r.marks.burst = t; await P.eval(`MEDIA_ADAPTER.stick({ moveY: 1, hold: ['sprint'] }); 0`); }
      if (t >= 6.9 && Math.round(t * fps) % 14 === 0) await P.eval(`(() => { const I = window.__game.input; I.press('attack'); setTimeout(() => I.release('attack'), 0); })(); 0`);
      if (!r.marks.fight && (await P.eval('!!window.__game.combat.inCombat'))) r.marks.fight = t;
      writeFileSync(join(frames, String(i).padStart(4, '0') + '.jpg'), await P.shot(w, h, 0.5, 92));
      await page.ev(`SCR.step(${per})`, 60000);
    }
    r.end = await P.eval('SCR.where()');
    if (!clicked || (await P.eval('window.__game.front.open')) !== '') r.faults.push('the title was not left');
    if (!r.marks.fight) r.faults.push('no fight in the ten seconds');
    if (page.errors.length) r.faults.push('page error: ' + page.errors[0]);
  } catch (e) {
    r.faults.push(String(e?.message || e).split('\n')[0]);
  } finally {
    await page.close();
  }
  const file = join(dir, 'clip-p.mp4');
  try {
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', join(frames, '%04d.jpg'), '-vf', `scale=${w}:${h},format=yuv420p`,
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '24', '-g', String(fps), '-an', '-movflags', '+faststart', file]);
    const j = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_frames', '-show_entries', 'stream=width,height,nb_read_frames:format=duration', '-of', 'json', file], { encoding: 'utf8' }));
    r.probe = { duration: Number(j.format.duration), frames: Number(j.streams[0].nb_read_frames), size: j.streams[0].width + 'x' + j.streams[0].height };
    if (Math.abs(r.probe.duration - secs) > 0.05) r.faults.push(`${r.probe.duration.toFixed(2)} s long, not ${secs} s`);
    // six frames of it, for the eye: the load, the title, the ride, the gallop, the fight twice
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, '-vf', `select='eq(n\\,20)+eq(n\\,84)+eq(n\\,140)+eq(n\\,180)+eq(n\\,225)+eq(n\\,285)',scale=-1:600,tile=6x1:padding=8:color=0x18181a`, '-frames:v', '1', '-q:v', '3', join(dir, 'clip-p.jpg')]);
  } catch (e) {
    r.faults.push('ffmpeg: ' + String(e?.message || e).split('\n')[0]);
  }
  rmSync(frames, { recursive: true, force: true });
  r.file = relative(ROOT, file);
  r.ok = r.faults.length === 0;
  return r;
}

// ------------------------------------------------------------ boards

const magick = (...a) => execFileSync('magick', a, { stdio: ['ignore', 'pipe', 'pipe'] });
const BG = '#18181a';
/** a face ImageMagick can read for the labels (it finds none by itself on this machine) */
const FONT = ['/System/Library/Fonts/Supplemental/Arial.ttf', '/System/Library/Fonts/Helvetica.ttc', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'].find((f) => existsSync(f));
const label = (size, at, text) => (FONT ? ['-font', FONT, '-pointsize', String(size), '-annotate', at, text] : []);
/** one still as a labelled cell `cw` wide */
function cell(src, text, cw, tmp, i) {
  const f = join(tmp, `c${i}.png`);
  magick(src, '-resize', `${cw}x`, '-background', BG, '-gravity', 'north', '-splice', '0x34', '-fill', '#e8e8e8', ...label(19, '+0+7', text), f);
  return f;
}
function boards(out) {
  const tmp = join(out, '.board-tmp');
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp, { recursive: true });
  let k = 0;
  const row = (cells, name) => { const f = join(tmp, name + '.png'); magick(...cells, '-background', BG, '-gravity', 'north', '+smush', '12', f); return f; };
  const rows = [];
  for (const v of ['p', 'l', 'd', 'p-safe', 'l-safe']) {
    const stills = SCREENS.map((s) => [s, join(out, `${s}-${v}.jpg`)]).filter(([, f]) => existsSync(f));
    if (!stills.length) continue;
    const base = v.split('-')[0];
    const cw = base === 'p' ? 360 : 640;
    // a portrait cell is narrow: its safe-area caption says only that the insets are on (the row's numbers are in the title's line below)
    const what = VIEW_NAMES[base] + (v.endsWith('-safe') ? (base === 'p' ? ', insets' : `, an iPhone's insets (${Object.entries(SAFE[base]).filter(([, n]) => n).map(([s, n]) => s + ' ' + n).join(', ')})`) : '');
    rows.push(row(stills.map(([s, f]) => cell(f, `${s} · ${what}`, cw, tmp, k++)), 'r' + v));
  }
  const file = join(out, 'board.jpg');
  magick(...rows, '-background', BG, '-gravity', 'center', '-smush', '16', '-bordercolor', BG, '-border', '18', '-gravity', 'north', '-splice', '0x44', '-fill', '#ffffff',
    ...label(25, '+0+12', "Nalati screens, brass: loading, title, the open ride, one fight; portrait, landscape, desktop; then an iPhone 16 Pro's insets (upright: top 62, bottom 34)"), '-quality', '88', file);
  rmSync(tmp, { recursive: true, force: true });
  return [relative(ROOT, file)];
}

// ------------------------------------------------------------ main

async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0] && !args[0].startsWith('--') ? args[0] : 'replay';
  const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
  const flag = (n) => args.includes('--' + n);
  const say = (s) => console.log('screen: ' + s);
  const out = resolve(opt('out', join(ROOT, 'docs/look/screen/brass-final')));
  const views = opt('views', 'p,l,d').split(',');
  const session = opt('session', 'nalati-media-51');
  if (cmd === 'boards') {
    const made = boards(out);
    say(`PASS ${made.length} boards: ${made.join(', ')}`);
    return 0;
  }
  const dist = resolve(opt('dist', join(ROOT, 'dist')));
  if (!opt('url') && !existsSync(join(dist, 'index.html'))) { say('FAIL no built game at ' + dist); return 2; }
  let server = null;
  let code = 1;
  for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, async () => { await closeSession(session); server?.stop(); process.exit(130); });
  try {
    let base = opt('url');
    if (!base) { server = await serveDist(dist, Number(opt('port', 0))); base = server.url; }
    const results = [];
    if (cmd === 'clips') {
      const r = await clipOne(base, session, out);
      results.push(r);
      say(`${r.ok ? 'pass' : 'FAIL'} clip: ${r.probe ? `${r.probe.duration.toFixed(2)} s, ${r.probe.frames} frames, ${r.probe.size}` : 'not cut'}; the screen lifts at ${r.marks.lift?.toFixed(2)} s, the click at ${r.marks.click?.toFixed(2)} s, the burst at ${r.marks.burst?.toFixed(2)} s, the fight from ${r.marks.fight?.toFixed(2) ?? '-'} s; ${r.file}` + (r.ok ? '' : ' -- ' + r.faults.join('; ')));
    } else {
      const runs = views.map((v) => [v, null]);
      if (flag('safe')) for (const v of views) if (SAFE[v]) runs.push([v, SAFE[v]]);
      for (const [v, safe] of runs) {
        const r = await runOne(base, v, session, out, !flag('no-shots'), safe);
        results.push(r);
        const q = r.quiet;
        say(`${r.ok ? 'pass' : 'FAIL'} ${VIEW_NAMES[v]}${safe ? ' at an iPhone\'s insets' : ''}: ${r.screens.join(', ')}; `
          + (q ? `open ride: ${q.readouts.length} readouts (${q.readouts.join(', ') || 'none'}), ${q.mid.length} of ${q.looked} drawn things in the middle third (${q.band.join(',')})` + (q.world.length ? `, ${q.world.length} of the world's own marks there` : '') : 'open ride not reached')
          + (r.whose ? `; ${r.whose.line}` : '') + (r.inside ? `; ${r.inside} screens looked at inside the insets` : '')
          + `; ${r.errors?.length || 0} page errors` + (r.ok ? '' : ' -- ' + r.faults.join('; ')));
      }
    }
    mkdirSync(join(HERE, 'out'), { recursive: true });
    writeFileSync(join(HERE, 'out', cmd + '.json'), JSON.stringify(results, null, 1) + '\n');
    const passed = results.filter((r) => r.ok).length;
    say(`${passed === results.length ? 'PASS' : 'FAIL'} ${passed} of ${results.length} ${cmd === 'clips' ? 'clips' : 'runs'}`
      + (cmd === 'clips' ? ': each ten seconds, through the loading screen, the title, the ride and a fight, no page error'
        : ": title, load, ride and one fight with no page error; on the open ride two readouts and nothing in the middle third; in the fight each health named and apart" + (flag('safe') ? "; at an iPhone's insets nothing under them" : '')));
    code = passed === results.length ? 0 : 1;
  } catch (e) {
    say('FAIL ' + String(e?.message || e).split('\n')[0]);
  } finally {
    await closeSession(session);
    server?.stop();
  }
  return code;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().then((c) => process.exit(c));
