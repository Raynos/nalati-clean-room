# The people and the animals (order 2.9)

Five new bodies the game draws: the rider, Marat the shepherd, the rider on
the far bank, the sheep and the wolf. Each is built in code (no generated
mesh, no bought mesh), rigged, weighted and moved by the game. Every picture
here is of the V2 build; none is of V1's bodies.

## The boards

Shot by `tools/turntable/turntable.mjs --body cast --variant <name>`: the
same lens (50 degrees, eye at 1.6 m), the same light (10:30, clear) and the
same spot for all five. Each folder has a turntable and a walk-past at 2 m
and at 20 m, a sheet of each, and the turntable's own README.

| Body          | Board                       | Also                      |
|---------------|-----------------------------|---------------------------|
| The rider     | [rider/](rider/)            | `stand/`, `foot/`         |
| Marat         | [marat/](marat/)            |                           |
| Far-bank rider| [far-rider/](far-rider/)    | `stand/`                  |
| The sheep     | [sheep/](sheep/)            | `graze/`, `break/`        |
| The wolf      | [wolf/](wolf/)              | `lie/`, `stalk/`, `run/`  |

The riders are shot in the saddle of the horse's finished body (order
2.7), in that body's own tack: its pad, saddle, girth, stirrups, bridle,
bit and reins. `stand/` is the same rider standing in the stirrups at a
trot; `foot/` is the rider on the ground. `graze/` is the
sheep with her head down, `break/` the sheep at a run. `lie/` and `stalk/`
are the wolf lying and in the crouch of a stalk, `run/` the wolf at a run.

## The clip

[wolf-and-mare.mp4](wolf-and-mare.mp4): ten seconds of the running game
under `?media`, portrait 402 by 874. The rider walks Marat's mare through
tall grass. Her ears turn to the wolf, then her head; then he stands up out
of the grass, looks, and runs. [wolf-and-mare.jpg](wolf-and-mare.jpg) is
ten frames of it and [wolf-and-mare.json](wolf-and-mare.json) says when
each thing happened. Made by `node tools/bodies/clip.mjs`.

The camera is the game's own, held behind her and to her off side at the
nearest the player's own zoom allows. The HUD is hidden so both can be
seen. The stick walks her; the mare's heeding and the wolf's showing are
the cast's own minds, not the clip's.

## How each is made

| Body       | Triangles | Bones | Made by                  |
|------------|-----------|-------|--------------------------|
| Rider      | 9,004     | 34    | `tools/bodies/human.mjs` |
| Marat      | 9,158     | 32    | `tools/bodies/human.mjs` |
| Far rider  | 9,112     | 31    | `tools/bodies/human.mjs` |
| Sheep      | 6,818     | 27    | `tools/bodies/sheep.mjs` |
| Wolf       | 8,014     | 32    | `tools/bodies/wolf.mjs`  |

`node tools/bodies/make.mjs` writes `public/bodies/<name>.glb`: one mesh,
one skin, bones as places only, in the layout of the horse's file. The
shapes are lofted rings (the horse lane's kit, `tools/horse/code/loft.mjs`)
on a skeleton of each body's own. Vertex colour carries the kind of surface
(pelt, wool, skin, hair, eye, dyed cloth, leather, metal), and one
material lights them all as the horse is lit (`src/actors/body-material.ts`).

**The people.** One builder, three people. Each has a face of his own (the
skull's widths, the nose, the sockets, the cheeks and the lips are numbers
in his look), a neck, hands with four fingers and a thumb, eyes that turn
and lids that blink, a jaw, and a hat that names him at a distance: the
rider's fur-banded cap with owl feathers and a braid, Marat's white kalpak,
beard and staff, the far-bank rider's fox-fur hat and moustache. The first
eighteen bones are V1's, in V1's order and at V1's places, so the game's
animator moves the body bone for bone (`src/actors/figure.ts`).

**In the saddle** a person is placed, not posed: his seat on the saddle,
each boot on its stirrup's tread, each hand at its rein, by the limb's own
two joints. One number stands him in the stirrups: the seat leaves the
saddle, the boots stay where they are and the knees take it, and his hands
go forward and up with him.

**The tack** is the horse's own (`src/actors/horse-body.ts`, order 2.7).
The body says where its saddle's top is, where the tread of each iron
hangs and where a seated hand holds its rein, ahead of the pommel; the
rider is placed by those, and the body's reins are run from the bit to
his fists (both to the left one when his right is armed). Order 2.9's
stand-in tack, hung on the horse from outside, is gone.

**The sheep and the wolf** (`src/actors/beast-body.ts`) are handed a place
and a heading and work out the rest: the pace, the stride, where each foot
comes down and stays, the legs' joints, the head, the ears and the tail.
The sheep grazes, walks, trots and runs. The wolf also lies down, crouches
to stalk with his shoulder blades standing above his back, and runs flat.

**The mare's ears** go to what she heeds at once, and her head after, by
her body's own pose (`HorseBody.attend`); the cast only says what she
heeds (`src/play/cast.ts`). With nothing to heed her ears are her own,
flicking as any horse's do.

## The corner's cast

`?cast=corner` stages all of them in the game (`src/play/corner-cast.ts`),
off unless asked for: the rider's new body on the mare in her own tack,
Marat at his fold, twelve sheep, the wolf in his grass and the far-bank
rider on a horse of his own. Each mind is the least that shows what its body can do. The
corner's job is order 2.3's and takes these bodies over.

## What is short

- **No far forms.** Each body has one level of detail. Twelve sheep are
  twelve skinned meshes; what the full cast costs on a phone is not measured.
- **On foot a person's feet are V1's.** The animator's walk does not plant
  them. Only the saddle places boots and hands. Mounting and getting down
  are not animated.
- **Faces are still.** They blink, look, speak and raise a brow. They have
  no expressions.
- **Trim has soft edges.** A coat's trim, a hat's seam and a cuff are
  vertex colour, so their edges blend over one face.
- **Skirts pass through the saddle.** A coat's skirts ride on the thighs
  and are hidden where they meet the horse, not draped over him.
- **The irons do not swing.** A stirrup hangs where the saddle holds it
  and the boot is brought to it; a short rider's seat comes down to reach.
- **Marat carries his staff.** It lifts and tips as he walks; it is not
  set down step by step.
- **The wolf is small on a phone.** Showing at eight metres he is about
  forty pixels tall in portrait. The mare's ears are about twenty.
- **The corner is V1's ground.** The ford, the fold and the corner's tall
  grass are order 2.2's and not built, so the staged cast stands where
  V1's ground happens to be, and the clip is shot in V1's wolf meadow.
- **The run is the least proven pace.** At a run a planted paw is held to
  about a centimetre; at a walk and a trot to the ground.
