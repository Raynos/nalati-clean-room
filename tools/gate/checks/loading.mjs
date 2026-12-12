// Order 1.11, appendix A item 12: no loading screen. The game is opened as a
// player opens it (no ?media, no ?shots: the real load, the title and all), and
// a watcher put in before the game's own scripts samples the page while the
// game loads: at the first parse, on every change to the page, and every few
// milliseconds, from the first byte until the game exists (window.__game, set
// once its world is built), which is before its first frame. The game's
// first frame is its first draw call on its own canvas (the WebGL context's
// draw calls, wrapped from outside). A loading screen is something drawn over
// the page that a player can see: an element covering at least 30% of the
// window with something in it (words, a picture, a bar), or a progress bar of
// any size. V1 reports progress and nothing listens (src/world/world.ts:64-68):
// the page is its background colour until the first frame.
//
// The stand-in (--stand-in): a loading screen put into the page before the
// game's scripts run and taken down when the game exists, from outside.
import { openGame, sessionName, VIEWS } from '../probes/page.mjs';

export const name = 'loading';
export const item = 'A12';

/** obs: { seen: { at, what, text } | null, gameAt, firstDraw, samples } */
export function judge(o) {
  if (o.firstDraw == null) return { ok: false, line: 'the game drew no frame' };
  if (!(o.samples > 0)) return { ok: false, line: 'the page was never sampled before the first frame' };
  const t = (ms) => (ms / 1000).toFixed(2) + ' s';
  return o.seen
    ? { ok: true, line: `a loading screen (${o.seen.what}${o.seen.text ? ` "${o.seen.text}"` : ''}) is up at ${t(o.seen.at)}, before the game exists at ${t(o.gameAt)} and its first frame at ${t(o.firstDraw)}` }
    : { ok: false, line: `no loading screen: ${o.samples} looks at the page in the ${t(o.gameAt)} before the game existed saw nothing drawn over it; first frame at ${t(o.firstDraw)}` };
}

export const selfTest = [
  { what: 'a loading screen', ok: true, obs: { seen: { at: 12, what: 'div#loading', text: 'Loading' }, gameAt: 900, firstDraw: 1400, samples: 40 } },
  { what: 'a blank page', ok: false, obs: { seen: null, gameAt: 900, firstDraw: 1400, samples: 40 } },
  { what: 'no frame', ok: false, obs: { seen: null, gameAt: null, firstDraw: null, samples: 3 } },
];

const WATCH = `(() => {
  const L = (window.__loadProbe = { seen: null, samples: 0, firstDraw: null, gameAt: null, t0: performance.now() });
  const now = () => performance.now() - L.t0;
  function look() {
    if (L.firstDraw !== null || L.gameAt !== null) return;
    if (window.__game) { L.gameAt = now(); return; }
    if (!document.body) return;
    L.samples++;
    if (L.seen) return;
    const area = innerWidth * innerHeight;
    for (const el of document.body.querySelectorAll('*')) {
      if (el.id === 'game' || el.tagName === 'SCRIPT' || el.tagName === 'STYLE') continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) continue;
      const r = el.getBoundingClientRect();
      const a = Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
      const bar = el.matches('progress, [role=progressbar]');
      const filled = (el.innerText || '').trim().length > 0 || !!el.querySelector('img, svg, canvas, progress, [role=progressbar]') || cs.backgroundImage !== 'none';
      if ((bar && a > 0) || (a >= 0.3 * area && filled)) {
        L.seen = { at: now(), what: el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.split(' ')[0] : ''), text: (el.innerText || '').trim().slice(0, 40) };
        return;
      }
    }
  }
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
    if (!C) continue;
    for (const fn of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) {
      const f = C.prototype[fn];
      if (!f) continue;
      C.prototype[fn] = function (...a) {
        if (L.firstDraw === null && this.canvas && this.canvas.id === 'game') { look(); if (L.gameAt === null) L.gameAt = now(); L.firstDraw = now(); }
        return f.apply(this, a);
      };
    }
  }
  new MutationObserver(look).observe(document, { childList: true, subtree: true, attributes: true });
  document.addEventListener('DOMContentLoaded', look);
  const iv = setInterval(() => { look(); if (L.firstDraw !== null) clearInterval(iv); }, 4);
})();`;

const STAND_IN = `(() => {
  const add = () => {
    const d = document.createElement('div');
    d.id = 'probe-loading';
    d.style.cssText = 'position:fixed;inset:0;z-index:50;background:#0d1420;color:#e8dcc0;display:flex;align-items:center;justify-content:center;font:16px sans-serif';
    d.textContent = 'Loading the valley';
    document.body.appendChild(d);
    const iv = setInterval(() => { if (window.__game) { d.remove(); clearInterval(iv); } }, 4);
  };
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
})();`;

export async function run(ctx) {
  const url = await ctx.serve();
  const page = await openGame(url, {
    session: sessionName('loading'), view: VIEWS.p, media: false, query: 'fresh',
    pre: WATCH + (ctx.standIn ? '\n' + STAND_IN : ''),
  });
  try {
    for (let i = 0; i < 100 && !(await page.P.eval('window.__loadProbe.firstDraw !== null')); i++) await new Promise((r) => setTimeout(r, 100));
    const o = await page.P.eval('({ seen: __loadProbe.seen, gameAt: __loadProbe.gameAt, firstDraw: __loadProbe.firstDraw, samples: __loadProbe.samples })');
    ctx.log?.(JSON.stringify(o));
    return judge(o);
  } finally {
    await page.close();
  }
}
