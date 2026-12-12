# Genshin Impact as a phone action RPG: combat, traversal, world density, return loops, co-op, rendering and sound

Research date: 12 December 2026. Labels used throughout:
**[P]** = primary (said or published by HoYoverse/miHoYo staff, or in their talks
and slides); **[S]** = secondary (press, analysts, community testers, wikis);
**[I]** = my inference. "Not published" means I found no number from any source.

Research limits for this session (the report writer should know this):
- The shared web-search budget ran out after about ten searches. Most of the
  work was done by fetching known URLs.
- The main community wiki (genshin-impact.fandom.com) returned HTTP 402 to
  every fetch, including its API. IGN, Sportskeeda, Progameguides, Icy Veins,
  GameSpot and Destructoid also refused fetches. Several standard numbers
  (stamina costs for sprinting and climbing, the length of a game day,
  auto-target rules, weekly boss and Abyss rules) could therefore not be
  confirmed. They are listed under Gaps and not stated as facts.
- The GDC 2021 talk by Haoyu "Hugh" Cai was found only as its abstract. I found
  no transcript.

---

## 1. Combat on touch: targeting, strings, charged and plunging attacks, dodge, reactions, switching, tells, hit-stop, camera, difficulty

### Takeaway
Genshin's combat feel comes from a few small, measurable things. Hit-stop is
very short and varies by weapon: 0.03 s on a sword hit, 0.15 s on a claymore
finisher, plus 0.06 s while the enemy's poise is unbroken. A dash takes about
20 frames, and dashing again within 0.8 s triggers a penalty. A fixed elemental
"aura" decays in roughly 10 s and is reapplied at most once every 3 hits or
2.5 s. Together these turn mashing into a choice of which element to apply
next, and character swapping is the verb that makes that choice. Developers say
little in public about touch targeting or enemy tells. Almost all of the
numbers come from community frame-data testers (KQM, Keqing Mains).

