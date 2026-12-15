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

## A5's fix: the slide, the look ahead and the long horse (order 2.1e)

After the fix `node tools/gate/stuck-scan.mjs` printed: "0 traps
(foot 0, mounted 0) in 0 places over 56618 foot and 55747 mounted
cells (0 more leave only by jumping); self-test passed; 71s". Both
of V1's places are gone: the horse at (-48, -202) rides out, and
the spot at (-228, -158) is left by walking.

A ride at each place a swarm run was rescued (19 places; the rider
put 4, 8 and 14 m off on every open spot of 24 ways round, and the
stick held at the place for 5 to 8 s under the unstuck watch: on
foot, and mounted from rest, at a canter and at a gallop; some 4000
rides): 77 rescues on main at c1168a1, all `wedged`; 0 after.
`tests/mounted-body.test.ts` keeps a smaller ride at 17 of them.

The numbers, all in `src/actors/player.ts`:

| What                              | Value     | Name          |
|-----------------------------------|-----------|---------------|
| Ground slid on: normal y under    | 0.582     | `STEEP_Y`     |
| Slide gathers, along the slope    | 14 m/s2   | `SLIDE.gain`  |
| Slide's top speed                 | 9 m/s     | `SLIDE.top`   |
| Slide lost on footing             | 36 m/s2   | `SLIDE.lose`  |
| Held this long, it slips sideways | 0.1 s     | `SLIP.held`   |
| A slip sideways lasts             | 0.35 s    | `SLIP.slip`   |
| Shut both sides, trunks part for  | 0.6 s     | `SLIP.part`   |
| Chest and croup from his middle   | 0.8 m     | `LONG.half`   |
| Chest and croup, radius           | 0.4 m     | `LONG.r`      |
| Chest and croup above his feet    | 1.0 m     | `LONG.up`     |
| Nose ahead of the body's capsule  | 0.58 m    | `NOSE`        |
| Width swept ahead, radius         | 0.64 m    | `LOOK.r`      |
| The sweep above his feet          | 0.45 m    | `LOOK.up`     |
| Pace lost holding (the brink's)   | 14 /s     | `LOOK.check`  |
| Met squarer than this, he holds   | cos 0.94  | `LOOK.square` |
| Room to turn along what he met    | 0.6 m     | `LOOK.round`  |
| Or his width clear this far aside | 1.3 m     | `LOOK.aside`  |
| He bears off by, of his step      | 0.5       | `LOOK.bear`   |
| A rise felt for ahead of him      | 0.9 m     | `LOOK.rise`   |
| His ends pushed off a wall at     | 5 m/s     | `LOOK.push`   |
| Inside a trunk by this, they part | 0.03 m    | `IN_TRUNK`    |
| Mounted where he fits, within     | 6 m       | `rideSpot`    |

The slide's speed runs along the slope: its level part is the
ground normal's y (never under 0.25) times it, so on ground just
too steep to stand on (normal y 0.58) the top is 5.2 m/s over the
ground, and less the steeper it is.
He stops in the room he sees: the look reaches past his nose by his
pace over 14 and one frame's step, so 1.5 m at a gallop (17.3 m/s)
and 0.17 m at a walk (1.9 m/s).

Measured in the tests: two standing stones 1 m across, 8 m ahead on
a meadow. With 3 m between them he rides through at a walk, a canter
and a gallop and never holds. With 1.2 m between them he holds
before them at each pace, stopped, his body more than 0.2 m off the
stones, and does not shoulder at them. A wall met square on at a
canter is held 0.4 to 1.2 m off; met 40 degrees off its line he
turns along it. Turned on the spot 0.1 m beside a wall, his chest
and croup are never 0.25 m into it (0.46 m before `LOOK.push` was
raised from 2.5 to 5). A post 0.16 m across, dead ahead or 0.12 or
0.25 m off his line, he bears off round and passes, at a walk and at
a gallop. Without `LOOK.aside` he stood before it for good: one of
four of the gate's first-load rides (W held from the opening's
saddle) stopped 23 m on, where a bridge's end post stands at
(0, 202), and failed `first-load-return` ("W held 2 s moved 0 m").

`pnpm swarm quick` on the branch at 0bf0ade (swarm
`quick-0bf0ade-20261213-020534`) printed "swarm: 5/5 passed in
24:19". No run was rescued (`rescues: []` in all five summaries):

| Run       | Seed | Hour | Side | Result | Game s | Wall  | Deaths |
|-----------|------|------|------|--------|--------|-------|--------|
| r001-s1   |    1 |   11 | no   | pass   |   1595 |  5:12 |      3 |
| r002-s2   |    2 |   16 | yes  | pass   |   4442 | 12:50 |      0 |
| r003-s3   |    3 |   21 | no   | pass   |   1655 |  5:06 |      2 |
| r004-s4   |    4 |    2 | yes  | pass   |   4796 | 14:01 |      0 |
| r005-s5   |    5 |    7 | no   | pass   |   1502 |  4:39 |      1 |

These are the first clean side runs: no side run on V1 ever ended
without a rescue. The fix draws no random numbers, but it changes
where the rider goes, so each seed's run is a new one and is judged
by "no rescue anywhere", not against its old line. The bot still
notes "horse wedged near ...: going on foot" where the horse will not
go (four times each in seeds 2 and 4, once in seed 3; four or five
in each side run on main before): its own patience, not the watch's
rescue.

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

## The horse on the motion board after the gait model (order 2.4)

Our build at REV ada6313: V1's body, striding by the gait model
(`src/actors/gait.ts`). Measured by `node tools/motion/motion.mjs
--build head --out docs/look/motion/v1-horse-2.4` on 2026-12-12. Its
last line: `motion: done, 4 gaits in docs/look/motion/v1-horse-2.4`.
The board, its strips and every contact are in that folder. Two runs
gave the same figures. The self-test read 6.00 cm on each foot. All
figures are proxy: desktop Chromium, not a device. The machine is
the one above; "stance" is now the model's own word on when a foot
is down.

Slide in cm, over 10 strides, beside V1's from the section above:

| Gait   | Rule max V1 | Now  | Rule mean V1 | Now  | Stance max V1 | Now  |
|--------|-------------|------|--------------|------|---------------|------|
| Walk   | 52.7        | 0.37 | 46.2         | 0.12 | 50.5          | 0.00 |
| Trot   | 42.4        | 0.58 | 39.2         | 0.21 | 53.0          | 0.00 |
| Canter | 39.3        | 1.39 | 32.4         | 0.32 | 58.8          | 0.00 |
| Gallop | 21.5        | 3.56 | 12.4         | 0.89 | 36.6          | 0.00 |

Contacts by the rule: 38, 38, 38 and 39. Per foot, by the rule,
max / mean, cm:

| Gait   | LF          | RF          | LH          | RH          |
|--------|-------------|-------------|-------------|-------------|
| Walk   | 0.3 / 0.2   | 0.4 / 0.2   | 0.0 / 0.0   | 0.1 / 0.0   |
| Trot   | 0.6 / 0.4   | 0.5 / 0.3   | 0.1 / 0.1   | 0.1 / 0.1   |
| Canter | 0.6 / 0.4   | 1.1 / 0.4   | 0.2 / 0.1   | 1.4 / 0.5   |
| Gallop | 0.8 / 0.6   | 0.7 / 0.4   | 3.6 / 1.8   | 1.7 / 0.7   |

What it says:

- A foot the model holds down does not move: 0.00 cm over every
  stance at every gait, where V1's skated 37 to 59 cm. On a 15
  degree slope the test (`node tests/gait.test.ts`) finds the worst
  planted foot 0.20 cm from where it landed; 7.1's bar is 2 cm.
- The rule's figure is the larger one because the rule also takes
  the frame in which a foot is leaving the ground. Every contact
  over 1 cm (3 at the canter, 11 at the gallop) runs one frame past
  the model's stance, with the sole risen off where it stood. The
  gallop's 3.56 cm is the left hind in that one frame, 6 cm up: it
  still counts as down because V1's hoof rests 3.2 cm under the
  ground (the last line of the section above), so the rule's 3 cm
  reaches 6 cm over a planted sole. Four of the gallop's 39 contacts
  read over 2 cm this way; none at the other gaits.
- "Up" reads -3.2 cm at every gait (V1: 5.3 to 27.7): inside its
  stance the sole stays at its resting height and does not leave
  the ground.
- The stride is the table's now, not V1's: 2.0, 3.0, 4.9 and 6.4 m
  at the four speeds (V1: 1.7, 2.6, 3.5, 5.4), so the legs turn over
  at 0.95, 1.45, 1.75 and 2.3 strides a second (V1: 1.12, 1.69,
  2.46, 2.74). The speeds are V1's.
- V1's leg is 1.03 m in front and 1.09 behind, and the table's
  stance covers 1.24 m of ground at the walk and up to 1.57 at the
  canter. To hold the foot the leg slides at its top (on the flat:
  walk 26 cm, trot 28, canter 34, gallop 33; the limit is 34) and
  lengthens (walk to 1.10 of itself, trot 1.13, canter and gallop
  1.17, the limit). These are the test's own figures. The body of
  order 2.7 is owed a shoulder and a pastern that do this by their
  own joints.

## The horse's new body on the motion board (order 2.7)

Our build at REV 7e9a68a: the body of order 2.7, built by
`tools/horse/code/build.mjs` and posed by `src/actors/horse-body.ts`,
striding by the gait model. Measured by `node tools/motion/motion.mjs
--body horse-body --build head --out docs/look/motion/horse-body` on
2026-12-13. Its last line: `motion: done, 4 gaits in
docs/look/motion/horse-body`. The board, its strips and every contact
are in that folder. Two runs gave the same figures. The self-test
read 6.00 cm on each foot. All figures are proxy: desktop Chromium,
not a device. The machine is the one above, and "stance" is the
model's own word on when a foot is down.

What is followed on this body is the toe of each hoof, a point the
body gives (`HorseBody.toe`), read off the bones as drawn that
frame. This hoof rolls, where V1's did not: reaching forward it
lands on its heel with the toe up, and late in a stance its heel
leaves the ground and it turns over its toe. The toe is the part
that stays, so a foot that slides slides there. A second run
followed the middle of each sole (`--variant sole`); its figures are
under the tables.

Slide in cm, over 10 strides, beside V1's body on the same gait
model from the section above (2.4):

| Gait   | Rule max 2.4 | Now  | Rule mean 2.4 | Now  | Stance max 2.4 | Now  |
|--------|--------------|------|---------------|------|----------------|------|
| Walk   | 0.37         | 0.03 | 0.12          | 0.02 | 0.00           | 0.03 |
| Trot   | 0.58         | 0.15 | 0.21          | 0.10 | 0.00           | 0.15 |
| Canter | 1.39         | 1.83 | 0.32          | 0.27 | 0.00           | 0.63 |
| Gallop | 3.56         | 1.70 | 0.89          | 0.30 | 0.00           | 0.26 |

Contacts by the rule: 38, 38, 38 and 39. Stance mean: 0.02, 0.09,
0.19 and 0.09 cm. Per foot, by the rule, max / mean, cm:

