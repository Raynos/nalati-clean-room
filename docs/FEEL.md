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
