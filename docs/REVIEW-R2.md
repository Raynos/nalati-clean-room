# Zone review, round 2: Nalati

> Written by: Claude (Opus 5.5 merger lane)

A review of this game as an MMO zone, made 2026-12-15 at commit
`08bc26a`. Two reviewers played it separately and scored 56 criteria
out of 10 in six groups (G graphics, W zone and content, M a good and
fun MMO, A animation and detail, U UI and HUD, P polish); a third
merged the two. A `?` means nobody had the evidence to score it. Read
"Top ten gaps" and "Fix-first" for what to do next. A build brief
that follows from it, if one is written, goes beside this file as
`BORROW-R2.md`.

**Evidence paths.** `O/` and `B1` to `B3` are the Opus reviewer's
shots and bot logs, and `X/` and `XL` the Codex reviewer's captures and
play log; they are kept outside this repo. `S/` is this repo at the
commit above, and `M/` is its `docs/media/`.

## Scores

| Category                   | Merged | ? | Opus | Codex |
|----------------------------|-------:|--:|-----:|------:|
| G Graphics                 |   6.33 | 0 | 6.33 |  7.00 |
| W Good zone, content, world |   7.17 | 0 | 6.75 |  7.33 |
| M Good and fun MMO         |   6.25 | 0 | 6.25 |  6.50 |
| A Animated and detailed    |   6.00 | 0 | 5.62 |  6.50 |
| U UI and HUD               |   6.00 | 1 | 6.10 |  6.40 |
| P Polished, no slop        |   5.83 | 1 | 5.83 |  5.83 |
| **Overall**                | **6.26** | 2 | 6.15 |  6.59 |

Category scores average the measured criteria; the overall averages the six categories.

| Id  | Criterion             | Opus | Codex | Merged |
|-----|-----------------------|-----:|------:|-------:|
| G1  | Look and feel         |    7 |     7 |      7 |
| G2  | Detail of the zone    |    6 |     7 |      6 |
| G3  | Light and image       |    7 |     7 |      7 |
| G4  | Composition           |    5 |     6 |      5 |
| G5  | Biomes look distinct  |    7 |     8 |      7 |
| G6  | Effects               |    6 |     7 |      6 |
| W1  | First five minutes    |    5 |     7 |      6 |
| W2  | Zone depth            |    8 |     8 |      8 |
| W3  | Zone quests           |    7 |     7 |      7 |
| W4  | Zone enemies          |    7 |     7 |      7 |
| W5  | Special bosses        |    8 |     8 |      8 |
| W6  | Combat activities     |    6 |     7 |      7 |
| W7  | Non-combat activities |    8 |     8 |      8 |
| W8  | Exploring pays        |    6 |     8 |      7 |
| W9  | Density and flow      |    7 |     7 |      7 |
| W10 | Built well            |    6 |     6 |      6 |
| W11 | Happenings            |    5 |     7 |      7 |
| W12 | Pillars, signature    |    8 |     8 |      8 |
| M1  | Feels alive           |    6 |     6 |      6 |
| M2  | Levels and con        |    6 |     5 |      5 |
| M3  | Hub                   |    7 |     8 |      7 |
| M4  | Quests, chat, shops   |    6 |     6 |      6 |
| M5  | Loot and economy      |    6 |     6 |      6 |
| M6  | Core loop             |    6 |     6 |      6 |
| M7  | Combat is fun         |    5 |     6 |      5 |
| M8  | Movement and mounts   |    7 |     7 |      7 |
| M9  | Camera (the camera rule (third person, first person while the bow is drawn))          |    6 |     7 |      6 |
| M10 | Audio (coverage)      |    7 |     7 |      7 |
| M11 | World systems, return |    7 |     7 |      7 |
| M12 | Verdict               |    6 |     7 |      7 |
| A1  | Hero model            |    6 |     7 |      7 |
| A2  | Hero motion           |    5 |     6 |      5 |
| A3  | Combat animations     |    5 |     6 |      5 |
| A4  | Enemy models          |    6 |     7 |      6 |
| A5  | Enemy animations      |    5 |     6 |      6 |
| A6  | NPC models            |    6 |     6 |      6 |
| A7  | NPC animations        |    5 |     6 |      5 |
| A8  | Mounts and creatures  |    7 |     8 |      8 |
| U1  | Title screen          |    7 |     8 |      8 |
| U2  | Loading screen        |    5 |     8 |      6 |
| U3  | HUD                   |    6 |     5 |      5 |
| U4  | Phone HUD             |    ? |     ? |      ? |
| U5  | Desktop HUD           |    6 |     6 |      6 |
| U6  | Minimap               |    5 |     6 |      5 |
| U7  | Zone map              |    8 |     7 |      7 |
| U8  | Character, inventory  |    7 |     7 |      7 |
| U9  | Quest HUD and log     |    7 |     6 |      6 |
| U10 | Chat and shop         |    4 |     5 |      4 |
| U11 | Hints, no dev chrome  |    6 |     6 |      6 |
| P1  | No placeholder        |    6 |     6 |      6 |
| P2  | No slop               |    6 |     6 |      6 |
| P3  | 360° polish           |    5 |     5 |      5 |
| P4  | Physics               |    5 |     5 |      5 |
| P5  | Stability             |    6 |     6 |      6 |
| P6  | Frame rate            |    ? |     ? |      ? |
| P7  | Done check            |    7 |     7 |      7 |

## Criteria in detail

### G: Graphics

**G1 Look and feel: 7** (opus 7, codex 7)

- *Strength:* One stylised-realist look holds across the valley: low golden sun, pale snow on every horizon, white felt yurts with patterned bands and grass in broad painted strokes. The title's live 3D scene and the first view over the bridge to the peaks are a real wow, and the valley is recognisable from the title when you ride back into camp.
- *Weakness:* Up close it thins out. Cliffs are stacks of flat-shaded boxes, the barrow walls are one flat brick repeat, merchandise and terrain seams look simpler than the opening vista, and the glowing light columns for gates and finds read as debug markers.
- *Evidence:* O/p-title.png, O/p-start-1.png, O/p-sky-night.png, O/d-fight.png, O/p-barrow-1.png, O/sheet-golden-d.jpg, X/02-title-portrait.png, X/28-desktop-camp-hud.png, X/42-panlong-dusk.png

**G2 Detail of the zone: 6** (opus 6, codex 7)

- *Strength:* Camps are well dressed (yurts, corrals, ribbon poles, fires, tack, named stalls), and the road carries flower drifts, stones of several sizes and track ruts. Saddle cloths and bridles have beadwork, and the trail turns from round open trees to dense spruce before the waterfall.
- *Weakness:* Rock and cliff faces are untextured low-poly blocks, the barrow repeats one material, and the forge stall is a flat red canopy over a plain box counter. The same bright ground scraps repeat across the valley floor, and long stretches of grass between places are bare.
- *Evidence:* O/d-explore.png, O/d-wheel.png, O/d-fight.png, O/p-barrow-2.png, O/l-explore.png, X/28-desktop-camp-hud.png, X/44-snow-lotus-dusk.png, X/47-veil-basin.png, M/golden/sky-meadow-herd-d.jpg

**G3 Light and image: 7** (opus 7, codex 7)

- *Strength:* A full day cycle runs with distinct dawn, golden, violet-night and storm skies; storm clouds mass over the valley before the storm chapter. Haze separates the hills, the warm valley turns blue in the Lotus shade, and the setting sun changes how grass, white coats and stone read. Shadows sit things on the ground.
- *Weakness:* The day is fast (about 08:50 to 22:00 in 16 minutes), so night lands mid first session and some night scenes go flat and murky. At dusk foliage goes very dark against a high-contrast sky, and broad low-detail tree and rock shadows show in the narrow valley.
- *Evidence:* O/p-wolves2a.png, O/p-sky-night.png, O/l-stones-night.png, O/p-khan-6.png, X/42-panlong-dusk.png, X/44-snow-lotus-dusk.png, X/50-lotus-night.png

**G4 Composition: 5** (opus 5, codex 6)

- *Strength:* Authored views are framed well: the near bank with layered mountains and yurts, the ford with the snow peak, Panlong's road, the Snow Lotus entrance, the Rim of the Sky climb, the Khan's gold chamber and the talk cameras.
- *Weakness:* The start faces away from Marat, who stands behind the player. The follow camera pushes into yurt walls, cliffs and spray: the room's bot flagged lens failures on 249 of 104,842 and 637 of 77,366 frames, the whole Veil puzzle frame went into spray and then solid rock, and at the Guardian the camera showed floor and torch, then cut off the boss's upper body.
- *Evidence:* O/p-marat.png, O/p-wolf1.png, O/p-moveup-stuck.png, B1/B3 LENS FAIL lines, X/03-south-road-start.png, X/45-lotus-rock-steps.png, X/47-veil-basin.png, X/113-guardian-room.png, X/114-guardian-camera-squeeze.png

**G5 Biomes look distinct: 7** (opus 7, codex 8)

- *Strength:* Places read apart at a glance: the white shingle and reeds at the Künes ford, tall gold Wolf Meadows, the dark blue-green Snow Lotus ravine and waterfall road, the Sky Grasslands plateau, the leopard crags with a glacier lake, the burial mounds and the underground barrow. The rise to cliff and lake gives the valley an upper layer.
- *Weakness:* The lowland meadows (Wolf Meadows, Kokpar Field, Field of Kings) and some transition hills share the same green turf and dressing. The line where sprite grass gives way to low-detail distant forest shows from high routes, and the barrow interior is the weakest place.
- *Evidence:* O/d-panel-map.png, O/l-leopard.png, O/p-sky-night.png, O/p-barrow-1.png, O/sheet-golden-d.jpg, X/07-ford-drive.png, X/35-wishing-elm.png, X/44-snow-lotus-dusk.png, X/51-lotus-ridge.png

**G6 Effects: 6** (opus 6, codex 7)

- *Strength:* The braided white water, spray, horse dust, hit arcs, red telegraph arcs, whirlwind sweep and warm fire feel native to the painted scene. The Storm Walker is a large translucent lightning giant, and a mounted sweep draws a clear damage line through nearby wolves.
- *Weakness:* Several effects hide what matters: the brightest rain strokes on Tengri's Table hid the giant being ridden toward, strike feedback can outshine the enemy, the waterfall goes nearly opaque from behind, and the flat gold columns for gates and finds hide the rider. Hit effects are light and some water reads as a flat ribbon.
- *Evidence:* O/p-whirl.png, O/p-race1.png, O/p-herd-wild.png, M/combat/boss-storm-walker-d.jpg, X/07-ford-drive.png, X/19-flock-fight.png, X/44-snow-lotus-dusk.png, X/106-storm-walker-live.png, M/features/lightning-d.jpg

### W: Good zone, content, world

**W1 First five minutes: 6** (opus 5, codex 7)

- *Strength:* The hook is right for the zone: a lent mare, then driving 12 sheep over a real ford into a corral, with the assist keeping it easy. Talk cameras and a clean tracker carry the story, and one reviewer had chapter one done and level 2 inside 3:10.
- *Weakness:* Mounting the mare is the snag in both runs: the camera starts facing away from Marat, the tracker says only "Here", the mare wandered and the prompt flickered between Mount and Whistle (about 1.5 minutes), and the Mount prompt twice opened Marat's small talk instead. The ford approach needed course correction and the corral fills with no fanfare.
- *Evidence:* O/p-start-1.png, O/p-marat.png, O/p-mounted.png, O/p-herd1.png, O/p-corral-done.png, X/05-marat-dialogue.png, X/07-ford-drive.png, X/16-summer-road-complete.png, XL

**W2 Zone depth: 8** (opus 8, codex 8)

- *Strength:* A big zone: 44 places, 16 story chapters, 14 side quests, 5 vistas, 15 raider hoards, 8 petroglyphs and 6 race medals, all tracked on the map. Both reviewers rode from the river floor through the grass, stone field and forest to the lake and high pasture, and the locked mound is a separate dungeon with rooms below the valley.
- *Weakness:* Much of it is spread thin across open grass, so depth comes as lists rather than dense pockets, and many areas have one dominant action at their edges. A return down the same road with another pack or marker feels thin between the big beats. Levels run to 20 rather than the brief's 15.
- *Evidence:* O/d-panel-map.png, O/p-panel-map.png, O/p-ending.png, X/07-ford-drive.png, X/35-wishing-elm.png, X/54-veil-climb.png, X/71-sky-meadow.png, X/64-barrow-exterior-night.png, M/zone/barrow-hall-of-the-forty-d.jpg, XL

**W3 Zone quests: 7** (opus 7, codex 7)

- *Strength:* The main quest is a real 16-chapter story whose verbs change with its stakes: herding, defending the flock, taming and naming a stallion, a race, an eagle hunt, the bow, the Lotus road ambush, cutting mares loose, moving the camp up and down the mountain, a feast, then a barrow. The bot cleared every step to the Khan with 0 deaths, and the pelts contract used items already earned.
- *Weakness:* Steps are very short (many 5–30 s), so the story rushes, and the quest level often sits one above the player. Some labels omit the deciding condition (how fast a running mount must be), the early wolf steps and repeatable bounties share objectives, and neither reviewer played the side quests in full.
- *Evidence:* B1/B3 step tables, O/p-naming.png, O/p-pitched.png, O/p-panel-quests.png, X/16-summer-road-complete.png, X/27-song-desktop.png, X/79-running-mount-paid.png, X/89-cut-the-mares.png, X/99-high-camp-arrival.png, XL

