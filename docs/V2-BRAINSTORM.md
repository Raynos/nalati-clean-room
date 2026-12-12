# Nalati V2: the brainstorm

> Written by: Claude (Fable 5.2), with Jake, 2026-12-12, at `dcd2961`.
> This is the idea pool, not the plan. The plan is `docs/V2-PLAN.md`,
> which keeps the best of this and cuts the rest. Nothing here is a
> commitment. It was written as a plan, so it still reads like one;
> where it and the plan disagree, the plan wins.

Kept because it holds work worth mining: 179 ideas, a row-by-row
account of the rubric, and a fix-first list checked against the code
by two outside readers.

V1 is a full zone that scores 6.16 of 10. Five sibling rooms have been
through a V2 or a V3 and every one stopped near 7. V2 of this room aims
at 9.5. It is the same room: three.js and Rapier, the same 500 m
valley, the same eleven chapters, the look in `ZONE-DESCRIPTION.md`.

The mood to reach is Ghost of Tsushima's: grass in wind, a horse, a
quiet screen. V2 learns that game's craft and stays Nalati. Most of
the distance to 9.5 is not graphics.

Built from:

- `docs/REVIEW-R1.md` (the evidence) and `docs/BORROW-R1.md` (the
  brief that follows from it; it aims at 7 and was never built).
- The review rubric and all 16 clean-room reviews.
- The V2 and V3 of Pine Hollow, Cratefall, Mossgate, Brasscap and
  Driftwood: what moved their scores and what did not.
- Two reads of this room's code at head: each review complaint traced
  to its cause, and the grass, wind, sky, horse and screen set against
  the reference.
- Three research reports in `reports/`, each with its notes under
  `research_notes/`:
  - `Building a top tier MMO zone.md`: the rubric, the process,
    lessons from builders on X, Blender done properly.
  - `Ghost of Tsushima lessons for Nalati.md`: that game and its
    sequel, system by system.
  - `Genshin Black Desert Where Winds Meet.md`: the three other games
    Jake named.
- `docs/HOW-TO-GRAPHICS-BIBLE.md` and `docs/REMASTER.md` for the look.

Codes such as FM11, US4 and J343 are rows in the clean-room saga's
lists. Those live outside this repo, in
`docs/plans-jake/CLEANROOM-SAGA/` of
`~/projects/games/wildshard/shard-showcase`.

To build: Jake starts a session with "Build stage S0 of
`docs/V2-PLAN.md`". The session reads Part 1, its stage, the ideas the
stage names, and the log. The first session creates the log.

# Part 1: the plan

## 1. The bar

| Group              |   R1 | Best room |  V2 |
|--------------------|-----:|----------:|----:|
| G graphics         | 6.33 |       7.2 | 9.5 |
| W zone and content | 7.08 |       7.4 | 9.5 |
| M good, fun MMO    | 6.42 |       7.3 | 9.5 |
| A animation        | 5.88 |       6.9 | 9.5 |
| U HUD and UI       | 4.90 |       7.2 | 9.4 |
| P polish           | 6.33 |       6.7 | 9.5 |
| Overall            | 6.16 |      7.14 | 9.5 |

"Best room" is the best any room has scored in any round (the review
catalogue). U stops near 9.4 because its map row is capped at 8.

What those numbers hide:

- **No room has ever been given a 9.** Across 864 merged scores the
  highest is 8. One reviewer once wrote a raw 9 (W12, Mossgate R2)
  and it merged down to 8. The rubric's top band is one line, "Nailed
  it: its own style fully realised and detailed", and reviewers are
  told a 9 is "rare ... like Wind Waker. Do not inflate."
- **54 rows carry the score.** U4 (touch feel) and P6 (frame rate on
  the device) stay `?` until Jake plays on the phone, and a `?` is
  left out of the mean. U7 is capped at 8 in a one-zone room. A W or M
  row the reviewer did not play by hand is capped at 6. M10 scores
  what the code shows exists, because reviewers cannot hear.
- **So 9.5 is about half the rows at 9 and half at 10**, where no row
  has had a 9. `BORROW-R1.md` aims at 7 in every category. V2 cannot
  be a larger borrow. It has to be a different kind of build.
- **The top band is a style nailed, not PS5 realism.** Jake's ruling
  of 2026-11-30 names Wind Waker and Mario Odyssey. For this room the
  style is the living gouache, finished at every distance and on every
  asset.

## 2. What Jake said

- "I want 9.5/10 for nalati. Think GTA6, Think legend of zelda
  ocarina of time remake."
- "I think ghost of Tsushima is the vibe here ... nalati is about
  grasslands and horses. And ghost of Tsushima has amazing grass and
  horses in it."
- Also to study: "Genshin impact for mobile action rpg and HUD",
  "black desert online for action packed desktop mmorpg", the "ghost
  of Tsushima sequel", "where winds meet mmorpg desktop".
- "I still want to lean heavily on proceduraly generated graphics, i
  think that's the winner. But some blender work can also be done,
  but remember you must do blender the right way."
- "Its fundamentally three.js + rapier, it's still the nalati
  cleanroom. It's still the MMO zone."
- "The nalati cleanroom as is has really bad field of view / camera
  angle."
- "There are so many things beyond graphics we need to make it a
  9.5/10."

## 3. The references

Each game is studied for one thing. V2 takes methods, never signs: no
character, picture, tune or place from any of them.

**Ghost of Tsushima (2020) and Ghost of Yōtei (2025): the mood.**

- What to take:
  - Grass built blade by blade and grouped in clumps.
  - One wind that moves everything. The art director: "Everything
    moves—clothes, hair, trees, bushes, grass."
  - A sky that sets the mood: "90% of the colour and mood and emotion
    comes from your upper hemisphere."
  - Fields of one colour, "as if painted there by giant brush
    stroke".
  - A horse that never gets in your way.
  - A screen kept "as clean as possible", with the world itself
    pointing the way.
  - Something inviting in view every 30 seconds of travel.
- Where it lost points. It scored 83 with critics and 9.1 with
  players. No low score was about feel. Reviewers deducted for
  "repetitive filler": 433 collectibles in 14 kinds, 49 fox dens.
- What the sequel teaches. It polished everything the player touches
  and rose to 86. Critics then repeated the same complaint almost
  word for word, because it kept the same activities in every region.
  Taking the icons off the map did not cure it. A second version has
  to change the shape of the repeated loop (idea 15).
- Where Nalati must go past it. Mounted combat is thin in both games,
  and their director advises getting off the horse when surrounded.
  Nalati fights from the saddle. Neither game has a shared world or
  plays on a phone.

**Genshin Impact: the phone screen and touch.** Measured from nine
official phone screenshots:

- Five thumb buttons in a fight, in an arc. Attack is about 17% of
  the screen's height, centred at 83% across and 77% down. The others
  are about 44 points.
- No stick is drawn until the thumb lands.
- The middle of the screen holds only passing things.
- The screen starts with two icons and grows as systems unlock.
- Hints use the hand's own verb.
- In six years it has never let a player move, size or fade a
  button. Nalati will.

**Black Desert Online: desktop action and horse depth.**

- Skills fire from a direction plus a button, not a numbered bar, and
  chain into each other.
- Every move says what it shrugs off.
- A horse is roped and calmed in steps, and learns to slide, burst
  and leap.
- World bosses keep a timetable with a warning ahead.
- Its layout editor is the one to match. Its clutter (about 48 small
  icons round the screen) is the thing to avoid.

**Where Winds Meet: one player in a shared world.**

- Solo and shared play have the same ceiling and neither is required.
- The game fills party slots with computer allies.
- Tells are colour-coded.
- Townspeople feel alive through consequences, not talk.
- It is faulted for "quantity over quality", 18 currencies and menus.
  What players love are one-off moments with a story attached.

**GTA VI (98) and the Ocarina of Time remake (95): the finish.**
GTA VI is praised for how much happens around you that you did not
cause, for people who react to you, and for weather that is local
and stays. The remake kept the map and rebuilt the camera, the
controls, the light and the sound. Both still lost points for space
that feels empty, and the remake for a horse some reviewers found
dreadful to control. Those are a steppe's two risks.

**What stays Nalati's own.** Felt and stitch, the eagle, the herd,
the dombra, the real valley, the eleven chapters. One test for every
feature: does it make you feel like a rider on the open steppe?

**A caution about the research.** A session limit on web search ran
out early in the second and third rounds, and many sites refused to
load. The studios have published no camera, horse or parry numbers.
So every such number in this plan is a starting value to tune in
play, and each report lists what it could not find.

## 4. Where Nalati stands against the reference

From a read of the code at head.

- **Wind.** There are two winds that never meet. Grass, trees,
  ribbons and clouds read a constant nothing ever writes
  (`src/gfx/globals.ts:37`). Storms and gusts drive a second one that
  only the rain and the wind sound use
  (`src/play/skylife.ts:976-1017`). The grass does not answer a
  storm, and rain falls at a different angle from the grass. Smoke,
  manes and water ignore both. *Idea 138.*
- **Air.** Camp smoke and the fall's mist are the only things that
  drift. No seed, petal, dust or insect rides the wind. One pool of
  2,048 particles serves every burst, fire and puff
  (`src/play/combat.ts:109`). *Idea 139.*
- **Grass.** Blades have 5 vertices near and 3 far, against 15 and 7
  (`src/world/grass.ts:221-222`). A tuft shares only a centre, not
  height, lean or colour (`grass.ts:230-245`). One normal lights a
  whole blade. Only the rider and the riderless horse press it flat,
  at once, with no spring back (`grass.ts:110-119`). About 300,000
  blades are drawn, hidden ones included (an estimate); the reference
  draws about 83,000 better ones. The gap is the blade and the clump,
  not the count. *Ideas 39, 40, 140.*
- **Sky and light.** Twelve hand-set colour keys
  (`src/world/sky.ts:31-44`). Exposure is set by the hour, not by
  the light (`src/world/world.ts:88`). Night is blue by its palette
  alone; nothing shifts the whole picture as the eye does in the
  dark. Bloom is strong. *Ideas 137, 146, 147.*
- **The horse.** Gait follows stick tilt. The gallop needs sprint
  held and drains stamina (`src/actors/player.ts:395-402,715`).
  Mounting is instant. Beyond 90 m the whistle places him 38 m behind
  the camera, and he passes through rock on the way
  (`src/play/game.ts:1031-1064`, `src/actors/steed.ts:93-111`). He
  raises no dust. He has a name and no bond. *Ideas 60 to 66, 71.*
- **Guidance.** A diamond on the minimap and a count of metres, in
  a straight line (`game.ts:722-743`). Beams mark quest pick-ups;
  nothing in the world shows the route. *Idea 101.*
- **The screen.** About nine things show at rest (the code read's
  count). The HUD hides only as a whole, for `?nohud`, the front
  screen, talk, menus, fades and death (`game.ts:673`); nothing
  fades when idle. Banners queue at 3.5 s each. There is no photo
  mode. *Ideas 151, 152, 165.*
- **Fights.** Wolves wind up for 0.4 to 0.6 s in a low pose
  (`src/game/ai/beasts.ts:251,272-276`), and the review found that
  grass hides it. Nothing warns of a blow from off screen. Attack
  turns are counted per spawn group, so two packs standing 12.8 m
  apart both bite at level 1. Bots pressed attack 1,542 times and a
  skill 17 times. *Ideas 35 to 45.*
