#!/usr/bin/env node
// The journey written to a file and read in another browser (order 4.7a's check).
//
//   node tools/saves/journey-file.mjs [--dist dist] [--port n] [--out dir]
//
// Chromium plays a journey on: the ride is taken from the title, the rider is given levels, tenge, kumis and a flag,
// and the pause panel's "Write the journey to a file" is pressed; the file comes down as a player's would. WebKit,
// another browser with its own storage, opens the game fresh, presses "Read a journey from a file" in its pause
// panel, gives it that file, and the page starts again from it. Passes when WebKit's journey after the restart is
// Chromium's: the level, the tenge, the kumis, the flag and the rider's place within a metre. Also checks that a
// file which is not a journey is refused with its reason, and the second copy: a spoiled save is put back from it.
// Headless Playwright (Chromium and WebKit), default launch arguments. Exits 0 on a pass.

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright-core';
import { serveDist } from '../replay/replay.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const dist = resolve(opt('dist', join(ROOT, 'dist')));
const out = resolve(opt('out', join(HERE, 'out')));
mkdirSync(out, { recursive: true });
const say = (s) => console.log('journey-file: ' + s);

/** the game up and the ride taken from the title */
async function ride(page, base) {
  await page.goto(base + '?title', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__game && window.__game.front, null, { timeout: 240000 });
  await page.evaluate(() => { if (window.__loading) { window.__loading.set(1, true); window.__loading.release(); } });
  await page.waitForSelector('button.go', { state: 'visible', timeout: 240000 });
  await page.click('button.go');
  await page.waitForFunction(() => !window.__game.front.open, null, { timeout: 60000 });
}

/** what is compared: the journey as the game holds it */
const journey = (page) => page.evaluate(() => {
  const G = window.__game, L = G.logic, p = G.player.pos;
  return { level: L.level, tenge: L.tenge, kumis: L.count('kumis'), flag: L.hasFlag('journey_file_probe'), x: +p.x.toFixed(2), z: +p.z.toFixed(2) };
});

const pause = async (page) => {
  await page.evaluate(() => window.__game.menus.show('pause'));
  await page.waitForSelector('[data-a="savefile"]', { timeout: 10000 }).catch(async (e) => {
    const why = await page.evaluate(() => { const b = document.querySelector('[data-a="savefile"]'); const pn = window.__game.menus.pn; return { open: window.__game.menus.open, there: !!b, rect: b ? JSON.stringify(b.getBoundingClientRect()) : '', pn: pn ? pn.innerText.slice(0, 400) : 'none', dirty: window.__game.menus.dirty }; });
    throw new Error('the pause panel has no save buttons: ' + JSON.stringify(why) + ' ' + e.message.split('\n')[0]);
  });
};

