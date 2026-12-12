# The ground and the map

Order 0.5. Written by `node tools/sites/sites.ts` from the game's own
terrain and water code (`src/world/layout.ts`, and the bridge deck from
`src/world/props.ts`), with no browser. Do not edit by hand: change the
script and run it again.

The map: [docs/look/map.svg](map.svg).

## The rules used

- Coordinates are x, z in metres; north is toward negative z.
- Ground is the terrain, or the bridge deck where there is one. Height
  is metres above road level (y = 0); the river's surface is at
  -7.6 m.
- Slope is the ground's steepest angle over 3 m, in degrees.
- Dry means water under 5 cm.
- In view means a straight line from an eye 1.7 m above the ground
  clears the ground at every metre between the two ends.
- A new site that fails moves one metre at a time toward the nearest
  point of its road, at most 15 m (section 6's limit). V1's places
  are measured and not moved.
- A camp's pad passes when it is dry and its fall (highest ground less
  lowest, sampled every metre over the disc) is under 8 m.
- A brink is ground falling more than 3 m within 6 m of a route,
  sampled every metre along it and every half metre out to each side.

## Places

Where each landed. h is ground height (m), sl the slope (degrees),
wet the water depth (m).

| Place              | x, z          | h    | sl   | wet  | Landed |
|--------------------|---------------|------|------|------|--------|
| The start          | 1.5, 226.0    | -0.3 | 2.2  | 0.00 | stays  |
| The ford (new)     | -18.0, 182.0  | -8.4 | 0.9  | 0.79 | stays  |
| The bridge         | 0.0, 176.0    | -5.4 | 4.3  | 0.00 | stays  |
| The bend           | -5.0, 142.0   | -2.3 | 0.3  | 0.00 | stays  |
| The fold's pen     | 7.0, 140.0    | -2.4 | 3.2  | 0.00 | stays  |
| The corner's wolf  | -34.0, 150.0  | -6.8 | 7.6  | 0.00 | stays  |
| The far-bank rider | 16.0, 170.0   | -7.2 | 16.7 | 0.00 | stays  |
| River camp         | 36.0, 96.0    | 0.4  | 0.0  | 0.00 | stays  |
| The corral (gate)  | 59.6, 104.9   | 0.6  | 5.9  | 0.00 | stays  |
| The crossroads     | 0.0, 0.0      | 0.4  | 0.5  | 0.00 | stays  |
| High camp (new)    | 152.0, -146.0 | 50.9 | 7.3  | 0.00 | stays  |
| Road camp (new)    | 26.0, 232.0   | 0.5  | 3.5  | 0.00 | stays  |
| Red camp (new)     | 180.0, -12.0  | 3.0  | 3.0  | 0.00 | stays  |
| The small mound    | 112.0, 64.0   | 5.6  | 6.5  | 0.00 | stays  |
| Kokpar field       | -74.0, 108.0  | -0.5 | 0.7  | 0.00 | stays  |

