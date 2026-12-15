// Everything that opens over the game: conversation, trade, the bounty
// board, bag and gear, the quest log, the map, settings, naming the horse.
// Plain DOM, built on demand, redrawn only when something changes.

import { PANEL_CSS } from './screen/panels.ts';
import { LESSONS } from '../game/data/lessons.ts';
import type { Bus, EquipSlot, ItemDef, QuestDef } from '../game/contract.ts';
import type { Logic, UseEffect } from '../game/logic.ts';
import type { Director } from '../play/director.ts';
import type { Verse } from '../play/song.ts';
import type { Input } from '../core/input.ts';
import { POIS } from '../world/layout.ts';
import { PICKUPS, VISTAS } from '../play/placements.ts';
import { icon, hasIcon } from './icons.ts';
import { itemIcon } from './item-icons.ts';
import { around, placeLabels, type Box } from './map-labels.ts';
import { IS_TOUCH } from '../core/engine.ts';
import { BINDABLE, keyName } from '../core/input.ts';
import { canFullscreen, fullscreenOn, toggleFullscreen, watchFullscreen } from '../core/fullscreen.ts';
import { calledName, chestPut, chestTake, pitchYurt, rackHang, rackTake, strikeYurt, wallHang, wallTake, yurt, type YurtAt } from '../game/home.ts';
import type { TimePhase } from '../game/contract.ts';
import { BUTTON_SCALE, DEFAULT_PREFS, type Gfx, type Prefs, applyPrefs, loadPrefs, savePrefs } from './settings.ts';

/** What each thumb does, in place of the key list a phone has no use for. */
const TOUCH_GUIDE = `<div class="thumbs">
  <span class="wide">Left thumb moves: push it all the way to run. Drag anywhere else to look; flick it for the next enemy.</span>
  <span>${icon('sabre')}Strike. With the bow: hold to draw, drag to aim, let go to loose</span>
  <span>${icon('star')}The weapon's move</span>
  <span>${icon('swap')}The badge: tap for the other move, hold for blade or bow</span>
  <span>${icon('dodge')}Dodge; hold it to stay low (tall grass hides you)</span>
  <span>${icon('jump')}Jump</span>
  <span>${icon('shield')}Guard</span>
  <span>${icon('sprint')}In the saddle, burst; ease brings him back a gait, and held at a stand gets you down</span>
  <span>${icon('whistle')}Whistle: in the saddle, or from the prompt when he is out of reach</span>
  <span>${icon('flask')}The flask by the badge when you are hurt: drink kumis</span>
  <span>${icon('eagle')}Send the eagle</span>
  <span>${icon('interact')}Tap the gold prompt for what it names: talk, take, mount, get down</span>
  <span>${icon('bag')}The top corner: tap for map, bag and song; hold it to pause</span>
</div>`;

export type { Gfx } from './settings.ts';
export type Panel = '' | 'bag' | 'quests' | 'map' | 'pause' | 'shop' | 'board' | 'name' | 'sheet' | 'yurt' | 'photo';

/** The horse as the sheet shows him (order 4.7). */
export interface HorseSheet {
  name: string;
  /** his wind now, and its most */
  wind: number;
  maxWind: number;
  /** each gait's word and its top speed, m/s, with his tack */
  gaits: Array<[string, number]>;
  /** how he is, in a word or two (calm, wary, afraid) */
  mood: string;
}

export interface MenuDeps {
  logic: Logic;
  bus: Bus;
  director: Director;
  input: Input;
  /** The painted zone map, once ready. */
  map(): HTMLCanvasElement | null;
  /** Where the rider is and faces (map arrow), and the tracked marker. */
  where(): { x: number; z: number; yaw: number; mark: { x: number; z: number } | null };
  /** A consumable was used from the bag. */
  onUse(effect: UseEffect): void;
  /** UI sounds. */
  sound(id: 'open' | 'close' | 'tick' | 'buy' | 'equip' | 'deny' | 'page'): void;
  setVolume(v: number): void;
  volume(): number;
  /** Photo mode (order 4.7b): the lens let go and taken back, the hour, and the frame as a picture. */
  photo?: { enter(): void; exit(): void; hour(h?: number): number; snap(): Promise<Blob | null> };
  /** Saule's song as it stands (order 5.10, play/song.ts): the journal's Song page. */
  song?(): Verse[];
  /** The staged beats heard so far (order 4.1a, play/staging.ts), and one heard again from the journal. */
  heard?(): Array<{ key: string; title: string; chapter: number }>;
  replay?(key: string): void;
  /** Sleep in your yurt until the sky reaches a phase (order 5.8; the game's rest, faded). */
  rest?(phase: TimePhase): void;
  /** Where the struck yurt would be pitched now, or why not (order 5.8). */
  pitchHere?(): { at: YurtAt } | { why: string };
  /** The settings' four volumes (order 4.7a). */
  setVolumes?(v: { music: number; sfx: number; voice: number; ambience: number }): void;
  /** The lens's shake on or off (order 4.7a). */
  setShake?(on: boolean): void;
  /** The touch buttons' scale and the left-handed layout (order 4.7a): the HUD lays itself out again. */
  setHands?(scale: number, lefty: boolean): void;
  /** Graphics tier chosen in the settings: sharpness, shadows and glow change at once, grass and herds on the next start. */
  setGraphics(g: Gfx): void;
  /** Wipe the save and start over. */
  restart(): void;
  /** Stuck: to the nearest open ground; pressed again within a few seconds, back to the camp fire. */
  unstuck(): void;
  /** The horse, for the sheet (order 4.7). */
  horse?(): HorseSheet | null;
  /** The rider's name and his line, for the sheet. */
  rider?(): { name: string; title: string };
  /** A pin set on the map at (x, z), or taken up (null). */
  pin?(at: { x: number; z: number } | null): void;
  /** Where the pin stands, if one is set. */
  pinAt?(): { x: number; z: number } | null;
}

