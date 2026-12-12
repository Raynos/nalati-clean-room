# Design craft of an outstanding MMO zone, scaled to a 500 x 500 m solo zone

Scope note: design only (layout, onboarding, quests, events, enemies, rewards,
"living shared world"). Rendering, UI layout, combat feel and AI process are
out of scope. Searches run 2026-12-12. Many primary sources (GDC talks) are
video-only; where only a write-up was reachable this is said. Anything marked
"(scaling)" or placed under Inferences is my derivation, not a source figure.

Working assumptions used for scaling (NOT sourced; replace with the game's
real values): walk/run on foot about 5 to 6 m/s; horse gallop about 12 to
15 m/s; zone 500 x 500 m = 0.25 km^2; session under review = 15 minutes.

---

## 1. Zone structure in the best MMOs and open worlds

### Takeaway
The best zones combine a guided spine (quest hub plus a chain that tells one
story) with "gravity": landmarks of graded visibility that pull the player
off the spine, and roaming dynamic content placed away from the hubs. Hard
spacing numbers are rarely published; what is published is the method
(triangle terrain, graded landmarks, bosses placed first, guided-but-not-
linear tower layout).

### Cited Findings
- Breath of the Wild (CEDEC 2017, Fujibayashi and Yonezu): the "triangle
  rule" gives players a choice "whether to go straight over the triangle, or
  around", and triangles block the view so designers can surprise players.
  Three sizes have three jobs: the largest are landmarks, medium ones
  obstruct the view (shield landmarks and routes), the smallest set the
  tempo of play. Rectangles "are good for completely hiding something",
  triangles reveal it gradually. Korok seeds usually sit in visually
  unusual triangle variants. —
  [Matt Walker translation, gist](https://gist.github.com/idbrii/e39fe96279aa1670319bfa521d907399);
  [Kotaku](https://kotaku.com/breath-of-the-wilds-biggest-design-secret-lots-of-tria-1819113140);
  [Nintendo Life](https://www.nintendolife.com/news/2017/10/zelda_breath_of_the_wilds_ingenious_design_is_all_about_triangles_apparently)
- BotW "gravity": structures are ranked by how naturally they draw attention
  and how clearly they signal an objective, and placed so they pull in
  different directions; example chain of interest: "a hill leads to a bridge
  structure, which hides a tower behind it". The first plan (towers evenly
  spread with events between) made players feel guided and linear and
  experiences diverged "in a bad way"; after the gravity redesign the
  playtest heatmap was "much more well distributed". No metre spacing was
  given in the talk. —
  [gist](https://gist.github.com/idbrii/e39fe96279aa1670319bfa521d907399)
- BotW: map split into 120 sections, 4 zoom levels; deliberately no UI
  tutorial and minimal UI "so players don't feel guided by hand"; no looping
  overworld music, music at special places and as occasional random phrases;
  village music changes in stages as the player approaches. —
  [gist](https://gist.github.com/idbrii/e39fe96279aa1670319bfa521d907399)
- WoW (Kaplan, GDC 2009): "Directed gameplay is a phrase we use at Blizzard
  to represent the idea of leading a player to a fun experience." Quest hubs
  create a "Christmas tree" effect (minimap lights up with quests); players
  like it but designers lose control of guiding to fun. Early quests sent
  players too far, which led to "breadcrumbing"; long travel (e.g. flying to
  start a session) is called a vestige of inexperienced design. Alpha showed
  WoW "felt very broken any time it had an empty quest log". —
  [Game Developer write-up of Kaplan GDC 2009](https://www.gamedeveloper.com/game-platforms/gdc-learning-from-i-world-of-warcraft-i-s-quest-design-mistakes)
- WoW Warlords of Draenor Artcraft (via search summary of Chris Robinson's
  post): coherent quests and missions are paired with spontaneous content,
  so a quest hub sits in one part of a zone while dynamic events roam
  elsewhere. — [Blizzard blog search page](https://worldofwarcraft.blizzard.com:443/en-gb/search/blog?k=Zone)
  (summary only, post not fetched)
- WoW Draenor vignettes: hidden content placed "on the tops of mountains";
  players "have to figure out how to get up there without just being able to
  walk up"; a goblin with a glider at a summit lets players glide to a spot
  that yields a prize "from a chest or something". Nagrand was "a good test
  bed". —
  [Engadget/Massively](https://www.engadget.com/2014-10-31-wow-level-designers-discuss-draenors-callbacks-and-vignettes.html)
- Elden Ring: "Our first step when designing the map was to decide where the
  bosses would appear, especially the important ones." Miyazaki names
  pacing through an open-ended map as the new, hard problem. —
  [VideoGamer](https://www.videogamer.com/news/elden-ring-setting-was-designed-around-its-bosses/);
  [PlayStation Blog](https://blog.playstation.com/2022/01/28/an-interview-with-fromsoftwares-hidetaka-miyazki/)
- Ghost of Tsushima: GDC 2021 "Exploration in Ghost of Tsushima: Letting the
  Island Guide You" (Parker Hamilton) describes guiding discovery without UI:
  a gust scatters maple leaves toward a temple visible above the treetops; a
  fox runs across the path into a golden forest; a rescued peasant reveals a
  nearby war camp. The guiding wind is "a single vector pointing from the
  hero towards a current goal". —
  [GDC Vault](https://gdcvault.com/play/1027399/Exploration-in-Ghost-of-Tsushima);
  [Game Developer, vorticles](https://gamedeveloper.com/design/using-vorticles-to-simulate-wind-in-i-ghost-of-tsushima-i-);
  [GDC news](https://gdconf.com/news/see-how-ghost-tsushima%E2%80%99s-guiding-wind-came-life-gdc-2021)
- A proposed sight-line rule (a studio level designer's essay, not a AAA
  postmortem): "the horizon line must be broken by at least three points of
  interest with different mechanics" at most points on the map. —
  [MY.GAMES on Medium](https://medium.com/my-games-company/advanced-level-design-borrowing-cinematic-techniques-for-gameplay-26084fa2f9e9)
- Horizon Forbidden West POI counts (guide, for ratio not spacing): 48 major
  POIs = 6 Tallnecks, 1 arena, 4 hunting grounds, 6 cauldrons, 4 melee pits,
  6 rebel camps, 17 outposts, 4 gauntlet runs. —
  [PowerPyx](https://www.powerpyx.com/horizon-forbidden-west-collectibles-guide/)
- Genshin Impact's lead level designer gave a GDC 2024 talk on time-limited
  event maps: revealing new regions "creatively and naturally" and aligning
  activities with open-world exploration. Content not reachable. —
  [GDC schedule](https://schedule.gdconf.com/session/genshin-impact-creating-time-limited-open-worlds-for-summer-events/898903)
- Low-reliability size figures (marketing-led article): WoW world about
  207 km^2, ESO about 400 km^2. —
  [Notebookcheck](https://www.notebookcheck.net/Ambitious-MMO-with-huge-open-world-set-to-enter-early-access-soon.935642.0.html)

### Inferences
- Structure for 500 m (scaling): one hub (the yurt camp) off-centre, not in
  the middle, so the far side of the zone holds the "big" landmark and the
  player's default facing out of camp sees it. Build the zone as 4 to 5
  sub-areas of about 100 to 200 m across, each with its own silhouette and
  one level band (e.g. camp meadow L1-3, river and herds L3-6, wolf hills
  L6-9, stone-warrior kurgan field L9-12, storm ridge and barrow L12-15).
- Triangle rule at 500 m (scaling): large triangles = 2 to 3 landmarks seen
  from anywhere (storm-giant peak, the barrow mound, a lone sacred tree or
  balbal stone ring on a rise); medium = ridges and kurgans 5 to 15 m high
  every 80 to 150 m that hide the next thing; small = rocks, yurts, carts,
  cairns every 15 to 30 m to set riding tempo.
- Place bosses and the barrow first (Elden Ring method), then the hub,
  then the chain route between them, then gravity objects off that route.
- Steppe is flat by nature: the triangle rule must be carried by kurgans,
  rolling swells, ravines and tall props (eagle perches, stone warriors,
  smoke columns) or the whole zone is visible from the camp and nothing can
  surprise. This is the single biggest layout risk for a steppe.
- 15-minute check: stand at 10 random points; at each, count landmarks and
  "something to go look at" on the horizon (target 3 or more, of at least
  2 kinds); ride out of camp and note whether a ridge ever hides then
  reveals something within the first 60 s.

### Gaps
- No primary source gives metre spacing for POIs in a AAA open world or MMO
  zone (searched Ubisoft, Guerrilla, Blizzard); figures above are scaled.
- Could not reach the WoW Artcraft level-design posts, GW2 map design talks,
  FFXIV, ESO, BDO, Lost Ark, New World or Wuthering Waves zone layout
  material in the time available.

---

## 2. The first five and fifteen minutes

### Takeaway
No source found gives authoritative "time to first fight / reward / mount"
targets. What sources do give: WoW's rule that an empty quest log feels
broken and that quests must state the concrete task; BotW's no-tutorial,
minimal-UI approach; Witcher and Sasko's warning against long non-
interactive stretches; Hayashida's "introduce in a safe area" step. V1's
deaths at level 1 inside five minutes break the safe-introduction rule.

### Cited Findings
- Quests should state the concrete task ("go kill this dude, go get this
  item"); mystery belongs in the story, never in the action the player must
  perform. Quest text was capped at 511 characters; Kaplan calls the urge
  to write a big in-game story a "huge mistake". —
  [Game Developer, Kaplan](https://www.gamedeveloper.com/game-platforms/gdc-learning-from-i-world-of-warcraft-i-s-quest-design-mistakes)
- "We lose trust in the player" when a player hits a poorly paced chain or
  an enemy they can't kill. Combat was designed to last about one minute
  per fight in WoW (and had become quicker). —
  [Game Developer, Kaplan](https://www.gamedeveloper.com/game-platforms/gdc-learning-from-i-world-of-warcraft-i-s-quest-design-mistakes)
- Kishotenketsu / Hayashida: introduce a mechanic (usually in a safe area),
  develop it, twist it, conclude. —
  [Engadget on Mario 3D World](https://www.engadget.com/2015/03/17/super-mario-3d-world-design/);
  [Wikipedia, Koichi Hayashida](https://en.wikipedia.org/wiki/Koichi_Hayashida)
- Witcher 3 quest designers: avoid long stretches of cutscenes or dialogue
  with no interaction. — [MCV](https://mcvuk.com/the-witcher-3-quest-designers-talk-balancing-story-with-gameplay-and-declaring-war-on-fetch-quests/)
- Sasko (GDC 2023): "Separate signal from noise": important information in
  focused isolated moments, less important talk during other activities
  such as walking with a character; cut repeated exposition. —
  [Game Developer](https://www.gamedeveloper.com/marketing/10-key-takeaways-from-the-quest-design-of-cyberpunk-2077-and-the-witcher-3)
- BotW UI "intentionally has no tutorial and minimal elements so players
  don't feel guided by hand". — [gist](https://gist.github.com/idbrii/e39fe96279aa1670319bfa521d907399)
- GW2 runs low-level world events in the level 1-15 starter zones on a
  rotation starting at :15 and :45 past each hour, i.e. a big shared event
  is never more than 30 minutes away for a new player. —
  [ArenaNet, megaserver post](https://www.guildwars2.com/en/news/the-megaserver-system-world-bosses-and-events/)
- Blizzard acknowledges WoW's new-player experience is rough and points new
  players to the Exile's Reach tutorial island. —
  [PC Gamer](https://www.pcgamer.com/games/world-of-warcraft/blizzard-admits-wow-is-rough-for-new-players-and-plans-to-fix-that-we-know-that-we-have-a-lot-of-work-to-do)

### Inferences
- Proposed first-15-minute script for this zone (my synthesis of the rules
  above, not a sourced target):
  - 0:00-0:30: control in hand, camp alive around you (children, dogs,
    smoke, a woman milking a mare), first objective stated in one line.
  - by 1:00: first fight against a target that cannot kill a level-1 player
    played normally (a marmot thief, a lone fox, a training dummy duel with
    a herder). Teach in safety, per Hayashida.
  - by 2:00: first reward (gear piece or skill), and first "wow" glimpse:
    eagle released from the camp, or the storm giant's ridge flashing.
  - by 3:00 to 5:00: first danger that is readable and escapable (a wolf
    pair with a howl tell) with a herder NPC fighting beside you.
  - by 5:00 to 8:00: the signature verb (taming / riding the horse). The
    mount early is the zone's distinctive "wow"; if the 11-chapter chain
    delays it, give a borrowed camp horse first and the tamed horse later.
  - by 8:00 to 15:00: first public event joined (Section 5), first rare
    seen, first vista; level 3 to 5 reached.
- Death rule (inference from Kaplan's "trust" line): no enemy that can kill
  a level-1 player should be within 100 m of spawn or aggro on a player who
  is following the quest arrow; first elite seen should be seen from afar,
  labelled, and avoidable.
- 15-minute check: time stamp first input, first fight, first reward, first
  wow, first mount, first event, first death (target: none before 10 min).

### Gaps
- No source found with measured or official times to first combat, reward,
  "wow" or mount for WoW, FFXIV, GW2, Genshin or others. The Exile's Reach
  runtime was not found. Treat the script above as a proposal.

---

## 3. Density and pacing rules of thumb

### Takeaway
The "40-second rule" is real (CD Projekt RED, Witcher 3) and has been
measured: Witcher 3 averages about 32 s between distractions, BotW about
42 s, Skyrim about 36 s, RDR2 about 87 s. The V1 target of 20 to 40 s sits
in the band of the densest admired games. At horse speed in a 500 m zone,
static POIs cannot hold that pace alone; moving content must.

### Cited Findings
- 40-second rule: CDPR's Bartosz von Ochman (living-world design) said in a
  noclip interview that testing showed players focus on what the team makes;
  "every forty seconds they should see something and focus on it, like a
  pack of deer or some opponents, some NPCs wandering about". Note the
  examples are small, mostly ambient beats, not full POIs. —
  [TweakTown](https://www.tweaktown.com/news/59420/witcher-3s-40-second-rule-kept-players-engaged/index.html);
  [DTF](https://dtf.ru/games/70450)
- Measured averages, seconds between "distractions" (Luke Stevens, 2 h per
  game of exploring, logged and averaged; plus a DTF author using the same
  method): Witcher 3 32.2; BotW 41.8; Fallout New Vegas 48.8; RDR2 87;
  Arkham Asylum 20.2; Arkham City 32.4; Arkham Origins 46.7; Arkham Knight
  25.4 (Stevens). RDR1 53.1; Morrowind 63.3; Oblivion 42.6; Skyrim 35.7
  (DTF author). — [DTF](https://dtf.ru/games/70450)
- Pushback: some players argue empty space paces an open world and that 40
  vs 80 s barely matters. — [ResetEra thread](https://resetera.com/threads/40-second-rule-of-open-world-games.142132)
- A Witcher 3 developer admitted he overcrowded one map with too many
  points of interest (density can overshoot). —
  [Nintendo Life](https://www.nintendolife.com/news/2022/07/witcher-3-dev-admits-he-overcrowded-one-map-with-too-many-points-of-interest)
- An academic thesis studies the 40-second rule and POIs in Witcher 3. —
  [Uppsala thesis record](https://openaccess.library.uitm.edu.my/Record/ndltd-UPSALLA1-oai-DiVA.org-uu-446386)
  (abstract not read)
- BotW gravity and triangle rule (Section 1) are the method by which the
  ~42 s rhythm is achieved without markers. —
  [gist](https://gist.github.com/idbrii/e39fe96279aa1670319bfa521d907399)
- Low-quality blog example of overdensity: "every 50 meters" a fight,
  puzzle or collectible left players overwhelmed. Unattributed opinion. —
  [StraySpark blog](https://www.strayspark.studio/blog/open-world-design-pacing-player-freedom)
- Visible variety rule: 3+ POIs of different mechanics on the horizon. —
  [MY.GAMES on Medium](https://medium.com/my-games-company/advanced-level-design-borrowing-cinematic-techniques-for-gameplay-26084fa2f9e9)

### Inferences
- Scaling (my arithmetic, using the speed assumptions at top):
  - On foot at 5 to 6 m/s, a 25 s beat = 125 to 150 m. A 500 m zone
    crossed on foot (~90 s) should pass 3 to 4 beats.
  - At gallop 12 to 15 m/s, a 25 s beat = 300 to 375 m, more than half the
    zone. The whole zone is crossed in 35 to 40 s at a gallop.
  - So: static POIs on a ~100 to 150 m grid (about 15 to 25 across the
    zone) serve foot play; mounted play needs moving beats that come to
    the rider (saiga or wild horse herds that bolt, a raider pair riding a
    parallel line, an eagle stooping on a fox, a caravan, ghost riders at
    night) plus beats that are larger than a POI (a chase, an event).
- Two-tier density target (proposal): "glance beats" (ambient, 3 to 10 s
  attention: deer-pack level per von Ochman) every 10 to 20 s; "stop beats"
  (fight, chest, NPC, event; 20 to 90 s) every 30 to 45 s; "big beats"
  (event, rare, vista, chapter turn) every 2 to 4 minutes.
- Content should cluster along the natural riding lines (river, track
  between camp and kurgans) and thin toward the edges, so the edges read as
  "the wider MMO continues beyond" rather than as filler.
- 15-minute check: log every attention-grabbing moment with a timestamp;
  compute mean and max gap. Pass: mean 20 to 35 s, no gap over 60 s, and at
  least 5 big beats in 15 minutes.

### Gaps
- No Ubisoft, Guerrilla or Blizzard metre spacing rule found. No data on
  how measured gaps change while mounted.

---

## 4. Making a single-player world feel like an MMO

### Takeaway
The evidence points to "loose connection" signals (traces, messages,
borrowed companions, positive-only gestures) and to fully simulated players
(Erenshor) as the two working models. Players value traces that carry real
information or help and that are positive; the risk is sameness and
obvious scripting.

### Cited Findings
- Miyazaki on Elden Ring's asynchronous elements (bloodstains, messages):
  hopes to "create a feeling of playing a game with someone while connecting
  loosely, without having to play multiplayer directly" (translated, via a
  secondary report). —
  [Push Square](https://www.pushsquare.com/news/2021/06/elden_ring_multiplayer_possible_at_almost_all_times_but_without_your_horse)
- Elden Ring's messages and phantoms are described as etched into the
  terrain; "its very air is suffused with phantoms" (ambient multiplayer). —
  [The Ringer](https://www.theringer.com/2024/06/21/video-games/ambient-multiplayer-video-games-elden-ring-dragons-dogma-journey)
- Dark Souls 2's producer framed its multiplayer as "lonely, indirect, but
  also comforting". —
  [PC Gamer](https://pcgamer.com/dark-souls-2-producer-says-multiplayer-to-remain-lonely-indirect-but-also-comforting)
- Death Stranding: players cannot see each other's faces but "see the
  tracks and traces, so you can feel or think about the other people";
  "likes" carry no value and little effect; Kojima chose a system "really
  more positive than negative" to counter a story of solitude. —
  [Game Developer](https://www.gamedeveloper.com/game-platforms/kojima-details-the-subtly-social-gameplay-of-i-death-stranding-i-);
  [Game Informer, likes](https://gameinformer.com/2019/09/16/likes-in-death-stranding-are-unconditional-love-not-currency)
- Dragon's Dogma pawns: two of three companions come from other players'
  games; lent pawns carry knowledge learned in their home world (call out
  weaknesses, locations) and return with currency; pawns can be rated and
  favourited. Kotaku calls DD2 "very purposefully single-player" with social
  connection without live play. —
  [GameSpot](https://www.gamespot.com/articles/dragons-dogma-meet-the-pawns/1100-6342267/);
  [Kotaku DD2 review](https://kotaku.com/dragons-dogma-2-review-ps5-1851349573)
- Erenshor (solo "simulated MMO", one developer, Early Access): needs only
  one human among hundreds of simulated players who level, gear up, join
  guilds, chat with each other and form relationships with the player; you
  can be invited into their groups, and they may say they are in a dungeon
  with other sims and wrap up a minute later, "to add a bit to the
  realism". A raid update was announced for 2026. —
  [GamesRadar](https://www.gamesradar.com/games/mmo/erenshor-the-mmorpg-with-fake-players-thats-not-actually-an-mmo-at-all-gets-an-imminent-release-date/);
  [Steam](https://store.steampowered.com/app/2382520/Erenshor/);
  [Games Press](https://www.gamespress.com/en-US/Solo-Simulated-MMO-Erenshor-Expands-Endgame-with-Massive-Raid-Update-T)
- MMOS: MMO Simulator (out 11 Dec 2026 per its site) simulates adventurers
  who quest, raid, join guilds and run an auction house where they list, bid
  and undercut each other; you can log in as a character among them. —
  [Steam](https://store.steampowered.com/app/4873130/MMOS_MMO_Simulator/);
  [official site](https://www.mmosgame.co.uk/en)
- GW2: even a nearby non-participating player scales an event up; so the
  mere presence of others changes the world. —
  [GW2 wiki, Event](https://wiki.guildwars2.com/wiki/Event) (via search
  summary; wiki blocks direct fetch)

### Inferences
- Minimum "simulated MMO" kit for this zone (proposal, ranked by alive-per-
  effort):
  1. 6 to 12 named NPC adventurers ("players") with class-readable gear,
     level tags 1 to 20 and plausible handles, who travel between the same
     POIs the player uses, fight mobs, die and corpse-run, mount up, and
     appear at public events and the world boss. They must be seen doing
     the content, not standing in camp.
  2. A zone chat line every 30 to 90 s (LFG for the barrow, "storm giant
     up in 5", trade spam for eagle feathers, a joke, someone asking where
     the shaman is), tied to real world state so it is information, not
     wallpaper (Dragon's Dogma lesson: traces must carry knowledge).
  3. Traces: corpses/bloodstain-like markers where sims died, cairns and
     "messages" left at vistas and danger spots (Elden Ring), and sim-built
     campfires that persist a while (Death Stranding traces).
  4. One or two companions the player can invite (Erenshor grouping, DD
     pawns) for the barrow and the storm giant, with their own banter.
  5. Positive-only social gestures: sims emote/wave/cheer at the player
     after a shared event (Kojima's "more positive than negative").
- What will read as fake (inference from the sources and the V1 reviews):
  chat unrelated to world state, sims that never fight, the same names
  every visit, crowds that only appear at scripted moments, and sims that
  stand where the player can't stand.
- 15-minute check: count named sims seen doing something (target 5+),
  chat lines that were actionable (target 3+), sims at the first event
  (target 2 to 5), and whether any sim noticed or reacted to the player.

### Gaps
- No design postmortem found for .hack, SAO games or CrossCode's simulated
  players. No player-survey data on which fake-player tricks feel fake.
  Erenshor's own devlogs were not read.

---

## 5. Public events, world bosses and happenings

### Takeaway
GW2's dynamic events give the clearest model: seen-in-world rather than
announced in text, chained and cycling, conditional on time and weather,
scaling with presence, and with outcomes that change services in the
world. GW2 world bosses run on a fixed, published, rotating clock. FATEs
add contribution medals; WAR public quests added stages and differentiated
rewards.

### Cited Findings
- GW2: "The game is lying to you!" (Colin Johanson): events are meant to be
  witnessed in the world ("a lion chasing people through a street") rather
  than announced in a text box; content is built as cycling event chains
  (kill the centaur chieftain, the centaurs elect a new one and the chain
  restarts); some events need conditions such as a snow storm or nightfall
  over a graveyard; events in separate places interact (save Beetletun
  from centaurs and a beer shipment arrives and a beer merchant opens for a
  time). Rewards are XP, gold and karma. —
  [Engadget, 2010](https://www.engadget.com/2010-05-19-guild-wars-2-lead-content-designer-expands-on-dynamic-events-sys.html)
- GW2 had more than 1,000 scripted events in the world (PAX East 2011). —
  [GameSpot](https://www.gamespot.com/articles/guild-wars-2-changes-detailed/1100-6303935/)
- GDC talk "Designing Guild Wars 2 Dynamic Events" (Flannum, Johanson). —
  [GDC Vault](https://gdcvault.com/play/1013691/Designing-Guild-Wars-2-Dynamic)
  (video not watched)
- GW2 scaling: most events scale for up to 10 players, group and meta
  finales much higher; scaling adds veteran, elite or champion foes, raises
  levels, adds objectives and new enemy abilities; some use step functions
  (one more loot champion per X players near the ledges). —
  [GW2 wiki, Event](https://wiki.guildwars2.com/wiki/Event) (search summary)
- GW2 world-boss clock (2014 megaserver): mega-bosses share a 3-hour window
  about every 8 hours; six standard world events rotate with one starting on
  the hour and one on the half hour; four low-level events in the level
  1-15 zones rotate at :15 and :45; a published timetable tells players;
  events without a fail state or timer were given one to keep the schedule
  accurate; rotation stops every event running every hour, which would
  spread players thin. —
  [ArenaNet](https://www.guildwars2.com/en/news/the-megaserver-system-world-bosses-and-events/)
- FFXIV FATEs: per-player gold, silver or bronze medal by contribution;
  overlevelled players sync down to 5 levels above the FATE; you must be in
  the zone at the end for credit. Contribution rules are opaque and
  criticised by players. —
  [FFXIV consolegameswiki, FATE](https://ffxiv.consolegameswiki.com/wiki/FATE);
  [Level Sync](https://ffxiv.consolegameswiki.com/wiki/Level_Sync);
  [Destructoid](https://www.destructoid.com/what-are-shared-fates-in-final-fantasy-xiv)
- Warhammer Online public quests: about 300, most with multiple stages;
  area-based, anyone in range can join, rewards scaled to contribution;
  differentiated rewards across PQs got people moving between them (Mythic
  designer, via search summary). Criticised as "a good idea gone bad"
  (blogger). Rift's invasions were criticised for spilling into quest
  hubs. —
  [HEXUS](https://hexus.net/gaming/previews/pc/12500-hands-on-warhammer-online-age-reckoning-pc/?page=5);
  [Massively interview, Dan Enright](https://www.engadget.com/2008-05-30-massively-goes-to-war-interview-with-senior-designer-dan-enrigh.html)
  (not fetched);
  [Lorehound](https://lorehound.com/?p=15327);
  [Game Developer, The Public Quest](https://gamedeveloper.com/design/the-public-quest)
- Sasko: design for visibility of consequences; investing in a consequence
  that is not telegraphed is mostly not worth it. —
  [Game Developer](https://www.gamedeveloper.com/marketing/10-key-takeaways-from-the-quest-design-of-cyberpunk-2077-and-the-witcher-3)

### Inferences
- Event spec for this zone (proposal): every happening has (a) a world
  signal visible from at least 250 m, i.e. half the zone (smoke column,
  storm cloud, eagle circling, war drum, fire on a kurgan, horn call),
  (b) a one-line zone-chat/NPC shout, (c) 2 to 3 stages, (d) a success and
  a fail branch with a visible after-state lasting at least 5 to 10 minutes
  (camp gains a trader, herd returns, raider camp burns; or yurt burned,
  herder wounded and asking for help), (e) sims arriving, (f) a medal-style
  contribution result.
- Clock scaled from GW2 (scaling): GW2 gives a starter-zone big event every
  30 minutes across a much larger world. For a 15-minute review session in
  a 0.25 km^2 zone: a small happening every 2 to 4 minutes, a zone event
  every 6 to 8 minutes, a world-boss-class event (storm giant or dusk
  stone-warrior wake) at least once per 15 minutes, with a visible
  countdown signal 60 to 120 s before (sky darkens, NPCs shout, sims ride).
- Condition-triggered events (GW2 snow/nightfall) map directly onto the
  brief: stone warriors at dusk, ghost riders at night, storm giant in a
  storm. Compress the day/night cycle so a 15-minute session sees a dusk.
- Chain consequences across places (Beetletun beer): e.g. saving the
  caravan from raiders opens the trader at camp; letting the wolves win
  the foal chase means the next quest giver is grieving.
- 15-minute check: for each happening note: seen before arriving (y/n),
  from how far, chat or shout, sims present, branch outcome, and whether
  the after-state was still visible 5 minutes later.

### Gaps
- Could not read GW2 wiki directly (403) or watch the GDC talk; event
  durations, cooldowns and success/fail ratios are not sourced. No primary
  source found for WoW world-quest or rare-spawn timing.

---

## 6. NPC life: schedules, routines, reactions, barks

### Takeaway
Sources confirm scripted daily routines (RDR2, Kingdom Come), witness
reactions (RDR2) and environmental guidance by NPCs and animals (Ghost of
Tsushima). Critics note RDR2's NPCs "exist for the player's benefit"; the
alive effect comes from being seen to act and react, not from deep
simulation.

### Cited Findings
- RDR2 NPC daily routines are fully scripted (waking, working, sleeping);
  some NPCs react when a player tails them too obviously. —
  [Mein-MMO](https://mein-mmo.de/en/3-npcs-red-dead-redemption-2-einen-tag,286499)
- RDR2 witness system: unseen crimes in the wilderness go unreported;
  witnessed crimes bring the law (Rob Nelson). —
  [GamesRadar](https://www.gamesradar.com/games/grand-theft-auto/rockstar-lead-says-gta-6-takes-npc-interactions-much-further-than-red-dead-redemption-2-and-its-system-is-returning-and-evolved/)
- RDR2's NPC interaction system (greet/antagonize) was described by
  Rockstar as "a huge leap forward". —
  [GamingBolt](https://gamingbolt.com/red-dead-redemption-2s-npc-interactions-are-a-huge-leap-forward-says-rockstar)
- Counterpoint: RDR2's "puppet-like" NPCs "just exist for the player's
  benefit". —
  [Kotaku](https://kotaku.com/red-dead-redemption-2s-puppet-like-npcs-make-its-world-1830081078)
- Kingdom Come: villagers are at homes, workplaces or taverns at set times,
  which matters for quests; Warhorse added complex pathfinding for just two
  NPCs who owned horses ("if you want to do this feature you have to
  support it"). —
  [Cyberpost](https://cyberpost.co/?p=5126);
  [GamesRadar](https://gamesradar.com/games/rpg/kingdom-come-deliverance-had-to-add-complex-pathfinding-for-just-2-npcs-that-owned-horses-if-you-want-to-do-this-feature-you-have-to-support-it)
- Witcher 3: the 40-second beats explicitly include "NPCs wandering about"
  and deer packs. — [TweakTown](https://www.tweaktown.com/news/59420/witcher-3s-40-second-rule-kept-players-engaged/index.html)
- Ghost of Tsushima: a rescued peasant points to a war camp; a fox leads to
  content. — [GDC Vault](https://gdcvault.com/play/1027399/Exploration-in-Ghost-of-Tsushima)
- Sasko: put minor conversations during other activities (walking with a
  character). — [Game Developer](https://www.gamedeveloper.com/marketing/10-key-takeaways-from-the-quest-design-of-cyberpunk-2077-and-the-witcher-3)

### Inferences
- Smallest set with the largest alive effect (proposal):
  1. Three-phase camp day (dawn chores, midday herding out, dusk return
     and fire) with herds physically leaving and returning: the camp is
     emptier at noon and crowded at dusk.
  2. Look-at and greet within 5 to 8 m; a context bark that references the
     player's last deed ("you brought the foal back") within 1 minute of it.
  3. NPC-to-NPC two-line exchanges overheard when passing (Sasko's "noise"
     channel), 1 every 30 to 60 s in camp.
  4. Reactions to world events: NPCs run, shout, point, take up bows when
     raiders hit; children hide in yurts; afterwards they talk about it.
  5. Animals as guides (fox/eagle) to the next content (Ghost of Tsushima).
- 15-minute check: count NPC reactions to the player and to events; note
  any NPC standing idle in the same pose for over 2 minutes in view.

### Gaps
- Skyrim Radiant AI and Ghost of Tsushima NPC schedules were not researched
  in depth; no source gives counts of barks per minute or schedule phases.

---

## 7. Quest craft beyond "kill N" and fetch

### Takeaway
WoW's own designers flagged chains of four kill then four collection
quests as bad; Witcher 3 banned "FedEx" quests unless delivery leads to a
meaningful conversation, choice or secret; Sasko asks for real dilemmas
with visible delayed consequences; GW2 hearts show that even chore quests
work when they sit among events and give several ways to fill the bar.

### Cited Findings
- WoW: a flowchart of four kill quests then four collection quests was
  flagged as bad and redesigned; offer multiple routes to a goal with "some
  non-generic but non-gimmicky elements"; collection problems are poor
  flow, inconsistent creature density, too many of one item, too many
  kinds; collections need a story payoff, ideally a celebratory moment;
  Wrath moved to progressive drop chance (illustrative 16%, 32%, 48%...)
  until guaranteed; gimmick vehicle quests "are more fun for the designer
  than for the player". —
  [Game Developer, Kaplan](https://www.gamedeveloper.com/game-platforms/gdc-learning-from-i-world-of-warcraft-i-s-quest-design-mistakes)
- Witcher 3: studio head wanted no "fedex" or fetch quests; fetch quest =
  little or no story, low engagement, exists to pad time; delivery is fine
  if it leads to a meaningful conversation, an impactful choice or a
  revealed secret; plan every path and odd solution from the start. —
  [MCV](https://mcvuk.com/the-witcher-3-quest-designers-talk-balancing-story-with-gameplay-and-declaring-war-on-fetch-quests/);
  [Game Informer, side quest syndrome](https://gameinformer.com/b/features/archive/2017/02/09/side-quest-syndrome-designing-the-road-less-travelled)
- Sasko (GDC 2023): withhold key information so players want the story;
  real dilemmas, ambiguous enough to interpret; set stakes before the
  choice; delayed consequences that are visible; cut redundant dialogue. —
  [Game Developer](https://www.gamedeveloper.com/marketing/10-key-takeaways-from-the-quest-design-of-cyberpunk-2077-and-the-witcher-3)
- GW2 renown hearts: per a player account, made in beta because players
  from WoW struggled without quests; hearts gave chores in event-heavy
  areas to steer them to events. PC Gamer: GW2's generic, workmanlike
  quests, "but good". —
  [GW2 forum](https://en-forum.guildwars2.com/topic/100441-no-more-chore-i-mean-hearts-please);
  [PC Gamer](https://www.pcgamer.com/guild-wars-2-still-has-better-quests-than-any-other-mmo)
- WAR: differentiated rewards per public quest moved players around. —
  [HEXUS](https://hexus.net/gaming/previews/pc/12500-hands-on-warhammer-online-age-reckoning-pc/?page=5)
  (via search summary)

### Inferences
- Rules for the 11-chapter chain and side quests (proposal):
  - No two consecutive objectives of the same verb (kill, collect, escort,
    tame, ride, track, talk).
  - Any "kill N" becomes "stop the thing" (scatter the wolf pack by killing
    the alpha, which flees at 50% and must be ridden down).
  - Any collection uses progressive drop or a fixed visible source, needs
    at most 5 to 6 items, and ends in a scene (felt-making, a feast).
  - Heart-style tasks near events: a herder's bar filled by any of 3 to 4
    actions (round up strays, kill wolves, repair a pen, answer a call).
  - At least 2 chapters end in a choice with a visible after-state in the
    zone (spare or kill the raider chief: his men become traders at camp
    or the raids escalate at night).
  - Chain chapters should physically change the zone: new yurts, the herd
    moved, a stone warrior toppled, a fire lit on the barrow.
- 15-minute check: list objectives in order; flag repeats of the same
  verb, any objective with more than 6 items, any text box over ~511
  characters, and whether anything in the world changed at a turn-in.

### Gaps
- FFXIV and WoW Dragonflight / The War Within quest-design interviews were
  found but not read (e.g. Wowhead and Laptop Mag pieces).

---

## 8. Enemies as content

### Takeaway
GW2 offers a readable rank ladder (normal, veteran, elite, champion,
legendary) that also drives event scaling; WoW warns against enemies the
player cannot kill on a quest path. Little else in sourced form was found
on tiers, tells, rares or mounted enemies.

### Cited Findings
- GW2 ranks: event scaling adds veteran, elite or champion enemies; final
  bosses can be veteran, champion, legendary or epic and gain or lose
  health, armour, abilities, skills or damage with scaling; champions do
  not level up with scaling, so elites can end up more dangerous than
  champions (a known oddity). —
  [GW2 wiki, Event](https://wiki.guildwars2.com/wiki/Event);
  [GW2 wiki, Boss](https://wiki.guildwars2.com/wiki/Boss);
  [GW2 forum](https://en-forum.guildwars2.com/topic/150609-champion-jade-armor-defeat-the-jade-construct)
- GW2 events can require conditions such as nightfall over a graveyard or
  a snow storm (time-of-day spawns). —
  [Engadget](https://www.engadget.com/2010-05-19-guild-wars-2-lead-content-designer-expands-on-dynamic-events-sys.html)
- WoW: an enemy the player can't kill on a chain loses the player's trust;
  WoW fights targeted about one minute. —
  [Game Developer, Kaplan](https://www.gamedeveloper.com/game-platforms/gdc-learning-from-i-world-of-warcraft-i-s-quest-design-mistakes)
- BotW: aggressive players go after enemy camps for better gear (camps are
  a gravity object with a reward). —
  [gist](https://gist.github.com/idbrii/e39fe96279aa1670319bfa521d907399)
- Elden Ring map designed around boss placement. —
  [VideoGamer](https://www.videogamer.com/news/elden-ring-setting-was-designed-around-its-bosses/)

### Inferences
- Tier ladder for this zone (proposal): normal (dies in about 3 to 6 s),
  veteran (about 10 to 15 s, one tell), elite (about 30 to 60 s, two
  tells, soft gate at sub-area borders), rare (named, unique silhouette,
  one per sub-area, respawn 5 to 10 min, announced by an eagle or a shout),
  world boss (storm giant). Each tier needs one silhouette or colour cue
  readable at 50 m plus a name-plate frame.
- Elites as soft gates: place 1 elite at each level-band border, visible
  from the safe side, so the player chooses to return later (WoW trust).
- Packs: wolves in 3 to 5 with an alpha whose howl is the tell and whose
  death breaks the pack; raiders in mounted pairs that ride circles and
  shoot, giving the mounted fight a reason (fight from the saddle to keep
  up).
- Time-of-day spawns: stone warriors stand as props all day (readable as
  balbal statues) and wake at dusk; ghost riders only at night. Seeing the
  statue by day is the setup; dusk is the payoff (kishotenketsu twist).
- 15-minute check: for each enemy type seen, could the tier be named from
  50 m before engaging? Was any death caused by an unreadable enemy?

### Gaps
- No primary source found on tell design, rare spawn rates, mounted-enemy
  design or tier readability in WoW/FFXIV/BDO/Lost Ark.

---

## 9. Exploration rewards and hinting

### Takeaway
Rewards work when placed in visibly odd terrain (BotW Korok triangles),
on hard-to-reach tops with a traversal toy (WoW Draenor vignette glider),
and when hinted through the world (Ghost of Tsushima wind, fox, rescued
NPC) rather than UI markers.

### Cited Findings
- BotW: Korok seeds usually in visually interesting triangle variants;
  smallest triangles set tempo; minimal UI; music at special places as a
  hint. — [gist](https://gist.github.com/idbrii/e39fe96279aa1670319bfa521d907399)
- WoW Draenor vignettes: hidden content on mountain tops reached by
  puzzle-jumping, a glider toy, a chest on a landing spot. —
  [Engadget](https://www.engadget.com/2014-10-31-wow-level-designers-discuss-draenors-callbacks-and-vignettes.html)
- Ghost of Tsushima guides discovery by wind, animals and NPC tips and
  avoids relying on UI. —
  [GDC Vault](https://gdcvault.com/play/1027399/Exploration-in-Ghost-of-Tsushima);
  [Android Central interview on no waypoints](https://www.androidcentral.com/ghost-tsushima-creative-director-interview)
- Witcher 3's density relies on hidden treasures, monster nests and ruins;
  one developer later said a map was overcrowded with POIs. —
  [TweakTown](https://www.tweaktown.com/news/59420/witcher-3s-40-second-rule-kept-players-engaged/index.html);
  [Nintendo Life](https://www.nintendolife.com/news/2022/07/witcher-3-dev-admits-he-overcrowded-one-map-with-too-many-points-of-interest)

### Inferences
- Reward set for 500 m (proposal): 1 vista per sub-area (5 total, each on a
  medium triangle with a sight line to 2 landmarks); 10 to 15 small secrets
  in odd terrain (ravine nook, eagle nest, split boulder, a ring of balbal
  stones); 2 to 3 traversal toys (eagle glide from a cliff, a horse jump
  across a ravine, a rope down to a cave); 1 collectible set (e.g. 8 lost
  tamga stones) whose completion pays off in a scene.
- Hinting ladder: world first (eagle circles over a secret, wind lifts
  grass toward it, a sim's message), compass ping only within about 30 m,
  map marker only after discovery.
- Share of session: no source gives a number. Proposal: about 20 to 30% of
  a 15-minute session (3 to 4 minutes) spent off the quest path on
  discovery, judged by the timestamp log.
- 15-minute check: count secrets found unaided, how each was noticed
  (terrain, animal, light, chat), and minutes spent off-path.

### Gaps
- No sourced figure for the discovery share of a session or secrets per
  km^2. Genshin/Wuthering Waves chest density material not found.

---

## 10. Dungeon design at mini scale

### Takeaway
Hayashida's kishotenketsu (introduce safely, develop, twist, conclude) is
the established structure for teaching one mechanic per space, and maps
cleanly onto a 3 to 5 room barrow.

### Cited Findings
- Kishotenketsu in Nintendo level design: introduce a concept, develop it,
  add a change-up (twist), conclude; Hayashida also described a three-step
  version: introduce, use in various ways with rising difficulty, then a
  boss or hard challenge. Introductions are usually safe; the twist
  reframes the mechanic. —
  [Engadget](https://www.engadget.com/2015/03/17/super-mario-3d-world-design/);
  [Wikipedia, Koichi Hayashida](https://en.wikipedia.org/wiki/Koichi_Hayashida);
  [Nintendo Life video piece](https://www.nintendolife.com/news/2015/03/video_nintendos_four_step_stage_design_is_why_you_love_super_mario_games_so_much)
- WoW: gimmicks must not outrun core mechanics; quest text concrete; fights
  about a minute. —
  [Game Developer, Kaplan](https://www.gamedeveloper.com/game-platforms/gdc-learning-from-i-world-of-warcraft-i-s-quest-design-mistakes)

### Inferences
- Barrow template (proposal): Room 1 introduce (one mechanic in safety,
  e.g. torch light holds back barrow wights), Room 2 develop (same
  mechanic plus enemies), Room 3 twist (light now wakes something, or must
  be carried by the companion), Room 4 optional reward/secret, Room 5 boss
  arena that tests the mechanic under pressure. Target 6 to 10 minutes
  total; boss 2 to 3 phases, each phase a new use of the same mechanic.
- Companion sims (Section 4) should enter with the player, as a group
  would in an MMO.
- 15-minute check: can a tester name the barrow's one mechanic after room
  1, and did the boss use it?

### Gaps
- No primary source on mini-dungeon length or boss arena size found.

---

## 11. How to check each rule in a 15-minute play session

### Takeaway
Most rules above can be checked with a timestamp log and a few counts. The
sourced benchmarks for the log are the measured distraction gaps (Witcher
3 32.2 s, BotW 41.8 s, Skyrim 35.7 s) and GW2's event clock.

### Cited Findings
- Measurement method precedent: record play, log every moment of
  distraction, average the gaps (Luke Stevens, 2 h per game). —
  [DTF](https://dtf.ru/games/70450)
- Playtest heatmaps were BotW's tool to judge whether gravity spread
  players out. — [gist](https://gist.github.com/idbrii/e39fe96279aa1670319bfa521d907399)
- "Playtesting starts the minute somebody implements something";
  designers must play their own games. —
  [Game Developer, Kaplan](https://www.gamedeveloper.com/game-platforms/gdc-learning-from-i-world-of-warcraft-i-s-quest-design-mistakes)

### Inferences
- Proposed 15-minute scorecard (my synthesis; pass marks are proposals):

| Check                                  | Pass mark                |
|----------------------------------------|--------------------------|
| Mean gap between beats                 | 20 to 35 s, max 60 s     |
| Big beats (event, rare, vista, chapter)| 5 or more                |
| First fight / reward / wow             | by 1 / 2 / 2 min         |
| First mount (borrowed or tamed)        | by 8 min                 |
| Deaths before minute 10                | 0                        |
| Happenings seen before arriving        | all, from 250 m or more  |
| Named sims seen acting                 | 5 or more                |
| Actionable chat lines                  | 3 or more                |
| Landmarks on horizon, 10 spot checks   | 3+ at each spot          |
| Same-verb objectives in a row          | none                     |
| World change after a turn-in or event  | at least 1, still there  |
|                                        | 5 min later              |
| Secrets found unaided                  | 2 or more                |
| Path heatmap of 3 testers              | diverges after camp      |

### Gaps
- None of these pass marks are published by a studio; they combine the
  measured gap data, GW2's clock and the V1 review targets.