**W4 Zone enemies: 7** (opus 7, codex 7)

- *Strength:* There are 38 enemies in seven families (wolves, boars, raiders, leopards, balbal stones, ghost riders, barrow wights), each with a rare and an elite, and they fight with different spacing: yearlings, Barymta riders, crag cats, Balbal spearmen and Kara Bek. Named foes (Kokzhal, Karabas, the Captain, Smoke-on-the-Rocks, Shora) sit at their own places and gates.
- *Weakness:* Early wolves stay level 1 for 8 minutes and die in 4–10 s. Foes hidden in tall grass by design are hard to read, and it is unclear which wolves belong to a quest. A higher patrol joined two lower fights, and some rares differ more in health and tint than silhouette.
- *Evidence:* O/l-rare.png, O/l-death.png, O/p-foot-wolf.png, S/src/game/data/spawns.ts, O/sheet-combat-d.jpg, X/35-wishing-elm.png, X/36-kokzhal-approach.png, X/86-eyrie-ledge.png, X/92-karabas-from-saddle.png, X/95-captain-of-watchers.png, X/101-kara-bek-pass.png, XL

**W5 Special bosses: 8** (opus 8, codex 8)

- *Strength:* Altyn Khan is a set piece, played by hand by both: a Golden Key opens the door, a sleeper wakes in a gold chamber with a line of verse, then bursts out and flees on a golden horse, so phase 2 is a gallop chase ending in a mounted hit. Karabas, the Captain, Kara Bek, the Storm Walker and the Guardian each come at a distinct quest beat with their own arena or posture.
- *Weakness:* The Khan is easy (about 5 minutes and 2 flasks, a flask heals 100 %), and the chase sits at 59 % health until you catch him, which reads as a stall. Surface raiders and ghosts crowd the remount, and the Storm Walker's body repeatedly vanished in rain or at the edge of view.
- *Evidence:* O/p-khan-cine.png, O/p-khan-2.png, O/p-khan-5.png, O/p-khan-6.png, O/p-khan-gallop.png, B3, X/92-karabas-from-saddle.png, X/95-captain-of-watchers.png, X/111-storm-melee-phase.png, X/114-guardian-camera-squeeze.png, X/117-altyn-khan-foot-fight.png, X/119-khan-saddle-hit.png, XL

**W6 Combat activities: 7** (opus 6, codex 7)

- *Strength:* Played reasons to fight differ: the flock attack on the corral, a free-roaming rare, the Lotus Ride ambush, the mares' picket line and Karabas, who waits until the last mares are freed. Raider passes play differently from wolves in grass, and the zone also has a bounty board, kokpar, raider hoards, a timed raider stampede and night spawns that change with story flags.
- *Weakness:* Several objectives still count bodies from a small shared wave, mounted passes can repeat while a fleeing wolf runs out of range, and extra patrols get into the space. Kokpar, the hoards and a full bounty were not played, and the room's own media notes kokpar was never won by its script.
- *Evidence:* X/19-flock-fight.png, X/36-kokzhal-approach.png, X/85-raider-saddle-combat.png, X/89-cut-the-mares.png, X/92-karabas-from-saddle.png, M/hud/bounty-board-*.jpg, S/src/game/data/spawns.ts, M/README.md, XL

**W7 Non-combat activities: 8** (opus 8, codex 8)

- *Strength:* The heart of the zone, and it all worked: the sheep drive, wild-herd taming with a lean meter, staying on a bucking horse, naming the stallion, the 22-gate Sky Circuit race (bronze, 88.8 s), a courier ride (bronze, 51.7 s), draining the Veil basin, climbing twelve holds to a viewpoint, and pitching the yurt and resting by the fire. Each pays in story, treasure, progress or a view.
- *Weakness:* Races start from a prompt you can hit by accident, the horse stayed at a canter with sprint held, and gold (60 s) felt out of reach. The first drive's mare is slow to reverse, the stallion escapes a rushed approach, and a first throw sends you back into the herd.
- *Evidence:* O/p-herd1.png, O/p-tame1.png, O/p-naming.png, O/p-race1.png, O/p-move2.png, O/p-pitched.png, X/07-ford-drive.png, X/49-veil-puzzle.png, X/54-veil-climb.png, X/74-bronc-portrait.png, XL

**W8 Exploring pays: 7** (opus 6, codex 8)

- *Strength:* Following the water through Snow Lotus pays: a hidden way behind the cascade, a raider hoard and a working spout, channel and plug puzzle that opens a climb and a vista. The horse hints at nearby finds, "Discovered" toasts pay XP, vistas, petroglyphs and hoards are counted on the map, and rares drop named trophies (Smoke Leopard's Pelt, Captain's Stone Face).
- *Weakness:* Off the Veil, finds are thinner: one 15-minute run found no hoard or petroglyph by chance, and most rewards are a toast plus XP. The horse's head-turn text is vague enough to miss the first drop, and inside the Veil the camera hides the objects so labels do the work.
- *Evidence:* O/d-panel-bag.png, O/p-panel-map.png, O/p-wolf1.png, X/16-summer-road-complete.png, X/44-snow-lotus-dusk.png, X/47-veil-basin.png, X/49-veil-puzzle.png, XL

**W9 Density and flow: 7** (opus 7, codex 7)

- *Strength:* Both timed runs land at or near the bar: one counted 34 notices in 15 minutes (one per 26 s) and 22 interactions (one per 41 s), the other 19 notices in 15.5 minutes (one per 50 s) and about one interaction a minute. Each saw two to three set pieces (ford drive, taming stampede, race, Behind the Veil), with the opening putting travel, work, reward and the first timed interruption close together.
- *Weakness:* Flow is uneven: the opening five minutes are crowded, then the mount friction (a 2.5-minute gap in one run) or the chapter-two wolf stall and the walk back to the Crossroads (about 85 s) leave dead stretches. Night falls about 10 minutes in and dims the climb.
- *Evidence:* W9 tables below, XL, X/16-summer-road-complete.png, X/47-veil-basin.png, X/70-opening-end.png

**W10 Built well: 6** (opus 6, codex 6)

- *Strength:* Roads join the camps, passes and plateau, and the map draws them; the River Road, the Crossroads and Panlong give readable connections. The higher route has a proper foot ascent to a found vista, the mare climbs out of a deep crossing, and the camp moves up and down the mountain with the story.
- *Weakness:* The bot wedged against a cliff on the Coiling Dragon at 554 of 585 m in one run and hit its step watchdog there in the other. A wrong fork off the ford and a six-second hold against the Lotus rise made the rider look stuck, the Veil is navigated by prompt through spray, the barrow chasm has a gap with no tell (25 % HP per fall), and camp NPC prompts crowd out "Get down" and "Pitch your yurt".
- *Evidence:* O/p-moveup-stuck.png, B2, O/p-chasm.png, O/p-nogetdown.png, X/07-ford-drive.png, X/41-crossroads.png, X/47-veil-basin.png, X/54-veil-climb.png, X/97-coiling-dragon-recovery.png, XL

**W11 Happenings: 7** (opus 5, codex 7)

- *Strength:* A named rider announced the flock attack from outside the corral and it started without a quest from a standing giver. It has a timer and a fail branch: the timed failure showed at 3/4 and a later line reported a lamb lost. The source also has a timed raider stampede, a storm that masses before its chapter, and night spawns.
- *Weakness:* The clearest warning is a chat line, with little signal in the landscape, and the objective pushes killing four wolves while one fleeing wolf is hard to follow. In the other 15-minute run no timed happening fired at all, only the storm clouds.
- *Evidence:* X/17-landscape-mounted.png, X/19-flock-fight.png, X/27-song-desktop.png, X/44-snow-lotus-dusk.png, XL, O/p-wolves2a.png, S/src/game/data/spawns.ts (hap_stampede)

**W12 Pillars, signature: 8** (opus 8, codex 8)

- *Strength:* The pillar is clear and played: the horse. You herd a flock over a real ford, take a sabre from the saddle, tame a stallion out of a stampede of about 100, name him, race him and ride down a golden Khan; the ending card names your horse. The hidden Veil ascent is a second distinct memory of the same valley.
- *Weakness:* Combat is not a pillar and feels bolted on beside the riding. The chapter-two hunt spends a long stretch on a grass legibility problem, so some of the best horseback play arrives only after an early slowdown.
- *Evidence:* O/p-tame1.png, O/p-naming.png, O/p-khan-6.png, O/p-ending.png, X/07-ford-drive.png, X/10-corral-run.png, X/16-summer-road-complete.png, X/54-veil-climb.png

### M: Good and fun MMO

**M1 Feels alive: 6** (opus 6, codex 6)

- *Strength:* The camp trades, walks and talks around the player: the smith changes post, named riders cross the camp announcing events, horse herds graze and stampede, the clan moves camp with you, rivals ride the races, and a flock attack started while the player was away. NPC and horse lines tick in a corner.
- *Weakness:* There are no other players. Rider dialogue is ambient and one-way, most NPCs stand at their posts, and interaction is one talk card at a time.
- *Evidence:* O/p-herd-wild.png, O/d-explore.png, O/p-pitched.png, X/21-aq-bulaq-lane.png, X/29-camp-crowd.png, X/44-snow-lotus-dusk.png, XL

**M2 Levels and con: 5** (opus 6, codex 5)

- *Strength:* Levels run 1–20, nameplates and the boss bar show foe levels, a level-6 raider read red to a level-2 rider, and level-10 stones clearly outclass a level-3 rider. Level, XP to next and thresholds show on the sheet and gear.
- *Weakness:* Quests, finds and story catch-up also pay XP, so kills alone don't drive levels; the opening level-up came with a quest reward. Early bands are flat (level 1 wolves for 8 minutes), the quest level leads the player by one, con colours are not obvious across the range, and no graduated giver colours were seen.
- *Evidence:* O/l-death.png, O/d-fight.png, B1 notes, X/16-summer-road-complete.png, X/25-character-desktop.png, X/30-board-desktop.png, X/42-panlong-dusk.png, XL

**M3 Hub: 7** (opus 7, codex 8)

- *Strength:* Aq Bulaq has named people doing jobs: the elders, the healer's yurt, Temirkhan the smith and trader, a corral, a bounty board you walk up to, and a fire to rest by until dawn, midday, dusk or night. The camp is pitched again at the high camp, and both reviewers traded, talked and took a contract there.
- *Weakness:* Prompts for every NPC overlap at the camp and hide the one you want. Moving posts make finding interaction range finicky, and some stalls read as scenery until a person walks into range.
- *Evidence:* O/p-pitched.png, O/p-sarybai-talk.png, M/hud/shop-*.jpg, X/12-corral-wolves-approach.png, X/21-aq-bulaq-lane.png, X/22-shop-landscape.png, X/30-board-desktop.png, XL

**M4 Quests, chat, shops: 6** (opus 6, codex 6)

