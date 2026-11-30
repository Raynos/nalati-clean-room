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

Video: [gallop-the-wolf-road.mp4](gallop-the-wolf-road.mp4), 8 s, landscape 874x402, 1778 KB.

- **What:** Eight seconds at full gallop west on the Wolf Road in late light: the lens widens with speed, the edges streak, the grass streams past.
- **Where:** The Wolf Road from (-20, -2) heading west.
- **Why:** A land lived on horseback: the gallop is the feel of the game (tpFov in src/core/camera.ts; fx.speed in src/play/game.ts).

## Running with the wild herd

[![Running with the wild herd](run-with-the-herd.jpg)](run-with-the-herd.mp4)

Video: [run-with-the-herd.mp4](run-with-the-herd.mp4), 8 s, landscape 874x402, 1921 KB.

- **What:** The rider galloping among the wild herd on the sky meadow, the horses breaking round him and running alongside.
- **Where:** The Running Ground on the Sky Grasslands, from (176, -112).
- **Why:** Hundreds of horses running free (ZONE-DESCRIPTION.md; Herd in src/play/riding.ts).

## The sabre against a pack

[![The sabre against a pack](sabre-against-wolves.jpg)](sabre-against-wolves.mp4)

Video: [sabre-against-wolves.mp4](sabre-against-wolves.mp4), 8 s, landscape 874x402, 2248 KB.

- **What:** Three wolves round the rider in the meadow grass: sabre strings, a dodge between them, then Steppe Whirlwind.
- **Where:** Wolf Meadows (-130, 70). Staged: wolves spawned, the rider cannot be hurt.
- **Why:** Every swing has weight and hit-stop; wolves circle and dart rather than queue (SWINGS in src/actors/player.ts; the wolf brain in src/game/ai/beasts.ts).

## Horse archery at the gallop

[![Horse archery at the gallop](horse-archer.jpg)](horse-archer.mp4)

Video: [horse-archer.mp4](horse-archer.mp4), 8 s, landscape 874x402, 1417 KB.

- **What:** First person from the saddle at the gallop: three arrows drawn and loosed at mounted raiders ahead on the road.
- **Where:** The Wolf Road (-60, -2), riding west.
- **Why:** Turn and shoot like the old horse archers (ZONE-DESCRIPTION.md, Weapons; the bow in Player.ranged, src/actors/player.ts).

## The eagle strikes

[![The eagle strikes](eagle-strike.jpg)](eagle-strike.mp4)

Video: [eagle-strike.mp4](eagle-strike.mp4), 6 s, landscape 874x402, 1260 KB.

- **What:** The eagle called down onto a Grey Hunter: the stoop, the strike, the wolf staggered, the eagle climbing away.
- **Where:** Wolf Meadows (-130, 70). The eagle unlocked with "Wings Over the Field".
- **Why:** Mark prey and strike (ZONE-DESCRIPTION.md; Eagle.strike in src/play/skylife.ts). Weak: the eagle shows only in the first second, at the top edge, and the strike lands off to the right; the wolf stays hidden in the grass.

## The Storm Walker crosses the Table

[![The Storm Walker crosses the Table](the-storm-walker.jpg)](the-storm-walker.mp4)

Video: [the-storm-walker.mp4](the-storm-walker.mp4), 9 s, landscape 874x402, 858 KB.

- **What:** The Storm Walker striding across Tengri's Table, rain hanging off him and lightning running through, the herd scattering below, the rider watching from the saddle.
- **Where:** Tengri's Table, at the main quest "Tengri's Table". Staged: the walker spawned.
- **Why:** A giant walks inside some storms (ZONE-DESCRIPTION.md; the giant brain in src/game/ai/bosses.ts).

## Riding through a storm

[![Riding through a storm](riding-into-the-storm.jpg)](riding-into-the-storm.mp4)

Video: [riding-into-the-storm.mp4](riding-into-the-storm.mp4), 8 s, landscape 874x402, 1980 KB.

- **What:** A gallop into a storm on the valley floor: dark sky, rain slanting across the river and into Wolf Meadows; a stroke hits the rider in the first second (the red flash and the 23).
- **Where:** The valley floor (-20, 40), a storm cell forced ahead.
- **Why:** Storms with rain and lightning, dangerous to a rider in the open (Weather in src/play/skylife.ts).

## Race: the Valley Sprint

[![Race: the Valley Sprint](valley-sprint.jpg)](valley-sprint.mp4)

