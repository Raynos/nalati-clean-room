// The loading screen (order 2.12; appendix A, item 12): a painted still and a
// line of the song, up from the page's first paint until the game has drawn
// its first frame. index.html carries the bare screen (the page's colour and
// the name), so something is on the page before any script has run; this
// module, which main.ts loads ahead of the game, dresses it for the design
// that is up and moves its progress as the world reports it.
//
// The words are V1's own: Saule's line by the fire (src/game/data/npcs.ts).
// No new line is written here; the song's own words come with the song.
//
// Levers for the shooter (tools/screen): ?loadhold keeps the screen up until
// window.__loading.release() is called, and window.__loading.set(f) puts the
// progress where a still wants it.

import { SCREEN, type ScreenId } from './layout.ts';
import { paintedStill, type StillHour } from './still.ts';

const SONG = 'Every mound out there is a song somebody stopped singing.';
const SINGER = 'Saule, akyn of the dombra';
const HOUR: Record<ScreenId, StillHour | null> = { 0: null, 1: 'dusk', 2: 'morning', 3: 'noon' };

const CSS = `
#loading { position: fixed; inset: 0; z-index: 40; overflow: hidden; background: #0d1420; color: #f6efe0; opacity: 1; transition: opacity 0.55s ease;
  --st: env(safe-area-inset-top, 0px); --sb: env(safe-area-inset-bottom, 0px); --sl: env(safe-area-inset-left, 0px); --sr: env(safe-area-inset-right, 0px);
  --f-ui: "Avenir Next", "Segoe UI", system-ui, -apple-system, sans-serif;
  --f-title: "Cochin", "Palatino", "Palatino Linotype", "Book Antiqua", Georgia, serif;
  font: 500 13px/1.35 var(--f-ui); -webkit-font-smoothing: antialiased; }
#loading.out { opacity: 0; pointer-events: none; }
#loading * { box-sizing: border-box; }
#loading .ld-still { position: absolute; inset: 0; }
#loading .ld-still svg { display: block; width: 100%; height: 100%; }
#loading .ld-card { position: absolute; display: flex; flex-direction: column; }
#loading .ld-name { font: 600 34px/1 var(--f-title); letter-spacing: 0.04em; }
#loading .ld-song { font: italic 500 17px/1.4 var(--f-title); margin: 0; }
#loading .ld-by { font: 600 9.500px/1 var(--f-ui); letter-spacing: 0.24em; text-transform: uppercase; opacity: 0.8; }
#loading .ld-bar { position: relative; height: 3px; }
#loading .ld-bar i { position: absolute; left: 0; top: 0; bottom: 0; width: 100%; transform-origin: 0 50%; transform: scaleX(var(--p, 0)); transition: transform 0.25s ease-out; }

/* ---- no design chosen: the bare screen, the page's own colour */
#loading.ld-0 .ld-card { inset: 0; align-items: center; justify-content: center; gap: 18px; text-align: center; padding: 0 30px; }
#loading.ld-0 .ld-name { font-size: 46px; color: #fff6dc; }
#loading.ld-0 .ld-song { max-width: 300px; opacity: 0.9; }
#loading.ld-0 .ld-bar { width: 200px; background: rgba(255, 240, 206, 0.2); }
#loading.ld-0 .ld-bar i { background: #e9c876; }

/* ---- 1, felt: the still to the edges, a band of madder felt along the foot, its progress a row of stitches */
#loading.ld-1 .ld-card { left: 0; right: 0; bottom: 0; padding: 26px 26px calc(var(--sb) + 28px); gap: 12px; background: #8a2f28; color: #f7ecd4; border-top: 3px solid #f1e3c4;
  box-shadow: 0 -10px 0 #8a2f28, 0 -13px 0 #2b2f55, 0 -16px 0 #f1e3c4; }
#loading.ld-1 .ld-card::before { content: ""; position: absolute; left: 12px; right: 12px; top: 9px; border-top: 1.500px dashed rgba(247, 236, 212, 0.75); }
#loading.ld-1 .ld-name { font-size: 40px; color: #fff3d6; }
#loading.ld-1 .ld-song { max-width: 520px; }
#loading.ld-1 .ld-bar { height: 4px; margin-top: 8px; max-width: 520px; background: repeating-linear-gradient(90deg, rgba(247, 236, 212, 0.3) 0 9px, transparent 9px 15px); }
#loading.ld-1 .ld-bar i { background: repeating-linear-gradient(90deg, #f7ecd4 0 9px, transparent 9px 15px); transform: none; width: calc(var(--p, 0) * 100%); transition: width 0.25s ease-out; }

/* ---- 2, brass: indigo paper, the still a framed picture, the line under it as its caption */
#loading.ld-2 { background: #131935; color: #efe6d0; }
#loading.ld-2 .ld-still { inset: auto; left: 50%; top: calc(var(--st) + 9vh); width: min(78vw, 46vh); aspect-ratio: 4 / 5; transform: translateX(-50%); outline: 1px solid #d9b96e; outline-offset: 7px; }
#loading.ld-2 .ld-card { left: 0; right: 0; top: calc(var(--st) + 9vh + min(97.500vw, 57.500vh) + 34px); align-items: center; text-align: center; gap: 12px; padding: 0 34px; }
#loading.ld-2 .ld-name { order: 3; font: 600 12px/1 var(--f-ui); letter-spacing: 0.56em; text-indent: 0.56em; text-transform: uppercase; color: #d9b96e; margin-top: 14px; }
#loading.ld-2 .ld-song { max-width: 300px; font-size: 18px; }
#loading.ld-2 .ld-by { color: #d9b96e; opacity: 1; }
#loading.ld-2 .ld-bar { order: 2; width: 190px; height: 1px; margin-top: 16px; background: rgba(217, 185, 110, 0.35); }
#loading.ld-2 .ld-bar i { background: #d9b96e; }
#loading.ld-2 .ld-bar::after { content: ""; position: absolute; top: -3.500px; left: calc(var(--p, 0) * 100% - 4px); width: 8px; height: 8px; transform: rotate(45deg); background: #e9cd88; transition: left 0.25s ease-out; }

/* ---- 3, tack: the still above, a leather panel below, its progress ten horn studs */
#loading.ld-3 { background: #2c1b12; color: #efe2c6; }
#loading.ld-3 .ld-still { inset: 0 0 38% 0; }
#loading.ld-3 .ld-card { left: 0; right: 0; bottom: 0; height: 38%; justify-content: center; gap: 13px; padding: 20px 30px calc(var(--sb) + 20px);
  background: linear-gradient(180deg, #4a2e1d, #3d2618); border-top: 2px solid #1c100a; }
#loading.ld-3 .ld-card::before { content: ""; position: absolute; left: 0; right: 0; top: 7px; border-top: 1.500px dashed rgba(239, 226, 198, 0.55); }
#loading.ld-3 .ld-name { font: 700 30px/1 var(--f-title); letter-spacing: 0.2em; text-transform: uppercase; color: #e9d9b4; text-shadow: 0 1px 0 #1c100a; }
#loading.ld-3 .ld-song { max-width: 480px; }
#loading.ld-3 .ld-by { color: #c9a45c; opacity: 1; }
#loading.ld-3 .ld-bar { height: 12px; width: 226px; margin-top: 6px; background: radial-gradient(circle at 6px 6px, #20130c 0 4.500px, transparent 5px) 0 0 / 23.800px 12px repeat-x; }
#loading.ld-3 .ld-bar i { background: radial-gradient(circle at 6px 6px, #f2e6c8 0 4.500px, #b9a377 4.500px 5.500px, transparent 6px) 0 0 / 23.800px 12px repeat-x; transform: none; width: calc(round(down, var(--p, 0) * 10, 1) * 23.800px); transition: none; }

@media (orientation: landscape) {
  #loading.ld-1 .ld-card { left: auto; right: 0; top: 0; bottom: 0; width: 40%; justify-content: flex-end; padding: 22px calc(var(--sr) + 26px) calc(var(--sb) + 26px) 30px; border-top: 0; border-left: 3px solid #f1e3c4;
    box-shadow: -10px 0 0 #8a2f28, -13px 0 0 #2b2f55, -16px 0 0 #f1e3c4; }
  #loading.ld-1 .ld-card::before { left: 9px; right: auto; top: 12px; bottom: 12px; border-top: 0; border-left: 1.500px dashed rgba(247, 236, 212, 0.75); }
  #loading.ld-1 .ld-still { right: 40%; }
  #loading.ld-2 .ld-still { left: calc(var(--sl) + 9vw); top: 50%; width: auto; height: min(76vh, 44vw); aspect-ratio: 5 / 4; transform: translateY(-50%); }
  #loading.ld-2 .ld-card { left: calc(var(--sl) + 9vw + min(95vh, 55vw) + 5vw); right: calc(var(--sr) + 5vw); top: 0; bottom: 0; justify-content: center; align-items: flex-start; text-align: left; padding: 0; }
  #loading.ld-2 .ld-name { text-indent: 0; }
  #loading.ld-3 .ld-still { inset: 0 42% 0 0; }
  #loading.ld-3 .ld-card { left: auto; top: 0; width: 42%; height: auto; border-top: 0; border-left: 2px solid #1c100a; padding: 20px calc(var(--sr) + 28px) calc(var(--sb) + 20px) 34px; }
  #loading.ld-3 .ld-card::before { left: 7px; right: auto; top: 0; bottom: 0; border-top: 0; border-left: 1.500px dashed rgba(239, 226, 198, 0.55); }
}
@media (min-width: 900px) and (min-height: 600px) {
  #loading .ld-song { font-size: 22px; }
  #loading.ld-1 .ld-name { font-size: 64px; }
  #loading.ld-1 .ld-card { padding: 44px 48px 48px 52px; gap: 18px; }
  #loading.ld-2 .ld-song { font-size: 24px; max-width: 420px; }
  #loading.ld-2 .ld-name { font-size: 14px; }
  #loading.ld-3 .ld-name { font-size: 46px; }
  #loading.ld-3 .ld-card { padding: 40px 48px 40px 56px; gap: 20px; }
}
`;