const CSS = `
.mn { position: absolute; inset: 0; pointer-events: none; color: #f6efe0; font: 500 14px/1.35 "Avenir Next", "Segoe UI", system-ui, -apple-system, sans-serif; -webkit-font-smoothing: antialiased;
  --gold: #e9c876; --line: rgba(255, 240, 206, 0.22); --st: env(safe-area-inset-top, 0px); --sb: env(safe-area-inset-bottom, 0px); --sl: env(safe-area-inset-left, 0px); --sr: env(safe-area-inset-right, 0px);
  --f-title: "Cochin", "Palatino", "Palatino Linotype", "Book Antiqua", Georgia, serif; --f-num: "Avenir Next Condensed", "Arial Narrow", "Roboto Condensed", system-ui, sans-serif; }
.mn * { box-sizing: border-box; }
.mn .ic { width: 1em; height: 1em; display: block; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
.mn .ic .f { fill: currentColor; stroke: none; }
:where(.mn) button { font: inherit; color: inherit; background: none; border: 0; padding: 0; margin: 0; -webkit-tap-highlight-color: transparent; cursor: pointer; }

/* ---- conversation */
.tk { position: absolute; inset: 0; padding: 0 12px calc(var(--sb) + 14px); pointer-events: auto; opacity: 0; transition: opacity 0.22s; display: none; flex-direction: column; justify-content: flex-end; }
.tk.on { display: flex; }
.tk.in { opacity: 1; }
.tk::before { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 46%; min-height: 250px; background: linear-gradient(rgba(8, 8, 14, 0), rgba(8, 8, 14, 0.82) 42%, rgba(8, 8, 14, 0.94)); pointer-events: none; }
.tk-box { position: relative; max-width: 620px; margin: 0 auto; }
.tk-who { display: flex; flex-direction: column; gap: 5px; margin-bottom: 7px; }
.tk-who b { font: 600 22px/1 var(--f-title); color: #ffeec4; letter-spacing: 0.03em; white-space: nowrap; }
.tk-who i { font: 600 10px/1 inherit; white-space: nowrap; font-style: normal; letter-spacing: 0.18em; text-transform: uppercase; color: var(--gold); opacity: 0.85; }
.tk-rule { height: 1px; background: linear-gradient(90deg, var(--gold), rgba(233, 200, 118, 0)); margin-bottom: 9px; opacity: 0.7; }
.tk-line { font: 500 16px/1.45 inherit; min-height: 70px; text-shadow: 0 1px 2px rgba(0,0,0,0.8); }
.tk-line.me { color: #cfe2ff; font-style: italic; }
.tk-skip { position: absolute; top: calc(var(--st) + 14px); right: calc(var(--sr) + 14px); z-index: 1; padding: 9px 15px; border-radius: 18px; background: rgba(20, 18, 28, 0.62); border: 1px solid var(--line); font: 600 12px/1 inherit; letter-spacing: 0.14em; text-transform: uppercase; color: #e9dcc0; }
.tk-skip:active { background: rgba(233, 200, 118, 0.22); }
.tk-next { position: absolute; right: 2px; bottom: -4px; font-size: 18px; color: var(--gold); animation: tk-nudge 0.9s ease-in-out infinite; }
@keyframes tk-nudge { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(4px); } }
.tk-opts { display: flex; flex-direction: column; gap: 7px; margin-top: 10px; }
.tk-opts button { display: flex; align-items: center; gap: 10px; text-align: left; padding: 11px 14px; border-radius: 10px; background: rgba(28, 24, 36, 0.86); border: 1px solid var(--line); font-weight: 600; font-size: 15px; }
.tk-opts button:active { background: rgba(233, 200, 118, 0.22); }
.tk-opts button .ic { font-size: 18px; color: var(--gold); flex: none; }
.tk-opts button.accept, .tk-opts button.turnin { border-color: var(--gold); background: linear-gradient(rgba(74, 56, 22, 0.9), rgba(46, 34, 14, 0.9)); color: #fff0c8; }
.tk-opts button.bye { color: #cfc8ba; font-weight: 500; }
.mn[data-wide="1"] .tk-line { font-size: 17px; }
@media (orientation: landscape) and (max-height: 560px) {
  /* a phone on its side has no height for words and answers in one column (the name climbed over the speaker's
     face): the speaker keeps the middle, the words run along the bottom left, the answers stack up the right */
  .tk { padding-left: calc(var(--sl) + 18px); padding-right: calc(var(--sr) + 18px); }
  .tk-box:has(.tk-opts button) { max-width: none; width: 100%; margin: 0; display: grid; grid-template-columns: minmax(0, 1fr) 292px; column-gap: 26px; align-items: end; }
  .tk-box:has(.tk-opts button) > .tk-who, .tk-box:has(.tk-opts button) > .tk-rule, .tk-box:has(.tk-opts button) > .tk-line { grid-column: 1; }
  .tk-box:has(.tk-opts button) > .tk-opts { grid-column: 2; grid-row: 1 / span 3; margin-top: 0; }
  .tk-box:has(.tk-opts button) > .tk-next { display: none; }
}
.mn[data-wide="1"] .tk-who { flex-direction: row; align-items: baseline; gap: 12px; }

/* ---- panels */
.pn { position: absolute; inset: 0; display: none; pointer-events: auto; background: rgba(8, 8, 14, 0.62); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
.pn.on { display: flex; align-items: stretch; justify-content: center; }
/* your yurt's panel stands in its room (yurt-inside.ts): the room is seen, not dimmed away; on a wide screen the sheet keeps to the right */
.pn.yurt { background: linear-gradient(90deg, rgba(8, 8, 14, 0), rgba(8, 8, 14, 0.42)); backdrop-filter: none; -webkit-backdrop-filter: none; }
@media (min-width: 900px) { .pn.yurt.on { justify-content: flex-end; } .pn.yurt .pn-sheet { max-width: 540px; } }
.pn-sheet { position: relative; flex: 1; max-width: 760px; display: flex; flex-direction: column; margin: calc(var(--st) + 10px) calc(var(--sr) + 8px) calc(var(--sb) + 10px) calc(var(--sl) + 8px);
  background: linear-gradient(rgba(30, 26, 38, 0.96), rgba(18, 16, 24, 0.97)); border: 1px solid rgba(233, 200, 118, 0.5); border-radius: 14px; box-shadow: 0 18px 50px rgba(0,0,0,0.6), inset 0 0 0 1px rgba(255,255,255,0.04); overflow: hidden;
  animation: pn-in 0.2s ease-out; }
@keyframes pn-in { from { opacity: 0; transform: translateY(14px) scale(0.985); } to { opacity: 1; transform: none; } }
.mn[data-wide="1"] .pn-sheet { margin-top: 5vh; margin-bottom: 5vh; }
.pn-head { display: flex; align-items: center; gap: 10px; padding: 12px 12px 10px 16px; border-bottom: 1px solid var(--line); flex: none; }
.pn-head h2 { margin: 0; flex: 1; font: 600 22px/1 var(--f-title); letter-spacing: 0.04em; color: #ffeec4; }
.pn-head .coin { display: flex; align-items: center; gap: 5px; font: 700 15px/1 var(--f-num); color: #ffe08a; }
.pn-head .coin .ic { font-size: 16px; }
.pn-x { width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; background: rgba(255,255,255,0.07); font-size: 18px; flex: none; }
.pn-tabs { display: flex; gap: 6px; padding: 8px 12px 0; flex: none; }
.pn-tabs button { flex: 1; padding: 9px 4px; border-radius: 9px 9px 0 0; font-weight: 600; color: #bdb6a8; border-bottom: 2px solid transparent; }
.pn-tabs button.on { color: #ffeec4; border-bottom-color: var(--gold); background: rgba(233, 200, 118, 0.08); }
.pn-body { flex: 1; overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 10px 12px 12px; touch-action: pan-y; overscroll-behavior: contain; }
.pn-foot { flex: none; border-top: 1px solid var(--line); padding: 10px 12px; min-height: 96px; background: rgba(0,0,0,0.22); }
.pn-empty { text-align: center; color: #a9a294; padding: 34px 10px; font-style: italic; }

.it-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(58px, 1fr)); gap: 7px; }
.it { position: relative; aspect-ratio: 1; border-radius: 10px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); display: grid; place-items: center; font-size: 28px; color: #e9e4d8; }
.it-c { display: flex; flex-direction: column; gap: 4px; min-width: 0; cursor: pointer; }
.it-nm { font-weight: 600; font-size: 9.5px; line-height: 1.2; font-style: normal; text-align: center; letter-spacing: 0.01em; overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow-wrap: break-word; }
.it-nm.r-common { color: #d8d1c2; }
.it.sel { border-color: var(--gold); box-shadow: 0 0 0 2px rgba(233, 200, 118, 0.35), inset 0 0 14px rgba(233, 200, 118, 0.2); }
.it .n { position: absolute; right: 4px; bottom: 2px; font: 700 12px/1 var(--f-num); color: #fff; text-shadow: 0 1px 2px #000; }
.it .eq { position: absolute; left: 4px; top: 3px; font: 800 9px/1 var(--f-num); color: #1a1420; background: var(--gold); border-radius: 3px; padding: 2px 3px; }
.it .up { position: absolute; right: 4px; top: 3px; width: 0; height: 0; border-left: 5px solid transparent; border-right: 5px solid transparent; border-bottom: 8px solid #7af08a; }
.r-fine { color: #86dc90; } .r-rare { color: #74bcff; } .r-epic { color: #c992ff; } .r-legendary { color: #ffb44e; } .r-common { color: #e9e4d8; }
.it.r-fine { border-color: rgba(134, 220, 144, 0.5); } .it.r-rare { border-color: rgba(116, 188, 255, 0.55); } .it.r-epic { border-color: rgba(201, 146, 255, 0.6); } .it.r-legendary { border-color: rgba(255, 180, 78, 0.7); background: rgba(255, 180, 78, 0.1); }
.it-row { display: flex; align-items: center; gap: 10px; padding: 8px; border-radius: 10px; border: 1px solid transparent; }
.it-row + .it-row { margin-top: 4px; }
.it-row.sel { border-color: var(--gold); background: rgba(233, 200, 118, 0.09); }
.it-row .it { width: 46px; flex: none; font-size: 24px; }
.it-row .nm { flex: 1; min-width: 0; }
.it-row .nm b { display: block; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.it-row .nm span { display: block; font-size: 12px; color: #b9b2a4; }
.it-row .pr { display: flex; align-items: center; gap: 4px; font: 700 15px/1 var(--f-num); color: #ffe08a; flex: none; }
.it-row .pr.no { color: #e0705e; }
.it-row .pr .ic { font-size: 14px; }

.dt { display: flex; gap: 12px; align-items: flex-start; }
.dt .it { width: 58px; flex: none; }
.dt .tx { flex: 1; min-width: 0; }
.dt .tx b { display: block; font: 600 17px/1.15 var(--f-title); letter-spacing: 0.02em; }
.dt .tx .st { font: 600 12px/1.4 inherit; color: #ffe9b0; }
.dt .tx .st em { font-style: normal; color: #7af08a; } .dt .tx .st s { text-decoration: none; color: #f08a7a; }
.dt .tx p { margin: 3px 0 0; font-size: 12px; color: #b9b2a4; font-style: italic; }
.dt .act { display: flex; flex-direction: column; gap: 6px; flex: none; }
.btn { min-height: 44px; box-sizing: border-box; padding: 10px 16px; border-radius: 9px; font-weight: 700; background: linear-gradient(#f1d489, #c99a3c); color: #20160a !important; min-width: 84px; text-align: center; box-shadow: 0 2px 0 rgba(0,0,0,0.35); }
.btn:active { filter: brightness(1.15); transform: translateY(1px); }
.btn.alt { background: rgba(255,255,255,0.1); color: #f6efe0 !important; box-shadow: inset 0 0 0 1px var(--line); }
.btn.off { background: rgba(255,255,255,0.08); color: #b9b2a4 !important; box-shadow: inset 0 0 0 1px var(--line); }
.btn.red { background: linear-gradient(#e0705e, #a8362a); color: #fff !important; }

.gear { display: grid; grid-template-columns: repeat(9, 1fr); gap: 5px; margin-bottom: 10px; }
/* nine across was 35 px a cell on a phone: five, then four */
@media (max-width: 560px) { .gear { grid-template-columns: repeat(5, 1fr); } .gear .it { aspect-ratio: auto; height: 46px; } }
.gear .it { font-size: 20px; border-style: dashed; color: rgba(255,255,255,0.22); }
.gear .it.has { border-style: solid; color: #e9e4d8; }
.stats { display: flex; flex-wrap: wrap; gap: 4px 14px; margin-bottom: 10px; font: 600 12px/1.3 inherit; color: #cfc8ba; }
.stats b { color: #fff0c8; font: 700 14px/1 var(--f-num); margin-left: 4px; }

.q { padding: 10px 12px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.08); background: rgba(255,255,255,0.035); }
.q + .q { margin-top: 8px; }
.q.trk { border-color: var(--gold); background: rgba(233, 200, 118, 0.07); }
.q .k { font: 700 9px/1 inherit; letter-spacing: 0.22em; text-transform: uppercase; color: var(--gold); }
.q h3 { margin: 4px 0 4px; font: 600 18px/1.15 var(--f-title); color: #fff0c8; }
.q p { margin: 0 0 6px; font-size: 13px; color: #c5beb0; }
.q .o { display: flex; gap: 7px; font-size: 13px; padding: 1px 0; }
.q .o::before { content: ""; width: 7px; height: 7px; margin-top: 5px; flex: none; transform: rotate(45deg); border: 1.5px solid var(--gold); }
.q .o.done { color: #9a9488; text-decoration: line-through; }
.q .o.done::before { background: var(--gold); }
.q .o em { font-style: normal; color: #ffe08a; margin-left: auto; font: 700 13px/1.4 var(--f-num); }
.q .rw { display: flex; gap: 12px; align-items: center; margin-top: 8px; font: 600 12px/1 inherit; color: #d9c48a; flex-wrap: wrap; }
.q .rw .btn { margin-left: auto; padding: 8px 16px; min-width: 0; }
.q .rw span { display: flex; gap: 4px; align-items: center; }

.mp { position: relative; flex: 1; min-height: 0; display: grid; place-items: center; padding: 10px; }
.mp canvas { max-width: 100%; max-height: 100%; aspect-ratio: 1; border-radius: 10px; border: 1px solid rgba(233, 200, 118, 0.5); box-shadow: 0 6px 20px rgba(0,0,0,0.5); touch-action: none; }
.mp-wrap { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.zp { flex: none; display: grid; gap: 8px; padding: 2px 18px 14px; }
.zp-h { display: flex; align-items: baseline; justify-content: space-between; font: 600 11px/1 inherit; letter-spacing: 0.18em; text-transform: uppercase; color: var(--gold); padding-bottom: 7px; border-bottom: 1px solid var(--line); }
.zp-h b { font: 700 21px/1 var(--f-num); letter-spacing: 0; color: #ffeec4; }
.zp-r { display: grid; grid-template-columns: 108px minmax(0, 1fr) 42px; align-items: center; gap: 10px; font-size: 13px; color: #d9d2c4; white-space: nowrap; }
.zp-r > b { display: block; height: 6px; border-radius: 3px; background: rgba(255, 255, 255, 0.1); overflow: hidden; }
.zp-r > b i { display: block; height: 100%; border-radius: 3px; background: linear-gradient(90deg, #a87a30, #ffd766); }
.zp-r.full > b i { background: linear-gradient(90deg, #6fbf7c, #b4f0a8); }
.zp-r em { font: 700 13px/1 var(--f-num); font-style: normal; text-align: right; color: #fff0c8; }
.zp-m { display: flex; gap: 7px; }
.zp-m u { display: block; width: 13px; height: 13px; border-radius: 50%; border: 1.5px solid rgba(255, 255, 255, 0.28); }
.zp-m u.bronze { background: #c98a55; border-color: #e9b27e; }
.zp-m u.silver { background: #cfd5dd; border-color: #fff; }
.zp-m u.gold { background: #ffd766; border-color: #fff3c0; box-shadow: 0 0 6px rgba(255, 215, 102, 0.7); }
@media (orientation: landscape) and (max-height: 560px) {
  .mp-wrap { flex-direction: row; }
  .zp { width: 286px; align-content: center; padding: 8px 20px 8px 2px; }
}
.mp-leg { flex: none; display: flex; flex-wrap: wrap; gap: 4px 14px; padding: 8px 14px 12px; font-size: 12px; color: #cfc8ba; border-top: 1px solid var(--line); }
.mp-leg span { display: flex; align-items: center; gap: 5px; }
.mp-leg i { width: 9px; height: 9px; border-radius: 50%; display: block; }

.set { display: flex; align-items: center; gap: 12px; padding: 10px 2px; border-bottom: 1px solid rgba(255,255,255,0.07); }
.set label { flex: 1; font-weight: 600; }
.set-note { font-size: 12px; opacity: 0.62; padding: 4px 2px 10px; line-height: 1.35; }
.set input[type=range] { flex: 1.3; accent-color: #e9c876; height: 44px; margin: -8px 0; }
.set .tg { width: 52px; height: 30px; border-radius: 15px; background: rgba(255,255,255,0.14); position: relative; flex: none; }
.set .tg::before { content: ""; position: absolute; inset: -7px 0; }
.set .tg::after { content: ""; position: absolute; left: 3px; top: 3px; width: 24px; height: 24px; border-radius: 50%; background: #f6efe0; transition: transform 0.15s; }
.set .tg.on { background: #c99a3c; } .set .tg.on::after { transform: translateX(22px); }
.pn-btns { display: flex; flex-direction: column; gap: 9px; margin-top: 16px; }
.pn-btns .btn { padding: 13px; font-size: 15px; }
/* the pause's own row stands above its tabs, never scrolled under the settings off a phone's screen */
.pn-btns.pn-main { flex: none; flex-direction: row; flex-wrap: wrap; gap: 7px; margin: 8px 12px 0; }
.pn-main .btn { flex: 1 1 28%; padding: 11px 4px; font-size: 13px; }
.pn-main .btn:first-child { flex-basis: 100%; font-size: 15px; }
.set .seg { flex: 2.1; display: flex; border-radius: 9px; overflow: hidden; border: 1px solid var(--line); }
.set .seg button { flex: 1; min-height: 44px; box-sizing: border-box; padding: 9px 0; text-align: center; font-size: 12px; font-weight: 600; color: #cfc8ba; background: rgba(255,255,255,0.05); border-right: 1px solid var(--line); }
.set .seg button:last-child { border-right: 0; }
.set .seg button.on { background: linear-gradient(#e9c876, #c99a3c); color: #24180a; }
.thumbs { margin-top: 16px; display: grid; grid-template-columns: 1fr 1fr; gap: 9px 14px; font-size: 13px; color: #cfc8ba; }
.thumbs span { display: flex; align-items: center; gap: 9px; line-height: 1.25; }
.thumbs .ic { flex: none; width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; font-size: 16px; color: #f6efe0; background: rgba(255,255,255,0.1); box-shadow: inset 0 0 0 1px rgba(255,255,255,0.22); }
.thumbs .wide { grid-column: 1 / -1; color: #b9b2a4; font-size: 12px; }
@media (orientation: landscape) and (max-height: 560px) {
  .thumbs { grid-template-columns: 1fr 1fr 1fr; }
  .pn-btns { flex-direction: row; }
  .pn-btns .btn { flex: 1; }
}
.keys[hidden] { display: none; }
.keys { margin-top: 14px; font-size: 12px; color: #b9b2a4; line-height: 1.7; }
.keys kbd { font: 700 11px/1 var(--f-num); background: rgba(255,255,255,0.12); border-radius: 4px; padding: 2px 5px; color: #fff0c8; margin-right: 2px; }

.nmx { display: flex; flex-direction: column; gap: 12px; padding: 4px 4px 0; }
.nmx p { margin: 0; color: #cfc8ba; }
.nmx input { font: 600 22px/1.2 var(--f-title); color: #fff0c8; background: rgba(0,0,0,0.3); border: 1px solid var(--gold); border-radius: 10px; padding: 12px 14px; text-align: center; outline: none; width: 100%; -webkit-user-select: text; user-select: text; }
.nmx .sg { display: flex; flex-wrap: wrap; gap: 7px; justify-content: center; }
.nmx .sg button { min-height: 44px; box-sizing: border-box; padding: 8px 14px; border-radius: 22px; background: rgba(255,255,255,0.08); border: 1px solid var(--line); font-weight: 600; }
`;

