# The inventory

Orders 0.4a and 9.4. Written by `tools/inventory/inventory.ts`; do not
edit it by hand. Owners live in `tools/inventory/owners.json` (part 1)
and `tools/inventory/v2-adds.json` (part 2), what became of each line
in `tools/inventory/states.json`. Part 1 is read from V1 as it shipped
(v1-control, c24e8d3, checked out at `.control/src`). Run it again with
`node tools/inventory/inventory.ts`.

Each line is one thing: its id, what it is, and after the arrow the
order that remakes or builds it, or "kept" with the reason, or
"retired" with what takes its place. "stage N" means no order names it,
and it goes to the stage whose chapters first use it. Part 1 is read
from V1's code and data; each kind names its source. Part 2 is what
the book adds that V1 never had: every motion a beat of section 10
asks for, and every thing the orders build. The harness of stages 0
and 1 is not a thing in the game and is not listed.

After "now" is what became of it (order 9.4), decided from the code and
the git log at 10c6945: **remade** (V2 has rebuilt it, with the commit),
**kept** (V1's version stands by decision, with the decision),
**retired** (removed, with the commit) or **short** (V2 owed it and fell
short of it or did not reach it, with the reason and a picture under
`docs/look/` where one exists).

Lines: 1087. Remade: 531. Kept: 209. Retired: 11.
Short: 336.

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

| Part | Kind                | Lines | Remade | Kept | Retired | Short |
|------|---------------------|-------|--------|------|---------|-------|
| 1    | enemy               |    35 |     30 |    0 |       0 |     5 |
| 1    | person              |    13 |     13 |    0 |       0 |     0 |
| 1    | rival rider         |     4 |      2 |    0 |       0 |     2 |
| 1    | animal              |    18 |     10 |    0 |       0 |     8 |
| 1    | plant               |    15 |      9 |    0 |       0 |     6 |
| 1    | prop                |    41 |      4 |    0 |       0 |    37 |
| 1    | building            |     9 |      4 |    0 |       0 |     5 |
| 1    | weather             |     4 |      2 |    0 |       0 |     2 |
| 1    | hour                |     4 |      3 |    0 |       0 |     1 |
| 1    | sky and water       |    13 |     11 |    0 |       0 |     2 |
| 1    | effect              |    31 |      3 |    0 |       0 |    28 |
| 1    | weapon              |    25 |      0 |    0 |       0 |    25 |
| 1    | worn                |    21 |      6 |    0 |       0 |    15 |
| 1    | tack                |    13 |     13 |    0 |       0 |     0 |
| 1    | food and drink      |     8 |      3 |    5 |       0 |     0 |
| 1    | material            |    17 |      1 |    0 |       0 |    16 |
| 1    | quest item          |     4 |      4 |    0 |       0 |     0 |
| 1    | trophy              |    14 |     14 |    0 |       0 |     0 |
| 1    | icon                |    64 |     22 |   42 |       0 |     0 |
| 1    | skill               |    10 |      4 |    6 |       0 |     0 |
| 1    | chapter             |    11 |      9 |    0 |       0 |     2 |
| 1    | side quest          |    13 |      3 |    0 |      10 |     0 |
| 1    | happening           |     5 |      5 |    0 |       0 |     0 |
| 1    | bounty              |    13 |     12 |    0 |       1 |     0 |
| 1    | race and match      |     5 |      5 |    0 |       0 |     0 |
| 1    | medal               |    12 |      0 |    9 |       0 |     3 |
| 1    | rank                |     3 |      0 |    3 |       0 |     0 |
| 1    | find                |     8 |      8 |    0 |       0 |     0 |
| 1    | place               |    48 |     32 |    0 |       0 |    16 |
| 1    | road                |    11 |     11 |    0 |       0 |     0 |
| 1    | barrow room         |     6 |      0 |    0 |       0 |     6 |
| 1    | screen              |    52 |     51 |    1 |       0 |     0 |
| 1    | setting             |    12 |     12 |    0 |       0 |     0 |
| 1    | sound effect        |   113 |      0 |  113 |       0 |     0 |
| 1    | ambient loop        |    16 |      0 |   16 |       0 |     0 |
| 1    | music state         |    11 |      3 |    0 |       0 |     8 |
| 1    | stinger             |    10 |      0 |   10 |       0 |     0 |
| 1    | button              |    25 |     23 |    0 |       0 |     2 |
| 1    | human motion        |    45 |      4 |    0 |       0 |    41 |
| 1    | four-legged motion  |    23 |     12 |    0 |       0 |    11 |
| 1    | enemy pose          |    18 |      0 |    0 |       0 |    18 |
| 1    | bird motion         |    14 |      0 |    0 |       0 |    14 |
| 1    | first-person motion |     4 |      1 |    0 |       0 |     3 |
| 2    | V2 motion           |    85 |     49 |    2 |       0 |    34 |
| 2    | V2 chapter          |    14 |     14 |    0 |       0 |     0 |
| 2    | V2 place            |    11 |     10 |    0 |       0 |     1 |
| 2    | V2 person           |     9 |      4 |    0 |       0 |     5 |
| 2    | V2 animal           |    11 |      9 |    0 |       0 |     2 |
| 2    | V2 verb             |    52 |     45 |    2 |       0 |     5 |
| 2    | V2 screen           |    17 |     16 |    0 |       0 |     1 |
| 2    | V2 setting          |    14 |     13 |    0 |       0 |     1 |
| 2    | V2 sound            |    18 |     17 |    0 |       0 |     1 |
| 2    | V2 look             |    15 |      5 |    0 |       0 |    10 |

## Part 1: what V1 has

### enemy (35)

From src/game/data/enemies.ts, ENEMIES.

- `wolf_yearling` Yearling Wolf (wolf, normal, level 1) -> 4.6a: the wolf in its five kinds. Now **remade**: a62cf00, the grey wolf and the yearling built in Blender by script (docs/look/beasts/wolf.jpg, yearling.jpg)
- `wolf` Steppe Wolf (wolf, normal, level 2) -> 4.6a: the wolf in its five kinds. Now **remade**: a62cf00, the grey wolf and the yearling built in Blender by script (docs/look/beasts/wolf.jpg, yearling.jpg)
- `wolf_hunter` Grey Hunter (wolf, normal, level 3) -> 4.6a: the wolf in its five kinds. Now **remade**: a62cf00, the grey wolf and the yearling built in Blender by script (docs/look/beasts/wolf.jpg, yearling.jpg)
- `wolf_rare` Kokzhal the Blue-Maned (wolf, rare, level 4) -> 4.6a: the wolf in its five kinds. Now **remade**: a62cf00, the grey wolf and the yearling built in Blender by script (docs/look/beasts/wolf.jpg, yearling.jpg)
- `grey_mother` The Grey Mother, Mother of the Pack (wolf, elite, level 4) -> 4.6a: the wolf in its five kinds. Now **remade**: a62cf00, the grey wolf and the yearling built in Blender by script (docs/look/beasts/wolf.jpg, yearling.jpg)
- `boar` Reed Boar (boar, normal, level 3) -> 4.6a: the boar in its three. Now **remade**: da4c6c4, the wild boar built in Blender by script (docs/look/beasts/boar.jpg)
- `boar_tusker` Old Tusker (boar, normal, level 5) -> 4.6a: the boar in its three. Now **remade**: da4c6c4, the wild boar built in Blender by script (docs/look/beasts/boar.jpg)
- `boar_rare` Kaban-Ata, Father of the Marsh (boar, rare, level 5) -> 4.6a: the boar in its three. Now **remade**: da4c6c4, the wild boar built in Blender by script (docs/look/beasts/boar.jpg)
- `raider` Horse Thief (raider, normal, level 4) -> 4.6a: the man in red on foot, as horse thief. Now **remade**: 45864ff, a built body each (raider, raider-hood, raider-helm) in its V1 look's cloth
- `raider_rider` Barymta Raider (raider, normal, level 5) -> 6.4a: the men in red who ride; 6.4b sets them on horses. Now **remade**: 45864ff, a built body each (raider, raider-hood, raider-helm) in its V1 look's cloth
- `raider_outrider` Raider Outrider (raider, normal, level 6) -> 6.4a: the men in red who ride; 6.4b sets them on horses. Now **remade**: 45864ff, a built body each (raider, raider-hood, raider-helm) in its V1 look's cloth
- `raider_robber` Grave Robber (raider, normal, level 6) -> 4.6a: the man in red on foot, as grave robber. Now **remade**: 45864ff, a built body each (raider, raider-hood, raider-helm) in its V1 look's cloth
- `raider_rare` Shora the Scarred (raider, rare, level 7) -> 6.4a: Shora, who stays a bounty. Now **remade**: 45864ff, a built body each (raider, raider-hood, raider-helm) in its V1 look's cloth
- `raider_bek` Karabas, Bek of the Stolen Herds (raider, elite, level 7) -> 6.4a: Karabas; 6.5 makes him the living leader. Now **remade**: 45864ff, a built body each (raider, raider-hood, raider-helm) in its V1 look's cloth
- `leopard` Crag Leopard (leopard, normal, level 6) -> 6.4a: the leopard in its four kinds. Now **remade**: aff32f4, the snow leopard built in Blender by script (docs/look/beasts/leopard.jpg)
- `leopard_snow` Snow Leopard (leopard, normal, level 7) -> 6.4a: the leopard in its four kinds. Now **remade**: aff32f4, the snow leopard built in Blender by script (docs/look/beasts/leopard.jpg)
- `leopard_rare` Smoke-on-the-Rocks (leopard, rare, level 8) -> 6.4a: the leopard in its four kinds. Now **remade**: aff32f4, the snow leopard built in Blender by script (docs/look/beasts/leopard.jpg)
- `ak_bars` Ak Bars, The White Leopard (leopard, elite, level 8) -> 6.4a: the leopard in its four kinds. Now **remade**: aff32f4, the snow leopard built in Blender by script (docs/look/beasts/leopard.jpg)
- `stone` Balbal Warrior (stone, normal, level 7) -> 6.4a: the stone warrior in its four. Now **short**: V1's stone warrior is drawn: the people room built people only (DECISIONS people 9: 'The stone warriors and the Storm Walker are not people: V1's stay') and 6.4a's balbal body was not built; picture: none
- `stone_spear` Balbal Spearman (stone, normal, level 8) -> 6.4a: the stone warrior in its four. Now **short**: V1's stone warrior is drawn: the people room built people only (DECISIONS people 9: 'The stone warriors and the Storm Walker are not people: V1's stay') and 6.4a's balbal body was not built; picture: none
- `stone_rare` Moss-Beard (stone, rare, level 9) -> 6.4a: the stone warrior in its four. Now **short**: V1's stone warrior is drawn: the people room built people only (DECISIONS people 9: 'The stone warriors and the Storm Walker are not people: V1's stay') and 6.4a's balbal body was not built; picture: none
- `stone_captain` Captain of the Watchers, First of the Balbals (stone, elite, level 7) -> 6.4a: the stone warrior in its four. Now **short**: V1's stone warrior is drawn: the people room built people only (DECISIONS people 9: 'The stone warriors and the Storm Walker are not people: V1's stay') and 6.4a's balbal body was not built; picture: none
- `ghost` Rider of the Host (ghostRider, normal, level 9) -> 7.0: the rider of the Host in its four kinds. Now **remade**: 2bbef59, the wight's built body in the Host's own cloth, seen through (docs/look/people/sheet-4.jpg)
- `ghost_lancer` Lancer of the Host (ghostRider, normal, level 10) -> 7.0: the rider of the Host in its four kinds. Now **remade**: 2bbef59, the wight's built body in the Host's own cloth, seen through (docs/look/people/sheet-4.jpg)
- `ghost_rare` The Rider Without a Face (ghostRider, rare, level 11) -> 7.0: the rider of the Host in its four kinds. Now **remade**: 2bbef59, the wight's built body in the Host's own cloth, seen through (docs/look/people/sheet-4.jpg)
- `ghost_bek` Kara Bek, Standard-Bearer of the Host (ghostRider, elite, level 10) -> 7.0: the rider of the Host in its four kinds. Now **remade**: 2bbef59, the wight's built body in the Host's own cloth, seen through (docs/look/people/sheet-4.jpg)
- `wight` Barrow Wight (wight, normal, level 12) -> 8.0: the wight in its six kinds. Now **remade**: 2bbef59 and b070376, the dead's built body, plated helmet and sunken grey face
- `wight_archer` Wight Archer (wightArcher, normal, level 12) -> 8.0: the wight in its six kinds. Now **remade**: 2bbef59 and b070376, the dead's built body, plated helmet and sunken grey face
- `wight_gilded` Gilded Wight (wight, normal, level 13) -> 8.0: the wight in its six kinds. Now **remade**: 2bbef59 and b070376, the dead's built body, plated helmet and sunken grey face
- `wight_archer_gilded` Gilded Bowman (wightArcher, normal, level 13) -> 8.0: the wight in its six kinds. Now **remade**: 2bbef59 and b070376, the dead's built body, plated helmet and sunken grey face
- `wight_rare` Tolagai, One of the Forty (wight, rare, level 14) -> 8.0: the wight in its six kinds. Now **remade**: 2bbef59 and b070376, the dead's built body, plated helmet and sunken grey face
- `wight_archer_rare` Zhebe, Archer of the Forty (wightArcher, rare, level 14) -> 8.0: the wight in its six kinds. Now **remade**: 2bbef59 and b070376, the dead's built body, plated helmet and sunken grey face
- `storm_walker` The Storm Walker, Who Walks Inside the Weather (giant, boss, level 12) -> 7.0: the Storm Walker; 7.7 the giant to pass under. Now **short**: V1's giant is drawn (DECISIONS people 9: 'V1's stay'); his stride for chapter 12 is a spec for Fable (DECISIONS 7.7); picture: none
- `tomb_guardian` The Guardian of the Vault, Keeper of the Golden Key (guardian, boss, level 13) -> 8.0: the Guardian; 8.3 a different kind in each phase. Now **remade**: 2bbef59, the wight's built body in the Guardian's gilded cloth
- `altyn_khan` Altyn Khan, The Sleeper in Gold (khan, boss, level 15) -> 8.0: Altyn Khan in each phase, on foot and mounted. Now **remade**: 2bbef59 and b070376, Altyn Khan's own built body and tall headdress

### person (13)

From src/game/data/npcs.ts, NPCS.

- `elder` Grandfather Sarybai, Aqsaqal of Aq Bulaq (at elder_yurt) -> 4.6: bodies, faces and human motion. Now **remade**: 45864ff, a built body and face each (src/play/people.ts BODY_OF), faces to round 5 (docs/look/people/face-round5.jpg)
- `smith` Temirkhan, Smith and Tack-Maker (at smith) -> 5.3a: the other nine people; 5.3 their days. Now **remade**: 45864ff, a built body and face each (src/play/people.ts BODY_OF), faces to round 5 (docs/look/people/face-round5.jpg)
- `healer` Apa Gulzhan, Healer (at healer_yurt) -> 5.3a: the other nine people; 5.3 their days. Now **remade**: 45864ff, a built body and face each (src/play/people.ts BODY_OF), faces to round 5 (docs/look/people/face-round5.jpg)
- `hunter` Erbol, Hunter of the Aul (at camp) -> 4.6: bodies, faces and human motion. Now **remade**: 45864ff, a built body and face each (src/play/people.ts BODY_OF), faces to round 5 (docs/look/people/face-round5.jpg)
- `bard` Saule, Akyn of the Dombra (at campfire) -> 5.3a: the other nine people; 5.3 their days. Now **remade**: 45864ff, a built body and face each (src/play/people.ts BODY_OF), faces to round 5 (docs/look/people/face-round5.jpg)
- `trader` Dauren, Travelling Trader (at ribbon_pole) -> 5.3a: the other nine people; 5.3 their days. Now **remade**: 45864ff, a built body and face each (src/play/people.ts BODY_OF), faces to round 5 (docs/look/people/face-round5.jpg)
- `shepherd` Marat, Shepherd (at corral) -> 2.9: Marat at the corner; 4.6 his face and motion. Now **remade**: 45864ff, a built body and face each (src/play/people.ts BODY_OF), faces to round 5 (docs/look/people/face-round5.jpg)
- `child_aruzhan` Aruzhan, Herder's Daughter (at ribbon_pole) -> 5.3a: the other nine people; 5.3 their days. Now **remade**: 45864ff, a built body and face each (src/play/people.ts BODY_OF), faces to round 5 (docs/look/people/face-round5.jpg)
- `child_timur` Timur, Herder's Son (at corral) -> 5.3a: the other nine people; 5.3 their days. Now **remade**: 45864ff, a built body and face each (src/play/people.ts BODY_OF), faces to round 5 (docs/look/people/face-round5.jpg)
- `kokpar_master` Batyr Nurlan, Master of the Kokpar (at kokpar_field) -> 5.3a: the other nine people; 5.3 their days. Now **remade**: 45864ff, a built body and face each (src/play/people.ts BODY_OF), faces to round 5 (docs/look/people/face-round5.jpg)
- `race_steward` Zhanibek, Steward of the Baiga (at race_valley) -> 5.3a: the other nine people; 5.3 their days. Now **remade**: 45864ff, a built body and face each (src/play/people.ts BODY_OF), faces to round 5 (docs/look/people/face-round5.jpg)
- `horsemaster` Kozhakhmet, Horse-Master of the Sky Meadow (at herd_yurt) -> 4.6: bodies, faces and human motion. Now **remade**: 45864ff, a built body and face each (src/play/people.ts BODY_OF), faces to round 5 (docs/look/people/face-round5.jpg)
- `eagle_hunter` Old Bakyt, Berkutchi, the Eagle Hunter (at eagle_hut) -> 5.3a: the other nine people; 5.3 their days. Now **remade**: 45864ff, a built body and face each (src/play/people.ts BODY_OF), faces to round 5 (docs/look/people/face-round5.jpg)

### rival rider (4)

From src/play/riding.ts, RIVAL_NAMES.

- `daulet` Daulet, a rival in the baiga and at kokpar -> 5.1: rivals are the valley's named riders (plan P4); 5.5 races them. Now **remade**: 37f009d, one of the valley's ten named riders (src/game/data/riders.ts), raced in 5.5 (fa8df38)
- `arman` Arman, a rival in the baiga and at kokpar -> 5.1: rivals are the valley's named riders (plan P4); 5.5 races them. Now **short**: only a name in V1's kokpar team (src/play/riding.ts); not one of the ten riders of 5.1; picture: none
- `yerlan` Yerlan, a rival in the baiga and at kokpar -> 5.1: rivals are the valley's named riders (plan P4); 5.5 races them. Now **short**: only a name in V1's kokpar team (src/play/riding.ts); not one of the ten riders of 5.1; picture: none
- `nurbol` Nurbol, a rival in the baiga and at kokpar -> 5.1: rivals are the valley's named riders (plan P4); 5.5 races them. Now **remade**: 37f009d, one of the valley's ten named riders (src/game/data/riders.ts), raced in 5.5 (fa8df38)

### animal (18)

From herd.ts HORSE_ROLE, critters.ts CRITTER, and by hand.

- `steed` The player's horse, ridden and named (src/actors/steed.ts, HORSE in quadruped.ts) -> 2.7: the horse's body; 2.8 and 2.8a his motion. Now **remade**: bce4022 and 95c8d97, the horse built in Blender on 58 bones (docs/look/horse/in-game.jpg)
- `wild_stallion` The wild stallion broken in mq_horse (src/play/riding.ts, herd index 0) -> 4.4: three stallions to choose from. Now **remade**: 4ea02ff and f39602f, three stallions to choose from, each in his own coat (docs/look/zone/coats1/board.jpg)
- `herd_mare` Wild herd: mare (src/game/ai/herd.ts HORSE_ROLE) -> 7.4: the herd at a run, on the one horse body. Now **remade**: 95c8d97, every horse wears the one built body (src/actors/horse-herd.ts); de696f6 runs the herd at its size
- `herd_stallion` Wild herd: stallion (src/game/ai/herd.ts HORSE_ROLE) -> 4.4: the stallions look back; 7.4 the run. Now **remade**: 95c8d97, every horse wears the one built body (src/actors/horse-herd.ts); de696f6 runs the herd at its size
- `herd_foal` Wild herd: foal (src/game/ai/herd.ts HORSE_ROLE) -> 5.13a: the foal. Now **short**: a foal is the one horse body drawn small; no foal's build (DECISIONS move down pass 1: 'foals at a foal's build' not done); picture: docs/look/zone/move-down1/board.jpg
- `herd_wild` Wild herd: wild (src/game/ai/herd.ts HORSE_ROLE) -> 7.4: the run at its size. Now **remade**: 95c8d97, every horse wears the one built body (src/actors/horse-herd.ts); de696f6 runs the herd at its size
- `sheep` Sheep (src/game/ai/critters.ts CRITTER; body in skyviews.ts) -> 2.9: the sheep. Now **remade**: 41f69b1, fat-tailed sheep in fleece built in Blender (docs/look/beasts/sheep.jpg)
- `deer` Deer (src/game/ai/critters.ts CRITTER; body in skyviews.ts) -> 5.13a: V1's deer, ibex, marmots and small birds. Now **remade**: 9e85d70 and eabb578, the maral stag and his hinds (docs/look/beasts/deer.jpg)
- `ibex` Ibex (src/game/ai/critters.ts CRITTER; body in skyviews.ts) -> 5.13a: V1's deer, ibex, marmots and small birds. Now **short**: the ibex is built (9dfc87e) but the valley's ibex still wear V1's block (src/play/skyviews.ts WORN); picture: docs/look/beasts/ibex.jpg
- `marmot` Marmot (src/game/ai/critters.ts CRITTER; body in skyviews.ts) -> 5.13a: V1's deer, ibex, marmots and small birds. Now **short**: V1's body is drawn (src/play/skyviews.ts, herons.ts, props.ts); 5.13a was not reached; picture: none
- `lost_lamb` Lost lamb, carried home in sq_lambs (placements.ts; the sheep frame, skyviews.ts:217) -> 5.13a: the lamb; 5.6 the snatch picks it up. Now **short**: V1's sheep frame is drawn; the built sheep has no lamb (DECISIONS zone 8, the sheep); picture: docs/look/beasts/sheep.jpg
- `small_birds` Small birds in flocks that burst from the grass (src/play/skylife.ts Birds) -> 5.13a: V1's deer, ibex, marmots and small birds. Now **short**: V1's body is drawn (src/play/skyviews.ts, herons.ts, props.ts); 5.13a was not reached; picture: none
- `heron` Grey heron of Heron Marsh (src/play/herons.ts) -> 5.13a: the heron. Now **short**: V1's body is drawn (src/play/skyviews.ts, herons.ts, props.ts); 5.13a was not reached; picture: none
- `eagle` Aqqanat, the golden eagle (src/play/skylife.ts Eagle; skyviews.ts buildEagle) -> 5.13a: the eagle's body and flight; 6.3 the guide. Now **short**: V1's body is drawn (src/play/skyviews.ts, herons.ts, props.ts); 5.13a was not reached; picture: none
- `eyrie_eagle` The eagle on her eyrie with two chicks, still (src/world/props.ts:993) -> 5.13a: the eagle; 6.9 the crags she nests on. Now **short**: V1's body is drawn (src/play/skyviews.ts, herons.ts, props.ts); 5.13a was not reached; picture: none
- `raider_horse` A raider's horse, under the men in red (src/play/actorviews.ts, mounts) -> 6.4b: the men in red ride the one horse. Now **remade**: 95c8d97, the one built horse body under every rider; the ten riders' own horses 37f009d
- `host_horse` A horse of the Host, under the ghost riders (src/play/actorviews.ts, mounts) -> 7.0: the Host on the one horse. Now **remade**: 95c8d97, the one built horse body under every rider; the ten riders' own horses 37f009d
- `rival_horse` A rival's horse in races and kokpar (src/play/ridingviews.ts) -> 5.1: each rider's horse in a coat of its own. Now **remade**: 95c8d97, the one built horse body under every rider; the ten riders' own horses 37f009d

### plant (15)

From by hand: src/world/flora.ts, grass.ts, placements.ts.

- `spruce` Schrenk spruce on the shady slopes (flora.ts:34 spruceGeo) -> 4.8a: the trees. Now **remade**: d2bf64f, built in Blender by script at three levels, the far one included (docs/look/trees/noon.jpg)
- `far_spruce` Spruce for the far hills (flora.ts:401 farSpruceGeo) -> 4.8a: the trees. Now **remade**: d2bf64f, built in Blender by script at three levels, the far one included (docs/look/trees/noon.jpg)
- `poplar` Poplar along the water (flora.ts:223 poplarGeo) -> 4.8a: the trees. Now **remade**: d2bf64f, built in Blender by script at three levels, the far one included (docs/look/trees/noon.jpg)
- `far_poplar` Poplar for the far plains (flora.ts:424 farPoplarGeo) -> 4.8a: the trees. Now **remade**: d2bf64f, built in Blender by script at three levels, the far one included (docs/look/trees/noon.jpg)
- `elm` The Wishing Elm, 16 m (flora.ts:349 elmGeo) -> 4.8a: the trees; 8.9b the elm's place. Now **remade**: d2bf64f, built in Blender by script at three levels, the far one included (docs/look/trees/noon.jpg)
- `reeds` Reed beds in the shallows and Heron Marsh (flora.ts:245 reedGeo) -> 4.8a: flowers, reeds and bushes. Now **short**: V1's reed geometry is drawn (src/world/flora.ts reedGeo); 4.8a's reeds were not built; picture: none
- `grass` Short grass blades in three bands of detail (grass.ts) -> 2.10: grass in clumps that take the wind. Now **remade**: 28a6cda and c790275, clumps that take the wind, the meadow lit as a soft mass (docs/look/zone/grass-pass1/)
- `tall_grass` Grass taller than a saddle, with seed heads (grass.ts:150) -> 2.10: grass in clumps that take the wind. Now **remade**: 28a6cda and c790275, clumps that take the wind, the meadow lit as a soft mass (docs/look/zone/grass-pass1/)
- `buttercup` Wildflower: buttercup (grass.ts:154) -> 4.8a: flowers, reeds and bushes. Now **short**: drifts made smaller and thicker (771adce), but each flower is still V1's one flat head on a stalk (DECISIONS ground cover pass 1); picture: docs/look/zone/ground-cover1/board.jpg
- `cranesbill` Wildflower: cranesbill violet (grass.ts:155) -> 4.8a: flowers, reeds and bushes. Now **short**: drifts made smaller and thicker (771adce), but each flower is still V1's one flat head on a stalk (DECISIONS ground cover pass 1); picture: docs/look/zone/ground-cover1/board.jpg
- `edelweiss` Wildflower: edelweiss (grass.ts:156) -> 4.8a: flowers, reeds and bushes. Now **short**: drifts made smaller and thicker (771adce), but each flower is still V1's one flat head on a stalk (DECISIONS ground cover pass 1); picture: docs/look/zone/ground-cover1/board.jpg
- `poppy` Wildflower: poppy (grass.ts:157) -> 4.8a: flowers, reeds and bushes. Now **short**: drifts made smaller and thicker (771adce), but each flower is still V1's one flat head on a stalk (DECISIONS ground cover pass 1); picture: docs/look/zone/ground-cover1/board.jpg
- `forgetmenot` Wildflower: forget-me-not (grass.ts:158) -> 4.8a: flowers, reeds and bushes. Now **short**: drifts made smaller and thicker (771adce), but each flower is still V1's one flat head on a stalk (DECISIONS ground cover pass 1); picture: docs/look/zone/ground-cover1/board.jpg
- `far_flowers` Wildflower drifts on the far hills (terrain.ts:114) -> 4.8a: flowers, reeds and bushes. Now **remade**: 67c0507, the far meadow in soft swaths (docs/look/zone/far-ground1/board.jpg)
- `snow_lotus` Snow lotus, gathered round the Lake of the Sleeping Sky (placements.ts) -> 8.6: the snow lotus on the climb; 5.12a gathering. Now **remade**: 09e23a0, a globe of pale bracts on the Snow Crag's crown (docs/look/zone/snow-crag1/board.jpg)

### prop (41)

From by hand: src/world/props.ts, barrow.ts, worldviews.ts, ridingviews.ts.

