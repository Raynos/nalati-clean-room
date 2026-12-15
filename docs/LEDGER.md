# Nalati V2: the ledger

One line a bar, from the plan's appendix B. Each bar's judge, and how
it is judged, are under "How each bar is judged"; its state at Gate 4
and since, bar by bar, under "Gate 4, bar by bar"; what the ship still
needs at the end. States: met, short, one model only, cannot be
compared, unheard, unfelt (V2-BUILD section 8).
Answers are linked, never paraphrased.

| #   | Bar            | What must be true                           | State   |
|-----|----------------|---------------------------------------------|---------|
| B1  | The horse      | Moving at 2, 20 and 80 m, never a toy       | short   |
| B2  | The horse      | True footfall; feet slide under 2 cm        | met     |
| B3  | The rider      | Holds a chest-up shot; hands on the reins   | short   |
| B4  | The people     | Thirteen faces and walks told apart         | short   |
| B5  | Beasts, dead   | Told apart in black silhouette              | short   |
| B6  | Beasts, dead   | Intent read above the grass and in the dark | short   |
| B7  | The ground     | One painted hand at 2 m and at 2 km         | short   |
| B8  | The ground     | No box, stripe or slab in any played frame  | short   |
| B9  | Light, weather | Every hour seats every object               | short   |
| B10 | Light, weather | A storm you watch coming for minutes        | short   |
| B11 | The wind       | One gust crosses grass, mane, smoke, rain   | short   |
| B12 | The hands      | Ride, look back, draw, get down, guard,     | short   |
|     |                | resume: no hunting for a button             |         |
| B13 | In the saddle  | A line learned at one gate works at another | short   |
| B14 | On foot        | Two players win one fight two ways          | short   |
| B15 | Up and down    | Players can say why they got down           | short   |
| B16 | The valley     | A call seen from across the valley          | short   |
| B17 | The valley     | Riders who want something, and say it once  | short   |
| B18 | The camp moves | A move is herding; what arrives is kept     | short   |
| B19 | The run        | Ten seconds beside a console trailer        | short   |
| B20 | The screens    | Each one worth a screenshot                 | short   |
| B21 | The screens    | On a ride: two readouts, mid-screen clear   | short   |
| B22 | The sound      | Every gait on every ground                  | unheard |
| B23 | The sound      | A seen twin for every warning               | short   |
| B24 | The story      | Fifteen minutes that play like a short film | short   |
| B25 | Nothing wrong  | No snag or trap in 200 runs; no error       | short   |
| B26 | Nothing wrong  | The lens is inside nothing, ever            | short   |
| B27 | The phone      | 60 on a ride; never under 30 in the run     | unfelt  |

States at HEAD c359a7b, 2026-12-15 (order 9.4). No bar had "taste
only" from both reviewers at Gate 4, and none but B6 has been judged
again since (twice, short both times), so every pair bar reads short:
its faults are named, and the fixes since are the builders' own,
unjudged. B1, B12, B19 and B24
are also unfelt for Jake. B2 is met by its machine only (no reviewer
could judge it). B27's "unfelt" is "unfelt: proxy only, device
unverified" (order 9.3): its figure is a proxy, and Jake has given
none from his own phone. The states before Gate 4 (0.9's "open F",
"open N") are in git history; 0.9's faults stay in
docs/look/gates/0.9-FAULTS.md.

## How each bar is judged

Order 0.4. For each bar: its machine (a check in `tools/gate/checks/`,
or the order that builds it), its comparison and its references.

- **References** are rows of `~/projects/game-demos/nalati-side/refs/INDEX.tsv` by file name.
  The folder is the name's first word (`nalati/` for `narat-`,
  `bayinbulak-` and `tangbula-`); a name with `clip` is an `.mp4`,
  the rest `.jpg`.
- **Comparisons** follow `docs/look/gates/0.3-horse-walk/`: our
  capture under `?media`, 8 s at 24 fps, unnamed, matched to the
  reference in subject, distance and gait. Motion is never judged
  from a still; a screen may be.
- **Controls**, on every acceptance page (section 8): the same
  footage twice; one fault planted in the game through
  `window.__game`; and the reviewer's own view. `sink`, `hoof` and
  `shadow` exist in `tools/compare/faults.js`; a fault marked (new)
  is added there by the gate that first needs it. Until order 1.8's
  fixtures land, the own view is `tools/compare/ride.mjs` or
  `capture.mjs`, at 402×874 for play.
- **A play job** is done by hand at 402×874 with real input, by the
  acceptance brief's point 4. On a play bar the job is the own view,
  and the other two controls are a replay clip (1.7) of the job.

**B1** The horse, moving at 2, 20 and 80 m (Pair, Jake)
- Machine: 7.2's counts test (2.7); 1.6's turntable and walk-past.
- Compare: 1.6's walk-past at 2, 20 and 80 m at each gait, side-on
  and three-quarter, beside film of that gait; controls: same clip
  twice, `sink`, own view. First filed: `0.3-horse-walk`.
- Refs: rdr2-horse-3m-canter-clip-01, tsushima-rider-4m-canter-clip-01,
  sotc-agro-22m-trot-clip-01, film-wild-25m-walk-sage-clip-01,
  nalati-herd-35m-clip-01, film-rider-250m-sagebrush-clip-01.

**B2** True footfall; feet slide under 2 cm (Machine)
- Machine: 7.1's check (2.4): order and duty within 0.03 of the
  table, every planted foot within 2 cm; 1.6's motion board, slide
  in cm per planted foot. Its control is `hoof`, read as 5 to 7 cm.
- Compare: none owed; 2.8's gait clips go beside film with `hoof`.
- Refs (walls for tuning): film-wild-25m-walk-sage-clip-01,
  film-rider-12m-jog-arena-clip-01, film-herd-4m-gallop-clip-01,
  film-rider-10m-canter-paddock-clip-01, film-muybridge-sallie-gardner-01.

**B3** The rider holds a chest-up shot; hands on the reins (Pair)
- Machine: none of its own; 7.2's counts (2.7), 2.6's framing test.
- Compare: 2.9's mounted turntable, and a lens chest-up at 2 m
  riding beside him (`capture.mjs`), walk and canter, 13:00 and
  18:30; controls: same clip twice, hands lifted 6 cm off the reins'
  ends (new; 7.2 asks 3 cm), own view.
- Refs: rdr2-rider-2m-chestup-front-01, rdr2-rider-2m-chestup-mist-01,
  rdr2-rider-2m-chestup-rain-01, tsushima-rider-4m-canter-clip-01,
  film-rider-10m-canter-paddock-clip-01.

**B4** Thirteen faces and walks told apart (Pair)
- Machine: none; 4.6 and 5.3a give each a turntable, a walk-past
  and a clip speaking chest-up.
- Compare: the thirteen walk-pasts at 6 m and faces at 2 m, unnamed
  and shuffled; the reviewer matches walk to face (5.3a) and names
  any dead face (4.6); controls: one walk twice, two people given
  one face (new), own: a person met by hand in camp.
- Refs: rdr2-faces-1m-pair-01, rdr2-pair-3m-walk-01,
  bdo-faces-3m-duo-01, bdo-face-2m-woman-01,
  wwm-player-6m-npc-walk-01, photo-riders-5m-kazakh-eagle-01.

