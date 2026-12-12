# Lessons from the shard-showcase folder for a Nalati V2 plan

All sources are local files under the root
`/Users/raynos/projects/games/wildshard/shard-showcase/` (written `SS/`
below). "Jake" is the owner. Quotes in *italics with quote marks* are his
words as recorded in those files. Read-only research, 2026-12-12.
Not covered here, by assignment: `SS/docs/graphics/HOW-TO-GRAPHICS-BIBLE.md`,
`SS/docs/graphics/reference/` and
`SS/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/` (RUBRIC.md,
WHAT-GOOD-LOOKS-LIKE.md, CATALOGUE.md, the reviews and briefs).

## 1. What the owner says he wants: the bar, the references, "feels like an MMO", what he dislikes

### Takeaway
The bar has moved twice: from "AAA PS5 / GTA5 in a browser" (Nov 11 to 25)
to a style-first bar ruled on 2026-11-30: a nailed art style like Wind Waker
or Mario Odyssey, with zero junk, placeholder or broken things. He judges
from pictures, hates busy HUDs and "AI slop", and wants each zone's own vibe
kept. The rubric he set has six categories, and "does it feel alive like
an MMO" is one of his named criteria.

### Cited Findings
- The AAA/GTA bar (PS5-feel plan, 2026-11-11): *"how can we make our
  browser ai slop not feel like a random slop demo game but feel like a real
  PS5 game polished, 60 fps running full feature, full graphics quality in
  the browser."* Also: *"it's literally GTA5, its 60 fps, it runs smooth,
  its the full game, textures, assets animations driving."* —
  [SS/docs/plans-jake/CLEANROOM-SAGA/2026-11-11-opus-ps5-feel-PLAN.md, Why](SS/docs/plans-jake/CLEANROOM-SAGA/2026-11-11-opus-ps5-feel-PLAN.md)
- That plan's diagnosis: the browser is not why we look like a demo. The gap
  is, in order: lighting and image, motion, content (one scale, one material
  language), frame rate. It names content made from "Generated meshes from
  mixed sources" as *"the root of 'AI slop'"*. — same file, §1 and §2 table
  ("Content" row)
- The brief's AAA push (2026-11-25): *"far more aggressive on the AAA nature
  … plays like a AAA PS5 MMORPG … big wow impact"*. —
  [SS/docs/tasks/asks/A16.md](SS/docs/tasks/asks/A16.md);
  [SS/project/journal/2026-11-25-fable-one-shot-prompt.md, "The AAA bar"](SS/project/journal/2026-11-25-fable-one-shot-prompt.md)
- The bar as ruled for the zone review (2026-11-30): *"some combo of 1 + 2
  the art style can be different right it doesn't have to be AAA PS5; like
  Mario oddysey or Legend of zelda wind waker are fucking great ... No junk /
  no trash / no half assing / no placeholder / no broken stuff"*; also *"a
  detailed loading screen is good; levels are required"* (agent's summary
  of his rulings). — [SS/docs/tasks/asks/A28.md, Rulings](SS/docs/tasks/asks/A28.md)
- The journal reading of that ruling: the top score is *"a style nailed the
  way Wind Waker or Mario Odyssey nail theirs, and the scale is built around
  AA or indie polish with no junk, no placeholder and nothing broken"*. He
  also added that on desktop, right-click aim is a toggle, not a hold. —
  [SS/project/journal/2026-11-30-zone-review-rubric.md](SS/project/journal/2026-11-30-zone-review-rubric.md)
- His review categories, in his words: *"Audio - Loading screen / Title
  screen - HUD - Does it feel alive like an MMO - Graphics & look feel,
  detail of the zone. - Enemies graphics, animations - NPC graphics,
  animations - Main character graphics, animatiosn, combat animtions -
  Quests, quests UI, Chat, shop, shops UI - Movement, mounts, - Camera
  controls, - Zone depth, zone content, zone quests, zone biomes, zone
  enemies, zone activites, non combat activites, combat activities, special
  bosses etc. - A great minimap, a great world map, a great zone map. -
  Really good character / inventory / quest HUD / UI. Does the physics work
  well in the zone. Is the actual zone built well, does the content feel
  detailed, does it feel polished, can you traverse cleanly."* These roll up
  into six: Graphics; Good zone / content / world; Good & fun MMO; Well
  animated, well detailed; UI & HUD; Polished, no slop. — A28, same file
- What to read to learn "WTF is a good zone": he asked agents to read the
  parked plans PS5 feel, prototype to MMO, *"the guildwars 2 fun zone"* and
  WorldClaw, *"to kind of understand 'WTF is a good zone' lol."*, *"and also
  wtf is a good MMO"*, *"and also wtf is a good HUD"*, *"and also wtf is
  polished & finished"*. — A28; the result is
  `support/zone-review/WHAT-GOOD-LOOKS-LIKE.md` (not read here, by
  assignment)
- Graphics frustration (2026-12-02): *"Why is the showcase demo looking
  better then all the other demos"*, *"I know deep down, there are so many
  techinques for making games look and feel amazing, with top tier AAA PS5
  level graphics. And we are not using any of those techniques."* —
  [SS/docs/graphics/2026-12-02-graphics-audit.md, opening](SS/docs/graphics/2026-12-02-graphics-audit.md)
- Concept art rejected as slop (D40): *"they just dont look like real game
  screenshots, its all that openai sloppy vibe"*; *"We want each zone to
  have their own vibe and they already have their own vibes."* —
  [SS/docs/decisions.md, D40](SS/docs/decisions.md)
- Keep the zone's heart: *"improving existing zones"* while keeping *"some
  of the heart & charm of each original zone"*; *"Each zone is built around
  its core identity that it currently has."* —
  [SS/project/brainstorms/2026-11-26-cleanroom-saga.md, Q2](SS/project/brainstorms/2026-11-26-cleanroom-saga.md);
  [SS/docs/decisions.md, D32](SS/docs/decisions.md)
- The point of the review programme: *"beef up the cleanrooms, and have
  them borrow from other cleanrooms to all beef up to the same level of
  quality, graphics, polish, content, etc."* —
  [SS/project/brainstorms/2026-11-30-zone-review.md, opening](SS/project/brainstorms/2026-11-30-zone-review.md)
- HUD taste, from 38 one-by-one UI picks (2026-11-03): *"too fucking busy
  … we can't have those permanent banners"* (UI-24); storm UI *"way too busy
  … a really more minimalist, lightweight"* one (UI-22); temporary UI (race
  clock, trick score, dungeon room count) takes the quest chip's place and
  hides it (UI-20, UI-29, UI-31); *"I don't think we want levels and colors
  on the map … the map is already busy enough"* (UI-27, cut); toasts: one
  short line at a time (UI-18); level-locked dialogue gets one OK button,
  not two (UI-13); world info as real signs (UI-21); a first-time hint to
  teach a mechanic is fine (UI-11). Tally: 33 approved, 5 cut. —
  [SS/docs/plans-jake/KITCHEN-SINK-SAGA/UI-PICKS.md](SS/docs/plans-jake/KITCHEN-SINK-SAGA/UI-PICKS.md)
