# The inventory

Order 0.4a. Written by `tools/inventory/inventory.ts`; do not edit it
by hand. Owners live in `tools/inventory/owners.json` (part 1) and
`tools/inventory/v2-adds.json` (part 2). Run it again with
`node tools/inventory/inventory.ts`.

Each line is one thing: its id, what it is, and after the arrow the
order that remakes or builds it, or "kept" with the reason, or
"retired" with what takes its place. "stage N" means no order names it,
and it goes to the stage whose chapters first use it. Part 1 is read
from V1's code and data; each kind names its source. Part 2 is what
the book adds that V1 never had: every motion a beat of section 10
asks for, and every thing the orders build. The harness of stages 0
and 1 is not a thing in the game and is not listed.

Lines: 1087. Owed to an order: 1085. Kept: 1.
Retired: 1.

## The book's five counts

| Kind        | Book | V1 code | Lines | Source                       |
|-------------|------|---------|-------|------------------------------|
| enemies     |   35 |      35 |    35 | enemies.ts ENEMIES           |
| people      |   13 |      13 |    13 | npcs.ts NPCS                 |
| places      |   43 |      48 |    48 | layout.ts POIS               |
| side quests |   13 |      13 |    13 | quests-side.ts SIDE_QUESTS   |
| items       |  102 |     102 |   102 | items.ts ITEMS               |

V1's code has 48 named places in `POIS`, not 43. The book's
figure matches the 43 that are not of kind `npc` (the elder's,
healer's, horse-master's and eagle hunter's homes and the smith's
stall). All of them are listed.

## Counts by kind

| Part | Kind                | Lines | Owed | Kept | Retired |
|------|---------------------|-------|------|------|---------|
| 1    | enemy               |    35 |   35 |    0 |       0 |
| 1    | person              |    13 |   13 |    0 |       0 |
| 1    | rival rider         |     4 |    4 |    0 |       0 |
| 1    | animal              |    18 |   18 |    0 |       0 |
| 1    | plant               |    15 |   15 |    0 |       0 |
| 1    | prop                |    41 |   41 |    0 |       0 |
| 1    | building            |     9 |    9 |    0 |       0 |
| 1    | weather             |     4 |    4 |    0 |       0 |
| 1    | hour                |     4 |    4 |    0 |       0 |
| 1    | sky and water       |    13 |   13 |    0 |       0 |
| 1    | effect              |    31 |   31 |    0 |       0 |
| 1    | weapon              |    25 |   25 |    0 |       0 |
| 1    | worn                |    21 |   21 |    0 |       0 |
| 1    | tack                |    13 |   13 |    0 |       0 |
| 1    | food and drink      |     8 |    8 |    0 |       0 |
| 1    | material            |    17 |   17 |    0 |       0 |
| 1    | quest item          |     4 |    4 |    0 |       0 |
| 1    | trophy              |    14 |   14 |    0 |       0 |
| 1    | icon                |    64 |   64 |    0 |       0 |
| 1    | skill               |    10 |   10 |    0 |       0 |
| 1    | chapter             |    11 |   11 |    0 |       0 |
| 1    | side quest          |    13 |   13 |    0 |       0 |
| 1    | happening           |     5 |    5 |    0 |       0 |
| 1    | bounty              |    13 |   12 |    0 |       1 |
| 1    | race and match      |     5 |    5 |    0 |       0 |
| 1    | medal               |    12 |   12 |    0 |       0 |
| 1    | rank                |     3 |    3 |    0 |       0 |
| 1    | find                |     8 |    8 |    0 |       0 |
| 1    | place               |    48 |   48 |    0 |       0 |
| 1    | road                |    11 |   11 |    0 |       0 |
| 1    | barrow room         |     6 |    6 |    0 |       0 |
| 1    | screen              |    52 |   51 |    1 |       0 |
| 1    | setting             |    12 |   12 |    0 |       0 |
| 1    | sound effect        |   113 |  113 |    0 |       0 |
| 1    | ambient loop        |    16 |   16 |    0 |       0 |
| 1    | music state         |    11 |   11 |    0 |       0 |
| 1    | stinger             |    10 |   10 |    0 |       0 |
| 1    | button              |    25 |   25 |    0 |       0 |
| 1    | human motion        |    45 |   45 |    0 |       0 |
| 1    | four-legged motion  |    23 |   23 |    0 |       0 |
| 1    | enemy pose          |    18 |   18 |    0 |       0 |
| 1    | bird motion         |    14 |   14 |    0 |       0 |
| 1    | first-person motion |     4 |    4 |    0 |       0 |
| 2    | V2 motion           |    85 |   85 |    0 |       0 |
| 2    | V2 chapter          |    14 |   14 |    0 |       0 |
| 2    | V2 place            |    11 |   11 |    0 |       0 |
| 2    | V2 person           |     9 |    9 |    0 |       0 |
| 2    | V2 animal           |    11 |   11 |    0 |       0 |
| 2    | V2 verb             |    52 |   52 |    0 |       0 |
| 2    | V2 screen           |    17 |   17 |    0 |       0 |
| 2    | V2 setting          |    14 |   14 |    0 |       0 |
| 2    | V2 sound            |    18 |   18 |    0 |       0 |
| 2    | V2 look             |    15 |   15 |    0 |       0 |

## Part 1: what V1 has

### enemy (35)

From src/game/data/enemies.ts, ENEMIES.

- `wolf_yearling` Yearling Wolf (wolf, normal, level 1) -> 4.6a: the wolf in its five kinds
- `wolf` Steppe Wolf (wolf, normal, level 2) -> 4.6a: the wolf in its five kinds
- `wolf_hunter` Grey Hunter (wolf, normal, level 3) -> 4.6a: the wolf in its five kinds
- `wolf_rare` Kokzhal the Blue-Maned (wolf, rare, level 4) -> 4.6a: the wolf in its five kinds
- `grey_mother` The Grey Mother, Mother of the Pack (wolf, elite, level 4) -> 4.6a: the wolf in its five kinds
- `boar` Reed Boar (boar, normal, level 3) -> 4.6a: the boar in its three
- `boar_tusker` Old Tusker (boar, normal, level 5) -> 4.6a: the boar in its three
- `boar_rare` Kaban-Ata, Father of the Marsh (boar, rare, level 5) -> 4.6a: the boar in its three
- `raider` Horse Thief (raider, normal, level 4) -> 4.6a: the man in red on foot, as horse thief
- `raider_rider` Barymta Raider (raider, normal, level 5) -> 6.4a: the men in red who ride; 6.4b sets them on horses
- `raider_outrider` Raider Outrider (raider, normal, level 6) -> 6.4a: the men in red who ride; 6.4b sets them on horses
- `raider_robber` Grave Robber (raider, normal, level 6) -> 4.6a: the man in red on foot, as grave robber
- `raider_rare` Shora the Scarred (raider, rare, level 7) -> 6.4a: Shora, who stays a bounty
- `raider_bek` Karabas, Bek of the Stolen Herds (raider, elite, level 7) -> 6.4a: Karabas; 6.5 makes him the living leader
- `leopard` Crag Leopard (leopard, normal, level 6) -> 6.4a: the leopard in its four kinds
- `leopard_snow` Snow Leopard (leopard, normal, level 7) -> 6.4a: the leopard in its four kinds
- `leopard_rare` Smoke-on-the-Rocks (leopard, rare, level 8) -> 6.4a: the leopard in its four kinds
- `ak_bars` Ak Bars, The White Leopard (leopard, elite, level 8) -> 6.4a: the leopard in its four kinds
- `stone` Balbal Warrior (stone, normal, level 7) -> 6.4a: the stone warrior in its four
- `stone_spear` Balbal Spearman (stone, normal, level 8) -> 6.4a: the stone warrior in its four
- `stone_rare` Moss-Beard (stone, rare, level 9) -> 6.4a: the stone warrior in its four
- `stone_captain` Captain of the Watchers, First of the Balbals (stone, elite, level 7) -> 6.4a: the stone warrior in its four
- `ghost` Rider of the Host (ghostRider, normal, level 9) -> 7.0: the rider of the Host in its four kinds
- `ghost_lancer` Lancer of the Host (ghostRider, normal, level 10) -> 7.0: the rider of the Host in its four kinds
- `ghost_rare` The Rider Without a Face (ghostRider, rare, level 11) -> 7.0: the rider of the Host in its four kinds
- `ghost_bek` Kara Bek, Standard-Bearer of the Host (ghostRider, elite, level 10) -> 7.0: the rider of the Host in its four kinds
- `wight` Barrow Wight (wight, normal, level 12) -> 8.0: the wight in its six kinds
- `wight_archer` Wight Archer (wightArcher, normal, level 12) -> 8.0: the wight in its six kinds
- `wight_gilded` Gilded Wight (wight, normal, level 13) -> 8.0: the wight in its six kinds
- `wight_archer_gilded` Gilded Bowman (wightArcher, normal, level 13) -> 8.0: the wight in its six kinds
- `wight_rare` Tolagai, One of the Forty (wight, rare, level 14) -> 8.0: the wight in its six kinds
- `wight_archer_rare` Zhebe, Archer of the Forty (wightArcher, rare, level 14) -> 8.0: the wight in its six kinds
- `storm_walker` The Storm Walker, Who Walks Inside the Weather (giant, boss, level 12) -> 7.0: the Storm Walker; 7.7 the giant to pass under
- `tomb_guardian` The Guardian of the Vault, Keeper of the Golden Key (guardian, boss, level 13) -> 8.0: the Guardian; 8.3 a different kind in each phase
- `altyn_khan` Altyn Khan, The Sleeper in Gold (khan, boss, level 15) -> 8.0: Altyn Khan in each phase, on foot and mounted

### person (13)

From src/game/data/npcs.ts, NPCS.

- `elder` Grandfather Sarybai, Aqsaqal of Aq Bulaq (at elder_yurt) -> 4.6: bodies, faces and human motion
- `smith` Temirkhan, Smith and Tack-Maker (at smith) -> 5.3a: the other nine people; 5.3 their days
- `healer` Apa Gulzhan, Healer (at healer_yurt) -> 5.3a: the other nine people; 5.3 their days
- `hunter` Erbol, Hunter of the Aul (at camp) -> 4.6: bodies, faces and human motion
- `bard` Saule, Akyn of the Dombra (at campfire) -> 5.3a: the other nine people; 5.3 their days
- `trader` Dauren, Travelling Trader (at ribbon_pole) -> 5.3a: the other nine people; 5.3 their days
- `shepherd` Marat, Shepherd (at corral) -> 2.9: Marat at the corner; 4.6 his face and motion
- `child_aruzhan` Aruzhan, Herder's Daughter (at ribbon_pole) -> 5.3a: the other nine people; 5.3 their days
- `child_timur` Timur, Herder's Son (at corral) -> 5.3a: the other nine people; 5.3 their days
- `kokpar_master` Batyr Nurlan, Master of the Kokpar (at kokpar_field) -> 5.3a: the other nine people; 5.3 their days
- `race_steward` Zhanibek, Steward of the Baiga (at race_valley) -> 5.3a: the other nine people; 5.3 their days
- `horsemaster` Kozhakhmet, Horse-Master of the Sky Meadow (at herd_yurt) -> 4.6: bodies, faces and human motion
- `eagle_hunter` Old Bakyt, Berkutchi, the Eagle Hunter (at eagle_hut) -> 5.3a: the other nine people; 5.3 their days

### rival rider (4)

From src/play/riding.ts, RIVAL_NAMES.

- `daulet` Daulet, a rival in the baiga and at kokpar -> 5.1: rivals are the valley's named riders (plan P4); 5.5 races them
- `arman` Arman, a rival in the baiga and at kokpar -> 5.1: rivals are the valley's named riders (plan P4); 5.5 races them
- `yerlan` Yerlan, a rival in the baiga and at kokpar -> 5.1: rivals are the valley's named riders (plan P4); 5.5 races them
- `nurbol` Nurbol, a rival in the baiga and at kokpar -> 5.1: rivals are the valley's named riders (plan P4); 5.5 races them

### animal (18)

From herd.ts HORSE_ROLE, critters.ts CRITTER, and by hand.

- `steed` The player's horse, ridden and named (src/actors/steed.ts, HORSE in quadruped.ts) -> 2.7: the horse's body; 2.8 and 2.8a his motion
- `wild_stallion` The wild stallion broken in mq_horse (src/play/riding.ts, herd index 0) -> 4.4: three stallions to choose from
- `herd_mare` Wild herd: mare (src/game/ai/herd.ts HORSE_ROLE) -> 7.4: the herd at a run, on the one horse body
- `herd_stallion` Wild herd: stallion (src/game/ai/herd.ts HORSE_ROLE) -> 4.4: the stallions look back; 7.4 the run
- `herd_foal` Wild herd: foal (src/game/ai/herd.ts HORSE_ROLE) -> 5.13a: the foal
- `herd_wild` Wild herd: wild (src/game/ai/herd.ts HORSE_ROLE) -> 7.4: the run at its size
- `sheep` Sheep (src/game/ai/critters.ts CRITTER; body in skyviews.ts) -> 2.9: the sheep
- `deer` Deer (src/game/ai/critters.ts CRITTER; body in skyviews.ts) -> 5.13a: V1's deer, ibex, marmots and small birds
- `ibex` Ibex (src/game/ai/critters.ts CRITTER; body in skyviews.ts) -> 5.13a: V1's deer, ibex, marmots and small birds
- `marmot` Marmot (src/game/ai/critters.ts CRITTER; body in skyviews.ts) -> 5.13a: V1's deer, ibex, marmots and small birds
- `lost_lamb` Lost lamb, carried home in sq_lambs (placements.ts; the sheep frame, skyviews.ts:217) -> 5.13a: the lamb; 5.6 the snatch picks it up
- `small_birds` Small birds in flocks that burst from the grass (src/play/skylife.ts Birds) -> 5.13a: V1's deer, ibex, marmots and small birds
- `heron` Grey heron of Heron Marsh (src/play/herons.ts) -> 5.13a: the heron
- `eagle` Aqqanat, the golden eagle (src/play/skylife.ts Eagle; skyviews.ts buildEagle) -> 5.13a: the eagle's body and flight; 6.3 the guide
- `eyrie_eagle` The eagle on her eyrie with two chicks, still (src/world/props.ts:993) -> 5.13a: the eagle; 6.9 the crags she nests on
- `raider_horse` A raider's horse, under the men in red (src/play/actorviews.ts, mounts) -> 6.4b: the men in red ride the one horse
- `host_horse` A horse of the Host, under the ghost riders (src/play/actorviews.ts, mounts) -> 7.0: the Host on the one horse
- `rival_horse` A rival's horse in races and kokpar (src/play/ridingviews.ts) -> 5.1: each rider's horse in a coat of its own

### plant (15)

From by hand: src/world/flora.ts, grass.ts, placements.ts.

