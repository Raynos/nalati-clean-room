// The panels in brass (order 4.7): the bag, the shop, the board, the journal,
// the map, the sheet, the pause and its settings, a talk and the naming, drawn
// in the quiet HUD's own tokens (css.ts): Brass's indigo paper (#131935), a
// brass hairline frame with the ram's horn (qoshqar muiz, the felt carpets'
// curl) at its corners and under each title, cream type, and no rounded
// plates. Laid over Menus' structure (src/ui/menus.ts), which keeps where
// things are; this sheet only changes what they are made of.

/** the ram's horn at a corner: a bracket whose inner arm curls back on itself, 30 units */
const CORNER = (rot: number): string =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 30'><g transform='rotate(${rot} 15 15)' fill='none' stroke='#e6c780' stroke-width='1.3' stroke-linecap='round'><path d='M2 28V9c0-4 3-7 7-7h19'/><path d='M7 28V15c0-4.500 3.500-8 8-8h13'/><path d='M7 15c0-3 2.200-5 5-5 2.200 0 3.600 1.500 3.600 3.300 0 1.500-1.100 2.600-2.500 2.600-1.100 0-1.900-.800-1.900-1.800'/></g></svg>`,
  )}")`;

/** the horns under a title: two curls back to back about a diamond, 72 by 12 */
const HORNS = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 72 12'><g fill='none' stroke='#e6c780' stroke-width='1.1' stroke-linecap='round'><path d='M0 6h22c4 0 6-4 9.500-4 2.400 0 3.600 1.600 3.600 3.200 0 1.400-1 2.400-2.200 2.400-1 0-1.700-.700-1.700-1.600'/><path d='M72 6H50c-4 0-6-4-9.500-4-2.400 0-3.600 1.600-3.600 3.200 0 1.400 1 2.400 2.200 2.400 1 0 1.700-.700 1.700-1.600'/></g><path d='M36 3.200l2.800 2.800L36 8.800 33.200 6z' fill='#e6c780'/></svg>`,
)}")`;

