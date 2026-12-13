# The trees, pass 1

Build 9c3d935, shot 2026-12-13 with
`node tools/look/shoot-cameras.mjs docs/look/cameras/trees.json`.
Six cameras: a river poplar and a spruce from the player's eye at 2 m
and at 15 m, and two vistas. Noon (1300) and evening (1830) on a desktop
(the high level, 2560 x 1440), noon on a phone (the phone tier, 402 x 874
at 2). Clear weather; the rider and the HUD are hidden.

- [noon.jpg](noon.jpg), [evening.jpg](evening.jpg): the six cameras
- [phone-noon.jpg](phone-noon.jpg): the same on the phone tier
- [before-noon.jpg](before-noon.jpg),
  [before-evening.jpg](before-evening.jpg),
  [before-phone-noon.jpg](before-phone-noon.jpg): each camera before the
  pass on the left and after it on the right
- [window.jpg](window.jpg): a spruce between the lens and the rider. Left,
  the old window, 2 to 3 m wide. Right, the one the horse and the beasts
  also open: a cone his own size, 0.6 m wide and 0.9 m tall where he is
  (dcccbf5). It is shot in play, since a staged shot opens none.

| Camera | Where                           | Looks                    |
|--------|---------------------------------|--------------------------|
| T1     | 2 m south of a river poplar     | up its bole to the crown |
| U1     | 15 m south of the same poplar   | at the whole tree        |
| V1     | The fold north of the river     | south to the poplars     |
| S1     | 2 m west of a spruce            | up under its boughs      |
| R1     | 15 m west of the same spruce    | at the whole tree        |
| W1     | The Panlong Road                | north to the spruce wood |

## What the pass did

Every tree in the zone was rebuilt in Blender by script (tools/flora/):
the river's poplars, the Wishing Elm, Schrenk's spruce and the far
stands. A poplar is a crown 6.5 to 9 m across on a 16 m tree, on a
furrowed bole near a metre through, with limbs showing where the crown
opens. A spruce is a narrow spire of thirty whorls of hanging boughs
with a clothed leader. Each tree has three levels, and the far one is a
picture of the near one. A spruce 30 m off and beyond is that picture on
three crossed cards, with crossed curtains of hanging branchlets standing
out of it (9c3d935). src/world/trees.ts draws them through the zone's
one light.

## Read the before sheets with this in mind

The "before" frames were shot earlier the same day, before the ground,
water, grass and bush passes landed. So the grass, the river and the
bushes differ between the two sides as well as the trees.

## What is not right yet

- The bark reads as a drawing: dark lines round pale plates. Real poplar
  bark has less contrast and finer fissures.
- A spruce's point, 30 m off and beyond, is one feathered bough stood on
  end. It reads as a point of needles there. A real leader is a bare
  spike over short up-turned boughs.
- The middle spruce shows a dark slot here and there, where the heart of
  the tree is seen between its curtains.
- A near spruce's sides are still tier on tier of one curtain, though
  its boughs are now of unequal reach (the zone board's 04-rim).
- Shade inside a crown is blue-grey more than green. The light's fill is
  the sky's; the post pass sets the balance of key and fill.
- V1 has a bole across its middle. The camera is where it was before
  the pass and the poplar that stands there is now thick.
- There is no willow and no birch yet. The river's trees are poplars and
  the one elm.
- The evening frames look at the trees' shade side and read dark.

## Judged against

Real photographs of Schrenk spruce in the Tian Shan and of poplars, kept
in the reference pack outside the repository (`refs/nalati/`, rows
`tianshan-spruce-*` and `poplar-*` in its index). Reference media is
never committed, so the sheets that set these frames beside the
photographs are in the side folder:
`nalati-side/look-boards/trees-pass1/vs-photos-noon.jpg` and
`vs-photos-evening.jpg`.

## What it costs

Measured on the phone proxy (402 x 874 at 2, the processor slowed four
times) at six tree-heavy places, against main before the pass:

| Place              | Triangles, before | After  | Draws  |
|--------------------|------------------:|-------:|-------:|
| River poplars      | 1,618k            | 1,200k | +8     |
| The corner         | 1,714k            | 1,214k | +8     |
| Spruce by the road | 1,153k            | 1,354k | -2     |
| In the spruce      | 1,367k            | 1,493k | +3     |
| The elm            | 1,525k            | 1,201k | +6     |
| The camp           | 1,814k            | 1,317k | +10    |

The frame was 16.7 ms at all six, before and after: this machine's
graphics are far past a phone's, so that says little. A real phone is
not measured.

The second spruce build (9c3d935) was measured the same way against the
main of its hour, which by then drew more of other things. Spruce by the
road went from 1,575k to 1,446k triangles and in the spruce from 1,694k
to 1,575k. The other four rose by 6k to 13k. Draw calls did not change.

The title waits for 244 KB more on a phone (the far level and half-size
colour maps). The middle and near levels (1.5 MB) come after it. A
phone's maps come to about 19 MB of page memory by the budget's
arithmetic (docs/FEEL.md); the build has one shader program fewer than
before the pass.