const faults = [];
const server = await serveDist(dist, Number(opt('port', 0)));
const base = server.url.endsWith('/') ? server.url : server.url + '/';
// the installed browsers: Playwright's own, else the newest of each already in its cache (no download here)
const installed = (kind, rel) => {
  const own = kind.executablePath();
  if (existsSync(own)) return undefined;
  const cache = join(homedir(), 'Library/Caches/ms-playwright');
  const name = kind === chromium ? 'chromium-' : 'webkit-';
  const dirs = existsSync(cache) ? readdirSync(cache).filter((d) => d.startsWith(name)).sort((x, y) => Number(y.slice(name.length)) - Number(x.slice(name.length))) : [];
  for (const d of dirs) if (existsSync(join(cache, d, rel))) return join(cache, d, rel);
  return undefined;
};
const cr = await chromium.launch({ executablePath: installed(chromium, 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing') });
const wk = await webkit.launch({ executablePath: installed(webkit, 'pw_run.sh') });
try {
  // ---- Chromium: a journey played on, then written to a file from the pause panel
  const a = await (await cr.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true })).newPage();
  a.on('pageerror', (e) => say('Chromium page error: ' + e.message));
  await ride(a, base);
  await a.evaluate(() => {
    const L = window.__game.logic;
    L.addXp(400);
    L.addTenge(123);
    L.add('kumis', 4);
    L.setFlag('journey_file_probe');
    L.save();
  });
  await a.waitForTimeout(500);
  const want = await journey(a);
  await pause(a);
  const [dl] = await Promise.all([a.waitForEvent('download'), a.click('[data-a="savefile"]')]);
  const file = join(out, dl.suggestedFilename());
  await dl.saveAs(file);
  await a.waitForTimeout(300);
  const note = await a.evaluate(() => [...document.querySelectorAll('.set-note')].map((e) => e.textContent).find((t) => /Written|Not written/.test(t)) || '');
  say(`written in Chromium: ${dl.suggestedFilename()}, ${readFileSync(file).length} bytes (${JSON.stringify(want)}); the panel says "${(note || '').trim()}"`);

  // ---- WebKit: a fresh game, the file read from its pause panel, and the restart
  const ctx = await wk.newContext({ viewport: { width: 1440, height: 900 } });
  const b = await ctx.newPage();
  await ride(b, base);
  const before = await journey(b);
  if (before.flag) faults.push('WebKit began with the journey already in it');
  // a file that is not a journey is refused, and says why
  await pause(b);
  const junk = join(out, 'not-a-journey.json');
  writeFileSync(junk, '{"hello":1}');
  const [fc0] = await Promise.all([b.waitForEvent('filechooser'), b.click('[data-a="loadfile"]')]);
  await fc0.setFiles(junk);
  await b.waitForFunction(() => /Not read/.test(document.querySelector('.mn')?.textContent || ''), null, { timeout: 10000 }).catch(() => faults.push('a file that is not a journey was not refused'));
  // the journey
  b.on('console', (m) => { if (m.type() === 'error') say('WebKit console: ' + m.text().slice(0, 200)); });
  b.on('pageerror', (e) => say('WebKit page error: ' + e.message));
  const [fc] = await Promise.all([b.waitForEvent('filechooser'), b.click('[data-a="loadfile"]')]);
  await Promise.all([b.waitForEvent('load', { timeout: 60000 }), fc.setFiles(file)]);
  await b.waitForFunction(() => window.__game && window.__game.front, null, { timeout: 240000 });
  await b.evaluate(() => { if (window.__loading) { window.__loading.set(1, true); window.__loading.release(); } });
  await b.waitForSelector('button.go', { state: 'visible', timeout: 240000 });
  const goWord = (await b.textContent('button.go'))?.trim();
  say('WebKit storage after the read: ' + (await b.evaluate(() => Object.keys(localStorage).map((k) => k + '=' + (localStorage.getItem(k) || '').length).join(', '))));
  await b.click('button.go');
  await b.waitForFunction(() => !window.__game.front.open, null, { timeout: 60000 });
  await b.waitForTimeout(500);
  const got = await journey(b);
  say(`read in WebKit: the title offered "${goWord}"; ${JSON.stringify(got)}`);
  for (const k of ['level', 'tenge', 'kumis', 'flag']) if (got[k] !== want[k]) faults.push(`${k}: WebKit has ${got[k]}, Chromium wrote ${want[k]}`);
  const d = Math.hypot(got.x - want.x, got.z - want.z);
  if (!(d <= 1)) faults.push(`the rider's place is ${d.toFixed(1)} m from where it was written`);

  // ---- the second copy: the save spoiled, the page started again, the journey is still there
  // (the page saves as it goes, so the save is spoiled in a new page of the same browser before the game is read)
  await b.evaluate(() => { window.__game.logic.save(); window.__game.logic.save(); });
  await b.close();
  const c = await ctx.newPage();
  await c.addInitScript(() => { if (!sessionStorage.getItem('spoiled')) { sessionStorage.setItem('spoiled', '1'); localStorage.setItem('nalati.save.v2', '{"v":'); } });
  await c.goto(base + '?title', { waitUntil: 'load' });
  await c.waitForFunction(() => window.__game && window.__game.logic, null, { timeout: 240000 });
  const back = await c.evaluate(() => ({ flag: window.__game.logic.hasFlag('journey_file_probe'), tenge: window.__game.logic.tenge }));
  say(`the save spoiled, then the page again: ${JSON.stringify(back)}`);
  if (!back.flag || back.tenge !== want.tenge) faults.push('a spoiled save was not put back from its second copy');
} catch (e) {
  faults.push(String(e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e));
} finally {
  await cr.close();
  await wk.close();
  server.stop();
}
say(faults.length ? 'FAIL ' + faults.join('; ') : 'PASS a journey written to a file in Chromium was read in WebKit, and a spoiled save came back from its second copy');
process.exit(faults.length ? 1 : 0);