- *Strength:* Accepting, tracking and handing in quests works; a board job tracked in the journal and paid for pelts already held. The smith bought a drop and sold a weapon in one visit, and dialogue offers the NPC's activities.
- *Weakness:* There is no player chat: the feed is ambient NPC lines with no compose or channels. The visible action and the one dispatched disagree near NPCs (Mount opened Marat's talk), and dialogue lists activities before Farewell, which twice started an unwanted ride.
- *Evidence:* O/p-talk1.png, O/p-move2.png, M/hud/shop-*.jpg, S/src/play/game.ts (chatWorld), X/22-shop-landscape.png, X/23-shop-sale.png, X/27-song-desktop.png, X/30-board-desktop.png, XL

**M5 Loot and economy: 6** (opus 6, codex 6)

- *Strength:* There is a currency (tenge, 419 by chapter 10), gear in nine slots with rarity-coloured names, trophies and materials. Wolves drop pelts and fangs that bounties use, a 30-tenge Boar Spear is a visibly different weapon, and reins, armour and saddles carry specific upgrade stats.
- *Weakness:* The sink is weak: one flask heals 100 % and neither reviewer needed to buy. A fang sells for one tenge, price tiers jump without useful steps between, and many bag items are vendor fodder with no clear use.
- *Evidence:* O/d-panel-bag.png, O/p-panel-bag.png, X/22-shop-landscape.png, X/23-shop-sale.png, X/26-bag-desktop.png, X/39-boar-spear-wolf.png, XL

**M6 Core loop: 6** (opus 6, codex 6)

- *Strength:* The first minutes go from bare-handed arrival to a mount, a sabre, three kills and a level-up; loot bought a new weapon and a contract used earned pelts. The loop holds from level 1 to 20 in about 52 minutes of game time.
- *Weakness:* Fights are easy enough that getting stronger rarely matters, so the loop is carried by story steps and herding rather than a tougher fight mastered. The chapter-two foot wolf stretch stalled the strength curve.
- *Evidence:* B1/B3 tables (0 deaths), X/16-summer-road-complete.png, X/23-shop-sale.png, X/39-boar-spear-wolf.png, X/40-foot-target.png, XL

**M7 Combat is fun: 5** (opus 5, codex 6)

- *Strength:* Mounted sabre passes and the whirlwind feel good and reward grouping; early fights teach timing with one wolf before a pair. Telegraph arcs and an off-screen warning exist, raider passes, the eyrie leap and the stone spearmen ask different responses, and the Khan's chase is the best fight.
- *Weakness:* In band it is too easy: the bot never died in about 50 minutes, a level-3 rider survived a level-9 rare and two level-10 stones, and a flask heals 100 %. Only far out of band (two level-11 spearmen against level 2) did it kill. Grass hides wind-ups, wounded wolves flee and reset (4 to 38 HP), and patrols joined two open-world fights past the two-attacker limit.
- *Evidence:* O/l-death2.png, O/p-whirl.png, O/p-khan-5.png, B1/B3, X/13-yearling-mounted.png, X/35-wishing-elm.png, X/67-fallen.png, X/85-raider-saddle-combat.png, X/86-eyrie-ledge.png, XL

**M8 Movement and mounts: 7** (opus 7, codex 7)

- *Strength:* Riding is the best system: gaits with Burst and Ease, a whistle that brings the horse from 30 m in about 4 s, Tulpar reaching 14.3 m/s about 1.4 s after Burst with a lower gallop camera, mounting from 3–4 m, taming and gallop races. Climbing, ledge grabs and jumping on foot work.
- *Weakness:* Mounting is fiddly. The "taken on the run" step failed at night (the horse came at a walk, 1.9 m/s on a slope, or stopped 8 m off), the quest never says how fast he must come, the first mare can't gallop and turns slowly, and at the race start the Sky Circuit prompt replaces "Get down".
- *Evidence:* O/p-mounted.png, O/p-takenrun.png, O/p-whistle.png, O/p-nogetdown.png, X/07-ford-drive.png, X/54-veil-climb.png, X/77-own-horse-gallop.png, X/79-running-mount-paid.png, XL

**M9 Camera (the camera rule (third person, first person while the bow is drawn)): 6** (opus 6, codex 7)

- *Strength:* On foot, drawing the bow goes to true first person with arms and a crosshair, and a melee weapon swings the camera smoothly back over the shoulder. The settings have a right-click aim toggle, and with it on two right clicks latch and release aim.
- *Weakness:* In the saddle the drawn bow stays third person over the shoulder with the bow still on the back (checked in the merge): a miss against the camera rule (third person, first person while the bow is drawn), and on a horse archer's steppe that is the main case. The toggle is opt-in (default is hold), and the weapon wheel can open on another weapon than the bow.
- *Evidence:* O/d-bow-foot.png, O/d-bow-mounted.png, O/p-panel-pause.png, X/80-bow-first-person.png, X/81-aim-setting.png, X/82-bow-latched-aim.png, X/83-bow-holstered.png, XL

**M10 Audio (coverage): 7** (coverage; the sound itself is ?) (opus 7, codex 7)

- *Strength:* Coverage is broad: synthesised music per place, time and fight (explore day, dusk and night, camp, valley, combat, boss, dungeon, gallop, storm, gold, victory, title) with dombra, kobyz, jaw harp and flute voices and a gait-driven ride layer, about 50 named SFX (surface steps, animal calls, wind, water, hits). In play the music switched from combat at the shrine to night exploration.
- *Weakness:* Coverage only; the sound itself is ? until Jake listens. Everything is procedural, with no recorded audio.
- *Evidence:* S/src/audio/music.ts, S/src/audio/audio.ts, S/src/audio/synth/, S/src/audio/ride.ts, M/trailer/README.md, XL

**M11 World systems, return: 7** (opus 7, codex 7)

- *Strength:* Day and night change spawns (stones wake at dusk), the high-camp storm changes rain, light and music, resting by the fire picks the hour, and story flags rewrite field spawns. After the end, Keep Riding leaves medals, tack, new board contracts, hoards, side quests, finds and vistas to chase.
- *Weakness:* The day is short enough to feel arbitrary, and the strongest shifts are tied to the chapter you follow. Beyond the bounty board there is no clear daily or repeatable hook, and the long repeat loop was sampled only lightly.
- *Evidence:* O/p-pitched.png, O/l-stones-night.png, O/p-ending.png, S/src/game/data/spawns.ts, X/24-map-landscape.png, X/63-aq-bulaq-midnight.png, X/66-stone-spearmen-night.png, X/104-high-camp-storm-bot.png, X/106-storm-walker-live.png

**M12 Verdict: 7** (opus 6, codex 7)

- *Strength:* Both reviewers would ride another zone built like this, for the horse: borrowing a mare, earning Tulpar, taming, climbing behind the Veil and bringing the camp up the switchbacks. The last fight pays it off by taking the rider from spear on foot to a mounted hit on the Khan.
- *Weakness:* Not for the combat: fights are easy or hidden in grass and crowds, the payoff meant working around prompts and trail snags, and the story's rush through short steps leaves little to master. The camp's recurring errands want more consequence.
- *Evidence:* The play logs, X/79-running-mount-paid.png, X/99-high-camp-arrival.png, X/119-khan-saddle-hit.png, O/p-khan-6.png

### A: Animated and detailed

**A1 Hero model: 7** (opus 6, codex 7)

- *Strength:* A clear Kazakh rider: long braid, fur kalpak with an owl-feather plume, long white coat, boots, belt and sash, readable at most play distances. Gear shows on the body: the Boar Spear visibly replaced the sabre.
- *Weakness:* The shapes are simple, with tube arms and mitten hands, very visible in the first-person bow view, and the face simplifies close up. On steep ground the lower coat and legs blend into grass and uneven shadow.
- *Evidence:* O/d-wheel.png, O/d-bow-foot.png, O/p-khan-5.png, X/35-wishing-elm.png, X/39-boar-spear-wolf.png, X/42-panlong-dusk.png

**A2 Hero motion: 5** (opus 5, codex 6)

- *Strength:* Walk, run, sprint, jump and the mounted seat at each gait read correctly, and the stride on the wide road shows acceleration. A jump clears the steps around the Lotus rocks.
- *Weakness:* Turns and stops are abrupt and the on-foot run is stiff. Rapid heading changes give small foot slides, and no landing or slope motion was seen.
- *Evidence:* O/p-climb.png, O/p-khan-5.png, O/l-explore.png, X/42-panlong-dusk.png, X/44-snow-lotus-dusk.png, X/45-lotus-rock-steps.png, XL

**A3 Combat animations: 5** (opus 5, codex 6)

- *Strength:* The sabre follows through at different heights from foot and saddle, Whirlwind draws a full circle, spear sweep and thrust have distinct poses, and there is an overhead axe raise. Hits show sparks, health loss and a brief slowdown.
- *Weakness:* Swings lack weight and hits get little reaction, so many land as numbers in the grass. Mounted assist sometimes lands a blow off the line the blade passed, and the mounted bow draw shows no bow in the hands.
- *Evidence:* O/p-khan-5.png, O/p-whirl.png, O/d-bow-mounted.png, X/13-yearling-mounted.png, X/33-wolf-whirlwind.png, X/85-raider-saddle-combat.png, M/clips/sabre-against-wolves.mp4

**A4 Enemy models: 6** (opus 6, codex 7)

- *Strength:* Families read as different shapes: wolves, belted raiders with lances, pale cats, tall stone spearmen, translucent ghost riders, and the Khan in red and gold on a golden horse.
- *Weakness:* Wolves and leopards are small and simple, raiders are re-coloured riders, and early wolf cousins and some rares change colour and scale more than silhouette. Grass, dark ground and camera height can reduce a creature to its label.
- *Evidence:* O/p-khan-2.png, O/p-khan-6.png, O/l-death.png, O/d-fight.png, X/35-wishing-elm.png, X/57-snow-leopard-night.png, X/66-stone-spearmen-night.png, M/combat/elite-ak-bars-d.jpg

**A5 Enemy animations: 6** (opus 5, codex 6)

- *Strength:* Foes telegraph, gallop and flee: wolves check and reposition, the leopard commits to a leap on the crag, the raider's long charge and the Balbal's slow wind-up give different openings, and the Khan rears and draws on the run.
- *Weakness:* Hit reactions and deaths are slight, the stone warriors stand stiff, and some chase-to-strike transitions are sudden. Warnings read in the open but not in a grass bank or at the camera edge.
- *Evidence:* O/p-khan-5.png, O/l-death.png, O/sheet-combat-d.jpg, X/35-wishing-elm.png, X/84-lotus-raiders.png, X/86-eyrie-ledge.png, X/66-stone-spearmen-night.png, XL

**A6 NPC models: 6** (opus 6, codex 6)

- *Strength:* Elders, herders, the trader and the smith have distinct robes, hats and props (Marat's staff, Sarybai's clothes) and read as people of the place at a distance.
- *Weakness:* A shared body sits underneath with plain, similar faces, and talk shots make the models look stiffer than their road silhouettes.
- *Evidence:* O/p-talk1.png, O/p-sarybai-talk.png, X/05-marat-dialogue.png, X/12-corral-wolves-approach.png, X/28-desktop-camp-hud.png

**A7 NPC animations: 5** (opus 5, codex 6)

- *Strength:* NPCs have talk cameras with idle and gesture; Marat turns to the ewe beside him, the smith moves between posts, and named riders cross the camp announcing events.
- *Weakness:* Most NPCs wait in place with few routines or reactions. The opening hands over story and gear through still poses and text, and short look turns and stance loops don't set one speaker apart from the next.
- *Evidence:* O/p-talk1.png, O/p-erbol.png, X/05-marat-dialogue.png, X/21-aq-bulaq-lane.png, X/29-camp-crowd.png, XL

**A8 Mounts and creatures: 8** (opus 7, codex 8)

- *Strength:* The horses are the zone's best assets: dappled coats, beaded bridles and saddle cloths, a readable walk, trot and canter, Tulpar's stride opening at full burst with the rider dropping into a gallop posture, and herds of about 100 running together. The eagle perches and follows.
- *Weakness:* Up close manes and tails are flat cards, the mare's shoulders and reins look stiff on a slow pivot, and herd detail falls off at distance. Foliage swallows wildlife shapes, and the media notes the eagle in flight was not shot.
- *Evidence:* O/d-wheel.png, O/p-herd-wild.png, O/p-tame1.png, O/d-bow-mounted.png, X/07-ford-drive.png, X/74-bronc-portrait.png, X/77-own-horse-gallop.png, M/clips/gallop-the-wolf-road.mp4

### U: UI and HUD

**U1 Title screen: 8** (opus 7, codex 8)

- *Strength:* A live 3D steppe scene, the rider and mare against the snow peaks, sits behind large cream lettering, a tagline and a clean RIDE OUT; it sets the tone and lifts straight into the same valley.
- *Weakness:* Plain beyond that: no save slots or settings on the card. The dim grade softens the snow and camp in portrait, and the credits and sound note are small.
- *Evidence:* O/p-title.png, X/02-title-portrait.png

**U2 Loading screen: 6** (opus 5, codex 8)

- *Strength:* A framed flat illustration of the road, yurts, smoke and a mounted figure under snow peaks, with Saule's line about the mounds and a brass progress diamond. It is finished, on style and laid out for portrait and landscape.
- *Weakness:* It is one fixed still and one line: no load stages, progress estimate or control tip, and nothing more to look at. The room's own source calls the still "a stand-in for form and place" until the painted hand is re-shot in the engine.
- *Evidence:* O/p-load-early.png, X/01-loading.png, S/src/ui/screen/loading.ts, S/src/ui/screen/still.ts

**U3 HUD: 5** (opus 6, codex 5)

- *Strength:* While exploring the HUD is light: a thin quest line at the top, the gait diamonds, a brass frame, consistent icons and a few context buttons that change for riding, foot, aim and boss; full health fades on desktop.
- *Weakness:* In fights and quest changes it piles up across the middle: a New Skill banner, two lines on the new goal, NPC subtitles, the horse line, HP, the quest and a prompt, all overlapping. In the flock fight the loot list and a wide dialogue box competed with target plates and the horse, and camp prompts stack.
- *Evidence:* O/p-wolves2b.png, O/p-khan-6.png, O/l-explore.png, X/16-summer-road-complete.png, X/19-flock-fight.png, X/28-desktop-camp-hud.png

**U4 Phone HUD: ?** (opus ?, codex ?)

- *Notes:* Emulated layout only. A floating stick and a fixed lower-right strike button in both orientations. Portrait: 5–6 thumb buttons plus flask and weapon diamonds, one large primary (about 170 px of 874). Landscape: the same slots, primary 78 px (about 19–21 % of 402), others 46–51 px; within the budget of seven.
- *Notes, continued:* Labels sit beside buttons (BURST, GUARD). The portrait balance strip crosses the rider, a landscape target plate crossed the strike button, the late vault offered eight right-side actions with the eagle, the "Get down" pill sits mid-right in landscape, and one portrait frame showed key glyphs (E, Q, Shift, LMB) before relayout. Touch feel is unmeasured.
- *Evidence:* O/p-khan-5.png, O/p-khan-6.png, O/l-explore.png, O/p-moveup-stuck.png, X/16-summer-road-complete.png, X/17-landscape-mounted.png, X/19-flock-fight.png, X/74-bronc-portrait.png, X/114-guardian-camera-squeeze.png

**U5 Desktop HUD: 6** (opus 6, codex 6)

- *Strength:* A key-labelled action bar (LMB, 1, RMB, Ctrl, Space, Q, F), boss bar, HP bar and minimap moved to the desktop edges; the rider sheet, bag and journal use the wider view. Tidy and the same system as the phone.
- *Weakness:* Not a full MMO HUD: a short context bar, key functions behind one menu, and no chat, party or buff row. In the saddle the bar and minimap vanish while exploring.
- *Evidence:* O/d-wheel.png, O/d-fight.png, O/d-explore.png, X/28-desktop-camp-hud.png, X/35-wishing-elm.png, X/25-character-desktop.png

**U6 Minimap: 5** (opus 5, codex 6)

- *Strength:* A painted minimap with roads, river, branching trails, the player arrow and a clock; quest diamonds and the personal pin are distinct, enough to orient at camp and the Crossroads.
- *Weakness:* It fades out under threat, just when you want the exit, and is missing in the saddle on desktop. Underground it still shows the surface, early its lower half is flat grey-green, and it shows no undiscovered places or enemies.
- *Evidence:* O/p-start-1.png, O/p-barrow-1.png, O/d-wheel.png, O/d-explore.png, X/24-map-landscape.png, X/41-crossroads.png, X/45-lotus-rock-steps.png

**U7 Zone map: 7** (opus 8, codex 7)

- *Strength:* A painted zone map with relief, roads, rivers and named places, a legend (quest, you, camp and people, dangers, vistas), tap-to-pin and a completion column. You can plan a route on it. (Single-zone room: zone map only, cap 8.)
- *Weakness:* In landscape the map is a square about 246 px across inside a much wider panel. Undiscovered places are not hinted and unexplored terrain is barely labelled, there is one pin at a time, and the camp's pins cluster.
- *Evidence:* O/d-panel-map.png, O/p-panel-map.png, X/24-map-landscape.png

**U8 Character, inventory: 7** (opus 7, codex 7)

- *Strength:* The Saddlebags have nine gear slots, a stats line and rarity-coloured items with clear icons; the sheet shows XP, equipment, derived stats and rider and horse tabs. A bought spear was equipped from the bag and showed on the rider outdoors.
- *Weakness:* No compare on hover: comparing new against equipped takes more than one view, and the first bag view shows no detail until you pick an item. Materials share the grid with gear.
- *Evidence:* O/d-panel-bag.png, O/p-panel-sheet.png, O/d-panel-sheet.png, X/25-character-desktop.png, X/26-bag-desktop.png, X/39-boar-spear-wolf.png

**U9 Quest HUD and log: 6** (opus 7, codex 6)

- *Strength:* The tracker gives chapter, step text, count and distance, with a quest mark in the world. The journal holds the objective, count and tracking beside Tales, Song and Lessons, which keep spoken plot and controls off the world view.
- *Weakness:* The next step is not always clear: "Here" at the start, a distance pointing at the Ford while Marat stood apart, the Rim line naming "the whole valley below" on a hillside, and the wolf step never says when the wounded target has left the grass or reset.
- *Evidence:* O/l-explore.png, O/p-panel-quests.png, O/p-climb.png, X/03-south-road-start.png, X/27-song-desktop.png, X/40-foot-target.png, XL

**U10 Chat and shop: 4** (opus 4, codex 5)

- *Strength:* Temirkhan's Buy and Sell tabs in the game's brass style make the purse and per-item prices easy to find; buying a spear and selling a fang both worked.
- *Weakness:* There is no chat UI at all: NPC lines are one-way subtitles in a feed that piles up old lines on desktop. The shop is reached only through dialogue, the landscape shop shows only a few rows, and every buy or sell needs a row selected first.
- *Evidence:* M/hud/shop-*.jpg, S/src/play/game.ts, X/22-shop-landscape.png, X/23-shop-sale.png, X/44-snow-lotus-dusk.png

**U11 Hints, no dev chrome: 6** (opus 6, codex 6)

- *Strength:* No debug chrome for players. Prompts are contextual, New Skill banners teach as you go, hints use the HUD's own icons, and the journal keeps the lessons.
- *Weakness:* Banners and prompts repeat and stack mid-screen; the Steppe Whirlwind lesson shared the opening stretch with Sarybai's speech and a live fight. "Click to look around" returns after every panel, and key glyphs appeared on the touch layout in one frame.
- *Evidence:* O/p-wolves2b.png, O/p-moveup-stuck.png, X/16-summer-road-complete.png, X/19-flock-fight.png, X/27-song-desktop.png, X/80-bow-first-person.png

### P: Polished, no slop

**P1 No placeholder: 6** (opus 6, codex 6)

- *Strength:* No grey boxes, grid floors or stand-in models: roads, felt yurts, the caparisoned horse, carved ring stones, the painted loading still and ornamental panels are all production art.
- *Weakness:* The flat-shaded block cliffs and big cliff faces, the one-texture barrow walls, the plain glowing columns for gates and finds, the forge stall's flat canopy and box counter, and the simpler basin pieces look unfinished beside the horse and camp.
- *Evidence:* O/d-fight.png, O/p-barrow-2.png, O/p-race1.png, X/01-loading.png, X/28-desktop-camp-hud.png, X/47-veil-basin.png, X/65-field-of-kings-night.png, M/golden/sky-meadow-herd-d.jpg

**P2 No slop: 6** (opus 6, codex 6)

- *Strength:* One style holds across camp, meadow, slope, people and horses, with paper-like brass screens and steppe details giving a sense of place from the main road inward.
- *Weakness:* The cliffs clash with the painted grass, quest-side benches and rock walls cut into flatter surfaces up close, and spoken text and banners over a live fight are a half-done corner.
- *Evidence:* O/d-fight.png, O/p-wolves2b.png, O/p-nogetdown.png, X/19-flock-fight.png, X/28-desktop-camp-hud.png, X/44-snow-lotus-dusk.png, X/47-veil-basin.png

**P3 360° polish: 5** (opus 5, codex 5)

- *Strength:* The camps, the gold chamber, the road views and the highest viewpoint hold up turning round, and grass, gravel, trees and landform hold from more than one route.
- *Weakness:* Turning on the passes shows box rocks and the camera clips into them; at the foot of the Veil the frame fills with spray or rock. The backs of near surfaces and broad mountainsides lack the care of the forward valley views.
- *Evidence:* O/p-moveup-stuck.png, O/l-leopard.png, B1/B3 lens, X/42-panlong-dusk.png, X/45-lotus-rock-steps.png, X/47-veil-basin.png, X/55-sleeping-sky-vista.png

**P4 Physics: 5** (opus 5, codex 5)

- *Strength:* No body stretched or passed through another in 104,842 bot frames, horse and rider sit together, the horse wades the river and climbs out, and foot climbing, ledge grabs and release work up the Veil.
- *Weakness:* The camera goes into cliffs and cave rock, the rider wedged on a Coiling Dragon cliff and at the Sky Meadow east edge (x 251.3, Rest then Unstuck to free), riders park against cliff lips and wet ground, and the barrow chasm costs 25 % HP per fall with no tell.
- *Evidence:* B1 stretch and bodies lines, B2, O/p-chasm.png, X/07-ford-drive.png, X/47-veil-basin.png, X/54-veil-climb.png, X/73-pause-unstuck.png, XL

**P5 Stability: 6** (opus 6, codex 6)

- *Strength:* No crash, page error or reload across about 1.5 hours of hand and bot play in each lane; saves loaded every time, and title, trade, climbing, death and wake all ran. Rest then Unstuck recovered a boundary stall.
- *Weakness:* "Taken on the run" stalled at night, the Mount prompt opened Marat's talk, "Sky Circuit" stole the dismount, and the bot blocked at the elder's prompt, on a cliff and at the east boundary; all went through by hand or Unstuck.
- *Evidence:* B1, B2, O/p-takenrun.png, O/p-nogetdown.png, X/05-marat-dialogue.png, X/67-fallen.png, X/68-wake-at-fire.png, X/73-pause-unstuck.png, XL

**P6 Frame rate: ?** (opus ?, codex ?)

- *Notes:* Headless notes only, no in-game perf overlay: an early 402×874 sample hit 29.99 fps at the 30 fps cap with 344 draw calls, about 2.27 M triangles and 288 MB JS heap; other polls read 20–30 fps at 402×874 and 1440×900.
- *Notes, continued:* The portrait Sky Meadow gallop sample fell to 21–23 fps at 303 calls, 1.83 M triangles and 272 MB heap. The phone's own frame rate, GPU memory and hitching are unmeasured.
- *Evidence:* X/15-yearling-pair-telegraph.png, X/77-own-horse-gallop.png, XL, opus status polls

**P7 Done check: 7** (opus 7, codex 7)

- *Strength:* All three parts were seen across the two lanes. A fresh level-1 save reached Altyn Khan's surface phase with no skips or boosts (hand fights, the room's bot for transit); the rider died to two level-11 spearmen and woke at the fire; and the Khan was beaten by hand from a save to a real "zone complete" card ("The steppe is quiet", stats, Keep Riding).
- *Weakness:* Neither lane saw one unbroken run: one went in segments from saves, and the other's browser closed in the last chase, so its kill and hand-in were checked in a staged level-20 debug launch.
- *Evidence:* O/p-ending.png, O/p-khan-7.png, B1, B3, X/67-fallen.png, X/68-wake-at-fire.png, X/117-altyn-khan-foot-fight.png, X/119-khan-saddle-hit.png, X/121-sarybai-ending-debug.png, X/122-ending-tally-debug.png, X/123-keep-riding-debug.png