- **Things to find.** Fifteen hoards, eight petroglyphs and thirteen
  bounties, each kind done the same way every time. *Idea 106.*
- **The phone.** A phone with a sharp screen is handed the high
  tier (`src/core/engine.ts:56-59`), and nothing in this room has
  been measured on one. *Ideas 16, 148.*

## 5. Why rooms stall at 7

| What stalled the siblings       | What V2 does instead             |
|---------------------------------|----------------------------------|
| Briefs aim at 7, borrow from 8s | The 9 is written for every row   |
| The builder checks its own work | A blind player checks every item |
| Felt rows never move            | They go first, measured as data  |
| Look work took most commits     | Look is tied to rows and capped  |
| Breadth added stand-ins         | One corner first; cut what lags  |
| Late game seen only by a bot    | Every row is playable by hand    |
| Known gaps written down, scored | Fixed or cut before a review     |

The evidence, from all 16 reviews:

- What moved between rounds was adding a missing thing: the loading
  screen (U2) +4.2 on average, chat (U10) +2.6, simulated adventurers
  (M1) +2.4.
- What did not move was how a thing feels in a played moment. A3, A8,
  P1, P2 and P7 each moved 0.2 or less. W10 (built well) and P4
  (physics and camera) have never scored above 6 in any room.
- Look work was the dearest and paid least. Brasscap's remaster
  bought G +0.33; most of that round's gain was M +0.91 and U +1.30.
  Cratefall's G stayed flat through 38 critic rounds on one face.
  Mossgate fell from 7.07 to 6.94 after a 912-commit remaster.
- Near 7, a round trades as many points away as it wins. Cratefall
  went 7.07, 7.14, 7.02; its last round had 7 rows up and 15 down.
- The same faults are named every round. Cratefall R2: "colliders
  that stop you dead at decision points ..., a camera that fills
  with walls". Brasscap R2: "the camera lives inside the scenery,
  the drifter and his horse snag on porches and fences".
- One flaw that can be repeated in play caps every row it touches.
  Mossgate's polish fell to 6.0 on a gate bypass that had been
  flagged a round earlier.

## 6. The method

Eight rules. They are the difference between this plan and the
siblings', and each is an idea in Part 2.

1. **The Corner first** (idea 1). One 80 m piece of the zone is taken
   to the final bar in every row it can show, then frozen as the
   reference. Nothing else is polished until the Corner earns a blind
   9. If it cannot, the plan stops there (Gate A, section 8).
2. **The reviewer's route is the product** (5, 12). Reviewers play 15
   minutes by hand, then a fight in every band, each elite and each
   boss. Every row gets a named moment on that route where its proof
   is met by hand.
3. **A contract before a slice** (3). The checks and the captures that
   will prove them are written to `docs/v2/contracts/` first. Only a
   fresh evaluator marks them passed. A slice passes when no row in it
   is under its floor; nothing is averaged.
4. **Feel is data** (6 to 10). Pacing, deaths, snags, camera faults,
   input lag, hit-stop, gait and tells are logged per tick and held to
   bands in `docs/FEEL.md`. No motion is judged from a still.
5. **The judge is calibrated** (2, 4). The in-repo review twin is
   trusted only once it scores the V1 pin within 0.3 of 6.16. That
   proves it at 6, not at 9. For the top band it leans on the
   line-up: frames judged beside the reference games and the real
   valley. Only real reviewers can confirm a 9 (decision 8).
6. **Jake's taste at four fixed points** (11, 16). Ten minutes on
   the phone, with the build recording its own numbers. His kill list
   outranks the rubric.
7. **Cut, do not carry** (14). What cannot reach the bar after one
   focused sprint is cut or merged, and the cut is logged. A cut
   rewrites its row's line in section 7 and the twin's copy of it in
   the same commit; if what is left cannot make a 9, the cut goes to
   Jake. The sequel's team applauded cut features every week.
8. **Change the loop's shape** (15). Few of each kind of thing, and
   no two alike. A script reads the game's data and reports every
   kind that repeats in the same form; from S4 it fails the build.

## 7. What a 9 looks like, row by row

No such list exists anywhere in the review programme. This one is the
plan's definition of done. A script writes it out, without the R1
scores, as `docs/v2/RUBRIC-9.md`, and the gate fails when the two
differ. From S1 the twin is given that file with the rubric; it is
the only part of this plan an evaluator sees. The calibration run on
V1 uses the plain rubric alone. The figure is the R1 score; the
letters are the idea groups in Part 2 that carry the row.

**G graphics**

- **G1 look and feel (6).** Any frame, near or far, on either tier,
  reads as one painted style nobody else has, and passes the line-up
  beside shipped games. *I, A.*
- **G2 detail (6).** Materials have grain, wear and ornament at 2 m.
  Cliffs, slopes and the barrow are as dressed as the aul. No flat
  colour fills a quarter of a frame. *I, G.*
- **G3 light (7).** Everything sits on the ground at every hour, shade
  is blue and violet, clouds have form and cast the shadows you see,
  and night reads on a phone. *I.*
- **G4 composition (6).** From every road and edge a framed view with
  a landmark in it. The lens is never inside anything. A fight keeps
  hero and foe in frame. Each vista waits for its light. *C, G.*
- **G5 biomes (7).** Each of the nine places is told from a grey
  thumbnail by shape alone, and by its one colour from far off. *I,
  G.*
- **G6 effects (6).** Every effect is in the zone's hand. The air is
  never empty. Nothing reads as a debug overlay. The water is worth
  stopping for. *I, D.*

**W zone and content**

- **W1 first five minutes (6).** The saddle, the title in the grass,
  the aul, a fair first fight nobody loses, the first rider, the
  raid. No speech over 12 s. Nobody misses the camp turn. *B.*
- **W2 depth (8).** 44 places, few of each kind and none alike, three
  legends. No stretch of open grass without something made. Nothing a
  reviewer calls filler. *G.*
- **W3 quests (8).** Eleven chapters in which each step is a different
  verb. Side quests end in a choice with a seen result. *G.*
- **W4 enemies (8).** Tiers read at grass level by shape and frame.
  Elites stand as gates on roads. Bands rise with distance. *D, G.*
- **W5 bosses (8).** Three bosses, each a rule to read in a made
  arena, framed for a phone, replayable from the fire. *G, H.*
- **W6 combat activities (7).** Seven kinds of hunt, champions'
  duels, events with tiers, a barrow tier for three. All met by hand
  in one review. *F, G, D.*
- **W7 non-combat (7).** Six games of the steppe from minute 6. Six
  kinds of puzzle, five toys, the eagle's flight, asyk, aitys. *F,
  G.*
- **W8 exploring pays (7).** A find hinted by the world inside the
  first ten minutes. Rumours and sketches, never bare pins. *G.*
- **W9 density and flow (6).** On the recorder, in every run: notices
  20 to 40 s apart at the median and never over 60 s, an interaction
  a minute, a set piece at 0:40, 5:00 and 12:00. A notice is
  something the game brings to you; a sight is something that comes
  into view (idea 6). *B, G.*
- **W10 built well (6).** No wedge in 200 swarm runs. Every route
  waymarked. The tracker follows roads. *G.*
- **W11 happenings (6).** Each is seen from 250 m, with a chip,
  riders, tiers and an end that stays. All five are met in one review
  by the zone clock. *F.*
- **W12 pillars (8).** The horse is in the first second and is the
  best thing in the game. The herd is a river. The eagle is the
  compass. A visitor knows the valley. *E, G.*

**M good and fun MMO**

- **M1 feels alive (5).** In any minute of play something goes on that
  is not about you: riders, chat, hours, reactions, traces. *F.*
- **M2 levels and con colours (6).** Con colours on plates, grey
  givers, half of each level from kills in its band. *D.*
- **M3 a hub (8).** Every person keeps hours and a trade, every verb
  works first time, and the aul grows with your name. *F.*
- **M4 systems (6).** Accept, track, turn in, talk, reply, buy and
  sell in two taps each. No prompt fights another. *F, J.*
- **M5 loot and economy (6).** Something worth saving for at every
  level, a late sink, and every purchase seen on the body. *F, E.*
- **M6 core loop (6).** Every 15 minutes ends on a gain you chose.
  *B, D.*
- **M7 combat is fun (5).** Fair by measurement. Basic attacks are
  under 60% of all attacks. *D.*
- **M8 movement and mounts (7).** Vault, climb, swim, sled. A horse
  that never gets in the way. *E, G.*
- **M9 camera controls (6).** The camera rule with a held aim point.
  Right-click toggles. Lock-on. Nothing is ever buried. *C.*
- **M10 audio (8, coverage).** Music by place as well as by state,
  sound on every verb, proven on file and picked by Jake's ear. *K.*
- **M11 world systems and return (7).** Day, night and weather that
  leave traces. Six reasons to return, three of them on a clock. *F.*
- **M12 verdict (7).** Both reviewers say ten more zones, not one.
  *All.*

**A animation and detail**

- **A1 hero model (5).** The rider holds a chest-up shot, and every
  piece of gear shows. *H.*
- **A2 hero motion (6).** Feet planted on slopes, weighted starts and
  stops, a turn in place, a vault, a climb, a swim. No slip in a frame
  strip. *H.*
- **A3 combat animation (6).** Weight seen in a strip: tiers of
  hit-stop, reactions by direction, a death for each family, a parry
  that rings. *D, H.*
- **A4 enemy models (6).** Each type told in black silhouette. Wolves
  hold a close look. The Captain and the Khan are designed. *H.*
- **A5 enemy animation (7).** Tells that rise above the grass and
  read in the dark, packs that act as packs, sleepers that breathe.
  *D, H.*
- **A6 NPC models (6).** Thirteen people named from a still without
  the plate. Faces hold the talk shot. *H.*
- **A7 NPC animation (5).** Five tasks a day, errands, four gestures,
  reactions to raids and to you. *F, H.*
- **A8 mounts and creatures (6).** The horse is the best model and
  the best motion in the game. The herd reads as horses at 2 m. *E.*

**U HUD and UI**

- **U1 title (8).** The title shows where your save stands, has one
  button, and is composed in all three layouts. *J.*
- **U2 loading (0).** The night sky of the steppe, a toy to play,
  tips that turn, the real steps named. Worth watching twice. *J.*
- **U3 quiet HUD (4).** After five idle seconds: two readouts on
  screen, and on touch two faint thumb buttons. Bars only on change.
  One toast. Nothing in the middle third. *J.*
- **U4 phone HUD (?).** Five buttons in a landscape fight and four
  in portrait, 44 pt, safe areas held; measured under Jake's thumbs.
  *J, A.*
- **U5 desktop HUD (6).** Target frame, buffs, party, chat dock,
  hotbar, tooltips, a layout editor, six groups at rest. *J.*
- **U6 minimap (6).** Givers, the board, events and a warmth ring,
  readable at a glance. *J.*
- **U7 map (5; capped at 8).** Fog, layers, pins, a route along
  roads, the zone clock. *J.*
- **U8 character and bag (5).** A live body beside the grid. Try on.
  Compare. *J.*
- **U9 quest HUD and log (7).** The tracker names the leg and follows
  the road. Several quests. The eagle overhead. *J, G.*
- **U10 chat and shop (4).** Chat is one badge with quick replies. A
  shop in two taps. *F, J.*
- **U11 hints once (4).** Each hint once, as a ghost thumb, in the
  hand's words. No key names on touch. *J.*

**P polish**

