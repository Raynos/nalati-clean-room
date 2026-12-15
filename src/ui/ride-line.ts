// A line said on the move (order 4.1a, the staging kit; play/staging.ts `aside`): who says it and what, low on the
// screen, over the ground in front of the horse, for as long as it takes to read, and never under the thumbs. On a
// touch screen it stands above the highest of the thumbs' places in the lower part of the screen (the strike's arc and
// its moves, the prompt, the menu and the eagle, and where the left thumb rests on the stick); on a desktop above the
// bar. Nothing here is pressed: it lets every touch through.

const CSS = `
.rl { position: fixed; left: 50%; bottom: 120px; transform: translate(-50%, 6px); width: min(92vw, 540px); pointer-events: none; z-index: 6;
  opacity: 0; transition: opacity 0.25s, transform 0.25s; text-align: center; color: #f6efe0; padding: 9px 14px 10px; border-radius: 12px;
  background: linear-gradient(rgba(14, 12, 20, 0.58), rgba(14, 12, 20, 0.7)); box-shadow: 0 2px 14px rgba(0, 0, 0, 0.25);
  font: 500 16px/1.38 "Avenir Next", "Segoe UI", system-ui, -apple-system, sans-serif; -webkit-font-smoothing: antialiased; }
.rl.on { opacity: 1; transform: translate(-50%, 0); }
.rl b { display: block; font: 600 13px/1 "Cochin", "Palatino", "Palatino Linotype", Georgia, serif; letter-spacing: 0.08em; color: #e9c876; margin-bottom: 4px; }
.rl span { text-shadow: 0 1px 2px rgba(0, 0, 0, 0.85); }
.rl.me span { color: #cfe2ff; font-style: italic; }
.rl.me b { display: none; }
`;

/** The thumbs' places, as the HUD draws them (src/ui/screen/quiet.ts): read, never changed. */
const THUMBS = '.qh[data-touch="1"] .qb, .qh[data-touch="1"] .q-prompt, .qh[data-touch="1"] .q-menu, .qh[data-touch="1"] .q-eagle, .qh[data-touch="1"] .q-stick.on';
// (and the prompt: on an open ride at a desk it stands 64 px up, under the horse's feet, where the line would lie on it)
const BAR = '.qh:not([data-touch="1"]) .q-bar, .qh:not([data-touch="1"]) .q-prompt';
/** px kept between the line and the highest thumb's place */
const GAP = 12;

export class RideLine {
  readonly el: HTMLDivElement;
  private shown = '';
  private placeT = 0;

  constructor(parent: HTMLElement = document.body) {
    if (!document.getElementById('rl-css')) {
      const st = document.createElement('style');
      st.id = 'rl-css';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    this.el = document.createElement('div');
    this.el.className = 'rl';
    this.el.innerHTML = '<b></b><span></span>';
    parent.appendChild(this.el);
  }

  /** Once a frame: the line said now (null: none), and whether a touch screen's thumbs are on the glass. */
  update(dt: number, line: { who: string; text: string; me: boolean } | null, touch: boolean): void {
    const key = line ? line.who + '|' + line.text : '';
    if (key !== this.shown) {
      this.shown = key;
      if (line) {
        (this.el.firstElementChild as HTMLElement).textContent = line.who;
        (this.el.lastElementChild as HTMLElement).textContent = line.text;
        this.el.classList.toggle('me', line.me);
        this.place(touch);
      }
      this.el.classList.toggle('on', !!line);
    }
    // the thumbs move (a stick put down, the prompt come): kept clear of them twice a second
    if (line && (this.placeT -= dt) <= 0) this.place(touch);
  }

  /** The line's bottom, px from the screen's bottom: over the highest thumb's place it would cross. */
  place(touch: boolean): number {
    this.placeT = 0.5;
    const W = window.innerWidth, H = window.innerHeight;
    const w = Math.min(W * 0.92, 540);
    const left = (W - w) / 2, right = left + w;
    let floor = H - 16;
    const rects: Array<{ left: number; right: number; top: number }> = [];
    document.querySelectorAll<HTMLElement>(touch ? THUMBS : BAR).forEach((e) => {
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) return;
      const r = e.getBoundingClientRect();
      if (r.width > 1 && r.height > 1) rects.push(r);
    });
    if (touch) {
      // where the left thumb rests on the stick, drawn or not: the lower part of its side of the screen
      const portrait = H > W;
      const lefty = document.querySelector('.qh[data-lefty="1"]') !== null;
      const sw = portrait ? W * 0.5 : W * 0.4;
      const top = portrait ? H * 0.76 : H * 0.5;
      rects.push(lefty ? { left: W - sw, right: W, top } : { left: 0, right: sw, top });
    }
    for (const r of rects) {
      if (r.right <= left || r.left >= right || r.top < H * 0.4) continue;
      floor = Math.min(floor, r.top - GAP);
    }
    const bottom = Math.round(H - floor);
    this.el.style.bottom = `${bottom}px`;
    return bottom;
  }
}
