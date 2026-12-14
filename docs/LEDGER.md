# Nalati V2: the ledger

One line a bar, from the plan's appendix B. Each bar's judge, and how
it is judged, are under "How each bar is judged"; its evidence under
"Evidence". States: open, met, short, one model only, cannot be
compared, unheard, unfelt (V2-BUILD section 8).
Answers are linked, never paraphrased.

| #   | Bar            | What must be true                           | State  |
|-----|----------------|---------------------------------------------|--------|
| B1  | The horse      | Moving at 2, 20 and 80 m, never a toy       | open F |
| B2  | The horse      | True footfall; feet slide under 2 cm        | open   |
| B3  | The rider      | Holds a chest-up shot; hands on the reins   | open F |
| B4  | The people     | Thirteen faces and walks told apart         | open F |
| B5  | Beasts, dead   | Told apart in black silhouette              | open F |
| B6  | Beasts, dead   | Intent read above the grass and in the dark | open F |
| B7  | The ground     | One painted hand at 2 m and at 2 km         | open F |
| B8  | The ground     | No box, stripe or slab in any played frame  | open F |
| B9  | Light, weather | Every hour seats every object               | open F |
| B10 | Light, weather | A storm you watch coming for minutes        | open F |
| B11 | The wind       | One gust crosses grass, mane, smoke, rain   | open F |
| B12 | The hands      | Ride, look back, draw, get down, guard,     | open F |
|-----|----------------|---------------------------------------------|--------|
| B13 | In the saddle  | A line learned at one gate works at another | open   |
| B14 | On foot        | Two players win one fight two ways          | open F |
| B15 | Up and down    | Players can say why they got down           | open F |
| B16 | The valley     | A call seen from across the valley          | open F |
| B17 | The valley     | Riders who want something, and say it once  | open N |
| B18 | The camp moves | A move is herding; what arrives is kept     | open N |
| B19 | The run        | Ten seconds beside a console trailer        | open F |
| B20 | The screens    | Each one worth a screenshot                 | open F |
| B21 | The screens    | On a ride: two readouts, mid-screen clear   | open F |
| B22 | The sound      | Every gait on every ground                  | open   |
| B23 | The sound      | A seen twin for every warning               | open   |
| B24 | The story      | Fifteen minutes that play like a short film | open   |
| B25 | Nothing wrong  | No snag or trap in 200 runs; no error       | open   |
| B26 | Nothing wrong  | The lens is inside nothing, ever            | open   |
| B27 | The phone      | 60 on a ride; never under 30 in the run     | unfelt |

Open states from 0.9 (the table is held to 80 columns, so the words are
here): "open F" is "open: 0.9 faults filed", listed in
docs/look/gates/0.9-FAULTS.md; "open N" is "open: V1 has none". A plain
"open" has no 0.9 page. B27's "unfelt" is "unfelt: proxy only, device
unverified" (order 9.3): its figure is a proxy, and Jake has given none
from his own phone.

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
  it. A run on a quiet machine is owed.
- Refs: none; not a picture.

Gaps in the pack, for 0.9's gate-prep: no horse clip at 80 m (B1 is
bracketed by 35 and 250 m); no storm clip that lasts minutes (B10);
B12's and B21's HUDs are landscape only; B15 has four references.

## Evidence

Filled in as gates file answers under `docs/look/gates/`.
