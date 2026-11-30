#!/usr/bin/env node
// Runs the playthrough bot with thumbs (--touch, tools/bot/touch.js) in headless WebKit at iPhone size,
// against the static snapshot served by `vite preview` (tools/bot/snapshot.sh). Streams the bot's log,
// saves screenshots, the report and a touch summary into tools/bot/out/, and always closes the browser.
// Headless Playwright WebKit only, default launch arguments (never the iOS Simulator).
//
// usage: node tools/bot/run-webkit.mjs [--landscape] [--speed N] [--minutes M] [--url http://127.0.0.1:26184]
//                                      [--grind] [--side --side-only a,b --side-stop] [--stop-at KEY] [--desktop-input]
//   --landscape      874x402 instead of 402x874
//   --desktop-input  the old controls (input.press/script, rig writes) in the same browser, for comparison
//   other flags as in run.mjs

import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire('/Users/jakeverbaten/Library/pnpm/store/v11/links/@/playwright-core/1.65.0/a2da94e9e5ca623fa5f072a293c2767f941f198fc5f5b5acf766aa7d8cb396ad/node_modules/playwright-core/');
const { webkit } = require('playwright-core');

const here = dirname(fileURLToPath(import.meta.url));
const OUT = join(here, 'out');
mkdirSync(OUT, { recursive: true });
const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const val = (n, d) => {
  const i = args.indexOf(n);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : d;
};
const landscape = flag('--landscape');
const touch = !flag('--desktop-input');
const opts = { skip: false, speed: Number(val('--speed', 8)), stepTimeout: Number(val('--timeout', 900)), touch };
if (flag('--grind')) opts.grind = true;
if (flag('--side')) opts.side = true;
if (val('--side-only', '')) opts.sideOnly = val('--side-only', '');
if (flag('--side-stop')) opts.sideStop = true;
if (val('--stop-at', '')) opts.stopAt = val('--stop-at', '');
if (val('--side-timeout', '')) opts.sideTimeout = Number(val('--side-timeout', '600'));
if (val('--kokpar-pull', '')) opts.kokparPull = val('--kokpar-pull', 'attack');
if (val('--from', '')) opts.from = val('--from', ''); // test setup through debugStep: not an honest run
if (flag('--trace')) opts.trace = true;
const query = val('--query', '');
const minutes = Number(val('--minutes', 120));
const base = val('--url', 'http://127.0.0.1:26184');
if (/:26183\b/.test(base)) throw new Error('never the dev server: run against the static snapshot (26184)');
const viewport = landscape ? { width: 874, height: 402 } : { width: 402, height: 874 };
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const tag = `wk-${landscape ? 'land' : 'port'}${touch ? '' : '-keys'}-${stamp}`;
const logPath = join(OUT, `${tag}.log`);
const lines = [];
const say = (s) => {
  console.log(s);
  lines.push(s);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await webkit.launch({ headless: true });
const errors = [];
let report = null;
try {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => {
    const m = 'pageerror ' + String(e && e.stack ? e.stack : e).slice(0, 600);
    errors.push(m);
    say(m);
  });
  page.on('console', (m) => {
    if (m.type() === 'error') {
      const t = 'console.error ' + m.text().slice(0, 300);
      if (errors.length < 200) errors.push(t);
    }
  });
  // a fresh save, and the title card (a phone player taps "Ride out")
  const q = [touch ? '' : 'notitle', 'fresh', query].filter(Boolean).join('&');
  await page.goto(`${base}/?${q}`);
  await page.waitForFunction(() => window.__game !== undefined, null, { timeout: 90000 });
  await sleep(2500);
  const r = await page.evaluate(async (o) => {
    try {
      const m = await import('/bot/bot.js?v=' + Date.now());
      return await m.start(o);
    } catch (e) {
      return 'ERR ' + (e && e.stack ? e.stack : e);
    }
  }, opts);
  say(`bot: ${r} (${landscape ? 'landscape' : 'portrait'} ${viewport.width}x${viewport.height}, ${touch ? 'touch' : 'desktop input'}, speed ${opts.speed})`);
  const t0 = Date.now();
  for (;;) {
    await sleep(2500);
    let p;
    try {
      p = JSON.parse(await page.evaluate(() => (window.__bot ? window.__bot.poll() : '"NOBOT"')));
    } catch (e) {
      say('poll failed: ' + String(e).slice(0, 200));
      if (String(e).includes('closed')) break;
      continue;
    }
    if (p === 'NOBOT') {
      say('the page lost the bot (reload?): stopping');
      break;
    }
    for (const l of p.lines) say(l);
    for (const s of p.shots) {
      const file = join(OUT, `${tag}-${s.name}.jpg`);
      writeFileSync(file, Buffer.from(s.data.split(',')[1], 'base64'));
      say(`screenshot ${file}`);
    }
    const st = p.status;
    process.stdout.write(`  .. t=${st.t}s ${st.step} ${st.doing} pos=${st.pos} hp=${st.hp}/${st.maxHp} L${st.lvl} h=${st.hour} fps=${st.fps}\n`);
    if (st.done || !st.running) break;
    if (Date.now() - t0 > minutes * 60000) {
      say('wall-clock limit reached');
      await page.evaluate(() => window.__bot.stop());
      await sleep(500);
      break;
    }
  }
  try {
    report = JSON.parse(await page.evaluate(() => (window.__bot ? window.__bot.report() : 'null')));
    await page.screenshot({ path: join(OUT, `${tag}-end.png`) });
  } catch (e) {
    say('report failed: ' + String(e).slice(0, 200));
  }
} catch (e) {
  say('runner error: ' + (e.stack || e));
} finally {
  await browser.close();
}
if (report) {
  report.pageErrors = errors;
  writeFileSync(join(OUT, `${tag}-report.json`), JSON.stringify(report, null, 2));
  say('');
  say(`game time ${report.t}s, deaths ${report.deaths}, potions ${report.potions}, damage taken ${report.dmg}, level ${report.level}, complete ${report.complete}, view ${report.view}`);
  say('step                  secs  qL  L0>L1 deaths  dmg  pots result');
  for (const s of report.steps) {
    say(`${s.key.padEnd(20)} ${String(Math.round(s.secs)).padStart(5)} ${String(s.qlevel).padStart(3)} ${String(s.lvl0).padStart(3)}>${String(s.lvl1).padEnd(3)} ${String(s.deaths).padStart(5)} ${String(s.dmg).padStart(5)} ${String(s.potions).padStart(4)} ${s.result}`);
    for (const n of s.notes) say(`    - ${n}`);
  }
  if (report.touch) {
    say('TOUCH findings:');
    for (const f of report.touch.findings) say(`  ${f.kind.padEnd(11)} ${f.what} x${f.n} (first ${f.t}s ${f.step})${f.detail ? ': ' + f.detail : ''}`);
    say('TOUCH stats ' + JSON.stringify(report.touch.stats));
    const tu = report.touch.turns;
    if (tu.length) say(`TOUCH turns over 150 deg: ${tu.length}, median ${tu.slice().sort((a, b) => a - b)[Math.floor(tu.length / 2)]} s, max ${Math.max(...tu)} s`);
  }
  if (report.bowKills.length) say('bow kills: ' + report.bowKills.map((k) => `${k.id} ${k.secs}s`).join(', '));
  if (report.side) say('SIDE ' + JSON.stringify(report.side));
}
say(`page errors: ${errors.length}${errors.length ? '\n  ' + errors.slice(0, 10).join('\n  ') : ''}`);
writeFileSync(logPath, lines.join('\n') + '\n');
console.log('log: ' + logPath);
