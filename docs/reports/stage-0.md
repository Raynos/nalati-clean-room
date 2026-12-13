# Stage 0 report: the instrument

## The commit

`9613381b10a5e4e73702d48d51a317888378f244`, on main. The live page
carries the stamp `9613381` and it equals `git rev-parse HEAD` at the
time of the deploy. This report lands in the commit after it.

The stage's end proof (V2-BUILD section 5, stage 0: type check,
tests, build; the link shows V1) was run as `pnpm gate`, whose last
line is:

    gate: pass: 22 checks, red exactly as tools/gate/expected-red.json (13); 4m32s

## What was built

Stage 0 ships V1's game unchanged, plus tooling. Nothing under `src/`
changed the game except the frame log (0.7) and the listening page's
hooks (1.10): `src/audio/listen.ts`, `src/core/frame-log.ts`,
`src/dev/frames.ts` and a few lines in `main.ts`, `game.ts`,
`build.ts` and `music.ts`.

| Order | What it is                                                |
|-------|-----------------------------------------------------------|
| 0.1   | `v1-control` tag, `.control/dist`, `.control/src`, STATE  |
| 0.1a  | V1's tools run here; playwright-core, WebKit run-webkit   |
| 0.2   | Reference pack: 174 refs in ~/projects/game-demos/nalati-side/refs, every bar 3+   |
| 0.3   | Comparison page and its controls; first review both pass  |
| 0.4   | The three judges' briefs and the ledger, a line a bar     |
| 0.4a  | Inventory: 1,085 things owed, each to an order            |
| 0.5   | The ground and the map: every V2 place sampled, found dry |
| 0.6   | Look cameras: 45 cameras, 60 frames, 5 targets, the hand  |
| 0.7   | The frame log (`?frames`) and the gate that reads it      |
| 0.8   | V1's feel numbers in FEEL.md, three runs agreeing         |
| 0.9   | V1 against the references: 8 reviews, 232 faults filed    |
| 0.10  | This ship: the link, below                                |

Merge commits for 0.1 to 0.9 are on main (for example `c218d1f`,
`1ab3b7c` via `3fd4816`, `e1c6e4e`, `e0401ac`, `88ab3b6`, `733eb6f`).
Stage 1's machines (gate, stuck scan, swarm, probes, clips) were also
merged before this ship and are not part of this report; the gate they
form is what ran above.

## What it cost

Unknown. The ship lane has no tool that reports the usage in dollars
for the stage's sessions, and none was read.

## What was installed

| Tool            | Version / note                                      |
|-----------------|-----------------------------------------------------|
| agent-browser   | 0.45.0 (order 0.1a)                                 |
| playwright-core | ^1.66.0, a project dependency (`d4f7c45`)           |
| WebKit          | playwright's own build, in ms-playwright cache      |
| vercel CLI      | already on the machine; used for the link           |

DECISIONS.md names no other install. Chromium builds in the
playwright cache are playwright's own.

## Which bars are short

All of them. No bar of the ledger is met at stage 0: V1 is the build
and the references are the bar. The 0.9 faults filed per bar
(`docs/look/gates/0.9-FAULTS.md`, 232 in all):

| Bar | Faults | Bar | Faults | Bar | Faults |
|-----|--------|-----|--------|-----|--------|
| B1  | 34     | B9  | 21     | B16 | 8      |
| B3  | 10     | B10 | 6      | B19 | 6      |
| B4  | 16     | B11 | 7      | B20 | 17     |
| B5  | 9      | B12 | 22     | B21 | 7      |
| B6  | 14     | B14 | 15     |     |        |
| B7  | 12     | B15 | 10     |     |        |
| B8  | 18     |     |        |     |        |

Bars with no 0.9 page, so no faults counted: B2, B13, B22 to B27.
B17 and B18 read "V1 has none" (V1 lacks the thing; no capture).
B22 is unheard and B27 unfelt until a build can be heard or felt.

## What is blocked

Nothing. STATE.md lists no blocked order. Stage 1's 1.10a and 1.13,
and the horse lane's 2.4, are in hand or next and belong to later
reports.

## The clips

None at stage 0. Order 1.9 (V1's five set-piece clips) belongs to
stage 1. Its contact sheet is already at `docs/look/clips/v1-contact.jpg`.

## The boards

All under `docs/look/`:

- `docs/look/briefs/` the judges' three briefs
- `docs/look/cameras/corner.json` and `docs/look/corner/` (45 look
  cameras, V1's frames, the targets)
- `docs/look/hand/` the hand, candidates and `HAND.md`
- `docs/look/motion/v1-horse/` and `docs/look/turntable/v1-horse/`
- `docs/look/map.svg` and `docs/look/sites.md` (the valley map)
- `docs/look/gates/` the reviews: `0.3-horse-walk`, `0.6-hand`,
  `0.9-horse-rider`, `0.9-people-beasts`, `0.9-ground-light`,
  `0.9-hands-screens`, and `0.9-FAULTS.md`

## The audit of credits

`docs/CREDITS.md` has no lines, and it needs none: `public/` holds
three files (two icons and the manifest) that V1 already had, and
`dist` holds only the game's own scripts, two pages, those icons and
the manifest. No picture, video or table from `~/projects/game-demos/nalati-side/refs` is in
`dist`, and nothing in it names that folder.

## The link

https://nalati-grasslands.vercel.app/

No project named `nalati-grasslands` existed, so it was created under
that name. Read back from the live address for thirty seconds with
`tools/gate/frame-log.mjs` (agent-browser session `nalati-media-81`,
closed after):

    frame-log: PASS commit 9613381 = HEAD, 610 frames in the log
