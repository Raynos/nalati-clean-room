# The people's faces

Jake's words: "fix NPCs, faces are absolute trash". This folder holds the
boards each face is judged by, and a note per person.

![everyone side by side](all.jpg)

Each row is a person: his head from 0.8 m (front, three-quarter, side),
half of him from 2 m, and the talk camera's shot of him.

| Person | Board | Note |
|---|---|---|
| the rider | `rider/` | [rider/NOTE.md](rider/NOTE.md) |
| Marat | `marat/` | [marat/NOTE.md](marat/NOTE.md) |
| the far-bank rider | `far-rider/` | [far-rider/NOTE.md](far-rider/NOTE.md) |

## How the boards are made

`node tools/bodies/faces.mjs --build <a built game>` shoots them. Every
board is the built game itself, drawing the person on the turntable's
stage: the game's own flat ground and light at 10:30 under a clear sky,
with every other body hidden. The lens is the talk camera's (30 degrees)
for every shot. The person is turned, not the lens. No frame is V1's.

The talk shot uses the talk camera's own place and aim
(`src/play/talkcam.ts`: 3.3 m back, 0.85 m aside, 1.6 m up, looking 1.3 m
over his feet). It is staged, not taken from a conversation: the game has
no conversation with the rider or the far-bank rider, and the valley's
Marat still wears V1's head.

## How a face is made

`tools/bodies/head.mjs` grows the head and neck in code as one skin.

- The skin is a field: a skull, the face in level sections cut by a
  plane under the jaw, a neck, and the forms worked in (brow, sockets,
  cheekbones, nose, lips, chin, folds, lids). A grid of rays samples it.
  Each vertex takes its normal from the field, so there are no facets
  and no seam at the neck.
- A person is a list of numbers over one base face (`FACES`): jaw and
  chin, cheekbones, brow, nose, eyes, lips, neck, age, colour.
- Separate parts: the eyes (a ball each, with a dark iris), the lids (a
  ring of skin about each opening), the brows, the ears, the mouth's
  inside and teeth, the hair, the beard and moustache.
- Colour is painted per vertex from the same field: ruddy cheeks, lips,
  the shade of what is shut in, a beard's shadow, weathering, age spots.

`node tools/bodies/peek.mjs <name> --head` draws a head without the game,
for working on its shape.

## How a face moves

Nine bones beyond V1's eighteen: `jaw`, `lid`, `lidLow`, `eyeL`, `eyeR`,
`browL`, `browR`, `cornerL`, `cornerR`. `src/actors/figure.ts` moves them.

- He blinks, and his lids follow his eyes up and down.
- His eyes and then his head turn to what he looks at.
- Speaking drops the jaw in syllables and phrases, and draws the mouth's
  corners in and out.
- Four moods: calm, warm, stern, worried (the brows, the corners, the
  lower lids).
- The eye holds a little of the sky and one catch of light
  (`src/actors/body-material.ts`).

## Triangles and bones

| Person | Triangles | Bones |
|---|---|---|
| the rider | 13,311 | 38 |
| Marat | 13,169 | 36 |
| the far-bank rider | 13,377 | 35 |

The cap is 14,000 a body (`tests/bodies.test.ts`).

## Still V1

The valley's thirteen named people (`src/play/people.ts`) still wear V1's
heads and bodies. They are the next step.