## W9 timings

Both by hand on a fresh save, game clock, tool pauses out. A notice is something new to see or hear about; loot, chat and repeated toasts are left out.

Codex, 15:00 from Ride Out (one fight, talk or puzzle step counts as one interaction):

| Interval   | Notices  | Interactions | Set pieces | What happened          |
|------------|---------:|-------------:|-----------:|------------------------|
| 0:00–5:00  | 14 (21 s)|    9 (33 s)  |          1 | Marat, ford, sabre,    |
|            |          |              |            | kills, flock alert     |
| 5:00–10:00 | 10 (30 s)|    6 (50 s)  |          1 | Wolf Meadows, Elm,     |
|            |          |              |            | Panlong, Veil at 8:37  |
| 10:00–15:00| 10 (30 s)|    7 (43 s)  |      0 new | Veil climb, crags,     |
|            |          |              |            | fell, woke at the fire |
| Full 15:00 | 34 (26 s)|   22 (41 s)  |          2 | Longest gap about 85 s |

Opus, 15.5 min, portrait:

| Measure       | Value                                           |
|---------------|-------------------------------------------------|
| Notices       | 19 in 15.5 min, mean gap about 50 s             |
| Longest gap   | about 2.5 min (1:00–3:30, mounting the mare)    |
| Interactions  | about 15 (one a minute)                         |
| Set pieces    | ford drive (5:00), taming stampede (12:40),     |
|               | Sky Circuit race (14:00)                        |
| Level at 15   | 3 (codex: 2)                                    |

Merged reading: notices at or near the 20–40 s bar, interactions at about one per 40–60 s, a set piece every 5–8 minutes. The flow is uneven: a crowded first five minutes, then a dead stretch at the mount or the chapter-two wolf hunt. W9 stays 7.

## Top five strengths

1. The horse is the game. A lent mare has you herding sheep over a real ford inside three minutes; then taming a stallion out of a stampede of about 100, naming him, racing him, whistling him in, a 14.3 m/s Tulpar gallop and a running mount. The ending card names your horse.
2. Altyn Khan is a real finale. A Golden Key, a gold chamber where a sleeper wakes, then a gallop chase across the steppe to a mounted hit and a zone-complete card. Karabas, the Captain, the Storm Walker and the Guardian each hold their own beat.
3. Depth and distinct places: 16 chapters, 44 places, 38 enemies in seven families with rares and elites, 6 races, and a map that tracks it all. Ford, gold meadows, the Snow Lotus ravine, the Sky Grasslands, the crags and the barrow each ask a different way of moving.
4. Non-combat verbs and secrets that lead somewhere: herding, taming, races, pitching the yurt, and Behind the Veil, where following water opens a working basin puzzle, a 12-hold climb and a vista.
5. A coherent look and presentation: golden-hour skies, felt yurts and snow ranges, a live title scene, a painted loading still and brass panels that make the journey feel deliberately presented.

## Top ten gaps (ranked by what fixing them adds to W and M)