- `rocks` Boulders, crag blocks and talus (flora.ts:453 rockGeo) -> 4.8a: the rocks. Now **remade**: ccb5ac4, bedded stone built in Blender by script (docs/look/zone/rocks-pass1/)
- `ribbon_pole` The ribbon pole, heart of the aul (props.ts:497) -> 4.8a: the yurts and what stands round them. Now **short**: V1's painted build is drawn; the camp pass (acacef8) rebuilt the yurts, fences, cart, balbals and trough only (DECISIONS zone 10); picture: docs/look/zone/props-pass1/desktop-noon.jpg
- `campfire` Camp fire: stone ring, logs, kazan on a tripod, seats (props.ts:519) -> 4.8a: the yurts and what stands round them. Now **short**: V1's painted build is drawn; the camp pass (acacef8) rebuilt the yurts, fences, cart, balbals and trough only (DECISIONS zone 10); picture: docs/look/zone/props-pass1/desktop-noon.jpg
- `bounty_board` Roofed notice board with pinned hides (props.ts:551) -> 4.8a: what stands round the yurts; 5.7 the board's jobs. Now **short**: V1's painted build is drawn; the camp pass (acacef8) rebuilt the yurts, fences, cart, balbals and trough only (DECISIONS zone 10); picture: docs/look/zone/props-pass1/desktop-noon.jpg
- `forge` The smith's awning, anvil, forge and rack of blades (props.ts:567) -> 4.8a: the yurts and what stands round them. Now **short**: V1's painted build is drawn; the camp pass (acacef8) rebuilt the yurts, fences, cart, balbals and trough only (DECISIONS zone 10); picture: docs/look/zone/props-pass1/desktop-noon.jpg
- `corral` Corral fence ring with its gate (props.ts:612, fenceRing) -> 3.2: the corral's gate as a second gate. Now **remade**: acacef8, the camp kit built in Blender: posts, rails, hurdles and balbals (docs/look/zone/props-pass1/)
- `hitching_rail` Hitching rail and saddles by the corral gate (props.ts:623) -> 4.8a: the yurts and what stands round them. Now **remade**: acacef8, posts, rail and lashing from the camp kit; the saddles on it are V1's (DECISIONS zone 10)
- `camp_clutter` Two-wheeled cart, drying line, churn, pails, wood pile (props.ts:636) -> 4.8a: the yurts and what stands round them. Now **short**: the cart is the kit's arba (acacef8), but the drying line, churn and pails are V1's painted builds (DECISIONS zone 10); picture: docs/look/zone/props-pass1/desktop-noon.jpg
- `elder_standard` The elder's standard by his door (props.ts:488) -> 4.8a: the yurts and what stands round them. Now **short**: V1's painted build is drawn; the camp pass (acacef8) rebuilt the yurts, fences, cart, balbals and trough only (DECISIONS zone 10); picture: docs/look/zone/props-pass1/desktop-noon.jpg
- `flag_lines` Flag lines strung through the camp (props.ts:397) -> 4.8a: the yurts and what stands round them. Now **short**: V1's painted build is drawn; the camp pass (acacef8) rebuilt the yurts, fences, cart, balbals and trough only (DECISIONS zone 10); picture: docs/look/zone/props-pass1/desktop-noon.jpg
- `balbals` Balbal stone figures with cups (props.ts:450) -> 6.9: the Field of Kings. Now **remade**: acacef8, the camp kit built in Blender: posts, rails, hurdles and balbals (docs/look/zone/props-pass1/)
- `crossroads` Crossroads cairn and signpost (props.ts:892) -> 5.13: the crossroads. Now **short**: V1's build is drawn (src/world/props.ts, src/play/ridingviews.ts); its order's look was not reached; picture: none
- `pass_shrine` Shrine of the Pass (props.ts:902) -> 8.9b: the shrine. Now **short**: V1's build is drawn (src/world/props.ts, src/play/ridingviews.ts); its order's look was not reached; picture: none
- `nine_tails` Cairn of the Nine Tails (props.ts:914) -> 8.9b: the cairn. Now **short**: V1's build is drawn (src/world/props.ts, src/play/ridingviews.ts); its order's look was not reached; picture: none
- `den` Den of the Grey Mother: tor, slab, bones, snag (props.ts:916) -> 8.9b: any other named place (the den). Now **short**: V1's build is drawn (src/world/props.ts, src/play/ridingviews.ts); its order's look was not reached; picture: none
- `eyrie` The eyrie on the Leopard Crags (props.ts:993) -> 6.9: the crags. Now **short**: V1's build is drawn (src/world/props.ts, src/play/ridingviews.ts); its order's look was not reached; picture: none
- `eagle_rock` Eagle Rock, its prow and ribbon staff (props.ts:1046) -> 7.9: Eagle Rock. Now **short**: V1's build is drawn (src/world/props.ts, src/play/ridingviews.ts); its order's look was not reached; picture: none
- `rim_cairn` The Rim of the Sky's cairn (props.ts:1094) -> 4.8: the Rim. Now **short**: V1's build is drawn (src/world/props.ts, src/play/ridingviews.ts); its order's look was not reached; picture: none
- `ledge_cairn` Hunter's cairn on the goat track to Lotus Ledge (props.ts:1100) -> 8.6: the climb to the snow line. Now **short**: V1's build is drawn (src/world/props.ts, src/play/ridingviews.ts); its order's look was not reached; picture: none
- `tengri_table` Tengri's Table: ring of stones, sky poles, ovoo, slab (props.ts:1104) -> 7.9: Tengri's Table. Now **short**: V1's build is drawn (src/world/props.ts, src/play/ridingviews.ts); its order's look was not reached; picture: none
- `herd_rail` The horse-master's rail and saddle racks (props.ts:1170) -> 6.9: the high camp. Now **short**: V1's build is drawn (src/world/props.ts, src/play/ridingviews.ts); its order's look was not reached; picture: none
- `eagle_perch` The eagle hunter's T perch and hide frame (props.ts:1219) -> 6.9: the Snow Lotus valley. Now **short**: V1's build is drawn (src/world/props.ts, src/play/ridingviews.ts); its order's look was not reached; picture: none
- `elm_ribbons` Ribbons on stakes round the Wishing Elm (props.ts:1236) -> 8.9b: the elm. Now **short**: V1's build is drawn (src/world/props.ts, src/play/ridingviews.ts); its order's look was not reached; picture: none
- `race_posts` A start gate at each race course (props.ts:1247) -> 5.5: three routes. Now **short**: V1's build is drawn (src/world/props.ts, src/play/ridingviews.ts); its order's look was not reached; picture: none
- `kokpar_flags` Pennants round the kokpar field (props.ts:1268) -> 5.13: the kokpar field. Now **short**: V1's build is drawn (src/world/props.ts, src/play/ridingviews.ts); its order's look was not reached; picture: none
- `mound_kerbs` Kerbs, ring and stele of the Golden Mound (props.ts:810) -> 8.9: the Golden Mound. Now **short**: V1's build is drawn (src/world/props.ts, src/play/ridingviews.ts); its order's look was not reached; picture: none
- `mound_balbals` Balbal line up the Golden Mound's flank (props.ts:832) -> 8.9: the Golden Mound. Now **short**: V1's build is drawn (src/world/props.ts, src/play/ridingviews.ts); its order's look was not reached; picture: none
- `lesser_mounds` Lesser mounds, a stele each (props.ts:842) -> 6.9: the Field of Kings; 6.5 shows one dug open. Now **short**: V1's build is drawn (src/world/props.ts, src/play/ridingviews.ts); its order's look was not reached; picture: none
- `watcher_circle` Circle of the Watchers and its kerb (props.ts:855) -> 6.9: the circle; 6.1a its puzzle of shadows. Now **short**: the Watchers are stand-ins built in code (b0f5954), the kerb is V1's; picture: docs/look/zone/puzzles1/board.jpg
- `barrow_jars` Antechamber: offering jars and the first balbals (barrow.ts:497) -> 8.9: the barrow room by room; 8.3 its play. Now **short**: src/world/barrow.ts is V1's, untouched since c24e8d3: 8.9's barrow was not reached; picture: docs/look/zone/grille1/board.jpg
- `barrow_shields` Hall of the Forty: shields and spears on the walls (barrow.ts:509) -> 8.9: the barrow room by room; 8.3 its play. Now **short**: src/world/barrow.ts is V1's, untouched since c24e8d3: 8.9's barrow was not reached; picture: docs/look/zone/grille1/board.jpg
- `barrow_bones` Ossuary: shelves of skulls, heaps of bones (barrow.ts:529) -> 8.9: the barrow room by room; 8.3 its play. Now **short**: src/world/barrow.ts is V1's, untouched since c24e8d3: 8.9's barrow was not reached; picture: docs/look/zone/grille1/board.jpg
- `barrow_span` The chasm's broken span, rubble and braziers (barrow.ts:315, 550) -> 8.9: the barrow room by room; 8.3 its play. Now **short**: src/world/barrow.ts is V1's, untouched since c24e8d3: 8.9's barrow was not reached; picture: docs/look/zone/grille1/board.jpg
- `barrow_vault` Guardian's vault: stone warriors, fire bowls (barrow.ts:573) -> 8.9: the barrow room by room; 8.3 its play. Now **short**: src/world/barrow.ts is V1's, untouched since c24e8d3: 8.9's barrow was not reached; picture: docs/look/zone/grille1/board.jpg
- `barrow_gold` Sleeper's chamber: gold heaps, bier, sun wheel (barrow.ts:602) -> 8.9: the barrow room by room; 8.3 its play. Now **short**: src/world/barrow.ts is V1's, untouched since c24e8d3: 8.9's barrow was not reached; picture: docs/look/zone/grille1/board.jpg
- `barrow_horse` A horse laid out with its tack on a bier (barrow.ts:462) -> 8.9: the barrow room by room; 8.3 its play. Now **short**: src/world/barrow.ts is V1's, untouched since c24e8d3: 8.9's barrow was not reached; picture: docs/look/zone/grille1/board.jpg
- `gold_door` The gold door that sinks into the floor (barrow.ts:667) -> 8.9: the barrow room by room; 8.3 its play. Now **short**: src/world/barrow.ts is V1's, untouched since c24e8d3: 8.9's barrow was not reached; picture: docs/look/zone/grille1/board.jpg
- `butts` The camp's archery butts (worldviews.ts; placements.ts) -> 4.5: five arrows in the butts. Now **short**: V1's straw butts, made solid (00ba803); only the long lane's marks are new (7becfc0); picture: docs/look/zone/lane-marks1/board.jpg
- `pickup_models` Lamb, ribbon, petroglyph stone, hoard, lotus, feather (worldviews.ts) -> 5.9: every find given its meaning. Now **short**: V1's pickups are drawn; only the new finds and herbs got bodies (c0d4ebe); picture: docs/look/zone/finds1/board.jpg
- `kokpar_goat` The kokpar goat carcass (ridingviews.ts) -> 5.6: the snatch and the carry. Now **short**: V1's build is drawn (src/world/props.ts, src/play/ridingviews.ts); its order's look was not reached; picture: none
- `kazans` The kokpar goals, the kazans (ridingviews.ts) -> 5.6: the line to the goal. Now **short**: V1's build is drawn (src/world/props.ts, src/play/ridingviews.ts); its order's look was not reached; picture: none

### building (9)

From by hand: src/world/props.ts, barrow.ts.

- `elder_yurt` The elder's yurt, blue and ochre (props.ts:482) -> 4.8a: the yurts; 5.8a they can be entered. Now **remade**: acacef8, felt yurts built in Blender, the lattice through the felt (docs/look/zone/props-pass1/)
- `healer_yurt` The healer's yurt, green and red (props.ts:484) -> 4.8a: the yurts; 5.8a they can be entered. Now **remade**: acacef8, felt yurts built in Blender, the lattice through the felt (docs/look/zone/props-pass1/)
- `camp_yurts` Five more yurts of the aul (props.ts:485) -> 4.8a: the yurts; 3.5 strikes and moves one. Now **remade**: acacef8, felt yurts built in Blender, the lattice through the felt (docs/look/zone/props-pass1/)
- `herd_yurt` The horse-master's yurt on the plateau (props.ts:1172) -> 6.9: the high camp round it; 6.4 its site. Now **remade**: acacef8, felt yurts built in Blender, the lattice through the felt (docs/look/zone/props-pass1/)
- `eagle_hut` The eagle hunter's hut of stone and sod (props.ts:1190) -> 6.9: the Snow Lotus valley. Now **short**: V1's build is drawn (src/world/props.ts); its order's look was not reached; picture: none
- `bridge` Künes Bridge, deck, rails, horse-tail posts (props.ts:676) -> 2.10: the corner's ground (camera D on the deck). Now **short**: still V1's painted build (DECISIONS zone 10, the camp pass); picture: none
- `barrow_door` Door of the Barrow of the Forty and its walls (props.ts:778) -> 8.9: the barrow; 8.1 the fight at its door. Now **short**: V1's barrow and door (src/world/barrow.ts untouched since c24e8d3; only the grille 01d392f is new): 8.9 was not reached; picture: docs/look/zone/grille1/board.jpg
- `road_gates` The four road gates (props.ts:1282) -> 8.9b: the four gates. Now **short**: V1's build is drawn (src/world/props.ts); its order's look was not reached; picture: none
- `barrow` The barrow's rooms, stairs and passages (barrow.ts:303) -> 8.9: the barrow room by room. Now **short**: V1's barrow and door (src/world/barrow.ts untouched since c24e8d3; only the grille 01d392f is new): 8.9 was not reached; picture: docs/look/zone/grille1/board.jpg

### weather (4)

From src/play/skylife-types.ts, type WeatherKind.

- `clear` Weather: clear (skylife.ts Weather) -> 4.8a: the ordinary weathers. Now **remade**: baa254d, a clear day is blue sky with separate cumulus (docs/look/zone/light-pass1/)
- `breeze` Weather: breeze (skylife.ts Weather) -> 4.8a: the ordinary weathers. Now **remade**: 83ae3a4, the one wind (2.1f) moves grass, trees, cloth and mane
- `rain` Weather: rain (skylife.ts Weather) -> 4.8a: the ordinary weathers. Now **short**: V1's rain, moved by the one wind (80e1f9c); 4.8a's ordinary weathers were not built; picture: none
- `storm` Weather: storm (skylife.ts Weather) -> 7.9: the storm as a thing in the sky; 7.6 when it comes. Now **short**: V1's storm cell and darkness; 7.9's storm as a thing in the sky was not built (7.6 brings it on the move down, faf3548); picture: none

### hour (4)

From src/game/contract.ts, type TimePhase.