- `spruce` Schrenk spruce on the shady slopes (flora.ts:34 spruceGeo) -> 4.8a: the trees
- `far_spruce` Spruce for the far hills (flora.ts:401 farSpruceGeo) -> 4.8a: the trees
- `poplar` Poplar along the water (flora.ts:223 poplarGeo) -> 4.8a: the trees
- `far_poplar` Poplar for the far plains (flora.ts:424 farPoplarGeo) -> 4.8a: the trees
- `elm` The Wishing Elm, 16 m (flora.ts:349 elmGeo) -> 4.8a: the trees; 8.9b the elm's place
- `reeds` Reed beds in the shallows and Heron Marsh (flora.ts:245 reedGeo) -> 4.8a: flowers, reeds and bushes
- `grass` Short grass blades in three bands of detail (grass.ts) -> 2.10: grass in clumps that take the wind
- `tall_grass` Grass taller than a saddle, with seed heads (grass.ts:150) -> 2.10: grass in clumps that take the wind
- `buttercup` Wildflower: buttercup (grass.ts:154) -> 4.8a: flowers, reeds and bushes
- `cranesbill` Wildflower: cranesbill violet (grass.ts:155) -> 4.8a: flowers, reeds and bushes
- `edelweiss` Wildflower: edelweiss (grass.ts:156) -> 4.8a: flowers, reeds and bushes
- `poppy` Wildflower: poppy (grass.ts:157) -> 4.8a: flowers, reeds and bushes
- `forgetmenot` Wildflower: forget-me-not (grass.ts:158) -> 4.8a: flowers, reeds and bushes
- `far_flowers` Wildflower drifts on the far hills (terrain.ts:114) -> 4.8a: flowers, reeds and bushes
- `snow_lotus` Snow lotus, gathered round the Lake of the Sleeping Sky (placements.ts) -> 8.6: the snow lotus on the climb; 5.12a gathering

### prop (41)

From by hand: src/world/props.ts, barrow.ts, worldviews.ts, ridingviews.ts.

- `rocks` Boulders, crag blocks and talus (flora.ts:453 rockGeo) -> 4.8a: the rocks
- `ribbon_pole` The ribbon pole, heart of the aul (props.ts:497) -> 4.8a: the yurts and what stands round them
- `campfire` Camp fire: stone ring, logs, kazan on a tripod, seats (props.ts:519) -> 4.8a: the yurts and what stands round them
- `bounty_board` Roofed notice board with pinned hides (props.ts:551) -> 4.8a: what stands round the yurts; 5.7 the board's jobs
- `forge` The smith's awning, anvil, forge and rack of blades (props.ts:567) -> 4.8a: the yurts and what stands round them
- `corral` Corral fence ring with its gate (props.ts:612, fenceRing) -> 3.2: the corral's gate as a second gate
- `hitching_rail` Hitching rail and saddles by the corral gate (props.ts:623) -> 4.8a: the yurts and what stands round them
- `camp_clutter` Two-wheeled cart, drying line, churn, pails, wood pile (props.ts:636) -> 4.8a: the yurts and what stands round them
- `elder_standard` The elder's standard by his door (props.ts:488) -> 4.8a: the yurts and what stands round them
- `flag_lines` Flag lines strung through the camp (props.ts:397) -> 4.8a: the yurts and what stands round them
- `balbals` Balbal stone figures with cups (props.ts:450) -> 6.9: the Field of Kings
- `crossroads` Crossroads cairn and signpost (props.ts:892) -> 5.13: the crossroads
- `pass_shrine` Shrine of the Pass (props.ts:902) -> 8.9b: the shrine
- `nine_tails` Cairn of the Nine Tails (props.ts:914) -> 8.9b: the cairn
- `den` Den of the Grey Mother: tor, slab, bones, snag (props.ts:916) -> 8.9b: any other named place (the den)
- `eyrie` The eyrie on the Leopard Crags (props.ts:993) -> 6.9: the crags
- `eagle_rock` Eagle Rock, its prow and ribbon staff (props.ts:1046) -> 7.9: Eagle Rock
- `rim_cairn` The Rim of the Sky's cairn (props.ts:1094) -> 4.8: the Rim
- `ledge_cairn` Hunter's cairn on the goat track to Lotus Ledge (props.ts:1100) -> 8.6: the climb to the snow line
- `tengri_table` Tengri's Table: ring of stones, sky poles, ovoo, slab (props.ts:1104) -> 7.9: Tengri's Table
- `herd_rail` The horse-master's rail and saddle racks (props.ts:1170) -> 6.9: the high camp
- `eagle_perch` The eagle hunter's T perch and hide frame (props.ts:1219) -> 6.9: the Snow Lotus valley
- `elm_ribbons` Ribbons on stakes round the Wishing Elm (props.ts:1236) -> 8.9b: the elm
- `race_posts` A start gate at each race course (props.ts:1247) -> 5.5: three routes
- `kokpar_flags` Pennants round the kokpar field (props.ts:1268) -> 5.13: the kokpar field
- `mound_kerbs` Kerbs, ring and stele of the Golden Mound (props.ts:810) -> 8.9: the Golden Mound
- `mound_balbals` Balbal line up the Golden Mound's flank (props.ts:832) -> 8.9: the Golden Mound
- `lesser_mounds` Lesser mounds, a stele each (props.ts:842) -> 6.9: the Field of Kings; 6.5 shows one dug open
- `watcher_circle` Circle of the Watchers and its kerb (props.ts:855) -> 6.9: the circle; 6.1a its puzzle of shadows
- `barrow_jars` Antechamber: offering jars and the first balbals (barrow.ts:497) -> 8.9: the barrow room by room; 8.3 its play
- `barrow_shields` Hall of the Forty: shields and spears on the walls (barrow.ts:509) -> 8.9: the barrow room by room; 8.3 its play
- `barrow_bones` Ossuary: shelves of skulls, heaps of bones (barrow.ts:529) -> 8.9: the barrow room by room; 8.3 its play
- `barrow_span` The chasm's broken span, rubble and braziers (barrow.ts:315, 550) -> 8.9: the barrow room by room; 8.3 its play
- `barrow_vault` Guardian's vault: stone warriors, fire bowls (barrow.ts:573) -> 8.9: the barrow room by room; 8.3 its play
- `barrow_gold` Sleeper's chamber: gold heaps, bier, sun wheel (barrow.ts:602) -> 8.9: the barrow room by room; 8.3 its play
- `barrow_horse` A horse laid out with its tack on a bier (barrow.ts:462) -> 8.9: the barrow room by room; 8.3 its play
- `gold_door` The gold door that sinks into the floor (barrow.ts:667) -> 8.9: the barrow room by room; 8.3 its play
- `butts` The camp's archery butts (worldviews.ts; placements.ts) -> 4.5: five arrows in the butts
- `pickup_models` Lamb, ribbon, petroglyph stone, hoard, lotus, feather (worldviews.ts) -> 5.9: every find given its meaning
- `kokpar_goat` The kokpar goat carcass (ridingviews.ts) -> 5.6: the snatch and the carry
- `kazans` The kokpar goals, the kazans (ridingviews.ts) -> 5.6: the line to the goal

### building (9)

From by hand: src/world/props.ts, barrow.ts.

- `elder_yurt` The elder's yurt, blue and ochre (props.ts:482) -> 4.8a: the yurts; 5.8a they can be entered
- `healer_yurt` The healer's yurt, green and red (props.ts:484) -> 4.8a: the yurts; 5.8a they can be entered
- `camp_yurts` Five more yurts of the aul (props.ts:485) -> 4.8a: the yurts; 3.5 strikes and moves one
- `herd_yurt` The horse-master's yurt on the plateau (props.ts:1172) -> 6.9: the high camp round it; 6.4 its site
- `eagle_hut` The eagle hunter's hut of stone and sod (props.ts:1190) -> 6.9: the Snow Lotus valley
- `bridge` Künes Bridge, deck, rails, horse-tail posts (props.ts:676) -> 2.10: the corner's ground (camera D on the deck)
- `barrow_door` Door of the Barrow of the Forty and its walls (props.ts:778) -> 8.9: the barrow; 8.1 the fight at its door
- `road_gates` The four road gates (props.ts:1282) -> 8.9b: the four gates
- `barrow` The barrow's rooms, stairs and passages (barrow.ts:303) -> 8.9: the barrow room by room

### weather (4)

From src/play/skylife-types.ts, type WeatherKind.

- `clear` Weather: clear (skylife.ts Weather) -> 4.8a: the ordinary weathers
- `breeze` Weather: breeze (skylife.ts Weather) -> 4.8a: the ordinary weathers
- `rain` Weather: rain (skylife.ts Weather) -> 4.8a: the ordinary weathers
- `storm` Weather: storm (skylife.ts Weather) -> 7.9: the storm as a thing in the sky; 7.6 when it comes

### hour (4)

From src/game/contract.ts, type TimePhase.

- `dawn` Time of day: dawn (sky.ts palette keys) -> 4.8a: the sky; 2.10 the light
- `day` Time of day: day (sky.ts palette keys) -> 4.8a: the sky; 2.10 the light
- `dusk` Time of day: dusk (sky.ts palette keys) -> 4.8a: the sky; 2.10 the light
- `night` Time of day: night (sky.ts palette keys) -> 4.8a: night

### sky and water (13)

From by hand: src/world/sky.ts, water.ts, terrain.ts.

- `sky_dome` Sky dome and the time-of-day palette (sky.ts) -> 4.8a: the sky and its clouds
- `sun` The sun (sky.ts) -> 4.8a: the sky and its clouds
- `moon` The moon (sky.ts) -> 4.8a: the sky and its clouds
- `stars` Stars and the Milky Way (sky.ts) -> 4.8a: the sky and its clouds
- `clouds` Painted clouds (sky.ts) -> 4.8a: the sky and its clouds
- `cloud_shadow` Cloud shadows on the ground (gfx/globals.ts:95) -> 4.8a: cloud shadows crossing the valley
- `haze` Fog and distance haze (sky.ts fog keys) -> 2.10: the light
- `far_ranges` The far steppe and ranges beyond the zone (terrain.ts far field) -> 4.8a: the far steppe and the ranges, to twenty kilometres
- `river` The Künes river in its braids (water.ts, layout.ts RIVER) -> 2.10: the water
- `stream` The stream (water.ts, layout.ts STREAM) -> 5.13: the valley floor
- `lake` Lake of the Sleeping Sky (water.ts, layout.ts LAKE) -> 6.9: the lake
- `tarn` Mirror Tarn (water.ts, layout.ts TARN) -> 7.9: the tarn
- `waterfall` Veil of the Snow Maiden, the falling water (water.ts) -> 7.9: the fall

### effect (31)

From src/gfx/fx.ts methods and HitMaterial, and by hand.

- `fx_hit` Hit burst (one per kind of body, below) (fx.ts hit) -> 4.9a: the mark of a hit on each kind of body
- `fx_dust` Dust kicked up by feet and hooves (fx.ts dust) -> 4.9a: dust and turf from hooves
- `fx_cuttings` Grass cuttings thrown by a blade (fx.ts cuttings) -> 4.9a: a blade's path
- `fx_splash` Splash in water (fx.ts splash) -> 4.9a: spray at the ford
- `fx_shock` Shockwave ring on the ground (slams, landings) (fx.ts shock) -> 4.9a: what a blow looks like
- `fx_death` Burst when an enemy dies (fx.ts death) -> 4.9a: what a blow looks like
- `fx_wake` Streak behind an arrow or javelin in flight (fx.ts wake) -> 4.9a: an arrow in flight
- `fx_sparkle` Sparkle on loot and pickups (fx.ts sparkle) -> 5.11a: a drop lies in the world as the thing it is
- `fx_fountain` Fountain of light (level up, gold) (fx.ts fountain) -> stage 4: level-up light, first met in chapter 1
- `fx_erupt` Earth erupting (stones waking, the mound bursting) (fx.ts erupt) -> 6.9: the stones as they wake; 8.9 the mound
- `fx_arc` A blade's arc (fx.ts arc) -> 4.9a: a blade's path
- `fx_telegraphs` Ground warnings before a blow lands (fx.ts telegraphs) -> 4.9: windups that show above the grass
- `hit_flesh` Hit mark on flesh (fx.ts HitMaterial) -> 4.9a: the mark of a hit on each kind of body
- `hit_stone` Hit mark on stone (fx.ts HitMaterial) -> 4.9a: the mark of a hit on each kind of body
- `hit_bone` Hit mark on bone (fx.ts HitMaterial) -> 4.9a: the mark of a hit on each kind of body
- `hit_ghost` Hit mark on ghost (fx.ts HitMaterial) -> 4.9a: the mark of a hit on each kind of body
- `hit_armor` Hit mark on armor (fx.ts HitMaterial) -> 4.9a: the mark of a hit on each kind of body
- `hit_gold` Hit mark on gold (fx.ts HitMaterial) -> 4.9a: the mark of a hit on each kind of body
- `fire_smoke` Camp fires and the smoke that rises (props.ts FireSpot) -> 4.8a: what stands round the yurts
- `yurt_glow` Hearth and lantern light in the yurts after dark (props.ts:322) -> 4.8a: night
- `torches` Barrow torches and fire bowls, baked light (barrow.ts:219) -> 8.9: the torchlight
- `rider_lamp` The lamp that follows the rider underground (barrow.ts:103) -> 8.9: the torchlight
- `rain_fx` Rain falling (skyviews.ts RAIN) -> 4.8a: rain
- `lightning` Lightning bolts, warned before they strike (skyviews.ts) -> 7.9: the storm, its cloud, its rain and its lightning
- `storm_cell` The storm cell's dark cloud (skylife.ts Weather) -> 7.9: the storm, its cloud, its rain and its lightning
- `fall_mist` Spray and mist where the waterfall strikes its pool (worldviews.ts:336) -> 7.9: the fall
- `pickup_beam` A beam of light over each pickup (worldviews.ts BEAM) -> 5.9: every find given its meaning
- `race_gates` Race gates of light (ridingviews.ts) -> 5.5: the races
- `cloth_wind` Cloth, banners and ribbons moving in the wind (props.ts:152) -> 2.1f: one wind moves it
- `gold_glint` Gold catching the flames (barrow.ts:111) -> 8.9: the gold
- `bloom` Bloom on bright light (core/engine.ts) -> 2.10: the light

### weapon (25)

From src/game/data/items.ts, ITEMS (kind 'weapon').

