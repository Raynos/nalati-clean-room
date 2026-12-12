# Nalati V2: feel

Every tuned number, with its unit, its measured value, the script that
measures it, and whether a phone figure is proxy or device (V2-BUILD
section 6). A tuned value carries a replay before and after.

## V1's feel numbers (order 0.8)

Untouched V1 (the control, `.control/dist`, built from `v1-control`,
REV c24e8d3), measured by `pnpm feel` (`node tools/feel/feel.mjs`),
which runs every figure three times, each run in a fresh browser on a
fresh save, and prints each figure's runs and spread. Measured
2026-12-12. Every figure's three runs agreed exactly: spread 0.00%
against the allowed 5%. The run's last line: `feel: PASS 65 figures,
3 runs agree within one part in twenty` (about 4 minutes a run). All
figures are proxy: desktop Chromium in the phone view, not a device.

How the machine works (`tools/feel/lib.mjs`, `tools/feel/page.js`):

- V1 is served by `vite preview` on a free port above 26184, opened
  in an agent-browser session `nalati-bot-<pid>-<run>` at 402 by 874
  under the media kit's `?media` mode: fresh save, seeded
  `Math.random`, fixed 60 Hz clock. Nothing is added to the control;
  the page side is put in after boot and reaches the game only
  through `window.__game`.
- The horse is unlocked through the game's own `logic.debugStep()`
  and named on its own panel. He is the horse as first given: speed
  multiplier 1, wind 106 (the plain saddle), rider level 3.
- Weather held clear, enemies cleared, the hour 10.5. The rider is
  mounted (the media adapter's `ride`) and standing before each
  measure, wind full.
- Straight figures are ridden on a lane 120 m due east from (100, 0)
  on the valley floor (1.1 m of height over its length). Turning
  circles are ridden on a disc 30 m round (185, -180) on the Sky
  Meadow (0.3 m of height). Both were found by a search of the whole
  zone; the machine checks both are open (no water, no solid within
  1.6 m) before it rides, and fails if the horse leaves them or is
  checked by anything.
- Input comes from outside: the stick through V1's `input.script`
  (the bot's way), and real key events over the DevTools protocol.

**V1 has no gait selector.** The stick's tilt sets a target speed:
tilt times the canter, 8.6 m/s, or with sprint held and the tilt
past 0.6, times the gallop, 14.8 m/s (`player.ts` moveMounted). A
phone stick pushed to the rim presses sprint (`input.ts`). So each
gait is asked by the tilt that gives its speed: walk 0.221, trot
0.512, canter 1, gallop 1 with sprint. A keyboard has only two:
W is a canter, W with Shift a gallop.

### Speed and stride

Script: `node tools/feel/feel.mjs gaits` (page.js `gaitMeasure`). On
the lane, the gait held until the speed stops changing for 30 frames,
then 2 s of ground made and leg cycles turned. V1 animates a stride:
the leg phase advances by speed over a stride length per gait
(`HORSE.stride` in `quadruped.ts`). The stride here is ground made
per leg cycle, as the animation turns it; the leg cycle is cycles a
second.

| Gait   | Speed (m/s) | Stride (m) | Leg cycle (Hz) | Spread |
|--------|-------------|------------|----------------|--------|
| Walk   | 1.900       | 1.700      | 1.118          | 0.00%  |
| Trot   | 4.399       | 2.599      | 1.692          | 0.00%  |
| Canter | 8.599       | 3.500      | 2.457          | 0.00%  |
| Gallop | 14.799      | 5.400      | 2.741          | 0.00%  |

Speeds are ground made on the lane; the game's own figure is 1.9,
4.4, 8.6 and 14.8 exactly, and the lane's slight rise takes the
third decimal.

### Turning circle

Script: `node tools/feel/feel.mjs turn` (page.js `turnMeasure`). On
the disc, the stick held square to the side at the gait's tilt, the
camera held behind the horse so it is a full rein. Once speed and
turn rate stop changing, one whole turn is sampled every frame and a
circle fitted (rms off the circle under 0.3 mm). The figure is the
circle's diameter.

| Gait   | Circle (m) | Turn rate (deg/s) | One turn (s) | Spread |
|--------|------------|-------------------|--------------|--------|
| Walk   | 1.38       | 157.5             | 2.30         | 0.00%  |
| Trot   | 3.64       | 138.7             | 2.60         | 0.00%  |
| Canter | 9.21       | 107.0             | 3.37         | 0.00%  |
| Gallop | 28.19      | 60.2              | 6.00         | 0.00%  |

### Stopping distance

Script: `node tools/feel/feel.mjs stop` (page.js `stopMeasure`). On
the lane at the gait's steady speed, the stick let go; ground and
time until the speed is 0 (he then makes no more ground).

| From   | Distance (m) | Time (s) | Spread |
|--------|--------------|----------|--------|
| Walk   | 0.17         | 0.20     | 0.00%  |
| Trot   | 0.98         | 0.47     | 0.00%  |
| Canter | 3.82         | 0.92     | 0.00%  |
| Gallop | 11.41        | 1.57     | 0.00%  |

### Time to a gallop

Script: `node tools/feel/feel.mjs gallop` (page.js `gallopMeasure`).
Standing on the lane, the clock held, then W and Shift pressed by
real key events on one frame; time from the input until the speed
first reaches each gait's.

| Speed reached     | Time (s) | Ground (m) | Spread |
|-------------------|----------|------------|--------|
| Walk, 1.9 m/s     | 0.317    | 0.34       | 0.00%  |
| Trot, 4.4 m/s     | 0.733    | 1.70       | 0.00%  |
| Canter, 8.6 m/s   | 1.567    | 7.21       | 0.00%  |
| Gallop, 14.8 m/s  | 3.183    | 26.51      | 0.00%  |

### The camera

Script: `node tools/feel/feel.mjs camera` (page.js `cameraMeasure`).
On the lane at the gait's steady speed with the camera left to
itself (no look input), the mean over 1 s. Distance is camera to the
horse's ground point; the boom is the rig's own distance from its
pivot 2.25 m above it, 7.81 m on the phone and 6.40 m on the desktop
at every gait. The phone is 402 by 874, the desktop 1440 by 900.

| Gait     | Phone (m) | Phone FOV | Desk (m) | Desk FOV | Spread |
|----------|-----------|-----------|----------|----------|--------|
| Standing | 8.82      | 66.0      | 7.26     | 50.0     | 0.00%  |
| Walk     | 8.86      | 66.0      | 7.29     | 50.0     | 0.00%  |
| Trot     | 8.87      | 66.0      | 7.29     | 50.0     | 0.00%  |
| Canter   | 8.87      | 69.2      | 7.30     | 53.2     | 0.00%  |
| Gallop   | 8.88      | 77.0      | 7.31     | 61.0     | 0.00%  |

FOV is vertical, in degrees. The camera does not pull back with
speed; only the FOV widens, from 6 m/s (between trot and canter) up.

### Input to first motion

Script: `node tools/feel/feel.mjs latency` (page.js
`latencyMeasure`). Standing on the lane, the clock held, the input
given (a real W key event, or the stick through `input.script`),
then the clock let go.

| Input | To first motion (ms) | Frames | Spread |
|-------|----------------------|--------|--------|
| W key | 16.7                 | 1      | 0.00%  |
| Stick | 16.7                 | 1      | 0.00%  |

On the first frame after the input the horse has speed, makes
ground, turns his legs and the camera moves. This is game time on the
fixed 60 Hz clock: the frame that reads the input moves him. The
browser's and display's own latency come on top and are not measured
here.

## Machines

Not yet measured.

## A5's places (order 1.2, on the control)

`node tools/gate/stuck-scan.mjs --control` on `.control/src` (tag
v1-control), graphics tier high, printed: "1 traps (foot 0, mounted 1)
in 1 places over 56618 foot and 55747 mounted cells (1 more leave only
by jumping); self-test passed; 33s". Its list is
`tools/gate/out/stuck-scan-control.json`. The branch at 1e376a5 gives
the same list.

The rule: from rest on a spot of the 2 m grid, none of eight ways,
walking or riding, then jumping, gains 2 m in 4 s. The ground is
every cell safe-ground's `openAt` calls open (mounted, the horse's
capsule fits too) that a flood from the poi `start` reaches.

| Place       | Mode    | Near                 | What happens                |
|-------------|---------|----------------------|-----------------------------|
| (-48, -202) | mounted | spruces, 0.58 m from | The horse's 0.62 m capsule  |
| y 16.8      |         | one trunk's edge     | starts 4 cm into a trunk,   |
|             |         |                      | three spruces on a slope;   |
|             |         |                      | no way moves him. On foot   |
|             |         |                      | the spot is free; 0.3 m off |
|             |         |                      | it the horse is free.       |
| (-228, -158)| foot    | spruce               | Leaves only by jumping.     |

What the plan left to be confirmed:

- Fence rails: no trap. Rails refuse steps (8657 foot and 4135
  mounted cells have a step refused), but every cell beside them has
  a way out. A rail snags; it does not trap.
- The mounted capsule: one trap, above. The horse only comes to rest
  inside a trunk where something puts him there: the horse's free
  walk (`Steed.roam`) passes through solids, and threading a stand
  leaves trunks out for 1.5 s. From rest beside trees, he cannot
  build the pace to thread out: he stalls at 1.18 m/s, under the
  2 cm a frame `wedgeT` counts, so the thread never starts.
- The cart's one box and the balbals with no collider: no trap
  beside either.
- Not scanned: the barrow below the mounds (its own floor and mask),
  and anything that moves (people, herds, enemies).

## V1's horse on the motion board (order 1.6)

Untouched V1 (the control, REV c24e8d3), measured by
`node tools/motion/motion.mjs` on 2026-12-12. Its last line:
`motion: done, 4 gaits in docs/look/motion/v1-horse`. The board, its
strips and every contact are in `docs/look/motion/v1-horse/`
(README.md, motion.json). Two runs from the same start gave the same
figures to the hundredth of a centimetre. All figures are proxy:
desktop Chromium, not a device.

How the machine works (`tools/motion/`, `tools/turntable/stage.js`,
`tools/turntable/bodies/v1-horse.js`):

- The horse is the rider's steed, tacked, with no rider, walked by
  script inside the game's own frame (his `roam` replaced on that
  one object), so gait, stride phase and pose are the game's
  `Steed.update`, as when ridden. Each gait at V1's own speed (1.9,
  4.4, 8.6, 14.8 m/s), held 2 s, then 10 strides on the feel lane
  (120 m due east from (100, 0)), from stride phase 0.
- V1 has no bones: one vertex shader moves the herd. Each hoof's
  sole (the lowest vertex of its hoof, from the mesh's own geometry)
  is moved by that shader's arithmetic, written out again, with the
  inputs the GPU gets that frame read off the scene. The strips draw
  a dot where this puts each sole; the dots sit on the hooves.
- The contact rule (`tools/motion/slide.ts`): a sole within 3 cm of
  the ground under it, moving over the ground slower than 0.8 of the
  body's speed (or 0.25 m/s), for 3 frames or more. A contact's
  slide is the farthest the sole gets over the ground from where it
  landed (7.1's "within 2 cm of where it landed").
- "Stance" measures the same over the windows in which V1's shader
  itself holds the foot down, and gives how high the sole rose off
  the ground inside them.
- Self-test first, on the same scene: the horse standing, every foot
  planted, moved 6 cm on purpose over 0.5 s. It measured 6.01 cm on
  each foot (pass is 5 to 7). The maths alone has the same test:
  `node tests/motion-slide.test.ts`, a foot slid 6 cm in every
  contact measures 6.00 cm.

Slide in cm, over 10 strides; n is the contacts found.

| Gait   | Rule n | Rule max | Rule mean | Stance max | Stance mean | Up   |
|--------|--------|----------|-----------|------------|-------------|------|
| Walk   | 37     | 52.7     | 46.2      | 50.5       | 47.7        | 5.3  |
| Trot   | 38     | 42.4     | 39.2      | 53.0       | 49.8        | 10.6 |
| Canter | 38     | 39.3     | 32.4      | 58.8       | 45.0        | 14.3 |
| Gallop | 39     | 21.5     | 12.4      | 36.6       | 26.5        | 27.7 |

"Up": the highest a sole stood off the ground inside V1's own stance,
cm. Per foot, by the rule, max / mean, cm:

| Gait   | LF          | RF          | LH          | RH          |
|--------|-------------|-------------|-------------|-------------|
| Walk   | 52.6 / 51.1 | 52.7 / 51.2 | 42.6 / 41.2 | 42.5 / 41.9 |
| Trot   | 39.7 / 36.9 | 39.7 / 36.9 | 42.4 / 41.3 | 42.4 / 41.6 |
| Canter | 35.5 / 32.1 | 38.9 / 37.0 | 24.1 / 22.4 | 39.3 / 38.9 |
| Gallop | 21.5 / 20.9 | 17.7 / 17.1 | 3.4 / 2.3   | 11.9 / 10.0 |

What it says:

- Every planted hoof of V1's horse skates forward: over V1's own
  stance, 45 to 50 cm on the mean at walk, trot and canter and 26 cm
  at the gallop, 59 cm at most; V2's bar (7.1) is 2 cm. The cause is in the
  shader: in its stance a leg swings back about the hip by a fixed
  angle (0.26 rad at the walk to 0.62 at the gallop), which sweeps
  the hoof back about half as far as the body goes forward in the
  same time. At the walk: the body goes 1.05 m in a stance, the hoof
  is swept back 0.55 m, so it skates 0.50 m; measured 0.48 on the
  mean and 0.50 at most.
- From the trot up the foot also leaves the ground inside its own
  stance: the swing about the hip lifts the hoof at both ends of the
  arc, and the body's bounce lifts all four. At the gallop the sole
  rises 28 cm off the ground while V1 calls it down. The rule then
  sees only the middle of each stance, so its slide is smaller than
  the stance's (12 against 26 cm mean at the gallop): the rule's
  figure there is the slide while the hoof is truly on the ground.
- At canter and gallop a frame is 14 and 25 cm of ground, so a slide
  hangs on which moments the 60 Hz frames catch: started from other
  stride phases, the gallop's stance max read 36.6 to 44.0 cm. The
  board starts every measure from stride phase 0 so runs agree.
- At rest the sole's lowest vertex sits 3.2 cm under the ground
  (the hoof's mesh, `quadruped.ts`, rests below y 0).

## Noticing on the River Road (order 1.5, control)

Untouched V1 (the control), measured by
`node tools/notice/notice.mjs tools/replay/rides/river-road.json --control`
on 2026-12-12. Its last line: `notice: river-road on the control,
mounted, 35 s: 9 noticed in 5 moments (6 view, 3 creature), mean gap
7 s, longest gap 11.42 s (23.6 s and the end)`. The timeline is
`tools/notice/timelines/river-road-control.json`.

The ride: `tools/replay/rides/river-road.json`, recorded on the
control from device input (W held, four thumb drags on the right of
the screen) at the phone view. Mounted: its setup runs the game's own
`debugStep` to the end of `mq_horse`, then puts the rider up at the
south gate (0, 244) facing north. A canter up the road, over the
bridge and past the camp, stopping at (-1.7, 6.6) beside the
Crossroads Cairn; never more than 4.5 m off the road's centreline.
Two playbacks agree to 0.005 m.

| Figure              | River Road, control                 |
|---------------------|-------------------------------------|
| Ride                | 35 s, mounted, 244 m of road        |
| Noticed             | 9 (6 views, 3 creatures, no finds,  |
|                     | no calls) in 5 moments              |
| Mean gap            | 7.0 s                               |
| Longest gap         | 11.4 s (the raiders at 23.6 s to    |
|                     | the end of the ride)                |
| Gaps                | 8.8, 3.3, 2.3, 9.1, 11.4 s          |

What it saw: at the start the Ford, the bridge, the camp, the ribbon
pole and the Crossroads Cairn; Snow Lotus Valley's mouth at 8.8 s;
the camp's sheep at 12.2 s; Zhanibek at 14.5 s; two Barymta raiders
at 23.6 s. Every one is a sight or a creature: no find comes into
view on V1's River Road, and nothing calls. Most of the ride's eye
catches are the road's own landmarks, all seen in its first second.

With `--markers`, three things put in from outside through
`window.__game` (a 3 m red post at (9, 140), a sheep added to the
wildlife sim at (-20, 75), V1's cache 9 moved to (4, -6)) are each
listed: the post at 1.3 s (111 m), the sheep at 10.5 s (100 m), the
hoard at 25.0 s (59 m). Last line: `notice: PASS river-road on the
control, mounted, 35 s: 12 noticed ... test markers 3 of 3 listed`.
The gate's `notice` check runs the same on the build (13 s).

The rule (`tools/notice/page.js`): every 5 frames each thing on the
game's own lists is tested at its foot, each member of a group up to
16. It is in view when one member's middle is inside 95% of the frame
and in front of the lens, within its kind's range, at least 4 CSS px
tall, not under 1.5 m in tall grass (7.6), and two of three rays from
the lens (to foot, middle, top) miss terrain, buildings, rocks and
trunks. In view for half a second is noticed, logged at the run's
first check, once a ride. Calls are world sounds within hearing (a
howl 250 m, a bleat 60 m, thunder 1000 m), once a kind in 20 s, and
a happening starting. Notices within 2 s of a moment's first are one
moment; gaps run from the start to the first moment (a moment in the
first 2 s is the start), between moments, and to the end; the mean is
the ride's length over the gaps.

| Kind              | Range | Height | From                       |
|-------------------|-------|--------|----------------------------|
| hoard             | 60 m  | 1.0 m  | director.pickups (cache)   |
| ribbon            | 40 m  | 0.8 m  | director.pickups           |
| petroglyph        | 50 m  | 1.0 m  | director.pickups           |
| lamb              | 40 m  | 0.7 m  | director.pickups           |
| feather, lotus    | 25 m  | 0.4 m  | director.pickups           |
| vista             | 220 m | 4 m    | director.interactables     |
| sight             | 250 m | 4 m    | POIs: landmark, arena, den,|
|                   |       |        | barrow, r 20 m or less;    |
|                   |       |        | the camp                   |
| person            | 80 m  | 1.75 m | people.list                |
| enemy band        | 100 m | 1.4 m  | combat.enc.actors by group |
| sheep, deer, ibex | 100 to| 1.0 to | wildlife.groups            |
|                   | 120 m | 1.4 m  |                            |
| marmots           | 40 m  | 0.4 m  | wildlife.groups            |
| the wild herd     | 300 m | 1.6 m  | riding.herd                |
| birds aloft       | 60 m  | 1.0 m  | birds (flying, landing)    |
| herons            | 120 m | 1.0 m  | herons                     |

Read with care: the portrait view's lens is narrow (some 33 to 40 degrees
across), so a thing 16 degrees off the line of travel is off screen;
V1's cache 4 at (30, 232), 32 m from the start, is never seen. Tree
crowns are not solid (only trunks are), so a thing behind a crown
counts as seen.