- **P1 no placeholder (6).** No box, stripe or slab is left: barrow,
  giants, cliffs, loading. *H, I.*
- **P2 no slop (6).** One style. Every corner sits. Words match
  pictures. *I, L.*
- **P3 every seen metre (6).** Holds in a full orbit at 40 stops, off
  the road as well as on it. *L, I.*
- **P4 physics (5).** The camera never clips, nothing snags, and
  things you hit move. *C, G.*
- **P5 stability (7).** No error, trap or dead end in 200 swarm runs.
  Escape, pointer lock and sleep behave. *L.*
- **P6 frame rate (?).** Steady on the iPhone in a storm fight;
  measured in Jake's sessions. *L.*
- **P7 done is real (8).** Two unforged thumb runs to the ending, a
  fair last hour, a death and restart, an ending card. *L.*

## 8. Stages

Eight stages. Each ends on a better game that could ship, so Jake can
stop after any of them. A stage's floor is the lowest score the twin
may give any row in its scope, and each stage names its scope. Three
rows stand apart everywhere: U7's floor is 8, its cap, and U4 and P6
are scored only in Jake's sessions.

### S0. Ground truth

Ideas 2, 3, 6, 7, 8, 9, 13, 14, 15, 26, 138. Then the fix-first list:
BORROW-R1's twelve and five more. None is fixed at head. S0 makes the
smallest change that removes each fault; where a later idea covers
the same ground, that idea then builds it to the bar. Causes, from
the code:

1. One attacker before level 4; three wolves at most at levels 1 and
   2. Tokens are counted per spawn group
   (`src/game/ai/common.ts:302`), and the story's wolves and the
   roaming yearlings stand 12.8 m apart
   (`src/game/data/spawns.ts:14,83`). The quest group refills every
   25 s under the player. The raid can roll at level 1.
2. Tells seen through grass and dark. The ground strip lies 0.09 m
   up and is drawn through the blades by a depth offset
   (`src/gfx/fx.ts:71-77`). Wolves wind up for 0.4 to 0.6 s in a low
   pose (`src/game/ai/beasts.ts:251,272-276`,
   `src/play/actorviews.ts:288`). The review found both exist and
   that grass hides them. A played capture in grass and at night
   says how much of each reads.
3. No level-9 riders by Kozhakhmet's yurt. Ghost path 2
   (`src/world/layout.ts:314`) crosses the level-3 horse step.
4. A waymarked switchback. The tracker gives a straight-line
   distance and a minimap diamond (`src/play/game.ts:722-743`),
   which point into the escarpment; there is no signpost.
5. No snags. Fence rails are flat boxes at the mean height of two
   posts (`src/world/props.ts:367-387`). Mounted, rider and horse
   are one enlarged capsule (`src/core/physics.ts:74-86`). The code
   survey also found one box for a cart and no collider on balbals;
   confirm both before fixing (`src/play/solids.ts:21-40` registers
   every collider).
6. The camera never inside rock, wolves or the hero. The talk camera
   makes no collision cast and passes through the hero's head
   (`game.ts:1157-1186`).
7. The Rim of the Sky frames the valley. There is no vista shot at
   all: `onVista` shows a banner (`game.ts:265`).
8. Right-click toggles aim (`src/core/input.ts:109,172`).
9. Escape closes one panel a press. It is handled twice
   (`input.ts:64`, `src/ui/menus.ts:343`), then `game.ts:1004` opens
   Pause.
10. A bought coat shows. `syncPlayer` passes weapons only
    (`game.ts:625-628`); `HumanGear` has no coat slot
    (`src/actors/humanoid.ts:814`).
11. Lambs pick up from 2.5 m (1.8 m today,
    `src/play/director.ts:169`).
12. A plain loading screen. `World.create` already reports progress
    and nothing listens (`src/world/world.ts:64-68`). Idea 150 makes
    it play.
13. The lens (idea 26). The wide-screen frame is stretched
    (`src/core/camera.ts:199`; the saga's open row FM11, which also
    stretches every landscape and desktop still in `docs/media/`).
    The rig and lens values are at `camera.ts:136-140,177`. Re-shoot
    the media after.
14. Touch words on touch. A key press outside a text field clears
    the touch flag (`input.ts:87`), so one stray key event turns a
    phone's hints into key names.
