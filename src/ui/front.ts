// Front of house: the title card over a live view of the camp, the card that
// falls when the rider does, and the last card when the main story is told.
// Plain DOM over the canvas; the game decides when each one shows.

import { SCREEN } from './screen/layout.ts';
import { TITLE_CSS, titleClass, titleHtml } from './screen/title.ts';

const CSS = `
.fr { position: absolute; inset: 0; pointer-events: none; color: #f6efe0; overflow: hidden; -webkit-font-smoothing: antialiased;
  --gold: #e9c876; --st: env(safe-area-inset-top, 0px); --sb: env(safe-area-inset-bottom, 0px);
  --f-ui: "Avenir Next", "Segoe UI", system-ui, -apple-system, sans-serif;
  --f-title: "Cochin", "Palatino", "Palatino Linotype", "Book Antiqua", Georgia, serif;
  font: 500 13px/1.3 var(--f-ui); }
.fr > div { position: absolute; inset: 0; opacity: 0; transition: opacity 0.9s ease; display: flex; flex-direction: column; align-items: center; text-align: center; }
.fr > div.on { opacity: 1; pointer-events: auto; }
.fr .rule { width: 210px; height: 9px; margin: 14px auto; background: linear-gradient(90deg, transparent, var(--gold), transparent) center / 100% 1px no-repeat; position: relative; flex: none; }
.fr .rule::after { content: ""; position: absolute; left: 50%; top: 1px; width: 7px; height: 7px; margin-left: -3.5px; transform: rotate(45deg); background: var(--gold); }
.fr button { font: 600 15px/1 var(--f-ui); letter-spacing: 0.22em; text-transform: uppercase; color: #1a1420; background: linear-gradient(180deg, #f6dc98, #dcb260);
  border: 0; border-radius: 999px; padding: 17px 38px; min-width: 230px; box-shadow: 0 6px 22px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.6); cursor: pointer; touch-action: manipulation; }
.fr button:active { transform: scale(0.97); filter: brightness(0.92); }
.fr button.quiet { background: rgba(17,15,24,0.5); color: #f6efe0; border: 1px solid rgba(255,240,206,0.4); box-shadow: none; font-size: 11px; padding: 12px 24px; min-width: 0; margin-top: 14px; backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }

.fr > div.fr-black { background: #07070b; transition: opacity 0.45s ease; pointer-events: none; }
.fr-title { justify-content: space-between; background:
  linear-gradient(180deg, rgba(14,10,26,0.5) 0%, rgba(14,10,26,0.2) 30%, rgba(14,10,26,0) 48%, rgba(10,8,16,0.15) 74%, rgba(10,8,16,0.72) 100%); }
.fr-title .top { margin-top: calc(var(--st) + 11vh); padding: 0 18px; }
.fr-title .kick { font: 700 10.5px/1 var(--f-ui); letter-spacing: 0.46em; text-transform: uppercase; color: var(--gold); text-shadow: 0 1px 3px rgba(0,0,0,0.7); }
.fr-title h1 { margin: 14px 0 0; font: 600 68px/0.95 var(--f-title); letter-spacing: 0.03em; color: #fff6dc; text-shadow: 0 3px 6px rgba(0,0,0,0.55), 0 0 34px rgba(20,10,30,0.55); }
.fr-title h2 { margin: 6px 0 0; font: 600 21px/1 var(--f-title); letter-spacing: 0.56em; text-indent: 0.56em; text-transform: uppercase; color: #f6efe0; text-shadow: 0 2px 4px rgba(0,0,0,0.7); }
.fr-title .tag { font: italic 500 15px/1.4 var(--f-title); text-shadow: 0 1px 2px rgba(0,0,0,0.95), 0 0 14px rgba(10,8,20,0.85), 0 0 4px rgba(10,8,20,0.7); max-width: 300px; margin: 0 auto; }
.fr-title .bot { margin-bottom: calc(var(--sb) + 7vh); display: flex; flex-direction: column; align-items: center; }
.fr-title .hint { margin-top: 18px; font: 600 9.5px/1.5 var(--f-ui); letter-spacing: 0.2em; text-transform: uppercase; opacity: 0.7; }
.fr-title button.go { animation: fr-breathe 2.6s ease-in-out infinite; }
@keyframes fr-breathe { 0%, 100% { box-shadow: 0 6px 22px rgba(0,0,0,0.45), 0 0 0 0 rgba(246,220,152,0.5), inset 0 1px 0 rgba(255,255,255,0.6); } 50% { box-shadow: 0 6px 22px rgba(0,0,0,0.45), 0 0 0 12px rgba(246,220,152,0), inset 0 1px 0 rgba(255,255,255,0.6); } }

.fr-dead { justify-content: center; background: radial-gradient(ellipse at 50% 46%, rgba(40,6,10,0.25) 0%, rgba(14,4,8,0.82) 78%); transition-duration: 1.3s !important; }
.fr-dead .kick { font: 700 10px/1 var(--f-ui); letter-spacing: 0.44em; text-transform: uppercase; color: #e9a08a; }
.fr-dead h1 { margin: 12px 0 0; font: 600 46px/1 var(--f-title); letter-spacing: 0.08em; color: #ffe6dc; text-shadow: 0 3px 8px rgba(0,0,0,0.8); }
.fr-dead p { margin: 0; font: italic 500 15px/1.45 var(--f-title); opacity: 0.9; max-width: 290px; }
.fr-dead .rule { background-image: linear-gradient(90deg, transparent, #e9a08a, transparent); }
.fr-dead .rule::after { background: #e9a08a; }

.fr-end { justify-content: center; background: linear-gradient(180deg, rgba(16,12,26,0.86), rgba(22,14,20,0.74) 50%, rgba(12,9,16,0.92)); padding: calc(var(--st) + 18px) 22px calc(var(--sb) + 18px); box-sizing: border-box;
  backdrop-filter: blur(5px); -webkit-backdrop-filter: blur(5px); }
.fr-end .kick { font: 700 10px/1 var(--f-ui); letter-spacing: 0.44em; text-transform: uppercase; color: var(--gold); }
.fr-end h1 { margin: 12px 0 0; font: 600 40px/1.05 var(--f-title); letter-spacing: 0.04em; color: #fff6dc; }
.fr-end p { margin: 0 auto; font: italic 500 15px/1.5 var(--f-title); opacity: 0.92; max-width: 320px; }
.fr-end .tally { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; width: 100%; max-width: 340px; margin: 20px auto 24px; }
.fr-end .tally div { padding: 11px 6px 10px; border-radius: 10px; background: rgba(255,240,206,0.07); border: 1px solid rgba(255,240,206,0.2); }
.fr-end .tally b { display: block; font: 600 25px/1 var(--f-title); color: #ffe9b0; }
.fr-end .tally span { display: block; margin-top: 5px; font: 700 8.5px/1.2 var(--f-ui); letter-spacing: 0.2em; text-transform: uppercase; opacity: 0.75; }
.fr-end .thanks { margin-top: 16px; font: 600 9.5px/1.5 var(--f-ui); letter-spacing: 0.24em; text-transform: uppercase; opacity: 0.6; }

@media (orientation: landscape) and (max-height: 520px) {
  .fr-title .top { margin-top: calc(var(--st) + 5vh); }
  .fr-title h1 { font-size: 50px; }
  .fr-title h2 { font-size: 16px; }
  .fr-title .tagwrap { display: none; }
  .fr-title .bot { margin-bottom: calc(var(--sb) + 5vh); }
  .fr-end h1 { font-size: 28px; }
  .fr-end .tally { grid-template-columns: repeat(4, minmax(0, 1fr)); max-width: 620px; margin: 12px auto 14px; }
  .fr-dead h1 { font-size: 38px; }
}
@media (min-width: 900px) and (min-height: 600px) {
  .fr-title h1 { font-size: 112px; }
  .fr-title h2 { font-size: 30px; }
  .fr-title .tag { font-size: 18px; max-width: 460px; }
  .fr-dead h1 { font-size: 72px; }
  .fr-end h1 { font-size: 60px; }
  .fr-end .tally { grid-template-columns: repeat(4, minmax(0, 1fr)); max-width: 720px; }
}
`;

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => (c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : '&quot;'));

