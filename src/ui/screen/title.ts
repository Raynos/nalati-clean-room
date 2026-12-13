// The title in each candidate design (order 2.12). The card is still V1's
// (src/ui/front.ts): the same words, the same buttons, the same live view of
// the camp behind it. A design changes how the card is made and where it
// sits, so that the title, the loading screen and the HUD are one hand:
//
//   1 felt    a madder pennant hung from the top edge, stitched; the way in
//             is a patch of cream felt at the foot
//   2 brass   no plate: the name set low and to the left in wide capitals on
//             a hairline, the way in a line of type
//   3 tack    a leather belt across the frame with the name stamped in it,
//             the way in a horn toggle hung from it

import type { ScreenId } from './layout.ts';

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => (c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : '&quot;'));

/** The card's insides. `saved` offers to go on with the journey, as V1's card does. */
export function titleHtml(saved: { level: number; where: string } | null): string {
  return `<div class="tt-head"><div class="kick">A tale of the high steppe</div><h1>Nalati</h1><h2>Grasslands</h2>
      <div class="tag">A herder, a horse and an eagle.<br/>A king who sleeps in gold under the hill.</div></div>
    <div class="tt-foot"><button class="go" data-a="ride">${saved ? 'Ride on' : 'Ride out'}</button>
      ${saved ? `<button class="quiet" data-a="new">Begin a new journey</button><div class="hint">Level ${saved.level} · ${esc(saved.where)}</div>` : '<div class="hint">Best with sound on</div>'}</div>`;
}

export const titleClass = (screen: ScreenId): string => (screen ? ' tt tt-' + screen : '');