- `sabre_iron` Iron Kylysh (sabre, level 1). Icon: sabre -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon
- `sabre_steppe` Steppe Kylysh (sabre, level 4). Icon: sabre -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon
- `sabre_damask` Damascened Sabre (sabre, level 7). Icon: sabre -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon
- `sabre_moon` Crescent of the Batyr (sabre, level 10). Icon: sabre -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon
- `sabre_barrow` Barrow-Blade (sabre, level 13). Icon: sabre -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon
- `sabre_dawn` Tan Shyrak, Blade of Dawn (sabre, level 15). Icon: sabre -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon
- `spear_boar` Boar Spear (spear, level 2). Icon: spear -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon
- `spear_courier` Courier's Naiza (spear, level 5). Icon: spear -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon
- `spear_red` Red-Tasseled Naiza (spear, level 8). Icon: spear -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon
- `spear_bek` Kara Bek's Pale Lance (spear, level 11). Icon: spear -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon
- `spear_forty` Lance of the Forty (spear, level 14). Icon: spear -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon
- `axe_wood` Woodcutter's Aybalta (axe, level 2). Icon: axe -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon
- `axe_bronze` Bronze Aybalta (axe, level 5). Icon: axe -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon
- `axe_sagaris` Saka Sagaris (axe, level 8). Icon: axe -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon
- `axe_watcher` Axe of the Watchers (axe, level 9). Icon: axe -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon
- `axe_kings` Axe of the Barrow Kings (axe, level 13). Icon: axe -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon
- `bow_recurve` Hunter's Recurve (bow, level 2). Icon: bow -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon
- `bow_sinew` Horn-and-Sinew Bow (bow, level 5). Icon: bow -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon
- `bow_birch` Birch-Bark Bow (bow, level 8). Icon: bow -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon
- `bow_eagle` Eagle-Feather Bow (bow, level 10). Icon: bow -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon
- `bow_forty` Bow of the Forty (bow, level 14). Icon: bow -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon
- `jav_reed` Reed Javelins (javelin, level 3). Icon: javelin -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon
- `jav_iron` Iron-Tipped Javelins (javelin, level 6). Icon: javelin -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon
- `jav_ash` Ash Sulitsa (javelin, level 9). Icon: javelin -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon
- `jav_thunder` Thunder-Tongue (javelin, level 12). Icon: javelin -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon

### worn (21)

From src/game/data/items.ts, ITEMS (kind 'armor').

- `coat_felt` Felt Shapan (coat, level 1). Icon: coat -> 5.11a: its body on the rider (A10); 4.7 its icon
- `coat_quilted` Quilted Shapan (coat, level 4). Icon: coat -> 5.11a: its body on the rider (A10); 4.7 its icon
- `coat_lamellar` Lamellar Coat (coat, level 7). Icon: coat -> 5.11a: its body on the rider (A10); 4.7 its icon
- `coat_akbars` Mantle of Ak Bars (coat, level 8). Icon: coat -> 5.11a: its body on the rider (A10); 4.7 its icon
- `coat_scale` Bronze Scale Coat (coat, level 12). Icon: coat -> 5.11a: its body on the rider (A10); 4.7 its icon
- `coat_golden` Coat of a Thousand Plaques (coat, level 15). Icon: coat -> 5.11a: its body on the rider (A10); 4.7 its icon
- `hat_kalpak` White Kalpak (hat, level 1). Icon: hat -> 5.11a: its body on the rider (A10); 4.7 its icon
- `hat_fox` Fox-Fur Tymak (hat, level 5). Icon: hat -> 5.11a: its body on the rider (A10); 4.7 its icon
- `hat_wolf` Grey Wolf Hood (hat, level 6). Icon: hat -> 5.11a: its body on the rider (A10); 4.7 its icon
- `hat_iron` Pointed Iron Helm (hat, level 10). Icon: hat -> 5.11a: its body on the rider (A10); 4.7 its icon
- `hat_golden` Diadem of the Golden Man (hat, level 15). Icon: hat -> 5.11a: its body on the rider (A10); 4.7 its icon
- `boots_felt` Felt-Lined Boots (boots, level 1). Icon: boots -> 5.11a: its body on the rider (A10); 4.7 its icon
- `boots_riding` Riding Boots (boots, level 5). Icon: boots -> 5.11a: its body on the rider (A10); 4.7 its icon
- `boots_ibex` Ibex-Hide Boots (boots, level 8). Icon: boots -> 5.11a: its body on the rider (A10); 4.7 its icon
- `boots_host` Boots of the Night Host (boots, level 11). Icon: boots -> 5.11a: its body on the rider (A10); 4.7 its icon
- `charm_tumar` Grandmother's Tumar (charm, level 1). Icon: charm -> 5.11a: its body on the rider (A10); 4.7 its icon
- `charm_fang` Grey Mother's Fang (charm, level 4). Icon: fang -> 5.11a: its body on the rider (A10); 4.7 its icon
- `charm_owl` Owl-Feather Tumar (charm, level 6). Icon: feather -> 5.11a: its body on the rider (A10); 4.7 its icon
- `charm_kamshy` Braided Kamshy (charm, level 3). Icon: charm -> 5.11a: its body on the rider (A10); 4.7 its icon
- `charm_storm` Stormglass Tumar (charm, level 12). Icon: stone -> 5.11a: its body on the rider (A10); 4.7 its icon
- `charm_sun` Sun Disc of the Saka (charm, level 13). Icon: gold -> 5.11a: its body on the rider (A10); 4.7 its icon

### tack (13)

From src/game/data/items.ts, ITEMS (kind 'tack').

- `saddle_plain` Herder's Saddle (saddle, level 1). Icon: saddle -> 5.11: it shows on the horse; 4.7 its icon
- `saddle_red` Red Lacquered Saddle (saddle, level 1). Icon: saddle -> 5.11: it shows on the horse; 4.7 its icon
- `saddle_silver` Silver-Bossed Saddle (saddle, level 1). Icon: saddle -> 5.11: it shows on the horse; 4.7 its icon
- `saddle_sky` Saddle of the Sky Circuit (saddle, level 1). Icon: saddle -> 5.11: it shows on the horse; 4.7 its icon
- `bridle_rope` Horsehair Bridle (bridle, level 1). Icon: bridle -> 5.11: it shows on the horse; 4.7 its icon
- `bridle_studded` Studded Bridle (bridle, level 1). Icon: bridle -> 5.11: it shows on the horse; 4.7 its icon
- `bridle_kokpar` Kokpar Rider's Bridle (bridle, level 1). Icon: bridle -> 5.11: it shows on the horse; 4.7 its icon
- `bridle_silver` Silver Bridle (bridle, level 1). Icon: bridle -> 5.11: it shows on the horse; 4.7 its icon
- `bridle_wind` Bridle of the Wind Horse (bridle, level 1). Icon: bridle -> 5.11: it shows on the horse; 4.7 its icon
- `blanket_felt` Felt Saddle Blanket (blanket, level 1). Icon: blanket -> 5.11: it shows on the horse; 4.7 its icon
- `blanket_red` Red Tekemet (blanket, level 1). Icon: blanket -> 5.11: it shows on the horse; 4.7 its icon
- `blanket_stitched` Embroidered Blanket (blanket, level 1). Icon: blanket -> 5.11: it shows on the horse; 4.7 its icon
- `blanket_snow` Snow Leopard Blanket (blanket, level 1). Icon: blanket -> 5.11: it shows on the horse; 4.7 its icon

### food and drink (8)

From src/game/data/items.ts, ITEMS (kind 'consumable').

- `kumis` Flask of Kumis. Icon: flask -> 5.12a: drunk from the flask, made by Apa Gulzhan; 4.7 its icon
- `kumis_old` Old Mare's Kumis. Icon: flask -> 5.12a: drunk from the flask, made by Apa Gulzhan; 4.7 its icon
- `draught` Healer's Draught. Icon: herb -> 5.12a: drunk from the flask, made by Apa Gulzhan; 4.7 its icon
- `baursak` Baursak. Icon: food -> 5.12a: V1's food stays; 4.7 its icon
- `kazy` Horse-Meat Kazy. Icon: food -> 5.12a: V1's food stays; 4.7 its icon
- `kurt` Salted Kurt. Icon: food -> 5.12a: V1's food stays; 4.7 its icon
- `honey` Wild Mountain Honey. Icon: food -> 5.12a: V1's food stays; 4.7 its icon
- `beshbarmak` Beshbarmak. Icon: food -> 5.12a: V1's food stays; 4.7 its icon

### material (17)

From src/game/data/items.ts, ITEMS (kind 'material').

- `wolf_pelt` Wolf Pelt. Icon: pelt -> 4.7: an icon of its own; 5.11a it lies as the thing it is
- `wolf_fang` Wolf Fang. Icon: fang -> 4.7: an icon of its own; 5.11a it lies as the thing it is
- `blue_mane` Blue-Grey Mane. Icon: pelt -> 4.7: an icon of its own; 5.11a it lies as the thing it is
- `boar_hide` Boar Hide. Icon: pelt -> 4.7: an icon of its own; 5.11a it lies as the thing it is
- `boar_tusk` Boar Tusk. Icon: fang -> 4.7: an icon of its own; 5.11a it lies as the thing it is
- `leopard_pelt` Leopard Pelt. Icon: pelt -> 4.7: an icon of its own; 5.11a it lies as the thing it is
- `leopard_claw` Leopard Claw. Icon: fang -> 4.7: an icon of its own; 5.11a it lies as the thing it is
- `stolen_silver` Stolen Silver. Icon: coin -> 4.7: an icon of its own; 5.11a it lies as the thing it is
- `arrowhead` Bronze Arrowhead. Icon: stone -> 4.7: an icon of its own; 5.11a it lies as the thing it is
- `stone_shard` Balbal Shard. Icon: stone -> 4.7: an icon of its own; 5.11a it lies as the thing it is
- `watcher_eye` Watcher's Eye-Stone. Icon: stone -> 4.7: an icon of its own; 5.11a it lies as the thing it is
- `pale_hair` Pale Horsehair. Icon: ribbon -> 4.7: an icon of its own; 5.11a it lies as the thing it is
- `grave_gold` Grave Gold. Icon: gold -> 4.7: an icon of its own; 5.11a it lies as the thing it is
- `bone_charm` Bone Toggle. Icon: relic -> 4.7: an icon of its own; 5.11a it lies as the thing it is
- `fulgurite` Fulgurite. Icon: stone -> 4.7: an icon of its own; 5.11a it lies as the thing it is
- `edelweiss` Edelweiss. Icon: herb -> 5.12a: picked from the saddle; 4.7 its icon
- `eagle_feather` Eagle Feather. Icon: feather -> 5.12a: picked from the saddle; 4.7 its icon

### quest item (4)

From src/game/data/items.ts, ITEMS (kind 'quest').

- `seal_watchers` Seal of the Watchers. Icon: relic -> 6.7: the Captain leaves the Seal; 4.7 its icon
- `horn_host` Horn of the Host. Icon: horn -> 7.2: the Horn; 4.7 its icon
- `storm_heart` Heart of the Storm. Icon: heart -> 7.7: the Heart; 4.7 its icon
- `golden_key` Golden Key. Icon: key -> 8.3: the Golden Key; 4.7 its icon

### trophy (14)

From src/game/data/items.ts, ITEMS (kind 'trophy').

- `trophy_grey_mother` Pelt of the Grey Mother. Icon: pelt -> 5.8a: on the wall of your yurt; 4.7 its icon
- `trophy_kokzhal` Kokzhal's Tail. Icon: pelt -> 5.8a: on the wall of your yurt; 4.7 its icon
- `trophy_ak_bars` Ak Bars' Skull. Icon: relic -> 5.8a: on the wall of your yurt; 4.7 its icon
- `trophy_captain` Captain's Stone Face. Icon: stone -> 5.8a: on the wall of your yurt; 4.7 its icon
- `trophy_bek` Kara Bek's Standard. Icon: ribbon -> 5.8a: on the wall of your yurt; 4.7 its icon
- `trophy_storm` Eye of the Storm Walker. Icon: stone -> 5.8a: on the wall of your yurt; 4.7 its icon
- `trophy_guardian` Guardian's Gilded Mask. Icon: gold -> 5.8a: on the wall of your yurt; 4.7 its icon
- `trophy_khan` Torque of Altyn Khan. Icon: gold -> 5.8a: on the wall of your yurt; 4.7 its icon
- `trophy_raider_bek` Karabas' Brand. Icon: relic -> 8.1: Karabas hands his brand over at the parley; 4.7 its icon
- `trophy_boar` Kaban-Ata's Tusks. Icon: fang -> 5.8a: on the wall of your yurt; 4.7 its icon
- `trophy_smoke` Smoke Leopard's Pelt. Icon: pelt -> 5.8a: on the wall of your yurt; 4.7 its icon
- `trophy_moss` Moss-Beard's Cup. Icon: relic -> 5.8a: on the wall of your yurt; 4.7 its icon
- `trophy_faceless` Faceless Rider's Bridle. Icon: bridle -> 5.8a: on the wall of your yurt; 4.7 its icon
- `trophy_forty` Name-Plaque of the Forty. Icon: gold -> 5.8a: on the wall of your yurt; 4.7 its icon

### icon (64)

From src/ui/icons.ts, ICONS.

- `sabre` Icon "sabre" (icons.ts) -> 4.7: the stance badge and the weapon wheel
- `spear` Icon "spear" (icons.ts) -> 4.7: the stance badge and the weapon wheel
- `axe` Icon "axe" (icons.ts) -> 4.7: the stance badge and the weapon wheel
- `bow` Icon "bow" (icons.ts) -> 4.7: the stance badge and the weapon wheel
- `javelin` Icon "javelin" (icons.ts) -> 4.7: the stance badge and the weapon wheel
- `shield` Icon "shield" (icons.ts) -> 2.11a: the hands, their badge and prompt
- `dodge` Icon "dodge" (icons.ts) -> 2.11a: the hands, their badge and prompt
- `jump` Icon "jump" (icons.ts) -> 2.11a: the hands, their badge and prompt
- `sprint` Icon "sprint" (icons.ts) -> 2.11a: the hands, their badge and prompt
- `crouch` Icon "crouch" (icons.ts) -> 2.11a: the hands, their badge and prompt
- `swap` Icon "swap" (icons.ts) -> 2.11a: the hands, their badge and prompt
- `aim` Icon "aim" (icons.ts) -> 2.11a: the hands, their badge and prompt
- `interact` Icon "interact" (icons.ts) -> 2.11a: the hands, their badge and prompt
- `talk` Icon "talk" (icons.ts) -> 2.11a: the hands, their badge and prompt
- `horse` Icon "horse" (icons.ts) -> 2.11a: the hands, their badge and prompt
- `whistle` Icon "whistle" (icons.ts) -> 2.11a: the hands, their badge and prompt
- `eagle` Icon "eagle" (icons.ts) -> 2.11a: the hands, their badge and prompt
- `flask` Icon "flask" (icons.ts) -> 2.11a: the hands, their badge and prompt
- `fire` Icon "fire" (icons.ts) -> 2.11a: the hands, their badge and prompt
- `door` Icon "door" (icons.ts) -> 2.11a: the hands, their badge and prompt
- `bag` Icon "bag" (icons.ts) -> 4.7: the screens
- `scroll` Icon "scroll" (icons.ts) -> 4.7: the screens
- `map` Icon "map" (icons.ts) -> 4.7: the screens
- `gear` Icon "gear" (icons.ts) -> 4.7: the screens
- `pause` Icon "pause" (icons.ts) -> 4.7: the screens
- `close` Icon "close" (icons.ts) -> 4.7: the screens
- `check` Icon "check" (icons.ts) -> 4.7: the screens
- `lock` Icon "lock" (icons.ts) -> 4.7: the screens
- `arrow` Icon "arrow" (icons.ts) -> 4.7: the screens
- `coin` Icon "coin" (icons.ts) -> 4.7: an icon of its own for every item
- `gold` Icon "gold" (icons.ts) -> 4.7: an icon of its own for every item
- `heart` Icon "heart" (icons.ts) -> 4.7: an icon of its own for every item
- `star` Icon "star" (icons.ts) -> 4.7: an icon of its own for every item
- `skull` Icon "skull" (icons.ts) -> 4.7: an icon of its own for every item
- `stone` Icon "stone" (icons.ts) -> 4.7: an icon of its own for every item
- `pelt` Icon "pelt" (icons.ts) -> 4.7: an icon of its own for every item
- `fang` Icon "fang" (icons.ts) -> 4.7: an icon of its own for every item
- `coat` Icon "coat" (icons.ts) -> 4.7: an icon of its own for every item
- `hat` Icon "hat" (icons.ts) -> 4.7: an icon of its own for every item
- `boots` Icon "boots" (icons.ts) -> 4.7: an icon of its own for every item
- `charm` Icon "charm" (icons.ts) -> 4.7: an icon of its own for every item
- `saddle` Icon "saddle" (icons.ts) -> 4.7: an icon of its own for every item
- `bridle` Icon "bridle" (icons.ts) -> 4.7: an icon of its own for every item
- `blanket` Icon "blanket" (icons.ts) -> 4.7: an icon of its own for every item
- `ribbon` Icon "ribbon" (icons.ts) -> 4.7: an icon of its own for every item
- `horn` Icon "horn" (icons.ts) -> 4.7: an icon of its own for every item
- `herb` Icon "herb" (icons.ts) -> 4.7: an icon of its own for every item
- `food` Icon "food" (icons.ts) -> 4.7: an icon of its own for every item
- `feather` Icon "feather" (icons.ts) -> 4.7: an icon of its own for every item
- `relic` Icon "relic" (icons.ts) -> 4.7: an icon of its own for every item
- `key` Icon "key" (icons.ts) -> 4.7: an icon of its own for every item
- `quest` Icon "quest" (icons.ts) -> 4.7: the map and minimap
- `dot` Icon "dot" (icons.ts) -> 4.7: the map and minimap
- `camp` Icon "camp" (icons.ts) -> 4.7: the map and minimap
- `eye` Icon "eye" (icons.ts) -> 4.7: the map and minimap
- `sk_whirl` Icon "sk_whirl" (icons.ts) -> 4.7: the stance badge
- `sk_dash` Icon "sk_dash" (icons.ts) -> 4.7: the stance badge
- `sk_impale` Icon "sk_impale" (icons.ts) -> 4.7: the stance badge
- `sk_sweep` Icon "sk_sweep" (icons.ts) -> 4.7: the stance badge
- `sk_slam` Icon "sk_slam" (icons.ts) -> 4.7: the stance badge
- `sk_fan` Icon "sk_fan" (icons.ts) -> 4.7: the stance badge
- `sk_pierce` Icon "sk_pierce" (icons.ts) -> 4.7: the stance badge
- `sk_darts` Icon "sk_darts" (icons.ts) -> 4.7: the stance badge
- `sk_thunder` Icon "sk_thunder" (icons.ts) -> 4.7: the stance badge

