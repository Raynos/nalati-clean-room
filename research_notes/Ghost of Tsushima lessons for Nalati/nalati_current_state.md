# Nalati today, system by system, against the Ghost of Tsushima yardstick

Sources are local files, cited as path:line (repo root
`nalati-clean-room`). The yardstick is section 1 of
`research_notes/Building a top tier MMO zone/rendering_environment.md`.
"Estimate" marks numbers I derived rather than read.

## Grass

### Takeaway
Grass is stateless and built in the vertex shader. There are three camera-following rings of instanced tiles. Blades are 1 to 3 triangle strips, curved by t², 62% turned to face the camera, and lit with the terrain normal. Wind is one gust texture. Four "pushers" press the grass flat. Flower heads are mixed into the same tiles. The grass receives shadows but never casts them.

### Cited Findings
- Rings: tile 8 m / 105 blades per m² / 2 segments / half-width 0.0125 m / fade-out 13 to 22 m. Tile 20 m / 17 per m² / 1 segment / 0.034 m / 10 to 20 m in, 42 to 58 m out. Tile R/3 / 2.4 per m² / 1 segment / 0.12 m / 38 to 58 m in, 0.72R to R out — src/world/grass.ts:308-312
- Each ring is a 7 x 7 tile grid (span 3), culled by distance and frustum on the CPU each frame — src/world/grass.ts:315-370
- Vertices per blade = segs x 2 + 1 (5 near, 3 mid/far); triangles = 2 x segs - 1 (3 or 1) — src/world/grass.ts:221-222
- Tier multipliers and ranges: low 0.45 / 90 m, medium 0.7 / 120 m, high 1 / 150 m, ultra 1.4 / 190 m — src/core/engine.ts:30-33
- A touch device gets high if its long side x DPR is at least 2500 px, else medium; low is only by choice — src/core/engine.ts:56-59

Blades per tile (my arithmetic from the lines above):

| Tier   | Near (8 m) | Mid (20 m) | Far tile | Far blades |
|--------|-----------:|-----------:|---------:|-----------:|
| low    | 3,024      | 3,060      | 30 m     | 972        |
| medium | 4,704      | 4,760      | 40 m     | 2,688      |
| high   | 6,720      | 6,800      | 50 m     | 6,000      |
| ultra  | 9,408      | 9,520      | 63 m     | 13,477     |

- Flowers: 2.6 per m² near (166 per high tile) and 1.1 per m² mid (440); none far. Each is one 2-triangle quad — src/world/grass.ts:309-310, 266-279
- High-tier triangles per tile: near 20,492, mid 7,680, far 6,000. At most 49 tiles per ring, so a ceiling of about 1.0M + 376k + 294k (estimate). After culling, about 15 to 17 tiles per ring are visible, so roughly 300k blades and 0.5M triangles (estimate). Hidden blades collapse to zero height but are still drawn — src/world/grass.ts:92
- Shape: height = mix(0.42, 1.2, tall mask) x biome factors x (0.62 to 1.38). Short grass is about 0.26 to 0.58 m and tall grass about 0.74 to 1.66 m (estimate). Taper is 1 - 0.85t², bend scales with t², and blades lay back along the slope by 0.35 — src/world/grass.ts:88-90, 137-142
- Width grows with distance (x(1 + dist x 0.012)), which crudely stands in for view-space thickening — src/world/grass.ts:95
- Clumps: tufts of 1 to 3 blades within about ±0.08 m (near ring). Blades in a tuft share only a centre; each draws its own r1/r2 for height, lean and tint — src/world/grass.ts:230-245
- Colour: the shared `grassColor` palette (6 biome greens), mixed by world noise at 0.013 and 0.06 per m. Each blade adds x(0.9 to 1.14) brightness. The tip is 1.22 to 1.45x brighter, and tall grass gets a seed-head cream — src/gfx/globals.ts:248-264; src/world/grass.ts:146-151
- Lighting: N = terrain normal + bend x 0.35, evaluated at the root, so one value covers the whole blade. Diffuse is smoothstep(0.2, 0.9, half-Lambert). Albedo grades 0.74x at the root up to the tip colour, and ambient grades 0.78 to 1.0 along t. Back-light is pow(., 3) x t x 0.55. Gust sheen is gust x t² x 0.42. There is no specular — src/world/grass.ts:165-213
- Where grass meets terrain: the terrain draws the same `grassColor`, x0.84 near rising to 1.0 between 0.45R and 0.95R. It adds far flower specks and a far gust sheen of x0.32 — src/world/terrain.ts:110-121
- Shadows: one hardware PCF tap, taken at the root plus half the height, bias 0.0035, faded at 0.82 to 0.98 of shadowRange (38/46/56/80 m by tier). Cloud shadow is per vertex — src/world/grass.ts:169, 196-202; src/core/engine.ts:306. Grass is never registered with `castShadow` (grep: no grass call) — src/core/engine.ts:363
- Bending: there are four pusher slots. Only the player (1.5 m mounted, 0.75 m on foot) and the riderless horse (1.4 m) fill them. The push is instant: grass bends away by up to 0.9 and is pressed to 55% height, with no spring-back — src/play/game.ts:1365-1366; src/world/grass.ts:110-119; src/world/world.ts:80-93. Blades within about 0.45 to 1.5 m of the lens lie down — src/world/grass.ts:94
- Flowers: a cross-camera quad with a 5-petal discard shape. Five species are picked by a noise hash (buttercup, cranesbill, edelweiss, poppy, forget-me-not) and placed by the m2.g flower mask — src/world/grass.ts:125-134, 152-160, 188-195
- No other plants: there is no pampas, tuft mesh or bush in the grass system (reeds are a separate flora scatter only in Heron Marsh) — src/world/flora.ts:719-737

