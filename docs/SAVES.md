# Saves

How Nalati keeps a journey between visits, and why a save can never
again stand the rider inside a rock.

## What is saved

One localStorage key, `nalati.save.v2`, holding
`{ v: SAVE_VERSION, world: <stamp>, core: <core stamp>, savedAt, state }`:

- `state` is the rules' progress (`src/game/logic.ts` SaveState): level,
  xp, tenge, bag, gear, buffs, quests, completions, flags, places
  found, pickups, medals, bests, the board, vendor stock, happenings,
  kills, play time, and `blobs`.
- `blobs.where` is the one place: `{ x, z, yaw, hour, hp, mounted }` on the
  surface. y is never saved; it is the ground's. Below ground the save
  writes the spot outside the barrow door instead.
- Other blobs: the horse's name, the eagle's marks, the vistas viewed.
- `blobs.khan` is `{ hp }`, Altyn Khan's health while he rides the
  steppe (kept by Encounters, `KHAN_BLOB`). Loaded with `khan:phase2`
  set and `khan:fallen` not, he comes back out on the mound, mounted,
  at that health (held under his phase's line); a save without it
  (older) resumes at the chase's start, 60% (or 28% once `khan:phase3`
  is set). Horn blown and turned, he is held at bay at the ford.
- `blobs.barrowDead` is `["b_hall:0", ...]`, the barrow rooms' slots
  killed and not yet risen again (kept by Encounters,
  `BARROW_DEAD_BLOB`, as they fall and rise). A load keeps them down a
  full respawn from the load, so rooms cleared before a save stay
  cleared; a save without it (older) fills every room again.
- `blobs.where.mounted` is whether he was in the saddle of his own horse
  (not a race's, a bronc's or a lent mare). A load wakes him as he was:
  in the saddle on his horse, or on foot with the horse beside him. A
  save from before the field wakes on foot.
- No race, fight or barrow room is saved: a load always starts on the
  surface.

`nalati.settings` holds preferences only (look speed, invert, volume,
graphics) and is never touched by a new game or the nuke below.

All nine clean rooms share one origin, so one localStorage: keys stay
`nalati.`-prefixed and nothing here ever calls `localStorage.clear()`.

## The world stamp

`src/core/world-stamp.ts` fingerprints the solid world: every static
Rapier collider (terrain heightfield, trunks, boulders, props, archery
butts, edge walls, the barrow), by shape, size and place. game.ts takes
it once, right after `addSolids` and `new Barrow` and before the save is
read, with the gold door still shut (its collider is a progress switch).
The player's and the actors' capsules are left out by group
(`Physics.stampView`).

The rule:

- **Change the world and the stamp changes by itself.** Nobody bumps it.
  A save written in another world keeps all its progress; its place is
  kept only where the land round it is the same (see "A world that
  changed"), else dropped (`logic.load`) and the rider wakes at the camp fire (the
  road in, before the first quest is done).
- **Change the save's shape and bump `SAVE_VERSION`** in logic.ts, then
  either migrate the old shape in `load()` or let it be dropped. A save
  of an older version is removed, never half-loaded. A save of a NEWER
  version (an older cached build on the shared origin) is left alone:
  not loaded (no Continue), not removed by load, a new game or
  `clearOwnSaves`, and `save()` refuses to write over it.

The graphics tier sets tree density, so each tier builds a different
forest (trees and boulders) and has its own stamp. The tier flips with
the zoom or the monitor when it is on Auto, so the save also carries a
**core stamp**: the same world without the flora colliders (added with
user `FLORA`, `Physics.stamp(_, true)`). A save whose stamp differs but
whose core matches keeps its place (`logic.samePlace`); the load puts
it on open ground in the forest it finds, beside a tree that grew there
(511 of 57,007 spots at medium, 393 at low, each moved under 3 m). The
pause panel says so under Graphics.

## A world that changed

A stamp says the world changed, not where. A butt made solid, a slab
moved or a boulder grown changes both stamps (00ba803 did, with the
butts), yet the land under a save is the same. So a save whose stamps
both differ still keeps its place when **the land round it** is the
land it was written on (`logic.load`, `sameLand`):

- The terrain heightfield is cut into tiles of 31 m (20 x 20), each with
  its own hash (`landTiles`, `landNear` in `src/core/world-stamp.ts`).
  A place is judged by every tile within 12 m of it (the 10 m a load
  may nudge him, and his reach).
