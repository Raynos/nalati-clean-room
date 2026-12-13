# The trees, pass 2

Built on 9047550 plus this pass's files, shot 2026-12-13 with
`node tools/look/shoot-cameras.mjs docs/look/cameras/trees.json`
(the six cameras of pass 1, ../README.md) and six frames from the
zone's own places.

- [hero.jpg](hero.jpg): the ford's poplars at noon, the corner, the
  camp, the rim's spruce, the lake shore, and the ford at 18:30
- [noon.jpg](noon.jpg), [evening.jpg](evening.jpg): the six cameras
- [phone-noon.jpg](phone-noon.jpg): the same on the phone tier
- [before-noon.jpg](before-noon.jpg),
  [before-evening.jpg](before-evening.jpg): each camera before the pass
  on the left and after it on the right

## What the pass did

Jake's complaint was that the trees are far too thin, and the look he
picked has full trees on thick trunks with dense clumps of leaf.

| Tree     | Before               | After                      |
|----------|----------------------|----------------------------|
| Poplar   | 6.5 to 9 m crown     | 12 to 13 m crown on 16 m   |
| Poplar   | bole 0.9 m through   | 1.2 to 1.3 m, fluted       |
| Elm      | 15 m crown           | 20 m crown, bole 1.9 m     |
| Spruce   | 4.3 to 5.4 m crown   | 5.4 to 6.0 m crown         |
| Spruce   | bole 0.7 m through   | 0.9 to 1.0 m               |

A broadleaf's leaves stand in clumps at the ends of its branches and
limbs. Each clump has its own normals and its own shade, so it is lit
on top and dark beneath, and the limbs show between clumps. A spruce's
boughs taper to a point and droop; what hangs under a bough is in its
shade; the upper boughs carry a fin of needles and no curtains.

## Cost

| File           | Before   | After  |
|----------------|----------|--------|
| trees-near.bin | 1,314 KB | 998 KB |
| trees-mid.bin  | 193 KB   | 210 KB |
| trees-far.bin  | 12 KB    | 11 KB  |

The maps are the same sizes; nothing new is fetched or compiled.
Phone tier at the zone's 17 cameras, both hours: 70 to 193 draws,
751k to 1,295k triangles (the flora at most 81 draws and 292k).

## Not right yet

- Near, a poplar's sprays are flat fans of small leaves; the picked
  look has rounder, thicker masses.
- A spruce's lower branchlets still hang in squares at 30 to 90 m.
- A bole is thicker than the solid a rider is stopped by, by about
  0.15 m.
- With the lens in a spruce, a bough dissolves as a grey ghost (S1).
- The evening's shafts show a diagonal grain on grass in shade.
