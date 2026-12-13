# Rounds

> This is the log of the room the horse was built in, rounds 0 to 5, as it
> stood when he was ported into the game. The paths in it (`boards/rN/`,
> `tools/shoot.sh`, `blender/`) are that room's; the build scripts now live
> in `tools/horse/room/`, and the game's own board of him is
> `docs/look/horse/in-game.jpg` (`node tools/horse/room/ingame.mjs`).

Each round: the board (`boards/rN/`, shot by `tools/shoot.sh rN` from the
stage), the same board beside real horses (written beside the references,
`nalati-side/refs/horse-room/rN-beside-refs.jpg`, never into this repo), the
gaps, and the deformation check's numbers (`boards/rN/deform.txt`).

The check is the game's own (`tools/horse/deform.ts` at game commit d9ec464;
here `tools/measure.ts`, the same measures and limits, taught the room's
helper bones): the walk, two strides, the near body. Limits: stretch and
squash 0.25 at a joint and 0.08 between; girth 0.9; skin jerk 2.5 mm at a
joint and 0.5 mm between; pops 30 mm/s and 0.3 rad/s. The tables show the
left side and the neck. Pops are the motion's and pass in every region of
every round, so the tables leave them out (they are in each deform.txt).

A region is the skin that follows one bone (0.85 or more of it) or is
shared by two. The room's body has fewer regions than Horse A's 45: where a
leg lies in the trunk's flesh no vertex follows the blade, the upper arm,
the haunch or the thigh that closely, so those lines do not exist to pass
or fail. Read the count with that in mind, and the lines themselves first.

This file is made by `python3 tools/rounds.py` from `rounds/`.

## Round 0: Horse A, the game's body as it is

`baseline/public/horse/horse.glb`: 14,010 triangles, 45 bones, lofted in
code with weights blended station by station.

| region                     | stretch | squash | girth | jerk mm | in  |
| -------------------------- | ------- | ------ | ----- | ------- | --- |
| fore, withers to blade     |    0.46 |   0.23 |  0.90 |    2.31 | no  |
| fore, shoulder             |    0.00 |   0.00 |       |    0.00 | yes |
| fore, point of shoulder    |    0.80 |   0.87 |  0.88 |    6.49 | no  |
| fore, upper arm            |    0.00 |   0.00 |       |    0.00 | yes |
| fore, elbow                |    0.48 |   0.70 |  0.82 |    5.37 | no  |
| fore, forearm              |    0.15 |   0.06 |       |    0.45 | no  |
| fore, knee                 |    0.33 |   0.40 |  0.96 |    1.53 | no  |
| fore, cannon               |    0.31 |   0.11 |       |    0.51 | no  |
| fore, fetlock              |    0.49 |   0.79 |  0.92 |    1.51 | no  |
| fore, pastern              |    0.19 |   0.11 |       |    0.41 | no  |
| hind, croup to hip         |    0.59 |   0.27 |  1.00 |    0.96 | no  |
| hind, haunch               |    0.01 |   0.01 |       |    1.44 | no  |
| hind, hip joint            |    0.95 |   0.60 |  0.94 |    4.55 | no  |
| hind, thigh                |    0.18 |   0.12 |       |    1.45 | no  |
| hind, stifle               |    1.44 |   0.64 |  0.90 |   12.21 | no  |
| hind, gaskin               |    0.20 |   0.13 |       |    1.55 | no  |
| hind, hock                 |    0.37 |   0.46 |  0.87 |    4.08 | no  |
| hind, cannon               |    0.31 |   0.18 |       |    1.06 | no  |
| hind, fetlock              |    0.31 |   0.33 |  0.96 |    1.61 | no  |
| hind, pastern              |    0.06 |   0.05 |       |    0.36 | yes |
| neck, root                 |    0.04 |   0.03 |  1.00 |    0.18 | yes |
| neck, joint 1              |    0.03 |   0.03 |  1.00 |    0.12 | yes |
| neck, joint 2              |    0.03 |   0.03 |  1.00 |    0.07 | yes |
| neck, joint 3              |    0.03 |   0.03 |  1.00 |    0.10 | yes |
| neck, between joints       |    0.23 |   0.18 |       |    0.00 | no  |