15. A rider standing in deep water is not "stuck". The unstuck watch
    rescues him after 3 s (the saga's open row US4).
16. One wind (idea 138). Write the weather's wind into the shader's
    each frame.
17. A phone tier switch. The bible's `?tier=phone` does not exist in
    this room. Quality is `?q=` with four levels, and a sharp phone
    is handed `high` (`src/core/engine.ts:16-33,51-61`). S0 adds
    `?tier=phone` as the name for what a phone gets, starting at
    `medium`. S1's device measurement sets its real values.

Done: the twin, given the plain rubric alone, scores the V1 pin
(`62b9bfe`) at 6.16 ± 0.3 with U2 at 0. A new `pnpm gate` runs green
in under ten minutes; its first green run, on the build with the
fix-first list done, stores the shots and counts that later runs are
held to. The repeat check (idea 15) only reports until S4. Each
fix-first item is shown fixed by a played capture or a swarm number.
In a storm the grass lies over and the rain falls the same way.
`docs/FEEL.md` holds V1's measured numbers beside the bands, and
`docs/v2/RUBRIC-9.md` is filed. Baseline shots are filed at both
tiers, `?q=high` and `?tier=phone`. S0 repairs and measures; it sets
no floor.

### S1. The Corner

The aul's heart, 80 m across: the fire, the corral, one yurt you can
enter, the road in, Sarybai, the rider, the horse, one wolf, and the
grass, wind and air around them.

Ideas 1, 4, 10, 11, 16; camera 27 to 29, 31; the fight 35, 38, 42,
46, 47; the horse 59 to 64, 71, 72; living things 124 to 130; the
look 135 to 137, 139 to 142, 146; HUD 150 to 152, 154, 155; sound
168, 172.

The Corner also builds the first finished wolf and the first yurt
you can step into. S5 spreads both across the valley.

Scope: G1 to G4, G6, M7 to M9, A1 to A8, U2, U3, U11 and P1 to P4.
Each row is judged on the Corner's share of it: one person for A6
and A7, one wolf for A4 and A5, an orbit at five stops for P3.

Done: the twin, shown only the Corner, gives 9 or more on every row
in scope, each with a played capture. The line-up passes on five
frames at both tiers, two of them grass and horse beside the
reference. The grass and air budgets are measured on Jake's iPhone.
Jake's first phone session is held and his kill list cleared.

**Gate A.** If three critic rounds cannot bring a Corner row to a
blind 9, stop. Take the evidence to Jake: change the approach for that
row, or change its target. Nothing is spread across the valley at
a 7.

### S2. The first fifteen minutes

Ideas 5, 17 to 25, 30, 32, 36, 37, 39 to 41, 56, 68, 74, 75, 77, 114,
115, 153, 156.

Scope: the route rows, which are W1, W8, W9, W10, W12, M6, M7, M8,
U3 and U11.

Done: 20 touch runs, half of them in portrait by one thumb, reach
each beat of the minute script (idea 23) within 30 s of its time. A
beat counts when it is offered; the three set pieces count only when
they play. The recorder shows notices 20 to 40 s apart at the median
and never over 60 s. The swarm has no wedge and no camera fault. A
rescue (idea 21) counts as a down, not a death: no deaths, and downs
in under one run in ten before level 4. After level 2, four fights
in five include a guard, a dodge or a skill. A perfect-play bot ends
the opening's three-wolf fight at full health. A fresh save at 15:00
has level 3, a find made from a hint, and one of three stallions,
roped and named. Floor 8.

### S3. A fight worth having, a horse worth riding

Ideas 12, 33, 34, 43 to 45, 48 to 55, 57, 58, 65 to 67, 69, 70, 101,
122, 179.

Scope: M2, M7, M8, M9, W4, W5, W12, A3, A5, A8 and U9.

Done:

- Bot logs show basic attacks under 60% of attacks and 12 skill uses
  a minute in every band from level 5. The trace of Jake's second
  session shows the same mix from a hand.
- A perfect-play bot ends a five-wolf fixture at full health.
- Every tell passes the grass check and the night check (idea 9).
- Gait strips and footfall counts pass their bands (idea 9).
- From within 40 m the whistle brings the horse in 4 s or less in
  95% of 200 tries, from random points on the riding paths, with the
  caller standing, walking or running. From farther he still comes
  through the world. A ten-minute bot ride has no stuck event.
- The eagle and the called gust lead to five goals in the open.
  Guidance under trees waits for S4's breadcrumbs (idea 99).
- The best ten seconds (idea 70) passes its checks.
- The careless bot beats each boss within three tries on five potions
  or fewer, in V1's arenas. S5 runs it again in the rebuilt barrow.
- Jake's second session: asked what felt clunky, he names nothing.

Floor 8.

### S4. A zone that lives

Ideas 76, 78 to 83, 85 to 92, 98 to 100, 106, 109, 116 to 118, 123,
134.

Scope: W2, W3, W6, W7, W9, W11, M1, M3, M4, M11 and A7.

Done: five riders met and one chat reply sent in any 15 minutes. On
the log, no 30 s on foot and no 15 s at a gallop without a new
sight. From 95% of points on the riding paths a tall landmark is in
sight within 300 m. The repeat check now fails the build, and passes:
no kind has more than five instances and no two share their steps.
Each named person is seen at five tasks in a game day. All five
happenings are met by hand inside 40 minutes by the zone clock, or
one at a time from the band checkpoints (idea 12); each leaves its
mark. From those checkpoints the twin plays, by hand, one hunt of
each kind, a champions' duel and the room for three. Floor 8.

### S5. The whole valley at the Corner's bar

Ideas 102 to 105, 107, 108, 110 to 113, 119 to 121, 131 to 133, 143
to 145, 147 to 149, 174. One region at a time, and a region is not
begun until the one before passes: the river and the road in, the
wolf meadows, the Coiling Dragon and the Rim, the sky meadow, the
crags and the snow lotus fall, Tengri's Table, the burial field, the
barrow.

Scope: all G and A rows, P1 to P4, and W2, W8 and W10.

Done, for each region: the orbit at five stops, the line-up on two
frames, the swarm on its routes, strips for its creatures, its pacing
trace, and its one colour read from 300 m. Floor 9.

### S6. Screens, sound and return

Ideas 73, 84, 93 to 97, 157 to 167, 169 to 171, 173, 175, 176.

Scope: all U rows, with W5, W7, M4, M5, M10 and M11.

Done: every screen passes as key art in three layouts. The screen
counts hold in each: ideas 151 and 152 in landscape, 153 in
portrait, 162 on desktop. The sound files pass their bands and
Jake's ear in his third session. Music plays in at
most 35% of travel time. Three reasons to return fire when the date
changes. Floor 9.

### S7. Proof

Ideas 177, 178.

Scope: all rows.

Done: two unforged thumb runs to the ending, and the band checkpoints
saved again from them. One hand capture of a death after level 4,
its card, and a restart that carries on. Jake's fourth session: the
final build on a warm phone, in portrait, through a storm fight, for
U4 and P6. Two fresh twins score the whole zone with no row under 9
(U7 at 8), at least half the rows at 10 and a mean of 9.5. The docs
are true. Then the real review. If two rounds of fixing do not move
a row, it goes to Jake, not to a third round.

### Staffing and budget

Jake starts every Fable session. Fable in the main session does
everything judged by eye. Up to three Opus subagents do logic, bots
and tests. Evaluators are fresh agents every round. Never more than
that: both sibling remaster nights ended on the usage limit.

Nalati's V1 cost about $301. Cratefall and Brasscap have each spent
about $1,100 to $1,200 and sit near 7. Expect V2 to cost several of
those; the stages are the points to stop and look.

## 9. Decisions for Jake

Each has a default, so no stage waits on an answer.

Before S1:

1. **Living things.** The bake-off (idea 124) picks between sculpting
   in code and scripted Blender for people, horse, creatures and
   giants. May a generated mesh (Tripo and the like, about $0.60
   each) enter as a third? Builders on X get their best organic
   shapes that way; it is not procedural. Default: no.
2. **Model files.** If Blender wins, GLB files written by checked-in
   scripts live in `public/models/`, for living things only. The
   world stays code. Default: yes.
3. **Renderer.** Stay on WebGL. All 23 hand-written shader
   materials would need rewriting for the other renderer, it is not
   faster on Apple hardware, and Safari has broken it several times
   this year. Default: stay.
4. **Phone frame rate.** The bible says 60; your note J343 says 30 or
   more. Default: aim at 60, hold a steady 30 in the heaviest fight.
5. **The horse's rules.** As in the reference: the gallop costs no
   stamina, and he cannot be hurt in play. V1 drains stamina at a
   gallop. Default: yes; stamina pays only for the burst.

Before S2:

6. **Story order.** The stallion moves to chapter 2, so the horse is
   inside the first 15 minutes. The bow, which the wolf hunt awards
   today, comes from Sarybai after the raid instead (idea 24). The
   chapters keep their content. Default: yes.
7. **Cuts.** V2 may cut or merge content that cannot reach the bar,
   and thins what repeats: 35 enemy types toward 24, 13 bounties into
   7 kinds, and 15 hoards, 10 ribbons and 8 petroglyphs toward 5 of
   each, every one found a different way. Default: yes, logged.
8. **Calibration.** After S1, will you put the Corner alone in front
   of the real reviewers, and adopt section 7 as the rubric's written
   9? Without it the first real signal comes at the very end.
   Default: the twin only.
9. **Your time.** Four ten-minute phone sessions and one listening
   page. Default: assumed.

Before S3:

10. **The guide.** The eagle leads and the grass leans; a gust can be
    called as the backup. The called gust is the reference's own best
    known idea, so the eagle stays first. Default: as written.
11. **Fights from the saddle.** The reference keeps mounted combat
    thin. Nalati makes it the main way to fight after level 4, which
    is the largest piece of new design in the plan. Default: yes.
12. **More research.** A second pass with the search limit raised
    would fill the gaps the reports list (parry and taming timings,
    phone costs, player opinion). Default: no; tune by play instead.

## 10. Rules for every session

- A contract before a slice. The builder never grades. A fresh
  evaluator gets the build, the rubric and `docs/v2/RUBRIC-9.md`,
  never the rest of this plan, the log or git history.
- Proof is a played capture by real input at 402x874 with
  `?tier=phone`, then landscape and desktop. A bot run proves reach,
  not feel.
- In look work the bible's ten laws hold: shape in the mesh, light
  first and colour last, read an area's section whole before building
  in it. Targets steer form, never a light number.
- Methods, not signs. Nothing is taken from a reference game that a
  player could name as that game's.
- A number from a report is a starting value. It is tuned in play and
  the tuned value goes in `docs/FEEL.md`.
- A fault named twice gets its cause found, with a debug view, before
  a third fix.
- No stand-ins and no dev chrome. A thing that is not at the bar is
  cut, not shipped at half.
- A fix that opens a new close-up finishes that asset too.
- Docs stay true. Reviewers read `NEXT.md` and quote it. A known gap
  is fixed or cut before a review, not listed.
- Commit subjects say what the game now does. Small commits, on main.
- One browser session, closed after each look; ports 26183 and 26184;
  muted; no iOS Simulator.
- Saves follow `docs/SAVES.md`: keys stay `nalati.`-prefixed and
  nothing calls `localStorage.clear()`.
- Keep V1's mood. Side by side with V1's stills, V2 must be the more
  atmospheric picture, not the cleaner one.

Keep, unchanged: the eleven chapters, the horse as the pillar, the
day cycle that changes the spawns, the hub, the dense grass in wind,
the herds, the dusk, the cloud shadows, and a fresh save that reaches
the end. BORROW-R1's five borrows are all here, built to a 9 instead
of a 7: ideas 20, 75 and 77, 151 and 152, 59 with 121 and 132, and 29
with 127 and 128.

## 11. Risks, and what is cut first

- **No merged score has ever been a 9.** Reviewers may not give one,
  whatever is built. Gate A tests this at the cost of one stage;
  decision 8 makes the test real.
- **The twin is proven at 6, not at 9.** Nothing exists to calibrate
  it against at the top. The line-up and decision 8 are the checks.
- **The reference itself scored 83.** Its mood alone does not carry a
  56-row rubric. Rows on depth, life and return need the ideas in
  groups F and G as much as the grass.
- **Living things made in code read as mannequins** in every room and
  in most work on X. The bake-off is boxed at three hours a route,
  and decision 1 is the way out.
- **Walk and run cycles are Fable's weak spot.** The rulebook, the
  numeric checks and the strips (ideas 10, 126) are the answer. V1's
  human animator stays until a better one passes.
- **The phone is unmeasured.** Nothing in this room has run on one,
  and no browser rebuild of the reference's grass publishes a phone
  number. Jake's first session comes at the end of S1.
- **The research has holes.** Many numbers here are proposals. They
  are marked as starting values and tuned in play.
- **One session's process lapses after about two hours.** The gate
  script and the contracts are mechanical so that nothing depends on
  being remembered.
- **179 ideas is more than will fit.** The stages carry the ones that
  must land. Cut first, in this order: the steppe's rules (120), the
  banner tally (84), the rule that needs three (82), hold the corral
  (83), aitys (96), the qos and yurt (93), the layout editors (163),
  the eagle's flight (112). Four of these are named in section 7
  (82 in W6, 96 and 112 in W7, 163 in U5), so cutting one rewrites
  that row's line and goes to Jake first.
- **Never cut:** the Corner, the first fifteen minutes, hits that
  take turns and tells and lock-on, the camera, the horse, one wind
  and the air and the grass, the riders and chat, the events'
  signals, the quiet screen, the loading screen, the unforged run.

# Part 2: the ideas

179, in twelve groups. Each ends with the rows it lifts. "Signature"
marks an idea no sibling has. "Bet" marks high risk for high reward.
A number that comes from a report is a starting value.

## A. Method and measurement

1. **The Corner.** One 80 m piece of the zone (the fire, the corral,
   a yurt you can enter, the road in, Sarybai, the horse, one wolf)
   is taken to the final bar in every row it can show (S1 names
   them), then frozen as the in-repo reference. *All rows.
   Signature.*
2. **The review twin.** `tools/review/`: a fresh agent that never
   sees the plan, the log or git history plays a `git archive` copy
   by real touch at 402x874, then 874x402 and 1440x900, and scores
   the 56 rows by the rubric, with `docs/v2/RUBRIC-9.md` (section 7
   without its R1 scores) as its written 9. It is trusted only once
   it scores the V1 pin within 0.3 of 6.16 from the plain rubric
   alone. *Method. Signature.*
3. **Contracts and a floor.** Each slice has a JSON contract: its
   rows, its checks, the captures that prove them. Only the evaluator
   sets `pass`. A slice passes when no row is under its floor. No
   stage before S7 passes on an average; the one mean used earlier
   is the twin's calibration on the V1 pin. *Method.*
4. **The line-up.** A blind critic gets our frame among stills from
   the reference games and photographs of the real valley, and names
   the weakest picture and why. A frame passes when ours is not
   picked two rounds running. Grass, wind and riding frames stand
   beside Ghost of Tsushima's. The stills stay outside the repo, in
   a folder Jake names (default `~/nalati-lineup/`). A checked-in
   list, `docs/v2/lineup.json`, names each still, its game and its
   subject. *G1 to G5, A1, A4, A6, A8. Signature.*
5. **Evidence-first routing.** `docs/V2-ROUTE.md` gives every row the
   moment on the reviewer's route where its proof is met by hand.
   Rows the first 15 minutes cannot carry get a band checkpoint
   (idea 12). *W and M caps. Signature.*
6. **A pacing recorder.** Behind a dev flag the game logs four
   things against the game clock. A notice is something the game
   brings to you: an incident, a chat line, an event's signal. A
   sight is a landmark or made thing coming into view. An
   interaction is a verb used. A set piece is authored. Every bot
   and human run prints the W9 table. *W9.*
7. **The thumb swarm.** 200 seeded runs of the first 15 minutes by a
   careless thumb (350 ms reactions, no early dodge, 10 m of wander)
   draw a death map, a snag map and a camera-fault map. A second scan
   walks a 1 m grid of the whole zone with the rider's body and the
   horse's and lists every spot that traps. *W1, W10, M7, P4, P5.*
8. **The camera court.** Every frame of every bot run, in every
   mode, is tested for a lens inside a collider. Third-person frames
   outside authored shots are also tested for a hero more than 30%
   hidden by the world for half a second, a locked foe out of frame,
   and, while the camera is left alone on flat ground, sky under 35%
   or over 60% of the frame. The gate is zero. *G4, M9, P4.
   Signature.*
9. **A feel bible with bands.** `docs/FEEL.md` gives every verb its
   numbers: input to response under 100 ms, hit-stop by weight, turn
   rate and footfall beat by gait, tell lengths by band. S0 fills it
   with V1's measured values. Tests read them from per-tick traces.
   A timed press is judged by the browser event's own time stamp,
   not the frame that noticed it. It also defines two checks. The
   grass check: a tell's top stands 0.2 m above the blades around
   it. The night check: from a phone-size still at 02:00 a fresh
   agent names the foe about to strike, nine times in ten. *M7, M8,
   A2, A3.*
10. **Strips for all motion.** Every animation claim ships a 12-frame
    strip (60 to 1600 ms) and every creature a gait strip. Nothing
    that moves is judged from one still. *A2, A3, A5, A7, A8.*
11. **Jake's ten minutes.** Four phone sessions: after S1, S3 and
    S6, and on the final build in S7. The build sends frame times,
    deaths, input traces and slider values to the dev server by
    itself. A `?tune` panel has sliders (look speed, lens, camera
    distance, horse turn) whose values paste back. Then a kill list
    of ten lines at most. *U4, P6, M10.*
12. **Band checkpoints from real runs.** A band is a level range, and
    there are four: 1 to 3, 4 to 8, 9 to 12 and 13 to 15. The touch
    bot's run saves at each, and S7 saves them again from the
    unforged run. `?band=3` loads that save, and `&event=` with a
    happening's name starts that one inside two minutes. Once S4 has
    made them, the board in each save holds one hunt of each kind. A
    reviewer plays a fight in every band, each elite, each boss and
    each happening by hand in minutes. The README says how. *W4 to
    W7, W11, P7. Signature.*
13. **The gate script.** One command, `pnpm gate`, which S0 adds:
    types, tests, a three-minute touch smoke run, 12 fixed shots
    against those stored by the last green run, draw and triangle
    counts on both tiers, no page error in three browsers. The
    first green run is S0's own and stores the first shots and
    counts. The counts may not rise above the last green run's,
    until S1's device measurement sets the targets (idea 177). No
    commit lands red. *P5.*
14. **The cut list, and one question.** What cannot reach the bar
    after one focused sprint is cut or merged, and logged. Every
    feature answers one question first: does it make you feel like a
    rider on the open steppe? *P1, P2, W2.*
15. **Change the loop's shape.** The reference's sequel fixed what
    players touch and kept the same list of things to do; critics
    repeated the old complaint. A kind is what the game's data calls
    a thing: a pick-up's `kind` (hoard, petroglyph, ribbon), a
    hunt's shape, a happening's type. Each of the six games is its
    own kind. A script reads the data and lists every kind with more
    than five instances, or with two instances whose steps are the
    same. In S0 it reports V1's repeats. From S4 it fails the build.
    *W2, W3, M12. Signature.*
16. **The phone is measured early.** The grass, air and shadow
    budgets are measured on Jake's iPhone at the end of S1, in a
    storm, for ten minutes, before anything is spread. *P6, U4.*

## B. The first fifteen minutes

17. **Arrive in the saddle.** Ride Out puts you on Marat's borrowed
    mare, crossing the bridge at a canter while the herd passes the
    road ahead. The pillar is in the first second. Marat takes her
    back at camp. *W1, W12, M8. Signature.*
18. **The title in the grass.** At 0:40 the mare tops the first rise.
    The herd crosses below, the music falls away to hooves and wind,
    and the name appears once, stitched in felt, over the valley. The
    screen's few elements arrive after it, one at a time. It is the
    first set piece and the first ten-second clip. *W1, W9, U1.*
19. **A clock that serves the story.** Each main beat pins its hour
    and its weather: arrival at golden morning, the Rim at dusk, the
    stones at blue hour. Between beats the day runs free. No story
    vista lands at night again. *G3, G4, W9. Signature.*
20. **The lone wolf.** One wolf at the corral teaches lock, cut,
    guard and dodge, a prompt for each, in touch words. It cannot
    kill: at 30% health Marat's dog drives it off. *W1, M7, U11.*
21. **Nobody dies before level 4.** A rider who goes down is pulled
    clear by a camp dog or a passing rider and wakes at the nearest
    fire. *W1, M7, M1.*
22. **Walk and talk.** Sarybai speaks while he walks you to the fire:
    two lines a beat, then a choice. No speech runs over 12 s before
    play, and every line can be skipped. *W1, W3, W9.*
23. **A verb every three minutes.** Ride at 0:00, the title at 0:40,
    talk at 1:00, sabre and guard at 2:30, a chat reply at 4:00, the
    raid at 5:00, the shop and a coat at 7:00, the bow at 8:00, a
    hinted find at 9:00, a gallop at 10:00, the stallion at 12:00.
    The recorder holds the script to it. A beat is marked when it is
    offered; the set pieces at 0:40, 5:00 and 12:00 lie on the story
    path and are marked when they play. Prompts teach six verbs in
    that time: ride, lock, cut, guard, dodge and mount. Everything
    else is offered and never forced. The first minute has no menu,
    purse or pop-up. *W9, M6, W8, U11.*
24. **The stallion by minute 15.** The story is reordered so breaking
    the stallion and naming him is chapter 2. The wolf hunts that
    stood before it are ridden after it. Today the wolf hunt awards
    the bow, and the horse quest needs the bow lesson
    (`src/game/data/quests-main.ts:48,51,83`). So Sarybai hands over
    the bow after the raid, Erbol's lesson at the butts stays before
    the stallion, and the hunt gets a new reward. A fresh save at
    15:00 has a horse the player chose and named, level 3 and a new
    verb. *W12, M6, W7.*
25. **The raid as the first event.** Wolves at the Flock: a signal
    fire on the knoll, a horn, two riders arriving, three wolves and
    never more than one biting, lambs counted on screen, and an end
    you can see either way. *W11, W1, M1.*

## C. Camera

26. **Fix the lens first.** Two faults. On a wide screen the frame
    is drawn square and stretched to fit: `setViewOffset(1, 1, ...)`
    at `src/core/camera.ts:199` sets the aspect to 1, and only a
    resize sets it back. So desktop sees 50° across where it should
    see about 73°, and every figure is drawn 1.6 times too wide. In
    portrait the 66° lens is only 33° across: a tunnel. Fix the
    aspect. In portrait hold the view across (40° or more) and let
    the height follow; in landscape hold the height. Bring the rider
    from about 40% of the frame's height to about 25%, as the
    reference frames its hero, with the horizon near the middle.
    These are starting values; Jake's sliders settle them in his
    first session. *G4, M9, G1.*
27. **A camera director.** One rig, named framings: travel, locked
    fight, saddle, gallop, talk, vista, indoors, giant. Each has its
    distance, height, lens and where the rider sits (on a third,
    never dead centre). A change of framing blends in 0.6 s or cuts.
    Inside a framing the lens never changes faster than 10° a
    second. The player's input always wins, and no hint moves the
    camera for 1.5 s after it. *G4, M9.*
28. **Never inside anything.** A sphere cast with side whiskers.
    Pull in fast, ease out slow. Within a metre the rider dithers
    away instead of the lens entering his hat. Wolves, grass and
    branches fade; they never push the camera. *G4, P4.*
29. **The talk shot.** An authored two-shot built from the speakers'
    heads: chest up, 30° off their line, a long lens, the rider's
    shoulder in frame, a collision check. *G4, A6, P2.*
30. **Vistas are shots.** Each vista has a camera path, a six-second
    hold and the music falling away. The story's first visit pins
    the hour (idea 19): the Rim at dusk. On later visits the shot
    plays at whatever hour it is, so it is composed to hold by day
    and by night. Authored shots come at least 90 s apart and skip
    in a third of a second. *G4, W7, W12.*
31. **Lock-on.** Tap a foe to lock. The camera keeps rider and foe in
    frame, the locked foe is "the one", and the others hold. Flick to
    change. On by default in portrait, where one thumb fights; a
    choice elsewhere. *M7, M9, G4.*
32. **The aim swap holds its point.** Third to first person in 200 ms
    along a curve. The world point under the crosshair stays under
    it. The head hides at halfway. It is never buried in rock. *M9,
    P4.*
33. **Speed has a look.** From walk to gallop the camera eases back
    from 5.5 m to 7.5 m and the lens widens over a second: by 6° in
    one research proposal and 10° in another, so Jake's slider
    settles it. Grass streaks at the frame's edge, the wake opens
    behind, mane and tail stream. Boss framings pull back so a
    giant's head and the rider share a portrait frame. *M8, G6, W5.*
34. **The camera is the player's.** Sliders for lens, distance and
    shake. A choice of how loudly off-screen danger is shown. A
    centre dot. An assist that turns the camera toward the goal.
    Players of the reference's PC version widened its lens with a
    mod; here they need not. *M9, U5.*

## D. Combat

35. **Hits take turns.** Only the first attack of a sequence gets a
    full wind-up; what follows may be fast, because the player is
    already ready. One foe attacks at a time in the first band, two
    in the second and three after that. Hits from different foes
    land at least 900 ms apart in the first band, then 650, 450 and
    400 ms. However many wolves circle, only those with a turn bite.
    A foe you hit keeps its turn, so offence buys safety. *M7, W4.*
36. **The fairness promise.** A bot that plays perfectly ends any
    pack fight at full health, however many attack. A careless bot
    survives one wolf at level 1. Both run in the gate. *M7, W1.*
37. **Split the wolves.** The story's wolves get ground of their own,
    with no refill under the player's feet, and the raid waits for
    level 2. *W1, W4.*
38. **Tells that rise above the grass.** A pose, a rim flash in a
    reserved colour, a sound, and for area hits a shape on the grass
    tops that fills as a timer. Blue can be parried; red must be
    dodged. On touch a tell lasts 600 ms or more. Some part of every
    tell stands higher than the grass around it: a wolf rears and
    its hackles lift above the blades. When one foe winds up a red
    attack his neighbours step back, which reads at night. Wolves
    get tells. *M7, A5, G6.*
39. **The grass tells the truth.** Every creature bends the grass it
    moves through, so a charging wolf draws a line toward you and a
    circling pack draws rings. *M7, G6, A5. Signature.*
40. **Fights mark their ground.** Blades under a fight are trampled
    into a ring that clears the view while it lasts and fades over
    minutes. A sabre cut mows the grass and flower heads in its arc.
    *M7, G6, M1. Signature.*
41. **Edge arcs.** Any attack from off screen shows an arc on the
    screen's edge 0.6 s ahead, in its tell's colour (blue or red),
    barbed for a shot, with a sound from that side. *M7.*
42. **A parry that matters.** A guard inside the last 240 ms on a
    phone (180 on desktop) is a parry: steel rings, the foe spins
    past, and his allies' wind-ups break too. Mashing the guard does
    not count. On touch an assist slows time for one parry and costs
    a charge that refills in the fight. *M7, A3.*
43. **One button carries the fight.** On touch the attack button is
    tapped for a light cut, held for a heavy one, and swiped up,
    down, left or right for four skills. In portrait the down swipe
    is the dodge, and the fourth skill is a swipe out of a hold. On
    desktop the same four are a direction plus a mouse button, with
    no numbered bar to watch. The first skill comes at level 1.
    *M7, U3, U4. Signature.*
44. **Skills chain, and no press is dead.** A skill that follows
    another starts a third faster. A skill pressed on cooldown fires
    a weaker form at double cost. Basic cuts refill what skills
    spend. Targets, on bot logs: 12 skill uses a minute, and basic
    attacks under 60% of all attacks by level 5 (one in 90 presses
    is a skill today). If a verb is under-used it is made easier,
    never the basic attack weaker. *M7, M6.*
45. **One tool, one button.** The torch, the lasso and the eagle are
    each one press of the tool button, never a combination. The
    tool in hand follows what is near, and a hold swaps it. Drops
    favour what you are short of. *M7, U4.*
46. **Never swing at air.** With a foe within 3 m and 60° the swing
    slides to it and arrives on the hit frame. With none it goes
    where the camera looks. Kills are bent back toward the middle of
    the screen. *M7, A3.*
47. **Weight you can see in a strip.** Time slows, never freezes: 30
    to 70 ms for a light hit, 100 to 150 for a heavy one, 170 to 230
    for a lance or a finisher, on the two bodies only. Reactions by
    direction. A death for each family. Fur and dust as well as
    numbers. Shake and flash sit on sliders and start modest. *A3,
    A5.*
48. **Weapons answer enemies.** The sabre for wolves and raiders, the
    lance for boars and riders, the bow for leopards on the crags.
    The matched weapon breaks a guard twice as fast and does no more
    damage, so it is never required. A broken guard opens one clean
    finishing blow. *M7, W4.*
49. **Every move says what it shrugs off.** Each of the rider's moves
    is one of four kinds: untouchable, unstoppable, guarded in front,
    or open. No foe may stagger the rider more than twice in five
    seconds. *M7, P4.*
50. **The pack has a mind.** Packs of three before level 4 and four
    to six after, cleared in 20 s. Wolves circle, feint and flank
    inside the view. Drop the alpha and the rest break. A howl for
    help is heard and seen before the help comes. *W4, A5, M7.*
51. **Tall grass is cover that works.** Crouched in it you are hidden
    at 5 m. A shot from cover hits triple. Wolves that lose you sniff
    the last place. A raider camp can be thinned unseen. *M7, W6.*
52. **The eagle fights.** Mark a foe and loose her: the stoop
    staggers it and opens a weak point for one clean hit. *M7, W12.*
53. **Every weapon from the saddle, with a reason.** The lance
    couches at a canter and hits by closing speed, up to 2.5 times,
    with the longest slow-down in the game. The sabre cuts on the
    lean. The bow is steadiest in the gallop's moment of flight. The
    shot behind turns 270°. On touch the pad changes to a saddle set
    when you mount. This is where Nalati goes past the reference,
    whose riders dismount to fight. *M7, M8, W12. Signature.*
54. **Zhekpe-zhek.** Before a raider band or a pack, the steppe's
    own custom: champions meet first. Halt, rise in the stirrups,
    hold, read his feints, and release when he commits. Win and he
    falls in one blow and the rest lose heart for five seconds. One
    button, one thumb. *M7, W6, W12. Signature.*
55. **Duels are a different fight.** Named foes reverse the rule:
    many blows to win, a bar on screen, phases parted by a clash of
    blades, a made place and a pinned hour and weather for each.
    *W5, W6, M7.*
56. **Con colours and soft gates.** Plates colour by level gap,
    givers grey out by level, elites wear a frame, and an elite
    stands on the road where a band begins. *M2, W4.*
57. **Kills are worth it, and hard never means spongy.** Ordinary
    foes fall in three to five blows at every level. A harder setting
    changes damage, aggression and timing, never health. Kill XP
    rises until half a level comes from fighting in its band. A rare
    drops a named thing you can see on the rider. *M2, M5, M7.*
58. **One new verb a level.** Each is taught one against one by the
    foe it answers and is strong from its first use. The best three
    (the parry, zhekpe-zhek, the couched lance) arrive by level 8,
    not at the end. *M6, W1.*

## E. The horse

59. **The horse is the best asset in the game.** Rebuilt first: a
    sculpted, skinned body in place of stacked rings, a head that is
    right from every side, a painted blaze, mane and tail in strands
    on springs, ears, eyes, nostrils, breath. The bake-off (idea 124)
    picks the tool. *A8, W12, G2.*
60. **Four true gaits, in gears.** Walk in four beats (1.8 m/s),
    trot in diagonal pairs (4), canter in three with a lead (8),
    gallop in four with a moment of flight (12.5). A tap shifts up a
    gait and a tap shifts down; gait is not how far the stick is
    pushed. Changes land on a footfall. Hooves plant by IK. A
    weight-bearing foreleg never bends, which is the fault a critic
    of horse design found in the reference. *A8, M8.*
61. **The horse that never gets in your way.** The gallop costs
    nothing. He steps over what is low, steers round trunks and rock
    a second ahead, and refuses only at a cliff. He cannot be hurt:
    in a fight on foot he shies off and comes back. Your own blade
    never touches him. *M8, W10, W12.*
62. **Ridden, not driven.** He turns in 14 m at a gallop and 7 m at a
    canter, pivoting at the forehand. A stop runs through a real
    stride in 1.3 s and 9 m. Tuned for a 500 m map. *M8.*
63. **Reins that are rope.** The reins hang as a simulated line from
    bit to hands, the hands follow the mouth, and the rider's hips
    ride the footfalls. Mounting is a vault you see, from any side
    and from a run. *A8, A2.*
64. **He comes to you.** Left alone, he trails you out of frame and
    stays within 40 m. At the whistle he gallops in from behind the
    camera, falls in beside you at your running speed, and you mount
    without stopping. That takes four seconds or less, 19 times in
    20. From farther off he takes longer, but he always comes
    through the world, round the rocks, and is never placed. *W12,
    M8, P4.*
65. **He knows the road.** Hold to follow a road, so the thumbs are
    free for the bow. He takes a fence at a canter on his own. *M8,
    W10, U4.*
66. **A bond you can ride.** He learns five things: the burst, the
    slide turn, the leap, the sidestep and the rear. A new one is
    weak at first and grows with use and with races, not with
    distance alone. A fumble only loses the move; it never throws
    you and never refuses the rein. A burst out of a slide turn
    carries extra speed, which is what wins races. Feed and brush
    him at the fire. He nickers, shies at wolves, grazes when left
    and nudges you when you idle. *W12, A8, M8, M11.*
67. **Ride the wind.** Gallop within 30° of a strong wind, the
    weather's or a gust you called (idea 101), and he lifts to the
    burst speed (15.5 m/s) for as long as you stay in it. The gust
    you call to find your way is also the one that carries you
    there. The reference's sequel gives speed along lines of white
    flowers; Nalati gives it to the wind, the herd and a clean jump.
    *M8, W12, G6. Signature.*
68. **Pick him from the herd.** Three stallions stand out in the
    herd, each with his own coat and temper, and the one you rope is
    yours (V1 has one, `src/play/riding.ts:22-23`). Four beats,
    inside the stampede. Come in downwind on the mare; his ears go
    up if you rush. Throw the herder's pole and loop when the mark
    turns. Hold on through up to three rears. Feed him from the
    hand, and name him. A miss costs a throw, never the horse. *W12,
    W7, M6. Signature.*
69. **A herd that is a river.** 200 and more horses flock behind lead
    mares. Heads lift at 40 m and they break at 30. Ride in among
    them and they match your pace and lift it. They drink at dawn
    and bunch before a storm, with foals, dust and a thunder heard
    across the valley. One skinned build feeds a baked crowd tier.
    *W12, A8, M1.*
70. **The best ten seconds.** Laid out, never a cutscene: top a low
    rise at a canter, the lens widens, a gust comes up behind, the
    herd in the hollow lifts its heads and runs, and thirty horses
    are running beside you. Checked by a bot: 14.5 m/s by the sixth
    second, thirty horses within 25 m by the ninth, no dropped frame
    on the phone. It is the game's poster. *W12, G4, M8. Signature.*
71. **Dust, clods and a wake.** Your horse throws dust on dry
    ground, clods on wet, spray in the ford and cut grass in the
    meadow, and leaves a wake that closes behind him. He throws
    nothing today. *G6, A8.*
72. **A coat with nap.** The soft sheen the reference's makers
    published for felt and horse coats, on every horse and every
    yurt wall. *G2, A8.*
73. **Tack that shows.** Race medals and game ranks win saddles,
    bridles and blankets you see on him. Three more horses can be
    tamed, each with its own stride. *M5, A8, M11.*
74. **A horse on loan.** From minute 6 Zhanibek, the race steward,
    lends a mare, so V1's race and kokpar open in the first session.
    Idea 87 adds the other games. *W7, W6.*

## F. MMO life

75. **Riders of other auls.** Twelve to sixteen named riders with a
    level, a weapon and an aul's tag live in the zone on plans of
    their own: they hunt, race, rest at the fire and sell, and gain a
    level every few real days. Tap one to see their gear. They never
    touch your fight unless asked. *M1.*
76. **A hero with an audience.** Riders near a fight watch it. They
    shout at a parry, salute after a duel, and cry out when one of
    them is down. Rewards are shared, never raced for. This is what
    made the reference's co-op mode work among strangers, and it
    needs no network. *M1, M12. Signature.*
77. **A chat that listens.** One badge. Riders call rares, ask for a
    hand, joke, and answer what you do: a level, a race time, a
    death. You answer with six quick replies, a ping on the map or an
    emote. It is quiet for the first two minutes and never a wall of
    text. Sixty written lines to start. *M1, M4, U10.*
78. **Help both ways.** A rider may ride in when you are down. You
    find riders down and lift them. Each remembers, and greets you by
    name after. *M1, M12.*
79. **Guide the newcomer.** A level-1 rider asks the way to the Rim.
    Take them, and they become a friend who turns up at your later
    fights. The veteran's best memory, in a solo game. *M1, W3.
    Signature.*
80. **Call a rider out.** Any rider can be challenged to a race to a
    landmark or a duel to first blood. They accept by temper, and
    wins go on the boards. *M1, W6, W7.*
81. **A party without a network.** Ask two riders along: a shield, a
    healer, a bow, each with a frame and a way to lift you. Every
    group activity but one (idea 82) plays alone or with riders for
    the same reward, and neither way is required. *M1, W6, U5. Bet.*
82. **A rule that needs three.** The barrow's harder tier has a room
    that three bodies must hold at once: three fire bowls on three
    plates while the door turns. It is the one place that asks for
    company, and two riders always answer the call. *W6, W5. Bet.*
83. **Hold the corral.** A night of waves at the flock with two
    riders: wolves, then boars, then raiders, with a breath between.
    How far you get goes on the board. *W6, M11. Bet.*
84. **Ride under a banner.** Take one of three auls' tags. The riders
    split between them, and a weekly tally of hunts, races and games
    flies the winner's banner over the Running Ground. *M1, M11.
    Bet.*
85. **Events you see, not read.** Each happening is lit in the world:
    a signal fire and smoke seen from 250 m, a horn, pennants. It has
    a countdown chip that survives a pinned quest, riders who join,
    three reward tiers by share, and an end that stays (fewer lambs
    and a quiet camp, or a feast that night). *W11, M1.*
86. **A zone clock.** The map shows what is next and where
    ("Stampede, Sky Meadow, 2:10"). A horn sounds two minutes ahead.
    After the story the Storm Walker walks on the clock as a world
    boss the riders gather for, and leaves if nobody answers. *W11,
    M11, W6.*
87. **Six games of the steppe.** Each is one of a kind, with a named
    host and a board. Baiga, the long race. Kokpar, four a side, in a
    league that runs through the week. Audaryspak, wrestling from the
    saddle. Tenge alu, lifting coins from the ground at a gallop.
    Zhamby atu, shooting a hanging mark from the saddle. Kyz kuu, the
    chase. *W7, W6, M11, W12. Signature.*
88. **Boards with names on them.** Race times, game ranks, the
    heaviest wolf. Your name climbs past riders you know. *M1, M11.*
89. **Traces.** Hoofprints where riders passed, a cairn where you
    fell, your own ghost on a race lap, and carved stones from a
    fixed phrase book ("wolves ahead", "look up"). All kind, none
    hostile. *M1, M11.*
90. **The aul keeps hours.** Every named person has five tasks a day
    at fixed hours (milking at dawn, felt beating, the forge, the
    fire at dusk, sleep), runs errands to the others, and is within
    25 m of their pin while they hold a quest. *M1, A7, M3.*
91. **The aul reacts, and forgives.** Wolves in camp: children run
    for the yurts, men take poles, dogs go out. Gallop through the
    flock and it scatters; someone sees, the elder hears, and Marat
    will not trade until you pay a sheep, do a task or a rider
    speaks for you. No door stays shut for good. Come home hurt,
    with the eagle, or after the Khan, and each is noticed in a
    line. *A7, M1, M3.*
92. **Standing.** Deeds raise your name in the aul. Greetings change,
    prices drop, children follow, and the camp grows a yurt and a
    larger flock as the story goes. *M3, M5, M11.*
93. **A qos, then a yurt.** From level 3 you can pitch a herder's
    light camp anywhere: a fire, a rest, the horse fed and brushed, a
    game of asyk, and sometimes a rider who stops by. Late in the
    story the aul raises a yurt for you, a one-minute job for four
    people, and tenge furnishes it. *M5, M11, W12.*
94. **Today's steppe.** By the real date: three board hunts, one
    rare, one race condition, one rule for the week, the vendors'
    stock. Sarybai's letter waits when you return. It pays for five
    days in seven. No streaks, no meter that ends a session, no loss
    for staying away. *M11.*
95. **Asyk everywhere.** The knucklebone game is the loading toy, a
    game at the fire against people and riders, and a thing to
    collect and stake. A child in the aul already boasts of it
    (`src/game/data/npcs.ts:96`). One idea running through the whole
    zone. *W7, U2, M11, W12. Signature.*
96. **Aitys.** Saule, the akyn at the fire, duels you in verse, as
    akyns do: pick the line that answers hers, in time to the
    dombra. Words as a fight. *W7, A7. Signature.*
97. **Tales by the fire.** Any finished boss or set piece can be told
    again at the camp fire and replayed, with a best time. A reason
    to return, and the late game seen in a minute. *M11, W5.
    Signature.*

## G. World, exploration and events

98. **Every 30 seconds, something calls.** The reference's makers
    held to this rule in travel. A gallop crosses this zone in 40 s,
    so for a rider the rule is halved: something new in view every
    15 s. An incident director keeps life coming to the rider: an
    eagle stooping on a hare, a foal bolting, a marmot's whistle and
    dive, cranes lifting, a dust devil, riders racing by, a wolf on
    the skyline. *W9, M1.*
99. **Three kinds of landmark.** Five to seven tall ones seen from
    300 m and standing 150 m apart: the ribbon pole, the aul's
    smoke, the Wishing Elm, Tengri's Table, the mound. Ten to
    fifteen short ones seen from 60 to 100 m. And breadcrumbs on the
    ground every 15 to 30 m, which still work under trees. A
    viewshed script checks that from 95% of the riding paths a tall
    one is in sight within 300 m. *G4, W8, W10.*
100. **Narrow, then wide.** Three passes that open onto fields: the
     bridge onto the river meadow, the Coiling Dragon onto the sky
     meadow, the gorge onto the burial field. At each, the view
     closes to under a fifth of the valley and then opens to the
     widest view in the zone within 100 m. The first research found
     that the whole zone can be seen from the camp today; in V2 no
     point shows more than 40% of it. The best paths curve. The
     reference's sequel feels larger than the first game by this
     means on a map no bigger. *G4, W2, W9.*
101. **The eagle is the compass.** Look up: she circles over the
     goal. Whistle and she flies the line, then waits for you. A
     gust can be called anywhere: a wave that runs through the grass
     toward the goal for a few seconds, along a path a horse can
     take, over the top of the standing wind. Then the weather has
     the grass back. In a storm the wave shows in the rain; under
     trees the breadcrumbs lead; at night she calls every few
     seconds and cairns are lit. All of it stops near a speaker and
     indoors. The diamond is the fallback, one tap for three
     seconds. No "?" is ever drawn. *U3, U9, W12, G1. Signature.*
102. **North slopes wear spruce.** As in the real Tian Shan, forest
     stands on the shaded north faces and grass on the sunny south,
     so the land is the real place and tells you which way you face.
     *G5, W12. Signature.*
103. **Fields of one colour.** Each place has one plant and one
     accent, laid in swaths as a brush would: silver feather grass
     on the sky meadow, poppies on the wolf meadows, buttercups by
     the river, cranesbill under the spruce, edelweiss on the high
     ground. From far off the ground keeps the field's colour, so a
     red field stays red at 300 m. *G1, G5, G2.*
104. **Twelve views a visitor would know.** Each a golden frame built
     from study of the real places: the sky grassland's rim, the
     coiling road, the snow lotus fall, the river poplars, yurts
     under smoke. Each has an hour it is best at, marked on the map
     for free riding; the rim's is sunrise. *G4, G5, W12.*
105. **Who lives here.** A page for each place: who uses it, at what
     hour, what they left behind. Every prop answers to it, and props
     that do not are removed. *G2, P2, W2.*
106. **Few of each, none alike.** Eight to ten kinds of thing to
     find, two to five of each, thirty to forty-five in all. The
     first of each kind is found by hand, with no pointer. Where V1
     has fifteen hoards, ten ribbons and eight petroglyphs, each
     kind found the same way every time, V2 has five of each, every
     one reached differently. The quests that count them ask for
     fewer (the hoard quest asks for twelve today, at
     `src/game/data/quests-side.ts:146`). Every find pays in a named
     kind, and there are four kinds of pay. *W2, W8, M12.*
107. **Three legends.** Saule tells each as a tale painted in felt
     and rock carving, and the tale shows the one reward it leads
     to. Each ends in a made place with its own hour and weather.
     There are only three, and nothing else in the zone gives what
     they give. *W3, W8, W5. Signature.*
108. **Small places, never counted.** Between the 44 named places
     lie small made things with small verbs: a cairn to add a stone
     to, a spring to drink at, a herder's rest, a bee tree, an old
     cart. No log lists them and no number totals them. *W2, W8,
     P3.*
109. **Rumours on felt cards.** Camp talk, carved stones and drawn
     sketches of landmarks lead to finds. A white foal or a flight
     of cranes leads the last stretch. At most two leads of a kind
     are open at once. The minimap warms as you near a find. *W8,
     U9.*
110. **Puzzles of the steppe.** Stone men whose dusk shadows point at
     a cache. Ringing rocks struck in order. Stars that mark a mound.
     A sun shaft and mirror shields in the barrow. Six kinds, each
     used twice and never the same way. A puzzle lends its tool
     where it stands. *W7, W8.*
111. **Toys for the land.** A felt sled down grass and snow, fords at
     the gallop in spray, a jump line of logs and streams, a rope
     crossing, an ice slide under the glacier. Each keeps a best
     time. *W7, M8.*
112. **Fly her.** Cast the eagle and steer her for 20 seconds over
     the valley to find a hoard, mark a pack or read a stone from
     above. *W7, W12, W8. Signature. Bet.*
113. **Nothing stops you dead.** Anything under 1.1 m is vaulted or
     stepped. Trunks and stones are round and slide. The horse is two
     bodies, not one tall capsule. Balbals get colliders. Fence boxes
     follow the slope. *W10, P4.*
114. **Roads that lead.** The road bends into the aul with the ribbon
     pole dead ahead. Fingerposts with level bands stand at every
     fork. The switchback has a marker in sight of the last. The
     tracker names the leg ("Take the switchback") and follows the
     road. *W10, U9, W1.*
115. **Bands rise with distance.** The ghost path moves off the
     Horse-Master's approach. No pack two bands up stands within 80 m
     of a quest step. *W4, W10, P5.*
116. **Hunts with a shape.** The 13 bounties become seven kinds:
     track and flush, a mounted chase, a night stalk, a rescue, an
     escort, a duel, a timed carry. Each fills by more than one
     means, and a bounty gives a place to search, not a pin. *W6,
     M4.*
117. **Quests that choose.** Side quests end in a choice with a seen
     result (who keeps the foal). Each person in camp has one
     trouble you settle by the tone you take: kind, stern, poetic or
     practical. One tone suits them and one does not. None is fetch
     and return alone. No beat of text runs over 500 characters.
     *W3, M3.*
118. **The zone changes with the story.** After each chapter
     something stays changed: the storm thins, the stones stand
     quiet, the mound stands open, the aul feasts. Progress shows in
     the valley, not as a percentage. *W3, M11, W12.*
119. **Weather you can ride around.** Storm cells are places: seen
     from anywhere, heard, with an edge you can cross. They leave wet
     ground, a scattered herd and a rainbow. Morning mist lies in the
     river. *M11, G3, G6.*
120. **The steppe has rules.** Fire runs through dry grass with the
     wind, and rain puts it out. Wolves fear a torch. Lightning takes
     the highest metal. Scent carries downwind. The lasso catches a
     horse and trips a raider. Quests, fights and puzzles all use the
     same rules. *M7, W7, G6, W12. Signature. Bet.*
121. **The barrow as a real dungeon.** Five rooms on one idea,
     carried fire and thrown light: shown safely, developed, twisted,
     concluded. Laid stone, offerings, a chasm, forty statues of
     which some wake. *W5, W6, G2.*
122. **Bosses with a rule to read.** The Storm Walker: ride the safe
     lanes between strikes, shoot the storm's heart when it opens,
     lance the ankle. The Guardian: the fire you carry. The Khan: the
     chamber, the chase, the joust. One life each, three to five
     minutes, a checkpoint a phase, no heal-back. *W5, M7.*
123. **A quiet minute.** In every five minutes of free riding there
     is one stretch of 30 to 60 s with no notice at all: only grass,
     wind, hooves and what comes into view. *W9, M10, G1.*

## H. People, creatures and motion

124. **The bake-off.** The horse is built twice, three hours a route:
     sculpted in code from blended shapes with skin weights computed
     through the body, and by a headless Blender script. The line-up,
     a turntable and a gait strip pick the tool for every living
     thing. *A1, A4, A6, A8. Signature.*
125. **Blender as a compiler.** If Blender wins, every asset is a
     rerunnable `tools/blender/*.py` that writes a GLB. Shapes are
     measured from flat front and side drawings. Materials are baked.
     A critic returns five numbered fixes at most. The GLB is
     validated and loaded in the game before it counts. No hand
     edits, so the assets stay code. *A1 to A8.*
126. **Clips are scripts with a rulebook.** Each clip is code on one
     rest pose, checked by numbers before anyone looks (foot slip,
     joint pops, stretch), under a rulebook that grows with every
     mistake. *A2, A3, A5.*
127. **One body plan, thirteen people.** A parametric human (height,
     build, age, the landmarks of a face) gives each named person a
     face of their own, hands whose fingers hold a tool, a job prop,
     and a shape you can name without the plate. *A6.*
128. **Faces that hold the talk shot.** Real eyes (lids that follow,
     a wet highlight, small darts), brows, six mouth shapes, blinks
     off the beat, four gestures a person. *A6, A7.*
129. **Gear shows.** Every coat, hat, weapon and saddle the bag can
     hold is seen on rider and horse. The Felt Shapan turns him
     white. *A1, U8, M5.*
130. **Feet on the ground.** Foot IK on slopes, starts and stops with
     weight, a turn in place, a lean into turns, a vault, a climb, a
     swim. Changes of state carry their motion; they do not
     cross-fade. *A2.*
131. **Wolves worth a close look.** Fur, a spine that flexes, ears
     and a tail that speak. Sleeping wolves breathe and twitch. Boar,
     leopard, sheep and heron to the same bar, each told in black
     silhouette. *A4, A5, A8.*
132. **Giants that were designed.** The Captain is carved stone: tool
     marks, lichen, a split face, weight that shakes the ground. The
     Khan is gold plates over felt and leather on a skinned body,
     with a death mask and banners for scale. *A4, W5, P1.*
133. **The Storm Walker is weather with bones.** A cloud body lit
     from inside, a skeleton of lightning, rain for a cloak. His
     steps bend the grass in rings. *A4, G6, W5.*
134. **Everything moves a little, and no two are alike.** Ribbons,
     smoke, laundry, kettle steam, dogs' tails, flies, cloth and
     braid on springs: any five-second still view of the aul changes
     in 3% of its pixels. Any five horses, sheep, wolves or riders in
     a row differ in coat, gear or idle. *A7, A8, G2, M1.*

## I. The look: a living gouache

135. **Say what gouache is.** `docs/LOOK.md` opens with the rules:
     three values to a form, warm light and blue-violet shade, soft
     edges broken by noise, pigment grain fixed to surfaces, a short
     palette for each place and hour. Then the reference's four:
     everything moves, the sky sets the mood, few kinds of plant to
     a place, and strip away what does not matter. It is done in
     materials and light, not by a screen filter. Painted targets
     steer form, never a light number. *G1, P2.*
136. **Shape in the mesh.** Cliffs, crags, the fall's wall and the
     mounds become sculpted meshes with warped strata. The far peaks
     lose their facets. The painted stripes go. *G2, G5, P3.*
137. **The sky leads.** Clouds built as lobes on a level base,
     brighter the less cloud the light has crossed. Storms that
     build over minutes. The same layer casts the cloud shadows and
     the shafts through them. The sun pale, the colour in the sky.
     Exposure follows the light that falls, where today it is set by
     the hour, so the field never pulses. Warmth and coolness are
     set in the colour step at no cost. *G3, G1.*
138. **One wind, for real.** The weather's wind is written into the
     shader's every frame (`src/gfx/globals.ts:37` is a constant
     today). Grass, poplars, spruce, ribbons, smoke, manes, tails,
     cloth, clouds, rain, spray and seeds all read it. A storm lays
     the grass over and the rain falls the same way. It is a
     direction, two layers of gust noise and small swirls, with no
     fluid to solve. *G1, G6, A7, M11.*
