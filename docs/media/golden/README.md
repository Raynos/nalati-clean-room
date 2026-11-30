# Golden frames

Fixed cameras at fixed hours, HUD off, landscape: the frames every change to the look is measured against. Only the "now" column exists: there are no painted targets and no earlier baseline.

Re-shoot: `node tools/media/shoot.mjs golden/` (see `../README.md`). Captions live in `tools/media/shots.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [The valley from above the ford](#the-valley-from-above-the-ford)
- [Aq Bulaq in the morning](#aq-bulaq-in-the-morning)
- [The camp fire at dusk](#the-camp-fire-at-dusk)
- [Aq Bulaq at night](#aq-bulaq-at-night)
- [Wolf Meadows in the afternoon](#wolf-meadows-in-the-afternoon)
- [The Field of Kings at golden hour](#the-field-of-kings-at-golden-hour)
- [North from the crossroads to the snow range](#north-from-the-crossroads-to-the-snow-range)
- [The Coiling Dragon road from above](#the-coiling-dragon-road-from-above)
- [From the Rim of the Sky](#from-the-rim-of-the-sky)
- [The sky meadow and the herd](#the-sky-meadow-and-the-herd)
- [In the storm on Tengri's Table](#in-the-storm-on-tengris-table)
- [The waterfall at the head of Snow Lotus Valley](#the-waterfall-at-the-head-of-snow-lotus-valley)
- [Lake of the Sleeping Sky](#lake-of-the-sleeping-sky)
- [Dawn on the Künes](#dawn-on-the-knes)
- [The Ridge of Riders at night](#the-ridge-of-riders-at-night)
- [The Hall of the Forty](#the-hall-of-the-forty)
- [The Chamber of the Sleeper](#the-chamber-of-the-sleeper)

## The valley from above the ford

![The valley from above the ford](valley-from-the-ford.jpg)

(landscape 874x402)

- **What:** The whole south of the zone from 22 m over the River Road: the braided Künes and its plank bridge, poplars, the yurts of Aq Bulaq on the right, the waterfall stream coming down from the cliffs and the snow range behind.
- **Where:** Lens at (8, +22, 250) over the south entrance, looking north; 09:00.
- **Why:** The first impression: river, camp, steppe and snow peaks in one view (ZONE-DESCRIPTION.md, Look: sky-blue haze layering the far hills, the snow range pale on the horizon).

## Aq Bulaq in the morning

![Aq Bulaq in the morning](camp-morning.jpg)

(landscape 874x402)

- **What:** Aq Bulaq from 30 m up at 08:30: eight white yurts round the trodden ground, the ribbon pole, the cook shelter with its red awning, the corral and its sheep, archery butts, the camp path and the stream, a lone elm on the far rise.
- **Where:** Lens at (96, +30, 136), south-east of the camp, looking at (34, 92).
- **Why:** The hub as a whole: a nomad camp of white felt yurts, a corral and a ribbon pole (ZONE-DESCRIPTION.md, In the zone).

## The camp fire at dusk

![The camp fire at dusk](camp-dusk-fire.jpg)

(landscape 874x402)

- **What:** The camp fire and its cooking tripod at 19:36, the rider and Saule beside it, the ribbon pole, two lit yurts and the bounty board under an orange and violet sky.
- **Where:** Lens at (48, +4, 112) looking at (36, 96).
- **Why:** Warm low sun, cool sky, shadows that go blue and violet, never grey (ZONE-DESCRIPTION.md, Look); firelight warms what stands round it (src/play/game.ts).

## Aq Bulaq at night

![Aq Bulaq at night](camp-night.jpg)

(landscape 874x402)

- **What:** The camp at 22:30 from 14 m up: lamplit doors on the yurts, the fire glowing under the ribbon pole, horses by the corral, the dark cliffs and the stream behind.
- **Where:** Lens at (70, +14, 140) looking at (34, 92).
- **Why:** Night is blue, not black: the moon and the fires carry the frame (src/world/sky.ts keys; the fire slots in src/play/game.ts).

## Wolf Meadows in the afternoon

![Wolf Meadows in the afternoon](wolf-meadows-afternoon.jpg)

(landscape 874x402)

- **What:** Waist-high golden grass in the foreground, green hills, a broad elm and spruce clumps beyond, the rider small in the grass between two quest flags.
- **Where:** Lens at (-80, +8, 96) looking west across Wolf Meadows; 16:00.
- **Why:** Grass in wind waving to the horizon (ZONE-DESCRIPTION.md); tall grass is a hiding place and its own colour band (src/world/grass.ts).

## The Field of Kings at golden hour

![The Field of Kings at golden hour](field-of-kings-golden-hour.jpg)

(landscape 874x402)

- **What:** A great kurgan crowned with standing stones at 18:36, a path at its foot with stone posts, the sky gold and violet.
- **Where:** Lens at (96, +12, 6) looking at the mounds round (168, 90).
- **Why:** The mound field at the hour the balbals wake; the light is the gouache warm-sun, cool-shadow grade (ZONE-DESCRIPTION.md, Look).

## North from the crossroads to the snow range

![North from the crossroads to the snow range](north-from-the-crossroads.jpg)

(landscape 874x402)

- **What:** The Panlong Road winding north from the crossroads across green meadow and a band of yellow grass, spruce on both slopes, the snow range at the head of the valley.
- **Where:** Lens at (4, +8, 24) just south of Crossroads Cairn, looking north; 10:30.
- **Why:** The zone's spine: the north road climbs toward the pass and the real Panlong Valley it evokes (ROADS in src/world/layout.ts; ZONE-DESCRIPTION.md).

## The Coiling Dragon road from above

![The Coiling Dragon road from above](coiling-dragon-from-above.jpg)

(landscape 874x402)

- **What:** The Coiling Dragon road from above: a dirt switchback through spruce on a steep green slope, the rider on horseback on the bend, the valley beyond.
- **Where:** Lens at (130, +40, -60) looking at (80, -115).
- **Why:** The climb to the sky meadow; trees between the lens and the rider dither away so the rider stays readable (the focus hole in src/gfx/materials.ts). Weak: one spruce mid-frame is half dithered.

## From the Rim of the Sky

![From the Rim of the Sky](rim-looking-down.jpg)

(landscape 874x402)

- **What:** From the rim at 09:30: the whole lower valley, Aq Bulaq's yurts beside the river, the roads, poplar lines and two spruce in the foreground.
- **Where:** Lens at (118, +6, -92) on the Rim of the Sky, looking south-west.
- **Why:** The payoff of the climb: the camp "a scatter of white stones" (mq_horse in src/game/data/quests-main.ts).

## The sky meadow and the herd

![The sky meadow and the herd](sky-meadow-herd.jpg)

(landscape 874x402)

- **What:** The wild herd grazing on the sky meadow, eighty or more horses in bays, blacks, duns and greys, signposts and a striped cliff behind, spruce and the snow range.
- **Where:** Lens at (150, +6, -100) looking at the Running Ground (195, -135); 15:00.
- **Why:** The wild herd: hundreds of horses running free (ZONE-DESCRIPTION.md); its size follows the quality tier (herd in src/core/engine.ts QUALITIES).

## In the storm on Tengri's Table

![In the storm on Tengri's Table](storm-over-tengris-table.jpg)

(landscape 874x402)

- **What:** Rain slanting hard across the plateau, the herd standing in it, signposts and a torch, the striped cliff gone grey; the rider on horseback at the bottom edge.
- **Where:** Lens at (176, +5, -150) looking at (200, -196), inside a storm cell forced over the table.
- **Why:** Storms are placed cells with rain and lightning (Weather.force in src/play/skylife.ts); Tengri's Table is where the Storm Walker walks. Weak: the rider is cut by the bottom edge.

## The waterfall at the head of Snow Lotus Valley

![The waterfall at the head of Snow Lotus Valley](snow-lotus-waterfall.jpg)

(landscape 874x402)

- **What:** Veil of the Snow Maiden: a white fall over a pale striped cliff into a stream, a spruce on the right and the snow line above.
- **Where:** Lens at (-118, +6, -128) looking at (-138, -152); 11:00.
- **Why:** One of the set pieces of Snow Lotus Valley (ZONE-DESCRIPTION.md: inspired by the real Snow Lotus Valley); its sound carries down the valley (src/play/game.ts).

## Lake of the Sleeping Sky

![Lake of the Sleeping Sky](glacier-lake.jpg)

(landscape 874x402)

- **What:** The turquoise glacier lake with its pale shingle shore and a wall of spruce under a mackerel sky.
- **Where:** Lens at (-150, +16, -164) looking at (-186, -198); 10:30.
- **Why:** The top of the west valley, a vista and the lotus ground (sq_lotus; POIS glacier_lake in src/world/layout.ts).

## Dawn on the Künes

![Dawn on the Künes](dawn-on-the-river.jpg)

(landscape 874x402)

- **What:** The plank bridge over the Künes at 05:48, bunting along its rail, the river grey-violet, the hills soft in dawn haze under pink cloud.
- **Where:** Lens at (-30, +6, 190) looking east along the river.
- **Why:** Dawn is its own phase with its own stinger (Sky.phase in src/world/sky.ts; the dawn cue in src/play/game.ts).

## The Ridge of Riders at night

![The Ridge of Riders at night](ridge-at-night.jpg)

(landscape 874x402)

- **What:** Three pale ghost riders on the dark slope and one close in the bottom right, the ridge black with spruce under a starry sky.
- **Where:** Lens at (-128, +6, -40) looking up the Ridge of Riders; 23:00.
- **Why:** At night ghost riders ride the ridges (ZONE-DESCRIPTION.md); their pale ghost look reads against the dark (the ghost looks in src/play/actorviews.ts).

## The Hall of the Forty

![The Hall of the Forty](hall-of-the-forty.jpg)

(landscape 874x402)

- **What:** The Hall of the Forty: red columns banded in gold, round shields on the walls, torches, a doorway at the far end, the rider in the middle of the flagstones.
- **Where:** Lens at (124, -5.2, 47) in the barrow, looking east.
- **Why:** Under the mounds: no sky, torch light on every body (src/play/game.ts); the room plan in src/play/dungeon-plan.ts.

## The Chamber of the Sleeper

![The Chamber of the Sleeper](gold-chamber.jpg)

(landscape 874x402)

- **What:** The Chamber of the Sleeper: two gold columns, a blazing gold sun disc, fire bowls, a red and gold rug, the rider's back in the foreground.
- **Where:** Lens at (168, -7.5, 76) looking north into the chamber.
- **Why:** The final boss sleeps in gold under the greatest mound (ZONE-DESCRIPTION.md, Main quest); gold here blooms (src/core/engine.ts bloom).
