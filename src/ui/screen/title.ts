// The title (order 2.12), in brass: no plate, the name set low and to the
// left in wide capitals on a hairline, the way in a line of type. The words
// and the buttons are V1's card's (src/ui/front.ts), over the same live view
// of the camp behind it.

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => (c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : '&quot;'));

/** The card's insides. `saved` offers to go on with the journey, as V1's card does. */
export function titleHtml(saved: { level: number; where: string } | null): string {
  return `<div class="tt-head"><div class="kick">A tale of the high steppe</div><h1>Nalati</h1><h2>Grasslands</h2>
      <div class="tag">A herder, a horse and an eagle.<br/>A king who sleeps in gold under the hill.</div></div>
    <div class="tt-foot"><button class="go" data-a="ride">${saved ? 'Ride on' : 'Ride out'}</button>
      ${saved ? `<button class="quiet" data-a="new">Begin a new journey</button><div class="hint">Level ${saved.level} · ${esc(saved.where)}</div>` : '<div class="hint">Best with sound on</div>'}
      <button class="quiet" data-a="credits">Credits</button></div>`;
}

export const TITLE_CSS = `
.fr-title.tt { background: none; justify-content: flex-start; --sl: env(safe-area-inset-left, 0px); --sr: env(safe-area-inset-right, 0px); }
.fr-title.tt .tt-head, .fr-title.tt .tt-foot { position: absolute; display: flex; flex-direction: column; }
.fr-title.tt h1, .fr-title.tt h2 { text-shadow: none; }
.fr-title.tt .hint { margin-top: 14px; }
.fr-title.tt button { box-shadow: none; animation: none; backdrop-filter: none; -webkit-backdrop-filter: none; }

/* ---- brass */
.fr-title.tt { --f-ui: "Optima", "Avenir Next", "Gill Sans", "Segoe UI", system-ui, sans-serif; --f-title: "Optima", "Avenir Next", "Gill Sans", "Segoe UI", system-ui, sans-serif;
  background: linear-gradient(180deg, rgba(12, 14, 30, 0.5) 0%, rgba(12, 14, 30, 0.3) 28%, rgba(12, 14, 30, 0) 44%, rgba(12, 14, 30, 0) 70%, rgba(12, 14, 30, 0.62) 100%); text-align: left; }
.fr-title.tt .tt-head { left: calc(var(--sl) + 30px); right: 30px; top: calc(var(--st) + 9vh); align-items: flex-start; text-align: left; }
.fr-title.tt .tt-head::before { content: ""; position: absolute; z-index: -1; inset: -46px -30px -34px -30px; background: radial-gradient(ellipse at 34% 50%, rgba(10, 14, 30, 0.6), rgba(10, 14, 30, 0) 72%); pointer-events: none; }
.fr-title.tt .kick { order: 3; color: #e6c780; letter-spacing: 0.34em; font-size: 9.500px; margin-top: 12px; }
.fr-title.tt h1 { font: 500 54px/1 var(--f-title); letter-spacing: 0.3em; text-transform: uppercase; color: #f8f1df; margin: 0; text-shadow: 0 2px 10px rgba(0, 0, 0, 0.45); }
.fr-title.tt h2 { order: 2; font: 600 12px/1 var(--f-ui); letter-spacing: 0.56em; text-indent: 0; color: #f8f1df; margin-top: 16px; padding-top: 16px; border-top: 1px solid #e6c780; width: 100%; position: relative; }
.fr-title.tt h2::before { content: ""; position: absolute; left: 0; top: -4.500px; width: 8px; height: 8px; transform: rotate(45deg); background: #e6c780; }
.fr-title.tt .tag { order: 4; font: italic 400 14px/1.5 var(--f-title); margin: 18px 0 0; max-width: 290px; color: #f8f1df; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9); }
.fr-title.tt .tt-foot { left: calc(var(--sl) + 30px); right: 30px; bottom: calc(var(--sb) + 7vh); align-items: flex-start; }
.fr-title.tt button { background: none; border: 0; border-radius: 0; text-align: left; min-width: 0; }
.fr-title.tt button.go { color: #f8f1df; font: 600 16px/1 var(--f-ui); letter-spacing: 0.34em; padding: 16px 26px 16px 0; border-bottom: 1px solid #e6c780; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9); }
.fr-title.tt button.go::before { content: ""; display: inline-block; width: 9px; height: 9px; transform: rotate(45deg); background: #e6c780; margin: 0 16px 2px 3px; }
.fr-title.tt button.quiet { color: #f8f1df; opacity: 0.8; font-size: 10.500px; letter-spacing: 0.28em; padding: 14px 20px 10px 0; margin-top: 4px; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9); }
.fr-title.tt .hint { color: #e6c780; opacity: 0.9; letter-spacing: 0.24em; }

@media (orientation: landscape) and (max-height: 520px) {
  /* the rider stands in the middle of the live view: the name's rule stops short of him */
  .fr-title.tt .tt-head { top: auto; bottom: calc(var(--sb) + 9vh); right: calc(50% + 48px); }
  .fr-title.tt h1 { font-size: 44px; }
  .fr-title.tt .tag { display: none; }
  .fr-title.tt .tt-foot { left: auto; right: calc(var(--sr) + 34px); bottom: calc(var(--sb) + 9vh); align-items: flex-end; }
}
@media (min-width: 900px) and (min-height: 600px) {
  /* a wide screen: the words are one column down its left, the name over the way in, and the right of the picture is
     the rider's and his horse's (src/play/title-shot.ts stands them there); the shade is the column's, not the foot's */
  .fr-title.tt { background: linear-gradient(90deg, rgba(8, 10, 22, 0.66) 0%, rgba(8, 10, 22, 0.44) 26%, rgba(8, 10, 22, 0) 54%), linear-gradient(180deg, rgba(8, 10, 22, 0.16) 0%, rgba(8, 10, 22, 0) 24%, rgba(8, 10, 22, 0) 80%, rgba(8, 10, 22, 0.3) 100%); }
  .fr-title.tt .tt-head { left: 7vw; right: calc(52% + 40px); top: auto; bottom: calc(9vh + 206px); }
  .fr-title.tt .tt-head::before { display: none; }
  .fr-title.tt h1 { font-size: 96px; }
  .fr-title.tt h2 { font-size: 15px; margin-top: 24px; padding-top: 24px; }
  .fr-title.tt .kick { font-size: 11px; margin-top: 16px; }
  .fr-title.tt .tag { font-size: 18px; max-width: 420px; }
  .fr-title.tt .tt-foot { left: 7vw; right: auto; bottom: 9vh; align-items: flex-start; }
  .fr-title.tt button.go { font-size: 19px; }
}
`;
