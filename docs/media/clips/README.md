# Clips

Short gameplay videos, each 10 s or less, H.264 at 30 fps with no sound, frame-stepped on a fixed clock.

Re-shoot: `node tools/media/shoot.mjs clips/` (see `../README.md`). Captions live in `tools/media/clips.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [A gallop down the Wolf Road](#a-gallop-down-the-wolf-road)
- [Running with the wild herd](#running-with-the-wild-herd)
- [The sabre against a pack](#the-sabre-against-a-pack)
- [Horse archery at the gallop](#horse-archery-at-the-gallop)
- [The eagle strikes](#the-eagle-strikes)
- [The Storm Walker crosses the Table](#the-storm-walker-crosses-the-table)
- [Riding through a storm](#riding-through-a-storm)
- [Race: the Valley Sprint](#race-the-valley-sprint)
- [Kokpar](#kokpar)
- [Breaking the stallion](#breaking-the-stallion)
- [Whistle and he comes](#whistle-and-he-comes)
- [The stones wake at dusk](#the-stones-wake-at-dusk)
- [The Host rides at night](#the-host-rides-at-night)
- [Wights in the Hall of the Forty](#wights-in-the-hall-of-the-forty)
- [A day over the camp](#a-day-over-the-camp)

## A gallop down the Wolf Road

[![A gallop down the Wolf Road](gallop-the-wolf-road.jpg)](gallop-the-wolf-road.mp4)

Video: [gallop-the-wolf-road.mp4](gallop-the-wolf-road.mp4), 8 s, landscape 874x402, 2553 KB.

- **What:** Eight seconds at full gallop west on the Wolf Road in late light: the lens widens with speed, the edges streak, the grass streams past.
- **Where:** The Wolf Road from (-20, -2) heading west.
- **Why:** A land lived on horseback: the gallop is the feel of the game (tpFov in src/core/camera.ts; fx.speed in src/play/game.ts).

## Running with the wild herd

[![Running with the wild herd](run-with-the-herd.jpg)](run-with-the-herd.mp4)

Video: [run-with-the-herd.mp4](run-with-the-herd.mp4), 8 s, landscape 874x402, 2656 KB.

- **What:** The rider galloping among the wild herd on the sky meadow, the horses breaking round him and running alongside, then on past the standing stones and spruce.
- **Where:** The Running Ground on the Sky Grasslands, from (176, -112).
- **Why:** Hundreds of horses running free (ZONE-DESCRIPTION.md; Herd in src/game/ai/herd.ts).

## The sabre against a pack

[![The sabre against a pack](sabre-against-wolves.jpg)](sabre-against-wolves.mp4)

Video: [sabre-against-wolves.mp4](sabre-against-wolves.mp4), 8 s, landscape 874x402, 3294 KB.

- **What:** Three wolves round the rider in the meadow grass: sabre strings, a dodge between them, then Steppe Whirlwind.
- **Where:** Wolf Meadows (-130, 70). Staged: wolves spawned, the rider cannot be hurt.
- **Why:** Every swing has weight and hit-stop; wolves circle and dart rather than queue (COMBO in src/actors/player.ts; the wolf brain in src/game/ai/beasts.ts).

## Horse archery at the gallop

[![Horse archery at the gallop](horse-archer.jpg)](horse-archer.mp4)

Video: [horse-archer.mp4](horse-archer.mp4), 8 s, landscape 874x402, 2717 KB.

- **What:** From behind the rider at the gallop on the Wolf Road: three arrows drawn and loosed at Barymta Raiders ahead, a "Still moment" slowing the world as he draws, damage numbers on the riders.
- **Where:** The Wolf Road (-60, -2), riding west.
- **Why:** Turn and shoot like the old horse archers (ZONE-DESCRIPTION.md, Weapons; the bow in Player.ranged, src/actors/player.ts). Weak: the "Still moment" banner is cut at the left edge.

## The eagle strikes

[![The eagle strikes](eagle-strike.jpg)](eagle-strike.mp4)

Video: [eagle-strike.mp4](eagle-strike.mp4), 6 s, landscape 874x402, 670 KB.

- **What:** The eagle called down on a Grey Hunter by the Kings Road: it stoops out of the top of the frame in the first second, and comes back past the rider at the end with the kill's XP and tenge.
- **Where:** The Kings Road (142, 18). The eagle unlocked with "Wings Over the Field". Staged: the wolf spawned.
- **Why:** Mark prey and strike (ZONE-DESCRIPTION.md; Eagle.strike in src/play/skylife.ts). Weak: the wolf stays hidden in the grass beside the road and the strike lands out of frame. Moved at V2 from Wolf Meadows, where the grass hid it too.

## The Storm Walker crosses the Table

[![The Storm Walker crosses the Table](the-storm-walker.jpg)](the-storm-walker.mp4)

Video: [the-storm-walker.mp4](the-storm-walker.mp4), 9 s, landscape 874x402, 1029 KB.

- **What:** The Storm Walker striding across Tengri's Table, rain hanging off him and lightning running through, the herd scattering below, the rider watching from the saddle.
- **Where:** Tengri's Table, at the main quest "Tengri's Table". Staged: the walker spawned.
- **Why:** A giant walks inside some storms (ZONE-DESCRIPTION.md; the giant brain in src/game/ai/bosses.ts).

## Riding through a storm

[![Riding through a storm](riding-into-the-storm.jpg)](riding-into-the-storm.mp4)

Video: [riding-into-the-storm.mp4](riding-into-the-storm.mp4), 8 s, landscape 874x402, 2917 KB.

- **What:** A gallop into a storm on the valley floor: dark sky, rain slanting across the river and into Wolf Meadows; a stroke hits the rider in the first second (the red flash and its number), then "Discovered: Wolf Meadows".
- **Where:** The valley floor (-20, 40), a storm cell forced ahead.
- **Why:** Storms with rain and lightning, dangerous to a rider in the open (Weather in src/play/skylife.ts).

## Race: the Valley Sprint

[![Race: the Valley Sprint](valley-sprint.jpg)](valley-sprint.mp4)

Video: [valley-sprint.mp4](valley-sprint.mp4), 9 s, landscape 874x402, 2497 KB.

- **What:** The start of the Valley Sprint: the countdown ends, the rider and rivals break, the first gate rings ahead on the course.
- **Where:** The Valley Sprint, from its post at (-9, 62).
- **Why:** Horse racing, a required feature (ZONE-DESCRIPTION.md; the race in src/play/riding.ts).

## Kokpar

[![Kokpar](kokpar.jpg)](kokpar.mp4)

Video: [kokpar.mp4](kokpar.mp4), 9 s, landscape 874x402, 2728 KB.

- **What:** A kokpar match from the saddle: the score and clock at the top, the rider riding at the loose goat with the rivals crowding it, the rivals scoring first (0:1).
- **Where:** Kokpar Field (-74, 108).
- **Why:** The steppe game of the goat (KokparMatch in src/play/riding.ts). Weak: the script steers at the goat but never wins it; the rivals score.

## Breaking the stallion

[![Breaking the stallion](breaking-the-stallion.jpg)](breaking-the-stallion.mp4)

Video: [breaking-the-stallion.mp4](breaking-the-stallion.mp4), 8 s, landscape 874x402, 2637 KB.

- **What:** On the wild stallion bareback in the herd: the "Hold on!" bar and the trust bar, the rider leaning against each buck, the herd running on round them, a new skill and a level announced as the story moves.
- **Where:** The Running Ground, the main quest "A Horse Is the Wind". Staged: the leap made by script, the lean steered by script.
- **Why:** Break a wild stallion: lean against each buck until he calms (ZONE-DESCRIPTION.md; Taming in src/play/riding.ts).

## Whistle and he comes

[![Whistle and he comes](whistle.jpg)](whistle.mp4)

Video: [whistle.mp4](whistle.mp4), 7 s, landscape 874x402, 873 KB.

- **What:** The rider in the long grass north of the camp; he whistles and Aqboz comes in from behind the lens, past him, and the prompt turns to "Mount Aqboz".
- **Where:** The valley floor north of the camp.
- **Why:** Whistle and he comes (ZONE-DESCRIPTION.md; src/play/game.ts).

## The stones wake at dusk

[![The stones wake at dusk](stones-wake-at-dusk.jpg)](stones-wake-at-dusk.mp4)

Video: [stones-wake-at-dusk.mp4](stones-wake-at-dusk.mp4), 8 s, landscape 874x402, 1213 KB.

- **What:** Axe against stone at dusk: Balbal Warriors closing, the Bronze Aybalta chipping them, then Mound-Breaker.
- **Where:** The Field of Kings (124, 48) at 19:36.
- **Why:** At dusk the stone warriors wake (ZONE-DESCRIPTION.md); axes break stone (sk_cleave in src/game/data/skills.ts).

## The Host rides at night

[![The Host rides at night](ghost-riders.jpg)](ghost-riders.mp4)

Video: [ghost-riders.mp4](ghost-riders.mp4), 8 s, landscape 874x402, 550 KB.

- **What:** Pale riders of the Host charging the rider on the dark ridge, their lance lanes glowing on the grass, sabre swings from the saddle.
- **Where:** Ridge of Riders (-152, -66), at night.
- **Why:** At night ghost riders ride the ridges (ZONE-DESCRIPTION.md; src/game/ai/riders.ts).

## Wights in the Hall of the Forty

[![Wights in the Hall of the Forty](barrow-wights.jpg)](barrow-wights.mp4)

Video: [barrow-wights.mp4](barrow-wights.mp4), 8 s, landscape 874x402, 1169 KB.

- **What:** Torchlit stone and red columns: wights closing, an archer's shot a red line on the floor, the rider cutting and dodging to the side.
- **Where:** Hall of the Forty, in the barrow.
- **Why:** The mini dungeon under the mounds (src/play/dungeon-plan.ts; wights in src/game/data/spawns.ts). Weak: in the last seconds the lens is close behind him.

## A day over the camp

[![A day over the camp](a-day-over-the-camp.jpg)](a-day-over-the-camp.mp4)

Video: [a-day-over-the-camp.mp4](a-day-over-the-camp.mp4), 10 s, landscape 874x402, 934 KB.

- **What:** A whole day over Aq Bulaq in ten seconds, 04:30 round to 04:30: night, dawn, day, dusk, the lamps and fire, night again.
- **Where:** A lens at (-6, +16, 150) over the camp. The hour is wound on by script.
- **Why:** The day turns in four phases, each with its own light (Sky in src/world/sky.ts).