- `dawn` Time of day: dawn (sky.ts palette keys) -> 4.8a: the sky; 2.10 the light. Now **remade**: baa254d and 257ed1b, the valley's light pass 1 and the evening's air (docs/look/zone/light-pass1/)
- `day` Time of day: day (sky.ts palette keys) -> 4.8a: the sky; 2.10 the light. Now **remade**: baa254d and 257ed1b, the valley's light pass 1 and the evening's air (docs/look/zone/light-pass1/)
- `dusk` Time of day: dusk (sky.ts palette keys) -> 4.8a: the sky; 2.10 the light. Now **remade**: baa254d and 257ed1b, the valley's light pass 1 and the evening's air (docs/look/zone/light-pass1/)
- `night` Time of day: night (sky.ts palette keys) -> 4.8a: night. Now **short**: V1's night palette, moon and stars; 4.8a's night was not reached (DECISIONS 4.8a, the valley's light pass 1); picture: none

### sky and water (13)

From by hand: src/world/sky.ts, water.ts, terrain.ts.

- `sky_dome` Sky dome and the time-of-day palette (sky.ts) -> 4.8a: the sky and its clouds. Now **remade**: baa254d, the valley's light pass 1: blue sky, separate cumulus, banks of cloud behind the ranges (docs/look/zone/light-pass1/)
- `sun` The sun (sky.ts) -> 4.8a: the sky and its clouds. Now **remade**: baa254d, the valley's light pass 1: blue sky, separate cumulus, banks of cloud behind the ranges (docs/look/zone/light-pass1/)
- `moon` The moon (sky.ts) -> 4.8a: the sky and its clouds. Now **short**: V1's; 4.8a's night was not reached; picture: none
- `stars` Stars and the Milky Way (sky.ts) -> 4.8a: the sky and its clouds. Now **short**: V1's; 4.8a's night was not reached; picture: none
- `clouds` Painted clouds (sky.ts) -> 4.8a: the sky and its clouds. Now **remade**: baa254d, the valley's light pass 1: blue sky, separate cumulus, banks of cloud behind the ranges (docs/look/zone/light-pass1/)
- `cloud_shadow` Cloud shadows on the ground (gfx/globals.ts:95) -> 4.8a: cloud shadows crossing the valley. Now **remade**: baa254d, the valley's light pass 1: blue sky, separate cumulus, banks of cloud behind the ranges (docs/look/zone/light-pass1/)
- `haze` Fog and distance haze (sky.ts fog keys) -> 2.10: the light. Now **remade**: ea839f1 and 257ed1b, clear near the eye, blue-grey and gold far off
- `far_ranges` The far steppe and ranges beyond the zone (terrain.ts far field) -> 4.8a: the far steppe and the ranges, to twenty kilometres. Now **remade**: e4bbfac and 67c0507, the ranges' own paint and the far ground (docs/look/zone/ranges-pass1/)
- `river` The Künes river in its braids (water.ts, layout.ts RIVER) -> 2.10: the water. Now **remade**: c2d267f and 087778f, real water lit by the one light (docs/look/zone/water-pass1/)
- `stream` The stream (water.ts, layout.ts STREAM) -> 5.13: the valley floor. Now **remade**: c2d267f and 087778f, real water lit by the one light (docs/look/zone/water-pass1/)
- `lake` Lake of the Sleeping Sky (water.ts, layout.ts LAKE) -> 6.9: the lake. Now **remade**: c2d267f and 087778f, real water lit by the one light (docs/look/zone/water-pass1/)
- `tarn` Mirror Tarn (water.ts, layout.ts TARN) -> 7.9: the tarn. Now **remade**: c2d267f and 087778f, real water lit by the one light (docs/look/zone/water-pass1/)
- `waterfall` Veil of the Snow Maiden, the falling water (water.ts) -> 7.9: the fall. Now **remade**: c2d267f and 087778f, real water lit by the one light (docs/look/zone/water-pass1/)

### effect (31)

From src/gfx/fx.ts methods and HitMaterial, and by hand.

- `fx_hit` Hit burst (one per kind of body, below) (fx.ts hit) -> 4.9a: the mark of a hit on each kind of body. Now **short**: pass 1 of what a blow looks like throws riders and brings beasts down (DECISIONS 4.9a), but the hit's flash, shake and punch are V1's; picture: docs/look/zone/blows1/board.jpg
- `fx_dust` Dust kicked up by feet and hooves (fx.ts dust) -> 4.9a: dust and turf from hooves. Now **short**: V1's effect is drawn (src/gfx/fx.ts, props.ts, skyviews.ts, worldviews.ts, ridingviews.ts), moved by the one wind where it drifts (80e1f9c); its order's look was not built; picture: none
- `fx_cuttings` Grass cuttings thrown by a blade (fx.ts cuttings) -> 4.9a: a blade's path. Now **short**: V1's effect is drawn (src/gfx/fx.ts, props.ts, skyviews.ts, worldviews.ts, ridingviews.ts), moved by the one wind where it drifts (80e1f9c); its order's look was not built; picture: none
- `fx_splash` Splash in water (fx.ts splash) -> 4.9a: spray at the ford. Now **short**: V1's effect is drawn (src/gfx/fx.ts, props.ts, skyviews.ts, worldviews.ts, ridingviews.ts), moved by the one wind where it drifts (80e1f9c); its order's look was not built; picture: none
- `fx_shock` Shockwave ring on the ground (slams, landings) (fx.ts shock) -> 4.9a: what a blow looks like. Now **short**: V1's effect is drawn (src/gfx/fx.ts, props.ts, skyviews.ts, worldviews.ts, ridingviews.ts), moved by the one wind where it drifts (80e1f9c); its order's look was not built; picture: none
- `fx_death` Burst when an enemy dies (fx.ts death) -> 4.9a: what a blow looks like. Now **short**: pass 1 of what a blow looks like throws riders and brings beasts down (DECISIONS 4.9a), but the hit's flash, shake and punch are V1's; picture: docs/look/zone/blows1/board.jpg
- `fx_wake` Streak behind an arrow or javelin in flight (fx.ts wake) -> 4.9a: an arrow in flight. Now **short**: V1's effect is drawn (src/gfx/fx.ts, props.ts, skyviews.ts, worldviews.ts, ridingviews.ts), moved by the one wind where it drifts (80e1f9c); its order's look was not built; picture: none
- `fx_sparkle` Sparkle on loot and pickups (fx.ts sparkle) -> 5.11a: a drop lies in the world as the thing it is. Now **short**: V1's effect is drawn (src/gfx/fx.ts, props.ts, skyviews.ts, worldviews.ts, ridingviews.ts), moved by the one wind where it drifts (80e1f9c); its order's look was not built; picture: none
- `fx_fountain` Fountain of light (level up, gold) (fx.ts fountain) -> stage 4: level-up light, first met in chapter 1. Now **short**: V1's effect is drawn (src/gfx/fx.ts, props.ts, skyviews.ts, worldviews.ts, ridingviews.ts), moved by the one wind where it drifts (80e1f9c); its order's look was not built; picture: none
- `fx_erupt` Earth erupting (stones waking, the mound bursting) (fx.ts erupt) -> 6.9: the stones as they wake; 8.9 the mound. Now **short**: V1's effect is drawn (src/gfx/fx.ts, props.ts, skyviews.ts, worldviews.ts, ridingviews.ts), moved by the one wind where it drifts (80e1f9c); its order's look was not built; picture: none
- `fx_arc` A blade's arc (fx.ts arc) -> 4.9a: a blade's path. Now **short**: pass 1 of what a blow looks like throws riders and brings beasts down (DECISIONS 4.9a), but the hit's flash, shake and punch are V1's; picture: docs/look/zone/blows1/board.jpg
- `fx_telegraphs` Ground warnings before a blow lands (fx.ts telegraphs) -> 4.9: windups that show above the grass. Now **remade**: 9ef50b4, fair first: a windup of 0.7 s below level 4, a wolf lifts its head and the grass parts
- `hit_flesh` Hit mark on flesh (fx.ts HitMaterial) -> 4.9a: the mark of a hit on each kind of body. Now **short**: pass 1 of what a blow looks like throws riders and brings beasts down (DECISIONS 4.9a), but the hit's flash, shake and punch are V1's; picture: docs/look/zone/blows1/board.jpg
- `hit_stone` Hit mark on stone (fx.ts HitMaterial) -> 4.9a: the mark of a hit on each kind of body. Now **short**: pass 1 of what a blow looks like throws riders and brings beasts down (DECISIONS 4.9a), but the hit's flash, shake and punch are V1's; picture: docs/look/zone/blows1/board.jpg
- `hit_bone` Hit mark on bone (fx.ts HitMaterial) -> 4.9a: the mark of a hit on each kind of body. Now **short**: pass 1 of what a blow looks like throws riders and brings beasts down (DECISIONS 4.9a), but the hit's flash, shake and punch are V1's; picture: docs/look/zone/blows1/board.jpg
- `hit_ghost` Hit mark on ghost (fx.ts HitMaterial) -> 4.9a: the mark of a hit on each kind of body. Now **short**: pass 1 of what a blow looks like throws riders and brings beasts down (DECISIONS 4.9a), but the hit's flash, shake and punch are V1's; picture: docs/look/zone/blows1/board.jpg
- `hit_armor` Hit mark on armor (fx.ts HitMaterial) -> 4.9a: the mark of a hit on each kind of body. Now **short**: pass 1 of what a blow looks like throws riders and brings beasts down (DECISIONS 4.9a), but the hit's flash, shake and punch are V1's; picture: docs/look/zone/blows1/board.jpg
- `hit_gold` Hit mark on gold (fx.ts HitMaterial) -> 4.9a: the mark of a hit on each kind of body. Now **short**: pass 1 of what a blow looks like throws riders and brings beasts down (DECISIONS 4.9a), but the hit's flash, shake and punch are V1's; picture: docs/look/zone/blows1/board.jpg
- `fire_smoke` Camp fires and the smoke that rises (props.ts FireSpot) -> 4.8a: what stands round the yurts. Now **short**: V1's effect is drawn (src/gfx/fx.ts, props.ts, skyviews.ts, worldviews.ts, ridingviews.ts), moved by the one wind where it drifts (80e1f9c); its order's look was not built; picture: none
- `yurt_glow` Hearth and lantern light in the yurts after dark (props.ts:322) -> 4.8a: night. Now **short**: V1's effect is drawn (src/gfx/fx.ts, props.ts, skyviews.ts, worldviews.ts, ridingviews.ts), moved by the one wind where it drifts (80e1f9c); its order's look was not built; picture: none
- `torches` Barrow torches and fire bowls, baked light (barrow.ts:219) -> 8.9: the torchlight. Now **short**: the barrow's light is V1's (src/world/barrow.ts untouched): 8.9 was not reached; picture: none
- `rider_lamp` The lamp that follows the rider underground (barrow.ts:103) -> 8.9: the torchlight. Now **short**: the barrow's light is V1's (src/world/barrow.ts untouched): 8.9 was not reached; picture: none
- `rain_fx` Rain falling (skyviews.ts RAIN) -> 4.8a: rain. Now **short**: V1's effect is drawn (src/gfx/fx.ts, props.ts, skyviews.ts, worldviews.ts, ridingviews.ts), moved by the one wind where it drifts (80e1f9c); its order's look was not built; picture: none
- `lightning` Lightning bolts, warned before they strike (skyviews.ts) -> 7.9: the storm, its cloud, its rain and its lightning. Now **short**: V1's effect is drawn (src/gfx/fx.ts, props.ts, skyviews.ts, worldviews.ts, ridingviews.ts), moved by the one wind where it drifts (80e1f9c); its order's look was not built; picture: none
- `storm_cell` The storm cell's dark cloud (skylife.ts Weather) -> 7.9: the storm, its cloud, its rain and its lightning. Now **short**: V1's effect is drawn (src/gfx/fx.ts, props.ts, skyviews.ts, worldviews.ts, ridingviews.ts), moved by the one wind where it drifts (80e1f9c); its order's look was not built; picture: none
- `fall_mist` Spray and mist where the waterfall strikes its pool (worldviews.ts:336) -> 7.9: the fall. Now **short**: the fall's sheet is remade (c2d267f), its spray and mist are V1's; picture: docs/look/zone/water-pass1/desktop-noon.jpg
- `pickup_beam` A beam of light over each pickup (worldviews.ts BEAM) -> 5.9: every find given its meaning. Now **short**: V1's effect is drawn (src/gfx/fx.ts, props.ts, skyviews.ts, worldviews.ts, ridingviews.ts), moved by the one wind where it drifts (80e1f9c); its order's look was not built; picture: none
- `race_gates` Race gates of light (ridingviews.ts) -> 5.5: the races. Now **short**: V1's effect is drawn (src/gfx/fx.ts, props.ts, skyviews.ts, worldviews.ts, ridingviews.ts), moved by the one wind where it drifts (80e1f9c); its order's look was not built; picture: none
- `cloth_wind` Cloth, banners and ribbons moving in the wind (props.ts:152) -> 2.1f: one wind moves it. Now **remade**: 83ae3a4, cloth, banners and ribbons read the one wind
- `gold_glint` Gold catching the flames (barrow.ts:111) -> 8.9: the gold. Now **short**: the barrow's light is V1's (src/world/barrow.ts untouched): 8.9 was not reached; picture: none
- `bloom` Bloom on bright light (core/engine.ts) -> 2.10: the light. Now **remade**: ebc77d7, the post stack (docs/look/zone/post-pass1/)

### weapon (25)

From src/game/data/items.ts, ITEMS (kind 'weapon').

- `sabre_iron` Iron Kylysh (sabre, level 1). Icon: sabre -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon. Now **short**: its icon is drawn new (1558785), but in the hand and on the saddle it is V1's mesh for its class (src/actors/gear.ts): 5.11a was not reached; picture: none
- `sabre_steppe` Steppe Kylysh (sabre, level 4). Icon: sabre -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon. Now **short**: its icon is drawn new (1558785), but in the hand and on the saddle it is V1's mesh for its class (src/actors/gear.ts): 5.11a was not reached; picture: none
- `sabre_damask` Damascened Sabre (sabre, level 7). Icon: sabre -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon. Now **short**: its icon is drawn new (1558785), but in the hand and on the saddle it is V1's mesh for its class (src/actors/gear.ts): 5.11a was not reached; picture: none
- `sabre_moon` Crescent of the Batyr (sabre, level 10). Icon: sabre -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon. Now **short**: its icon is drawn new (1558785), but in the hand and on the saddle it is V1's mesh for its class (src/actors/gear.ts): 5.11a was not reached; picture: none
- `sabre_barrow` Barrow-Blade (sabre, level 13). Icon: sabre -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon. Now **short**: its icon is drawn new (1558785), but in the hand and on the saddle it is V1's mesh for its class (src/actors/gear.ts): 5.11a was not reached; picture: none
- `sabre_dawn` Tan Shyrak, Blade of Dawn (sabre, level 15). Icon: sabre -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon. Now **short**: its icon is drawn new (1558785), but in the hand and on the saddle it is V1's mesh for its class (src/actors/gear.ts): 5.11a was not reached; picture: none
- `spear_boar` Boar Spear (spear, level 2). Icon: spear -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon. Now **short**: its icon is drawn new (1558785), but in the hand and on the saddle it is V1's mesh for its class (src/actors/gear.ts): 5.11a was not reached; picture: none
- `spear_courier` Courier's Naiza (spear, level 5). Icon: spear -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon. Now **short**: its icon is drawn new (1558785), but in the hand and on the saddle it is V1's mesh for its class (src/actors/gear.ts): 5.11a was not reached; picture: none
- `spear_red` Red-Tasseled Naiza (spear, level 8). Icon: spear -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon. Now **short**: its icon is drawn new (1558785), but in the hand and on the saddle it is V1's mesh for its class (src/actors/gear.ts): 5.11a was not reached; picture: none
- `spear_bek` Kara Bek's Pale Lance (spear, level 11). Icon: spear -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon. Now **short**: its icon is drawn new (1558785), but in the hand and on the saddle it is V1's mesh for its class (src/actors/gear.ts): 5.11a was not reached; picture: none
- `spear_forty` Lance of the Forty (spear, level 14). Icon: spear -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon. Now **short**: its icon is drawn new (1558785), but in the hand and on the saddle it is V1's mesh for its class (src/actors/gear.ts): 5.11a was not reached; picture: none
- `axe_wood` Woodcutter's Aybalta (axe, level 2). Icon: axe -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon. Now **short**: its icon is drawn new (1558785), but in the hand and on the saddle it is V1's mesh for its class (src/actors/gear.ts): 5.11a was not reached; picture: none
- `axe_bronze` Bronze Aybalta (axe, level 5). Icon: axe -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon. Now **short**: its icon is drawn new (1558785), but in the hand and on the saddle it is V1's mesh for its class (src/actors/gear.ts): 5.11a was not reached; picture: none
- `axe_sagaris` Saka Sagaris (axe, level 8). Icon: axe -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon. Now **short**: its icon is drawn new (1558785), but in the hand and on the saddle it is V1's mesh for its class (src/actors/gear.ts): 5.11a was not reached; picture: none
- `axe_watcher` Axe of the Watchers (axe, level 9). Icon: axe -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon. Now **short**: its icon is drawn new (1558785), but in the hand and on the saddle it is V1's mesh for its class (src/actors/gear.ts): 5.11a was not reached; picture: none
- `axe_kings` Axe of the Barrow Kings (axe, level 13). Icon: axe -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon. Now **short**: its icon is drawn new (1558785), but in the hand and on the saddle it is V1's mesh for its class (src/actors/gear.ts): 5.11a was not reached; picture: none
- `bow_recurve` Hunter's Recurve (bow, level 2). Icon: bow -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon. Now **short**: its icon is drawn new (1558785), but in the hand and on the saddle it is V1's mesh for its class (src/actors/gear.ts): 5.11a was not reached; picture: none
- `bow_sinew` Horn-and-Sinew Bow (bow, level 5). Icon: bow -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon. Now **short**: its icon is drawn new (1558785), but in the hand and on the saddle it is V1's mesh for its class (src/actors/gear.ts): 5.11a was not reached; picture: none
- `bow_birch` Birch-Bark Bow (bow, level 8). Icon: bow -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon. Now **short**: its icon is drawn new (1558785), but in the hand and on the saddle it is V1's mesh for its class (src/actors/gear.ts): 5.11a was not reached; picture: none
- `bow_eagle` Eagle-Feather Bow (bow, level 10). Icon: bow -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon. Now **short**: its icon is drawn new (1558785), but in the hand and on the saddle it is V1's mesh for its class (src/actors/gear.ts): 5.11a was not reached; picture: none
- `bow_forty` Bow of the Forty (bow, level 14). Icon: bow -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon. Now **short**: its icon is drawn new (1558785), but in the hand and on the saddle it is V1's mesh for its class (src/actors/gear.ts): 5.11a was not reached; picture: none
- `jav_reed` Reed Javelins (javelin, level 3). Icon: javelin -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon. Now **short**: its icon is drawn new (1558785), but in the hand and on the saddle it is V1's mesh for its class (src/actors/gear.ts): 5.11a was not reached; picture: none
- `jav_iron` Iron-Tipped Javelins (javelin, level 6). Icon: javelin -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon. Now **short**: its icon is drawn new (1558785), but in the hand and on the saddle it is V1's mesh for its class (src/actors/gear.ts): 5.11a was not reached; picture: none
- `jav_ash` Ash Sulitsa (javelin, level 9). Icon: javelin -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon. Now **short**: its icon is drawn new (1558785), but in the hand and on the saddle it is V1's mesh for its class (src/actors/gear.ts): 5.11a was not reached; picture: none
- `jav_thunder` Thunder-Tongue (javelin, level 12). Icon: javelin -> 5.11a: its body, in the hand and on the saddle; 4.7 its icon. Now **short**: its icon is drawn new (1558785), but in the hand and on the saddle it is V1's mesh for its class (src/actors/gear.ts): 5.11a was not reached; picture: none

### worn (21)

From src/game/data/items.ts, ITEMS (kind 'armor').

- `coat_felt` Felt Shapan (coat, level 1). Icon: coat -> 5.11a: its body on the rider (A10); 4.7 its icon. Now **remade**: c9b7ca8, the built rider wears each coat as a cloth map of its own (public/bodies/rider/, src/play/cast.ts); icon 1558785
- `coat_quilted` Quilted Shapan (coat, level 4). Icon: coat -> 5.11a: its body on the rider (A10); 4.7 its icon. Now **remade**: c9b7ca8, the built rider wears each coat as a cloth map of its own (public/bodies/rider/, src/play/cast.ts); icon 1558785
- `coat_lamellar` Lamellar Coat (coat, level 7). Icon: coat -> 5.11a: its body on the rider (A10); 4.7 its icon. Now **remade**: c9b7ca8, the built rider wears each coat as a cloth map of its own (public/bodies/rider/, src/play/cast.ts); icon 1558785
- `coat_akbars` Mantle of Ak Bars (coat, level 8). Icon: coat -> 5.11a: its body on the rider (A10); 4.7 its icon. Now **remade**: c9b7ca8, the built rider wears each coat as a cloth map of its own (public/bodies/rider/, src/play/cast.ts); icon 1558785
- `coat_scale` Bronze Scale Coat (coat, level 12). Icon: coat -> 5.11a: its body on the rider (A10); 4.7 its icon. Now **remade**: c9b7ca8, the built rider wears each coat as a cloth map of its own (public/bodies/rider/, src/play/cast.ts); icon 1558785
- `coat_golden` Coat of a Thousand Plaques (coat, level 15). Icon: coat -> 5.11a: its body on the rider (A10); 4.7 its icon. Now **remade**: c9b7ca8, the built rider wears each coat as a cloth map of its own (public/bodies/rider/, src/play/cast.ts); icon 1558785
- `hat_kalpak` White Kalpak (hat, level 1). Icon: hat -> 5.11a: its body on the rider (A10); 4.7 its icon. Now **short**: its icon is drawn new (1558785), but the built rider does not wear it: 5.11a was not reached (DECISIONS tack pass 1: 'nothing of 5.11a'); picture: none
- `hat_fox` Fox-Fur Tymak (hat, level 5). Icon: hat -> 5.11a: its body on the rider (A10); 4.7 its icon. Now **short**: its icon is drawn new (1558785), but the built rider does not wear it: 5.11a was not reached (DECISIONS tack pass 1: 'nothing of 5.11a'); picture: none
- `hat_wolf` Grey Wolf Hood (hat, level 6). Icon: hat -> 5.11a: its body on the rider (A10); 4.7 its icon. Now **short**: its icon is drawn new (1558785), but the built rider does not wear it: 5.11a was not reached (DECISIONS tack pass 1: 'nothing of 5.11a'); picture: none
- `hat_iron` Pointed Iron Helm (hat, level 10). Icon: hat -> 5.11a: its body on the rider (A10); 4.7 its icon. Now **short**: its icon is drawn new (1558785), but the built rider does not wear it: 5.11a was not reached (DECISIONS tack pass 1: 'nothing of 5.11a'); picture: none
- `hat_golden` Diadem of the Golden Man (hat, level 15). Icon: hat -> 5.11a: its body on the rider (A10); 4.7 its icon. Now **short**: its icon is drawn new (1558785), but the built rider does not wear it: 5.11a was not reached (DECISIONS tack pass 1: 'nothing of 5.11a'); picture: none
- `boots_felt` Felt-Lined Boots (boots, level 1). Icon: boots -> 5.11a: its body on the rider (A10); 4.7 its icon. Now **short**: its icon is drawn new (1558785), but the built rider does not wear it: 5.11a was not reached (DECISIONS tack pass 1: 'nothing of 5.11a'); picture: none
- `boots_riding` Riding Boots (boots, level 5). Icon: boots -> 5.11a: its body on the rider (A10); 4.7 its icon. Now **short**: its icon is drawn new (1558785), but the built rider does not wear it: 5.11a was not reached (DECISIONS tack pass 1: 'nothing of 5.11a'); picture: none
- `boots_ibex` Ibex-Hide Boots (boots, level 8). Icon: boots -> 5.11a: its body on the rider (A10); 4.7 its icon. Now **short**: its icon is drawn new (1558785), but the built rider does not wear it: 5.11a was not reached (DECISIONS tack pass 1: 'nothing of 5.11a'); picture: none
- `boots_host` Boots of the Night Host (boots, level 11). Icon: boots -> 5.11a: its body on the rider (A10); 4.7 its icon. Now **short**: its icon is drawn new (1558785), but the built rider does not wear it: 5.11a was not reached (DECISIONS tack pass 1: 'nothing of 5.11a'); picture: none
- `charm_tumar` Grandmother's Tumar (charm, level 1). Icon: charm -> 5.11a: its body on the rider (A10); 4.7 its icon. Now **short**: its icon is drawn new (1558785), but the built rider does not wear it: 5.11a was not reached (DECISIONS tack pass 1: 'nothing of 5.11a'); picture: none
- `charm_fang` Grey Mother's Fang (charm, level 4). Icon: fang -> 5.11a: its body on the rider (A10); 4.7 its icon. Now **short**: its icon is drawn new (1558785), but the built rider does not wear it: 5.11a was not reached (DECISIONS tack pass 1: 'nothing of 5.11a'); picture: none
- `charm_owl` Owl-Feather Tumar (charm, level 6). Icon: feather -> 5.11a: its body on the rider (A10); 4.7 its icon. Now **short**: its icon is drawn new (1558785), but the built rider does not wear it: 5.11a was not reached (DECISIONS tack pass 1: 'nothing of 5.11a'); picture: none
- `charm_kamshy` Braided Kamshy (charm, level 3). Icon: charm -> 5.11a: its body on the rider (A10); 4.7 its icon. Now **short**: its icon is drawn new (1558785), but the built rider does not wear it: 5.11a was not reached (DECISIONS tack pass 1: 'nothing of 5.11a'); picture: none
- `charm_storm` Stormglass Tumar (charm, level 12). Icon: stone -> 5.11a: its body on the rider (A10); 4.7 its icon. Now **short**: its icon is drawn new (1558785), but the built rider does not wear it: 5.11a was not reached (DECISIONS tack pass 1: 'nothing of 5.11a'); picture: none
- `charm_sun` Sun Disc of the Saka (charm, level 13). Icon: gold -> 5.11a: its body on the rider (A10); 4.7 its icon. Now **short**: its icon is drawn new (1558785), but the built rider does not wear it: 5.11a was not reached (DECISIONS tack pass 1: 'nothing of 5.11a'); picture: none

### tack (13)

From src/game/data/items.ts, ITEMS (kind 'tack').

- `saddle_plain` Herder's Saddle (saddle, level 1). Icon: saddle -> 5.11: it shows on the horse; 4.7 its icon. Now **remade**: 87febcc, your horse wears the saddle, bridle and blanket you chose, each told apart across a meadow (5.11); icon 1558785
- `saddle_red` Red Lacquered Saddle (saddle, level 1). Icon: saddle -> 5.11: it shows on the horse; 4.7 its icon. Now **remade**: 87febcc, your horse wears the saddle, bridle and blanket you chose, each told apart across a meadow (5.11); icon 1558785
- `saddle_silver` Silver-Bossed Saddle (saddle, level 1). Icon: saddle -> 5.11: it shows on the horse; 4.7 its icon. Now **remade**: 87febcc, your horse wears the saddle, bridle and blanket you chose, each told apart across a meadow (5.11); icon 1558785
- `saddle_sky` Saddle of the Sky Circuit (saddle, level 1). Icon: saddle -> 5.11: it shows on the horse; 4.7 its icon. Now **remade**: 87febcc, your horse wears the saddle, bridle and blanket you chose, each told apart across a meadow (5.11); icon 1558785
- `bridle_rope` Horsehair Bridle (bridle, level 1). Icon: bridle -> 5.11: it shows on the horse; 4.7 its icon. Now **remade**: 87febcc, your horse wears the saddle, bridle and blanket you chose, each told apart across a meadow (5.11); icon 1558785
- `bridle_studded` Studded Bridle (bridle, level 1). Icon: bridle -> 5.11: it shows on the horse; 4.7 its icon. Now **remade**: 87febcc, your horse wears the saddle, bridle and blanket you chose, each told apart across a meadow (5.11); icon 1558785
- `bridle_kokpar` Kokpar Rider's Bridle (bridle, level 1). Icon: bridle -> 5.11: it shows on the horse; 4.7 its icon. Now **remade**: 87febcc, your horse wears the saddle, bridle and blanket you chose, each told apart across a meadow (5.11); icon 1558785
- `bridle_silver` Silver Bridle (bridle, level 1). Icon: bridle -> 5.11: it shows on the horse; 4.7 its icon. Now **remade**: 87febcc, your horse wears the saddle, bridle and blanket you chose, each told apart across a meadow (5.11); icon 1558785
- `bridle_wind` Bridle of the Wind Horse (bridle, level 1). Icon: bridle -> 5.11: it shows on the horse; 4.7 its icon. Now **remade**: 87febcc, your horse wears the saddle, bridle and blanket you chose, each told apart across a meadow (5.11); icon 1558785
- `blanket_felt` Felt Saddle Blanket (blanket, level 1). Icon: blanket -> 5.11: it shows on the horse; 4.7 its icon. Now **remade**: 87febcc, your horse wears the saddle, bridle and blanket you chose, each told apart across a meadow (5.11); icon 1558785
- `blanket_red` Red Tekemet (blanket, level 1). Icon: blanket -> 5.11: it shows on the horse; 4.7 its icon. Now **remade**: 87febcc, your horse wears the saddle, bridle and blanket you chose, each told apart across a meadow (5.11); icon 1558785
- `blanket_stitched` Embroidered Blanket (blanket, level 1). Icon: blanket -> 5.11: it shows on the horse; 4.7 its icon. Now **remade**: 87febcc, your horse wears the saddle, bridle and blanket you chose, each told apart across a meadow (5.11); icon 1558785
- `blanket_snow` Snow Leopard Blanket (blanket, level 1). Icon: blanket -> 5.11: it shows on the horse; 4.7 its icon. Now **remade**: 87febcc, your horse wears the saddle, bridle and blanket you chose, each told apart across a meadow (5.11); icon 1558785

### food and drink (8)

From src/game/data/items.ts, ITEMS (kind 'consumable').

- `kumis` Flask of Kumis. Icon: flask -> 5.12a: drunk from the flask, made by Apa Gulzhan; 4.7 its icon. Now **remade**: 56c9626, drunk from the flask Apa Gulzhan fills from what you bring (5.12a); icon 1558785
- `kumis_old` Old Mare's Kumis. Icon: flask -> 5.12a: drunk from the flask, made by Apa Gulzhan; 4.7 its icon. Now **remade**: 56c9626, drunk from the flask Apa Gulzhan fills from what you bring (5.12a); icon 1558785
- `draught` Healer's Draught. Icon: herb -> 5.12a: drunk from the flask, made by Apa Gulzhan; 4.7 its icon. Now **remade**: 56c9626, drunk from the flask Apa Gulzhan fills from what you bring (5.12a); icon 1558785
- `baursak` Baursak. Icon: food -> 5.12a: V1's food stays; 4.7 its icon. Now **kept**: V1's food stays (the book's 5.12a); its icon is drawn new (1558785)
- `kazy` Horse-Meat Kazy. Icon: food -> 5.12a: V1's food stays; 4.7 its icon. Now **kept**: V1's food stays (the book's 5.12a); its icon is drawn new (1558785)
- `kurt` Salted Kurt. Icon: food -> 5.12a: V1's food stays; 4.7 its icon. Now **kept**: V1's food stays (the book's 5.12a); its icon is drawn new (1558785)
- `honey` Wild Mountain Honey. Icon: food -> 5.12a: V1's food stays; 4.7 its icon. Now **kept**: V1's food stays (the book's 5.12a); its icon is drawn new (1558785)
- `beshbarmak` Beshbarmak. Icon: food -> 5.12a: V1's food stays; 4.7 its icon. Now **kept**: V1's food stays (the book's 5.12a); its icon is drawn new (1558785)

### material (17)

From src/game/data/items.ts, ITEMS (kind 'material').

- `wolf_pelt` Wolf Pelt. Icon: pelt -> 4.7: an icon of its own; 5.11a it lies as the thing it is. Now **short**: its icon is drawn new (1558785), but a drop does not lie in the world as the thing it is: 5.11a was not reached; picture: none
- `wolf_fang` Wolf Fang. Icon: fang -> 4.7: an icon of its own; 5.11a it lies as the thing it is. Now **short**: its icon is drawn new (1558785), but a drop does not lie in the world as the thing it is: 5.11a was not reached; picture: none
- `blue_mane` Blue-Grey Mane. Icon: pelt -> 4.7: an icon of its own; 5.11a it lies as the thing it is. Now **short**: its icon is drawn new (1558785), but a drop does not lie in the world as the thing it is: 5.11a was not reached; picture: none
- `boar_hide` Boar Hide. Icon: pelt -> 4.7: an icon of its own; 5.11a it lies as the thing it is. Now **short**: its icon is drawn new (1558785), but a drop does not lie in the world as the thing it is: 5.11a was not reached; picture: none
- `boar_tusk` Boar Tusk. Icon: fang -> 4.7: an icon of its own; 5.11a it lies as the thing it is. Now **short**: its icon is drawn new (1558785), but a drop does not lie in the world as the thing it is: 5.11a was not reached; picture: none
- `leopard_pelt` Leopard Pelt. Icon: pelt -> 4.7: an icon of its own; 5.11a it lies as the thing it is. Now **short**: its icon is drawn new (1558785), but a drop does not lie in the world as the thing it is: 5.11a was not reached; picture: none
- `leopard_claw` Leopard Claw. Icon: fang -> 4.7: an icon of its own; 5.11a it lies as the thing it is. Now **short**: its icon is drawn new (1558785), but a drop does not lie in the world as the thing it is: 5.11a was not reached; picture: none
- `stolen_silver` Stolen Silver. Icon: coin -> 4.7: an icon of its own; 5.11a it lies as the thing it is. Now **short**: its icon is drawn new (1558785), but a drop does not lie in the world as the thing it is: 5.11a was not reached; picture: none
- `arrowhead` Bronze Arrowhead. Icon: stone -> 4.7: an icon of its own; 5.11a it lies as the thing it is. Now **short**: its icon is drawn new (1558785), but a drop does not lie in the world as the thing it is: 5.11a was not reached; picture: none
- `stone_shard` Balbal Shard. Icon: stone -> 4.7: an icon of its own; 5.11a it lies as the thing it is. Now **short**: its icon is drawn new (1558785), but a drop does not lie in the world as the thing it is: 5.11a was not reached; picture: none
- `watcher_eye` Watcher's Eye-Stone. Icon: stone -> 4.7: an icon of its own; 5.11a it lies as the thing it is. Now **short**: its icon is drawn new (1558785), but a drop does not lie in the world as the thing it is: 5.11a was not reached; picture: none
- `pale_hair` Pale Horsehair. Icon: ribbon -> 4.7: an icon of its own; 5.11a it lies as the thing it is. Now **short**: its icon is drawn new (1558785), but a drop does not lie in the world as the thing it is: 5.11a was not reached; picture: none
- `grave_gold` Grave Gold. Icon: gold -> 4.7: an icon of its own; 5.11a it lies as the thing it is. Now **short**: its icon is drawn new (1558785), but a drop does not lie in the world as the thing it is: 5.11a was not reached; picture: none
- `bone_charm` Bone Toggle. Icon: relic -> 4.7: an icon of its own; 5.11a it lies as the thing it is. Now **short**: its icon is drawn new (1558785), but a drop does not lie in the world as the thing it is: 5.11a was not reached; picture: none
- `fulgurite` Fulgurite. Icon: stone -> 4.7: an icon of its own; 5.11a it lies as the thing it is. Now **short**: its icon is drawn new (1558785), but a drop does not lie in the world as the thing it is: 5.11a was not reached; picture: none
- `edelweiss` Edelweiss. Icon: herb -> 5.12a: picked from the saddle; 4.7 its icon. Now **short**: not picked from the saddle: 56c9626 gathers herbs, berries and feathers, not edelweiss; icon 1558785; picture: none
- `eagle_feather` Eagle Feather. Icon: feather -> 5.12a: picked from the saddle; 4.7 its icon. Now **remade**: 56c9626, picked from the saddle at a canter (5.12a); icon 1558785

### quest item (4)

From src/game/data/items.ts, ITEMS (kind 'quest').

- `seal_watchers` Seal of the Watchers. Icon: relic -> 6.7: the Captain leaves the Seal; 4.7 its icon. Now **remade**: 92200f4, chapter 8 hands it over (6.7); icon 1558785
- `horn_host` Horn of the Host. Icon: horn -> 7.2: the Horn; 4.7 its icon. Now **remade**: a865bb8, chapter 10's horn, blown in chapters 14 and 16 (0aa7024, c81553e); icon 1558785
- `storm_heart` Heart of the Storm. Icon: heart -> 7.7: the Heart; 4.7 its icon. Now **remade**: 8876da3, chapter 12 (7.7); icon 1558785
- `golden_key` Golden Key. Icon: key -> 8.3: the Golden Key; 4.7 its icon. Now **remade**: 70fe292, chapter 15 room by room (8.3); icon 1558785

### trophy (14)

From src/game/data/items.ts, ITEMS (kind 'trophy').

- `trophy_grey_mother` Pelt of the Grey Mother. Icon: pelt -> 5.8a: on the wall of your yurt; 4.7 its icon. Now **remade**: a43eddc, on the wall either side of your yurt's door (5.8a); icon 1558785
- `trophy_kokzhal` Kokzhal's Tail. Icon: pelt -> 5.8a: on the wall of your yurt; 4.7 its icon. Now **remade**: a43eddc, on the wall either side of your yurt's door (5.8a); icon 1558785
- `trophy_ak_bars` Ak Bars' Skull. Icon: relic -> 5.8a: on the wall of your yurt; 4.7 its icon. Now **remade**: a43eddc, on the wall either side of your yurt's door (5.8a); icon 1558785
- `trophy_captain` Captain's Stone Face. Icon: stone -> 5.8a: on the wall of your yurt; 4.7 its icon. Now **remade**: a43eddc, on the wall either side of your yurt's door (5.8a); icon 1558785
- `trophy_bek` Kara Bek's Standard. Icon: ribbon -> 5.8a: on the wall of your yurt; 4.7 its icon. Now **remade**: a43eddc, on the wall either side of your yurt's door (5.8a); icon 1558785
- `trophy_storm` Eye of the Storm Walker. Icon: stone -> 5.8a: on the wall of your yurt; 4.7 its icon. Now **remade**: a43eddc, on the wall either side of your yurt's door (5.8a); icon 1558785
- `trophy_guardian` Guardian's Gilded Mask. Icon: gold -> 5.8a: on the wall of your yurt; 4.7 its icon. Now **remade**: a43eddc, on the wall either side of your yurt's door (5.8a); icon 1558785
- `trophy_khan` Torque of Altyn Khan. Icon: gold -> 5.8a: on the wall of your yurt; 4.7 its icon. Now **remade**: a43eddc, on the wall either side of your yurt's door (5.8a); icon 1558785
- `trophy_raider_bek` Karabas' Brand. Icon: relic -> 8.1: Karabas hands his brand over at the parley; 4.7 its icon. Now **remade**: 98ad72d, Karabas hands his brand over at chapter 13's parley; icon 1558785
- `trophy_boar` Kaban-Ata's Tusks. Icon: fang -> 5.8a: on the wall of your yurt; 4.7 its icon. Now **remade**: a43eddc, on the wall either side of your yurt's door (5.8a); icon 1558785
- `trophy_smoke` Smoke Leopard's Pelt. Icon: pelt -> 5.8a: on the wall of your yurt; 4.7 its icon. Now **remade**: a43eddc, on the wall either side of your yurt's door (5.8a); icon 1558785
- `trophy_moss` Moss-Beard's Cup. Icon: relic -> 5.8a: on the wall of your yurt; 4.7 its icon. Now **remade**: a43eddc, on the wall either side of your yurt's door (5.8a); icon 1558785
- `trophy_faceless` Faceless Rider's Bridle. Icon: bridle -> 5.8a: on the wall of your yurt; 4.7 its icon. Now **remade**: a43eddc, on the wall either side of your yurt's door (5.8a); icon 1558785
- `trophy_forty` Name-Plaque of the Forty. Icon: gold -> 5.8a: on the wall of your yurt; 4.7 its icon. Now **remade**: a43eddc, on the wall either side of your yurt's door (5.8a); icon 1558785

### icon (64)

From src/ui/icons.ts, ICONS.

- `sabre` Icon "sabre" (icons.ts) -> 4.7: the stance badge and the weapon wheel. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `spear` Icon "spear" (icons.ts) -> 4.7: the stance badge and the weapon wheel. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `axe` Icon "axe" (icons.ts) -> 4.7: the stance badge and the weapon wheel. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `bow` Icon "bow" (icons.ts) -> 4.7: the stance badge and the weapon wheel. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `javelin` Icon "javelin" (icons.ts) -> 4.7: the stance badge and the weapon wheel. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `shield` Icon "shield" (icons.ts) -> 2.11a: the hands, their badge and prompt. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `dodge` Icon "dodge" (icons.ts) -> 2.11a: the hands, their badge and prompt. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `jump` Icon "jump" (icons.ts) -> 2.11a: the hands, their badge and prompt. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `sprint` Icon "sprint" (icons.ts) -> 2.11a: the hands, their badge and prompt. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `crouch` Icon "crouch" (icons.ts) -> 2.11a: the hands, their badge and prompt. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `swap` Icon "swap" (icons.ts) -> 2.11a: the hands, their badge and prompt. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `aim` Icon "aim" (icons.ts) -> 2.11a: the hands, their badge and prompt. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `interact` Icon "interact" (icons.ts) -> 2.11a: the hands, their badge and prompt. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `talk` Icon "talk" (icons.ts) -> 2.11a: the hands, their badge and prompt. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `horse` Icon "horse" (icons.ts) -> 2.11a: the hands, their badge and prompt. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `whistle` Icon "whistle" (icons.ts) -> 2.11a: the hands, their badge and prompt. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `eagle` Icon "eagle" (icons.ts) -> 2.11a: the hands, their badge and prompt. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `flask` Icon "flask" (icons.ts) -> 2.11a: the hands, their badge and prompt. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `fire` Icon "fire" (icons.ts) -> 2.11a: the hands, their badge and prompt. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `door` Icon "door" (icons.ts) -> 2.11a: the hands, their badge and prompt. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `bag` Icon "bag" (icons.ts) -> 4.7: the screens. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `scroll` Icon "scroll" (icons.ts) -> 4.7: the screens. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `map` Icon "map" (icons.ts) -> 4.7: the screens. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `gear` Icon "gear" (icons.ts) -> 4.7: the screens. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `pause` Icon "pause" (icons.ts) -> 4.7: the screens. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `close` Icon "close" (icons.ts) -> 4.7: the screens. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `check` Icon "check" (icons.ts) -> 4.7: the screens. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `lock` Icon "lock" (icons.ts) -> 4.7: the screens. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `arrow` Icon "arrow" (icons.ts) -> 4.7: the screens. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `coin` Icon "coin" (icons.ts) -> 4.7: an icon of its own for every item. Now **remade**: 1558785, each item has an icon of its own drawn on this family's line (src/ui/item-icons.ts)
- `gold` Icon "gold" (icons.ts) -> 4.7: an icon of its own for every item. Now **remade**: 1558785, each item has an icon of its own drawn on this family's line (src/ui/item-icons.ts)
- `heart` Icon "heart" (icons.ts) -> 4.7: an icon of its own for every item. Now **remade**: 1558785, each item has an icon of its own drawn on this family's line (src/ui/item-icons.ts)
- `star` Icon "star" (icons.ts) -> 4.7: an icon of its own for every item. Now **remade**: 1558785, each item has an icon of its own drawn on this family's line (src/ui/item-icons.ts)
- `skull` Icon "skull" (icons.ts) -> 4.7: an icon of its own for every item. Now **remade**: 1558785, each item has an icon of its own drawn on this family's line (src/ui/item-icons.ts)
- `stone` Icon "stone" (icons.ts) -> 4.7: an icon of its own for every item. Now **remade**: 1558785, each item has an icon of its own drawn on this family's line (src/ui/item-icons.ts)
- `pelt` Icon "pelt" (icons.ts) -> 4.7: an icon of its own for every item. Now **remade**: 1558785, each item has an icon of its own drawn on this family's line (src/ui/item-icons.ts)
- `fang` Icon "fang" (icons.ts) -> 4.7: an icon of its own for every item. Now **remade**: 1558785, each item has an icon of its own drawn on this family's line (src/ui/item-icons.ts)
- `coat` Icon "coat" (icons.ts) -> 4.7: an icon of its own for every item. Now **remade**: 1558785, each item has an icon of its own drawn on this family's line (src/ui/item-icons.ts)
- `hat` Icon "hat" (icons.ts) -> 4.7: an icon of its own for every item. Now **remade**: 1558785, each item has an icon of its own drawn on this family's line (src/ui/item-icons.ts)
- `boots` Icon "boots" (icons.ts) -> 4.7: an icon of its own for every item. Now **remade**: 1558785, each item has an icon of its own drawn on this family's line (src/ui/item-icons.ts)
- `charm` Icon "charm" (icons.ts) -> 4.7: an icon of its own for every item. Now **remade**: 1558785, each item has an icon of its own drawn on this family's line (src/ui/item-icons.ts)
- `saddle` Icon "saddle" (icons.ts) -> 4.7: an icon of its own for every item. Now **remade**: 1558785, each item has an icon of its own drawn on this family's line (src/ui/item-icons.ts)
- `bridle` Icon "bridle" (icons.ts) -> 4.7: an icon of its own for every item. Now **remade**: 1558785, each item has an icon of its own drawn on this family's line (src/ui/item-icons.ts)
- `blanket` Icon "blanket" (icons.ts) -> 4.7: an icon of its own for every item. Now **remade**: 1558785, each item has an icon of its own drawn on this family's line (src/ui/item-icons.ts)
- `ribbon` Icon "ribbon" (icons.ts) -> 4.7: an icon of its own for every item. Now **remade**: 1558785, each item has an icon of its own drawn on this family's line (src/ui/item-icons.ts)
- `horn` Icon "horn" (icons.ts) -> 4.7: an icon of its own for every item. Now **remade**: 1558785, each item has an icon of its own drawn on this family's line (src/ui/item-icons.ts)
- `herb` Icon "herb" (icons.ts) -> 4.7: an icon of its own for every item. Now **remade**: 1558785, each item has an icon of its own drawn on this family's line (src/ui/item-icons.ts)
- `food` Icon "food" (icons.ts) -> 4.7: an icon of its own for every item. Now **remade**: 1558785, each item has an icon of its own drawn on this family's line (src/ui/item-icons.ts)
- `feather` Icon "feather" (icons.ts) -> 4.7: an icon of its own for every item. Now **remade**: 1558785, each item has an icon of its own drawn on this family's line (src/ui/item-icons.ts)
- `relic` Icon "relic" (icons.ts) -> 4.7: an icon of its own for every item. Now **remade**: 1558785, each item has an icon of its own drawn on this family's line (src/ui/item-icons.ts)
- `key` Icon "key" (icons.ts) -> 4.7: an icon of its own for every item. Now **remade**: 1558785, each item has an icon of its own drawn on this family's line (src/ui/item-icons.ts)
- `quest` Icon "quest" (icons.ts) -> 4.7: the map and minimap. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `dot` Icon "dot" (icons.ts) -> 4.7: the map and minimap. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `camp` Icon "camp" (icons.ts) -> 4.7: the map and minimap. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `eye` Icon "eye" (icons.ts) -> 4.7: the map and minimap. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `sk_whirl` Icon "sk_whirl" (icons.ts) -> 4.7: the stance badge. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `sk_dash` Icon "sk_dash" (icons.ts) -> 4.7: the stance badge. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `sk_impale` Icon "sk_impale" (icons.ts) -> 4.7: the stance badge. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `sk_sweep` Icon "sk_sweep" (icons.ts) -> 4.7: the stance badge. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `sk_slam` Icon "sk_slam" (icons.ts) -> 4.7: the stance badge. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `sk_fan` Icon "sk_fan" (icons.ts) -> 4.7: the stance badge. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `sk_pierce` Icon "sk_pierce" (icons.ts) -> 4.7: the stance badge. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `sk_darts` Icon "sk_darts" (icons.ts) -> 4.7: the stance badge. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')
- `sk_thunder` Icon "sk_thunder" (icons.ts) -> 4.7: the stance badge. Now **kept**: V1's glyph stands (src/ui/icons.ts, two lines added); Brass frames it on every screen (8bd5c18; DECISIONS 4.7: 'Brass skins Menus' own panels')

### skill (10)

From src/game/data/skills.ts, SKILLS.

- `sk_whirlwind` Steppe Whirlwind (sabre, from level 2) -> 3.4: Whirlwind's own move. Now **remade**: 37b396c, its stance's own move, heavy on its kind (3.4)
- `sk_riposte` Falcon's Riposte (sabre, from level 6) -> 3.4: Falcon's own move. Now **remade**: 37b396c, its stance's own move, heavy on its kind (3.4)
- `sk_impale` Impale (spear, from level 5) -> 3.4: Impaler's own move. Now **remade**: 37b396c, its stance's own move, heavy on its kind (3.4)
- `sk_sweep` Herder's Sweep (spear, from level 8) -> 3.4: Herder's own move. Now **remade**: 37b396c, its stance's own move, heavy on its kind (3.4)
- `sk_cleave` Mound-Breaker (axe, from level 4) -> 6.8: Breaker's and Uran, if the four carry over. Now **kept**: dade11c, 6.8 and 7.8 skipped by their own rule (gate 2 never filed the four stances as carrying over), so V1's skills stand
- `sk_warcry` Uran (axe, from level 9) -> 6.8: Breaker's and Uran, if the four carry over. Now **kept**: dade11c, 6.8 and 7.8 skipped by their own rule (gate 2 never filed the four stances as carrying over), so V1's skills stand
- `sk_volley` Parthian Fan (bow, from level 3) -> 7.8: the bow's and the javelin's stances, if the four carry over. Now **kept**: dade11c, 6.8 and 7.8 skipped by their own rule (gate 2 never filed the four stances as carrying over), so V1's skills stand
- `sk_piercing` Eagle's Eye (bow, from level 7) -> 7.8: the bow's and the javelin's stances, if the four carry over. Now **kept**: dade11c, 6.8 and 7.8 skipped by their own rule (gate 2 never filed the four stances as carrying over), so V1's skills stand
- `sk_barrage` Hail of Darts (javelin, from level 6) -> 7.8: the bow's and the javelin's stances, if the four carry over. Now **kept**: dade11c, 6.8 and 7.8 skipped by their own rule (gate 2 never filed the four stances as carrying over), so V1's skills stand
- `sk_thunder` Tengri's Spear (javelin, from level 10) -> 7.8: the bow's and the javelin's stances, if the four carry over. Now **kept**: dade11c, 6.8 and 7.8 skipped by their own rule (gate 2 never filed the four stances as carrying over), so V1's skills stand

### chapter (11)

From src/game/data/quests-main.ts, MAIN_QUESTS.

- `mq_arrival` 1. The Summer Road (level 1) -> 4.2: chapter 1. Now **short**: V1's chapter 1 in V2's chain (04d65d0); 4.2's beats (Marat's ewe, the mare lent, the sabre handed up) were not built; picture: none
- `mq_wolves` 2. Grass Taller Than a Saddle (level 1) -> 4.3: chapter 2. Now **short**: V1's chapter 2 in V2's chain (04d65d0); 4.3's beats were not built; picture: none
- `mq_bow` 3. The Still Moment (level 2) -> 4.5: chapter 4. Now **remade**: fa19f7e, the still moment, the reins dropped, the long lane, wolves from the saddle (4.5)
- `mq_horse` 4. A Horse Is the Wind (level 3) -> 4.4: chapter 3. Now **remade**: 4ea02ff, three stallions, the whistle and the mount on the move (4.4)
- `mq_courier` 5. The Lotus Ride (level 4) -> 6.2: chapter 5. Now **remade**: 296e6cb, chapter 5 and his first (6.2)
- `mq_eagle` 6. Wings Over the Field (level 6) -> 6.3: chapter 6. Now **remade**: 1ff0eb4, the eagle as the guide (6.3)
- `mq_stones` 7. When the Stones Wake (level 7) -> 6.7: chapter 8. Now **remade**: 92200f4, chapter 8 with the move up as its end (6.7)
- `mq_riders` 8. The Host on the Ridge (level 9) -> 7.2: chapter 10. Now **remade**: a865bb8, chapter 10 with his first before the fight (7.2)
- `mq_storm` 9. Tengri's Table (level 11) -> 7.7: chapter 12. Now **remade**: 8876da3, chapter 12 opens with the move down (7.7)
- `mq_barrow` 10. The Barrow of the Forty (level 13) -> 8.3: chapter 15. Now **remade**: 01d392f and 70fe292, chapter 15 a step a room (8.3)
- `mq_khan` 11. The Sleeper in Gold (level 15) -> 8.4: chapter 16. Now **remade**: c81553e, chapter 16's end (8.4)

### side quest (13)

From src/game/data/quests-side.ts (kind 'side').

- `sq_lambs` Five Lost Lambs (level 2) -> 5.4a: kept; the snatch picks the lamb up (5.6). Now **remade**: fdb063e, kept with its story on V2's systems (5.4a, SIDE_FATES 'kept')
- `sq_pelts` Pelts for Winter (level 2) -> 5.4a: folded into the board's pool of jobs, 5.7. Now **retired**: fdb063e, no longer offered; what takes its place is named in SIDE_FATES (5.4a)
- `sq_ribbons` Ribbons on the Wind (level 3) -> 5.4a: its finds stay, given a meaning in 5.9. Now **retired**: fdb063e, no longer offered; what takes its place is named in SIDE_FATES (5.4a)
- `sq_tusks` Tusks for the Smith (level 4) -> 5.4a: folded into the board's pool of jobs, 5.7. Now **retired**: fdb063e, no longer offered; what takes its place is named in SIDE_FATES (5.4a)
- `sq_grey_mother` The Grey Mother (level 4) -> 5.4a: kept with its story; the Grey Mother is a rare that stays (P6). Now **remade**: fdb063e, kept with its story on V2's systems (5.4a, SIDE_FATES 'kept')
- `sq_race` First Baiga (level 4) -> 5.4a: folded into the races of 5.5, rivals and ghost. Now **retired**: fdb063e, no longer offered; what takes its place is named in SIDE_FATES (5.4a)
- `sq_kokpar` Kokpar Debut (level 5) -> 5.4a: folded into kokpar's two matches, 5.6. Now **retired**: fdb063e, no longer offered; what takes its place is named in SIDE_FATES (5.4a)
- `sq_petroglyphs` What the Rocks Remember (level 5) -> 5.4a: its finds stay, given a meaning in 5.9. Now **retired**: fdb063e, no longer offered; what takes its place is named in SIDE_FATES (5.4a)
- `sq_caches` The Raiders' Hoards (level 5) -> 8.5: The Forty, each hoard put back in its mound. Now **remade**: 99c9f65, The Forty: each hoard's gold goes back in its mound (8.5); V1's quest is still offered (SIDE_FATES 'later')
- `sq_lotus` Flower of the Snow (level 6) -> 8.6: one climb to the snow line, with its twin. Now **retired**: b658ebe, no longer offered; The Leopard and the Snow takes its place (8.6)
- `sq_vistas` Where Tengri Looks Down (level 6) -> 5.4a: its finds stay, given a meaning in 5.9. Now **retired**: fdb063e, no longer offered; what takes its place is named in SIDE_FATES (5.4a)
- `sq_feathers` Feathers for the Fletcher (level 7) -> 5.4a: folded into gathering; 5.12a picks feathers from the saddle. Now **retired**: fdb063e, no longer offered; what takes its place is named in SIDE_FATES (5.4a)
- `sq_ak_bars` The White Leopard (level 8) -> 8.6: one climb to the snow line, with its twin. Now **retired**: b658ebe, no longer offered; The Leopard and the Snow takes its place (8.6)

### happening (5)

From src/game/data/quests-side.ts (kind 'happening').

- `hap_wolf_raid` Wolves at the Flock (level 2) -> 5.4: the call Wolves at the Flock. Now **remade**: 14713fd, a call with its own ask and a result kept a day (5.4), heard from 300 m (8dcd878); its sign is not drawn (DECISIONS 5.4)
- `hap_stampede` Stampede! (level 5) -> 5.4: the call Stampede; 7.4 the run in it. Now **remade**: 14713fd, a call with its own ask and a result kept a day (5.4), heard from 300 m (8dcd878); its sign is not drawn (DECISIONS 5.4)
- `hap_caravan` Ambush on the Kings Road (level 6) -> 5.4: the call Ambush on the Kings Road. Now **remade**: 14713fd, a call with its own ask and a result kept a day (5.4), heard from 300 m (8dcd878); its sign is not drawn (DECISIONS 5.4)
- `hap_storm_front` Storm Front (level 8) -> 5.4: the call Storm Front. Now **remade**: 14713fd, a call with its own ask and a result kept a day (5.4), heard from 300 m (8dcd878); its sign is not drawn (DECISIONS 5.4)
- `hap_ghost_procession` The Procession of the Dead (level 10) -> 5.4: the call Procession of the Dead. Now **remade**: 14713fd, a call with its own ask and a result kept a day (5.4), heard from 300 m (8dcd878); its sign is not drawn (DECISIONS 5.4)

### bounty (13)

From src/game/data/quests-side.ts (kind 'bounty').

- `b_cull_wolves` Thin the Packs (level 2) -> 5.7: the board, three jobs a day from a pool. Now **remade**: e1e1491, dealt by the board, three jobs a day from a pool (5.7)
- `b_kokzhal` Kokzhal the Blue-Maned (level 4) -> 5.7: the board, three jobs a day from a pool. Now **remade**: e1e1491, dealt by the board, three jobs a day from a pool (5.7)
- `b_kaban` Kaban-Ata (level 5) -> 5.7: the board, three jobs a day from a pool. Now **remade**: e1e1491, dealt by the board, three jobs a day from a pool (5.7)
- `b_cull_raiders` Horse Thieves on the Roads (level 5) -> 5.7: the board, three jobs a day from a pool. Now **remade**: e1e1491, dealt by the board, three jobs a day from a pool (5.7)
- `b_shora` Shora the Scarred (level 7) -> 5.7: Shora stays a bounty. Now **remade**: e1e1491, dealt by the board, three jobs a day from a pool (5.7)
- `b_karabas` Karabas, Bek of the Stolen Herds (level 7) -> retired: in 6.5 Karabas lives and his bounty leaves the board, with his camp and guards at the Wolf Road gate; chapters 7 and 13 take its place. Now **retired**: 3af55c3, Karabas lives (6.5) and his bounty leaves the board (RETIRED_BOUNTIES)
- `b_smoke` Smoke-on-the-Rocks (level 8) -> 5.7: the board, three jobs a day from a pool. Now **remade**: e1e1491, dealt by the board, three jobs a day from a pool (5.7)
- `b_cull_stones` Stones That Walk (level 8) -> 5.7: the board, three jobs a day from a pool. Now **remade**: e1e1491, dealt by the board, three jobs a day from a pool (5.7)
- `b_mossbeard` Moss-Beard (level 9) -> 5.7: the board, three jobs a day from a pool. Now **remade**: e1e1491, dealt by the board, three jobs a day from a pool (5.7)
- `b_faceless` The Rider Without a Face (level 11) -> 5.7: the board, three jobs a day from a pool. Now **remade**: e1e1491, dealt by the board, three jobs a day from a pool (5.7)
- `b_kara_bek` The Standard Returns (level 11) -> 5.7: the board, three jobs a day from a pool. Now **remade**: e1e1491, dealt by the board, three jobs a day from a pool (5.7)
- `b_tolagai` Tolagai of the Forty (level 14) -> 5.7: the board, three jobs a day from a pool. Now **remade**: e1e1491, dealt by the board, three jobs a day from a pool (5.7)
- `b_zhebe` Zhebe, Archer of the Forty (level 14) -> 5.7: the board, three jobs a day from a pool. Now **remade**: e1e1491, dealt by the board, three jobs a day from a pool (5.7)

### race and match (5)

From src/game/data/activities.ts, ACTIVITIES.

- `race_valley` Valley Sprint (race) -> 5.5: three routes, named rivals, your ghost. Now **remade**: fa8df38, ridden against three named riders who better their times, and your ghost (5.5)
- `race_dragon` Coiling Dragon Run (race) -> 5.5: three routes, named rivals, your ghost. Now **remade**: fa8df38, ridden against three named riders who better their times, and your ghost (5.5)
- `race_sky` Sky Circuit (race) -> 5.5: three routes, named rivals, your ghost. Now **remade**: fa8df38, ridden against three named riders who better their times, and your ghost (5.5)
- `kokpar` Kokpar (kokpar) -> 5.6: kokpar, deepened. Now **remade**: 2f3b321, ridden at speed: the snatch, the shoulder, a second match (5.6)
- `courier_lotus` The Lotus Ride (courier) -> 6.2: chapter 5, the Lotus Ride. Now **remade**: 296e6cb, chapter 5, the Lotus Ride (6.2)

### medal (12)

From src/game/data/activities.ts, race and courier medals.

- `race_valley_bronze` Valley Sprint, bronze: 70 s; wins Horsehair Bridle -> 5.5: V1's medals stay, and win tack. Now **kept**: V1's times stand, as the book's 5.5 says ('V1's medals stay, and win tack'); each wins tack and pays by 7268cd3
- `race_valley_silver` Valley Sprint, silver: 55 s; wins Felt Saddle Blanket -> 5.5: V1's medals stay, and win tack. Now **kept**: V1's times stand, as the book's 5.5 says ('V1's medals stay, and win tack'); each wins tack and pays by 7268cd3
- `race_valley_gold` Valley Sprint, gold: 45 s; wins Red Lacquered Saddle -> 5.5: V1's medals stay, and win tack. Now **kept**: V1's times stand, as the book's 5.5 says ('V1's medals stay, and win tack'); each wins tack and pays by 7268cd3
- `race_dragon_bronze` Coiling Dragon Run, bronze: 90 s; wins Studded Bridle -> 5.5: V1's medals stay, and win tack. Now **kept**: V1's times stand, as the book's 5.5 says ('V1's medals stay, and win tack'); each wins tack and pays by 7268cd3
- `race_dragon_silver` Coiling Dragon Run, silver: 72 s; wins Red Tekemet -> 5.5: V1's medals stay, and win tack. Now **kept**: V1's times stand, as the book's 5.5 says ('V1's medals stay, and win tack'); each wins tack and pays by 7268cd3
- `race_dragon_gold` Coiling Dragon Run, gold: 60 s; wins Silver Bridle -> 5.5: V1's medals stay, and win tack. Now **kept**: V1's times stand, as the book's 5.5 says ('V1's medals stay, and win tack'); each wins tack and pays by 7268cd3
- `race_sky_bronze` Sky Circuit, bronze: 105 s; wins Embroidered Blanket -> 5.5: V1's medals stay, and win tack. Now **kept**: V1's times stand, as the book's 5.5 says ('V1's medals stay, and win tack'); each wins tack and pays by 7268cd3
- `race_sky_silver` Sky Circuit, silver: 85 s; wins Silver-Bossed Saddle -> 5.5: V1's medals stay, and win tack. Now **kept**: V1's times stand, as the book's 5.5 says ('V1's medals stay, and win tack'); each wins tack and pays by 7268cd3
- `race_sky_gold` Sky Circuit, gold: 70 s; wins Saddle of the Sky Circuit -> 5.5: V1's medals stay, and win tack. Now **kept**: V1's times stand, as the book's 5.5 says ('V1's medals stay, and win tack'); each wins tack and pays by 7268cd3
- `courier_lotus_bronze` The Lotus Ride, bronze: 60 s; wins Flask of Kumis -> 6.2: the courier ride's medals. Now **short**: V1's times stand: 2.5 left the courier ride easier under the held gallop for its order to retime (DECISIONS 2.5), and 6.2 (296e6cb) did not; picture: none
- `courier_lotus_silver` The Lotus Ride, silver: 44 s; wins Riding Boots -> 6.2: the courier ride's medals. Now **short**: V1's times stand: 2.5 left the courier ride easier under the held gallop for its order to retime (DECISIONS 2.5), and 6.2 (296e6cb) did not; picture: none
- `courier_lotus_gold` The Lotus Ride, gold: 34 s; wins Bridle of the Wind Horse -> 6.2: the courier ride's medals. Now **short**: V1's times stand: 2.5 left the courier ride easier under the held gallop for its order to retime (DECISIONS 2.5), and 6.2 (296e6cb) did not; picture: none