/** An Escape that closed everything holds off the pause its key also asks for, for this long, ms (a frame or two). */
const ESCAPE_HOLD_MS = 250;

const SLOTS: EquipSlot[] = ['melee', 'ranged', 'coat', 'hat', 'boots', 'charm', 'saddle', 'bridle', 'blanket'];
const SLOT_WORD: Record<EquipSlot, string> = { melee: 'Blade', ranged: 'Bow', coat: 'Coat', hat: 'Hat', boots: 'Boots', charm: 'Charm', saddle: 'Saddle', bridle: 'Bridle', blanket: 'Blanket' };
const SLOT_ICON: Record<EquipSlot, string> = { melee: 'sabre', ranged: 'bow', coat: 'coat', hat: 'hat', boots: 'boots', charm: 'charm', saddle: 'saddle', bridle: 'bridle', blanket: 'blanket' };
const OPT_ICON: Record<string, string> = { accept: 'scroll', turnin: 'star', vendor: 'coin', activity: 'horse', rest: 'fire', bye: 'dodge' };
const esc = (t: string): string => t.replace(/[&<>"]/g, (c) => (c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : '&quot;'));

function statLine(it: ItemDef, cmp?: ItemDef): string {
  const parts: string[] = [];
  const diff = (a: number, b: number | undefined, pct = false): string => {
    if (b === undefined || a === b) return '';
    const d = a - b;
    const t = pct ? Math.round(d * 100) + '%' : String(Math.round(d * 10) / 10);
    return d > 0 ? ` <em>+${t}</em>` : ` <s>${t}</s>`;
  };
  if (it.damage) parts.push(`Damage ${it.damage}${cmp ? diff(it.damage, cmp.damage ?? 0) : ''}`);
  if (it.mountedBonus) parts.push(`+${Math.round(it.mountedBonus * 100)}% mounted`);
  const b = it.bonus;
  if (b) {
    if (b.hp) parts.push(`+${b.hp} health`);
    if (b.attack) parts.push(`+${b.attack} attack`);
    if (b.defense) parts.push(`+${Math.round(b.defense * 100)}% armour`);
    if (b.stamina) parts.push(`+${b.stamina} stamina`);
    if (b.crit) parts.push(`+${Math.round(b.crit * 100)}% crit`);
    if (b.horseSpeed) parts.push(`+${Math.round(b.horseSpeed * 100)}% horse speed`);
    if (b.horseStamina) parts.push(`+${Math.round(b.horseStamina * 100)}% horse wind`);
    if (b.horseRecover) parts.push(`+${Math.round(b.horseRecover * 100)}% wind back`);
    if (b.xp) parts.push(`+${Math.round(b.xp * 100)}% experience`);
  }
  if (it.heal) parts.push(`Restores ${Math.round(it.heal * 100)}% health`);
  if (it.buff) parts.push(`+${it.buff.amount < 1 ? Math.round(it.buff.amount * 100) + '%' : it.buff.amount} ${it.buff.stat} for ${it.buff.seconds}s`);
  if (it.level && it.level > 1) parts.push(`Lv ${it.level}`);
  return parts.join(' · ');
}

export class Menus {
  readonly root: HTMLDivElement;
  open: Panel = '';
  private d: MenuDeps;
  private tk: HTMLDivElement;
  private pn: HTMLDivElement;
  private tkKey = '';
  private typed = 0;
  private typeT = 0;
  private tkLine = '';
  private sel = '';
  private tab = 'buy';
  private nameDone: ((name: string) => void) | null = null;
  private mapT = 0;
  private dirty = false;
  private job: HTMLDivElement;
  /** the quest on the job card, and whether it is the paid one; how long a paid card has left */
  private jobQuest = '';
  private jobPaid = false;
  private jobT = 0;

  constructor(parent: HTMLElement, deps: MenuDeps) {
    this.d = deps;
    if (!document.getElementById('mn-css')) {
      const st = document.createElement('style');
      st.id = 'mn-css';
      // V1's structure, then brass over it (order 4.7)
      st.textContent = CSS + PANEL_CSS;
      document.head.appendChild(st);
    }
    const root = document.createElement('div');
    root.className = 'mn';
    root.innerHTML = `<div class="tk"><button class="tk-skip" data-skip="1">Skip</button><div class="tk-box"><div class="tk-who"><b></b><i></i></div><div class="tk-rule"></div><div class="tk-line"></div><div class="tk-next">${icon('jump')}</div><div class="tk-opts"></div></div></div><div class="job"></div><div class="pn"></div>`;
    parent.appendChild(root);
    this.root = root;
    this.tk = root.querySelector('.tk') as HTMLDivElement;
    this.pn = root.querySelector('.pn') as HTMLDivElement;
    this.job = root.querySelector('.job') as HTMLDivElement;
    // a job's card: taken or let be while it is offered; once paid, put away
    this.job.addEventListener('pointerdown', (e) => {
      const t = (e.target as HTMLElement).closest('[data-a]') as HTMLElement | null;
      e.preventDefault();
      e.stopPropagation();
      if (!t) return;
      if (t.dataset.a === 'take' && this.jobQuest) {
        this.d.sound('tick');
        this.d.director.choose('accept:' + this.jobQuest);
      } else if (t.dataset.a === 'leave') {
        this.d.sound('close');
        this.d.director.close();
      } else if (t.dataset.a === 'ok') this.hideJob();
    });
    // a job handed in (a side tale or a bounty): what it paid, on its card (the main tale keeps the HUD's banner)
    deps.bus.on('quest:done', (e) => {
      if (e.quest.kind === 'side' || e.quest.kind === 'bounty') this.showJob(e.quest, true);
    });
    (this.tk.querySelector('.tk-next') as HTMLElement).style.transform = 'rotate(180deg)';

    this.tk.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const t = (e.target as HTMLElement).closest('button') as HTMLButtonElement | null;
      if (t?.dataset.skip) {
        // the staging kit's skip (order 4.1a): to the answers, or the talk's end
        this.d.sound('page');
        this.typed = this.tkLine.length;
        this.d.director.skip();
      } else if (t?.dataset.o) {
        this.d.sound('tick');
        this.d.director.choose(t.dataset.o);
      } else this.next();
    });
    this.pn.addEventListener('pointerdown', (e) => {
      const cv = (e.target as HTMLElement).closest('.mp canvas') as HTMLCanvasElement | null;
      if (cv && this.d.pin) {
        e.preventDefault();
        e.stopPropagation();
        const r = cv.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width) * 500 - 250, z = ((e.clientY - r.top) / r.height) * 500 - 250;
        const old = this.d.pinAt?.();
        // a tap on the pin takes it up; anywhere else moves it there
        if (old && Math.hypot(old.x - x, old.z - z) < 9) this.d.pin(null);
        else this.d.pin({ x, z });
        this.d.sound('tick');
        this.drawMap();
        return;
      }
      const t = (e.target as HTMLElement).closest('[data-a]') as HTMLElement | null;
      if (!t) {
        if (e.target === this.pn) this.close();
        return;
      }
      if (t.tagName !== 'INPUT') e.preventDefault();
      e.stopPropagation();
      this.act(t.dataset.a as string, t.dataset.v ?? '', t);
    });
    this.pn.addEventListener('input', (e) => {
      const t = e.target as HTMLInputElement;
      if (t.dataset.s === 'hour') {
        this.d.photo?.hour(Number(t.value));
        const l = this.pn.querySelector('.ph-h');
        const h = Number(t.value), hh = Math.floor(h) % 24, mm = Math.floor((h - Math.floor(h)) * 60);
        if (l) l.textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
        return;
      }
      const k = t.dataset.s as keyof Prefs | undefined;
      if (k && typeof this.prefs[k] === 'number') {
        (this.prefs as unknown as Record<string, number>)[k] = Number(t.value);
        this.applySettings();
        this.saveSettings();
      }
    });
    // a save read from a file (order 4.7a): put in storage, then the page starts again from it
    this.fileIn.type = 'file';
    this.fileIn.accept = '.json,application/json';
    this.fileIn.style.display = 'none';
    this.fileIn.addEventListener('change', () => {
      const f = this.fileIn.files?.[0];
      this.fileIn.value = '';
      if (!f) return;
      void f.text().then((text) => this.readJourney(text));
    });
    this.root.appendChild(this.fileIn);
    // a key being changed (order 4.7a): the next key pressed is the one, before the game or anything else hears it
    window.addEventListener('keydown', (e) => {
      if (!this.listening) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.code !== 'Escape') {
        this.prefs.keys = { ...this.prefs.keys, [this.listening]: e.code };
        this.applySettings();
        // the keys as they ended up (a key taken from another thing is gone from it too)
        this.prefs.keys = Object.fromEntries(BINDABLE.filter((b) => this.d.input.binds[b.id] !== b.key).map((b) => [b.id, this.d.input.binds[b.id]]));
        this.saveSettings();
        this.d.sound('tick');
      }
      this.listening = '';
      this.dirty = true;
    }, true);
    const redraw = (): void => {
      this.dirty = true;
    };
    for (const ev of ['item:gain', 'tenge:change', 'gear:change', 'quest:started', 'quest:done', 'quest:step', 'quest:progress', 'quest:removed', 'level:up'] as const) deps.bus.on(ev, redraw);
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT') {
        if (e.code === 'Enter' && this.open === 'name') this.act('named', '', this.pn);
        return;
      }
      // one Escape closes everything open, a conversation and a shop too, and goes no further: the game's own
      // pause on the same key is not opened behind it (Appendix A item 9)
      if (e.code === 'Escape' && performance.now() < this.quietEscUntil) return;
      if (e.code === 'Escape' && this.open !== 'name' && (this.open || this.d.director.dialogue || this.d.director.shop)) {
        e.preventDefault();
        this.closeEverything();
        this.escapedAt = performance.now();
        return;
      }
      if (this.d.director.dialogue && this.open === '') {
        if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          this.next();
        } else if (e.code.startsWith('Digit')) {
          const o = this.d.director.dialogue.options[Number(e.code.slice(5)) - 1];
          if (o && this.typed >= this.tkLine.length) this.d.director.choose(o.id);
        }
      }
    });
    window.addEventListener('resize', () => this.layout());
    this.layout();
    this.loadSettings();
    // Escape held while full screen (src/core/fullscreen.ts), let go as it ends; the pause's button says which it is
    watchFullscreen(() => (this.dirty = true));
  }

  /** The settings' line of keys, each as it is bound now (the Keys page changes them). */
  keysLine(): string {
    const I = this.d.input;
    const k = (id: string): string => `<kbd>${esc(I.keyFor(id) || 'none')}</kbd>`;
    const ways = ['up', 'left', 'down', 'right'].map((w) => I.keyFor(w)).join('');
    return `<kbd>${esc(ways)}</kbd> move · ${k('run')} run, burst · ${k('jump')} jump · ${k('dodge')} dodge, ease (hold at a stand: get down) · ${k('low')} stay low · <kbd>LMB</kbd> strike / loose · <kbd>RMB</kbd> guard / aim · ${k('move')} the weapon's move · ${k('stance')} the other move (hold: bow or blade) · ${k('use')} what the prompt names · ${k('whistle')} whistle · ${k('eagle')} eagle · ${k('gesture')} a gesture · ${k('target')} next enemy · ${k('mend')} drink · ${k('map')} map · ${k('bag')} bag · ${k('song')} song · ${k('full')} full screen · <kbd>Esc</kbd> pause (the Keys page changes them)`;
  }

  private layout(): void {
    this.root.dataset.wide = Math.min(window.innerWidth, window.innerHeight) >= 560 ? '1' : '0';
  }

  /** The player's settings (src/ui/settings.ts; order 4.7a). */
  prefs: Prefs = { ...DEFAULT_PREFS, keys: {} };
  private get gfx(): Gfx {
    return this.prefs.gfx;
  }
  /** the pause panel's page: the settings, the hands and the screen, the keys */
  private ptab: 'play' | 'hands' | 'keys' = 'play';
  /** the bindable thing waiting for its key ('' none) */
  private listening = '';
  private fileIn = document.createElement('input');
  /** what the last save file did */
  private fileNote = '';

  private store(): Storage | null {
    try {
      return window.localStorage;
    } catch {
      return null;
    }
  }
  private saveSettings(): void {
    savePrefs(this.store(), this.prefs);
  }
  private loadSettings(): void {
    this.prefs = loadPrefs(this.store());
    this.applySettings();
  }
  /** Put the settings into the game (the graphics level is set where it is chosen, and at boot by the engine). */
  applySettings(): void {
    const p = this.prefs, d = this.d;
    applyPrefs(p, {
      input: d.input,
      volumes: (v) => (d.setVolumes ? d.setVolumes(v) : d.setVolume(v.sfx)),
      shake: (on) => d.setShake?.(on),
      root: document.documentElement,
    });
    d.setHands?.(BUTTON_SCALE[p.buttons], p.leftHanded);
  }
  /** A journey read from a file's text (order 4.7a): into storage, then the page starts again from it. */
  readJourney(text: string): { ok: boolean; why: string } {
    const r = this.d.logic.importSave(text);
    this.fileNote = r.ok ? 'The journey is read. Starting from it...' : 'Not read: ' + r.why + '.';
    this.d.sound(r.ok ? 'equip' : 'deny');
    this.dirty = true;
    if (r.ok) setTimeout(() => location.reload(), 600);
    return r;
  }

  /** True while anything here should stop the rider from moving. */
  get blocking(): boolean {
    return this.open !== '' || !!this.d.director.dialogue;
  }

  // ---------------------------------------------------------------- conversation

  /** Tap / key during a conversation: finish the line, or go on. */
  next(): void {
    const dv = this.d.director.dialogue;
    if (!dv) return;
    if (this.typed < this.tkLine.length) {
      this.typed = this.tkLine.length;
      return;
    }
    if (dv.options.length) return;
    this.d.sound('page');
    this.d.director.advance();
  }

  /** A job's card: offered (what it asks and pays, to take or leave) or paid (what it paid). */
  showJob(q: QuestDef, paid: boolean): void {
    const L = this.d.logic;
    const r = q.reward;
    const kind = q.kind === 'bounty' ? 'Bounty' : q.kind === 'main' ? 'The tale' : 'A job';
    const items = (r.items ?? []).map((i) => `<span>${(L.data.items[i.item] ? itemIcon(L.data.items[i.item]) : icon('bag'))}${esc(L.data.items[i.item]?.name ?? i.item)}</span>`).join('');
    const giver = q.giver ? L.speaker(q.giver) : '';
    this.jobQuest = q.id;
    this.jobPaid = paid;
    this.jobT = paid ? 6 : 0;
    this.job.className = 'job on' + (paid ? ' paid' : '');
    this.job.innerHTML = `<div class="job-k">${paid ? (q.kind === 'bounty' ? 'Bounty claimed' : 'Job done') : kind + (giver ? ' · ' + esc(giver) : '')}</div><h3>${esc(q.title)}</h3>${paid ? '' : `<p>${esc(q.summary)}</p>`}
      <div class="job-rw"><span>${icon('star')}${L.rewardXp(q.id, paid)}</span><span>${icon('coin')}${r.tenge}</span>${items}${paid ? '' : `<em>Level ${q.level}</em>`}</div>
      <div class="job-b">${paid ? '<button class="btn alt" data-a="ok">Ride on</button>' : '<button class="btn" data-a="take">Take it</button><button class="btn alt" data-a="leave">Not now</button>'}</div>`;
    if (paid) this.d.sound('buy');
  }

  private hideJob(): void {
    if (!this.jobQuest) return;
    this.jobQuest = '';
    this.jobPaid = false;
    this.job.className = 'job';
  }

  private syncJob(dt: number): void {
    if (this.jobPaid) {
      // the one who paid has his word first: the card waits under the talk, and is counted from when it ends
      const talking = !!this.d.director.dialogue;
      this.job.classList.toggle('on', !talking);
      if (this.open !== '' || (!talking && (this.jobT -= dt) <= 0)) this.hideJob();
      return;
    }
    // offered while a talk is at its answers and one of them is a job
    const dv = this.d.director.dialogue;
    const offer = dv && this.open === '' && this.typed >= this.tkLine.length ? dv.options.find((o) => o.kind === 'accept') : undefined;
    const id = offer ? offer.id.slice(7) : '';
    const q = id ? this.d.logic.data.quests[id] : undefined;
    if (q && this.jobQuest !== id) this.showJob(q, false);
    else if (!q && this.jobQuest) this.hideJob();
  }

  private syncTalk(dt: number): void {
    const dv = this.d.director.dialogue;
    const tk = this.tk;
    if (!dv || this.open === 'shop' || this.open === 'board') {
      if (tk.classList.contains('on')) {
        tk.classList.remove('in');
        tk.classList.remove('on');
        this.tkKey = '';
      }
      return;
    }
    const key = dv.who + '|' + dv.index + '|' + dv.line.length + '|' + dv.total;
    const lineEl = tk.querySelector('.tk-line') as HTMLElement;
    if (key !== this.tkKey) {
      this.tkKey = key;
      this.tkLine = dv.line;
      this.typed = 0;
      this.typeT = 0;
      (tk.querySelector('.tk-who b') as HTMLElement).textContent = dv.speaker;
      (tk.querySelector('.tk-who i') as HTMLElement).textContent = dv.title;
      lineEl.className = 'tk-line' + (dv.who === 'player' ? ' me' : '');
      lineEl.textContent = '';
      (tk.querySelector('.tk-opts') as HTMLElement).innerHTML = '';
      if (!tk.classList.contains('on')) {
        tk.classList.add('on');
        void tk.offsetWidth;
        tk.classList.add('in');
      }
    }
    const before = this.typed;
    if (this.typed < this.tkLine.length) {
      this.typeT += dt * 58;
      this.typed = Math.min(this.tkLine.length, Math.floor(this.typeT));
    }
    if (this.typed !== before || lineEl.textContent === '') lineEl.textContent = this.tkLine.slice(0, this.typed);
    const done = this.typed >= this.tkLine.length;
    const opts = tk.querySelector('.tk-opts') as HTMLElement;
    if (done && dv.options.length && !opts.childElementCount) {
      opts.innerHTML = dv.options.map((o) => `<button class="${o.kind}" data-o="${esc(o.id)}">${icon(OPT_ICON[o.kind] ?? 'talk')}<span>${esc(o.text)}</span></button>`).join('');
    }
    (tk.querySelector('.tk-next') as HTMLElement).style.display = done && !dv.options.length ? '' : 'none';
  }

  // ---------------------------------------------------------------- panels

  toggle(which: Panel): void {
    // the pause the same Escape asks for, once that Escape has closed everything, is not opened
    if (which === 'pause' && this.open === '' && performance.now() - this.escapedAt < ESCAPE_HOLD_MS) {
      this.escapedAt = -Infinity;
      return;
    }
    if (this.open === which) this.close();
    else this.show(which);
  }

  show(which: Panel): void {
    if (this.open === 'name' && which !== 'name') return;
    // photo mode left for another panel gives the lens back first; and it is entered only from the pause screen
    if (this.open === 'photo' && which !== 'photo') {
      this.d.photo?.exit();
      this.pn.classList.remove('photo');
    }
    if (which === 'photo') {
      this.act('photo', '', this.pn);
      this.render();
      return;
    }
    this.open = which;
    this.sel = '';
    this.tab = which === 'shop' ? 'buy' : which === 'quests' ? 'tales' : which === 'sheet' ? 'rider' : '';
    this.d.sound('open');
    this.render();
  }

  /** when an Escape last closed everything (performance.now()) */
  private escapedAt = -Infinity;
  /**
   * Until this time (performance.now()) an Escape does nothing here: the Escape that took the mouse from the game
   * has opened the pause (the game's Input.onLockLost), and is not also the Escape that shuts it.
   */
  quietEscUntil = 0;

  /** Close every panel, the shop and every conversation (each conversation's own ending still runs). */
  closeEverything(): void {
    const dir = this.d.director;
    for (let i = 0; i < 16; i++) {
      if (this.open && this.open !== 'name') this.close();
      else if (dir.shop) dir.closeShop();
      else if (dir.dialogue) dir.close();
      else break;
    }
  }

  close(): void {
    if (this.open === 'name') return;
    if (this.open === 'shop') this.d.director.closeShop();
    if (this.open === 'board') this.d.director.closeBoard();
    if (this.open === 'photo') {
      this.d.photo?.exit();
      this.pn.classList.remove('photo');
    }
    if (this.open) this.d.sound('close');
    this.open = '';
    this.pn.classList.remove('on', 'yurt');
    this.pn.innerHTML = '';
  }

  /** Ask for the horse's name. */
  askName(suggestions: string[], done: (name: string) => void): void {
    this.nameDone = done;
    this.open = 'name';
    this.pn.classList.add('on');
    this.pn.innerHTML = `<div class="pn-sheet" style="flex:0 1 420px;align-self:center;max-height:90%"><div class="pn-head"><h2>Name your stallion</h2></div><div class="pn-body"><div class="nmx">
      <p>He has carried you without a name long enough. A name is a promise: choose one you will shout across the steppe.</p>
      <input maxlength="14" value="${esc(suggestions[0] ?? 'Aqboz')}" data-a="focus" />
      <div class="sg">${suggestions.map((s) => `<button data-a="sugg" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div>
      <button class="btn" data-a="named">This is his name</button></div></div></div>`;
  }

  private head(title: string, coin = false): string {
    return `<div class="pn-head"><h2>${esc(title)}</h2>${coin ? `<div class="coin">${icon('coin')}${this.d.logic.tenge}</div>` : ''}<button class="pn-x" data-a="close">${icon('close')}</button></div>`;
  }

  private cell(it: ItemDef, n: number, extra = ''): string {
    return `<div class="it r-${it.rarity}${this.sel === it.id ? ' sel' : ''}" data-a="sel" data-v="${it.id}">${itemIcon(it)}${n > 1 ? `<span class="n">${n}</span>` : ''}${extra}</div>`;
  }

  private render(): void {
    const L = this.d.logic;
    const pn = this.pn;
    if (!this.open || this.open === 'name') return;
    pn.classList.add('on');
    const scroll = (pn.querySelector('.pn-body') as HTMLElement | null)?.scrollTop ?? 0;
    let html = '';
    if (this.open === 'bag') {
      const st = L.stats();
      const list = L.list();
      const gear = SLOTS.map((s) => {
        const it = L.equipped(s);
        return it ? `<div class="it has r-${it.rarity}${this.sel === it.id ? ' sel' : ''}" data-a="sel" data-v="${it.id}">${itemIcon(it)}</div>` : `<div class="it">${icon(SLOT_ICON[s])}</div>`;
      }).join('');
      const eq = new Set(SLOTS.map((s) => L.equipped(s)?.id));
      const cells = list
        .filter((e) => !eq.has(e.item.id) || e.count > 1)
        .map((e) => {
          const cur = e.item.slot ? L.equipped(e.item.slot) : undefined;
          const better = e.item.slot && (!cur || (e.item.damage ?? 0) > (cur.damage ?? 0) || (!e.item.damage && e.item.value > cur.value));
          // each with its name under it (Gate 4, B20: the bag was icons only)
          return `<div class="it-c" data-a="sel" data-v="${e.item.id}">${this.cell(e.item, e.count, better ? '<i class="up"></i>' : '')}<em class="it-nm r-${e.item.rarity}">${esc(e.item.name)}</em></div>`;
        })
        .join('');
      html = `${this.head('Saddlebags', true)}<div class="pn-body"><div class="gear">${gear}</div>
        <div class="stats"><span>Level<b>${L.level}</b></span><span>Health<b>${st.maxHp}</b></span><span>Stamina<b>${st.maxStamina}</b></span><span>Attack<b>+${st.attack}</b></span><span>Armour<b>${Math.round(st.defense * 100)}%</b></span><span>Crit<b>${Math.round(st.crit * 100)}%</b></span></div>
        ${cells ? `<div class="it-grid">${cells}</div>` : '<div class="pn-empty">Nothing but dust and a few crumbs.</div>'}
        ${this.carried()}</div><div class="pn-foot">${this.detail('bag')}</div>`;
    } else if (this.open === 'photo') {
      const h = this.d.photo?.hour() ?? 12;
      const hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
      html = this.photoBar
        ? `<div class="ph-bar"><input type="range" min="0" max="24" step="0.05" value="${h.toFixed(2)}" data-s="hour" data-a="noop" aria-label="The hour"><span class="ph-h">${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}</span>`
          + `<button class="btn" data-a="snap">Save the picture</button><button class="btn alt" data-a="phide">Hide this</button><button class="btn alt" data-a="close">Back</button></div>`
          + `<div class="ph-help">${this.d.input.touch || IS_TOUCH ? 'One finger turns the view, two pinch and walk it' : 'Drag to turn, the wheel to come nearer, WASD to walk the view, Q and E to lower and raise it'}${this.photoNote ? ' · ' + esc(this.photoNote) : ''}</div>`
        : `<button class="ph-show" data-a="pshow" aria-label="Show the photo bar"></button>`;
      pn.classList.add('photo');
      pn.innerHTML = `<div class="ph">${html}</div>`;
      this.dirty = false;
      return;
    } else if (this.open === 'yurt') {
      html = `${this.head('Your Yurt')}<div class="pn-body">${this.yurtBody()}</div>`;
    } else if (this.open === 'shop') {
      const shop = this.d.director.shop;
      const npc = shop ? L.data.npcs[shop.npc] : undefined;
      let rows = '';
      if (this.tab === 'buy') {
        for (const v of npc?.vendor ?? []) {
          const it = L.data.items[v.item];
          if (!it) continue;
          const left = L.stockLeft(npc?.id ?? '', it.id);
          if (left <= 0) continue;
          const price = L.price(it.id, 'buy');
          rows += `<div class="it-row${this.sel === it.id ? ' sel' : ''}" data-a="sel" data-v="${it.id}"><div class="it r-${it.rarity}">${itemIcon(it)}</div><div class="nm"><b class="r-${it.rarity}">${esc(it.name)}</b><span>${statLine(it) || esc(it.desc)}</span></div><div class="pr${price > L.tenge ? ' no' : ''}">${icon('coin')}${price}</div></div>`;
        }
      } else {
        const eq = new Set(SLOTS.map((s) => L.equipped(s)?.id));
        for (const e of L.list()) {
          if (e.item.kind === 'quest' || (eq.has(e.item.id) && e.count <= 1)) continue;
          rows += `<div class="it-row${this.sel === e.item.id ? ' sel' : ''}" data-a="sel" data-v="${e.item.id}"><div class="it r-${e.item.rarity}">${itemIcon(e.item)}${e.count > 1 ? `<span class="n">${e.count}</span>` : ''}</div><div class="nm"><b class="r-${e.item.rarity}">${esc(e.item.name)}</b><span>${statLine(e.item) || esc(e.item.desc)}</span></div><div class="pr">${icon('coin')}${L.price(e.item.id, 'sell')}</div></div>`;
        }
      }
      html = `${this.head(shop?.name ?? 'Trade', true)}<div class="pn-tabs"><button class="${this.tab === 'buy' ? 'on' : ''}" data-a="tab" data-v="buy">Buy</button><button class="${this.tab === 'sell' ? 'on' : ''}" data-a="tab" data-v="sell">Sell</button></div>
        <div class="pn-body">${rows || '<div class="pn-empty">Nothing to trade.</div>'}</div><div class="pn-foot">${this.detail(this.tab)}</div>`;
    } else if (this.open === 'board') {
      const qs = L.bountyBoard();
      const rows = qs.map((q) => this.quest(q, 'board')).join('');
      html = `${this.head('Bounty Board')}<div class="pn-body">${rows || '<div class="pn-empty">Every hide on the board has been claimed. Come back tomorrow.</div>'}</div>`;
    } else if (this.open === 'quests') {
      const tabs = `<div class="pn-tabs"><button class="${this.tab === 'tales' ? 'on' : ''}" data-a="tab" data-v="tales">Tales</button>${this.d.song ? `<button class="${this.tab === 'song' ? 'on' : ''}" data-a="tab" data-v="song">Song</button>` : ''}<button class="${this.tab === 'lessons' ? 'on' : ''}" data-a="tab" data-v="lessons">Lessons</button></div>`;
      if (this.tab === 'song' && this.d.song) {
        // Saule's song (order 5.10): a verse a chapter done, a line a deed, the horse's firsts among them
        const rows = this.d.song().map((v) => `<div class="ls open"><div class="ls-h">${icon('star')}<b>${v.n <= 16 ? `${v.n}. ` : ''}${esc(v.title)}</b></div><div class="how">${v.verse.length ? `<p><i>${v.verse.map(esc).join('<br>')}</i></p>` : ''}${v.lines.map((l) => `<p>${esc(l)}</p>`).join('')}</div></div>`).join('');
        html = `${this.head('Journal')}${tabs}<div class="pn-body">${rows || '<div class="pn-empty">Saule has no verse of you yet. Ride, and give her one.</div>'}</div>`;
      } else if (this.tab === 'lessons') {
        const known = LESSONS.filter((l) => L.hasFlag('verb:' + l.id));
        const rows = known.map((l) => `<div class="ls${this.sel === l.id ? ' open' : ''}" data-a="lesson" data-v="${l.id}"><div class="ls-h">${icon(hasIcon(l.icon) ? l.icon : 'star')}<b>${esc(l.word)}</b></div>${this.sel === l.id ? `<div class="how"><p>${esc(l.what)}</p><dl><dt>Phone</dt><dd>${esc(l.touch)}</dd><dt>Keys</dt><dd>${esc(l.keys)}</dd><dt>Pad</dt><dd>${esc(l.pad)}</dd></dl></div>` : ''}</div>`).join('');
        html = `${this.head('Journal')}${tabs}<div class="pn-body">${rows || '<div class="pn-empty">Nothing learned yet. Every verb you use is written here.</div>'}<div class="ls-n">${known.length} of ${LESSONS.length} learned</div></div>`;
      } else {
        const act = L.active().slice().sort((a, b) => (L.data.quests[a.id].kind === 'main' ? -1 : 0) - (L.data.quests[b.id].kind === 'main' ? -1 : 0));
        const rows = act.map((p) => this.quest(L.data.quests[p.id], 'log')).join('');
        // what was said on the way, to hear again (order 4.1a), the latest first
        const heard = (this.d.heard?.() ?? []).slice().reverse();
        const said = heard.length ? `<div class="ls-n">Heard on the way</div>${heard.map((b) => `<div class="ls" data-a="replay" data-v="${esc(b.key)}"><div class="ls-h">${icon('talk')}<b>${esc(b.title)}</b><i style="font-size:12px;opacity:0.6">Chapter ${b.chapter}</i></div></div>`).join('')}` : '';
        html = `${this.head('Journal')}${tabs}<div class="pn-body">${rows || '<div class="pn-empty">No tasks. The steppe is wide: ride and listen.</div>'}${said}</div>`;
      }
    } else if (this.open === 'sheet') {
      const tabs = `<div class="pn-tabs"><button class="${this.tab === 'rider' ? 'on' : ''}" data-a="tab" data-v="rider">Rider</button><button class="${this.tab === 'horse' ? 'on' : ''}" data-a="tab" data-v="horse">Horse</button></div>`;
      html = `${this.head(this.tab === 'horse' ? 'The horse' : 'The rider')}${tabs}<div class="pn-body">${this.tab === 'horse' ? this.horseSheet() : this.riderSheet()}</div>`;
    } else if (this.open === 'map') {
      html = `${this.head('Nalati Grasslands')}<div class="mp-note">${this.d.pinAt?.() ? 'Tap the pin to take it up, or elsewhere to move it' : 'Tap the map to set a pin'}</div><div class="mp-wrap"><div class="mp"><canvas></canvas></div>${this.zoneProgress()}</div><div class="mp-leg"><span><i style="background:#ffd766;border-radius:2px;transform:rotate(45deg)"></i>Quest</span><span><i style="background:#fff"></i>You</span><span><i style="background:#8af09a"></i>Camp &amp; people</span><span><i style="background:#ffb07a"></i>Dangers</span><span><i style="background:#9ad0ff"></i>Vistas</span></div>`;
    } else if (this.open === 'pause') {
      const p = this.prefs;
      // a phone gets the thumbs' guide, never the key list (also before the first touch has landed)
      const thumbs = this.d.input.touch || (IS_TOUCH && this.root.dataset.wide !== '1');
      const range = (label: string, key: keyof Prefs, lo: number, hi: number, step: number): string =>
        `<div class="set"><label>${label}</label><input type="range" min="${lo}" max="${hi}" step="${step}" value="${Number(p[key]).toFixed(2)}" data-s="${key}" data-a="noop"></div>`;
      const tg = (label: string, act: string, on: boolean): string => `<div class="set"><label>${label}</label><button class="tg${on ? ' on' : ''}" data-a="${act}"></button></div>`;
      const seg = (label: string, act: string, now: string, opts: ReadonlyArray<readonly [string, string]>, wide = false): string =>
        `<div class="set${wide ? ' wide' : ''}"><label>${label}</label><div class="seg">${opts.map(([v, n]) => `<button class="${now === v ? 'on' : ''}" data-a="${act}" data-v="${v}">${n}</button>`).join('')}</div></div>`;
      const tabs = `<div class="pn-tabs">${([['play', 'Settings'], ['hands', 'Hands and screen'], ['keys', 'Keys']] as const).map(([v, n]) => `<button class="${this.ptab === v ? 'on' : ''}" data-a="ptab" data-v="${v}">${n}</button>`).join('')}</div>`;
      let body = '';
      if (this.ptab === 'hands') {
        body = seg('Button size', 'buttons', p.buttons, [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large']])
          + tg('Left-handed: the stick on the right, the buttons on the left', 'lefty', p.leftHanded)
          + seg('Text size', 'text', p.text, [['normal', 'Normal'], ['large', 'Large'], ['larger', 'Larger']])
          + tg('Shake the view at a blow or a fall', 'shake', p.shake)
          + (thumbs ? TOUCH_GUIDE : '');
      } else if (this.ptab === 'keys') {
        const I = this.d.input;
        // the mouse's strike and guard head the list, as rows the keys' own size: they were a clause at the foot of the
        // note under it, read after a scroll if at all (Gate 4, Codex B12)
        const mouse = ([['Strike; loose', 'Left mouse'], ['Guard; aim', 'Right mouse']] as const)
          .map(([w, k]) => `<div class="set kb"><label>${w}</label><span class="key fixed">${k}</span></div>`).join('');
        body = mouse + BINDABLE.map((b) => `<div class="set kb"><label>${b.word}</label><button class="key${this.listening === b.id ? ' on' : ''}" data-a="bind" data-v="${b.id}"${b.key === 'Escape' ? ' disabled' : ''}>${this.listening === b.id ? 'Press a key' : esc(I.binds[b.id] ? keyName(I.binds[b.id]) : 'none')}</button></div>`).join('')
          + `<div class="set-note">Click a key's button, then press the key you want. Esc keeps the old one. A key given to one thing is taken from any other.</div>`
          + `<div class="pn-btns"><button class="btn alt" data-a="keysback">Every key back where it began</button></div>`;
      } else {
        body = range('Look speed: touch', 'lookTouch', 0.4, 2.2, 0.05)
          + range('Look speed: mouse', 'lookMouse', 0.4, 2.2, 0.05)
          + range('Look speed: pad', 'lookPad', 0.4, 2.2, 0.05)
          + tg('Invert look up / down', 'inv', p.invert)
          + tg('Right-click aim: click to aim, click again to let go', 'aimtoggle', p.aimToggle)
          + range('Music', 'music', 0, 1, 0.02) + range('Sound', 'sound', 0, 1, 0.02) + range('Voices', 'voices', 0, 1, 0.02) + range('The world', 'world', 0, 1, 0.02)
          + seg('Graphics', 'gfx', this.gfx, [['auto', 'Auto'], ['phone', 'Light'], ['low', 'Smooth'], ['medium', 'Balanced'], ['high', 'Rich']], true)
          + `<div class="set-note">Trees and grass follow a new setting on the next start. Your place is kept: if a tree grows where you stood, you wake beside it.</div>`
          + `<div class="pn-btns"><button class="btn alt" data-a="savefile">Write the journey to a file</button><button class="btn alt" data-a="loadfile">Read a journey from a file</button></div>`
          + (this.fileNote ? `<div class="set-note">${esc(this.fileNote)}</div>` : '')
          // (the keys as they are now: on a Mac the dodge is V, not Ctrl, the key beside the Globe key; and as changed)
          + (thumbs ? TOUCH_GUIDE : `<div class="keys">${this.keysLine()}</div>`);
      }
      // Ride on and its fellows above the tabs: the settings grew past a phone's screen and put them under it
      // (V2-FINISH 9, B20: the pause was a settings form. On a wide screen it is two columns: who he is, what he is about
      // and the ways on down the left, and the settings to their right; a phone keeps the one column, ways first)
      const L = this.d.logic;
      const me = this.d.rider?.() ?? { name: calledName(L), title: 'Rider of Aq Bulaq, of the Kerey' };
      const qid = L.tracked ?? L.active()[0]?.id;
      const qd = qid ? L.data.quests[qid] : undefined;
      const qstep = qd ? qd.steps[L.active().find((a) => a.id === qid)?.step ?? 0] : undefined;
      const hs = this.d.horse?.() ?? null;
      const who = `<div class="ps-who"><b>${esc(me.name)}</b><i>${esc(me.title)}</i><span>Level ${L.level}</span></div>`
        + (qd ? `<div class="ps-now"><em>The tale you follow</em><b>${esc(qd.title)}</b>${qstep ? `<i>${esc(qstep.text)}</i>` : ''}</div>` : '')
        + (hs && hs.name ? `<div class="ps-now"><em>Your horse</em><b>${esc(hs.name)}</b>${hs.mood ? `<i>${esc(hs.mood)}</i>` : ''}</div>` : '');
      html = `${this.head('Rest a Moment')}<div class="ps"><div class="ps-rail">${who}<div class="pn-btns pn-main"><button class="btn" data-a="close">Ride on</button><button class="btn alt" data-a="save">Save now</button><button class="btn alt" data-a="unstuck">Unstuck</button>${this.d.photo ? '<button class="btn alt" data-a="photo">Photo mode</button>' : ''}${!thumbs && canFullscreen() ? `<button class="btn alt" data-a="full">${fullscreenOn() ? 'Leave full screen' : 'Full screen'}${this.d.input.keyFor('full') ? ` (${esc(this.d.input.keyFor('full'))})` : ''}</button>` : ''}</div></div><div class="ps-set">${tabs}<div class="pn-body">${body}
        <div class="pn-btns"><button class="btn red" data-a="wipe" data-v="0">Start a new journey</button></div></div></div></div>`;
    }
    pn.classList.toggle('yurt', this.open === 'yurt');
    pn.classList.toggle('pause', this.open === 'pause');
    pn.classList.toggle('map', this.open === 'map');
    pn.dataset.p = this.open;
    pn.innerHTML = `<div class="pn-sheet">${html}</div>`;
    const body = pn.querySelector('.pn-body') as HTMLElement | null;
    if (body) body.scrollTop = scroll;
    if (this.open === 'map') this.drawMap();
    this.dirty = false;
  }

  private riderSheet(): string {
    const L = this.d.logic;
    const st = L.stats();
    // what the camp calls you (order 5.8)
    const me = this.d.rider?.() ?? { name: calledName(L), title: 'Rider of Aq Bulaq, of the Kerey' };
    const xp = L.xpToNext > 0 ? Math.min(1, L.xp / L.xpToNext) : 1;
    const gear = SLOTS.slice(0, 6).map((s) => {
      const it = L.equipped(s);
      return `<div class="sh-g"><div class="it${it ? ' has r-' + it.rarity : ''}">${it ? itemIcon(it) : icon(SLOT_ICON[s])}</div><span>${esc(it ? it.name : SLOT_WORD[s])}</span></div>`;
    }).join('');
    return `<div class="sh-me"><b>${esc(me.name)}</b><i>${esc(me.title)}</i></div>
      <div class="sh-lv"><span>Level <b>${L.level}</b></span><span class="sh-xp"><i style="width:${(xp * 100).toFixed(1)}%"></i></span><span>${L.xp} / ${L.xpToNext}</span></div>
      <div class="sh-st"><span>Health<b>${st.maxHp}</b></span><span>Stamina<b>${st.maxStamina}</b></span><span>Attack<b>+${st.attack}</b></span><span>Armour<b>${Math.round(st.defense * 100)}%</b></span><span>Crit<b>${Math.round(st.crit * 100)}%</b></span><span>Tenge<b>${L.tenge}</b></span></div>
      <div class="sh-gear">${gear}</div>`;
  }

  private horseSheet(): string {
    const L = this.d.logic;
    const h = this.d.horse?.();
    if (!h) return '<div class="pn-empty sh-horse">No horse yet. Sarybai says there is one waiting for you.</div>';
    const top = Math.max(...h.gaits.map((g) => g[1]), 1);
    const tack = (['saddle', 'bridle', 'blanket'] as EquipSlot[]).map((s) => {
      const it = L.equipped(s);
      return `<div class="sh-g"><div class="it${it ? ' has r-' + it.rarity : ''}">${it ? itemIcon(it) : icon(SLOT_ICON[s])}</div><span>${esc(it ? it.name : SLOT_WORD[s])}</span></div>`;
    }).join('');
    return `<div class="sh-horse"><div class="sh-me"><b>${esc(h.name || 'Your horse')}</b><i>${esc(h.mood)}</i></div>
      <div class="sh-lv"><span>Wind</span><span class="sh-xp"><i style="width:${((h.wind / Math.max(1, h.maxWind)) * 100).toFixed(1)}%"></i></span><span>${Math.round(h.wind)} / ${Math.round(h.maxWind)}</span></div>
      <div class="sh-gaits">${h.gaits.map(([w, v]) => `<div><span>${esc(w)}</span><i><u style="width:${((v / top) * 100).toFixed(1)}%"></u></i><b>${(v * 3.6).toFixed(0)} km/h</b></div>`).join('')}</div>
      <div class="sh-gear">${tack}</div></div>`;
  }

  private quest(q: QuestDef, where: 'log' | 'board'): string {
    const L = this.d.logic;
    const r = q.reward;
    const kind = q.kind === 'main' ? 'Main Quest' : q.kind === 'bounty' ? 'Bounty' : q.kind === 'happening' ? 'Happening' : 'Side Quest';
    const tracked = L.tracked === q.id;
    const lines = where === 'log' ? L.objectiveLines(q.id).map((o) => `<div class="o${o.done ? ' done' : ''}">${esc(o.text)}${o.need > 1 ? `<em>${o.have}/${o.need}</em>` : ''}</div>`).join('') : '';
    const items = (r.items ?? []).map((i) => `<span class="r-${L.data.items[i.item]?.rarity ?? 'common'}">${(L.data.items[i.item] ? itemIcon(L.data.items[i.item]) : icon('bag'))}${esc(L.data.items[i.item]?.name ?? i.item)}</span>`).join('');
    const btn = where === 'board' ? `<button class="btn" data-a="accept" data-v="${q.id}">Take it</button>` : tracked ? '<button class="btn alt off">Tracking</button>' : `<button class="btn alt" data-a="track" data-v="${q.id}">Track</button>`;
    return `<div class="q${tracked ? ' trk' : ''}"><div class="k">${kind} · Level ${q.level}</div><h3>${esc(q.title)}</h3><p>${esc(q.summary)}</p>${lines}<div class="rw"><span>${icon('star')}${L.rewardXp(q.id)}</span><span>${icon('coin')}${r.tenge}</span>${items}${btn}</div></div>`;
  }

  private detail(mode: string): string {
    const L = this.d.logic;
    const it = this.sel ? L.data.items[this.sel] : undefined;
    if (!it) return '<div class="pn-empty" style="padding:18px 0">Choose something to look at it.</div>';
    const cur = it.slot ? L.equipped(it.slot) : undefined;
    const worn = cur?.id === it.id;
    let acts = '';
    if (mode === 'bag') {
      if (it.slot) acts = worn ? `<button class="btn alt" data-a="unequip" data-v="${it.slot}">Take off</button>` : `<button class="btn${(it.level ?? 0) > L.level ? ' off' : ''}" data-a="equip" data-v="${it.id}">${(it.level ?? 0) > L.level ? 'Needs level ' + it.level : 'Equip'}</button>`;
      else if (it.kind === 'consumable') acts = `<button class="btn" data-a="use" data-v="${it.id}">Use</button>`;
    } else if (mode === 'buy') {
      const price = L.price(it.id, 'buy');
      acts = `<button class="btn${price > L.tenge ? ' off' : ''}" data-a="buy" data-v="${it.id}">Buy · ${price}</button>`;
    } else if (mode === 'sell') {
      acts = `<button class="btn" data-a="sell" data-v="${it.id}">Sell · ${L.price(it.id, 'sell')}</button>`;
    }
    return `<div class="dt"><div class="it r-${it.rarity}">${itemIcon(it)}</div><div class="tx"><b class="r-${it.rarity}">${esc(it.name)}</b><div class="st">${statLine(it, worn ? undefined : cur)}</div><p>${esc(it.desc)}</p></div><div class="act">${acts}</div></div>`;
  }

  /** The struck yurt in the bag, and its pitching (order 5.8). */
  private carried(): string {
    const y = yurt(this.d.logic);
    if (!y.raised || y.at) return '';
    return `<div class="set-note">Your yurt is struck and tied behind the saddle.${this.yurtNote ? ' ' + esc(this.yurtNote) : ''}</div><div class="pn-btns"><button class="btn alt" data-a="pitch">Pitch your yurt here</button></div>`;
  }
  /** what the last pitch or strike said */
  private yurtNote = '';
  /** photo mode's bar shown (false: the screen is the picture alone, a corner tap brings it back) */
  private photoBar = true;
  private photoNote = '';

  /** Your yurt (order 5.8): the bed, the chest, the rack, the wall, and striking it. */
  private yurtBody(): string {
    const L = this.d.logic;
    const y = yurt(L);
    const row = (id: string, n: number, act: string, verb: string): string => {
      const it = L.data.items[id];
      if (!it) return '';
      return `<div class="it-row"><div class="it r-${it.rarity}">${itemIcon(it)}</div><div class="nm"><b class="r-${it.rarity}">${esc(it.name)}${n > 1 ? ' ×' + n : ''}</b><span>${statLine(it) || esc(it.desc)}</span></div><button class="btn alt" data-a="${act}" data-v="${id}">${verb}</button></div>`;
    };
    const bag = L.list();
    const sect = (title: string, body: string): string => `<div class="yt"><h4>${title}</h4>${body || '<div class="pn-empty">Nothing yet.</div>'}</div>`;
    const bed = `<div class="pn-btns"><button class="btn alt" data-a="sleep" data-v="dusk">Sleep until dusk</button><button class="btn alt" data-a="sleep" data-v="night">Sleep until night</button><button class="btn alt" data-a="sleep" data-v="dawn">Sleep until dawn</button></div>`;
    const chest = Object.entries(y.chest).map(([id, n]) => row(id, n, 'chest-take', 'Take')).join('')
      + bag.filter((e) => e.item.kind !== 'quest' && !SLOTS.some((s) => L.equipped(s)?.id === e.item.id && e.count <= 1)).map((e) => row(e.item.id, e.count, 'chest-put', 'Put in')).join('');
    const rack = y.rack.map((id) => row(id, 1, 'rack-take', 'Take down')).join('')
      + bag.filter((e) => e.item.kind === 'tack').map((e) => row(e.item.id, e.count, 'rack-hang', 'Hang')).join('');
    const wall = y.wall.map((id) => row(id, 1, 'wall-take', 'Take down')).join('')
      + bag.filter((e) => e.item.kind === 'trophy').map((e) => row(e.item.id, e.count, 'wall-hang', 'Hang')).join('');
    return sect('The bed', bed) + sect('The chest', chest) + sect('The rack', rack) + sect('The wall', wall)
      + `<div class="pn-btns"><button class="btn red" data-a="strike">Strike the yurt</button><button class="btn" data-a="close">Go out</button></div>`;
  }

  private act(a: string, v: string, el: HTMLElement): void {
    const L = this.d.logic;
    const D = this.d;
    switch (a) {
      case 'full':
        // (in the click's own event, the one the browser grants a full screen to; the label turns as it comes)
        toggleFullscreen();
        break;
      case 'photo':
        if (!D.photo) break;
        this.photoBar = true;
        this.photoNote = '';
        this.open = 'photo';
        D.photo.enter();
        D.sound('page');
        break;
      case 'phide':
        this.photoBar = false;
        break;
      case 'pshow':
        this.photoBar = true;
        break;
      case 'snap': {
        const ph = D.photo;
        if (!ph) break;
        // the bar is lifted for the frame, so the picture is the world alone
        this.pn.style.visibility = 'hidden';
        void ph.snap().then((blob) => {
          this.pn.style.visibility = '';
          if (!blob) {
            this.photoNote = 'The picture could not be taken';
            D.sound('deny');
          } else {
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            const t = new Date();
            link.download = `nalati-${t.toISOString().slice(0, 10)}-${String(t.getHours()).padStart(2, '0')}${String(t.getMinutes()).padStart(2, '0')}${String(t.getSeconds()).padStart(2, '0')}.png`;
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(link.href), 4000);
            this.photoNote = 'Saved: ' + link.download;
            D.sound('equip');
          }
          this.dirty = true;
        });
        break;
      }
      case 'sleep':
        this.close();
        D.rest?.(v as TimePhase);
        return;
      case 'chest-put':
      case 'chest-take':
      case 'rack-hang':
      case 'rack-take':
      case 'wall-hang':
      case 'wall-take': {
        const f = { 'chest-put': chestPut, 'chest-take': chestTake, 'rack-hang': rackHang, 'rack-take': rackTake, 'wall-hang': wallHang, 'wall-take': wallTake }[a];
        D.sound(f(L, v) ? 'equip' : 'deny');
        L.save();
        break;
      }
      case 'strike':
        if (strikeYurt(L)) {
          L.save();
          D.sound('equip');
          this.yurtNote = '';
          this.close();
          return;
        }
        D.sound('deny');
        break;
      case 'pitch': {
        const r = D.pitchHere?.() ?? { why: 'Not here' };
        if ('at' in r && pitchYurt(L, r.at)) {
          L.save();
          this.yurtNote = '';
          D.sound('equip');
          this.close();
          return;
        }
        this.yurtNote = 'why' in r ? r.why + '.' : '';
        D.sound('deny');
        break;
      }
      case 'close':
        this.close();
        return;
      case 'sel':
        this.sel = v;
        D.sound('tick');
        break;
      case 'lesson':
        this.sel = this.sel === v ? '' : v;
        D.sound('page');
        break;
      case 'replay':
        // a beat heard again (order 4.1a): the journal shuts and the talk is played over the world
        this.close();
        D.replay?.(v);
        return;
      case 'tab':
        this.tab = v;
        this.sel = '';
        D.sound('tick');
        break;
      case 'equip':
        D.sound(L.equip(v) ? 'equip' : 'deny');
        break;
      case 'unequip':
        D.sound(L.unequip(v as EquipSlot) ? 'equip' : 'deny');
        break;
      case 'use': {
        const eff = L.use(v);
        if (eff) D.onUse(eff);
        else D.sound('deny');
        if (L.count(v) <= 0) this.sel = '';
        break;
      }
      case 'buy': {
        const r = L.buy(D.director.shop?.npc ?? '', v);
        D.sound(r.ok ? 'buy' : 'deny');
        break;
      }
      case 'sell': {
        const r = L.sell(v);
        D.sound(r.ok ? 'buy' : 'deny');
        if (L.count(v) <= 0) this.sel = '';
        break;
      }
      case 'accept':
        D.sound(L.accept(v) ? 'equip' : 'deny');
        break;
      case 'track':
        L.track(v);
        D.sound('tick');
        break;
      case 'gfx':
        this.prefs.gfx = v as Gfx;
        D.setGraphics(this.gfx);
        this.saveSettings();
        D.sound('tick');
        break;
      case 'inv':
      case 'aimtoggle':
      case 'lefty':
      case 'shake': {
        const k = ({ inv: 'invert', aimtoggle: 'aimToggle', lefty: 'leftHanded', shake: 'shake' } as const)[a as 'inv' | 'aimtoggle' | 'lefty' | 'shake'];
        this.prefs[k] = !this.prefs[k];
        this.applySettings();
        this.saveSettings();
        D.sound('tick');
        break;
      }
      case 'buttons':
        this.prefs.buttons = v as Prefs['buttons'];
        this.applySettings();
        this.saveSettings();
        D.sound('tick');
        break;
      case 'text':
        this.prefs.text = v as Prefs['text'];
        this.applySettings();
        this.saveSettings();
        D.sound('tick');
        break;
      case 'ptab':
        this.ptab = v as 'play' | 'hands' | 'keys';
        this.listening = '';
        D.sound('page');
        break;
      case 'bind':
        this.listening = this.listening === v ? '' : v;
        D.sound('tick');
        break;
      case 'keysback':
        this.prefs.keys = {};
        this.listening = '';
        this.applySettings();
        this.saveSettings();
        D.sound('tick');
        break;
      case 'savefile': {
        const text = L.exportSave();
        if (text) {
          const link = document.createElement('a');
          link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
          link.download = `nalati-journey-${new Date().toISOString().slice(0, 10)}.json`;
          document.body.appendChild(link);
          link.click();
          link.remove();
          setTimeout(() => URL.revokeObjectURL(link.href), 4000);
          this.fileNote = 'Written: ' + link.download + '. Read it in any browser from this page.';
          D.sound('equip');
        } else {
          this.fileNote = 'Not written: this browser keeps nothing.';
          D.sound('deny');
        }
        break;
      }
      case 'loadfile':
        this.fileIn.click();
        break;
      case 'save':
        L.save();
        D.sound('equip');
        this.close();
        return;
      case 'unstuck':
        D.sound('tick');
        D.unstuck();
        return;
      case 'wipe':
        if (v === '0') {
          el.dataset.v = '1';
          el.textContent = 'Tap again to erase everything';
          return;
        }
        D.restart();
        return;
      case 'sugg':
        (this.pn.querySelector('.nmx input') as HTMLInputElement).value = v;
        D.sound('tick');
        return;
      case 'named': {
        const name = (this.pn.querySelector('.nmx input') as HTMLInputElement).value.trim().slice(0, 14) || 'Aqboz';
        const done = this.nameDone;
        this.nameDone = null;
        this.open = '';
        this.pn.classList.remove('on');
        this.pn.innerHTML = '';
        D.sound('equip');
        done?.(name);
        return;
      }
      default:
        return;
    }
    this.render();
  }

  /** How much of the zone the rider has seen and done: what the map is opened to find out. */
  private zoneProgress(): string {
    const L = this.d.logic;
    const quests = Object.values(L.data.quests);
    const done = (kind: string): [number, number] => {
      const l = quests.filter((q) => q.kind === kind);
      return [l.filter((q) => L.questState(q.id) === 'done').length, l.length];
    };
    const places = POIS.filter((p) => p.kind !== 'entrance');
    const total = (kind: string): number => PICKUPS.filter((p) => p.kind === kind).length;
    const rows: Array<[string, number, number]> = [
      ['Story', ...done('main')],
      ['Side quests', ...done('side')],
      ['Places found', places.filter((p) => p.known || L.isDiscovered(p.id)).length, places.length],
      ['Vistas', VISTAS.filter((v) => L.isDiscovered(v.poi)).length, VISTAS.length],
      ['Raider hoards', Math.min(L.pickupCount('cache'), total('cache')), total('cache')],
      ['Petroglyphs', Math.min(L.pickupCount('petroglyph'), total('petroglyph')), total('petroglyph')],
    ];
    const acts = Object.values(L.data.activities);
    const won = acts.filter((a) => L.medal(a.id) !== 'none').length;
    const all = rows.reduce((t, r) => t + r[1] / Math.max(1, r[2]), 0) + won / Math.max(1, acts.length);
    const pct = Math.round((all / (rows.length + 1)) * 100);
    const bars = rows
      .map(([name, have, need]) => `<div class="zp-r${have >= need ? ' full' : ''}"><span>${name}</span><b><i style="width:${Math.round((have / Math.max(1, need)) * 100)}%"></i></b><em>${have}/${need}</em></div>`)
      .join('');
    const pips = acts.map((a) => `<u class="${L.medal(a.id)}"></u>`).join('');
    return `<div class="zp"><div class="zp-h"><span>Zone completion</span><b>${pct}%</b></div>${bars}<div class="zp-r"><span>Medals</span><div class="zp-m">${pips}</div><em>${won}/${acts.length}</em></div></div>`;
  }

  private drawMap(): void {
    const cv = this.pn.querySelector('.mp canvas') as HTMLCanvasElement | null;
    if (!cv) return;
    this.drawMapBody(cv);
    const pin = this.d.pinAt?.();
    if (pin) {
      const ctx = cv.getContext('2d') as CanvasRenderingContext2D;
      const k = cv.width / 500, u = Math.min(2, window.devicePixelRatio || 1);
      const x = (pin.x + 250) * k, y = (pin.z + 250) * k;
      ctx.save();
      ctx.strokeStyle = 'rgba(16, 12, 8, 0.85)';
      ctx.lineWidth = 3.2 * u;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 14 * u); ctx.stroke();
      ctx.strokeStyle = '#e6c780';
      ctx.lineWidth = 1.4 * u;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 14 * u); ctx.stroke();
      ctx.fillStyle = '#e6c780';
      ctx.beginPath(); ctx.moveTo(x, y - 22 * u); ctx.lineTo(x + 5 * u, y - 17 * u); ctx.lineTo(x, y - 12 * u); ctx.lineTo(x - 5 * u, y - 17 * u); ctx.closePath();
      ctx.lineWidth = 1.4 * u; ctx.strokeStyle = 'rgba(16, 12, 8, 0.9)'; ctx.stroke(); ctx.fill();
      ctx.restore();
    }
  }

  private drawMapBody(cv: HTMLCanvasElement): void {
    const box = (cv.parentElement as HTMLElement).getBoundingClientRect();
    const size = Math.max(160, Math.floor(Math.min(box.width, box.height) - 20));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(size * dpr)) {
      cv.width = cv.height = Math.round(size * dpr);
      cv.style.width = cv.style.height = size + 'px';
    }
    const ctx = cv.getContext('2d') as CanvasRenderingContext2D;
    const W = cv.width;
    const k = W / 500;
    const img = this.d.map();
    ctx.fillStyle = '#26352c';
    ctx.fillRect(0, 0, W, W);
    if (img) ctx.drawImage(img, 0, 0, W, W);
    const L = this.d.logic;
    const u = dpr;
    const w = this.d.where();
    ctx.font = `600 ${10.5 * u}px "Avenir Next", system-ui, sans-serif`;
    // the marks first, every name after, each where it is inside the map and over no other name or mark (map-labels.ts)
    const marks: Box[] = [around((w.x + 250) * k, (w.z + 250) * k, 9 * u)];
    if (w.mark) marks.push(around((w.mark.x + 250) * k, (w.mark.z + 250) * k, 8 * u));
    const pin = this.d.pinAt?.();
    if (pin) marks.push({ x0: (pin.x + 250) * k - 6 * u, y0: (pin.z + 250) * k - 23 * u, x1: (pin.x + 250) * k + 6 * u, y1: (pin.z + 250) * k });
    const names: Array<{ text: string; x: number; y: number; first: boolean }> = [];
    for (const p of POIS) {
      if (!(p.known || L.isDiscovered(p.id))) continue;
      if (p.kind === 'entrance') continue;
      const x = (p.x + 250) * k;
      const y = (p.z + 250) * k;
      const c = p.kind === 'camp' || p.kind === 'npc' ? '#8af09a' : p.kind === 'den' || p.kind === 'arena' || p.kind === 'dungeon' ? '#ffb07a' : p.kind === 'vista' || p.kind === 'secret' ? '#9ad0ff' : '#fff6e0';
      ctx.fillStyle = c;
      ctx.strokeStyle = 'rgba(20,14,8,0.9)';
      ctx.lineWidth = 1.2 * u;
      ctx.beginPath();
      ctx.arc(x, y, 3 * u, 0, 6.283);
      ctx.fill();
      ctx.stroke();
      marks.push(around(x, y, 4 * u));
      if (p.r >= 8 || p.kind === 'camp' || p.kind === 'vista') names.push({ text: p.name, x, y, first: p.kind === 'camp' });
    }
    // the camps' names are placed first, then the larger places'
    names.sort((a, b) => Number(b.first) - Number(a.first));
    const lh = 12.5 * u;
    const spots = placeLabels(names.map((n) => ({ x: n.x, y: n.y, r: 3 * u, w: ctx.measureText(n.text).width + 2 * u, h: lh })), W, marks, 2 * u, 2 * u);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3 * u;
    names.forEach((n, i) => {
      const b = spots[i];
      if (!b) return;
      ctx.strokeStyle = 'rgba(16,12,8,0.8)';
      ctx.strokeText(n.text, b.x0 + u, (b.y0 + b.y1) / 2);
      ctx.fillStyle = '#fff6e0';
      ctx.fillText(n.text, b.x0 + u, (b.y0 + b.y1) / 2);
    });
    ctx.textBaseline = 'alphabetic';
    if (w.mark) {
      ctx.save();
      ctx.translate((w.mark.x + 250) * k, (w.mark.z + 250) * k);
      ctx.rotate(Math.PI / 4);
      const pulse = 1 + Math.sin(performance.now() / 260) * 0.14;
      const r = 5.5 * u * pulse;
      ctx.fillStyle = '#ffd766';
      ctx.strokeStyle = '#3a2408';
      ctx.lineWidth = 1.6 * u;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.strokeRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    }
    ctx.save();
    ctx.translate((w.x + 250) * k, (w.z + 250) * k);
    ctx.rotate(Math.PI - w.yaw);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#201408';
    ctx.lineWidth = 1.5 * u;
    ctx.beginPath();
    ctx.moveTo(0, -9 * u);
    ctx.lineTo(6.5 * u, 7 * u);
    ctx.lineTo(0, 3.5 * u);
    ctx.lineTo(-6.5 * u, 7 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  update(dt: number): void {
    const D = this.d.director;
    // the director opens trade and the board; we follow
    if (D.shop && this.open !== 'shop') this.show('shop');
    else if (!D.shop && this.open === 'shop') this.close();
    if (D.board && this.open !== 'board') this.show('board');
    else if (!D.board && this.open === 'board') this.close();
    this.syncTalk(dt);
    this.syncJob(dt);
    if (this.open === 'map') {
      this.mapT -= dt;
      if (this.mapT <= 0) {
        this.mapT = 0.1;
        this.drawMap();
      }
    } else if (this.dirty && this.open) this.render();
  }
}
