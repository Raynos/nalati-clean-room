// The quiet HUD's look (order 2.12). One structure (QUIET_BASE) and three
// skins hung off [data-screen] on the root: 1 felt, 2 brass, 3 tack. A skin
// owns its colours, type and materials as its own tokens; none reads the
// painted hand (docs/look/hand), so the hand can be chosen again without
// touching a screen.
//
// Where a thing sits is in two places: what is under the right thumb is laid
// out in pixels by quiet.ts (its tables, as V1's PAD was), and everything else
// is placed here, per skin and per [data-layout] (portrait, landscape, desktop).

export const QUIET_BASE = `
.qh { position: absolute; inset: 0; pointer-events: none; overflow: hidden; color: #f6efe0;
  --st: env(safe-area-inset-top, 0px); --sb: env(safe-area-inset-bottom, 0px); --sl: env(safe-area-inset-left, 0px); --sr: env(safe-area-inset-right, 0px);
  --f-ui: "Avenir Next", "Segoe UI", system-ui, -apple-system, sans-serif;
  --f-num: "Avenir Next Condensed", "Arial Narrow", "Roboto Condensed", system-ui, sans-serif;
  --f-title: "Cochin", "Palatino", "Palatino Linotype", "Book Antiqua", Georgia, serif;
  --hp: #c8463c; --wind: #8fd8e8; --breath: #e8c660;
  font: 500 13px/1.25 var(--f-ui); -webkit-font-smoothing: antialiased; }
.qh * { box-sizing: border-box; }
.qh .ic { width: 1em; height: 1em; display: block; fill: none; stroke: currentColor; stroke-width: 1.700; stroke-linecap: round; stroke-linejoin: round; }
.qh .ic .f { fill: currentColor; stroke: none; }
.qh.hide > * { opacity: 0 !important; pointer-events: none !important; }
.qh > * { transition: opacity 0.35s; }
.qh .off { display: none !important; }
.qh [data-readout] { position: absolute; opacity: 0; visibility: hidden; transition: opacity 0.35s, visibility 0s 0.35s; }
.qh [data-readout].on { opacity: 1; visibility: visible; transition: opacity 0.35s, visibility 0s; }

/* ---- the way: where the tracked tale wants the rider, and how far */
.q-way { display: flex; align-items: center; gap: 8px; max-width: 250px; }
.q-way .q-needle { flex: none; width: 26px; height: 26px; display: grid; place-items: center; border-radius: 50%; }
.q-way .q-needle i { display: block; width: 0; height: 0; border-left: 5px solid transparent; border-right: 5px solid transparent; border-bottom: 13px solid currentColor; will-change: transform; }
.q-way .q-wt { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.q-way .q-title { font: 600 14px/1.15 var(--f-title); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.q-way .q-dist { font: 700 11px/1 var(--f-num); letter-spacing: 0.06em; }
.q-way .q-lines { display: none; margin-top: 3px; font-size: 11.500px; line-height: 1.3; }
.q-way.open .q-lines { display: block; }
.q-way .q-lines div.done { opacity: 0.6; text-decoration: line-through; }
.q-way .q-lines em { font-style: normal; font-family: var(--f-num); font-weight: 700; margin-left: 4px; }
.q-way .q-rule { display: none; }
/* the plated ways (felt, tack): the name and the distance keep their line, the steps open under them */
.qh[data-screen="1"] .q-way, .qh[data-screen="3"] .q-way { flex-wrap: wrap; row-gap: 4px; }
.qh[data-screen="1"] .q-way .q-wt, .qh[data-screen="3"] .q-way .q-wt { flex: 1 1 auto; }
.qh[data-screen="1"] .q-way .q-lines, .qh[data-screen="3"] .q-way .q-lines { flex: 0 0 100%; margin-top: 0; }

/* ---- the horse: his gait in a word and four marks, his wind as a line that shortens */
.q-horse { right: 0; bottom: 0; }
.q-horse svg { position: absolute; right: 0; bottom: 0; overflow: visible; }
.q-horse svg path { fill: none; stroke-linecap: round; }
.q-horse .q-gait { position: absolute; display: flex; align-items: center; gap: 6px; white-space: nowrap; font: 700 9.500px/1 var(--f-ui); letter-spacing: 0.2em; text-transform: uppercase; }
.q-horse .q-pips { display: flex; gap: 3px; }
.q-horse .q-pips i { width: 5px; height: 5px; transform: rotate(45deg); border: 1px solid currentColor; opacity: 0.55; }
.q-horse .q-pips i.on { background: currentColor; opacity: 1; }
.q-horse .fl { transition: stroke-dashoffset 0.15s linear; }
.q-horse .tr, .q-horse .fl, .q-horse .sh { transition: opacity 0.4s; }
.q-horse[data-wind="rest"] .fl { opacity: 0.7; }
.q-horse[data-wind="low"] .fl { stroke: #ff8a5a; }
.q-horse .q-windbar { display: none; }

/* ---- the rider: health when hurt or in a fight, breath when it is spent */
.q-me { display: flex; flex-direction: column; gap: 3px; }
.q-me .q-hp, .q-me .q-br, .q-target .q-thp { position: relative; overflow: hidden; }
.q-me i, .q-target .q-thp i { position: absolute; left: 0; top: 0; bottom: 0; width: 100%; transform-origin: 0 50%; will-change: transform; transition: transform 0.12s ease-out; }
.q-me .q-hp { width: 150px; height: 8px; }
.q-me .q-hp i { background: var(--hp); }
.q-me .q-br { width: 120px; height: 3px; opacity: 0; transition: opacity 0.3s; }
.q-me .q-br.on { opacity: 1; }
.q-me .q-br i { background: var(--breath); }
.q-me.low .q-hp i { animation: qh-pulse 0.7s infinite alternate; }
@keyframes qh-pulse { from { filter: brightness(1); } to { filter: brightness(1.5); } }

/* ---- who the fight is with */
.q-target { left: 50%; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; text-align: center; }
.q-target .q-th { display: flex; align-items: baseline; gap: 8px; white-space: nowrap; }
.q-target .q-tn { font: 600 16px/1.1 var(--f-title); }
.q-target .q-tl { font: 700 11px/1 var(--f-num); letter-spacing: 0.06em; }
.q-target .q-tt { font: 600 8.500px/1 var(--f-ui); letter-spacing: 0.24em; text-transform: uppercase; margin-top: 3px; }
.q-target .q-tt:empty { display: none; }
.q-target .q-thp { width: 100%; height: 7px; margin-top: 5px; }
.q-target .q-thp .lag { background: #fff3d6; transition: transform 0.5s 0.2s ease-out; }
.q-target .q-thp .fill { background: var(--hp); }
.q-target .q-ph { display: flex; gap: 5px; margin-top: 5px; }
.q-target .q-ph:empty { display: none; }
.q-target .q-ph i { width: 7px; height: 7px; transform: rotate(45deg); border: 1px solid currentColor; }
.q-target .q-ph i.on { background: currentColor; }

/* ---- one button, top corner: a tap opens map, bag and song; held, it is the pause */
.q-menu { position: absolute; width: 40px; height: 40px; display: grid; place-items: center; font-size: 21px; pointer-events: auto; cursor: pointer; -webkit-tap-highlight-color: transparent; touch-action: none; }
.q-menu::before { content: ""; position: absolute; inset: -4px; }
.q-menu .pip { position: absolute; right: -1px; top: -1px; width: 9px; height: 9px; border-radius: 50%; background: #ff5a3a; border: 1.500px solid #17131d; display: none; }
.q-menu.new .pip { display: block; }
.q-pop { position: absolute; display: none; flex-direction: column; gap: 6px; pointer-events: auto; }
.q-pop.on { display: flex; }
.q-pop button { all: unset; display: flex; align-items: center; gap: 9px; padding: 9px 14px 9px 10px; font: 600 13px/1 var(--f-ui); cursor: pointer; white-space: nowrap; -webkit-tap-highlight-color: transparent; }
.q-pop button .ic { font-size: 19px; }
.q-pop button kbd { margin-left: auto; padding-left: 12px; font: 700 10px/1 var(--f-num); opacity: 0.7; }
.q-eagle { position: absolute; width: 40px; height: 40px; display: grid; place-items: center; font-size: 22px; pointer-events: auto; touch-action: none; -webkit-tap-highlight-color: transparent; }

/* ---- under the right thumb */
.q-arc { position: absolute; right: 0; bottom: 0; width: 0; height: 0; display: none; }
.qh[data-touch="1"] .q-arc { display: block; }
.q-arc .q-strap { position: absolute; right: 0; bottom: 0; display: none; overflow: visible; pointer-events: none; }
.qb { position: absolute; display: grid; place-items: center; align-content: center; border-radius: 50%; pointer-events: auto; touch-action: none; -webkit-tap-highlight-color: transparent;
  transition: transform 0.06s, opacity 0.2s, filter 0.1s; }
.qb * { pointer-events: none; }
.qb .ic { font-size: 0.42em; }
.qb.strike .ic { font-size: 0.5em; }
.qb .lbl { font: 700 8px/1 var(--f-ui); letter-spacing: 0.1em; text-transform: uppercase; font-style: normal; margin-top: 2px; white-space: nowrap; }
.qb.strike .lbl { font-size: 9px; margin-top: 3px; }
.qb .lbl.long { font-size: 6.800px; letter-spacing: 0.04em; }
.qb.on { transform: scale(0.92); filter: brightness(1.3); }
.qb.dim { opacity: 0.4; }
.qb.held { filter: brightness(1.25); }
.qb .cd { position: absolute; inset: 0; border-radius: 50%; background: conic-gradient(rgba(10, 8, 14, 0.66) var(--cd, 0deg), transparent 0); }
.qb .n { position: absolute; right: -4px; bottom: -4px; min-width: 17px; height: 17px; padding: 0 4px; border-radius: 9px; font: 700 10.500px/17px var(--f-num); text-align: center; }
.q-badge .st { position: absolute; left: 50%; bottom: -5px; display: flex; gap: 3px; transform: translateX(-50%); }
.q-badge .st i { width: 5px; height: 5px; border-radius: 50%; border: 1px solid currentColor; background: transparent; }
.q-badge .st i.on { background: currentColor; }

/* ---- what the world offers: one thing, named, above the arc */
.q-prompt { position: absolute; display: none; align-items: center; gap: 8px; padding: 7px 14px 7px 8px; pointer-events: auto; font: 600 13.500px/1 var(--f-ui); white-space: nowrap; touch-action: none; -webkit-tap-highlight-color: transparent; }
.q-prompt.on { display: flex; }
.q-prompt .key { width: 24px; height: 24px; flex: none; display: grid; place-items: center; border-radius: 50%; font: 700 12px/1 var(--f-num); }
.q-prompt .key .ic { font-size: 15px; }

/* ---- the left thumb's stick: drawn only while a thumb is on it */
.q-stick { position: absolute; left: 0; top: 0; width: 112px; height: 112px; margin: -56px 0 0 -56px; border-radius: 50%; border: 1.500px solid rgba(255, 255, 255, 0.35); background: radial-gradient(circle, rgba(255, 255, 255, 0.05) 40%, rgba(20, 18, 28, 0.22)); opacity: 0; will-change: transform; display: none; transition: opacity 0.15s; }
.q-stick i { position: absolute; left: 50%; top: 50%; width: 48px; height: 48px; margin: -24px 0 0 -24px; border-radius: 50%; background: radial-gradient(circle at 40% 35%, rgba(255, 255, 255, 0.75), rgba(255, 255, 255, 0.28)); box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35); will-change: transform; }
.qh[data-touch="1"] .q-stick { display: block; }
.q-stick.on { opacity: 0.95; }

/* ---- things that pass: what was gained, the large moments, a blow taken, the bow's mark */
.h-feed { position: absolute; display: flex; flex-direction: column; gap: 3px; }
.h-feed div { display: flex; align-items: center; gap: 6px; padding: 3px 9px 3px 5px; font-size: 12px; white-space: nowrap; animation: qh-feed 4.200s forwards; text-shadow: 0 1px 2px rgba(0, 0, 0, 0.85); }
.h-feed div .ic { font-size: 15px; }
@keyframes qh-feed { 0% { opacity: 0; transform: translateX(-14px); } 6% { opacity: 1; transform: none; } 80% { opacity: 1; } 100% { opacity: 0; } }
.h-banner { position: absolute; left: 0; right: 0; text-align: center; opacity: 0; }
.h-banner.go { animation: qh-banner 3.400s ease-out forwards; }
.h-banner .kind { font: 700 10px/1 var(--f-ui); letter-spacing: 0.3em; text-transform: uppercase; }
.h-banner .text { font: 600 24px/1.15 var(--f-title); letter-spacing: 0.05em; margin-top: 6px; padding: 0 20px; text-shadow: 0 2px 4px rgba(0, 0, 0, 0.8), 0 0 18px rgba(0, 0, 0, 0.5); }
.h-banner .sub { font-size: 12.500px; margin-top: 6px; opacity: 0.92; padding: 0 28px; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9); }
.h-banner .rule { width: 170px; height: 1px; margin: 8px auto 0; background: linear-gradient(90deg, transparent, currentColor, transparent); }
.h-banner.big .text { font-size: 30px; }
@keyframes qh-banner { 0% { opacity: 0; transform: translateY(8px); } 10% { opacity: 1; transform: none; } 82% { opacity: 1; } 100% { opacity: 0; transform: translateY(-6px); } }
.q-hurt { position: absolute; inset: 0; opacity: 0; background: radial-gradient(ellipse at center, rgba(160, 10, 10, 0) 52%, rgba(170, 14, 10, 0.55) 100%); }
.q-dir { position: absolute; left: 50%; top: 50%; width: 0; height: 0; opacity: 0; }
.q-dir i { position: absolute; left: -46px; top: -128px; width: 92px; height: 26px; border-radius: 50%; border-top: 5px solid rgba(255, 60, 40, 0.9); filter: drop-shadow(0 0 6px rgba(255, 40, 20, 0.8)); }
.q-cross { position: absolute; left: 50%; top: 50%; width: 0; height: 0; opacity: 0; transition: opacity 0.2s; }
.qh[data-view="fp"] .q-cross { opacity: 1; }
.q-cross .dot { position: absolute; left: -1.500px; top: -1.500px; width: 3px; height: 3px; border-radius: 50%; background: #fff; box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.55); }
.q-cross .tick { position: absolute; background: #fff; box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.45); will-change: transform; }
.q-cross .tick.h { width: 9px; height: 2px; top: -1px; }
.q-cross .tick.v { width: 2px; height: 9px; left: -1px; }
.q-cross svg { position: absolute; left: -22px; top: -22px; width: 44px; height: 44px; transform: rotate(-90deg); overflow: visible; }
.q-cross svg circle { fill: none; stroke-width: 2.400; }
.q-cross svg .bg { stroke: rgba(0, 0, 0, 0.3); }
.q-cross svg .fg { stroke: #fff; stroke-linecap: round; }
.q-cross.full svg .fg { stroke: #e9c876; }
.q-mark { position: absolute; left: 50%; top: 50%; width: 0; height: 0; opacity: 0; }
.q-mark i { position: absolute; width: 11px; height: 2.400px; background: #fff; box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.5); border-radius: 1px; }
.q-mark i:nth-child(1) { transform: translate(7px, 7px) rotate(45deg); }
.q-mark i:nth-child(2) { transform: translate(-18px, 7px) rotate(-45deg); }
.q-mark i:nth-child(3) { transform: translate(7px, -9px) rotate(-45deg); }
.q-mark i:nth-child(4) { transform: translate(-18px, -9px) rotate(45deg); }
.q-mark.crit i { background: #ffd34a; } .q-mark.head i { background: #ff8a3a; } .q-mark.kill i { background: #ff4030; }
.q-mark.go { animation: qh-mark 0.320s ease-out; }
@keyframes qh-mark { 0% { opacity: 1; transform: scale(1.700); } 30% { opacity: 1; transform: scale(1); } 100% { opacity: 0; transform: scale(1); } }

/* ---- a desktop: the bar with its keys, the minimap; there in a fight and on foot, gone on an open ride */
.q-bar { position: absolute; left: 50%; bottom: 20px; transform: translateX(-50%); display: none; gap: 6px; padding: 7px 10px; opacity: 0; visibility: hidden; transition: opacity 0.35s, visibility 0s 0.35s; }
.qh[data-layout="desktop"] .q-bar { display: flex; }
.qh[data-layout="desktop"][data-quiet="0"] .q-bar { opacity: 1; visibility: visible; transition: opacity 0.35s, visibility 0s; }
.q-bar .slot { position: relative; width: 58px; height: 58px; display: grid; place-items: center; align-content: center; font-size: 25px; }
.q-bar .slot.gap { margin-left: 10px; }
.q-bar .slot kbd { position: absolute; left: 4px; top: 3px; font: 700 10px/1 var(--f-num); }
.q-bar .slot .lbl { font: 700 8px/1 var(--f-ui); letter-spacing: 0.1em; text-transform: uppercase; font-style: normal; margin-top: 3px; white-space: nowrap; }
.q-bar .slot .n { position: absolute; right: 4px; top: 3px; font: 700 11px/1 var(--f-num); }
.q-bar .slot .cd { position: absolute; inset: 0; background: conic-gradient(rgba(8, 6, 12, 0.72) var(--cd, 0deg), transparent 0); }
.q-bar .slot.dim { opacity: 0.35; }
.q-map { position: absolute; width: 170px; height: 170px; display: none; pointer-events: auto; opacity: 0; visibility: hidden; transition: opacity 0.35s, visibility 0s 0.35s; }
.q-map canvas { width: 100%; height: 100%; display: block; }
.q-map .q-clock { position: absolute; left: 50%; bottom: -9px; transform: translateX(-50%); padding: 2px 7px; font: 700 10px/1 var(--f-num); letter-spacing: 0.06em; white-space: nowrap; }
.qh[data-layout="desktop"] .q-map { display: block; }
.qh[data-layout="desktop"][data-quiet="0"][data-fight="0"] .q-map { opacity: 1; visibility: visible; transition: opacity 0.35s, visibility 0s; }
.qh[data-layout="desktop"] .q-horse svg { display: none; }
.qh[data-layout="desktop"] .q-horse { right: auto; bottom: auto; display: flex; flex-direction: column; gap: 6px; }
.qh[data-layout="desktop"] .q-horse .q-gait { position: static; font-size: 11px; }
.qh[data-layout="desktop"] .q-horse .q-windbar { display: block; position: relative; width: 190px; height: 4px; overflow: hidden; }
.qh[data-layout="desktop"] .q-horse .q-windbar i { position: absolute; inset: 0; transform-origin: 0 50%; background: var(--wind); transition: transform 0.15s linear; }
.qh[data-layout="desktop"] .q-way { max-width: 300px; }
.qh[data-layout="desktop"] .q-way .q-title { font-size: 17px; }
.qh[data-layout="desktop"] .q-way .q-dist { font-size: 12px; }
.qh[data-layout="desktop"] .q-way .q-lines { font-size: 13px; }
.qh[data-layout="desktop"] .q-me .q-hp { width: 300px; height: 11px; }
.qh[data-layout="desktop"] .q-me .q-br { width: 240px; height: 4px; }
.qh[data-layout="desktop"] .q-me { left: 50%; bottom: 102px; top: auto; right: auto; transform: translateX(-50%); align-items: center; }
.qh[data-layout="desktop"] .q-target { top: 26px; width: 420px; }
.qh[data-layout="desktop"] .q-target .q-tn { font-size: 22px; }
.qh[data-layout="desktop"] .q-target .q-thp { height: 11px; }
.qh[data-layout="desktop"] .q-prompt { left: 50%; right: auto; bottom: 150px; transform: translateX(-50%); font-size: 15px; }
.qh[data-layout="desktop"] .h-banner { top: 15%; }
.qh[data-layout="desktop"] .h-banner .text { font-size: 36px; }
.qh[data-layout="desktop"] .h-banner.big .text { font-size: 48px; }
.qh[data-layout="desktop"] .h-feed { left: 24px; top: 120px; }
.qh[data-layout="desktop"] .h-feed div { font-size: 13px; }
.qh .h-banner { top: 13%; }
.qh[data-layout="landscape"] .h-banner { top: 12%; left: 0; right: 0; }
.qh[data-layout="landscape"] .h-banner .text { font-size: 20px; }
`;