Video: [valley-sprint.mp4](valley-sprint.mp4), 9 s, landscape 874x402, 1963 KB.

- **What:** The start of the Valley Sprint: the countdown ends, the rider and rivals break, the first gate rings ahead on the course.
- **Where:** The Valley Sprint, from its post at (-9, 62).
- **Why:** Horse racing, a required feature (ZONE-DESCRIPTION.md; the race in src/play/riding.ts).

## Kokpar

[![Kokpar](kokpar.jpg)](kokpar.mp4)

Video: [kokpar.mp4](kokpar.mp4), 9 s, landscape 874x402, 2757 KB.

- **What:** A kokpar match from the saddle: the score and clock at the top, riders converging on the goat across the field.
- **Where:** Kokpar Field (-74, 108).
- **Why:** The steppe game of the goat (KokparMatch in src/play/riding.ts). Weak: the script only gallops straight, so the rider leaves the field and the match ends ("The ride is over").

## Breaking the stallion

[![Breaking the stallion](breaking-the-stallion.jpg)](breaking-the-stallion.mp4)

Video: [breaking-the-stallion.mp4](breaking-the-stallion.mp4), 8 s, landscape 874x402, 2297 KB.

- **What:** On the wild stallion bareback in the herd, the LEAN bar up; he throws the rider inside the first second, the herd runs on and the "Thrown: Get up" banner tells him to come at the stallion again.
- **Where:** The Running Ground, the main quest "A Horse Is the Wind".
- **Why:** Break a wild stallion; he will throw you, get up (ZONE-DESCRIPTION.md; mq_horse in src/game/data/quests-main.ts; Taming in src/play/riding.ts). Weak: the script leans the wrong way, so the ride lasts under a second.

## Whistle and he comes

[![Whistle and he comes](whistle.jpg)](whistle.mp4)

Video: [whistle.mp4](whistle.mp4), 7 s, landscape 874x402, 695 KB.

- **What:** The rider whistles; Aqboz lifts his head and canters in across the meadow to stand beside him.
- **Where:** The valley floor north of the camp (-10, 40).
- **Why:** Whistle and he comes (ZONE-DESCRIPTION.md; src/play/game.ts).

## The stones wake at dusk

[![The stones wake at dusk](stones-wake-at-dusk.jpg)](stones-wake-at-dusk.mp4)

Video: [stones-wake-at-dusk.mp4](stones-wake-at-dusk.mp4), 8 s, landscape 874x402, 913 KB.

- **What:** Axe against stone at dusk: Balbal Warriors closing, the Bronze Aybalta chipping them, then Mound-Breaker.
- **Where:** The Field of Kings (124, 48) at 19:36.
- **Why:** At dusk the stone warriors wake (ZONE-DESCRIPTION.md); axes break stone (sk_cleave in src/game/data/skills.ts).

## The Host rides at night

[![The Host rides at night](ghost-riders.jpg)](ghost-riders.mp4)

Video: [ghost-riders.mp4](ghost-riders.mp4), 8 s, landscape 874x402, 450 KB.

- **What:** Pale riders of the Host charging the rider on the dark ridge, their lance lanes glowing on the grass, sabre swings from the saddle.
- **Where:** Ridge of Riders (-152, -66), at night.
- **Why:** At night ghost riders ride the ridges (ZONE-DESCRIPTION.md; src/game/ai/riders.ts).

## Wights in the Hall of the Forty

[![Wights in the Hall of the Forty](barrow-wights.jpg)](barrow-wights.mp4)

Video: [barrow-wights.mp4](barrow-wights.mp4), 8 s, landscape 874x402, 941 KB.

- **What:** Torchlit stone and red columns: wights closing, an archer's shot, the rider cutting and dodging.
- **Where:** Hall of the Forty, in the barrow.
- **Why:** The mini dungeon under the mounds (src/play/dungeon-plan.ts; wights in src/game/data/spawns.ts).

## A day over the camp

[![A day over the camp](a-day-over-the-camp.jpg)](a-day-over-the-camp.mp4)

Video: [a-day-over-the-camp.mp4](a-day-over-the-camp.mp4), 10 s, landscape 874x402, 710 KB.

- **What:** A whole day over Aq Bulaq in ten seconds, 04:30 round to 04:30: night, dawn, day, dusk, the lamps and fire, night again.
- **Where:** A lens at (-6, +16, 150) over the camp. The hour is wound on by script.
- **Why:** The day turns in four phases, each with its own light (Sky in src/world/sky.ts).