- He likes from Cratefall: *"i really like the third person hero"*, *"Dodge
  roll is fun"*; he likes its quality but not its art direction (A18:
  "Take Cratefall's quality (geometry, detail, assets, density), not its
  art direction (neon, palette, concept art)"). —
  [SS/docs/plans-jake/CLEANROOM-SAGA/support/cleanroom-research.md, §2 "What it made"](SS/docs/plans-jake/CLEANROOM-SAGA/support/cleanroom-research.md);
  [SS/docs/tasks/asks/A18.md](SS/docs/tasks/asks/A18.md)
- Briefs to builders must be short: he found the long room briefs
  *"ridiculously huge"* and asked for at most 400 words for a Fable 5.2
  builder; and of the graphics bible, *"half the fucking job is to delete
  junk that runis the fable sessions"*. —
  [SS/project/journal/2026-12-01-zone-reviews.md, "Nalati first"](SS/project/journal/2026-12-01-zone-reviews.md);
  [SS/docs/tasks/asks/A38.md](SS/docs/tasks/asks/A38.md)
- Vague beats detailed for Fable: *"for fable level intelligence so the
  less you poison / steer / context rot it the better … should not
  reference other files … The more vague we are the more fable will just
  make something magical & amazing."* Then *"i think you might have gone
  overboard right we do want to add some detail back in lol"*. —
  [SS/docs/tasks/asks/A16.md](SS/docs/tasks/asks/A16.md)
- Procedural over Blender: *"Im worried about blender and really think
  maxxing the procedural mathematical approach is king"* (2026-12-02). —
  [SS/docs/graphics/2026-12-02-graphics-audit.md, §2.4 item 3](SS/docs/graphics/2026-12-02-graphics-audit.md)
- Reference games and apps he named for the rooms' brief: PUBG Mobile
  (first-person ranged), Genshin Impact (landscape phone HUD), Where Winds
  Meet on iOS and Honkai Impact 3rd (other phone refs), Guild Wars 2, Black
  Desert Online and Crimson Desert (desktop HUD). —
  [SS/docs/plans-jake/CLEANROOM-SAGA/support/zones/BRIEF.md](SS/docs/plans-jake/CLEANROOM-SAGA/support/zones/BRIEF.md)
- Other references in his zone steers: Wind Waker, Black Flag, Moana and
  Sea of Thieves for Driftwood; Ocarina of Time's Great Deku Tree for a
  Pine Hollow dungeon; GW2's tree city. —
  [SS/project/journal/2026-11-26-driftwood-open-ocean.md](SS/project/journal/2026-11-26-driftwood-open-ocean.md);
  [SS/project/journal/2026-11-27-pine-nine-second-pass.md](SS/project/journal/2026-11-27-pine-nine-second-pass.md)
- On agent quality in general: *"the preivous agents are slop monkies"*
  (repo hygiene, A1); hosts that are *"clearly 'one shard source feature
  pumped into the engine by a lazy agent'"* (A42). —
  [SS/docs/tasks/asks/A1.md](SS/docs/tasks/asks/A1.md);
  [SS/docs/tasks/asks/A42.md](SS/docs/tasks/asks/A42.md)
- On stuck players: *"we should never be stuck in the terrain. It should be
  an unstuck facility."* — [SS/docs/tasks/asks/A44.md](SS/docs/tasks/asks/A44.md)
- On trailers: *"the 45S trailer has no cover card, first frame is
  black"*; he wants first-principles trailers *"to show what a cool game it
  is"*. — [SS/docs/tasks/asks/A46.md](SS/docs/tasks/asks/A46.md);
  [SS/docs/tasks/asks/A45.md](SS/docs/tasks/asks/A45.md)

### Inferences
- The owner's "9.5" for Nalati ("think GTA 6, Ocarina remake") sits closer
  to his Nov 11 bar than to the Nov 30 rubric ruling, which accepts a
  stylised AA look if it is flawless. A V2 plan can serve both by choosing
  the gouache style on purpose and executing it with no seams. (Inference.)