### skill (10)

From src/game/data/skills.ts, SKILLS.

- `sk_whirlwind` Steppe Whirlwind (sabre, from level 2) -> 3.4: Whirlwind's own move
- `sk_riposte` Falcon's Riposte (sabre, from level 6) -> 3.4: Falcon's own move
- `sk_impale` Impale (spear, from level 5) -> 3.4: Impaler's own move
- `sk_sweep` Herder's Sweep (spear, from level 8) -> 3.4: Herder's own move
- `sk_cleave` Mound-Breaker (axe, from level 4) -> 6.8: Breaker's and Uran, if the four carry over
- `sk_warcry` Uran (axe, from level 9) -> 6.8: Breaker's and Uran, if the four carry over
- `sk_volley` Parthian Fan (bow, from level 3) -> 7.8: the bow's and the javelin's stances, if the four carry over
- `sk_piercing` Eagle's Eye (bow, from level 7) -> 7.8: the bow's and the javelin's stances, if the four carry over
- `sk_barrage` Hail of Darts (javelin, from level 6) -> 7.8: the bow's and the javelin's stances, if the four carry over
- `sk_thunder` Tengri's Spear (javelin, from level 10) -> 7.8: the bow's and the javelin's stances, if the four carry over

### chapter (11)

From src/game/data/quests-main.ts, MAIN_QUESTS.

- `mq_arrival` 1. The Summer Road (level 1) -> 4.2: chapter 1
- `mq_wolves` 2. Grass Taller Than a Saddle (level 1) -> 4.3: chapter 2
- `mq_bow` 3. The Still Moment (level 2) -> 4.5: chapter 4
- `mq_horse` 4. A Horse Is the Wind (level 3) -> 4.4: chapter 3
- `mq_courier` 5. The Lotus Ride (level 4) -> 6.2: chapter 5
- `mq_eagle` 6. Wings Over the Field (level 6) -> 6.3: chapter 6
- `mq_stones` 7. When the Stones Wake (level 7) -> 6.7: chapter 8
- `mq_riders` 8. The Host on the Ridge (level 9) -> 7.2: chapter 10
- `mq_storm` 9. Tengri's Table (level 11) -> 7.7: chapter 12
- `mq_barrow` 10. The Barrow of the Forty (level 13) -> 8.3: chapter 15
- `mq_khan` 11. The Sleeper in Gold (level 15) -> 8.4: chapter 16

### side quest (13)

From src/game/data/quests-side.ts (kind 'side').

- `sq_lambs` Five Lost Lambs (level 2) -> 5.4a: kept; the snatch picks the lamb up (5.6)
- `sq_pelts` Pelts for Winter (level 2) -> 5.4a: folded into the board's pool of jobs, 5.7
- `sq_ribbons` Ribbons on the Wind (level 3) -> 5.4a: its finds stay, given a meaning in 5.9
- `sq_tusks` Tusks for the Smith (level 4) -> 5.4a: folded into the board's pool of jobs, 5.7
- `sq_grey_mother` The Grey Mother (level 4) -> 5.4a: kept with its story; the Grey Mother is a rare that stays (P6)
- `sq_race` First Baiga (level 4) -> 5.4a: folded into the races of 5.5, rivals and ghost
- `sq_kokpar` Kokpar Debut (level 5) -> 5.4a: folded into kokpar's two matches, 5.6
- `sq_petroglyphs` What the Rocks Remember (level 5) -> 5.4a: its finds stay, given a meaning in 5.9
- `sq_caches` The Raiders' Hoards (level 5) -> 8.5: The Forty, each hoard put back in its mound
- `sq_lotus` Flower of the Snow (level 6) -> 8.6: one climb to the snow line, with its twin
- `sq_vistas` Where Tengri Looks Down (level 6) -> 5.4a: its finds stay, given a meaning in 5.9
- `sq_feathers` Feathers for the Fletcher (level 7) -> 5.4a: folded into gathering; 5.12a picks feathers from the saddle
- `sq_ak_bars` The White Leopard (level 8) -> 8.6: one climb to the snow line, with its twin

### happening (5)

From src/game/data/quests-side.ts (kind 'happening').

- `hap_wolf_raid` Wolves at the Flock (level 2) -> 5.4: the call Wolves at the Flock
- `hap_stampede` Stampede! (level 5) -> 5.4: the call Stampede; 7.4 the run in it
- `hap_caravan` Ambush on the Kings Road (level 6) -> 5.4: the call Ambush on the Kings Road
- `hap_storm_front` Storm Front (level 8) -> 5.4: the call Storm Front
- `hap_ghost_procession` The Procession of the Dead (level 10) -> 5.4: the call Procession of the Dead

### bounty (13)

From src/game/data/quests-side.ts (kind 'bounty').

- `b_cull_wolves` Thin the Packs (level 2) -> 5.7: the board, three jobs a day from a pool
- `b_kokzhal` Kokzhal the Blue-Maned (level 4) -> 5.7: the board, three jobs a day from a pool
- `b_kaban` Kaban-Ata (level 5) -> 5.7: the board, three jobs a day from a pool
- `b_cull_raiders` Horse Thieves on the Roads (level 5) -> 5.7: the board, three jobs a day from a pool
- `b_shora` Shora the Scarred (level 7) -> 5.7: Shora stays a bounty
- `b_karabas` Karabas, Bek of the Stolen Herds (level 7) -> retired: in 6.5 Karabas lives and his bounty leaves the board, with his camp and guards at the Wolf Road gate; chapters 7 and 13 take its place
- `b_smoke` Smoke-on-the-Rocks (level 8) -> 5.7: the board, three jobs a day from a pool
- `b_cull_stones` Stones That Walk (level 8) -> 5.7: the board, three jobs a day from a pool
- `b_mossbeard` Moss-Beard (level 9) -> 5.7: the board, three jobs a day from a pool
- `b_faceless` The Rider Without a Face (level 11) -> 5.7: the board, three jobs a day from a pool
- `b_kara_bek` The Standard Returns (level 11) -> 5.7: the board, three jobs a day from a pool
- `b_tolagai` Tolagai of the Forty (level 14) -> 5.7: the board, three jobs a day from a pool
- `b_zhebe` Zhebe, Archer of the Forty (level 14) -> 5.7: the board, three jobs a day from a pool

### race and match (5)

From src/game/data/activities.ts, ACTIVITIES.

- `race_valley` Valley Sprint (race) -> 5.5: three routes, named rivals, your ghost
- `race_dragon` Coiling Dragon Run (race) -> 5.5: three routes, named rivals, your ghost
- `race_sky` Sky Circuit (race) -> 5.5: three routes, named rivals, your ghost
- `kokpar` Kokpar (kokpar) -> 5.6: kokpar, deepened
- `courier_lotus` The Lotus Ride (courier) -> 6.2: chapter 5, the Lotus Ride

### medal (12)

From src/game/data/activities.ts, race and courier medals.

- `race_valley_bronze` Valley Sprint, bronze: 70 s; wins Horsehair Bridle -> 5.5: V1's medals stay, and win tack
- `race_valley_silver` Valley Sprint, silver: 55 s; wins Felt Saddle Blanket -> 5.5: V1's medals stay, and win tack
- `race_valley_gold` Valley Sprint, gold: 45 s; wins Red Lacquered Saddle -> 5.5: V1's medals stay, and win tack
- `race_dragon_bronze` Coiling Dragon Run, bronze: 90 s; wins Studded Bridle -> 5.5: V1's medals stay, and win tack
- `race_dragon_silver` Coiling Dragon Run, silver: 72 s; wins Red Tekemet -> 5.5: V1's medals stay, and win tack
- `race_dragon_gold` Coiling Dragon Run, gold: 60 s; wins Silver Bridle -> 5.5: V1's medals stay, and win tack
- `race_sky_bronze` Sky Circuit, bronze: 105 s; wins Embroidered Blanket -> 5.5: V1's medals stay, and win tack
- `race_sky_silver` Sky Circuit, silver: 85 s; wins Silver-Bossed Saddle -> 5.5: V1's medals stay, and win tack
- `race_sky_gold` Sky Circuit, gold: 70 s; wins Saddle of the Sky Circuit -> 5.5: V1's medals stay, and win tack
- `courier_lotus_bronze` The Lotus Ride, bronze: 60 s; wins Flask of Kumis -> 6.2: the courier ride's medals
- `courier_lotus_silver` The Lotus Ride, silver: 44 s; wins Riding Boots -> 6.2: the courier ride's medals
- `courier_lotus_gold` The Lotus Ride, gold: 34 s; wins Bridle of the Wind Horse -> 6.2: the courier ride's medals

### rank (3)

From src/game/data/activities.ts, KOKPAR_RANKS.

- `jigit` Jigit (kokpar bronze, 2 goals); wins Braided Kamshy -> 5.6: V1's ranks stay, and win tack
- `batyr` Batyr (kokpar silver, 4 goals); wins Kokpar Rider's Bridle -> 5.6: V1's ranks stay, and win tack
- `champion_of_the_aul` Champion of the Aul (kokpar gold, 6 goals); wins Snow Leopard Blanket -> 5.6: V1's ranks stay, and win tack

### find (8)

From src/play/placements.ts, PICKUPS, MARKS and VISTAS.

- `lamb` Pick up the lost lamb: 6 placed -> 5.9: given a meaning and two ways to be found
- `ribbon` Take the wish-ribbon: 10 placed -> 5.9: given a meaning and two ways to be found
- `petroglyph` Copy the petroglyph: 8 placed -> 5.9: given a meaning and two ways to be found
- `cache` Search the raider hoard: 15 placed -> 8.5: hoards put back in their mounds; 5.9 its finding
- `snow_lotus` Gather snow lotus: 8 placed -> 8.6: on the climb to the snow line
- `feather` Take the eagle feather: 6 placed -> 5.12a: picked from the saddle; 5.9 its finding
- `eagle_mark` Balbals that turned to the Golden Mound, marked by the eagle: 5 -> 6.3: she stoops on what is marked
- `vista` Vistas, the high places of sq_vistas: 5 -> 5.9: the five vistas stay

### place (48)

From src/world/layout.ts, POIS.

