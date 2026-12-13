# The horse's walk: the bake-off (order 2.8)

Two candidate walks, route-1 and route-2, on the same horse (Horse A,
the game's body), on the same ground and through the same lens. One
was made from a free, openly licensed motion library and the other
from film. Which is which is not written here or anywhere in the
repo, so whoever judges the walks doesn't know.

Each walk is in the running game, under hand P (the default look).
Open the game with `?walk=1` or `?walk=2` and every horse walks that
way. Without the flag the walk is the gait model's own table, as it
was before the bake-off.

## The clips

| Clip                                         | View                   |
|----------------------------------------------|------------------------|
| [route-1-side.mp4](route-1-side.mp4)         | side-on, 6 s           |
| [route-1-three.mp4](route-1-three.mp4)       | three-quarter, 6 s     |
| [route-2-side.mp4](route-2-side.mp4)         | side-on, 6 s           |
| [route-2-three.mp4](route-2-three.mp4)       | three-quarter, 6 s     |

Shot by `node tools/horse/motion/clip.mjs --walk N --view side|three`
on 2026-12-13, from a build of this checkout (REV 361e4ad plus this
order's changes). Each clip is one take on the media kit's fixed
60 Hz clock, kept at 30 fps. Each clip's `.json` holds the gait
phase, feet down, place and speed of every picture.

- **Ground and light:** the game's own, at 10:30 on a clear day, on
  the dirt track at (160, 0).
- **Pace:** the rider holds the stick a little forward, a steady walk
  of 1.89 m/s.
- **Side-on lens:** square to his left side, 8 m off, at 1.1 m, with
  a 28 degree field of view, on the landscape phone view (874 by 402).
- **Three-quarter lens:** the riding camera itself, carried round him
  135 degrees to his front right, on the portrait phone view (402 by
  874).
- **Screen:** the HUD is hidden.

## The board

[board.html](board.html) sets each clip beside its reference.

- **Side-on:** eight frames of Muybridge's plate 574, a horse walking
  free, side-on (*Animal Locomotion*, 1887). Each frame is matched by
  the picture of our clip where the same hind foot is as far through
  its stride since it came down. The plate's horse faces right and
  ours faces left, so the plate is shown turned round.
- **Three-quarter:** four pictures over one stride, beside a still
  of wild horses walking through sage, and the clip it is from.

Our strips are committed: `route-N-side.jpg` and `route-N-three.jpg`.
The references are never committed. To see them on the board, copy
them from `~/projects/game-demos/nalati-side/refs` into the ignored
`refs/` folder with `node tools/horse/motion/board.mjs --refs`.

| Reference                    | In nalati-side/refs                    |
|------------------------------|----------------------------------------|
| Plate 574, a walk            | muybridge/muybridge-pl574-walk.jpg     |
| Wild horses walking, a still | film/film-wild-25m-walk-sage-01.jpg    |
| The same, the clip           | film/film-wild-25m-walk-sage-clip-01.mp4 |

## How the walks are made

`node tools/horse/motion/make.mjs` makes both candidates:

1. Each route's stride is read into the same form: one stride of the
   soles' height and place, the hoof's turn, the knee's and hock's
   bend, and the trunk's height, pitch and neck.
2. `fit.mjs` puts each stride on our horse in the same way.
3. The two are dealt the numbers 1 and 2 at random.

The gait model keeps its own footfalls (7.1's table: LH 0, LF .25,
RH .5, RF .75, each foot down 0.62 of the stride). From the source
it takes:

- the swing of each foot: the height, the way along, the hoof's turn
  and the knee's or hock's fold;
- the trunk's rise and fall, its pitch, and the nod of the neck.

`tests/horse-walks.test.ts` checks each candidate is what the
scripts make today, and that 7.1's check passes on the body with it:
on the flat and on 15 degree slopes up and down.