- "Feels like an MMO" in his own list means: a living world, other
  adventurers, chat and shops, quests with UI, maps, mounts, and many
  activity types, not just a pretty field. (Inference from A28's list.)
- He reacts strongly to visible clutter and to anything that "reads as
  prototype"; quietness of HUD is a taste, not only a score. (Inference.)

### Gaps
- No file in scope quotes him directly on "GTA 6" or "Ocarina remake";
  those words come from the task brief, not these files.
- His own "feels like an MMO" definitions in RUBRIC.md and
  WHAT-GOOD-LOOKS-LIKE.md were not read (another researcher's scope).

## 2. Written design rules for a zone (size, density, set pieces, quests, enemies, pacing, HUD, phone and desktop)

### Takeaway
A clean-room zone is exactly 500 x 500 m inside a 500 m cube with four road
entrances mid-edge, five or more set pieces that pass a ten-second portrait
clip test, one huge idea only that zone could have, levels 1 to 10 at least
(Nalati 1 to 15), a multi-step main quest ending in a boss, side quests,
NPCs, elites, several weapons with a zone twist, and peaceful plus combat
content. Camera is third person, ranged goes first person. Phone first
(iPhone 17 Pro, portrait and landscape HUDs), plus a full desktop HUD.

### Cited Findings
- D32, the zone bar: levelled enemies and content for at least levels 1 to
  10 (15 or 20 if the zone has room); a multi-step main quest, side quests
  and NPCs; a boss at the end of the main quest; elites; several weapons;
  peaceful and combat content. A town or hub, a mini dungeon and a raid boss
  are optional. — [SS/docs/decisions.md, D32](SS/docs/decisions.md)
- D35, camera rule: third person by default; melee third person only; a
  drawn ranged weapon goes first person; holstering returns to third;
  horseback is third person; horseback archery is first person. —
  [SS/docs/decisions.md, D35](SS/docs/decisions.md). Jake's words:
  *"horseback is third person, horseback archery is first person again"*. —
  [SS/project/brainstorms/2026-11-26-cleanroom-saga.md, Q5](SS/project/brainstorms/2026-11-26-cleanroom-saga.md)
- The brief every zone room got: look "polished like a shipped PS5 game,
  with a big wow from the very first frame, never like AI concept art";
  world "alive and dense, with something worth finding around every corner.
  Never empty, grey or placeholder"; feel "every swing, shot, jump, ride and
  kill is juicy"; camera like PUBG Mobile for ranged, and "first-person
  aiming with a thumb on a portrait phone feels as good as a mouse"; phone
  first in portrait, test phone iPhone 17 Pro; portrait and landscape HUDs
  tuned for iOS Safari; desktop HUD like GW2, BDO, Crimson Desert; build
  slice by slice, play each slice on a phone-sized screen and "judge it
  harshly against a shipped PS5 game"; delegate non-visual work to Opus;
  close every browser after each look and reuse one session; done when
  playable on a phone from level 1 to the final boss and AAA the whole way.
  — [SS/docs/plans-jake/CLEANROOM-SAGA/support/zones/BRIEF.md](SS/docs/plans-jake/CLEANROOM-SAGA/support/zones/BRIEF.md)
- Description pattern after Jake's hand-tuned Signal Dunes: "short,
  open-ended, real films and games named as inspirations, five or more set
  pieces that pass the ten-second-clip test, and one huge idea only that
  zone could have". For Nalati the big idea was "a wild herd of hundreds of
  horses". All NPC names, quest steps, named elites and boss names were cut
  on purpose. — [SS/project/journal/2026-11-26-seven-zones-go-big.md](SS/project/journal/2026-11-26-seven-zones-go-big.md)
- Steers applied to all zones: the "In the zone" list is "ideas to start
  from", not a spec; enemies read "should include ..., and more"; Nalati
  must look like the real Nalati and Sky Grasslands, Snow Lotus and Panlong
  valleys, and gains Features: horse racing, mounted combat, enemies worthy
  of it. — [SS/project/journal/2026-11-26-zone-steers.md](SS/project/journal/2026-11-26-zone-steers.md)
- From the renovation of five zones after Jake's hand-tuned three (Signal
  Dunes, Nalati, Sky Reach): use the whole cube and name every way across;
  the final boss "is not led: an epic final boss, nothing more"; no plain
  weapons, each gets a zone twist; a few vivid enemy kinds; vivid mini
  dungeons, two per zone. —
  [SS/project/journal/2026-11-26-five-zones-renovated.md](SS/project/journal/2026-11-26-five-zones-renovated.md)
- Cube rule origin (Jake, 2026-11-25): *"the whole zone must be a
  500x500x500 cube … packed into the cube using teleports or whatever; it
  must still be a valid wildshard MMO zone/shard, aka 500m by 500m and 4
  road entrances at the 4 edges."* —
  [SS/docs/tasks/asks/A16.md](SS/docs/tasks/asks/A16.md)
- Nalati's own description: 500 x 500 m, everything in one 500 m cube with
  road level at mid-height; "fit more in by climbing to the snow crags and
  going down under the burial mounds, never by making it bigger"; one open
  zone; biomes; five or more epic set pieces, each a ten-second phone clip
  that makes someone ask "what game is that?"; levels 1 to 15; a mini
  dungeon; final boss "sleeps in gold under the greatest burial mound. The
  fight bursts out of the tomb onto the steppe and ends at a gallop". —
  [SS/docs/plans-jake/CLEANROOM-SAGA/support/zones/nalati/ZONE-DESCRIPTION.md](SS/docs/plans-jake/CLEANROOM-SAGA/support/zones/nalati/ZONE-DESCRIPTION.md)
- Kitchen Sink (the Showcase's Wildshard design, binds the Showcase, not
  the rooms) rules that show his zone taste: enemy tiers common, rare
  variant, elite, boss (*"let's not call them mini bosses, let's call them
  elites"*); quests freeform but level-locked with a grey "!" when too low;
  elites and boss a soft gate, always open; packs respawn on a timer ~90 s
  after you leave, never in view; grey kills pay nothing; no mid-fight
  heals; nameplates within ~25 m in con colours; an enemy cap of full AI
  within 60 m and at most 16 animated on screen; misses show as DEFLECT,
  DODGE or PARRY, never as a %; death costs XP, never delevels; weapons are
  bought and level-locked; cover every ~12 m in combat bands; pack spacing
  28 to 40 m. — [SS/docs/plans-jake/KITCHEN-SINK-SAGA/2026-10-20-opus-kitchen-sink-PLAN.md, §2 rulings 15–19w and §3](SS/docs/plans-jake/KITCHEN-SINK-SAGA/2026-10-20-opus-kitchen-sink-PLAN.md)
- Showcase PRD: one 500 x 500 m cell; west non-combat, east combat; levels
  1 to 20, XP only from kills, at most 8 attributes; plays on the phone tier
  within 1.2 GB. — [SS/docs/prd.md, R-1 to R-5](SS/docs/prd.md)
- Reference-game patterns from the graphics audit: a landmark always on the
  skyline and layout that controls what is seen next; readable combat with
  a tell of at least about 340 ms, a visible end pose, telegraphs that fade
  near the camera; one visual language across HUD, menus and loading
  screens, information only when needed; weather that reaches everything. —
  [SS/docs/graphics/2026-12-02-graphics-audit.md, §4](SS/docs/graphics/2026-12-02-graphics-audit.md)
- Brushwild lessons (proposals only, never picked by Jake): every attack
  drawn on the ground and filling to the hit, with "Dodged" when you step
  out; a hit-stop table (30 ms hit, 60 crit, 70 kill, 130 elder kill, 50
  when hit; longest wins, cap 140 ms); one danger accent colour on the part
  that hurts; death drops a fifth of coin where you fell; night 20% harder,
  60% more pay; finds on a 96-unit grid, one every 90 s on the main loop;
  hard caps (26 creatures, 700 particles, 8 lights); warm every shader in
  the loading screen. —
  [SS/docs/plans-jake/CLEANROOM-SAGA/2026-11-24-opus-procedural-rpg-lessons-PLAN.md, "What we learned", RL2–RL7](SS/docs/plans-jake/CLEANROOM-SAGA/2026-11-24-opus-procedural-rpg-lessons-PLAN.md)
- Decisions in force cited there: no dynamic resolution on the phone (Jake,
  2026-10-20); no flat images for 3D objects (J510); agents never play
  sound. — same file, "Context a fresh executor needs"

### Inferences
- A V2 plan that adds content should keep the description's shape rules
  (cube, roads, one mini dungeon at least, set-piece clip test) and add
  scale through verticality (crags, under-mound) rather than area.
  (Inference from the description and the cube rule.)
- Five rooms got "two vivid mini dungeons"; Nalati, hand-tuned by Jake
  before that renovation, asks for one. A V2 could add a second to match
  sibling rooms' amount. (Inference.)

### Gaps
- No written number for set-piece count beyond "five or more", for enemy
  density in the clean rooms, or for a frame-rate target in the clean-room
  brief (the brief says nothing on fps; the PS5-feel plan wants 60).

## 3. The clean-room programme: why nine rooms, rounds, "borrow", how rooms relate, what comes next

### Takeaway
Nine standalone Fable-built games (Cratefall plus eight zones) were made from
plain-text descriptions to see what each zone wants with no engine in the
way; they are later to be ported into Wildshard. Each room was a one-shot,
then a review triple scores it on a 56-criterion rubric, and a 400-word
"borrow" brief lifts its weakest categories by borrowing technique and
amount (never content) from other rooms. Round 1 aims for 7 in every
category; later rounds chase the best room, on Jake's word. Nalati is
still at V1 and is the recommended next room to "pump".

### Cited Findings
- Why: Jake (A19), *"how can we make a fable 5.2 mmo cleanroom of our 8
  zones + shard showcase zone … This is going to become a saga lol"*. One
  Fable session turned a 104-line description into Cratefall in about 2.5
  h; the Kitchen Sink plan for the same zone is 87 slices, about 2,100 h,
  none built. — [SS/docs/plans-jake/CLEANROOM-SAGA/2026-11-26-opus-cleanroom-saga-master-PLAN.md, Why](SS/docs/plans-jake/CLEANROOM-SAGA/2026-11-26-opus-cleanroom-saga-master-PLAN.md)
- Why a clean room: to see what the plan becomes without the engine; the
  engine's shape (hosts, sections, 0% custom TS) would have steered it; and
  it matches how Jake wants authors to work (*"an hour to vibe-code a
  clean-room three.js prototype of a zone, then a second hour telling the
  CLI 'upload this to the MMO'"*). —
  [SS/docs/plans-jake/CLEANROOM-SAGA/support/cleanroom-research.md, §3](SS/docs/plans-jake/CLEANROOM-SAGA/support/cleanroom-research.md)
- Goal has two halves: nine clean rooms, then an engine and format that take
  them, server-authoritative and inside phone budgets; done when every zone
  plays in Wildshard on a phone at its clean room's quality bar. — saga
  master, Goal
- Phases: 0 Polish Brasswick (dropped); 1 implement eight rooms (done
  2026-12-03); 2 format docs site (live); 3 upload pieces (parked). Gate,
  Jake 2026-11-29: *"we cant continue the format stuff until the cleanrooms
  are done"*. — saga master, State and phase table
- Phase 3 pieces list "Riding and taming: Showcase, Nalati" ($$) and
  "Swimming, boats: Drift, Nalati, Pine" ($$). — saga master, "The pieces"
- D31: one Fable one-shot per zone; an AAA push later only for zones Jake
  picks (the Showcase's push used about $580). D34: Jake runs every Fable
  session; agents never spawn or prompt Fable. — [SS/docs/decisions.md](SS/docs/decisions.md)
- D33 amended: a room is done when implemented, i.e. its own NEXT.md says it
  plays from level 1 to the main-quest boss and a bot has shown it; phone
  playthrough, audit and golden frames are no longer part of done. — D33
- D41 rounds and borrow rules: every zone scored on 56 criteria with
  strength and weakness paragraphs; round 1 lifts every room to at least 7
  in every category; later rounds chase the best room and start only on
  Jake's word; briefs are words and media only; *"content borrows the shape
  and amount, never the content; techniques are shared, each room's look
  stays its own"*; Fable may open other clean rooms. — D41
- Borrow example of "shape not content": "Sky Reach has 3 kinds of combat
  activity and a happening every 10 min; add 2 of your own, in your zone's
  theme". Fix-first list (P scored 0–2, broken mechanics) goes on top of
  the five borrows and does not use them up. —
  [SS/project/brainstorms/2026-11-30-zone-review.md, Q10, Q21](SS/project/brainstorms/2026-11-30-zone-review.md)
- D42: every review and every brief is made twice blind (Opus 5.5 high and
  Codex GPT 6.2 sol high) and merged by a third Opus 5.5 high. Where drafts
  differ by 3+, the merger checks evidence itself. — D42; [SS/docs/plans-jake/CLEANROOM-SAGA/2026-11-30-opus-zone-review-PLAN.md, Rows](SS/docs/plans-jake/CLEANROOM-SAGA/2026-11-30-opus-zone-review-PLAN.md)
- Room docs are standalone: the room copy names no other room and no
  repo; `room_copy.py` refuses any other room's name; each ROOM.md is at
  most 400 words. — zone review plan ZR8, ZR16; graphics journal
- Relation to Wildshard: four zones exist on both sides (Pine Hollow,
  Driftwood, Nalati, Nine Dragon). The clean room wins every pair overall;
  engine zones win on "made things" and on loaders and quiet HUDs. Engine
  zones are a source only; nothing rolls into them until the rooms are
  done. — zone review plan ZR6; D41
- Later port path (D44): mechanics enter Wildshard as a generic host per
  mechanic plus shard WASM for one zone's quirks; zone nouns banned in
  engine and format code. — D44
- What is next (2026-12-08, Jake): *"i dont know which of the 4 clean rooms
  to work on next, there's like sky reach, nine dragon, dunes and nalati. I
  think nalati / dunes are good candidates to pump next."* The coordinator
  recommended Nalati: its brief lands highest (6.82) and *"its worst holes
  are cheap ones (a loading screen scored 0, a 4.9 HUD)"*, while Dunes'
  weakest are animation and graphics. —
  [SS/docs/tasks/asks/A28.md](SS/docs/tasks/asks/A28.md);
  [SS/project/journal/2026-12-08-driftwood-r2-review.md](SS/project/journal/2026-12-08-driftwood-r2-review.md)
- After each room's next run: a full triple re-review of all 56 criteria at
  the new SHA, media re-shot first if stale, then the board re-published
  (ZR11, open). — zone review plan ZR11
- Scores table (merged, latest rounds as of 12-08):

| Room        | Round | Score | Note                              |
|-------------|-------|------:|-----------------------------------|
| Cratefall   | R3    | 7.02  | remastered; R2 was 7.14           |
| Mossgate    | R3    | 6.94  | R2 7.07; P fell to 6.0            |
| Brasscap    | R2    | 6.82  | R1 6.17                           |
| Driftwood   | R2    | 6.68  | R1 5.80                           |
| Pine Hollow | R2    | 6.42  | R1 5.40                           |
| Nalati      | R1    | 6.16  | V1; brief projects 6.82           |
| Nine Dragon | R1    | 6.14  | brief projects 6.62               |
| Signal Dun. | R1    | 5.94  | brief projects 6.49               |
| Sky Reach   | R1    | 5.84  | brief projects 6.6                |

  Sources: zone review plan State and ZR11, ZR16, ZR21;
  [SS/docs/tasks/asks/A28.md](SS/docs/tasks/asks/A28.md)

### Inferences
- A V2 plan for Nalati will be re-scored by the same blind triple on the
  same 56 criteria, so the plan should map each work item to rubric
  categories, and should expect polish bugs (sequence breaks, traps) to cap
  the score. (Inference from ZR11 practice.)
- A plan that names other rooms or repos would break the room's standalone
  rule; borrowed ideas must be restated in Nalati's own terms. (Inference
  from D41 and room_copy rules.)

### Gaps
- No written plan for a "round 2 toward best-in-class" exists yet; it
  starts only on Jake's word. No file sets a 9.5 target; the highest written
  target is "best-in-class" per category.

## 4. Quality lessons learned the hard way: what moved scores, what wasted effort, banned and mandated techniques

### Takeaway
Graphics-only remasters moved graphics about a third of a point; the big
score jumps came from gameplay, HUD and missing basics (loading screen, a
horse, a nailed style). Rooms beat projections on work their brief never
asked for and kept skipping the top fix (a two-attacker cap). Shader-faked
form and distance failed; light, air, image and real geometry won. Polish
bugs like sequence breaks and terrain traps pull Polish to 6 and the whole
score down. Agent process (receipts, critic, plan) decays after about two
hours in one Fable session.

### Cited Findings
- Remaster results: Brasscap graphics +0.33, overall +0.65, "most of the
  overall gain is outside graphics (M +0.91, U +1.30)"; Cratefall graphics
  flat, overall −0.12 after 38 critic rounds on one face. —
  [SS/docs/plans-jake/CLEANROOM-SAGA/support/remaster-audit/result.md](SS/docs/plans-jake/CLEANROOM-SAGA/support/remaster-audit/result.md);
  [SS/project/journal/2026-12-03-remaster-audit-plan.md](SS/project/journal/2026-12-03-remaster-audit-plan.md)
- Technique audit: of 92 techniques, 32 worked, 13 mixed, 8 unproven, 4
  failed, 35 never tried. "The failures share a cause: form and distance
  faked in shaders (tilted normals for relief, far mesas in the sky, scrub
  in the ground shader); the wins are light, air, the image, and real
  geometry." — [SS/project/journal/2026-12-03-remaster-audit-plan.md](SS/project/journal/2026-12-03-remaster-audit-plan.md)
- How Pine Hollow and Mossgate used their round-1 briefs: "Both beat their
  projections mostly on work the brief never asked for (a loading screen, a
  horse, Mossgate's ink-and-wash look), and both skipped the brief's top
  fix, the two-attacker cap, which is still a top gap in each." —
  [SS/project/journal/2026-12-01-zone-reviews.md, "Fast pump on in nine rooms"](SS/project/journal/2026-12-01-zone-reviews.md)
- Briefs converge on the same gaps: "fair fights, a quiet HUD and other
  people with a light chat"; later "Cratefall R3's two-attacker cap and
  other adventurers with a chat icon, and the outside bar for a camera that
  stays out of walls and a quiet HUD". Mergers moved the attack cap into
  fix-first "since it's a rule being broken rather than a borrow". — same
  journal, "ZR8 done", "ZR15, ZR16"; [SS/project/journal/2026-12-08-driftwood-r2-review.md](SS/project/journal/2026-12-08-driftwood-r2-review.md)
- No criterion reached 7 in any zone at R1 on W9, W10, M7, A7, U3, P4; no
  clean room reached 7 in UI or Polish at R1; after rebuilds, composition
  (G4) and no-slop (P2) lost their only 7 and point to an outside bar. —
  zone review plan ZR7, ZR14; [SS/project/journal/2026-12-01-zone-reviews.md](SS/project/journal/2026-12-01-zone-reviews.md)
- Physics: "if physics really reaches 7, which no room has yet". —
  [SS/project/journal/2026-12-08-driftwood-r2-review.md](SS/project/journal/2026-12-08-driftwood-r2-review.md)
- Polish traps cost scores: Mossgate R3 fell to 6.94 though "the remaster
  plainly lifted the look", because "you can jump past Maeve straight into
  the level-18 Long Stair at level 3", the same leak flagged in R2. —
  [SS/project/journal/2026-12-07-mossgate-r3-kickoff.md](SS/project/journal/2026-12-07-mossgate-r3-kickoff.md)
- Driftwood R2: "Both fresh runs died about five times in 15 minutes to the
  same early elite"; late bosses beatable only with help (bot 0 of 8). —
  [SS/project/journal/2026-12-08-driftwood-r2-review.md](SS/project/journal/2026-12-08-driftwood-r2-review.md)
- Pine Hollow R2: "What holds it back is no longer content: crowded fights
  where legends wander into each other, traversal snags at banks and
  abutments, and close-up finish (flat gun sights, a box for a wagon,
  cloned faces)." — [SS/project/journal/2026-12-01-zone-reviews.md, "Pine Hollow round 2: 6.42"](SS/project/journal/2026-12-01-zone-reviews.md)
- Cratefall R3: the remaster made ranged weapons first person and "the
  first-person bow is crude"; gear is weapons only; graphics fell on "plain
  interiors, walls in the camera and photo faces on low-poly bodies"
  (R2). — same journal, "Cratefall round 2", "Cratefall round 3"
- Why Cratefall looked better, by weight: (1) a process that compares
  (audit, plan, look bible from 25 targets, now-against-target sheets); (2)
  surfaces at three scales with wear that has a cause; (3) characters made,
  not stacked from primitives; (4) light with structure (cascades, baked
  lamp pools, occlusion, cloud shadows); (5) the image graded to a written
  look; (6) the town dressed, where other rooms have "wide undressed ground
  between their set pieces". —
  [SS/docs/graphics/2026-12-02-graphics-audit.md, §2.4](SS/docs/graphics/2026-12-02-graphics-audit.md)
- What the best outside demos share: one atmosphere model; a low sun on
  purpose; filmic tone map and grade; "a few hot lights in a dark frame"
  (bloom threshold 1.35 to 1.6 linear, strength 0.05 to 0.2; "Every frame
  that looks bad in the set has heavy bloom"); baked indirect light, never
  flat ambient; varied roughness ("One uniform roughness is the commonest
  tell of amateur work"); colour scripted per place; dense varied lit
  vegetation; a measured critic loop. "Characters are the weak point of
  every all-code world … The good-looking worlds keep people small, far or
  absent." — same file, §3.2, §3.3
- Elden Ring's renderer is ordinary; its look is composition and fog
  direction. BotW precomputes no lighting and cut 200 look parameters to 50.
  Genshin's rule: mature techniques that fit the style over flashy ones. —
  same file, §4
- Process decay: "the bible's techniques mostly held where they were used,
  but its process fell apart after about two hours in both rooms. One Fable
  session was building, judging and keeping the books at once". Jake's
  target-mockup loop "tuned light to generated pictures: Pine Hollow's fog
  swung three times in six hours". Mossgate's "blind critic" was not blind.
  Both nights ended on the usage limit. —
  [SS/project/journal/2026-12-04-bible-review-two-rooms.md](SS/project/journal/2026-12-04-bible-review-two-rooms.md);
  [SS/docs/plans-jake/CLEANROOM-SAGA/support/remaster-audit/review-2026-12-04/README.md](SS/docs/plans-jake/CLEANROOM-SAGA/support/remaster-audit/review-2026-12-04/README.md)
- Mandated by Jake after that review: the target loop is core with
  guardrails (registered edits, form not light numbers, fixed proof
  cameras, painter never scores); staffing is "his rule plus up to two
  Fable look lanes". — same journal; [SS/docs/tasks/asks/A37.md](SS/docs/tasks/asks/A37.md)
- Remaster method rules in each room: a remaster starts only when Jake says
  to remaster that room; no build without a read receipt in docs/LOOK.md;
  each look commit names its bible entry (`look(§6.11): …`). —
  [SS/docs/graphics/room/room-skill.md](SS/docs/graphics/room/room-skill.md)
- Unstuck lessons: Rapier 0.21 "sees no inside of a trimesh and a capsule
  never hits a heightfield, so 'open ground' said yes inside rocks"; then
  the watch teleported free heroes: "A false rescue is as bad as a trap.
  The lesson: every stuck rule needs a wall test beside its trap test, and
  the inside test must only count closed meshes." Root cause of the stuck
  bug: old saves' positions inside geometry a new version added; fix is
  world-stamped saves hashed from colliders, load-time open-ground check,
  runtime unstuck plus an Unstuck button. —
  [SS/project/journal/2026-12-08-unstuck-three-rounds.md](SS/project/journal/2026-12-08-unstuck-three-rounds.md);
  [SS/docs/tasks/asks/A44.md](SS/docs/tasks/asks/A44.md)
- Reviewer bias: Codex scores higher mostly by citing curated media frames
  (586 citations against Opus's 79); the merger now weighs whether "a
  played shot backs an 8 or more". — zone review plan ZR17
- Trailer lessons: the first frame is the cover, so never fade in from
  black; camera clipping into meshes and lenses colliding into props ruin
  shots; keep recorded frames until Jake has watched. —
  [SS/project/journal/2026-12-08-driftwood-three-trailers.md](SS/project/journal/2026-12-08-driftwood-three-trailers.md)
- Mossgate's first-principles trailer was built on the zone's one idea
  (light wakes a sleeping land), which the old cut never showed. —
  [SS/project/journal/2026-12-08-mossgate-trailers.md](SS/project/journal/2026-12-08-mossgate-trailers.md)
- Fable prompt lessons: a looping "don't stop" prompt was cut because
  *"fable will guzzle all the tokens"*; keep "build a slice, play it,
  judge it harshly, fix, next slice", with no "loop", "again" or "don't
  stop". — [SS/docs/plans-jake/CLEANROOM-SAGA/support/cleanroom-research.md, §2 item 7](SS/docs/plans-jake/CLEANROOM-SAGA/support/cleanroom-research.md)
- The bible halving: "history dressed as instruction, eating a Fable
  lead's context"; first cuts came back at 90% because "at most 45%" read
  as advice; "counted with wc -l, cut in this order" worked. —
  [SS/project/journal/2026-12-04-bible-halved.md](SS/project/journal/2026-12-04-bible-halved.md)

### Inferences
- For Nalati, cheap holes (no loading screen, a 4.9 HUD) and fight
  fairness will likely move the score more per hour than a deeper
  graphics pass; graphics work should target the named faults (sky,
  figures, interiors) with real geometry and light, not shader tricks.
  (Inference from the results above.)
- A V2 plan should put the brief's fix-first items and the attack cap as
  gated done-checks, since rooms skipped them when they were "borrows".
  (Inference.)
- Long single sessions doing build plus judge plus bookkeeping degrade; a
  V2 plan should split builder, critic and scorer and keep rows short.
  (Inference.)

### Gaps
- No measured link between hours or spend and score is written down; see
  the spend table in §6 for the raw numbers.
- Sound quality was never judged by agents ("Jake judges the sound"); no
  audio lessons beyond coverage exist.

## 5. Rules that bind agents (commits, writing, tables, testing, browsers, ports, cost, model roles)

### Takeaway
In the showcase repo: main only, pathspec commits, Conventional Commits with
an Assisted-by trailer, a journal for 30+ line commits, prose wrapped at
~72, tables under 80 columns, real things in tests and no LLM or network.
Across the saga: Jake runs Fable, Fable builds visual work and delegates
non-visual work to Opus, review is a blind Opus plus Codex pair merged by
Opus, at most three browsers per agent, one port per lane, muted browsers,
no agent-played sound, and nothing big starts without Jake's word.

### Cited Findings
- Git: main only, many agents share one checkout; small commits by
  pathspec; `git pull --rebase` then plain push through pre-push; never
  `--no-verify`, `SKIP_*` or force; never `git add -A/./-u`, `commit -a` or
  bare commit; never stash or restore what you didn't author; every
  meaningful commit writes a journal in project/journal. —
  [SS/AGENTS.md](SS/AGENTS.md); [SS/docs/decisions.md, D25, D29](SS/docs/decisions.md)
- Commit messages: Conventional Commits, subject ≤ 50, body ≤ 72, one
  `Assisted-by: AGENT:MODEL` trailer, no AI `Co-Authored-By`. Bypasses are
  for the named case only: "fix the code, not the gate". —
  [SS/docs/dev.md, Git hooks](SS/docs/dev.md)
- Code rules: TypeScript only with explicit `.ts` imports; explicit return
  types; strictest oxlint (every category an error, nursery too,
  type-aware) and strict tsc (D28); pin deps exactly; tests use real things,
  never mock git; no LLM, `claude`, real `hc` or network in tests. —
  [SS/docs/dev.md, Code rules](SS/docs/dev.md); [SS/AGENTS.md](SS/AGENTS.md)
- Writing: `md-wrap.mjs` rewraps prose to ~72 columns; the bible checked
  "no table over 80 columns, no code line over 90". —
  [SS/docs/dev.md](SS/docs/dev.md);
  [SS/project/journal/2026-12-03-graphics-bible-plan.md](SS/project/journal/2026-12-03-graphics-bible-plan.md)
- AGENTS.md: agents edit only below the marker; Jake gardens the top
  (J241); CLAUDE.md, if present, is exactly `@AGENTS.md`. —
  [SS/docs/agents-md.md](SS/docs/agents-md.md)
- Plans: named `<date>-<model>-<title>-PLAN.md` (D39), open with a State
  line; follow-up work is a row in a live plan, never a new ask; every Jake
  request is an ask file with his words quoted. —
  [SS/docs/decisions.md, D39](SS/docs/decisions.md);
  [SS/docs/tasks/asks/README.md](SS/docs/tasks/asks/README.md)
- Model roles: Jake runs every Fable session; agents never spawn or prompt
  Fable (D34). The room brief says "Delegate non-visual work to Opus
  subagents to save cost". After the Showcase push used 100% of the Fable
  allowance: a Fable main agent, at most five subagents, at most two on
  Fable. — [SS/docs/decisions.md, D34](SS/docs/decisions.md);
  [SS/docs/plans-jake/CLEANROOM-SAGA/support/cleanroom-research.md, §2](SS/docs/plans-jake/CLEANROOM-SAGA/support/cleanroom-research.md)
- Remaster staffing: Jake's "graphics fable only" rule plus up to two Fable
  look lanes; Codex (gpt-6.2-astra) engine batches gave "the best
  render-base work". —
  [SS/project/journal/2026-12-04-bible-review-two-rooms.md](SS/project/journal/2026-12-04-bible-review-two-rooms.md)
- Review lanes: at most 5 Codex lanes and 5 Opus subagents at once; each
  lane serves on its own port; reviewers run read-only on a pinned SHA;
  agents add only REVIEW and BORROW docs to rooms, pushed by pathspec. —
  [SS/docs/plans-jake/CLEANROOM-SAGA/2026-11-30-opus-zone-review-PLAN.md, Rows, Seams](SS/docs/plans-jake/CLEANROOM-SAGA/2026-11-30-opus-zone-review-PLAN.md)
- Browser load: Jake's MacBook rule, "one browser per agent, no parallel
  pools"; the media kit defaults to 3 browsers (*"Small pool, 3
  browsers"*). — [SS/docs/plans-jake/CLEANROOM-SAGA/2026-12-03-opus-fast-media-PLAN.md, Pool size](SS/docs/plans-jake/CLEANROOM-SAGA/2026-12-03-opus-fast-media-PLAN.md);
  [SS/project/journal/2026-12-03-fast-media.md](SS/project/journal/2026-12-03-fast-media.md)
- Chromium always launched with `--use-mock-keychain`,
  `--password-store=basic`, `--mute-audio` (*"headless chromium with
  volume off"*). — [SS/docs/chromium.md](SS/docs/chromium.md)
- Sound and Simulator: agents never play sound; the iOS Simulator is
  allowed only while the Mac is muted (hooks refuse it otherwise; lease via
  engine's `sim-lane.sh`). Phone checks are play-only for Jake; lanes
  measure on WebKit. — [SS/project/journal/2026-12-08-simulator-unblocked.md](SS/project/journal/2026-12-08-simulator-unblocked.md);
  procedural RPG plan, "Context"
- Media gotchas: agent-browser closes an idle browser after 5 min (ping
  each minute); the browser's 30 fps cap plus a game-clock `setTimeout`
  can deadlock; `AGENT_BROWSER_INIT_SCRIPTS` (Jake's 60 fps opt-in) is
  dropped by the kit, so takes run at 30 fps (FM12 open); under hc, `node`,
  `agent-browser` and `ffmpeg` may be off PATH; a scratch `pnpm install`
  walks up into a parent workspace, so use `--ignore-workspace`; the
  `docs/media/` cap is 120 MB. — fast media plan FM2, FM12;
  [SS/project/journal/2026-12-08-mossgate-trailers.md](SS/project/journal/2026-12-08-mossgate-trailers.md);
  [SS/project/journal/2026-11-30-zone-review-rubric.md](SS/project/journal/2026-11-30-zone-review-rubric.md);
  [SS/docs/tasks/asks/A41.md](SS/docs/tasks/asks/A41.md)
- Approval gating: nothing big starts without Jake's word (*"All on my
  word"*, HOST-AUDIT); later review rounds start only on his word; he picks
  which room goes next. — [SS/project/brainstorms/2026-12-05-host-audit-build.md, Q1](SS/project/brainstorms/2026-12-05-host-audit-build.md); D41
- Interaction style: up to four questions per question-tool call
  (*"ask me all the fucking questions, one by one four at a time, grill
  me, ask user tool."*); "Jake judges looks from images", so every visual
  row ends with a before/after board. —
  [SS/project/brainstorms/2026-11-26-cleanroom-saga.md, Parking lot](SS/project/brainstorms/2026-11-26-cleanroom-saga.md);
  host-audit grill Q0; PS5-feel plan §4
- Cost: Fable is costed at a fixed $600 week (*"lets assume its like
  600$"*); by 12-08, $4,831 Fable (805% of a week) and $3,139 Opus across
  the nine rooms. — [SS/project/journal/2026-11-29-cr-text-only.md](SS/project/journal/2026-11-29-cr-text-only.md);
  [SS/docs/plans-jake/CLEANROOM-SAGA/support/cleanroom-stats.md](SS/docs/plans-jake/CLEANROOM-SAGA/support/cleanroom-stats.md)
- Cratefall's own CLAUDE.md says agents never push; whether to keep that is
  an open pick for Jake (US7). —
  [SS/docs/plans-jake/CLEANROOM-SAGA/2026-12-08-opus-unstuck-PLAN.md, US7](SS/docs/plans-jake/CLEANROOM-SAGA/2026-12-08-opus-unstuck-PLAN.md)

### Inferences
- The showcase repo's commit rules are not automatically the Nalati room's
  rules; the room's own git log uses "fix(saves): …", "Docs: …" and
  "Media: …" subjects, so a V2 plan should follow the room's own
  AGENTS/CLAUDE files where they differ. (Inference.)
- Because D34 says agents never prompt Fable, a V2 plan is an input Jake
  hands his own Fable session; it should be short, standalone and
  builder-facing. (Inference.)

### Gaps
- No rule in scope names which model writes plans for rooms, or a token
  budget per room run.

## 6. Procedural assets versus model files, Blender, and asset pipelines

### Takeaway
Jake prefers code-made (procedural, mathematical) assets over Blender. The
evidence says made characters matter, not the tool: Cratefall's scripted
Blender pipeline won on characters, but all-code demos show whole bodies,
trees and grime can be built in code. Flat image stand-ins for 3D objects
are banned (J510). Nalati has no model files and 50 hand-written shaders.

### Cited Findings
- Jake: *"Im worried about blender and really think maxxing the procedural
  mathematical approach is king"*. The audit: Cratefall's "scripted Blender
  pipeline (`art/build.py`, one script per model) sculpts, skins and paints
  the hero, townsfolk and robots"; "What this proves is that made
  characters matter, not that Blender is needed: the manual builds them in
  code". — [SS/docs/graphics/2026-12-02-graphics-audit.md, §2.4 item 3](SS/docs/graphics/2026-12-02-graphics-audit.md)
- Code-only proofs: Nacre "builds whole bodies from blended capsules,
  meshes them and computes their skin weights in one function"; the Golden
  Line "grows its trees, lofts its train and paints its textures at load";
  Zero Point Zero's grime is about 25 formulas; walks from four poses with
  phase from distance travelled so feet cannot slide. — same file, §3.1,
  §3.3
- Gap row: "Every asset made in code": the eight rooms have "primitives
  only", Cratefall "Blender". — same file, §5 table
- Brushwild: no images, models or sound files; every prop is a small SDF
  function; music and 39 sounds synthesised live; 305 KB page. —
  [SS/docs/plans-jake/CLEANROOM-SAGA/2026-11-24-opus-procedural-rpg-lessons-PLAN.md, "What we learned"](SS/docs/plans-jake/CLEANROOM-SAGA/2026-11-24-opus-procedural-rpg-lessons-PLAN.md)
- J510: no flat images for 3D objects (no image stand-ins). — same file,
  "Context" and RL12
- Kitchen Sink ruling 19k: "Robots are Blender scripts (no image-to-3D)". —
  [SS/docs/plans-jake/KITCHEN-SINK-SAGA/2026-10-20-opus-kitchen-sink-PLAN.md, §2 19k](SS/docs/plans-jake/KITCHEN-SINK-SAGA/2026-10-20-opus-kitchen-sink-PLAN.md)
- Wildshard SDK: "Blender makes models, not shards"; `.blend` files never
  ship; `--template blender` is retired. —
  [SS/docs/GUIDE.md, §2 lines ~428–450](SS/docs/GUIDE.md)
- The first Showcase prompt said "Art and audio are made in code (three.js
  geometry, WebAudio), no downloads"; the asset ban was later cut from the
  brief as too leading, and Cratefall spawned ~30 Codex helpers for
  textures, icons and character paint. —
  [SS/project/journal/2026-11-25-fable-one-shot-prompt.md](SS/project/journal/2026-11-25-fable-one-shot-prompt.md);
  [SS/docs/plans-jake/CLEANROOM-SAGA/support/cleanroom-research.md, §2](SS/docs/plans-jake/CLEANROOM-SAGA/support/cleanroom-research.md)
- Nalati's render today: three's WebGLRenderer, one sun shadow map, HDR
  with MSAA, bloom (threshold 1.55, strength 0.7), gouache grade, vignette,
  paper tooth; four tiers (shadow 1024 to 4096 over 38 to 80 m, grass 0.45
  to 1.4, herd 90 to 260); "50 hand-written `ShaderMaterial` uses in 17
  files, the most of these four rooms; no `onBeforeCompile`; three 0.187.
  No model files." — [SS/docs/graphics/room/rooms/nalati.md, "Where the picture is made today"](SS/docs/graphics/room/rooms/nalati.md)
- Wildshard download sizes as a cost warning: Driftwood 22.8 MB, Dunes 11.5
  MB; Driftwood's `near.glb` 4.17 MB without meshopt. — procedural RPG
  plan, "What we learned", RL14

### Inferences
- A V2 plan can stay all-code (Jake's taste) if it invests in made
  characters (sculpted, skinned, faced) rather than stacked primitives;
  the horse head and riders are the named weak close-ups. (Inference.)
- Nalati's bloom strength 0.7 is far above the 0.05 to 0.2 the audit found
  in the best demos; worth checking in a look pass. (Inference.)

### Gaps
- No asset-pipeline decision (GLB versus code) is recorded for the clean
  rooms themselves; D-decisions are silent on it.

## 7. Nalati specifically: the zone, its original shard, known problems

### Takeaway
Nalati's room is a V1 one-shot (about 250 commits, $301 of Fable, 12.9 wall
hours), the least-funded of the reviewed-and-briefed rooms. It scored 6.16
(UI 4.9, no loading screen), with strengths in grass, herds and dusk and
weaknesses in flat figures, a noisy sky and box interiors. Its BORROW-R1
projects 6.82. Open bugs: stretched landscape and desktop views from a
camera aspect bug, and a deep-water idle false rescue. The engine shard
(shard-nalati) scored 4.88 and is a source only.

### Cited Findings
- R1 merged 6.16 (Opus 6.15, Codex 6.48); weakest category UI 4.9: "there
  is no loading screen at all". —
  [SS/project/journal/2026-12-01-zone-reviews.md](SS/project/journal/2026-12-01-zone-reviews.md)
- Category scores at `67c24b9d`: Gfx 6.3, World 7.1, MMO 6.4, Anim 5.9, UI
  4.9, Polish 6.3, All 6.2. Strength "Dense grass, herds, dusk"; reads as
  prototype "Flat figures, noisy sky, box rooms". Gap table credits Nalati
  as the one room partly good at "Vegetation variety and light". —
  [SS/docs/graphics/2026-12-02-graphics-audit.md, §2.1, §2.2, §5](SS/docs/graphics/2026-12-02-graphics-audit.md)
- Remaster starting note: keep "the dense grass in wind, the herds and the
  dusk … and the cloud shadows"; NEXT.md says "a close-up does not yet read
  as a shipped PS5 game; the horse's head is blocky from the front; the
  reins are fixed geometry"; golden-hour sky is "smeared noise and the land
  goes one mustard"; barrow torches light no floor (inference in source).
  Weakest: atmosphere and sky, characters, interiors. First five: desaturate
  the sun and put colour in the sky; GTAO plus contact discs; clouds as
  lobes on a base; interiors with real form and torch pools; heads that hold
  a close-up. Traps: the sky is "the room's loudest fault"; grass works,
  port it as is; cloud shadows unproven (fade with distance); "a storm as
  one colour mixed into everything is mud"; make an unknown shader an
  error; shoot low tier as well as ultra. Frame rate on iPhone 17 Pro
  unknown; density changes only on restart. Dev port 26183; `SHOT_W=402
  SHOT_H=874` for phone stills. —
  [SS/docs/graphics/room/rooms/nalati.md](SS/docs/graphics/room/rooms/nalati.md)
- Brief history in the room: BORROW-R1 replaced three times (12-03
  `5a89c8c` to 6.81; 12-04 `c6ee0aa` to 6.74; 12-08 `dcd2961` to 6.82);
  first brief's fifth borrow was "the barrow and its bosses in their own
  forms". — zone review plan ZR16, ZR19, ZR21;
  [SS/project/journal/2026-12-01-zone-reviews.md, "First briefs merged"](SS/project/journal/2026-12-01-zone-reviews.md)
- Spend and size (from the MacBook's checkouts): 49,806 code lines, 5,210
  test lines, 251 commits; $301 Fable, $152 Opus; 12.9 wall h, 22.1 agent
  h, 11.8 Fable agent h. Compare Cratefall $1,174 Fable / 26.2 wall h,
  Brasscap $1,101 / 26.0 h, Mossgate $533, Pine Hollow $471, Driftwood
  $710. — [SS/docs/plans-jake/CLEANROOM-SAGA/support/cleanroom-stats.md](SS/docs/plans-jake/CLEANROOM-SAGA/support/cleanroom-stats.md)
- Phase 1 status: Nalati V1, 234 commits at `62b9bfe`, plays to its level
  cap; "Only Nalati has golden frames (17, CM2)". —
  [SS/project/archive/2026-12-03-opus-zone-cleanrooms-PLAN.md](SS/project/archive/2026-12-03-opus-zone-cleanrooms-PLAN.md)
- Media: Nalati was the first room shot (155 stills, 15 clips, 4 trailers,
  about an hour of agent time); later one command shot its whole library
  (384 stills, 15 clips, 24 trailer recordings, 4 trailers) in 329 s. —
  [SS/project/journal/2026-11-30-cleanroom-media.md](SS/project/journal/2026-11-30-cleanroom-media.md);
  fast media plan FM5
- Bug FM11: the camera calls `setViewOffset(1, 1, …)`, setting the aspect
  to 1, so landscape and desktop takes come out stretched sideways, the
  library's too. Open. — [SS/docs/plans-jake/CLEANROOM-SAGA/2026-12-03-opus-fast-media-PLAN.md, FM11](SS/docs/plans-jake/CLEANROOM-SAGA/2026-12-03-opus-fast-media-PLAN.md)
- FM4 on Nalati: "moving shots drift and its camera aspect bug returns";
  FM7's timed 15-minute Nalati re-shoot test is still open. — same plan
- Bug US4: `unstuck.ts` HOLD.water rescues a rider idle over his head for
  3 s though Nalati has no drowning; rescue only when pushing without
  headway. Open. Saves fix landed as nalati `7d9535d`, dead-jump fix as
  `e09e41b`. — [SS/docs/plans-jake/CLEANROOM-SAGA/2026-12-08-opus-unstuck-PLAN.md, US1, US4](SS/docs/plans-jake/CLEANROOM-SAGA/2026-12-08-opus-unstuck-PLAN.md);
  [SS/docs/tasks/asks/A44.md](SS/docs/tasks/asks/A44.md)
- Starter pack choices: boss the Golden King, levels 1 to 15 in five bands;
  main chain: meet the elder, break a horse, drive wolves off the flock,
  dusk balbals, the kurgan mini dungeon, the King, a plaque on the ribbon
  pole ("a payoff GW2-ZONES says was promised and never built"); Father of
  the Wind (Jel Ata) as optional raid boss; kokpar, races, courier ride;
  five elites incl. Argymaq (tame, not kill). Cut: sheep recovery event,
  horse panic and STEED bars, the eagle-hunter, wolf-raid schedule. Later
  "seven zones go big" rewrite cut NPC names and quest steps on purpose. —
  [SS/docs/plans-jake/CLEANROOM-SAGA/support/zones/nalati/SOURCES.md](SS/docs/plans-jake/CLEANROOM-SAGA/support/zones/nalati/SOURCES.md);
  [SS/project/journal/2026-11-26-seven-zones-go-big.md](SS/project/journal/2026-11-26-seven-zones-go-big.md)
- Nalati had "the most design and the most mechanics, too many to
  one-shot, so the description has to choose"; source design lives in the
  singleplayer repo `docs/design/nalati/` (10 docs) and
  `shard-nalati/src/data/questContent.json`. —
  [SS/docs/plans-jake/CLEANROOM-SAGA/support/cleanroom-research.md, §5](SS/docs/plans-jake/CLEANROOM-SAGA/support/cleanroom-research.md)
- Engine shard (`~/projects/games/wildshard/shard-nalati`): merged 4.88
  (Opus 4.90, Codex 5.29), scored against staging "because its own dev
  build freezes the player"; its zone select card said "MOSSGATE HOLLOW".
  Engine zones are a source only; concepts may be borrowed in plain words. —
  [SS/project/journal/2026-12-01-zone-reviews.md](SS/project/journal/2026-12-01-zone-reviews.md);
  D41
- In the Nine-room roll-up the clean room won the Nalati pair overall. —
  zone review plan ZR6 (pair page `support/zone-review/pairs/nalati.md`
  not read, by assignment)

### Inferences
- Nalati is under-built relative to its siblings (about a quarter of the
  Fable hours of Cratefall or Brasscap), so a V2 run has headroom that the
  remastered rooms already spent. (Inference from the spend table.)
- The stretched-aspect bug (FM11) affects every landscape and desktop still
  reviewers cite, which may have depressed graphics and UI scores; fixing
  it and re-shooting is a cheap early row. (Inference.)
- Features cut from the original design (the eagle-hunter, sheep recovery,
  wolf raids) are natural "living world" additions for V2, but the current
  description already asks for a golden eagle. (Inference.)

### Gaps
- The room's own REVIEW-R1.md, BORROW-R1.md, NEXT.md and the Nalati pair
  page were not read here (they live in the room or in zone-review/, out of
  scope); the current fix-first items for Nalati are therefore not listed.
- No measured phone frame rate for Nalati exists in these files.