139. **Air that is never empty.** A cloud of wind-borne things
     follows the camera and changes by place and hour: feather-grass
     seed on the meadow, petals over the poppies, poplar fluff by
     the river, spruce needles, dust on the road, midges at dusk,
     embers by the fire, snow on the high ground. Only camp smoke
     and the fall's mist drift today. A few thousand on the phone,
     measured. *G6, G1, M1.*
140. **Grass rebuilt blade by blade.** V1's grass stays as the base,
     and each part is then raised:
     - A blade is a curved strip: 15 vertices near, 7 far.
     - Clumps share height, facing and colour, and differ only a
       little from their neighbours.
     - Normals are tilted so a blade reads round. A blade seen
       edge-on is widened so it never vanishes. Far off, blades take
       the clump's normal and lose their gloss, so nothing glitters.
     - A map of pressed grass is drawn from above. Every body writes
       to it and the grass springs back over seconds.
     - Grass casts a soft shadow.
     - Three rings to 80 m, about 34,000 blades in view on the phone,
       against 300,000 simpler ones today.

     *G2, G1, P3, P6.*
141. **Things sit.** Contact shade under every foot, hoof, yurt and
     stone on the phone tier. Ambient occlusion on desktop. Sky light
     scaled by how much sky each place sees. *G3, P2.*