### rank (3)

From src/game/data/activities.ts, KOKPAR_RANKS.

- `jigit` Jigit (kokpar bronze, 2 goals); wins Braided Kamshy -> 5.6: V1's ranks stay, and win tack. Now **kept**: V1's ranks stay (the book's 5.6); each wins tack
- `batyr` Batyr (kokpar silver, 4 goals); wins Kokpar Rider's Bridle -> 5.6: V1's ranks stay, and win tack. Now **kept**: V1's ranks stay (the book's 5.6); each wins tack
- `champion_of_the_aul` Champion of the Aul (kokpar gold, 6 goals); wins Snow Leopard Blanket -> 5.6: V1's ranks stay, and win tack. Now **kept**: V1's ranks stay (the book's 5.6); each wins tack

### find (8)

From src/play/placements.ts, PICKUPS, MARKS and VISTAS.

- `lamb` Pick up the lost lamb: 6 placed -> 5.9: given a meaning and two ways to be found. Now **remade**: 0d47e6e, a meaning and two or more ways to be found (5.9)
- `ribbon` Take the wish-ribbon: 10 placed -> 5.9: given a meaning and two ways to be found. Now **remade**: 0d47e6e, a meaning and two or more ways to be found (5.9)
- `petroglyph` Copy the petroglyph: 8 placed -> 5.9: given a meaning and two ways to be found. Now **remade**: 0d47e6e, a meaning and two or more ways to be found (5.9)
- `cache` Search the raider hoard: 15 placed -> 8.5: hoards put back in their mounds; 5.9 its finding. Now **remade**: 99c9f65, each hoard's gold put back in its mound (8.5)
- `snow_lotus` Gather snow lotus: 8 placed -> 8.6: on the climb to the snow line. Now **remade**: b658ebe, on the Snow Crag's crown (8.6)
- `feather` Take the eagle feather: 6 placed -> 5.12a: picked from the saddle; 5.9 its finding. Now **remade**: 56c9626, picked from the saddle (5.12a)
- `eagle_mark` Balbals that turned to the Golden Mound, marked by the eagle: 5 -> 6.3: she stoops on what is marked. Now **remade**: 1ff0eb4 and 57456b9, she stoops on what is marked, lit under her view (6.3)
- `vista` Vistas, the high places of sq_vistas: 5 -> 5.9: the five vistas stay. Now **remade**: 4ea02ff and 0d47e6e, the framed view and its meaning

### place (48)

From src/world/layout.ts, POIS.

- `gate_south` South Road (entrance, at 0, 244) -> 8.9b: the four gates, with a rider who turns you back. Now **short**: a rider keeps each gate (225dc15, 8.9b's gameplay half); the gate and the country beyond are V1's; picture: none
- `gate_north` Pass of Winds (entrance, at 0, -244) -> 8.9b: the four gates, with a rider who turns you back. Now **short**: a rider keeps each gate (225dc15, 8.9b's gameplay half); the gate and the country beyond are V1's; picture: none
- `gate_east` Kings Road (entrance, at 244, 0) -> 8.9b: the four gates, with a rider who turns you back. Now **short**: a rider keeps each gate (225dc15, 8.9b's gameplay half); the gate and the country beyond are V1's; picture: none
- `gate_west` Wolf Road (entrance, at -244, 0) -> 8.9b: the four gates, with a rider who turns you back. Now **short**: a rider keeps each gate (225dc15, 8.9b's gameplay half); the gate and the country beyond are V1's; picture: none
- `start` The Ford (landmark, at 1.5, 226) -> 2.2: the corner's ground; 2.10 its look. Now **remade**: cb12eae and b8d8354, the corner's ground and its look (2.2, 2.10)
- `bridge` Künes Bridge (landmark, at 0, 176) -> 2.10: the corner (camera D on the deck). Now **remade**: cb12eae and b8d8354, the corner's ground and its look (2.2, 2.10)
- `camp` Aq Bulaq Camp (camp, at 36, 96) -> 4.8: the camp. Now **remade**: acacef8, the camp built from the kit (yurts, fences, cart, balbals) on the zone passes' ground
- `ribbon_pole` Ribbon Pole (landmark, at 34, 92) -> 4.8: the camp. Now **remade**: acacef8, the camp built from the kit (yurts, fences, cart, balbals) on the zone passes' ground
- `elder_yurt` Elder's Yurt (npc, at 46, 80) -> 4.8: the camp. Now **remade**: acacef8, the camp built from the kit (yurts, fences, cart, balbals) on the zone passes' ground
- `corral` Corral (landmark, at 70, 108) -> 4.8: the camp; 3.2 its gate. Now **remade**: acacef8, the camp built from the kit (yurts, fences, cart, balbals) on the zone passes' ground
- `bounty_board` Bounty Board (activity, at 20, 90) -> 4.8: the camp. Now **remade**: acacef8, the camp built from the kit (yurts, fences, cart, balbals) on the zone passes' ground
- `smith` Tack & Blades (npc, at 26, 112) -> 4.8: the camp; 5.8a inside. Now **remade**: acacef8, the camp built from the kit (yurts, fences, cart, balbals) on the zone passes' ground
- `healer_yurt` Healer's Yurt (npc, at 54, 112) -> 4.8: the camp. Now **remade**: acacef8, the camp built from the kit (yurts, fences, cart, balbals) on the zone passes' ground
- `campfire` Camp Fire (activity, at 38, 100) -> 4.8: the camp. Now **remade**: acacef8, the camp built from the kit (yurts, fences, cart, balbals) on the zone passes' ground
- `kokpar_field` Kokpar Field (activity, at -74, 108) -> 5.13: the kokpar field. Now **remade**: the zone's breadth-first passes over every place (docs/REMASTER-ZONE.md): ground, grass, trees, rocks and cliffs, water and light (ccb5ac4, d2bf64f, c76c849, c2d267f, baa254d)
- `race_valley` Valley Sprint (activity, at -9, 62) -> 5.13: the valley floor; 5.5 its route. Now **remade**: the zone's breadth-first passes over every place (docs/REMASTER-ZONE.md): ground, grass, trees, rocks and cliffs, water and light (ccb5ac4, d2bf64f, c76c849, c2d267f, baa254d)
- `race_dragon` Coiling Dragon Run (activity, at 26, -136) -> 4.8: the Coiling Dragon road; 5.5 its route. Now **remade**: the zone's breadth-first passes over every place (docs/REMASTER-ZONE.md): ground, grass, trees, rocks and cliffs, water and light (ccb5ac4, d2bf64f, c76c849, c2d267f, baa254d)
- `race_sky` Sky Circuit (activity, at 146, -124) -> 5.13: the Sky Meadow; 5.5 its route. Now **remade**: the zone's breadth-first passes over every place (docs/REMASTER-ZONE.md): ground, grass, trees, rocks and cliffs, water and light (ccb5ac4, d2bf64f, c76c849, c2d267f, baa254d)
- `crossroads` Crossroads Cairn (landmark, at 0, 0) -> 5.13: the crossroads. Now **remade**: the zone's breadth-first passes over every place (docs/REMASTER-ZONE.md): ground, grass, trees, rocks and cliffs, water and light (ccb5ac4, d2bf64f, c76c849, c2d267f, baa254d)
- `wolf_meadows` Wolf Meadows (landmark, at -120, 70) -> 4.8: the Wolf Meadows. Now **remade**: the zone's breadth-first passes over every place (docs/REMASTER-ZONE.md): ground, grass, trees, rocks and cliffs, water and light (ccb5ac4, d2bf64f, c76c849, c2d267f, baa254d)
- `wolf_den` Den of the Grey Mother (den, at -200, 104) -> 8.9b: any other named place. Now **short**: the zone passes reach its ground, but its own build (src/world/props.ts) is V1's: its order's look (6.9, 7.9, 8.9, 8.9b) was not reached; picture: none
- `lone_tree` The Wishing Elm (landmark, at -128, 44) -> 8.9b: the elm. Now **remade**: the zone's breadth-first passes over every place (docs/REMASTER-ZONE.md): ground, grass, trees, rocks and cliffs, water and light (ccb5ac4, d2bf64f, c76c849, c2d267f, baa254d)
- `poplar_grove` Poplar Shallows (landmark, at -150, 204) -> 5.13: the shallows. Now **remade**: the zone's breadth-first passes over every place (docs/REMASTER-ZONE.md): ground, grass, trees, rocks and cliffs, water and light (ccb5ac4, d2bf64f, c76c849, c2d267f, baa254d)
- `reed_marsh` Heron Marsh (landmark, at 150, 208) -> 5.13: the marsh. Now **remade**: the zone's breadth-first passes over every place (docs/REMASTER-ZONE.md): ground, grass, trees, rocks and cliffs, water and light (ccb5ac4, d2bf64f, c76c849, c2d267f, baa254d)
- `kurgan_field` Field of Kings (landmark, at 150, 70) -> 6.9: the Field of Kings. Now **short**: the zone passes reach its ground, but its own build (src/world/props.ts) is V1's: its order's look (6.9, 7.9, 8.9, 8.9b) was not reached; picture: none
- `stone_ring` Circle of the Watchers (arena, at 190, 138) -> 6.9: the circle. Now **short**: the zone passes reach its ground, but its own build (src/world/props.ts) is V1's: its order's look (6.9, 7.9, 8.9, 8.9b) was not reached; picture: none
- `barrow_door` Barrow of the Forty (dungeon, at 112, 64) -> 8.9: the barrow; 8.1 the fight at its door. Now **short**: V1's barrow door (src/world/barrow.ts untouched); 8.1 fights at it (98ad72d); picture: docs/look/zone/grille1/board.jpg
- `great_mound` The Golden Mound (landmark, at 168, 88) -> 8.9: the Golden Mound. Now **short**: the zone passes reach its ground, but its own build (src/world/props.ts) is V1's: its order's look (6.9, 7.9, 8.9, 8.9b) was not reached; picture: none
- `mound_crown` Crown of the Mound (vista, at 168, 88) -> 8.9: the Golden Mound. Now **short**: the zone passes reach its ground, but its own build (src/world/props.ts) is V1's: its order's look (6.9, 7.9, 8.9, 8.9b) was not reached; picture: none
- `panlong` Panlong Valley (landmark, at -4, -100) -> 8.9b: the Panlong road and its pass. Now **remade**: the zone's breadth-first passes over every place (docs/REMASTER-ZONE.md): ground, grass, trees, rocks and cliffs, water and light (ccb5ac4, d2bf64f, c76c849, c2d267f, baa254d)
- `dragon_climb` Coiling Dragon Climb (landmark, at 84, -110) -> 4.8: the Coiling Dragon road. Now **remade**: the zone's breadth-first passes over every place (docs/REMASTER-ZONE.md): ground, grass, trees, rocks and cliffs, water and light (ccb5ac4, d2bf64f, c76c849, c2d267f, baa254d)
- `sky_rim` Rim of the Sky (vista, at 112, -84) -> 4.8: the Rim. Now **remade**: the zone's breadth-first passes over every place (docs/REMASTER-ZONE.md): ground, grass, trees, rocks and cliffs, water and light (ccb5ac4, d2bf64f, c76c849, c2d267f, baa254d)
- `sky_grasslands` Sky Grasslands (landmark, at 172, -150) -> 5.13: the Sky Meadow. Now **remade**: the zone's breadth-first passes over every place (docs/REMASTER-ZONE.md): ground, grass, trees, rocks and cliffs, water and light (ccb5ac4, d2bf64f, c76c849, c2d267f, baa254d)
- `herd_yurt` Horse-Master's Yurt (npc, at 150, -150) -> 6.9: the high camp; 6.4 its site. Now **remade**: the zone's breadth-first passes over every place (docs/REMASTER-ZONE.md): ground, grass, trees, rocks and cliffs, water and light (ccb5ac4, d2bf64f, c76c849, c2d267f, baa254d)
- `herd_range` The Running Ground (arena, at 186, -128) -> 4.8: the Running Ground. Now **remade**: the zone's breadth-first passes over every place (docs/REMASTER-ZONE.md): ground, grass, trees, rocks and cliffs, water and light (ccb5ac4, d2bf64f, c76c849, c2d267f, baa254d)
- `storm_ground` Tengri's Table (arena, at 190, -184) -> 7.9: Tengri's Table. Now **short**: the zone passes reach its ground, but its own build (src/world/props.ts) is V1's: its order's look (6.9, 7.9, 8.9, 8.9b) was not reached; picture: none
- `eagle_rock` Eagle Rock (vista, at 230, -78) -> 7.9: Eagle Rock. Now **short**: the zone passes reach its ground, but its own build (src/world/props.ts) is V1's: its order's look (6.9, 7.9, 8.9, 8.9b) was not reached; picture: none
- `tarn` Mirror Tarn (landmark, at 118, -196) -> 7.9: the tarn. Now **remade**: the zone's breadth-first passes over every place (docs/REMASTER-ZONE.md): ground, grass, trees, rocks and cliffs, water and light (ccb5ac4, d2bf64f, c76c849, c2d267f, baa254d)
- `lotus_mouth` Snow Lotus Valley (landmark, at -62, -54) -> 6.9: the Snow Lotus valley. Now **remade**: the zone's breadth-first passes over every place (docs/REMASTER-ZONE.md): ground, grass, trees, rocks and cliffs, water and light (ccb5ac4, d2bf64f, c76c849, c2d267f, baa254d)
- `eagle_hut` Eagle Hunter's Hut (npc, at -84, -108) -> 6.9: the Snow Lotus valley. Now **short**: the zone passes reach its ground, but its own build (src/world/props.ts) is V1's: its order's look (6.9, 7.9, 8.9, 8.9b) was not reached; picture: none
- `waterfall` Veil of the Snow Maiden (landmark, at -138, -150) -> 7.9: the fall. Now **remade**: the zone's breadth-first passes over every place (docs/REMASTER-ZONE.md): ground, grass, trees, rocks and cliffs, water and light (ccb5ac4, d2bf64f, c76c849, c2d267f, baa254d)
- `veil_cave` Behind the Veil (secret, at -139.9, -151.9) -> 7.9: the cave behind the fall; 6.1a its puzzle. Now **short**: the Veil's wall is remade (c76c849), the cave's puzzle is a stand-in (DECISIONS 6.1a); picture: docs/look/zone/puzzles1/board.jpg
- `glacier_lake` Lake of the Sleeping Sky (vista, at -152, -176) -> 6.9: the lake. Now **remade**: the zone's breadth-first passes over every place (docs/REMASTER-ZONE.md): ground, grass, trees, rocks and cliffs, water and light (ccb5ac4, d2bf64f, c76c849, c2d267f, baa254d)
- `leopard_crags` Leopard Crags (den, at -104, -196) -> 6.9: the crags. Now **remade**: the zone's breadth-first passes over every place (docs/REMASTER-ZONE.md): ground, grass, trees, rocks and cliffs, water and light (ccb5ac4, d2bf64f, c76c849, c2d267f, baa254d)
- `lotus_ledge` Lotus Ledge (secret, at -212, -150) -> 8.6: the climb to the snow line; 8.9b its board. Now **remade**: b658ebe and f5c4638, the climb to the snow line and the Snow Crag (docs/look/zone/snow-crag2/)
- `riders_ridge` Ridge of Riders (landmark, at -150, -62) -> 7.9: the ridge. Now **remade**: the zone's breadth-first passes over every place (docs/REMASTER-ZONE.md): ground, grass, trees, rocks and cliffs, water and light (ccb5ac4, d2bf64f, c76c849, c2d267f, baa254d)
- `ridge_cairn` Cairn of the Nine Tails (vista, at -186, -78) -> 8.9b: the cairn. Now **short**: the zone passes reach its ground, but its own build (src/world/props.ts) is V1's: its order's look (6.9, 7.9, 8.9, 8.9b) was not reached; picture: none
- `pass_shrine` Shrine of the Pass (landmark, at 6, -172) -> 8.9b: the shrine. Now **short**: the zone passes reach its ground, but its own build (src/world/props.ts) is V1's: its order's look (6.9, 7.9, 8.9, 8.9b) was not reached; picture: none

### road (11)

From src/world/layout.ts, ROADS.

- `south` River Road (road) -> 4.8a: the four roads. Now **remade**: 257ed1b and the ground passes: worn, ragged edges (docs/look/zone/ground-pass1/)
- `north` Panlong Road (road) -> 8.9b: the Panlong road; 4.8a the four roads. Now **remade**: 257ed1b and the ground passes: worn, ragged edges (docs/look/zone/ground-pass1/)
- `east` Kings Road (road) -> 4.8a: the four roads. Now **remade**: 257ed1b and the ground passes: worn, ragged edges (docs/look/zone/ground-pass1/)
- `west` Wolf Road (road) -> 4.8a: the four roads. Now **remade**: 257ed1b and the ground passes: worn, ragged edges (docs/look/zone/ground-pass1/)
- `sky` Coiling Dragon Climb (road) -> 4.8: the Coiling Dragon road. Now **remade**: 257ed1b and the ground passes: worn, ragged edges (docs/look/zone/ground-pass1/)
- `lotus` Snow Lotus Trail (trail) -> 6.9: the Snow Lotus valley. Now **remade**: 257ed1b and the ground passes: worn, ragged edges (docs/look/zone/ground-pass1/)
- `camp` Camp Path (trail) -> 4.8: the camp. Now **remade**: 257ed1b and the ground passes: worn, ragged edges (docs/look/zone/ground-pass1/)
- `kurgan` Mound Path (trail) -> 6.9: the Field of Kings. Now **remade**: 257ed1b and the ground passes: worn, ragged edges (docs/look/zone/ground-pass1/)
- `ridge` Shepherds Ramp (trail) -> 8.2: the drive on the Shepherds Ramp; 8.9b its board. Now **remade**: 257ed1b and the ground passes: worn, ragged edges (docs/look/zone/ground-pass1/)
- `plateau` Herd Track (trail) -> 4.8: the Running Ground. Now **remade**: 257ed1b and the ground passes: worn, ragged edges (docs/look/zone/ground-pass1/)
- `meadow` Hunters Trail (trail) -> 4.8: the Wolf Meadows. Now **remade**: 257ed1b and the ground passes: worn, ragged edges (docs/look/zone/ground-pass1/)

### barrow room (6)

From src/play/dungeon-plan.ts, ROOMS.

- `antechamber` Antechamber of the Forty (antechamber) -> 8.9: the barrow room by room; 8.3 each room asks something. Now **short**: each room asks something (8.3: 01d392f, 70fe292), but the rooms are V1's build (src/world/barrow.ts untouched): 8.9 was not reached; picture: docs/look/zone/grille1/board.jpg
- `hall_forty` Hall of the Forty (hall) -> 8.9: the barrow room by room; 8.3 each room asks something. Now **short**: each room asks something (8.3: 01d392f, 70fe292), but the rooms are V1's build (src/world/barrow.ts untouched): 8.9 was not reached; picture: docs/look/zone/grille1/board.jpg
- `ossuary` The Ossuary (ossuary) -> 8.9: the barrow room by room; 8.3 each room asks something. Now **short**: each room asks something (8.3: 01d392f, 70fe292), but the rooms are V1's build (src/world/barrow.ts untouched): 8.9 was not reached; picture: docs/look/zone/grille1/board.jpg
- `chasm` The Chasm (chasm) -> 8.9: the barrow room by room; 8.3 each room asks something. Now **short**: each room asks something (8.3: 01d392f, 70fe292), but the rooms are V1's build (src/world/barrow.ts untouched): 8.9 was not reached; picture: docs/look/zone/grille1/board.jpg
- `guardian_vault` Vault of the Guardian (vault) -> 8.9: the barrow room by room; 8.3 each room asks something. Now **short**: each room asks something (8.3: 01d392f, 70fe292), but the rooms are V1's build (src/world/barrow.ts untouched): 8.9 was not reached; picture: docs/look/zone/grille1/board.jpg
- `gold_chamber` Chamber of the Sleeper (gold) -> 8.9: the barrow room by room; 8.3 each room asks something. Now **short**: each room asks something (8.3: 01d392f, 70fe292), but the rooms are V1's build (src/world/barrow.ts untouched): 8.9 was not reached; picture: docs/look/zone/grille1/board.jpg

### screen (52)

From menus.ts Panel, front.ts cards, hud.ts and ridingviews.ts data-k, floaters.ts.

- `talk` Conversation: who speaks, the line typed out, choices (menus.ts .tk) -> 4.7: the talk screen; 4.1a stages every talk. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `panel_bag` Saddlebags: gear slots, stats, the bag grid -> 4.7: the bag and the sheet for rider and horse. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `panel_quests` Journal: the active quests -> 5.10: the journal as Saule's song; 4.7 its screen. Now **remade**: fc2a4b5, the journal as Saule's song (5.10)
- `panel_map` Map of the Nalati Grasslands, with progress and legend -> 4.7: the map, with pins that show in the world. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `panel_pause` Rest a Moment: settings, save, unstuck, new journey, keys -> 4.7: a pause screen; 4.7a its settings. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `panel_shop` Trade: buy and sell -> 4.7: the shop. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `panel_board` Bounty Board -> 4.7: the board; 5.7 its jobs. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `panel_name` Naming the horse -> 4.4: name him. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `card_title` Title card over a live view of the camp -> 2.12: the title; 4.6b choosing the rider. Now **remade**: f9cdea9 and 8bd5c18, the title and the loading screen in Brass; choosing the rider (4.6b) was not built
- `card_dead` The card when the rider falls -> 4.7: the screen after a fall; 5.12 you wake at a fire. Now **remade**: 7268cd3, you wake at the nearest fire (5.12)
- `card_end` The last card when the main story is told -> 8.4a: the last card, then the credits. Now **remade**: e02a448, the last card, then the credits (8.4a)
- `card_black` A fade to black between scenes -> kept: a plain cut to black between scenes; no order asks for more. Now **kept**: a plain cut to black between scenes; no order asks for more
- `hud_hurt` Hurt vignette -> 2.12: the quiet HUD. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `hud_dir` Direction a hurt came from -> 2.12: the quiet HUD; 4.9 a blow from behind is heard first. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `hud_lvl` Level badge -> 2.12: the quiet HUD. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `hud_who` Rider name plate -> 2.12: the quiet HUD. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `hud_whosub` Horse name under it -> 2.12: the quiet HUD. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `hud_hp` Health bar -> 2.12: the quiet HUD. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `hud_st` Stamina bar -> 2.12: the quiet HUD. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `hud_sd` Horse's wind bar -> 2.12: the quiet HUD. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `hud_buffs` Food and drink buffs -> 2.12: the quiet HUD. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `hud_zone` Name of the place you are in -> 2.12: the quiet HUD. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `hud_map` Minimap -> 4.7: the map and minimap. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `hud_clock` Clock of the day -> 2.12: the quiet HUD. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `hud_quest` Quest tracker -> 4.7: the desktop's tracker; 6.3 the arrow leaves once she is yours. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `hud_menu` Menu buttons (journal, bag, map, pause) -> 2.12: the quiet HUD. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `hud_boss` Boss bar with name, title and phase pips -> 2.12: the quiet HUD. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `hud_cross` Crosshair with the draw ring -> 4.5: an aim a thumb can hold. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `hud_mark` Hit marker -> 4.7: the numbers a blow raises. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `hud_prompt` Interaction prompt -> 2.11a: the prompt. Now **remade**: 57b97de, the hands on a phone, on keys and on a pad (2.11a; docs/look/hands/board.jpg)
- `hud_feed` Feed of gains and messages -> 5.2: the chat, one fading line on a phone. Now **remade**: e73b762 and 689b099, the chat, one fading line on a phone (5.2)
- `hud_banner` Banner for quests, places and levels -> 2.12: the quiet HUD. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `hud_stick` Touch stick -> 2.11a: the hands on a phone; 2.12 five things under the right thumb. Now **remade**: 57b97de, the hands on a phone, on keys and on a pad (2.11a; docs/look/hands/board.jpg)
- `hud_padl` Left-thumb buttons -> 2.11a: the hands on a phone; 2.12 five things under the right thumb. Now **remade**: 57b97de, the hands on a phone, on keys and on a pad (2.11a; docs/look/hands/board.jpg)
- `hud_pad` Right-thumb buttons -> 2.11a: the hands on a phone; 2.12 five things under the right thumb. Now **remade**: 57b97de, the hands on a phone, on keys and on a pad (2.11a; docs/look/hands/board.jpg)
- `hud_bar` Desktop action bar -> 4.7: the desktop's bar with its keys. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `hud_sd2` Desktop horse's wind bar -> 4.7: the desktop's bar with its keys. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `hud_hp2` Desktop health bar -> 4.7: the desktop's bar with its keys. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `hud_st2` Desktop stamina bar -> 4.7: the desktop's bar with its keys. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `hud_slots` Desktop skill and item slots -> 4.7: the desktop's bar with its keys. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `hud_xp` Experience bar -> 2.12: the quiet HUD. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `floater_numbers` Damage numbers (floaters.ts fl-num) -> 4.7: the numbers a blow raises. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `floater_plates` Name plates over enemies, by tier (floaters.ts fl-plate) -> 4.7: names over heads; 5.12 coloured by level. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `floater_tags` Name tags over people with quest marks (floaters.ts fl-tag) -> 4.7: names over heads. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `ride_top` Race and kokpar header: clock, place, score (ridingviews.ts rd-top) -> 4.7: the race screen; 5.5 the races. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `ride_warn` Race warning: off course, missed gate (ridingviews.ts rd-warn) -> 4.7: the race screen; 5.5 the races. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `ride_count` Race countdown (ridingviews.ts rd-count) -> 4.7: the race screen; 5.5 the races. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `ride_bal` Breaking the stallion: balance and trust (ridingviews.ts rd-bal) -> 4.4: choose one, swing up, stay on. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `ride_tug` Kokpar tug of war (ridingviews.ts rd-tug) -> 4.7: the kokpar screen; 5.6 kokpar. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `ride_card` Offer card to start a race or match (ridingviews.ts rd-card) -> 4.7: a job offered and handed in. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `touch_guide` The thumbs' guide on a phone (menus.ts TOUCH_GUIDE) -> 4.7: a journal page listing each verb once learned. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `key_list` The key list on a desktop (menus.ts pause panel) -> 4.7a: keys that can be changed; 4.7 the verb page. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)

### setting (12)

From menus.ts pause panel, input.ts InputSettings, engine.ts QUALITIES.

- `look_speed` Look speed, one slider for touch and mouse (menus.ts data-s="look") -> 4.7a: look speed for touch and for the mouse. Now **remade**: 3860f4c, the settings, the pad and the save (4.7a)
- `sound_volume` Sound, one volume (menus.ts data-s="vol") -> 4.7a: four volumes. Now **remade**: 3860f4c, the settings, the pad and the save (4.7a)
- `invert_look` Invert look up and down (menus.ts data-a="inv") -> 4.7a: invert. Now **remade**: 3860f4c, the settings, the pad and the save (4.7a)
- `graphics` Graphics: Auto, Smooth, Balanced, Rich (menus.ts data-a="gfx") -> 4.7a: the four graphics levels. Now **remade**: 3860f4c, the settings, the pad and the save (4.7a)
- `save_now` Save now (menus.ts data-a="save") -> 4.7a: the save. Now **remade**: 3860f4c, the settings, the pad and the save (4.7a)
- `unstuck` Unstuck (menus.ts data-a="unstuck") -> 4.7: the pause screen. Now **remade**: 8bd5c18, the pause screen in Brass (4.7)
- `new_journey` Start a new journey (menus.ts data-a="wipe") -> 4.7: the pause screen. Now **remade**: 8bd5c18, the pause screen in Brass (4.7)
- `autosave` The save, one copy under nalati. keys (src/game/saves.ts) -> 4.7a: a second copy, written to a file and read back. Now **remade**: 3860f4c, the settings, the pad and the save (4.7a)
- `quality_low` Quality tier low (engine.ts QUALITIES, ?q=) -> 2.1g: the phone tier; 4.7a the four graphics levels. Now **remade**: 24f1892 and 3860f4c, the phone tier and five graphics levels
- `quality_medium` Quality tier medium (engine.ts QUALITIES, ?q=) -> 2.1g: the phone tier; 4.7a the four graphics levels. Now **remade**: 24f1892 and 3860f4c, the phone tier and five graphics levels
- `quality_high` Quality tier high (engine.ts QUALITIES, ?q=) -> 2.1g: the phone tier; 4.7a the four graphics levels. Now **remade**: 24f1892 and 3860f4c, the phone tier and five graphics levels
- `quality_ultra` Quality tier ultra (engine.ts QUALITIES, ?q=) -> 2.1g: the phone tier; 4.7a the four graphics levels. Now **remade**: 24f1892 and 3860f4c, the phone tier and five graphics levels

### sound effect (113)

From src/audio/synth/sfx.ts, SFX.

- `step_grass` Sound: step_grass -> 4.9b: steps on each ground. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `step_dirt` Sound: step_dirt -> 4.9b: steps on each ground. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `step_stone` Sound: step_stone -> 4.9b: steps on each ground. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `step_water` Sound: step_water -> 4.9b: steps on each ground. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `step_snow` Sound: step_snow -> 4.9b: steps on each ground. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `step_wood` Sound: step_wood -> 4.9b: steps on each ground. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `hoof_grass` Sound: hoof_grass -> 2.11: each gait on each ground the corner has. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `hoof_dirt` Sound: hoof_dirt -> 2.11: each gait on each ground the corner has. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `hoof_stone` Sound: hoof_stone -> 2.11: each gait on each ground the corner has. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `hoof_water` Sound: hoof_water -> 2.11: each gait on each ground the corner has. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `hoof_wood` Sound: hoof_wood -> 2.11: each gait on each ground the corner has. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `jump` Sound: jump -> 4.9b: no event of the opening without a sound. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `land` Sound: land -> 4.9b: no event of the opening without a sound. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `land_heavy` Sound: land_heavy -> 4.9b: no event of the opening without a sound. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `dodge` Sound: dodge -> 4.9b: no event of the opening without a sound. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `cloth` Sound: cloth -> 4.9b: no event of the opening without a sound. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `neigh` Sound: neigh -> 2.11: the horse at the corner. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `snort` Sound: snort -> 2.11: the horse at the corner. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `whinny_far` Sound: whinny_far -> 2.11: the horse at the corner. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `horse_rear` Sound: horse_rear -> 2.11: the horse at the corner. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `horse_gallop_breath` Sound: horse_gallop_breath -> 2.11: the horse at the corner. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `tack_jingle` Sound: tack_jingle -> 2.11: the horse at the corner. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `whistle` Sound: whistle -> 4.9b: the whistle, first in chapter 3. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `swing_light` Sound: swing_light -> 4.9b: each strike of the sabre. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `swing_heavy` Sound: swing_heavy -> 4.9b: each strike of the sabre. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `swing_spear` Sound: swing_spear -> 6.9a: the lance. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `swing_axe` Sound: swing_axe -> 6.9a: the axe. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `hit_flesh` Sound: hit_flesh -> 4.9b: each strike, guard and hit. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `hit_flesh_heavy` Sound: hit_flesh_heavy -> 4.9b: each strike, guard and hit. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `hit_stone` Sound: hit_stone -> 6.9a: the stones. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `hit_armor` Sound: hit_armor -> 8.9a: the wights and the Guardian. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `hit_bone` Sound: hit_bone -> 8.9a: the wights and the Guardian. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `hit_ghost` Sound: hit_ghost -> 7.9a: the Host. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `hit_wood` Sound: hit_wood -> 4.9b: each strike, guard and hit. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `parry` Sound: parry -> 4.9b: each strike, guard and hit. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `crit` Sound: crit -> 4.9b: each strike, guard and hit. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `kill` Sound: kill -> 4.9b: each strike, guard and hit. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `lance_impact` Sound: lance_impact -> 6.9a: the lance. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `bow_draw` Sound: bow_draw -> 4.9b: the bow. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `bow_full` Sound: bow_full -> 4.9b: the bow. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `bow_release` Sound: bow_release -> 4.9b: the bow. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `arrow_flyby` Sound: arrow_flyby -> 4.9b: the bow. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `arrow_hit_flesh` Sound: arrow_hit_flesh -> 4.9b: the bow. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `arrow_hit_wood` Sound: arrow_hit_wood -> 4.9b: the bow. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `arrow_hit_stone` Sound: arrow_hit_stone -> 4.9b: the bow. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `arrow_hit_ground` Sound: arrow_hit_ground -> 4.9b: the bow. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `javelin_throw` Sound: javelin_throw -> 4.9b: the javelins of chapter 4. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `javelin_hit` Sound: javelin_hit -> 4.9b: the javelins of chapter 4. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `headshot` Sound: headshot -> 4.9b: each strike, guard and hit. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `wolf_growl` Sound: wolf_growl -> 4.9b: the voices of wolf and boar. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `wolf_howl` Sound: wolf_howl -> 4.9b: the voices of wolf and boar. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `wolf_bite` Sound: wolf_bite -> 4.9b: the voices of wolf and boar. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `wolf_yelp` Sound: wolf_yelp -> 4.9b: the voices of wolf and boar. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `leopard_snarl` Sound: leopard_snarl -> 6.9a: the leopards. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `leopard_roar` Sound: leopard_roar -> 6.9a: the leopards. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `boar_squeal` Sound: boar_squeal -> 4.9b: the voices of wolf and boar. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `boar_grunt` Sound: boar_grunt -> 4.9b: the voices of wolf and boar. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `sheep_bleat` Sound: sheep_bleat -> 2.11: sheep. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `deer_bark` Sound: deer_bark -> 5.13b: the air of each place. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `marmot_whistle` Sound: marmot_whistle -> 5.13b: the air of each place. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `eagle_cry` Sound: eagle_cry -> 6.9a: the eagle of chapter 6. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `eagle_swoop` Sound: eagle_swoop -> 6.9a: the eagle of chapter 6. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `eagle_strike` Sound: eagle_strike -> 6.9a: the eagle of chapter 6. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `stone_wake` Sound: stone_wake -> 6.9a: the stones waking. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `stone_step` Sound: stone_step -> 6.9a: the stones waking. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `stone_slam` Sound: stone_slam -> 6.9a: the stones waking. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `stone_crumble` Sound: stone_crumble -> 6.9a: the stones waking. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `wight_moan` Sound: wight_moan -> 8.9a: the wights. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `wight_rattle` Sound: wight_rattle -> 8.9a: the wights. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `ghost_wail` Sound: ghost_wail -> 7.9a: the Host. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `ghost_gallop_far` Sound: ghost_gallop_far -> 7.9a: the Host. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `giant_step` Sound: giant_step -> 7.9a: the Storm Walker. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `giant_roar` Sound: giant_roar -> 7.9a: the Storm Walker. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `giant_slam` Sound: giant_slam -> 7.9a: the Storm Walker. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `khan_laugh` Sound: khan_laugh -> 8.9a: the Khan. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `khan_roar` Sound: khan_roar -> 8.9a: the Khan. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `gold_shatter` Sound: gold_shatter -> 8.9a: the Khan. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `mound_burst` Sound: mound_burst -> 8.9a: the Khan. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `spirit_release` Sound: spirit_release -> 8.9a: the Khan. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `thunder_near` Sound: thunder_near -> 7.9a: each stroke with a twin you can see. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `thunder_far` Sound: thunder_far -> 7.9a: each stroke with a twin you can see. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `lightning_crack` Sound: lightning_crack -> 7.9a: each stroke with a twin you can see. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `pickup` Sound: pickup -> 4.9b: the camp and the screens. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `pickup_rare` Sound: pickup_rare -> 4.9b: the camp and the screens. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `chest_open` Sound: chest_open -> 5.13b: the people at their work. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `door_stone` Sound: door_stone -> 8.9a: the barrow's air. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `lever` Sound: lever -> 8.9a: the barrow's air. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `ribbon_tie` Sound: ribbon_tie -> 5.13b: the people at their work. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `campfire_pop` Sound: campfire_pop -> 4.9b: the camp and the screens. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `splash` Sound: splash -> 2.11: water. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `splash_big` Sound: splash_big -> 2.11: water. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `coin` Sound: coin -> 4.9b: the camp and the screens. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `flask_drink` Sound: flask_drink -> 4.9b: the camp and the screens. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `eat` Sound: eat -> 4.9b: the camp and the screens. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `ui_tap` Sound: ui_tap -> 4.9b: the screens. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `ui_open` Sound: ui_open -> 4.9b: the screens. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `ui_close` Sound: ui_close -> 4.9b: the screens. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `ui_tab` Sound: ui_tab -> 4.9b: the screens. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `ui_equip` Sound: ui_equip -> 4.9b: the screens. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `ui_error` Sound: ui_error -> 4.9b: the screens. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `ui_buy` Sound: ui_buy -> 4.9b: the screens. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `ui_confirm` Sound: ui_confirm -> 4.9b: the screens. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `quest_tick` Sound: quest_tick -> 4.9b: the screens. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `xp_tick` Sound: xp_tick -> 4.9b: the screens. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `heartbeat` Sound: heartbeat -> 4.9b: no event of the opening without a sound. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `low_stamina` Sound: low_stamina -> 4.9b: no event of the opening without a sound. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `horn_start` Sound: horn_start -> 5.13b: the races and kokpar. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `checkpoint` Sound: checkpoint -> 5.13b: the races and kokpar. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `finish` Sound: finish -> 5.13b: the races and kokpar. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `countdown` Sound: countdown -> 5.13b: the races and kokpar. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `kokpar_grab` Sound: kokpar_grab -> 5.13b: the races and kokpar. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `kokpar_score` Sound: kokpar_score -> 5.13b: the races and kokpar. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)
- `crowd_cheer` Sound: crowd_cheer -> 5.13b: the races and kokpar. Now **kept**: V1's synth recipe stands (src/audio/synth/sfx.ts, no line of V1's changed): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it from its own events (e475104, e527098, 8dcd878)

### ambient loop (16)

From src/audio/synth/loops.ts, LOOPS.

- `wind` Loop: wind -> 2.11: wind. Now **kept**: V1's synth recipe stands (src/audio/synth/loops.ts): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it by place and hour (e527098, 0e58a95, 8dcd878)
- `wind_high` Loop: wind_high -> 5.13b: the ridge. Now **kept**: V1's synth recipe stands (src/audio/synth/loops.ts): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it by place and hour (e527098, 0e58a95, 8dcd878)
- `grass_rustle` Loop: grass_rustle -> 2.11: wind. Now **kept**: V1's synth recipe stands (src/audio/synth/loops.ts): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it by place and hour (e527098, 0e58a95, 8dcd878)
- `river` Loop: river -> 2.11: water. Now **kept**: V1's synth recipe stands (src/audio/synth/loops.ts): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it by place and hour (e527098, 0e58a95, 8dcd878)
- `stream` Loop: stream -> 5.13b: the air of each place. Now **kept**: V1's synth recipe stands (src/audio/synth/loops.ts): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it by place and hour (e527098, 0e58a95, 8dcd878)
- `waterfall` Loop: waterfall -> 7.9a: the fall. Now **kept**: V1's synth recipe stands (src/audio/synth/loops.ts): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it by place and hour (e527098, 0e58a95, 8dcd878)
- `rain` Loop: rain -> 4.9b: the camp by the hour. Now **kept**: V1's synth recipe stands (src/audio/synth/loops.ts): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it by place and hour (e527098, 0e58a95, 8dcd878)
- `storm_rumble` Loop: storm_rumble -> 7.9a: the storm. Now **kept**: V1's synth recipe stands (src/audio/synth/loops.ts): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it by place and hour (e527098, 0e58a95, 8dcd878)
- `fire` Loop: fire -> 4.9b: the camp by the hour. Now **kept**: V1's synth recipe stands (src/audio/synth/loops.ts): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it by place and hour (e527098, 0e58a95, 8dcd878)
- `cave_drone` Loop: cave_drone -> 8.9a: the barrow's air. Now **kept**: V1's synth recipe stands (src/audio/synth/loops.ts): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it by place and hour (e527098, 0e58a95, 8dcd878)
- `crickets_night` Loop: crickets_night -> 4.9b: the camp by the hour. Now **kept**: V1's synth recipe stands (src/audio/synth/loops.ts): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it by place and hour (e527098, 0e58a95, 8dcd878)
- `birds_day` Loop: birds_day -> 5.13b: the air of each place. Now **kept**: V1's synth recipe stands (src/audio/synth/loops.ts): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it by place and hour (e527098, 0e58a95, 8dcd878)
- `stampede` Loop: stampede -> 7.9a: sixty horses at a run. Now **kept**: V1's synth recipe stands (src/audio/synth/loops.ts): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it by place and hour (e527098, 0e58a95, 8dcd878)
- `gallop_wind` Loop: gallop_wind -> 2.11: each gait. Now **kept**: V1's synth recipe stands (src/audio/synth/loops.ts): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it by place and hour (e527098, 0e58a95, 8dcd878)
- `bow_tension` Loop: bow_tension -> 4.9b: no event of the opening without a sound. Now **kept**: V1's synth recipe stands (src/audio/synth/loops.ts): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it by place and hour (e527098, 0e58a95, 8dcd878)
- `heartbeat_low` Loop: heartbeat_low -> 4.9b: no event of the opening without a sound. Now **kept**: V1's synth recipe stands (src/audio/synth/loops.ts): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); V2 plays it by place and hour (e527098, 0e58a95, 8dcd878)

### music state (11)

From src/audio/music.ts, MUSIC_STATES.

- `title` Music: title -> 4.9b: the score of the first act. Now **short**: V1's state plays; the acts' themes reach the camp, the day and the gallop only (DECISIONS 5.13b: 'Dusk and night keep one score for both acts'); picture: none
- `camp` Music: camp -> 4.9b: the score of the first act. Now **remade**: f541935, the fire tune in the camp's score every act (8.9a)
- `explore_day` Music: explore_day -> 5.13b: the score of the open valley. Now **remade**: 8dcd878, each act's theme sets its phrases (5.13b)
- `explore_dusk` Music: explore_dusk -> 5.13b: the score of the open valley. Now **short**: V1's state plays; the acts' themes reach the camp, the day and the gallop only (DECISIONS 5.13b: 'Dusk and night keep one score for both acts'); picture: none
- `explore_night` Music: explore_night -> 5.13b: the score of the open valley. Now **short**: V1's state plays; the acts' themes reach the camp, the day and the gallop only (DECISIONS 5.13b: 'Dusk and night keep one score for both acts'); picture: none
- `gallop` Music: gallop -> 2.11: the dombra taking its beat from the gait. Now **remade**: e475104 and 8dcd878, the dombra on the gait's footfalls and the act's cry
- `combat` Music: combat -> 4.9b: the score of the first act. Now **short**: V1's state plays; the acts' themes reach the camp, the day and the gallop only (DECISIONS 5.13b: 'Dusk and night keep one score for both acts'); picture: none
- `boss` Music: boss -> 6.9a: the score of the second act. Now **short**: V1's state plays; the acts' themes reach the camp, the day and the gallop only (DECISIONS 5.13b: 'Dusk and night keep one score for both acts'); picture: none
- `storm` Music: storm -> 7.9a: the storm. Now **short**: V1's state plays; the acts' themes reach the camp, the day and the gallop only (DECISIONS 5.13b: 'Dusk and night keep one score for both acts'); picture: none
- `dungeon` Music: dungeon -> 8.9a: the barrow's air. Now **short**: V1's state plays; the acts' themes reach the camp, the day and the gallop only (DECISIONS 5.13b: 'Dusk and night keep one score for both acts'); picture: none
- `victory` Music: victory -> 8.9a: the sunrise. Now **short**: V1's state plays; the acts' themes reach the camp, the day and the gallop only (DECISIONS 5.13b: 'Dusk and night keep one score for both acts'); picture: none

### stinger (10)

From src/audio/music.ts, STINGER_IDS.

- `quest_start` Stinger: quest_start -> 4.9b: the screens. Now **kept**: V1's synth recipe stands (src/audio/music.ts STINGERS): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); StorySound plays it (e527098)
- `quest_done` Stinger: quest_done -> 4.9b: the screens. Now **kept**: V1's synth recipe stands (src/audio/music.ts STINGERS): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); StorySound plays it (e527098)
- `level_up` Stinger: level_up -> 4.9b: the screens. Now **kept**: V1's synth recipe stands (src/audio/music.ts STINGERS): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); StorySound plays it (e527098)
- `discover` Stinger: discover -> 4.9b: the screens. Now **kept**: V1's synth recipe stands (src/audio/music.ts STINGERS): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); StorySound plays it (e527098)
- `boss_intro` Stinger: boss_intro -> 6.9a: the score of the second act. Now **kept**: V1's synth recipe stands (src/audio/music.ts STINGERS): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); StorySound plays it (e527098)
- `death` Stinger: death -> 4.9b: the screens. Now **kept**: V1's synth recipe stands (src/audio/music.ts STINGERS): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); StorySound plays it (e527098)
- `victory` Stinger: victory -> 8.9a: the sunrise. Now **kept**: V1's synth recipe stands (src/audio/music.ts STINGERS): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); StorySound plays it (e527098)
- `medal` Stinger: medal -> 5.13b: the races. Now **kept**: V1's synth recipe stands (src/audio/music.ts STINGERS): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); StorySound plays it (e527098)
- `dusk` Stinger: dusk -> 4.9b: the camp by the hour. Now **kept**: V1's synth recipe stands (src/audio/music.ts STINGERS): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); StorySound plays it (e527098)
- `dawn` Stinger: dawn -> 4.9b: the camp by the hour. Now **kept**: V1's synth recipe stands (src/audio/music.ts STINGERS): 2.11 chose to make every sound in code on V1's synth (DECISIONS 2.11, approach A); StorySound plays it (e527098)

### button (25)

From src/core/input.ts, type Btn and KEYS; hud.ts PAD.

- `attack` attack: LMB; a touch button -> 2.11a: the hands on a phone, on keys and on a pad. Now **remade**: 57b97de, one place on a phone, on keys and on a pad (2.11a; docs/look/hands/board.jpg)
- `fire` fire: LMB; a touch button -> 2.11a: placed; proved in 4.5. Now **remade**: 57b97de, one place on a phone, on keys and on a pad (2.11a; docs/look/hands/board.jpg)
- `aim` aim: RMB; a touch button -> 2.11a: placed; proved in 4.5. Now **remade**: 57b97de, one place on a phone, on keys and on a pad (2.11a; docs/look/hands/board.jpg)
- `jump` jump: Space; a touch button -> 2.11a: the hands on a phone, on keys and on a pad. Now **remade**: 57b97de, one place on a phone, on keys and on a pad (2.11a; docs/look/hands/board.jpg)
- `dodge` dodge: ControlLeft, AltLeft, KeyV; a touch button -> 2.11a: the hands on a phone, on keys and on a pad. Now **remade**: 57b97de, one place on a phone, on keys and on a pad (2.11a; docs/look/hands/board.jpg)
- `interact` interact: KeyE -> 2.11a: the hands on a phone, on keys and on a pad. Now **remade**: 57b97de, one place on a phone, on keys and on a pad (2.11a; docs/look/hands/board.jpg)
- `swap` swap: KeyQ; a touch button -> 2.11a: the hands on a phone, on keys and on a pad. Now **remade**: 57b97de, one place on a phone, on keys and on a pad (2.11a; docs/look/hands/board.jpg)
- `sprint` sprint: ShiftLeft, ShiftRight -> 2.11a: the hands on a phone, on keys and on a pad. Now **remade**: 57b97de, one place on a phone, on keys and on a pad (2.11a; docs/look/hands/board.jpg)
- `crouch` crouch: KeyC; a touch button -> 2.11a: the hands on a phone, on keys and on a pad. Now **remade**: 57b97de, one place on a phone, on keys and on a pad (2.11a; docs/look/hands/board.jpg)
- `skill1` skill1: Digit1; a touch button -> 2.11a: placed; proved with the stances in 3.4. Now **remade**: 57b97de, one place on a phone, on keys and on a pad (2.11a; docs/look/hands/board.jpg)
- `skill2` skill2: Digit2; a touch button -> 2.11a: placed; proved with the stances in 3.4. Now **remade**: 57b97de, one place on a phone, on keys and on a pad (2.11a; docs/look/hands/board.jpg)
- `skill3` skill3: Digit3; a touch button -> 2.11a: placed; proved with the stances in 3.4. Now **remade**: 57b97de, one place on a phone, on keys and on a pad (2.11a; docs/look/hands/board.jpg)
- `whistle` whistle: KeyR; a touch button -> 2.11a: placed; proved in 4.4. Now **remade**: 57b97de, one place on a phone, on keys and on a pad (2.11a; docs/look/hands/board.jpg)
- `eagle` eagle: KeyF; a touch button -> 2.11a: placed; proved in 6.3. Now **remade**: 57b97de, one place on a phone, on keys and on a pad (2.11a; docs/look/hands/board.jpg)
- `potion` potion: KeyH; a touch button -> 2.11a: the flask; proved in 5.12a. Now **remade**: 57b97de, one place on a phone, on keys and on a pad (2.11a; docs/look/hands/board.jpg)
- `map` map: KeyM -> 2.11a: placed; proved in 4.7. Now **remade**: 57b97de, one place on a phone, on keys and on a pad (2.11a; docs/look/hands/board.jpg)
- `bag` bag: KeyI, KeyB -> 2.11a: placed; proved in 4.7. Now **remade**: 57b97de, one place on a phone, on keys and on a pad (2.11a; docs/look/hands/board.jpg)
- `quests` quests: KeyJ, KeyL -> 2.11a: placed; proved in 4.7. Now **remade**: 57b97de, one place on a phone, on keys and on a pad (2.11a; docs/look/hands/board.jpg)
- `pause` pause: Escape, KeyP -> 2.11a: placed; proved in 4.7. Now **remade**: 57b97de, one place on a phone, on keys and on a pad (2.11a; docs/look/hands/board.jpg)
- `block` block: RMB -> 2.11a: placed; proved with the stances in 3.4. Now **remade**: 57b97de, one place on a phone, on keys and on a pad (2.11a; docs/look/hands/board.jpg)
- `move` Move: WASD or arrows; the touch stick -> 2.11a: the hands on a phone, on keys and on a pad. Now **remade**: 57b97de, one place on a phone, on keys and on a pad (2.11a; docs/look/hands/board.jpg)
- `look` Look: the mouse when captured; a drag on touch -> 2.11a: the hands on a phone, on keys and on a pad. Now **remade**: 57b97de, one place on a phone, on keys and on a pad (2.11a; docs/look/hands/board.jpg)
- `zoom` Camera distance: the mouse wheel -> 2.11a: the hands on a phone, on keys and on a pad. Now **remade**: 57b97de, one place on a phone, on keys and on a pad (2.11a; docs/look/hands/board.jpg)
- `talk_next` Talk: E, Space or Enter goes on; Escape leaves (menus.ts) -> 4.1a: a skip and a replay for every talk. Now **short**: V1's keys; 4.1a's skip and replay for every talk was not built; picture: none
- `talk_choice` Talk: digit keys choose an answer (menus.ts) -> 4.1a: a skip and a replay for every talk. Now **short**: V1's keys; 4.1a's skip and replay for every talk was not built; picture: none

### human motion (45)

From src/actors/animator.ts: CLIPS, LoopPose, Stance, and update() by hand.

- `clip_slash1` One-shot clip: slash1 (animator.ts CLIPS) -> 3.4a: the fighting body's motion on foot. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `clip_slash2` One-shot clip: slash2 (animator.ts CLIPS) -> 3.4a: the fighting body's motion on foot. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `clip_slash3` One-shot clip: slash3 (animator.ts CLIPS) -> 3.4a: the fighting body's motion on foot. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `clip_thrust` One-shot clip: thrust (animator.ts CLIPS) -> 3.4a: the fighting body's motion on foot. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `clip_sweep` One-shot clip: sweep (animator.ts CLIPS) -> 3.4a: the fighting body's motion on foot. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `clip_throw` One-shot clip: throw (animator.ts CLIPS) -> 7.2: the javelin's motion. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `clip_bash` One-shot clip: bash (animator.ts CLIPS) -> 3.4a: the fighting body's motion on foot. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `clip_stomp` One-shot clip: stomp (animator.ts CLIPS) -> 3.4a: the fighting body's motion on foot. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `clip_dash` One-shot clip: dash (animator.ts CLIPS) -> 3.4a: the fighting body's motion on foot. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `clip_whistle` One-shot clip: whistle (animator.ts CLIPS) -> 4.4: the whistle. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `clip_cast` One-shot clip: cast (animator.ts CLIPS) -> 6.3: the eagle cast. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `clip_wave` One-shot clip: wave (animator.ts CLIPS) -> 5.1: four gestures. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `clip_pick` One-shot clip: pick (animator.ts CLIPS) -> 5.12a: gathering. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `clip_cheer` One-shot clip: cheer (animator.ts CLIPS) -> 5.1: four gestures. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `clip_howl` One-shot clip: howl (animator.ts CLIPS) -> 4.6a: the men's war cry. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `clip_stagger` One-shot clip: stagger (animator.ts CLIPS) -> 3.4a: the fighting body's motion on foot. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `clip_rise` One-shot clip: rise (animator.ts CLIPS) -> 3.4a: the fighting body's motion on foot. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `clip_wake` One-shot clip: wake (animator.ts CLIPS) -> 6.4a: the stone warrior waking. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `clip_mount` One-shot clip: mount (animator.ts CLIPS) -> 2.9: the rider; 4.4 mounted on the move. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `loop_idle` Loop pose: idle (animator.ts LoopPose) -> 4.6: human motion. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `loop_sit` Loop pose: sit (animator.ts LoopPose) -> 5.3a: sitting, working, carrying, talking. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `loop_hammer` Loop pose: hammer (animator.ts LoopPose) -> 5.3a: sitting, working, carrying, talking. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `loop_talk` Loop pose: talk (animator.ts LoopPose) -> 5.3a: sitting, working, carrying, talking. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `loop_stir` Loop pose: stir (animator.ts LoopPose) -> 5.3a: sitting, working, carrying, talking. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `loop_guard` Loop pose: guard (animator.ts LoopPose) -> 5.3a: sitting, working, carrying, talking. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `loop_statue` Loop pose: statue (animator.ts LoopPose) -> 6.4a: the stone warrior asleep. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `stance_sabre` Stance at rest with the sabre (animator.ts:411) -> 3.4a: the four stances. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `stance_spear` Stance at rest with the spear (animator.ts:411) -> 3.4a: the four stances. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `stance_axe` Stance at rest with the axe (animator.ts:411) -> 6.7: the axe and its motion. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `stance_bow` Stance at rest with the bow (animator.ts:411) -> 4.5: the bow's motion. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `stance_javelin` Stance at rest with the javelin (animator.ts:411) -> 7.2: the javelin's motion. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `stand` Standing, weight on one leg (animator.ts:320) -> 4.6: human motion by the best route. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `walk` Walk, from speed and direction (animator.ts:279) -> 4.6: human motion by the best route. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `run` Run, from speed and direction (animator.ts:279) -> 4.6: human motion by the best route. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `crouch` Crouch walk in tall grass (animator.ts:382) -> 4.6: human motion by the best route. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `air` Jump and fall (animator.ts:396) -> 3.4a: its dodge, jump, hits and death. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `ride` Seat on a horse at each gait, with lean (animator.ts:446) -> 2.9: the rider. Now **remade**: 1cede86 and 7ed75a4, placed in the saddle (seat, boots in the irons, fists on the reins) and a forward seat at speed
- `block` Guard (animator.ts:488) -> 3.4a: its dodge, jump, hits and death. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `bow_draw` The bow drawn, third person (animator.ts:500) -> 4.5: the bow on foot and in the saddle. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `aim_pitch` Aim pitch through the spine (animator.ts:537) -> 4.5: the bow on foot and in the saddle. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `flinch` Flinch from a hit (animator.ts:544) -> 3.4a: its dodge, jump, hits and death. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `death` Death fall (animator.ts:544) -> 3.4a: its dodge, jump, hits and death. Now **short**: V1's procedural motion (src/actors/animator.ts) drives the built bodies joint for joint; its motion order (3.4a, 4.6, 5.3a, 6.4a, 6.7, 7.2) was not built (DECISIONS: 'The motion itself stays V1's until 3.4a'); picture: none
- `cloth` Skirt, sash and braid trailing (animator.ts:589) -> 4.6: coat and hair in the wind. Now **remade**: d6888ea, the built body's own skirts and braid, and eyes that blink and turn to what he looks at (src/actors/figure.ts)
- `blink` Blinks, shut for good in death (animator.ts:619) -> 4.6: no dead face. Now **remade**: d6888ea, the built body's own skirts and braid, and eyes that blink and turn to what he looks at (src/actors/figure.ts)
- `head_track` A head that follows you (people.ts) -> 4.6: human motion by the best route. Now **remade**: d6888ea, the built body's own skirts and braid, and eyes that blink and turn to what he looks at (src/actors/figure.ts)

### four-legged motion (23)

From src/actors/quadruped.ts QuadAnim, steed.ts, critters.ts CRITTER_STATE.

- `q_stand` Standing (QuadAnim gait 0) -> 2.8a: him standing. Now **remade**: 8f0178b and 8b91fef, a hind leg rested and the halted stand (docs/look/zone/stand1/board.jpg)
- `q_walk` Walk (gait 1) -> 2.8: each gait and lead. Now **remade**: 7e8aa5b and ada50d1, true footfalls by the gait model (2.4, 2.8; docs/look/horse/gaits.jpg)
- `q_trot` Trot (gait 2) -> 2.8: each gait and lead. Now **remade**: 7e8aa5b and ada50d1, true footfalls by the gait model (2.4, 2.8; docs/look/horse/gaits.jpg)
- `q_canter` Canter (gait 3) -> 2.8: each gait and lead. Now **remade**: 7e8aa5b and ada50d1, true footfalls by the gait model (2.4, 2.8; docs/look/horse/gaits.jpg)
- `q_gallop` Gallop (gait 4) -> 2.8: each gait and lead. Now **remade**: 7e8aa5b and ada50d1, true footfalls by the gait model (2.4, 2.8; docs/look/horse/gaits.jpg)
- `q_turn` Lean and bend into a turn (QuadAnim turn) -> 2.8: each gait and lead. Now **remade**: 95c8d97 and 4ea02ff, the built horse leans, rears and bucks on his own bones
- `q_head` Head from grazing to alert (QuadAnim head) -> 2.8a: grazing and the head up. Now **remade**: 8f0178b, he grazes and lifts his head (2.8a)
- `q_rear` Rear (QuadAnim rear > 0; steed rearT) -> 4.4: the rear and the buck come with the taming. Now **remade**: 95c8d97 and 4ea02ff, the built horse leans, rears and bucks on his own bones
- `q_buck` Buck (QuadAnim rear < 0; the stallion's bucking) -> 4.4: the rear and the buck come with the taming. Now **remade**: 95c8d97 and 4ea02ff, the built horse leans, rears and bucks on his own bones
- `q_act` Lunge or bite (QuadAnim act) -> 4.6a: the beasts of the opening. Now **remade**: a62cf00, da4c6c4 and aff32f4, the beasts' built bodies lunge, bite and die by poses of their own
- `q_dead` Death (QuadAnim dead) -> 4.6a: the beasts of the opening. Now **remade**: a62cf00, da4c6c4 and aff32f4, the beasts' built bodies lunge, bite and die by poses of their own
- `q_flash` Hit flash (QuadAnim flash) -> 4.9a: the mark of a hit. Now **short**: V1's white flash over the body (DECISIONS 4.9a pass 1: 'the hit flash, shake and punch are untouched'); picture: docs/look/zone/blows1/board.jpg
- `h_jump` The horse's jump (steed.ts:113) -> 2.8a: jumping. Now **short**: the built horse is lifted by V1's jump with no jumping pose; 2.8a's jump was not built; picture: none
- `critter_idle` Small herd animal: idle (critters.ts CRITTER_STATE) -> 2.9: the sheep; 5.13a the deer, ibex and marmots. Now **short**: the sheep and the deer wear their built bodies (41f69b1, 9e85d70), the ibex and marmots V1's block (src/play/skyviews.ts WORN); picture: docs/look/beasts/ibex.jpg
- `critter_walk` Small herd animal: walk (critters.ts CRITTER_STATE) -> 2.9: the sheep; 5.13a the deer, ibex and marmots. Now **short**: the sheep and the deer wear their built bodies (41f69b1, 9e85d70), the ibex and marmots V1's block (src/play/skyviews.ts WORN); picture: docs/look/beasts/ibex.jpg
- `critter_alert` Small herd animal: alert (critters.ts CRITTER_STATE) -> 2.9: the sheep; 5.13a the deer, ibex and marmots. Now **short**: the sheep and the deer wear their built bodies (41f69b1, 9e85d70), the ibex and marmots V1's block (src/play/skyviews.ts WORN); picture: docs/look/beasts/ibex.jpg
- `critter_run` Small herd animal: run (critters.ts CRITTER_STATE) -> 2.9: the sheep; 5.13a the deer, ibex and marmots. Now **short**: the sheep and the deer wear their built bodies (41f69b1, 9e85d70), the ibex and marmots V1's block (src/play/skyviews.ts WORN); picture: docs/look/beasts/ibex.jpg
- `critter_hidden` Small herd animal: hidden (critters.ts CRITTER_STATE) -> 2.9: the sheep; 5.13a the deer, ibex and marmots. Now **short**: the sheep and the deer wear their built bodies (41f69b1, 9e85d70), the ibex and marmots V1's block (src/play/skyviews.ts WORN); picture: docs/look/beasts/ibex.jpg
- `critter_follow` Small herd animal: follow (critters.ts CRITTER_STATE) -> 2.9: the sheep; 5.13a the deer, ibex and marmots. Now **short**: the sheep and the deer wear their built bodies (41f69b1, 9e85d70), the ibex and marmots V1's block (src/play/skyviews.ts WORN); picture: docs/look/beasts/ibex.jpg
- `critter_lost` Small herd animal: lost (critters.ts CRITTER_STATE) -> 2.9: the sheep; 5.13a the deer, ibex and marmots. Now **short**: the sheep and the deer wear their built bodies (41f69b1, 9e85d70), the ibex and marmots V1's block (src/play/skyviews.ts WORN); picture: docs/look/beasts/ibex.jpg
- `deer_bound` Deer bounding in a zigzag (critters.ts:366) -> 5.13a: the other animals. Now **remade**: 9e85d70, the stag's own gaits
- `ibex_uphill` Ibex fleeing uphill (critters.ts:367) -> 5.13a: the other animals. Now **short**: V1's block; 5.13a was not reached; picture: none
- `marmot_stand` Marmot standing up and whistling (skyviews.ts:503) -> 5.13a: the other animals. Now **short**: V1's block; 5.13a was not reached; picture: none

### enemy pose (18)

From src/game/ai/types.ts, type Pose.

- `idle` Enemy pose: idle (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own. Now **short**: the beasts' built bodies pose it themselves (src/actors/beast-body.ts; a62cf00, da4c6c4, aff32f4), but the men's is V1's animator on their built bodies: 4.6a's motion was not built; picture: docs/look/beasts/wolf.jpg
- `sleep` Enemy pose: sleep (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own. Now **short**: the beasts' built bodies pose it themselves (src/actors/beast-body.ts; a62cf00, da4c6c4, aff32f4), but the men's is V1's animator on their built bodies: 4.6a's motion was not built; picture: docs/look/beasts/wolf.jpg
- `walk` Enemy pose: walk (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own. Now **short**: the beasts' built bodies pose it themselves (src/actors/beast-body.ts; a62cf00, da4c6c4, aff32f4), but the men's is V1's animator on their built bodies: 4.6a's motion was not built; picture: docs/look/beasts/wolf.jpg
- `run` Enemy pose: run (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own. Now **short**: the beasts' built bodies pose it themselves (src/actors/beast-body.ts; a62cf00, da4c6c4, aff32f4), but the men's is V1's animator on their built bodies: 4.6a's motion was not built; picture: docs/look/beasts/wolf.jpg
- `alert` Enemy pose: alert (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own. Now **short**: the beasts' built bodies pose it themselves (src/actors/beast-body.ts; a62cf00, da4c6c4, aff32f4), but the men's is V1's animator on their built bodies: 4.6a's motion was not built; picture: docs/look/beasts/wolf.jpg
- `stalk` Enemy pose: stalk (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own. Now **short**: the beasts' built bodies pose it themselves (src/actors/beast-body.ts; a62cf00, da4c6c4, aff32f4), but the men's is V1's animator on their built bodies: 4.6a's motion was not built; picture: docs/look/beasts/wolf.jpg
- `howl` Enemy pose: howl (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own. Now **short**: the beasts' built bodies pose it themselves (src/actors/beast-body.ts; a62cf00, da4c6c4, aff32f4), but the men's is V1's animator on their built bodies: 4.6a's motion was not built; picture: docs/look/beasts/wolf.jpg
- `windup` Enemy pose: windup (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own. Now **short**: the beasts' built bodies pose it themselves (src/actors/beast-body.ts; a62cf00, da4c6c4, aff32f4), but the men's is V1's animator on their built bodies: 4.6a's motion was not built; picture: docs/look/beasts/wolf.jpg
- `strike` Enemy pose: strike (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own. Now **short**: the beasts' built bodies pose it themselves (src/actors/beast-body.ts; a62cf00, da4c6c4, aff32f4), but the men's is V1's animator on their built bodies: 4.6a's motion was not built; picture: docs/look/beasts/wolf.jpg
- `recover` Enemy pose: recover (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own. Now **short**: the beasts' built bodies pose it themselves (src/actors/beast-body.ts; a62cf00, da4c6c4, aff32f4), but the men's is V1's animator on their built bodies: 4.6a's motion was not built; picture: docs/look/beasts/wolf.jpg
- `charge` Enemy pose: charge (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own. Now **short**: the beasts' built bodies pose it themselves (src/actors/beast-body.ts; a62cf00, da4c6c4, aff32f4), but the men's is V1's animator on their built bodies: 4.6a's motion was not built; picture: docs/look/beasts/wolf.jpg
- `leap` Enemy pose: leap (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own. Now **short**: the beasts' built bodies pose it themselves (src/actors/beast-body.ts; a62cf00, da4c6c4, aff32f4), but the men's is V1's animator on their built bodies: 4.6a's motion was not built; picture: docs/look/beasts/wolf.jpg
- `aim` Enemy pose: aim (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own. Now **short**: the beasts' built bodies pose it themselves (src/actors/beast-body.ts; a62cf00, da4c6c4, aff32f4), but the men's is V1's animator on their built bodies: 4.6a's motion was not built; picture: docs/look/beasts/wolf.jpg
- `block` Enemy pose: block (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own. Now **short**: the beasts' built bodies pose it themselves (src/actors/beast-body.ts; a62cf00, da4c6c4, aff32f4), but the men's is V1's animator on their built bodies: 4.6a's motion was not built; picture: docs/look/beasts/wolf.jpg
- `stagger` Enemy pose: stagger (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own. Now **short**: the beasts' built bodies pose it themselves (src/actors/beast-body.ts; a62cf00, da4c6c4, aff32f4), but the men's is V1's animator on their built bodies: 4.6a's motion was not built; picture: docs/look/beasts/wolf.jpg
- `down` Enemy pose: down (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own. Now **short**: the beasts' built bodies pose it themselves (src/actors/beast-body.ts; a62cf00, da4c6c4, aff32f4), but the men's is V1's animator on their built bodies: 4.6a's motion was not built; picture: docs/look/beasts/wolf.jpg
- `special` Enemy pose: special (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own. Now **short**: the beasts' built bodies pose it themselves (src/actors/beast-body.ts; a62cf00, da4c6c4, aff32f4), but the men's is V1's animator on their built bodies: 4.6a's motion was not built; picture: docs/look/beasts/wolf.jpg
- `dead` Enemy pose: dead (beasts in actorviews.ts, men by HumanAnimator) -> 4.6a: the first bodies; then 6.4a, 7.0 and 8.0 for their own. Now **short**: the beasts' built bodies pose it themselves (src/actors/beast-body.ts; a62cf00, da4c6c4, aff32f4), but the men's is V1's animator on their built bodies: 4.6a's motion was not built; picture: docs/look/beasts/wolf.jpg

### bird motion (14)

From herons.ts states, skylife.ts BIRD_STATE, skylife-types.ts EagleState.

- `heron_stand` Heron: stand (herons.ts) -> 5.13a: a flight. Now **short**: V1's motion; 5.13a was not reached (6.3 uses the eagle as she is, 1ff0eb4); picture: none
- `heron_fly` Heron: fly (herons.ts) -> 5.13a: a flight. Now **short**: V1's motion; 5.13a was not reached (6.3 uses the eagle as she is, 1ff0eb4); picture: none
- `heron_land` Heron: land (herons.ts) -> 5.13a: a flight. Now **short**: V1's motion; 5.13a was not reached (6.3 uses the eagle as she is, 1ff0eb4); picture: none
- `heron_stab` Heron: a stab at the water (herons.ts:222) -> 5.13a: a flight. Now **short**: V1's motion; 5.13a was not reached (6.3 uses the eagle as she is, 1ff0eb4); picture: none
- `birds_sit` Small birds: sit (skylife.ts BIRD_STATE) -> 5.13a: a flight. Now **short**: V1's motion; 5.13a was not reached (6.3 uses the eagle as she is, 1ff0eb4); picture: none
- `birds_fly` Small birds: fly (skylife.ts BIRD_STATE) -> 5.13a: a flight. Now **short**: V1's motion; 5.13a was not reached (6.3 uses the eagle as she is, 1ff0eb4); picture: none
- `birds_land` Small birds: land (skylife.ts BIRD_STATE) -> 5.13a: a flight. Now **short**: V1's motion; 5.13a was not reached (6.3 uses the eagle as she is, 1ff0eb4); picture: none
- `eagle_perched` Eagle: perched (skylife-types.ts EagleState) -> 5.13a: the eagle's flight; 6.3 she stoops on what is marked. Now **short**: V1's motion; 5.13a was not reached (6.3 uses the eagle as she is, 1ff0eb4); picture: none
- `eagle_launch` Eagle: launch (skylife-types.ts EagleState) -> 5.13a: the eagle's flight; 6.3 she stoops on what is marked. Now **short**: V1's motion; 5.13a was not reached (6.3 uses the eagle as she is, 1ff0eb4); picture: none
- `eagle_soar` Eagle: soar (skylife-types.ts EagleState) -> 5.13a: the eagle's flight; 6.3 she stoops on what is marked. Now **short**: V1's motion; 5.13a was not reached (6.3 uses the eagle as she is, 1ff0eb4); picture: none
- `eagle_scout` Eagle: scout (skylife-types.ts EagleState) -> 5.13a: the eagle's flight; 6.3 she stoops on what is marked. Now **short**: V1's motion; 5.13a was not reached (6.3 uses the eagle as she is, 1ff0eb4); picture: none
- `eagle_stoop` Eagle: stoop (skylife-types.ts EagleState) -> 5.13a: the eagle's flight; 6.3 she stoops on what is marked. Now **short**: V1's motion; 5.13a was not reached (6.3 uses the eagle as she is, 1ff0eb4); picture: none
- `eagle_strike` Eagle: strike (skylife-types.ts EagleState) -> 5.13a: the eagle's flight; 6.3 she stoops on what is marked. Now **short**: V1's motion; 5.13a was not reached (6.3 uses the eagle as she is, 1ff0eb4); picture: none
- `eagle_return` Eagle: return (skylife-types.ts EagleState) -> 5.13a: the eagle's flight; 6.3 she stoops on what is marked. Now **short**: V1's motion; 5.13a was not reached (6.3 uses the eagle as she is, 1ff0eb4); picture: none

### first-person motion (4)

From src/actors/viewmodel.ts, ViewState.

- `fp_bow_draw` The horn bow flexing as it is drawn, both hands (viewmodel.ts) -> 4.5: the first-person view made new, its arms, bow and javelins. Now **remade**: 900acad, arms in his coat and a bow held at full draw that trembles (docs/look/zone/bow-arms1/board.jpg)
- `fp_aim_zoom` Aim zoom (viewmodel.ts ViewState.aim) -> 4.5: the first-person view made new, its arms, bow and javelins. Now **short**: V1's; first-person pass 1 left the javelin's arm, the bow in the saddle and the still moment's look (DECISIONS first-person arms and bow, pass 1); picture: docs/look/zone/bow-arms1/board.jpg
- `fp_javelin` A javelin over the shoulder, and its throw (viewmodel.ts throwT) -> 4.5: the first-person view made new, its arms, bow and javelins. Now **short**: V1's; first-person pass 1 left the javelin's arm, the bow in the saddle and the still moment's look (DECISIONS first-person arms and bow, pass 1); picture: docs/look/zone/bow-arms1/board.jpg
- `fp_bob` Bob on foot and in the saddle (viewmodel.ts speed, mounted) -> 4.5: the first-person view made new, its arms, bow and javelins. Now **short**: V1's; first-person pass 1 left the javelin's arm, the bow in the saddle and the still moment's look (DECISIONS first-person arms and bow, pass 1); picture: docs/look/zone/bow-arms1/board.jpg

## Part 2: what V2 adds

### V2 motion (85)

From tools/inventory/v2-adds.json, from V2-BUILD.md sections 9 and 10.

- `sit_with_ewe` Marat sitting with a hurt ewe across his knees (ch1.1) -> 4.2: chapter 1; 4.6 Marat's motion. Now **short**: chapter 1 is V1's in V2's chain (04d65d0); 4.2's beats were not built; picture: none
- `lend_mare` Marat handing the saddled mare over (ch1.1) -> 4.2: chapter 1; 4.1a its staging. Now **short**: chapter 1 is V1's in V2's chain (04d65d0); 4.2's beats were not built; picture: none
- `mount_mare` The rider mounting the lent mare (ch1.1) -> 2.9: the rider; 2.3 the lent mare. Now **remade**: cfc2dbc and 1cede86, the rider mounts Marat's lent mare and sits her saddle
- `flock_drive` Sheep flocking, driven, bunching at a gate (ch1.2) -> 2.3: the drive; 2.9 the sheep. Now **remade**: ee05dd6 and 41f69b1, the drive through the pressure field with a breakaway brought back (2.3)
- `sheep_break` A sheep breaking away and brought back (ch1.2) -> 2.3: one sheep broken away and brought back. Now **remade**: ee05dd6 and 41f69b1, the drive through the pressure field with a breakaway brought back (2.3)
- `wolf_shows` The wolf in the grass showing himself and watching (ch1.2) -> 2.9: the wolf's showing. Now **remade**: 32fdba9, the corner's wolf on its built body (docs/look/bodies/wolf-and-mare.jpg)
- `ears_to_threat` The mare's ears and head turning to the wolf (ch1.2) -> 2.9: the mare's ears turning to him. Now **remade**: 8f0178b, the horse has a mind: his ears and head go to what he notices
- `elder_watches` Sarybai standing, having watched you bring them in (ch1.3) -> 4.2: chapter 1; 4.6 Sarybai. Now **short**: chapter 1 is V1's in V2's chain (04d65d0); 4.2's beats were not built; picture: none
- `hand_up_sabre` Sarybai handing the sabre up to a rider in the saddle (ch1.4) -> 4.2: chapter 1; 4.1a its staging. Now **short**: chapter 1 is V1's in V2's chain (04d65d0); 4.2's beats were not built; picture: none
- `sabre_pass` The sabre's strike from the saddle, to either side (ch1.4) -> 4.5a: the sabre's pass. Now **remade**: fa19f7e, the pass: a blow to the nearest side, wolves come for the hocks (4.5a)
- `wolf_hocks` Wolves coming for the horse's hocks (ch1.4) -> 4.5a: wolves that come for the hocks. Now **remade**: fa19f7e, the pass: a blow to the nearest side, wolves come for the hocks (4.5a)
- `dismount` Getting down at the edge of tall grass (ch2.2) -> 2.9: the rider; 4.3 chapter 2. Now **short**: chapter 2 is V1's in V2's chain; 4.3's beats were not built; picture: none
- `whirlwind_stance` Whirlwind's wide arcs and turning step (ch2.3) -> 3.4a: the four stances. Now **short**: the stance plays (37b396c), but on V1's slashes and thrusts: 3.4a's motion was not built; picture: none
- `one_attacker` Wolves circling, one attacking at a time (ch2.3) -> 3.3: attack turns; 4.6a the wolf. Now **remade**: c5efbcc, attack turns, one attacker at a time below level 4 (3.3)
- `lead_horse_away` Marat leading his mare away for the high pasture (ch2.4) -> 4.3: chapter 2. Now **short**: chapter 2 is V1's in V2's chain; 4.3's beats were not built; picture: none
- `crouch_stalk_herd` Crouching through tall grass toward the herd (ch3.4) -> 4.4: chapter 3; 4.6 human motion. Now **short**: V1's crouch walk; chapter 3's stalk through tall grass was not staged (DECISIONS 4.4); picture: none
- `stallions_look` Three stallions looking back (ch3.5) -> 4.4: three stallions. Now **remade**: 4ea02ff, chapter 3: three stallions look back, you leap onto one, he comes to the whistle and is mounted on the run
- `swing_up_wild` Swinging up onto a wild stallion (ch3.5) -> 4.4: choose one, swing up. Now **remade**: 4ea02ff, chapter 3: three stallions look back, you leap onto one, he comes to the whistle and is mounted on the run
- `rear_buck_ride` Staying on through the rear and the buck (ch3.5) -> 4.4: the rear and the buck. Now **remade**: 4ea02ff, chapter 3: three stallions look back, you leap onto one, he comes to the whistle and is mounted on the run
- `come_to_whistle` The horse coming over the ground to the whistle (ch3.6) -> 4.4: the whistle. Now **remade**: 4ea02ff, chapter 3: three stallions look back, you leap onto one, he comes to the whistle and is mounted on the run
- `mount_on_move` Mounting the horse as he passes, without stopping (ch3.6) -> 4.4: mounted as he passes. Now **remade**: 4ea02ff, chapter 3: three stallions look back, you leap onto one, he comes to the whistle and is mounted on the run
- `fp_bow_new` First-person bow: arms, draw and loose (ch4.1) -> 4.5: the first-person view made new. Now **remade**: 900acad, first-person arms and bow pass 1 (docs/look/zone/bow-arms1/board.jpg)
- `reins_dropped` Reins dropped; the horse holding his line (ch4.2) -> 4.5: the reins dropped. Now **remade**: fa19f7e, chapter 4: the reins let lie and he holds his line; a loose with no hoof down flies harder and says so
- `bow_saddle` The bow from the saddle over the shoulder, at a gallop (ch4.3) -> 4.5: the bow from the saddle. Now **short**: the bow's draw ahead and behind in the saddle is a spec for Fable (DECISIONS 4.5); picture: docs/look/zone/bow-arms1/board.jpg
- `still_moment` The loose in the still moment of the gallop (ch4.3) -> 4.5: the still moment. Now **remade**: fa19f7e, chapter 4: the reins let lie and he holds his line; a loose with no hoof down flies harder and says so
- `javelin_throw` The javelin thrown, on foot and from the saddle (ch4.5) -> 7.2: the javelin's pass and its motion. Now **short**: the javelin thrown from the saddle is a spec for Fable (DECISIONS 7.2); picture: none
- `unhorse_fall` A rider unhorsed: the fall from the saddle (ch5) -> 4.5a: a fall for either rider. Now **remade**: 1852d26 and d409645, riders thrown: over backward from the saddle (docs/look/zone/blows1/board.jpg, host-fall/board.jpg)
- `horse_drink` The horse taking water (ch5) -> 2.8a: drinking; 6.2 his first. Now **remade**: 8f0178b, he goes to the water's edge to drink; 296e6cb his first
- `horse_steep` The horse taking the steep path (ch5) -> 6.2: his first, on the ride. Now **remade**: 296e6cb, chapter 5, his first on the steep path (6.2)
- `lance_pass` The lance head on at a gallop (ch5) -> 6.4b: the lance. Now **short**: the lowered and couched lance are V1's poses (DECISIONS 6.4b); picture: none
- `climb` Jump, pull up, edge along on marked ledges (ch6) -> 6.1: climbing. Now **short**: the climb plays (ee3972a), but the marks and his hanging pose are stand-ins and he hangs half inside the crag (DECISIONS 6.1); picture: none
- `leopard_ledge` Leopards coming one at a time on the ledges (ch6) -> 6.3: chapter 6; 6.4a the leopard. Now **remade**: 1ff0eb4, the eyrie's leopards come one at a time
- `impaler_stance` Impaler's long thrust and set spear (ch6) -> 3.4a: the four stances. Now **short**: the stance plays (37b396c), but on V1's slashes and thrusts: 3.4a's motion was not built; picture: none
- `eagle_stoop_mark` The eagle stooping on what is marked (ch6) -> 6.3: she stoops on what is marked. Now **remade**: 1ff0eb4 and 57456b9, she stoops on what is marked
- `blow_horn` A horn blown at the camp at night (ch7.1) -> 6.5: chapter 7. Now **remade**: 3af55c3, chapter 7, Riders in Red (6.5; docs/look/zone/mares1/board.jpg)
- `raiders_drive` Raiders driving mares at night (ch7.2) -> 6.5: chapter 7; 6.4b riders. Now **remade**: 3af55c3, chapter 7, Riders in Red (6.5; docs/look/zone/mares1/board.jpg)
- `night_run` The horse running at night (ch7.2) -> 6.5: chapter 7, his first. Now **remade**: 3af55c3, chapter 7, Riders in Red (6.5; docs/look/zone/mares1/board.jpg)
- `cut_out_mares` Mares cut out of a drive and turned (ch7.3) -> 6.5: chapter 7; 2.3 the pressure field. Now **remade**: 3af55c3, chapter 7, Riders in Red (6.5; docs/look/zone/mares1/board.jpg)
- `tied_mares` Mares tied on a picket line, pulling at the rope (ch7.4) -> 6.5: chapter 7. Now **short**: the mares are not shown tied on the picket line (DECISIONS red camp pass 1); picture: docs/look/zone/red-camp1/board.jpg
- `herder_stance` Herder's sweeps that push and step back (ch7.5) -> 3.4a: the four stances. Now **short**: the stance plays (37b396c), but on V1's slashes and thrusts: 3.4a's motion was not built; picture: none
- `cut_loose` Cutting a tied mare loose (ch7.5) -> 6.5: chapter 7. Now **short**: the mares are not shown tied on the picket line (DECISIONS red camp pass 1); picture: docs/look/zone/red-camp1/board.jpg
- `falcon_stance` Falcon's quick cuts, parry and riposte (ch7.6) -> 3.4a: the four stances. Now **short**: the stance plays (37b396c), but on V1's slashes and thrusts: 3.4a's motion was not built; picture: none
- `whistle_escape` Karabas whistling up his horse and gone (ch7.6) -> 6.5: chapter 7; 6.4b. Now **remade**: 3af55c3, chapter 7, Riders in Red (6.5; docs/look/zone/mares1/board.jpg)
- `raise_yurt` The camp raising a yurt (ch7.8) -> 5.8: striking and pitching it. Now **remade**: 36dce97 and 87febcc, your yurt struck and pitched where you choose (5.8)
- `axe_motion` The axe and its slow pass (ch8.1) -> 6.7: the axe and its motion. Now **short**: the axe swings by V1's swing (DECISIONS 6.7: 'the axe's own motion' not done); picture: none
- `turn_stone` Turning a standing stone to set its shadow (ch8.2) -> 6.1a: the puzzles; 6.7 chapter 8. Now **short**: the Watchers turn (e56dad6) as stand-ins built in code (DECISIONS 6.1a); picture: docs/look/zone/puzzles1/board.jpg
- `strike_yurt` Striking a yurt and loading it (ch8.4) -> 3.5: the yurt; 6.6 the move up. Now **short**: the move up plays (ec2fd31), but its camels and bodies are placeholders (DECISIONS 6.6); picture: docs/look/zone/move-up1/board.jpg
- `camel_load` A camel carrying a load at a walk (ch8.4) -> 5.13a: the camel. Now **short**: no camel: a pack horse carries the load until 5.13a, which was not reached; picture: docs/look/zone/move-down1/board.jpg
- `camp_column` The whole camp on the move, a column of animals and riders (ch8.4) -> 6.6: the move up. Now **short**: the move up plays (ec2fd31), but its camels and bodies are placeholders (DECISIONS 6.6); picture: docs/look/zone/move-up1/board.jpg
- `pitch_yurt` The rider pitching their yurt (ch8.4) -> 5.8: striking and pitching it. Now **remade**: 36dce97 and 87febcc, your yurt struck and pitched where you choose (5.8)
- `feast_sit` Guests sitting, eating and talking at the feast (ch9.2) -> 7.1: chapter 9; 5.3a sitting. Now **short**: the guests are not drawn at the fire, the council is a talk, the riders do not bolt (DECISIONS 7.1); picture: docs/look/zone/feast1/board.jpg
- `bout` The bout in the ring on foot (ch9.3) -> 7.1: chapter 9. Now **remade**: 732efbd, Qaisar stands in the ring for the bout (7.1)
- `elders_argue` Elders arguing at the council; walking with Sarybai (ch9.4) -> 7.1: chapter 9. Now **short**: the guests are not drawn at the fire, the council is a talk, the riders do not bolt (DECISIONS 7.1); picture: docs/look/zone/feast1/board.jpg
- `kokpar_snatch` The snatch at speed, the carry and the shoulder (ch9.5) -> 5.6: kokpar. Now **short**: the snatch and the carry play (2f3b321), but nothing draws the shoulder or the reach down (DECISIONS 5.6); picture: docs/look/zone/naiman1/board.jpg
- `horses_bolt` Every horse bolting, yours with you; brought round (ch9.6) -> 7.1: chapter 9. Now **short**: the guests are not drawn at the fire, the council is a talk, the riders do not bolt (DECISIONS 7.1); picture: docs/look/zone/feast1/board.jpg
- `host_beside` The Host riding beside you along the ridge (ch10) -> 7.2: chapter 10. Now **remade**: a865bb8, chapter 10: the Host rides past and his first before the fight (7.2)
- `horse_stands` The horse standing as the dead ride past (ch10) -> 7.2: his first, before the fight. Now **remade**: a865bb8, chapter 10: the Host rides past and his first before the fight (7.2)
- `saule_rides` Saule riding by night, and thrown (ch11.2) -> 7.3: chapter 11. Now **remade**: f4f1868, chapter 11 (7.3)
- `climb_fall` Climbing behind the fall when a gust parts the water (ch11.3) -> 7.3: chapter 11; 6.1 climbing. Now **short**: the climb plays (ee3972a), but the marks and his hanging pose are stand-ins and he hangs half inside the crag (DECISIONS 6.1); picture: none
- `read_verse` Reading the verse cut in the rock (ch11.4) -> 7.3: chapter 11. Now **remade**: f4f1868, chapter 11 (7.3)
- `saule_sings` Saule singing with the dombra (ch11.5) -> 7.3: chapter 11; 5.3a. Now **short**: Saule sits by V1's loop; 5.3a's motion was not built; picture: none
- `load_in_storm` The camp loaded in the storm and brought down (ch12.1) -> 7.5: the move down. Now **remade**: faf3548 and c40465f, the camp loaded in the storm and brought down (docs/look/zone/move-down1/board.jpg)
- `no_shy_thunder` The horse no longer shying at thunder (ch12.1) -> 7.7: chapter 12, his first; 2.8a shying. Now **remade**: 8876da3, chapter 12, his first (7.7)
- `giant_pass_under` Passing under the giant between strokes of lightning (ch12.2) -> 7.7: chapter 12. Now **short**: the Walker's stride with room for a horse under him is a spec for Fable (DECISIONS 7.7); picture: none
- `parley` The parley; the brand handed over (ch13.2) -> 8.1: chapter 13. Now **remade**: 98ad72d and 0fa0b5d, chapter 13: the parley, the brand, the gold in saddle-bags
- `carry_gold` Gold carried across the field in the saddle (ch13.3) -> 8.1: chapter 13. Now **remade**: 98ad72d and 0fa0b5d, chapter 13: the parley, the brand, the gold in saddle-bags
- `back_to_back` Fighting back to back with Karabas on foot (ch13.4) -> 8.1: chapter 13. Now **short**: Karabas has no walk or blow on foot and Sarybai is not drawn laying the gold (DECISIONS 8.1); picture: none
- `lay_gold` Sarybai laying the gold down (ch13.4) -> 8.1: chapter 13. Now **short**: Karabas has no walk or blow on foot and Sarybai is not drawn laying the gold (DECISIONS 8.1); picture: none
- `flank_riders` Every rider taking a flank on a drive (ch14.2) -> 8.2: chapter 14; 5.1 riders hold a flank. Now **remade**: 0aa7024 and c91b23d, chapter 14's drive (8.2)
- `herd_turned` Mares and foals turned at a gallop (ch14.3) -> 7.4: the run; 8.2 chapter 14. Now **remade**: 0aa7024 and c91b23d, chapter 14's drive (8.2)
- `horse_chooses` The stallion stopping, looking at the herd, coming back (ch14.4) -> 8.2: chapter 14, his first. Now **remade**: 0aa7024 and c91b23d, chapter 14's drive (8.2)
- `chasm_jump` The jump at the chasm (ch15) -> 8.3: chapter 15. Now **remade**: 70fe292, chapter 15 a step a room (8.3)
- `khan_weapons` The Khan using every weapon on foot (ch16.1) -> 8.0: Altyn Khan; 8.4 chapter 16. Now **short**: the Khan's built body moves by V1's animator: 8.0's motion was not built; picture: none
- `through_earth` Your horse coming through the falling earth, the herd behind (ch16.2) -> 8.4: chapter 16. Now **remade**: c81553e, chapter 16's end (8.4)
- `khan_wheels` The Khan breaking for the ford and wheeling back (ch16.4) -> 8.4: chapter 16. Now **remade**: c81553e, chapter 16's end (8.4)
- `camp_unloads` The camp unloading on the bank (ch16.6) -> 8.4: the camp unloads. Now **remade**: e3b5c4c, the road camp's loads come off and the camp is pitched
- `swim` Wading, and swimming for rider and horse -> 2.2a: deep water. Now **remade**: 14e92d7, wading and swimming for rider and horse (2.2a)
- `fall_slide` The fall and the slide -> 2.2a: the fall and the slide. Now **remade**: 14e92d7, a fall of over 3 m rolls (2.2a)
- `horse_graze_shy` The horse grazing, shying, patted -> 2.8a: the horse off the gait. Now **remade**: 8f0178b, he grazes, shies and is patted (2.8a)
- `gestures` Four gestures: a greeting, thanks, a point, a raised whip -> 5.1: four gestures. Now **remade**: 37f009d, thanks, a point and the raised whip, each answered (5.1)
- `people_days` Sitting, working, carrying, talking through the day -> 5.3a: the motion their days need. Now **short**: 5.3a and 5.13a were not reached; the people's days use V1's four loops (DECISIONS 5.3); picture: none
- `camp_dogs_run` The camp's dogs on four feet -> 5.13a: the camp's dogs. Now **short**: 5.3a and 5.13a were not reached; the people's days use V1's four loops (DECISIONS 5.3); picture: none
- `breaker_uran` Breaker's and Uran, the axe's stances -> 6.8: the axe's stances. Now **kept**: dade11c, 6.8 and 7.8 skipped by their own rule, so V1's skills stand in their place
- `bow_jav_stances` The bow's and the javelin's stances -> 7.8: their stances. Now **kept**: dade11c, 6.8 and 7.8 skipped by their own rule, so V1's skills stand in their place
- `rider_raider_pass` A raider meeting your line with his own -> 6.4b: riders against riders. Now **remade**: d0efdb0, men in red who ride and meet your line (6.4b)

### V2 chapter (14)

From tools/inventory/v2-adds.json, from V2-BUILD.md sections 9 and 10.

- `ch7` 7. Riders in Red, level 8 -> 6.5: chapter 7. Now **remade**: 3af55c3 (6.5)
- `ch9` 9. Feast of Four Roads, level 11 -> 7.1: chapter 9. Now **remade**: 3178d30 and 732efbd (7.1)
- `ch11` 11. The Verse No One Sings, level 13 -> 7.3: chapter 11. Now **remade**: f4f1868 (7.3)
- `ch13` 13. What Was Taken, level 16 -> 8.1: chapter 13. Now **remade**: 98ad72d (8.1)
- `ch14` 14. The Empty Meadow, level 17 -> 8.2: chapter 14. Now **remade**: 0aa7024 (8.2)
- `forty` The Forty, a side story -> 8.5: The Forty. Now **remade**: 99c9f65 (8.5)
- `leopard_snow` The Leopard and the Snow, a side story -> 8.6: The Leopard and the Snow. Now **remade**: b658ebe (8.6)
- `summer_goes_on` The summer goes on after the Khan -> 8.7: the summer goes on. Now **remade**: bdb8389 and 6f50c0a (8.7)
- `walker_call` The Storm Walker as a sixth call -> 8.7: things to fight again. Now **remade**: 6f50c0a, the Storm Walker as a sixth call (8.7)
- `barrow_20` The barrow again, its dead at level 20 -> 8.7: things to fight again. Now **remade**: bdb8389, the barrow's dead at level 20 (8.7)
- `move_up` The move up, river camp to high camp -> 6.6: the move up. Now **remade**: ec2fd31 (6.6)
- `move_down` The move down in the storm -> 7.5: the move down. Now **remade**: faf3548 (7.5, 7.6)
- `the_job` The corner's job: the drive through Marat's fold -> 2.3: the job. Now **remade**: ee05dd6 and cfc2dbc, the drive through Marat's fold (2.3)
- `levels_20` Levels to 20, gear to 20 -> 8.8: levels to 20. Now **remade**: 4a23db9 (8.8)

### V2 place (11)

From tools/inventory/v2-adds.json, from V2-BUILD.md sections 9 and 10.

- `ford_cut` The ford, cut through the bars at -18, 182 -> 2.2: cut the ford and its ramps. Now **remade**: cb12eae, the ford, its ramps and the wolf's tall grass (2.2)
- `fold` Marat's fold: gate, wings and pen at the bend -> 2.2: the fold's gate, wings and pen. Now **remade**: 2875d59, Marat's fold at the bend (2.2)
- `wolf_grass` Tall grass where the corner's wolf lies -> 2.2: tall grass where the wolf lies. Now **remade**: cb12eae, the ford, its ramps and the wolf's tall grass (2.2)
- `far_bank` The far-bank rider's spot on the north shore -> 2.2: the corner's ground; 0.5 checks it. Now **remade**: 1cede86, the far-bank rider on the corner's ground (2.9)
- `high_camp` The high camp round Kozhakhmet's yurt -> 6.4: the high camp's site; 6.9 its look. Now **remade**: ea2a607 and 6f50c0a, the high camp as a site the camp moves to (6.4)
- `road_camp` The road camp on the south bank -> 7.5: the road camp; 7.9 its look. Now **remade**: faf3548, the road camp after the move down (7.5)
- `red_camp` The red camp by the Kings Road, with its opened mound -> 6.5: the red camp; 8.9 its look. Now **remade**: fad7f50, the red camp, its tents and its picket line; its mound is not dug open (docs/look/zone/red-camp1/board.jpg)
- `picket_line` The picket line among tents and rock -> 6.5: chapter 7. Now **remade**: fad7f50, the red camp, its tents and its picket line; its mound is not dug open (docs/look/zone/red-camp1/board.jpg)
- `karabas_tent` Karabas's tent with the grave gold -> 6.5: chapter 7. Now **remade**: fad7f50, the red camp, its tents and its picket line; its mound is not dug open (docs/look/zone/red-camp1/board.jpg)
- `bout_ring` The ring for the bout at the feast -> 7.1: chapter 9. Now **remade**: 9fdf697 and ee1bc72, the ring roped on its stakes on the Table (docs/look/zone/feast1/board.jpg)
- `gate_country` The road going on into the painted country at each gate -> 8.9b: the four gates. Now **short**: the road beyond each gate is V1's; only the gate's rider is built (225dc15); picture: none

### V2 person (9)

From tools/inventory/v2-adds.json, from V2-BUILD.md sections 9 and 10.

- `rider_choice` The rider: a man or a woman, one of four faces -> 4.6b: who you are. Now **short**: 4.6b was not built: the rider is one man; picture: none
- `ten_riders` The ten riders, with names and horses -> 5.1: the ten riders. Now **remade**: 37f009d, ten named riders on their own horses (5.1)
- `far_bank_rider` The far-bank rider, one of the ten, watering his horse -> 2.9: the far-bank rider. Now **remade**: d6888ea and 1cede86, built in code and set on the far bank (2.9)
- `three_elders` Three elders who argue at the council -> 7.1: chapter 9. Now **short**: the guests are not drawn at the fire and the council is a talk (DECISIONS 7.1); picture: docs/look/zone/feast1/board.jpg
- `champion` Another camp's champion -> 7.1: chapter 9. Now **short**: Qaisar stands in the ring (732efbd) without a body of his own (DECISIONS feast pass 1); picture: docs/look/zone/feast1/board.jpg
- `forty_guests` Forty guests in the far level of detail -> 7.1: chapter 9. Now **short**: the guests are not drawn at the fire and the council is a talk (DECISIONS 7.1); picture: docs/look/zone/feast1/board.jpg
- `outriders` Three outriders of the Host who come for Saule -> 7.3: chapter 11; 7.0 the Host. Now **remade**: 86c0bc7 and f4f1868, the Host's outriders ride for Saule (7.3)
- `karabas_riders` Karabas and his riders, a kokpar team -> 7.1: chapter 9; 5.6 a second team. Now **short**: Karabas's riders in the match are V1's kokpar team (DECISIONS 7.1); picture: none
- `households` Three households: Marat's, Temirkhan's, Apa Gulzhan's -> 3.5: the yurt of one household; 6.6 all three. Now **remade**: ec2fd31, three households loaded and pitched by their places (src/game/move.ts)

### V2 animal (11)

From tools/inventory/v2-adds.json, from V2-BUILD.md sections 9 and 10.

- `lent_mare` Marat's old mare, lent; she will not gallop -> 2.3: the mare is lent; 2.5 never above a canter. Now **remade**: c9c94bf, Marat's mare will not gallop (2.3, 2.5)
- `twelve_sheep` The corner's twelve sheep, driven -> 2.3: twelve sheep. Now **remade**: ee05dd6 and 32fdba9, the corner's flock and wolf on built bodies (2.3, 2.9)
- `corner_wolf` The corner's wolf, who only watches -> 2.3: the wolf; 2.9 its body. Now **remade**: ee05dd6 and 32fdba9, the corner's flock and wolf on built bodies (2.3, 2.9)
- `mare_and_foal` A mare and her foal through the corral's gate -> 3.2: the flock. Now **remade**: 40923e8, a mare and foal through the corral's gate and one wolf stopped with one pass (3.2)
- `attacking_wolf` One wolf that does attack, stopped with one pass -> 3.2: the flock. Now **remade**: 40923e8, a mare and foal through the corral's gate and one wolf stopped with one pass (3.2)
- `camel` The camel -> 5.13a: the camel. Now **short**: 5.13a was not reached: horses stand in for camels and there are no dogs; picture: none
- `camp_dogs` The camp's dogs that Marat speaks of -> 5.13a: the camp's dogs. Now **short**: 5.13a was not reached: horses stand in for camels and there are no dogs; picture: none
- `twelve_mares` Twelve named mares taken in chapter 7 -> 6.5: chapter 7. Now **remade**: 3af55c3 and bef597d, the twelve named mares of chapter 7 (docs/look/zone/mares1/board.jpg)
- `karabas_horse` Karabas's horse, whistled up -> 6.4b: the men in red ride the one horse. Now **remade**: d0efdb0 and 0fa0b5d, Karabas on a black horse of the one body, whistled up
- `riders_horses` The ten riders' horses, each in coat and marks of its own -> 5.1: the ten riders. Now **remade**: 37f009d, each rider on his own horse (5.1)
- `run_at_size` The wild herd at a full run, at its size -> 7.4: the run. Now **remade**: de696f6, 160 horses all drawn (7.4)

### V2 verb (52)

From tools/inventory/v2-adds.json, from V2-BUILD.md sections 9 and 10.

- `gait_model` The gait model and its events -> 2.4: the gait model. Now **remade**: 2b3af52, every horse strides by one gait model and a planted hoof holds (2.4)
- `line_and_gait` Line and gait: the held gallop, the burst, the ease -> 2.5: line and gait. Now **remade**: e5a328c, the held gallop, the burst and the ease (2.5)
- `riding_camera` The riding camera -> 2.6: the riding camera. Now **remade**: 74241aa, the riding camera (2.6)
- `pressure_field` The pressure field -> 2.3: the pressure field. Now **remade**: ee05dd6, the corner's job on the pressure field (2.3)
- `noticing` Noticing: wind, cover, noise and light -> 2.3: noticing, as far as the corner needs. Now **remade**: ee05dd6, the corner's job on the pressure field (2.3)
- `drive_step` A new kind of step: drive -> 2.3: the drive as a step. Now **remade**: ee05dd6, the corner's job on the pressure field (2.3)
- `move_step` A new kind of step: move -> 6.6: the move up. Now **remade**: ec2fd31 (6.6)
- `climb_step` A new kind of step: climb -> 6.1: climbing. Now **remade**: ee3972a (6.1)
- `deep_water` Wading, swimming, the fall and the slide -> 2.2a: deep water. Now **remade**: 14e92d7 (2.2a)
- `one_wind` One wind -> 2.1f: one wind. Now **remade**: 83ae3a4 (2.1f)
- `mounted_body` The mounted body, without snags -> 2.1e: the snags, with the mounted body. Now **remade**: 8d0bd2b, 882f35a and 0bf0ade, the snags fixed in the controller (2.1e)
- `talk_camera` The talk camera inside nothing -> 2.1d: the talk camera. Now **remade**: 3e62a55, the talk camera (2.1d)
- `fighting_body` Attack turns, one attacker at a time below level 4 -> 3.3: the fighting body and its turns. Now **remade**: c5efbcc, attack turns (3.3)
- `four_stances` Falcon's, Whirlwind, Impaler's, Herder's -> 3.4: four stances. Now **remade**: 37b396c, four stances, each heavy on its kind (3.4)
- `ten_kinds` The ten kinds an enemy shows by what it does -> 3.4: the first four kinds. Now **remade**: 37b396c, four stances, each heavy on its kind (3.4)
- `whistle_mount` The whistle, and mounting him as he passes -> 4.4: the whistle. Now **remade**: 4ea02ff, the whistle, the mount on the run and the framed view (4.4)
- `rim_view` The framed view at the Rim -> 4.4: the framed view at the Rim. Now **remade**: 4ea02ff, the whistle, the mount on the run and the framed view (4.4)
- `still_bonus` The still moment as a bonus -> 4.5: the still moment. Now **remade**: fa19f7e, the still moment and the pass (4.5, 4.5a)
- `pass_system` The pass: force from speed, either side, a miss, a fall -> 4.5a: the pass. Now **remade**: fa19f7e, the still moment and the pass (4.5, 4.5a)
- `staging_kit` The staging kit: shots, who stands where, skip, replay -> 4.1a: the staging kit. Now **short**: 4.1a was not built; talks keep V1's screen and keys; picture: none
- `talk_on_move` Talk on the move, low on the screen -> 4.1a: talk on the move. Now **short**: 4.1a was not built; talks keep V1's screen and keys; picture: none
- `fair_first` Windups above the grass, grass that parts, a blow from behind heard -> 4.9: fair first. Now **remade**: 9ef50b4 (4.9)
- `gestures` Four gestures and a rider who answers each -> 5.1: four gestures. Now **remade**: 37f009d, gestures answered and a rider at the flank at a call (5.1)
- `flank_call` A rider taking the flank at a call -> 5.1: at a call. Now **remade**: 37f009d, gestures answered and a rider at the flank at a call (5.1)
- `people_days` Thirteen days off the one clock, and what each does in a storm -> 5.3: the people's days. Now **remade**: 46b12e2, thirteen days off the one clock (5.3)
- `five_calls` The five calls: a sign from 300 m, an ask, a result kept -> 5.4: the five calls. Now **remade**: 14713fd (5.4)
- `race_ghost` Your own best run as a ghost; rivals bettering their times -> 5.5: the races. Now **remade**: fa8df38, your ghost and rivals who better their times (5.5); the ghost is drawn as a rider
- `kokpar_deep` The snatch, the carry, the shoulder; a second team; the lamb -> 5.6: kokpar. Now **remade**: 2f3b321 and 6009cb2 (5.6)
- `board_pool` Three jobs a day from a pool -> 5.7: the board. Now **remade**: e1e1491 (5.7)
- `your_yurt` Your yurt: bed, chest, rack, wall; struck and pitched -> 5.8: your yurt. Now **remade**: 36dce97 and 87febcc, your name and your yurt, and tack (5.8, 5.11)
- `three_names` Your three names and what each opens -> 5.8: your name. Now **remade**: 36dce97 and 87febcc, your name and your yurt, and tack (5.8, 5.11)
- `enter_yurts` Four yurts that can be entered, with an indoor camera -> 5.8a: inside the yurts. Now **short**: only your own yurt has an inside (73817e3); the other three cannot be entered; picture: docs/look/zone/yurt-inside/board.jpg
- `new_finds` Two new kinds of find: things for the wall, tunes -> 5.9: the two new kinds. Now **remade**: 0d47e6e and c0d4ebe (5.9)
- `song` The journal as Saule's song -> 5.10: the song. Now **remade**: fc2a4b5 (5.10)
- `firsts` The horse's seven firsts -> 5.10a: his firsts. Now **remade**: 35b1138 and the chapters' firsts (296e6cb, a865bb8, 8876da3, 0aa7024) (5.10a)
- `tack_numbers` Three tack slots, each changing one number -> 5.11: tack. Now **remade**: 36dce97 and 87febcc, your name and your yurt, and tack (5.8, 5.11)
- `drops_as_things` A drop lying in the world as the thing it is -> 5.11a: what you carry shows. Now **short**: 5.11a was not reached; picture: none
- `wake_at_fire` Falling wakes you at the nearest fire with your horse -> 5.12: reward and falling. Now **remade**: 7268cd3 and c464d0e (5.12)
- `work_pays` The valley's other work pays -> 5.12: reward and falling. Now **remade**: 7268cd3 and c464d0e (5.12)
- `mending` Mending from the flask; mares milked; herbs, berries, feathers gathered -> 5.12a: mending and gathering. Now **remade**: 56c9626 (5.12a)
- `puzzles` Four puzzles: shadows, wind, water, stones -> 6.1a: the puzzles. Now **remade**: e56dad6, the four puzzles, drawn as stand-ins (6.1a; docs/look/zone/puzzles1/board.jpg)
- `eagle_guide` The eagle as the guide in place of the arrow -> 6.3: the eagle. Now **remade**: 1ff0eb4 (6.3)
- `camp_sites` The camp as sites, and everything that reads them -> 6.4: the camp as sites. Now **remade**: ea2a607 (6.4)
- `riders_vs_riders` Men in red who ride and fight on foot when unhorsed -> 6.4b: riders against riders. Now **remade**: d0efdb0 (6.4b)
- `karabas_lives` Karabas lives: four changes -> 6.5: chapter 7. Now **remade**: 3af55c3 (6.5)
- `axe_stances` Breaker's and Uran -> 6.8: the axe's stances. Now **kept**: dade11c, 6.8 and 7.8 skipped by their own rule, so V1's skills stand in their place
- `storm_of_move` The storm of the move down -> 7.6: the weather of the move. Now **remade**: faf3548 (7.6)
- `bow_jav_stances` The bow's and the javelin's stances -> 7.8: their stances. Now **kept**: dade11c, 6.8 and 7.8 skipped by their own rule, so V1's skills stand in their place
- `khan_to_ford` The Khan leaving the loop for the ford -> 8.4: chapter 16. Now **remade**: c81553e (8.4)
- `gate_rider` A rider at each gate who turns you back in his own words -> 8.9b: every place left. Now **remade**: 225dc15 (8.9b)
- `the_run` The run at its size, with a storm on -> 7.4: the run. Now **remade**: de696f6 (7.4)
- `rare_one_thing` Each rare and elite with one thing only it does -> 4.6a: each rare has its one thing; then 6.4a, 7.0, 8.0. Now **short**: no order gave each rare its one thing (4.6a, 6.4a, 7.0, 8.0 were not built); V1's specials stand; picture: none

### V2 screen (17)

From tools/inventory/v2-adds.json, from V2-BUILD.md sections 9 and 10.

- `phone_tier` The phone tier -> 2.1g: the phone tier. Now **remade**: 24f1892 (2.1g)
- `quiet_hud` The quiet HUD and five things under the right thumb -> 2.12: the screen. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `loading_screen` A loading screen before the first frame -> 2.12: the loading screen. Now **remade**: f9cdea9 (2.12)
- `hands_table` The arc, the badge, the prompt, the flask on every device -> 2.11a: the hands. Now **remade**: 57b97de (2.11a; docs/look/hands/board.jpg)
- `stance_badge` The stance badge and the weapon wheel -> 4.7: the screens. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `race_kokpar_screens` The race and kokpar screens -> 4.7: the screens. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `desktop_set` The desktop's own set: a target frame, a bar with keys, chat, a tracker -> 4.7: the screens. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `pause_screen` A pause screen -> 4.7: the screens. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `verb_page` A journal page listing each verb once learned -> 4.7: the screens. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `map_pins` A pin set on the map that shows in the world -> 4.7: the screens. Now **remade**: 8bd5c18, every screen in Brass (2.12, 4.7; docs/look/screen/all/board-p.jpg)
- `item_icons` An icon of its own for every one of the 102 items -> 4.7: the screens. Now **remade**: 1558785 (4.7)
- `chat` The chat: a fading line on a phone, a panel on a desktop -> 5.2: the chat. Now **remade**: e73b762 (5.2)
- `level_colours` Names coloured by level -> 5.12: reward and falling. Now **remade**: 7268cd3 (5.12)
- `eagle_view` The view from the eagle's height -> 6.3: the eagle. Now **remade**: 1ff0eb4, the view is hers for 4.5 s from her height (6.3)
- `photo_mode` Photo mode: free lens, the hour, screen hidden, a picture saved -> 4.7b: photo mode. Now **remade**: c554825 (4.7b)
- `end_credits` The credits over Saule's song, opened again from the title -> 8.4a: the end and the credits. Now **remade**: e02a448 (8.4a)
- `title_choice` Choosing the rider at the title -> 4.6b: who you are. Now **short**: 4.6b was not built; picture: none

### V2 setting (14)

From tools/inventory/v2-adds.json, from V2-BUILD.md sections 9 and 10.

- `four_volumes` Four volumes: music, sound, voices, the world -> 4.7a: settings. Now **remade**: 3860f4c (4.7a)
- `look_two` Look speed for touch and for the mouse, apart -> 4.7a: settings. Now **remade**: 3860f4c (4.7a)
- `button_size` Button size -> 4.7a: settings. Now **remade**: 3860f4c (4.7a)
- `left_handed` A left-handed layout -> 4.7a: settings. Now **remade**: 3860f4c (4.7a)
- `text_size` Text size -> 4.7a: settings. Now **remade**: 3860f4c (4.7a)
- `shake_off` Shake off -> 4.7a: settings. Now **remade**: 3860f4c (4.7a)
- `colour_shapes` A shape beside every colour that carries meaning -> 4.7a: settings. Now **remade**: 3860f4c (4.7a)
- `rebind` Keys that can be changed -> 4.7a: settings. Now **remade**: 3860f4c (4.7a)
- `pad` The pad, with its own glyphs -> 4.7a: the pad. Now **remade**: 3860f4c (4.7a)
- `four_levels` The four graphics levels -> 4.7a: settings. Now **remade**: 3860f4c (4.7a)
- `save_copy` A second copy of the save -> 4.7a: the save. Now **remade**: 3860f4c (4.7a)
- `save_file` The save written to a file and read back -> 4.7a: the save. Now **remade**: 3860f4c (4.7a)
- `aim_toggle` A setting that makes right-click aim a toggle (A8) -> 4.7: the check for A8. Now **remade**: 8bd5c18, A8 passes on the screens' replay (DECISIONS 4.7)
- `prompts_off` A switch that turns every lesson prompt off -> 3.4: four stances. Now **short**: no switch turns the lesson prompts off (src/ui/settings.ts); picture: none

### V2 sound (18)

From tools/inventory/v2-adds.json, from V2-BUILD.md sections 9 and 10.

- `dombra_gait` The dombra taking its beat from the gait model -> 2.11: the sound of the corner. Now **remade**: e475104 and 3a2738c (2.11; docs/look/sound/corner.mp4)
- `seen_twins` A seen twin for each warning -> 2.11: the sound of the corner. Now **remade**: e475104 and 3a2738c (2.11; docs/look/sound/corner.mp4)
- `score_act1` The score of the first act -> 4.9b: the sound and score of the opening. Now **remade**: 8dcd878 (5.13b, 4.9b)
- `camp_by_hour` The camp by the hour -> 4.9b: the sound and score of the opening. Now **remade**: e527098 (4.9b)
- `air_by_hour` The air of each place by the hour -> 5.13b: the sound and score of the valley. Now **remade**: 0e58a95 (5.13b)
- `call_signs` Each call's sign, heard from 300 m -> 5.13b: the sound and score of the valley. Now **remade**: 8dcd878 (5.13b, 4.9b)
- `greetings` The greetings, as voices if the measures pass -> 5.13b: the sound and score of the valley. Now **remade**: 8dcd878 (5.13b, 4.9b)
- `score_valley` The score of the open valley -> 5.13b: the sound and score of the valley. Now **remade**: 8dcd878 (5.13b, 4.9b)
- `camp_moving` The camp on the move: camels, loads, riders' calls -> 6.9a: the sound and score of the signs. Now **remade**: 6844a6a (6.9a)
- `score_act2` The score of the second act -> 6.9a: the sound and score of the signs. Now **remade**: 6844a6a (6.9a)
- `feast` The feast -> 7.9a: the sound and score of the seals. Now **remade**: ef4ffec and 2783ee8 (7.9a)
- `saule_verse` Saule's verse -> 7.9a: the sound and score of the seals. Now **remade**: ef4ffec and 2783ee8 (7.9a)
- `sixty_horses` Sixty horses at a run -> 7.9a: the sound and score of the seals. Now **remade**: ef4ffec and 2783ee8 (7.9a)
- `score_act3` The score of the third act -> 7.9a: the sound and score of the seals. Now **remade**: ef4ffec and 2783ee8 (7.9a)
- `the_horn` The horn -> 8.9a: the sound and score of the gold. Now **remade**: f541935 and 0582013 (8.9a)
- `last_chase` The last chase, to the tune Saule plays at the fire -> 8.9a: the sound and score of the gold. Now **remade**: f541935 and 0582013 (8.9a)
- `sunrise` The sunrise -> 8.9a: the sound and score of the gold. Now **remade**: f541935 and 0582013 (8.9a)
- `voices` Generated voice, only where every line reads back -> stage 4: the first staged talks. Now **short**: no generated voice: the speech measures are not on this machine, so the words stay text (DECISIONS 5.13b, 4.9b); picture: none

### V2 look (15)

From tools/inventory/v2-adds.json, from V2-BUILD.md sections 9 and 10.

- `horse_body` The horse's body, by Blender script and in code -> 2.7: the horse's body. Now **remade**: bce4022 and 95c8d97 (2.7; docs/look/horse/in-game.jpg)
- `turf` Dust and turf from hooves -> 4.9a: what a blow looks like. Now **short**: V1's dust; turf is thrown only at a waking stone (5541485); picture: docs/look/zone/stones-check/
- `breath` Breath in cold air -> 4.9a: what a blow looks like. Now **short**: its order's look was not reached (4.8a's weathers, night and shared layers, 4.9a's breath, 6.9's column dust, 8.9's torchlight and sunrise); picture: none
- `bushes` Bushes -> 4.8a: flowers, reeds and bushes. Now **remade**: c790275, the meadow's bushes (docs/look/zone/grass-pass1/)
- `wet_ground` Wet ground after rain -> 4.8a: the ordinary weathers. Now **short**: its order's look was not reached (4.8a's weathers, night and shared layers, 4.9a's breath, 6.9's column dust, 8.9's torchlight and sunrise); picture: none
- `morning_mist` Morning mist -> 4.8a: the ordinary weathers. Now **short**: its order's look was not reached (4.8a's weathers, night and shared layers, 4.9a's breath, 6.9's column dust, 8.9's torchlight and sunrise); picture: none
- `prints` Prints of hoof and foot in mud and on the snow line -> 4.8a: the layers every place shares. Now **short**: its order's look was not reached (4.8a's weathers, night and shared layers, 4.9a's breath, 6.9's column dust, 8.9's torchlight and sunrise); picture: none
- `grass_pressed` Grass pressed by hooves -> 2.10: the ground, the grass, the water and the light. Now **remade**: 36a5638 and 28a6cda, hooves press the grass where they come down
- `night_layer` Night painted as a layer every place shares -> 4.8a: night. Now **short**: its order's look was not reached (4.8a's weathers, night and shared layers, 4.9a's breath, 6.9's column dust, 8.9's torchlight and sunrise); picture: none
- `golden_sets` Nine cameras and a golden set at each place -> 4.8: the ground of the opening. Now **remade**: 9658584 and the zone board, twelve anchors at noon and evening on phone and desktop (docs/look/zone/)
- `column_dust` The dust of the camp's column -> 6.9: what moves in them. Now **short**: its order's look was not reached (4.8a's weathers, night and shared layers, 4.9a's breath, 6.9's column dust, 8.9's torchlight and sunrise); picture: none
- `storm_sky` The storm as a thing in the sky -> 7.9: the ground and the clips. Now **short**: 7.9's storm as a thing in the sky was not built; picture: none
- `torchlight_sunrise` The gold, the torchlight and the sunrise -> 8.9: the ground and the clip. Now **short**: its order's look was not reached (4.8a's weathers, night and shared layers, 4.9a's breath, 6.9's column dust, 8.9's torchlight and sunrise); picture: none
- `wall_trophies` Every trophy on the wall of your yurt -> 5.8a: inside the yurts. Now **remade**: a43eddc and 73817e3, what you have won on the wall (docs/look/zone/home2/)
- `set_pieces` The set-piece clips: stones waking, moves, the host, the giant, the run, sunrise -> 6.9: the stones and the move up; then 7.4, 7.9 and 8.9. Now **short**: no 1.9 clip filed for each set piece; passes stand for the moves and the Host's fall; picture: docs/look/zone/host-fall/board.jpg
