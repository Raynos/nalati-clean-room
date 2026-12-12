# Ghost of Tsushima and Ghost of Yotei: exploration, guidance, activities, pacing, criticism

Scope: Ghost of Tsushima (PS4, July 2020), Director's Cut and Iki Island
(PS5/PS4, August 2021), PC port (May 2024), Ghost of Yotei (PS5, October
2025). Written 12 December 2026.

How to read the tags:
- [P] primary: said or published by Sucker Punch staff (talks, interviews,
  official posts), even when the words reach us through a press write-up.
- [S] secondary: press, guides, wikis, analysts, players.
- "Inference" marks my own reasoning. Every "Transfer" block is inference.
- Zone constants used in every Transfer block (from the brief): 500 x 500 m,
  crossed on horseback in 40 s, so gallop speed is about 12.5 m/s (45 km/h).
  At that speed 20 s = 250 m, 30 s = 375 m, 40 s = 500 m. A walking rider at
  about 1.5 m/s covers only 45 m in 30 s. Every density number below has to
  hold at both speeds.

Already covered in `Building a top tier MMO zone/zone_design.md` and
`ui_hud.md`, so only briefly restated here: the single-vector wind, the gale
button, funnel particles on cliffs, wind switched off near NPCs, deer, birds
and foxes as guides, fireflies that pulse faster near a collectible, NPC
rumours capped at 2 per type, the "weenie" landmarks, and the 40-second rule
measurements (Witcher 3 32 s, BotW 42 s, Skyrim 36 s, RDR2 87 s).

Research limits: the session's web-search budget ran out partway through.
IGN, Polygon, Eurogamer, VGC and Push Square pages blocked fetching, so their
views appear only through Wikipedia's reception summary, and are labelled
that way. See each Gaps block.

---

## 1. How guidance works in detail

### Takeaway
Tsushima's guidance is a stack of layers. Tall landmarks pull from far away.
Ground breadcrumbs carry the player through cover. Animals guide to
discoveries. One player-chosen target drives the wind, which is summoned on
demand. The studio rule behind it all is that something inviting is in view
at least every 30 s. The wind failed in forest, in rain, against cliffs and
during dialogue. Tsushima fixed that with a summon button, stronger
particles, terrain-hugging particles and suppression rules. Yotei made the
wind route around large obstacles, let songs retarget it, and moved most
discovery onto the spyglass and an unmarked, fogged map.

