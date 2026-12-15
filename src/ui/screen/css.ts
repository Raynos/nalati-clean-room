// The quiet HUD's look (order 2.12): brass, the design the reviewers and
// Jake chose. No plates at all: hairlines of brass and cream type straight on
// the picture; the thumb's things run up the right edge and along the foot.
// Its colours, type and materials are its own tokens; none reads the painted
// hand (docs/look/hand), so the hand can be chosen again without touching it.
//
// Where a thing sits is in two places: what is under the right thumb is laid
// out in pixels by quiet.ts (its table, as V1's PAD was), and everything else
// is placed here, per [data-layout] (portrait, landscape, desktop). The first
// part is the structure, the second the brass over it.

export const QUIET_CSS = `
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
/* the media kit's trailer.hud(false): everything under #ui goes, whatever its own visibility says */
#ui.hud-off, #ui.hud-off * { visibility: hidden !important; }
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
.q-me .q-mh { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; white-space: nowrap; }
.q-me .q-mn { font: 600 9px/1 var(--f-ui); letter-spacing: 0.22em; text-transform: uppercase; }
.q-me .q-mv { font: 700 11px/1 var(--f-num); letter-spacing: 0.04em; }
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
/* a phone's minimap (order 4.7): smaller, under the one button, at camp and on foot; gone on an open ride and in a fight */
.qh[data-layout="portrait"] .q-map, .qh[data-layout="landscape"] .q-map { display: block; width: 92px; height: 92px; }
.qh[data-layout="portrait"][data-quiet="0"][data-fight="0"] .q-map, .qh[data-layout="landscape"][data-quiet="0"][data-fight="0"] .q-map { opacity: 1; visibility: visible; transition: opacity 0.35s, visibility 0s; }
.qh[data-layout="portrait"] .q-map { right: calc(var(--sr) + 12px); top: calc(var(--st) + 66px); }
.qh[data-layout="landscape"] .q-map { right: calc(max(var(--sr), 10px) + 4px); top: 62px; width: 80px; height: 80px; }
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

/* ---- brass */
.qh { --brass: #e6c780; --cream: #f8f1df; --veil: rgba(12, 14, 30, 0.34); --hp: #e2573f; --wind: #f8f1df;
  --f-ui: "Optima", "Avenir Next", "Gill Sans", "Segoe UI", system-ui, sans-serif; --f-title: "Optima", "Avenir Next", "Gill Sans", "Segoe UI", system-ui, sans-serif;
  --ts: 0 1px 2px rgba(0, 0, 0, 0.9), 0 0 8px rgba(0, 0, 0, 0.55); }
.qh .q-way { flex-direction: column; align-items: stretch; gap: 7px; text-shadow: var(--ts); width: 200px; max-width: none; }
.qh .q-way .q-needle { display: none; }
.qh .q-way .q-rule { display: block; order: -1; position: relative; height: 9px; }
.qh .q-way .q-rule::before { content: ""; position: absolute; left: 0; right: 0; top: 4px; height: 1px; background: var(--brass); box-shadow: 0 1px 2px rgba(0, 0, 0, 0.7); }
.qh .q-way .q-rule::after { content: ""; position: absolute; left: 50%; top: 1px; width: 1px; height: 7px; background: var(--brass); }
.qh .q-way .q-rule i { position: absolute; left: 50%; top: 0; width: 9px; height: 9px; margin-left: -4.500px; background: var(--cream); box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.5); will-change: transform; }
.qh .q-way .q-wt { flex-direction: row; align-items: baseline; justify-content: center; gap: 9px; }
.qh .q-way .q-title { font: 600 11px/1.2 var(--f-ui); letter-spacing: 0.2em; text-transform: uppercase; color: var(--cream); }
.qh .q-way .q-dist { color: var(--brass); font-size: 11.500px; flex: none; }
.qh .q-way .q-lines { text-align: center; color: var(--cream); font-weight: 600; text-shadow: 0 1px 2px #000, 0 0 5px rgba(0, 0, 0, 0.85), 0 0 14px rgba(0, 0, 0, 0.6); }
.qh .q-way .q-title { text-shadow: 0 1px 2px #000, 0 0 5px rgba(0, 0, 0, 0.85), 0 0 14px rgba(0, 0, 0, 0.6); }
/* the rider's own plate: his name and his numbers over his health, heavier than an enemy's line, so whose it is is read before what it says */
.qh .q-me { text-shadow: var(--ts); gap: 5px; }
.qh .q-me .q-mn { color: var(--cream); }
.qh .q-me .q-mv { color: var(--brass); }
.qh .q-me .q-hp { height: 5px; width: 200px; background: rgba(12, 14, 30, 0.55); box-shadow: 0 0 0 1px rgba(230, 199, 128, 0.7), 0 1px 3px rgba(0, 0, 0, 0.5); }
.qh .q-me .q-br { width: 200px; height: 2px; background: rgba(12, 14, 30, 0.5); }
.qh .q-target { text-shadow: var(--ts); width: 62%; max-width: 330px; }
.qh .q-target .q-tn { font: 600 13px/1.1 var(--f-ui); letter-spacing: 0.24em; text-transform: uppercase; }
.qh .q-target .q-tl { color: var(--brass); }
.qh .q-target .q-tl::before { content: "\\25C6  "; font-size: 7px; vertical-align: 2px; }
.qh .q-target .q-tt { color: var(--brass); }
.qh .q-target .q-thp { height: 3px; margin-top: 7px; background: rgba(12, 14, 30, 0.55); box-shadow: 0 0 0 1px rgba(230, 199, 128, 0.55); }
.qh .q-menu, .qh .q-eagle { color: var(--cream); filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.8)); }
.qh .q-menu::after, .qh .q-eagle::after { content: ""; position: absolute; inset: 5px; transform: rotate(45deg); border: 1.200px solid var(--brass); background: var(--veil); z-index: -1; }
.qh .q-menu { font-size: 17px; }
.qh .q-eagle { font-size: 18px; }
.qh .q-pop button { color: var(--cream); text-shadow: var(--ts); letter-spacing: 0.16em; text-transform: uppercase; font-size: 11.500px; background: var(--veil); border-bottom: 1px solid var(--brass); }
.qh .qb { color: var(--cream); background: var(--veil); border: 1.300px solid var(--brass); box-shadow: 0 1px 4px rgba(0, 0, 0, 0.4); }
.qh .qb .ic { filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.7)); font-size: 0.48em; }
.qh .qb.strike { box-shadow: 0 0 0 3px var(--veil), 0 0 0 4.300px var(--brass), 0 2px 8px rgba(0, 0, 0, 0.45); }
.qh .qb.strike .ic { font-size: 0.54em; }
.qh .qb.held { background: rgba(230, 199, 128, 0.4); }
.qh .qb .lbl { position: absolute; margin: 0; color: var(--cream); font-size: 8.500px; letter-spacing: 0.18em; text-shadow: var(--ts); }
.qh .qb[data-side="l"] .lbl { right: 100%; top: 50%; transform: translateY(-50%); margin-right: 8px; }
.qh .qb[data-side="t"] .lbl { bottom: 100%; left: 50%; transform: translateX(-50%); margin-bottom: 6px; }
.qh .qb.strike .lbl { display: none; }
.qh .q-badge .lbl, .qh .q-flask .lbl { display: none; }
.qh .q-badge, .qh .q-flask { border-radius: 0; transform: rotate(45deg); }
.qh .q-badge.on, .qh .q-flask.on { transform: rotate(45deg) scale(0.92); }
.qh .q-badge > *, .qh .q-flask > * { transform: rotate(-45deg); }
.qh .q-badge .st { transform: rotate(-45deg) translate(-50%, 0); left: 86%; bottom: 0; }
.qh .q-flask { color: #ffb4a4; }
.qh .qb .n { background: transparent; color: var(--brass); text-shadow: var(--ts); right: -11px; bottom: -11px; }
.qh .q-prompt { color: var(--cream); text-shadow: var(--ts); letter-spacing: 0.08em; background: var(--veil); border-bottom: 1px solid var(--brass); padding: 7px 10px 7px 6px; }
.qh .q-prompt .key { border-radius: 0; transform: rotate(45deg); width: 18px; height: 18px; border: 1.200px solid var(--brass); color: var(--cream); margin: 0 4px; }
.qh .q-prompt .key > * { transform: rotate(-45deg); }
.qh .q-prompt .key .ic { font-size: 12px; }
.qh .q-horse .sh { stroke: rgba(8, 10, 24, 0.5); stroke-width: 5; }
.qh .q-horse .tr { stroke: var(--brass); stroke-width: 1; opacity: 0.8; }
.qh .q-horse .fl { stroke: var(--cream); stroke-width: 3; }
.qh .q-horse .q-gait { color: var(--cream); text-shadow: var(--ts); font-size: 8.500px; }
.qh .q-horse .q-pips i { border-color: var(--brass); }
.qh .q-horse .q-pips i.on { background: var(--brass); }
.qh .h-banner .kind, .qh .h-banner .rule { color: var(--brass); }
.qh .h-banner .text { font-weight: 500; letter-spacing: 0.14em; text-transform: uppercase; font-size: 20px; color: var(--cream); }
.qh .h-feed div { color: var(--cream); border-left: 1px solid var(--brass); letter-spacing: 0.04em; }
.qh .q-bar { gap: 14px; padding: 0 0 4px; border-bottom: 1px solid var(--brass); }
.qh .q-bar .slot { color: var(--cream); border: 1.300px solid var(--brass); border-radius: 50%; background: var(--veil); width: 52px; height: 52px; margin-bottom: 20px; }
.qh .q-bar .slot .lbl { position: absolute; top: 100%; margin-top: 7px; color: var(--cream); letter-spacing: 0.18em; text-shadow: var(--ts); }
.qh .q-bar .slot kbd { left: 50%; top: -17px; transform: translateX(-50%); color: var(--brass); text-shadow: var(--ts); font-size: 11px; white-space: nowrap; }
.qh .q-bar .slot .n { color: var(--brass); right: -8px; top: auto; bottom: -4px; text-shadow: var(--ts); }
.qh .q-bar .slot .cd { border-radius: 50%; }
.qh .q-map { border: 1px solid var(--brass); outline: 1px solid rgba(230, 199, 128, 0.5); outline-offset: 4px; }
.qh .q-map .q-clock { color: var(--brass); text-shadow: var(--ts); bottom: -22px; letter-spacing: 0.2em; }

/* the step's whole title, on two lines if it needs them, never cut with "…" (Gate 4, B20) */
.qh .q-way .q-title { white-space: normal; text-overflow: clip; overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; text-align: center; min-width: 0; }
.qh .q-way .q-wt { align-items: center; }
.qh .q-way .q-lines kbd, .qh .qb kbd.k { font: 700 9.500px/1 var(--f-num); letter-spacing: 0.04em; color: var(--brass); text-shadow: var(--ts); white-space: nowrap; }
.qh .q-way .q-lines kbd { margin-left: 6px; padding: 1px 4px; border: 1px solid rgba(230, 199, 128, 0.7); background: var(--veil); }
/* a phone's places played with keys or a pad: each names its key under it, as the bar does (Gate 4, B20) */
.qh .qb kbd.k { display: none; position: absolute; left: 50%; bottom: -8px; transform: translateX(-50%); padding: 1px 4px; background: rgba(12, 14, 30, 0.7); border: 1px solid rgba(230, 199, 128, 0.7); }
.qh[data-keys="1"] .qb kbd.k { display: block; }
.qh[data-keys="1"] .qb kbd.k:empty { display: none; }
.qh .qb kbd.k .pg { transform: scale(0.85); }
/* the turned squares carry theirs at the top corner */
.qh .q-badge > kbd.k, .qh .q-flask > kbd.k { left: -9px; top: -9px; bottom: auto; transform: rotate(-45deg); }
.qh[data-layout="portrait"] .q-way { left: 50%; top: calc(var(--st) + 16px); margin-left: -120px; width: 240px; }
.qh[data-layout="portrait"] .q-me { left: 50%; margin-left: -100px; top: calc(var(--st) + 60px); }
/* in a fight the enemy has the top centre; the rider's own plate goes low on the left, above the stick, out of the middle third */
/* (its top just under the middle third's foot: at the stick's old height it reached 5 px into it, Gate 4 B21) */
.qh[data-layout="portrait"][data-fight="1"] .q-me { top: calc(66.667% + 3px); left: max(var(--sl), 18px); margin-left: 0; bottom: auto; }
/* a phone's fight plate is no wider than its words, so it stands off the rider beside it and off the enemy's */
.qh[data-fight="1"]:not([data-layout="desktop"]) .q-me .q-hp, .qh[data-fight="1"]:not([data-layout="desktop"]) .q-me .q-br { width: 170px; }
.qh[data-layout="portrait"] .q-target { top: calc(var(--st) + 18px); }
.qh[data-layout="portrait"] .q-menu { right: calc(var(--sr) + 8px); top: calc(var(--st) + 8px); }
.qh[data-layout="portrait"] .q-pop { right: calc(var(--sr) + 12px); top: calc(var(--st) + 56px); }
.qh[data-layout="portrait"] .q-eagle { left: calc(var(--sl) + 8px); top: calc(var(--st) + 8px); }
.qh[data-layout="portrait"] .h-feed { left: max(var(--sl), 14px); top: calc(var(--st) + 110px); }
.qh[data-layout="portrait"] .h-banner { top: calc(var(--st) + 150px); }
.qh[data-layout="landscape"] .q-way { left: max(var(--sl), 18px); top: 16px; }
.qh[data-layout="landscape"] .q-way .q-wt { justify-content: flex-start; }
.qh[data-layout="landscape"] .q-me { left: max(var(--sl), 18px); top: 62px; }
/* on its side the fight clears the way from the top left corner, and the rider's plate takes it */
.qh[data-layout="landscape"][data-fight="1"] .q-me { top: 16px; }
.qh[data-layout="landscape"] .q-target { top: 16px; width: 32%; }
.qh[data-layout="landscape"] .q-menu { right: max(var(--sr), 10px); top: 8px; }
.qh[data-layout="landscape"] .q-pop { right: max(var(--sr), 14px); top: 54px; }
.qh[data-layout="landscape"] .q-eagle { right: calc(max(var(--sr), 10px) + 48px); top: 8px; }
.qh[data-layout="landscape"] .h-feed { left: max(var(--sl), 18px); top: 92px; }
.qh[data-layout="desktop"] .q-way { left: 30px; top: 26px; width: 280px; }
.qh[data-layout="desktop"] .q-way .q-wt { justify-content: flex-start; }
.qh[data-layout="desktop"] .q-way .q-title { font-size: 13px; }
.qh[data-layout="desktop"] .q-way .q-lines { text-align: left; }
.qh[data-layout="desktop"] .q-way .q-title, .qh[data-layout="landscape"] .q-way .q-title { text-align: left; }
.qh[data-layout="desktop"] .q-horse { right: 30px; bottom: 30px; left: auto; align-items: flex-end; }
.qh[data-layout="desktop"] .q-horse .q-windbar { height: 3px; background: rgba(12, 14, 30, 0.55); box-shadow: 0 0 0 1px rgba(230, 199, 128, 0.55); }
.qh[data-layout="desktop"] .q-me .q-hp { height: 4px; width: 360px; }
.qh[data-layout="desktop"] .q-me .q-br { width: 360px; }
.qh[data-layout="desktop"] .q-me { bottom: 142px; align-items: stretch; }
/* the prompt stands over his plate, not on his name (Gate 4, B21: the plate is 30 px tall from 142 px up, 36 with breath) */
.qh[data-layout="desktop"] .q-prompt { bottom: 188px; }
.qh[data-layout="desktop"] .q-me .q-mn { font-size: 10px; }
.qh[data-layout="desktop"] .q-me .q-mv { font-size: 12px; }
.qh[data-layout="desktop"] .q-target .q-tn { font-size: 17px; }
.qh[data-layout="desktop"] .q-target .q-thp { height: 4px; }
.qh[data-layout="desktop"] .q-menu { right: 26px; top: 20px; }
/* the open ride has two readouts, the way and the gait (V2-FINISH 9, B21: six were counted): the wind's line is put
   away while he has all his wind and comes up as it is spent, and the menu's mark, which a locked mouse cannot reach,
   is a ghost until the ride ends or the mouse is on it */
.qh[data-layout="desktop"] .q-horse .q-windbar { transition: opacity 0.5s; }
.qh[data-layout="desktop"] .q-horse[data-wind="rest"] .q-windbar { opacity: 0; transition: opacity 1.2s 0.6s; }
.qh[data-layout="desktop"] .q-menu { transition: opacity 0.5s; }
.qh[data-layout="desktop"][data-quiet="1"] .q-menu:not(.new):not(:hover) { opacity: 0.22; }
/* and what the world asks stands under his horse's feet, not on them: on the open ride the bar and his plate are
   away, and the lens at a gallop stands him lower and larger in the picture */
.qh[data-layout="desktop"][data-quiet="1"] .q-prompt { bottom: 64px; }
/* and a place's card, or a tale's, comes up small down the left under the way, not across the middle of the picture
   over the land he is riding into (B21's open item: "place cards across the middle") */
.qh[data-layout="desktop"][data-quiet="1"] .h-banner { left: 30px; right: auto; margin: 0; padding-top: 12px; max-width: 30vw; text-align: left; }
.qh[data-layout="desktop"][data-quiet="1"] .h-banner .text, .qh[data-layout="desktop"][data-quiet="1"] .h-banner.big .text { font-size: 21px; padding: 0; margin-top: 7px; }
.qh[data-layout="desktop"][data-quiet="1"] .h-banner .sub { padding: 0; }
.qh[data-layout="desktop"][data-quiet="1"] .h-banner .rule { margin-left: 0; width: 150px; background: linear-gradient(90deg, currentColor, transparent); }
/* (a phone on its side too: the card stood in the middle of a screen 402 px tall, on the land ahead of the horse) */
.qh[data-layout="landscape"][data-quiet="1"] .h-banner { left: max(var(--sl), 18px); right: auto; margin: 0; max-width: 38vw; text-align: left; }
.qh[data-layout="landscape"][data-quiet="1"] .h-banner .text, .qh[data-layout="landscape"][data-quiet="1"] .h-banner.big .text { font-size: 16px; padding: 0; }
.qh[data-layout="landscape"][data-quiet="1"] .h-banner .sub { padding: 0; }
.qh[data-layout="landscape"][data-quiet="1"] .h-banner .rule { margin-left: 0; width: 120px; background: linear-gradient(90deg, currentColor, transparent); }
.qh[data-layout="desktop"] .q-pop { right: 30px; top: 70px; }
.qh[data-layout="desktop"] .q-eagle { right: 78px; top: 20px; }
.qh[data-layout="desktop"] .q-map { left: 30px; bottom: 44px; }
.qh[data-layout="desktop"] .q-bar { bottom: 26px; }
/* a fight from the saddle at a desk: the lens rides low and close behind the horse, and the rider's bar and the row of
   his moves lay across the horse's hind legs. Both stand aside to the right of him, clear of his heels (and no
   further than leaves the row 20 px short of the gait's readout in a narrow window: at 1024 wide it is 109 px) */
.qh[data-layout="desktop"][data-mounted="1"] .q-bar, .qh[data-layout="desktop"][data-mounted="1"] .q-me { left: calc(50% + max(0px, min(250px, 50vw - 403px))); }

/* ---- chat (order 4.7): the riders' words, a line each, the name in brass. A desktop keeps six over its minimap; a phone the newest, at the feed's place */
.qh .q-chat { position: absolute; left: calc(var(--sl) + 14px); top: calc(var(--st) + 118px); max-width: 300px; opacity: 0; transition: opacity 0.6s; pointer-events: none; text-shadow: var(--ts); }
.qh .q-chat.on { opacity: 1; }
.qh .q-chat .ln { font: 500 12.500px/1.35 var(--f-ui); color: var(--cream); padding: 2px 0; }
.qh .q-chat .ln b { font-weight: 700; letter-spacing: 0.08em; color: var(--brass); margin-right: 4px; }
.qh:not([data-layout="desktop"]) .q-chat .ln:not(:last-child) { display: none; }
.qh[data-layout="landscape"] .q-chat { top: calc(var(--st) + 84px); }
.qh .h-banner { width: fit-content; max-width: 100%; margin: 0 auto; }
.qh .q-way.yield { visibility: hidden; opacity: 0; transition: none; }
.qh:not([data-layout="desktop"]) .h-feed div { max-width: calc(100vw - var(--sl) - var(--sr) - 140px); overflow: hidden; text-overflow: ellipsis; }
.qh[data-layout="desktop"] .q-chat { left: 30px; top: auto; bottom: 236px; width: 300px; max-width: none; padding: 8px 10px; background: rgba(12, 14, 30, 0.34); border-left: 1px solid var(--brass); }
/* in a fight a desktop's banner is a line under the target frame, not a card over the sky (8.10 Gate 4) */
.qh[data-layout="desktop"][data-fight="1"] .h-banner .text, .qh[data-layout="desktop"][data-fight="1"] .h-banner.big .text { font-size: 22px; }
.qh[data-layout="desktop"][data-fight="1"] .h-banner .rule { margin-top: 5px; }
.qh[data-layout="desktop"][data-fight="1"] .h-banner .sub { margin-top: 4px; }
/* a short desktop window keeps the large moments out of its middle third too */
@media (max-height: 640px) {
  .qh[data-layout="desktop"] .h-banner .text { font-size: 26px; }
  .qh[data-layout="desktop"] .h-banner.big .text { font-size: 32px; }
}

/* ---- the weapon wheel (order 4.7): a brass ring of diamonds at the middle, the lit one large, its name under */
.qh .q-wheel { position: absolute; left: 50%; top: 50%; width: 260px; height: 260px; margin: -130px 0 0 -130px; opacity: 0; pointer-events: none; transition: opacity 0.18s; }
.qh .q-wheel.on { opacity: 1; pointer-events: auto; }
.qh .q-wheel::before { content: ""; position: absolute; inset: 38px; border-radius: 50%; border: 1px solid rgba(230, 199, 128, 0.55); box-shadow: 0 0 0 40px rgba(12, 14, 30, 0.42); }
.qh .q-wheel .wh-s { position: absolute; width: 52px; height: 52px; margin: -26px 0 0 -26px; display: grid; place-items: center; color: var(--cream); font-size: 26px; background: none; border: 0; padding: 0; }
.qh .q-wheel .wh-s::before { content: ""; position: absolute; inset: 8px; transform: rotate(45deg); border: 1.2px solid var(--brass); background: rgba(12, 14, 30, 0.75); z-index: -1; transition: transform 0.15s, background 0.15s; }
.qh .q-wheel .wh-s.cur::after { content: ""; position: absolute; inset: 2px; transform: rotate(45deg); border: 1px solid rgba(248, 241, 223, 0.45); }
.qh .q-wheel .wh-s.lit { color: var(--ink, #131935); }
.qh .q-wheel .wh-s.lit::before { background: var(--brass); transform: rotate(45deg) scale(1.28); }
.qh .q-wheel .wh-s .ic, .qh .q-wheel .wh-s svg { width: 26px; height: 26px; }
.qh .q-wheel .wh-n { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 150px; text-align: center; text-shadow: var(--ts); }
.qh .q-wheel .wh-n b { display: block; font: 600 12px/1.25 var(--f-ui); letter-spacing: 0.16em; text-transform: uppercase; color: var(--cream); }
.qh .q-wheel .wh-n i { display: block; margin-top: 6px; font: 600 9.5px/1 var(--f-ui); font-style: normal; letter-spacing: 0.22em; text-transform: uppercase; color: var(--brass); }
/* ---- the settings (order 4.7a): left-handed, the cluster mirrors into the bottom-left corner; text size zooms the words */
.qh .qb[data-side="r"] .lbl { left: 100%; top: 50%; transform: translateY(-50%); margin-left: 8px; }
.qh[data-lefty="1"] .q-arc, .qh[data-lefty="1"] .q-horse { right: auto; left: 0; }
.qh[data-lefty="1"] .q-horse svg { right: auto; left: 0; transform: scaleX(-1); }
.qh[data-lefty="1"][data-layout="portrait"][data-fight="1"] .q-me { left: auto; right: max(var(--sr), 18px); }
.qh .h-feed, .qh .h-banner, .qh .q-prompt, .qh .q-chat, .qh .q-target, .qh .q-way { zoom: var(--text-scale, 1); }
/* ---- the pad's own glyphs (order 4.7a): each face its colour and its letter; the bumpers and triggers tabs; the cross an arrow */
.pg { display: inline-flex; align-items: center; justify-content: center; font: 700 10px/1 var(--f-ui); letter-spacing: 0; color: #fff; vertical-align: middle; }
.pg-face { width: 18px; height: 18px; border-radius: 50%; box-shadow: inset 0 0 0 1.500px rgba(255, 255, 255, 0.55); text-shadow: 0 1px 1px rgba(0, 0, 0, 0.5); }
.pg-a { background: #3f8f3a; } .pg-b { background: #b8382f; } .pg-x { background: #2f63b0; } .pg-y { background: #c99a1c; }
.pg-bumper { min-width: 24px; height: 14px; padding: 0 3px; border-radius: 7px 7px 3px 3px; background: rgba(20, 18, 28, 0.7); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.6); }
.pg-trigger { min-width: 20px; height: 18px; padding: 0 3px; border-radius: 9px 9px 3px 3px; background: rgba(20, 18, 28, 0.7); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.6); }
.pg-dpad svg { width: 18px; height: 18px; }
.pg-dpad .pg-cross { fill: rgba(20, 18, 28, 0.7); stroke: rgba(255, 255, 255, 0.6); stroke-width: 1; }
.pg-dpad .pg-arm { fill: #fff; }
/* a shape beside every colour (order 4.7a): a hit's kind is its colour and its form (a crit's ticks long, a head's a dot at
   the heart, a kill's a ring); the horse's low wind is orange and a warning mark by the gait */
.q-mark.crit i { width: 16px; }
.q-mark.head::after { content: ''; position: absolute; left: -3px; top: -3px; width: 6px; height: 6px; border-radius: 50%; background: #ff8a3a; box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.5); }
.q-mark.kill::after { content: ''; position: absolute; left: -13px; top: -13px; width: 22px; height: 22px; border-radius: 50%; border: 2.400px solid #ff4030; box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.4); }
.q-horse[data-wind="low"] .q-gait::after { content: '▲'; color: #ff8a5a; font-size: 9px; }
`;