export class Front {
  /** Which full card is up ('' = none). The game hides the HUD and holds input while one is. */
  open: '' | 'title' | 'end' = '';
  private readonly title: HTMLDivElement;
  private readonly dead: HTMLDivElement;
  private readonly end: HTMLDivElement;
  private readonly blackEl: HTMLDivElement;
  private deadOn = false;

  constructor(parent: HTMLElement) {
    const style = document.createElement('style');
    style.textContent = CSS + (SCREEN ? TITLE_CSS : '');
    document.head.appendChild(style);
    const root = document.createElement('div');
    root.className = 'fr';
    root.innerHTML = '<div class="fr-title"></div><div class="fr-dead"></div><div class="fr-end"></div><div class="fr-black"></div>';
    parent.appendChild(root);
    this.title = root.children[0] as HTMLDivElement;
    // a candidate design (order 2.12) makes the same card its own way
    this.title.className += titleClass(SCREEN);
    this.dead = root.children[1] as HTMLDivElement;
    this.end = root.children[2] as HTMLDivElement;
    this.blackEl = root.children[3] as HTMLDivElement;
    this.dead.innerHTML = '<div class="kick">The steppe takes</div><h1>You have fallen</h1><div class="rule"></div><p>The grass closes over the place. The wind does not stop for it.</p>';
  }

