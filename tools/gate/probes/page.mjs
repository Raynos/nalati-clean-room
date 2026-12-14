// The fault probes' page (order 1.11). One game page in its own agent-browser
// session, reached over the media kit's DevTools client (tools/media/cdp.mjs),
// as the bot reaches the game: through window.__game, from outside. Nothing in
// the game is changed, so a probe runs the same on untouched V1
// (.control/dist) as on the branch's build.
//
// Under ?media (the default) the page runs on the kit's fixed 60 Hz clock with
// a seeded Math.random (tools/media/init.js), its frames pumped back to back;
// a probe that must see the real load (A12) or the game's own choice of tier
// (A17) opens without it. The storage is never cleared: a fresh game is V1's
// own ?fresh.
//
//   const page = await openGame(url, { session, view: [402, 874, 2], query: 'fresh' });
//   await page.ev('PROBE.frames(60)');      // a long page promise, polled
//   await page.close();                      // always: the browser goes with it
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ab, browserUrlAsync, closeSession, connect, sixty } from '../../media/cdp.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../../..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const VIEWS = { p: [402, 874, 2], l: [874, 402, 2], d: [1440, 900, 1] };

/** a fresh session name for one probe run */
export const sessionName = (probe) => `nalati-bot-probe-${probe}-${process.pid}`;

/**
 * Open the game. opts:
 *   session   agent-browser session (closed by close())
 *   view      [w, h, dpr] (default the phone, 402 x 874 at 2)
 *   query     extra query after the probe's own (e.g. 'fresh&hour=10')
 *   media     ?media mode: fixed clock, seeded random (default true)
 *   quality   the q= tier under media (default 'medium'; null for none)
 *   touch     the page believes it is a touch phone (default true)
 *   phone     emulate a phone through the protocol: mobile metrics, touch, an iPhone's user agent
 *   pre       script run before the game's own, after the kit's init.js
 *   before    async (P) => {}, run after the page is set up and before it is opened
 *             (the first load's machine sets its network line there, order 1.10a)
 *   ready     the page expression that says the game is up (default: __game with its HUD map painted)
 *   bootSecs  how long the boot may take (default 120)
 *   fps       60: the page draws up to 60 frames a second (agent-browser holds it to 30 by default); a probe on
 *             the real clock that counts frames asks for it
 */
export async function openGame(url, opts = {}) {
  const session = opts.session || sessionName('page');
  const [w, h, dpr] = opts.view || VIEWS.p;
  const media = opts.media !== false;
  const touch = opts.touch !== false;
  const init = 'window.__MEDIA_OPTS = ' + JSON.stringify({ touch, fresh: false, virtualNow: true }) + ';\n'
    + readFileSync(join(ROOT, 'tools/media/init.js'), 'utf8') + '\n'
    + (media ? 'if (window.__media) window.__media.fast = true;\n' : '')
    + (opts.pre || '');
  if (opts.fps === 60) sixty(session);
  const P = await connect(await browserUrlAsync(session));
  // agent-browser closes an idle browser after five minutes of no CLI command
  const ping = setInterval(() => { ab(session, 'get', 'url').catch(() => {}); }, 30000);
  const errors = [];
  let closed = false;
  const close = async () => {
    if (closed) return;
    closed = true;
    clearInterval(ping);
    try { P.close(); } catch { /* gone */ }
    await closeSession(session);
  };
  try {
    P.on((m) => {
      if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description?.split('\n')[0] || m.params.exceptionDetails?.text);
    });
    if (opts.phone) {
      await P.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: true, screenWidth: w, screenHeight: h });
      await P.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      await P.send('Emulation.setUserAgentOverride', {
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
        platform: 'iPhone',
      });
    } else {
      await P.viewport(w, h, dpr);
    }
    await P.initScript(init);
    if (opts.before) await opts.before(P);
    const q = [media ? 'media' : '', media && opts.quality !== null ? 'q=' + (opts.quality || 'medium') : '', media ? 'shots' : '', opts.query || '']
      .filter(Boolean).join('&');
    await P.open(url + (q ? (url.includes('?') ? '&' : '?') + q : ''));
    const ready = opts.ready || '!!(window.__game && window.__game.hud && window.__game.world && window.__game.hud.mapImage && document.readyState === "complete")';
    const bootSecs = opts.bootSecs ?? 120;
    for (let i = 0; ; i++) {
      if (await P.eval(ready, 10000).catch(() => false)) break;
      if (i > bootSecs * 2 || (i > 40 && errors.length && !(await P.eval('!!window.__game', 10000).catch(() => false)))) {
        throw new Error('the game did not boot' + (errors.length ? ': ' + errors[0] : ` in ${bootSecs} s`));
      }
      await sleep(500);
    }
    if (media) await P.eval(readFileSync(join(ROOT, 'tools/media/adapter.js'), 'utf8') + '\n;0');
    await P.eval(readFileSync(join(HERE, 'probe.js'), 'utf8') + '\n;0');
    /** a long page promise is started and polled, never awaited over the protocol */
    const ev = async (expr, ms = 120000) => {
      const id = await P.eval(`(() => { const id = (window.__prN = (window.__prN || 0) + 1); const box = (window.__prBox = window.__prBox || {}); box[id] = { s: 'run' }; Promise.resolve().then(() => ${expr}).then((v) => { box[id] = { s: 'ok', v }; }, (e) => { box[id] = { s: 'err', e: String(e && e.stack || e) }; }); return id; })()`, 10000);
      const t0 = Date.now();
      for (;;) {
        const r = await P.eval(`(() => { const b = window.__prBox[${id}]; if (b.s !== 'run') delete window.__prBox[${id}]; return b; })()`, 10000);
        if (r.s === 'ok') return r.v;
        if (r.s === 'err') throw new Error('page: ' + r.e.split('\n').slice(0, 3).join(' | '));
        if (Date.now() - t0 > ms) throw new Error(`timed out after ${ms / 1000} s: ${expr.slice(0, 60)}`);
        await sleep(40);
      }
    };
    /** a real key, sent over the protocol as a keyboard sends it */
    const key = async (code, type = 'press', extra = {}) => {
      const k = KEYS[code] || { key: code, vk: 0 };
      const ev1 = { code, key: k.key, windowsVirtualKeyCode: k.vk, nativeVirtualKeyCode: k.vk, ...extra };
      if (type === 'press' || type === 'down') await P.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...ev1 });
      if (type === 'press' || type === 'up') await P.send('Input.dispatchKeyEvent', { type: 'keyUp', ...ev1 });
    };
    return { P, errors, ev, key, close, session, view: [w, h, dpr] };
  } catch (e) {
    await close();
    throw e;
  }
}

const KEYS = {
  Escape: { key: 'Escape', vk: 27 }, KeyW: { key: 'w', vk: 87 }, KeyE: { key: 'e', vk: 69 }, KeyI: { key: 'i', vk: 73 },
  KeyM: { key: 'm', vk: 77 }, KeyJ: { key: 'j', vk: 74 }, ShiftLeft: { key: 'Shift', vk: 16 },
  AudioVolumeUp: { key: 'AudioVolumeUp', vk: 175 }, MetaLeft: { key: 'Meta', vk: 91 },
};

/** Run fn(page) on a fresh page and close it however fn ends. */
export async function withGame(url, opts, fn) {
  const page = await openGame(url, opts);
  try {
    return await fn(page);
  } finally {
    await page.close();
  }
}
