# Zone board: light-pass1

Build 94c09d5, shot 2026-12-13 by `node tools/look/zone-board.mjs light-pass1`.
17 fixed cameras (docs/look/cameras/zone.json) at noon (1300) and in
the evening (1830): on a desktop (the high level, 2560 x 1440) and on
a phone (the phone tier, 402 x 874 at 2). Clear weather; the rider and the
HUD are hidden. A camera with a beast in it has that beast placed for it.

- [desktop-noon.jpg](desktop-noon.jpg)
- [pairs-desktop-noon.jpg](pairs-desktop-noon.jpg)
- [desktop-evening.jpg](desktop-evening.jpg)
- [pairs-desktop-evening.jpg](pairs-desktop-evening.jpg)
- [phone-noon.jpg](phone-noon.jpg)
- [pairs-phone-noon.jpg](pairs-phone-noon.jpg)
- [phone-evening.jpg](phone-evening.jpg)
- [pairs-phone-evening.jpg](pairs-phone-evening.jpg)

A desktop sheet is 4 across and 5 down, a phone sheet 6 across and
3 down, left to right and then down, in this order:

| #  | Camera            | Where                      | Looks                  |
|----|-------------------|----------------------------|------------------------|
| 1  | 01-camp           | The camp's south edge      | north to the fire      |
| 2  | 02-wolf-meadows   | The Wolf Meadows           | north to the elm       |
| 3  | 03-dragon-road    | The Coiling Dragon road    | up the climb           |
| 4  | 04-rim            | The Rim of the Sky         | south over the valley  |
| 5  | 05-running-ground | The Running Ground         | east to the herd       |
| 6  | 06-corner         | The corner, the south bank | north to the river     |
| 7  | 07-forest-edge    | The Panlong Road           | to the spruce's edge   |
| 8  | 08-lake-shore     | Mirror Tarn's shore        | north-west over it     |
| 9  | 09-cliff          | Under the Veil's cliff     | up to the fall         |
| 10 | 10-far-vista      | West of the Golden Mound   | west to camp and peaks |
| 11 | 11-yurts          | Among the camp's yurts     | north to two of them   |
| 12 | 12-river-reach    | The south ramp at the ford | north over the river   |
| 13 | 13-wolf           | The Wolf Meadows' road     | a wolf at 6 m          |
| 14 | 14-boar           | Heron Marsh's south bank   | a boar at 6 m          |
| 15 | 15-leopard        | The Leopard Crags' shelf,  | a leopard at 6 m       |
| 16 | 16-flock          | The camp's fold            | the camp's flock at 11 |
| 17 | 17-deer           | The meadow under the cliff | a stag of the valley's |

In a pairs sheet the left of each pair is `post-pass2` and the right is
this board.

## This board

The frames were shot on 7d52065 plus this pass's five files, which is
94c09d5's tree but for a comment. [hero.jpg](hero.jpg) is six frames of
the same build from cameras that look toward the light (the zone's
cameras mostly look north, away from it): the ford's poplars, the camp's
board and the Wolf Meadows at 18:30, the meadows and the far vista at
13:00, the rim at 08:00.

Phone tier, every camera at both hours (`shoot-cameras.mjs --cost`):
68 to 176 draws, 744k to 1,333k triangles. The pass adds no draw, no
triangle, no map, no target and no program.

Not right yet: the near spruce is tier on tier and every spruce is too
thin (the trees are the next pass); the far ground is smooth now and has
too little in it; the ranges are plain facets; noon's clouds overhead
are still flat sheets seen from below.