| Gait   | LF          | RF          | LH          | RH          |
|--------|-------------|-------------|-------------|-------------|
| Walk   | 0.03 / 0.01 | 0.03 / 0.01 | 0.03 / 0.03 | 0.03 / 0.03 |
| Trot   | 0.10 / 0.05 | 0.08 / 0.04 | 0.15 / 0.15 | 0.15 / 0.15 |
| Canter | 0.11 / 0.07 | 0.17 / 0.09 | 0.69 / 0.21 | 1.83 / 0.73 |
| Gallop | 0.22 / 0.12 | 0.15 / 0.10 | 1.70 / 0.50 | 1.14 / 0.48 |

The same with the middle of the sole followed, cm ("Up": the highest
that point stood off the ground inside the model's stance):

| Gait   | Rule max | Rule mean | Stance max | Stance mean | Up   |
|--------|----------|-----------|------------|-------------|------|
| Walk   | 0.40     | 0.29      | 0.33       | 0.26        | 2.13 |
| Trot   | 1.20     | 0.58      | 0.54       | 0.25        | 2.65 |
| Canter | 0.94     | 0.38      | 2.99       | 1.11        | 5.47 |
| Gallop | 1.21     | 0.31      | 0.54       | 0.16        | 2.42 |

What it says:

- A planted toe stays where it landed: over the model's own stance
  0.03 cm at the walk, 0.15 at the trot, 0.63 at the canter and
  0.26 at the gallop, at most; 7.1's bar is 2 cm. It is not 2.4's
  0.00, because V1's body had its sole set on the model's footfall
  and this body gets its hoof there by turning its own joints. The
  canter's 0.63 is a hind toe coming down: in 9 of the canter's 19
  hind stances the frames catch the hoof landing on its heel, the
  toe up to 3.76 cm off the ground (0.3 rad, the most the body lets
  a landing hoof tip), and the toe goes up to 0.6 cm on as it is
  laid flat.
- By the rule no contact reads over 2 cm (2.4: four at the gallop,
  to 3.56). Six read over 1 cm, three at the canter (right hind, to
  1.83) and three at the gallop (hind feet, to 1.70). Each runs one
  frame past the model's stance, with the toe risen 1.6 to 2.6 cm
  as the foot leaves: the rule's 3 cm still calls that down. This
  hoof rests on the ground (0.02 cm under it), not 3.2 cm under as
  V1's did, so the rule reaches less far over a planted sole.
- The middle of the sole moves more than the toe, and that is the
  roll, not a slide: as the heel leaves the ground the sole's middle
  lifts and goes forward about the toe. The most is the canter's
  leading fore (the right), which rolls the full 1.0 rad the body allows:
  5.47 cm up and 2.99 cm on, over 2 cm in 5 of its 10 stances. No
  other foot at any gait reads over 1.42 cm across a stance.
- The leg holds its footfall by its own joints, which 2.4 said was
  owed: the shoulder blade turns (to 0.5 rad) and glides on the ribs
  (to 12 cm), the hip bone turns (to 0.3 rad), the hoof rolls, and
  last the long bones lengthen. On the flat and on a 15 degree slope
  up and down the longest a leg is drawn is 1.00 of itself at the
  walk, 1.04 at the trot, 1.11 at the canter and 1.06 at the gallop
  (the limit is 1.17; V1's body used 1.10, 1.13, 1.17 and 1.17, and
  slid 26 to 34 cm at its top). These are the figures of
  `node tests/horse-body.test.ts`, which runs 7.1's check on this
  body at every gait, lead and slope: no leg is short of its
  footfall, planted or in its swing (0.0 mm), and the part of a
  planted hoof that is on the ground stays within 0.19 cm of where
  it was set down.
- The strips on this board are the frame's true shape. The strips
  of the two sections above were drawn with the camera's aspect at
  1 on a frame of 874 by 402, so they are stretched 2.17 times
  sideways; their slide figures are measured in the world and are
  not touched by it.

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
## The swarm (order 1.4)

`pnpm swarm quick|stage|full [--control] [--record]`
(`tools/swarm/swarm.mjs`): honest bot runs from a new save to
`game:complete`, five, forty or two hundred, on seeds 1 to N. A seed
sets the start hour (11:00, then 5 hours on a seed), side work (even
seeds), the route jitter (1 m) and the page's `Math.random`.
Measured 2026-12-12 on the control (V1 c24e8d3), an M5 Max with 18
cores shared with other lanes (load average 8 before, 25 to 72
during). Each run: headless Chromium through agent-browser, its
30 fps cap, 402 by 874 at 2x, the bot's 16 frames a frame.

### One run

Eleven control runs, two at once (seeds 10 and 11 were cut short by
a SIGTERM from outside and are not counted). Game seconds are the
bot's own clock; wall time includes the page's load.

| Kind         | Runs | Game s, fastest | Game s, slowest | Wall    |
|--------------|------|-----------------|-----------------|---------|
| Main only    | 5    | 1398            | 1730            | 5.3-6.1 |
| Main + side  | 4    | 4066            | 4867            | 13-16   |

Wall is in minutes. Clean main runs (passed): 1641, 1398, 1730 s.
No side run on V1 was clean: every one was rescued by the unstuck
watch, most in the hills near (155, 30, -80) on the hoards quest.

### Runs at once

`pnpm swarm bench --control --jobs 1,2,4,6,8 --secs 150`: one run
alone, then N together, all seed 1 at 10:00, main quest only; game
seconds each run plays per wall second over 150 s after a 20 s
warm-up. Two rounds:

| At once | Round 1 slowest | vs alone | Round 2 slowest | vs alone |
|---------|-----------------|----------|-----------------|----------|
| 1       | 5.88            | 100%     | 5.40            | 100%     |
| 2       | 5.12            | 87%      | 5.76            | 107%     |
| 3       |                 |          | 4.06            | 75%      |
| 4       | 3.25            | 55%      |                 |          |
| 6       | 2.14            | 36%      |                 |          |
| 8       | 1.64            | 28%      |                 |          |

All runs together top out near 13 game seconds a wall second, from
four at once. Three sits on the line (75% of its own round's alone,
69% of round 1's), so the swarm runs **two at once** (`JOBS`). The
lead caps the swarm at four (2026-12-12); two is under it.

A quick swarm takes about 24 minutes (two side runs set the pace); a
stage swarm about 3.5 hours; a full swarm about 17 hours.

### Time limits (frozen at order 1.12)

| Kind        | Game s | Wall min | From                              |
|-------------|--------|----------|-----------------------------------|
| Main only   | 2600   | 22       | 1.5 x 1730, the slowest clean run |
| Main + side | 7300   | 61       | 1.5 x 4867, the slowest to finish |

Game seconds are the rule; the wall limit only catches a page that
stops playing (the game limit at 2 game seconds a wall second). No
side run was clean on V1, so its limit is from the slowest side run
that reached `game:complete`. The limits were measured before runs repeated
(below); the repeatable runs since (seed 1 at 1742 s, rescued; seed 3
at 1428 s, clean) sit inside them.

### Time limits on V2 (2026-12-14)

V2's story is longer by design, so V1's limits cut its runs short. A
side run on 3ea8a13 hit the 61-minute wall at 7267 game s. The five
quick seeds were run on 9bcf0e1 with the game cap lifted
(`--game-limit 100000 --wall-limit 150`, swarm
`quick-9bcf0e1-20261214-035643`). They ran two at once, with the
machine at load 17 to 88.

| Run | Side | End      | Game s | Wall   | Game s a wall s |
|-----|------|----------|--------|--------|-----------------|
| r001| no   | complete | 5011   | 47:15  | 1.77            |
| r002| yes  | complete | 7174   | 68:13  | 1.75            |
| r003| no   | complete | 4466   | 45:55  | 1.62            |
| r004| yes  | timeout  | 20582  | 150:02 | 2.29            |
| r005| no   | complete | 4483   | 56:39  | 1.32            |

No run was clean. Each had a frame or more of a body through another
(1 to 10 frames), and the lens watch counted 3178 to 15086 frames. So
each limit is 1.5 times the slowest run to `game:complete`, as V1's
side limit was. Seed 4 is left out: from 8000 s it looped on "Arrows
at the Butts" and a wolf raid until the 150 minutes ran out.

| Kind        | Game s | Wall min | From                             |
|-------------|--------|----------|----------------------------------|
| Main only   | 7520   | 101      | 1.5 x 5011, the slowest finished |
| Main + side | 10770  | 144      | 1.5 x 7174, the slowest finished |

The wall limit is now the game limit at 1.25 game seconds a wall
second, not 2. V2 runs two at once at 1.32 to 1.77 game s a wall s,
so at 2 the wall would stop a run that is still playing before its
game limit. Game seconds stay the rule. A quick swarm now takes
about 2 to 2.5 hours on a shared machine.

### The quick swarm on the control, under these limits

`pnpm swarm quick --control` (swarm
`quick-control-20261212-213338`) printed "swarm: 3/5 passed in
23:29". Five folders, each with its own `summary.json`:

| Run       | Seed | Hour | Side | Result | Cause   | Game s | Wall  | Deaths |
|-----------|------|------|------|--------|---------|--------|-------|--------|
| r001-s1   |    1 |   11 | no   | pass   | -       |   1420 |  4:39 |      2 |
| r002-s2   |    2 |   16 | yes  | fail   | rescue  |   3781 | 12:29 |      0 |
| r003-s3   |    3 |   21 | no   | pass   | -       |   1524 |  5:26 |      2 |
| r004-s4   |    4 |    2 | yes  | fail   | rescue  |   4595 | 13:24 |      0 |
| r005-s5   |    5 |    7 | no   | pass   | -       |   1663 |  5:01 |      3 |

Both rescues are the unstuck watch's `wedged`: seed 2 at
(-125, 62, -163), seed 4 at (152, 33, -80).

A run started with `--skip` counts as failed:
`pnpm swarm quick --control --seeds 1 --skip --wall-limit 2` printed
"end r001-s1: fail (skip), 741 game s in 2:01, deaths 0; started
with --skip; over 2 wall min".

**Until the fix below, a seed did not repeat its run** (the table
above is from before it). Seed 1 took 1641 game s in the first quick
swarm and 1420 in this one; seed 5 was rescued once (wedged at
(102, 38, -99)) and passed the next time; seed 3 passed twice and
then died five times (`--record --seeds 3`, a test whose file was
deleted).

### A run repeats (the follow-up to order 1.4)

The cause, found with `--trace` (each sim frame's `Math.random`
draws, inside the frame and outside it) and
`tools/swarm/trace-diff.mjs` on two runs of seed 1 to 300 game s:

- **The start.** The first draw that differed was at sim frame 54,
  before the bot had played a frame of its own: the game ran its own
  frames, unpaused, for as long as the page took to load plus the
  swarm's 1.5 s wait, so each run handed the bot a different world.
- **The bot's budget.** Its frames per animation frame were 16, 14,
  7 or 4 (the first difference was at animation frame 7: 14 against
  16), because a frame stops after 60 ms of wall clock. The effects
  in each rendered frame draw from the same `Math.random`, so the
  draws fall in a different order.

The fix, all from outside the game (the replay's way, order 1.7):
the frame pump is held until the game and its map are ready, and the
bot is started before the first frame runs; the fixed clock runs
with `virtualNow`, its zero at 0; the bot runs `--steady`, exactly 16
sim frames an animation frame; AudioContext is hidden, so the game
builds its silent engine; and a timer the bot's frames set (the
game's fades, its toasts) fires by game time, not wall time. Neither
of the last two showed in the trace before the fix (draws outside sim
frames were the same in both runs). They were changed because both
run on the wall clock: 132 such timers fire in a run's first 700
game s.

The proof, `pnpm swarm quick --control --seeds 1,1,3,3 --trace`
(swarm `quick-control-20261212-220807`), printed "swarm: 2/4 passed
in 9:56":

| Seed | Result         | Game s, run 1 | Game s, run 2 | Sim frames      |
|------|----------------|---------------|---------------|-----------------|
| 1    | fail (rescue)  | 1742.37       | 1742.37       | 104542 both     |
| 3    | pass           | 1427.57       | 1427.57       | 85654 both      |

Seed 1's rescue is the same in both: wedged at (-101, 45, -211) at
433 s; both have 3 deaths, and seed 3's runs 2 each. The trace-diff
prints "the first 104568 sim frames draw the same" for seed 1 and
"the first 85703 sim frames draw the same" for seed 3. Game seconds
are now taken at the sim frame that sets `game:complete`, not at the
next 2.5 s poll. The pace is the same as before: 5.5 game s a wall
second, two at once.

## The first load (order 1.10a)

The machine is `tools/gate/first-load.mjs`; its four checks
(`first-load`, `-bytes`, `-memory`, `-return`) run in `pnpm gate`,
last and alone. By hand: `node tools/gate/probes/run.mjs first-load-bytes
first-load first-load-memory first-load-return --control --url <a vite
preview of .control/dist>`. Measured 2026-12-12 on the control (V1
c24e8d3) and on main's build (`dist/` at a7554ee), an M5 Max shared
with other lanes. Proxy phone: headless Chromium through
agent-browser, 402 by 874 at 2x, touch, a fresh save, the real clock
(no `?media`), served by `vite preview` as the gate serves it
(compressed, as a host would). "Slow" is 7.18's line: 10 Mbit/s down
and up, 40 ms more a request, cache and service workers bypassed;
"open" is unthrottled. Times are from navigation. The budget is
judged on the slow line; memory on the larger of the two.

| Figure                  | Budget  | Control, slow | Main, slow | Open    |
|-------------------------|---------|---------------|------------|---------|
| Title                   | 5 s     | 3.0-3.7 s     | 3.1-3.4 s  | 1.2-1.9 |
| Riding                  | 20 s    | 3.9-5.0 s     | 3.9-4.6 s  | 2.1-3.1 |
| Bytes to the saddle     | 25 MB   | 2.21 MB       | 2.21 MB    | 2.21 MB |
| Longest load stall      | 250 ms  | 0 ms          | 0 ms       | 0 ms    |
| Page memory             | 600 MB  | 965 MB        | 972-1017   | 1023-   |
|                         |         |               | MB         | 1185 MB |
| Back from a minute away | yes     | yes           | yes        | (slow)  |
| Lost context rebuilt    | yes     | yes           | yes        | (slow)  |

Open times are in seconds, control and main together. Control: one
full run and five quick ones (slow line only, no minute away); main:
one full run by hand and one in the gate. **V1 fails one of the four:
memory**, on the control and on main, so `first-load-memory` is in
`tools/gate/expected-red.json` as V1's red. The rest pass with room.

- *Riding.* V1's horse comes ten minutes into chapter one. The
  machine taps "Ride out" as soon as the title is up, moves the story
  to the horse by the game's own `debugStep`, leads him beside the
  rider and presses E: it times the load, not the play. Riding is
  0.6-0.9 s after the tap.
- *Bytes* are on the wire. Ten to thirteen requests: `game-*.js`
  1.89 MB (5.04 MB unpacked), `animator-*.js` 0.26 MB (0.94), the
  rest under 0.1 MB. Served without compression
  (`tools/media/serve.mjs`) the opening is 6.04 MB and the title
  comes at 7.1-7.7 s, over the budget: a host must compress. Nothing
  is fetched once playing but the home-screen icon.
- *Timed alone.* In a gate where the first load ran beside the stuck
  scan's workers, V1's title read 4.9 s and riding 9.3 s; so the four
  checks run after every other lane.
- *Stalls.* No frame gap over 100 ms once playing was tied to a
  fetch or decode. The longest gap of any kind was 50 ms, twice
  333-550 ms with no load near (the shared machine).
- *Memory* is what the operating system counts, because a phone kills
  a tab on its footprint, not its script heap: macOS `footprint`
  (phys_footprint, iOS's measure) of the page's renderer, 450-610
  MB, plus what the GPU process grew by over a blank page that has
  drawn one WebGL frame, 390-600 MB (the GPU process is 700-770 MB
  with the game, 270-300 MB blank). The script heap
  (`performance.memory`), 130-270 MB, leaves out textures, buffers
  and the DOM and is reported only. A blank page after the game is
  no base: the GPU process keeps 580-630 MB of what the game freed.
- *A minute away.* Told hidden from outside (visibilityState and
  visibilitychange) and its main thread stopped 60 s by the debugger
  (headless Chromium has no hidden tab, and refuses to freeze a
  visible page). V1 puts up its pause panel; a tap on "Ride on" and
  the rider is in control: W held 2 s moved him 10.9-16.7 m, no page
  error, no reload. V1's Escape does not close that panel (it closes
  and opens again), so the machine taps, as a thumb would.
- *Lost context.* `WEBGL_lose_context`: lost, restored after 1 s;
  three.js rebuilds it. 7998-8370 draws and 43-45 frames in the next
  2 s, the picture not blank (brightness spread 36-37 of 255), no
  reload, no error.

The checks fail a build that breaks the budget, shown on the control
and on main with breaks put in from outside (`FIRST_LOAD_BREAK`):

- `node tools/gate/probes/first-load-test.mjs` (control) printed
  "first-load: passes as V1 is, and fails with 30 MB more and with a
  0.5 s stall": 32.2 MB to the saddle, and a 533 ms stall as a fetch
  landed.
- The gate itself, on main's build with only the four checks and
  memory listed: `FIRST_LOAD_BREAK=bytes` printed "gate: FAIL: new
  red: first-load-bytes, first-load (against fl-red.json); 1m55s"
  (32.2 MB, and the title at 26.1 s); `FIRST_LOAD_BREAK=stall`
  printed "gate: FAIL: new red: first-load-bytes (against
  fl-red.json); 1m31s" (a load held the game 517 ms).

## The phone tier (order 2.1g)

`QUALITIES.phone` in `src/core/engine.ts`, cut from the desktop's.
Starting values, all proxy (headless Chromium at 402 by 874), none yet
on a device.

| Setting              | Phone       | V1 medium  | V1 high    |
|----------------------|-------------|------------|------------|
| Pixel ratio, at most | 1.5         | 1.6        | 2          |
| Scene MSAA           | 2           | 2          | 4          |
| Shadow map, reach    | 1024, 42 m  | 1536, 46 m | 2048, 56 m |
| Bloom levels         | 3           | 4          | 5          |
| Grass density, reach | 0.55, 100 m | 0.7, 120 m | 1, 150 m   |
| Wild horses drawn    | 120         | 150        | 150        |
| Flora LOD distances  | x0.7        | x1         | x1         |
| Effect particles     | 1280        | 2048       | 2048       |
| Tree density         | 1           | 0.85       | 1          |

Trees are solid, so the phone keeps the high level's stand: a phone
rides the valley the stuck scan checks.

*Who gets it.* `?tier=phone` asks for it (over any `?q=`), and
`?tier=desktop` for high. Otherwise `?q=`, then the Graphics setting,
then the device: a phone is a shorter side of screen or window of 500
CSS px or less with a coarse pointer (the touch flag where the query
is unknown) or a mobile user agent. A larger touch screen keeps V1's
rule (medium, or high when sharp); anything else high. The emulated
iPhone (402 by 874 at 3), the first load's proxy phone (402 by 874 at
2, touch, a desktop user agent) and a portrait or landscape phone all
get it; a 1440 by 900 desktop window does not.

*Page memory did not move.* The first-load machine on the proxy
phone, `node tools/gate/probes/run.mjs first-load-memory`: before
(V1's medium) 1007.8 MB at riding (renderer 564.5 + GPU process 443.3
over its blank); after (the phone tier) 1015.7 MB (575.8 + 439.9).
The two are inside the run-to-run spread (965-1185 MB, above). At the
title, V1's low level measured within 15 MB of medium. The tier's
knobs are not where the memory is. A memory-infra dump at the title
(medium) puts the renderer at 188 MB of array buffers (382
synthesised sound buffers, 59 MB; geometry about 37 MB; Rapier's
heap, 10 MB), 126 MB of script heap and 98 MB of malloc; and the GPU
process's growth in ANGLE's Metal heap (133 MB), IOAccelerator (84
MB), IOSurfaces (44 MB) and shared images (46 MB), against 37 MB of
geometry, 29 programs and render targets under 60 MB. So
`first-load-memory` stays red.

## The pressure field and noticing (order 2.3)

One field moves sheep and horses (`src/game/pressure.ts`, V2-BUILD
7.4); one service says who has noticed whom (`src/game/notice.ts`,
7.6). Both run under node. The tuned values, 2026-12-13:

| Value                      | Sheep   | Mare, foal | Wild horse |
|----------------------------|---------|------------|------------|
| A noticed rider moves it, m | 9      | 14         | 30         |
| Walk, m/s                  | 0.9     | 1.9        | 1.9        |
| Trot, m/s                  | 2.4     | 4.4        | 4.4        |
| Run, m/s                   | 6.0     | 8.6        | 14.8       |
| Turns at, rad/s            | 2.6     | 2.0        | 2.0        |

| The field (`FIELD`)                                  | Value   |
|------------------------------------------------------|---------|
| Reach grows per m/s the source comes on at           | 1/8     |
| A wolf's reach; the storm's (times a rider's)        | 2.5; 4  |
| Flock: no closer than; within; out of touch at, m    | 1.2; 6; 12 |
| Panic: closing faster than, m/s, inside this share   | 7; 0.5  |
| Panic lasts; settled after the pressure falls, s     | 5; 3    |
| Behind her, a source turns her not at all within, rad | 0.5    |
| She leans to the heading of a source coming on       | 0.9     |
| She leans along a way she knows, when pressed        | 0.8     |
| She goes as neighbours go above, m/s; at this share  | 0.7; 0.8 |
| A push under this moves nothing; this much is a trot | 0.05; 0.5 |
| Beside the first to break, within this of her distance, m | 0.5 |
| Her alarm is heard, m                                | 40      |

| Sign (`SIGNS`)  | Seen at, m | Tall, m | Scent, m | Noise         |
|-----------------|------------|---------|----------|---------------|
| A man on foot   | 60         | 1.7     | 25       | 4 m per m/s   |
| A rider         | 90         | 2.4     | 30       | 4 + 3.5 per m/s |
| A wolf          | 45         | 1.05    | 10       | 1.6 per m/s   |

Hidden in cover as tall as he is, a thing is seen at a tenth of its
distance. Scent is 1.6 times downwind and 0.6 upwind (the one wind).
Night sight is 0.7. A grazing animal sees half as far. Noticing
rises at 2.5 a second and falls at 0.25; once noticed, a thing is
held to 1.25 times the distance. A horse hears 1.3 times as far as
a sheep. The lent mare's nose for wolf is 2.2 times a horse's.

### The assist (herding as an arcade game), 2026-12-15

Jake played the sheep and said: "really fucking hard, it needs to
feel way easier, stickier, and arcadey". The field above is unchanged
and still under every animal; over it, the player's own rider and a
drive he brings to a gate take the assist (`ARCADE` in
`src/game/pressure.ts`; raiders, the Host and the camp's riders do
not).

| The assist (`ARCADE`)                                 | Value  |
|-------------------------------------------------------|--------|
| The player's reach (times the animal's distance)      | 1.8    |
| Inside it he is noticed at once; he never scatters    | yes    |
| She turns straight away from him, shoulder or not     | yes    |
| She leans along the way she knows (0.8 without)       | 2.6    |
| And keeps to it after his last push, s                | 5      |
| Flock: heading from within; felt and made for from, m | 9; 90  |
| She makes for the flock's middle (0.7 without)        | 1.4    |
| Past this far from it she runs back to it, m          | 14     |
| A fright lasts, s (5 without)                         | 2      |
| A gate's mouth: this far before it, m; widening per m | 18; 0.8 |

The flock's wolf with the assist (`FLOCK_ARCADE`, flock-job.ts): he
looks 4 s (1.8), lopes at 4.4 m/s (5.5) and rushes at 6.5 (9); a blow
reaches him 2.5 m past its own reach (0.6); a mounted rider moving
3 m/s or more within 5.5 m of him has ridden him off; he takes the
foal on his third go, falling back 3.5 s after each of the first two.

Judged by riders who herd badly (`tests/arcade-herding.test.ts`: one
rides at a place behind the flock at a canter he never eases, one
straight at its middle; neither knows the ford, the wolf or the
shoulder), six seeds each:

| Drive                        | Without        | With            |
|------------------------------|----------------|-----------------|
| Marat's fold                 | 0 of 12, 480 s | 12 of 12, 25-29 s |
| The road up (chapter 1)      | 0 of 12, 900 s | 12 of 12, 62-71 s |
| The flock, mare, foal, wolf  | failed (wolf)  | 12 of 12, 28-35 s |

A rider who does nothing still brings none.

#### The assist on the drives that are turned, not brought

The stolen mares (chapter 7, `MARES_TUNE` in `src/play/mares.ts`)
and the Host's herd (chapter 14, `MEADOW_TUNE` in
`src/play/meadow.ts`) are another's to drive and the player's to
turn, so the flock's half of the assist is off there. With
`ARCADE.on`:

| The turned drives                                    | Value   |
|------------------------------------------------------|---------|
| A mare or foal this near the rider is turned, m      | 8       |
| His pace is hidden from the field: never a scatter   | yes     |
| Raiders / the Host ride this far behind, m (10)      | 12.5    |
| The raiders' pace, m/s (2.6)                         | 1.9     |
| A turned mare canters home to the corral, m/s        | 6       |
| Six turned passes at once (mares; meadow at place 3) | yes     |
| At the road / the door, short: they wait while he is | 45; 60  |
| up with the drive, within m                          |         |
| Field of Kings: the riders take any number           | yes     |

The sunrise (`src/play/sunrise.ts`): once the rider has been within
24 m of the freed herd, it goes on to the ford with the riders
behind it wherever he rides.

Judged by bad riders, six seeds each (`tests/arcade-mares.test.ts`,
`arcade-meadow`, `arcade-sunrise`): a chaser at the middle at a
canter, a header 8 m ahead of it, a trotter, a leader (sunrise: in
among the herd, then on to the ford); all 0.4 s late.

| Drive        | Without                       | With               |
|--------------|-------------------------------|--------------------|
| Mares        | 13 of 18 first try, 21-170 s; | 18 of 18 first     |
|              | 2 stalled at 8 of 9 for ever  | try, 11-34 s       |
| Meadow       | 7 of 18 first try, 71-273 s;  | 18 of 18 first     |
|              | 5 stalled; trotter 2-4 tries  | try, 28-78 s       |
| Sunrise      | leader 3 of 6 across          | 12 of 12, 30-37 s  |

