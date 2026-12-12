# The zone review rubric, and why every room stalls near 7

Local files only, read 2026-12-12. Path key used in the links below:
`ZR` = `/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/`,
`SAGA` = `/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/`.
The score statistics below were computed by parsing the final JSON block
of all 20 merged `REVIEW.md` files (16 clean-room reviews across 9 rooms
and up to 3 rounds, plus 4 engine-zone reviews). They reproduce the
overall scores the catalogue prints (for example Nalati 6.16,
Cratefall R3 7.02), so the parsing is sound. "Merged" means the
merger's final score. Room shorthand: Bc Brasscap, Cf Cratefall,
Dw Driftwood, Mg Mossgate, PH Pine Hollow, ND Nine Dragon,
SD Signal Dunes, SR Sky Reach, Na Nalati; the digit is the round.

## 1. The exact rubric: criteria, how each is measured, and the anchors

### Takeaway
56 criteria in six equally weighted groups, each scored 0 to 10. The
only written anchors are six generic bands; "9–10" is one line,
*"Nailed it: its own style fully realised and detailed"*. **No
criterion has its own written anchor for a 9 or 10.** The only
per-criterion numbered anchor is "a 7 or more" for U3 to U5. Several
rules put hard caps under specific rows: U7 at 8 in a single-zone room,
unplayed W or M rows at 6, and U4 and P6 always `?`.

### Cited findings

**The scale (quoted exactly)** — [RUBRIC.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/RUBRIC.md)

| Score | Means                                                   |
|------:|---------------------------------------------------------|
| 0     | Missing                                                 |
| 1–2   | Junk: broken, placeholder, grey or a stand-in           |
| 3–4   | Half-assed: it works, but it's flat or unfinished       |
| 5–6   | Decent: finished and working, but plain; nothing sings  |
| 7–8   | Solid: AA or indie quality, polished, no junk           |
| 9–10  | Nailed it: its own style fully realised and detailed    |

- "The bands set the meaning, and the number inside a band says how far
  into it the zone gets." A category is the mean of its criteria, and
  the overall score is the mean of the six categories. The six count
  equally. — [RUBRIC.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/RUBRIC.md)
- The bar is a style that has been nailed, not AAA realism. Jake,
  2026-11-30: *"the art style can be different right it doesn't have
  to be AAA PS5; like Mario oddysey or Legend of zelda wind waker are
  fucking great. Like they nailed their styles and their art direction
  we are ranking them on how polished and great and detailed and AA
  Indie quality everything is. No junk / no trash / no half assing / no
  placeholder / no broken stuff"*. — [RUBRIC.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/RUBRIC.md)
- Reviewer brief: *"Be honest and specific. A score with no evidence
  is `?`. A 9 or 10 is rare: it means the style is nailed and detailed,
  like Wind Waker. Do not inflate."* —
  [REVIEWER-BRIEF.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/REVIEWER-BRIEF.md)
- **The only per-criterion numbered anchor**, for U3 to U5 (from
  Cratefall's HUD study): "a 7 or more needs most of these". The list:
  an action budget of "at most seven thumb buttons in a fight, one
  large primary (about 18 % of a landscape phone's height), every other
  at least 44 pt; icons, no labels, no padlocks"; "Context decides";
  "Information appears when it changes and fades when it doesn't";
  "nothing drawn between 30 and 70 % of the width and 22 and 75 % of
  the height but prompts, combat text, the crosshair and the waypoint";
  "Anything used less than once a minute lives in a menu"; phone
  portrait, phone landscape and desktop are "one system over the same
  slots, measured from the safe area". — [RUBRIC.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/RUBRIC.md)
- A different anchor appears outside the rubric. Pine Hollow's own
  in-room interim blind reviews use "5 is a competent hobby demo, 8 a
  polished shipped indie game, 10 the best in the genre". That is
  stricter at the top than RUBRIC's bands. —
  [pine-hollow REVIEW-R2-INTERIM.md](/Users/raynos/projects/game-demos/pine-hollow-clean-room/docs/REVIEW-R2-INTERIM.md),
  [REVIEW-R4-INTERIM.md](/Users/raynos/projects/game-demos/pine-hollow-clean-room/docs/REVIEW-R4-INTERIM.md)

**All 56 criteria (wording quoted from the rubric tables)** —
[RUBRIC.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/RUBRIC.md)

G, Graphics (Jake: *"Graphics & look feel, detail of the zone."*)
- G1 "Look and feel: its own style nailed; a wow from the first frame;
  never AI-concept slop"
- G2 "Detail of the zone: set dressing, materials and textures dense
  and right for the style"
- G3 "Light and image: light, shadow and sky sit things in the world,
  as the style needs"
- G4 "Composition: views are framed; it looks right from the road and
  the edges" (camera collision is scored here and under P4, not M9)
- G5 "Biomes look distinct: each place reads at a glance by shape,
  colour and light"
- G6 "Effects: hits, spells, weather, water and fire effects match the
  style"

W, Good zone, good content, good world
- W1 "First five minutes: a hook, and the way is clear"
- W2 "Zone depth: enough places, biomes and content for its level
  range, none of it filler"
- W3 "Zone quests: a multi-step main quest and side quests with a
  reason and a payoff"
- W4 "Zone enemies: several types per band, rare variants, elites as
  soft gates"
- W5 "Special bosses: a final boss and named elites, each a set piece,
  never fought by accident"
- W6 "Combat activities: arenas, waves, contracts, hunts, each
  different"
- W7 "Non-combat activities: traversal toys, puzzles, races, vistas,
  things to do without a fight"
- W8 "Exploring pays: hinted secrets, caches, finds"
- W9 "Density and flow, timed over 15 min of play: a notice per 20–40
  s, an interaction per 1–2 min, a set piece per 5–15 min; it ebbs and
  flows". The pilot anchor defines a notice as "something new to look
  at or hear about (a place, an NPC, an event, a sighting, a reveal).
  Loot lines, chat lines, streak pops and repeated toasts are not
  notices; they are HUD noise, scored under U3. Time by the game clock,
  tool pauses left out."
- W10 "Built well: paths read, roads lead somewhere, you traverse
  cleanly with no snags or dead walks"
- W11 "Happenings: a timer, a fail branch, a signal seen from afar"
- W12 "Its own pillars, a signature moment, the original zone's charm"

M, Good and fun MMO (scored "on what a player meets, not on how it is
authored")
- M1 "Feels alive like an MMO: NPCs on routines, other adventurers,
  chat, events going on without you"
- M2 "Levels from kills across clear bands; con colours; grey or yellow
  "!" givers by level"
- M3 "A hub: NPCs who talk, quest givers, vendors, a contract board"
- M4 "Quests, chat and shops work as systems: accept, track, turn in,
  talk, buy, sell"
- M5 "Loot and economy: drops, a currency with a sink, upgrades worth
  buying"
- M6 "Core loop: fight, reward, get stronger, go harder; a 15 min
  session ends on a payoff"
- M7 "Combat is fun: fair (at most 2 attackers, telegraphs, off-screen
  warnings) and varied"
- M8 "Movement and mounts: running, jumping, climbing and riding feel
  good and fast enough"
- M9 "Camera controls: D35 (third person, first person for a drawn
  ranged weapon), smooth swaps; on desktop, right-click aim is a
  toggle". Pilot anchor: "A bow drawn at the hip that stays over the
  shoulder is a miss against D35."
- M10 "Audio: music by place and fight, SFX with weight, ambience that
  sets the place"
- M11 "World systems and return: day and night, weather, and at least 3
  reasons to come back"
- M12 "Verdict: after the boss, would you play another zone?"

A, Well animated, well detailed
- A1 "Main character model: detailed, on style, gear that shows"
- A2 "Main character motion: starts, stops, turns, feet on slopes,
  jumps and climbs"
- A3 "Combat animations: swings and shots with weight, hit-stop, hit
  reactions, deaths"
- A4 "Enemy models: detailed, on style, each type distinct by
  silhouette"
- A5 "Enemy animations: idle, move, telegraphed attacks, hit and death"
- A6 "NPC models: detailed, on style, each one recognisable"
- A7 "NPC animations: idle, talk, routines, reactions"
- A8 "Mounts and creatures: models and motion as good as the rest"

U, UI and HUD well designed
- U1 "Title screen: sets the zone's tone; clean start"
- U2 "Loading screen: detailed, worth looking at"
- U3 "HUD: minimal, nothing permanent and busy; one chip, one toast
  slot; HP only in combat"
- U4 "HUD on the phone: portrait and landscape, no overlaps, thumb
  controls that never move"
- U5 "HUD on desktop: a full MMO HUD (GW2, Black Desert)"
- U6 "Minimap: readable at a glance; shows what matters nearby"
- U7 "World map and zone map: you can plan a route from them; pins,
  fog, legend"
- U8 "Character and inventory screens: gear, stats and items clear and
  good to use"
- U9 "Quest HUD and quest log: the next step is always clear; the log
  is easy to read"
- U10 "Chat and shop UI: chat is light (an icon and a badge); buying
  and selling is quick"
- U11 "Hints once, the first time; no dev chrome for players"

P, Polished and detailed, no slop
- P1 "No placeholder: no stencils, grid floors, plain blocks, grey,
  stand-ins"
- P2 "No slop: one style, everything sits right, no half-assed corner"
- P3 "Every seen m² polished; holds up in a 360° orbit"
- P4 "Physics works: props, bodies and collisions behave; nothing
  jitters, floats or clips"
- P5 "Stability: no errors, soft locks, or falls through the world"
- P6 "Steady frame rate at phone size, no hitches; draw calls,
  triangles and heap from a perf overlay where the zone has one"
- P7 "Sanity check of done: a run from level 1 to the boss works with
  no forged save; death and restart work; a "zone complete" moment".
  Pilot anchor: three parts, "Score the parts seen"; "A run boosted by
  the zone's own debug tools counts, but say so."

**Pilot anchors that cap rows (quoted)** — [RUBRIC.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/RUBRIC.md)
- "**U4:** `?` for every lane."
- "**Played or not:** a W or M row that was not played is capped at 6,
  or `?`. Media frames can support a G or A score, not a fun score."
- "**U7 in a single-zone clean room:** with no world beyond the zone,
  score the zone map alone, capped at 8."
- M10: "the lane can't hear. It lists what exists (music per place and
  fight, SFX coverage, ambience) and scores the coverage; the sound
  itself is `?` until Jake listens."
