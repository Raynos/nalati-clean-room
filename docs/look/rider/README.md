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

- `public/bodies/rider.glb`: 27,938 triangles (the lead's budget for the
  player's rider alone is 28,000; `tests/bodies.test.ts` holds everyone else
  to 14,000), 66 joints. The first eighteen are V1's, in V1's order and at
  V1's places, so the game's animator and the figure he follows move him
  joint for joint. No joint is turned at rest.
- `public/bodies/rider/<kind>_{base,normal,orm}.webp`: his maps, 1024 px
  (the eye's 512 px), for skin, cloth, hair and eye, and the cloth's colour
  again for each of five coats (`cloth_base.<coat>.webp`). 0.9 MB together;
  the body and its maps are 1.9 MB, fetched only when he is put in the cast.
- `src/actors/figure-material.ts`: the zone's one light
  (`src/gfx/light.ts`, `docs/look/LIGHT.md`) fed by his maps, a kind a
  material: cloth, skin, hair (alpha is coverage), eye, and `wet`, the
  cornea. A person's own terms come after the light: red in skin's shade
  and at the edge of the key, the sun through an ear, a rim against the
  sun, a strand's highlight, the eye in its socket and its glint. He
  keeps his maps under the hand for now (the lead's call).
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

## The face pass (2026-12-13)

![his face at 1 m, in side and back light, at 3 m, and beside the Pine Hollow hunter](face.jpg)

The road is the one Jake named: real proportions, a painted finish, strong
light. The board is shot in the game on the turntable's stage (10:30, clear
sky): 1 m through the talk camera's lens; the lens brought round him so the
sun is at his side and then behind him; 3 m on the phone's wide frame, and
its middle three times over; and his face beside the Pine Hollow hunter's.

Borrowed from Pine Hollow (techniques and measured values, no code; the list
is in `docs/DECISIONS.md`): skin brought toward its own rose-grey, shade in
skin red and never grey, painted nostrils, a dark lash line, whites held
under white with a dark iris and a small hard glint, and its proportions as a
check on the sculpt.

- Sculpt: a wider jaw and chin, a fuller cheek under the eye, a broader foot
  to the nose (the crease beside it is gone), lips that overlap at rest (the
  white line between them was teeth), brows a little higher, and the hat's
  fur lifted off the brow.
- Eyes: the lining under the upper lid's edge is the dark lash line; the
  whites are a warm grey and the iris dark brown; the cornea's glint is small
  and hard. Past 1.4 m the cornea's reflections fade and the ball darkens, so
  at play distance an eye is a dark mark and not a pale one.
- Lids shut: the lid's skin is drawn out of the fold under the brow by one
  bone. The bake marks that skin, and the shader lets go of the fold's baked
  shade and takes the ball's normal as far as the lid is down. A shut eye is
  a closed lid with its lashes, not a dark lens.
- Skin: 30 % toward its own rose-grey, with the forehead paler, the cheeks
  and nose ruddier and the jaw and temples cooler. Under the nose the bake
  keeps the mesh's own turn, with no shade and no gloss, and the nostrils are
  two small painted openings. The skin takes a warm bounce from his own coat
  on what faces down.
- Light: on the zone's one light. In side light he has a warm key, a red
  join and a quiet shade; with the sun behind him the face is in a grey-brown
  shade with lit ears.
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
  his sabre, bow and quiver on him. A coat bought and put on is on him: the
  cloth's colour map is swapped for the one painted for that coat
  (`SkinBody.wear`; white felt, blue quilted, brown lamellar, snow, bronze
  and gold). The coat check reads the map's file and passes on a build of
  this tree; `tools/gate/expected-red.json` still lists it (the lead's file).
  A fresh save starts in the white felt coat, so the everyday rider is white
  until he buys the blue.
- The face, after its pass: with the sun behind him there is little rim on
  the cheek and jaw (the hat shades them); a thin outline shows round the
  shut lid at 0.4 m; the zone light's sky edge is a cool line along the
  temple and jaw in front light.
- One level of detail is ported. The room has a 13,772 and a 6,135 triangle
  level for anyone else who wears his build.