- **The start** (V1 "Ford"): dry.
- **The ford (new)** (wet between dry banks): wet between dry banks.
- **The bridge** (on the deck): on the deck.
- **The bend** (fold's gate): dry.
- **The fold's pen** (flat, dry): dry, fall 0.5 m.
- **The corner's wolf** (tall grass): dry.
- **The far-bank rider** (at the water): water 1.0 m off; in view.
- **River camp** (V1's Aq Bulaq): dry.
- **The corral (gate)** (V1 gate): dry.
- **The crossroads** (V1): dry.
- **High camp (new)** (pad r 30): dry, fall 7.3 m.
- **Road camp (new)** (pad r 14): dry, fall 4.0 m.
- **Red camp (new)** (pad r 12): dry, fall 0.8 m.
- **The small mound** (barrow door): dry.
- **Kokpar field** (V1): dry.

No site needed to shift.

## Camp pads and the pen

Ground range across the pad (m), its fall, its deepest water and its
steepest slope inside the disc.

| Pad            | r  | Ground       | Fall | Wet  | Steep | Result |
|----------------|----|--------------|------|------|-------|--------|
| High camp      | 30 | 47.6 to 54.9 | 7.3  | 0.00 | 31.1  | passes |
| Road camp      | 14 | -3.4 to 0.6  | 4.0  | 0.00 | 37.5  | passes |
| Red camp       | 12 | 2.4 to 3.2   | 0.8  | 0.00 | 6.3   | passes |
| The fold's pen | 5  | -2.6 to -2.1 | 0.5  | 0.00 | 6.4   | passes |

The red camp's radius, 12 m, is chosen here: room for a few tents and
the tied mares, by the road. The fold's pen is taken as a
5 m radius that must be dry with under 1.5 m of fall.

## The ford

- Site (-18.0, 182.0): water 0.79 m, ground -8.4.
- Transect along x = -18.0, south to north: dry z 212.0 to 185.5; wet to
  0.82 m z 185.0 to 177.5; dry z 177.0 to 170.0; wet to 0.81 m z 169.5
  to 164.0; dry z 163.5 to 150.0.
- Across the ten-metre cut (x -23 to -13), every transect starts dry on
  the south bank and ends dry on the north: yes.
  - x -23: 2 channels, deepest 0.96 m.
  - x -18: 2 channels, deepest 0.82 m.
  - x -13: 2 channels, deepest 0.93 m.
- The water today is deeper than the 0.35 m order 2.2 cuts it to; that
  cut is not this order.

## The far-bank rider

- Stands at (16.0, 170.0), ground -7.2, dry.
- Nearest water 1.0 m off, at (16.0, 171.0): within 2 m yes.
- From the start (1.5, 226.0), eye 1.7 m, to his head 1.7 m up: in view;
  58 m, least clearance 1.07 m at (3.5, 218.3).

## Sightlines

- Road camp's north edge (26.0, 218.0) to the ford (-18.0, 182.0), eye
  1.7 m, to a sheep's back 0.5 m above the water: clear; 57 m, least
  clearance 0.93 m at (-0.2, 196.5).
- The same line to the water's own surface: clear, least clearance 0.63
  m at (-0.2, 196.5).
- Start to the far-bank rider: above.
- Red camp (180.0, -12.0) to the lesser mound's crown (176, 22), for
  order 6.5: in view, least clearance 0.02 m.

## Routes

Each route follows the roads' own centrelines where it is on a road,
and runs straight where it leaves one (start to ford to bend, ford to
start, and the last metres into each camp and the corral gate).

### The opening

start, ford, fold (the bend), corral gate. 208 m; climbs 11.3 m and
drops 10.5 m; steepest 65.7% over 4 m at (-6.9, 147.9).

- Wet: 9 m from (-16.3, 185.8) to (-16.5, 177.4), deepest 0.80 m; 6 m
  from (-14.3, 170.7) to (-12.5, 165.0), deepest 0.89 m.
- Steeper than 1 in 4: 2 m at (-3.0, 215.9) to (-3.8, 214.1), up to 31%;
  8 m at (-5.8, 209.5) to (-9.0, 202.2), up to 61%; 2 m at (-15.5,
  187.6) to (-16.3, 185.8), up to 32%; 2 m at (-16.8, 178.3) to (-16.2,
  176.4), up to 38%; 3 m at (-14.9, 172.6) to (-14.0, 169.8), up to 41%;
  2 m at (-12.8, 166.0) to (-12.2, 164.1), up to 35%; 10 m at (-9.1,
  154.5) to (-6.0, 145.0), up to 66%; 1 m at (-8.9, 105.5) to (-8.9,
  104.5), up to 27%.
- Brinks: none.

### The move up

river camp, crossroads, Coiling Dragon, high camp. 595 m; climbs 55.6 m
and drops 5.0 m; steepest 51.5% over 4 m at (87.9, -151.9).

- Wet: none; dry from end to end.
- Steeper than 1 in 4: 18 m at (82.2, -83.4) to (97.9, -83.7), up to
  30%; 41 m at (81.9, -149.2) to (112.8, -129.4), up to 51%; 3 m at
  (131.3, -119.9) to (134.3, -120.0), up to 34%.
- Brinks: 28 m from (78.4, -126.0) to (84.1, -151.2), falling 4.4 m to
  the W/NW.

### The move down, by the bridge

high camp, crossroads, bridge, road camp. 703 m; climbs 13.1 m and drops
63.5 m; steepest 61.5% over 4 m at (2.8, 207.8); 39 m on the bridge
deck.

- Wet: none; dry from end to end.
- Steeper than 1 in 4: 3 m at (134.5, -120.0) to (131.5, -119.9), up to
  34%; 40 m at (112.3, -130.0) to (82.0, -149.4), up to 52%; 19 m at
  (98.0, -83.9) to (81.7, -83.9), up to 30%; 1 m at (-8.9, 104.6) to
  (-9.0, 105.6), up to 27%; 11 m at (-4.5, 145.2) to (-2.8, 156.1), up
  to 52%; 12 m at (2.6, 204.8) to (3.0, 216.8), up to 61%.
- Brinks: 29 m from (84.3, -151.3) to (78.7, -125.3), falling 4.4 m to
  the W/NW; 17 m from (-0.1, 174.9) to (1.6, 191.8), falling 3.5 m to
  the E/W (the bridge deck, railed).

### The move down, by the ford

high camp, crossroads, bend, ford, start, road camp. 707 m; climbs 15.1
m and drops 65.6 m; steepest 64.1% over 4 m at (-6.9, 148.0).

- Wet: 6 m from (-12.5, 165.1) to (-14.4, 170.8), deepest 0.89 m; 9 m
  from (-16.5, 177.5) to (-16.3, 185.9), deepest 0.80 m.
- Steeper than 1 in 4: 3 m at (134.5, -120.0) to (131.5, -119.9), up to
  34%; 40 m at (112.3, -130.0) to (82.0, -149.4), up to 52%; 19 m at
  (98.0, -83.9) to (81.7, -83.9), up to 30%; 1 m at (-8.9, 104.6) to
  (-9.0, 105.6), up to 27%; 10 m at (-6.0, 145.1) to (-9.1, 154.6), up
  to 64%; 2 m at (-12.2, 164.1) to (-12.8, 166.0), up to 35%; 3 m at
  (-14.0, 169.8) to (-15.0, 172.7), up to 41%; 2 m at (-16.2, 176.5) to
  (-16.8, 178.4), up to 38%; 2 m at (-16.3, 185.9) to (-15.5, 187.7), up
  to 32%; 8 m at (-9.0, 202.3) to (-5.8, 209.6), up to 61%; 2 m at
  (-3.7, 214.2) to (-2.9, 216.0), up to 31%.
- Brinks: 29 m from (84.3, -151.3) to (78.7, -125.3), falling 4.4 m to
  the W/NW.

## Brinks

Every brink on the three routes, once. Routes: open = the opening, up
= the move up, dn-b and dn-f = the move down by the bridge and by the
ford.

| From, to (x,z)     | Len | Fall | Side | Routes       | Kind        |
|--------------------|-----|------|------|--------------|-------------|
| 78,-126 to 84,-151 | 28  | 4.4  | W/NW | up dn-b dn-f | known       |
| 0,175 to 2,192     | 17  | 3.5  | E/W  | dn-b         | railed deck |

## Households

Where each household's yurt stands at every camp site; at the road
camp only the elder's yurt and the player's are pitched, so these are
where each household's roped camels stand. Marat's flock beds outside
the yurts at each site.

| Household                | River camp  | High camp     | Road camp   |
|--------------------------|-------------|---------------|-------------|
| Marat (the flock)        | 61.0, 92.0  | 168.0, -148.0 | 34.0, 228.0 |
|   its flock's bed        | 64.0, 80.0  | 144.0, -168.0 | 46.0, 238.0 |
| Temirkhan (the forge)    | 11.0, 103.0 | 138.0, -138.0 | 18.0, 236.0 |
| Apa Gulzhan (the healer) | 57.4, 115.0 | 148.0, -132.0 | 32.0, 238.0 |

At the river camp the healer's yurt is V1's own, and Temirkhan's forge
stall stays where V1 has it, (24.2, 114.9); his yurt is the
plain yurt nearest the camp's west way out to the road, so the
heaviest load has the shortest haul. Marat's yurt is the one nearest
the corral. At the high camp the forge stands west, nearest where the
Herd Track comes in; at the road camp it stands west, nearest the road.

- Marat, river: ground 0.4, slope 1.3°, water 0.00 m, 25 m from the centre.
- Marat flock, river: ground 0.5, slope 2.1°, water 0.00 m, 32 m from
  the centre.
- Marat, high: ground 51.7, slope 4.8°, water 0.00 m, 16 m from the centre.
- Marat flock, high: ground 52.0, slope 6.0°, water 0.00 m, 23 m from
  the centre.
- Marat, road: ground 0.1, slope 5.3°, water 0.00 m, 9 m from the centre.
- Marat flock, road: ground 0.6, slope 0.8°, water 0.00 m, 21 m from the
  centre.
- Temirkhan, river: ground 0.2, slope 3.4°, water 0.00 m, 26 m from the
  centre.
- Temirkhan, high: ground 50.8, slope 4.6°, water 0.00 m, 16 m from the
  centre.
- Temirkhan, road: ground 0.6, slope 0.5°, water 0.00 m, 9 m from the
  centre.
- Apa Gulzhan, river: ground 0.3, slope 0.5°, water 0.00 m, 29 m from
  the centre.
- Apa Gulzhan, high: ground 51.0, slope 1.0°, water 0.00 m, 15 m from
  the centre.
- Apa Gulzhan, road: ground 0.6, slope 0.0°, water 0.00 m, 8 m from the
  centre.

## Verdict

Every place has its line; each new camp is dry with under eight metres
of fall for its pad; the ford is wet between dry banks; the far-bank
rider stands within two metres of water and in view from the start; the
road camp's sightline to the ford is clear; the map is filed.