**B5** Beasts and the dead told apart in black silhouette (Pair)
- Machine: 7.15's turntable and walk-past per body (1.6); its budget.
- Compare: 7.15's plate, every kind in black at 20 m, standing and
  walking, unnamed (bodies land in 4.6a, 6.4a, 7.0, 8.0); controls:
  one kind twice, one kind drawn with another's body and size (new),
  own: a kind and angle of the reviewer's choosing.
- Refs: film-wolf-20m-pond-stand-01, film-wolf-20m-pond-walk-01,
  photo-wolf-6m-grass-side-01, rdr2-rider-8m-storm-silhouette-01,
  tsushima-rider-4m-cliff-silhouette-01.

**B6** Intent read above the grass and in the dark (Pair)
- Machine: 7.6's second test (ears on a wolf before any mark);
  4.9's windups above the grass. A2 goes to the pair at gate 3.
- Compare: 7.15's windup board, and clips cut before each blow
  lands, in tall grass at 13:00 and 21:30, riding and foot cameras
  at 402×874; the reviewer says what was coming; controls: one clip
  twice, one windup taken out (new), own: a fight from its fixture.
- Refs: film-wolf-15m-grass-hide-01, photo-wolf-4m-snow-stare-01,
  rdr2-rider-6m-night-grass-fire-01, rdr2-rider-5m-night-stars-01,
  rdr2-rider-6m-dark-silhouette-01.

**B7** One painted hand at 2 m and at 2 km (Pair)
- Machine: none; the look loop's boards (2.10, 4.8, 4.8a) against
  `docs/look/hand/HAND.md`.
- Compare: the corner's cameras (`docs/look/cameras/corner.json`) at
  13:00, each anchor's grass at 2 m and ranges at 2 km, desktop and
  402×874, and an 8 s slow pan for strokes that crawl; controls: one
  frame twice, the grass's strokes off (new), own: one camera.
- Refs: film-featergrass-1m-wind-01, tsushima-grass-2m-storm-01,
  rdr2-horse-4m-canter-ridge-01, nalati-hills-300m-green-01,
  nalati-valley-2km-peaks-01, wwm-valley-2km-sunset-01.

**B8** No box, stripe or slab in any played frame (Pair)
- Machine: none ordered; the look loop's boards.
- Compare: 4.8a's thirty frames, drawn by seed from replays (1.7)
  along the four roads, riding camera, 402×874; at gate 1 the
  corner's forty-five cameras; controls: one frame twice, a bare
  1 m box set in one frame (new), own: a stretch of road.
- Refs: nalati-hills-300m-green-01, bayinbulak-flat-1km-grass-01,
  nalati-herd-80m-slope-01, rdr2-rider-8m-forest-road-01,
  tsushima-jin-6m-flowers-01, photo-yurt-8m-door-chimney-01.