class Loading {
  /** the screen stays up until release() (the shooter's lever) */
  held = false;
  private el: HTMLElement | null = null;
  private bar: HTMLElement | null = null;
  private at = 0;
  private ended = false;

  /** Dress the bare screen index.html carries (or put one up, where a page has none). */
  start(): void {
    let el = document.getElementById('loading');
    if (!el) {
      el = document.createElement('div');
      el.id = 'loading';
      document.body.appendChild(el);
    }
    try {
      this.held = new URLSearchParams(location.search).has('loadhold');
    } catch {
      this.held = false;
    }
    if (!document.getElementById('ld-css')) {
      const st = document.createElement('style');
      st.id = 'ld-css';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    const hour = HOUR[SCREEN];
    el.removeAttribute('style');
    el.className = 'ld ld-' + SCREEN;
    el.innerHTML = (hour ? `<div class="ld-still">${paintedStill(hour)}</div>` : '')
      + `<div class="ld-card"><div class="ld-name">Nalati</div><p class="ld-song">&ldquo;${SONG}&rdquo;</p><div class="ld-by">${SINGER}</div>`
      + `<div class="ld-bar" role="progressbar" aria-label="Loading" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div></div>`;
    this.el = el;
    this.bar = el.querySelector('.ld-bar');
    (window as unknown as { __loading: Loading }).__loading = this;
    this.set(0.06);
  }

  /** How far the load has come, 0..1. It never goes back. */
  set(f: number, force = false): void {
    if (!this.bar) return;
    this.at = force ? f : Math.max(this.at, Math.min(1, f));
    this.bar.style.setProperty('--p', this.at.toFixed(3));
    this.bar.setAttribute('aria-valuenow', String(Math.round(this.at * 100)));
  }

  /** The game has drawn: the screen lifts (unless it is held for a shot). */
  done(): void {
    this.set(1);
    this.ended = true;
    if (!this.held) this.lift();
  }

  /** The shooter lets a held screen go. */
  release(): void {
    this.held = false;
    if (this.ended) this.lift();
  }

  /** Take it down at once (an error page, the debug views). */
  drop(): void {
    this.el?.remove();
    this.el = this.bar = null;
  }

  private lift(): void {
    const el = this.el;
    if (!el) return;
    this.el = this.bar = null;
    el.classList.add('out');
    window.setTimeout(() => el.remove(), 700);
  }
}

export const loading = new Loading();