- "Touch feel (U4) and the frame rate on the device (P6) stay `?` until
  Jake plays it."

**Where each criterion comes from.** Each row carries a "From" tag
pointing at Jake's own sources. These include GW2 §4.4 for W9's
density targets, KS (the Kitchen Sink, "it plays like an MMO zone"),
D35 for the camera, and WC D60 "Every seen m², full polish" for P3. —
[RUBRIC.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/RUBRIC.md), [WHAT-GOOD-LOOKS-LIKE.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/WHAT-GOOD-LOOKS-LIKE.md)

### Inferences
- The scale makes 9 to 10 a *style* judgement ("its own style fully
  realised and detailed") laid over every criterion, including systems
  rows like M4 or U9. For a row like M4 ("accept, track, turn in, talk,
  buy, sell"), nothing written says what a 9 needs beyond "works". My
  reading: a reviewer with no anchor for "more than working" stops at
  7 or 8.
- In a single-zone room, U7 can never exceed 8. With U4 and P6 always
  `?`, a 9.5 overall needs nearly every one of the 54 scored criteria
  at 9 or 10. Worked example: for U to reach 9.5 with U7 at 8, the
  other nine scored U rows must average 9.67.

### Gaps
- No written anchor exists for a 9 or 10 on any single criterion. The
  pilot's "sharper anchors" section covers U4, P7, W9, M9, played-or-not
  and U7 only; none speaks to the top band.

## 2. How reviewers play and gather evidence; what can never be credited; what `?` does

### Takeaway
Each review is two blind AI lanes and a merger. They play in headless
Chrome at three emulated viewports, the first 15 minutes by hand and
the walks by the room's own bot. They cannot hear sound, cannot touch
a real phone, and cannot measure the device's frame rate. So U4 and P6
have never been scored in any zone, and M10 scores only "coverage". A
`?` is left out of the average; it does not count as zero or five.

### Cited findings
- The method in short: read the zone's description; "Play it, never
  only read its code"; "Play in a headless, phone-sized portrait
  browser, then landscape, then desktop. Do the first 15 minutes by
  hand (timing W9 as you go), then one fight in every band, an elite
  and the boss. Open every screen: title, loading, map, character,
  inventory, quest log, chat, shop." Clean-room media frames "count as
  evidence". — [RUBRIC.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/RUBRIC.md)
- Viewports are "phone portrait 402×874, phone landscape 874×402,
  desktop 1440×900". The browser is driven by the `agent-browser` CLI,
  and the room's bots (`tools/play.sh`, `?god` flags) do "the walk
  between the fights you play". — [REVIEWER-BRIEF.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/REVIEWER-BRIEF.md)
- "The machine is shared with up to seven other reviewers. Frame rate
  is measured under that load: report what you see, and score P6 `?`
  unless the evidence is clear either way." —
  [REVIEWER-BRIEF.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/REVIEWER-BRIEF.md)
- "Fun is judged by Jake in the end; the lane's W and M scores are
  evidence for him (GW2: bots measure, Jake judges)." —
  [RUBRIC.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/RUBRIC.md)
- How Nalati R1 was played. Opus did "15 min 18 s by hand at phone
  portrait", then "Elites and bosses seen through the bot only". Codex
  played "a recorded 15-minute opening by hand on synthetic touch",
  then hand fights in every band, the Captain and both Khan phases,
  "with the zone's bot doing the walks between". The merger "opened
  the captures behind every split of two or more" and checked three
  claims in source, so "the zone was not served again". —
  [cleanroom-nalati/REVIEW.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-nalati/REVIEW.md)
- Codex lanes sometimes play "with the simulation paused between its
  inputs". On Cratefall R3 that made the first band look easy to Codex
  while Opus died; the merger had to settle it with its own bot runs.
  — [cleanroom-cratefall-r3/REVIEW.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-cratefall-r3/REVIEW.md)
- **U4 and P6 are `?` in all 20 merged reviews.** The catalogue says U4
  is "Unscored in every zone ... The bar is Genshin on an iPhone 17
  Pro" and P6 is "Unscored everywhere: lanes shared one machine". —
  [CATALOGUE.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/CATALOGUE.md); my parse of every REVIEW.md JSON
  block.
- On Nalati, Opus's draft scored U4 at 6. The merger set it back to
  `?` by the rubric and noted: "Layout alone would score about 5"
  (8 to 11 pad buttons, 36 px menu buttons). —
  [cleanroom-nalati/REVIEW.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-nalati/REVIEW.md)
- M10 on Nalati scored 8 from coverage alone: "Neither reviewer could
  listen, so mix, impact weight and iPhone audio unlock are unknown".
  — [cleanroom-nalati/REVIEW.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-nalati/REVIEW.md)
- **What `?` does to the average:** the board's rollup averages only
  the scored criteria
  (`v = [... if z['scores'][k] is not None]; sum(v)/len(v)`), so a `?`
  drops out of the mean. — [board/rollup.py](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/board/rollup.py),
  lines 50–52. The rubric's own rule: "An unmeasured criterion is `?`,
  never a middling 5." — [RUBRIC.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/RUBRIC.md)
- The 8+ evidence rule was offered but never adopted. Codex "scores
  higher mostly by citing curated media frames (586 citations against
  Opus's 79), widest on G and A". The proposal was "a score of 8 or
  more needs a played shot". Jake answered *"Optional."*, so "no hard
  rule; the merger weighs whether a played shot backs an 8 or more". —
  [zone-review PLAN, ZR17](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/2026-11-30-opus-zone-review-PLAN.md).
  The Mossgate R3 merger applied it anyway: "No merged 8 rests only on
  a curated library frame." —
  [cleanroom-mossgate-r3/REVIEW.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-mossgate-r3/REVIEW.md)
- The reviewers' scratch captures (`O/`, `C/`) were deleted on
  2026-12-03 (11 GB): "the `O/` and `C/` shots the reviews cite are
  gone; the reviews' text and the rooms' `docs/media/` remain". —
  [zone-review PLAN, ZR13](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/2026-11-30-opus-zone-review-PLAN.md)
- A trap in the phone captures, from the remaster audit. "A headless
  browser has no coarse pointer, so every "phone" shot at 402×874
  before `c9a8633` ran the desktop tier" (Pine Hollow). The fix was
  `?tier=phone`. — [remaster-audit/review-2026-12-04/pine-lanes.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/remaster-audit/review-2026-12-04/pine-lanes.md)

### Inferences
- These can never be credited under the current method: sound quality
  (M10 is capped by what code and data show exists); touch feel and
  thumb reach (U4); real-phone frame rate and heat (P6). Anything else
  needs a played moment inside a roughly 15-minute hand session plus
  bot walks. A W or M feature that neither lane meets by hand is capped
  at 6, and a feature seen only in media stills cannot earn a fun
  score.
- Because `?` is dropped, U4 and P6 neither help nor hurt. A V2 plan
  cannot raise the score through them, so the 54 scored rows carry
  the whole target.
- The 15-minute hand window is what W1, W9, M6 and M7 are judged on. A
  room's best content after minute 15 reaches these rows only through
  the bot, or through the reviewer choosing to play it.

### Gaps
- There is no written time box for the whole review (only the
  15-minute hand window). ZR3 asked that "each agent's time is noted",
  but I found no recorded durations.

## 3. Best merged score per criterion across every room and round

### Takeaway
**No merged score of 9 or 10 has ever been given: 0 of 864 scored
merged cells across 16 clean-room reviews.** The best on any
criterion is 8. One raw 9 exists, Opus's W12 for Mossgate R2, and the
merge took it down to 8. The highest overall ever is Cratefall R2 at
7.14. Sixteen criteria never passed 7, and two (W10, P4) never passed
6.

### Cited findings
Computed from the JSON block of every clean-room `REVIEW.md` under
[ZR](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/CATALOGUE.md). "Max" is the best merged score, "Mean" the mean
over 16 reviews, "Na" is Nalati R1, and the flag `<=7` means no room
ever scored above 7.

| Id  | Max | Mean | Na | Flag | Reached by (room+round)              |
|-----|----:|-----:|---:|------|--------------------------------------|
| G1  |   8 |  7.1 |  6 |      | Bc1 Cf1 Cf3 Dw2 Mg2 Mg3              |
| G2  |   7 |  6.2 |  6 | <=7  | Bc2 Cf1 Cf2 Cf3 Mg2 Mg3 PH2          |
| G3  |   8 |  7.1 |  7 |      | Bc2 Cf1 Cf2 Cf3                      |
| G4  |   7 |  5.6 |  6 | <=7  | Cf1                                  |
| G5  |   8 |  7.5 |  7 |      | Bc1 Bc2 Cf1 Cf2 Dw1 Mg2 Mg3 ND1 +2   |
| G6  |   8 |  6.6 |  6 |      | Cf1 Dw2                              |
| W1  |   8 |  6.5 |  6 |      | Cf1                                  |
| W2  |   8 |  7.8 |  8 |      | 13 of 16 reviews, incl. Na1          |
| W3  |   8 |  7.4 |  8 |      | Bc2 Cf1 Cf2 Mg3 ND1 Na1 SD1          |
| W4  |   8 |  7.5 |  8 |      | Bc2 Cf2 Cf3 Mg2 Mg3 ND1 Na1 SD1      |
| W5  |   8 |  7.0 |  8 |      | Cf1 Cf2 Cf3 Mg3 Na1                  |
| W6  |   8 |  6.8 |  7 |      | Cf2 Cf3 Mg2                          |
| W7  |   8 |  7.4 |  7 |      | Bc1 Bc2 Cf2 Dw2 Mg2 ND1 SR1          |
| W8  |   8 |  6.8 |  7 |      | Cf1 Cf2 PH2                          |
| W9  |   8 |  6.2 |  6 |      | Mg2                                  |
| W10 |   6 |  4.9 |  6 | <=7  | Bc2 Cf1 Cf3 Na1                      |
| W11 |   8 |  7.2 |  6 |      | Bc2 Cf1 Cf2 Cf3 Dw2 PH2              |
| W12 |   8 |  7.8 |  8 |      | 13 of 16 reviews, incl. Na1          |
| M1  |   8 |  5.8 |  5 |      | Cf1 Cf2 Dw2                          |
| M2  |   7 |  6.4 |  6 | <=7  | Bc1 Bc2 Cf2 Cf3 Mg1 Mg2 ND1 PH2      |
| M3  |   8 |  7.6 |  8 |      | 12 of 16 reviews, incl. Na1          |
| M4  |   8 |  6.6 |  6 |      | Bc2 Cf2 Dw2 Mg3                      |
| M5  |   7 |  6.3 |  6 | <=7  | Cf1 Cf2 Dw2 Mg2 Mg3 PH2 SD1          |
| M6  |   7 |  6.3 |  6 | <=7  | Bc2 Cf1 Cf2 Cf3 Mg1 Mg2 Mg3 SD1      |
| M7  |   8 |  5.5 |  5 |      | Cf2                                  |
| M8  |   8 |  6.7 |  7 |      | Cf2 Mg2                              |
| M9  |   8 |  6.6 |  6 |      | Dw2 Mg3 PH2                          |
| M10 |   8 |  7.4 |  8 |      | Cf1 Cf2 Cf3 Mg1 Mg2 Na1 PH2          |
| M11 |   8 |  6.6 |  7 |      | Cf1 Cf2 Cf3 Dw2 Mg2                  |
| M12 |   8 |  6.6 |  7 |      | Mg3                                  |
| A1  |   8 |  6.4 |  5 |      | Cf2 Mg3                              |
| A2  |   7 |  6.1 |  6 | <=7  | Cf3 Mg2 Mg3 ND1                      |
| A3  |   8 |  6.5 |  6 |      | Cf2                                  |
| A4  |   8 |  6.8 |  6 |      | Cf1 Cf2 Cf3 Mg2                      |
| A5  |   8 |  6.6 |  7 |      | Cf2                                  |
| A6  |   7 |  5.8 |  6 | <=7  | Bc2 Cf1 Dw2                          |
| A7  |   7 |  5.1 |  5 | <=7  | Mg3                                  |
| A8  |   8 |  6.4 |  6 |      | Mg2                                  |
| U1  |   8 |  7.4 |  8 |      | 11 of 16 reviews, incl. Na1          |
| U2  |   8 |  4.5 |  0 |      | Cf1 Cf2 Cf3 Dw2 Mg2                  |
| U3  |   7 |  4.9 |  4 | <=7  | Mg3                                  |
| U4  |   ? |    ? |  ? | never| never scored (always ?)              |
| U5  |   8 |  6.2 |  6 |      | Cf2 Cf3                              |
| U6  |   8 |  6.8 |  6 |      | Mg2                                  |
| U7  |   8 |  6.7 |  5 | cap 8| Mg2 Mg3                              |
| U8  |   8 |  6.8 |  5 |      | Cf1 Cf2                              |
| U9  |   7 |  6.8 |  7 | <=7  | 13 of 16 reviews, incl. Na1          |
| U10 |   8 |  5.4 |  4 |      | Cf2                                  |
| U11 |   7 |  5.9 |  4 | <=7  | Bc1 Bc2 Cf2 Cf3 Dw2 Mg3              |
| P1  |   8 |  6.5 |  6 |      | Mg2                                  |
| P2  |   7 |  5.9 |  6 | <=7  | Cf1 Mg2 Mg3                          |
| P3  |   7 |  5.7 |  6 | <=7  | SR1                                  |
| P4  |   6 |  4.9 |  5 | <=7  | Cf1 Cf2 Cf3 Mg2                      |
| P5  |   7 |  6.1 |  7 | <=7  | Bc2 Cf1 Cf2 Cf3 Na1                  |
| P6  |   ? |    ? |  ? | never| never scored (always ?)              |
| P7  |   8 |  6.1 |  8 |      | Na1                                  |

**Never above 7 (16 rows):** G2, G4, W10 (best 6), M2, M5, M6, A2, A6,
A7, U3, U9, U11, P2, P3, P4 (best 6), P5. **Never scored:** U4, P6.
Nalati R1 already ties the best on W2, W3, W4, W5, W10, W12, M3, M10,
U1, U9, P5 and P7. On those rows the only way up is a score no room
has had.

**What earned the best score, one line each.** The quotes are from the
merged notes of the review named; most are also in
[CATALOGUE.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/CATALOGUE.md).
- G1 8 (Dw2): "a painted Wind Waker sky ... cut-paper cloud banks ...
  nothing looks like AI concept art". Mg3: pencil land "until a flame
  paints it", "a real wow inside two minutes".
- G2 7 (Cf3): Brasswick "dense", "each band carries its own dressing",
  "clear purpose and scale".
- G3 8 (Bc2, Cf3): "Long raking late sun ... one late-afternoon image
  everywhere"; a full day cycle, rain that "wets the ground into
  reflections", shadows that "seat props and the hero".
- G4 7 (Cf1 only): framed shots on the title, fly-over and Titan intro,
  but even there "The follow camera crams itself into geometry". It
  fell to 6 in Cf2 and Cf3. — [cleanroom-cratefall/REVIEW.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-cratefall/REVIEW.md)
- G5 8 (Bc2, Mg3 and others): "Each world reads at a glance by shape,
  colour and light".
- G6 8 (Dw2): storm, lightning, a waterspout that threw the boat,
  "Telegraph cones, rings and sectors are clear and on-style".
- W1 8 (Cf1 only): "START to control in about 8 s", a yellow "!" in
  the first frame, "fighting outside the gate by 2.5 min, level 2 at
  3.5 to 4.3 min". — [cleanroom-cratefall/REVIEW.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-cratefall/REVIEW.md)
- W2 8: Bc2 has "about 30 named places, 246 open-world spawns ... three
  dungeons", and in Cf3 "none of it felt like filler".
- W3 8 (Mg3, Na1): Nalati's "Eleven main chapters of four or five
  steps ... written with character and a reason".
- W4 8 (Bc2, Cf3): "a rare for every common", "named elites as soft
  gates".
- W5 8 (Cf3): the Titan, "three named phases", a skill check in which
  "a careless attack-only bot died five times".
- W6 8 (Cf3): "Each activity has its own rule"; in Mg2 a ring that
  "started wave one" and a raid "has a fail branch".
- W7 8 (Dw2, ND1): sailing, ziplines, a tide bell, and toys that
  "change how you reach objectives"; Nine Dragon's dive is "the best
  thing in the zone".
- W8 8 (PH2): a hint led to a real cache, and "The find paid 40
  silver, a recipe and a level, then counted for a daily contract ...
  so it paid twice."
- W9 8 (Mg2 only): "27 notices in 15 minutes (one per 33 s)"; Codex
  logged 38 (median gap 19 s) and 4 set pieces. — [cleanroom-mossgate-r2/REVIEW.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-mossgate-r2/REVIEW.md)
- W10 6 (Bc2): "Roads, telegraph lines and pennants lead to places",
  but "Straight lines snag on porches, tent walls and fences". —
  [cleanroom-brasscap-r2/REVIEW.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-brasscap-r2/REVIEW.md)
- W11 8 (Bc2, Cf3): timer, fail branch and light pillar "seen in play";
  the CRATEFALL drop "pulled a player back across the map".
- W12 8 (13 reviews): Brasscap's train and Queen; Cratefall's
  "Everything hangs on crates".
- M1 8 (Cf2, Dw2): "Simulated adventurers with names and titles ...
  zone chat runs Trade, Zone and Group lines that react to the drop";
  Dw2's "Crew nearby" list. — [cleanroom-cratefall-r2/REVIEW.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-cratefall-r2/REVIEW.md)
- M2 7 (Bc2, Cf3): levels from kills and hand-ins, con colours, yellow
  "!" and "?" on the map.
- M3 8 (12 reviews): Brasscap is "one walkable street" where "you can
  tell where to buy, whom to see".
- M4 8 (Bc2, Mg3, Dw2): "Every system worked first time for both".
- M5 7 (Mg3): a kiln upgrade at 65 acorns (+12 % damage), "an upgrade
  worth buying".
- M6 7 (Bc2, Cf3): both 15-minute sessions "ended on a payoff".
- M7 8 (Cf2 only): "Ground telegraphs before hits, off-screen red
  arrows, dodge, counter, break and finisher, and per-elite mechanics"
  (7 in Cf3, where "the first band costs nothing if you fight").
- M8 8 (Cf2, Mg2): "sprint, roll, jump, wall climb, ladder, grapple
  swing and hoverboard tricks feel distinct"; a horse at "about 15
  m/s".
- M9 8 (Dw2, Mg3): "drawing the harpoon slides to first person ... in
  0.26 s"; "right-click is a toggle (camera blend 0 to 1 and back)".
- M10 8 (PH2, Na1, Cf3): coverage only. Nalati's "generative score
  with states ... on Kazakh instruments; 113 SFX ... 17 ambience
  loops".
- M11 8 (Cf3, Dw2): day/night with night-shift enemies, a Storm Hour,
  supply drops, "many reasons to return".
- M12 8 (Mg3 only): "Yes from both lanes".
- A1 8 (Mg3, Cf2): "an appealing chibi ... holding up close"; Cf2's
  Rook with "the loadout shown on the back".
- A2 7 (Cf3, Mg3): "Starts and stops show acceleration"; distinct
  mantle, ladder and grapple motions.
- A3 8 (Cf2 only): "Rook plants into the heavy sword swing ...
  separate windup, contact and reaction on video". It fell to 6 in
  Cf3.
- A4 8 (Cf3): "Every family has its own silhouette and story".
- A5 8 (Cf2 only): "Mite lids wind up before their pounces ...
  Gatecrasher ... flinches and breaks apart".
- A6 7 (Bc2, Dw2): "The close-ups hold up: Larkin's face, eyes and
  brows ...".
- A7 7 (Mg3 only): "Travellers walk through the yard and queue at
  shops, the talk shot reframes the speaker", expressions at hand-ins.
- A8 8 (Mg2 only): "The boar is the best-animated thing in the zone:
  it grazes, notices, backs off, paws, charges, skids".
- U1 8 (11 reviews incl. Na1): Dw2 has a live title world that changes
  with your save, plus "a save card with chapter, level, place".
- U2 8 (Cf, Dw2): "a crate-stacking mini-game, zone lore, rotating
  practical tips ... per-part progress".
- U3 7 (Mg3 only): "At rest only the book, tracker, minimap and
  thumbs; HP and the large tracker fade in quiet legs".
- U5 8 (Cf2, Cf3): "hotbar with keybinds ... a chat window with tabs
  ... reading like GW2".
- U6 8 (Mg2 only): "A painted parchment disc with paths, lit and cold
  fires, red foe dots ... edge arrows".
- U7 8 (Mg2, Mg3; the cap): "fog on unwalked countries, a legend and
  zoom: enough to plan a route".
- U8 8 (Cf1, Cf2): "attributes that say where each comes from".
- U9 7 (13 reviews): the tracker "updates as fires are lit".
- U10 8 (Cf2 only): "Chat rests as an icon with a badge ... one-tap
  'Sell all'".
- U11 7 (Bc2, Cf3): "Each tip ... appeared once, near the action that
  needed it, in player terms".
- P1 8 (Mg2 only): "authored down to posts, roofs, little fires".
- P2 7 (Mg3, Cf1): "One style held from title to end card".
- P3 7 (SR1 only): "Free-camera orbits ... hold up with no unfinished
  backs".
- P4 6 (Cf): "Collisions held through long sessions; debris flies and
  settles"; yet even Cf2 notes "Collision snags are common and stop the
  capsule dead instead of sliding it".
- P5 7 (Cf3, Bc2, Na1): "No page errors across long sessions".
- P7 8 (Na1 only): "Both reached the end from a fresh level-1 save
  with no forged state ... got the "The steppe is quiet" card".

**The lone raw 9.** Opus, Mossgate R2, W12: "The pillars are clear and
they hold up in play: you carry a flame, light the fires, and wake a
sketched world into colour. It runs from the first brazier to the end
card ... The flame is also a weapon buff and a key". Its weakness: "The
underground zones wake less visibly than the surface does." Merged: 8.
— [cleanroom-mossgate-r2/opus.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-mossgate-r2/opus.md)

**Overall scores of every clean-room review** (from the JSON):
Cf2 7.14, Cf1 7.07, Mg2 7.07, Cf3 7.02, Mg3 6.94, Bc2 6.82, Dw2 6.68,
PH2 6.42, Bc1 6.17, Na1 6.16, ND1 6.14, SD1 5.94, SR1 5.84, Dw1 5.80,
Mg1 5.76, PH1 5.40. The catalogue prints the newest round of each zone
only (so it shows Cf3 7.02, not Cf2 7.14). — [CATALOGUE.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/CATALOGUE.md)

### Inferences
- A merged score above 8 has never been given, so the top cluster sits
  at 7 to 8. The top reviews put 42 to 43 of 54 criteria at 7 or 8
  (Cf2: 15 sevens and 27 eights; Mg3: 30 sevens and 14 eights). Even a
  room scored 8 on every row would read 8.0.
- The catalogue text is partly stale against its own table. It says
  "Mossgate R2 and Cratefall R3 (both 7.2)", while the table lists Mg3,
  and several "best" claims in the prose cite Mg2 or Cf2 figures.
  Trust the JSON over the prose.

### Gaps
- The catalogue leaves superseded rounds out. Some best-ever scores
  (G4 7, W1 8, M7 8, A3 8, A5 8, U10 8, P1 8) exist only in rounds the
  catalogue no longer cites, so the briefs no longer point at them.

## 4. What moved between rounds, what never moved, and the patterns behind the 7 ceiling

### Takeaway
Rounds two and three gained mostly by **adding missing systems**:
loading screens, chat, simulated adventurers, NPC routines, the camera
toggle and hint-once tips. They took rows from 0 to 4 up to 7 or 8.
Rows that ask for **feel and finish** (camera framing, collision,
physics, close-up models, polish, fair fights) barely moved. Once a
room reached about 7, the next round traded about as many +1s as −1s:
Cratefall went 7.07 → 7.14 → 7.02 over three rounds, and Mossgate
7.07 → 6.94 after a 912-commit remaster.

### Cited findings
- **Biggest movers** (mean change from first to last round over the 5
  rooms with more than one round; my computation): U2 +4.2 (Dw 0→8,
  Mg 0→7), U10 +2.6, M1 +2.4, M4 +1.8, A7 +1.8, U11 +1.6, M9 +1.4, U1
  +1.4, U3 +1.4, W9 +1.2, M3 +1.2, A1 +1.2.
- **Never moved** (mean change ≤ +0.2): M10 0.0, A3 0.0, A8 0.0, U9
  −0.2, P7 +0.2, P1 +0.2, P2 +0.2, U8 +0.2, M2 +0.2, A5 +0.2, W2, W3,
  W12 and G5 +0.2 (these four were already at 8). U4 and P6 were never
  scored.
- **Change counts once a room is near 7**: Cf1→Cf2 had 14 rows up and
  9 down; Cf2→Cf3 had 7 up and 15 down; Mg2→Mg3 had 10 up and 15 down.
  First rounds from a low base mostly rose (Mg1→Mg2: 43 up, 0 down;
  PH1→PH2: 37 up, 1 down). Cratefall R1→R2 swapped 25 rows, for
  example G1 8→7, M7 6→8, A6 7→5.
- Why Mossgate R3 fell: "P fell to 6.0 on a repeatable Long Stair gate
  bypass and a quarry-wall trap"; "the Long Stair leak is still open
  from R2". — [zone-review PLAN, ZR11](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/2026-11-30-opus-zone-review-PLAN.md)
- What stopped each room at its best, in the merged verdicts:
  - Cf2: "What stops it being nailed is polish at the seams: colliders
    that stop you dead at decision points ..., a camera that fills with
    walls and cannot frame the Titan, elites and early rewards that
    outrun the gates, a phone HUD that outgrows its button budget ...,
    NPC faces in two styles, and an ending that whispers." —
    [cleanroom-cratefall-r2/REVIEW.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-cratefall-r2/REVIEW.md)
  - Cf3: "just reaches the bottom of the solid AA band, at 7.0 ...
    What stops it is bite and finish: the first band costs nothing if
    you fight and kills you if you hesitate, ... close-ups (the
    first-person bow, Odell's face) show seams the wide shots hide." —
    [cleanroom-cratefall-r3/REVIEW.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-cratefall-r3/REVIEW.md)
  - Mg2: "What stops it is fairness and flow, not looks: a hole by the
    well-house drops a level-1 hero into the level 18-20 stair at
    minute two, fights pile on three or four foes ... Close the hole,
    cap the packs, tune Old Hush and frame the boss scenes, and this is
    a solid 7.5." — [cleanroom-mossgate-r2/REVIEW.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-mossgate-r2/REVIEW.md)
  - Mg3: "fixing the leaks and the fight framing is what stands between
    it and an 8." —
    [cleanroom-mossgate-r3/REVIEW.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-mossgate-r3/REVIEW.md)
  - Bc2: "What keeps it below the top band is how it feels from moment
    to moment: the camera lives inside the scenery, the drifter and his
    horse snag on porches and fences, group fights and burrowed wyrms
    give no fair read, the phone fight HUD is crowded". —
    [cleanroom-brasscap-r2/REVIEW.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-brasscap-r2/REVIEW.md)
  - PH2: "What stops it at the bar is finish and fairness, not
    content." — [cleanroom-pine-hollow-r2/REVIEW.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-pine-hollow-r2/REVIEW.md)
  - Na1: "It is not yet a fun MMO zone at the bar: the first fights
    kill a level-1 player before teaching anything, combat is mostly
    one button with spikes of unfair danger ..., nothing makes it feel
    shared or alive like an MMO, and the art stops at clean low-poly
    ... Fix [these] ... and it moves from a 6 to a solid 7." —
    [cleanroom-nalati/REVIEW.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-nalati/REVIEW.md)
- Catalogue on the stuck rows: G4 is "still the weak row: no zone
  reaches 7 (best 6), because the rebuilt rooms put the camera inside
  the scenery and show seams up close". W10 "still tops out under 7,
  and both new round-2 reviews name a traversal trap". "Physics and
  camera collision (P4, best 6) are the common fault". A7 "is still the
  weakest row in the rubric". U3: "a HUD that is never quiet ... still
  pulls every room down". — [CATALOGUE.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/CATALOGUE.md)
- **The improvement programme aims at 7.** The brief writer is told to
  pick "the five borrows that most lift the room's weakest categories
  toward 7 out of 10", "Don't spend a borrow on a criterion the room
  already scores 7 or more", and "Be honest; a borrow seldom adds more
  than two points." — [BRIEF-WRITER.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/BRIEF-WRITER.md). Nalati's
  current brief: "Aim: 7 in every category"; it projects 6.82. —
  [briefs/nalati-r1/ROOM.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/briefs/nalati-r1/ROOM.md),
  [zone-review PLAN, ZR21](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/2026-11-30-opus-zone-review-PLAN.md)
- Borrows copy "Shape and amount, never content", taken from the best
  room. So the source a room borrows from has itself scored only 7 or 8.
  — [BRIEF-WRITER.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/BRIEF-WRITER.md), [CATALOGUE.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/CATALOGUE.md)
- The remaster runs hit the same plateau in their own critic loop:
  "Rounds 5 to 8 scored 6.1, 6.0, 5.5, 5.7". The work was "Colour, not
  form. Of 81 commits ... 22 name only colour or tone and 10 only
  form"; "the terrain bake ... was never touched". Also "Critic drift.
  Each round's brief was rewritten ... The score series is not a trend
  line." —
  [remaster-audit/brasscap-run.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/remaster-audit/brasscap-run.md)

### Inferences
These are patterns, offered as inference.
1. **Additive versus felt.** Rows that move are ones you fix by *adding
   a thing that was missing* (a loading screen, a chat icon, a toggle).
   Rows that stall are judged on *how the thing feels up close, in
   motion, in a played moment*: camera, collision, fight fairness,
   close-up models, NPC acting. Agents ship the first kind reliably and
   the second kind poorly.
2. **Evidence asymmetry.** Every review is a fresh pair of agents
   hunting for faults in a played session. Each round they find a new
   snag, camera clip or unfair pack: Cf2 found the gauntlet door,
   Mg3 the quarry wall and the Long Stair. A single repeatable flaw in
   play caps the rows it touches (W10, P4, P5, G4, M7). Meanwhile no
   written anchor says what earns more than 8.
3. **Noise at the top.** 84 % of Opus–Codex pairs differ by 1 or less
   (see question 6), and the merger takes the lower score in most
   splits. Once a room is near 7, real gains of +1 on a few rows are
   cancelled by −1 drift elsewhere. Three Cratefall rounds sit in a
   0.12-point band.
4. **The programme targets 7.** Briefs aim "toward 7", skip rows
   already at 7, borrow from rooms that peak at 8, and expect at most
   +2 per borrow. On this design the review-and-borrow loop converges
   near 7 to 7.5 by construction.
5. **Style versus "clean low-poly".** The 9–10 band is a style fully
   realised. Reviews repeatedly mark down "flat-shaded low-poly",
   "slab giants", "boxy horses", and "close-ups ... show seams the wide
   shots hide". The remaster loops changed colour more than form.
6. **Structural caps.** U7 is capped at 8, unplayed W/M rows at 6,
   M10 at "coverage", and U4/P6 are excluded. A 9.5 needs every
   remaining row to score where none ever has.

### Gaps
- The reviews do not explain the round-to-round drops in rows the
  builders did not touch (for example Cf2→Cf3 A3 8→6, U9 7→6). I could
  not tell reviewer variance apart from real regressions.

## 5. Reference games, and what a 9 or 10 would look like

### Takeaway
The rubric's reference games are Wind Waker and Mario Odyssey (style
nailed); GW2 for zone design, happenings and the desktop HUD; GW2 and
Black Desert for U5; WoW for chat, "!" givers and con colours; Genshin
for the phone landscape HUD; and Breath of the Wild as the physics
outside bar. **No review describes a 9 or 10 in concrete terms.**
What is written about going higher is "what stops it" language,
pointing at 7.5 or 8 at most. The only top-band descriptions are the
generic band text, "like Wind Waker", and the catalogue's outside bars
for rows no room does well.

### Cited findings
- Jake's references in the rubric: *"Mario oddysey or Legend of zelda
  wind waker"*; GW2 and Black Desert for the desktop HUD (U5). —
  [RUBRIC.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/RUBRIC.md). In the sources: *"squeeze all of Wind
  Waker into a 500 meter square"* (VN); "Black Desert for the open
  world, GW2 for parkour, WoW-style chat"; grey or yellow "!" givers
  *"like WoW"*; landscape "after Genshin, Where Winds Meet, Honkai
  Impact 3rd"; a desktop HUD "like GW2, Black Desert and Crimson
  Desert"; *"feel like a real PS5 game polished, 60 fps running full
  feature"*. — [WHAT-GOOD-LOOKS-LIKE.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/WHAT-GOOD-LOOKS-LIKE.md)
- **Outside bars in the catalogue, the closest thing to a written 9**
  (quoted from [CATALOGUE.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/CATALOGUE.md)):
  - G4: "from every road and edge a framed view with a landmark in it
    ... the play camera never sits inside a wall, porch or tent; a
    fight keeps the foe and the hero in frame; and the far country
    reads as shapes with light and shade, not stacked boxes. No
    screenshot cheats: it holds in a 360° orbit (JK)."
  - W10: "Roads that lead and edges that hold. Wind Waker's rule of a
    landmark always in view ... a railed or blocked lethal edge
    wherever a path runs beside it, no snag on a waymarked route, and
    the level band rising with distance from the hub, never a 7–9 pack
    beside a 1–3 quest."
  - P4: "a camera spring arm that never ends up inside rock, then props
    and bodies that react. The reference is Breath of the Wild: things
    you hit move, nothing you walk on snags, and the camera pulls in
    rather than clipping through."
  - U4: "The bar is Genshin on an iPhone 17 Pro: thumbs reach every
    action without moving, nothing overlaps in portrait or landscape."
  - P6: "The bar is the PS5-feel plan's *"60 fps running full feature,
    full graphics quality in the browser"*."
- How the merged reviews use the reference games: as a ceiling the
  rooms fall short of. U5 weaknesses again and again: "a thin GW2 HUD",
  "not a full GW2 or Black Desert HUD: no chat dock, no target frame",
  "a lean MMO HUD, not GW2". G1 in Sky Reach: "closer to a polished
  indie toy than Wind Waker detail". A Nalati gap: "add WoW-style chat
  as an icon and badge". Dw2 is praised for "a Wind Waker toon look
  that holds at sunset and in a storm". — merged reviews under
  [ZR](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/CATALOGUE.md) (cleanroom-*/REVIEW.md, collected by grep)
- **Every explicit "what a higher score needs" sentence found** (a grep
  of all drafts and merges for "rather than 8", "not an 8", "top
  band", "stands between", "would take it", and similar):
  - Cf3 Opus: "What holds it at about 6.8 rather than 8 is finish and
    bite: the first fight is unfair and every later one is too easy,
    guidance has bugs, gear is weapons only, and close-ups (the
    first-person bow, Odell's face, the horse) show the seams that the
    wide shots hide." —
    [cleanroom-cratefall-r3/opus.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-cratefall-r3/opus.md)
  - Dw1 merge, M10: "It is 7 rather than 8 because the music is by
    state, not by place: the named regions ... all share the day
    theme." — [cleanroom-driftwood/REVIEW.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-driftwood/REVIEW.md)
  - Mg3 merge, P5: "a repeatable fall through the world beside the hub
    is not an 8 either. Merged 5." —
    [cleanroom-mossgate-r3/REVIEW.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-mossgate-r3/REVIEW.md)
  - Mg3 verdict: "fixing the leaks and the fight framing is what stands
    between it and an 8."
  - Mg2 verdict: "Close the hole, cap the packs, tune Old Hush and
    frame the boss scenes, and this is a solid 7.5."
  - Dw2 verdict: "A balance pass on the opening and the last two
    bosses, a told route into the Trench, reachable givers, and a
    dressing pass on the Deep and the boss arenas would take it from
    6.7 to a solid 7.5." —
    [cleanroom-driftwood-r2/REVIEW.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-driftwood-r2/REVIEW.md)
  - Bc2 Codex: "Those gaps, along with the waits between active phases
    of the finale, are what keep the zone below the top band." —
    [cleanroom-brasscap-r2/codex.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-brasscap-r2/codex.md)
  - PH2 verdict: "Fix the fights, the traversal traps, the HUD noise
    and the view models, and this decent 6.4 becomes a solid 7."
  - Na1 verdict: "Fix the opening fights and the night host, put the
    horse in the first session, give the signature horse and the
    barrow real form, and frame the set pieces, and it moves from a 6
    to a solid 7."
  - Nalati M2, why it is not higher: "Plates show the level in one gold
    colour with no con colour relative to the player ... and no giver
    goes grey by level"; "kills give 23 to 44 XP against 160 to 260 per
    quest step, so levels do not come from kills." —
    [cleanroom-nalati/REVIEW.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-nalati/REVIEW.md)
- Nalati's ten gaps, ranked by W and M lift, are what the reviewers
  say lifts Nalati. They include "Make the first fights fair and
  teachable ... (1,542 presses against 17 skill presses)", "Make it
  feel like an MMO (M1, M4, U10): no chat, no other adventurers, no
  async traces", "Put the horse in the first session", and "Give the
  creatures, the horse and the barrow real form". —
  [cleanroom-nalati/REVIEW.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-nalati/REVIEW.md)
- The engine Nalati beats the clean room on A6 (camp NPCs "distinct
  and in costume"), U2 (a detailed loader, 5 against 0), a quieter HUD
  and a map with fog. — [pairs/nalati.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/pairs/nalati.md)

### Inferences
- Read together, the outside bars and the "rather than 8" lines
  suggest what a reviewer would need to see before writing a 9 (my
  synthesis, not anything written):
  - zero repeatable snags, camera clips or fall-throughs in a played
    session;
  - fights that are fair by measurement (at most 2 attackers,
    telegraphs readable through grass and the camera, off-screen
    warnings) and that ask for more than one button;
  - close-ups (hero, NPC faces, the mount, bosses) that hold up as well
    as the wide golden frames;
  - a style that holds in a 360° orbit and off the road, not only from
    the curated camera;
  - systems at genre-reference density: a GW2-class desktop HUD,
    WoW-like con colours and chat, GW2-style happenings;
  - every claim backed by a played capture, not a library frame.

### Gaps
- No review, plan or brief describes what a 9 or 10 looks like for any
  specific criterion. "9.5" appears nowhere in the saga as a target.

## 6. Opus versus Codex, and how the merger settles splits

### Takeaway
Codex scores higher: 6.79 against 6.37 per criterion over 855 paired
scores. The gap is widest on A (+0.92) and G (+0.84), where Codex
leans on curated media frames. Opus is slightly higher on W9, W11, U3,
U6 and P5. The two rarely differ by 3 or more (7 of 855). When they
differ, the merger takes the lower score about three times as often as
the higher.

### Cited findings
My computation over the 16 clean-room merged JSON blocks, which carry
`opus` and `codex` score maps:

| Group | Opus mean | Codex mean | Codex minus Opus |
|-------|----------:|-----------:|-----------------:|
| G     |      6.46 |       7.30 |            +0.84 |
| W     |      6.89 |       7.15 |            +0.26 |
| M     |      6.45 |       6.85 |            +0.40 |
| A     |      5.80 |       6.72 |            +0.92 |
| U     |      6.30 |       6.34 |            +0.04 |
| P     |      5.93 |       6.25 |            +0.32 |
| All   |      6.37 |       6.79 |            +0.42 |

- Codex's widest per-criterion leads: G4 +1.31, G2 +1.25, A3 +1.19, A8
  +1.19, A2 +1.00, W8, M12, A5, A6, A7 each +0.94. Opus leads on W11
  (+0.50), P5 (+0.50), W9 (+0.43), U3 (+0.38) and U6 (+0.31).
- Size of the gap per pair: 0 apart in 349 pairs, 1 in 406, 2 in 93, 3
  in 6, 4 in 1.
- Merger outcome in splits (Opus ≠ Codex): the lower score kept 308
  times, the higher 114, a value between 84.
- Opus and Codex overall per review, for example: Na1 6.15 / 6.48; Bc2
  6.52 / 7.17; Cf3 6.75 / 7.40; PH2 6.18 / 6.98; Mg3 7.07 / 7.17.
- The cause the coordinator gives for the gap: "Codex scores higher
  mostly by citing curated media frames (586 citations against Opus's
  79), widest on G and A." —
  [zone-review PLAN, ZR17](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/2026-11-30-opus-zone-review-PLAN.md)
- The merge rules: "They agree (differ by 2 or less): keep the score
  both support best, usually the one with the stronger evidence." "They
  differ by 3 or more, or one is `?`: check the evidence yourself ... If
  that doesn't settle it, play that part of the zone". "A finding only
  one reviewer made still counts, unless the evidence shows it is
  wrong." — [MERGER-BRIEF.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/MERGER-BRIEF.md)
- In practice the Nalati merger settled two-point splits from played
  captures: G4 5/7→6 ("Good golden frames; in play the rim vista,
  dialogue cam and crag swap all misframe"), A8 5/7→6 ("horse boxy"),
  P5 8/6→7. — [cleanroom-nalati/REVIEW.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-nalati/REVIEW.md)
- The pilot check: "The pilot's two blind reviews never differed by 3
  or more, so the scale holds." — [RUBRIC.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/RUBRIC.md)

### Inferences
- The merger in effect weights the played evidence over curated media.
  Golden frames lift Codex's G and A scores, and the merger pulls them
  back to what the play captures show. For Nalati, G4, G2, A2, A4 and
  A8 all landed at Opus's score or between the two.
- A plan that wants high G and A must make the *played* view, at phone
  size and in motion, match the media library. The media alone will
  not carry a merged score.

### Gaps
- Per-reviewer time spent and tool budgets are not recorded, so I
  cannot tell whether Opus's lower scores come from stricter judgement
  or from less coverage.

## 7. The owner's own words on the goal, the ceiling, and what he dislikes

### Takeaway
Jake's stated goal is AAA feel "the whole way" in a nailed style. **I
found no note in the saga about 9.5, about the 7 ceiling, or about
being unhappy with the scores.** His recorded complaints are about the
work itself: busy HUDs, placeholder art, slop, briefs that are too
long. Rounds past the first "start only on Jake's word".

### Cited findings
- The zone brief's done line: *"Done when you can play it on a phone
  from level 1 to beating the main quest's final boss, and it looks and
  feels like a AAA game the whole way."* The same brief says a zone
  "plays like a AAA PS5 MMORPG". —
  [support/zones/BRIEF.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zones/BRIEF.md), quoted in
  [WHAT-GOOD-LOOKS-LIKE.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/WHAT-GOOD-LOOKS-LIKE.md)
- On the bar: *"No junk / no trash / no half assing / no placeholder /
  no broken stuff"*. — [RUBRIC.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/RUBRIC.md)
- PS5 feel: *"feel like a real PS5 game polished, 60 fps running full
  feature, full graphics quality in the browser."* —
  [WHAT-GOOD-LOOKS-LIKE.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/WHAT-GOOD-LOOKS-LIKE.md)
- What a zone is: *"we're building real fun worlds … not … random ass
  dioramas that look cute"*; *"Content and world are equal weight."*;
  his fun is *"organic stuff, just seeing cool stuff"*. —
  [WHAT-GOOD-LOOKS-LIKE.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/WHAT-GOOD-LOOKS-LIKE.md)
- HUD dislikes: *"too fucking busy … we can't have those permanent
  banners"*; *"every optional element is such a mess lol"*; *"dont
  fucking tuch shit bro"* (thumb buttons that move); *"the Quest UI and
  the Chat UI and Microphone UI, none of that has been thought out at
  all."* — [WHAT-GOOD-LOOKS-LIKE.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/WHAT-GOOD-LOOKS-LIKE.md)
- Placeholder: *"poisoned by the placeholder stuff … doesn't look like
  placeholder shit"*. — [WHAT-GOOD-LOOKS-LIKE.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/WHAT-GOOD-LOOKS-LIKE.md)
- How high: "*"60 % execution reads as finished"*, so pick a style the
  engine hits fully (DW), against AAA PS5 the whole way (BRIEF, PS5)".
  The newest word is listed last. —
  [WHAT-GOOD-LOOKS-LIKE.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/WHAT-GOOD-LOOKS-LIKE.md)
- The purpose of the reviews: *"We want to beef up the cleanrooms, and
  have them borrow from other cleanrooms to all beef up to the same
  level of quality, graphics, polish, content, etc."* And: "Later
  rounds (round 2 on toward best-in-class) start only on Jake's word,
  as new rows." —
  [zone-review PLAN](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/2026-11-30-opus-zone-review-PLAN.md)
- On the briefs: Jake "found the long briefs "ridiculously huge" and
  asked for at most 400 words for a Fable 5.2 builder". On the 8+
  evidence rule: *"Optional."*. On the next room: "Jake leans Nalati
  or Signal Dunes". —
  [zone-review PLAN, ZR9, ZR17, ZR21](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/2026-11-30-opus-zone-review-PLAN.md)
- On who judges: "Fun: lanes score W and M with evidence; Jake's own
  play overrules any of it." "Jake spot-checks one review against his
  own play of that zone." — [RUBRIC.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/RUBRIC.md),
  [zone-review PLAN](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/2026-11-30-opus-zone-review-PLAN.md)

### Inferences
- The 9.5 target goes past anything the saga records. The saga's
  programme was built to raise every room "to the same level"
  (borrowing), not past the best room. Reaching 9.5 would need a
  different method from the borrow briefs: anchors for the top band,
  a definition of "nailed" per row, and played evidence for every 9.

### Gaps
- There is no record of Jake's own spot-check play against a review,
  or of any note from him reacting to the 7 ceiling. If either exists,
  it is outside these files (perhaps in `project/brainstorms/` or the
  journal, which the reviewer brief puts off limits and I did not
  search).