**B9** Every hour seats every object (Pair)
- Machine: 7.9's clock test (5.3): each reader in its hour's state.
- Compare: each anchor's first camera at 08:00, 13:00, 18:30 and
  21:30, clock frozen (V1's in `docs/look/corner/v1`), and the
  horse's walk-past at 10 m at each hour; controls: one frame twice,
  `shadow`, own: an hour and camera of the reviewer's choosing.
- Refs: rdr2-rider-8m-dawn-mesa-01, rdr2-horse-3m-walk-lake-01,
  rdr2-rider-6m-dusk-road-01, rdr2-rider-5m-night-stars-01,
  tsushima-rider-3m-sunset-silhouette-01,
  photo-camp-60m-yurt-row-dusk-01.

**B10** A storm you watch coming for minutes (Pair)
- Machine: 7.6's test: storm through the whole move, none after the
  kill.
- Compare: a fixed wide lens at the high camp facing the storm's
  way, three minutes, and 10 s of the riding camera at 402×874 as it
  closes (7.6, 7.9); controls: one clip twice, the front jumped 1 km
  in one frame (new), own: a place and hour the reviewer picks.
- Refs: rdr2-storm-approach-clip-01, film-gust-10m-storm-trees-clip-01,
  film-lightning-30km-plain-clip-01, photo-shelfcloud-3km-water-01,
  rdr2-rider-6m-storm-canter-01. None lasts minutes; speed at 1×.

**B11** One gust crosses grass, mane, smoke, rain (Pair)
- Machine: 7.3's test, A16's probe (1.11; fixed in 2.1f).
- Compare: 7.3's clip, a fixed lens 10 m side-on to the wind, one
  gust crossing grass, a mane, smoke and rain in order, at 1×;
  controls: one clip twice, the mane fed the wind 2 s late (new),
  own view.
- Refs: tsushima-grass-gust-clip-01, film-barley-5m-wind-clip-01,
  film-featergrass-1m-wind-clip-01, film-gust-10m-storm-trees-clip-01,
  rdr2-storm-approach-clip-01.

**B12** The hands: no hunting for a button (Pair, Jake)
- Machine: 7.16's replay of every line of its table on a phone, keys
  and a pad (2.11a, then each order that brings a verb).
- Compare: a play job from a fixture: ride, look back, draw, get
  down, guard, mend, whistle, swing up; where did they hunt?
  Controls: the arc's still twice, once with get down moved off the
  arc (new). Unfelt for Jake's thumbs until he plays.
- Refs (landscape HUDs): wwm-hud-ride-sunset-01,
  wwm-hud-ride-blur-01, wwm-hud-ride-night-01, genshin-menu-paimon-01.

**B13** A line learned at one gate works at another (Pair)
- Machine: 7.4's four tests; 3.2's seeded bot and 7.14's drive check.
- Compare: a play job at gate 2 (3.8), prompts off: the fold's gate,
  then the corral's from the north; can they say where the mare
  turns before she does? Filed carries over, rework or owed.
  Controls: a drive clip twice, once with the shoulder rule turned
  round (new).
- Refs: none; not a picture (INDEX).

**B14** Two players win one fight two ways (Pair)
- 2026-12-13: gate 2 was folded into one final gate (PUSH-24H), so
  nothing filed the four as carrying over; 6.8 (the axe) and 7.8 (bow,
  javelin) are skipped by their own rule and keep V1's two skills. If
  the final gate files B14 as carrying over, both orders come back.
- Machine: 7.5's test; 3.3's (never two attacks in the air); 3.6's
  bot from the horn to the mares' return.
- Compare: a play job at gate 2: each takes the stolen mares' fight
  from its fixture, no stance named; the lead files whether the two
  replays won two ways. Controls: one replay clip twice, once with
  one guard doing nothing (new).
- Refs: wwm-melee-15m-fire-01, wwm-group-6m-spears-01,
  wwm-fight-8m-night-01, wwm-face-2m-sword-01.

**B15** Players can say why they got down (Pair)
- Machine: none can hear a reason; 3.6's bot plays the beat.
- Compare: a play job at gate 2, the stolen mares, and again at
  gate 4: what made you leave the horse? "The ground would not take
  a horse" is a yes; "a prompt told me" is not. Controls: the
  getting down clip twice, once with a get-down prompt forced (new).
- Refs: tsushima-rider-4m-cliff-silhouette-01,
  tsushima-rider-6m-storm-smoke-01, rdr2-rider-8m-night-camp-01,
  wwm-rider-3m-red-bridge-01.

**B16** A call seen from across the valley (Pair)
- Machine: 1.5's noticing recorder logs each call's sign on a ride,
  with the seconds; 5.4's test that its result is kept.
- Compare: 10 s of the riding camera at 402×874, 300 m from each
  call's sign (5.4), at 13:00 and 18:30; controls: one clip twice,
  the sign drawn at a quarter size (new), own: a place ridden to.
- Refs: wwm-smoke-300m-water-01, tsushima-rider-6m-storm-smoke-01,
  tsushima-jin-4m-fire-sky-01, rdr2-rider-6m-night-ember-01,
  wwm-player-8m-path-watchtower-01.

**B17** Riders who want something, and say it once (Pair)
- Machine: 5.2's test of every chat line's condition; 5.1's day test.
- Compare: a play job at gate 4 (8.10), a call with riders on the
  flanks: what did each want, was a thing said twice? And 10 s of
  the ten at 20 m (5.1). Controls: one clip twice, one rider saying
  his line twice (new).
- Refs: rdr2-riders-20m-forest-01, tsushima-riders-10m-charge-01,
  wwm-player-3m-gate-crowd-01, photo-herders-25m-sheep-01,
  rdr2-herd-15m-cattle-drive-clip-01.

**B18** A move is herding; what arrives is kept (Pair)
- Machine: 7.7's check (3.5): bridge dry, ford wet after a reload,
  one gathered, one lost; 6.6 and 7.5, well and badly, saves differ.
- Compare: play jobs, the yurt at gate 2 and both moves at gate 4,
  and 10 s of the column at 40 m; controls: one clip twice, a lost
  load's yurt standing whole at the next site (new).
- Refs: photo-herd-300m-steppe-line-01, photo-rider-40m-goat-herd-01,
  rdr2-herd-15m-cattle-drive-clip-01, nalati-flock-150m-plain-01,
  photo-camp-12m-yurts-pitching-01.

**B19** Ten seconds beside a console trailer (Pair, Jake)
- Machine: 1.9's clip check (10 s, its event fired); 7.8's (7.4).
- Compare: the run's 10 s portrait clip (1.9), the game's own
  camera, beside herd film; controls: one clip twice, the herd's
  dust off (new), own: any clip of 1.9's list. Jake on his phone.
- Refs: film-herd-4m-gallop-clip-01, film-aerial-150m-herd-gallop-01,
  rdr2-herd-6m-mustangs-train-01, photo-herd-8m-gallop-dust-01,
  tsushima-riders-10m-charge-01.

**B20** Each screen worth a screenshot (Pair)
- Machine: 4.7's replay of every screen in three views; probes A8,
  A9, A10 and A12 (1.11).
- Compare: a still of each screen at 402×874, landscape and desktop;
  controls: one still twice, one label cut off by its box (new),
  own: a screen opened by hand.
- Refs: genshin-menu-paimon-01, genshin-profile-card-01,
  genshin-profile-menu-01, genshin-hud-4m-plaza-01,
  wwm-hud-ride-sunset-01.

**B21** On a ride: two readouts, mid-screen clear (Pair)
- Machine: 2.12's test: two readouts, nothing in the middle third.
- Compare: 10 s of an open ride at 402×874 from a replay, and its
  stills; controls: one clip twice, a third readout set mid-screen
  (new), own: a ride by hand.
- Refs: wwm-hud-ride-grass-01, wwm-hud-ride-blur-01,
  wwm-hud-ride-night-01, genshin-hud-4m-plaza-01.

**B22** The sound of every gait on every ground (Jake)
- Unheard. Best measure: 2.11's test, each hoof sound within one
  frame of its footfall; 1.10's listening page, no entry silent;
  section 6's take rule (peak, R128 loudness, CLAP); 4.9b's test,
  no event without a sound; then 5.13b, 6.9a, 7.9a, 8.9a.
- Refs: none; the pack has no sound.

**B23** A seen twin for every warning (Machine)
- Machine: 2.11's test, each warning's twin on screen in the same
  frame; again in 4.9b and each stage's sound order.
- Compare: at gate 1, a muted 10 s clip of each warning at 402×874;
  the reviewer names what was warned; controls: one clip twice, one
  twin taken out (new).
- Refs: none; not a pair bar in INDEX.

**B24** Fifteen minutes that play like a short film (Pair, Jake)
- Machine: each chapter's bot plays every beat (section 9); 1.9.
- Compare: play jobs from a new save: the first fifteen minutes at
  gate 3 (4.10), the last at gate 4 (8.10), the whole at 9.1; what
  they tried, understood and wanted again. Controls: a staged talk
  clip twice, once with one line shown twice (new).
- Refs: none; a duration, not a frame (INDEX).

**B25** No snag or trap in 200 runs; no error (Machine)
- Machine: the swarm (1.4), full at each numbered gate and 9.2, no
  page error, rescue, debug step or skip; `checks/stuck-scan.mjs`;
  `checks/replay.mjs`.
- Compare: none; 9.1's two runs by hand file every fault met.
- Refs: none; not a picture.

**B26** The lens is inside nothing, ever (Machine)
- Machine: `checks/lens.mjs` (ride, bow, javelin, getting down, a
  talk under cover); again over 2.6's job, 3.3's foot camera and
  4.7b's photo mode.
- Compare: none; every capture shown is a witness.
- Refs: none; not a picture.

**B27** 60 on a ride; never under 30 in the run (Jake, machine)
- Machine: `checks/frame-log.mjs` (0.7); 7.8's check, in 3.1, 7.4
  and 9.3 with the storm; 1.10a's load budget. Proxy is 402×874
  headless, the processor slowed four times.
- Unfelt on the device: proxy never closes it; it reads "proxy only,
  device unverified" until Jake gives a figure from his phone.
- 9.3's proxy figure (docs/FEEL.md, "The phone"): the run with the
  storm, ten minutes, at 933f9aa: fewest 26 frames a second, median
  39, 18 s under 30, on a machine at load 15-16. 7.8's check fails on
  it. Run again on the same build on a quieter machine (load 4-13),
  2026-12-15: fewest 36, p1 41, median 60, 0 s under 30. 7.8's check
  passes on it, and it is the filed proxy figure. No phone run has
  been made on a commit after 933f9aa.
- Refs: none; not a picture.

Gaps in the pack, for 0.9's gate-prep: no horse clip at 80 m (B1 is
bracketed by 35 and 250 m); no storm clip that lasts minutes (B10);
B12's and B21's HUDs are landscape only; B15 has four references.

## Gate 4, bar by bar (order 9.4)

The state of each bar at HEAD c359a7b, 2026-12-15. The record is the
answers. A fault here is a label that points into them by door and
shot; the answer says it in full.

- Codex: `docs/look/gates/8.10-gate4/answer-codex.md`, Part C
  (codex, gpt-6.2-sol), played on the Gate 4 build of 63df8ba.
- Opus: `docs/look/gates/8.10-gate4/answer-opus.md`, Part C
  (claude-opus-5-5), the same gate.