  /** The title card. `saved` offers to go on with the journey; `onNew` (if given) wipes it first. */
  showTitle(saved: { level: number; where: string } | null, onRide: () => void, onNew: () => void): void {
    this.open = 'title';
    const t = this.title;
    t.innerHTML = SCREEN ? titleHtml(saved) : `<div class="top"><div class="kick">A tale of the high steppe</div><h1>Nalati</h1><h2>Grasslands</h2><div class="tagwrap"><div class="rule"></div>
      <div class="tag">A herder, a horse and an eagle.<br/>A king who sleeps in gold under the hill.</div></div></div>
      <div class="bot"><button class="go" data-a="ride">${saved ? 'Ride on' : 'Ride out'}</button>
      ${saved ? `<button class="quiet" data-a="new">Begin a new journey</button><div class="hint">Level ${saved.level} · ${esc(saved.where)}</div>` : '<div class="hint">Best with sound on</div>'}</div>`;
    let asked = false;
    t.onclick = (ev) => {
      const b = (ev.target as HTMLElement).closest('button');
      if (!b) return;
      if (b.dataset.a === 'new') {
        // one more tap to throw a journey away
        if (!asked) {
          asked = true;
          b.textContent = 'Tap again to forget the old one';
          return;
        }
        onNew();
        return;
      }
      t.onclick = null;
      onRide();
    };
    void t.offsetWidth;
    t.classList.add('on');
  }

  /** Take the title card down (under the curtain). */
  closeTitle(): void {
    this.title.classList.remove('on');
    if (this.open === 'title') this.open = '';
  }

  /** A black curtain over everything, cards included. */
  black(on: boolean): void {
    this.blackEl.classList.toggle('on', on);
    this.blackEl.style.pointerEvents = 'none';
  }

  /** The card over a fallen rider. */
  death(on: boolean): void {
    if (on === this.deadOn) return;
    this.deadOn = on;
    this.dead.classList.toggle('on', on);
    this.dead.style.pointerEvents = 'none';
  }

  /** The last card: what the journey came to. */
  showEnd(name: string, tally: Array<[string, string]>, onClose: () => void): void {
    this.open = 'end';
    const e = this.end;
    e.innerHTML = `<div class="kick">The Sleeper is broken</div><h1>The steppe is quiet</h1><div class="rule"></div>
      <p>The sun stands over the snow range and the gold has gone back to dust. At Aq Bulaq they will sing of the herder and ${esc(name)} for as long as there is grass.</p>
      <div class="tally">${tally.map(([k, v]) => `<div><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join('')}</div>
      <button data-a="close">Keep riding</button><div class="thanks">Nalati Grasslands · thank you for riding</div>`;
    e.onclick = (ev) => {
      if (!(ev.target as HTMLElement).closest('button')) return;
      e.onclick = null;
      e.classList.remove('on');
      this.open = '';
      onClose();
    };
    void e.offsetWidth;
    e.classList.add('on');
  }
}