142. **Near and far to one finish.** One material system whose detail
     fades with distance: hoof-cut mud, pebbles, dung, tracks,
     stitched felt with a fuzzed edge, worn wood. The view at 2 m and
     the view at 400 m are one painting. *G1, G2, P3.*
143. **Haze you can count.** Real air across 500 m dims a hill by
     about 1%, so the layered ranges of a painting cannot come from
     physics here. Ranges are painted beyond the zone's edge and the
     haze is set by eye, many times thicker than real, in five
     counted layers. *G1, G3, G4.*
144. **Water worth stopping for.** The braided river on a flow map
     with foam at the stones and wet banks. The fall with mist and a
     bow. The lake holding the peaks. *G6, G2.*
145. **Fire-lit rooms.** Torch pools baked at load, one shadowed
     light, gold that glows by bounce, dust in the shaft. You can
     step into a yurt: felt walls, light from the roof ring, a stove.
     *G2, G3, P1.*
146. **Effects in the zone's hand.** Tells as felt ornament, not
     debug strips. Dust, breath, clods, sparks, rain curtains,
     lightning that lights the land. Bloom falls from 0.7 to about
     0.2. *G6, P2.*
147. **A night you can read.** A floor under exposure. On top of the
     blue night palette, a low-light shift that turns the whole
     picture as the eye does in the dark. Moon shadows, riders as
     shapes on the ridge, lamps in the aul. Fights pass the night
     check (idea 9). *G3, M11.*