- B6 rerun: `docs/look/gates/8.10-gate4/b6-rerun/answer-opus.md`
  (a fresh Opus, `?warn=body`). B6 rerun 2:
  `docs/look/gates/8.10-gate4/b6-rerun2/answer-opus.md` (another
  fresh Opus, the same comparison, filed in 89b724c).
- The shots the answers cite are in `shots-codex/`, `shots-opus/` and
  `b6-rerun/shots/` beside them: 2.2 GB, on this machine only, not
  committed.

What every entry rests on:

- "Fixed, unjudged" is a fix by a builder, seen on its own board. No
  reviewer has seen it. A bar is met only when a fresh pair answers
  "taste only" on a build that holds the fixes (section 8).
- "Still wrong" quotes the fixing lane's own line in
  docs/DECISIONS.md. Each commit named has a DECISIONS line and,
  for a look, a board under docs/look/zone/.
- "Open" is a fault named at Gate 4 with no fix found in DECISIONS
  or the log 63df8ba..c359a7b.

**B1** The horse at 2, 20 and 80 m. *Short; unfelt for Jake.*
- Codex: can judge. At 2 m the neck and chest "broad rigid faces" in
  a turn; "the body led the turn as a unit" (race-options,
  race-line); the herd far off reads as a herd, 80 m not matched
  (up-rim).
- Opus: can judge. "The horse turns on a pin under the lock"
  (act1-saddle, act2-saddle, boss-kara-bek); "stops dead in forest
  with no stumble" (move-up 66,-128; act3-saddle); the herd at 30 m
  "one block at one pace", at 80 m it stands (stamp2-u-6,
  stamp2-v-4).
- Fixed, unjudged: a trunk on his line is borne round; a rise too
  steep is taken across (0a89305).
- Open: the turn on a pin; the turn as one block; the neck's flat
  planes; the herd's spread of stride at 30 to 80 m.
- Evidence: docs/look/gates/2.7-horse-body; docs/look/motion/
  horse-body; tests horse-body, horse-walks, mounted-body.
- Owed: fixes for the four open faults; the pair again; Jake's eye.

**B2** True footfall; slide under 2 cm (machine). *Met (machine).*
- Codex and Opus: cannot judge. Codex saw Tulpar "briefly suspended
  at the slope" (storm-horse-foot) and could not resolve a hoof.
- Evidence: docs/FEEL.md, "The horse's new body on the motion board
  (order 2.7)": slide at most 0.03, 0.15, 1.83 and 1.70 cm at walk,
  trot, canter and gallop on 7e9a68a, self-test 6.00 cm. Tests gait
  (worst planted foot 0.20 cm on 15 degrees), gait-clock and
  motion-slide pass in the gate of 2026-12-15 on f22d424.
- Owed: the motion board was last run on 7e9a68a. The horse's body
  has changed since (mane, maps, stencil: 4bd4991, cb76d7d,
  f9aed24). The board again on the ship's commit closes it.

**B3** The rider chest-up, hands on the reins. *Short.*
- Codex: the steward's head cut off at the race's first line
  (race-steward); Aruzhan's talk "more horse neck than face or
  hands" (up-aruzhan); "a much thinner off-hand silhouette"
  (a3s-wheel); "the framing and dark grip weakened the impression
  that the rider was holding the horse".
- Opus: chest-up holds in the saddle (race2-s-4); at talks from the
  saddle "the rider is not in the frame at all" (mup-c-1, mdn-d-1,
  kok-a-2); after a fall "the lens sits in the back of his head"
  (a3s-c3-1).
- Fixed, unjudged: every talk staged, no horse's neck between the
  lens and a face (68b3007); the lens put behind him at a wake or a
  travel, and over his head when drawn in close (33be1fa, 9803def,
  af77d15).
- Open: the hands on the reins do not read: the grip dark, the off
  hand thin.
- Evidence: 2.9's mounted turntable; 2.6's framing test; board
  docs/look/opening/staging.
- Owed: the hands; the pair again.

**B4** Thirteen faces and walks told apart. *Short.*
- Codex: Dauren and Kozhakhmet "similar rounded faces"; Kozhakhmet's
  "eyes and mouth hardly changed"; the camera cut faces out of talks;
  told apart by "dress, names and where each figure stood"
  (a3f-feast-master-next, down-dauren-talk).
- Opus: the feast "in one straight row", faces too small
  (a3f-b-1); close faces "flat-shaded with one look", Qaisar, Marat
  and the shepherds "the same man in another coat" (a3f-e2-1,
  a3f-b-6); his own face stiff (bg-h); no walks: "most stand".