A rider who sits still turns none and moves none.

#### The move down (2026-12-15, finish push)

Chapter 12's move (`MOVE_ARCADE` in `src/game/move.ts`, on with
`ARCADE.on`): the player's rider takes the assist and the herd the
flock's half; over that:

| The move down                                        | Value   |
|------------------------------------------------------|---------|
| A stroke of thunder frightens for, s (5)             | 2       |
| A fright within 6 m of the brink takes her over      | no      |
| The river takes those not gathered                   | no      |
| One out of the herd's body comes on along the road   | yes     |
| Lost behind past this from every rider, m (80)       | 160     |
| Caught on a bank this long, s, she steps onto the road | 6     |

Judged by bad riders (`tests/arcade-move.test.ts`), six seeds, odd
by the bridge and even by the ford, 0.4 s late, from the high camp:
each stands at the nearest load to rope it, then on the road a
chaser rides at the herd's middle at a canter, a header 8 m ahead of
it on the road, a trotter as the chaser at a trot.

| Rider    | Without                     | With                  |
|----------|-----------------------------|-----------------------|
| Chaser   | 8 of 72 in (0-5 a run)      | 72 of 72, 513-673 s   |
| Header   | 8 of 72 in (0-5 a run)      | 72 of 72, 513-673 s   |
| Trotter  | 50 of 72 in (4-10 a run)    | 72 of 72, 515-673 s   |

The time is the string's own walk (the herd is in before it). Every
load comes. A rider who sits at the high camp still loses a load.

#### The move up (2026-12-15, finish push)

Chapter 8's last beat (`UP_ARCADE` in `src/game/move-up.ts`, on with
`ARCADE.on`). Fixed first: each sheep read her neighbour's place on
the road (`this.sheep[a.id]`, ids from 1), and the last had no way.

| The move up                                          | Value   |
|------------------------------------------------------|---------|
| The crossroads pull a sheep down another road        | no      |
| A fright within 6 m of the brink takes her over      | no      |
| He is with the flock within, m; and after, s         | 40; 10  |
| While he is: one this far from its middle, m, or this | 16; 20 |
| far behind it, m, comes on along the road by herself |         |
| While he is not, the camp's two riders sit and wait  | yes     |
| Lost behind past this from every rider, m (80)       | 160     |

Bad riders (`tests/arcade-move-up.test.ts`), six seeds, 0.4 s late:
a chaser at the flock's middle at a canter, a header 8 m ahead of it
on the road, a trotter.

| Rider    | Without                    | With                   |
|----------|----------------------------|------------------------|
| Chaser   | 0 of 84 up                 | 84 of 84, 488 s        |
| Header   | 0 of 84 up                 | 84 of 84, 488 s        |
| Trotter  | 0 of 84 up                 | 84 of 84, 488 s        |

488 s is the string's walk of 585 m. A rider who takes the point and
sits there loses all 14 (he got 12 before: the camp's riders drove
the flock without him).

Later the same day the moves were shortened: while the player is up
with the herd (`withR` 40 m; the move up also keeps it 10 s after he
leaves) the string goes at 6 m/s, `MOVE_ARCADE.pace` and
`UP_ARCADE.pace` (it walked at 1.5 and 1.2 m/s), and at a walk when
he leaves it; the move down's string trots in once the herd is in.

| Bad rider | Move down, was | Move down, now | Move up, was | Now     |
|-----------|----------------|----------------|--------------|---------|
| Chaser    | 513-673 s      | 219-235 s      | 488 s        | 153 s   |
| Header    | 513-673 s      | 211-223 s      | 488 s        | 217 s   |
| Trotter   | 513-673 s      | 218-224 s      | 488 s        | 163 s   |

The move down's 90 s of loading is in its figures. A rider who sits
still at the high camp still loses a load.

#### The valley's riding calls (2026-12-15, finish push)

`CALLS_ARCADE` in `src/play/calls.ts`, on with `ARCADE.on` (old
value in brackets):

| The calls                                            | Value    |
|------------------------------------------------------|----------|
| Stampede: stands this far short of going over, m     | 6        |
| Stampede: turned by a rider within, m (16)           | 30       |
| Stampede: at any pace over, m/s (6); from any side   | 2; yes   |
| Stampede: turns at, deg/s (40); turned after, s (3)  | 90; 1    |
| Caravan: walks at, m/s (1.6), rider within, m (30)   | 3.5; 90  |
| Caravan: raiders stop it (18 m); rob it, rider past  | no; 90   |
| Foals: turned for home within, m (10), run in at m/s | 22; 7    |
| Foals: one this near the rider comes to him, m; m/s  | 40; 4    |
| Procession: sees him only in its eyes, for, s (0)    | 2        |
| Procession: near any of it is seen (15 m)            | no       |
| Procession: followed within, m (70), for share (0.6) | 100; 0.5 |
| Procession: walks at, m/s (2.5)                      | 3.5      |

Bad riders (`tests/arcade-calls.test.ts`), six seeds each, 0.4 s
late, from 250 m off on six bearings: a chaser at the call's thing
(the front, the camels, the nearest foal then the yurt, the
procession's last rider) at a canter, a header 8 m ahead of it (the
procession: at its middle rider), a trotter.

| Call         | Without                      | With                 |
|--------------|------------------------------|----------------------|
| Stampede     | 0 of 18, over at 23 s        | 18 of 18, 33-69 s    |
| Caravan      | 18 of 18, 99-135 s           | 18 of 18, 48-68 s    |
| Storm foals  | 18 of 18, 42-88 s            | 18 of 18, 39-72 s    |
| Procession   | 0 of 18 (seen, 34-85 s)      | 18 of 18, 79 s       |

Limits: 150 s (procession 180; its walk was 111 s, is 79 s). Sitting
still loses each; riding 8 m ahead of the procession's head is seen
(41-55 s); waiting at the yurt brings only 2 or 3 foals in.

#### The joust (2026-12-15, finish push)

`JOUST` in `src/play/pass.ts`, on with `ARCADE.on`, for the player's
lance only (raiders against each other are as they were):

| The joust                                            | Value    |
|------------------------------------------------------|----------|
| Couched lance held from the press, s (0.14-0.41)     | 0-1.1    |
| Its reach past the lance's own 5 m, m                | 2.5      |
| What it meets at a gallop is thrown                  | yes      |
| A raider's lance throws a rider with a lance in hand | no       |
| at a gallop                                          |          |

The window to press, head on at a gallop against a raider's (about
25 m/s closing), was 7-15 m (0.37 s) and is now 35 m out to the
moment they meet.