/* the ram's horn of the felt carpets, as one stroke: two curls off a stem */
const horn = (c: string): string =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='${c}' stroke-width='2' stroke-linecap='round'><path d='M12 22V11M12 11C12 5 4.500 4 4 8.500 3.700 12 8.500 12.500 8.500 9M12 11c0-6 7.500-7 8-2.500.3 3.500-4.500 4-4.500.5'/></svg>`)}")`;

/** 1, felt: stitched patches of cream felt in the corners, madder and indigo; a fan of medallions round the strike. */
export const SKIN_FELT = `
.qh[data-screen="1"] { --cream: #f3e7cc; --madder: #9c3329; --indigo: #252a55; --hp: #b8362b; --wind: #f3e7cc;
  --patch: 0 0 0 2px var(--madder), 0 3px 8px rgba(0, 0, 0, 0.3); }
.qh[data-screen="1"] .q-way, .qh[data-screen="1"] .q-target, .qh[data-screen="1"] .q-prompt, .qh[data-screen="1"] .q-pop button, .qh[data-screen="1"] .q-map .q-clock {
  background: var(--cream); color: var(--indigo); border-radius: 5px; box-shadow: var(--patch); outline: 1.200px dashed rgba(156, 51, 41, 0.6); outline-offset: -4.500px; }
.qh[data-screen="1"] .q-way { padding: 9px 30px 9px 9px; }
.qh[data-screen="1"] .q-way::after { content: ""; position: absolute; right: 7px; top: 50%; width: 17px; height: 17px; margin-top: -9px; background: ${horn('#9c3329')} center / contain no-repeat; }
.qh[data-screen="1"] .q-way .q-needle { background: var(--indigo); color: var(--cream); }
.qh[data-screen="1"] .q-way .q-dist { color: var(--madder); }
.qh[data-screen="1"] .q-me .q-hp { height: 10px; background: var(--indigo); border-radius: 3px; box-shadow: 0 0 0 2px var(--cream), 0 0 0 3.500px var(--madder), 0 3px 6px rgba(0, 0, 0, 0.3); }
.qh[data-screen="1"] .q-me .q-br { background: rgba(37, 42, 85, 0.7); border-radius: 2px; margin-left: 2px; }
.qh[data-screen="1"] .q-target { top: calc(var(--st) + 64px); min-width: 210px; padding: 9px 16px 11px; }
.qh[data-screen="1"] .q-target .q-tl { color: var(--cream); background: var(--madder); padding: 3px 6px; border-radius: 9px; }
.qh[data-screen="1"] .q-target .q-thp { height: 8px; background: var(--indigo); border-radius: 2px; }
.qh[data-screen="1"] .q-menu, .qh[data-screen="1"] .q-eagle { border-radius: 50%; background: var(--cream); color: var(--indigo); box-shadow: 0 0 0 2px var(--madder), 0 3px 8px rgba(0, 0, 0, 0.3); }
.qh[data-screen="1"] .q-menu::after, .qh[data-screen="1"] .q-eagle::after { content: ""; position: absolute; inset: 4px; border-radius: 50%; border: 1.200px dashed rgba(156, 51, 41, 0.6); }
.qh[data-screen="1"] .qb { background: var(--indigo); color: var(--cream); box-shadow: 0 0 0 2.500px var(--cream), 0 0 0 4.500px var(--madder), 0 4px 10px rgba(0, 0, 0, 0.35); }
.qh[data-screen="1"] .qb::before { content: ""; position: absolute; inset: 4px; border-radius: 50%; border: 1.200px dashed rgba(243, 231, 204, 0.5); }
.qh[data-screen="1"] .qb.strike { background: var(--madder); }
.qh[data-screen="1"] .qb.held { background: #3a418a; }
.qh[data-screen="1"] .q-badge, .qh[data-screen="1"] .q-flask { background: var(--cream); color: var(--indigo); box-shadow: 0 0 0 2px var(--madder), 0 3px 8px rgba(0, 0, 0, 0.3); }
.qh[data-screen="1"] .q-badge::before, .qh[data-screen="1"] .q-flask::before { border-color: rgba(156, 51, 41, 0.6); }
.qh[data-screen="1"] .q-flask { color: var(--madder); }
.qh[data-screen="1"] .qb .n { background: var(--madder); color: var(--cream); }
.qh[data-screen="1"] .q-prompt .key { background: var(--madder); color: var(--cream); }
.qh[data-screen="1"] .q-horse .sh { stroke: rgba(20, 22, 50, 0.4); stroke-width: 7; }
.qh[data-screen="1"] .q-horse .tr { stroke: rgba(243, 231, 204, 0.55); stroke-width: 2.500; stroke-dasharray: 1.800 2.400; }
.qh[data-screen="1"] .q-horse .fl { stroke: var(--cream); stroke-width: 4; }
.qh[data-screen="1"] .q-horse .q-gait { color: var(--cream); background: var(--indigo); padding: 5px 8px; border-radius: 4px; box-shadow: 0 0 0 1.500px var(--cream), 0 0 0 3px var(--madder); }
.qh[data-screen="1"] .h-banner .kind, .qh[data-screen="1"] .h-banner .rule { color: var(--cream); }
.qh[data-screen="1"] .h-banner .text { color: #fff4d8; }
.qh[data-screen="1"] .h-feed div { background: var(--cream); color: var(--indigo); text-shadow: none; border-radius: 3px; box-shadow: 0 0 0 1.500px var(--madder); }
.qh[data-screen="1"] .q-bar { background: var(--cream); border-radius: 8px; box-shadow: var(--patch); outline: 1.200px dashed rgba(156, 51, 41, 0.6); outline-offset: -4.500px; padding: 10px 13px; }
.qh[data-screen="1"] .q-bar .slot { background: var(--indigo); color: var(--cream); border-radius: 50%; }
.qh[data-screen="1"] .q-bar .slot.strike { background: var(--madder); }
.qh[data-screen="1"] .q-bar .slot kbd { color: var(--indigo); background: var(--cream); padding: 2px 4px; border-radius: 3px; left: -3px; top: -3px; box-shadow: 0 0 0 1px var(--madder); }
.qh[data-screen="1"] .q-bar .slot .n { color: var(--cream); background: var(--madder); padding: 2px 4px; border-radius: 8px; right: -3px; top: -3px; }
.qh[data-screen="1"] .q-bar .slot .cd { border-radius: 50%; }
.qh[data-screen="1"] .q-map { border-radius: 8px; box-shadow: 0 0 0 3px var(--cream), 0 0 0 5px var(--madder), 0 4px 12px rgba(0, 0, 0, 0.4); }
.qh[data-screen="1"] .q-map canvas { border-radius: 8px; }

.qh[data-screen="1"][data-layout="portrait"] .q-way { left: calc(var(--sl) + 12px); top: calc(var(--st) + 12px); }
.qh[data-screen="1"][data-layout="portrait"] .q-me { left: calc(var(--sl) + 16px); top: calc(var(--st) + 70px); }
.qh[data-screen="1"][data-layout="portrait"][data-fight="1"] .q-me { top: calc(var(--st) + 18px); }
.qh[data-screen="1"][data-layout="landscape"][data-fight="1"] .q-me { top: 18px; }
.qh[data-screen="1"][data-layout="portrait"] .q-menu { right: calc(var(--sr) + 12px); top: calc(var(--st) + 12px); }
.qh[data-screen="1"][data-layout="portrait"] .q-pop { right: calc(var(--sr) + 12px); top: calc(var(--st) + 62px); }
.qh[data-screen="1"][data-layout="portrait"] .q-eagle { right: calc(var(--sr) + 12px); top: calc(var(--st) + 64px); }
.qh[data-screen="1"][data-layout="portrait"] .q-target { top: calc(var(--st) + 100px); }
.qh[data-screen="1"][data-layout="portrait"] .h-feed { left: calc(var(--sl) + 12px); top: calc(var(--st) + 128px); }
.qh[data-screen="1"][data-layout="portrait"] .h-banner { top: calc(var(--st) + 176px); }
.qh[data-screen="1"][data-layout="landscape"] .q-way { left: calc(var(--sl) + 14px); top: 12px; }
.qh[data-screen="1"][data-layout="landscape"] .q-me { left: calc(var(--sl) + 18px); top: 68px; }
.qh[data-screen="1"][data-layout="landscape"] .q-menu { right: calc(var(--sr) + 14px); top: 12px; }
.qh[data-screen="1"][data-layout="landscape"] .q-pop { right: calc(var(--sr) + 14px); top: 60px; }
.qh[data-screen="1"][data-layout="landscape"] .q-eagle { right: calc(var(--sr) + 64px); top: 12px; }
.qh[data-screen="1"][data-layout="landscape"] .q-target { top: 12px; }
.qh[data-screen="1"][data-layout="landscape"] .h-feed { left: calc(var(--sl) + 14px); top: 96px; }
.qh[data-screen="1"][data-layout="desktop"] .q-way { left: 24px; top: 22px; padding: 12px 38px 12px 12px; }
.qh[data-screen="1"][data-layout="desktop"] .q-horse { left: 24px; bottom: 26px; }
.qh[data-screen="1"][data-layout="desktop"] .q-horse .q-windbar { background: rgba(37, 42, 85, 0.75); box-shadow: 0 0 0 1.500px var(--cream), 0 0 0 3px var(--madder); height: 6px; border-radius: 2px; margin: 3px; }
.qh[data-screen="1"][data-layout="desktop"] .q-horse .q-gait { align-self: flex-start; }
.qh[data-screen="1"][data-layout="desktop"] .q-menu { right: 24px; top: 22px; }
.qh[data-screen="1"][data-layout="desktop"] .q-pop { right: 24px; top: 72px; }
.qh[data-screen="1"][data-layout="desktop"] .q-eagle { right: 76px; top: 22px; }
.qh[data-screen="1"][data-layout="desktop"] .q-map { right: 24px; bottom: 36px; }
`;