- Fixed, unjudged: the feast seated each his own way, the plain
  forty given faces (5001b6c; still wrong: "the standing forty's
  faces are dots at 7 m"), the skirts along the seated thighs
  (1573a58; still wrong: "a patch of trouser shows through the skirt
  at the hip from the side"); faces kept in frame at talks (68b3007).
- Open: the faces alike and still; no walk to tell anyone by.
- Evidence: 4.6's turntables; board docs/look/zone/feast-seat1.
- Owed: faces and walks; 5.3a's match of walk to face, by the pair.

**B5** Told apart in black silhouette. *Short.*
- Codex: a Grey Hunter's partial profile taken for another wolf;
  the Host's mounted profiles "cluster with living horses"; wights
  and stones "dark upright posts"; Barrow Wights and Gilded Bowmen
  "the same narrow upright outline"; "names, bright eyes and spectral
  emission carried several distinctions that the outlines did not"
  (a1s-3-under-pressure-21, drive-first-line, a4f-line-32,
  bg-bowmen-6).
- Opus: a Host rider and a lancer "one shape" (a3s-c5-1); Barrow
  and Gilded Wight "one figure at 5 m" (bg-c-1, bg-j3-1); wolves in
  the grass "no shape at all, only a name" (ctl1-a2). The Storm
  Walker and the Captain read.
- Fixed, unjudged: the dead by kind: hood, horsetail, crown, the
  Host's cloak, the lancer's pennon (cc142db; still wrong: "the
  pennon is edge-on from the front; the Host by day shows only
  faintly"); a wolf in a dish of the grass (07c08d5, acaa8ef); a
  dark-saddled wolf (f9f302b); the Host's horses with form (f3ca0b8;
  still wrong: "the ghosts are still the brightest thing at night").
- Open: the wights against the standing stones.
- Evidence: 7.15's plate; boards docs/look/zone/dead-kinds1,
  wolves-grass1, wolves-grass2, host-glow1.
- Owed: 7.15's plate, every kind in black at 20 m, by the pair.

**B6** Intent above the grass and in the dark. *Short.*
- Gate 4: both missed the control (ctl-2, windup planted). The
  comparison's change 1 (of two) was spent: `?warn=body` (5ee8c69).
  A fresh Opus missed it again: the one cue was "the same rear-up,
  about 0.25 s long, muzzle skyward", behind the rider or under the
  right-hand buttons (b6-rerun, faults 1 to 9; night: "cannot
  judge", all three in daylight). The lead's call: B6 fails on the
  game, not the comparison (DECISIONS 2026-12-14).
- Rerun 2, on a build with f9f302b (89b724c): the control is found.
  The reviewer named ctl-3, the planted door, as the one that
  differs, and found "no difference" between ctl-1 and ctl-2. The
  comparison works. B6 is not met (answer, Part C, faults 1 to 10):
  "Wolves are nameplates, not animals, in the grass" (c1-04,
  c2-10-2); "The rider hides the wolf at the moment it winds up"
  (c1-13); the lens in the grass mid-fight (c1v-58.2-camera-in-grass);
  the HUD's name and the right-hand buttons over the wolf's head
  (c3-01-crop-wolf-under-hud, c3-06-wolf-under-buttons); the clean
  doors' tell "reads as a howl, not a spring", the muzzle thrown to
  the sky (c1v-42.9-head-up); the lens lurching onto the rider's back
  at a bite; the nameplate 150 to 250 px over its wolf (c2-09-1);
  from the front the coat shows "a blank pale wedge" (c1-07); a wolf
  that waits also stares, "So the stare stops meaning 'now' and
  becomes wallpaper" (c1-15, c3-02-1). "I won every fight by swinging
  and the whirlwind, not by reading the wolves." Night: "cannot
  judge", all three doors by day. The lead's routing (DECISIONS
  2026-12-15): looks to the Fable lane, the lens to the camera lane,
  the tell's meaning, the HUD over the wolves and the nameplates to a
  B6 lane.
- Codex, past the wolves: a lancer's "shoulder and weapon could be
  hidden by a tree"; the Storm Walker's "hand or feet sometimes left
  the frame" and the rings lost in the whiteout; the Khan's sword
  lost at the column and "a white flash erased the arm" (a3s-tight-14,
  sw-tell-3, lf-khan-duel-end). Opus: "In every case the intent is a
  painted sign on the ground, never the animal's or man's body"; the
  Storm Walker's hits on foot "not read in time" (sw-b7-1).
- Fixed, unjudged: a wolf's windup is a stare, head up over the
  grass, 0.6 s (0.45 s for a combo's next bite), only where the lens
  can see it, in a darker coat (f9f302b; before it e892ae0,
  072130f); S backs off facing the foe (202172f); the lens kept over
  the grass (33be1fa); a hit keeps the struck's form (ab6240a); no
  blow under a talk card (a0c8e40). Still wrong (f9f302b): "from in
  front the stare reads as a wolf standing tall; the leap still rears
  nose up; at 6 m a yearling is 25 px tall".
- Open: rerun 2's ten faults (routed, no fix yet); the men's and the
  bosses' intent is read from decals, not bodies; the dark is
  unjudged.
- Evidence: board docs/look/gates/8.10-gate4/b6-tell (42bb5fd);
  tools/fixtures/warn-body.mjs; tests fair; rerun 2's answer, with
  its control found.
- Owed: fixes for rerun 2's faults; then a fresh reviewer on the same
  three doors, and one fight at night; the men and the bosses.

**B7** One painted hand at 2 m and at 2 km. *Short.*
- Codex: the stream's bank "a hard ribbon across the slope"; near
  tufts "similarly spaced strokes"; the night field "nearly one
  green-black value"; the slope and the far cloud band with "sharp,
  largely independent edges": "several separate surfaces"
  (call-outlook, ctl-3-back-to-field, up-crossroads, storm-minute-3).
- Opus: every near and middle cliff "a quilt of square blocks"
  (stamp-h2-1, a3f-b-1, kbs-b2-1, sw-a-1); "Trees are flat green
  cards from close" (kbs-c6-1); "two hands, soft grass and box rock".
- Fixed, unjudged: cliffs as masses (dd0fb3f; still wrong: "the
  walls stacked up a face still read as a stair of 8 m steps"; "each
  piece's outline is ruled"); the stream as water and its causeway
  (7659162, 413d72d; still wrong: "the ribbon's ends at a causeway
  are straight cuts"); near trees (6a5ca22; still wrong: "a big spray
  seen face on is still one plane"); the night (6856f64, 17bae0c).
- Open: the near tufts' even spacing.
- Evidence: boards docs/look/zone/cliffs-quilt1, stream1, bank-rock1,
  near-trees1, night-light1, night-trees1.
- Owed: the corner's cameras at 13:00 and an 8 s pan, by the pair.

**B8** No box, stripe or slab in any played frame. *Short.*
- Codex: the white ribbon at the causeway (ctl-3-course,
  race-line-3); a black slice by the cliff at 69,-150
  (storm-along-wall); the charge stripes over the animal
  (a3s-tight-14); a tiled dark slab on the rock at boss-karabas
  (bk-naiza-30); flat dark planes at kara-bek (kara-cut-end,
  kara-fall-6); jagged black shapes at 193,-86 (sw-return-camp); a
  gold column's flat face (lf-khan-dodge-4).
- Opus (answer, B8, door by door): the cream banner, flat white
  ground sheets, white strike wedges, box cliffs, banners as cards,
  the charge slab, a pink square at kokpar (kok-f-2), paper bunting
  (mup-a-1), a violet sheet on the path (storm-a-1), a standing
  stone as a grey box (mdn-e), tents as card wedges, the slam ring as
  a plate, the Captain as a stack of boxes (bcap-g8-1), a pale slab
  of light (sw-b1-1), signboards as cards (sw-a-1), a felled ghost
  horse as a crumpled white sheet (a4f-c3-1), the barrow's door as
  three blocks, one brick and one stripe, chests as cubes.
- Fixed, unjudged: banners (1e6b3b9); the stream and its step
  (7659162, 413d72d); the strike's arc (5e9ccbb); the hit's flash
  (90fb48c, ab6240a); the warnings painted and off the bodies
  (a23ae4f, f9aed24); the tents (930c97c); the barrow's rooms
  (5407e57); cliffs and outcrops (dd0fb3f, 9774dba); the recess at
  69,-150 (413d72d); the stone warriors, the door and the chests
  (fe17fe8); the lens out of planes (ba9726d, 33be1fa, 9803def).
- Open: the pink square, the paper bunting, the violet sheet, the
  standing stone, the signboards, the pale slab of light, the felled
  ghost horse. Still wrong: the Captain's "fall-back far figure on
  the phone is still V1's boxes"; "the door has no turf over its
  lintel" (fe17fe8); "courses are all half a metre high" (5407e57).
- Evidence: the boards of each fix: banners1, stream1, strike-arc1,
  hit-flash1, hit-flash2, warnings1, warn-legs1, red-tents1,
  barrow-rooms1, outcrops1, cliffs-quilt1, bank-rock1,
  stone-warriors1.
- Owed: the seven open; 4.8a's thirty frames, by the pair.

**B9** Every hour seats every object. *Short.*
- Codex (his table, by hour): Qaisar "off the ground near the tree"
  (a3f-inout-7); feast faces "nearly flat-toned in direct sun"; pale
  legs and labels merge at kokpar (kokpar-mid); a white hit flash
  erases the Khan and the Captain (lf-khan-duel-end, bc-east-45);
  the spearmen's eyes too bright under trees; the Host's emission
  "stronger than the form of the living horses"; a pale horse
  "suspended above the dark bank" at -121,-78 (kara-rock-guard-9);
  dawn bloom behind the horses at the red camp (bk-camp-pass-6);
  bright tent panels and a clean yurt edge in the rain (down-fire-2).
- Opus: the night ride lit "as if under a lamp that is not there"
  (mup-d-1, mup-e-1); the ridge "so black that only the HUD and the
  lanes show" (a3s-b6-1); a storm's clouds "pink and gold", the cliff
  "ember red" (mdn-b-1, sw-a-1); a full-screen orange wash at a hit
  (ctl1-x1-3); the barrow "the same warm torch tan" (bg-e).
- Fixed, unjudged: night light (6856f64); a moonlit side on trees
  (17bae0c); the storm's sky slate (4383ab6); the hit's flash at the
  edges and keeping form (90fb48c, ab6240a); the barrow's pools
  (5407e57); the eyes at half glow (fe17fe8); the Host's horses with
  form, standing down into a bank (f3ca0b8; still wrong: "on the
  bank the horse rears ... a slope no horse would stand on"; "by a
  camp's fires the Host gets none").
- Open: Qaisar off the ground; the night rider lit like a doll; the
  dawn bloom; the tents' hard edges in rain; legs and labels at
  kokpar.
- Evidence: 7.9's clock test; boards night-light1, night-trees1,
  storm-sky1, hit-flash1, hit-flash2, barrow-rooms1, host-glow1.
- Owed: each anchor at 08:00, 13:00, 18:30 and 21:30, by the pair.

**B10** A storm you watch coming for minutes. *Short.*
- Codex: "without a visible leading edge I could track toward camp"
  (storm-0 to storm-minute-3); move-down already in rain.
- Opus: "a clear blue sky with fair clouds" from 06:36 to 07:57
  (storm-d-1 to -4, storm-e-1 to -8); "The storm never came, built
  or arrived in front of me."
- Fixed, unjudged: a front from chapter 12's first step (4b04a73),
  its shade on the land (91189bf), its slate sky (4383ab6), a second
  roll and its wind (5456146). Still wrong: "Not seen in the door
  itself, only held by the camera tool's new stage.front" (4b04a73);
  "the shelf's own underside is the old quilt of arcs; the roll does
  not move" (5456146).
- Open: the front seen in the door itself; the still roll.
- Evidence: test skylife; boards storm-front1, storm-front2,
  storm-roll1.
- Owed: a fixed wide lens at the high camp for three minutes (7.6,
  7.9); the pair again.

**B11** One gust crosses grass, mane, smoke, rain. *Short.*
- Codex: "The rain slanted one way and then another across the whole
  frame"; the smoke "substantially upright"; mane and grass "no
  sequential movement" (down-fire-1, down-fire-2).
- Opus: the fire says "The smoke goes straight up" in a gale; the
  rain "straight white streaks laid over the frame at one angle"
  (mdn-a-1, sw-b1-1); no gust seen crossing grass and mane.
- Fixed, unjudged: rain leans by the wind where it falls, and the
  ridden mane takes the wind's speed (4bd4991); the line no longer
  said in a gale (132bc27); the wind rises before the storm
  (5456146). Still wrong: "the herd's manes (horse-herd.ts) still
  take uWind.w"; "The mane change is not seen in a still" (4bd4991).
- Open: one gust seen crossing all four in order.
- Evidence: 7.3's test; the gate's wind check; board
  docs/look/zone/rain1.
- Owed: 7.3's clip shot again at 1x; the pair again.

**B12** The hands: no hunting for a button. *Short; unfelt for
Jake.*
- Codex: the mouse's strike and guard "faint at the bottom of Keys"
  (b20-keys-bottom); "The saddle pictures had no explicit Look
  Back"; the wheel did not take what the pointer crossed
  (lf-bow-wheel-test-down); E for mount, get down, talk and act: at
  kokpar it put him down (kokpar-intercept); five minutes for the
  crossing choice, several for Pitch (down-crossing-prompt,
  up-pitched).
- Opus: no keys on the screen, found in Pause after two minutes
  (b20-keys); E both talks and gets down; right-button aim stops
  the horse; the mouse "does not turn the lens until the canvas is
  clicked"; Escape opens pause instead of closing a talk; "The game
  never names the key at the moment you need it."
- Fixed, unjudged: a talk card holds E, Escape and the fight, an
  aim keeps the pace, the mouse is asked back as a panel shuts
  (a0c8e40; still wrong: the relock "is unseen" over the protocol);
  E never puts him down in a match or a race (9ab1233); the wheel
  aimed by the look (d06afee); steps name their key, buttons show
  keys when played on keys (e5eeca1); Keys opens with the mouse's
  rows (aeb4900); Pitch offered on the ground (065a809); the elder
  answers a told crossing (e10becf, 13dce18).
- Open: no Look Back named in the saddle; the relock unproved in a
  real browser.
- Evidence: 7.16's replay; test step-keys; the gate's touch-keys,
  aim-toggle and escape checks.
- Owed: the play job (ride, look back, draw, get down, guard, mend,
  whistle, swing up), by the pair; Jake's thumbs.

**B13** A line learned at one gate works at another. *Short.*
- Codex: learned to turn back after "One Behind" in move-up; in the
  drive the riders crossed his line and he "could not carry a visible
  turning rule between moves and the drive" (up-find-straggler,
  drive-passes); the crossing choice never came.
- Opus: cannot judge: "No move or drive ever started for me".
- Fixed, unjudged: the moves start by plain play and the tracker
  names the one thing to do (e10becf); the step's line at a load
  (13dce18); a drive cannot run off the map (c91b23d).
- Open: the drive's riders crossing the player's line (the lead's
  routing, item 9).
- Evidence: 7.4's four tests; 7.14's drive check; tests chapter14,
  move, move-guide, move-up.
- Owed: both moves and the drive by hand, by the pair.

**B14** Two players win one fight two ways. *Short.*
- Codex: stepping back and guarding both earned windows on Qaisar;
  "I did not see a second way carry that fight through"
  (a3f-inout-3, a3f-guarded-5).
- Opus: act1-foot "more than one way"; "within act4-foot and the
  barrow, one".
- Fixed: none. 6.8 (the axe) and 7.8 (bow, javelin) were skipped
  by their own rule (B14's note above); they come back if the lead
  files B14 as carrying over.
- Owed: the lead's call on 6.8 and 7.8; the stolen mares' fight by
  the pair, no stance named.

**B15** Players can say why they got down. *Short.*
- Codex: at the picket a reason he could see (a2f-picket-line); in
  storm-coming down because Tulpar balked at the cliff; at kokpar
  "by accident" (storm-east-road, kokpar-intercept).
- Opus: "Nothing in any door made getting down a choice I made":
  E at a talk (kokpar, move-down), knocked off (boss-kara-bek,
  boss-storm-walker), woken on foot (act2-foot).
- Fixed, unjudged: E at a talk or in a match never puts him down
  (a0c8e40, 9ab1233); a save keeps the saddle (e10becf); a rise taken
  across, and a balk said (0a89305, c37dc62).
- Open: one reason seen, by one reviewer; the rest were faults.
- Owed: the stolen mares and the question, by the pair.

**B16** A call seen from across the valley. *Short.*
- Codex: the banner at 94 m, then 165 m by the Journal; "I could not
  pick out a world sign in time"; the tracking gone before he came
  (call-panoramic, call-go, call-result).
- Opus: "No dust, no sign over the valley, no word before CALL
  LOST" (stamp2-u-6).
- Fixed, unjudged: a stand-in column of dust or smoke at the sign,
  about 36 m (770cbf4): "the real sign is the graphics lane's";
  below the escarpment "the cliff hides any sign under about 140 m".
- Open: the real sign.
- Evidence: the gate's notice check; 5.4's test.
- Owed: the sign; 10 s at 300 m from each call, by the pair.

**B17** Riders who want something, and say it once. *Short.*
- Codex: "I did not identify a separate request from each flank
  rider"; "Horses went over the escarpment" again in other doors;
  "the words often stated the objective" (drive-passes, a3s-turnn).
- Opus: the herd's place said by Nurbol, others and Qaisar mid-bout
  (a3f-e9-1); Tulpar's turn of the head "several times a minute"
  (dm-b3-1); a storm line at midnight; "The riders speak status
  lines, not wants."
- Fixed, unjudged: a fact said once in five minutes a speaker, a
  call once each time it goes up, the storm line only for a closing
  cell, the head turn once in 240 s (e2ee803, ff7138b).
- Open: no flank rider who wants something.
- Evidence: tests chat, finds; 5.2's test.
- Owed: wants for the riders; a call with riders on the flanks, by
  the pair.

**B18** A move is herding; what arrives is kept. *Short.*
- Codex: in move-up a real choice to go back for a ewe, but "I could
  not associate the warning with a particular animal"; the arrival
  kept over a reload (step 6, the yurt, 688 tenge); move-down never
  started (up-reload-camp, down-road-journal).
- Opus: cannot judge: "No move began in move-up or move-down".
- Fixed, unjudged: the moves start and the tracker marks the stray
  (e10becf); the move down's line (13dce18); Pitch on the ground
  (065a809); lightning off the camp (76f17d6).
- Open: the stray seen as an animal; the move down played to its
  arrival and a reload by no one.
- Evidence: 7.7's check; tests move, move-up, move-weather,
  move-guide.
- Owed: both moves to arrival and reload, by the pair.

**B19** Ten seconds beside a console trailer. *Short; unfelt for
Jake.*
- Codex: dust showed where the herd moved, "but heads and bodies
  bunched into a nearly uniform mass" (up-in-herd, up-close-gate).
- Opus: the herd at 30 m "a far, dark, uniform block with no dust
  and no stride" (stamp2-u-6); "Our herd at speed is not framed, not
  close, not separate horses."
- Fixed: none for the herd at a run.
- Open: the herd's stride, spread and dust; its framing.
- Evidence: 1.9's clip check; 7.8's.
- Owed: the herd; 1.9's clip beside herd film, by the pair; Jake on
  his phone.

**B20** Each screen worth a screenshot. *Short.*
- Codex (his table): keep the Journal and the Rider and Horse sheet;
  not the Map, the Saddlebags, the Shop, Settings, or Pause as a
  whole (b20-map, b20-bag, b20-shop, b20-settings, b20-keys,
  b20-pause).
- Opus: map names cut or under icons (b20-map-1, bg-map-1); the bag
  icons only; the step title cut with "..."; "I would keep the map's
  painted look; not the others."
- Fixed, unjudged: map names placed, bag items named, the title
  wraps (e5eeca1); the shop's list fades, Graphics on its own line,
  brighter notes, Keys' rows, the legend centred (aeb4900). Not
  done: "the pause's settings block is still the screen's bulk, a
  layout call" (aeb4900).
- Open: the pause.
- Evidence: 4.7's replay of every screen; test map-labels; boards
  docs/look/gates/8.10-gate4/fixes-hud, fixes-hud2, fixes-screens.
- Owed: the pause; a still of each screen in three views, by the
  pair.

**B21** On a ride: two readouts, mid-screen clear. *Short.*
- Codex: compass and distance, gait, the wind meter, the action
  buttons, the crosshair, health; the race's timer and beam,
  kokpar's lines and the Host's marks took the middle; a storm
  notice over the health (race-gate-1, kokpar-goat, a3s-tight-14,
  kara-third-equip).
- Opus: "six, not two"; the middle third crossed by the race's
  timer, place cards ("THE SHEPHERDS RAMP", dm-b1-1) and kill
  rewards (a4f-b2-1); speaker lines over the hp bar.
- Fixed, unjudged: the plate first under the step, the stack to the
  top third, the race's box to the step's place, xp and tenge off
  the horse, a fight clears the line (e5eeca1).
- Open: six readouts on a ride where the bar says two; place cards
  across the middle.
- Evidence: 2.12's test; board fixes-hud.
- Owed: the count; 10 s of an open ride from a replay, by the pair.

**B22** The sound of every gait on every ground (Jake). *Unheard.*
- Codex and Opus: cannot judge.
- Evidence: the gate's listen check ("all 186 heard over -60 dBFS",
  20 gaits on grounds, 2026-12-15); tests corner-sound,
  opening-sound, valley-sound, signs-sound, seals-sound, gold-sound.
- Owed: Jake's ears.

**B23** A seen twin for every warning (machine). *Short.*
- Codex: in call-stampede health 210 to 11 "and I saw no damage
  source or readable advance warning" (call-distance); a wolf reached
  him with "the visible body and attack cue below the grass"
  (a1f-ditch).
- Opus: the Storm Walker's hits of 40 to 47 "with nothing on screen
  but a small red arc", the striker out of frame (sw-b7-1, sw-b10-1);
  Qaisar's first blows under a talk card (a3f-b-2).
- Fixed, unjudged: a run down a steep slope costs no health
  (5d95d50); no blow under a card (a0c8e40); bosses heard to 90 m
  with an edge mark (e5eeca1); lightning off the camp (76f17d6); the
  wolf's stare in the picture (f9f302b).
- Open: the Storm Walker's blows on foot, not seen again since
  e5eeca1.
- Evidence: 2.11's test and each stage's sound test (the twin in
  the same frame), in the gate's tests.
- Owed: the twin tests green on the ship's commit; the Storm
  Walker on foot looked at again.

**B24** Fifteen minutes that play like a short film. *Short; unfelt
for Jake.*
- Codex: the leap and the gold room "the clearest sequence"; the
  Hall "dragged where the journal distance led me among three
  similar openings"; "Repeating whole rooms after a fall turned the
  late story into a series of separate fights"; the run ended in the
  Khan's foot duel, so the chase, the ride out and the credits were
  not judged (lf-hounds-end, lf-vault-jump-recovery,
  lf-khan-final-stand).
- Opus: cannot judge: never through the barrow; it "dragged in brick
  rooms that look alike".
- Fixed, unjudged: the mark under the mounds leads door by door
  (64b7575); rooms of their own (5407e57); the barrow's dead kept in
  a save (80f4a68); a save in the chase wakes to the chase
  (d98c032).
- Open: the chase, the herd freed, the sunrise and the credits:
  played by no reviewer.
- Evidence: each chapter's bot; 1.9's clips.
- Owed: 9.1's two runs, which play the whole; Jake.

**B25** No snag or trap in 200 runs; no error (machine). *Short.*
- Codex (answer, B25): the boundary and rock balks in call-stampede;
  on foot at the stream in the race; E at kokpar; rock and trunk
  balks in move-up and storm-coming; no crossing choice; no rope;
  the dark slope at -127,-23; the banks at boss-karabas and
  boss-storm-walker; the kara-bek wake; the chasm platform; the vault
  corner at 156,68.
- Opus (answer, B25): thirteen: the banner pole, the Hall at
  125.4,48.7, the ossuary corner, trunks at 66,-128 and 67,-216, the
  door spot at -106,-66, the cliff at x 70, Sarybai's missing answer,
  race gate 4 with no column, kokpar's unmarked edge, saves waking on
  foot, the arrow under the mounds, a talk card under blows, a wake
  45 m from the circle.
- Fixed, unjudged: trunks borne round, rises taken across (0a89305);
  the arena wake, the chasm said, the dead kept (80f4a68); the
  cairn's gates spaced (39c3220); the Hall's notch and the mark under
  the mounds (64b7575); a drop said in a fight (c37dc62); kokpar's
  edge (12e3c47); E at sport (9ab1233); the saddle kept, the moves
  started (e10becf); the crossing answered (13dce18); the picket's
  reach (4e740da); Pitch (065a809); men give way on a bank (5f4301f);
  a talk card (a0c8e40); the wake out of the pine (9803def); the
  vault corner at 156,68, where he was dithered out against the wall
  (efaa808). Not a trap on HEAD: the ossuary corner (64b7575's
  line).
- Machine as it stands: stuck-scan "0 traps" (gate of 2026-12-15 on
  f22d424). The quick swarm on 9bcf0e1 had no clean run: a body
  through another in each, 1 to 10 frames; seed 4 looped on "Arrows
  at the Butts" until its 150 minutes ran out (docs/FEEL.md, "Time
  limits on V2"). The gate's swarm-deaths fails on that swarm: "1
  death before level 3 ... r003-s3 L2 mq_wolves:0 at 114,57". No
  full swarm (200 runs) has been run on V2.
- Open: the Butts loop; the bodies' frames; the early death.
- Owed: 9.2's full swarm, passing.

**B26** The lens is inside nothing, ever (machine). *Short.*
- Codex (answer, B26 table, 15 places): the rider's dither at
  62,-224; a trunk at 92,-135; the rock plane at 69,-150; rider and
  eagle at 170,-70; the yurt in the talk at move-down; a rival at
  kokpar; the red tent; the Captain's coat at 184,148; the kara-bek
  wake at -131,-95; the storm-walker bank at 193,-86; the barrow at
  115,62 and 144,45 and the Hall; the vault at 156,68; the Khan's
  coat at 164,75.
- Opus (answer, B26): the flag and its pole, the race's awning, a
  rider's head, his own rider, a red tent, trunks and crowns, a lit
  stone, his own head and shoulders, the barrow's pillars and walls.
- Fixed, unjudged: what is drawn is the lens's solid, a staged shot
  kept out, the picture holds the foe (ba9726d, 80be56c, af77d15,
  b2dfb64: door sweeps "race-valley 47 to 1, act2-foot 372 to 0,
  karabas 119 to 0, kokpar 19 to 0"); the lens put with him at once,
  out of his head, over the grass, off a cliff's long face (33be1fa:
  the storm-walker bank "34 of 34 frames in the rock, now none");
  the kara-bek wake (9803def: 30 of 31 frames to 0 to 2 of 35); the
  watch's false positives (30b8864); his back to a wall on foot, the
  lens craned 3.4 m over him (efaa808: the vault at 156,68, the
  Khan's fight at 164,75; still wrong: "the Khan's capsule is a
  man's (scale 1) under a figure drawn 1.65 times, so a lens beside
  him can stand in his sleeve"). Left as it is: the Captain's coat
  at melee, "0 to 5 of 57 frames, all inside the watch's margin
  only" (9803def's line).
- Machine as it stands: the gate's lens check passes (2026-12-15 on
  f22d424; efaa808's line: green again on it). The quick swarm on
  9bcf0e1 counted 3178 to 15086 lens frames a run, before 33be1fa
  and 30b8864; no swarm since.
- Open: the Khan's sleeve; the swarm's lens frames.
- Owed: a swarm whose lens watch reads 0 on the ship's commit (9.2).

**B27** 60 on a ride; never under 30 in the run. *Unfelt: proxy
only, device unverified.*
- Codex and Opus: cannot judge.
- Evidence: docs/FEEL.md, "The phone (order 9.3)": the quieter run
  on 933f9aa, fewest 36 frames a second, median 60, 0 s under 30
  (proxy); the gate's phone-draws check (under 200 draws and 1.5 M
  triangles at 12 places, 2026-12-15).
- Owed: Jake's own phone. A proxy run on the ship's commit is
  advised: 933f9aa is 172 commits behind HEAD.

## What the ship (9.5) still needs

As of 2026-12-15, HEAD c359a7b. Each line is open until its evidence
is filed.

- [ ] **9.1, two runs by hand.** Codex and Opus, each from a new save
  to `game:complete` at 402 by 874, no debug step. The brief and
  tasks are ready (`docs/look/gates/9.1-runs/`, 35eab4c); no answer
  is filed. They also judge B24 whole.
- [ ] **9.2, the swarm.** A full swarm (200 runs) passes. None has
  run on V2. The last quick swarm (9bcf0e1, 5 runs) had no clean
  run, and the gate's swarm-deaths fails on it. At V2's limits (main
  7520 game s, side 10770) and two at once, the runs of that swarm
  took 46 to 68 wall minutes each: 200 runs is about four days of
  wall time. Jake's call (asked by the lead): run it, or file B25
  short on a stage
  swarm (40 runs, about 20 hours).
- [x] **9.3, the phone.** Rerun on 933f9aa on a quieter machine
  (load 4-13): fewest 36, median 60, 0 s under 30; 7.8's check
  passes; filed in docs/FEEL.md as proxy, device unverified. Not
  done: a proxy run on the ship's commit itself.
- [ ] **A green gate on the ship's commit.** The gate of 2026-12-15
  on f22d424 (clean clone, gate-red lane) is red on two: swarm-deaths
  (the old swarm, above) and first-load ("the median title at 5.1 s,
  over 5.0 s", with the machine's load at 14 to 31). Commits since
  say "gate owed": the Host's horses (f3ca0b8), the seated skirts
  (1573a58) and his back to a wall (efaa808); the feast (5001b6c,
  inside that gate) did not measure its phone draws.
- [x] **B6's second rerun** (`b6-rerun2/`, 89b724c): the control is
  found; B6 stays short and its ten faults are routed.
- [ ] **The bars.** Every pair bar is short with fixes unjudged.
  Either a fresh pair is put on the bars whose faults were fixed
  (8.10 allows five rounds; two are spent on B6), or they ship as
  short. Open with no fix at all: B1 (turn on a pin, herd at
  distance), B3 (hands on the reins), B4 (faces and walks), B14 (two
  ways), B17 (wants), B19 (the herd at a run), B21 (six readouts),
  and parts of B5, B6, B8, B9, B10, B12, B13, B16, B20, B23, B25,
  B26 named under each.
- [ ] **Jake's own:** B22 unheard; B27 unfelt on a device; B1, B12,
  B19, B24 unfelt for him.
- [x] **The inventory** (9.4's other half): every line reads remade,
  kept, retired or short (933f9aa; 531, 209, 11, 336 of 1,087). Its
  lines were not read again after 933f9aa.
