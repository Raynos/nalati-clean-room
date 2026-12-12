# Feel, Not Pixels, Lifts Nalati Past 7

A 9.5 Nalati will not come from more rounds of the loop that produced its 6.2. Across 16 clean-room reviews and **864 merged scores, no criterion has ever scored above 8**, the best room peaked at **7.14**, and the review-and-borrow programme is built to converge on 7 ([RUBRIC.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/RUBRIC.md), [BRIEF-WRITER.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/BRIEF-WRITER.md)). Rooms climb by adding missing systems, then stall on the rows judged in a played moment: camera framing, collision, fair fights, close-up figures and a quiet HUD. Agents fix these poorly, and each fresh blind reviewer finds a new one. The best shipped games pull ahead of 7-level games on the same felt qualities. GTA VI (Metacritic 98 to 99) is praised for "kinetic density" and NPCs that react. The 2026 Ocarina of Time remake (95) lost its points on an empty Hyrule Field, clunky horse controls and "creepy" faces ([Wikipedia: GTA VI](https://en.wikipedia.org/wiki/Grand_Theft_Auto_VI), [Wikipedia: OoT 2026](https://en.wikipedia.org/wiki/The_Legend_of_Zelda:_Ocarina_of_Time_(2026_video_game))). Builders posting Fable 5.2 work on X agree that the loop matters more than the model. The loop has a target picture, a judge that sees only renders, a small scope built densely, and above all a human who plays every build and names what feels wrong: "taste, said out loud, over and over" ([Orrow, @jsnnsa](https://x.com/jsnnsa/status/2128957518655180985)). For Nalati that means a different process:
- an evaluator calibrated to the owner and to clips from shipped games;
- one 60 m "beautiful corner" brought up to the bar before the rest of the zone;
- a hard pass mark on every row instead of an average over 56 rows;
- feel measured as per-tick data;
- short owner sessions on a real iPhone for touch, frame rate and sound, which the current method can never score.

Graphics is one sixth of the score, and the evidence puts most of the gap elsewhere. Inside graphics, the wins come from light, atmosphere and real geometry on WebGL. Blender is kept for the horse, rider, wolf, eagle and gold boss, run as scripted and measured build steps. Before any build, the owner has to say what a 9 means on each row. No written anchor for a 9 exists, and three rows (touch, device frame rate and sound) cannot be scored at all under today's method.

## No room has scored above 8 on any row, and the loop aims at 7

### What the rubric asks for

The rubric has **56 criteria in six equally weighted groups**: Graphics (G), Zone and content (W), MMO (M), Animation (A), UI and HUD (U) and Polish (P). Each criterion is scored 0 to 10 against six generic bands. The top band, 9 to 10, is a single line: "Nailed it: its own style fully realised and detailed" ([RUBRIC.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/RUBRIC.md)). The bar is a nailed style, not photoreal AAA. The owner's own ruling named Wind Waker and Mario Odyssey and added *"No junk / no trash / no half assing / no placeholder / no broken stuff"*.

Several rows set measurable targets:
- W9 asks for "a notice per 20–40 s, an interaction per 1–2 min, a set piece per 5–15 min".
- M7 asks for "at most 2 attackers, telegraphs, off-screen warnings".
- M9 encodes the camera rule: third person, first person when a ranged weapon is drawn.
- U3 to U5 carry the only per-row numbered anchor: "a 7 or more needs most of these". The list is at most seven thumb buttons, a primary button about 18% of landscape height, 44 pt minimums, and nothing in the centre band but prompts, combat text, crosshair and waypoint.

**No criterion has a written anchor for a 9 or 10.** A reviewer has nothing that says what "more than working" looks like on a systems row such as M4, "accept, track, turn in, talk, buy, sell".

### How reviewers play, and what they can never credit

Each review is two blind AI lanes (Opus 5.5 and Codex) plus an Opus merger. The lanes play in headless Chrome at 402×874, 874×402 and 1440×900. They play the first 15 minutes by hand and let the room's bot do the walks between fights ([REVIEWER-BRIEF.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/REVIEWER-BRIEF.md)). They cannot hear, cannot touch a phone and cannot measure the device's frame rate. As a result:
- **U4 (phone HUD) and P6 (frame rate) are `?` in all 20 merged reviews.**
- M10 (audio) scores only the coverage the code shows.
- Any W or M row that was not played is capped at 6.
- U7 (maps) is capped at 8 in a zone with no world beyond it.

A `?` drops out of the average ([board/rollup.py](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/board/rollup.py)). The 54 scored rows therefore carry the whole target. For the U group alone to reach 9.5 with U7 capped at 8, the other nine scored U rows must average 9.67. Headless phone captures also have a trap: a headless browser has no coarse pointer, so "phone" shots ran the desktop tier until `?tier=phone` was forced ([pine-lanes.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/remaster-audit/review-2026-12-04/pine-lanes.md)).

### The record so far

| Fact (all 16 clean-room reviews)               | Value               |
|------------------------------------------------|---------------------|
| Merged scores of 9 or 10                       | 0 of 864            |
| Best overall                                   | 7.14 (Cratefall R2) |
| Rows never above 7                             | 16                  |
| Rows never above 6                             | W10, P4             |
| Rows at 7 or 8 in the top reviews              | 42 to 43 of 54      |
| Opus/Codex pairs within 1 point                | 84%                 |
| Splits where the merger kept the lower score   | 308, against 114    |

Sources: the JSON of every merged review, summarised in [CATALOGUE.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/CATALOGUE.md).

Nalati R1 already ties the best score any room has had on 12 rows: W2, W3, W4, W5, W10, W12, M3, M10, U1, U9, P5 and P7. On those rows the only way up is a score nobody has given yet. The lone raw 9 in the saga, Opus's W12 for Mossgate R2 ("you carry a flame, light the fires, and wake a sketched world into colour"), was merged down to 8 ([mossgate-r2/opus.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-mossgate-r2/opus.md)).

### Why rooms stall near 7

The stall has a clear shape. Between rounds, **the biggest movers were rows fixed by adding something missing**:
- the loading screen, U2, up 4.2 on average;
- chat, U10, up 2.6;
- simulated adventurers, M1, up 2.4;
- systems that work, M4, up 1.8.

**Rows judged by how something feels in play barely moved**. M10, A3, A8, U9, P1, P2 and P7 each moved by 0.2 or less. Once a room nears 7, rounds trade +1s for −1s:
- Cratefall went 7.07, then 7.14, then 7.02.
- Mossgate fell from 7.07 to 6.94 after a 912-commit remaster.
- Cratefall R2 to R3 had 7 rows up and 15 down ([zone-review PLAN](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/2026-11-30-opus-zone-review-PLAN.md)).

The merged verdicts name the same faults again and again. Cratefall R2 is held back by "polish at the seams: colliders that stop you dead at decision points ..., a camera that fills with walls and cannot frame the Titan". For Brasscap R2 it is "how it feels from moment to moment: the camera lives inside the scenery, the drifter and his horse snag on porches and fences" ([cratefall-r2](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-cratefall-r2/REVIEW.md), [brasscap-r2](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-brasscap-r2/REVIEW.md)). A single flaw that can be repeated in play caps every row it touches. Mossgate's polish group fell to 6.0 on a gate bypass that had already been flagged a round earlier.

Two more forces hold scores down. The first is noise: the merger keeps the lower score in most splits. Codex scores 0.42 higher than Opus, mostly by citing curated media frames (586 citations against Opus's 79), so **a high G or A score has to come from the played view at phone size, not from the media library** ([zone-review PLAN, ZR17](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/2026-11-30-opus-zone-review-PLAN.md)).

The second is that the programme is built to stop at 7. Its rules:
- Brief writers pick borrows "toward 7 out of 10".
- They must not spend a borrow on rows already at 7.
- They borrow from rooms that peak at 8.
- They are warned that "a borrow seldom adds more than two points" ([BRIEF-WRITER.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/BRIEF-WRITER.md)).

Nalati's current brief reads "Aim: 7 in every category" and projects 6.82. The remaster critic loops hit the same wall, scoring 6.1, 6.0, 5.5 and 5.7 over rounds 5 to 8. Of 81 commits, 22 changed only colour and 10 only form ([brasscap-run.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/remaster-audit/brasscap-run.md)).

### Where Nalati stands

| Group        | Nalati R1 | Weakest rows (score)                      |
|--------------|-----------|-------------------------------------------|
| G Graphics   | 6.3       | G1 6, G2 6, G4 6, G6 6                    |
| W World      | 7.1       | W1 6, W9 6, W10 6, W11 6                  |
| M MMO        | 6.4       | M1 5, M7 5, M2 6, M4 6, M5 6, M6 6, M9 6  |
| A Animation  | 5.9       | A1 5, A7 5, A2 6, A3 6, A4 6, A8 6        |
| U UI and HUD | 4.9       | U2 0, U3 4, U10 4, U11 4, U7 5, U8 5      |
| P Polish     | 6.3       | P4 5, P1 6, P2 6, P3 6                    |

Sources: [cleanroom-nalati/REVIEW.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-nalati/REVIEW.md) and [graphics audit](/Users/raynos/projects/games/wildshard/shard-showcase/docs/graphics/2026-12-02-graphics-audit.md).

The Nalati verdict is blunt: "the first fights kill a level-1 player before teaching anything, combat is mostly one button with spikes of unfair danger ..., nothing makes it feel shared or alive like an MMO, and the art stops at clean low-poly". The numbers behind it:
- **1,542 presses against 17 skill presses** in combat.
- Kills give **23 to 44 XP against 160 to 260 per quest step**.
- There is no loading screen at all.
- The phone layout "alone would score about 5", with 8 to 11 pad buttons and 36 px menu buttons ([cleanroom-nalati/REVIEW.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-nalati/REVIEW.md)).

Nalati is also the least-funded of the reviewed rooms: **$301 of Fable and 12.9 wall hours, against Cratefall's $1,174 and 26.2 hours** ([cleanroom-stats.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/cleanroom-stats.md)). An open camera bug sets the aspect ratio to 1, which stretches every landscape and desktop capture the reviewers cite ([fast media plan, FM11](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/2026-12-03-opus-fast-media-PLAN.md)). Nalati therefore has headroom the remastered rooms have already spent, plus a cheap capture fix that may be costing it points today.

## The best games win on life nobody asked for, tuned verbs and no flaw you can name

### GTA VI

GTA VI shipped on 19 November 2026 after a final delay "for further polishing". It holds **Metacritic 98 (PS5) and 99 (Xbox) from 180 critics**, tied with Ocarina of Time for the highest score on record ([Wikipedia: GTA VI](https://en.wikipedia.org/wiki/Grand_Theft_Auto_VI)). Critics praise density rather than any single feature:
- the New Yorker's "kinetic density" and NPCs that react;
- "implied expansiveness" in its lighting and street corners;
- **more than 600,000 unique NPC animations**, with NPCs "created individually rather than procedurally";
- weather redesigned so storms are local and persistent.

At 98 it is still docked for a 30 fps cap, frame drops, tricky aiming and, from ScreenHub, "large sections that are boring and too limited". RDR2 set the earlier bar with scripted daily routines: a stablehand chopping wood at 6:45, a sheep worker off to work at 8:00 ([Business Insider](https://businessinsider.nl/red-dead-redemption-2-following-npcs-for-full-day-video-2018-11)). Kotaku points out that those routines exist for the player's benefit ([Kotaku](https://kotaku.com/red-dead-redemption-2s-puppet-like-npcs-make-its-world-1830081078)). The lesson for a small zone is that **many small, visible, authored reactions beat deep simulation**.

### Ocarina of Time, 1998 and 2026

The 1998 original scored 99. Critics credited three things ([Wikipedia: OoT](https://en.wikipedia.org/wiki/The_Legend_of_Zelda:_Ocarina_of_Time)):
- context-sensitive buttons that cut the controls down;
- a camera that made combat "second nature";
- music tied to each area.

Z-targeting came from chanbara sword shows. It "flags one particular opponent, telling the other enemies to wait", a readability fix for being swarmed ([Iwata Asks](https://iwataasks.nintendo.com/interviews/3ds/zelda-ocarina-of-time/1/2)).

The 2026 remake is the owner's bar made real. It was released on 5 November 2026, scored **Metacritic 95** and won Best Art Direction at The Game Awards. It kept a roughly 1:1 map and rebuilt controls, camera, lighting and voice. Its environment detail was deliberately "concentrated in explorable areas" ([Wikipedia: OoT 2026](https://en.wikipedia.org/wiki/The_Legend_of_Zelda:_Ocarina_of_Time_(2026_video_game))). The points it lost land on exactly what a steppe zone is exposed to:
- Hyrule Field reads as "rather empty and barren" next to the dense villages.
- Epona's controls were called "absolutely dreadful" by some reviewers ([mmorpg.com](https://www.mmorpg.com/reviews/the-legend-of-zelda-ocarina-of-time-2026-review-2000139343), [CBR](https://www.cbr.com/the-legend-of-zelda-ocarina-of-time-remake-review/)).
- Polygon found the colours "muted" and the models "creepy".

The same field still gave Gfinity "a genuine sense of freedom" galloping on Epona the first time ([Gfinity](https://www.gfinityesports.com/article/the-legend-of-zelda-ocarina-of-time-remake-switch-2-review)). The big open ride is both the best moment and the most exposed weakness.

### Density, guidance and remakes

The 7-level failure has a name: empty. Starfield's worlds were "lifeless and barren" ([The Ringer](https://www.theringer.com/2023/09/08/video-games/starfield-bethesda-review-microsoft-xbox)). CD Projekt RED's "40-second rule" says players should see something to focus on every forty seconds, "like a pack of deer or some opponents" ([TweakTown](https://www.tweaktown.com/news/59420/witcher-3s-40-second-rule-kept-players-engaged/index.html)). Logged play puts the average gap between distractions at **32.2 s for Witcher 3, 41.8 s for BotW, 35.7 s for Skyrim and 87 s for RDR2** ([DTF](https://dtf.ru/games/70450)). The rubric's 20 to 40 s target sits with the densest admired games.

The best worlds guide without markers:
- Breath of the Wild's "triangle rule" uses terrain that hides and then reveals things.
- Its "gravity" layout ranks landmarks by pull ([CEDEC 2017 translation](https://gist.github.com/idbrii/e39fe96279aa1670319bfa521d907399)).
- Ghost of Tsushima's Guiding Wind is "a single vector pointing from the player toward the current goal", shown through the grass ([Game Developer](https://gamedeveloper.com/design/using-vorticles-to-simulate-wind-in-i-ghost-of-tsushima-i-)).
- Its playtests also found players who got lost, which led to a summon-the-wind button ([gcores notes](https://www.gcores.com/articles/168695)).

Remakes keep layout and structure and rebuild the presentation. They are faulted when they lose mood: Shadow of the Colossus went from a world that "felt like a dream" to "a crisp, clean look" ([GamesBeat](https://gamesbeat.com/shadow-of-the-colossus-remake-review-they-never-made-games-like-this/)).

### Squaring GTA 6 and the Ocarina remake with the rubric

The owner's bar has moved twice. On 11 November it was "a real PS5 game polished, 60 fps", "literally GTA5". On 30 November the rubric ruling accepted a nailed style, Wind Waker-class, with zero junk ([PS5-feel plan](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/2026-11-11-opus-ps5-feel-PLAN.md), [A28](/Users/raynos/projects/games/wildshard/shard-showcase/docs/tasks/asks/A28.md)). His newest recorded words prefer a style the engine can hit fully, because *"60 % execution reads as finished"* ([WHAT-GOOD-LOOKS-LIKE.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/WHAT-GOOD-LOOKS-LIKE.md)).

The two bars fit together. Take the density, life, guidance and horse feel from GTA VI and the Ocarina remake, and render it as a gouache style with no seams. The checks below turn those lessons into a 15-minute phone test. The pass marks are proposals derived from the sources, not studio figures.

| Separator         | Check in one 15-minute phone session               |
|-------------------|----------------------------------------------------|
| Unprompted life   | No riding gap over 30 s without an uncaused event  |
| Reveal rhythm     | A kurgan or fold hides, then reveals, every 50-80 m |
| World guidance    | HUD off, next objective found within 60 s          |
| Field alive       | The open steppe is never the emptiest cell         |
| Tuned horse       | No tester says "clunky", "floaty" or "stuck"       |
| Mood kept         | Testers pick V2 stills over V1 as more atmospheric |
| Close-ups         | No uncanny face at talk distance                   |
| No soft-locks     | Adversarial session, zero stuck states             |

## On X, the loop makes the game, and Fable makes the loop cheap

### The six posts the owner named

**Three of the six are offline Blender films or sculpts, and one is very probably not a build at all** ([x_fable_showcases notes](https://github.com/fengyiqicoder/awesome-fable-5.2)).

| Post (date)                    | What it really shows, and the lesson     |
|--------------------------------|------------------------------------------|
| 0xDeliriumm solarpunk (12-11)  | Likely AI video; a look target, no proof |
| Stefan_3D_AI sculpt (11-25)    | Offline sculpt traced over a 3D guide    |
| LexnLin castle (11-15)         | 9k-line Python film; module per system   |
| rewind02 beach (11-29)         | Blender hero GLBs, three.js light: copy  |
| theparuchh Tam (12-11)         | Generated mesh, measured rig, acting     |
| theparuchh Knopka (12-08)      | 567-part rigid robot, all in code        |

**Solarpunk city.** The 0xDeliriumm post claims "Fable 5.2 + Three.js + Blender ... under $10". Its frames carry an "Inspirationism" watermark, garbled signage and photographic people. The top reply reads "this is AI video by diffusion model" ([post](https://x.com/0xDeliriumm/status/2131426489035894954)). Use it as a look reference at most: wet reflective walkways, plants over hard architecture, haze between depth planes.

**Scripted sculpting.** Stefan_3D_AI's werewolf runs "32,139 strokes" over "700 balls of clay" in 10.5 minutes. A critic points out that the "3D guide" is a generated mesh being traced ([post](https://x.com/Stefan_3D_AI/status/2125493150517268588)). What transfers is the habit: coarse-to-fine passes checked against a 3D reference.

**Castle on a cliff.** LexnLin's castle is "roughly 9k lines of python in Blender" and renders offline at 16 to 20 s per frame. Its repo shows how to structure the work ([castle-cinematic](https://github.com/Leonxlnx/castle-cinematic)):
- one module per subsystem, owned by parallel sub-agents;
- an API-notes file "verified by introspection" so the agent stops using renamed 5.x sockets;
- a launcher that refuses to start Blender when RAM is low.

**Tropical beach.** rewind02's beach is the split this project should copy: "model the hero pieces in blender and let three.js do the light". Palms are exported as one GLB, then instanced and swayed in three.js, with depth-coloured water and a day-to-night ramp in code ([post](https://x.com/rewind02/status/2127009358349206001)).

**Tam the thief.** theparuchh's Tam is a generated mesh. Claude measures joints on it, builds a skeleton coloured by body part, weights it and scripts every clip. It "picked the moves to fit his personality" ([post](https://x.com/theparuchh/status/2131418367424696653)).

**Knopka the robot.** Knopka has 567 parts and 110 bones, built from one picture in 43 minutes. The arms are solved with IK in Python, "11 spring tentacles" lag behind every move, and "24 sounds [are] synthesized in code" ([post](https://x.com/theparuchh/status/2130341255855145078)). theparuchh picks the route by subject. Rigid hard-surface things are pure code. Organic things that deform start from a generated mesh: "Tripo for the shape, Claude for the rig and motion. That split works every time" ([post](https://x.com/theparuchh/status/2122022565317108018)).

### What the strongest builds share

**Orrow** used about 1,600 Fable agents and produced 169,000 lines in a week. Its author sent 302 messages, most of them dictated notes after exploring. The decisive turn came when "the places didn't add up to anything ... a world of dioramas". He asked "what single world could hold all of them" and "who lives here", and set one travel rule: "nothing here should carry you". His conclusion: "you can't get that from more agents. it's taste, said out loud, over and over" ([post](https://x.com/jsnnsa/status/2128957518655180985)).

**Mist-Locked Gate** was play-tested seven times, with "5 to 10 problems each round" written as plain notes such as "the movement is stiff" and "hits feel weak". The agent turned each note into a technique ([guizang-game-skill](https://github.com/op7418/guizang-game-skill)). Its published combat checklist holds numbers this zone can use directly:
- per-character hit-stop of 0.06 to 0.09 s light and 0.10 to 0.13 s heavy;
- "Only one melee attacker at a time";
- a camera leashed to 3 to 4 m;
- a full-map stuck scan that pushes in eight directions from a grid of points.

**Meng To** is honest about the limits. "Strict judges still score most of it 5 to 6 out of 10", and "walk and run took at least 8 tries" ([post](https://x.com/MengTo/status/2121896852497039431)).

**Neon Coast** solved sound by having the agent "make 10 variations from parameters. I'll pick", served on a listening page ([post](https://x.com/RasterRain/status/2127680952872874435)).

**Abyssal Garden** wrote its quality bars into the prompt. It used a critic that "sees ONLY your renders, never your code", performance limits as numbers, and "DONE WHEN: both verification gates pass" ([prompt.txt](https://github.com/Noniv/abyssal-garden)).

**A Fable-built Unreal MMORPG prototype** carries a rule that matters most for a zone with 56 rows: "whatever you don't give feedback on stays weak" ([post](https://x.com/rewind02/status/2126708438008758615)).

Ranked by how many independent authors support them, the lessons are:
1. A human plays every build and names feel problems (nine sources).
2. A blind judge works from renders and loops to a numeric bar (eight).
3. A target picture or video comes before any code (eight).
4. A lead agent runs sub-agents that each own one area (eight).
5. Hero assets come from image-to-3D or Blender-by-code, with rigs and animation written by the agent (eight).
6. The scope is small and dense (five).
7. Sound needs a human ear or a real tool (five).

Fable 5.2 is praised for long autonomous runs, orchestration, rigging unrigged meshes in code, and hard-surface Blender modelling. It is criticised for walk cycles, sound, organic modelling from scratch, over-bright light and cost. A practitioner splits the work so that "Opus 5.5 does the heavy part: architecture, code, scripts ... Fable 5.2 gets the quality pass" ([post](https://x.com/theparuchh/status/2127464945591963980)).

Reported costs run from $45 to about $2,600 per build. One tester's same-prompt comparison on 12 December claims GPT-6.3 Astra now beats Fable 5.2 at 3D and game work: 51 min and $15.86 against 91 min and $39.50 ([post](https://x.com/Stefan_3D_AI/status/2131711904339157296)). That is a single data point.

### Doing Blender properly with an agent

Good practice treats Blender as a **headless, scripted build step whose output is a validated GLB, never a hand-edited .blend**. Choose the route by subject: "Use code for anything you could measure with a ruler and a generator for anything you'd have to sculpt", because "a character built from code comes out as a toy robot" ([0xKense1 guide](https://x.com/0xKense1/status/2118717647357395170)). The method, gathered from the practitioners, runs in five stages.

**1. Rules and references.** Write a rules file covering units, axes, origin, triangle budget and the materials that will export. Add an API-notes file generated by introspecting the installed Blender. Blender 5.0 removed `Action.fcurves` in favour of slotted channelbags, and later versions renamed `scene.node_tree` and the EEVEE engine id ([Blender 5.0 API changes](https://docs.blender.org/api/5.0/change_log.html), [castle API notes](https://github.com/Leonxlnx/castle-cinematic)). Use orthographic, flat-lit, A-pose reference sheets, because "a perspective sheet can't be measured".

**2. Numbers before geometry.** Approve a `parts.json` and a `joints.json` before any geometry is built. Build one part per fresh session so renders do not pile up in context.

**3. Clean generated meshes and bake the materials.**
- Orient the mesh, merge vertices, count loose parts and decimate a copy.
- Bake colour and normals "Selected to Active".
- Bake every procedural material to textures or vertex colours. glTF exports only a metal/rough Principled subset with PNG or JPEG images, and AO needs a special "glTF Material Output" group ([Blender glTF manual](https://docs.blender.org/manual/en/4.5/addons/import_export/scene_gltf2.html)).

**4. Rig and animate by measurement.**
- Measure joints on grid renders.
- Weight a voxel copy, then apply rule-based weights: "torso and [collar, scarf, coat] get 0 on every arm bone".
- Stash every action to the NLA, because the exporter skips actions that are neither active nor stashed.
- Check every clip by numbers: foot slide in cm, floor penetration, pops, and the loop seam equal to zero.
- Have a fresh critic compare frame sheets with the references and return at most five fixes, each in numbers.

**5. Prove it in the game.** Validate and compress with `gltf-transform` ([CLI](https://gltf-transform.dev/cli)). Then load the GLB in the game's own three.js page under game lighting. **The in-engine frame is the deliverable, not the Blender render.**

theparuchh's quadruped rules transfer directly to horses and wolves ([ram post](https://x.com/theparuchh/status/2129259516843950456)):
- measure the shoulder, carpus, hock and fetlock on the mesh;
- keep rigid parts rigid;
- check hooves for floor penetration and sliding on every frame.

His flying-creature rule fits the eagle: build "the wing as a grid of bone chains", where "each link towards the edge lags behind the one before it" ([manta post](https://x.com/theparuchh/status/2122728499332923858)). An official Blender MCP connector now exists ([Anthropic](https://www.anthropic.com/news/claude-for-creative-work)). Practitioners use it to explore live, then "freeze what works into scripts".

| Asset                 | Where   | Why                                        |
|-----------------------|---------|--------------------------------------------|
| Horse, rider, wolf    | Blender | Organic and deforming; the "blocky" faults |
| Eagle                 | Blender | Bone-chain wings, feather cards baked      |
| Gold khan boss        | Blender | Skinned body under rigid bevelled plates   |
| Saddle, bow, weapons  | Blender | Measurable; bevels and baked AO pay off    |
| Yurts, burial mounds  | Code    | Ruler-measurable; seeded variants          |
| Terrain, grass, rocks | Code    | Instancing, wind and LOD suit three.js     |
| Sky, water, effects   | Code    | Real-time shaders; nothing to export       |

This split runs against two local positions. The owner wrote *"maxxing the procedural mathematical approach is king"* ([graphics audit](/Users/raynos/projects/games/wildshard/shard-showcase/docs/graphics/2026-12-02-graphics-audit.md)). The room's [procedural-authoring.md](/Users/raynos/projects/game-demos/nalati-clean-room/docs/reference/procedural-authoring.md) bans Blender, downloaded models and generated images. The room's own [graphics bible](/Users/raynos/projects/game-demos/nalati-clean-room/docs/HOW-TO-GRAPHICS-BIBLE.md) disagrees on the evidence: "Faces were the most judged and least settled thing. What worked was geometry and skin weights built in Blender", and "Bodies in code: one night gave 'the same mannequin'; use a rig".

The one credible all-code alternative for animals is SDF sculpting: smooth-unioned ellipsoids and round cones, meshed in Web Workers and rigged automatically. `threejs-procedural-animals` demonstrates it with a rideable horse in eight coats ([GitHub](https://github.com/majidmanzarpour/threejs-procedural-animals)). Nobody in this research has seen how good that horse looks.

## A process that brings new signals, not another round

### What the long-running harnesses teach

Anthropic's long-running harness work splits the job three ways: a planner writes an ambitious spec, a generator builds one slice at a time, and a separate evaluator drives the running app against hard thresholds. Before each sprint, generator and evaluator agree in a "sprint contract" what done means. The difference is large: a solo retro-game-maker run took 20 minutes and $9 and shipped with its core feature broken, while the full harness took 6 hours and $200 and produced a playable result ([Anthropic, harness design](https://www.anthropic.com/engineering/harness-design-long-running-apps)).

The same post explains why self-review fails. "Agents confidently praise their own mediocre work". Out of the box, Claude QA found real issues and then "talked itself into approving them". The evaluator only became useful once it was calibrated with few-shot examples carrying detailed score breakdowns. Even then, scores "improved over iterations before plateauing".

The C compiler project adds a warning: "the task verifier is nearly perfect, otherwise Claude will solve the wrong problem" ([Anthropic, C compiler](https://www.anthropic.com/engineering/building-c-compiler)).

Vision models detect about 82.8% of image glitches and 78.1% of video glitches. They are weak on body poses, fine clipping and pinpointing when a glitch happens ([VideoGameQA-Bench](https://arxiv.org/html/2505.15952v2)). As one practitioner puts it, an agent "cannot judge feel"; a capture is one frame, and feel lives between frames ([Orellana](https://dev.to/orellanaed/ai-playtesting-for-godot-an-agent-can-check-that-your-game-works-not-that-it-is-fun-58gd)).

Read against the zone reviews, this explains the 7 ceiling. **Each round fixes the defects the reviewer named, but the reviewer's bar and blind spots never change, so the score converges on the reviewer's ceiling rather than the game's.** More process alone does not help. In one test of a 49-agent game studio template, the build that wrote 30 design documents ranked last against a build that wrote one; the extra documents "bought traceability, not a better game" ([DevelopersDigest](https://www.developersdigest.tech/blog/claude-code-game-studios-49-agents-rigor-analysis-2026)). Every published agent-built game that described its process kept three jobs human: writing the player brief, locking the look, and judging fun ([nativefirst.ai](https://nativefirst.ai/blog/agent-built-games-2026/)).

### What the saga itself teaches

The saga's own history points the same way:
- **Graphics-only remasters moved graphics by about a third of a point.** Brasscap gained +0.33 in graphics and +0.65 overall, with most of the gain outside graphics (M +0.91, U +1.30). Cratefall fell 0.12 after 38 critic rounds on one face ([remaster result](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/remaster-audit/result.md)).
- Rooms beat their projections on work the brief never asked for, such as a loading screen, a horse or Mossgate's ink-and-wash look. Both skipped the brief's top fix, the two-attacker cap, while it was framed as a borrow ([zone-review journal](/Users/raynos/projects/games/wildshard/shard-showcase/project/journal/2026-12-01-zone-reviews.md)).
- **A single Fable session that builds, judges and keeps the books decays after about two hours.** Pine Hollow's fog swung three times in six hours while chasing generated target pictures ([bible review journal](/Users/raynos/projects/games/wildshard/shard-showcase/project/journal/2026-12-04-bible-review-two-rooms.md)).
- Briefs over 400 words "ruin the fable sessions". The owner runs every Fable session himself ([decisions.md, D34](/Users/raynos/projects/games/wildshard/shard-showcase/docs/decisions.md)).

### Ten process changes, ranked

The changes most likely to break the plateau each add a signal the loop lacks today. The first eight lean on cited evidence. Ranks 9 and 10 are the weakest-supported, and the ordering itself is a synthesis.

| # | Change                                   | Signal it adds              |
|---|------------------------------------------|-----------------------------|
| 1 | Judge calibrated by owner-scored anchors | Owner taste, shipped bar    |
| 2 | 60 m beautiful corner taken to 9.5 first | Depth before breadth        |
| 3 | Finder and scorer split, per-row gates   | No averaging away a flaw    |
| 4 | Sprint contracts only the judge flips    | Done agreed before building |
| 5 | Feel as per-tick traces, frame strips    | The motion stills miss      |
| 6 | Owner phone feel, kill and sound passes  | Touch, fps, sound, fun      |
| 7 | Fixed-seed signature clips every build   | Pairwise, build to build    |
| 8 | CI locks bot, media and perf budgets     | No silent regressions       |
| 9 | Dedup and garbage-collection agents      | Entropy paid down           |
| 10| Planner with a cut list; model tiers     | Spend where quality is      |

**Calibration** costs the owner 30 to 60 minutes. He scores 15 to 20 stills and clips: V1, a sibling room, and frames from named shipped games. Those scores become the evaluator's few-shot anchors, and reviews then compare pairs of frames (ours against a reference at the same framing and time of day). Pairwise judgement is harder to inflate than absolute scores.

**The beautiful corner** follows Tim Cain's stage: "a small area rendered to final shipping quality" ([Tim Cain stages](https://turbo-wiki.pages.dev/tim-cain/production/game-production-stages)). For Nalati, that is roughly 60×60 m holding the camp edge, the herd, the eagle launch, a mound on the skyline and an incoming storm. It is frozen as the in-repo reference before the bar spreads to the rest of the zone.

**Feel as data** gives the evaluator things it can actually read:
- input-to-first-motion frames for each action;
- per-tick traces of horse speed and camera distance;
- 12-frame contact sheets around each hit;
- an idle frame-diff check that proves the world never stands still;
- heatmaps of stuck events and deaths, drawn by the bot.

**Owner taste** goes in at the cheapest points:
- a phone session with a playtest slider panel and a "copy values" button for the horse and camera ([feel panel PR](https://github.com/Elijahbonds/Final-Evolution-Lab-2026-05-12_23-15-57/pull/390));
- a 10-minute kill list after each round's highlight clip, whose items outrank rubric items;
- a listening page for picking sounds.

These are the only routes to the U4, P6 and M10 evidence that the current reviews mark `?`.

### Budget

Reported best runs cost **$124 to $550 for multi-hour single builds**. A two-week, 16-agent effort cost **about $20,000** ([Anthropic, harness](https://www.anthropic.com/engineering/harness-design-long-running-apps), [Anthropic, C compiler](https://www.anthropic.com/engineering/building-c-compiler)). Saltline read about 165 tokens for every token it wrote, so most spend goes on checking, not building ([nativefirst.ai](https://nativefirst.ai/blog/agent-built-games-2026/)). A corner taken to the bar is likely to cost hundreds of dollars. A full zone at that bar points to the thousands.

## Five craft handbooks, reduced to numbers a bot can check

### Zone and MMO life: make the steppe hide things and talk back

**Layout.**
- **A flat steppe is the biggest layout risk**: seen from camp, the whole zone can be visible at once, so nothing can surprise. BotW's three triangle sizes have three jobs: the largest are landmarks, the medium ones block the view, and the smallest set the pace of play ([CEDEC 2017](https://gist.github.com/idbrii/e39fe96279aa1670319bfa521d907399)). On the steppe those jobs fall to kurgans, ravines, balbal rings, smoke columns and the Tian Shan wall.
- Place the bosses and the barrow first, as FromSoftware did for Elden Ring ([VideoGamer](https://www.videogamer.com/news/elden-ring-setting-was-designed-around-its-bosses/)). Then place the off-centre hub, then the route between them.
- At a 12 to 15 m/s gallop the zone is crossed in under 40 s. Static points of interest cannot hold a 20 to 40 s rhythm alone, so **beats must move toward the rider**: herds that bolt, raider pairs riding parallel lines, an eagle stooping on a fox.

**Events.** Guild Wars 2 gives the clearest model for happenings ([Engadget](https://www.engadget.com/2010-05-19-guild-wars-2-lead-content-designer-expands-on-dynamic-events-sys.html)):
- they are "witnessed in the world" rather than announced in a text box;
- they run as cycling chains;
- some trigger only under conditions such as nightfall or a storm;
- their outcomes change services, as when a rescued village gains a beer merchant.

GW2 also runs on a published clock, and it gave every event a fail state or timer to keep that clock honest ([ArenaNet](https://www.guildwars2.com/en/news/the-megaserver-system-world-bosses-and-events/)). Scaled to a 15-minute session, that suggests:
- a small happening every 2 to 4 minutes;
- a zone event every 6 to 8 minutes;
- one world-boss-class event per session;
- each one seen from at least 250 m away, with a fail branch whose after-state lasts at least 5 minutes.

The brief's dusk stone warriors and night ghost riders map directly onto GW2's condition-triggered events.

**Feeling like an MMO alone.** Loose traces left by other players carry the effect. Miyazaki wanted Elden Ring to give "a feeling of playing a game with someone while connecting loosely" ([Push Square](https://www.pushsquare.com/news/2021/06/elden_ring_multiplayer_possible_at_almost_all_times_but_without_your_horse)). Kojima chose a social system "really more positive than negative" ([Game Developer](https://www.gamedeveloper.com/game-platforms/kojima-details-the-subtly-social-gameplay-of-i-death-stranding-i-)). Erenshor fills a solo world with simulated players who level, chat and invite you into groups ([GamesRadar](https://www.gamesradar.com/games/mmo/erenshor-the-mmorpg-with-fake-players-thats-not-actually-an-mmo-at-all-gets-an-imminent-release-date/)).

For Nalati, that means 6 to 12 named sims seen doing the content, and zone chat tied to real world state. It also means corpse and message traces where sims died or rested, and companions for the barrow and the giant. Chat that ignores the world, and sims that never fight, are what the sources and reviews suggest will read as fake.

**Quests and enemies.**
- WoW's designers flagged chains of four kill quests followed by four collection quests as bad, and capped quest text at 511 characters ([Kaplan, GDC 2009](https://www.gamedeveloper.com/game-platforms/gdc-learning-from-i-world-of-warcraft-i-s-quest-design-mistakes)).
- Witcher 3 banned fetch quests unless the delivery led to a conversation, a choice or a secret ([MCV](https://mcvuk.com/the-witcher-3-quest-designers-talk-balancing-story-with-gameplay-and-declaring-war-on-fetch-quests/)).
- Kaplan's "we lose trust in the player" line rules out any enemy near spawn that can kill a level-1 player.
- The barrow fits Hayashida's structure: introduce one mechanic safely, develop it, twist it, then conclude ([Engadget](https://www.engadget.com/2015/03/17/super-mario-3d-world-design/)).

| Check (15-minute log)                  | Pass mark                    |
|----------------------------------------|------------------------------|
| Mean gap between beats                 | 20 to 35 s, none over 60 s   |
| Big beats (event, rare, vista, turn)   | 5 or more                    |
| First fight, reward, wow               | by 1, 2 and 2 min            |
| First mount, borrowed or tamed         | by 8 min                     |
| Deaths before minute 10                | 0                            |
| Named sims seen acting                 | 5 or more                    |
| Actionable chat lines                  | 3 or more                    |
| Same-verb objectives in a row          | none                         |
| World change after an event, at +5 min | at least 1                   |

These pass marks combine the measured gap data, the GW2 clock and the V1 review targets; no studio publishes them.

### Game feel: two attackers, 900 ms tells, a horse you steer, not drive

**Melee.** God of War's GDC 2019 talk is the best-documented case of close-camera melee. Its systems are "on the player's side" ([Sheth, GDC 2019](https://media.gdcvault.com/gdc2019/presentations/Sheth_Mihir_EvolvingCombat.pdf)):
- Target selection always picks a viable enemy; you never swing at air.
- "Suck-to-target" reaches the enemy at the hit frame, with range falling as the angle widens.
- Hit reactions are bent back toward the camera ("Strike Assist").
- An aggression-token pool means **only about 2 grunts attack at once**, inside a crescent in front of the player.
- Off-screen attackers show as arrows circling the hero.

Smash scales hitlag with damage and caps it at 30 frames ([SmashWiki](https://www.ssbwiki.com/Hitlag)). Capcom found Monster Hunter's beta hit-stop too light and restored it alongside extra hit sounds ([MP1st](https://mp1st.com/news/monster-hunter-wilds-interview-designing-the-game-to-welcome-newcomers)). Eiserloh's trauma model, where shake grows with trauma squared and is driven by smooth noise, is the standard for screen shake ([GDC Vault](https://gdcvault.com/play/1023146/Math-for-Game-Programmers-Juicing)).

Anticipation must cover reaction time (about 0.25 s) plus the time the player's answer takes, plus a buffer. Critical actions should stay under 100 ms of input lag ([GDKeys](https://gdkeys.com/keys-to-combat-design-1-anatomy-of-an-attack/)). Touch adds latency on top. Starting values derived from these sources:
- level-1 telegraphs of 700 to 900 ms;
- one attacker at levels 1 to 3, two later;
- hit-stop of 3 to 4 frames for light hits, rising to 10 to 14 for a couched lance;
- a 150 ms input buffer;
- every off-screen attack announced at least 600 ms ahead.

**Telegraphs.** V1's flat orange strip vanished in the grass. A fair telegraph stacks redundant channels:
1. a wind-up pose;
2. a rim flash and weapon glint drawn over the grass;
3. a sound cue;
4. a ground shape, used only for area attacks.

Unique silhouettes should read at 10 m or more ([Level Design Book](https://book.leveldesignbook.com/process/combat/enemy)). Ghost of Tsushima's colour language, blue for parryable and red for unblockable, is a ready model ([Collider](https://collider.com/ghost-of-tsushima-combat-explained/)). Sound counts as primary feedback, and visuals are "never the solution to fixing poor primary feedback" ([Gage, GDC 2012](https://media.gdcvault.com/gdc2012/slides/Summit_Smartphone%20&%20Tablet/Gage_Zach_ControlsYouCanFeel.pdf)).

**The horse.** Rockstar's RDR2 horse ([Game Developer](https://gamedeveloper.com/design/rockstar-s-quest-for-the-ultimate-video-game-horse)):
- is steered toward a destination, not driven like a car;
- has four gaits, each with a minimum, ideal and maximum speed;
- turns by pivoting at the front feet with lateral drift;
- stops through a deceleration cycle that leaves room to change your mind;
- avoids obstacles on a predicted path, tuned so you can still hit a tree;
- syncs the rider to hoof-fall "rhythm tags".

Team Ico tried an Agro that resisted reining in "two or three times" and dropped it because "it got annoying" ([Siliconera](https://www.siliconera.com/how-shadow-of-the-colossus-colossi-came-to-life/)). Bannerlord computes lance damage from physics rather than a speed bonus ([PC Gamer](https://www.pcgamer.com/mount-blade-2-bannerlord-explains-how-damage-is-determined-in-combat)). Starting values derived from these sources:
- a gallop of 12 to 15 m/s;
- yaw-rate caps falling from about 180 deg/s at a walk to 35 to 45 at a gallop;
- the horse never refusing a direct input for more than about 250 ms;
- a whistle that brings the horse within 8 s from 150 m;
- mounted-archery spread that grows with gait but tightens during the gallop's suspension phase, rewarding a release timed to the hooves.

This is the Ocarina remake's weakest point and Nalati's signature verb.

**Camera.** Nesky's camera rules reduce to a few principles ([Nesky, GDC 2014](https://habr.com/en/post/272401)):
- move closer rather than around when something blocks the view;
- use a sphere collider and whisker rays;
- let player input outrank every automatic behaviour;
- tie distance and field of view to pitch;
- never change field of view quickly;
- respect the 180-degree rule in dialogue.

Fixes for V1's camera inside the hat, the wolves and the rock:
- pull in fast and ease out slowly;
- fade thin occluders and creatures instead of colliding with them;
- fade the hero under 1 m instead of entering him;
- frame dialogue as an authored over-the-shoulder two-shot.

The bow switch from third to first person should take 180 to 250 ms, with the world point under the crosshair held fixed through the move.

**Touch.** Apple's game-controls guidance asks for a floating move stick, direct-touch camera panning, 44×44 pt frequent controls and press states visible around the thumb ([Apple HIG](https://developer.apple.com/design/human-interface-guidelines/game-controls.md)). Gyro should follow Jibb Smart's rules: natural 1:1 sensitivity, acceleration up to 75 deg/s, tightening below 5 deg/s, and "Don't add aim assist to gyro aiming" ([GyroWiki](http://gyrowiki.jibbsmart.com/blog:good-gyro-controls-part-1:the-gyro-is-a-mouse)). iOS Safari has no Vibration API; the only haptic route is the `<input type="checkbox" switch>` control, which may have been restricted in iOS 26.5 ([haptics docs](https://haptics.kushagragolash.dev/)). Safari renders pages at 60 fps by default even on 120 Hz phones ([MacRumors](https://www.macrumors.com/how-to/enable-smoother-120hz-browsing-in-safari/)).

**Sound.** Ghost of Tsushima built impacts from blades slicing fruit and cloth, kept exploration music sparse so wildlife leads the mix, and runs mix states per mission ([A Sound Effect](https://www.asoundeffect.com/ghost-of-tsushima-sound/)). WebAudio synthesis is credible for wind, whooshes, hoof thuds and bowstrings. It is weak for voices, whinnies, howls and blade rings, where classic procedural models still sound worse than samples ([arXiv 2303.02396](https://arxiv.org/pdf/2303.02396)). V1 is all synthesis. For a 9.5, a small set of recorded or generated samples, varied in WebAudio, is the stronger bet.

### UI and HUD: two buttons at rest, a compass, and portrait as a travel mode

**Every reference phone HUD the owner named is landscape-only.** That covers Genshin, Where Winds Meet, Honkai Impact 3rd and their peers. **No action MMO with full manual combat in portrait was found**, and Roblox's guidance says portrait "may lend itself to one-finger interface" ([Roblox](https://create.roblox.com/docs/input/mobile)). The defensible portrait design is a deliberate travel and one-thumb mode. The world fills the upper 60% of the screen, controls sit in the bottom 40%, and a compass strip replaces the minimap.

**The quiet-HUD pattern.** Every modern reference converges on it:
- Elden Ring's "Auto" HUD hides everything but the compass ([wiki.gg](https://eldenring.wiki.gg/wiki/HUD)).
- Crimson Desert ships HUD opacity and scale settings and "lock-on only" enemy bars ([Dexora](https://dexora.gg/crimson-desert/guides/ui-guide/)), and its players still mod out the HUD elements they cannot quiet ([Steam](https://steamcommunity.com/app/3321460/discussions/0/573791755377388666/)).
- Where Winds Meet's lowest mobile review score, 7.5, is for "Controls and UI", for clutter and nested menus ([GamingOnPhone](https://gamingonphone.com/reviews/where-winds-meet-game-review/)).

The owner's own picks say the same: *"too fucking busy … we can't have those permanent banners"*, and temporary UI takes the quest chip's place ([UI-PICKS.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/KITCHEN-SINK-SAGA/UI-PICKS.md)).

A state machine meets both the rubric's U3 anchor and these references:
- **Explore:** compass, one quest line, Attack and Jump only.
- **Alert:** vitals and skills fade in when an enemy is within about 25 m.
- **Combat:** the full cluster, never more than seven touch buttons.
- **Return:** back to Explore 6 to 8 s after the last damage.

Supporting rules: one toast at a time, queued and merged; WoW-style level colours paired with a shape; off-screen threat chevrons; Escape or Back closes one layer only.

**Navigation.** Ghost of Tsushima's diegetic guidance (landmarks, wind toward one goal, animals that lead) failed for some testers in rain and forest. The team added a "gale" button and stronger particles ([gcores](https://www.gcores.com/articles/168695)). For the steppe, the equivalent is wind through feather grass, a golden eagle circling points of interest, yurt smoke and a whistle that summons a gust. A felt-textured world map with fog and pins sits behind them.

**Loading and first run.** A loading screen must never look frozen and should show real progress ([Apple HIG](https://developer-mdn.apple.com/design/human-interface-guidelines/patterns/loading)). Nalati currently has none, scored 0. Its shell can paint key art before any JavaScript runs, map named steps to the real loader stages, and offer a small toy, ending on a tap that also unlocks iOS audio.

**Engineering details.**
- Text: never below 13 px on the HUD, scalable to 200% ([XAG 101](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/101)).
- Safe areas: `viewport-fit=cover` with `env(safe-area-inset-*)` ([WebKit](https://webkit.org/blog/7929/designing-websites-for-iphone-x/)).
- At least 20 px kept clear at the top in landscape, sizing from `innerHeight` rather than `dvh`, and saving on every `visibilitychange`, because iOS kills backgrounded home-screen apps ([iOS game UI gist](https://gist.github.com/fozzedout/5e77925381991a9570151550992baf14)).
- Kazakh identity: felt panels, hammered silver frames, and the ram's-horn motif only in borders. This is an unsourced design proposal that suits the culture without hurting legibility.

### Painterly rendering: gouache lives in light and air, on WebGL

**Stay on WebGLRenderer for V2.** Nalati has **50 hand-written ShaderMaterials**. WebGPURenderer cannot run ShaderMaterial or `onBeforeCompile` ([three.js manual](https://threejs.org/manual/en/webgpurenderer)). On Apple hardware, three.js's WebGPU path costs 29 ms of CPU against 7 ms for WebGL on a test with many separate meshes ([mvaligursky benchmarks](https://github.com/mvaligursky/webgpu-webgl-benchmarks)). Safari 26 has also shipped WebGPU regressions, from black viewports to rejected f16 pipelines ([jsui PR](https://github.com/orktes/jsui/pull/213)).

The room's bible agrees: skip the renderer spike past about 15 hand-written shaders when there is no phone reading. Its remaster note offers a WebGPU step anyway, and that conflict needs settling ([bible](/Users/raynos/projects/game-demos/nalati-clean-room/docs/HOW-TO-GRAPHICS-BIBLE.md), [REMASTER.md](/Users/raynos/projects/game-demos/nalati-clean-room/docs/REMASTER.md)). A timeboxed spike that ports grass, terrain and sky to TSL, measured on the iPhone, is the hedge.

**What has worked locally.** The local audit of 92 techniques draws one line: "The failures share a cause: form and distance faked in shaders ...; the wins are light, air, the image, and real geometry" ([remaster audit journal](/Users/raynos/projects/games/wildshard/shard-showcase/project/journal/2026-12-03-remaster-audit-plan.md)). The bible's ten laws encode this:
- shape lives in the mesh;
- one atmosphere serves everything;
- light first, colour last;
- bloom tight and high.

Nalati's bloom strength is 0.7, against the bible's 0.22 and the 0.05 to 0.2 found in the best demos ([graphics audit](/Users/raynos/projects/games/wildshard/shard-showcase/docs/graphics/2026-12-02-graphics-audit.md)).

**The five largest visible gaps** in today's stills are:
1. a sky of "smeared noise" with no lit tops or bases;
2. cliffs drawn as painted cones with stripes;
3. toy-like horses and figures;
4. flat materials and a barrow whose torches "light no floor";
5. grass, trees and mid-ground far below Ghost of Tsushima density ([REVIEW-R1.md](/Users/raynos/projects/game-demos/nalati-clean-room/docs/REVIEW-R1.md), [REMASTER.md](/Users/raynos/projects/game-demos/nalati-clean-room/docs/REMASTER.md)).

**Grass and wind.** Ghost of Tsushima's field is not a filter. Patry's notes on its sky, shading and grade describe it as "Lighting can deviate from physical correctness" ([Patry 2021](https://advances.realtimerendering.com/s2021/jpatry_advances2021/index.html)). The field is built from:
- per-blade Bézier grass (15 vertices near, 7 far) with Voronoi clumps and view-space thickening ([Unity-Grass reimplementation](https://cainrademan.github.io/Unity-Grass/));
- **one shared gust field driving grass, trees, bushes and particles** ([PlayStation Blog](https://blog.playstation.com/?p=345372));
- a physically based sky lighting the world through SH probes;
- an art-directed tonemapper with white balance.

All of this maps to WebGL instancing plus vertex shaders. The room's grass already "works; port it as it is", so the missing pieces are clump colour variance, rounded normals, a distance blend to terrain, and particles coupled to the wind.

**Gouache through materials, not filters.** Full-screen Kuwahara filters flicker in motion. One three.js project got a Kuwahara pass down from 54 ms to only 29 ms on an iGPU at 720p ([What the Rain Saw](https://tympanus.net/codrops/2026/12/02/what-the-rain-saw/)), which is far over a phone budget. The look that holds up in motion lives in the materials:
- value grouping through a soft, noise-broken lighting ramp ([Still](https://tympanus.net/codrops/2026/09/09/still-from-akira-to-ink-wash-building-a-generative-garden-in-webgpu/));
- shadows tinted toward sky blue and violet, never grey;
- surface-attached brush breakup;
- layered aerial haze. Sable's team calls fog "really, really key" ([Game Developer](https://www.gamedeveloper.com/marketing/how-shedworks-refined-the-art-of-sable-in-pursuit-of-readability)).

Patry's cheap "fuzz" term addresses the flat-colour complaint on felt yurts and wool ([Patry 2020](https://blog.selfshadow.com/publications/s2020-shading-course/patry/slides)).

**Sky and storms.** Use Hillaire-style lookup tables for sky and aerial perspective ([Hillaire](https://diglib.eg.org/handle/10.1111/cgf14050)), so the horizon matches the haze automatically. Add two or three painted 2D cloud layers whose density doubles as the cloud-shadow map. Storms are rain curtains under the cell, lightning as a flash of the sky plus a generated bolt, and a global wetness value. The bible warns that "a storm as one colour mixed into everything is mud".

**Rocks, trees and water.**
- **Rocks:** crags built from SDFs with planar fracture cuts and meshed at load. Three.js has shown 100K rocks this way ([three.js forum](https://discourse.threejs.org/t/100k-procedural-rocks-brutally-optimized/89578)). Strata should follow a warped, dipped height so they never read as bands.
- **Trees:** the new `TreeGenerator` addon and EZ-Tree supply them ([three.js docs](https://threejs.org/docs/pages/TreeGenerator.html)). The best phone datapoint is a three.js WebGPU forest of about 500 trees at 40 to 50 fps on an iPhone 16 Pro ([three.js forum](https://discourse.threejs.org/t/forest-environment-built-with-three-js-and-webgpu/96126)).
- **Water:** "No room has proven water". Flow-mapped two-phase scrolling, foam that follows depth, and sky-LUT reflections are the phone-safe assembly.
- **Barrow:** bake torch light pools at load. Gold needs a warm local probe, or it reflects the outdoor sky and reads grey.

**Phone limits.** Safari kills tabs near 2 GB without warning ([three.js forum](https://discourse.threejs.org/t/memory-limit-crash-on-ios-26/86978)). The only handset reading in the corpus is the owner's iPhone 17 Pro holding 58 to 60 fps at 671k triangles and 184 draws, in another room. **Nalati has never been measured on a device.**

### Characters and animation: measured bodies, phase-table gaits, motion boards

**Close-ups are where all-code worlds fail.** The local audit: "Characters are the weak point of every all-code world … The good-looking worlds keep people small, far or absent" ([graphics audit](/Users/raynos/projects/games/wildshard/shard-showcase/docs/graphics/2026-12-02-graphics-audit.md)). Nalati's humanoid is "one skinned body builder" with 18 bones and a lid bone but no face bones. Its quadrupeds are ring lofts animated in one vertex shader, which gives the "blocky head from the front".

**Bodies.** For modelling, SDF sculpting with smooth unions, meshed by surface nets and then smoothed and decimated, gives the soft planes of an equine face. Lofts suit lower legs, tails and straps ([threejs-procedural-animals AUTHORING.md](https://raw.githubusercontent.com/majidmanzarpour/threejs-procedural-animals/main/docs/AUTHORING.md)). Blender with a generated mesh remains the more reliable route according to practitioners.

**Horse movement.** The horse reads as real when:
- proportions are measured in head-lengths from one breed;
- each gait has the correct footfall order, duty factor and suspension ([PMC10451235](https://pmc.ncbi.nlm.nih.gov/articles/PMC10451235));
- "transitions between gaits should always be crisp", with no blending between canter leads and weight-bearing forelegs kept straight under IK ([The Mane Quest](https://www.themanequest.com/blog/2024/7/16/adding-horses-to-your-game-tips-resources-dos-and-donts)).

Shadow of the Colossus animated Agro and its colossi with procedural foot matching ([Tanaka slides](https://docs.google.com/presentation/d/1cYDabTQGYe09w3PyUU4XLrDn2fHy9X5eJIFUjVDt89U/htmlpresent)). The hero stallion should move to a real skeleton with IK planting and springs, sharing one gait table with the shader-driven herd so footfall always agrees. The rider changes posture by gait. The reins should be a Verlet or XPBD rope pinned at the bit and the hands ([Jakobsen](https://gamedeveloper.com/programming/advanced-character-physics)).

**Animation stack.** The browser-proven stack has these parts:
- **inertialised transitions** of about 0.2 s instead of crossfades ([Holden, dead blending](https://theorangeduck.com/page/dead-blending), [Bollo, GDC 2018](https://gdcvault.com/play/1025165/Inertialization-High-Performance-Animation-Transitions));
- critically damped springs for lean and look-at;
- two-bone foot IK on Rapier ground rays;
- additive hit reactions;
- spring bones on hat flaps, manes and tails.

Motion matching is the wrong centrepiece without a mocap library. The best browser neural port is non-commercial (CC BY-NC) ([write-up](https://www.blog.brightcoding.dev/2026/10/26/swerikoai4anim-webgpu-browser-neural-motion-matching-with-webgpu)). Licensed human motion such as 100STYLE (CC BY) or NVIDIA Kimodo can be retargeted offline ([Kimodo](https://huggingface.co/nvidia/Kimodo-SOMA-RP-v1)). No licensed horse motion was found, so horses stay procedural, tuned against Muybridge strips.

**Faces and weights.**
- A face that holds a chest-up shot needs about seven visemes, six emotion shapes and two blinks.
- Eyes need saccades and lids that follow the eye.
- Weights computed through a voxel volume stop arms bleeding into torsos ([Geodesic Voxel Binding](https://arxiv.org/abs/2506.14714)).
- Dual-quaternion skinning removes candy-wrapper twist ([Kavan](https://users.cs.utah.edu/~ladislav/dq/)).

**Judging motion.** "No critic has judged motion; reviews saw stills", and "No room uses AnimationMixer" ([bible §8](/Users/raynos/projects/game-demos/nalati-clean-room/docs/HOW-TO-GRAPHICS-BIBLE.md)). A 9 on A2, A3, A5, A7 and A8 needs motion boards, not stills. The gates:
- foot slip under 2 cm per contact;
- no transition pops;
- hooves timed to the gait table;
- rider hips locked to the horse's footfalls;
- a talk-camera still of every named NPC, one per expression.

## Where the remaining points are: most are beyond graphics

| Group | Now | What a 9 needs, from the reviews and references       |
|-------|-----|-------------------------------------------------------|
| G     | 6.3 | Formed sky, real crags, made figures, a framed camera |
| W     | 7.1 | Safe first 5 min, moving beats, events with outcomes  |
| M     | 6.4 | Sims and chat, con colours, kill XP, 2-attacker fights |
| A     | 5.9 | Built horse and rider, gait tables, NPC routines      |
| U     | 4.9 | Loading screen, quiet HUD, chat badge, hints once     |
| P     | 6.3 | Zero snags or clips, camera never in rock, 360° orbit |

Five of the six groups are mostly design, feel, systems and finish. Even inside G, the composition row (G4) is a camera problem: "In play the rim vista, dialogue cam and crag swap all misframe" ([cleanroom-nalati/REVIEW.md](/Users/raynos/projects/games/wildshard/shard-showcase/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-nalati/REVIEW.md)). The Brasscap remaster showed the same split: most of its gain landed in M and U. The order that fits the evidence:
1. Fix the camera aspect bug and re-shoot.
2. Make fights fair at level 1.
3. Put the horse in the first session.
4. Add the loading screen, the quiet HUD and other adventurers.
5. Take the beautiful corner to the bar with the new judge.
6. Only then spread the corner's graphics, animation and density across the 500 m.

## Conclusion

The 7 ceiling is a property of the measuring loop, not of the model or of three.js. Each round finds new defects against a bar that never moves, the brief aims at 7, and no anchor says what a 9 looks like. A 9.5 therefore needs a new instrument as much as a better build. It needs a judge calibrated to the owner and to shipped reference clips. It needs feel turned into numbers. And the owner himself has to measure what the agents cannot: touch, frame rate, sound and fun. Builders on X who reached the strongest results arrived at the same arrangement independently. The agents do the volume, and the human supplies taste in short, frequent, plain-language notes.

The second insight concerns ambition. No published three.js world yet combines open terrain, a painterly grade, day and night, storms, interiors and 60 fps on a phone. A Nalati that does all of these at one consistent standard would be ahead of the field. The realistic benchmark is native stylised realism (Ghost of Tsushima, BotW), reached with mobile-scaled versions of its techniques. That argues for proving 9.5 in a 60 m corner before paying to spread it across 500 m, and for cutting anything that cannot reach 8 after one focused sprint.

## Decisions the owner has to make

**What does a 9 mean?** Today it means "style nailed" in the Wind Waker sense. The owner's message names GTA 6 and the Ocarina remake, which push toward density and AAA finish. He needs to pick one, write a top-band anchor for each row, and score a reference set of stills and clips that the judge can use as few-shot anchors. Without this, no reviewer has grounds to give a 9.

**Should the scoring method change?** Four options are on the table:
- per-row pass marks instead of an average;
- a played-shot rule for any score of 8 or more (offered once, answered *"Optional."*);
- pairwise comparison against reference frames;
- owner sessions that finally score U4, P6 and M10.

As things stand, 9.5 is close to unreachable by construction.

**Where do organic meshes come from?** The choices are a generated mesh cleaned and rigged in Blender (the practitioners' choice), pure Blender code, or SDF sculpting in TypeScript (closest to the owner's preference, but unproven here). A related choice is whether generated reference images and video may guide the build. The room's procedural guide bans them, and the owner has rejected "openai sloppy vibe" concept art, yet every strong X build used them.

**What should the sound be made of?** Synthesis alone, or a small sample set (voices, whinnies, howls, blade rings) varied in WebAudio, chosen by the owner on a listening page. Agents cannot judge audio.

**Which renderer and frame-rate bar?** Stay on WebGL with a measured WebGPU spike, or port now. The two recorded bars conflict: 60 fps on the iPhone 17 Pro in the bible header, against "30 fps or more" in J343.

**What is portrait for?** Full manual combat in portrait has no reference game. Portrait as a travel and one-thumb mode is defensible; anything more is a bet.

**Scope, budget and staffing.** Decide on a beautiful corner first, a cut list, a second mini dungeon to match the sibling rooms, and how many simulated adventurers. Decide the spend, given Nalati's $301 so far against $1,000 or more for the leading rooms. Decide which model leads, given a single claim that GPT-6.3 Astra now beats Fable at game work. Decide whether long multi-agent runs fit D34, under which the owner runs every Fable session himself.

**Owner time.** Calibration, phone feel sessions, kill lists and listening passes are the cheapest high-value inputs, and they are the only route to evidence on touch, device frame rate and sound.

## Open questions the research could not settle

**Can a game climb from 7 to 9 this way?** No source documents an agent-built game moving from 7 to 9 or above under independent review. No source measures how well vision-model scores track human judgement in the 7 to 9.5 range. The ranked process changes above are a synthesis of adjacent evidence, not a proven recipe.

**How fast is it on the phone?** No three.js pass has been timed on an iPhone 17 Pro. Nalati has never been measured on a device. Every phone budget in these notes is an estimate.

**Do the hardest parts have any precedent?** None was found for:
- an agent-built horse with a rider;
- eagle flight in three.js;
- a gouache renderer that holds up at PS5 density.

Nobody in the research has looked at the visual quality of `threejs-procedural-animals`.

**Are the scores themselves reliable?** It remains unclear whether round-to-round drops on untouched rows are reviewer variance or real regressions. Whether the camera aspect bug has depressed Nalati's graphics and UI scores is also unknown.

**What would players think?** Whether simulated adventurers read as alive or as fake to this owner has not been tested. Nor is it known whether the thresholds proposed here (30 s gaps, 900 ms tells, two attackers) match his taste. Only his own play can settle that.

**What has changed in iOS 26?** Two platform behaviours need checking on a real phone: haptics through the switch control after iOS 26.5, and Safari's 60 fps page cap.
