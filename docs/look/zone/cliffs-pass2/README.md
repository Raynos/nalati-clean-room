# Zone board: cliffs, pass 2 (slabs)

Build 7e9b8d0 with the reworked cliff walls (tools/rocks/blender/rocks.py,
public/rocks/cliffs.bin and rocks-near.bin, the crack moss in
src/world/rocks.ts). Four cameras: 09-cliff and the three Veil views of
pass 1 (v1-veil-close, v2-veil-wide, v3-bigface), at noon and 18:30, on
the desktop and the phone tier. Shot by `tools/look/zone-board.mjs` with
a camera file of those four.

- `desktop-*.jpg`, `phone-*.jpg`: the sheets.
- `before-after.jpg`: HEAD's walls left, these right. Top, v3-bigface on
  the desktop; then v2-veil-wide; the bottom row the phone's v3-bigface
  and v2-veil-wide.
- `before-after-09.jpg`: 09-cliff on the desktop, the same way round.

Why: in docs/look/beasts/deer-band.jpg the face behind the deer showed
every block as hard triangular facets, like low-poly tiles.

What changed:

- Fewer and larger slabs: beds 0.9-3.0 m (were 0.4-2.4), two or three
  joints a wall (were three to five), joints open or nearly shut, ragged
  bed ends that interlock with the next wall, deeper weathering.
- One normal a place at every level, gathered from the full build over
  0.22 m (near) to 2.4 m (the phone's lite): no decimation facets.
- The coarse levels (mid, far, lite) are smoothed over metres before they
  are decimated, so they are bowed faces, not spikes that cast triangles.
- Each slab its own tone about its bed's; moss and dark lichen in the
  joints and under the ledges, where the sky barely reaches.
- A wall's own sides and top go back 0.6 m into the hill.

Cost, the frame bench, two rounds each, proxy: phone triangles at
09-cliff 1.19 M to 1.21 M, v2-veil-wide 1.09 M to 1.11 M, v3-bigface
1.14 M to 1.15 M; draws the same; times within the noise. The phone's
lite wall is 69-90 triangles (was 56).

For the Fable lane to judge. Left open: the desktop's big face reads as
weathered rock with runnels, but its walls can still be told apart at
60 m; the phone's far faces are smooth and quiet.
