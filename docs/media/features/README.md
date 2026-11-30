# Features

One showcase per system: horses, races, kokpar, the eagle, weather, the day, the story, pickups and happenings.

Re-shoot: `node tools/media/shoot.mjs features/` (see `../README.md`). Captions live in `tools/media/shots.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [Galloping with the wild herd](#galloping-with-the-wild-herd)
- [Breaking the stallion](#breaking-the-stallion)
- [Whistling for the horse](#whistling-for-the-horse)
- [Race: the Coiling Dragon Run](#race-the-coiling-dragon-run)
- [Race: the Sky Circuit](#race-the-sky-circuit)
- [Kokpar](#kokpar)
- [The courier ride](#the-courier-ride)
- [Rain on the camp](#rain-on-the-camp)
- [Dawn](#dawn)
- [Midday](#midday)
- [Dusk](#dusk)
- [Night](#night)
- [Hiding in the tall grass](#hiding-in-the-tall-grass)
- [A lost lamb](#a-lost-lamb)
- [A petroglyph stone](#a-petroglyph-stone)
- [Gathering snow lotus](#gathering-snow-lotus)
- [A raider hoard](#a-raider-hoard)
- [Morning in the camp](#morning-in-the-camp)
- [A vista found: the Rim of the Sky](#a-vista-found-the-rim-of-the-sky)
- [A vista found: Eagle Rock](#a-vista-found-eagle-rock)
- [The door into the barrow](#the-door-into-the-barrow)

## Galloping with the wild herd

![Galloping with the wild herd](gallop-with-the-herd.jpg)

(landscape 874x402)

- **What:** The rider at full gallop on the sky meadow among the wild herd, dozens of horses running the same way, the snow range behind.
- **Where:** The Running Ground on the Sky Grasslands, from (176, -112) south-west.
- **Why:** Hundreds of horses running free (ZONE-DESCRIPTION.md); the herd flees, flocks and runs with a rider (Herd in src/play/riding.ts; herd size per quality tier).

## Breaking the stallion

![Breaking the stallion](breaking-the-stallion.jpg)

(landscape 874x402)

- **What:** On the back of the wild stallion as he bucks: no saddle, the rider leaning to hold on, the balance bar and grip meter on the HUD.
- **Where:** The Running Ground (195, -135), the main quest "A Horse Is the Wind", step 3.
- **Why:** Break a wild stallion (ZONE-DESCRIPTION.md): lean against each buck until he calms (Taming in src/play/riding.ts).

## Whistling for the horse

![Whistling for the horse](whistle.jpg)

(landscape 874x402)

- **What:** The rider with fingers to mouth, Aqboz cantering in across the meadow toward the whistle.
- **Where:** The valley floor north of the camp, (-10, 40).
- **Why:** Whistle and he comes (ZONE-DESCRIPTION.md, In the zone; the whistle in src/play/game.ts). Weak: rider and horse are both small and far apart.

## Race: the Coiling Dragon Run

![Race: the Coiling Dragon Run](race-coiling-dragon.jpg)

(landscape 874x402)

- **What:** The Coiling Dragon Run under way: the timer, gate count and medal times at the top, the next gate ring ahead on the switchback.
- **Where:** The Coiling Dragon road, from its post at the foot of the climb.
- **Why:** Three horse races, each with bronze, silver and gold (src/game/data/activities.ts; the race in src/play/riding.ts).

## Race: the Sky Circuit

![Race: the Sky Circuit](race-sky-circuit.jpg)

(landscape 874x402)

- **What:** The Sky Circuit: rival riders alongside on the high meadow, the gate ring ahead, the race HUD at the top.
- **Where:** The Sky Grasslands circuit, from its post on the meadow.
- **Why:** The hardest of the three races, on the plateau (race_sky in src/game/data/activities.ts).

## Kokpar

![Kokpar](kokpar.jpg)

(landscape 874x402)

- **What:** A kokpar match: riders crowding the goat carcass on the field, the score and clock at the top, the goal marker.
- **Where:** Kokpar Field (-74, 108), west of the camp.
- **Why:** Kokpar, the steppe game of the goat, is a required feature (ZONE-DESCRIPTION.md, Features; KokparMatch in src/play/riding.ts).

## The courier ride

![The courier ride](courier.jpg)

(landscape 874x402)

- **What:** The Lotus Ride: the courier timer at the top, the rider galloping the road west with the message.
- **Where:** From Aq Bulaq toward Snow Lotus Valley, the main quest "The Courier's Road".
- **Why:** A timed ride that carries the story (courier_lotus in src/game/data/activities.ts; mq_courier).

## Rain on the camp

![Rain on the camp](rain-on-the-camp.jpg)

(landscape 874x402)

- **What:** Rain over Aq Bulaq: the yurts dark with wet, puddled ground round the fire, the rider in the rain.
- **Where:** Aq Bulaq, (44, 110).
- **Why:** Weather is placed cells of rain and storm drifting over the zone (Weather in src/play/skylife.ts).

## Dawn

![Dawn](dawn.jpg)

(landscape 874x402)

- **What:** Aq Bulaq at dawn from above: pink and violet sky, the yurts pale, the corral and the fire ring still dark.
- **Where:** A lens 30 m up at (96, 136), south-east of the camp; 05:54.
- **Why:** The day turns in four phases, each with its own light and stinger (Sky.phase in src/world/sky.ts).

## Midday

![Midday](midday.jpg)

(landscape 874x402)

- **What:** The same view at noon: clear light, short shadows, the snow range sharp.
- **Where:** A lens 30 m up at (96, 136), south-east of the camp; 12:30.
- **Why:** Day is the long phase, 07:00 to 19:00 (src/world/sky.ts).

## Dusk

![Dusk](dusk.jpg)

(landscape 874x402)

- **What:** The same view at dusk: an orange sky, lamps coming on at the yurt doors, long violet shadows.
- **Where:** A lens 30 m up at (96, 136), south-east of the camp; 19:42.
- **Why:** Dusk is when the stone warriors wake and the music turns (ZONE-DESCRIPTION.md; src/play/game.ts).

## Night

![Night](night.jpg)

(landscape 874x402)

- **What:** The same view at night: a blue moonlit valley, the fire and lamps warm at the camp.
- **Where:** A lens 30 m up at (96, 136), south-east of the camp; 23:00.
- **Why:** Night is blue, not black, and brings the ghost riders out on the ridges (src/world/sky.ts; ZONE-DESCRIPTION.md).

## Hiding in the tall grass

![Hiding in the tall grass](hiding-in-the-grass.jpg)

(landscape 874x402)

- **What:** The rider crouched low in the waist-high grass of Wolf Meadows, two wolves spawned a few metres off.
- **Where:** Wolf Meadows (-130, 70).
- **Why:** Crouch in tall grass and you are hidden (the pause panel's controls; concealed in src/play/riding.ts and the beast brains). Weak: the wolves are lost in the grass, which is the point, but the frame does not show them.

## A lost lamb

![A lost lamb](lost-lamb.jpg)

(landscape 874x402)

- **What:** A lost lamb lying in the grass under a soft glow, the rider beside it.
- **Where:** The valley floor (-22, 122), one of six lambs; the side quest "Lambs Scattered".
- **Why:** World pickups that quests count (PICKUPS in src/play/placements.ts).

## A petroglyph stone

![A petroglyph stone](petroglyph.jpg)

(landscape 874x402)

- **What:** A petroglyph stone, ibex and riders pecked into dark rock, glowing in the grass by the road.
- **Where:** Beside the Panlong Road (18, -12), one of eight.
- **Why:** The Saka-era rock art of the region, collected for a side quest (sq_petroglyphs; PICKUPS in src/play/placements.ts).

## Gathering snow lotus

![Gathering snow lotus](snow-lotus.jpg)

(landscape 874x402)

- **What:** A snow lotus glowing white among the spruce above the glacier lake, the rider on the path below.
- **Where:** The cirque of the Lake of the Sleeping Sky (-133, -165).
- **Why:** The flower the valley is named for (sq_lotus; PICKUPS in src/play/placements.ts).

## A raider hoard

![A raider hoard](raider-hoard.jpg)

(landscape 874x402)

- **What:** A raider hoard, a chest glowing among the stones, and the "Discovered: Field of Kings" banner from walking in.
- **Where:** The Field of Kings (140, 40), one of fifteen hoards across the zone.
- **Why:** Hoards hide tenge and gear all over the map (cache in PICKUPS, src/play/placements.ts).

## Morning in the camp

![Morning in the camp](camp-life.jpg)

(landscape 874x402)

- **What:** Aq Bulaq at 08:30 from among the yurts: the camp people at their places, the ribbon pole and its streamers, smoke from the cook fire, the rider walking in.
- **Where:** The middle of Aq Bulaq, (48, 110) looking north-west to the ribbon pole.
- **Why:** The hub: a nomad camp with its people, each at a fixed place with a job (NPC_SPOTS in src/play/placements.ts; npcs in src/game/data/npcs.ts).

## A vista found: the Rim of the Sky

![A vista found: the Rim of the Sky](vista-rim-of-the-sky.jpg)

(landscape 874x402)

- **What:** The "Discovered" banner for the Rim of the Sky and the "Look out" prompt, the lens looking down past two spruce to the roads and the camp far below.
- **Where:** The Rim of the Sky (109, -81), one of five vistas. Staged: the discover event raised by script.
- **Why:** Vistas all over (ZONE-DESCRIPTION.md); finding them is the side quest sq_vistas (VISTAS in src/play/placements.ts). Weak: the prompt covers the rider and the spruce block the view.

## A vista found: Eagle Rock

![A vista found: Eagle Rock](vista-eagle-rock.jpg)

(landscape 874x402)

- **What:** The "Discovered" banner for Eagle Rock in late light, the rider on the rock and the zone falling away below.
- **Where:** Eagle Rock (230, -78), the zone's east edge. Staged: the discover event raised by script.
- **Why:** One of the five vistas (VISTAS in src/play/placements.ts).

## The door into the barrow

![The door into the barrow](the-barrow-door.jpg)

(landscape 874x402)

- **What:** The way into the Golden Mound, the rider before it.
- **Where:** The barrow door at the foot of the greatest mound, (112, 68).
- **Why:** A mini dungeon under the mounds (ZONE-DESCRIPTION.md); the way in opens with the main quest "The Barrow of the Forty" (setBarrowOpen in src/world/props.ts).