/** 2, brass: no plates at all; hairlines of brass and cream type straight on the picture; the thumb's things run up the edge and along the foot. */
export const SKIN_BRASS = `
.qh[data-screen="2"] { --brass: #e6c780; --cream: #f8f1df; --veil: rgba(12, 14, 30, 0.34); --hp: #e2573f; --wind: #f8f1df;
  --f-ui: "Optima", "Avenir Next", "Gill Sans", "Segoe UI", system-ui, sans-serif; --f-title: "Optima", "Avenir Next", "Gill Sans", "Segoe UI", system-ui, sans-serif;
  --ts: 0 1px 2px rgba(0, 0, 0, 0.9), 0 0 8px rgba(0, 0, 0, 0.55); }
.qh[data-screen="2"] .q-way { flex-direction: column; align-items: stretch; gap: 7px; text-shadow: var(--ts); width: 200px; max-width: none; }
.qh[data-screen="2"] .q-way .q-needle { display: none; }
.qh[data-screen="2"] .q-way .q-rule { display: block; order: -1; position: relative; height: 9px; }
.qh[data-screen="2"] .q-way .q-rule::before { content: ""; position: absolute; left: 0; right: 0; top: 4px; height: 1px; background: var(--brass); box-shadow: 0 1px 2px rgba(0, 0, 0, 0.7); }
.qh[data-screen="2"] .q-way .q-rule::after { content: ""; position: absolute; left: 50%; top: 1px; width: 1px; height: 7px; background: var(--brass); }
.qh[data-screen="2"] .q-way .q-rule i { position: absolute; left: 50%; top: 0; width: 9px; height: 9px; margin-left: -4.500px; background: var(--cream); box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.5); will-change: transform; }
.qh[data-screen="2"] .q-way .q-wt { flex-direction: row; align-items: baseline; justify-content: center; gap: 9px; }
.qh[data-screen="2"] .q-way .q-title { font: 600 11px/1.2 var(--f-ui); letter-spacing: 0.2em; text-transform: uppercase; color: var(--cream); }
.qh[data-screen="2"] .q-way .q-dist { color: var(--brass); font-size: 11.500px; flex: none; }
.qh[data-screen="2"] .q-way .q-lines { text-align: center; color: var(--cream); font-weight: 600; text-shadow: 0 1px 2px #000, 0 0 5px rgba(0, 0, 0, 0.85), 0 0 14px rgba(0, 0, 0, 0.6); }
.qh[data-screen="2"] .q-way .q-title { text-shadow: 0 1px 2px #000, 0 0 5px rgba(0, 0, 0, 0.85), 0 0 14px rgba(0, 0, 0, 0.6); }
.qh[data-screen="2"] .q-me { text-shadow: var(--ts); }
.qh[data-screen="2"] .q-me .q-hp { height: 3px; width: 200px; background: rgba(12, 14, 30, 0.55); box-shadow: 0 0 0 1px rgba(230, 199, 128, 0.55); }
.qh[data-screen="2"] .q-me .q-br { width: 200px; height: 2px; background: rgba(12, 14, 30, 0.5); }
.qh[data-screen="2"] .q-target { text-shadow: var(--ts); width: 62%; max-width: 330px; }
.qh[data-screen="2"] .q-target .q-tn { font: 600 13px/1.1 var(--f-ui); letter-spacing: 0.24em; text-transform: uppercase; }
.qh[data-screen="2"] .q-target .q-tl { color: var(--brass); }
.qh[data-screen="2"] .q-target .q-tl::before { content: "\\25C6  "; font-size: 7px; vertical-align: 2px; }
.qh[data-screen="2"] .q-target .q-tt { color: var(--brass); }
.qh[data-screen="2"] .q-target .q-thp { height: 3px; margin-top: 7px; background: rgba(12, 14, 30, 0.55); box-shadow: 0 0 0 1px rgba(230, 199, 128, 0.55); }
.qh[data-screen="2"] .q-menu, .qh[data-screen="2"] .q-eagle { color: var(--cream); filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.8)); }
.qh[data-screen="2"] .q-menu::after, .qh[data-screen="2"] .q-eagle::after { content: ""; position: absolute; inset: 5px; transform: rotate(45deg); border: 1.200px solid var(--brass); background: var(--veil); z-index: -1; }
.qh[data-screen="2"] .q-menu { font-size: 17px; }
.qh[data-screen="2"] .q-eagle { font-size: 18px; }
.qh[data-screen="2"] .q-pop button { color: var(--cream); text-shadow: var(--ts); letter-spacing: 0.16em; text-transform: uppercase; font-size: 11.500px; background: var(--veil); border-bottom: 1px solid var(--brass); }
.qh[data-screen="2"] .qb { color: var(--cream); background: var(--veil); border: 1.300px solid var(--brass); box-shadow: 0 1px 4px rgba(0, 0, 0, 0.4); }
.qh[data-screen="2"] .qb .ic { filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.7)); font-size: 0.48em; }
.qh[data-screen="2"] .qb.strike { box-shadow: 0 0 0 3px var(--veil), 0 0 0 4.300px var(--brass), 0 2px 8px rgba(0, 0, 0, 0.45); }
.qh[data-screen="2"] .qb.strike .ic { font-size: 0.54em; }
.qh[data-screen="2"] .qb.held { background: rgba(230, 199, 128, 0.4); }
.qh[data-screen="2"] .qb .lbl { position: absolute; margin: 0; color: var(--cream); font-size: 8.500px; letter-spacing: 0.18em; text-shadow: var(--ts); }
.qh[data-screen="2"] .qb[data-side="l"] .lbl { right: 100%; top: 50%; transform: translateY(-50%); margin-right: 8px; }
.qh[data-screen="2"] .qb[data-side="t"] .lbl { bottom: 100%; left: 50%; transform: translateX(-50%); margin-bottom: 6px; }
.qh[data-screen="2"] .qb.strike .lbl { display: none; }
.qh[data-screen="2"] .q-badge .lbl, .qh[data-screen="2"] .q-flask .lbl { display: none; }
.qh[data-screen="2"] .q-badge, .qh[data-screen="2"] .q-flask { border-radius: 0; transform: rotate(45deg); }
.qh[data-screen="2"] .q-badge.on, .qh[data-screen="2"] .q-flask.on { transform: rotate(45deg) scale(0.92); }
.qh[data-screen="2"] .q-badge > *, .qh[data-screen="2"] .q-flask > * { transform: rotate(-45deg); }
.qh[data-screen="2"] .q-badge .st { transform: rotate(-45deg) translate(-50%, 0); left: 86%; bottom: 0; }
.qh[data-screen="2"] .q-flask { color: #ffb4a4; }
.qh[data-screen="2"] .qb .n { background: transparent; color: var(--brass); text-shadow: var(--ts); right: -11px; bottom: -11px; }
.qh[data-screen="2"] .q-prompt { color: var(--cream); text-shadow: var(--ts); letter-spacing: 0.08em; background: var(--veil); border-bottom: 1px solid var(--brass); padding: 7px 10px 7px 6px; }
.qh[data-screen="2"] .q-prompt .key { border-radius: 0; transform: rotate(45deg); width: 18px; height: 18px; border: 1.200px solid var(--brass); color: var(--cream); margin: 0 4px; }
.qh[data-screen="2"] .q-prompt .key > * { transform: rotate(-45deg); }
.qh[data-screen="2"] .q-prompt .key .ic { font-size: 12px; }
.qh[data-screen="2"] .q-horse .sh { stroke: rgba(8, 10, 24, 0.5); stroke-width: 5; }
.qh[data-screen="2"] .q-horse .tr { stroke: var(--brass); stroke-width: 1; opacity: 0.8; }
.qh[data-screen="2"] .q-horse .fl { stroke: var(--cream); stroke-width: 3; }
.qh[data-screen="2"] .q-horse .q-gait { color: var(--cream); text-shadow: var(--ts); font-size: 8.500px; }
.qh[data-screen="2"] .q-horse .q-pips i { border-color: var(--brass); }
.qh[data-screen="2"] .q-horse .q-pips i.on { background: var(--brass); }
.qh[data-screen="2"] .h-banner .kind, .qh[data-screen="2"] .h-banner .rule { color: var(--brass); }
.qh[data-screen="2"] .h-banner .text { font-weight: 500; letter-spacing: 0.14em; text-transform: uppercase; font-size: 20px; color: var(--cream); }
.qh[data-screen="2"] .h-feed div { color: var(--cream); border-left: 1px solid var(--brass); letter-spacing: 0.04em; }
.qh[data-screen="2"] .q-bar { gap: 14px; padding: 0 0 4px; border-bottom: 1px solid var(--brass); }
.qh[data-screen="2"] .q-bar .slot { color: var(--cream); border: 1.300px solid var(--brass); border-radius: 50%; background: var(--veil); width: 52px; height: 52px; margin-bottom: 20px; }
.qh[data-screen="2"] .q-bar .slot .lbl { position: absolute; top: 100%; margin-top: 7px; color: var(--cream); letter-spacing: 0.18em; text-shadow: var(--ts); }
.qh[data-screen="2"] .q-bar .slot kbd { left: 50%; top: -17px; transform: translateX(-50%); color: var(--brass); text-shadow: var(--ts); font-size: 11px; white-space: nowrap; }
.qh[data-screen="2"] .q-bar .slot .n { color: var(--brass); right: -8px; top: auto; bottom: -4px; text-shadow: var(--ts); }
.qh[data-screen="2"] .q-bar .slot .cd { border-radius: 50%; }
.qh[data-screen="2"] .q-map { border: 1px solid var(--brass); outline: 1px solid rgba(230, 199, 128, 0.5); outline-offset: 4px; }
.qh[data-screen="2"] .q-map .q-clock { color: var(--brass); text-shadow: var(--ts); bottom: -22px; letter-spacing: 0.2em; }

.qh[data-screen="2"][data-layout="portrait"] .q-way { left: 50%; top: calc(var(--st) + 16px); margin-left: -100px; }
.qh[data-screen="2"][data-layout="portrait"] .q-me { left: 50%; margin-left: -100px; top: calc(var(--st) + 60px); }
.qh[data-screen="2"][data-layout="portrait"][data-fight="1"] .q-me { top: calc(var(--st) + 66px); }
.qh[data-screen="2"][data-layout="portrait"] .q-target { top: calc(var(--st) + 18px); }
.qh[data-screen="2"][data-layout="portrait"] .q-menu { right: calc(var(--sr) + 8px); top: calc(var(--st) + 8px); }
.qh[data-screen="2"][data-layout="portrait"] .q-pop { right: calc(var(--sr) + 12px); top: calc(var(--st) + 56px); }
.qh[data-screen="2"][data-layout="portrait"] .q-eagle { left: calc(var(--sl) + 8px); top: calc(var(--st) + 8px); }
.qh[data-screen="2"][data-layout="portrait"] .h-feed { left: calc(var(--sl) + 14px); top: calc(var(--st) + 110px); }
.qh[data-screen="2"][data-layout="portrait"] .h-banner { top: calc(var(--st) + 150px); }
.qh[data-screen="2"][data-layout="landscape"] .q-way { left: calc(var(--sl) + 18px); top: 16px; }
.qh[data-screen="2"][data-layout="landscape"] .q-way .q-wt { justify-content: flex-start; }
.qh[data-screen="2"][data-layout="landscape"] .q-me { left: calc(var(--sl) + 18px); top: 62px; }
.qh[data-screen="2"][data-layout="landscape"] .q-target { top: 16px; width: 34%; }
.qh[data-screen="2"][data-layout="landscape"] .q-menu { right: calc(var(--sr) + 10px); top: 8px; }
.qh[data-screen="2"][data-layout="landscape"] .q-pop { right: calc(var(--sr) + 14px); top: 54px; }
.qh[data-screen="2"][data-layout="landscape"] .q-eagle { right: calc(var(--sr) + 58px); top: 8px; }
.qh[data-screen="2"][data-layout="landscape"] .h-feed { left: calc(var(--sl) + 18px); top: 92px; }
.qh[data-screen="2"][data-layout="desktop"] .q-way { left: 30px; top: 26px; width: 280px; }
.qh[data-screen="2"][data-layout="desktop"] .q-way .q-wt { justify-content: flex-start; }
.qh[data-screen="2"][data-layout="desktop"] .q-way .q-title { font-size: 13px; }
.qh[data-screen="2"][data-layout="desktop"] .q-way .q-lines { text-align: left; }
.qh[data-screen="2"][data-layout="desktop"] .q-horse { right: 30px; bottom: 30px; left: auto; align-items: flex-end; }
.qh[data-screen="2"][data-layout="desktop"] .q-horse .q-windbar { height: 3px; background: rgba(12, 14, 30, 0.55); box-shadow: 0 0 0 1px rgba(230, 199, 128, 0.55); }
.qh[data-screen="2"][data-layout="desktop"] .q-me .q-hp { height: 4px; width: 360px; }
.qh[data-screen="2"][data-layout="desktop"] .q-me .q-br { width: 360px; }
.qh[data-screen="2"][data-layout="desktop"] .q-me { bottom: 126px; }
.qh[data-screen="2"][data-layout="desktop"] .q-target .q-tn { font-size: 17px; }
.qh[data-screen="2"][data-layout="desktop"] .q-target .q-thp { height: 4px; }
.qh[data-screen="2"][data-layout="desktop"] .q-menu { right: 26px; top: 20px; }
.qh[data-screen="2"][data-layout="desktop"] .q-pop { right: 30px; top: 70px; }
.qh[data-screen="2"][data-layout="desktop"] .q-eagle { right: 78px; top: 20px; }
.qh[data-screen="2"][data-layout="desktop"] .q-map { left: 30px; bottom: 44px; }
.qh[data-screen="2"][data-layout="desktop"] .q-bar { bottom: 26px; }
`;