### Inferences
- Phones on high get the full desktop grass; low exists but is never picked automatically.

### Gaps
- Draw-time cost was not measured, by instruction.
- Gap vs reference: 5/3-vertex straight-ish strips against 15/7-vertex Bezier blades. Tufts of 1 to 3 against Voronoi clumps sharing height, lean and colour. One normal per blade and no rounded normals. No spring-back trample, no casting, no pampas. One line: rebuild the blade as a Bezier strip with Voronoi clump attributes and a damped trample.

## Wind

### Takeaway
There are two wind definitions that never talk to each other. The GPU uniform `uWind` is a constant that nothing writes. The weather system's `Weather.wind` changes over time, but it reaches only the rain and the wind sound.

### Cited Findings
- `G.uWind` = (0.8, 0.6, 0.5, 1): direction xy, strength 0.5, gust speed 1. A repo grep finds only reads, no writer — src/gfx/globals.ts:37
- Shared gust field: `windGust` scrolls two channels of the 256² cloud texture downwind at 0.0052 per m and 0.04 per s — src/gfx/globals.ts:113-119
- `Weather.wind`: prevailing angle π/2 (blowing +x, east) ±0.6 rad. It retargets every 40 to 90 s, with base 1.5 to 6 m/s. Gusts come every 3 to 10 s, last 1.5 to 3 s and reach amplitude 0.3 to 1. Storms add 7 m/s, a nearby cell up to 4 — src/play/skylife.ts:976-1017
- Consumers of `uWind` + `windGust`: grass lean and sheen (src/world/grass.ts:104-107, 210); the far terrain sheen (src/world/terrain.ts:120); tree, reed, prop-cloth and wish-ribbon sway via `SWAY` (src/gfx/materials.ts:118-126; sway values in src/world/flora.ts:817-842, src/world/props.ts:227, src/play/worldviews.ts:207); humanoid cloth via `CLOTH` (src/gfx/materials.ts:128-141); cloud drift (src/world/sky.ts:266-268)
- Consumers of `Weather.wind`: the rain slant (src/play/skyviews.ts:345, 535) and the wind audio loop gain (src/play/game.ts:1403)
- No wind at all:
  - chimney and fire smoke drift a fixed +x 0.25 to 0.35 m/s (src/play/worldviews.ts:289, 330)
  - manes and tails move on uTime sines scaled by gait (src/actors/quadruped.ts:918-933)
  - GPU particles use only gravity and drag (src/gfx/particles.ts:52-53, 167)
  - water has no wind term (grep of src/world/water.ts)

### Inferences
- Rain slants east and changes with storms, while grass and clouds always lean north-east at the same 0.5 strength. In a storm the grass does not respond.

### Gaps
- Gap vs reference: Tsushima drives grass, trees and particles from one weather-varying wind vector plus a gust noise. Here the shader wind is frozen, and particles, smoke, manes and water ignore it. One line: write `Weather.wind` into `G.uWind` each frame and sample it everywhere.

