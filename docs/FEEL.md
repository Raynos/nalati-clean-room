# Nalati V2: feel

Every tuned number, with its unit, its measured value, the script that
measures it, and whether a phone figure is proxy or device (V2-BUILD
section 6). A tuned value carries a replay before and after.

## V1's feel numbers (order 0.8)

Not yet measured.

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