10 of 45 regions within the check's limits (both sides counted).

## Round 1: the first whole horse from Blender

Board: `boards/r1/`: `turn-2m`, `turn-20m`, `walk-side-2m`, `walk-q-2m` and
`legs`, each `-studio` and `-p`; the walk's clips, side-on and
three-quarter, under each light, at real and at half speed
(`walk-side-p-half.mp4` and so on).

Near 13,131 triangles (body 11,427, tack 1,536, laid reins 168); middle
3,896; far 813. 45 bones and 13 helpers.

| region                     | stretch | squash | girth | jerk mm | in  |
| -------------------------- | ------- | ------ | ----- | ------- | --- |
| fore, withers to blade     |    0.01 |   0.02 |  0.98 |    1.94 | yes |
| fore, point of shoulder    |    0.47 |   0.43 |  0.86 |    8.25 | no  |
| fore, elbow                |    0.63 |   0.72 |  0.91 |    5.99 | no  |
| fore, forearm              |    0.13 |   0.13 |       |    0.77 | no  |
| fore, knee                 |    0.22 |   0.23 |  0.99 |    0.98 | yes |
| fore, cannon               |    0.07 |   0.04 |       |    0.36 | yes |
| fore, fetlock              |    0.34 |   0.35 |  0.98 |    1.04 | no  |
| fore, pastern              |    0.00 |   0.01 |       |    0.44 | yes |
| hind, croup to hip         |    0.46 |   0.37 |  0.96 |    2.20 | no  |
| hind, hip joint            |    0.75 |   0.39 |  0.89 |    7.24 | no  |
| hind, stifle               |    1.15 |   0.67 |  0.91 |    7.68 | no  |
| hind, gaskin               |    0.27 |   0.13 |       |    1.30 | no  |
| hind, hock                 |    0.35 |   0.32 |  0.97 |    2.25 | no  |
| hind, cannon               |    0.04 |   0.02 |       |    0.42 | yes |
| hind, fetlock              |    0.22 |   0.17 |  0.98 |    1.00 | yes |
| hind, pastern              |    0.00 |   0.00 |       |    0.33 | yes |
| neck, root                 |    0.11 |   0.15 |  0.99 |    1.24 | yes |
| neck, joint 1              |    0.26 |   0.22 |  0.99 |    1.06 | no  |
| neck, joint 2              |    0.15 |   0.10 |  1.00 |    0.22 | yes |
| neck, joint 3              |    0.01 |   0.01 |  1.00 |    0.07 | yes |
| neck, between joints       |    0.00 |   0.00 |       |    0.01 | yes |

16 of 37 regions within the check's limits (both sides counted).

Gaps, against the Nalati horses and the walk plate:

1. He is slight: a tube of a barrel, a thin upright neck, long thin legs,
   a weak quarter. The real ones are deep in the barrel, thick at the
   neck's root, short and stout in the leg. Worst; round 2 starts here.
2. The coat is one flat orange. A bay is a deep red-brown, darker along the
   top, paler at the flank and belly, and the muscle under it shows.
3. The mane is a comb of spikes with no body; the tail is one dark slab.
4. Under the walk the fetlock and the hock still stretch and fold past the
   limit (0.34 and 0.35), and the elbow, the stifle and the hip joint by
   far: there the bones swing wide inside a thick mass, and the skin has
   to slide.
5. The tack is blocked in: a pad like a painted board, a saddle with two
   horns, stiff reins.
6. No lids to the eye, no nostril worth the name, no chestnuts or ergots,
   no feather at the fetlock.

## Round 2: more horse, a bay's coat, and weights fitted to the walk

Board: `boards/r2/` (the same sheets and clips as round 1).

Near 13,775 triangles (body 12,071, tack 1,536, laid reins 168); middle
4,171; far 876. 45 bones and 13 helpers.

What changed:

- His measures: a deeper barrel, a thicker neck at its root, more quarter,
  every leg ring 13% stouter; fuller shoulder, haunch, forearm, gaskin and
  crest masses.
- The coat: a deep red-brown in place of orange, the muscles' own light
  and shade baked into its tone, darker along the top and paler under, a
  broad soft sheen in the shader (`horseSheen`).
- A mane in three layers with finer strands and a longer forelock.
- The skin: the weights are now fitted to the walk itself
  (`blender/relax.py`). The walk's bone frames are dumped by
  `tools/walkbones.ts`; a quasi-Newton fit then moves each vertex's
  weights to lessen what the check measures (edges over a quarter, lurch
  in the bone's frame), counting the knee, hock, fetlock and neck twenty
  times the skin where a leg leaves the trunk. Where two legs shared a
  vertex, what they shared goes to the trunk (`part_sides`).

| region                     | stretch | squash | girth | jerk mm | in  |
| -------------------------- | ------- | ------ | ----- | ------- | --- |
| fore, withers to blade     |    0.25 |   0.19 |  0.95 |    2.05 | yes |
| fore, point of shoulder    |    0.64 |   0.48 |  0.87 |    8.14 | no  |
| fore, elbow                |    0.39 |   0.44 |  0.90 |    3.61 | no  |
| fore, forearm              |    0.10 |   0.15 |       |    0.57 | no  |
| fore, knee                 |    0.21 |   0.20 |  0.98 |    1.02 | yes |
| fore, cannon               |    0.00 |   0.00 |       |    0.00 | yes |
| fore, fetlock              |    0.28 |   0.22 |  0.99 |    1.17 | no  |
| fore, pastern              |    0.24 |   0.13 |       |    0.57 | no  |
| hind, croup to hip         |    0.50 |   0.27 |  0.96 |    3.51 | no  |
| hind, hip joint            |    0.42 |   0.28 |  0.97 |    6.94 | no  |
| hind, stifle               |    0.84 |   0.43 |  0.93 |    4.57 | no  |
| hind, gaskin               |    0.32 |   0.17 |       |    1.62 | no  |
| hind, hock                 |    0.31 |   0.25 |  0.97 |    2.24 | no  |
| hind, cannon               |    0.04 |   0.02 |       |    0.44 | yes |
| hind, fetlock              |    0.20 |   0.18 |  0.98 |    1.04 | yes |
| hind, pastern              |    0.00 |   0.00 |       |    0.33 | yes |
| neck, root                 |    0.07 |   0.07 |  0.99 |    0.67 | yes |
| neck, joint 1              |    0.27 |   0.23 |  0.99 |    1.01 | no  |
| neck, joint 2              |    0.14 |   0.09 |  1.00 |    0.25 | yes |
| neck, joint 3              |    0.02 |   0.02 |  1.00 |    0.08 | yes |
| neck, between joints       |    0.02 |   0.01 |       |    0.02 | yes |

16 of 37 regions within the check's limits (both sides counted).

The stouter body alone dropped the count to 10 of 37 (thicker legs strain
more for the same turn); the fit brought it back to 16 of 37, and moved the
lines that were furthest out: elbow 0.64/0.78 to 0.39/0.44, stifle 1.19 to
0.84, knee 0.28 to 0.21, hock 0.38 to 0.31, fore fetlock 0.32/0.35 to
0.28/0.22. The hip joint's jerk went the other way (6.2 to 6.9 mm).

Tried and dropped: holding near-rigid vertices to the between-joints
limits inside the fit (it sharpened every ramp: 2 of 36); snapping them to
one bone after it (8 to 10 of 39); straight ramps and ramps shaped by lever
arm in place of the eased ones (7 to 9 of 37); wider heat spreads.

What the numbers say about the upper joints: in the horse's own frame the
elbow travels 0.52 m fore and aft and the stifle 0.40 m, with the blade
gliding 0.23 m, while the trunk beside them does not move. Skin fixed by
weights to both cannot stay inside a quarter there; a real horse's skin
slides over the muscle. Weights alone will not pass those lines.

Gaps, against the Nalati horses and the walk plate:

1. Still leggy and light: the belly line is high, the forearm and gaskin
   are thin, the chest between the fore legs is shallow.
2. The muscle does not read at 2 m: shoulder, triceps, stifle and flank
   are one smooth surface under either light.
3. The tail is a flat slab; the mane's cards end in a saw edge.
4. The leg below the knee is a plain tube: no tendon, no joint bone.
5. Tack as in round 1. Eye without lids.
6. The skin where a leg leaves the trunk (above).

## Round 3: the muscles drawn, a deeper belly, a tail with body

Board: `boards/r3/` (the same sheets and clips as round 1).

Near 13,871 triangles (body 12,167, tack 1,536, laid reins 168); middle
3,930; far 878: each inside Horse A's (14,010 / 3,954 / 886). 45 bones and
13 helpers.

What changed:

- The belly and the chest floor 2 to 3 cm lower; shoulder, triceps,
  breast, forearm, haunch, stifle and gaskin masses a fifth fuller; the
  girth's and the flank's hollows deeper.
- Furrows and ridges drawn on his side (`sculpt.side`): the blade's spine,
  the furrow where the neck sets on, the one behind the triceps, the
  flank's fold, two down the quarter, one along the neck, faint last ribs.
  They reach the game mesh as relief and as tone. The first try was thin
  and read as scars; they are now wide and shallow.
- Bone and tendon below the knee and hock 1.8 times stronger.
- Hair cards cut to locks that stay whole to mid length and then part,
  in place of strands that thinned from the root; a wider tail in three
  layers.

| region                     | stretch | squash | girth | jerk mm | in  |
| -------------------------- | ------- | ------ | ----- | ------- | --- |
| fore, withers to blade     |    0.25 |   0.19 |  0.95 |    2.08 | yes |
| fore, point of shoulder    |    0.47 |   0.45 |  0.86 |    6.33 | no  |
| fore, elbow                |    0.37 |   0.44 |  0.90 |    3.62 | no  |
| fore, forearm              |    0.10 |   0.15 |       |    0.57 | no  |
| fore, knee                 |    0.21 |   0.20 |  0.98 |    1.02 | yes |
| fore, cannon               |    0.00 |   0.00 |       |    0.00 | yes |
| fore, fetlock              |    0.28 |   0.22 |  0.99 |    1.17 | no  |
| fore, pastern              |    0.24 |   0.14 |       |    0.57 | no  |
| hind, croup to hip         |    0.50 |   0.28 |  0.96 |    3.51 | no  |
| hind, hip joint            |    0.42 |   0.28 |  0.96 |    6.97 | no  |
| hind, stifle               |    0.85 |   0.43 |  0.93 |    4.55 | no  |
| hind, gaskin               |    0.32 |   0.17 |       |    1.60 | no  |
| hind, hock                 |    0.31 |   0.25 |  0.97 |    2.24 | no  |
| hind, cannon               |    0.04 |   0.02 |       |    0.44 | yes |
| hind, fetlock              |    0.20 |   0.18 |  0.98 |    1.04 | yes |
| hind, pastern              |    0.00 |   0.00 |       |    0.33 | yes |
| neck, root                 |    0.07 |   0.07 |  0.99 |    0.71 | yes |
| neck, joint 1              |    0.27 |   0.23 |  0.99 |    1.04 | no  |
| neck, joint 2              |    0.15 |   0.11 |  1.00 |    0.27 | yes |
| neck, joint 3              |    0.02 |   0.02 |  1.00 |    0.08 | yes |
| neck, between joints       |    0.02 |   0.01 |       |    0.02 | yes |

16 of 37 regions within the check's limits (both sides counted).

The skin's numbers are near round 2's: the body changed by centimetres
and the fit to the walk landed in the same place, but for the point of the
shoulder (stretch 0.64 to 0.47). Pops pass in all 37 regions.

Not yet a horse to stand beside the real ones at 2 m. Gaps, worst first:

1. The skin where a leg leaves the trunk: point of shoulder 0.47, elbow
   0.37/0.44, stifle 0.85, hip joint and croup 0.42 to 0.50, jerk 3.5 to
   8 mm. Weights alone will not pass these (round 2). Next: let the skin
   slide. Either corrective helper bones that ride the blade's glide and
   the stifle's travel at part share (as the joint helpers do for turn),
   or a looser attachment of blade and thigh with the mass carried by the
   trunk.
2. The head: big and plain. No lids, a dent for a nostril, no lips, no
   bone under the eye. It needs its own cage rows and its own detail pass.
3. The neck is set high and upright with a straight under line; the real
   ones carry it lower with a deep base.
4. The coat is one saturated red-brown: the real bays are darker and
   uneven, sooty over the top, with the leg's black rising unevenly. The
   tail and mane are flat black with no strand light.
5. The mane's free edge is a saw; the forelock is a few spikes.
6. Fore fetlock 0.28, hock 0.31, gaskin and forearm between-joint lines:
   just over. A second helper at the hock and a longer fore pastern ramp.
7. Tack is blocked in (pad, saddle horns, stiff reins).

## Round 4: a leaner head with lids, a deep-based neck, a darker bay

Board: `boards/r4/` (the same sheets and clips as round 1).

Near 13,919 triangles (body 12,215, tack 1,536, laid reins 168); middle
3,955; far 878.

From here the rounds go on what a player sees (the lead's order); the
skin's numbers are watched, not worked.

What changed:

- Head: a finer muzzle under the same jowl, a stronger cheek ridge, a
  hollow over the eye, the nose's flat side, a nostril with a wing over a
  deeper opening, a lip line and a lower lip; lids of dark skin over the
  ball (`EyeLid`, 48 triangles).
- Neck: a deeper, wider base, an arched crest, an under line that curves
  in to a finer throat. His carriage (how high the head is held) is the
  skeleton's and the motion's, and was not touched.
- Coat: a darker bay in the stage, sooty in clouds over the top, twice
  the cloud and grain in the tone, the legs' black rising in streaks
  past knee and hock.
- Mane, forelock and tail: dark brown-black with each lock its own tone
  and weathered tips (`hair_tone`, and the hair's branch of `horseSkin`).

| region                     | stretch | squash | girth | jerk mm | in  |
| -------------------------- | ------- | ------ | ----- | ------- | --- |
| fore, withers to blade     |    0.25 |   0.20 |  0.95 |    2.08 | yes |
| fore, point of shoulder    |    0.64 |   0.45 |  0.84 |    6.33 | no  |
| fore, elbow                |    0.38 |   0.44 |  0.90 |    3.54 | no  |
| fore, forearm              |    0.10 |   0.15 |       |    0.57 | no  |
| fore, knee                 |    0.21 |   0.20 |  0.98 |    1.02 | yes |
| fore, cannon               |    0.00 |   0.00 |       |    0.00 | yes |
| fore, fetlock              |    0.28 |   0.22 |  0.99 |    1.17 | no  |
| fore, pastern              |    0.24 |   0.14 |       |    0.58 | no  |
| hind, croup to hip         |    0.50 |   0.28 |  0.96 |    3.51 | no  |
| hind, hip joint            |    0.42 |   0.28 |  0.96 |    6.98 | no  |
| hind, stifle               |    0.85 |   0.43 |  0.93 |    4.53 | no  |
| hind, gaskin               |    0.32 |   0.17 |       |    1.61 | no  |
| hind, hock                 |    0.31 |   0.25 |  0.97 |    2.24 | no  |
| hind, cannon               |    0.04 |   0.02 |       |    0.44 | yes |
| hind, fetlock              |    0.20 |   0.18 |  0.98 |    1.04 | yes |
| hind, pastern              |    0.00 |   0.00 |       |    0.33 | yes |
| neck, root                 |    0.07 |   0.07 |  0.99 |    0.78 | yes |
| neck, joint 1              |    0.32 |   0.26 |  0.99 |    1.27 | no  |
| neck, joint 2              |    0.13 |   0.12 |  1.00 |    0.28 | yes |
| neck, joint 3              |    0.02 |   0.02 |  1.00 |    0.08 | yes |

15 of 36 regions within the check's limits (both sides counted).

One region fewer than round 3 (36): with the reshaped neck no vertex
follows a neck bone by 0.85, so "neck, between joints" has no skin to
measure. Two lines moved out: point of shoulder stretch 0.47 to 0.64 and
neck joint 1 0.27 to 0.32 (the deeper neck base lies over the shoulder).
The rest are round 3's within 0.01.

Seen on the board: the hind socks read peach, not white (the new streaks
of black ran down over them). Fixed at the start of round 5.

Gaps left for round 5: the mane's saw edge, the forelock, the tack.

## Round 5: hair with a soft edge, a forelock, tack with weight

Board: `boards/r5/` (the same sheets and clips as round 1).

Near 13,915 triangles (body 12,211, tack 1,536, laid reins 168); middle
3,963; far 865. Horse A: 14,010 / 3,954 / 886: the middle body is 9 over
(trim `lods.py` Body 0.24 before the port).

What changed:

- Hair cards: twenty-odd fine wisps a tile ending at every length, in
  place of thirteen locks ending together; fewer, wider mane locks whose
  lengths differ by 40%.
- Forelock: a tuft of nine locks in two layers from between the ears,
  fanning down the forehead, with two locks on edge down its middle so
  it has a side.
- Tack: the pad is 19 mm of felt with a standing edge; the saddle has one
  horn before a low dished cantle; the flaps lie over the pad.
- Reins: with no hand on them they hang in a loop round the neck's base
  to the pommel (`reinsTo` in `horse-body.ts`; a rider's reins are as the
  game had them).
- The black streaks no longer run down over the socks.

| region                     | stretch | squash | girth | jerk mm | in  |
| -------------------------- | ------- | ------ | ----- | ------- | --- |
| fore, withers to blade     |    0.25 |   0.20 |  0.95 |    2.08 | yes |
| fore, point of shoulder    |    0.64 |   0.45 |  0.84 |    6.33 | no  |
| fore, elbow                |    0.38 |   0.44 |  0.90 |    3.54 | no  |
| fore, forearm              |    0.10 |   0.15 |       |    0.57 | no  |
| fore, knee                 |    0.21 |   0.20 |  0.98 |    1.02 | yes |
| fore, cannon               |    0.00 |   0.00 |       |    0.00 | yes |
| fore, fetlock              |    0.28 |   0.22 |  0.99 |    1.17 | no  |
| fore, pastern              |    0.24 |   0.14 |       |    0.58 | no  |
| hind, croup to hip         |    0.50 |   0.28 |  0.96 |    3.51 | no  |
| hind, hip joint            |    0.42 |   0.28 |  0.96 |    6.98 | no  |
| hind, stifle               |    0.85 |   0.43 |  0.93 |    4.53 | no  |
| hind, gaskin               |    0.32 |   0.17 |       |    1.61 | no  |
| hind, hock                 |    0.31 |   0.25 |  0.97 |    2.24 | no  |
| hind, cannon               |    0.04 |   0.02 |       |    0.44 | yes |
| hind, fetlock              |    0.20 |   0.18 |  0.98 |    1.04 | yes |
| hind, pastern              |    0.00 |   0.00 |       |    0.33 | yes |
| neck, root                 |    0.07 |   0.07 |  0.99 |    0.78 | yes |
| neck, joint 1              |    0.32 |   0.26 |  0.99 |    1.31 | no  |
| neck, joint 2              |    0.15 |   0.12 |  1.00 |    0.28 | yes |
| neck, joint 3              |    0.02 |   0.02 |  1.00 |    0.08 | yes |

15 of 36 regions within the check's limits (both sides counted).

The skin's lines are round 4's.

Where he stands: at 2 m he reads as a tacked bay steppe horse with a
head, a coat and hair of his own, and he walks without a joint breaking.
Still short of the photographs: the skin where the legs leave the trunk
slides too little (sliding helpers, next), the lower leg is plain, the
muzzle is simple close up, and the hair is cards.