## Particles and small motion

### Takeaway
Nothing drifts through the air at rest. Particles exist only as event bursts (hits, dust, cuttings, splashes, deaths, fire, smoke, waterfall mist) plus a rain box.

### Cited Findings
- One stateless GPU pool of 2048 particles on every shipped tier (1280 only when grassRange ≤ 60), in one draw — src/play/combat.ts:109; src/gfx/particles.ts:146-183
- Six kinds (dot, streak, shard, puff, ring, glow). Motion is a closed-form launch with gravity and drag; there is no noise or curl — src/gfx/particles.ts:9-22, 50-53
- Ambient sources: fire glow, sparks and smoke within 95 m. Smoke-hole puffs come at 2.2 per s within 150 m. Waterfall spray and mist come at 8 to 16 per s within 170 m — src/play/worldviews.ts:285-360
- Rain: 4,400 line streaks in a 26 x 18 x 26 m box that wraps around the camera, falling at 19 m/s with the weather wind slant — src/play/skyviews.ts:220-221, 325-358
- `fx.cuttings` (grass and petals) fires only on arrow hits in grass and eagle strikes — src/play/combat.ts:751; src/play/game.ts:396
- Grep finds no pollen, seeds, petals, leaves, insects, fireflies, snowfall or ambient dust.

### Gaps
- Gap vs reference: tens of thousands of wind-carried leaves, and a biome-aware emitter that follows the camera, against zero ambient drift. One line: add a camera-following, biome-switched fluff/petal emitter driven by the shared wind.

## Sky, light and colour

### Takeaway
The sky is a hand-keyed gradient dome with 12 colour keys through the day. Clouds are one 2D deck at 420 m, and cloud shadows are projected from that same deck. Fog is analytic exponential-with-height. Exposure follows a fixed per-hour curve. The tonemap is a custom hue-preserving filmic curve followed by a "gouache" grade.

### Cited Findings
- 12 keys (hours 0 to 24). Each sets sun, ambient sky and ground, fog, fogSun, zenith, horizon, cloud lit and shade, fog density (0.0011 at noon to 0.002 at dusk), stars and exposure (1.0 by day, 1.08 to 1.25 at dusk and night) — src/world/sky.ts:31-44
- A day lasts 22 real minutes, starting at 08:42 — src/world/sky.ts:151-153
- Sun colour is scaled x0.6 and x(1 - 0.72 x storm). Ambient is flat two-colour, with no SH or probes — src/world/sky.ts:247-250; src/gfx/globals.ts:203
- Clouds: a 256² procedural texture. Silhouettes are thresholded from coverage, lighting comes from a tap offset 0.045 toward the sun, and there is a silver-lining term and a cirrus layer at 2,400 m. Coverage is 0.3 to 0.97, from weather — src/world/sky.ts:107-137; src/play/game.ts:1131
- Cloud shadows: a ground point is projected along the sun ray to 420 m and sampled from the same field, strength 0.5. A storm cell adds a hard 0.78 darkening — src/gfx/globals.ts:97-110
- Haze: density x mix(0.3, 1, exp(-height x 0.012)), max opacity 0.96, tinted toward fogSun with pow(., 5) — src/gfx/globals.ts:20, 138-147
- Exposure: `fx.exposure = sky.exposure` each frame, with no scene metering — src/world/world.ts:88
- Tonemap: blends a luminance-ratio curve and a per-channel extended Reinhard (white 3.6) at 0.45. Then gamma 1/2.2, saturation 1.06, contrast 1.05, violet in the darks, cream in the lights, vignette 0.32, and paper grain — src/core/engine.ts:111-116, 226-279
- Bloom: threshold 1.55 with a soft knee; 3/4/5 half-float levels by tier; strength 0.7 / (levels x 0.5) — src/core/engine.ts:476, 494, 30-33
- `fx.tint` is documented for storm and eagle vision but no code writes it (grep) — src/core/engine.ts:123-124
- Night: the key light swaps to a moon at 0x8fb0ff x 0.42. There is a star field and a Milky Way band, a moon rim on bodies, and warm light from the 4 nearest fires. No Purkinje shift — src/world/sky.ts:32, 82-101, 239-241; src/gfx/globals.ts:121-135, 187-192
- Weather: storm dims sun, ambient and zenith, fog density rises x(1 + 2.2 x storm), clouds turn slate, rain darkens bare ground and adds gloss, and lightning flashes. A storm cell is lit with uWeather.y and uStorm — src/world/sky.ts:246-262; src/play/skyviews.ts:529-532

