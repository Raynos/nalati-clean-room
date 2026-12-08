# Saves

How Nalati keeps a journey between visits, and why a save can never
again stand the rider inside a rock.

## What is saved

One localStorage key, `nalati.save.v2`, holding
`{ v: SAVE_VERSION, world: <stamp>, savedAt, state }`:

- `state` is the rules' progress (`src/game/logic.ts` SaveState): level,
  xp, tenge, bag, gear, buffs, quests, completions, flags, places
  found, pickups, medals, bests, the board, vendor stock, happenings,
  kills, play time, and `blobs`.
- `blobs.where` is the one place: `{ x, z, yaw, hour, hp }` on the
  surface. y is never saved; it is the ground's. Below ground the save
  writes the spot outside the barrow door instead.
- Other blobs: the horse's name, the eagle's marks, the vistas viewed.
- No mount, race, fight or barrow room is saved: a load always starts on
  foot, on the surface, the horse beside you.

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
  A save written in another world keeps all its progress, but its place
  is dropped (`logic.load`) and the rider wakes at the camp fire (the
  road in, before the first quest is done).
- **Change the save's shape and bump `SAVE_VERSION`** in logic.ts, then
  either migrate the old shape in `load()` or let it be dropped. A save
  of any other version is removed, never half-loaded.

The graphics tier sets tree density, so each tier builds a different
forest and has its own stamp: after a tier change the next load wakes
at the camp fire rather than risk a trunk where the rider stood.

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

## Unstuck

`src/play/unstuck.ts` watches the rider's body every live frame and puts
him on the nearest open ground (else his last safe spot, else home):

| State | When |
| --- | --- |
| buried | capsule inside a solid it collides with, 0.5 s |
| wedged | stick pushed, not moving, no footing, 0.5 s |
| crease / V-notch | not standing, not falling, 0.75 s |
| water | in over the head, no headway, 3 s |
| out of bounds | past the edge walls (last safe spot) |
| fell through | 1.5 m under the heightfield, or y < -80 |
| NaN | position or velocity not finite (home) |

The last safe spot is only recorded on open ground with the feet on it.
The pause panel has an **Unstuck** button: nearest open ground (at least
2 m off if the rider already stands on some); pressed again within 5 s,
back to the camp fire (outside the barrow door when below ground).

Tests: `tests/saves.test.ts`, `tests/world-save.test.ts` (every respawn
open at every tier, stamp deterministic), `tests/unstuck.test.ts`.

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