/** 3, tack: saddle leather, pale stitching, horn toggles and brass; one strap swung from the corner carries the thumb's five, and the sky is left empty. */
export const SKIN_TACK = `
.qh[data-screen="3"] { --leather: #4b2e1d; --hide: #2e1b11; --stitch: #dccba4; --horn: #f1e5c8; --brass: #cba660; --hp: #c0392d; --wind: #f1e5c8;
  --f-title: "Baskerville", "Palatino", "Palatino Linotype", Georgia, serif;
  --strap: linear-gradient(180deg, #5a3824, #432818); }
.qh[data-screen="3"] .q-way, .qh[data-screen="3"] .q-target, .qh[data-screen="3"] .q-prompt, .qh[data-screen="3"] .q-pop button {
  background: var(--strap); color: var(--horn); border-radius: 4px; box-shadow: 0 0 0 1.500px var(--hide), 0 3px 8px rgba(0, 0, 0, 0.4); outline: 1.200px dashed rgba(220, 203, 164, 0.6); outline-offset: -4.500px; }
.qh[data-screen="3"] .q-way { padding: 8px 16px 8px 8px; }
.qh[data-screen="3"] .q-way .q-needle { background: radial-gradient(circle at 40% 35%, #fbf3dc, #d6c399); color: var(--hide); box-shadow: 0 0 0 1.500px var(--hide), 0 0 0 3px var(--brass); width: 28px; height: 28px; margin: 3px; }
.qh[data-screen="3"] .q-way .q-title { font-weight: 700; letter-spacing: 0.02em; }
.qh[data-screen="3"] .q-way .q-dist { color: var(--brass); }
.qh[data-screen="3"] .q-me .q-hp { height: 9px; background: var(--hide); border-radius: 2px; box-shadow: 0 0 0 2px var(--leather), 0 0 0 3.200px var(--stitch), 0 3px 6px rgba(0, 0, 0, 0.35); }
.qh[data-screen="3"] .q-me .q-br { background: rgba(46, 27, 17, 0.75); margin-left: 2px; }
.qh[data-screen="3"] .q-target { top: 0; min-width: 220px; padding: calc(var(--st) + 12px) 18px 12px; border-radius: 0 0 6px 6px; }
.qh[data-screen="3"] .q-target .q-tn { font-weight: 700; letter-spacing: 0.03em; }
.qh[data-screen="3"] .q-target .q-tl { color: var(--hide); background: var(--brass); padding: 3px 6px; border-radius: 50%; min-width: 22px; }
.qh[data-screen="3"] .q-target .q-tt { color: var(--brass); }
.qh[data-screen="3"] .q-target .q-thp { height: 8px; background: var(--hide); border-radius: 2px; }
.qh[data-screen="3"] .q-menu, .qh[data-screen="3"] .q-eagle { border-radius: 50%; background: radial-gradient(circle at 40% 35%, #fbf3dc, #d6c399); color: var(--hide); box-shadow: 0 0 0 1.500px var(--hide), 0 0 0 3.500px var(--brass), 0 3px 8px rgba(0, 0, 0, 0.4); }
.qh[data-screen="3"] .q-arc .q-strap { display: block; }
.qh[data-screen="3"] .q-strap .band { fill: none; stroke: #4b2e1d; }
.qh[data-screen="3"] .q-strap .edge { fill: none; stroke: #2e1b11; }
.qh[data-screen="3"] .q-strap .seam { fill: none; stroke: rgba(220, 203, 164, 0.7); stroke-width: 1.200; stroke-dasharray: 4 3.500; }
.qh[data-screen="3"] .qb { background: radial-gradient(circle at 40% 32%, #fbf3dc, #d9c79d); color: var(--hide); box-shadow: 0 0 0 1.500px var(--hide), 0 3px 7px rgba(0, 0, 0, 0.45), inset 0 -3px 5px rgba(120, 90, 50, 0.3); }
.qh[data-screen="3"] .qb .ic { stroke-width: 1.900; }
.qh[data-screen="3"] .qb.strike { box-shadow: 0 0 0 1.500px var(--hide), 0 0 0 4.500px var(--brass), 0 0 0 6px var(--hide), 0 4px 10px rgba(0, 0, 0, 0.45), inset 0 -4px 7px rgba(120, 90, 50, 0.3); }
.qh[data-screen="3"] .qb.held { background: radial-gradient(circle at 40% 32%, #fff, #ecd9a6); }
.qh[data-screen="3"] .q-badge { background: var(--strap); color: var(--horn); box-shadow: 0 0 0 1.500px var(--hide), 0 0 0 3.500px var(--brass), 0 3px 8px rgba(0, 0, 0, 0.4); }
.qh[data-screen="3"] .q-flask { color: #a52c22; }
.qh[data-screen="3"] .qb .n { background: var(--hide); color: var(--horn); box-shadow: 0 0 0 1px var(--brass); }
.qh[data-screen="3"] .q-prompt .key { background: radial-gradient(circle at 40% 35%, #fbf3dc, #d6c399); color: var(--hide); }
.qh[data-screen="3"] .q-horse .sh { stroke: var(--hide); stroke-width: 6; }
.qh[data-screen="3"] .q-horse .tr { stroke: rgba(203, 166, 96, 0.45); stroke-width: 3; }
.qh[data-screen="3"] .q-horse .fl { stroke: #f3d98e; stroke-width: 3; }
.qh[data-screen="3"] .q-horse .q-gait { color: var(--horn); text-shadow: 0 1px 2px rgba(0, 0, 0, 0.9); font-size: 8.500px; }
.qh[data-screen="3"] .q-horse .q-pips i { border-radius: 50%; transform: none; width: 6px; height: 6px; border-color: var(--brass); background: var(--hide); opacity: 1; }
.qh[data-screen="3"] .q-horse .q-pips i.on { background: #f3d98e; }
.qh[data-screen="3"] .h-banner .kind, .qh[data-screen="3"] .h-banner .rule { color: var(--brass); }
.qh[data-screen="3"] .h-banner .text { font-weight: 700; color: #fbf3dc; }
.qh[data-screen="3"] .h-feed div { background: var(--strap); color: var(--horn); text-shadow: none; border-radius: 3px; box-shadow: 0 0 0 1px var(--hide); }
.qh[data-screen="3"] .q-bar { background: var(--strap); border-radius: 6px; box-shadow: 0 0 0 1.500px var(--hide), 0 4px 12px rgba(0, 0, 0, 0.45); outline: 1.200px dashed rgba(220, 203, 164, 0.6); outline-offset: -4.500px; padding: 11px 14px; gap: 9px; }
.qh[data-screen="3"] .q-bar .slot { background: radial-gradient(circle at 40% 32%, #fbf3dc, #d9c79d); color: var(--hide); border-radius: 50%; box-shadow: 0 0 0 1.500px var(--hide), inset 0 -3px 5px rgba(120, 90, 50, 0.3); }
.qh[data-screen="3"] .q-bar .slot.strike { box-shadow: 0 0 0 1.500px var(--hide), 0 0 0 4px var(--brass), inset 0 -3px 5px rgba(120, 90, 50, 0.3); }
.qh[data-screen="3"] .q-bar .slot kbd { color: var(--hide); background: var(--brass); padding: 2px 4px; border-radius: 3px; left: -4px; top: -5px; box-shadow: 0 0 0 1px var(--hide); }
.qh[data-screen="3"] .q-bar .slot .n { color: var(--horn); background: var(--hide); padding: 2px 4px; border-radius: 8px; right: -4px; top: -5px; }
.qh[data-screen="3"] .q-bar .slot .cd { border-radius: 50%; }
.qh[data-screen="3"] .q-map { border-radius: 50%; box-shadow: 0 0 0 5px var(--leather), 0 0 0 6.500px var(--hide), 0 4px 12px rgba(0, 0, 0, 0.45); }
.qh[data-screen="3"] .q-map canvas { border-radius: 50%; }
.qh[data-screen="3"] .q-map .q-clock { background: var(--brass); color: var(--hide); border-radius: 3px; }

.qh[data-screen="3"][data-layout="portrait"] .q-way, .qh[data-screen="3"][data-layout="landscape"] .q-way { left: calc(var(--sl) + 12px); bottom: calc(var(--sb) + 14px); max-width: 158px; }
.qh[data-screen="3"][data-layout="landscape"] .q-way { max-width: 240px; }
.qh[data-screen="3"][data-layout="portrait"] .q-way { width: 146px; max-width: 146px; padding-right: 10px; }
.qh[data-screen="3"][data-layout="portrait"] .q-way .q-wt { flex: 1 1 0; min-width: 0; }
.qh[data-screen="3"][data-layout="portrait"] .q-way .q-title { white-space: normal; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; font-size: 13px; }
.qh[data-screen="3"][data-layout="portrait"] .q-me, .qh[data-screen="3"][data-layout="landscape"] .q-me { left: calc(var(--sl) + 16px); bottom: calc(var(--sb) + 74px); }
.qh[data-screen="3"][data-layout="portrait"][data-fight="1"] .q-me, .qh[data-screen="3"][data-layout="landscape"][data-fight="1"] .q-me { bottom: calc(var(--sb) + 20px); }
.qh[data-screen="3"][data-layout="portrait"] .q-menu { left: calc(var(--sl) + 12px); top: calc(var(--st) + 12px); }
.qh[data-screen="3"][data-layout="portrait"] .q-pop { left: calc(var(--sl) + 12px); top: calc(var(--st) + 64px); }
.qh[data-screen="3"][data-layout="portrait"] .q-eagle { right: calc(var(--sr) + 12px); top: calc(var(--st) + 12px); }
.qh[data-screen="3"][data-layout="portrait"] .h-feed { left: calc(var(--sl) + 12px); top: calc(var(--st) + 70px); }
.qh[data-screen="3"][data-layout="portrait"] .h-banner { top: calc(var(--st) + 130px); }
.qh[data-screen="3"][data-layout="landscape"] .q-menu { left: calc(var(--sl) + 14px); top: 12px; }
.qh[data-screen="3"][data-layout="landscape"] .q-pop { left: calc(var(--sl) + 14px); top: 62px; }
.qh[data-screen="3"][data-layout="landscape"] .q-eagle { right: calc(var(--sr) + 14px); top: 12px; }
.qh[data-screen="3"][data-layout="landscape"] .h-feed { left: calc(var(--sl) + 66px); top: 16px; }
.qh[data-screen="3"][data-layout="desktop"] .q-way { left: 26px; bottom: 28px; padding: 11px 20px 11px 10px; }
.qh[data-screen="3"][data-layout="desktop"] .q-horse { right: 26px; bottom: 28px; left: auto; padding: 12px 16px; background: var(--strap); border-radius: 4px; box-shadow: 0 0 0 1.500px var(--hide), 0 3px 8px rgba(0, 0, 0, 0.4); outline: 1.200px dashed rgba(220, 203, 164, 0.6); outline-offset: -4.500px; }
.qh[data-screen="3"][data-layout="desktop"] .q-horse .q-gait { text-shadow: none; }
.qh[data-screen="3"][data-layout="desktop"] .q-horse .q-windbar { background: var(--hide); border-radius: 2px; height: 5px; }
.qh[data-screen="3"][data-layout="desktop"] .q-horse .q-windbar i { background: #f3d98e; }
.qh[data-screen="3"][data-layout="desktop"] .q-menu { left: 26px; top: 24px; }
.qh[data-screen="3"][data-layout="desktop"] .q-pop { left: 26px; top: 78px; }
.qh[data-screen="3"][data-layout="desktop"] .q-eagle { left: 82px; top: 24px; }
.qh[data-screen="3"][data-layout="desktop"] .q-map { right: 30px; top: 30px; }
.qh[data-screen="3"][data-layout="desktop"] .q-me { bottom: 112px; }
.qh[data-screen="3"][data-layout="desktop"][data-quiet="0"] .q-horse { bottom: 28px; }
`;