- `gate_south` South Road (entrance, at 0, 244) -> 8.9b: the four gates, with a rider who turns you back
- `gate_north` Pass of Winds (entrance, at 0, -244) -> 8.9b: the four gates, with a rider who turns you back
- `gate_east` Kings Road (entrance, at 244, 0) -> 8.9b: the four gates, with a rider who turns you back
- `gate_west` Wolf Road (entrance, at -244, 0) -> 8.9b: the four gates, with a rider who turns you back
- `start` The Ford (landmark, at 1.5, 226) -> 2.2: the corner's ground; 2.10 its look
- `bridge` Künes Bridge (landmark, at 0, 176) -> 2.10: the corner (camera D on the deck)
- `camp` Aq Bulaq Camp (camp, at 36, 96) -> 4.8: the camp
- `ribbon_pole` Ribbon Pole (landmark, at 34, 92) -> 4.8: the camp
- `elder_yurt` Elder's Yurt (npc, at 46, 80) -> 4.8: the camp
- `corral` Corral (landmark, at 70, 108) -> 4.8: the camp; 3.2 its gate
- `bounty_board` Bounty Board (activity, at 20, 90) -> 4.8: the camp
- `smith` Tack & Blades (npc, at 26, 112) -> 4.8: the camp; 5.8a inside
- `healer_yurt` Healer's Yurt (npc, at 54, 112) -> 4.8: the camp
- `campfire` Camp Fire (activity, at 38, 100) -> 4.8: the camp
- `kokpar_field` Kokpar Field (activity, at -74, 108) -> 5.13: the kokpar field
- `race_valley` Valley Sprint (activity, at -9, 62) -> 5.13: the valley floor; 5.5 its route
- `race_dragon` Coiling Dragon Run (activity, at 26, -136) -> 4.8: the Coiling Dragon road; 5.5 its route
- `race_sky` Sky Circuit (activity, at 146, -124) -> 5.13: the Sky Meadow; 5.5 its route
- `crossroads` Crossroads Cairn (landmark, at 0, 0) -> 5.13: the crossroads
- `wolf_meadows` Wolf Meadows (landmark, at -120, 70) -> 4.8: the Wolf Meadows
- `wolf_den` Den of the Grey Mother (den, at -200, 104) -> 8.9b: any other named place
- `lone_tree` The Wishing Elm (landmark, at -128, 44) -> 8.9b: the elm
- `poplar_grove` Poplar Shallows (landmark, at -150, 204) -> 5.13: the shallows
- `reed_marsh` Heron Marsh (landmark, at 150, 208) -> 5.13: the marsh
- `kurgan_field` Field of Kings (landmark, at 150, 70) -> 6.9: the Field of Kings
- `stone_ring` Circle of the Watchers (arena, at 190, 138) -> 6.9: the circle
- `barrow_door` Barrow of the Forty (dungeon, at 112, 64) -> 8.9: the barrow; 8.1 the fight at its door
- `great_mound` The Golden Mound (landmark, at 168, 88) -> 8.9: the Golden Mound
- `mound_crown` Crown of the Mound (vista, at 168, 88) -> 8.9: the Golden Mound
- `panlong` Panlong Valley (landmark, at -4, -100) -> 8.9b: the Panlong road and its pass
- `dragon_climb` Coiling Dragon Climb (landmark, at 84, -110) -> 4.8: the Coiling Dragon road
- `sky_rim` Rim of the Sky (vista, at 112, -84) -> 4.8: the Rim
- `sky_grasslands` Sky Grasslands (landmark, at 172, -150) -> 5.13: the Sky Meadow
- `herd_yurt` Horse-Master's Yurt (npc, at 150, -150) -> 6.9: the high camp; 6.4 its site
- `herd_range` The Running Ground (arena, at 186, -128) -> 4.8: the Running Ground
- `storm_ground` Tengri's Table (arena, at 190, -184) -> 7.9: Tengri's Table
- `eagle_rock` Eagle Rock (vista, at 230, -78) -> 7.9: Eagle Rock
- `tarn` Mirror Tarn (landmark, at 118, -196) -> 7.9: the tarn
- `lotus_mouth` Snow Lotus Valley (landmark, at -62, -54) -> 6.9: the Snow Lotus valley
- `eagle_hut` Eagle Hunter's Hut (npc, at -84, -108) -> 6.9: the Snow Lotus valley
- `waterfall` Veil of the Snow Maiden (landmark, at -138, -150) -> 7.9: the fall
- `veil_cave` Behind the Veil (secret, at -139.9, -151.9) -> 7.9: the cave behind the fall; 6.1a its puzzle
- `glacier_lake` Lake of the Sleeping Sky (vista, at -152, -176) -> 6.9: the lake
- `leopard_crags` Leopard Crags (den, at -104, -196) -> 6.9: the crags
- `lotus_ledge` Lotus Ledge (secret, at -212, -150) -> 8.6: the climb to the snow line; 8.9b its board
- `riders_ridge` Ridge of Riders (landmark, at -150, -62) -> 7.9: the ridge
- `ridge_cairn` Cairn of the Nine Tails (vista, at -186, -78) -> 8.9b: the cairn
- `pass_shrine` Shrine of the Pass (landmark, at 6, -172) -> 8.9b: the shrine

### road (11)

From src/world/layout.ts, ROADS.

- `south` River Road (road) -> 4.8a: the four roads
- `north` Panlong Road (road) -> 8.9b: the Panlong road; 4.8a the four roads
- `east` Kings Road (road) -> 4.8a: the four roads
- `west` Wolf Road (road) -> 4.8a: the four roads
- `sky` Coiling Dragon Climb (road) -> 4.8: the Coiling Dragon road
- `lotus` Snow Lotus Trail (trail) -> 6.9: the Snow Lotus valley
- `camp` Camp Path (trail) -> 4.8: the camp
- `kurgan` Mound Path (trail) -> 6.9: the Field of Kings
- `ridge` Shepherds Ramp (trail) -> 8.2: the drive on the Shepherds Ramp; 8.9b its board
- `plateau` Herd Track (trail) -> 4.8: the Running Ground
- `meadow` Hunters Trail (trail) -> 4.8: the Wolf Meadows

### barrow room (6)

From src/play/dungeon-plan.ts, ROOMS.

- `antechamber` Antechamber of the Forty (antechamber) -> 8.9: the barrow room by room; 8.3 each room asks something
- `hall_forty` Hall of the Forty (hall) -> 8.9: the barrow room by room; 8.3 each room asks something
- `ossuary` The Ossuary (ossuary) -> 8.9: the barrow room by room; 8.3 each room asks something
- `chasm` The Chasm (chasm) -> 8.9: the barrow room by room; 8.3 each room asks something
- `guardian_vault` Vault of the Guardian (vault) -> 8.9: the barrow room by room; 8.3 each room asks something
- `gold_chamber` Chamber of the Sleeper (gold) -> 8.9: the barrow room by room; 8.3 each room asks something

### screen (52)

From menus.ts Panel, front.ts cards, hud.ts and ridingviews.ts data-k, floaters.ts.

- `talk` Conversation: who speaks, the line typed out, choices (menus.ts .tk) -> 4.7: the talk screen; 4.1a stages every talk
- `panel_bag` Saddlebags: gear slots, stats, the bag grid -> 4.7: the bag and the sheet for rider and horse
- `panel_quests` Journal: the active quests -> 5.10: the journal as Saule's song; 4.7 its screen
- `panel_map` Map of the Nalati Grasslands, with progress and legend -> 4.7: the map, with pins that show in the world
- `panel_pause` Rest a Moment: settings, save, unstuck, new journey, keys -> 4.7: a pause screen; 4.7a its settings
- `panel_shop` Trade: buy and sell -> 4.7: the shop
- `panel_board` Bounty Board -> 4.7: the board; 5.7 its jobs
- `panel_name` Naming the horse -> 4.4: name him
- `card_title` Title card over a live view of the camp -> 2.12: the title; 4.6b choosing the rider
- `card_dead` The card when the rider falls -> 4.7: the screen after a fall; 5.12 you wake at a fire
- `card_end` The last card when the main story is told -> 8.4a: the last card, then the credits
- `card_black` A fade to black between scenes -> kept: a plain cut to black between scenes; no order asks for more
- `hud_hurt` Hurt vignette -> 2.12: the quiet HUD
- `hud_dir` Direction a hurt came from -> 2.12: the quiet HUD; 4.9 a blow from behind is heard first
- `hud_lvl` Level badge -> 2.12: the quiet HUD
- `hud_who` Rider name plate -> 2.12: the quiet HUD
- `hud_whosub` Horse name under it -> 2.12: the quiet HUD
- `hud_hp` Health bar -> 2.12: the quiet HUD
- `hud_st` Stamina bar -> 2.12: the quiet HUD
- `hud_sd` Horse's wind bar -> 2.12: the quiet HUD
- `hud_buffs` Food and drink buffs -> 2.12: the quiet HUD
- `hud_zone` Name of the place you are in -> 2.12: the quiet HUD
- `hud_map` Minimap -> 4.7: the map and minimap
- `hud_clock` Clock of the day -> 2.12: the quiet HUD
- `hud_quest` Quest tracker -> 4.7: the desktop's tracker; 6.3 the arrow leaves once she is yours
- `hud_menu` Menu buttons (journal, bag, map, pause) -> 2.12: the quiet HUD
- `hud_boss` Boss bar with name, title and phase pips -> 2.12: the quiet HUD
- `hud_cross` Crosshair with the draw ring -> 4.5: an aim a thumb can hold
- `hud_mark` Hit marker -> 4.7: the numbers a blow raises
- `hud_prompt` Interaction prompt -> 2.11a: the prompt
- `hud_feed` Feed of gains and messages -> 5.2: the chat, one fading line on a phone
- `hud_banner` Banner for quests, places and levels -> 2.12: the quiet HUD
- `hud_stick` Touch stick -> 2.11a: the hands on a phone; 2.12 five things under the right thumb
- `hud_padl` Left-thumb buttons -> 2.11a: the hands on a phone; 2.12 five things under the right thumb
- `hud_pad` Right-thumb buttons -> 2.11a: the hands on a phone; 2.12 five things under the right thumb
- `hud_bar` Desktop action bar -> 4.7: the desktop's bar with its keys
- `hud_sd2` Desktop horse's wind bar -> 4.7: the desktop's bar with its keys
- `hud_hp2` Desktop health bar -> 4.7: the desktop's bar with its keys
- `hud_st2` Desktop stamina bar -> 4.7: the desktop's bar with its keys
- `hud_slots` Desktop skill and item slots -> 4.7: the desktop's bar with its keys
- `hud_xp` Experience bar -> 2.12: the quiet HUD
- `floater_numbers` Damage numbers (floaters.ts fl-num) -> 4.7: the numbers a blow raises
- `floater_plates` Name plates over enemies, by tier (floaters.ts fl-plate) -> 4.7: names over heads; 5.12 coloured by level
- `floater_tags` Name tags over people with quest marks (floaters.ts fl-tag) -> 4.7: names over heads
- `ride_top` Race and kokpar header: clock, place, score (ridingviews.ts rd-top) -> 4.7: the race screen; 5.5 the races
- `ride_warn` Race warning: off course, missed gate (ridingviews.ts rd-warn) -> 4.7: the race screen; 5.5 the races
- `ride_count` Race countdown (ridingviews.ts rd-count) -> 4.7: the race screen; 5.5 the races
- `ride_bal` Breaking the stallion: balance and trust (ridingviews.ts rd-bal) -> 4.4: choose one, swing up, stay on
- `ride_tug` Kokpar tug of war (ridingviews.ts rd-tug) -> 4.7: the kokpar screen; 5.6 kokpar
- `ride_card` Offer card to start a race or match (ridingviews.ts rd-card) -> 4.7: a job offered and handed in
- `touch_guide` The thumbs' guide on a phone (menus.ts TOUCH_GUIDE) -> 4.7: a journal page listing each verb once learned
- `key_list` The key list on a desktop (menus.ts pause panel) -> 4.7a: keys that can be changed; 4.7 the verb page

### setting (12)

From menus.ts pause panel, input.ts InputSettings, engine.ts QUALITIES.

- `look_speed` Look speed, one slider for touch and mouse (menus.ts data-s="look") -> 4.7a: look speed for touch and for the mouse
- `sound_volume` Sound, one volume (menus.ts data-s="vol") -> 4.7a: four volumes
- `invert_look` Invert look up and down (menus.ts data-a="inv") -> 4.7a: invert
- `graphics` Graphics: Auto, Smooth, Balanced, Rich (menus.ts data-a="gfx") -> 4.7a: the four graphics levels
- `save_now` Save now (menus.ts data-a="save") -> 4.7a: the save
- `unstuck` Unstuck (menus.ts data-a="unstuck") -> 4.7: the pause screen
- `new_journey` Start a new journey (menus.ts data-a="wipe") -> 4.7: the pause screen
- `autosave` The save, one copy under nalati. keys (src/game/saves.ts) -> 4.7a: a second copy, written to a file and read back
- `quality_low` Quality tier low (engine.ts QUALITIES, ?q=) -> 2.1g: the phone tier; 4.7a the four graphics levels
- `quality_medium` Quality tier medium (engine.ts QUALITIES, ?q=) -> 2.1g: the phone tier; 4.7a the four graphics levels
- `quality_high` Quality tier high (engine.ts QUALITIES, ?q=) -> 2.1g: the phone tier; 4.7a the four graphics levels
- `quality_ultra` Quality tier ultra (engine.ts QUALITIES, ?q=) -> 2.1g: the phone tier; 4.7a the four graphics levels

### sound effect (113)

From src/audio/synth/sfx.ts, SFX.