### Cited Findings
Wind: origin, how it is called, how it is targeted
- [P] Wind began as "a really sort of an aesthetic, thematic part about the
  world first". It was used "instead of just more compasses and mini-maps on
  the screen". Later "it's not just a way to get to something you're
  tracking... You can also use it to find hidden secrets." (Jason Connell,
  creative and art director, 21 May 2020) — [Android Central](https://www.androidcentral.com/ghost-tsushima-creative-director-interview)
- [P] Waypoints exist only on the map: "There's obviously pins and waypoints
  inside the map." The goal was to "keep the screen as clean as possible",
  and there are "some options in the menus to kind of customize it". —
  [Android Central](https://www.androidcentral.com/ghost-tsushima-creative-director-interview)
- [S, citing dev statements] The team replaced icons and a compass with the
  wind after noticing that players stared at the HUD instead of the world.
  Connell announced "no waypoints" unexpectedly at Paris Game Week, so the
  team then had to build features for curiosity-driven exploration.
  Influences included Shadow of the Colossus (sword-pointing navigation) and
  BotW. — [Wikipedia: Ghost of Tsushima](https://en.wikipedia.org/wiki/Ghost_of_Tsushima)
- [P via press] The player swipes the touchpad to call a gust that points
  from objective to objective. The model is "a single vector pointing from
  the hero towards a current goal", and the team chose volume over accuracy
  (Bill Rockenbeck, GDC 2021). — [Game Developer: vorticles](https://www.gamedeveloper.com/design/using-vorticles-to-simulate-wind-in-i-ghost-of-tsushima-i-)
- [P via press] How the wind is drawn. Grass and foliage share one authored
  wind vector whose strength varies with time-varying Perlin noise, which
  makes visible gusts roll across fields. Footfalls add local disturbance.
  Particles add curl noise so they swirl. Particles snap to the ground
  through a height-map tile hierarchy. Near mountains, particles sample the
  height map ahead of them and gain upward speed so they float over
  obstacles. "Vorticles" ("little spheres of wind") are invisible emitters
  summed by brute force, and the method works "even up to hundreds of
  vorticles". The same system blows out candles on a sword strike and scares
  wildlife with arrows. It all ran on "a small fraction" of a PS4. —
  [Game Developer](https://www.gamedeveloper.com/design/using-vorticles-to-simulate-wind-in-i-ghost-of-tsushima-i-)
- [P via press] The wind moves cloth, grass and "hundreds of thousands of
  particles", and the system was built to make the most of the PlayStation
  GPU (Rockenbeck GDC 2021 abstract). — [GDC news](https://gdconf.com/news/see-how-ghost-tsushima%E2%80%99s-guiding-wind-came-life-gdc-2021)
- [P via a Chinese write-up of Parker Hamilton's GDC 2021 talk] Targeting.
  The player sets the target from the map or by tracking a quest. The HUD
  briefly confirms the change. There is one target at a time, and it updates
  automatically as the quest moves on. Playtest failures: some players could
  not follow the wind and went back to a classic HUD, and the wind was hard
  to see when riding through forest or in rain. Fixes: much higher wind
  strength, more visible particles, and the "gale" (white threads summoned
  anywhere). The wind also drew straight lines through rivers and up cliffs.
  Fixes: funnel-shaped, terrain-aware particles that climb cliff faces and
  vanish, and climbable routes added where the wind's line was blocked.
  Mission rules followed from this: one objective at a time, every mission
  starts with an interaction (auto-triggered missions were removed), wind
  off near a speaking NPC and back on at a distance, and the same on/off
  rule on entering or leaving tracking and search areas. — [GCORES](https://www.gcores.com/articles/168695)

Collectible pointers (upgrades and outfits)
- [S] Traveler's Attire (free from a merchant): the wind tracks artifacts,
  travelling clears 10% more map fog, and the controller vibrates within
  30 m of an artifact. Upgrades raise the fog bonus to 20% (II) and 30%
  (III), and the vibration radius to 60 m (IV). Costs: II = 250 supplies +
  10 linen; III = 500 supplies + 20 linen + 10 leather; IV = 750 supplies +
  30 linen + 20 leather + 6 silk. The attire is required before the wind
  can target banners and singing crickets. — [Fextralife: Traveler's Attire](https://ghostoftsushima.wiki.fextralife.com/Traveler's+Attire)
- [S] "Wind of Vanity" skill: the wind leads to haiku and Pillars of Honor.
  Collectible targets are chosen by pressing right on the world map. —
  [PowerPyx roadmap](https://www.powerpyx.com/ghost-of-tsushima-trophy-guide-roadmap/)

Animals, birds, smoke, sound, landmarks
- [S] Yellow (golden) birds lead Jin to points of interest, and foxes lead
  him to Inari shrines. — [Wikipedia](https://en.wikipedia.org/wiki/Ghost_of_Tsushima)
- [P via GCORES] Deer were the first guide animal but cannot climb cliffs.
  Birds were added to relay the player onward, reusing the hawk, which had
  started life as an enemy spotter to avoid. Every fox route is hand-made
  and fixed, with light challenges, and some routes make the player lose the
  fox and find it again. Guides are hidden during dialogue. Mongol drum
  music fades in near a camp. — [GCORES](https://www.gcores.com/articles/168695)
- [P via press] Landmark taxonomy (Parker Hamilton, lead systems designer,
  GDC 2021):
  - Flags: tall landmarks above the skyline (smoke, buildings, a red maple, a
    flock of birds), visible at distances set by priority.
  - Short Flags: tall but visible only at short range. Hamilton was critical
    of them because they are often missed. Their use is to confirm "your
    instincts were right, there is something here".
  - Breadcrumbs: ground-level marks such as torii gates, spaced along paths
    "as a soft countdown" to content. "Breadcrumbs are great because you can
    discover them even in a dense forest."
  - Modifiers: smoke, leaves, birds and fireflies make landmarks readable by
    day and night and change as the player nears them. Completing content can
    alter them. Sound adds identity, but not every player can hear it.
  — [Game Developer: weenies](https://www.gamedeveloper.com/design/a-taxonomy-of-weenies-the-landmarks-that-define-i-ghost-of-tsushima-i-)
- [P via press] The pacing rule: players should be drawn to something at
  least every 30 s while travelling. That means seeing something inviting,
  not reaching something. Trees were cut so that Komatsu town and campfire
  smoke stayed visible. — [Game Developer: weenies](https://www.gamedeveloper.com/design/a-taxonomy-of-weenies-the-landmarks-that-define-i-ghost-of-tsushima-i-)
- [P via GCORES] Large areas such as enemy camps get strong visual and audio
  cues. Small areas such as shrines get subtler cues and need searching.
  Quest start and end points are placed far apart so players cross "stumble
  content" on the way. Every location gives some reward: world content,
  gameplay power, self-expression (cosmetics, vistas), or fast travel and
  map reveals. — [GCORES](https://www.gcores.com/articles/168695)

Map fog and how unknown places appear (Tsushima)
- [S] The map is fogged. Travelling clears fog around the player (the
  Traveler's Attire enlarges the cleared area by 10-30%). —
  [Fextralife](https://ghostoftsushima.wiki.fextralife.com/Traveler's+Attire)
- [S] Liberating all outposts in a region clears its fog. Collectibles and
  side tales then show as question marks. After the story, the remaining
  outposts are marked automatically. Two side tales are never marked. —
  [PowerPyx roadmap](https://www.powerpyx.com/ghost-of-tsushima-trophy-guide-roadmap/)
- [S] Hidden altars show as "?" on the map. Townspeople pass on rumours of
  where the storyteller Yamato is, and those rumours appear on the map. —
  [Fextralife: Secrets](https://ghostoftsushima.wiki.fextralife.com/Secrets);
  [Fextralife: Mythic Tales](https://ghostoftsushima.wiki.fextralife.com/Mythic+Tales)
- [P via GCORES] NPCs are placed dynamically and tell personal stories and
  rumours that point to content. The tuning knobs are villager density,
  spacing between prompt-givers, and cooldown timers. A player holds at most
  2 open prompts per content type. — [GCORES](https://www.gcores.com/articles/168695)

Designer intent: eyes on the world
- [P] "We really want people to get lost in the grandeur of exploring this
  big island... how can we keep people immersed in this world" (Connell,
  2020). — [Android Central](https://www.androidcentral.com/ghost-tsushima-creative-director-interview)
- [P] "We want you to be in the game world so you can keep looking at the
  game world as much as you can" (Connell, July 2025). — [Game Informer](https://gameinformer.com/interview/2025/07/17/ghost-of-yotei-directors-share-philosophy-on-balancing-freedom-with-story)
- [P] "That's the main purpose of the wind; a diegetic nature guide that you
  can control" (Connell, 2025). — [Xenojay interview part 2](https://xenojay.com/part-2-of-an-interview-with-nate-fox-and-jason-connell/)

Yotei guidance changes (detail in section 6)
- [P] "One of the criticisms of the wind is that it's very linear... it sort
  of did not pay attention to large scale sort of obstructions... So we've
  improved it a bit to sort of move around [some of] those massive
  landscapes" (Connell). — [Xenojay](https://xenojay.com/part-2-of-an-interview-with-nate-fox-and-jason-connell/)
- [P] "The last game it was just linear. It was just like, 'Point to the
  place and you go there!'" (Connell). — [Game Informer](https://gameinformer.com/interview/2025/07/17/ghost-of-yotei-directors-share-philosophy-on-balancing-freedom-with-story)
- [S] In Yotei, playing the shamisen changes the wind's target. — [Wikipedia: Ghost of Yotei](https://en.wikipedia.org/wiki/Ghost_of_Y%C5%8Dtei)
- [S] Yotei has an accessibility option, "Wind Gust Camera", that turns the
  camera toward the map marker. — [PowerPyx Yotei roadmap](https://www.powerpyx.com/ghost-of-yotei-trophy-guide-roadmap/)

### Inferences
- Inference: the wind works because it is one target, chosen by the player,
  shown by the whole world (grass, leaves, cloth) rather than one sprite,
  and called up by one gesture. Its failures come from the medium: thin
  cues get lost in visual noise (forest, rain), and straight lines ignore
  terrain.
- Inference: Tsushima's real compass is redundancy. Far flags, near
  breadcrumbs, animals, sound and rumours all point at the same places, so
  losing any one cue does not leave the player lost.

Transfer to the zone (inference, bot-checkable)
- Keep one tracked target, chosen in the journal or map. On a target change,
  show a confirmation of 1.5 s or less, then no persistent HUD.
- Grass lean: within 25 m of the rider, at least 60% of grass instances lean
  within 20 degrees of the guidance direction while a target is tracked.
  Lean strength never drops below that level in any weather.
- The guidance direction follows a path, not a straight line (Yotei's fix).
  Path-sample the walk/ride graph every 0.5 s and point the grass at a spot
  15-25 m ahead on the path. Check: no path segment crosses a cliff, deep
  water or yurt wall.
- Summon gesture (whistle or eagle cry): a two-finger swipe or a dedicated
  button on touch, a key on desktop. Visible effect starts within 150 ms and
  lasts 3 s, as a band of gust streaks plus the eagle's dive line. Cooldown
  of 0 s, because Tsushima made the gale free.
- Storm: draw the gust as bent rain streaks and flattened grass waves. The
  wave travel speed (8-12 m/s) should differ from the storm's own ambient
  noise. Check: contrast of the gust band against the background is at
  least 1.5x the clear-weather value.
- Night: the eagle is hard to see, so add a spatial-audio eagle cry every
  6-10 s from the goal side, wind-carried embers or seed fluff that catch
  moonlight, and lit cairns as breadcrumbs.
- Forest (spruce groves on slopes): use ground breadcrumbs (ribbon-tied
  branches, stacked stones) at 15-30 m spacing, at least 3 per hidden place.
- Interiors, the dungeon, and dialogue within 6 m of a speaking NPC: grass
  guidance off and the eagle perched. Restore within 1 s of leaving.
- Accessibility: copy Yotei's idea of a "turn the camera to the goal" toggle.
  It costs no HUD and saves lost players.
- Map fog: clear in a radius around the rider (suggest 60-80 m, since the
  zone is small) and never reveal "?" marks just for clearing fog. Reveal a
  place only when seen through the eagle or spyglass, heard as a rumour, or
  visited.

### Gaps
- No published numbers for wind particle density, gale duration, how fast
  the target updates, flag view distances, or deer/bird/fox route lengths.
  The GCORES notes say the talk gave none apart from the 2-prompt cap.
- How Yotei's wind routes around obstacles (pathfinding versus heuristic
  bending) is not described anywhere I found.
- No source found on whether the 2024 PC port changed guidance. I found no
  sign that it did.

---

## 2. What there is to do: counts, rewards, spacing, story threads

### Takeaway
Tsushima has 14 collectible and activity categories, 433 items in total,
plus 24 main missions, 61 side tales and 7 mythic tales. The most repeated
types are banners (80), artifacts (50), fox dens (49), records (40) and
vanity gear (59). Yotei has 21 categories and about 319 locations, with
fewer of each repeated activity (11 fox dens versus 49), but adds a bigger
spread of types and 61 altars. The mythic tales are remembered because each
is rare (7), opens with a painted myth that previews a legendary reward,
uses a striking place, and is grounded in Jin's own legend.

### Cited Findings
Tsushima base game counts (all [S], PowerPyx unless noted):

| Category              | Count | Reward (where stated)            |
|-----------------------|-------|----------------------------------|
| Inari shrines (fox)   | 49    | charms; all 49 = all 6 slots     |
| Sashimono banners     | 80    | horse saddles                    |
| Vanity gear           | 59    | cosmetics                        |
| Mongol artifacts      | 50    | lore                             |
| Records               | 40    | lore                             |
| Duels                 | 25    | trophy; Legend (not stated)      |
| Pillars of honor      | 23    | sword kits (cosmetic)            |
| Singing crickets      | 20    | flute melodies                   |
| Haiku                 | 19    | a headband each                  |
| Hot springs           | 18    | max health                       |
| Bamboo strikes        | 16    | max resolve                      |
| Shinto shrines        | 16    | charms (passive perks)           |
| Hidden altars         | 10    | trophy only                      |
| Lighthouses           | 8     | Legend                           |
| Total                 | 433   |                                  |

Sources: [PowerPyx collectibles](https://www.powerpyx.com/ghost-of-tsushima-all-collectibles-locations-guide/);
rewards from [Fextralife Secrets](https://ghostoftsushima.wiki.fextralife.com/Secrets),
[Wikipedia](https://en.wikipedia.org/wiki/Ghost_of_Tsushima) (hot springs =
health, bamboo = resolve, shrines = charms, pillars = sword kits) and the
[PowerPyx roadmap](https://www.powerpyx.com/ghost-of-tsushima-trophy-guide-roadmap/)
(all Inari shrines = 6 charm slots).

- [S] Haiku counts differ: PowerPyx gives 19 (+3 on Iki), Samurai Gamers
  13. — [search summary of PowerPyx and Samurai Gamers](https://samurai-gamers.com/ghost-of-tsushima/collectibles-guide/)
- [S] Quests: 24 main missions ("Jin's Journey"), 61 side tales ("Tales of
  Tsushima"), 7 mythic tales. The Director's Cut adds Iki side tales and 2
  more mythic tales on Iki. — [Push Square guide, via search summary](https://pushsquare.com/guides/ghost-of-tsushima-how-many-side-quests-are-there)
- [S] Mongol territory, per region: a guide's sidebar lists 21 Mongol
  territory pages for Izuhara, 16 for Toyotama and 14 for Kamiagata (51 in
  total). These are guide page counts, not confirmed occupation totals. A
  sample camp gives +8 iron and stance progress, with an optional objective
  to observe the leader that doubles stance progress. —
  [GamerGuides](https://gamerguides.com/ghost-of-tsushima-directors-cut/guide/mongol-territories)
- [S] Liberation types: small camps (kill everyone), strongholds (also find
  banners and destroy powder kegs), farms (kill enemies, free the farmers).
  — [PowerPyx roadmap](https://www.powerpyx.com/ghost-of-tsushima-trophy-guide-roadmap/)
- [S] The three regions unlock in order: Izuhara, then Toyotama, then
  Kamiagata. Shinto shrines are reached through torii gates and a climbing
  challenge. — [Wikipedia](https://en.wikipedia.org/wiki/Ghost_of_Tsushima)
- [P] "There are a number of epic mountain shrine climbs that are unique
  puzzles and traversal challenges" (Connell). — [Android Central](https://www.androidcentral.com/ghost-tsushima-creative-director-interview)

Iki Island (Director's Cut, 2021)
- [S] Animal sanctuaries 9, archery challenges 8, memories of Jin's father
  5, forgotten shrines 3. — [PowerPyx](https://www.powerpyx.com/ghost-of-tsushima-all-collectibles-locations-guide/)
- [S] Iki is about the size of Act One. It is held mostly by bandits and
  raiders, and adds horse charges, animal sanctuaries and a new palette. —
  [Wikipedia](https://en.wikipedia.org/wiki/Ghost_of_Tsushima)

Mythic tales
- [S] Seven base-game tales, each started by finding the biwa player Yamato
  (in a settlement, or hidden and found by exploring or following birds).
  Each gives a unique technique or armour plus Legend:

| Tale                        | Region    | Unique reward              |
|-----------------------------|-----------|----------------------------|
| The Heavenly Strike         | Izuhara   | Heavenly Strike technique  |
| The Curse of Uchitsune      | Izuhara   | Longbow, explosive arrow   |
| The Legend of Tadayori      | Izuhara   | Tadayori's armour          |
| The Six Blades of Kojiro    | Toyotama  | Kensei armour              |
| The Unbreakable Gosaku      | Toyotama  | Gosaku's armour            |
| Spirit of Yarikawa's Venge. | Toyotama  | Dance of Wrath technique   |
| The Undying Flame           | Kamiagata | Way of the Flame technique |

  — [Fextralife: Mythic Tales](https://ghostoftsushima.wiki.fextralife.com/Mythic+Tales)
- [P] "The mythic tales are meant to ultimately give [players] something
  truly legendary." "We attached the [Mythic Tales] to the artwork that
  exists inside Tsushima", for example to explain "beautifully colored
  flowers" or "why a beach is black". "These things are the ultimate kind of
  side content, but they don't just exist for no reason." "Jin himself is a
  legend too, he's growing to become a mythic tale himself" (Connell). —
  [Ungeek](https://ungeek.ph/2020/07/sucker-punch-productions-on-creating-ghost-of-tsushimas-memorable-mythic-tales)
- [S] Each mythic tale opens with an animated myth that previews its reward,
  giving "the added motivation to see the quest to the end". Goals are
  drip-fed, not listed. Yarikawa flips the standard follow mission because
  the guide may be untrustworthy, a remix that needed no new code. —
  [Game Developer: compelling quest design](https://www.gamedeveloper.com/design/ghost-of-tsushima---the-art-of-compelling-quest-design)
- [P, via search summary] Nate Fox said each tale ends by explaining its
  legend in grounded, realistic terms. — [Digital Trends via search](https://digitaltrends.com/?p=2525906)
  (page not fetched)
- [P] Side content is "an anthology of stories" (Connell, 2025, about both
  games). — [MobileSyrup](https://mobilesyrup.com/2025/07/17/ghost-of-yotei-sucker-punch-jason-connell-nate-fox-interview/)

Yotei counts (all [S], PowerPyx, page total 319):

| Category              | Count | Category              | Count |
|-----------------------|-------|-----------------------|-------|
| Altars of reflection  | 61    | Armour                | 12    |
| Bounties              | 31    | Puzzle boxes (9-tail) | 12    |
| Ainu items            | 30    | Fox dens              | 11    |
| Yotei Six camps       | 22    | Wolf dens             | 10    |
| Pillars of the fallen | 20    | Special places        | 10+   |
| Sumi-e paintings      | 18    | Shamisen songs        | 8     |
| Hot springs           | 16    | Zeni hajiki (gamble)  | 8     |
| Bamboo strikes        | 15    | Dueling trees         | 6     |
| Shrine climbs         | 13    | Reliquary puzzles     | 5     |
| Weapons (3 kinds)     | 14    |                       |       |

  — [PowerPyx Yotei collectibles](https://www.powerpyx.com/ghost-of-yotei-all-collectibles-locations-guide/)
- [S] A second guide counts 310. — [Nerdschalk](https://nerdschalk.com/list-of-all-310-collectibles-in-ghost-of-yotei/)
- [S] Yotei rewards: golden birds lead to altars, which unlock abilities.
  Hot springs raise maximum health, bamboo strikes raise focus, and flower
  streams give a riding speed boost. There is landscape sketching (sumi-e).
  — [GamingBolt on the July 2025 State of Play](https://gamingbolt.com/ghost-of-yotei-deep-dive-outlines-exploration-clues-altars-of-reflection-and-much-more)
- [S] One kind of shrine unlocks all of Atsu's abilities, and resources are
  grouped into broad kinds (wood, flowers) so gathering needs few detours. —
  [Inverse](https://www.inverse.com/gaming/ghost-of-yotei-review)

Time per activity
- [S] Platinum takes 40-60 h for Tsushima, with about 15 h of story and
  about 15 h of liberation per region by the guide's estimate. Yotei takes
  50-70 h, split into 10+ h story, about 10 h side tales, about 10 h for 31
  bounties, and about 20 h for collectibles and the 22 camps. —
  [PowerPyx Tsushima](https://www.powerpyx.com/ghost-of-tsushima-trophy-guide-roadmap/);
  [PowerPyx Yotei](https://www.powerpyx.com/ghost-of-yotei-trophy-guide-roadmap/)

### Inferences
- Inference from the PowerPyx split: 31 bounties in about 10 h is about
  19 min per bounty, and about 20 h for collectibles plus camps is roughly
  3-4 min per item averaged across all categories, travel included.
- Inference: the remembered content (mythic tales, shrine climbs) comes in
  single digits or the teens per game. The faulted content (fox dens, camps)
  comes in dozens. Rarity and a bespoke reward tracked with being
  remembered.

Transfer to the zone (inference, bot-checkable)
- Activity types: 8-10 types, each with 2-4 instances, and no type over 5.
  Tsushima's 49 fox dens is the cautionary case. Total discoverables of
  30-45 in 0.25 km², which works out to one per 5,500-8,300 m², or a mean
  nearest-neighbour spacing of about 70-90 m.
- Every instance of a repeated type gets one twist: a different approach,
  hazard, guide behaviour or ending (Connell's "turning them on their head",
  section 6). Check: no two instances of a type share the same verb
  sequence.
- Reward mix following Tsushima's four kinds: power (health, stamina,
  eagle range), self-expression (cosmetics, horse tack), world content (a
  rumour, a new quest) and map/travel (a vista that reveals land). Check:
  each type gives a reward of a different kind from at least one other type.
- Story threads: a "mythic" layer of 1-3 legend quests among the eleven
  chapters and the side quests. Each opens with a painted or felt-appliqué
  style story card that previews the unique reward, is told by a wandering
  bard (an akyn figure fits the steppe), is tied to a striking real feature
  of the zone (a lone larch, a red cliff, a petroglyph wall), and ends on a
  grounded explanation. Check: each one's reward is unique and shown in the
  opening.
- Steppe-native, original activity ideas (none is a reskin of the Ghost
  types; each uses a different verb): eagle releases at vistas (the eagle
  circles out and reveals caches within a radius); petroglyph rubbings on
  rock faces; reading animal sign (marmot colonies, wolf tracks) that leads
  to a lair; finding and returning lost lambs to a herder; a spring (bulak)
  where tying a ribbon gives a buff; a horse-archery or galloping-pickup
  test along a ridge line; joining a passing caravan for a short escort
  event; a cairn on a pass that rewards adding a stone.
- Spread: put quest start and end at least 200 m apart (Tsushima's rule) so
  every quest leg crosses at least 2 discoverables or ambient beats.

### Gaps
- No per-region counts of each collectible type in Tsushima or Yotei were
  found (Push Square's per-region Yotei guide blocked fetching).
- No official map area for either game. Sucker Punch has not published one,
  so real density per km² cannot be computed.
- No published minutes-per-activity. Only guide estimates exist.
- Iki Island's two mythic tales (names and rewards) were not confirmed.

---

## 3. How the world reacts without being asked

### Takeaway
Tsushima's world events are mostly roadside fights (Mongol patrols, bandits,
captives), animals, wandering rumour-givers and Straw Hat duelists hunting
the bounty on Jin's head. Freeing an area clears its fog and reveals its
secrets on the map. Yotei adds bounties that are hunted in a search area,
travellers and merchants who visit the player's camp, clue cards from
interrogation, and a wolf that turns up in a fight. Hard numbers on event
frequency are not published for either game.

### Cited Findings
- [S] For the player, the game "translates to random battles throughout the
  countryside and liberating villages occupied by the Mongols". Stealth "was
  just a waste of time when there weren't any hostages to protect", which
  implies hostage scenes in camps. — [Kotaku, Ian Walker, 14 July 2020](https://kotaku.com/ghost-of-tsushima-the-kotaku-review-1844368841)
- [S] Duels: 25 duels against Straw Hat assassins and others "seeking the
  bounty on your head". — [Fextralife: Secrets](https://ghostoftsushima.wiki.fextralife.com/Secrets)
- [P via GCORES] "Dynamic" stumble content: random roadside interactions,
  minigames, collectibles and challenges that make the world feel alive.
  NPC rumour-givers are spawned under density, spacing and cooldown limits.
  — [GCORES](https://www.gcores.com/articles/168695)
- [S] Liberating a region's outposts clears its fog and shows its secrets as
  "?". Farms free their farmers. — [PowerPyx roadmap](https://www.powerpyx.com/ghost-of-tsushima-trophy-guide-roadmap/)
- [S] Yotei: Atsu grows infamous and draws deadly foes, and can take bounties
  for money. Interrogation yields clue cards (choosing the "Oni" card leads
  to an area with many enemies, the "Kitsune" card to upgrades and possible
  ambushes). — [GamingBolt](https://gamingbolt.com/ghost-of-yotei-deep-dive-outlines-exploration-clues-altars-of-reflection-and-much-more)
- [S] Yotei bounties come from boards at each region's inn. The poster sets
  a search area, but the exact target is not marked. — [PowerPyx Yotei roadmap](https://www.powerpyx.com/ghost-of-yotei-trophy-guide-roadmap/)
- [P] Yotei camp: "go to that wolf pack menu and call the camp here", and a
  character appears with the upgrade. There are also "surprise visitors".
  The aim is "respecting the player's time and where they are", because
  leaving an area "really kind of breaks your immersion" (Connell). —
  [Game Informer](https://gameinformer.com/interview/2025/07/17/ghost-of-yotei-directors-share-philosophy-on-balancing-freedom-with-story)
- [S] A Yotei shamisen song is taught by a random NPC who may appear when you
  camp near your horse. — [PowerPyx shamisen songs](https://www.powerpyx.com/ghost-of-yotei-all-shamisen-songs-locations/)
- [P] The wolf: "It's definitely not a dog that comes when called", but "an
  ally that is a representation of the wilderness" (Nate Fox). — [Game Informer](https://gameinformer.com/interview/2025/07/17/ghost-of-yotei-directors-share-philosophy-on-balancing-freedom-with-story)
  [S] It "appears when you're in trouble". — [Inverse](https://www.inverse.com/gaming/ghost-of-yotei-review)
  [S] Helping wolf dens gives the wolf more combat options. — [1Up Vault](https://1upvault.substack.com/p/review-ghost-of-yotei)
- [P] Horse herds: "you can get in and amongst them and ride inside of the
  herd, and you pick up speed" (Fox). Flowers "many times... actually lead
  you to things" (Connell). — [Xenojay](https://xenojay.com/part-2-of-an-interview-with-nate-fox-and-jason-connell/)
- [S, low reliability] One feature claims some Yotei side quests trigger
  only under conditions (one "only if you pass a particular bluff at dusk"),
  that ignored bounties can be claimed by rival hunters, and that roadside
  ambushes chain into memorials and bounties. No other source confirms
  this, so treat it as unverified. — [FinalBoss](https://finalboss.io/ghost-of-yotei-made-me-ditch-the-quest)

### Inferences
- Inference: what reads as "the world reacting" in both games is three
  things: (1) enemies come to you (patrols, duelists, bounty-driven foes),
  (2) freeing or finishing a place visibly changes it (fog clears, farmers
  return, landmarks change), and (3) people bring you leads (rumours,
  visitors at camp).

Transfer to the zone (inference, bot-checkable)
- Ambient beats, the thing noticed every 20-40 s: at gallop a crossing takes
  40 s, so each crossing must show 1-2 beats beyond the static flags. Beats
  are moving content: a herd, a marmot alarm, a rider on a ridge, a wolf
  pair, a caravan's dust, a kite or eagle. Check: across 20 random 2-minute
  bot rides, the median gap between a new beat entering the 120 m view cone
  is 20-40 s and no gap exceeds 60 s.
- Interactions every 1-2 min: rumour-givers capped at 2 open leads per type
  (Tsushima's rule), at least 90 s between rumour offers, and no more than 1
  in any 100 m radius.
- Threats that seek the player (Tsushima duelists, Yotei bounty foes): 1
  pursuit event per 6-10 min of play, never during a chapter mission.
- Visible change after freeing a place: a cleared raider camp becomes a
  herder camp within one reload or about 60 s off-screen, with yurts up,
  smoke changed from black to white, and a trader added. Check: every
  liberated site has at least 3 changed props and 1 new NPC.
- Camp visitors (Yotei pattern) suit the hub: 1 random visitor per 2-3 hub
  visits, carrying a lead.
- Eagle as companion (the wolf lesson): it should act on its own (it shows
  up when the rider is in trouble, or circles prey), not only on command.
  Fox's line "not a dog that comes when called" is the tone to aim for.

### Gaps
- No published spawn rates, patrol timers or event cooldowns for either game.
- No source detailed how towns change visually after liberation in
  Tsushima beyond fog and map reveals.
- Weather-changing flute songs and animal spawns in Tsushima were not
  confirmed in fetched sources.

---

## 4. Pacing data

### Takeaway
The only published Sucker Punch pacing number is the 30-second sight rule:
something inviting in view at least every 30 s. No one has published
measured gaps between points of interest for either Ghost game. The
available proxies are completion-time splits and reviewers' fatigue points
(Inverse at about 30 h).

### Cited Findings
- [P via press] At least every 30 s while travelling, the player should see
  something that invites them. This guided landmark density. — [Game Developer: weenies](https://www.gamedeveloper.com/design/a-taxonomy-of-weenies-the-landmarks-that-define-i-ghost-of-tsushima-i-)
- [S] Comparison benchmarks (from the earlier notes): Witcher 3 32.2 s, BotW
  41.8 s, Skyrim 35.7 s, RDR2 87 s between distractions. The Ghost games
  were not measured. — [DTF](https://dtf.ru/games/70450)
- [S] Completion times: Tsushima platinum 40-60 h (story about 15 h); Yotei
  50-70 h (story 10+ h). — [PowerPyx](https://www.powerpyx.com/ghost-of-tsushima-trophy-guide-roadmap/);
  [PowerPyx Yotei](https://www.powerpyx.com/ghost-of-yotei-trophy-guide-roadmap/)
- [S] Inverse: "a creeping sense of monotony", with fatigue at about 30 h.
  — [Inverse](https://www.inverse.com/gaming/ghost-of-yotei-review)
- [S] TheGamer on Tsushima: "Sometimes we don't need a mission every two
  minutes." — [TheGamer, Cian Maher, 26 Jan 2021](https://www.thegamer.com/ghost-of-tsushima-open-world-review-issues/)
- [S] VG247 (3/5) said side activities slowed the story's pacing. — [Wikipedia reception](https://en.wikipedia.org/wiki/Ghost_of_Tsushima)

### Inferences
- Inference: Sucker Punch's rule is about sight, not arrival. The rubric's
  "noticed thing every 20-40 s" matches it. "Interaction every 1-2 min"
  must be kept from becoming "a mission every two minutes", the very
  complaint TheGamer made.

Transfer to the zone (inference, bot-checkable)
- Sight rule: from 95% of sampled points on the riding graph (2 m grid,
  rider eye height about 2.4 m mounted), at least 1 Flag (smoke, eagle
  circling, lone tree, red cliff, yurt camp) is in line of sight within
  400 m and inside a 90-degree forward cone. From 80% of points, 2 are.
- Flags: 5-7 in the zone, at least 150 m apart, each visible from at least
  300 m. Short flags: 10-15, each visible from 60-100 m. Breadcrumbs: 3-6
  per hidden place.
- Set piece every 5-15 min: with eleven chapters and three bosses, schedule
  timed world events every 6-10 min of free roam, and give each chapter a
  peak no more than 12 min after its start.
- Quiet is allowed: at least one 30-60 s stretch per 5 min with no prompts
  (the pushback on over-density in the earlier notes, and TheGamer's
  complaint).

### Gaps
- No timed play-through or telemetry for either Ghost game. Sucker Punch
  has not published POI spacing, travel times or session lengths.

---

## 5. What reviewers and essays faulted (Tsushima)

### Takeaway
Tsushima scored well (Metacritic 83 PS4, 87 PS5, 89 PC; 88% recommend). The
same reviews faulted side content as repetitive, quest structure as
archaic, stealth as basic, enemy AI as weak, and the map's diversions as
busywork. Fox dens are named directly. Haiku, the wind and standoffs were
praised.

### Cited Findings
- [S] Scores: Metacritic 83 (PS4), 87 (PS5 Director's Cut), 89 (PC);
  OpenCritic 88% recommend. Game Informer 9.5, IGN 9, USgamer 4/5 (the wind
  a "major innovation"), VG247 3/5, Guardian 3/5. — [Wikipedia](https://en.wikipedia.org/wiki/Ghost_of_Tsushima)
- [S] Eurogamer (Chris Tapsell) called side quests an "afterthought",
  compared them poorly with The Witcher 3, called the open-world structure
  unimaginative with samey points of interest, and found stealth too
  basic. The Verge (Andrew Webster) said repetitive open-world activities
  undercut the game's new ideas. VG247 (Kirk McKeand) called some quest
  structures "archaic". IGN and USgamer said enemy AI was poor. — [Wikipedia reception](https://en.wikipedia.org/wiki/Ghost_of_Tsushima)
- [S] Kotaku: "just another open-world game". "Most of Ghost of Tsushima's
  activities exist simply to reward you rather than offer any meaningful
  experience." The reviewer often found "another fox to follow or another
  haiku to compose". Ally missions often end in "just another battle". —
  [Kotaku](https://kotaku.com/ghost-of-tsushima-the-kotaku-review-1844368841)
- [S] TheGamer: "chasing foxes towards one of too many shrines", "insta-fail
  stealth sections", "teeming with outdated mission design", "too many
  places that are forced to be somewhere". Haiku praised: they "weave
  beautiful poetry into the nature they are describing". — [TheGamer](https://www.thegamer.com/ghost-of-tsushima-open-world-review-issues/)
- [S] Tom's Guide: side content "gets repetitive long before the end —
  particularly since most of the rewards are meager". GamingBolt: a
  "repetitive, formulaic structure... painfully apparent in the game's quest
  design as well, especially the Tales". Stuff: it feels like "a lost entry
  from Ubisoft's open world stealth series", with "its own version of
  towers". — [search summary of Tom's Guide, GamingBolt, Stuff](https://gamingbolt.com/ghost-of-tsushima-review-ghost-of-assassins-creed)
- [S] Follow and track missions: the Game Developer analysis warns that
  budget limits produce "a formulaic quest structure" that is "very
  repetitive", and holds up Yarikawa's untrustworthy guide as the fix. —
  [Game Developer](https://www.gamedeveloper.com/design/ghost-of-tsushima---the-art-of-compelling-quest-design)
- [P] Connell admitted the problem: "One challenge that comes with making
  an open-world game is the repetitive nature of doing the same thing over
  again. We wanted to balance against that and find unique experiences." —
  [search summary of the Push Square/Game8 report](https://www.pushsquare.com/news/2025/07/we-wont-make-you-do-the-same-thing-over-and-over-ghost-of-yotei-ps5-will-keep-you-guessing)
  (page blocked; quote seen in search results only)
- [S] Sales: 2.4 M in three days; over 13 M by September 2024. —
  [Wikipedia](https://en.wikipedia.org/wiki/Ghost_of_Tsushima)

### Inferences
- Inference: no fetched review complains that the wind was confusing. The
  complaints are about what the wind leads to: a high count of identical
  content with small rewards. Guidance was praised and content repetition
  was punished.
- Inference: the "towers" comparison points at map-reveal mechanics. Tying
  "?" reveals to liberating outposts made the map fill with icons, which is
  the checklist feeling Yotei then removed.

Transfer to the zone (inference, bot-checkable)
- Kill the repeat-chore signals: no type over 5 instances, no reward under
  the "meaningful" bar (each gives a power, cosmetic, story or map reward
  that the player can see), and no follow or escort quest without a twist.
- Stealth: none that fails instantly. If stealth exists, detection gives a
  fallback fight, not a reload.
- Enemy variety: across three bosses and bounties, at least 4 regular enemy
  archetypes with distinct tells, and no fight in the zone uses only one
  archetype.

### Gaps
- No review quotes on enemy variety counts. No quantified count of how many
  reviews named fox dens.
- The Verge, Eurogamer, IGN and VG247 texts were not fetched (blocked). Their
  views come from Wikipedia's summary.

---

## 6. What Ghost of Yotei changed, and how it was received

### Takeaway
Yotei removed the journal and the "?" marks, put discovery on the spyglass,
a fogged map, Traveler's Map puzzles and songs that retarget the wind, gave
the wind obstacle-aware routing, added bounties with search areas, a camp
that can be called anywhere, and a wolf. It set a semi-open order for the
six targets. Reviews were strong (Metacritic 86, 94% recommend) and praised
the clean map. The old complaint survived: activities repeat, and the map
still fills with markers.

### Cited Findings
Changes, from the developers
- [P] "I love playing open-world games that don't lead you by hand, but let
  you have the choice to figure out where you want to go... In Tsushima, I
  think we didn't." "Instead of question marks or the journal telling you
  there's some curiosity there, maybe you just have the curiosity to go
  yourself." "If you're a golden path player – we don't ever try to hide it
  from you... We try to make it very easy to track main quests down"
  (Connell, 8 Oct 2025). — [Gamepressure](https://www.gamepressure.com/newsroom/jason-connell-explained-to-us-why-ghost-of-yotei-removes-map-mark/z6873d)
- [P] "The journal was great in Tsushima, but we opted to not go that route
  this time." On repeated activities: "Turning them on their head a little
  bit so they're a bit different." "The black ones with the faces on them
  are the bounty cards" (Connell). — [MobileSyrup](https://mobilesyrup.com/2025/07/17/ghost-of-yotei-sucker-punch-jason-connell-nate-fox-interview/)
- [P] "If you pull out your spyglass and look around, there's a lot to be
  found." "What we've tried to do is push really hard on exploration in
  general" (Connell). "There's so much from Ghost of Tsushima that we
  started down the path of, like rewarding exploration" (Fox). —
  [COGconnected](https://cogconnected.com/preview/ghost-of-yotei-interview/)
- [P] Order: "It's not that you can pick any order of the six." "There's
  still a linear story structure that we really believe in." Players can
  "bop back and forth between the two of those major areas". "If you go too
  far on the other side, you might lose the structure of the story"
  (Connell). "If you're into sort of ninjas and snow stuff, then this story
  over here might be more interesting for you" (Fox). —
  [Game Informer](https://gameinformer.com/interview/2025/07/17/ghost-of-yotei-directors-share-philosophy-on-balancing-freedom-with-story)
  [S] The Snake is the first boss and Lord Saito the last. —
  [Wikipedia](https://en.wikipedia.org/wiki/Ghost_of_Y%C5%8Dtei)
- [P] "We try hard to have these incredibly long sight distances" (Fox).
  "There's a subtle sort of guidance to say 'Hey. This is a big place!'"
  (Connell). — [Xenojay](https://xenojay.com/part-2-of-an-interview-with-nate-fox-and-jason-connell/)
- [P] Fast travel is kept because "people like it so much", and the
  shamisen teaches songs that "guide you to certain things" (Connell). —
  [Game Informer](https://gameinformer.com/interview/2025/07/17/ghost-of-yotei-directors-share-philosophy-on-balancing-freedom-with-story)

Changes, mechanics (secondary)
- [S] The 8 shamisen songs and what each points the wind at: Atsu's Song
  (start); Well-Being, hot springs; Vanity, vanity gear; Revenge, Yotei Six
  camps; Ainu, Ainu items; Spirit, bamboo strikes; Wolf, wolf dens (learned
  after 4 dens); Shrines, shrine climbs (from a random visitor at camp). —
  [PowerPyx](https://www.powerpyx.com/ghost-of-yotei-all-shamisen-songs-locations/)
- [S] The golden ginkgo leaf is the tracked-quest marker on the map. There
  is no minimap or compass. The wind is summoned by swiping up. Traveler's
  Maps (from the cartographer Isaburo) cover hot springs, fox dens, bamboo
  strikes and altars, and are placed by lining up borders, rivers and
  trails, with the right square highlighting if the player is stuck. The
  spyglass spots a campfire by a yellow tree, which starts an altar. —
  [allthings.how](https://allthings.how/ghost-of-yoteis-golden-ginkgo-navigation-upgrades-and-early-unlocks)
- [S] Traveler's Maps cost 50 mon each. The map starts fogged and clears as
  places are found. Marked but unvisited places show in a lighter tone. —
  [search summary of Sportskeeda](https://widgets.sportskeeda.com/esports/how-uncover-map-ghost-yotei-lifting-fog-war)
- [S] The spyglass is available from the start. Torii on a hillside mean a
  shrine and a smoke plume means a camp or inn, and scanning adds the place
  to the map. — [FinalBoss](https://finalboss.io/ghost-of-yotei-made-me-ditch-the-quest)
- [S] Golden birds appear near major collectibles (altars, hot springs) and
  can be switched off. Fireflies (after a robe upgrade) mark Ainu items at
  "a few meters". — [Nerdschalk](https://nerdschalk.com/ghost-of-yotei-fireflies-and-golden-birds-guide/)
  (low-to-medium reliability guide); [1Up Vault](https://1upvault.substack.com/p/review-ghost-of-yotei)
- [S] Only the six regions outlined in yellow, about 20% of the map, can be
  explored. Yotei Six camps show red on the map. There is no in-game list of
  finished tales or bounties. — [PowerPyx Yotei roadmap](https://www.powerpyx.com/ghost-of-yotei-trophy-guide-roadmap/)

Reception
- [S] Metacritic 86 (138 reviews); OpenCritic 94% recommend (161). GameSpot:
  "rewarding exploration". Eurogamer: "poor sidequests and dated open
  world", side quests "prehistoric", and "better served as a linear action
  game". GamesRadar+ and VideoGamer flagged pacing. About 3.3 M sold by
  2 November 2025. — [Wikipedia](https://en.wikipedia.org/wiki/Ghost_of_Y%C5%8Dtei)
- [S] VideoGamer (Tom Bardwell, 7/10): the map is "refreshingly free of
  question marks, flashing icons, and the like", but activities are "a
  checklist disguised, filler busywork". Wolf den, parkour climb and hot
  spring lose their appeal after a few repeats. Once you clear one camp the
  rest feel familiar. — [VideoGamer](https://www.videogamer.com/reviews/ghost-of-yotei)
- [S] Inverse (Hayes Madsen, 8/10): the wind is "just as delightfully
  emergent", but the game is "almost beat-for-beat" Tsushima, with "the
  illusion of choice", the "same things over and over", and fatigue at
  about 30 h. — [Inverse](https://www.inverse.com/gaming/ghost-of-yotei-review)
- [S] TechRadar (Rob Dwiar): "Beautiful world, dense with locations and
  activities", but "Some in-world activities get repetitive" and "Only
  iterative changes in some places". — [TechRadar](https://www.techradar.com/gaming/ghost-of-yotei-review)
- [S] PlayLab (Antti Autio, 2 Dec 2025): exploration "turns into a checklist
  simulator". Fox dens, hot springs, shrine climbs and bamboo strikes are
  "completely identical to the first game". Wolf dens are fox dens that end
  in combat, reliquaries are statue-turning puzzles, and the wind makes
  exploration mechanical. The game "should have been scaled down somewhat".
  — [PlayLab](https://blogs.tuni.fi/playlab/game-related-media/ghost-of-yotei-a-repetitive-open-world-sequel/)
- [S] GamesRadar (via search summary): "plenty of markers on Ghost of
  Yotei's map", which can feel like "meaningless task after meaningless task
  simply because they're there on the map". Collected items stay as
  crossed-out icons. — [GamesRadar, page truncated](https://www.gamesradar.com/games/open-world/i-had-more-fun-exploring-ghost-of-yotei-than-i-have-in-any-other-open-world-game-not-just-this-year-but-ever)
- [S] VGC (5/5, via search summary): "an open-world epic with less bloat
  than Tsushima". — [VGC](https://www.videogameschronicle.com/review/ghost-of-yotei/)
  (blocked; search snippet only)
- [S] 1Up Vault: bounties "feel just as incredible as the mainline boss
  fights", and even minor bounties have "surprisingly good lore". Myths are
  "the really cool side quests". — [1Up Vault](https://1upvault.substack.com/p/review-ghost-of-yotei)

### Inferences
- Inference: removing "?" marks did not remove the checklist feeling,
  because the content behind the marks was still the same repeated types,
  found by songs and maps that point at every instance. The checklist feeling
  comes from repetition of content, not from icons alone.
- Inference: bounties and myths, the content with bespoke enemies and lore,
  are what reviewers singled out as good. Bespoke beats repeated.

Transfer to the zone (inference, bot-checkable)
- Spyglass-style discovery suits a steppe with long sight lines. Let the
  eagle do it: release it at a vista and it marks up to 3 nearby
  discoveries that are in line of sight from the vista, within 250 m. Check:
  every discoverable is revealable from at least 1 vista, and no vista
  reveals more than 4.
- No "?" marks and no "find all X" tracker. Show discovered places only, as
  small symbols, with no completion percentage on the main map (place it in
  a journal page instead, if at all).
- Song or eagle-command targets: allow the eagle to be sent at one category
  only after the player has found 2 of that category by hand (like the Wolf
  song after 4 dens). This keeps first finds as real discoveries.
- Bounties: give a search area of 60-100 m radius with no exact marker.
  Each bounty gets a named target with a line of lore and one unique move.
- Story order: a semi-open spine. After chapter 1, two chapter threads can
  be played in either order, and they meet before the final boss
  (Connell's "bop back and forth" with a linear core).
- Camp call: the hub is far from nothing in a 500 m zone, so a remote camp
  call is not needed. A wandering visitor to the hub every 2-3 visits keeps
  the idea.

### Gaps
- IGN, GameSpot, Polygon and Eurogamer texts were not fetched (blocked).
- No developer statement on how many icons Yotei shows compared with
  Tsushima, or on the reasoning behind keeping crossed-out icons.
- Claims of time-of-day-only quests and rival bounty hunters (FinalBoss)
  are unverified.

---

## 7. What follows for a 500 x 500 m steppe zone (synthesis)

### Takeaway
Use Tsushima's stack of layers (far flags, ground breadcrumbs, a guide
animal, one summoned wind, capped rumours) with Yotei's fixes (routed wind,
a camera-turn option, spyglass discovery, no "?" marks). Keep every
repeated activity type to 2-5 instances, each with a twist, and invest in
1-3 legend quests and named bounties, which were the parts reviewers
remembered.

### Cited Findings
- [P via press] The 30 s sight rule, the flag/short flag/breadcrumb
  taxonomy, and trimming foliage to keep sight lines. — [Game Developer](https://www.gamedeveloper.com/design/a-taxonomy-of-weenies-the-landmarks-that-define-i-ghost-of-tsushima-i-)
- [P via GCORES] One objective at a time, interaction-started missions,
  wind off near NPCs, 2 rumours per type, start and end far apart. — [GCORES](https://www.gcores.com/articles/168695)
- [P] Wind rerouted around obstacles in Yotei; journal and "?" marks
  removed. — [Xenojay](https://xenojay.com/part-2-of-an-interview-with-nate-fox-and-jason-connell/);
  [Gamepressure](https://www.gamepressure.com/newsroom/jason-connell-explained-to-us-why-ghost-of-yotei-removes-map-mark/z6873d)
- [S] The repetition complaint holds across both games (Kotaku, TheGamer,
  VideoGamer, Inverse, PlayLab). — sources in sections 5 and 6.

### Inferences
Guidance design for storm, forest and night (inference):

| Condition | Primary cue           | Backup cue              | Off when    |
|-----------|-----------------------|-------------------------|-------------|
| Clear day | grass lean + eagle    | flags (smoke, cliff)    | NPC < 6 m   |
| Storm     | bent rain streaks     | eagle cry, summon gust  | interior    |
| Forest    | ground breadcrumbs    | summon gust above trees | interior    |
| Night     | embers, lit cairns    | spatial eagle cry 6-10s | dialogue    |
| Dungeon   | none (level layout)   | torches, airflow sound  | always      |

Counts and spacing for the zone (inference; tune in playtests):

| Item                        | Count  | Spacing / timing         |
|-----------------------------|--------|--------------------------|
| Flags (seen from 300+ m)    | 5-7    | at least 150 m apart     |
| Short flags (60-100 m)      | 10-15  | at least 50 m apart      |
| Breadcrumbs per hidden spot | 3-6    | 15-30 m apart            |
| Activity types              | 8-10   | 2-4 each, cap 5          |
| Discoverables total         | 30-45  | mean nearest 70-90 m     |
| Vistas (eagle release)      | 3-5    | reveal at most 4 each    |
| Hidden caches               | 6-10   | at least 1 per 150 m sq  |
| Rumour leads open           | 2/type | at least 90 s apart      |
| Ambient moving beats        | 8-12   | new beat every 20-40 s   |
| Timed world events          | 3-5    | one every 6-10 min       |
| Legend (mythic) quests      | 1-3    | unique reward shown      |
| Quest start-end distance    | -      | at least 200 m           |

Bot checks that follow (inference):
1. Sight: from at least 95% of riding-graph samples, at least 1 flag is in
   line of sight within 400 m in the forward 90-degree cone.
2. Beat cadence: median 20-40 s between new beats, maximum 60 s, over 20
   bot rides of 2 minutes each at mixed speeds.
3. Guidance path: the grass direction always points along a navigable path.
   0 segments over cliffs or water, and re-planned within 0.5 s of the rider
   leaving the path.
4. Visibility: in storm and night presets, the contrast of the gust band is
   at least 1.5x the background noise. Summon latency is 150 ms or less.
5. Suppression: guidance is off within 6 m of a speaking NPC and in
   interiors, and restored within 1 s of leaving.
6. HUD: no persistent guidance widget. The target-change toast lasts 1.5 s
   or less. No "?" marks are ever drawn.
7. Repetition: no activity type has more than 5 instances, and no two
   instances share an identical step sequence.
8. Reveal: every discoverable is reachable by at least 2 cue types (sight,
   eagle, rumour, breadcrumb).
9. Rewards: every discoverable gives a non-zero reward of a named kind, and
   at least 4 reward kinds are present in the zone.
10. Quiet: at least one 30-60 s window per 5 min of free roam with no prompt.

How to stop a small zone feeling like a checklist (inference):
- Count less, vary more: many types with few instances each.
- Make the first find of each type a real discovery (no category pointer
  until 2 are found by hand).
- Tie the best rewards to bespoke content: legend quests, named bounties,
  boss lairs. That is what reviewers singled out in both games.
- Let finished places change visibly, so progress shows in the world rather
  than as a percentage.
- Keep the golden path easy to follow (Connell) while side discovery stays
  unmarked.

### Gaps
- Every number in this section is a proposal, not a published figure.
  Sucker Punch published only the 30 s rule and the 2-rumour cap.
- No source tested a "notice every 20-40 s" rule on a zone as small as
  0.25 km², or at a 40 s horseback crossing.