export const PANEL_CSS = `
.mn { --brass: #e6c780; --brass-d: #b8914a; --cream: #f8f1df; --ink: #131935; --veil: rgba(12, 14, 30, 0.34);
  --gold: var(--brass); --line: rgba(230, 199, 128, 0.26);
  --f-ui: "Optima", "Avenir Next", "Gill Sans", "Segoe UI", system-ui, sans-serif;
  --f-title: "Optima", "Avenir Next", "Gill Sans", "Segoe UI", system-ui, sans-serif;
  --ts: 0 1px 2px rgba(0, 0, 0, 0.9), 0 0 8px rgba(0, 0, 0, 0.55);
  font-family: var(--f-ui); color: var(--cream); }

/* ---- the sheet: indigo paper in a brass hairline, the horns at its corners */
.mn .pn { background: rgba(8, 10, 24, 0.5); }
.mn .pn-sheet { background: linear-gradient(rgba(21, 27, 58, 0.95), rgba(13, 17, 38, 0.97)); border: 0; border-radius: 0;
  box-shadow: inset 0 0 0 1px rgba(230, 199, 128, 0.7), inset 0 0 0 5px rgba(19, 25, 53, 0.9), inset 0 0 0 6px rgba(230, 199, 128, 0.22), 0 18px 50px rgba(0, 0, 0, 0.6); }
.mn .pn-sheet::before { content: ""; position: absolute; inset: 9px; pointer-events: none; z-index: 2;
  background: ${CORNER(0)} left top / 30px no-repeat, ${CORNER(90)} right top / 30px no-repeat, ${CORNER(180)} right bottom / 30px no-repeat, ${CORNER(270)} left bottom / 30px no-repeat; opacity: 0.9; }
.mn .pn-head { position: relative; flex-direction: row; justify-content: center; padding: 22px 56px 22px; border-bottom: 0; }
.mn .pn-head::after { content: ""; position: absolute; left: 50%; bottom: 6px; width: 72px; height: 12px; margin-left: -36px; background: ${HORNS} center / contain no-repeat; }
.mn .pn-head h2 { flex: none; font: 600 15px/1 var(--f-title); letter-spacing: 0.34em; text-indent: 0.34em; text-transform: uppercase; color: var(--brass); text-align: center; }
.mn .pn-head .coin { position: absolute; left: 26px; top: 50%; transform: translateY(-50%); color: var(--cream); font: 600 13px/1 var(--f-num); letter-spacing: 0.08em; }
.mn .pn-head .coin .ic { color: var(--brass); }
.mn .pn-x { position: absolute; right: 16px; top: 50%; transform: translateY(-50%); background: transparent; color: var(--cream); font-size: 15px; }
.mn .pn-x::after { content: ""; position: absolute; inset: 12px; transform: rotate(45deg); border: 1.200px solid var(--brass); z-index: -1; }
.mn .pn-tabs { gap: 0; padding: 0 22px; border-bottom: 1px solid var(--line); }
.mn .pn-tabs button { border-radius: 0; padding: 11px 4px 10px; font: 600 11px/1 var(--f-ui); letter-spacing: 0.22em; text-transform: uppercase; color: rgba(248, 241, 223, 0.6); background: none; border-bottom: 1px solid transparent; margin-bottom: -1px; }
.mn .pn-tabs button.on { color: var(--cream); background: none; border-bottom-color: var(--brass); }
.mn .pn-body { padding: 12px 22px 14px; }
.mn .pn-foot { border-top: 1px solid var(--line); background: rgba(8, 10, 24, 0.35); padding: 12px 22px 16px; }
.mn .pn-empty { color: rgba(248, 241, 223, 0.6); font-style: italic; }

/* ---- things: a square in a hairline, its kind told by the colour of the line */
.mn .it { border-radius: 0; background: rgba(248, 241, 223, 0.035); border: 1px solid rgba(230, 199, 128, 0.22); color: var(--cream); }
.mn .it.sel { border-color: var(--brass); box-shadow: inset 0 0 0 1px var(--brass), inset 0 0 18px rgba(230, 199, 128, 0.18); }
.mn .it .item-ic { width: 78%; height: 78%; }
.mn .it-row { border-radius: 0; border: 0; border-bottom: 1px solid rgba(230, 199, 128, 0.12); padding: 8px 2px; }
.mn .it-row + .it-row { margin-top: 0; }
.mn .it-row.sel { background: rgba(230, 199, 128, 0.08); box-shadow: inset 2px 0 0 var(--brass); }
.mn .it-row .nm b { font-weight: 600; letter-spacing: 0.02em; }
.mn .it-row .nm span { color: rgba(248, 241, 223, 0.62); }
.mn .it-row .pr { color: var(--brass); }
.mn .gear .it { border-style: solid; border-color: rgba(230, 199, 128, 0.14); color: rgba(230, 199, 128, 0.3); }
.mn .gear .it.has { border-color: rgba(230, 199, 128, 0.45); }
.mn .stats { color: rgba(248, 241, 223, 0.7); letter-spacing: 0.06em; }
.mn .stats b { color: var(--brass); }
.mn .dt .tx b { font: 600 16px/1.2 var(--f-title); letter-spacing: 0.06em; }
.mn .dt .tx .st { color: var(--brass); }
.mn .dt .tx p { color: rgba(248, 241, 223, 0.62); }

/* ---- buttons: the one that does it is brass; the rest are a hairline */
.mn .btn { border-radius: 0; background: linear-gradient(#ecd08e, #c49c52); color: var(--ink) !important; font: 700 11.500px/1 var(--f-ui); letter-spacing: 0.2em; text-transform: uppercase; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.4); display: inline-flex; align-items: center; justify-content: center; }
.mn .btn.alt, .mn .btn.off { background: var(--veil); color: var(--cream) !important; box-shadow: inset 0 0 0 1px rgba(230, 199, 128, 0.6); }
.mn .btn.off { opacity: 0.55; }
.mn .btn.red { background: var(--veil); color: #f2a08e !important; box-shadow: inset 0 0 0 1px rgba(226, 87, 63, 0.75); }

/* ---- tales: no cards, a hairline between, the tracked one marked by a diamond */
.mn .q { border-radius: 0; border: 0; border-bottom: 1px solid rgba(230, 199, 128, 0.16); background: none; padding: 12px 2px 14px 18px; position: relative; }
.mn .q + .q { margin-top: 0; }
.mn .q.trk { background: rgba(230, 199, 128, 0.05); }
.mn .q.trk::before { content: ""; position: absolute; left: 3px; top: 17px; width: 7px; height: 7px; transform: rotate(45deg); background: var(--brass); }
.mn .q .k { letter-spacing: 0.26em; color: var(--brass); }
.mn .q h3 { font: 600 17px/1.2 var(--f-title); letter-spacing: 0.04em; color: var(--cream); }
.mn .q p { color: rgba(248, 241, 223, 0.7); }
.mn .q .rw { color: var(--brass); }

/* ---- the map: the painting in a brass hairline */
.mn .mp canvas { border-radius: 0; border: 1px solid var(--brass); box-shadow: 0 0 0 4px rgba(19, 25, 53, 0.9), 0 0 0 5px rgba(230, 199, 128, 0.3), 0 8px 24px rgba(0, 0, 0, 0.5); }
.mn .zp-h { letter-spacing: 0.24em; color: var(--brass); border-bottom-color: var(--line); }
.mn .zp-h b { color: var(--cream); }
.mn .zp-r > b { border-radius: 0; height: 3px; background: rgba(248, 241, 223, 0.12); }
.mn .zp-r > b i { border-radius: 0; background: var(--brass); }
.mn .zp-r.full > b i { background: var(--cream); }
.mn .mp-leg { color: rgba(248, 241, 223, 0.75); border-top-color: var(--line); padding-left: 22px; padding-right: 22px; }

/* ---- settings */
.mn .set { border-bottom-color: rgba(230, 199, 128, 0.12); }
.mn .set label { font-weight: 500; letter-spacing: 0.02em; }
.mn .set input[type=range] { accent-color: var(--brass); }
.mn .set .tg { border-radius: 0; background: var(--veil); box-shadow: inset 0 0 0 1px rgba(230, 199, 128, 0.6); }
.mn .set .tg::after { border-radius: 0; background: rgba(248, 241, 223, 0.7); transform: scale(0.62) rotate(45deg); }
.mn .set .tg.on { background: rgba(230, 199, 128, 0.25); }
.mn .set .tg.on::after { background: var(--brass); transform: translateX(22px) scale(0.62) rotate(45deg); }
.mn .set .seg { border-radius: 0; border-color: rgba(230, 199, 128, 0.5); }
.mn .set .seg button { background: none; color: rgba(248, 241, 223, 0.7); border-right-color: rgba(230, 199, 128, 0.3); letter-spacing: 0.06em; }
.mn .set .seg button.on { background: linear-gradient(#ecd08e, #c49c52); color: var(--ink); }
.mn .thumbs .ic { border-radius: 0; transform: rotate(45deg); background: var(--veil); box-shadow: inset 0 0 0 1px var(--brass); }
.mn .thumbs .ic > * { transform: rotate(-45deg); }
.mn .keys kbd, .mn kbd { border-radius: 0; background: none; box-shadow: inset 0 0 0 1px rgba(230, 199, 128, 0.6); color: var(--cream); }

/* ---- a talk: the speaker's name in brass capitals over a hairline, the answers as brass-ruled lines */
.mn .tk::before { background: linear-gradient(rgba(10, 12, 28, 0), rgba(10, 12, 28, 0.8) 42%, rgba(10, 12, 28, 0.94)); }
.mn .tk-who b { font: 600 15px/1 var(--f-title); letter-spacing: 0.3em; text-transform: uppercase; color: var(--brass); text-shadow: var(--ts); }
.mn .tk-who i { color: rgba(248, 241, 223, 0.7); letter-spacing: 0.22em; }
.mn .tk-rule { height: 12px; background: ${HORNS} left center / 72px 12px no-repeat, linear-gradient(90deg, var(--brass), rgba(230, 199, 128, 0)) 80px center / calc(100% - 80px) 1px no-repeat; opacity: 0.9; }
.mn .tk-line { font: 500 16px/1.5 var(--f-ui); color: var(--cream); }
.mn .tk-opts button { border-radius: 0; background: var(--veil); border: 0; border-bottom: 1px solid rgba(230, 199, 128, 0.5); font-weight: 500; letter-spacing: 0.02em; }
.mn .tk-opts button .ic { color: var(--brass); }
.mn .tk-opts button.accept, .mn .tk-opts button.turnin { background: rgba(230, 199, 128, 0.14); border-bottom-color: var(--brass); color: var(--cream); box-shadow: inset 2px 0 0 var(--brass); }
.mn .tk-next { color: var(--brass); }
/* a phone on its side: the dark under a talk's words was 250 px of a 402 px screen and stood on the horse's legs and
   the speakers' feet. It is the card's own share of the picture, and the name and calling are one row */
@media (orientation: landscape) and (max-height: 599px) {
  .mn .tk::before { height: 42%; min-height: 0; background: linear-gradient(rgba(10, 12, 28, 0), rgba(10, 12, 28, 0.66) 46%, rgba(10, 12, 28, 0.92)); }
  .mn .tk .tk-who { flex-direction: row; align-items: baseline; gap: 10px; margin-bottom: 4px; }
  .mn .tk .tk-line { min-height: 48px; }
}
/* a wide screen's talk card: the words larger, and the dark under them a third of the picture and thinner (the first
   talk in the game stood its people over near-black 414 px deep at 1440 by 900, the words 17 px in it) */
@media (min-width: 900px) and (min-height: 600px) {
  .mn .tk { padding-bottom: 36px; }
  .mn .tk::before { height: 34%; min-height: 230px; background: linear-gradient(rgba(10, 12, 28, 0), rgba(10, 12, 28, 0.6) 48%, rgba(10, 12, 28, 0.9)); }
  .mn .tk .tk-box { max-width: 780px; }
  .mn .tk .tk-who b { font-size: 17px; }
  .mn[data-wide="1"] .tk .tk-line { font-size: 20px; line-height: 1.5; min-height: 62px; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9), 0 0 12px rgba(10, 12, 28, 0.6); }
  .mn .tk .tk-opts button { font-size: 16px; }
}

/* ---- the naming */
.mn .nmx p { color: rgba(248, 241, 223, 0.75); }
.mn .nmx input { border-radius: 0; background: rgba(8, 10, 24, 0.45); border: 0; border-bottom: 1px solid var(--brass); font: 600 22px/1.2 var(--f-title); letter-spacing: 0.12em; color: var(--cream); }
.mn .nmx .sg button { border-radius: 0; background: var(--veil); border: 0; box-shadow: inset 0 0 0 1px rgba(230, 199, 128, 0.45); }


/* ---- the sheet: the rider, then his horse */
.mn .sh-me { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 6px 0 14px; text-align: center; }
.mn .sh-me b { font: 600 20px/1.1 var(--f-title); letter-spacing: 0.08em; color: var(--cream); }
.mn .sh-me i { font: 600 10.500px/1 var(--f-ui); font-style: normal; letter-spacing: 0.24em; text-transform: uppercase; color: var(--brass); }
.mn .sh-lv { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 12px; padding: 8px 0; font: 600 12px/1 var(--f-ui); letter-spacing: 0.08em; color: rgba(248, 241, 223, 0.8); }
.mn .sh-lv b { font: 700 16px/1 var(--f-num); color: var(--brass); margin-left: 4px; }
.mn .sh-xp { height: 3px; background: rgba(248, 241, 223, 0.12); box-shadow: 0 0 0 1px rgba(230, 199, 128, 0.3); }
.mn .sh-xp i { display: block; height: 100%; background: var(--brass); }
.mn .sh-st { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1px; margin: 10px 0 16px; background: rgba(230, 199, 128, 0.18); border: 1px solid rgba(230, 199, 128, 0.18); }
.mn .sh-st span { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 10px 4px; background: rgba(15, 19, 42, 0.96); font: 600 10px/1 var(--f-ui); letter-spacing: 0.2em; text-transform: uppercase; color: rgba(248, 241, 223, 0.65); }
.mn .sh-st b { font: 700 18px/1 var(--f-num); letter-spacing: 0.02em; color: var(--cream); }
.mn .sh-gear { display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 10px 8px; }
.mn .sh-g { display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center; font-size: 11.500px; color: rgba(248, 241, 223, 0.75); }
.mn .sh-g .it { width: 52px; font-size: 26px; }
.mn .sh-gaits { display: grid; gap: 9px; margin: 8px 0 18px; }
.mn .sh-gaits div { display: grid; grid-template-columns: 70px 1fr 64px; align-items: center; gap: 10px; font: 600 11px/1 var(--f-ui); letter-spacing: 0.16em; text-transform: uppercase; color: rgba(248, 241, 223, 0.8); }
.mn .sh-gaits i { height: 3px; background: rgba(248, 241, 223, 0.12); }
.mn .sh-gaits u { display: block; height: 100%; background: var(--brass); }
.mn .sh-gaits b { font: 700 13px/1 var(--f-num); letter-spacing: 0.02em; text-align: right; color: var(--cream); }

/* ---- the lessons: one verb a line, opened to read how it is done */
.mn .ls { border-bottom: 1px solid rgba(230, 199, 128, 0.14); cursor: pointer; }
.mn .ls-h { display: flex; align-items: center; gap: 12px; padding: 11px 2px; min-height: 44px; }
.mn .ls-h .ic { font-size: 18px; color: var(--brass); flex: none; }
.mn .ls-h b { font-weight: 600; letter-spacing: 0.04em; }
.mn .ls-h::after { content: ""; margin-left: auto; width: 6px; height: 6px; border-right: 1.200px solid var(--brass); border-bottom: 1.200px solid var(--brass); transform: rotate(45deg); transition: transform 0.15s; }
.mn .ls.open .ls-h::after { transform: rotate(-135deg); }
.mn .ls .how { padding: 0 2px 14px 30px; }
.mn .ls .how p { margin: 0 0 10px; color: rgba(248, 241, 223, 0.85); }
.mn .ls .how dl { display: grid; grid-template-columns: 56px 1fr; gap: 6px 10px; margin: 0; font-size: 12.500px; }
.mn .ls .how dt { font: 700 9.500px/1.6 var(--f-ui); letter-spacing: 0.22em; text-transform: uppercase; color: var(--brass); }
.mn .ls .how dd { margin: 0; color: rgba(248, 241, 223, 0.75); }
.mn .ls-n { padding: 14px 0 4px; text-align: center; font: 600 10px/1 var(--f-ui); letter-spacing: 0.24em; text-transform: uppercase; color: rgba(230, 199, 128, 0.7); }

/* ---- the map's word on the pin */
.mn .mp-note { flex: none; text-align: center; font: 600 10px/1 var(--f-ui); letter-spacing: 0.22em; text-transform: uppercase; color: rgba(230, 199, 128, 0.8); padding: 2px 0 0; }

/* ---- a job's card: offered over the talk, or paid over the picture */
.mn .job { position: absolute; left: 50%; top: calc(var(--st) + 12%); width: min(360px, calc(100% - 40px)); transform: translate(-50%, 8px); opacity: 0; pointer-events: none; transition: opacity 0.25s, transform 0.25s;
  padding: 22px 24px 18px; text-align: center; background: linear-gradient(rgba(21, 27, 58, 0.95), rgba(13, 17, 38, 0.97));
  box-shadow: inset 0 0 0 1px rgba(230, 199, 128, 0.7), inset 0 0 0 5px rgba(19, 25, 53, 0.9), inset 0 0 0 6px rgba(230, 199, 128, 0.22), 0 14px 40px rgba(0, 0, 0, 0.55); }
.mn .job.on { opacity: 1; transform: translate(-50%, 0); pointer-events: auto; }
.mn .job::before { content: ""; position: absolute; inset: 9px; pointer-events: none; background: ${CORNER(0)} left top / 24px no-repeat, ${CORNER(90)} right top / 24px no-repeat, ${CORNER(180)} right bottom / 24px no-repeat, ${CORNER(270)} left bottom / 24px no-repeat; }
.mn .job-k { font: 700 10px/1 var(--f-ui); letter-spacing: 0.3em; text-transform: uppercase; color: var(--brass); }
.mn .job h3 { margin: 10px 0 14px; padding-bottom: 16px; font: 600 19px/1.2 var(--f-title); letter-spacing: 0.06em; color: var(--cream); background: ${HORNS} center bottom / 72px 12px no-repeat; }
.mn .job p { margin: 0 0 12px; font-size: 13px; color: rgba(248, 241, 223, 0.8); }
.mn .job-rw { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px 16px; font: 600 13px/1 var(--f-num); color: var(--brass); }
.mn .job-rw span { display: flex; align-items: center; gap: 5px; color: var(--cream); }
.mn .job-rw .ic { color: var(--brass); font-size: 15px; }
.mn .job-rw em { font-style: normal; letter-spacing: 0.14em; text-transform: uppercase; font-size: 10.500px; align-self: center; }
.mn .job-b { display: flex; gap: 10px; justify-content: center; margin-top: 16px; }
.mn .job-b .btn { flex: 1; max-width: 150px; }
.mn .job.paid h3 { margin-bottom: 12px; }
/* (the card has its slot in the HUD's top stack, on a phone on its side too: src/ui/screen/quiet.ts stack) */

/* ---- the race and kokpar (src/play/ridingviews.ts) and the card after a fall (src/ui/front.ts), in brass: their own
   structure kept, their plates and gold gone (these rules sit in the panels' sheet, which the page holds once) */
.rd { --brass: #e6c780; --cream: #f8f1df; --f-ui: "Optima", "Avenir Next", "Gill Sans", "Segoe UI", system-ui, sans-serif; font-family: var(--f-ui); }
/* (the race's readout stands in the way's place, type on the picture as the way's is: no veil over the course, Gate 4 B21) */
.rd .rd-top { border-radius: 0; background: none; border: 0; border-bottom: 1px solid var(--brass); padding: 2px 14px 6px;
  text-shadow: 0 1px 2px #000, 0 0 5px rgba(0, 0, 0, 0.85), 0 0 14px rgba(0, 0, 0, 0.6); }
/* on a wide screen the middle third is a column: the readout takes the way's corner, top left, as the way does there */
#ui:has(> .qh[data-layout="desktop"]) .rd > .rd-top { left: 30px; top: 26px; transform: none; text-align: left; }
#ui:has(> .qh[data-layout="landscape"]) .rd > .rd-top { left: max(env(safe-area-inset-left, 0px), 18px); top: 16px; transform: none; text-align: left; }
.rd .rd-top .big { color: var(--cream); }
.rd .rd-top .sub { color: var(--brass); letter-spacing: 0.24em; font-size: 10.500px; }
.rd .rd-count { font-family: var(--f-ui); font-weight: 600; color: var(--cream); text-shadow: 0 2px 10px rgba(0, 0, 0, 0.7); }
.rd .rd-count::after { content: ""; display: block; width: 120px; height: 12px; margin: 12px auto 0; background: center / contain no-repeat url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 72 12'%3E%3Cpath d='M0 6h28M44 6h28' stroke='%23e6c780' stroke-width='1.1'/%3E%3Cpath d='M36 1.500l4.500 4.500L36 10.500 31.500 6z' fill='%23e6c780'/%3E%3C/svg%3E"); }
.rd .rd-bal .bar, .rd .rd-tug .bar, .rd .rd-bal .trust { border-radius: 0; box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.6), 0 0 0 2px rgba(230, 199, 128, 0.55); }
.rd .rd-bal .pin { border-radius: 0; transform: rotate(45deg); width: 10px; margin-left: -5px; top: 3px; bottom: auto; height: 10px; background: var(--cream); }
.rd .rd-bal .hint, .rd .rd-bal .lbl { color: var(--brass); }
.rd .rd-card { border-radius: 0; border: 0; background: linear-gradient(rgba(21, 27, 58, 0.95), rgba(13, 17, 38, 0.97));
  box-shadow: inset 0 0 0 1px rgba(230, 199, 128, 0.7), inset 0 0 0 5px rgba(19, 25, 53, 0.9), inset 0 0 0 6px rgba(230, 199, 128, 0.22), 0 14px 40px rgba(0, 0, 0, 0.55); }
.rd .rd-card .k { color: var(--brass); }
.rd .rd-card .m { border-radius: 0; transform: rotate(45deg); width: 50px; height: 50px; margin: 18px auto 16px; }
.rd .rd-card .t { font-family: var(--f-ui); letter-spacing: 0.06em; color: var(--cream); }
.fr .fr-dead { background: radial-gradient(ellipse at 50% 46%, rgba(19, 25, 53, 0.3) 0%, rgba(10, 12, 28, 0.88) 78%); }
.fr .fr-dead .kick { color: #e6c780; font-family: "Optima", "Avenir Next", system-ui, sans-serif; }
.fr .fr-dead h1 { font-family: "Optima", "Avenir Next", "Gill Sans", system-ui, sans-serif; font-weight: 600; letter-spacing: 0.3em; text-indent: 0.3em; text-transform: uppercase; font-size: 30px; color: #f8f1df; }
.fr .fr-dead p { font-family: "Optima", "Avenir Next", system-ui, sans-serif; font-style: normal; color: rgba(248, 241, 223, 0.85); }
.fr .fr-dead .rule { width: 120px; height: 12px; background: ${HORNS} center / 72px 12px no-repeat, linear-gradient(90deg, transparent, #e6c780 30%, #e6c780 70%, transparent) center / 100% 1px no-repeat; }
.fr .fr-dead .rule::after { display: none; }
/* ---- the pause (V2-FINISH 9, B20): on a wide screen who he is, the tale he follows and the ways on are a column down
   the left, and the settings are beside them; a phone keeps its one column, the ways on first */
.mn .ps { flex: 1; min-height: 0; display: flex; flex-direction: column; margin-bottom: 26px; }
.mn .ps-rail { flex: none; display: flex; flex-direction: column; }
.mn .ps-set { flex: 1; min-height: 0; min-width: 0; display: flex; flex-direction: column; }
.mn .ps-who, .mn .ps-now { display: none; }
@media (min-width: 900px) and (min-height: 600px) {
  .mn .pn.pause { background: linear-gradient(90deg, rgba(8, 10, 24, 0.62), rgba(8, 10, 24, 0.3)); backdrop-filter: blur(3px); -webkit-backdrop-filter: blur(3px); }
  .mn .pn.pause .pn-sheet { max-width: 1060px; }
  .mn .ps { flex-direction: row; border-top: 1px solid var(--line); margin: 0 10px 10px; }
  .mn .ps-rail { width: 320px; box-sizing: border-box; padding: 26px 28px 24px; border-right: 1px solid var(--line); background: rgba(8, 10, 24, 0.28); }
  .mn .ps-who { display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; }
  .mn .ps-who b { font: 600 24px/1.1 var(--f-title); letter-spacing: 0.08em; color: var(--cream); }
  .mn .ps-who i { font: 600 10px/1.4 var(--f-ui); font-style: normal; letter-spacing: 0.24em; text-transform: uppercase; color: var(--brass); }
  .mn .ps-who span { margin-top: 2px; font: 600 11px/1 var(--f-ui); letter-spacing: 0.2em; text-transform: uppercase; color: rgba(248, 241, 223, 0.66); }
  .mn .ps-now { display: flex; flex-direction: column; gap: 8px; margin-top: 22px; padding-top: 22px; border-top: 1px solid var(--line); text-align: center; }
  .mn .ps-now em { font: 600 9.500px/1 var(--f-ui); font-style: normal; letter-spacing: 0.28em; text-transform: uppercase; color: var(--brass); }
  .mn .ps-now b { font: 600 18px/1.2 var(--f-title); letter-spacing: 0.04em; color: var(--cream); }
  .mn .ps-now i { font: italic 400 14px/1.45 var(--f-title); color: rgba(248, 241, 223, 0.82); }
  .mn .ps-rail .pn-btns.pn-main { flex-direction: column; flex-wrap: nowrap; gap: 9px; margin: auto 0 0; padding-top: 26px; }
  .mn .ps-rail .pn-main .btn { flex: none; padding: 14px 8px; font-size: 11.500px; }
  .mn .ps-rail .pn-main .btn:first-child { padding: 19px 8px; font-size: 14px; margin-bottom: 9px; }
  .mn .ps-set .pn-tabs { padding: 6px 22px 0; }
}
/* a phone on its side: the ways on are a column down the left and the settings have the sheet's height beside them
   (under the ways on they had 145 px of a 402 px screen, three rows) */
@media (orientation: landscape) and (max-height: 599px) and (min-width: 640px) {
  .mn .ps { flex-direction: row; margin-bottom: 0; border-top: 1px solid var(--line); }
  .mn .ps-rail { width: 224px; box-sizing: border-box; padding: 8px 12px 10px; border-right: 1px solid var(--line); justify-content: center; }
  .mn .ps-rail .pn-btns.pn-main { flex-direction: column; flex-wrap: nowrap; gap: 6px; margin: 0; }
  .mn .ps-rail .pn-main .btn { flex: none; padding: 10px 6px; font-size: 10.500px; }
  .mn .ps-rail .pn-main .btn:first-child { padding: 13px 6px; font-size: 12.500px; }
}
/* ---- the bag, the journal and the sheet on a wide screen are as tall as what is in them, from the same top (a
   journal of one tale and a bag of two things were each a sheet 810 px deep, nine tenths of it empty) */
@media (min-width: 900px) and (min-height: 600px) {
  .mn .pn[data-p="bag"].on, .mn .pn[data-p="quests"].on, .mn .pn[data-p="sheet"].on { align-items: flex-start; }
  .mn .pn[data-p="bag"] .pn-sheet, .mn .pn[data-p="quests"] .pn-sheet, .mn .pn[data-p="sheet"] .pn-sheet { flex: 0 1 760px; margin-top: 9vh; margin-bottom: 0; min-height: 440px; max-height: calc(100% - 14vh); }
}
/* ---- the map on a wide screen: the map is the sheet's height and the zone's tally stands beside it (it was a 450 px
   square over seven bars, in a sheet two thirds empty) */
@media (min-width: 900px) and (min-height: 600px) {
  .mn .pn.map .pn-sheet { max-width: 1080px; }
  .mn .pn.map .mp-wrap { flex-direction: row; align-items: stretch; }
  .mn .pn.map .mp { padding: 12px 14px 14px 26px; }
  .mn .pn.map .zp { width: 300px; box-sizing: border-box; align-content: center; gap: 14px; padding: 8px 30px 8px 12px; }
  .mn .pn.map .zp-r { grid-template-columns: 96px minmax(0, 1fr) 40px; }
}
/* ---- the settings (order 4.7a): the pages' rows, the keys, and the text size on every panel's words */
.mn .pn-body, .mn .pn-tabs { zoom: var(--text-scale, 1); }
.mn .set.kb { padding: 5px 0; }
.mn .set .key { min-width: 120px; padding: 7px 12px; font: 600 11px/1 var(--f-ui); letter-spacing: 0.12em; text-transform: uppercase; color: var(--cream); background: rgba(248, 241, 223, 0.06); border: 1px solid var(--line); border-radius: 3px; }
.mn .set .key.on { border-color: var(--brass); color: var(--brass); }
.mn .set .key:disabled { opacity: 0.45; }
/* the mouse's two, which no key changes: read as plainly as the keys, not greyed as Esc is (Gate 4, Codex B12) */
.mn .set .key.fixed { display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box; border-color: rgba(230, 199, 128, 0.35); background: none; }
.mn .set-note { margin: 6px 0 10px; font: 400 13px/1.45 var(--f-ui); color: rgba(248, 241, 223, 0.82); }
/* a row whose choices are many (Graphics): its name above, its choices the row's whole width, where five crowded
   beside the name and Smooth met Balanced at a phone's width (Gate 4, Codex B20) */
.mn .set.wide { flex-wrap: wrap; row-gap: 8px; }
.mn .set.wide label { flex: 1 1 100%; }
.mn .set.wide .seg { flex: 1 1 100%; }
.mn .set.wide .seg button { padding: 9px 4px; letter-spacing: 0.03em; }
/* a list that runs on fades at the edge it runs past, so a row cut there reads as more below (or above), not as
   covered; with nothing under it the body ends clear of the sheet's horns (Gate 4, Codex B20 shop, keys) */
.mn .pn-body { --fade-b: 22px; -webkit-mask-image: linear-gradient(transparent, #000 12px, #000 calc(100% - var(--fade-b)), transparent); mask-image: linear-gradient(transparent, #000 12px, #000 calc(100% - var(--fade-b)), transparent); }
.mn .pn-body:last-child { --fade-b: 40px; padding-bottom: 44px; }
.mn .it-row .nm span { color: rgba(248, 241, 223, 0.8); }
.mn .pn-foot .pn-empty { color: rgba(248, 241, 223, 0.78); }
/* the map's legend in from the sheet's lower horns and centred, where Quest and Vistas sat on them (Gate 4, Codex B20) */
.mn .mp-leg { justify-content: center; padding: 10px 44px 16px; }
/* a shape beside every colour (order 4.7a): an item's worth is its colour and its marks, one diamond for fine to a star for legendary */
.mn .it.has.r-fine::after, .mn .it.has.r-rare::after, .mn .it.has.r-epic::after, .mn .it.has.r-legendary::after { position: absolute; right: 3px; top: 2px; font: 700 8px/1 var(--f-ui); letter-spacing: 1px; color: currentColor; pointer-events: none; }
.mn .it.has.r-fine::after { content: '◆'; color: #86dc90; }
.mn .it.has.r-rare::after { content: '◆◆'; color: #74bcff; }
.mn .it.has.r-epic::after { content: '◆◆◆'; color: #c992ff; }
.mn .it.has.r-legendary::after { content: '★'; font-size: 10px; color: #ffb44e; }
/* your yurt (order 5.8): its four parts, each a heading over its rows */
.mn .yt { margin: 4px 0 14px; }
.mn .yt h4 { margin: 10px 0 6px; font: 600 11px/1 var(--f-ui); letter-spacing: 0.22em; text-transform: uppercase; color: var(--brass); }
.mn .yt .it-row .btn { margin-left: auto; flex: none; padding: 8px 12px; }
/* photo mode (order 4.7b): the screen is the picture; a thin bar at the foot, and nothing else takes a finger */
.mn .pn.photo { background: none; backdrop-filter: none; -webkit-backdrop-filter: none; pointer-events: none; align-items: flex-end; }
.mn .pn.photo .ph { pointer-events: none; width: 100%; display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 0 calc(var(--sr) + 10px) calc(var(--sb) + 12px) calc(var(--sl) + 10px); }
.mn .ph-bar { pointer-events: auto; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px; padding: 8px 12px; background: rgba(8, 10, 24, 0.62); border: 1px solid rgba(230, 199, 128, 0.35); }
.mn .ph-bar input[type="range"] { width: min(260px, 50vw); }
.mn .ph-bar .ph-h { min-width: 44px; font: 700 12px/1 var(--f-num); color: var(--cream); }
.mn .ph-bar .btn { width: auto; padding: 9px 14px; margin: 0; }
.mn .ph-help { pointer-events: none; font: 500 11px/1.3 var(--f-ui); color: rgba(248, 241, 223, 0.75); text-shadow: 0 1px 2px rgba(0, 0, 0, 0.7); text-align: center; }
.mn .ph-show { pointer-events: auto; position: fixed; right: calc(var(--sr) + 10px); bottom: calc(var(--sb) + 10px); width: 34px; height: 34px; opacity: 0.25; background: rgba(8, 10, 24, 0.5); border: 1px solid rgba(230, 199, 128, 0.5); transform: rotate(45deg); }
`;