148. **The phone tier is a look.** Every shot is taken at
     `?tier=phone` too. The world is drawn below screen sharpness
     and the interface at full. Shaders compile behind the loading
     screen. A steady 30 when the phone warms. *P6, G1.*
149. **One sky, three uses.** One small picture of the sky's colours
     tints the sky, the haze and the water, so the whole frame
     agrees at every hour. *G1, G3.*

## J. HUD and UI

150. **A loading screen you can play.** The night sky of the steppe:
     the seven stars of the Seven Robbers light one by one as
     progress, circling the Iron Stake where two horses are tied
     (check the telling of that sky lore before it ships). An asyk
     to flick. A tip that changes on a tap. The real steps named
     ("Raising the yurts", "Calling the herd"). *U2.*
151. **Two things at rest.** After five idle seconds the screen
     holds two readouts: a faint minimap and one menu button. On
     touch the two resting thumb buttons stay, at a quarter
     strength, and are counted apart. The tracker line shows when it
     changes. Health and stamina show only while they are not full,
     the stamina as a small ring beside the rider. One toast at a
     time, and the rest wait. Nothing in the middle third but
     prompts, combat numbers, the crosshair and at most three rows
     of pick-ups. About nine things show at rest today. *U3.*
152. **Five thumbs.** In landscape: two buttons at rest (attack and
     jump), five in a fight (with guard, dodge and the one tool in
     hand), seven at most with the bow's aim and a context button.
     Skills ride on the attack button (idea 43). V1's pad defines
     thirteen (`src/ui/hud.ts:73-89`). They sit in an arc. Attack is
     16 to 18% of the screen's short side, at about 83% across and
     77% down, and the rest are 44 points or more. No stick is drawn
     until a thumb lands. *U3, U4.*