- `step_grass` Sound: step_grass -> 4.9b: steps on each ground
- `step_dirt` Sound: step_dirt -> 4.9b: steps on each ground
- `step_stone` Sound: step_stone -> 4.9b: steps on each ground
- `step_water` Sound: step_water -> 4.9b: steps on each ground
- `step_snow` Sound: step_snow -> 4.9b: steps on each ground
- `step_wood` Sound: step_wood -> 4.9b: steps on each ground
- `hoof_grass` Sound: hoof_grass -> 2.11: each gait on each ground the corner has
- `hoof_dirt` Sound: hoof_dirt -> 2.11: each gait on each ground the corner has
- `hoof_stone` Sound: hoof_stone -> 2.11: each gait on each ground the corner has
- `hoof_water` Sound: hoof_water -> 2.11: each gait on each ground the corner has
- `hoof_wood` Sound: hoof_wood -> 2.11: each gait on each ground the corner has
- `jump` Sound: jump -> 4.9b: no event of the opening without a sound
- `land` Sound: land -> 4.9b: no event of the opening without a sound
- `land_heavy` Sound: land_heavy -> 4.9b: no event of the opening without a sound
- `dodge` Sound: dodge -> 4.9b: no event of the opening without a sound
- `cloth` Sound: cloth -> 4.9b: no event of the opening without a sound
- `neigh` Sound: neigh -> 2.11: the horse at the corner
- `snort` Sound: snort -> 2.11: the horse at the corner
- `whinny_far` Sound: whinny_far -> 2.11: the horse at the corner
- `horse_rear` Sound: horse_rear -> 2.11: the horse at the corner
- `horse_gallop_breath` Sound: horse_gallop_breath -> 2.11: the horse at the corner
- `tack_jingle` Sound: tack_jingle -> 2.11: the horse at the corner
- `whistle` Sound: whistle -> 4.9b: the whistle, first in chapter 3
- `swing_light` Sound: swing_light -> 4.9b: each strike of the sabre
- `swing_heavy` Sound: swing_heavy -> 4.9b: each strike of the sabre
- `swing_spear` Sound: swing_spear -> 6.9a: the lance
- `swing_axe` Sound: swing_axe -> 6.9a: the axe
- `hit_flesh` Sound: hit_flesh -> 4.9b: each strike, guard and hit
- `hit_flesh_heavy` Sound: hit_flesh_heavy -> 4.9b: each strike, guard and hit
- `hit_stone` Sound: hit_stone -> 6.9a: the stones
- `hit_armor` Sound: hit_armor -> 8.9a: the wights and the Guardian
- `hit_bone` Sound: hit_bone -> 8.9a: the wights and the Guardian
- `hit_ghost` Sound: hit_ghost -> 7.9a: the Host
- `hit_wood` Sound: hit_wood -> 4.9b: each strike, guard and hit
- `parry` Sound: parry -> 4.9b: each strike, guard and hit
- `crit` Sound: crit -> 4.9b: each strike, guard and hit
- `kill` Sound: kill -> 4.9b: each strike, guard and hit
- `lance_impact` Sound: lance_impact -> 6.9a: the lance
- `bow_draw` Sound: bow_draw -> 4.9b: the bow
- `bow_full` Sound: bow_full -> 4.9b: the bow
- `bow_release` Sound: bow_release -> 4.9b: the bow
- `arrow_flyby` Sound: arrow_flyby -> 4.9b: the bow
- `arrow_hit_flesh` Sound: arrow_hit_flesh -> 4.9b: the bow
- `arrow_hit_wood` Sound: arrow_hit_wood -> 4.9b: the bow
- `arrow_hit_stone` Sound: arrow_hit_stone -> 4.9b: the bow
- `arrow_hit_ground` Sound: arrow_hit_ground -> 4.9b: the bow
- `javelin_throw` Sound: javelin_throw -> 4.9b: the javelins of chapter 4
- `javelin_hit` Sound: javelin_hit -> 4.9b: the javelins of chapter 4
- `headshot` Sound: headshot -> 4.9b: each strike, guard and hit
- `wolf_growl` Sound: wolf_growl -> 4.9b: the voices of wolf and boar
- `wolf_howl` Sound: wolf_howl -> 4.9b: the voices of wolf and boar
- `wolf_bite` Sound: wolf_bite -> 4.9b: the voices of wolf and boar
- `wolf_yelp` Sound: wolf_yelp -> 4.9b: the voices of wolf and boar
- `leopard_snarl` Sound: leopard_snarl -> 6.9a: the leopards
- `leopard_roar` Sound: leopard_roar -> 6.9a: the leopards
- `boar_squeal` Sound: boar_squeal -> 4.9b: the voices of wolf and boar
- `boar_grunt` Sound: boar_grunt -> 4.9b: the voices of wolf and boar
- `sheep_bleat` Sound: sheep_bleat -> 2.11: sheep
- `deer_bark` Sound: deer_bark -> 5.13b: the air of each place
- `marmot_whistle` Sound: marmot_whistle -> 5.13b: the air of each place
- `eagle_cry` Sound: eagle_cry -> 6.9a: the eagle of chapter 6
- `eagle_swoop` Sound: eagle_swoop -> 6.9a: the eagle of chapter 6
- `eagle_strike` Sound: eagle_strike -> 6.9a: the eagle of chapter 6
- `stone_wake` Sound: stone_wake -> 6.9a: the stones waking
- `stone_step` Sound: stone_step -> 6.9a: the stones waking
- `stone_slam` Sound: stone_slam -> 6.9a: the stones waking
- `stone_crumble` Sound: stone_crumble -> 6.9a: the stones waking
- `wight_moan` Sound: wight_moan -> 8.9a: the wights
- `wight_rattle` Sound: wight_rattle -> 8.9a: the wights
- `ghost_wail` Sound: ghost_wail -> 7.9a: the Host
- `ghost_gallop_far` Sound: ghost_gallop_far -> 7.9a: the Host
- `giant_step` Sound: giant_step -> 7.9a: the Storm Walker
- `giant_roar` Sound: giant_roar -> 7.9a: the Storm Walker
- `giant_slam` Sound: giant_slam -> 7.9a: the Storm Walker
- `khan_laugh` Sound: khan_laugh -> 8.9a: the Khan
- `khan_roar` Sound: khan_roar -> 8.9a: the Khan
- `gold_shatter` Sound: gold_shatter -> 8.9a: the Khan
- `mound_burst` Sound: mound_burst -> 8.9a: the Khan
- `spirit_release` Sound: spirit_release -> 8.9a: the Khan
- `thunder_near` Sound: thunder_near -> 7.9a: each stroke with a twin you can see
- `thunder_far` Sound: thunder_far -> 7.9a: each stroke with a twin you can see
- `lightning_crack` Sound: lightning_crack -> 7.9a: each stroke with a twin you can see
- `pickup` Sound: pickup -> 4.9b: the camp and the screens
- `pickup_rare` Sound: pickup_rare -> 4.9b: the camp and the screens
- `chest_open` Sound: chest_open -> 5.13b: the people at their work
- `door_stone` Sound: door_stone -> 8.9a: the barrow's air
- `lever` Sound: lever -> 8.9a: the barrow's air
- `ribbon_tie` Sound: ribbon_tie -> 5.13b: the people at their work
- `campfire_pop` Sound: campfire_pop -> 4.9b: the camp and the screens
- `splash` Sound: splash -> 2.11: water
- `splash_big` Sound: splash_big -> 2.11: water
- `coin` Sound: coin -> 4.9b: the camp and the screens
- `flask_drink` Sound: flask_drink -> 4.9b: the camp and the screens
- `eat` Sound: eat -> 4.9b: the camp and the screens
- `ui_tap` Sound: ui_tap -> 4.9b: the screens
- `ui_open` Sound: ui_open -> 4.9b: the screens
- `ui_close` Sound: ui_close -> 4.9b: the screens
- `ui_tab` Sound: ui_tab -> 4.9b: the screens
- `ui_equip` Sound: ui_equip -> 4.9b: the screens
- `ui_error` Sound: ui_error -> 4.9b: the screens
- `ui_buy` Sound: ui_buy -> 4.9b: the screens
- `ui_confirm` Sound: ui_confirm -> 4.9b: the screens
- `quest_tick` Sound: quest_tick -> 4.9b: the screens
- `xp_tick` Sound: xp_tick -> 4.9b: the screens
- `heartbeat` Sound: heartbeat -> 4.9b: no event of the opening without a sound
- `low_stamina` Sound: low_stamina -> 4.9b: no event of the opening without a sound
- `horn_start` Sound: horn_start -> 5.13b: the races and kokpar
- `checkpoint` Sound: checkpoint -> 5.13b: the races and kokpar
- `finish` Sound: finish -> 5.13b: the races and kokpar
- `countdown` Sound: countdown -> 5.13b: the races and kokpar
- `kokpar_grab` Sound: kokpar_grab -> 5.13b: the races and kokpar
- `kokpar_score` Sound: kokpar_score -> 5.13b: the races and kokpar
- `crowd_cheer` Sound: crowd_cheer -> 5.13b: the races and kokpar

### ambient loop (16)

From src/audio/synth/loops.ts, LOOPS.

- `wind` Loop: wind -> 2.11: wind
- `wind_high` Loop: wind_high -> 5.13b: the ridge
- `grass_rustle` Loop: grass_rustle -> 2.11: wind
- `river` Loop: river -> 2.11: water
- `stream` Loop: stream -> 5.13b: the air of each place
- `waterfall` Loop: waterfall -> 7.9a: the fall
- `rain` Loop: rain -> 4.9b: the camp by the hour
- `storm_rumble` Loop: storm_rumble -> 7.9a: the storm
- `fire` Loop: fire -> 4.9b: the camp by the hour
- `cave_drone` Loop: cave_drone -> 8.9a: the barrow's air
- `crickets_night` Loop: crickets_night -> 4.9b: the camp by the hour
- `birds_day` Loop: birds_day -> 5.13b: the air of each place
- `stampede` Loop: stampede -> 7.9a: sixty horses at a run
- `gallop_wind` Loop: gallop_wind -> 2.11: each gait
- `bow_tension` Loop: bow_tension -> 4.9b: no event of the opening without a sound
- `heartbeat_low` Loop: heartbeat_low -> 4.9b: no event of the opening without a sound

### music state (11)

From src/audio/music.ts, MUSIC_STATES.

- `title` Music: title -> 4.9b: the score of the first act
- `camp` Music: camp -> 4.9b: the score of the first act
- `explore_day` Music: explore_day -> 5.13b: the score of the open valley
- `explore_dusk` Music: explore_dusk -> 5.13b: the score of the open valley
- `explore_night` Music: explore_night -> 5.13b: the score of the open valley
- `gallop` Music: gallop -> 2.11: the dombra taking its beat from the gait
- `combat` Music: combat -> 4.9b: the score of the first act
- `boss` Music: boss -> 6.9a: the score of the second act
- `storm` Music: storm -> 7.9a: the storm
- `dungeon` Music: dungeon -> 8.9a: the barrow's air
- `victory` Music: victory -> 8.9a: the sunrise

### stinger (10)

From src/audio/music.ts, STINGER_IDS.

- `quest_start` Stinger: quest_start -> 4.9b: the screens
- `quest_done` Stinger: quest_done -> 4.9b: the screens
- `level_up` Stinger: level_up -> 4.9b: the screens
- `discover` Stinger: discover -> 4.9b: the screens
- `boss_intro` Stinger: boss_intro -> 6.9a: the score of the second act
- `death` Stinger: death -> 4.9b: the screens
- `victory` Stinger: victory -> 8.9a: the sunrise
- `medal` Stinger: medal -> 5.13b: the races
- `dusk` Stinger: dusk -> 4.9b: the camp by the hour
- `dawn` Stinger: dawn -> 4.9b: the camp by the hour

### button (25)

From src/core/input.ts, type Btn and KEYS; hud.ts PAD.

- `attack` attack: LMB; a touch button -> 2.11a: the hands on a phone, on keys and on a pad
- `fire` fire: LMB; a touch button -> 2.11a: placed; proved in 4.5
- `aim` aim: RMB; a touch button -> 2.11a: placed; proved in 4.5
- `jump` jump: Space; a touch button -> 2.11a: the hands on a phone, on keys and on a pad
- `dodge` dodge: ControlLeft, AltLeft, KeyV; a touch button -> 2.11a: the hands on a phone, on keys and on a pad
- `interact` interact: KeyE -> 2.11a: the hands on a phone, on keys and on a pad
- `swap` swap: KeyQ; a touch button -> 2.11a: the hands on a phone, on keys and on a pad
- `sprint` sprint: ShiftLeft, ShiftRight -> 2.11a: the hands on a phone, on keys and on a pad
- `crouch` crouch: KeyC; a touch button -> 2.11a: the hands on a phone, on keys and on a pad
- `skill1` skill1: Digit1; a touch button -> 2.11a: placed; proved with the stances in 3.4
- `skill2` skill2: Digit2; a touch button -> 2.11a: placed; proved with the stances in 3.4
- `skill3` skill3: Digit3; a touch button -> 2.11a: placed; proved with the stances in 3.4
- `whistle` whistle: KeyR; a touch button -> 2.11a: placed; proved in 4.4
- `eagle` eagle: KeyF; a touch button -> 2.11a: placed; proved in 6.3
- `potion` potion: KeyH; a touch button -> 2.11a: the flask; proved in 5.12a
- `map` map: KeyM -> 2.11a: placed; proved in 4.7
- `bag` bag: KeyI, KeyB -> 2.11a: placed; proved in 4.7
- `quests` quests: KeyJ, KeyL -> 2.11a: placed; proved in 4.7
- `pause` pause: Escape, KeyP -> 2.11a: placed; proved in 4.7
- `block` block: RMB -> 2.11a: placed; proved with the stances in 3.4
- `move` Move: WASD or arrows; the touch stick -> 2.11a: the hands on a phone, on keys and on a pad
- `look` Look: the mouse when captured; a drag on touch -> 2.11a: the hands on a phone, on keys and on a pad
- `zoom` Camera distance: the mouse wheel -> 2.11a: the hands on a phone, on keys and on a pad
- `talk_next` Talk: E, Space or Enter goes on; Escape leaves (menus.ts) -> 4.1a: a skip and a replay for every talk
- `talk_choice` Talk: digit keys choose an answer (menus.ts) -> 4.1a: a skip and a replay for every talk

### human motion (45)

From src/actors/animator.ts: CLIPS, LoopPose, Stance, and update() by hand.

- `clip_slash1` One-shot clip: slash1 (animator.ts CLIPS) -> 3.4a: the fighting body's motion on foot
- `clip_slash2` One-shot clip: slash2 (animator.ts CLIPS) -> 3.4a: the fighting body's motion on foot
- `clip_slash3` One-shot clip: slash3 (animator.ts CLIPS) -> 3.4a: the fighting body's motion on foot
- `clip_thrust` One-shot clip: thrust (animator.ts CLIPS) -> 3.4a: the fighting body's motion on foot
- `clip_sweep` One-shot clip: sweep (animator.ts CLIPS) -> 3.4a: the fighting body's motion on foot
- `clip_throw` One-shot clip: throw (animator.ts CLIPS) -> 7.2: the javelin's motion
- `clip_bash` One-shot clip: bash (animator.ts CLIPS) -> 3.4a: the fighting body's motion on foot
- `clip_stomp` One-shot clip: stomp (animator.ts CLIPS) -> 3.4a: the fighting body's motion on foot
- `clip_dash` One-shot clip: dash (animator.ts CLIPS) -> 3.4a: the fighting body's motion on foot
- `clip_whistle` One-shot clip: whistle (animator.ts CLIPS) -> 4.4: the whistle
- `clip_cast` One-shot clip: cast (animator.ts CLIPS) -> 6.3: the eagle cast
- `clip_wave` One-shot clip: wave (animator.ts CLIPS) -> 5.1: four gestures
- `clip_pick` One-shot clip: pick (animator.ts CLIPS) -> 5.12a: gathering
- `clip_cheer` One-shot clip: cheer (animator.ts CLIPS) -> 5.1: four gestures
- `clip_howl` One-shot clip: howl (animator.ts CLIPS) -> 4.6a: the men's war cry
- `clip_stagger` One-shot clip: stagger (animator.ts CLIPS) -> 3.4a: the fighting body's motion on foot
- `clip_rise` One-shot clip: rise (animator.ts CLIPS) -> 3.4a: the fighting body's motion on foot
- `clip_wake` One-shot clip: wake (animator.ts CLIPS) -> 6.4a: the stone warrior waking
- `clip_mount` One-shot clip: mount (animator.ts CLIPS) -> 2.9: the rider; 4.4 mounted on the move
- `loop_idle` Loop pose: idle (animator.ts LoopPose) -> 4.6: human motion
- `loop_sit` Loop pose: sit (animator.ts LoopPose) -> 5.3a: sitting, working, carrying, talking
- `loop_hammer` Loop pose: hammer (animator.ts LoopPose) -> 5.3a: sitting, working, carrying, talking
- `loop_talk` Loop pose: talk (animator.ts LoopPose) -> 5.3a: sitting, working, carrying, talking
- `loop_stir` Loop pose: stir (animator.ts LoopPose) -> 5.3a: sitting, working, carrying, talking
- `loop_guard` Loop pose: guard (animator.ts LoopPose) -> 5.3a: sitting, working, carrying, talking
- `loop_statue` Loop pose: statue (animator.ts LoopPose) -> 6.4a: the stone warrior asleep
- `stance_sabre` Stance at rest with the sabre (animator.ts:411) -> 3.4a: the four stances
- `stance_spear` Stance at rest with the spear (animator.ts:411) -> 3.4a: the four stances
- `stance_axe` Stance at rest with the axe (animator.ts:411) -> 6.7: the axe and its motion
- `stance_bow` Stance at rest with the bow (animator.ts:411) -> 4.5: the bow's motion
- `stance_javelin` Stance at rest with the javelin (animator.ts:411) -> 7.2: the javelin's motion
- `stand` Standing, weight on one leg (animator.ts:320) -> 4.6: human motion by the best route
- `walk` Walk, from speed and direction (animator.ts:279) -> 4.6: human motion by the best route
- `run` Run, from speed and direction (animator.ts:279) -> 4.6: human motion by the best route
- `crouch` Crouch walk in tall grass (animator.ts:382) -> 4.6: human motion by the best route
- `air` Jump and fall (animator.ts:396) -> 3.4a: its dodge, jump, hits and death
- `ride` Seat on a horse at each gait, with lean (animator.ts:446) -> 2.9: the rider
- `block` Guard (animator.ts:488) -> 3.4a: its dodge, jump, hits and death
- `bow_draw` The bow drawn, third person (animator.ts:500) -> 4.5: the bow on foot and in the saddle
- `aim_pitch` Aim pitch through the spine (animator.ts:537) -> 4.5: the bow on foot and in the saddle
- `flinch` Flinch from a hit (animator.ts:544) -> 3.4a: its dodge, jump, hits and death
- `death` Death fall (animator.ts:544) -> 3.4a: its dodge, jump, hits and death
- `cloth` Skirt, sash and braid trailing (animator.ts:589) -> 4.6: coat and hair in the wind
- `blink` Blinks, shut for good in death (animator.ts:619) -> 4.6: no dead face
- `head_track` A head that follows you (people.ts) -> 4.6: human motion by the best route