1. Combat has no teeth and hides in the grass (M7, M6, W4, A3). In band nobody dies (the bot went 0 deaths in about 50 minutes, a level-3 rider survived level 9–10 foes) and a flask heals 100 %. Grass hides wind-ups, wounded wolves flee and reset (4 to 38 HP), and patrols join fights past two attackers. Cap flask heals, make bands bite, expose the attack start, show the leash.
2. The opening stalls twice (W1, W9, M6). Start facing Marat, make mounting the lent mare instant, give "Here" a real target, add a beat when the corral fills, and bound the chapter-two wolf hunt so it can't drift into an 85 s to 2.5 min dead stretch.
3. Prompt priority (M4, M8, P5): make Mount dispatch Mount even with Marat in range, give "Get down" and "Pitch your yurt" a fixed slot no NPC or Sky Circuit prompt can take, and put Farewell before activities so a quick pick never starts a race.
4. The saddle bow misses the camera rule (third person, first person while the bow is drawn) (M9, A3): it stays third person with the bow on the back. Make the mounted draw first person with the bow in the hands, and make the right-click aim toggle the desktop default.
5. Camera and route snags (G4, P3, P4, W10): the camera goes into spray and rock behind the Veil, cuts off the Guardian, and fails the bot's lens check hundreds of times; riders wedge on a Coiling Dragon cliff and at the Sky Meadow east edge. Shorten the boom in tight spaces and smooth the snags.
6. "Taken on the run" (M8, P5): the horse comes at a walk (1.9 m/s on a slope) or stops 8 m off, so the step stalls at night; fix the approach and show the speed it needs.
7. Happenings on the ground (W11, W6): the flock attack has a timer and a fail branch but signals by chat line; one 15-minute run met no happening at all. Put the horn, the endangered lamb and the timeout in the world, and bring a timed raid or a bounty into the first session.
8. The HUD stacks mid-screen in fights (U3, U4, U6, U11): banners, subtitles, HP, quest and prompts overlap; a landscape target plate covered the strike button; the minimap fades under threat, vanishes in the saddle on desktop and shows the surface underground.
9. No chat and a thin desktop MMO HUD (U10, U5, M4): add a light chat icon with a badge and a log to review lines, and a fuller desktop bar.
10. Rock, barrow and stall art (G2, P1, P2, W10): replace the block cliffs, the one-texture barrow, the light-column gates and finds and the box forge stall; give the barrow chasm a tell and stop charging 25 % HP per fall.

## Fix first

- No P criterion scored 0–2.
- Broken: the Mount prompt opens Marat's small talk when he is in range (reproduced twice).
- Broken: "Taken on the run" stalls at night; the horse arrives at a walk or stops 8 m short and the prompt never shows.
- Broken: the Sky Circuit prompt replaces "Get down" near the race start, so you can't dismount there.
- Broken: dialogue lists activities before Farewell, so a quick pick starts a race or a courier ride.
- Broken: the camera goes fully inside rock or spray behind the Veil, hiding the rider and the puzzle.
- Broken: the Running Ground approach wedges at the east boundary (x 251.3) until Rest then Unstuck.
- Broken: landscape target and event marks cover the primary strike button.
- Broken: the minimap shows the surface while underground in the barrow.
- Broken: the barrow chasm gap has no tell and costs 25 % HP per fall.

## Disagreements

| Id | Opus | Codex | Merged | Settled by                         |
|----|-----:|------:|-------:|------------------------------------|
| U2 |    5 |     8 |      6 | Both captures and the source       |
| U4 |    ? |     ? |      ? | Rubric anchor: `?` for every lane  |
| P6 |    ? |     ? |      ? | Headless only; no phone measure    |

- **U2:** both captures (`O/p-load-early.png`, `X/01-loading.png`) show the same screen: a finished, on-style flat vector still of the valley in a brass frame, one line of Saule's song and a progress diamond. It is clean and well laid out, so 5 undersold it. But it is one fixed still and one line, with no load stages, estimate or tip, and the room's own `src/ui/screen/still.ts` calls the still "a stand-in for form and place". "Detailed, worth looking at" is only half met, so it gets 6. No play was needed.
- **U4, P6:** both drafts left these `?`, as the rubric asks (U4 is `?` for every lane; P6 needs a phone). Their emulated layout and headless perf numbers are merged into the notes.

No other criterion differed by 3 or more. Where they differed by 1–2, the merge kept the score the combined evidence best supports. Two cases needed a check. For M9, `O/d-bow-mounted.png` shows the mounted draw in third person with the bow on the back, so 6, not 7. For W11, codex played a timed flock attack with a fail branch that opus never met, so 7.

## Launch

The reviewers played a copy of this repo at `08bc26a` (`git archive`
into a scratch folder, an install there, then `npx vite` on a free
port), at 402x874 portrait with touch and on desktop.

## Verdict

Nalati is a real zone with a clear soul: the steppe on horseback. You borrow a mare, herd a flock over a ford, tame and name a stallion out of a stampede, race him, climb behind the Veil, move the clan up and down the mountain, and ride down a golden Khan for the finale. As a horse game it is at the bar in places and the content is deep. As an MMO zone it falls short on the fights. In band they are trivially easy with a flask that heals everything, and in the grass they are hard to read, so getting stronger rarely matters. Around them, the mounted bow misses the camera rule (third person, first person while the bow is drawn), the first minutes fumble the mount and the facing, prompts fight each other, the HUD stacks mid-fight, and the block cliffs and camera clipping show where the polish stops. Make combat bite and read, fix the saddle bow, the opening and the prompts, and finish the rocks, and it moves from decent to solid.

