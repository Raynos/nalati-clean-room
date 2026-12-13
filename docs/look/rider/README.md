# The rider, built in Blender by script

The player's rider is no longer the body built in code by
`tools/bodies/human.mjs`. He is built in the rider's clean room
(`~/projects/game-demos/nalati-rider-clean-room`, round 6) by its own bpy and
numpy scripts: no generated mesh, no image-to-3D, no downloaded model. This is
the first port; the room keeps improving him and ports again.

![the rider in the game](board.jpg)

The board (after the face pass below), top to bottom: on foot at 2.6 m (turned on the spot, and two moments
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

## The face pass (2026-12-13, one pass)

![his moods](moods.jpg)

- The mouth: the lower lip rolls out over a shelf with the chin's pad under
  the groove, the upper lip has its middle, the corners sit in a pit, and
  the upper lip has its groove and ridges.
- The lids are thicker and keep the sun as well as the sky off the ball's
  edges, so the eye sits in its socket front-on.
- A fold runs from the nose's wing toward the mouth's corner, a trough under
  the eye, and the two sides of his face differ a little (a brow, the lean
  of the nose, a corner of the mouth, the jaw).
- Skin that faces down takes warm light from his coat and the ground in
  place of the sky's fill, and the edge found in shade on skin is his own
  warm: the blue under the jaw is gone.
- Under the jaw the floor of the mouth runs back to the throat, so the jaw
  to the neck is a turn. A shadow still lies under the jaw in front light.
- Smile and speech are still by bones (the game's reader has no shape keys).

## What he carries (2026-12-13)

![his sabre, bow and quiver, on foot and in the saddle](gear.jpg)

Jake saw him from behind in play and read two bows and a sabre in his
hand: V1 slung the bare bow across his back with the quiver over its
middle, and hung naked steel at his right hand. Now, as a steppe rider
carried them (`src/actors/humanoid.ts`, meshes in `src/actors/gear.ts`):

- the sabre in a leather scabbard with brass bands, slung from the sash
  on his left hip, hilt forward for a draw across the body; the scabbard
  stays at the hip when the sabre is out;
- the bow in its case (a saadak) behind that hip, the lower limb in the
  case, the grip and the upper limb behind his left arm;
- the quiver at his right hip, behind his hand;
- nothing on his back but his braid (a spear or a javelin still goes
  there).

In the saddle the animator turns each about where it hangs: the scabbard
lies along her flank, the case and the quiver along his thighs. Every V1
figure carries its gear the same way (raiders, guards). The bow in hand
is the game's first-person view, so the board has no third-person draw.

## Known gaps (2026-12-13)

- He is the everyday player (`src/main.ts` asks the cast to wear him), with
  his sabre, bow and quiver on him. A bought coat still does not change
  him: the coat check stays an expected red.
- Front-on in flat light the face is still smooth; lids shut show a dark
  band of lash roots; the nostrils read heavy.
- One level of detail is ported. The room has a 13,772 and a 6,135 triangle
  level for anyone else who wears his build.