Bad riders (`tests/arcade-joust.test.ts`, the real raider brain), six
seeds (his line 0-2.5 m off the raider's, the raider 50-75 m off),
each pressing 0.4 s after he sees his distance:

| Rider              | Without                   | With            |
|--------------------|---------------------------|-----------------|
| Eager (means 25 m) | 6 of 6, struck at 4.8-5 m | 6 of 6, 7.1-7.4 m |
| Steady (15 m)      | 0 of 6, thrown each time  | 6 of 6, not thrown |
| Late (10 m)        | 0 of 6, thrown each time  | 6 of 6, not thrown |

One who never presses throws no one.

#### Kokpar's balance (2026-12-15, finish push)

The arcade pass left every rider at 12-15 goals and the rivals at
none: skill no longer earned more. `RIDING.kokpar` in
`src/play/riding.ts` now:

| Kokpar                                         | Was | Now |
|------------------------------------------------|-----|-----|
| Grab reach at a gallop (over 8.6 m/s), m       | 3.5 | 2.6 |
| Grab reach with the horse checked, m           | 3.5 | 3.5 |
| Carry speed cap, m/s                           | 11  | 10  |
| A rival alongside starts a tug after, s        | 2   | 0.8 |
| The rider's pull at full hold, per s           | 1.6 | 1.0 |
| Each fresh pull (a mash) adds                  | 0.1 | 0.2 |
| A Naiman alongside shoulders after, s          | 1   | 0.6 |

Goals a match over six seeds each (sloppy: `tests/arcade-kokpar`,
0.3-0.5 s late, straight lines; competent and strong:
`tests/riding.test.ts`, the camp's team):

| Rider                   | Before                 | After                  |
|-------------------------|------------------------|------------------------|
| Sloppy, camp            | 11-15 to 0-3           | 8-12 to 1-4 (9.8)      |
| Sloppy, Naiman          | 9-16 to 0-4            | 9-13 to 1-4 (10.5)     |
| Competent (holds)       | 13-15, rivals 0 (14.0) | 13-14, rivals 0 (13.3) |
| Strong (checks, mashes) | 12-13, rivals 0 (12.8) | 13-14, rivals 0 (13.2) |

The sloppy rider still wins every match, by 2 or more, with a rank.
One who sits his horse scores nothing.

#### The snatch from the saddle (2026-12-15, finish push)

`SNATCH_ARCADE` in `src/play/riding.ts` (`canSnatch`), on with
`ARCADE.on`: a lost lamb, a ribbon, a feather or a thing for the wall
is taken up as he rides by, at any pace (it was under 12 m/s), from
3.5 m (it was 2 m), the match's grab reach.

Bad riders (`tests/arcade-snatch.test.ts`) come at it from 60 m on six
bearings, 0.4 s late, aim 0.5-3 m to one side, at one pace; taken on
the first pass:

| Rider               | Without the assist | With       |
|---------------------|--------------------|------------|
| Galloper, 14.8 m/s  | 0 of 6             | 6 of 6     |
| Chaser, canter      | 3 of 6 (aim < 2 m) | 6 of 6     |
| Trotter             | 3 of 6 (aim < 2 m) | 6 of 6     |

One who sits his horse 6 m off never takes it; on foot it is the
walk-up pickup.

#### A race finished is a medal (2026-12-15, finish push)

With `ARCADE.on` a race or the Lotus Ride finished inside its time
(2.5 times bronze) is a bronze at least (`RaceRun.finish` in
`src/play/riding.ts`); silver and gold are still the clock's. The
sloppy rider held to one pace (`tests/arcade-race-pace.test.ts`, six
seeds):

| Route        | Canter, before = after | Trot, before   | Trot, after |
|--------------|------------------------|----------------|-------------|
| Valley       | 47-54 s, 6 medals      | 85-105 s, none | 6 bronze    |
| Dragon       | 57-64 s, 6 medals      | 103-121 s, none| 6 bronze    |
| Sky          | 71-81 s, 6 medals      | 133-159 s, none| 6 bronze    |
| Lotus Ride   | 30-33 s, 6 silver      | 56-66 s, 4 of 6| 6 bronze    |

The time limits are 175, 225, 262 and 150 s: the trotter takes about
half of each, and more on the Valley Sprint (up to 60%).

#### Fighting from the saddle (2026-12-15, finish push)

`SADDLE` in `src/play/pass.ts`, on with `ARCADE.on`, for the player
in the saddle only (on foot, and foes against each other, as before):

| From the saddle                                   | Value          |
|---------------------------------------------------|----------------|
| A swing turns to the nearest foe within, of ahead | 110 deg        |
| ... and reaches past the weapon's own, m          | 3.5            |
| ... and strikes round that line, rad              | 1.6 at least   |
| An arrow bends to the foe within, of the aim      | 25 deg (1.8)   |
| A wolf ridden over at, m/s, within, m, is bowled  | 7; 2.2         |
| No single blow throws a rider moving over, m/s    | 1              |

Bad riders (`tests/arcade-saddle.test.ts`, the real Encounters):
iron sabre, level 3, a gallop at the foe he saw 0.4 s ago, his aim
15 degrees off his line, a swing whenever he saw one within 8 m:

| Foes          | Without                       | With                      |
|---------------|-------------------------------|---------------------------|
| Three wolves  | 1-2 of 3 in 120 s, thrown 1-8 | 3 of 3 in 6-17 s          |
| Three raiders | 0 of 3 in 120 s, thrown 2-9   | 3 of 3 on 4 seeds, 14-33 s|

With the assist he is never thrown. On the two raider seeds that fall
short the last raider, thrown and running on foot, lives. One who
sits still kills none.

Later the same day: the arc a blow turns through is 150 degrees (a
thrown raider running on foot kept 6 m off behind the horse's
shoulder, 115 degrees, inside its turn); a man on foot ridden over
at 7 m/s is bowled as a wolf is (raiders, the Host, the dead); and
a blow from the saddle is worth 1 + speed / 14.8 of itself
(`saddlePower`, twice at a gallop). With the gear the story has
given him by each step:

| Foes (gear, level)             | Without                 | With            |
|--------------------------------|-------------------------|-----------------|
| Three raiders (iron, 3)        | 0 of 3, thrown 2-9      | 3 of 3, 10-22 s |
| Three of the Host (Damask, 12) | 3 in 11-49 s, thrown 1  | 3 of 3, 4-31 s  |
| Storm Walker (Moon, 15)        | up at 210 s, thrown 12+ | down, 131-140 s |

The Walker's step is 420 s; the rest are held to 60 s.

The bow from the saddle (recurve, level 4; drawn full, loosed every
0.75 s at the foe he saw within 40 m, aim 15 degrees off), with the
arrow's 25-degree bend: three wolves fall in 4-10 s on every seed
(0-3 of 3 in 60 s without, thrown 1-2 times); a lone raider on 5 of
6 seeds in 14-25 s (none without). On the sixth the arrows go to the
valley's own raiders, nearer his aim. The draw and the arrow's reach
were not what failed, so they are as they were.

The corner's job (`JOB` in `src/play/corner-job.ts`): the drive
passes at 9 of 12 and fails at 480 s or with more than 3 lost; the
wolf shows when a ewe is within 21 m or the rider within 12 m,
stands 4 s (less if the rider comes within 8 m) and goes at 8.5
m/s; a ewe that broke is back when she has been within 6 m of two
of the flock for 1.5 s; a pressed ewe within 16 m of the way home
makes for a place 6 m along it; off the ford she puts no foot in
water deeper than 0.04 m.

7.4's four tests, `node tests/pressure.test.ts`, ten seeds each:

- a rider at a walk 6 m behind twelve sheep drives them 40 m in
  22.2 s at the longest, the widest stray 4.2 m (the limit is 6 m);
- the same rider at a gallop: the flock 27.5 to 57.8 m wide across
  his line six seconds on (the floor is 15 m);
- a wolf lying 20 m off is noticed by none and presses nothing;
  standing, one broke in 7 runs and two in 3, and the rest gave
  ground together, 6.2 m at most;
- on foot, crouched in tall grass with the wind from the herd, a
  wild horse moved at 14.8 to 15.0 m; standing in the open, at 29.6
  to 29.8 m.

7.6's test, `node tests/drive.test.ts`: a wolf walked at a flock
alarmed it at 15.7 m or more with the wind from him, and at 6.1 m
or less against it.

## Line and gait (order 2.5)

The thumb gives the line; the gait is asked for and he holds it
(`src/actors/player.ts` moveMounted, `src/actors/steed.ts`). These
are starting values, 2026-12-13, not yet tuned against play: the
reviewers settle them at gate 1. Speeds and the turning circle are
V1's, unchanged.

| Value                                              | Now   | V1       |
|----------------------------------------------------|-------|----------|
| The rim that asks for the gallop, of the stick     | 0.93  | 0.93     |
| A line is being given above this tilt (`HOLD.line`) | 0.15 | none     |
| A lifted thumb loses nothing for, s (`HOLD.slack`) | 0.4   | none     |
| Eased from the gallop, the least tilt that is a    | 0.3   | none     |
| canter's (`HOLD.reach`)                            |       |          |
| The gallop costs, wind a second                    | 0     | 7        |
| A burst costs, of a wind of 100 (`BURST.cost`)     | 34    | none     |
| A burst lasts, s (`BURST.secs`)                    | 1.6   | none     |
| A burst lifts his top speed by (`BURST.over`)      | 1.2   | none     |
| He gathers in a burst at, m/s2 (`BURST.gather`)    | 11    | 3.2      |
| He settles back to the gallop at, m/s2             | 3     | 9.5      |
| His wind waits after a burst, s (`BURST.wait`)     | 1.5   | none     |
| His wind comes back at, a second: going; standing  | 7; 14 | 7; 14    |

Measured in the running game by `node tools/replay/line-gait.mjs`,
which plays four rides of device input (tools/replay/rides/) and
reads every frame; the phone view, proxy, the first horse (speed 1,
wind 106):

- from a stand, the thumb to the rim: the gallop, 14.8 m/s, in
  3.1 s, as V1's;
- held thirty seconds with the thumb at 0.55 of the stick, steering
  3.6 times round a meadow: 14.8 m/s on every frame, wind 106.0 on
  every frame;
- a burst at the gallop: 34.0 of his wind, 17.8 m/s at its peak
  (17.76 is the top), surging 1.6 s; his wind begins to come back
  3.1 s after the burst is asked, and the 34 is back 4.9 s after
  that at a gallop;
- eased with W held: gallop 14.8, canter 8.6, trot 4.4, walk 1.9,
  stand 0.0 m/s, one gait an ease;
- the lent mare with the thumb at the rim and the burst asked
  twice: 8.60 m/s at her fastest.

## The riding camera (order 2.6)

The camera rides with him (`src/core/camera.ts`, `RIDE`). Starting
values, 2026-12-13, not yet tuned against play: the reviewers settle
them at gate 1. `tall` is a phone held upright, `wide` any other
screen. Wide values are set by eye from four pictures and are not
measured by the probe.

| Value                                        | Tall     | Wide     |
|----------------------------------------------|----------|----------|
| The boom at a walk; at the gallop, m         | 5.3; 8.4 | 5.2; 7.8 |
| The lens at a walk; at the gallop, degrees   | 66; 77   | 50; 61   |
| His middle sits this far down the picture    | 0.73     | 0.73     |
| The lens settles to this pitch, rad          | -0.02    | -0.08    |
| To his right (to his left in a right turn), m | 0.42    | 0.8      |
| Over the shoulder: back; right; up, m        | 3.4;     | 3.2;     |
|                                              | 0.55;    | 0.75;    |
|                                              | 0.55     | 0.3      |
| Its lens at rest; steadied, degrees          | 70; 58   | 54; 48   |

| Value                                             | Now  | V1    |
|---------------------------------------------------|------|-------|
| The boom and lens follow his speed at, 1/s        | 2.2  | none  |
| Look thumb at rest before the ride takes it, s    | 0.9  | 0.9   |
| The picture is taken up at, 1/s (`RIDE.take`)     | 1.1  | none  |
| The frame drifts behind his heading at, 1/s       | 1.5  | 1.5   |
| The picture leads his heading by, s of his turn   | 0.55 | none  |
| The most it leads, rad (`RIDE.leadMax`)           | 0.45 | none  |
| The horse's middle over his feet, m (`RIDE.mid`)  | 1.0  | none  |
| Near him the lens keeps above, m (`RIDE.over`)    | 3.1  | none  |
| A herd opens the boom by at most, of itself       | 0.6  | none  |
| A herd tips the lens down by at most, rad         | 0.11 | none  |

V1's mounted camera was one boom of 7.8 m (tall) at every gait, the
lens 66 to 77 degrees, pitch -0.12, the picture the frame.

Measured in the running game by `node tools/camera/ride.mjs`, on a
phone held upright (402 by 874), the first horse and a rider with a
bow; the horse's middle is the middle of his trunk by his own bones:

- his middle is 0.72 to 0.74 of the way down the picture on every
  frame watched at a walk, a trot, a canter, the gallop and in a
  burst (the lower third begins at 0.67); the lens looks level at
  0.48 to 0.49 of the way down;
- the lens behind him and over his feet: walk 5.3 m and 2.7 m; trot
  5.9 and 2.9; canter 6.9 and 3.4; gallop 8.4 and 4.3; burst 8.9
  and 4.6;
- in a steady turn of 0.52 rad/s the lens is 2.0 to 2.3 m outside
  his line at a canter and 2.5 to 2.8 m at the gallop, the picture
  16 degrees into the turn; at a walk turning 0.9 rad/s, 1.9 to
  2.2 m and 18 to 20 degrees;
- in that canter turn the picture is 36 degrees ahead of the frame
  the stick is read in;
- the bow drawn: the lens 3.3 m behind his head, 0.55 m to its
  right, 0.6 m above; his head at (0.17, 0.65) of the picture, his
  horse's back at 0.92 down it; the arrow leaves within 1.5 m of
  his head and its line passes 0.01 m to the side of what the mark
  is on, at 40 m and on the ground 12 m off;
- a wall 1.6 m behind his middle: the lens comes to 1.2 m behind
  him and stays 3.1 m over his feet (his head is 2.2 m up).

## The gaits' sound (order 2.11)

Each hoof is played on the frame the gait model puts that foot down,
where it came down, on the ground under it (`src/play/corner-sound.ts`
Hoofbeats). The gait shapes the one recipe a ground has as it plays
(`GAIT_HOOF`). Starting values, 2026-12-13, not yet tuned against
play: the reviewers settle them at gate 1. V1 played one hoof sound a
step at one hoof point, its level 0.5 to 1.0 from the step's strength.

| A hoof's level (and pitch) at  | Fore        | Hind | V1          |
|--------------------------------|-------------|------|-------------|
| a stand (a foot shifted)       | 0.32 (1.04) | 0.32 | none        |
| a walk                         | 0.46 (1.03) | 0.41 | 0.5 to 1.0, |
| a trot                         | 0.64 (1.00) | 0.58 | one a step, |
| a canter                       | 0.82 (0.97) | 0.75 | at one hoof |
| the gallop                     | 1.00 (0.94) | 0.95 | point       |
| a jump's landing, galloping    | 1.20        | 1.14 | land sound  |
| a foot set down again off beat | x 0.55      |      | none        |

Each hoof's pitch is also spread 0.97 to 1.03 at random. The score
takes a beat a footfall, one for feet that come down together: walk
4 a stride, trot 2, canter 3, gallop 4. In the day's, dusk's, night's
and the camp's music the ridden horse plays the dombra's part from
those beats (the state's own dombra held while he does, and 1.6 s
after his last), from the open strings D3 and A3 and the state's
scale; the gallop's own tune is pulled to his first foot instead.
Under node (`tests/corner-sound.test.ts`), dombra notes a second:
walk 2.4, trot 2.9, canter 7.0, gallop 11.5.

Measured in the running game by `node tools/sound/sound.mjs` (the
job's bot by the fold approach, seed 2, 88 s, the phone view): 425
footfalls, each heard on its own frame at that foot; heard on grass,
gravel, road, the bridge's boards and the ford's water (walk on
grass 88, trot on grass 82, walk on gravel 55, trot on gravel 35,
walk on water 33, canter on gravel 28, trot on wood 25, canter on
wood 23, trot on road 15, canter on grass 15, canter on water 15,
walk on wood 7, trot on water 3, walk on road 1); 303 beats to the
score. Every gait on every ground (twenty pairs) is on the listening
page, two strides each, as the game plays them.

## The run's size, a first figure (order 3.1)

**A first figure, to be taken again in 7.4** with the finished body
and motion, the herd's own dust and camera, and the storm on. All
figures are **proxy**: headless Chromium on this Mac (an M5 Max shared
with other lanes' browsers), not a device. The phone's bar reads
"proxy only, device unverified".

**The size: 160 horses, with no cut.** Section 6's run: sixty held,
so 90, 120 and 160 were tried, and each held. 160 is the largest
size section 6 names, so it is kept; none of the cuts (the dust, the
near body's distance, the count) was needed. 240 also held, as
headroom only.

The machine is `node tools/load/run.mjs` (page side
`tools/load/page.js`), on a scratch build of main at b374736 served
by `vite preview`, through the `?run=N` probe (off by default;
DECISIONS 3.1). One run:

- V1's Sky Meadow, the Running Ground's open grass (no forest within
  46 m of (172, -138)), at 11:00 with the clock held, no storm. The
  plateau's spawn groups (two raider outriders by day, ghosts by
  night) are taken out for the run, so the rider is not fought.
- The wild herd is N horses, every one drawn (all three levels of
  2.7's body); horses at a canter or faster within 150 m kick dust
  from the one effects pool, three puffs of two a second each (a
  stand-in for 7.8's herd dust); the riding camera opens on the herd
  by 2.6's hook.
- The scripted rider rides at the herd until it runs, then sits on
  its flank on the side that turns it back toward the Running Ground,
  so it runs in a great turn; when it settles (under a third running
  for 8 s) he rides at it again, and after 20 s more the game's own
  stampede is called from where he is. The lens is behind him looking
  at the herd, so the herd is in the picture. At some moment of every
  ten-minute run all 160 were at the near level.
- Ten minutes; the first sixty seconds are not counted (7.8).
- *Frames:* every requestAnimationFrame. The figure is the fewest in
  any one second. agent-browser on this machine holds a page to 30
  frames a second unless its session opens with the fps-60 script
  (`/Users/Shared/agent-browser/fps-60.js`), and at 30 every hitch is
  a miss; the machine opens at 60 and refuses a page held to less.
- *Main thread:* the game's own frame, timed per frame; *the herd* is
  its sim, its bodies and the dust inside that frame.
- *Memory:* as the first load counts it (1.10a): `footprint` of the
  renderer plus the GPU process's growth over a blank page that drew
  one WebGL frame; the largest of readings at 60 s, half way and the
  end. The cap is 1,200 MB (Jake).
- *Draws and triangles:* the engine's own counts for the whole frame,
  sampled each second; the median, and the largest second.
- *Phone* (proxy): 402 by 874 at 2, touch, an iPhone's user agent,
  `?tier=phone`, the processor slowed four times
  (`Emulation.setCPUThrottlingRate`). *Desktop:* 2560 by 1440 at 1,
  `?tier=desktop`, not slowed.

Each figure was taken three times, the sizes interleaved, 2026-12-13.
Ranges are the spread of the three. 60, 90, 120 and 240 were run for
three minutes (two counted), 160 for the full ten.

| Phone, N | Fewest a s | Main, ms | Herd, ms | Draws   | Tris, M   | MB      |
|----------|------------|----------|----------|---------|-----------|---------|
| 60       | 60         | 5.2-5.5  | 0.4      | 92-98   | 1.29-1.51 | 865-868 |
| 90       | 59-60      | 5.3-5.7  | 0.6      | 83-94   | 1.54-1.58 | 845-880 |
| 120      | 59-60      | 5.2-6.4  | 0.7-0.8  | 88-123  | 1.67-1.75 | 861-899 |
| 160      | 57-59      | 6.4-8.2  | 1.0-1.2  | 100-103 | 1.98-2.25 | 893-910 |
| 160 cut  | 59-60      | 7.2-8.3  | 1.1-1.2  | 83-96   | 1.91-1.94 | 831-935 |
| 240      | 60         | 6.3-7.5  | 1.5-1.6  | 93-98   | 3.74-4.03 | 911-966 |

Draws and triangles are medians. "160 cut" is section 6's first two
cuts made (no dust, the near body inside 12 m not 25), three minutes.
In every run the median second held 60 and none held fewer than 30;
the longest frame was 50 ms (phone, 160). The largest second: draws
175-204 (the budget is 200: 160 and 240 each passed it by 3-4 in one
run), triangles 4.0-5.4 M at 160 and 7.3 M at 240.

| Desktop, N | Fewest a s | Main, ms | Draws   | Tris, M   | MB        |
|------------|------------|----------|---------|-----------|-----------|
| 160        | 53-60      | 1.7-1.8  | 148-162 | 2.52-3.03 | 1438-1451 |

The desktop's one dip (53, a 133 ms frame) was in one run of three.

What it says:

- **The herd is cheap on the main thread.** About 0.007 ms a horse on
  the slowed phone (0.4 ms at 60, 1.1 at 160, 1.6 at 240) of a 16.7 ms
  frame; the game's whole frame is 5-8 ms there.
- **Triangles are over the phone's budget** (1.5 M) from 90 up, on the
  median second, and 3.5 times over in the largest (the whole herd at
  the near level). The proxy draws them at 60 regardless; a phone's
  GPU may not, and a proxy cannot say. The near body's cut takes the
  largest second from 5.2-5.4 M to 2.8-4.9 M and barely moves the
  median (the near level is empty most seconds). This is the first
  thing to watch on a device.
- **Memory moves little with the count** (845-966 MB on the phone at
  any size), under the 1,200 MB cap. The desktop at 2560 by 1440 is
  1,438-1,451 MB.
- **The run as a run:** the herd was at a run 52-93% of the counted
  seconds on the phone (V1's herd settles and is pressed again; 0-4
  stampedes called a run). The rider was thrown or fell 0-5 times a
  run and was put back in the saddle where he stood. No page error in
  any run.
- **Not yet in it:** 7.8's own herd dust and wide camera, the hoof
  thunder (no sound cost is counted beyond the game's own), 2.3's
  pressure field on the wild herd (V1's herd flees the rider by its
  own rules), the finished body and motion, and the storm. 7.4 takes
  the figure again with them, and a device figure from Jake's phone
  is what closes the bar.

Per-run JSON (each second's figures) was written outside the
repository; the table above is all that is kept.

## The load budget (2026-12-13, after the gate's two reds at 90e2875)

Measured with the gate's own machine (`tools/gate/first-load.mjs`, the
slow line, the proxy phone 402 by 874 at 2x, served by `vite preview`),
from a scratch copy that also logs the load's timeline, a count of the
WebGL allocations and a heap snapshot. **Proxy**, on an M5 Max shared
with other lanes' browsers at load averages 14-20. Single runs swing by
50-100 MB and by seconds. A first figure; 7.4 takes it again.

| Build                  | Title, slow | Page memory    |
|------------------------|-------------|----------------|
| main 93ca7a2           | 5.1-5.2 s   | 1,222-1,262 MB |
| main acacef8 (camp)    | 7.2-8.3 s   | 1,211-1,285 MB |
| main 614de31           | 8.0-8.7 s   | 1,174-1,269 MB |
| cuts, phone MSAA kept  | 7.1-7.2 s   | 1,173-1,216 MB |
| cuts (9ad4f11)         | 6.6-8.5 s   | 1,089-1,165 MB |

All four main and cut runs were taken at the same time, alternating.
Titles from 614de31 on wait on the processor, not the line: every file
lands by 3.7 s, then the world takes 2.5-4.5 s to build on this loaded
machine, against 0.8 s at a load average near 10. At that lighter load
the cuts' title read 4.9 s, before the phone's own files were
preloaded.

**Where the page's memory goes** (main, riding, phone tier):

- *The GPU process, 535-610 MB over a blank page.* Pausing the frames
  frees about 470 MB of it, so most of it is what drawing costs, not
  what is stored. A plain three.js page drawing every frame costs 55
  MB. One screen-sized half-float target costs +60 MB, with MSAA 2
  +170 MB, with MSAA 4 +300 MB. 34 shader programs come to about 125
  MB (3.7 MB each; 34 trivial ones cost 7 MB, so the size goes with
  the shader). Textures come to about 100 MB, twice their raw size.
  Geometry buffers are about 35 MB.
- *The renderer, 590-735 MB.* The script heap is 200-350 MB; it is
  highest at the title, from the load's garbage. Its big pieces at
  riding were these. Rendered sound: 40-59 MB (music 23 MB, sounds
  kept for good 26 MB). The props' and camp's builders: 42 MB of plain
  number arrays at 93ca7a2, about 100 MB with the camp's, all kept
  after building for nothing. Geometry's copies in script: 30 MB,
  which three.js keeps to rebuild a lost context. The game's code
  source: 10 MB. The physics' memory: 10 MB.

**The cuts** (9ad4f11):

- The props' and camp's builders let go of their arrays once built.
- The camp is one file a level, and the phone fetches the lite one:
  0.65 MB, not 2.27 MB.
- The horse's skin is lossless WebP, and the phone's relief is 1024:
  1.86 MB of PNG becomes 0.64 MB, and 17 MB less on the GPU.
- Everything the title waits for is preloaded beside the code.
- The phone's scene target has no MSAA, and FXAA in the final pass
  smooths its edges. On the proxy that is about 95 MB less. A phone's
  tiled GPU pays less for MSAA, so the device figure may say it can
  come back.

**The budget for new work** (the cap is 1,200 MB; build to 1,100 MB):

- *Headroom now:* 0-110 MB, the noise as wide as the room. Every lane
  spends against this, and nothing more until 7.4 measures again.
- *The title's line:* 4.5 s on 10 Mbit/s is about 4.5 MB fetched,
  and 2.2 MB of that is code. What the world waits for before the
  title is 1.95 MB on the phone now: horse bodies 0.69, horse skin
  0.64, camp 0.65, rocks 0.23 (MB). Anything new on that path comes
  out of it, or loads after the title. A file only the desktop draws
  goes in its own file, so the phone never fetches it.
- *Costs to plan with, on the proxy:*
  - A texture: twice its raw size on the GPU, plus its decoded image in
    the renderer. A 2048 map with mips is 22 MB raw.
  - A new shader program: about 4 MB.
  - A screen-sized render target: about 60 MB. With MSAA, multiply.
  - Geometry: count it twice, once on the GPU and once kept in script.
    A builder's own arrays must go once built.
  - Sound: what the bank keeps (src/audio/audio.ts, 64 MB budget).
- *After the title:* a fetch while playing must not hold a frame
  250 ms. The wolf's 1.37 MB PNG normal map held one 383-550 ms on two
  of eleven runs (`first-load-bytes`). It is the largest file fetched;
  lossless WebP makes it 1.13 MB.

### The sweep (2026-12-13, noon)

Content landed faster than the budget held: the trees, the sheep, the
ten riders and the cliffs. The sweep brought the gate's three figures
back. All figures are **proxy**: the gate's first-load machine (the
phone 402 by 874 at 2x, the slow line, `vite preview`), and the frame
bench for triangles. This is a first figure; 7.4 takes it again on a
device.

| Figure                 | Before (840a907) | After (d13e3d9)     |
|------------------------|------------------|---------------------|
| Title, slow line       | 5.7-6.3 s        | 4.3-4.8 s           |
| Page memory, riding    | 1,160-1,207 MB   | 1,067-1,091 MB      |
| Phone tris, cliff view | 1.53-1.64 M      | 1.33-1.47 M         |

- *Before:* six runs at load averages 6-14. *After:* six runs at
  5.6-10. One run at load 18 read 5.2 s. One run read 1,241 MB, with
  368 MB of script heap the collector had not yet taken back; the
  other five read under 1,100 MB. Each cut was measured on its own
  against the same revision, alternating, three runs each.

**The cuts:**

- *The physics' WebAssembly is a file of its own* (vite.config.ts).
  The physics package carried it as 4.1 MB of base64 inside the
  game's script, which the phone fetched, parsed and decoded before
  the title. The script went from 5.15 MB to 1.04 MB. The wasm is
  preloaded and compiled as it streams in. Title 5.8-6.1 s became
  4.1-4.6 s.
- *The cliffs come after the title.* `rocks.bin` is the rocks the
  world waits for, 45 KB (it was 262 KB). `cliffs.bin` (217 KB) loads
  once the world is built. `rocks-near.bin` is the desktop's only.
- *The horse's coat map is lossy* at 92, with its alpha (the hair's
  cut) exact: 464 KB became 94 KB, at 37-41 dB.
- *A body's maps on the phone* (src/actors/skin-body.ts): the relief
  and the ORM maps are half size, and each decoded picture is freed
  once it is on the card. Memory went from 1,088-1,149 MB to
  1,048-1,094 MB. Every body near the lens pays the same, so the camp
  with its people gains more than the first load shows.
- *The cliffs on the phone:* the far wall is 56 triangles, and walls
  stand only on a steep band of 18 m or more. The cliff views are
  under 1.5 M triangles.

**Still over, and whose** (phone triangles and draws, the bench at
the zone board's cameras):

- *16-flock: 1.64 M triangles, 197 draws.* The ten riders cost
  150-210k triangles and 22-34 draws at every view. That is V1's
  figure at 15.6k triangles and 2 draws each, out to 320 m. Passed to
  the motion lane: a nearer range or a far figure on the phone, for
  50k triangles or less.
- *The props' one solid merged mesh:* 65k triangles over 307 m, never
  culled, 130k at every view. Passed to the motion lane: split it by
  area.
- *The trees at 09-cliff:* 538k triangles, 80 draws on the phone.
  Passed to the look lane: 350k or less.
- *The sheep:* 91k triangles on the phone at 16-flock. They stay as
  they are, and must not grow.

**Headroom now:** 10-130 MB under the 1,200 MB cap, and the title has
0.2-0.7 s in hand. The rules above still hold. Anything new on the
title's path is fetched after it.

## The run with the storm (order 7.4)

**Proxy only, device unverified.** 3.1's first figure, taken again
with the run in the game: the wild herd is 160 everywhere, every one
drawn (src/play/herd-run.ts). The Stampede call's front runs it, the
camera opens on it, and the stand-in dust is on. The storm is forced
over the rider for all ten minutes (`run.mjs --storm`). The machine
is 3.1's: `tools/load/run.mjs --n 160 --view phone --secs 600
--storm`, on a scratch build of main. Load average 10-16, shared.

| Phone, 160, storm | Fewest a s | Draws max | Tris max | MB   |
|-------------------|------------|-----------|----------|------|
| before the budget | 44         | 200       | 2.14 M   | 1037 |
| herd budget 550k  | 33         | 198       | 1.57 M   | 1040 |
| herd budget 420k  | 48         | 199       | 1.35 M   | 1054 |

The median second held 60 frames in every run. No second was under
30. The median frame drew 0.85-0.91 M triangles and 102-108 draws.
The herd cost 1.5-1.7 ms of a 12.4-12.8 ms main-thread frame. The
herd was at a run in 82-92% of the counted seconds. No page error.

**7.8's check passes with the storm, at 160.** No cut of section 6 was
needed for frames. The phone's 1.5 M triangles were passed only in
the seconds when the herd was nearest. So the herd now has a budget
of its own on the phone tier (HorseHerd.budget, 420k triangles with
its shadows): over it, the level edges come in by a quarter for the
next frame, and the farther horses drop a level sooner. Well under
it, the edges go back out by 1% a frame. Desktop has no herd budget.

## The phone (order 9.3)

**Proxy figure, device unverified.** Jake has given no figure from his
own phone. 7.8's run with the storm on, ten minutes, on a fresh build
of HEAD 933f9aa (the committed tree only: `git archive`, built to a
scratch folder and served by `vite preview`), by 7.4's machine:
`tools/load/run.mjs --n 160 --view phone --secs 600 --storm`. The
phone is proxy (section 6): headless Chromium at 402 by 874 at 2,
touch, an iPhone's user agent, the processor slowed four times,
`?tier=phone`. The first 60 s are not counted.

| Phone, 160, storm | Fewest a s | Median | Under 30 | Draws max | MB   |
|-------------------|------------|--------|----------|-----------|------|
| 7.4, at de696f6   | 48         | 60     | 0 s      | 199       | 1054 |
| 9.3, at 933f9aa   | 26         | 39     | 18 s     | 159       | 1075 |
| 9.3 quieter, same | 36         | 60     | 0 s      | 149       | 1088 |

Load averages through each run: 7.4's 10-16, 9.3's 15-16, 9.3's
quieter run 4-13 (4.3 at its start, 10-12 for most of it).

The 1st percentile second held 28 frames and the longest frame was
67 ms. Triangles were 0.82 M at the median and 1.42 M at most, and
draws were 90 at the median. The main thread took 23.7 ms a frame and
the herd 3.8 ms of it (7.2 at most); 7.4's run took 12.4-12.8 ms and
1.5-1.7 ms. The herd was at a run in 96% of the counted seconds. There
were no page errors, rescues or remounts, and the storm held for all
ten minutes.

**7.8's check fails on this run: 18 seconds held fewer than 30
frames.** The machine was not quiet. The load average was 15-16
through the run: two reviewers were playing Gate 4 in their own
browsers, and other lanes were at work on it. 7.4's run was at 10-16. The
main thread's frame nearly doubled, and the herd's more than doubled.
A shared machine cannot separate a change in the game since 7.4 from
the load on it. The figure stands as taken. A run on a quiet machine
is owed before the last report: the same command on the same build,
alone. The ledger's B27 reads "unfelt: proxy only, device unverified".

**The quieter run (2026-12-15, 10:50 to 11:01): 7.8's check passes.**
The same build (the 933f9aa folder, not rebuilt) and the same command,
label `phone-160-storm-933f9aa-quiet`, started once the 1-minute load
had fallen to 5. The reviewers had stopped, but lanes were still at
work, and the run's own browser adds load: it was 4.3 at the start
and 10-12 for most of the ten minutes. So "quieter", not quiet. Its
last line: fewest frames in a second 36 (p1 41, median 60, 0 s under
30), longest frame 100 ms; draws 86 (max 149), triangles 0.79 M (max
1.20 M); memory 1088 MB; main thread 13.65 ms a frame, the herd 2.07
ms (max 4.56); stampedes called 1, rescues 0, remounts 0, at a run
78% of seconds, errors 0. The main thread is back near 7.4's
12.4-12.8 ms and the herd near its 1.5-1.7, so run 1's 23.7 ms was
mostly the load on the machine. This is the filed proxy figure. It is
of 933f9aa: the game has changed much since, and no phone run has been
made on the ship's commit.

## The replay's rides: a known trap (2026-12-14)

A ride (tools/replay/rides) is recorded with real input on frames the
page draws at its own pace. It is played back on frames pumped as fast
as the page can go. Up to bafc4ee a recording played back at exactly
0.000 m from itself. Since then it does not: four recordings of the
first minute on HEAD were 0.002 to 0.006 m off their own playbacks.
One on 17bae0c was 7.99 m off. One played back two events more than
it recorded. The commits between are shader-only (6a5ca22, 17bae0c,
5456146), so they do not move the rider. Something in the game
depends on the real clock while recording. The likely cause is a
compile or a load that ends on a different frame (engine.warm, a
body's warm in figure.ts), but it was not found.

Playback stays exact: the three playbacks of one ride, run at once at
load 88, all read 0.002 m with the same events. So the gate's replay
check holds. A recording can be bad, though, so check each one before
it is committed:

    node tools/replay/replay.mjs record --out <ride> --url <build>
    node tools/replay/replay.mjs play <ride> --times 2 --url <build>

Commit the ride only when both playbacks pass with the same events,
and give the worst metres in the commit. If one is far off, record
again.

The first minute was recorded again in 8ca1077, for 0a89305's trunk
bearing. Its slow stretch from 40 to 52 s (x -28 to -34, z 173 to
140, about 2.7 m/s) is not the trunk bearing. The script holds W
from frame 1860 ("on at a walk"). Sampled every quarter second, no
trunk stands within 6 m of him and the horse never balks or holds at
a rise. The mare walks at 1.9 m/s with a few short bursts to 8.6
m/s, up a rise of about 5 m over 33 m. The old line, 8 m east, was
the gentler one.

## The horse itself, arcade (2026-12-15, finish push)

Plain riding on no quest. Where he held at what he met he now turns
along it (`ALONG` in `src/actors/player.ts`, `slideAlong`).

| The slide along (`ALONG`)                            | Value     |
|------------------------------------------------------|-----------|
| The line tried turned by, rad (rider's side first)   | 0.35-1.75 |
| Of the asked step he takes along it                  | 0.92      |
| Pace lost while he slides, /s                        | 0.4       |
| His heading swings to the way along at, /s           | 10        |
| The side is kept after a slide, s                    | 0.8       |
| Unless the rider turns back past, rad                | 2.2       |
| Wedged this long, the trees part, s (`WEDGE_THREAD`) | 0.25 (0.6)|

Measured by `node tests/arcade-horse.test.ts` (ARCADE_MEASURE=1
prints every run): the real Player and Steed in the real solid
world, the sloppy rider (0.3-0.5 s late, oversteers by half again,
the gallop held) on 19 set lines, 6 seeds each. A stop is a frame
under 1 m/s once he has gone.

| Line (slowest seed)          | Before          | After          |
|------------------------------|-----------------|----------------|
| Camp to the corral's pens    | 6 of 6 never    | 6 of 6, 17.4 s |
| Over the Field of Kings      | 5 of 6 never    | 6 of 6, 18.2 s |
| Spruce under the Lotus trail | 6 failed, 14.8 s| 6 of 6, 7.8 s  |
| Spruce west of the pass road | 6 failed        | 6 of 6, 11.8 s |
| Straight at the climb (crag) | stood 40 s+     | no stop > 0.5 s|
| Twelve open lines            | arrived         | arrived, same  |
| Longest stop, any line       | 55.2 s          | 0.5 s or under |
| Held at a cliff, 6 seeds     | stood 5 s       | turns along it |

At the cliff he never falls past the brink's own rule (1.2 m a
metre and 0.6 m in any half second). Not met: the bridge's south
end, where a wobble takes him down the bank under the deck and he
is stood (1 seed of 6, 26 s); the line is kept and printed, not
asserted.

### He steers himself round (`ROUND`, bf2224f)

| Steering round (`ROUND`)                             | Value     |
|------------------------------------------------------|-----------|
| From pace, and only off a slide                      | trot x0.9 |
| Looked along the rider's line, s of pace (m at most) | 1 (16)    |
| His width and this more, m                           | 0.4       |
| The least lean that clears, rad                      | 0.12-1    |
| Clear this far past the thing, m                     | 3         |
| A rider's turn past this is his alone, rad           | 0.6       |

Touches (his chest against a solid), six seeds: the open lines 119
to 53, the Lotus spruce 20 to 16, the spruce west of the pass road
35 to 14; the corral 17.4 to 10.9 s.

### The whistle and the mount (f39190c)

| The whistle (`FETCH`, horse-sense.ts) and the mount  | Value     |
|------------------------------------------------------|-----------|
| Whistled from further than this, he is put down, m   | 20        |
| (not with a straight way of under this already), m   | 34        |
| Put down this far off, behind the camera, m          | 34        |
| No straight way in there: a few metres off, m        | 6         |
| Called with no way found, twice: at the side, m      | 4         |
| The mount offered standing, m (`MOUNT_REACH`)        | 4.5 (3.2) |
| And as he comes to the whistle, m                    | 6.5 (5)   |

From 45 places 40 and 120 m off (the Leopard Crags' two hard
spots, the crossroads, the Wolf Meadows), to be mounted: 4.7 to
79.5 s before, 1.1 to 4.0 s now (`tests/arcade-horse.test.ts`).

### The pace (`PACE` in steed.ts, 4392391)

| Ridden (`PACE`)                                       | Now    | Before |
|------------------------------------------------------|--------|--------|
| Gathers from a stand, m/s2                           | 9.5    | 6.5    |
| Gathers at the gallop, m/s2                          | 5.5    | 3.2    |
| Turns at the gallop, rad/s                           | 1.6    | 1.05   |
| Asked the other way at speed, checks to              | canter | walk   |
| From a stand to the gallop, rim held, s              | 2.00   | 3.15   |
| Swung 162 deg each way at the gallop, least m/s      | 12.8   | 7.1    |
| `ROUND.ahead`, s of his pace                         | 1.3    | 1      |

The gallop is still free and the burst alone spends his wind. The
legs are the gait model's and follow his speed; the gait, gait-clock
and horse-body tests pass unchanged. The "Time to a gallop" and
"Turning circle" tables above are V1's and now stand as the before.

### The bridge's side (47913a4)

On a deck a drop of more than 0.5 m off its side, looked for 1.2 and
2.2 m ahead (`DECK_EDGE`), is a brink, and so is ground ahead under
a deck more than 0.6 m over him. The road in over the Künes bridge,
sloppy rider, six seeds: 2 never arrived (stood 49 s under the
deck), now 6 of 6 in 10.0-11.3 s, no stop.

### Green at a trot (50e31aa)

Until chapter 5's first, in water over 0.25 m or on ground steeper
than 0.3 he goes at most at `GREEN.gait`, a trot (was a walk).
Sloppy rider, green, slowest of six seeds: over the Künes off the
ford 52.5 -> 33.3 s, the Snow Lotus mouth 40.5 -> 24.9 s, Poplar
Shallows 36.0 -> 23.5 s (once learned: 20.5, 11.4, 17.0 s).

### He leans onto the way (afc8e17)

`WAY`: at a trot or faster, rider's line within 0.61 rad (35 deg)
of the waymark, he leans 0.5 of the difference onto it; held through
bends to 1.7 rad while the rider asks under 0.6 rad of turn. Panlong
straight at the climb, steered at the place: 2/6 -> 4/6 arrive.
Steered at the mark: 12.3-12.7 s -> 12.4-13.0 s. Steered 60 deg
off: heading off his line 0.17-0.22 rad, as before.

### From the saddle without getting down (f5709c6, 8d311a3)

`SADDLE_REACH` (director.ts), with the assist: in the saddle, at any
pace, a talk, a hand-in, a find, the board, the fire, the mares and
the ribbon pole are offered from 4.5 m (`reach`; their own radius
when wider). A place a step asks him to ride to (`ridden`: the
bridge, the Lone Tree, the herd's range, the riders' ridge, the storm
ground, the kokpar field) counts from 15 m outside its edge (`ring`).
A door into the ground is offered in the saddle; pressed, the game
gets him down at it (`DirectorHost.getDown`). The gold's door does
the same as he rides in (`EndgameHost.getDown`).

tests/arcade-saddle-reach.test.ts, the sloppy rider cantering past
each of 101 things on offer, 0.5 to 3 m off, pressing 0.4 s late:

| measure                         | before      | after       |
|---------------------------------|-------------|-------------|
| had in one pass                 | 67 of 606   | 595 of 606  |
| ridden place, 8 m outside edge  | 0 of 36     | 36 of 36    |
| barrow door in the saddle       | not offered | gets down   |

The 11 left are the camp's crowd round the fire (the hunter, the
bard, the trader, the children 1.5 m from it): the nearer and the
faced one takes the prompt, as on foot.

What the step under way names (its person, its find, its thing to
press; director.ts `stepWants`) now takes the prompt ahead of
anything nearer, in the saddle and on foot (c4b3765). Each thing
named in turn, the sloppy rider by it at a canter, and at a run on
foot: 1131 of 1131 had in one pass (1123 by nearness alone).

### The arrow's foe, the Khan's last ride, the gold's ride

The arrow from the saddle (`saddleRank`, pass.ts) takes the step's
named foe first, then one on him (aggro), then the rest; with nothing
in the 25 deg cone, within 15 m it bends through 1.6 rad. The lone
raider with the bow: 5 of 6 -> 6 of 6 seeds, 9-37 s of 120.

The Khan's last ride (phase 3, Barrow sabre, level 20), from 28 in
100 of his health: 83-102 s (thrown twice on one seed) -> 23-29 s,
never thrown. Held in tests/arcade-saddle.test.ts.

The gold's ride (ch13), sloppy rider at a canter: the ride 18-20 s,
the parley 1-2 s, the carry 7-11 s, on every seed, never circling
(rings 22 and 14 m already wide). No change but the door's get-down.
