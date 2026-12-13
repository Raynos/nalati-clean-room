// The loading screen (order 2.12; appendix A, item 12): a painted still and a
// line of the song, up from the page's first paint until the game has drawn
// its first frame. index.html carries the bare screen (the page's colour and
// the name), so something is on the page before any script has run; this
// module, which main.ts loads ahead of the game, dresses it in brass and
// moves its progress as the world reports it.
//
// The words are V1's own: Saule's line by the fire (src/game/data/npcs.ts).
// No new line is written here; the song's own words come with the song.
//
// Levers for the shooter (tools/screen): ?loadhold keeps the screen up until
// window.__loading.release() is called, and window.__loading.set(f) puts the
// progress where a still wants it.

import { paintedStill } from './still.ts';

const SONG = 'Every mound out there is a song somebody stopped singing.';
const SINGER = 'Saule, akyn of the dombra';

const CSS = `
#loading { position: fixed; inset: 0; z-index: 40; overflow: hidden; background: #131935; color: #efe6d0; opacity: 1; transition: opacity 0.55s ease;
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

/* ---- brass: indigo paper, the still a framed picture, the line under it as its caption */
#loading.ld { background: #131935; color: #efe6d0; }
/* upright, the picture and its caption are one group, set in the middle of what the insets leave (the caption is about 176 px with its gap) */
#loading.ld { --ld-h: min(97.500vw, 57.500vh); --ld-top: calc(var(--st) + max(24px, (100% - var(--st) - var(--sb) - var(--ld-h) - 176px) / 2)); }
#loading.ld .ld-still { inset: auto; left: 50%; top: var(--ld-top); width: min(78vw, 46vh); aspect-ratio: 4 / 5; transform: translateX(-50%); outline: 1px solid #d9b96e; outline-offset: 7px; }
#loading.ld .ld-card { left: 0; right: 0; top: calc(var(--ld-top) + var(--ld-h) + 34px); align-items: center; text-align: center; gap: 12px; padding: 0 34px; }
#loading.ld .ld-name { order: 3; font: 600 12px/1 var(--f-ui); letter-spacing: 0.56em; text-indent: 0.56em; text-transform: uppercase; color: #d9b96e; margin-top: 14px; }
#loading.ld .ld-song { max-width: 300px; font-size: 18px; }
#loading.ld .ld-by { color: #d9b96e; opacity: 1; }
#loading.ld .ld-bar { order: 2; width: 190px; height: 1px; margin-top: 16px; background: rgba(217, 185, 110, 0.35); }
#loading.ld .ld-bar i { background: #d9b96e; }
#loading.ld .ld-bar::after { content: ""; position: absolute; top: -3.500px; left: calc(var(--p, 0) * 100% - 4px); width: 8px; height: 8px; transform: rotate(45deg); background: #e9cd88; transition: left 0.25s ease-out; }

@media (orientation: landscape) {
  #loading.ld .ld-still { left: calc(var(--sl) + 9vw); top: 50%; width: auto; height: min(76vh, 44vw); aspect-ratio: 5 / 4; transform: translateY(-50%); }
  #loading.ld .ld-card { left: calc(var(--sl) + 9vw + min(95vh, 55vw) + 5vw); right: calc(var(--sr) + 5vw); top: 0; bottom: 0; justify-content: center; align-items: flex-start; text-align: left; padding: 0; }
  #loading.ld .ld-name { text-indent: 0; }
}
@media (min-width: 900px) and (min-height: 600px) {
  #loading .ld-song { font-size: 22px; }
  #loading.ld .ld-song { font-size: 24px; max-width: 420px; }
  #loading.ld .ld-name { font-size: 14px; }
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
    el.removeAttribute('style');
    el.className = 'ld';
    el.innerHTML = `<div class="ld-still">${paintedStill('morning')}</div>`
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