153. **Portrait as a first-class game.** No shipped action MMO plays
     in portrait. This one does, by one thumb: four buttons (attack,
     guard, jump and the tool), all in the bottom third, the dodge a
     down swipe on the attack button, lock-on and a strong follow
     camera carrying what a second thumb would. A one-thumb bot must
     finish the first quest chain, and Jake plays it in his sessions.
     *U4, M9. Signature.*
154. **Felt and gold.** Panels stitched like felt appliqué with
     ram's-horn ornament and metalwork corners, one serif and one
     sans, icons that read in grey. Every screen (bag, map, death,
     pause) would pass as key art. *U1 to U10, P2.*
155. **Hints once, in the hand's words.** A ghost thumb shows the
     gesture where it is needed, and never again after the first
     success. A hint that was skipped returns the next time its verb
     is needed. Icons on touch, never key names. *U11.*
156. **The screen grows with you.** A new save shows two icons. Each
     other element arrives with the step that teaches it. *U3, U11,
     W1.*
157. **A map that inks in.** Fog that lifts as you ride, rumoured
     names in pencil, layers (valley, sky meadow, under the mound),
     your own pins, a route line along roads, the zone clock. *U7,
     W8.*
158. **A minimap with meaning.** 96 points on the phone. Givers, the
     board, events, a warm ring near finds. Tap to open the map.
     *U6.*
159. **A bag with a body.** Rider and horse turning live beside the
     grid. Tap to try on. Compare side by side. *U8, A1.*
160. **Talk that reads.** Plates with the speaker's job, two lines at
     a time, choices where thumbs reach, skip and auto. *U9, M4.*
161. **A shop in two taps, and one purse.** The trader opens from a
     prompt as well as from talk. Buy is one tap, hold to buy many.
     What you wear changes on the body beside the list. Map, bag and
     journal are one tap each; any other job is four at most. One
     currency, eight menus at most, one badge at rest. *U10, M5,
     M4.*
162. **A full desktop HUD.** Target frame, buffs, party frames, a
     chat dock, a hotbar with cooldown sweeps and key caps, tooltips.
     Six groups at rest, no ring of small icons. Escape closes one
     layer a press. Right-click toggles aim. *U5, M9.*
163. **Move, size and fade.** On desktop and on the phone: every
     element can be moved, scaled from 50 to 200% and faded. Three
     saved layouts, a fight layout, and one key that hides it all.
     The best phone game in the genre has never offered this. *U5,
     U4.*
164. **Settings a 2026 game has.** Text to 200%, a left-handed pad,
     gyro aim for the bow, colour-safe tells, sliders for every
     effect, graphics that change without a restart. *U4, U11.*
165. **The ten-second clip.** A button saves the last ten seconds as
     a portrait clip, and set pieces save theirs to an album. Photo
     mode has the look's own dials: wind, what is in the air, the
     hour, the weather. The brief asks for clips that make someone
     ask what game that is; the game hands them over. *W12, M11.
     Signature.*
166. **A title that knows you.** The live scene behind the title
     shows where your save stands: the mare at the bridge, Tulpar on
     the Rim, the open mound. Continue is one tap. *U1.*
167. **Chapter cards, and the sound of the menus.** Each chapter
     opens and closes on one felt card and one struck note. The map
     opens with a rustle of felt, the bag with leather and a buckle.
     One card on screen at a time. *U9, M10, P2.*

## K. Sound

168. **Sound proved without ears.** Every state renders to a file
     offline (the trailer tool already can). Loudness, range and
     spectrum are held to bands. A page of ten variants an effect
     lets Jake pick by ear. *M10. Signature.*
169. **A theme for every place.** Camp, river, meadow, crags, mounds,
     storm, barrow and night each have a motif of their own on
     dombra, kobyz and jaw harp, where V1 has one day theme. These
     instruments are home and warmth from the first minute. *M10.*
170. **Silence is scored.** Music plays in at most 35% of travel
     time, with 90 s of the world alone between cues and a second of
     silence before a big moment. Where a musician is in the world,
     the score gives way to her. *M10, G1.*
171. **You can ride with your eyes shut.** Hooves change with the
     ground under each foot, wind with exposure. Wolves are heard
     before they are seen. The herd is a thunder with a direction.
     *M10, M7.*
172. **Hits in three layers.** A crack, a body and a tail on every
     blow, pitched a little apart each time. A tell is heard at or
     before the moment it is seen. Fights sound smaller when no foe
     is near. *M10, A3.*
173. **Sound that starts on the first tap** and comes back after the
     phone sleeps. The silent switch is respected. *M10, P5.*

## L. Polish, performance and proof

174. **Every seen metre.** A full orbit at 40 stops on the route, off
     the road as well as on it, at both tiers: no bare slope, no
     stripe, no repeat inside a frame. *P3, P1.*
175. **The words match the picture.** Every item looks like its icon
     and its name. Every line of talk is true of what is on screen. A
     script checks that each item's look is applied. *P2.*
176. **A save that is exact, and screens that are authored.**
     Continue restores place, hour, horse and party. The death card
     says what killed you and gives one tip, and stays long enough
     to read. The ending card gives the run's numbers. *P5, P7.*
177. **Budgets held.** Triangles at camp fall from 1.4 to 2 million
     to under 0.7 million on the phone tier (grass is most of it);
     one report proposes 0.3 million, and the device decides. Under
     120 draws. Under 300 MB of heap. No hitch over 50 ms in a storm
     fight. Measured on the device in Jake's sessions. *P6.*
178. **The unforged run, twice.** A fresh save reaches the ending by
     thumb with no helper, in portrait and in landscape, with no
     death before level 4. Then the careless bot does it. *P7, P5.*
179. **A fair last hour.** The gilded wights and the Khan stop
     costing 40 potions: tells that read at night, a potion on a
     short cooldown, a checkpoint a phase, the chase under 90 s. *W5,
     M7, P7.*