- Every save carries the land round its place (`where.land`, written by
  `Game.notePlace`). A save the players' builds wrote has none: its
  core stamp names the shipped build's land, kept whole in
  `src/game/shipped-lands.ts` (made by `tools/saves/land-table.ts` off
  that build's tree). Ship 0 (9613381) and ship 1 (56de194) share one
  core and one line.
- A kept place goes through `resumeAt` like any other: inside a solid
  that is new there, he wakes on the nearest open ground within 10 m;
  none, the camp fire.
- A raised ridge or a cut bank near the place, or a save from no build
  that is known, sends him home as before. Since ship 1 the land changed
  in 9 tiles (x -62..31, z 124..248): of 3,636 open
  8 m grid spots a ship-1 save could hold, 3,416 keep their place and
  220 go home (tests/world-save.test.ts).

When a build that players have reaches them, add its line to
`shipped-lands.ts` only if its saves carry no `where.land` (every build
from this one on writes it, so none should).

## Loading

1. On boot, before anything reads a save, `nukeLegacySaves` removes
   `nalati.save.v1` (the old raw-position save). Everyone starts clean
   once, and the title shows no stale Continue.
2. `logic.load()` checks everything (`src/game/saves.ts`): finite
   numbers in range, known item, quest, activity and place ids (unknown
   ones dropped), medal and buff enums, quest steps that exist. It never
   throws on any JSON.
3. The place (`resumeAt` in `src/play/safe-ground.ts`) must be open
   ground: finite, inside the map, the rider's capsule overlapping no
   solid, footing within a short drop, not steeper than the controller
   climbs, water no deeper than 1 m. Otherwise the nearest open ground
   within 10 m, else the camp fire.
4. `save()` never writes a spot that is not open ground with the feet on
   it (`placeToSave`): up on a boulder or a cart, in a crease or in deep
   water, the last safe spot is written instead.

## Every teleport goes through open ground

One check judges every spot (`openAt`, `buriedAt` in
`src/play/safe-ground.ts`): the slim capsule against the solids, a feet
ball (r 0.2, 0.25 m up, inside the capsule, so an overlap is a real
penetration), the inside test for closed STATIC trimeshes
(`src/core/unstuck.ts` insideMesh, per-mesh ray parity: Rapier sees only
a mesh's surface; the barrow's hollow shell is left out, its rooms are
inside it), and feet more than 0.3 m under the land (a capsule never
sees a heightfield). It is used on load, save, the last safe spot,
every rescue, the dismount and throw (`stepDownAt`), both respawns,
`placeRider` (race and kokpar starts) and `travel` (`Game.settle`).
Tests assert every designed spot at the exact height it is teleported
to.

## Unstuck

`src/play/unstuck.ts` watches the rider's body every live frame and puts
him on the nearest open ground he can reach (else, wedged, the spot he
last stood on; else his last safe spot; else home):

| State | When |
| --- | --- |
| buried | capsule inside a solid it collides with, 0.5 s |
| wedged | stick pushed, not moving, no footing, 0.5 s |
| crease / V-notch | not standing, not falling, 0.75 s |
| water | in over the head, no headway, 3 s |
| out of bounds | past the edge walls (last safe spot) |
| fell through | 1.5 m under the heightfield, or y < -80 |
| NaN | position or velocity not finite (home) |
| trapped | no progress: see below |

**No-progress watch** (`NoProgressWatch`, `src/core/unstuck.ts`, the
same file in every room). It does not look at the geometry: on foot,
pushed 1.5 s within 0.2 m, with dead pushes at least 135 degrees apart
(one way, then back) or a dead jump, is a trap. A wall, a fence or a
corner lets the rider go some other way, so pushing into one for any
time never moves him (tested 10 s, both ways into a corner, jumping).
A spot he is pushing from and going nowhere is `suspect`: never kept as
safe, never saved. The rescue looks at least 1.2 m out.

**Reach.** A rescue target is accepted only when lines at the knees and
the chest from the rider to it cross no solid but the ones he is in
(within 0.9 m no line is needed): never over a wall, through a door or
into a closed shell. The button uses the same test.

**Last safe spot.** A spot becomes safe only once he walks 0.5 m off it
(a trap is never left, so never kept). Every teleport, travel, revive
and rescue clears it.

**Rides.** A rescue or a travel during the bronc ride ends the ride
quietly (`leaveRide` -> `Riding.releaseBronc`: no throw, no hurt, no
try counted; the stallion circles back) and clears `player.bronc`, so
the watch, off while the stallion carries him, is on again.

The last safe spot is only recorded on open ground with the feet on it.
The pause panel has an **Unstuck** button: nearest open ground (at least
2 m off if the rider already stands on some); pressed again within 5 s,
back to the camp fire (outside the barrow door when below ground).

Tests: `tests/saves.test.ts`, `tests/world-save.test.ts` (every respawn
open at every tier and at its exact height, stamp deterministic, core
stamp the same at every tier), `tests/unstuck.test.ts` (the cage, the
lid, the wall, the walled yard, the closed mesh, sunk feet, the
dismount, the race starts), `tests/riding.test.ts` (the bronc
release).

## Audit (2026-12-08)

- Shipped V1 pins cfeb6df .. 85e5194 never changed the save schema; the
  world changed once (cfeb6df -> 2cbb631: the Lotus Ledge goat track and
  its cairn, trees cleared from the Sky Circuit). Of 56,980 open 2 m grid
  spots in the first pin, 1 was buried and 12 steep in today's world.
- The real holes were in every build: the save kept x/z and put the rider
  at ground height, so standing on a boulder or a cart and reloading put
  him inside it (10 of 254 boulders and 15 of 181 props held him for good
  after 16 s of pushing every way); a graphics tier change moves the
  forest (400 to 630 of ~57,000 open grid spots become buried); a
  malformed save (`bag: null`, a quest without counts) threw at boot;
  and "New journey" called `localStorage.clear()`, wiping every other
  room's saves on the shared origin.