### four-legged motion (23)

From src/actors/quadruped.ts QuadAnim, steed.ts, critters.ts CRITTER_STATE.

- `q_stand` Standing (QuadAnim gait 0) -> 2.8a: him standing
- `q_walk` Walk (gait 1) -> 2.8: each gait and lead
- `q_trot` Trot (gait 2) -> 2.8: each gait and lead
- `q_canter` Canter (gait 3) -> 2.8: each gait and lead
- `q_gallop` Gallop (gait 4) -> 2.8: each gait and lead
- `q_turn` Lean and bend into a turn (QuadAnim turn) -> 2.8: each gait and lead
- `q_head` Head from grazing to alert (QuadAnim head) -> 2.8a: grazing and the head up
- `q_rear` Rear (QuadAnim rear > 0; steed rearT) -> 4.4: the rear and the buck come with the taming
- `q_buck` Buck (QuadAnim rear < 0; the stallion's bucking) -> 4.4: the rear and the buck come with the taming
- `q_act` Lunge or bite (QuadAnim act) -> 4.6a: the beasts of the opening
- `q_dead` Death (QuadAnim dead) -> 4.6a: the beasts of the opening
- `q_flash` Hit flash (QuadAnim flash) -> 4.9a: the mark of a hit
- `h_jump` The horse's jump (steed.ts:113) -> 2.8a: jumping
- `critter_idle` Small herd animal: idle (critters.ts CRITTER_STATE) -> 2.9: the sheep; 5.13a the deer, ibex and marmots
- `critter_walk` Small herd animal: walk (critters.ts CRITTER_STATE) -> 2.9: the sheep; 5.13a the deer, ibex and marmots
- `critter_alert` Small herd animal: alert (critters.ts CRITTER_STATE) -> 2.9: the sheep; 5.13a the deer, ibex and marmots
- `critter_run` Small herd animal: run (critters.ts CRITTER_STATE) -> 2.9: the sheep; 5.13a the deer, ibex and marmots
- `critter_hidden` Small herd animal: hidden (critters.ts CRITTER_STATE) -> 2.9: the sheep; 5.13a the deer, ibex and marmots
- `critter_follow` Small herd animal: follow (critters.ts CRITTER_STATE) -> 2.9: the sheep; 5.13a the deer, ibex and marmots
- `critter_lost` Small herd animal: lost (critters.ts CRITTER_STATE) -> 2.9: the sheep; 5.13a the deer, ibex and marmots
- `deer_bound` Deer bounding in a zigzag (critters.ts:366) -> 5.13a: the other animals
- `ibex_uphill` Ibex fleeing uphill (critters.ts:367) -> 5.13a: the other animals
- `marmot_stand` Marmot standing up and whistling (skyviews.ts:503) -> 5.13a: the other animals

### enemy pose (18)

From src/game/ai/types.ts, type Pose.

- `idle` Enemy pose: idle (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own
- `sleep` Enemy pose: sleep (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own
- `walk` Enemy pose: walk (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own
- `run` Enemy pose: run (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own
- `alert` Enemy pose: alert (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own
- `stalk` Enemy pose: stalk (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own
- `howl` Enemy pose: howl (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own
- `windup` Enemy pose: windup (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own
- `strike` Enemy pose: strike (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own
- `recover` Enemy pose: recover (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own
- `charge` Enemy pose: charge (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own
- `leap` Enemy pose: leap (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own
- `aim` Enemy pose: aim (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own
- `block` Enemy pose: block (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own
- `stagger` Enemy pose: stagger (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own
- `down` Enemy pose: down (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own
- `special` Enemy pose: special (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own
- `dead` Enemy pose: dead (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own

### bird motion (14)

From herons.ts states, skylife.ts BIRD_STATE, skylife-types.ts EagleState.

- `heron_stand` Heron: stand (herons.ts) -> 5.13a: a flight
- `heron_fly` Heron: fly (herons.ts) -> 5.13a: a flight
- `heron_land` Heron: land (herons.ts) -> 5.13a: a flight
- `heron_stab` Heron: a stab at the water (herons.ts:222) -> 5.13a: a flight
- `birds_sit` Small birds: sit (skylife.ts BIRD_STATE) -> 5.13a: a flight
- `birds_fly` Small birds: fly (skylife.ts BIRD_STATE) -> 5.13a: a flight
- `birds_land` Small birds: land (skylife.ts BIRD_STATE) -> 5.13a: a flight
- `eagle_perched` Eagle: perched (skylife-types.ts EagleState) -> 5.13a: the eagle's flight; 6.3 she stoops on what is marked
- `eagle_launch` Eagle: launch (skylife-types.ts EagleState) -> 5.13a: the eagle's flight; 6.3 she stoops on what is marked
- `eagle_soar` Eagle: soar (skylife-types.ts EagleState) -> 5.13a: the eagle's flight; 6.3 she stoops on what is marked
- `eagle_scout` Eagle: scout (skylife-types.ts EagleState) -> 5.13a: the eagle's flight; 6.3 she stoops on what is marked
- `eagle_stoop` Eagle: stoop (skylife-types.ts EagleState) -> 5.13a: the eagle's flight; 6.3 she stoops on what is marked
- `eagle_strike` Eagle: strike (skylife-types.ts EagleState) -> 5.13a: the eagle's flight; 6.3 she stoops on what is marked
- `eagle_return` Eagle: return (skylife-types.ts EagleState) -> 5.13a: the eagle's flight; 6.3 she stoops on what is marked

### first-person motion (4)

From src/actors/viewmodel.ts, ViewState.

- `fp_bow_draw` The horn bow flexing as it is drawn, both hands (viewmodel.ts) -> 4.5: the first-person view made new, its arms, bow and javelins
- `fp_aim_zoom` Aim zoom (viewmodel.ts ViewState.aim) -> 4.5: the first-person view made new, its arms, bow and javelins
- `fp_javelin` A javelin over the shoulder, and its throw (viewmodel.ts throwT) -> 4.5: the first-person view made new, its arms, bow and javelins
- `fp_bob` Bob on foot and in the saddle (viewmodel.ts speed, mounted) -> 4.5: the first-person view made new, its arms, bow and javelins

## Part 2: what V2 adds

### V2 motion (85)

From tools/inventory/v2-adds.json, from V2-BUILD.md sections 9 and 10.

- `sit_with_ewe` Marat sitting with a hurt ewe across his knees (ch1.1) -> 4.2: chapter 1; 4.6 Marat's motion
- `lend_mare` Marat handing the saddled mare over (ch1.1) -> 4.2: chapter 1; 4.1a its staging
- `mount_mare` The rider mounting the lent mare (ch1.1) -> 2.9: the rider; 2.3 the lent mare
- `flock_drive` Sheep flocking, driven, bunching at a gate (ch1.2) -> 2.3: the drive; 2.9 the sheep
- `sheep_break` A sheep breaking away and brought back (ch1.2) -> 2.3: one sheep broken away and brought back
- `wolf_shows` The wolf in the grass showing himself and watching (ch1.2) -> 2.9: the wolf's showing
- `ears_to_threat` The mare's ears and head turning to the wolf (ch1.2) -> 2.9: the mare's ears turning to him
- `elder_watches` Sarybai standing, having watched you bring them in (ch1.3) -> 4.2: chapter 1; 4.6 Sarybai
- `hand_up_sabre` Sarybai handing the sabre up to a rider in the saddle (ch1.4) -> 4.2: chapter 1; 4.1a its staging
- `sabre_pass` The sabre's strike from the saddle, to either side (ch1.4) -> 4.5a: the sabre's pass
- `wolf_hocks` Wolves coming for the horse's hocks (ch1.4) -> 4.5a: wolves that come for the hocks
- `dismount` Getting down at the edge of tall grass (ch2.2) -> 2.9: the rider; 4.3 chapter 2
- `whirlwind_stance` Whirlwind's wide arcs and turning step (ch2.3) -> 3.4a: the four stances
- `one_attacker` Wolves circling, one attacking at a time (ch2.3) -> 3.3: attack turns; 4.6a the wolf
- `lead_horse_away` Marat leading his mare away for the high pasture (ch2.4) -> 4.3: chapter 2
- `crouch_stalk_herd` Crouching through tall grass toward the herd (ch3.4) -> 4.4: chapter 3; 4.6 human motion
- `stallions_look` Three stallions looking back (ch3.5) -> 4.4: three stallions
- `swing_up_wild` Swinging up onto a wild stallion (ch3.5) -> 4.4: choose one, swing up
- `rear_buck_ride` Staying on through the rear and the buck (ch3.5) -> 4.4: the rear and the buck
- `come_to_whistle` The horse coming over the ground to the whistle (ch3.6) -> 4.4: the whistle
- `mount_on_move` Mounting the horse as he passes, without stopping (ch3.6) -> 4.4: mounted as he passes
- `fp_bow_new` First-person bow: arms, draw and loose (ch4.1) -> 4.5: the first-person view made new
- `reins_dropped` Reins dropped; the horse holding his line (ch4.2) -> 4.5: the reins dropped
- `bow_saddle` The bow from the saddle over the shoulder, at a gallop (ch4.3) -> 4.5: the bow from the saddle
- `still_moment` The loose in the still moment of the gallop (ch4.3) -> 4.5: the still moment
- `javelin_throw` The javelin thrown, on foot and from the saddle (ch4.5) -> 7.2: the javelin's pass and its motion
- `unhorse_fall` A rider unhorsed: the fall from the saddle (ch5) -> 4.5a: a fall for either rider
- `horse_drink` The horse taking water (ch5) -> 2.8a: drinking; 6.2 his first
- `horse_steep` The horse taking the steep path (ch5) -> 6.2: his first, on the ride
- `lance_pass` The lance head on at a gallop (ch5) -> 6.4b: the lance
- `climb` Jump, pull up, edge along on marked ledges (ch6) -> 6.1: climbing
- `leopard_ledge` Leopards coming one at a time on the ledges (ch6) -> 6.3: chapter 6; 6.4a the leopard
- `impaler_stance` Impaler's long thrust and set spear (ch6) -> 3.4a: the four stances
- `eagle_stoop_mark` The eagle stooping on what is marked (ch6) -> 6.3: she stoops on what is marked
- `blow_horn` A horn blown at the camp at night (ch7.1) -> 6.5: chapter 7
- `raiders_drive` Raiders driving mares at night (ch7.2) -> 6.5: chapter 7; 6.4b riders
- `night_run` The horse running at night (ch7.2) -> 6.5: chapter 7, his first
- `cut_out_mares` Mares cut out of a drive and turned (ch7.3) -> 6.5: chapter 7; 2.3 the pressure field
- `tied_mares` Mares tied on a picket line, pulling at the rope (ch7.4) -> 6.5: chapter 7
- `herder_stance` Herder's sweeps that push and step back (ch7.5) -> 3.4a: the four stances
- `cut_loose` Cutting a tied mare loose (ch7.5) -> 6.5: chapter 7
- `falcon_stance` Falcon's quick cuts, parry and riposte (ch7.6) -> 3.4a: the four stances
- `whistle_escape` Karabas whistling up his horse and gone (ch7.6) -> 6.5: chapter 7; 6.4b
- `raise_yurt` The camp raising a yurt (ch7.8) -> 5.8: striking and pitching it
- `axe_motion` The axe and its slow pass (ch8.1) -> 6.7: the axe and its motion
- `turn_stone` Turning a standing stone to set its shadow (ch8.2) -> 6.1a: the puzzles; 6.7 chapter 8
- `strike_yurt` Striking a yurt and loading it (ch8.4) -> 3.5: the yurt; 6.6 the move up
- `camel_load` A camel carrying a load at a walk (ch8.4) -> 5.13a: the camel
- `camp_column` The whole camp on the move, a column of animals and riders (ch8.4) -> 6.6: the move up
- `pitch_yurt` The rider pitching their yurt (ch8.4) -> 5.8: striking and pitching it
- `feast_sit` Guests sitting, eating and talking at the feast (ch9.2) -> 7.1: chapter 9; 5.3a sitting
- `bout` The bout in the ring on foot (ch9.3) -> 7.1: chapter 9
- `elders_argue` Elders arguing at the council; walking with Sarybai (ch9.4) -> 7.1: chapter 9
- `kokpar_snatch` The snatch at speed, the carry and the shoulder (ch9.5) -> 5.6: kokpar
- `horses_bolt` Every horse bolting, yours with you; brought round (ch9.6) -> 7.1: chapter 9
- `host_beside` The Host riding beside you along the ridge (ch10) -> 7.2: chapter 10
- `horse_stands` The horse standing as the dead ride past (ch10) -> 7.2: his first, before the fight
- `saule_rides` Saule riding by night, and thrown (ch11.2) -> 7.3: chapter 11
- `climb_fall` Climbing behind the fall when a gust parts the water (ch11.3) -> 7.3: chapter 11; 6.1 climbing
- `read_verse` Reading the verse cut in the rock (ch11.4) -> 7.3: chapter 11
- `saule_sings` Saule singing with the dombra (ch11.5) -> 7.3: chapter 11; 5.3a
- `load_in_storm` The camp loaded in the storm and brought down (ch12.1) -> 7.5: the move down
- `no_shy_thunder` The horse no longer shying at thunder (ch12.1) -> 7.7: chapter 12, his first; 2.8a shying
- `giant_pass_under` Passing under the giant between strokes of lightning (ch12.2) -> 7.7: chapter 12
- `parley` The parley; the brand handed over (ch13.2) -> 8.1: chapter 13
- `carry_gold` Gold carried across the field in the saddle (ch13.3) -> 8.1: chapter 13
- `back_to_back` Fighting back to back with Karabas on foot (ch13.4) -> 8.1: chapter 13
- `lay_gold` Sarybai laying the gold down (ch13.4) -> 8.1: chapter 13
- `flank_riders` Every rider taking a flank on a drive (ch14.2) -> 8.2: chapter 14; 5.1 riders hold a flank
- `herd_turned` Mares and foals turned at a gallop (ch14.3) -> 7.4: the run; 8.2 chapter 14
- `horse_chooses` The stallion stopping, looking at the herd, coming back (ch14.4) -> 8.2: chapter 14, his first
- `chasm_jump` The jump at the chasm (ch15) -> 8.3: chapter 15
- `khan_weapons` The Khan using every weapon on foot (ch16.1) -> 8.0: Altyn Khan; 8.4 chapter 16
- `through_earth` Your horse coming through the falling earth, the herd behind (ch16.2) -> 8.4: chapter 16
- `khan_wheels` The Khan breaking for the ford and wheeling back (ch16.4) -> 8.4: chapter 16
- `camp_unloads` The camp unloading on the bank (ch16.6) -> 8.4: the camp unloads
- `swim` Wading, and swimming for rider and horse -> 2.2a: deep water
- `fall_slide` The fall and the slide -> 2.2a: the fall and the slide
- `horse_graze_shy` The horse grazing, shying, patted -> 2.8a: the horse off the gait
- `gestures` Four gestures: a greeting, thanks, a point, a raised whip -> 5.1: four gestures
- `people_days` Sitting, working, carrying, talking through the day -> 5.3a: the motion their days need
- `camp_dogs_run` The camp's dogs on four feet -> 5.13a: the camp's dogs
- `breaker_uran` Breaker's and Uran, the axe's stances -> 6.8: the axe's stances
- `bow_jav_stances` The bow's and the javelin's stances -> 7.8: their stances
- `rider_raider_pass` A raider meeting your line with his own -> 6.4b: riders against riders

### V2 chapter (14)

From tools/inventory/v2-adds.json, from V2-BUILD.md sections 9 and 10.

- `ch7` 7. Riders in Red, level 8 -> 6.5: chapter 7
- `ch9` 9. Feast of Four Roads, level 11 -> 7.1: chapter 9
- `ch11` 11. The Verse No One Sings, level 13 -> 7.3: chapter 11
- `ch13` 13. What Was Taken, level 16 -> 8.1: chapter 13
- `ch14` 14. The Empty Meadow, level 17 -> 8.2: chapter 14
- `forty` The Forty, a side story -> 8.5: The Forty
- `leopard_snow` The Leopard and the Snow, a side story -> 8.6: The Leopard and the Snow
- `summer_goes_on` The summer goes on after the Khan -> 8.7: the summer goes on
- `walker_call` The Storm Walker as a sixth call -> 8.7: things to fight again
- `barrow_20` The barrow again, its dead at level 20 -> 8.7: things to fight again
- `move_up` The move up, river camp to high camp -> 6.6: the move up
- `move_down` The move down in the storm -> 7.5: the move down
- `the_job` The corner's job: the drive through Marat's fold -> 2.3: the job
- `levels_20` Levels to 20, gear to 20 -> 8.8: levels to 20

### V2 place (11)

From tools/inventory/v2-adds.json, from V2-BUILD.md sections 9 and 10.

- `ford_cut` The ford, cut through the bars at -18, 182 -> 2.2: cut the ford and its ramps
- `fold` Marat's fold: gate, wings and pen at the bend -> 2.2: the fold's gate, wings and pen
- `wolf_grass` Tall grass where the corner's wolf lies -> 2.2: tall grass where the wolf lies
- `far_bank` The far-bank rider's spot on the north shore -> 2.2: the corner's ground; 0.5 checks it
- `high_camp` The high camp round Kozhakhmet's yurt -> 6.4: the high camp's site; 6.9 its look
- `road_camp` The road camp on the south bank -> 7.5: the road camp; 7.9 its look
- `red_camp` The red camp by the Kings Road, with its opened mound -> 6.5: the red camp; 8.9 its look
- `picket_line` The picket line among tents and rock -> 6.5: chapter 7
- `karabas_tent` Karabas's tent with the grave gold -> 6.5: chapter 7
- `bout_ring` The ring for the bout at the feast -> 7.1: chapter 9
- `gate_country` The road going on into the painted country at each gate -> 8.9b: the four gates

### V2 person (9)

From tools/inventory/v2-adds.json, from V2-BUILD.md sections 9 and 10.

- `rider_choice` The rider: a man or a woman, one of four faces -> 4.6b: who you are
- `ten_riders` The ten riders, with names and horses -> 5.1: the ten riders
- `far_bank_rider` The far-bank rider, one of the ten, watering his horse -> 2.9: the far-bank rider
- `three_elders` Three elders who argue at the council -> 7.1: chapter 9
- `champion` Another camp's champion -> 7.1: chapter 9
- `forty_guests` Forty guests in the far level of detail -> 7.1: chapter 9
- `outriders` Three outriders of the Host who come for Saule -> 7.3: chapter 11; 7.0 the Host
- `karabas_riders` Karabas and his riders, a kokpar team -> 7.1: chapter 9; 5.6 a second team
- `households` Three households: Marat's, Temirkhan's, Apa Gulzhan's -> 3.5: the yurt of one household; 6.6 all three

### V2 animal (11)

From tools/inventory/v2-adds.json, from V2-BUILD.md sections 9 and 10.

- `lent_mare` Marat's old mare, lent; she will not gallop -> 2.3: the mare is lent; 2.5 never above a canter
- `twelve_sheep` The corner's twelve sheep, driven -> 2.3: twelve sheep
- `corner_wolf` The corner's wolf, who only watches -> 2.3: the wolf; 2.9 its body
- `mare_and_foal` A mare and her foal through the corral's gate -> 3.2: the flock
- `attacking_wolf` One wolf that does attack, stopped with one pass -> 3.2: the flock
- `camel` The camel -> 5.13a: the camel
- `camp_dogs` The camp's dogs that Marat speaks of -> 5.13a: the camp's dogs
- `twelve_mares` Twelve named mares taken in chapter 7 -> 6.5: chapter 7
- `karabas_horse` Karabas's horse, whistled up -> 6.4b: the men in red ride the one horse
- `riders_horses` The ten riders' horses, each in coat and marks of its own -> 5.1: the ten riders
- `run_at_size` The wild herd at a full run, at its size -> 7.4: the run

### V2 verb (52)

From tools/inventory/v2-adds.json, from V2-BUILD.md sections 9 and 10.

- `gait_model` The gait model and its events -> 2.4: the gait model
- `line_and_gait` Line and gait: the held gallop, the burst, the ease -> 2.5: line and gait
- `riding_camera` The riding camera -> 2.6: the riding camera
- `pressure_field` The pressure field -> 2.3: the pressure field
- `noticing` Noticing: wind, cover, noise and light -> 2.3: noticing, as far as the corner needs
- `drive_step` A new kind of step: drive -> 2.3: the drive as a step
- `move_step` A new kind of step: move -> 6.6: the move up
- `climb_step` A new kind of step: climb -> 6.1: climbing
- `deep_water` Wading, swimming, the fall and the slide -> 2.2a: deep water
- `one_wind` One wind -> 2.1f: one wind
- `mounted_body` The mounted body, without snags -> 2.1e: the snags, with the mounted body
- `talk_camera` The talk camera inside nothing -> 2.1d: the talk camera
- `fighting_body` Attack turns, one attacker at a time below level 4 -> 3.3: the fighting body and its turns
- `four_stances` Falcon's, Whirlwind, Impaler's, Herder's -> 3.4: four stances
- `ten_kinds` The ten kinds an enemy shows by what it does -> 3.4: the first four kinds
- `whistle_mount` The whistle, and mounting him as he passes -> 4.4: the whistle
- `rim_view` The framed view at the Rim -> 4.4: the framed view at the Rim
- `still_bonus` The still moment as a bonus -> 4.5: the still moment
- `pass_system` The pass: force from speed, either side, a miss, a fall -> 4.5a: the pass
- `staging_kit` The staging kit: shots, who stands where, skip, replay -> 4.1a: the staging kit
- `talk_on_move` Talk on the move, low on the screen -> 4.1a: talk on the move
- `fair_first` Windups above the grass, grass that parts, a blow from behind heard -> 4.9: fair first
- `gestures` Four gestures and a rider who answers each -> 5.1: four gestures
- `flank_call` A rider taking the flank at a call -> 5.1: at a call
- `people_days` Thirteen days off the one clock, and what each does in a storm -> 5.3: the people's days
- `five_calls` The five calls: a sign from 300 m, an ask, a result kept -> 5.4: the five calls
- `race_ghost` Your own best run as a ghost; rivals bettering their times -> 5.5: the races
- `kokpar_deep` The snatch, the carry, the shoulder; a second team; the lamb -> 5.6: kokpar
- `board_pool` Three jobs a day from a pool -> 5.7: the board
- `your_yurt` Your yurt: bed, chest, rack, wall; struck and pitched -> 5.8: your yurt
- `three_names` Your three names and what each opens -> 5.8: your name
- `enter_yurts` Four yurts that can be entered, with an indoor camera -> 5.8a: inside the yurts
- `new_finds` Two new kinds of find: things for the wall, tunes -> 5.9: the two new kinds
- `song` The journal as Saule's song -> 5.10: the song
- `firsts` The horse's seven firsts -> 5.10a: his firsts
- `tack_numbers` Three tack slots, each changing one number -> 5.11: tack
- `drops_as_things` A drop lying in the world as the thing it is -> 5.11a: what you carry shows
- `wake_at_fire` Falling wakes you at the nearest fire with your horse -> 5.12: reward and falling
- `work_pays` The valley's other work pays -> 5.12: reward and falling
- `mending` Mending from the flask; mares milked; herbs, berries, feathers gathered -> 5.12a: mending and gathering
- `puzzles` Four puzzles: shadows, wind, water, stones -> 6.1a: the puzzles
- `eagle_guide` The eagle as the guide in place of the arrow -> 6.3: the eagle
- `camp_sites` The camp as sites, and everything that reads them -> 6.4: the camp as sites
- `riders_vs_riders` Men in red who ride and fight on foot when unhorsed -> 6.4b: riders against riders
- `karabas_lives` Karabas lives: four changes -> 6.5: chapter 7
- `axe_stances` Breaker's and Uran -> 6.8: the axe's stances
- `storm_of_move` The storm of the move down -> 7.6: the weather of the move
- `bow_jav_stances` The bow's and the javelin's stances -> 7.8: their stances
- `khan_to_ford` The Khan leaving the loop for the ford -> 8.4: chapter 16
- `gate_rider` A rider at each gate who turns you back in his own words -> 8.9b: every place left
- `the_run` The run at its size, with a storm on -> 7.4: the run
- `rare_one_thing` Each rare and elite with one thing only it does -> 4.6a: each rare has its one thing; then 6.4a, 7.0, 8.0

### V2 screen (17)

From tools/inventory/v2-adds.json, from V2-BUILD.md sections 9 and 10.

- `phone_tier` The phone tier -> 2.1g: the phone tier
- `quiet_hud` The quiet HUD and five things under the right thumb -> 2.12: the screen
- `loading_screen` A loading screen before the first frame -> 2.12: the loading screen
- `hands_table` The arc, the badge, the prompt, the flask on every device -> 2.11a: the hands
- `stance_badge` The stance badge and the weapon wheel -> 4.7: the screens
- `race_kokpar_screens` The race and kokpar screens -> 4.7: the screens
- `desktop_set` The desktop's own set: a target frame, a bar with keys, chat, a tracker -> 4.7: the screens
- `pause_screen` A pause screen -> 4.7: the screens
- `verb_page` A journal page listing each verb once learned -> 4.7: the screens
- `map_pins` A pin set on the map that shows in the world -> 4.7: the screens
- `item_icons` An icon of its own for every one of the 102 items -> 4.7: the screens
- `chat` The chat: a fading line on a phone, a panel on a desktop -> 5.2: the chat
- `level_colours` Names coloured by level -> 5.12: reward and falling
- `eagle_view` The view from the eagle's height -> 6.3: the eagle
- `photo_mode` Photo mode: free lens, the hour, screen hidden, a picture saved -> 4.7b: photo mode
- `end_credits` The credits over Saule's song, opened again from the title -> 8.4a: the end and the credits
- `title_choice` Choosing the rider at the title -> 4.6b: who you are

### V2 setting (14)

From tools/inventory/v2-adds.json, from V2-BUILD.md sections 9 and 10.

- `four_volumes` Four volumes: music, sound, voices, the world -> 4.7a: settings
- `look_two` Look speed for touch and for the mouse, apart -> 4.7a: settings
- `button_size` Button size -> 4.7a: settings
- `left_handed` A left-handed layout -> 4.7a: settings
- `text_size` Text size -> 4.7a: settings
- `shake_off` Shake off -> 4.7a: settings
- `colour_shapes` A shape beside every colour that carries meaning -> 4.7a: settings
- `rebind` Keys that can be changed -> 4.7a: settings
- `pad` The pad, with its own glyphs -> 4.7a: the pad
- `four_levels` The four graphics levels -> 4.7a: settings
- `save_copy` A second copy of the save -> 4.7a: the save
- `save_file` The save written to a file and read back -> 4.7a: the save
- `aim_toggle` A setting that makes right-click aim a toggle (A8) -> 4.7: the check for A8
- `prompts_off` A switch that turns every lesson prompt off -> 3.4: four stances

### V2 sound (18)

From tools/inventory/v2-adds.json, from V2-BUILD.md sections 9 and 10.

- `dombra_gait` The dombra taking its beat from the gait model -> 2.11: the sound of the corner
- `seen_twins` A seen twin for each warning -> 2.11: the sound of the corner
- `score_act1` The score of the first act -> 4.9b: the sound and score of the opening
- `camp_by_hour` The camp by the hour -> 4.9b: the sound and score of the opening
- `air_by_hour` The air of each place by the hour -> 5.13b: the sound and score of the valley
- `call_signs` Each call's sign, heard from 300 m -> 5.13b: the sound and score of the valley
- `greetings` The greetings, as voices if the measures pass -> 5.13b: the sound and score of the valley
- `score_valley` The score of the open valley -> 5.13b: the sound and score of the valley
- `camp_moving` The camp on the move: camels, loads, riders' calls -> 6.9a: the sound and score of the signs
- `score_act2` The score of the second act -> 6.9a: the sound and score of the signs
- `feast` The feast -> 7.9a: the sound and score of the seals
- `saule_verse` Saule's verse -> 7.9a: the sound and score of the seals
- `sixty_horses` Sixty horses at a run -> 7.9a: the sound and score of the seals
- `score_act3` The score of the third act -> 7.9a: the sound and score of the seals
- `the_horn` The horn -> 8.9a: the sound and score of the gold
- `last_chase` The last chase, to the tune Saule plays at the fire -> 8.9a: the sound and score of the gold
- `sunrise` The sunrise -> 8.9a: the sound and score of the gold
- `voices` Generated voice, only where every line reads back -> stage 4: the first staged talks

### V2 look (15)

From tools/inventory/v2-adds.json, from V2-BUILD.md sections 9 and 10.

- `horse_body` The horse's body, by Blender script and in code -> 2.7: the horse's body
- `turf` Dust and turf from hooves -> 4.9a: what a blow looks like
- `breath` Breath in cold air -> 4.9a: what a blow looks like
- `bushes` Bushes -> 4.8a: flowers, reeds and bushes
- `wet_ground` Wet ground after rain -> 4.8a: the ordinary weathers
- `morning_mist` Morning mist -> 4.8a: the ordinary weathers
- `prints` Prints of hoof and foot in mud and on the snow line -> 4.8a: the layers every place shares
- `grass_pressed` Grass pressed by hooves -> 2.10: the ground, the grass, the water and the light
- `night_layer` Night painted as a layer every place shares -> 4.8a: night
- `golden_sets` Nine cameras and a golden set at each place -> 4.8: the ground of the opening
- `column_dust` The dust of the camp's column -> 6.9: what moves in them
- `storm_sky` The storm as a thing in the sky -> 7.9: the ground and the clips
- `torchlight_sunrise` The gold, the torchlight and the sunrise -> 8.9: the ground and the clip
- `wall_trophies` Every trophy on the wall of your yurt -> 5.8a: inside the yurts
- `set_pieces` The set-piece clips: stones waking, moves, the host, the giant, the run, sunrise -> 6.9: the stones and the move up; then 7.4, 7.9 and 8.9