### Gaps
- Gap vs reference: hand-keyed gradients against a precomputed scattering LUT. A 2D deck against a paraboloid volumetric-look cloud with HG phase. Flat ambient against SH probes relit from the sky. Analytic fog against a froxel grid. Fixed exposure keys against illuminance-based exposure with local tonemap, white balance and Purkinje. One line: derive exposure and ambient from the sky model and add a Purkinje and white-balance matrix in the composite.

## Trees, rocks and terrain surface

### Takeaway
There are four procedural tree kinds plus far stand-ins, all faceted geometry with no texture cards. They are lit by one shared "paint" model with wrap and sheen. The terrain is a single 2 m-grid mesh whose layers come from baked masks and the slope. Cliffs are steep heightmap faces painted in the shader.

### Cited Findings
- Spruce: tiered skirts with notched hems (9 tiers / 7 sides; 5 / 4 at LOD). A "detail" build within 30 m (up to 18 trees) gives every point a bough. 3 variants, 8.5 to 21 m tall, on a 3.4 m grid — src/world/flora.ts:34-157, 675-695, 821-822
- Poplar: a trunk and a "dab crown" of 5-point leaf-cluster kites on lumpy ellipsoids (210 / 54 / 16 dabs per lump by detail) — src/world/flora.ts:164-239
- Also a single Wishing Elm (16 m), marsh reeds, and far spruce and poplar rings out to 760 m and then 1.4 km — src/world/flora.ts:769-834
- Rocks: displaced icosahedra in 3 variants, placed as talus under cliffs, on crags, on gravel bars and in forest — src/world/flora.ts:453, 740-765
- LOD switch distances: spruce 95 m, poplar 34 m, reeds 42 m, rocks 80 m — src/world/flora.ts:821-848
- Material: paintMaterial with wrap 0.42 to 0.7, sheen 0.3 to 0.55, brush-noise albedo and terminator, per-instance colour vary, and snow above 96 to 124 m — src/gfx/materials.ts:193-222, 200-208; src/world/flora.ts:817-819
- Terrain: three RGBA masks at 416² (dirt, gravel, rock, snow / tall, flowers, forest, wet / alpine, hue, mound, cover). Rock comes from the mask or N.y < 0.6. Cliffs get triplanar ledges and blocks, and within 70 m get beds, joints and cracks. Grit fades out at 6 to 40 m. There is a noise detail normal, plus a backdrop ring of far country — src/world/terrain.ts:8, 33-53, 139-196, 224-260

### Gaps
- Gap vs reference: no alpha leaf cards, no translucency on leaves, no Tsushima-style asperity "fuzz", and no detail maps; cliffs are heightmap-only. One line: add translucent leaf-card crowns and Patry's cheap fuzz term to foliage and felt.

## The horse and riding

### Takeaway
The horse uses simple kinematic arcade steering on a shared Rapier capsule. The gait comes from speed, and the speed from stick tilt times a top speed (canter, or gallop while sprint is held). It has stamina, a brink check, a whistle that can teleport him to 38 m behind the camera, a name, and no bond or needs. The body is animated by a GPU vertex shader on InstancedMesh.

### Cited Findings
- Gait speeds: walk 1.9, trot 4.4, canter 8.6, gallop 14.8 m/s, times the tack bonus `speedMul` — src/actors/steed.ts:9, 63-65; src/play/game.ts:619
- The gait number is a continuous blend from speed (0 to 4); there is no discrete gear choice — src/actors/quadruped.ts:347-353
- Top speed = gallop while sprint is held, else canter; wading scales it down to 0.62x by 0.9 m depth — src/actors/player.ts:715
- Acceleration falls from 6.5 to 3.2 m/s² with speed; braking is 9.5 m/s². Turn-rate cap falls from 3.0 to 1.05 rad/s at gallop. Reversing above trot checks the horse to walk first — src/actors/steed.ts:76-88
- Stamina: 100. Galloping above canter drains 7/s; it regenerates at 14/s below trot and 7/s otherwise. "Winded" at ≤1 until 30% — src/actors/player.ts:395-402
- Mounting is instant within 3.2 m (no animation). Dismounting is allowed below canter, or when thrown, onto safe ground on the near side — src/actors/player.ts:310-350, 383-389
- Whistle: next to the horse it mounts or dismounts. Otherwise he runs to you for 12 s, at gallop if more than 30 m away. If more than 90 m away he is placed 38 m behind the camera's forward. `roam` ignores colliders (it sets y from the heightmap only) — src/play/game.ts:1031-1064; src/actors/steed.ts:93-111
- Left alone he stands and grazes (head down) — src/play/game.ts:1064, 1104; src/actors/steed.ts:128
- What stops him:
  - slopes steeper than 0.95 rad, via the capsule (r 0.62, h 2.5) — src/actors/player.ts:37, 174
  - a brink probe at 2.5 / 4 / 6 m makes him rear and stop — src/actors/player.ts:39, 720-739
  - when wedged he slows, then "threads" through tree trunks for 1.5 s — src/actors/player.ts:742-771
  - a balk toast after 2.2 s of no progress — src/play/game.ts:943-950