```json
{"zone": "Nalati", "side": "cleanroom", "sha": "08bc26a5523cfcd8e3a98497c584637227e9974e", "author": "merged", "scores": {"G1": 7, "G2": 6, "G3": 7, "G4": 5, "G5": 7, "G6": 6, "W1": 6, "W2": 8, "W3": 7, "W4": 7, "W5": 8, "W6": 7, "W7": 8, "W8": 7, "W9": 7, "W10": 6, "W11": 7, "W12": 8, "M1": 6, "M2": 5, "M3": 7, "M4": 6, "M5": 6, "M6": 6, "M7": 5, "M8": 7, "M9": 6, "M10": 7, "M11": 7, "M12": 7, "A1": 7, "A2": 5, "A3": 5, "A4": 6, "A5": 6, "A6": 6, "A7": 5, "A8": 8, "U1": 8, "U2": 6, "U3": 5, "U4": null, "U5": 6, "U6": 5, "U7": 7, "U8": 7, "U9": 6, "U10": 4, "U11": 6, "P1": 6, "P2": 6, "P3": 5, "P4": 5, "P5": 6, "P6": null, "P7": 7}, "opus": {"G1": 7, "G2": 6, "G3": 7, "G4": 5, "G5": 7, "G6": 6, "W1": 5, "W2": 8, "W3": 7, "W4": 7, "W5": 8, "W6": 6, "W7": 8, "W8": 6, "W9": 7, "W10": 6, "W11": 5, "W12": 8, "M1": 6, "M2": 6, "M3": 7, "M4": 6, "M5": 6, "M6": 6, "M7": 5, "M8": 7, "M9": 6, "M10": 7, "M11": 7, "M12": 6, "A1": 6, "A2": 5, "A3": 5, "A4": 6, "A5": 5, "A6": 6, "A7": 5, "A8": 7, "U1": 7, "U2": 5, "U3": 6, "U4": null, "U5": 6, "U6": 5, "U7": 8, "U8": 7, "U9": 7, "U10": 4, "U11": 6, "P1": 6, "P2": 6, "P3": 5, "P4": 5, "P5": 6, "P6": null, "P7": 7}, "codex": {"G1": 7, "G2": 7, "G3": 7, "G4": 6, "G5": 8, "G6": 7, "W1": 7, "W2": 8, "W3": 7, "W4": 7, "W5": 8, "W6": 7, "W7": 8, "W8": 8, "W9": 7, "W10": 6, "W11": 7, "W12": 8, "M1": 6, "M2": 5, "M3": 8, "M4": 6, "M5": 6, "M6": 6, "M7": 6, "M8": 7, "M9": 7, "M10": 7, "M11": 7, "M12": 7, "A1": 7, "A2": 6, "A3": 6, "A4": 7, "A5": 6, "A6": 6, "A7": 6, "A8": 8, "U1": 8, "U2": 8, "U3": 5, "U4": null, "U5": 6, "U6": 6, "U7": 7, "U8": 7, "U9": 6, "U10": 5, "U11": 6, "P1": 6, "P2": 6, "P3": 5, "P4": 5, "P5": 6, "P6": null, "P7": 7}, "notes": {"G1": {"s": "One stylised-realist look holds across the valley: low golden sun, pale snow on every horizon, white felt yurts with patterned bands and grass in broad painted strokes. The title's live 3D scene and the first view over the bridge to the peaks are a real wow, and the valley is recognisable from the title when you ride back into camp.", "w": "Up close it thins out. Cliffs are stacks of flat-shaded boxes, the barrow walls are one flat brick repeat, merchandise and terrain seams look simpler than the opening vista, and the glowing light columns for gates and finds read as debug markers.", "e": "O/p-title.png, O/p-start-1.png, O/p-sky-night.png, O/d-fight.png, O/p-barrow-1.png, O/sheet-golden-d.jpg, X/02-title-portrait.png, X/28-desktop-camp-hud.png, X/42-panlong-dusk.png"}, "G2": {"s": "Camps are well dressed (yurts, corrals, ribbon poles, fires, tack, named stalls), and the road carries flower drifts, stones of several sizes and track ruts. Saddle cloths and bridles have beadwork, and the trail turns from round open trees to dense spruce before the waterfall.", "w": "Rock and cliff faces are untextured low-poly blocks, the barrow repeats one material, and the forge stall is a flat red canopy over a plain box counter. The same bright ground scraps repeat across the valley floor, and long stretches of grass between places are bare.", "e": "O/d-explore.png, O/d-wheel.png, O/d-fight.png, O/p-barrow-2.png, O/l-explore.png, X/28-desktop-camp-hud.png, X/44-snow-lotus-dusk.png, X/47-veil-basin.png, M/golden/sky-meadow-herd-d.jpg"}, "G3": {"s": "A full day cycle runs with distinct dawn, golden, violet-night and storm skies; storm clouds mass over the valley before the storm chapter. Haze separates the hills, the warm valley turns blue in the Lotus shade, and the setting sun changes how grass, white coats and stone read. Shadows sit things on the ground.", "w": "The day is fast (about 08:50 to 22:00 in 16 minutes), so night lands mid first session and some night scenes go flat and murky. At dusk foliage goes very dark against a high-contrast sky, and broad low-detail tree and rock shadows show in the narrow valley.", "e": "O/p-wolves2a.png, O/p-sky-night.png, O/l-stones-night.png, O/p-khan-6.png, X/42-panlong-dusk.png, X/44-snow-lotus-dusk.png, X/50-lotus-night.png"}, "G4": {"s": "Authored views are framed well: the near bank with layered mountains and yurts, the ford with the snow peak, Panlong's road, the Snow Lotus entrance, the Rim of the Sky climb, the Khan's gold chamber and the talk cameras.", "w": "The start faces away from Marat, who stands behind the player. The follow camera pushes into yurt walls, cliffs and spray: the room's bot flagged lens failures on 249 of 104,842 and 637 of 77,366 frames, the whole Veil puzzle frame went into spray and then solid rock, and at the Guardian the camera showed floor and torch, then cut off the boss's upper body.", "e": "O/p-marat.png, O/p-wolf1.png, O/p-moveup-stuck.png, B1/B3 LENS FAIL lines, X/03-south-road-start.png, X/45-lotus-rock-steps.png, X/47-veil-basin.png, X/113-guardian-room.png, X/114-guardian-camera-squeeze.png"}, "G5": {"s": "Places read apart at a glance: the white shingle and reeds at the Künes ford, tall gold Wolf Meadows, the dark blue-green Snow Lotus ravine and waterfall road, the Sky Grasslands plateau, the leopard crags with a glacier lake, the burial mounds and the underground barrow. The rise to cliff and lake gives the valley an upper layer.", "w": "The lowland meadows (Wolf Meadows, Kokpar Field, Field of Kings) and some transition hills share the same green turf and dressing. The line where sprite grass gives way to low-detail distant forest shows from high routes, and the barrow interior is the weakest place.", "e": "O/d-panel-map.png, O/l-leopard.png, O/p-sky-night.png, O/p-barrow-1.png, O/sheet-golden-d.jpg, X/07-ford-drive.png, X/35-wishing-elm.png, X/44-snow-lotus-dusk.png, X/51-lotus-ridge.png"}, "G6": {"s": "The braided white water, spray, horse dust, hit arcs, red telegraph arcs, whirlwind sweep and warm fire feel native to the painted scene. The Storm Walker is a large translucent lightning giant, and a mounted sweep draws a clear damage line through nearby wolves.", "w": "Several effects hide what matters: the brightest rain strokes on Tengri's Table hid the giant being ridden toward, strike feedback can outshine the enemy, the waterfall goes nearly opaque from behind, and the flat gold columns for gates and finds hide the rider. Hit effects are light and some water reads as a flat ribbon.", "e": "O/p-whirl.png, O/p-race1.png, O/p-herd-wild.png, M/combat/boss-storm-walker-d.jpg, X/07-ford-drive.png, X/19-flock-fight.png, X/44-snow-lotus-dusk.png, X/106-storm-walker-live.png, M/features/lightning-d.jpg"}, "W1": {"s": "The hook is right for the zone: a lent mare, then driving 12 sheep over a real ford into a corral, with the assist keeping it easy. Talk cameras and a clean tracker carry the story, and one reviewer had chapter one done and level 2 inside 3:10.", "w": "Mounting the mare is the snag in both runs: the camera starts facing away from Marat, the tracker says only \"Here\", the mare wandered and the prompt flickered between Mount and Whistle (about 1.5 minutes), and the Mount prompt twice opened Marat's small talk instead. The ford approach needed course correction and the corral fills with no fanfare.", "e": "O/p-start-1.png, O/p-marat.png, O/p-mounted.png, O/p-herd1.png, O/p-corral-done.png, X/05-marat-dialogue.png, X/07-ford-drive.png, X/16-summer-road-complete.png, XL"}, "W2": {"s": "A big zone: 44 places, 16 story chapters, 14 side quests, 5 vistas, 15 raider hoards, 8 petroglyphs and 6 race medals, all tracked on the map. Both reviewers rode from the river floor through the grass, stone field and forest to the lake and high pasture, and the locked mound is a separate dungeon with rooms below the valley.", "w": "Much of it is spread thin across open grass, so depth comes as lists rather than dense pockets, and many areas have one dominant action at their edges. A return down the same road with another pack or marker feels thin between the big beats. Levels run to 20 rather than the brief's 15.", "e": "O/d-panel-map.png, O/p-panel-map.png, O/p-ending.png, X/07-ford-drive.png, X/35-wishing-elm.png, X/54-veil-climb.png, X/71-sky-meadow.png, X/64-barrow-exterior-night.png, M/zone/barrow-hall-of-the-forty-d.jpg, XL"}, "W3": {"s": "The main quest is a real 16-chapter story whose verbs change with its stakes: herding, defending the flock, taming and naming a stallion, a race, an eagle hunt, the bow, the Lotus road ambush, cutting mares loose, moving the camp up and down the mountain, a feast, then a barrow. The bot cleared every step to the Khan with 0 deaths, and the pelts contract used items already earned.", "w": "Steps are very short (many 5–30 s), so the story rushes, and the quest level often sits one above the player. Some labels omit the deciding condition (how fast a running mount must be), the early wolf steps and repeatable bounties share objectives, and neither reviewer played the side quests in full.", "e": "B1/B3 step tables, O/p-naming.png, O/p-pitched.png, O/p-panel-quests.png, X/16-summer-road-complete.png, X/27-song-desktop.png, X/79-running-mount-paid.png, X/89-cut-the-mares.png, X/99-high-camp-arrival.png, XL"}, "W4": {"s": "There are 38 enemies in seven families (wolves, boars, raiders, leopards, balbal stones, ghost riders, barrow wights), each with a rare and an elite, and they fight with different spacing: yearlings, Barymta riders, crag cats, Balbal spearmen and Kara Bek. Named foes (Kokzhal, Karabas, the Captain, Smoke-on-the-Rocks, Shora) sit at their own places and gates.", "w": "Early wolves stay level 1 for 8 minutes and die in 4–10 s. Foes hidden in tall grass by design are hard to read, and it is unclear which wolves belong to a quest. A higher patrol joined two lower fights, and some rares differ more in health and tint than silhouette.", "e": "O/l-rare.png, O/l-death.png, O/p-foot-wolf.png, S/src/game/data/spawns.ts, O/sheet-combat-d.jpg, X/35-wishing-elm.png, X/36-kokzhal-approach.png, X/86-eyrie-ledge.png, X/92-karabas-from-saddle.png, X/95-captain-of-watchers.png, X/101-kara-bek-pass.png, XL"}, "W5": {"s": "Altyn Khan is a set piece, played by hand by both: a Golden Key opens the door, a sleeper wakes in a gold chamber with a line of verse, then bursts out and flees on a golden horse, so phase 2 is a gallop chase ending in a mounted hit. Karabas, the Captain, Kara Bek, the Storm Walker and the Guardian each come at a distinct quest beat with their own arena or posture.", "w": "The Khan is easy (about 5 minutes and 2 flasks, a flask heals 100 %), and the chase sits at 59 % health until you catch him, which reads as a stall. Surface raiders and ghosts crowd the remount, and the Storm Walker's body repeatedly vanished in rain or at the edge of view.", "e": "O/p-khan-cine.png, O/p-khan-2.png, O/p-khan-5.png, O/p-khan-6.png, O/p-khan-gallop.png, B3, X/92-karabas-from-saddle.png, X/95-captain-of-watchers.png, X/111-storm-melee-phase.png, X/114-guardian-camera-squeeze.png, X/117-altyn-khan-foot-fight.png, X/119-khan-saddle-hit.png, XL"}, "W6": {"s": "Played reasons to fight differ: the flock attack on the corral, a free-roaming rare, the Lotus Ride ambush, the mares' picket line and Karabas, who waits until the last mares are freed. Raider passes play differently from wolves in grass, and the zone also has a bounty board, kokpar, raider hoards, a timed raider stampede and night spawns that change with story flags.", "w": "Several objectives still count bodies from a small shared wave, mounted passes can repeat while a fleeing wolf runs out of range, and extra patrols get into the space. Kokpar, the hoards and a full bounty were not played, and the room's own media notes kokpar was never won by its script.", "e": "X/19-flock-fight.png, X/36-kokzhal-approach.png, X/85-raider-saddle-combat.png, X/89-cut-the-mares.png, X/92-karabas-from-saddle.png, M/hud/bounty-board-*.jpg, S/src/game/data/spawns.ts, M/README.md, XL"}, "W7": {"s": "The heart of the zone, and it all worked: the sheep drive, wild-herd taming with a lean meter, staying on a bucking horse, naming the stallion, the 22-gate Sky Circuit race (bronze, 88.8 s), a courier ride (bronze, 51.7 s), draining the Veil basin, climbing twelve holds to a viewpoint, and pitching the yurt and resting by the fire. Each pays in story, treasure, progress or a view.", "w": "Races start from a prompt you can hit by accident, the horse stayed at a canter with sprint held, and gold (60 s) felt out of reach. The first drive's mare is slow to reverse, the stallion escapes a rushed approach, and a first throw sends you back into the herd.", "e": "O/p-herd1.png, O/p-tame1.png, O/p-naming.png, O/p-race1.png, O/p-move2.png, O/p-pitched.png, X/07-ford-drive.png, X/49-veil-puzzle.png, X/54-veil-climb.png, X/74-bronc-portrait.png, XL"}, "W8": {"s": "Following the water through Snow Lotus pays: a hidden way behind the cascade, a raider hoard and a working spout, channel and plug puzzle that opens a climb and a vista. The horse hints at nearby finds, \"Discovered\" toasts pay XP, vistas, petroglyphs and hoards are counted on the map, and rares drop named trophies (Smoke Leopard's Pelt, Captain's Stone Face).", "w": "Off the Veil, finds are thinner: one 15-minute run found no hoard or petroglyph by chance, and most rewards are a toast plus XP. The horse's head-turn text is vague enough to miss the first drop, and inside the Veil the camera hides the objects so labels do the work.", "e": "O/d-panel-bag.png, O/p-panel-map.png, O/p-wolf1.png, X/16-summer-road-complete.png, X/44-snow-lotus-dusk.png, X/47-veil-basin.png, X/49-veil-puzzle.png, XL"}, "W9": {"s": "Both timed runs land at or near the bar: one counted 34 notices in 15 minutes (one per 26 s) and 22 interactions (one per 41 s), the other 19 notices in 15.5 minutes (one per 50 s) and about one interaction a minute. Each saw two to three set pieces (ford drive, taming stampede, race, Behind the Veil), with the opening putting travel, work, reward and the first timed interruption close together.", "w": "Flow is uneven: the opening five minutes are crowded, then the mount friction (a 2.5-minute gap in one run) or the chapter-two wolf stall and the walk back to the Crossroads (about 85 s) leave dead stretches. Night falls about 10 minutes in and dims the climb.", "e": "W9 tables below, XL, X/16-summer-road-complete.png, X/47-veil-basin.png, X/70-opening-end.png"}, "W10": {"s": "Roads join the camps, passes and plateau, and the map draws them; the River Road, the Crossroads and Panlong give readable connections. The higher route has a proper foot ascent to a found vista, the mare climbs out of a deep crossing, and the camp moves up and down the mountain with the story.", "w": "The bot wedged against a cliff on the Coiling Dragon at 554 of 585 m in one run and hit its step watchdog there in the other. A wrong fork off the ford and a six-second hold against the Lotus rise made the rider look stuck, the Veil is navigated by prompt through spray, the barrow chasm has a gap with no tell (25 % HP per fall), and camp NPC prompts crowd out \"Get down\" and \"Pitch your yurt\".", "e": "O/p-moveup-stuck.png, B2, O/p-chasm.png, O/p-nogetdown.png, X/07-ford-drive.png, X/41-crossroads.png, X/47-veil-basin.png, X/54-veil-climb.png, X/97-coiling-dragon-recovery.png, XL"}, "W11": {"s": "A named rider announced the flock attack from outside the corral and it started without a quest from a standing giver. It has a timer and a fail branch: the timed failure showed at 3/4 and a later line reported a lamb lost. The source also has a timed raider stampede, a storm that masses before its chapter, and night spawns.", "w": "The clearest warning is a chat line, with little signal in the landscape, and the objective pushes killing four wolves while one fleeing wolf is hard to follow. In the other 15-minute run no timed happening fired at all, only the storm clouds.", "e": "X/17-landscape-mounted.png, X/19-flock-fight.png, X/27-song-desktop.png, X/44-snow-lotus-dusk.png, XL, O/p-wolves2a.png, S/src/game/data/spawns.ts (hap_stampede)"}, "W12": {"s": "The pillar is clear and played: the horse. You herd a flock over a real ford, take a sabre from the saddle, tame a stallion out of a stampede of about 100, name him, race him and ride down a golden Khan; the ending card names your horse. The hidden Veil ascent is a second distinct memory of the same valley.", "w": "Combat is not a pillar and feels bolted on beside the riding. The chapter-two hunt spends a long stretch on a grass legibility problem, so some of the best horseback play arrives only after an early slowdown.", "e": "O/p-tame1.png, O/p-naming.png, O/p-khan-6.png, O/p-ending.png, X/07-ford-drive.png, X/10-corral-run.png, X/16-summer-road-complete.png, X/54-veil-climb.png"}, "M1": {"s": "The camp trades, walks and talks around the player: the smith changes post, named riders cross the camp announcing events, horse herds graze and stampede, the clan moves camp with you, rivals ride the races, and a flock attack started while the player was away. NPC and horse lines tick in a corner.", "w": "There are no other players. Rider dialogue is ambient and one-way, most NPCs stand at their posts, and interaction is one talk card at a time.", "e": "O/p-herd-wild.png, O/d-explore.png, O/p-pitched.png, X/21-aq-bulaq-lane.png, X/29-camp-crowd.png, X/44-snow-lotus-dusk.png, XL"}, "M2": {"s": "Levels run 1–20, nameplates and the boss bar show foe levels, a level-6 raider read red to a level-2 rider, and level-10 stones clearly outclass a level-3 rider. Level, XP to next and thresholds show on the sheet and gear.", "w": "Quests, finds and story catch-up also pay XP, so kills alone don't drive levels; the opening level-up came with a quest reward. Early bands are flat (level 1 wolves for 8 minutes), the quest level leads the player by one, con colours are not obvious across the range, and no graduated giver colours were seen.", "e": "O/l-death.png, O/d-fight.png, B1 notes, X/16-summer-road-complete.png, X/25-character-desktop.png, X/30-board-desktop.png, X/42-panlong-dusk.png, XL"}, "M3": {"s": "Aq Bulaq has named people doing jobs: the elders, the healer's yurt, Temirkhan the smith and trader, a corral, a bounty board you walk up to, and a fire to rest by until dawn, midday, dusk or night. The camp is pitched again at the high camp, and both reviewers traded, talked and took a contract there.", "w": "Prompts for every NPC overlap at the camp and hide the one you want. Moving posts make finding interaction range finicky, and some stalls read as scenery until a person walks into range.", "e": "O/p-pitched.png, O/p-sarybai-talk.png, M/hud/shop-*.jpg, X/12-corral-wolves-approach.png, X/21-aq-bulaq-lane.png, X/22-shop-landscape.png, X/30-board-desktop.png, XL"}, "M4": {"s": "Accepting, tracking and handing in quests works; a board job tracked in the journal and paid for pelts already held. The smith bought a drop and sold a weapon in one visit, and dialogue offers the NPC's activities.", "w": "There is no player chat: the feed is ambient NPC lines with no compose or channels. The visible action and the one dispatched disagree near NPCs (Mount opened Marat's talk), and dialogue lists activities before Farewell, which twice started an unwanted ride.", "e": "O/p-talk1.png, O/p-move2.png, M/hud/shop-*.jpg, S/src/play/game.ts (chatWorld), X/22-shop-landscape.png, X/23-shop-sale.png, X/27-song-desktop.png, X/30-board-desktop.png, XL"}, "M5": {"s": "There is a currency (tenge, 419 by chapter 10), gear in nine slots with rarity-coloured names, trophies and materials. Wolves drop pelts and fangs that bounties use, a 30-tenge Boar Spear is a visibly different weapon, and reins, armour and saddles carry specific upgrade stats.", "w": "The sink is weak: one flask heals 100 % and neither reviewer needed to buy. A fang sells for one tenge, price tiers jump without useful steps between, and many bag items are vendor fodder with no clear use.", "e": "O/d-panel-bag.png, O/p-panel-bag.png, X/22-shop-landscape.png, X/23-shop-sale.png, X/26-bag-desktop.png, X/39-boar-spear-wolf.png, XL"}, "M6": {"s": "The first minutes go from bare-handed arrival to a mount, a sabre, three kills and a level-up; loot bought a new weapon and a contract used earned pelts. The loop holds from level 1 to 20 in about 52 minutes of game time.", "w": "Fights are easy enough that getting stronger rarely matters, so the loop is carried by story steps and herding rather than a tougher fight mastered. The chapter-two foot wolf stretch stalled the strength curve.", "e": "B1/B3 tables (0 deaths), X/16-summer-road-complete.png, X/23-shop-sale.png, X/39-boar-spear-wolf.png, X/40-foot-target.png, XL"}, "M7": {"s": "Mounted sabre passes and the whirlwind feel good and reward grouping; early fights teach timing with one wolf before a pair. Telegraph arcs and an off-screen warning exist, raider passes, the eyrie leap and the stone spearmen ask different responses, and the Khan's chase is the best fight.", "w": "In band it is too easy: the bot never died in about 50 minutes, a level-3 rider survived a level-9 rare and two level-10 stones, and a flask heals 100 %. Only far out of band (two level-11 spearmen against level 2) did it kill. Grass hides wind-ups, wounded wolves flee and reset (4 to 38 HP), and patrols joined two open-world fights past the two-attacker limit.", "e": "O/l-death2.png, O/p-whirl.png, O/p-khan-5.png, B1/B3, X/13-yearling-mounted.png, X/35-wishing-elm.png, X/67-fallen.png, X/85-raider-saddle-combat.png, X/86-eyrie-ledge.png, XL"}, "M8": {"s": "Riding is the best system: gaits with Burst and Ease, a whistle that brings the horse from 30 m in about 4 s, Tulpar reaching 14.3 m/s about 1.4 s after Burst with a lower gallop camera, mounting from 3–4 m, taming and gallop races. Climbing, ledge grabs and jumping on foot work.", "w": "Mounting is fiddly. The \"taken on the run\" step failed at night (the horse came at a walk, 1.9 m/s on a slope, or stopped 8 m off), the quest never says how fast he must come, the first mare can't gallop and turns slowly, and at the race start the Sky Circuit prompt replaces \"Get down\".", "e": "O/p-mounted.png, O/p-takenrun.png, O/p-whistle.png, O/p-nogetdown.png, X/07-ford-drive.png, X/54-veil-climb.png, X/77-own-horse-gallop.png, X/79-running-mount-paid.png, XL"}, "M9": {"s": "On foot, drawing the bow goes to true first person with arms and a crosshair, and a melee weapon swings the camera smoothly back over the shoulder. The settings have a right-click aim toggle, and with it on two right clicks latch and release aim.", "w": "In the saddle the drawn bow stays third person over the shoulder with the bow still on the back (checked in the merge): a miss against the camera rule (third person, first person while the bow is drawn), and on a horse archer's steppe that is the main case. The toggle is opt-in (default is hold), and the weapon wheel can open on another weapon than the bow.", "e": "O/d-bow-foot.png, O/d-bow-mounted.png, O/p-panel-pause.png, X/80-bow-first-person.png, X/81-aim-setting.png, X/82-bow-latched-aim.png, X/83-bow-holstered.png, XL"}, "M10": {"s": "Coverage is broad: synthesised music per place, time and fight (explore day, dusk and night, camp, valley, combat, boss, dungeon, gallop, storm, gold, victory, title) with dombra, kobyz, jaw harp and flute voices and a gait-driven ride layer, about 50 named SFX (surface steps, animal calls, wind, water, hits). In play the music switched from combat at the shrine to night exploration.", "w": "Coverage only; the sound itself is ? until Jake listens. Everything is procedural, with no recorded audio.", "e": "S/src/audio/music.ts, S/src/audio/audio.ts, S/src/audio/synth/, S/src/audio/ride.ts, M/trailer/README.md, XL"}, "M11": {"s": "Day and night change spawns (stones wake at dusk), the high-camp storm changes rain, light and music, resting by the fire picks the hour, and story flags rewrite field spawns. After the end, Keep Riding leaves medals, tack, new board contracts, hoards, side quests, finds and vistas to chase.", "w": "The day is short enough to feel arbitrary, and the strongest shifts are tied to the chapter you follow. Beyond the bounty board there is no clear daily or repeatable hook, and the long repeat loop was sampled only lightly.", "e": "O/p-pitched.png, O/l-stones-night.png, O/p-ending.png, S/src/game/data/spawns.ts, X/24-map-landscape.png, X/63-aq-bulaq-midnight.png, X/66-stone-spearmen-night.png, X/104-high-camp-storm-bot.png, X/106-storm-walker-live.png"}, "M12": {"s": "Both reviewers would ride another zone built like this, for the horse: borrowing a mare, earning Tulpar, taming, climbing behind the Veil and bringing the camp up the switchbacks. The last fight pays it off by taking the rider from spear on foot to a mounted hit on the Khan.", "w": "Not for the combat: fights are easy or hidden in grass and crowds, the payoff meant working around prompts and trail snags, and the story's rush through short steps leaves little to master. The camp's recurring errands want more consequence.", "e": "The play logs, X/79-running-mount-paid.png, X/99-high-camp-arrival.png, X/119-khan-saddle-hit.png, O/p-khan-6.png"}, "A1": {"s": "A clear Kazakh rider: long braid, fur kalpak with an owl-feather plume, long white coat, boots, belt and sash, readable at most play distances. Gear shows on the body: the Boar Spear visibly replaced the sabre.", "w": "The shapes are simple, with tube arms and mitten hands, very visible in the first-person bow view, and the face simplifies close up. On steep ground the lower coat and legs blend into grass and uneven shadow.", "e": "O/d-wheel.png, O/d-bow-foot.png, O/p-khan-5.png, X/35-wishing-elm.png, X/39-boar-spear-wolf.png, X/42-panlong-dusk.png"}, "A2": {"s": "Walk, run, sprint, jump and the mounted seat at each gait read correctly, and the stride on the wide road shows acceleration. A jump clears the steps around the Lotus rocks.", "w": "Turns and stops are abrupt and the on-foot run is stiff. Rapid heading changes give small foot slides, and no landing or slope motion was seen.", "e": "O/p-climb.png, O/p-khan-5.png, O/l-explore.png, X/42-panlong-dusk.png, X/44-snow-lotus-dusk.png, X/45-lotus-rock-steps.png, XL"}, "A3": {"s": "The sabre follows through at different heights from foot and saddle, Whirlwind draws a full circle, spear sweep and thrust have distinct poses, and there is an overhead axe raise. Hits show sparks, health loss and a brief slowdown.", "w": "Swings lack weight and hits get little reaction, so many land as numbers in the grass. Mounted assist sometimes lands a blow off the line the blade passed, and the mounted bow draw shows no bow in the hands.", "e": "O/p-khan-5.png, O/p-whirl.png, O/d-bow-mounted.png, X/13-yearling-mounted.png, X/33-wolf-whirlwind.png, X/85-raider-saddle-combat.png, M/clips/sabre-against-wolves.mp4"}, "A4": {"s": "Families read as different shapes: wolves, belted raiders with lances, pale cats, tall stone spearmen, translucent ghost riders, and the Khan in red and gold on a golden horse.", "w": "Wolves and leopards are small and simple, raiders are re-coloured riders, and early wolf cousins and some rares change colour and scale more than silhouette. Grass, dark ground and camera height can reduce a creature to its label.", "e": "O/p-khan-2.png, O/p-khan-6.png, O/l-death.png, O/d-fight.png, X/35-wishing-elm.png, X/57-snow-leopard-night.png, X/66-stone-spearmen-night.png, M/combat/elite-ak-bars-d.jpg"}, "A5": {"s": "Foes telegraph, gallop and flee: wolves check and reposition, the leopard commits to a leap on the crag, the raider's long charge and the Balbal's slow wind-up give different openings, and the Khan rears and draws on the run.", "w": "Hit reactions and deaths are slight, the stone warriors stand stiff, and some chase-to-strike transitions are sudden. Warnings read in the open but not in a grass bank or at the camera edge.", "e": "O/p-khan-5.png, O/l-death.png, O/sheet-combat-d.jpg, X/35-wishing-elm.png, X/84-lotus-raiders.png, X/86-eyrie-ledge.png, X/66-stone-spearmen-night.png, XL"}, "A6": {"s": "Elders, herders, the trader and the smith have distinct robes, hats and props (Marat's staff, Sarybai's clothes) and read as people of the place at a distance.", "w": "A shared body sits underneath with plain, similar faces, and talk shots make the models look stiffer than their road silhouettes.", "e": "O/p-talk1.png, O/p-sarybai-talk.png, X/05-marat-dialogue.png, X/12-corral-wolves-approach.png, X/28-desktop-camp-hud.png"}, "A7": {"s": "NPCs have talk cameras with idle and gesture; Marat turns to the ewe beside him, the smith moves between posts, and named riders cross the camp announcing events.", "w": "Most NPCs wait in place with few routines or reactions. The opening hands over story and gear through still poses and text, and short look turns and stance loops don't set one speaker apart from the next.", "e": "O/p-talk1.png, O/p-erbol.png, X/05-marat-dialogue.png, X/21-aq-bulaq-lane.png, X/29-camp-crowd.png, XL"}, "A8": {"s": "The horses are the zone's best assets: dappled coats, beaded bridles and saddle cloths, a readable walk, trot and canter, Tulpar's stride opening at full burst with the rider dropping into a gallop posture, and herds of about 100 running together. The eagle perches and follows.", "w": "Up close manes and tails are flat cards, the mare's shoulders and reins look stiff on a slow pivot, and herd detail falls off at distance. Foliage swallows wildlife shapes, and the media notes the eagle in flight was not shot.", "e": "O/d-wheel.png, O/p-herd-wild.png, O/p-tame1.png, O/d-bow-mounted.png, X/07-ford-drive.png, X/74-bronc-portrait.png, X/77-own-horse-gallop.png, M/clips/gallop-the-wolf-road.mp4"}, "U1": {"s": "A live 3D steppe scene, the rider and mare against the snow peaks, sits behind large cream lettering, a tagline and a clean RIDE OUT; it sets the tone and lifts straight into the same valley.", "w": "Plain beyond that: no save slots or settings on the card. The dim grade softens the snow and camp in portrait, and the credits and sound note are small.", "e": "O/p-title.png, X/02-title-portrait.png"}, "U2": {"s": "A framed flat illustration of the road, yurts, smoke and a mounted figure under snow peaks, with Saule's line about the mounds and a brass progress diamond. It is finished, on style and laid out for portrait and landscape.", "w": "It is one fixed still and one line: no load stages, progress estimate or control tip, and nothing more to look at. The room's own source calls the still \"a stand-in for form and place\" until the painted hand is re-shot in the engine.", "e": "O/p-load-early.png, X/01-loading.png, S/src/ui/screen/loading.ts, S/src/ui/screen/still.ts"}, "U3": {"s": "While exploring the HUD is light: a thin quest line at the top, the gait diamonds, a brass frame, consistent icons and a few context buttons that change for riding, foot, aim and boss; full health fades on desktop.", "w": "In fights and quest changes it piles up across the middle: a New Skill banner, two lines on the new goal, NPC subtitles, the horse line, HP, the quest and a prompt, all overlapping. In the flock fight the loot list and a wide dialogue box competed with target plates and the horse, and camp prompts stack.", "e": "O/p-wolves2b.png, O/p-khan-6.png, O/l-explore.png, X/16-summer-road-complete.png, X/19-flock-fight.png, X/28-desktop-camp-hud.png"}, "U4": {"s": "Emulated layout only. A floating stick and a fixed lower-right strike button in both orientations. Portrait: 5–6 thumb buttons plus flask and weapon diamonds, one large primary (about 170 px of 874). Landscape: the same slots, primary 78 px (about 19–21 % of 402), others 46–51 px; within the budget of seven.", "w": "Labels sit beside buttons (BURST, GUARD). The portrait balance strip crosses the rider, a landscape target plate crossed the strike button, the late vault offered eight right-side actions with the eagle, the \"Get down\" pill sits mid-right in landscape, and one portrait frame showed key glyphs (E, Q, Shift, LMB) before relayout. Touch feel is unmeasured.", "e": "O/p-khan-5.png, O/p-khan-6.png, O/l-explore.png, O/p-moveup-stuck.png, X/16-summer-road-complete.png, X/17-landscape-mounted.png, X/19-flock-fight.png, X/74-bronc-portrait.png, X/114-guardian-camera-squeeze.png"}, "U5": {"s": "A key-labelled action bar (LMB, 1, RMB, Ctrl, Space, Q, F), boss bar, HP bar and minimap moved to the desktop edges; the rider sheet, bag and journal use the wider view. Tidy and the same system as the phone.", "w": "Not a full MMO HUD: a short context bar, key functions behind one menu, and no chat, party or buff row. In the saddle the bar and minimap vanish while exploring.", "e": "O/d-wheel.png, O/d-fight.png, O/d-explore.png, X/28-desktop-camp-hud.png, X/35-wishing-elm.png, X/25-character-desktop.png"}, "U6": {"s": "A painted minimap with roads, river, branching trails, the player arrow and a clock; quest diamonds and the personal pin are distinct, enough to orient at camp and the Crossroads.", "w": "It fades out under threat, just when you want the exit, and is missing in the saddle on desktop. Underground it still shows the surface, early its lower half is flat grey-green, and it shows no undiscovered places or enemies.", "e": "O/p-start-1.png, O/p-barrow-1.png, O/d-wheel.png, O/d-explore.png, X/24-map-landscape.png, X/41-crossroads.png, X/45-lotus-rock-steps.png"}, "U7": {"s": "A painted zone map with relief, roads, rivers and named places, a legend (quest, you, camp and people, dangers, vistas), tap-to-pin and a completion column. You can plan a route on it. (Single-zone room: zone map only, cap 8.)", "w": "In landscape the map is a square about 246 px across inside a much wider panel. Undiscovered places are not hinted and unexplored terrain is barely labelled, there is one pin at a time, and the camp's pins cluster.", "e": "O/d-panel-map.png, O/p-panel-map.png, X/24-map-landscape.png"}, "U8": {"s": "The Saddlebags have nine gear slots, a stats line and rarity-coloured items with clear icons; the sheet shows XP, equipment, derived stats and rider and horse tabs. A bought spear was equipped from the bag and showed on the rider outdoors.", "w": "No compare on hover: comparing new against equipped takes more than one view, and the first bag view shows no detail until you pick an item. Materials share the grid with gear.", "e": "O/d-panel-bag.png, O/p-panel-sheet.png, O/d-panel-sheet.png, X/25-character-desktop.png, X/26-bag-desktop.png, X/39-boar-spear-wolf.png"}, "U9": {"s": "The tracker gives chapter, step text, count and distance, with a quest mark in the world. The journal holds the objective, count and tracking beside Tales, Song and Lessons, which keep spoken plot and controls off the world view.", "w": "The next step is not always clear: \"Here\" at the start, a distance pointing at the Ford while Marat stood apart, the Rim line naming \"the whole valley below\" on a hillside, and the wolf step never says when the wounded target has left the grass or reset.", "e": "O/l-explore.png, O/p-panel-quests.png, O/p-climb.png, X/03-south-road-start.png, X/27-song-desktop.png, X/40-foot-target.png, XL"}, "U10": {"s": "Temirkhan's Buy and Sell tabs in the game's brass style make the purse and per-item prices easy to find; buying a spear and selling a fang both worked.", "w": "There is no chat UI at all: NPC lines are one-way subtitles in a feed that piles up old lines on desktop. The shop is reached only through dialogue, the landscape shop shows only a few rows, and every buy or sell needs a row selected first.", "e": "M/hud/shop-*.jpg, S/src/play/game.ts, X/22-shop-landscape.png, X/23-shop-sale.png, X/44-snow-lotus-dusk.png"}, "U11": {"s": "No debug chrome for players. Prompts are contextual, New Skill banners teach as you go, hints use the HUD's own icons, and the journal keeps the lessons.", "w": "Banners and prompts repeat and stack mid-screen; the Steppe Whirlwind lesson shared the opening stretch with Sarybai's speech and a live fight. \"Click to look around\" returns after every panel, and key glyphs appeared on the touch layout in one frame.", "e": "O/p-wolves2b.png, O/p-moveup-stuck.png, X/16-summer-road-complete.png, X/19-flock-fight.png, X/27-song-desktop.png, X/80-bow-first-person.png"}, "P1": {"s": "No grey boxes, grid floors or stand-in models: roads, felt yurts, the caparisoned horse, carved ring stones, the painted loading still and ornamental panels are all production art.", "w": "The flat-shaded block cliffs and big cliff faces, the one-texture barrow walls, the plain glowing columns for gates and finds, the forge stall's flat canopy and box counter, and the simpler basin pieces look unfinished beside the horse and camp.", "e": "O/d-fight.png, O/p-barrow-2.png, O/p-race1.png, X/01-loading.png, X/28-desktop-camp-hud.png, X/47-veil-basin.png, X/65-field-of-kings-night.png, M/golden/sky-meadow-herd-d.jpg"}, "P2": {"s": "One style holds across camp, meadow, slope, people and horses, with paper-like brass screens and steppe details giving a sense of place from the main road inward.", "w": "The cliffs clash with the painted grass, quest-side benches and rock walls cut into flatter surfaces up close, and spoken text and banners over a live fight are a half-done corner.", "e": "O/d-fight.png, O/p-wolves2b.png, O/p-nogetdown.png, X/19-flock-fight.png, X/28-desktop-camp-hud.png, X/44-snow-lotus-dusk.png, X/47-veil-basin.png"}, "P3": {"s": "The camps, the gold chamber, the road views and the highest viewpoint hold up turning round, and grass, gravel, trees and landform hold from more than one route.", "w": "Turning on the passes shows box rocks and the camera clips into them; at the foot of the Veil the frame fills with spray or rock. The backs of near surfaces and broad mountainsides lack the care of the forward valley views.", "e": "O/p-moveup-stuck.png, O/l-leopard.png, B1/B3 lens, X/42-panlong-dusk.png, X/45-lotus-rock-steps.png, X/47-veil-basin.png, X/55-sleeping-sky-vista.png"}, "P4": {"s": "No body stretched or passed through another in 104,842 bot frames, horse and rider sit together, the horse wades the river and climbs out, and foot climbing, ledge grabs and release work up the Veil.", "w": "The camera goes into cliffs and cave rock, the rider wedged on a Coiling Dragon cliff and at the Sky Meadow east edge (x 251.3, Rest then Unstuck to free), riders park against cliff lips and wet ground, and the barrow chasm costs 25 % HP per fall with no tell.", "e": "B1 stretch and bodies lines, B2, O/p-chasm.png, X/07-ford-drive.png, X/47-veil-basin.png, X/54-veil-climb.png, X/73-pause-unstuck.png, XL"}, "P5": {"s": "No crash, page error or reload across about 1.5 hours of hand and bot play in each lane; saves loaded every time, and title, trade, climbing, death and wake all ran. Rest then Unstuck recovered a boundary stall.", "w": "\"Taken on the run\" stalled at night, the Mount prompt opened Marat's talk, \"Sky Circuit\" stole the dismount, and the bot blocked at the elder's prompt, on a cliff and at the east boundary; all went through by hand or Unstuck.", "e": "B1, B2, O/p-takenrun.png, O/p-nogetdown.png, X/05-marat-dialogue.png, X/67-fallen.png, X/68-wake-at-fire.png, X/73-pause-unstuck.png, XL"}, "P6": {"s": "Headless notes only, no in-game perf overlay: an early 402×874 sample hit 29.99 fps at the 30 fps cap with 344 draw calls, about 2.27 M triangles and 288 MB JS heap; other polls read 20–30 fps at 402×874 and 1440×900.", "w": "The portrait Sky Meadow gallop sample fell to 21–23 fps at 303 calls, 1.83 M triangles and 272 MB heap. The phone's own frame rate, GPU memory and hitching are unmeasured.", "e": "X/15-yearling-pair-telegraph.png, X/77-own-horse-gallop.png, XL, opus status polls"}, "P7": {"s": "All three parts were seen across the two lanes. A fresh level-1 save reached Altyn Khan's surface phase with no skips or boosts (hand fights, the room's bot for transit); the rider died to two level-11 spearmen and woke at the fire; and the Khan was beaten by hand from a save to a real \"zone complete\" card (\"The steppe is quiet\", stats, Keep Riding).", "w": "Neither lane saw one unbroken run: one went in segments from saves, and the other's browser closed in the last chase, so its kill and hand-in were checked in a staged level-20 debug launch.", "e": "O/p-ending.png, O/p-khan-7.png, B1, B3, X/67-fallen.png, X/68-wake-at-fire.png, X/117-altyn-khan-foot-fight.png, X/119-khan-saddle-hit.png, X/121-sarybai-ending-debug.png, X/122-ending-tally-debug.png, X/123-keep-riding-debug.png"}}, "verdict": "Nalati is a real zone with a clear soul: the steppe on horseback. You borrow a mare, herd a flock over a ford, tame and name a stallion out of a stampede, race him, climb behind the Veil, move the clan up and down the mountain, and ride down a golden Khan for the finale. As a horse game it is at the bar in places and the content is deep. As an MMO zone it falls short on the fights. In band they are trivially easy with a flask that heals everything, and in the grass they are hard to read, so getting stronger rarely matters. Around them, the mounted bow misses the camera rule (third person, first person while the bow is drawn), the first minutes fumble the mount and the facing, prompts fight each other, the HUD stacks mid-fight, and the block cliffs and camera clipping show where the polish stops. Make combat bite and read, fix the saddle bow, the opening and the prompts, and finish the rocks, and it moves from decent to solid.", "top_strengths": ["The horse is the game. A lent mare has you herding sheep over a real ford inside three minutes; then taming a stallion out of a stampede of about 100, naming him, racing him, whistling him in, a 14.3 m/s Tulpar gallop and a running mount. The ending card names your horse.", "Altyn Khan is a real finale. A Golden Key, a gold chamber where a sleeper wakes, then a gallop chase across the steppe to a mounted hit and a zone-complete card. Karabas, the Captain, the Storm Walker and the Guardian each hold their own beat.", "Depth and distinct places: 16 chapters, 44 places, 38 enemies in seven families with rares and elites, 6 races, and a map that tracks it all. Ford, gold meadows, the Snow Lotus ravine, the Sky Grasslands, the crags and the barrow each ask a different way of moving.", "Non-combat verbs and secrets that lead somewhere: herding, taming, races, pitching the yurt, and Behind the Veil, where following water opens a working basin puzzle, a 12-hold climb and a vista.", "A coherent look and presentation: golden-hour skies, felt yurts and snow ranges, a live title scene, a painted loading still and brass panels that make the journey feel deliberately presented."], "top_gaps": ["Combat has no teeth and hides in the grass (M7, M6, W4, A3). In band nobody dies (the bot went 0 deaths in about 50 minutes, a level-3 rider survived level 9–10 foes) and a flask heals 100 %. Grass hides wind-ups, wounded wolves flee and reset (4 to 38 HP), and patrols join fights past two attackers. Cap flask heals, make bands bite, expose the attack start, show the leash.", "The opening stalls twice (W1, W9, M6). Start facing Marat, make mounting the lent mare instant, give \"Here\" a real target, add a beat when the corral fills, and bound the chapter-two wolf hunt so it can't drift into an 85 s to 2.5 min dead stretch.", "Prompt priority (M4, M8, P5): make Mount dispatch Mount even with Marat in range, give \"Get down\" and \"Pitch your yurt\" a fixed slot no NPC or Sky Circuit prompt can take, and put Farewell before activities so a quick pick never starts a race.", "The saddle bow misses the camera rule (third person, first person while the bow is drawn) (M9, A3): it stays third person with the bow on the back. Make the mounted draw first person with the bow in the hands, and make the right-click aim toggle the desktop default.", "Camera and route snags (G4, P3, P4, W10): the camera goes into spray and rock behind the Veil, cuts off the Guardian, and fails the bot's lens check hundreds of times; riders wedge on a Coiling Dragon cliff and at the Sky Meadow east edge. Shorten the boom in tight spaces and smooth the snags.", "\"Taken on the run\" (M8, P5): the horse comes at a walk (1.9 m/s on a slope) or stops 8 m off, so the step stalls at night; fix the approach and show the speed it needs.", "Happenings on the ground (W11, W6): the flock attack has a timer and a fail branch but signals by chat line; one 15-minute run met no happening at all. Put the horn, the endangered lamb and the timeout in the world, and bring a timed raid or a bounty into the first session.", "The HUD stacks mid-screen in fights (U3, U4, U6, U11): banners, subtitles, HP, quest and prompts overlap; a landscape target plate covered the strike button; the minimap fades under threat, vanishes in the saddle on desktop and shows the surface underground.", "No chat and a thin desktop MMO HUD (U10, U5, M4): add a light chat icon with a badge and a log to review lines, and a fuller desktop bar.", "Rock, barrow and stall art (G2, P1, P2, W10): replace the block cliffs, the one-texture barrow, the light-column gates and finds and the box forge stall; give the barrow chasm a tell and stop charging 25 % HP per fall."], "fix_first": ["No P criterion scored 0–2.", "Broken: the Mount prompt opens Marat's small talk when he is in range (reproduced twice).", "Broken: \"Taken on the run\" stalls at night; the horse arrives at a walk or stops 8 m short and the prompt never shows.", "Broken: the Sky Circuit prompt replaces \"Get down\" near the race start, so you can't dismount there.", "Broken: dialogue lists activities before Farewell, so a quick pick starts a race or a courier ride.", "Broken: the camera goes fully inside rock or spray behind the Veil, hiding the rider and the puzzle.", "Broken: the Running Ground approach wedges at the east boundary (x 251.3) until Rest then Unstuck.", "Broken: landscape target and event marks cover the primary strike button.", "Broken: the minimap shows the surface while underground in the barrow.", "Broken: the barrow chasm gap has no tell and costs 25 % HP per fall."]}
```