### Cited Findings
**Framing and design intent**
- [P] "Every character in Genshin Impact wields a single element, from which
  their skills and combat style are derived." miHoYo, 27 Sep 2020 —
  [Wccftech](https://wccftech.com/genshin-impact-interview-launch-content-updates-next-gen-console-plans/)
- [P] The party has four characters and the player switches between them in
  combat. There are seven elements, and combining them triggers reactions (for
  example Hydro plus Cryo freezes an enemy) —
  [Wikipedia, citing official material](https://en.wikipedia.org/wiki/Genshin_Impact)
- [S] Critics praised the combat and the open world, but criticised the endgame
  and monetisation. Metacritic scores: iOS 82, PC 84, PS4 81, PS5 86 —
  [Wikipedia](https://en.wikipedia.org/wiki/Genshin_Impact)

**Frame data and timing [S, KQM Theorycrafting Library; frames counted at 60 fps]**
- [S] A dash (normal or alternate) takes about 20 frames and a jump about 30,
  give or take 13 frames. A dash or jump cancels the same amount of recovery as
  a Skill or Burst. Most Normal Attacks can be cancelled by Skill, Burst, dash,
  jump or swap before the hit goes through. Bow charged attacks cannot be
  buffered —
  [KQM Frames](https://library.keqingmains.com/combat-mechanics/frames)
- [S] Input lag: the animation usually starts 2 frames after the input. The
  testers suggest adding about 10 frames to every attack for a human player —
  [KQM Frames](https://library.keqingmains.com/combat-mechanics/frames)
- [S] The swap delay is about 90 ms plus network ping. This replaced earlier
  estimates of "ping + 50" and "2 × ping." The commonly cited 1 s swap cooldown
  could not be confirmed this session (see Gaps) —
  [KQM Evidence: Frames](https://library.keqingmains.com/evidence/combat-mechanics/frames)
- [S] Dash i-frames: no primary or tested figure was found. A retailer blog
  claims an 18-frame (300 ms) window starting about 40 ms after input. It cites
  no tests, so treat it as unverified —
  [BitTopup blog](https://news.bittopup.com/news/ayaka-mona-sprint-guide-300ms-i-frames-combat-tips)
- [S] An enemy dodge test (a large slime's jump attack) measured 3 startup
  frames and "probably 20 active frames give or take 1." Elemental Bursts give
  long idle i-frames during their cut-in. Keqing's measured invulnerability
  totalled 347 frames (5.78 s) —
  [KQM Evidence: Frames](https://library.keqingmains.com/evidence/combat-mechanics/frames)
- [S] Dashes spaced 0.8 s apart or less (96 frames at 120 fps) trigger the
  consecutive-dash cooldown. Hitlag extends that window —
  [KQM Evidence: Movement](https://library.keqingmains.com/evidence/general-mechanics/movement-and-physics)
- [S] A standard combo is 4 or 5 hits, and a dash at the end cancels the
  recovery so the next string starts sooner. Bursts give invincibility, and
  sprinting can too, though it is harder to time —
  [Gamepressure](https://www.gamepressure.com/genshin-impact/advanced-guide/z9db12)

**Hit-stop ("hitlag") table [S]** —
[KQM Frames](https://library.keqingmains.com/combat-mechanics/frames)

| Weapon   | Attack                    | Hitlag |
|----------|---------------------------|--------|
| Sword    | N1, N2                    | 0.03 s |
| Sword    | Charged                   | 0 s    |
| Claymore | Spinning/slashing charged | 0.03 s |
| Claymore | Final charged hit         | 0.15 s |
| Polearm  | Charged                   | 0 s    |
| Bow      | Normal and charged        | 0 s    |
| Bow      | Charged headshot          | 0.12 s |
| Catalyst | All                       | 0 s    |

- [S] Add 0.06 s of hitlag when the enemy's poise is unbroken. Attack speed
  does not change hitlag. During hitlag the animation slows to 1% (5% in some
  cases) rather than freezing completely —
  [KQM Frames](https://library.keqingmains.com/combat-mechanics/frames)

**Poise and stagger [S]** —
[KQM Poise](https://library.keqingmains.com/combat-mechanics/poise)
- Actual poise damage = poise damage × vulnerability. Interruption-resistance
  sources stack by lowering vulnerability. Poise resets when vulnerability ends.
- Stagger levels as impulse type with (horizontal, vertical) force: 0 Mute,
  1 Shake, 2 Light (200, 0), 3 Heavy (200, 0), 4 Heavy (800, 0), 5 Air
  (480, 600), 6 Air (655, 800), 7 Air (0, 800), 8 Air (795, 900),
  9 Air (1200, 600). Level and position matter: Ningguang's charged attack
  gives Level 2 on flat ground but Level 3 at a meteorite's edge.

**Elemental reactions: the decision layer [S]**
- Standard internal cooldown (ICD): a hit applies an element at most once
  every 3 hits or once every 2.5 s. The 3-hit counter resets when the 2.5 s
  timer resets —
  [KQM ICD](https://library.keqingmains.com/combat-mechanics/internal-cooldown)
- Sources apply 1U, 1.5U, 2U, 4U or 8U of element. An applied aura is taxed to
  0.8× its size. Decay per unit: 1U 11.875 s, 2U 7.5 s, 4U 5.31 s. A second
  formula on the same page gives total duration as 2.5 × U + 7 s, which is
  9.5 s for 1U. The page does not reconcile the two figures. Strong
  Melt/Vaporize multiplies damage by 2.0×, weak by 1.5× —
  [KQM Gauge Theory](https://library.keqingmains.com/combat-mechanics/elemental-effects/elemental-gauge-theory)
- Reaction numbers —
  [KQM Transformative](https://library.keqingmains.com/combat-mechanics/elemental-effects/transformative-reactions):
  - Overloaded: 5 m AoE, poise 90.
  - Superconduct: −40% Physical RES for 12 s, 5 m AoE.
  - Freeze duration = 2·√(5·gauge + 4) − 4 seconds.
  - Swirl: 6 m AoE and spreads the element.
  - Crystallize: no damage, drops a shield, 1 s ICD per enemy.
  - Burning: ticks every 0.25 s.
  - Bloom: the Dendro Core explodes after 6 s in a 5 m AoE, or at once when a
    6th core appears. Self-damage is cut by 95%.
  - Electro-Charged: ticks every 1 s.
- [S] Version 6.0 "Luna I" (Nod-Krai, September 2025) added a new family of
  Lunar reactions (Lunar-Charged, Lunar-Bloom) and "Moonsign," which rewards
  fielding several Nod-Krai characters. A reviewer warned of power creep —
  [Gamespace](https://gamespace.com/all-articles/news/genshin-impact-version-luna-i-impressions)

### Inferences
- [I] Hit-stop rule: 30 ms on light hits, 120 to 150 ms on finishers and weak
  points, plus 60 ms while the enemy still has poise. Slow the animation to
  about 1 to 5% speed instead of freezing it. A bot can measure this as frames
  where the attacker's animation time advances by 5% or less.
- [I] Dash rule: a dash of about 0.33 s. Stamina use grows when dashes come
  within 0.8 s of each other, so dash-spamming becomes a resource choice.
- [I] Reactions give even one-button fights a decision because an aura lasts
  roughly 9 to 12 s and can only be reapplied every 3rd hit or every 2.5 s.
  The player picks the next element instead of picking the next button. A
  small game with one hero can copy this with two "status" verbs: a fire arrow
  and a lance charge that ignites, or rain plus lightning on the steppe. Give
  each a 9 to 12 s window and a 2.5 s reapply limit.
- [I] Worked example: Freeze from a 1U aura plus a 1U trigger.
  Gauge = 2 × min(0.8, 1) = 1.6, so duration = 2·√(12) − 4 ≈ 2.9 s. That is a
  useful size for a "crowd-control window" in a phone game.
- [I] Enemy tells: nothing published was found (see Gaps). The tested enemy
  attack (3 startup frames, about 20 active frames) shows that Genshin does not
  depend on long wind-ups for small enemies. Readability comes from big,
  slow elite attacks plus the player's dash and Burst i-frames.

### Gaps
- Auto-targeting and soft lock (target cone, range, priority, how far the hero
  slides toward a target), the camera's behaviour in fights, damage-number
  rules, and how combat changes on touch. I found no developer statement and
  could not fetch a frame-data source. The wiki that documents these was
  blocked.
- Exact charged-attack and plunging-attack frames and stamina costs (they vary
  by character). The commonly quoted 1 s character-swap cooldown is not
  verified here.
- Difficulty curve in the first hours: only the World Level steps were found.
  World Level rises at Adventure Rank 20, 25, 30, 35, 40, 45, 50, 55 and 58
  [S] ([Wikipedia](https://en.wikipedia.org/wiki/Genshin_Impact)).
- A Famitsu interview on the battle system (30 Sep 2022) is cited by
  Wikipedia, but I could not find or fetch it.

---

## 2. Movement and traversal: stamina, sprint, climb, glide, swim, travel tools, collision, animation

### Takeaway
Traversal draws on one 240-point stamina bar. It refills after a 1 s delay at
about 30/s, so an empty bar is full again in 8 to 9 s. Gliding is the measured
standout: it drains 2.86 stamina per second, moves at 6.09 m/s on a 17.5° path
and carries about 487 m on a full bar. That is roughly the width of a
500 m zone. Later regions added special travel tools: Fontaine's underwater
diving, Natlan's saurians and Nightsoul, and Nod-Krai's Kuuvahki. Natlan was
criticised for requiring a specific character to cross terrain. Nod-Krai went
back to "baseline mobility."

### Cited Findings
- [S] Stamina starts at 100. Maxing each nation's Statues of The Seven adds
  70, so three nations give the cap of 240 —
  [HoYoLAB, "Genshin Science: Gliding", Ver. 2.6](https://www.hoyolab.com/article/4566517)
- [S] KQM's sprint model uses 240 capacity, a base dash cost of 15, a 1 s regen
  delay and 30/s regen, so a full regen takes about 8.5 s —
  [KQM Evidence: Movement](https://library.keqingmains.com/evidence/general-mechanics/movement-and-physics)
- [S] Glide figures —
  [HoYoLAB, Siraha, 2022](https://www.hoyolab.com/article/4566517):
  - Drain 240 st over 83.77 s ≈ 2.86 st/s.
  - Fall speed 1.83 m/s, constant whatever the horizontal speed.
  - Horizontal speed 5.81 m/s, combined 6.09 m/s.
  - Glide angle 17.5°; distance about 487 m for 154 m of height lost.
  - Distance with a drain reduction m is L = 487 / (1 − m), so −20% gives
    608 m and −45% gives 885 m.
  - Skills from Keqing, Venti, Zhongli and Albedo raise the take-off height.
- [S] Movement speed does not affect gliding speed, and movement-speed buffs
  stack additively —
  [KQM Evidence: Movement](https://library.keqingmains.com/evidence/general-mechanics/movement-and-physics)
- [S] Water travel: every body type swims underwater at the same speed. The
  Waverider boat crossed a test segment in 634 frames against 870 for
  swimming, about 1.37× faster. The page's distance units are unclear —
  [KQM Evidence: Movement](https://library.keqingmains.com/evidence/general-mechanics/movement-and-physics)
- [S] Stamina reducers —
  [HoYoLAB exploring guide 4.5, 2024](https://www.hoyolab.com/article/26982284);
  [HoYoLAB gliding article](https://www.hoyolab.com/article/4566517):
  - Two Anemo characters in the party: −15% stamina use and +10% movement
    speed.
  - Food: −20 to 25% for 900 to 1800 s; only the last dish eaten applies.
  - Character passives: −20% climbing (Xiao, Candace), gliding (Amber, Venti,
    Collei), sprinting (Kazuha, Kaeya and others) or swimming (Beidou,
    Kokomi).
  - Day or night passives: Dehya +10% speed from 06:00 to 18:00, Rosaria at
    night.
- [S] Running out of stamina while swimming drowns the character, who
  respawns at the last solid ground —
  [search summary of guides](https://progameguides.com/genshin-impact/how-to-increase-stamina-in-genshin-impact)
- [S] Natlan (5.0, Aug 2024):
  - Saurian Indwelling lets the player control dinosaur-like creatures, each
    species with its own movement ability.
  - Phlogiston fuels Nightsoul traversal. Liquid and gaseous Phlogiston harms
    the player without the right traversal.
  - Critics said Natlan's tall cliffs are "nearly impossible" without the right
    character's kit. Screen Rant called the verticality and speed "memorable."
  — [The Nerd Stash](https://thenerdstash.com/?p=707276);
  [BlueStacks guide](https://www.bluestacks.com/blog/game-guides/genshin-impact/gi-map-guide-en.html)
- [S] Nod-Krai (Luna I, Sept 2025) "is designed around baseline mobility, so
  it's far less tedious to explore without specific characters." Puzzles that
  need the Kuuvahki moon power place a nearby Kuuhenki that lends it
  temporarily —
  [Gamespace](https://gamespace.com/all-articles/news/genshin-impact-version-luna-i-impressions)
- [P] Inspirations include *The Legend of Zelda: Breath of the Wild* —
  [Wikipedia](https://en.wikipedia.org/wiki/Genshin_Impact). [S] Naavik argued
  that Genshin's elemental world interactions (Cryo freezing water, Pyro
  lighting fires) are thinner than Breath of the Wild's physics and chemistry
  systems —
  [Naavik, 20 Dec 2020](https://naavik.co/?p=881)

### Inferences
- [I] Stamina rule for a phone zone: a 240-point bar, a 1 s regen delay and
  30/s regen. Glide-like gear (here the eagle or a downhill gallop) drains
  about 1.2%/s of the bar. Climbing and sprinting drain faster (not measured
  here). A bot can check that an empty bar is full again within 8 to 9 s of
  rest.
- [I] Genshin's glide carries about 487 m on a full bar. In a 500 m zone, one
  full glide should not cross the whole zone, or the zone feels small. Either
  shorten the drain or cap the height. For example, aim for 150 to 250 m from
  the highest vista.
- [I] Region-locked travel tools upset players when crossing ground depends on
  a single character (Natlan). Lending the tool on site works better (the
  Nod-Krai Kuuhenki). A zone game should never let a key ledge depend on gear
  the player may not own yet. Put a lending object within 30 m of every such
  gate.

### Gaps
- Exact stamina costs for sprinting (per second and the opening burst),
  climbing per second, a climb jump, and swimming. They were not reachable this
  session (wiki blocked), so they are not stated.
- Collision tolerance (step height, ledge forgiveness, "climb anything" rules),
  fall-damage thresholds, and walk and run speeds in m/s. KQM gives only
  relative speeds by body type.
- Animation: no developer talk was found on starts, stops, turns, idles or
  personality in motion. Body types (adult, teen and child, male and female)
  differ measurably in speed and cliff-dash velocity [S]
  ([KQM movement](https://library.keqingmains.com/general-mechanics/movement-and-physics)),
  but I found no design statement explaining why.
- Snezhnaya (version 7.x, from August 2026) traversal: no source could be
  fetched. Wikipedia only dates the 7.0 update to about 12 Aug 2026.

---

## 3. World density: what fills the world, spacing, map pull, later regions

### Takeaway
Genshin fills its world with a tiered chest economy. Across the game, roughly
45% of chests are Common, 38% Exquisite, 11% Precious and 4% Luxurious. On top
of the chests sit element "oculi" collectibles, seelies, time trials, puzzles,
camps and region quests. Counts are well documented: 4,950 unique chests as of
February 2023, and Sumeru alone had 1,216 by version 3.4. Spacing per square
kilometre and time between rewards were not published by anyone I could reach.
Analysts criticise the rewards as small, because valuable rewards would compete
with the gacha.

### Cited Findings
- [S] Chest totals by tier, compiled by a HoYoLAB collector up to Sumeru 3.1:
  Luxurious 173, Precious 454, Exquisite 1,522, Common 1,799. The listed
  per-region parts sum to less than these totals, and the author does not
  explain the gap —
  [HoYoLAB chest tally](https://www.hoyolab.com/article/187885)
- [S] Per-region examples from the same tally:
  - Mondstadt core: Luxurious 19, Precious 21, Exquisite 292, Common 189, with
    sub-areas listed separately (for example Starfell Valley 53 Exquisite and
    122 Common).
  - Liyue: 31 Luxurious.
  - Dragonspine: 11 Luxurious and 38 Precious.
  - Sumeru 3.0: Luxurious 22, Precious 38, Exquisite 126, Common 346.
  — [HoYoLAB](https://www.hoyolab.com/article/187885)
- [S] "Remarkable" chests, rewards for finishing local quest chains, were added
  from Inazuma 2.2: 46 in Inazuma 2.2, 40 in Sumeru 3.0 and 30 in Sumeru 3.1 —
  [HoYoLAB](https://www.hoyolab.com/article/187885)
- [S] 4,950 unique chests game-wide as of 1 Feb 2023. Sumeru had 1,216 by 3.4,
  with Dharma Forest at 572 and Great Red Sand at 354. Later patch areas:
  Fontaine 4.2 (Morte and Erinnyes) 207, including 10 Luxurious; Chenyu Vale
  4.4 had 152 above and below ground; Nostoi 4.6 had 151 —
  [search summary of Progameguides, Gameleap and Sportskeeda](https://progameguides.com/genshin-impact/how-many-total-chests-are-there-in-genshin-impact/)
  (secondary; I could not fetch the pages themselves)
- [S] Before version 1.1, some chests sealed in ice, rock or vines did not
  count toward the area counters. Counts shift with patches —
  [search summary](https://www.hoyolab.com/article/187885)
- [S] Sumeru's Aranara quest asks the player to find 76 Aranara. Tsurumi
  Island runs a 3-day cycle for its monsters and chests —
  [HoYoLAB guide](https://www.hoyolab.com/article/26982284)
- [S] Naavik's critique:
  - Waypoints appear on the map once unlocked, and unlocking them involves no
    puzzle, unlike Breath of the Wild's Shrines.
  - Rare progression materials come from dungeons, so exploring the world
    becomes a "locate-and-grind" loop.
  - "GI does not reward world exploration with meaningful items," because
    such rewards would devalue the gacha.
  - Dragonspine's Subzero Climate (1.2) was "a step forward."
  — [Naavik, Dec 2020](https://naavik.co/?p=881)
- [S] Nod-Krai expanded the Anecdotes system: familiar characters now turn up
  at random in the world —
  [Gamespace](https://gamespace.com/all-articles/news/genshin-impact-version-luna-i-impressions)
- [P] PS5 technical director Zhenzhong Yi: "We hope to create a world with vast
  landscapes full of landmarks, mysteries, and thousands of details in every
  corner." (Translated from Persian, from a GamesIndustry.biz piece) —
  [Digikala translation](https://www.digikala.com/mag/making-genshin-impact-shine-on-everything-from-mobile-to-ps5/)

### Inferences
- [I] Chest-tier ratio to copy: about 45 / 38 / 11 / 4 (Common / Exquisite /
  Precious / Luxurious). Precious and Luxurious chests sit behind puzzles,
  bosses or quest chains, and Common ones sit in plain sight or by camps.
- [I] Proposed density table for one 500 × 500 m (0.25 km²) zone. This is not
  Genshin data. It is scaled to the reviewers' targets (something noticed every
  20 to 40 s, an interaction every 1 to 2 min) at a run speed of about
  5 m/s. That speed is an assumption, since Genshin's run speed is not
  published here; glide is 5.8 m/s horizontal.

| Item (per 500 m zone)           | Count | Bot check                   |
|---------------------------------|-------|-----------------------------|
| Caches, plain sight (Common)    | 16-20 | 1 within 120 m of any road  |
| Caches, guarded/puzzle (Exq.)   | 12-15 | each next to a camp/puzzle  |
| Caches, hard (Precious)         | 4-6   | gated by puzzle or elite    |
| Caches, top (Luxurious)         | 1-2   | end of quest/vista chain    |
| Orb-like collectibles           | 20-30 | ≤ 60 m apart on climb lines |
| Light puzzles (2-5 min)         | 6-8   | each pays a cache           |
| Timed challenges (≤ 60 s)       | 3-5   | each pays a cache           |
| Guide spirits leading to a cache| 2-3   | path 40-120 m               |
| Enemy camps                     | 5-8   | ≥ 80 m apart                |
| Vistas / waypoints              | 3-4   | one in sight from every pt  |
| Gatherables (herbs, ore)        | 60+   | cluster of 3-6 per 50 m     |
| Small quests / NPC asks         | 4-6   | 1 start visible from camp   |

- [I] At 5 m/s, 30 s of travel covers 150 m. A bot can sample random 150 m
  walks and assert that at least one interactable or visible landmark falls
  within 30 m of the path.
- [I] Later regions moved density into vertical and underground layers:
  Chenyu Vale put 152 chests across surface and underground, Fontaine added
  underwater space and Natlan added cliffs. A small zone can copy this with a
  cave or gorge layer under the steppe.

### Gaps
- No published or measured spacing (chests per km²), average time between
  rewards, or Teyvat area in km² could be confirmed this session.
- Oculi counts per region (Anemoculus, Geoculus and so on) and how the map
  draws the player without markers (statue map reveals, sightline landmarks)
  were not reachable. No developer talk on exploration design was found.
- Natlan and Nod-Krai chest and collectible counts were behind blocked pages.

---

## 4. Return loops: what brings players back, and what they resent

### Takeaway
Genshin's daily return is a small fixed chore: four commissions worth 10
premium-currency units each plus a 20-unit bonus. Commissions now mix with
"Adventure Encounters" (4.1) so players can choose activities. A
time-regenerating energy, Original Resin, gates the rewards from bosses and
dungeons. The cap rose from 120 to 160 (1.1) and to 200 (4.7, June 2024), and
regeneration has stayed at 1 per 8 minutes. Analysts and players resent Resin
ending sessions and the daily reset as a chore. In 2025 the developers added
softer "5 of 7 days" attendance rewards. Of these loops, the timers,
commissions, region reputation, collection logs and housing work with no
network or purchases.

### Cited Findings
- [S] Daily commissions: 4 × 10 Primogems plus a 20-Primogem bonus at the
  Adventurers' Guild makes 60 a day, about 2,520 per 42-day patch.
  Commissions with long NPC dialogue are "quite the hassle" —
  [Yahoo/Inquirer](https://sg.news.yahoo.com/genshin-impact-to-get-new-daily-commissions-system-similar-to-honkai-star-rail-in-version-41-090941318.html);
  [search summary](https://gamerant.com/genshin-impact-most-important-daily-tasks/)
- [P via S] 4.1 (27 Sep 2023) added Adventure Encounters. Points come from
  quests, events, exploring and gathering, and share a reward cap with
  commissions (for example two commissions plus two encounters). It unlocks at
  Adventure Rank 35. HoYoverse said it aims to "give players more content
  options" while "preserving the game's original gameplay and rewards" —
  [Yahoo/Inquirer](https://sg.news.yahoo.com/genshin-impact-to-get-new-daily-commissions-system-similar-to-honkai-star-rail-in-version-41-090941318.html)
- [S] Launch Resin: cap 120, 1 point per 8 minutes, Fragile Resin restores 60,
  and players could buy refills with Primogems up to 6 times a day —
  [Gamepressure, Oct 2020](https://www.gamepressure.com/genshin-impact/original-resin/zfdad6)
- [P via S] Developer discussion on 22 May 2024: the Resin cap rises from 160
  to 200 in 4.7 (5 June 2024), five Condensed Resin can be crafted at once,
  and the friend cap rises to 100. The first raise, 120 to 160, came in 1.1.
  Players asked for faster regeneration, which did not come —
  [Siliconera](https://www.siliconera.com/increased-resin-cap-will-be-in-genshin-impact-version-4-7/);
  [search summary](https://www.destructoid.com/genshin-impact-will-increase-its-resin-cap-in-version-4-7/)
- [S] Condensed Resin: spending 40 instead of 20 gives double dungeon
  rewards —
  [Gamepressure](https://www.gamepressure.com/genshin-impact/advanced-guide/z9db12)
- [S] Naavik: "Resin ... turns sessions into a checklist," implying "a session
  ends when Resin runs out, which works against exploration." They suggest
  Resin should drop at random in the open world to link the two loops —
  [Naavik](https://naavik.co/?p=881)
- [S] Luna I (Sept 2025) added "To Temper Thyself and Journey Far." Players
  who spend Resin and do dailies on 5 of 7 days earn a free Constellation for
  some characters, capped at 4 a year —
  [Gamespace](https://gamespace.com/all-articles/news/genshin-impact-version-luna-i-impressions)
- [S] Other modes: Genius Invokation TCG card game (3.3, Dec 2022) and
  Miliastra Wonderland creation mode (Luna II, Oct 2025) —
  [Wikipedia](https://en.wikipedia.org/wiki/Genshin_Impact)
- [S] Press themes: "endgame grind" (PC Gamer, Oct 2020) and "live-service
  burnout" (Kotaku, Aug 2022), from article titles in Wikipedia's references —
  [Wikipedia refs](https://en.wikipedia.org/wiki/Genshin_Impact)
- [S] A Swedish thesis studies "dark design patterns" in Genshin. It timed out
  on fetch, so its findings are not used —
  [DiVA](https://www.diva-portal.org/smash/get/diva2:1669147/FULLTEXT01.pdf)

### Inferences
- [I] At 1 per 8 min, a 200 cap fills in 26.7 h (160 took 21.3 h). The cap is
  sized so a once-a-day player wastes nothing. An offline zone can copy this
  with a local-clock "provisions" meter that fills in about 24 h and is spent
  on optional rewards, never on core exploration.
- [I] Return loops that need no network or purchases, ranked by fit:
  1. Daily camp errands: 3 or 4 short tasks, about 10 min in total, seeded by
     the date, with a bonus for finishing all of them.
  2. Respawning gatherables and camps on a 1 to 3 day local clock. Tsurumi
     Island runs on a 3-day cycle.
  3. A per-zone reputation track with an unlock at each level.
  4. A collection log (caches, orbs, vistas, eagle sightings) with a
     percentage.
  5. A camp hub to decorate (Genshin's teapot home).
  6. A weekly "warlord" elite with a capped reward.
  7. A rotating trial ladder (Genshin's Abyss and Theater).
  Leave out anything that is a premium currency, a gacha or a social
  leaderboard.
- [I] Things to avoid copying: long dialogue before a daily task, a hard daily
  reset that punishes a missed day (use "5 of 7 days" instead), and an energy
  meter that stops exploration.

### Gaps
- Weekly boss rules (3 discounted claims a week at half Resin, as widely
  reported), Spiral Abyss reset cadence, Imaginarium Theater (4.7) and
  Stygian Onslaught (5.x), the battle pass structure, reputation level counts
  and Serenitea Pot details were all on blocked pages. They are not verified
  here.

---

## 5. Co-operative play

### Takeaway
Co-op is drop-in, up to four players, unlocked at Adventure Rank 16. The
party shrinks to fit: 2+2, 2+1+1 or 1+1+1+1. Guests cannot open chests, lift
oculi or progress the main story in the host's world. The developers stated at
launch that nothing requires co-op. Strangers coordinate mostly through
character stickers and emojis, plus a few rituals. Elements make teams
naturally complementary.

### Cited Findings
- [P] "there are no stages, events, or challenges that can only be completed in
  co-op mode" — Sam Lai, head of communications, 25 Sep 2020 —
  [RPG Site](https://www.rpgsite.net/interview/10285-genshin-impact-the-right-before-its-about-to-launch-interview)
- [P] Co-op supports up to 4 players, the party size shrinks with player
  count, and it unlocks at Adventure Rank 16 —
  [Wikipedia](https://en.wikipedia.org/wiki/Genshin_Impact)
- [S] Rules —
  [Gamepressure](https://www.gamepressure.com/genshin-impact/coop-how-to-unlock/zcdadc):
  - Party split: 2 players have 2 characters each; with 3 players the host has
    2 and the others 1; with 4 players everyone has 1.
  - A player cannot join a world whose World Level is lower than their own.
  - No joining while the host is mid-main-quest, and main quests are
    interrupted when someone joins.
  - Domains forbid duplicate characters.
  - At a Ley Line reward each player decides alone whether to spend their own
    Resin.
  - The Spiral Abyss and shops are unavailable.
  - Guests cannot open chests, lift Anemoculi or Geoculi, or upgrade statues.
  - Cross-platform play requires the same server.
- [S] Communication and etiquette —
  [Screen Rant](https://screenrant.com/genshin-impact-co-op-rules-players-communication-domain/):
  - Character emojis stand in for text.
  - Paimon's "Ship out!" emoji signals a deliberate exit.
  - Guests "jump or wiggle" to show they are ready.
  - Guests ask before taking the host's resources.
  - The host sends Domain invites, kicks players and can block from the
    "Recent Co-Op Players" list.
- [S] Stickers are used more often than plain text, per a student
  linguistics paper —
  [NTU paper](https://bond-lab.github.io/Language-Technology-and-the-Internet/papers/2021-ass1/SoH_CLARISSA_CHONG_KAI_QING-HG2052_Assignment_1.pdf)
  (search summary). [S] There is no built-in voice chat and players use
  Discord. One source says text chat only works inside a session. That
  conflicts with the friend chat others describe, so it is unresolved —
  [CyberPost](https://cyberpost.co/?p=1308729) (search summary)
- [P via S] The friend cap was raised to 100 in 4.7 —
  [Siliconera](https://www.siliconera.com/increased-resin-cap-will-be-in-genshin-impact-version-4-7/)

### Inferences
- [I] For a solo, offline zone, "shared" feel can come from:
  1. Ghost stickers: pre-authored "traveller notes" at vistas, in the spirit
     of other players' signatures.
  2. An NPC companion party that fills the co-op roles; here the eagle can
     spot, mark and stun.
  3. A local "best time" board for each timed challenge.
  4. Emote-style quick reactions to NPCs.
  None of these need a network.
- [I] The co-op rule that guests take no permanent progress from the host's
  world maps to a solo rule: every cache is one-time per save, so the world
  never pays the same reward twice.

### Gaps
- The quick-message system, how open-world events scale with player count,
  and event leaderboards. No sources were reachable.

---

## 6. The look and running it on phones

### Takeaway
The developers built two Unity pipelines, mobile first and console second.
Both use PBR-based stylised rendering with real-time time of day and weather.
The art target was explicitly "fresh, bright, clean, anime-like," not "dirty,
noisy, dark." They chose mature techniques and avoided ACES tone mapping
because it did not fit the style. Captured frames show the cheap tricks: grass
as opaque 2 to 4 triangle blades bent in the vertex shader by a top-down
trample texture, a 3k-triangle sky sphere with sprite cloud layers baked to a
128 × 128 sky colour texture that is reused for fog and water, two-pass
inflated-hull outlines, 4 shadow cascades on mobile, and a lower render
resolution upscaled before the UI. Almost all of the mobile-tier techniques
work in WebGL2.

### Cited Findings
**Developer talks [P]**
- GDC 2021, "'Genshin Impact': Crafting an Anime Style Open World," by Haoyu
  "Hugh" Cai (producer, miHoYo CEO). It covers why the team chose an anime
  style, its art pillars, character and setting design, the open-world
  pipeline and key features. Only the abstract could be read —
  [GDC Vault](https://www.gdcvault.com/play/1027538/Crafting-an-Anime-Style-Open)
- Unite Seoul 2020, given again at Unity Dojo Japan in 2021, by Zhenzhong Yi
  (studio technical director) —
  [slides on Docswell](https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi):
  - Two customised pipelines, console/PC and mobile. Mobile is the primary
    development platform.
  - PBR-based and stylised, with real-time lighting for time of day and
    dynamic weather.
  - Over half of the console features use compute shaders.
  - PS4 Pro renders native 4K; the base PS4 renders 1440p and outputs 1080p.
  - Shadows: up to 8 cascades. The first 4 update every frame and the last 4
    are interleaved, so 5 update per frame and every cascade updates within
    8 frames.
  - A penumbra mask at 1/4 × 1/4 resolution cut soft-shadow cost from
    2–2.6 ms to 1.3–1.7 ms.
  - AO: HBAO for small detail, AO volumes for large static shapes, capsule AO
    for characters. Computed at half resolution and bilaterally upsampled.
  - Volumetric fog is voxelised to the light clusters, temporally filtered and
    costs less than 1 ms. Fog parameters vary by area and are streamed.
  - God rays come from a separate half-resolution pass that ray-marches up to
    5 cascades.
  - Reflection probes are stored as a mini G-buffer, relit at runtime one
    probe per frame, and compressed to BC6H.
  - Ambient uses 3-band spherical harmonics (SH). Indoor and outdoor are split
    by interior marks.
  - HDR10 from version 1.2. ACES was not used because it did not fit the
    style.
  - Art target: "Fresh, bright, clean, anime-like" rather than "Dirty, noisy,
    dark."
  - Philosophy: avoid excessive features, choose practical mature technology,
    "cool-looking techniques don't necessarily fit the game's style," "No
    time for trial and error," and systemic features compound.
- [S] A summary of the same talk adds:
  - Shadow draw distance 800 m.
  - Shadow and local-light SH are baked every few hours of game time and
    interpolated by time of day.
  - The hue shift of SDR tone mapping is simulated in the colour-grading LUT,
    because reworking assets for HDR cost too much.
  — [nugglet.github.io](https://nugglet.github.io/posts/2022/12/console_graphics_rendering_pipeline_genshin_impact)
- [P] Yi on PS5 (2021): a multiplatform design where "every gameplay feature
  doesn't depend heavily on hardware." The PS5 framework and loading system
  were rebuilt. Ray tracing was skipped to keep the art style —
  [Digikala translation of GamesIndustry.biz](https://www.digikala.com/mag/making-genshin-impact-shine-on-everything-from-mobile-to-ps5/)
- [P via S] Yi (Nov 2020): the engine was developed for mobile, so a straight
  platform switch to PS4 was impossible. Team motto as quoted: "if art wants
  it, we find a way to do it" —
  [Naavik](https://naavik.co/?p=881)

**Frame captures by a graphics programmer [S]** —
[Habr, Pavel Kornev, 20 Jan 2025](https://habr.com/en/articles/874866);
captured at maximum quality on desktop and on mobile through an emulator.
- Characters:
  - 16–20k triangles each.
  - Drawn in two passes: base colour (emissive in alpha) plus normals, then
    a slightly inflated hull along the normals for the ink outline.
  - Eye highlights are 18-triangle meshes.
  - Characters use a simpler cel shader and do not receive cast shadows. The
    author suspects the controller dims them in shade.
- Environment:
  - PBR-style rocks, buildings and terrain with normal and spec/gloss maps,
    LODs and instancing.
  - 4 shadow cascades on mobile, 6 at max desktop quality.
  - Interior omni shadows are packed into RGBA8.
- Grass:
  - 2–4 triangles per blade and 48–114 per group by LOD.
  - Up to 32 groups per draw call by instancing.
  - Blades are opaque (flowers excepted) to avoid alpha-test overdraw on
    mobile.
  - Wind comes from sin/cos of position plus a noise texture.
  - A top-down trample texture (flattened cones under characters) bends the
    grass on the next frame.
- Trees: 1,300–3,500 triangles with LODs, and distant trees are sprites drawn
  in one batch.
- Sky and water:
  - About 3k-triangle procedural sky sphere, a sun sprite and sprite cloud
    layers.
  - A 128 × 128 sky colour texture, built from lighting parameters and a LUT,
    feeds water reflections and fog.
  - A 128 × 128 cloud texture is built from noise and a mask.
  - Water uses screen-space reflections from the previous frame.
- Post-processing:
  - Bloom downsamples 3 times into one render target, and bloom plus colour
    correction run in a single pass.
  - Motion blur applies to characters and moving objects, not vegetation.
  - Sun shafts are added during shadow compositing.
- Budget:
  - 500–850k triangles per frame including shadows.
  - About 50 UI draw calls.
  - On mobile some effects are off, resolution is reduced and the image is
    upscaled before the GUI.
  - Wasted work: the trample texture still renders indoors.
- [S] Recreating the character shader in Unity requires linear colour space,
  uncompressed clamped ramp textures without mips, non-sRGB "lightmap", normal
  and face-shadow data textures, and the game's custom tangents. The face
  shadow uses a dedicated texture —
  [PrimoToon README](https://github.com/festivities/PrimoToon)

### Inferences
- [I] What works in WebGL2 with three.js:
  - Instanced opaque grass blades with vertex-shader wind and an RGBA8
    trample render target (top-down orthographic, updated each frame).
  - A tiny procedural sky colour texture (128 × 128) reused for fog and water
    tint.
  - Sprite or billboard cloud layers.
  - Inflated-hull outlines (back-face pass).
  - A ramp-texture cel shader with a face shadow map.
  - Hand-tuned LUT grading instead of ACES.
  - Single-pass bloom plus grade.
  - Rendering at about 0.7× resolution and upscaling before the HUD.
  - 2 to 4 shadow cascades, or 1 cascade plus blob shadows on a low tier.
  - Billboard far trees in one batch.
  - Time-of-day SH or ambient keyframes every few game hours, blended.
- [I] What does not fit a phone browser: 8-cascade CSM, clustered deferred
  lighting with about 1,000 lights, SSR (needs a normal G-buffer), voxel
  volumetric fog, runtime-relit reflection probes and HBAO. Use a baked
  height-fog gradient and fake god-ray cards instead.
- [I] Bot-checkable budget for a 500 m zone on a mid-range phone:
  - Under 300k triangles a frame (Genshin desktop max is 500–850k).
  - Under 150 draw calls.
  - Grass under 4 triangles per blade, instanced at 32 or more groups per
    call.
  - Render scale 0.6 to 0.75 on the low tier.
  - Characters under 20k triangles with 2 outline passes at most.

### Gaps
- Published phone frame-rate targets and the mobile quality tiers (presets,
  30/45/60 fps choices, render-resolution steps) were not confirmed this
  session.
- The full content of the GDC 2021 art talk (art pillars, colour scripting,
  terrain and vegetation pipeline) and character-shading internals from a
  developer source were not found. The Habr author says lightmaps are not used
  in the environment; this is not contradicted elsewhere.
- Terrain texturing, LOD and streaming radii, and how the day length is
  scaled.

---

## 7. Music and sound for place

### Takeaway
HOYO-MiX gives each region a distinct palette of real-world folk music over a
Western orchestral base, recorded with major orchestras. Combat gets several
themes per region (3 for Mondstadt and Liyue, 4 for Inazuma) because players
liked them. Fontaine split its sound between above water and underwater.
Composer Yu-Peng Chen left in September 2023. I found no primary statement on
time-of-day music logic.

### Cited Findings
- [P] HOYO-MiX, led by Yu-Peng Chen, wrote the score. The goal was "beautiful
  melodies." Liyue blends Chinese folk music with Romantic-era harmony. Chen
  left on 12 Sep 2023 —
  [Wikipedia](https://en.wikipedia.org/wiki/Genshin_Impact);
  [Yu-Peng Chen](https://en.wikipedia.org/wiki/Yu-Peng_Chen)
- [S/P] Region palettes —
  [Music of Genshin Impact](https://en.wikipedia.org/wiki/Music_of_Genshin_Impact):

| Region   | Palette                                              |
|----------|------------------------------------------------------|
| Mondstadt| Impressionism; piano, tin whistle, lute              |
| Liyue    | Pentatonic folk over Western romantic harmony        |
| Inazuma  | Japanese melody, folk plus electronic rhythm         |
| Sumeru   | Bansuri, sitar, tabla; Scheherazade influence        |
| Fontaine | Romantic European, glass harmonica in combat         |
| Natlan   | Spanish guitar, castanets, Swahili lyrics            |
| Nod-Krai | Celtic and Nordic                                    |

- [S] Mondstadt and Liyue have 3 combat themes each. Inazuma has 4, added
  after Chen saw the response to earlier combat music. Fontaine's underwater
  music uses electronic sounds and vocal chants "to avoid a claustrophobic
  feel." Recording: London Philharmonic Orchestra (Mondstadt, Sept 2019),
  Shanghai Symphony Orchestra (Liyue, 5 days), Tokyo Philharmonic Orchestra
  (Inazuma, about 1.5 months), London Symphony Orchestra (Sumeru, Fontaine).
  The Nod-Krai soundtrack came out 16 Oct 2025. The music producer role passed
  to Yuan Dimeng —
  [Music of Genshin Impact](https://en.wikipedia.org/wiki/Music_of_Genshin_Impact)
- [S] Chen enjoyed writing combat music, using polyphony and Beethoven-style
  orchestration —
  [Yu-Peng Chen](https://en.wikipedia.org/wiki/Yu-Peng_Chen)
- [S, low authority] The login screen has separate moods for dawn, day, dusk
  and night, and familiar melodies return in quieter arrangements after
  dark —
  [game-wisdom.com, search summary](https://game-wisdom.com/?p=34227)
- [P] Sam Lai, 2020: each city brings "a unique visual and audio
  experience" —
  [RPG Site](https://www.rpgsite.net/interview/10285-genshin-impact-the-right-before-its-about-to-launch-interview)

### Inferences
- [I] For a Central Asian steppe zone, the same rule gives one regional
  palette: dombra or komuz plucked strings, kobyz bowed drone, sybyzgy flute
  and throat-singing drones over a small string pad. Make 2 or 3 combat cues
  in the same palette, plus quiet night versions of the day melody. A bot can
  check that the music state changes within 1 s of entering combat, and that a
  separate night stem plays between in-game 19:00 and 05:00.
- [I] Underwater music was changed to avoid a claustrophobic feel. By analogy,
  caves and gorges in the zone should get their own softer stem.

### Gaps
- Primary statements on adaptive music (stems, combat fade times,
  time-of-day switching) and on ambient sound design were not found. A
  HoYoLAB Q&A series with Dimeng Yuan is a lead, but I did not fetch it.

---

## 8. What follows for a small phone-browser zone (synthesis; all [I] unless cited)

### Takeaway
The numbers that transfer from Genshin are:
- hit-stop 30 to 150 ms, slowed rather than frozen;
- dash about 0.33 s, with a penalty for dashes within 0.8 s;
- an element or status aura lasting 9 to 12 s and reapplied at most every 3
  hits or 2.5 s;
- reaction AoEs of 5 to 6 m;
- a 240 stamina bar with a 1 s regen delay and 30/s regen;
- glide-like movement at about 6 m/s, sinking 1.8 m/s, at 17.5°;
- a chest-tier ratio of about 45/38/11/4;
- a daily loop worth about 10 minutes that tolerates missed days;
- cheap, mature stylised rendering: opaque instanced grass with a trample
  texture, a sky colour texture shared with fog and water, hull outlines,
  LUT grading and reduced-resolution upscaling.

### Cited Findings
- Hitlag table, dash 20 frames, consecutive-dash 0.8 s, ICD 3 hits / 2.5 s,
  aura decay and reaction AoEs —
  [KQM Frames](https://library.keqingmains.com/combat-mechanics/frames);
  [KQM Movement](https://library.keqingmains.com/evidence/general-mechanics/movement-and-physics);
  [KQM ICD](https://library.keqingmains.com/combat-mechanics/internal-cooldown);
  [KQM Gauge](https://library.keqingmains.com/combat-mechanics/elemental-effects/elemental-gauge-theory);
  [KQM Transformative](https://library.keqingmains.com/combat-mechanics/elemental-effects/transformative-reactions)
- Stamina 240, glide 2.86 st/s, 6.09 m/s, 17.5°, 487 m —
  [HoYoLAB glide study](https://www.hoyolab.com/article/4566517)
- Chest tiers —
  [HoYoLAB chest tally](https://www.hoyolab.com/article/187885)
- Rendering —
  [Docswell slides](https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi);
  [Habr capture](https://habr.com/en/articles/874866)

### Inferences
**Touch combat rules (bot-checkable)**

| Rule                                  | Target value                 |
|---------------------------------------|------------------------------|
| Light-hit hit-stop                    | 30-50 ms, anim speed <= 5%   |
| Finisher / weak-point hit-stop        | 120-150 ms                   |
| Extra hit-stop vs unbroken poise      | +60 ms                       |
| Normal string length                  | 4-5 hits, dash-cancel at end |
| Dash duration                         | 0.30-0.35 s                  |
| Dash i-frames (unverified in Genshin) | about 0.3 s, start <= 3 fr   |
| Dash stamina                          | ~6% of bar; penalty < 0.8 s  |
| Status aura life                      | 9-12 s                       |
| Status reapply limit                  | every 3rd hit or 2.5 s       |
| Reaction AoE                          | 5-6 m                        |
| Crowd-control window (freeze-like)    | ~3 s                         |
| Input-to-animation latency            | <= 2 frames (33 ms @ 60 fps) |
| Stamina bar / regen delay / regen     | 240 / 1 s / 30 per s         |

- Mounted attacks (sabre and lance on horseback) and the eagle have no
  Genshin source. Treat the eagle as the "swap" verb: a second element or
  status applier with its own cooldown, so a fight always offers a
  "which status next" choice.
- Fairness: elite attacks need a readable wind-up. Genshin's small-enemy
  attacks start in 3 frames, which works only because the hero has generous
  dash and Burst i-frames. In a phone browser with variable frame rate, wind-ups
  of 0.5 s or more on any attack dealing over 15% of player HP are the safer
  choice (inference; Genshin's own values are not published).

**Density table for 500 m**: see section 3.

**Return loops with no network or purchases**: see section 4. Local-clock
daily errands seeded by date, a "5 of 7 days" bonus, 1 to 3 day respawns, a
reputation track, a collection log, a decoratable camp, a weekly elite and a
trial ladder with local best times.

**Cheap stylised look**: see section 6. Instanced opaque grass with a trample
render target, a 128² sky texture shared with fog and water, sprite clouds,
hull outlines, ramp cel shading for the hero and horse, PBR-lite rocks,
LUT grading without ACES, single-pass bloom plus grade, 0.6 to 0.75 render
scale with the HUD at native resolution, and billboard far trees in one draw.

### Gaps
- Everything listed under Gaps in sections 1 to 7. The biggest for this brief
  are touch auto-targeting rules, enemy-tell timings, sprint and climb stamina
  costs, measured reward spacing per km², phone quality tiers and frame-rate
  targets, and adaptive-music rules. All were blocked or unpublished this
  session. They need a second pass when search budget is available, starting
  with the Genshin community wiki pages "Stamina", "Dash", "Co-Op Mode",
  "Original Resin" and "Commissions", and the full GDC 2021 talk video.