- No road following or auto-steer exists for the player's horse (grep); race rivals use their own steering — src/play/riding.ts:215
- Jump: only at trot or faster, vy 6.4 m/s, gravity 17 — src/actors/steed.ts:113-138
- Camera: FOV +11° at full "rush", where rush ramps from 6.0 to 14.8 m/s. A radial speed blur of rush x 0.55 is applied — src/actors/player.ts:530; src/core/camera.ts:177; src/play/game.ts:1393; src/core/engine.ts:240-249
- Hooves: sound by surface (water, stone, dirt, grass; snow uses the grass sound) with a 0.035 shake on gallop beats. The player's horse emits no dust or grass particles. Herd and enemy footfalls get dust at 40% — src/play/game.ts:921-937; src/play/combat.ts:116-127
- Identity: a name is chosen at taming from 8 suggestions. There is no bond, feeding or affection (grep) — src/play/riding.ts:86, 345
- Body: one parametric mesh. A GPU vertex shader animates legs, neck, mane, tail, bounce, roll and rear from per-instance numbers; a 200-horse herd is one draw — src/actors/quadruped.ts:1-10, 890-957, 1155. The coat uses paintLight with sheen 0.32 and no fuzz — src/actors/quadruped.ts:1072-1078

### Gaps
- Gap vs reference: Tsushima's horse has explicit gait gears, auto-follow on roads, a mount animation, a whistle arrival through the world, kicked-up grass and dust, and a coat with fuzz shading. One line: add hoof dust and grass cuttings, a road-follow assist and a visible whistle approach.

## Guidance and a quiet screen

### Takeaway
Guidance is conventional and screen-bound: a quest diamond on the minimap, a tracker with a metre count, '!'/'?' marks over NPCs, light shafts over pickups, and eagle marks. Nothing in the world points the way. The full HUD stays on at rest.

### Cited Findings
- The tracked quest marker is a gold diamond pinned to the minimap edge; the tracker shows "N m", rounded to 5 — src/play/game.ts:722-743; src/ui/hud.ts:466-471, 667-677
- The minimap (62 m range on touch, 95 m on desktop) redraws every 0.05 s — src/ui/hud.ts:620-630
- Eagle-marked things show on the minimap for 20 s — src/play/skylife.ts:83; src/play/game.ts:746
- In-world cues:
  - '!' / '?' / '…' marks over people — src/ui/floaters.ts:91-97, 291-297
  - light shafts (3.4 m) over pickups — src/play/worldviews.ts:235-258
  - race-gate columns — src/play/ridingviews.ts:138
- Nothing uses wind, birds or smoke to guide (grep: no guide or waypoint mechanic)
- On screen at rest: health, stamina and horse bars, level, clock, zone name, quest tracker, minimap and touch pad. It hides only for `?nohud`, dialogue, menus, fades and death — src/play/game.ts:673; src/ui/style.ts:17
- No photo mode: "photo mode" appears only in comments — src/ui/hud.ts:57; src/play/game.ts:64
- Titles: "Discovered" / quest started / updated / complete banners, queued one at a time for 3.5 s each — src/ui/hud.ts:262-265, 592-606; src/play/game.ts:501-507

### Gaps
- Gap vs reference: no Guiding Wind, no diegetic pointer, no HUD that fades at rest, no photo mode. One line: point the shared wind at the tracked goal on a swipe, and fade the HUD out when idle.
