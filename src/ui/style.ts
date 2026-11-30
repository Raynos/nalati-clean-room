// The HUD's look: ink-glass plates, cream type, gold line work. Three
// layouts hang off [data-layout] on the root: portrait phone, landscape
// phone, desktop.

export const HUD_CSS = `
.hud { position: absolute; inset: 0; pointer-events: none; color: #f6efe0; overflow: hidden;
  --ink: rgba(17, 15, 24, 0.58); --ink2: rgba(17, 15, 24, 0.78); --line: rgba(255, 240, 206, 0.34); --gold: #e9c876; --cream: #f6efe0;
  --st: env(safe-area-inset-top, 0px); --sb: env(safe-area-inset-bottom, 0px); --sl: env(safe-area-inset-left, 0px); --sr: env(safe-area-inset-right, 0px);
  --f-ui: "Avenir Next", "Segoe UI", system-ui, -apple-system, sans-serif;
  --f-num: "Avenir Next Condensed", "Arial Narrow", "Roboto Condensed", system-ui, sans-serif;
  --f-title: "Cochin", "Palatino", "Palatino Linotype", "Book Antiqua", Georgia, serif;
  font: 500 13px/1.25 var(--f-ui); -webkit-font-smoothing: antialiased; }
.hud * { box-sizing: border-box; }
.hud .ic { width: 1em; height: 1em; display: block; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
.hud .ic .f { fill: currentColor; stroke: none; }
.hud .sh { text-shadow: 0 1px 2px rgba(0,0,0,0.85), 0 0 6px rgba(0,0,0,0.45); }
.hud.hide > * { opacity: 0 !important; }
.hud > * { transition: opacity 0.35s; }

/* ---- bars */
.bar { position: relative; overflow: hidden; background: rgba(12, 10, 16, 0.66); border-radius: 4px; box-shadow: 0 0 0 1px rgba(0,0,0,0.55), 0 0 0 2px var(--line), 0 2px 6px rgba(0,0,0,0.35); }
.bar > i { position: absolute; left: 0; top: 0; bottom: 0; width: 100%; transform-origin: 0 50%; will-change: transform; }
.bar > .lag { background: #fff3d6; transition: transform 0.5s 0.2s ease-out; }
.bar > .fill { transition: transform 0.12s ease-out; }
.bar > .fill::after { content: ""; position: absolute; inset: 0; background: linear-gradient(rgba(255,255,255,0.38), rgba(255,255,255,0) 45%, rgba(0,0,0,0.18)); }
.bar > b { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font: 700 10px/1 var(--f-num); letter-spacing: 0.04em; text-shadow: 0 1px 1px rgba(0,0,0,0.9); }
.hp > .fill { background: linear-gradient(90deg, #c22a22, #ee5a44); }
.hp.low > .fill { background: linear-gradient(90deg, #a01414, #ff3a2a); animation: hud-pulse 0.7s infinite alternate; }
.stam > .fill { background: linear-gradient(90deg, #d9a82e, #f6dc6a); }
.stam.out > .fill { background: #c9c2b2; }
.steed > .fill { background: linear-gradient(90deg, #3aa0d8, #8fe0ff); }
@keyframes hud-pulse { from { filter: brightness(1); } to { filter: brightness(1.5); } }

/* ---- player frame */
.h-frame { position: absolute; display: flex; align-items: center; gap: 8px; }
.h-lvl { width: 38px; height: 38px; flex: none; display: grid; place-items: center; transform: rotate(45deg); background: linear-gradient(135deg, #2a2434, #15121c); border: 1.5px solid var(--gold); box-shadow: 0 0 0 1px rgba(0,0,0,0.6), 0 3px 8px rgba(0,0,0,0.4), inset 0 0 8px rgba(233,200,118,0.25); border-radius: 5px; margin: 0 6px; }
.h-lvl span { transform: rotate(-45deg); font: 700 17px/1 var(--f-num); color: #fff3d0; }
.h-bars { display: flex; flex-direction: column; gap: 5px; }
.h-bars .hp { width: 152px; height: 11px; }
.h-bars .stam { width: 128px; height: 5px; border-radius: 3px; }
.h-bars .steed { width: 128px; height: 5px; border-radius: 3px; display: none; }
.hud[data-mounted="1"] .h-bars .steed { display: block; }
.h-buffs { display: flex; gap: 4px; min-height: 0; }
.h-buffs span { font: 700 10px/1 var(--f-num); padding: 2px 5px; border-radius: 3px; background: var(--ink2); border: 1px solid var(--line); color: var(--gold); }

/* ---- minimap */
.h-map { position: absolute; width: 88px; height: 88px; border-radius: 50%; pointer-events: auto; }
.h-map canvas { width: 100%; height: 100%; border-radius: inherit; display: block; background: #2a3a30; }
.h-map::after { content: ""; position: absolute; inset: -2px; border-radius: inherit; border: 2px solid rgba(20,16,24,0.85); box-shadow: 0 0 0 1.5px var(--gold), 0 4px 12px rgba(0,0,0,0.45), inset 0 0 14px rgba(0,0,0,0.55); pointer-events: none; }
.h-map .north { position: absolute; left: 50%; top: -9px; transform: translateX(-50%); font: 700 10px/1 var(--f-num); color: var(--gold); background: #17131d; border: 1px solid var(--gold); border-radius: 50%; width: 16px; height: 16px; display: grid; place-items: center; z-index: 1; }
.h-clock { position: absolute; left: 50%; bottom: -8px; transform: translateX(-50%); font: 600 10px/1 var(--f-num); letter-spacing: 0.06em; padding: 2px 6px; border-radius: 8px; background: #17131d; border: 1px solid var(--line); white-space: nowrap; z-index: 1; }
.h-zone { position: absolute; font: italic 600 15px/1.1 var(--f-title); letter-spacing: 0.03em; color: #fff3d6; display: none; }

/* ---- quest tracker */
.h-quest { position: absolute; width: 222px; }
.h-quest .q-kind { font: 700 9px/1 var(--f-ui); letter-spacing: 0.18em; text-transform: uppercase; color: var(--gold); opacity: 0.9; margin-bottom: 3px; }
.h-quest .q-title { font: 600 15px/1.15 var(--f-title); color: #ffeab8; margin-bottom: 4px; }
.h-quest .q-line { display: flex; gap: 6px; align-items: baseline; font-size: 12px; line-height: 1.3; margin: 2px 0; }
.h-quest .q-line::before { content: ""; flex: none; width: 6px; height: 6px; transform: translateY(-1px) rotate(45deg); border: 1.2px solid var(--gold); }
.h-quest .q-line.done { opacity: 0.6; }
.h-quest .q-line.done::before { background: var(--gold); }
.h-quest .q-line em { font-style: normal; color: var(--gold); font-family: var(--f-num); font-weight: 700; margin-left: 2px; white-space: nowrap; }
.h-quest .q-dist { font: 600 10px/1 var(--f-num); letter-spacing: 0.06em; opacity: 0.85; margin-top: 4px; }

/* ---- menu buttons */
.h-menu { position: absolute; display: flex; gap: 8px; pointer-events: auto; }
.h-menu button { all: unset; width: 34px; height: 34px; display: grid; place-items: center; font-size: 19px; border-radius: 50%; background: var(--ink); border: 1px solid var(--line); box-shadow: 0 2px 6px rgba(0,0,0,0.3); cursor: pointer; position: relative; -webkit-tap-highlight-color: transparent; }
/* the disc stays small; the thumb's target is 44 px */
.h-menu button::before { content: ""; position: absolute; inset: -4px; border-radius: 50%; }
.h-menu button:active { transform: scale(0.92); background: rgba(233,200,118,0.3); }
.h-menu button kbd { display: none; }
.h-menu button .pip { position: absolute; right: -1px; top: -1px; width: 9px; height: 9px; border-radius: 50%; background: #ff5a3a; border: 1.5px solid #17131d; display: none; }
.h-menu button.new .pip { display: block; }

/* ---- boss bar */
.h-boss { position: absolute; left: 50%; transform: translateX(-50%); text-align: center; opacity: 0; }
.h-boss.on { opacity: 1; }
.h-boss .b-name { font: 600 19px/1.1 var(--f-title); letter-spacing: 0.06em; color: #ffe9b0; }
.h-boss .b-title { font: 600 9px/1 var(--f-ui); letter-spacing: 0.24em; text-transform: uppercase; opacity: 0.85; margin: 3px 0 6px; }
.h-boss .bar { height: 10px; border-radius: 2px; }
.h-boss .bar > .fill { background: linear-gradient(90deg, #8a1010, #e83a2a 70%, #ff8a4a); }
.h-boss .pips { display: flex; justify-content: center; gap: 5px; margin-top: 5px; }
.h-boss .pips i { width: 7px; height: 7px; transform: rotate(45deg); border: 1px solid var(--gold); }
.h-boss .pips i.on { background: var(--gold); }

/* ---- crosshair */
.h-cross { position: absolute; left: 50%; top: 50%; width: 0; height: 0; opacity: 0; transition: opacity 0.2s; }
.hud[data-view="fp"] .h-cross { opacity: 1; }
.h-cross .dot { position: absolute; left: -1.5px; top: -1.5px; width: 3px; height: 3px; border-radius: 50%; background: #fff; box-shadow: 0 0 0 1px rgba(0,0,0,0.55); }
.h-cross .tick { position: absolute; background: #fff; box-shadow: 0 0 0 1px rgba(0,0,0,0.45); will-change: transform; }
.h-cross .tick.h { width: 9px; height: 2px; top: -1px; }
.h-cross .tick.v { width: 2px; height: 9px; left: -1px; }
.h-cross svg.ring { position: absolute; left: -22px; top: -22px; width: 44px; height: 44px; transform: rotate(-90deg); overflow: visible; }
.h-cross svg.ring circle { fill: none; stroke-width: 2.4; }
.h-cross svg.ring .bg { stroke: rgba(0,0,0,0.3); }
.h-cross svg.ring .fg { stroke: #fff; stroke-linecap: round; transition: stroke 0.1s; }
.h-cross.full svg.ring .fg { stroke: var(--gold); filter: drop-shadow(0 0 3px rgba(255,210,110,0.9)); }
.h-mark { position: absolute; left: 50%; top: 50%; width: 0; height: 0; opacity: 0; }
.h-mark i { position: absolute; width: 11px; height: 2.4px; background: #fff; box-shadow: 0 0 0 1px rgba(0,0,0,0.5); border-radius: 1px; }
.h-mark i:nth-child(1) { transform: translate(7px, 7px) rotate(45deg); }
.h-mark i:nth-child(2) { transform: translate(-18px, 7px) rotate(-45deg); }
.h-mark i:nth-child(3) { transform: translate(7px, -9px) rotate(-45deg); }
.h-mark i:nth-child(4) { transform: translate(-18px, -9px) rotate(45deg); }
.h-mark.crit i { background: #ffd34a; } .h-mark.head i { background: #ff8a3a; } .h-mark.kill i { background: #ff4030; }
.h-mark.go { animation: hud-mark 0.32s ease-out; }
@keyframes hud-mark { 0% { opacity: 1; transform: scale(1.7); } 30% { opacity: 1; transform: scale(1); } 100% { opacity: 0; transform: scale(1); } }

/* ---- prompt */
.h-prompt { position: absolute; left: 50%; transform: translateX(-50%); display: none; align-items: center; gap: 8px; padding: 8px 16px 8px 10px; border-radius: 22px; background: var(--ink2); border: 1px solid var(--gold); box-shadow: 0 4px 14px rgba(0,0,0,0.4); pointer-events: auto; font-weight: 600; font-size: 14px; white-space: nowrap; }
.h-prompt.on { display: flex; }
.h-prompt .key { width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; background: var(--gold); color: #1a1420; font: 700 13px/1 var(--f-num); }
.h-prompt .key .ic { font-size: 16px; }

/* ---- loot feed */
.h-feed { position: absolute; display: flex; flex-direction: column-reverse; gap: 3px; }
.h-feed div { display: flex; align-items: center; gap: 6px; padding: 3px 9px 3px 5px; border-radius: 3px; background: linear-gradient(90deg, var(--ink2), rgba(17,15,24,0)); font-size: 12px; white-space: nowrap; animation: hud-feed 4.2s forwards; border-left: 2px solid var(--line); }
.h-feed div .ic { font-size: 15px; }
.h-feed div.fine { border-color: #7ad07a; color: #c8f0c0; } .h-feed div.rare { border-color: #6ab0ff; color: #cfe4ff; }
.h-feed div.epic { border-color: #c08aff; color: #ecdcff; } .h-feed div.legendary { border-color: #ffb040; color: #ffe6b8; }
.h-feed div.xp { border-color: #b48cff; color: #e0d0ff; } .h-feed div.coin { border-color: var(--gold); color: #ffeab8; }
@keyframes hud-feed { 0% { opacity: 0; transform: translateX(-14px); } 6% { opacity: 1; transform: none; } 80% { opacity: 1; } 100% { opacity: 0; } }

/* ---- banners */
.h-banner { position: absolute; left: 0; right: 0; text-align: center; opacity: 0; }
.h-banner.go { animation: hud-banner 3.4s ease-out forwards; }
.h-banner .kind { font: 700 10px/1 var(--f-ui); letter-spacing: 0.3em; text-transform: uppercase; color: var(--gold); }
.h-banner .text { font: 600 26px/1.15 var(--f-title); letter-spacing: 0.05em; color: #fff4d8; margin-top: 6px; padding: 0 20px; text-shadow: 0 2px 4px rgba(0,0,0,0.8), 0 0 18px rgba(0,0,0,0.5); }
.h-banner .sub { font-size: 12.5px; margin-top: 6px; opacity: 0.92; padding: 0 28px; }
.h-banner .rule { width: 190px; height: 9px; margin: 8px auto 0; background: linear-gradient(90deg, transparent, var(--gold), transparent) center / 100% 1px no-repeat; position: relative; }
.h-banner .rule::after { content: ""; position: absolute; left: 50%; top: 1px; width: 7px; height: 7px; margin-left: -3.5px; transform: rotate(45deg); background: var(--gold); }
.h-banner.big .text { font-size: 34px; }
@keyframes hud-banner { 0% { opacity: 0; transform: translateY(10px) scale(1.04); } 10% { opacity: 1; transform: none; } 82% { opacity: 1; } 100% { opacity: 0; transform: translateY(-6px); } }

/* ---- hurt */
.h-hurt { position: absolute; inset: 0; opacity: 0; background: radial-gradient(ellipse at center, rgba(160,10,10,0) 52%, rgba(170,14,10,0.55) 100%); }
.h-dir { position: absolute; left: 50%; top: 50%; width: 0; height: 0; opacity: 0; }
.h-dir i { position: absolute; left: -46px; top: -128px; width: 92px; height: 26px; border-radius: 50%; border-top: 5px solid rgba(255,60,40,0.9); filter: drop-shadow(0 0 6px rgba(255,40,20,0.8)); }

/* ---- touch pad */
.h-stick { position: absolute; left: 0; top: 0; width: 116px; height: 116px; margin: -58px 0 0 -58px; border-radius: 50%; border: 1.5px solid rgba(255,255,255,0.3); background: radial-gradient(circle, rgba(255,255,255,0.05) 40%, rgba(20,18,28,0.24)); opacity: 0.55; will-change: transform; display: none; }
.h-stick i { position: absolute; left: 50%; top: 50%; width: 50px; height: 50px; margin: -25px 0 0 -25px; border-radius: 50%; background: radial-gradient(circle at 40% 35%, rgba(255,255,255,0.75), rgba(255,255,255,0.28)); box-shadow: 0 2px 8px rgba(0,0,0,0.35); will-change: transform; }
.h-stick.on { opacity: 0.95; }
.hud[data-touch="1"] .h-stick { display: block; }
.h-pad { position: absolute; right: 0; bottom: 0; width: 0; height: 0; display: none; }
.h-padl { position: absolute; left: 0; bottom: 0; width: 0; height: 0; display: none; }
.hud[data-touch="1"] .h-pad, .hud[data-touch="1"] .h-padl { display: block; }
.pb { position: absolute; pointer-events: auto; border-radius: 50%; display: grid; place-items: center; color: #fff; touch-action: none;
  background: radial-gradient(circle at 50% 35%, rgba(60,56,72,0.5), rgba(18,16,26,0.5)); border: 1.5px solid rgba(255,255,255,0.5); box-shadow: 0 3px 10px rgba(0,0,0,0.3), inset 0 0 10px rgba(255,255,255,0.06);
  transition: transform 0.06s, background 0.1s, opacity 0.2s; -webkit-tap-highlight-color: transparent; }
/* a finger always lands on the button itself: its icon is replaced while held (sabre to bow), and a press that began on the old icon would never hear its release */
.pb * { pointer-events: none; }
.pb .ic { font-size: 0.52em; filter: drop-shadow(0 1px 1px rgba(0,0,0,0.6)); }
.pb.on { transform: scale(0.9); background: radial-gradient(circle, rgba(255,226,150,0.55), rgba(120,90,30,0.5)); border-color: #ffe6a8; }
.pb.main { border-width: 2px; border-color: rgba(255,244,214,0.85); box-shadow: 0 0 0 4px rgba(18,16,26,0.28), 0 4px 14px rgba(0,0,0,0.35), inset 0 0 16px rgba(255,255,255,0.08); }
.pb.main .ic { font-size: 0.56em; }
.pb.off { display: none; }
.pb.dim { opacity: 0.38; }
.pb .cd { position: absolute; inset: -1.5px; border-radius: 50%; background: conic-gradient(rgba(10,8,14,0.72) var(--cd, 0deg), transparent 0); pointer-events: none; }
.pb .n { position: absolute; right: -3px; bottom: -3px; min-width: 18px; height: 18px; padding: 0 4px; border-radius: 9px; background: #17131d; border: 1px solid var(--gold); font: 700 11px/16px var(--f-num); text-align: center; color: #ffeab8; }
.pb .lbl { position: absolute; top: 100%; margin-top: 3px; font: 600 9px/1 var(--f-ui); letter-spacing: 0.08em; text-transform: uppercase; opacity: 0.8; white-space: nowrap; text-shadow: 0 1px 2px #000; }

/* ---- desktop action bar */
.h-bar { position: absolute; left: 50%; bottom: 18px; transform: translateX(-50%); display: none; flex-direction: column; align-items: center; gap: 8px; }
.h-bar .vitals { display: flex; flex-direction: column; gap: 4px; align-items: center; }
.h-bar .vitals .hp { width: 430px; height: 16px; }
.h-bar .vitals .hp b { font-size: 12px; }
.h-bar .vitals .stam, .h-bar .vitals .steed { width: 360px; height: 6px; border-radius: 3px; }
.h-bar .vitals .steed { display: none; }
.hud[data-mounted="1"] .h-bar .vitals .steed { display: block; }
.h-bar .slots { display: flex; gap: 6px; padding: 7px 10px; border-radius: 10px; background: linear-gradient(rgba(24,21,32,0.82), rgba(14,12,20,0.86)); border: 1px solid var(--line); box-shadow: 0 6px 20px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.08); }
.h-bar .slot { width: 52px; height: 52px; border-radius: 7px; position: relative; display: grid; place-items: center; font-size: 28px; background: radial-gradient(circle at 50% 30%, #3a3446, #1c1924); border: 1px solid rgba(255,240,206,0.28); box-shadow: inset 0 0 10px rgba(0,0,0,0.5); color: #f3ead6; }
.h-bar .slot.gap { margin-left: 10px; }
.h-bar .slot kbd { position: absolute; left: 3px; top: 2px; font: 700 10px/1 var(--f-num); color: var(--gold); text-shadow: 0 1px 1px #000; }
.h-bar .slot .n { position: absolute; right: 3px; bottom: 2px; font: 700 12px/1 var(--f-num); color: #fff; text-shadow: 0 1px 2px #000; }
.h-bar .slot .cd { position: absolute; inset: 0; border-radius: inherit; background: conic-gradient(rgba(8,6,12,0.78) var(--cd, 0deg), transparent 0); }
.h-bar .slot.on { border-color: var(--gold); box-shadow: 0 0 10px rgba(233,200,118,0.6), inset 0 0 10px rgba(233,200,118,0.3); }
.h-bar .slot.dim { opacity: 0.35; }
.h-xp { position: absolute; left: 0; right: 0; bottom: 0; height: 5px; background: rgba(10,8,14,0.7); display: none; }
.h-xp i { position: absolute; left: 0; top: 0; bottom: 0; width: 100%; transform-origin: 0 50%; background: linear-gradient(90deg, #7a4ad8, #c9a6ff); transition: transform 0.4s; }
.h-xp.thin { display: block; height: 3px; }

/* =================== portrait phone =================== */
.hud[data-layout="portrait"] .h-frame { left: calc(var(--sl) + 8px); top: calc(var(--st) + 10px); }
.hud[data-layout="portrait"] .h-map { right: calc(var(--sr) + 12px); top: calc(var(--st) + 12px); }
.hud[data-layout="portrait"] .h-menu { right: calc(var(--sr) + 12px); top: calc(var(--st) + 118px); flex-direction: column; }
.hud[data-layout="portrait"] .h-quest { left: calc(var(--sl) + 14px); top: calc(var(--st) + 66px); }
.hud[data-layout="portrait"] .h-boss { top: calc(var(--st) + 168px); width: 74%; }
/* above the whole thumb arc: a long prompt ran under the guard and whistle buttons */
.hud[data-layout="portrait"] .h-prompt { bottom: calc(var(--sb) + 402px); max-width: 86vw; }
.hud[data-layout="portrait"] .h-feed { left: calc(var(--sl) + 12px); bottom: calc(var(--sb) + 342px); }
.hud[data-layout="portrait"] .h-banner { top: 24%; }
.hud[data-layout="portrait"][data-boss] .h-banner { top: calc(var(--st) + 252px); }

/* =================== landscape phone =================== */
.hud[data-layout="landscape"] .h-map { left: calc(var(--sl) + 14px); top: 14px; }
.hud[data-layout="landscape"] .h-quest { left: calc(var(--sl) + 116px); top: 14px; width: 240px; }
.hud[data-layout="landscape"] .h-frame { left: 50%; transform: translateX(-50%); bottom: calc(var(--sb) + 8px); }
.hud[data-layout="landscape"] .h-frame .h-lvl { width: 30px; height: 30px; }
.hud[data-layout="landscape"] .h-frame .h-lvl span { font-size: 14px; }
.hud[data-layout="landscape"] .h-bars .hp { width: 230px; height: 9px; }
.hud[data-layout="landscape"] .h-bars { align-items: center; gap: 4px; }
.hud[data-layout="landscape"] .h-bars .stam, .hud[data-layout="landscape"] .h-bars .steed { width: 190px; height: 4px; }
.hud[data-layout="landscape"] .h-menu { right: calc(var(--sr) + 14px); top: 12px; }
.hud[data-layout="landscape"] .h-boss { top: 12px; width: 34%; }
/* a boss bar takes the middle of the top edge: the quest lines fold into the space left of it */
.hud[data-layout="landscape"][data-boss] .h-quest { width: 160px; }
.hud[data-layout="landscape"] .h-boss .b-name { font-size: 16px; }
/* hung from the right, its end always short of the thumb arc however long it reads (centred at 62% it ran under the flask, and further under with a notch pushing the buttons in) */
.hud[data-layout="landscape"] .h-prompt { bottom: calc(var(--sb) + 92px); left: auto; right: calc(var(--sr) + 254px); transform: none; max-width: 44vw; }
.hud[data-layout="landscape"] .h-feed { left: calc(var(--sl) + 14px); top: 122px; flex-direction: column; }
.hud[data-layout="landscape"] .h-banner { top: 17%; }
.hud[data-layout="landscape"][data-boss] .h-banner { top: 84px; }
.hud[data-layout="landscape"] .h-banner .text { font-size: 22px; }

/* =================== desktop =================== */
.hud[data-layout="desktop"] { font-size: 14px; }
.hud[data-layout="desktop"] .h-frame { left: 22px; top: 20px; }
.hud[data-layout="desktop"] .h-frame .h-bars .hp, .hud[data-layout="desktop"] .h-frame .h-bars .stam, .hud[data-layout="desktop"] .h-frame .h-bars .steed { display: none; }
.hud[data-layout="desktop"] .h-frame .h-lvl { width: 46px; height: 46px; }
.hud[data-layout="desktop"] .h-frame .h-lvl span { font-size: 21px; }
.hud[data-layout="desktop"] .h-who { display: block; }
.hud[data-layout="desktop"] .h-map { right: 22px; top: 44px; width: 196px; height: 196px; border-radius: 14px; }
.hud[data-layout="desktop"] .h-zone { display: block; right: 22px; top: 18px; width: 196px; text-align: center; }
.hud[data-layout="desktop"] .h-quest { right: 22px; top: 268px; width: 196px; padding: 10px 12px; border-radius: 8px; background: linear-gradient(var(--ink), rgba(17,15,24,0.3)); border-top: 1px solid var(--line); }
.hud[data-layout="desktop"] .h-menu { right: 22px; bottom: 22px; }
.hud[data-layout="desktop"] .h-menu button { width: 40px; height: 40px; border-radius: 8px; font-size: 22px; }
.hud[data-layout="desktop"] .h-menu button kbd { display: block; position: absolute; left: 3px; top: 1px; font: 700 9px/1 var(--f-num); color: var(--gold); }
.hud[data-layout="desktop"] .h-boss { top: 26px; width: 34%; }
.hud[data-layout="desktop"] .h-boss .b-name { font-size: 24px; }
.hud[data-layout="desktop"] .h-boss .bar { height: 14px; }
.hud[data-layout="desktop"] .h-prompt { bottom: 190px; }
.hud[data-layout="desktop"] .h-feed { left: 22px; bottom: 30px; }
.hud[data-layout="desktop"] .h-feed div { font-size: 13px; }
.hud[data-layout="desktop"] .h-banner { top: 16%; }
.hud[data-layout="desktop"][data-boss] .h-banner { top: max(16%, 120px); }
.hud[data-layout="desktop"] .h-banner .text { font-size: 38px; }
.hud[data-layout="desktop"] .h-banner.big .text { font-size: 52px; }
.hud[data-layout="desktop"] .h-bar { display: flex; }
.hud[data-layout="desktop"] .h-xp { display: block; }
.h-who { display: none; }
.h-who .nm { font: 600 17px/1.1 var(--f-title); color: #fff0c8; }
.h-who .sub { font: 600 10px/1 var(--f-ui); letter-spacing: 0.16em; text-transform: uppercase; opacity: 0.8; margin-top: 4px; }
`;
