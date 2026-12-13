# The rider, built in Blender by script

The player's rider is no longer the body built in code by
`tools/bodies/human.mjs`. He is built in the rider's clean room
(`~/projects/game-demos/nalati-rider-clean-room`, round 6) by its own bpy and
numpy scripts: no generated mesh, no image-to-3D, no downloaded model. This is
the first port; the room keeps improving him and ports again.

![the rider in the game](board.jpg)

The board, top to bottom: on foot at 2.6 m (turned on the spot, and two moments
of a walk); in the saddle of the lent mare at 3.6 m (standing and walking); the
talk camera's shot of him; his head at 0.8 m through the talk camera's lens.
All shot in the game on the turntable's stage (10:30, clear sky), from a build
of this checkout, by

    node tools/bodies/person-board.mjs --url <a served build> --session <name>

## What is in the game

- `public/bodies/rider.glb`: 27,810 triangles (the lead's budget for the
  player's rider alone is 28,000; `tests/bodies.test.ts` holds everyone else
  to 14,000), 66 joints. The first eighteen are V1's, in V1's order and at
  V1's places, so the game's animator and the figure he follows move him
  joint for joint. No joint is turned at rest.
- `public/bodies/rider/<kind>_{base,normal,orm}.webp`: his maps, 1024 px
  (the eye's 512 px), for skin, cloth, hair and eye. 0.6 MB together; the
  body and its maps are 1.7 MB, fetched only when he is put in the cast.
- `src/actors/figure-material.ts`: the body material's light (lit and shade
  with a soft join, the sky's fill, the warm join on skin, the rim, one
  accent, the eye) fed by maps in place of vertex colours, a kind a
  material: cloth, skin, hair (alpha is coverage), eye, and `wet`, the
  cornea. He keeps his maps under the hand for now (the lead's call).
- `src/actors/skin-body.ts` draws a body whose file says `maps` a kind at a
  time; every other body is drawn as before.
- `src/actors/figure.ts` reads from the file how far his lids and jaw turn
  and shares the game's two finger joints out to his own (each finger has
  three joints of its own; `fing1` and `fing2` are still found by name).

## Porting him again

In the room: `tools/build.sh rider 2048`, then

    node tools/port.mjs rider ~/projects/game-demos/nalati-clean-room

It writes the GLB with the skin's joints in the game's order and what the
game must know in `asset.extras.body`, and the maps as WebP.
`node tools/bodies/make.mjs` with no names leaves him be; naming `rider`
writes the old body built in code over him.

## Known gaps (2026-12-13)

- The room's own verdict on round 6: closer, not yet beside the references
  at 2 m. Front-on the face is too smooth, the shade under the jaw goes
  blue in the game's sky fill, and the coat's folds are slight.
- Following the player (`Cast.person(..., { follow })`) he walks and swings
  as the player does, and was looked at so. Not looked at: a weapon in his
  fist (the fresh save has none; the game hangs it from the followed
  figure's own hand joint, which is where his hand is).
- One level of detail is ported. The room has a 13,772 and a 6,135 triangle
  level for anyone else who wears his build.
