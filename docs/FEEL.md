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