export const TITLE_CSS = `
.fr-title.tt { background: none; justify-content: flex-start; --sl: env(safe-area-inset-left, 0px); --sr: env(safe-area-inset-right, 0px); }
.fr-title.tt .tt-head, .fr-title.tt .tt-foot { position: absolute; display: flex; flex-direction: column; }
.fr-title.tt h1, .fr-title.tt h2 { text-shadow: none; }
.fr-title.tt .hint { margin-top: 14px; }
.fr-title.tt button { box-shadow: none; animation: none; backdrop-filter: none; -webkit-backdrop-filter: none; }

/* ---- 1, felt */
.fr-title.tt-1 { background: linear-gradient(180deg, rgba(20, 22, 50, 0.25) 0%, rgba(20, 22, 50, 0) 40%, rgba(20, 22, 50, 0) 66%, rgba(20, 22, 50, 0.6) 100%); }
.fr-title.tt-1 .tt-head { left: 50%; top: 0; width: 264px; margin-left: -132px; align-items: center; padding: calc(var(--st) + 30px) 20px 66px; background: #8a2f28; color: #f7ecd4;
  clip-path: polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - 34px), 0 100%); filter: none; }
.fr-title.tt-1 .tt-head::before { content: ""; position: absolute; inset: 0 7px 0 7px; border-left: 1.500px dashed rgba(247, 236, 212, 0.75); border-right: 1.500px dashed rgba(247, 236, 212, 0.75); }
.fr-title.tt-1 .tt-head::after { content: ""; position: absolute; left: 0; right: 0; top: 0; height: calc(var(--st) + 12px); background: #252a55; border-bottom: 3px solid #f1e3c4; }
.fr-title.tt-1 .kick { color: #f1e3c4; letter-spacing: 0.3em; font-size: 9px; text-shadow: none; margin-top: 6px; }
.fr-title.tt-1 h1 { font-size: 62px; color: #fff3d6; margin-top: 16px; }
.fr-title.tt-1 h2 { font-size: 15px; letter-spacing: 0.5em; text-indent: 0.5em; color: #f1e3c4; margin-top: 8px; }
.fr-title.tt-1 .tag { font-size: 13.500px; line-height: 1.45; margin-top: 18px; padding-top: 16px; border-top: 1.500px dashed rgba(247, 236, 212, 0.6); text-shadow: none; color: #f7ecd4; max-width: 210px; }
.fr-title.tt-1 .tt-foot { left: 0; right: 0; bottom: calc(var(--sb) + 7vh); align-items: center; }
.fr-title.tt-1 button.go { background: #f3e7cc; color: #252a55; border-radius: 6px; min-width: 236px; padding: 18px 34px; box-shadow: 0 0 0 2.500px #9c3329, 0 6px 16px rgba(0, 0, 0, 0.4); outline: 1.500px dashed rgba(156, 51, 41, 0.65); outline-offset: -6px; }
.fr-title.tt-1 button.quiet { background: #252a55; color: #f3e7cc; border: 0; border-radius: 5px; box-shadow: 0 0 0 1.500px #f3e7cc; margin-top: 16px; }
.fr-title.tt-1 .hint { color: #f7ecd4; opacity: 0.85; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.8); }

/* ---- 2, brass */
.fr-title.tt-2 { --f-ui: "Optima", "Avenir Next", "Gill Sans", "Segoe UI", system-ui, sans-serif; --f-title: "Optima", "Avenir Next", "Gill Sans", "Segoe UI", system-ui, sans-serif;
  background: linear-gradient(180deg, rgba(12, 14, 30, 0.12) 0%, rgba(12, 14, 30, 0) 30%, rgba(12, 14, 30, 0.1) 52%, rgba(12, 14, 30, 0.78) 100%); text-align: left; }
.fr-title.tt-2 .tt-head { left: calc(var(--sl) + 30px); right: 30px; top: calc(var(--st) + 9vh); align-items: flex-start; text-align: left; }
.fr-title.tt-2 .tt-head::before { content: ""; position: absolute; z-index: -1; inset: -46px -30px -34px -30px; background: radial-gradient(ellipse at 34% 50%, rgba(10, 14, 30, 0.6), rgba(10, 14, 30, 0) 72%); pointer-events: none; }
.fr-title.tt-2 .kick { order: 3; color: #e6c780; letter-spacing: 0.34em; font-size: 9.500px; margin-top: 12px; }
.fr-title.tt-2 h1 { font: 500 54px/1 var(--f-title); letter-spacing: 0.3em; text-transform: uppercase; color: #f8f1df; margin: 0; text-shadow: 0 2px 10px rgba(0, 0, 0, 0.45); }
.fr-title.tt-2 h2 { order: 2; font: 600 12px/1 var(--f-ui); letter-spacing: 0.56em; text-indent: 0; color: #f8f1df; margin-top: 16px; padding-top: 16px; border-top: 1px solid #e6c780; width: 100%; position: relative; }
.fr-title.tt-2 h2::before { content: ""; position: absolute; left: 0; top: -4.500px; width: 8px; height: 8px; transform: rotate(45deg); background: #e6c780; }
.fr-title.tt-2 .tag { order: 4; font: italic 400 14px/1.5 var(--f-title); margin: 18px 0 0; max-width: 290px; color: #f8f1df; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9); }
.fr-title.tt-2 .tt-foot { left: calc(var(--sl) + 30px); right: 30px; bottom: calc(var(--sb) + 7vh); align-items: flex-start; }
.fr-title.tt-2 button { background: none; border: 0; border-radius: 0; text-align: left; min-width: 0; }
.fr-title.tt-2 button.go { color: #f8f1df; font: 600 16px/1 var(--f-ui); letter-spacing: 0.34em; padding: 16px 26px 16px 0; border-bottom: 1px solid #e6c780; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9); }
.fr-title.tt-2 button.go::before { content: ""; display: inline-block; width: 9px; height: 9px; transform: rotate(45deg); background: #e6c780; margin: 0 16px 2px 3px; }
.fr-title.tt-2 button.quiet { color: #f8f1df; opacity: 0.8; font-size: 10.500px; letter-spacing: 0.28em; padding: 14px 20px 10px 0; margin-top: 4px; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9); }
.fr-title.tt-2 .hint { color: #e6c780; opacity: 0.9; letter-spacing: 0.24em; }

/* ---- 3, tack */
.fr-title.tt-3 { --f-title: "Baskerville", "Palatino", "Palatino Linotype", Georgia, serif; }
.fr-title.tt-3 .tt-head { left: 0; right: 0; top: calc(var(--st) + 10vh); align-items: center; padding: 24px 20px 26px; background: linear-gradient(180deg, #5a3824, #432818); color: #f1e5c8; box-shadow: 0 0 0 2px #2e1b11, 0 10px 26px rgba(0, 0, 0, 0.45); }
.fr-title.tt-3 .tt-head::before { content: ""; position: absolute; left: 0; right: 0; top: 7px; bottom: 7px; border-top: 1.500px dashed rgba(220, 203, 164, 0.6); border-bottom: 1.500px dashed rgba(220, 203, 164, 0.6); }
.fr-title.tt-3 .kick { color: #cba660; letter-spacing: 0.34em; font-size: 9px; text-shadow: none; }
.fr-title.tt-3 h1 { font: 700 50px/1 var(--f-title); letter-spacing: 0.22em; text-indent: 0.22em; text-transform: uppercase; color: #f1e5c8; margin-top: 12px; text-shadow: 0 2px 0 #2e1b11; }
.fr-title.tt-3 h2 { font: 600 12px/1 var(--f-ui); letter-spacing: 0.56em; text-indent: 0.56em; color: #cba660; margin-top: 10px; }
.fr-title.tt-3 .tag { display: none; }
.fr-title.tt-3 .tt-foot { left: 0; right: 0; bottom: calc(var(--sb) + 7vh); align-items: center; }
.fr-title.tt-3 button.go { background: radial-gradient(ellipse at 40% 30%, #fbf3dc, #d9c79d); color: #2e1b11; border-radius: 999px; min-width: 220px; padding: 18px 34px; box-shadow: 0 0 0 1.500px #2e1b11, 0 0 0 5px #cba660, 0 0 0 6.500px #2e1b11, 0 8px 18px rgba(0, 0, 0, 0.45), inset 0 -5px 8px rgba(120, 90, 50, 0.3); }
.fr-title.tt-3 button.quiet { background: linear-gradient(180deg, #5a3824, #432818); color: #f1e5c8; border: 0; border-radius: 4px; box-shadow: 0 0 0 1.500px #2e1b11; margin-top: 20px; }
.fr-title.tt-3 .hint { color: #f1e5c8; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9); margin-top: 20px; }

@media (orientation: landscape) and (max-height: 520px) {
  .fr-title.tt-1 .tt-head { left: calc(var(--sl) + 7vw); margin-left: 0; width: 236px; padding: 22px 18px 54px; }
  .fr-title.tt-1 .kick { margin-top: 0; }
  .fr-title.tt-1 h1 { font-size: 50px; margin-top: 12px; }
  .fr-title.tt-1 .tag { font-size: 12.500px; margin-top: 12px; padding-top: 12px; }
  .fr-title.tt-1 .tt-foot { left: auto; right: calc(var(--sr) + 7vw); bottom: calc(var(--sb) + 9vh); }
  .fr-title.tt-2 .tt-head { top: auto; bottom: calc(var(--sb) + 9vh); right: 50%; }
  .fr-title.tt-2 h1 { font-size: 44px; }
  .fr-title.tt-2 .tag { display: none; }
  .fr-title.tt-2 .tt-foot { left: auto; right: calc(var(--sr) + 34px); bottom: calc(var(--sb) + 9vh); align-items: flex-end; }
  .fr-title.tt-3 .tt-head { top: auto; bottom: 0; flex-direction: row; align-items: baseline; justify-content: flex-start; gap: 18px; padding: 26px calc(var(--sr) + 290px) calc(var(--sb) + 26px) calc(var(--sl) + 30px); }
  .fr-title.tt-3 h1 { font-size: 40px; margin: 0; order: -1; }
  .fr-title.tt-3 h2 { margin: 0; }
  .fr-title.tt-3 .kick { display: none; }
  .fr-title.tt-3 .tt-foot { top: auto; bottom: calc(var(--sb) + 20px); left: auto; right: calc(var(--sr) + 28px); flex-direction: row; align-items: center; gap: 12px; }
  .fr-title.tt-3 .tt-foot::before { display: none; }
  .fr-title.tt-3 button.go { min-width: 0; padding: 15px 30px; }
  .fr-title.tt-3 button.quiet { margin: 0; order: -1; }
  .fr-title.tt-3 .hint { position: absolute; right: 0; bottom: 74px; margin: 0; white-space: nowrap; }
}
@media (min-width: 900px) and (min-height: 600px) {
  .fr-title.tt-1 .tt-head { left: 9vw; margin-left: 0; width: 360px; padding: 46px 30px 96px; clip-path: polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - 48px), 0 100%); }
  .fr-title.tt-1 .kick { font-size: 11px; }
  .fr-title.tt-1 h1 { font-size: 92px; margin-top: 22px; }
  .fr-title.tt-1 h2 { font-size: 21px; margin-top: 12px; }
  .fr-title.tt-1 .tag { font-size: 17px; max-width: 290px; margin-top: 26px; padding-top: 22px; }
  .fr-title.tt-1 .tt-foot { left: auto; right: 9vw; bottom: 11vh; }
  .fr-title.tt-1 button.go { min-width: 300px; padding: 22px 40px; font-size: 17px; }
  .fr-title.tt-2 .tt-head { left: 8vw; right: 46vw; top: auto; bottom: 11vh; }
  .fr-title.tt-2 h1 { font-size: 96px; }
  .fr-title.tt-2 h2 { font-size: 15px; margin-top: 24px; padding-top: 24px; }
  .fr-title.tt-2 .kick { font-size: 11px; margin-top: 16px; }
  .fr-title.tt-2 .tag { font-size: 18px; max-width: 420px; }
  .fr-title.tt-2 .tt-foot { left: auto; right: 8vw; bottom: 11vh; align-items: flex-end; }
  .fr-title.tt-2 button.go { font-size: 19px; }
  .fr-title.tt-3 .tt-head { top: auto; bottom: 9vh; flex-direction: row; align-items: baseline; justify-content: flex-start; gap: 30px; padding: 40px 420px 40px 8vw; }
  .fr-title.tt-3 h1 { font-size: 76px; margin: 0; order: -1; }
  .fr-title.tt-3 h2 { font-size: 15px; margin: 0; }
  .fr-title.tt-3 .kick { font-size: 11px; }
  .fr-title.tt-3 .tt-foot { top: auto; bottom: calc(9vh + 34px); left: auto; right: 8vw; flex-direction: row; align-items: center; gap: 16px; }
  .fr-title.tt-3 .tt-foot::before { display: none; }
  .fr-title.tt-3 button.go { min-width: 0; padding: 20px 40px; font-size: 17px; }
  .fr-title.tt-3 button.quiet { margin: 0; order: -1; }
  .fr-title.tt-3 .hint { position: absolute; right: 0; bottom: -30px; margin: 0; white-space: nowrap; }
}
`;
