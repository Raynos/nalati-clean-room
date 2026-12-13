# Nalati V2 · Corner look targets · Order 0.6

Five V1 captures at 13:00, HUD off. The built-in image generator edited each original full frame. The targets are 2560 × 1440 JPEGs at quality 90. Each board has the target above the capture, with both halves at 1280 × 720.

## Registration check

Each pair was compared at the same 800 × 450 review size, aligned at the upper left. The tables give approximate visual picks in review pixels, with x increasing rightward and y downward. At this size 2% is 16 px horizontally or 9 px vertically. Bark, grass and distant ridge edges are soft, so a one-pixel difference is approximate. The selected frames showed no added paths, buildings, people or animals. The largest local exception is on D1’s distant skyline.

## A1 · South bank looking north

Selected try **3 of 3**. [Target](A1-target.jpg) · [Comparison board](A1-board.jpg)

Try 1 opened a continuous blue strip across the right bank. Try 2 restored the gravel strip, but the snow tooth near x 70% dropped about 4% of frame height below the top edge. Try 3 brings that tooth back to the top edge and keeps the water behind the right foreground grass. The dirt approach still occludes the bridge deck.

**Prompt anchors.** The thick left poplar meets the grass at (12%,58%). The rightmost of the four large poplars meets the grass at (55.5%,56%). The bridge’s far left pennant pole cap is at (45%,46.5%). The narrow side stream meets the sand at (18%,52%). The central pale summit is at (49.5%,5%).

| Landmark | Capture (x, y) px | Target (x, y) px |
|---|---:|---:|
| Thick left trunk at grass | 98,261 | 96,266 |
| Rightmost large trunk at grass | 444,253 | 443,255 |
| Cap of far left bridge pole | 360,209 | 360,209 |
| Side stream outlet | 144,235 | 144,236 |
| Central snow summit | 396,21 | 397,20 |

<details>
<summary>Exact prompt · try 1</summary>

```text
Edit the single supplied game screenshot directly. Use it as a registered layout plate, like replacing shaders and meshes over the same depth buffer. Preserve this exact lens, perspective, crop, horizon, subject scale, pose, overlap, and screen positions of all major trunks, terrain contours, props and architecture. Do not redesign, reframe, zoom, populate, add paths or buildings, or move the viewpoint to make it more cinematic. Spend the detail budget inside the existing silhouettes.

Nalati, Xinjiang, in summer; a living gouache, painted not photographic; warm low sun and cool sky; shadows that go blue and violet; haze layering the far hills; the snow range pale behind; grass in clumps that share a height, a lean and a colour, with wind in it; finish, weight and life of the best current console games, but the painted style kept.

V1, 13:00. South bank, looking north down the bank to the river. Full-bleed 16:9. HUD off. No people or animals added.

Register these landmarks, measured from the upper left: The thick left poplar meets the grass at (12%,58%). The rightmost of the four large poplars meets the grass at (55.5%,56%). The bridge’s far left pennant pole cap is at (45%,46.5%). The narrow side stream meets the sand at (18%,52%). The central pale summit is at (49.5%,5%). Trace the plate's edges in place before painting. Preserve the silhouette of every visible ridge, the entire waterline, and the exact widths of the existing river, road, bridge and foliage masses. Confine brushwork and material detail to their existing shapes.
```

</details>

<details>
<summary>Exact prompt · try 2</summary>

```text
Edit the single supplied game screenshot directly. Use it as a registered layout plate, like replacing shaders and meshes over the same depth buffer. Preserve this exact lens, perspective, crop, horizon, subject scale, pose, overlap, and screen positions of all major trunks, terrain contours, props and architecture. Do not redesign, reframe, zoom, populate, add paths or buildings, or move the viewpoint to make it more cinematic. Spend the detail budget inside the existing silhouettes.

Nalati, Xinjiang, in summer; a living gouache, painted not photographic; warm low sun and cool sky; shadows that go blue and violet; haze layering the far hills; the snow range pale behind; grass in clumps that share a height, a lean and a colour, with wind in it; finish, weight and life of the best current console games, but the painted style kept.

V1, 13:00. South bank, looking north down the bank to the river. Full-bleed 16:9. HUD off. No people or animals added.

Register these landmarks, measured from the upper left: The thick left poplar meets the grass at (12%,58%). The rightmost of the four large poplars meets the grass at (55.5%,56%). The bridge’s far left pennant pole cap is at (45%,46.5%). The narrow side stream meets the sand at (18%,52%). The central pale summit is at (49.5%,5%). Trace the plate's edges in place before painting. Preserve the silhouette of every visible ridge, the entire waterline, and the exact widths of the existing river, road, bridge and foliage masses. Confine brushwork and material detail to their existing shapes.

At the right grass margin the original rising foreground bank hides the main river. Preserve the broad pale gravel strip behind that grass, including on the right; no new horizontal ribbon of blue water across the vista. Match the reference's clipped mountain peaks at the top edge, and the exact outline of the existing dirt approach. Keep all stream, sand and grass boundaries pixel-locked.
```

</details>

<details>
<summary>Exact prompt · try 3 · selected</summary>

```text
Edit the single supplied game screenshot directly. Use it as a registered layout plate, like replacing shaders and meshes over the same depth buffer. Preserve this exact lens, perspective, crop, horizon, subject scale, pose, overlap, and screen positions of all major trunks, terrain contours, props and architecture. Do not redesign, reframe, zoom, populate, add paths or buildings, or move the viewpoint to make it more cinematic. Spend the detail budget inside the existing silhouettes.

Nalati, Xinjiang, in summer; a living gouache, painted not photographic; warm low sun and cool sky; shadows that go blue and violet; haze layering the far hills; the snow range pale behind; grass in clumps that share a height, a lean and a colour, with wind in it; finish, weight and life of the best current console games, but the painted style kept.

V1, 13:00. South bank, looking north down the bank to the river. Full-bleed 16:9. HUD off. No people or animals added.

Register these landmarks, measured from the upper left: The thick left poplar meets the grass at (12%,58%). The rightmost of the four large poplars meets the grass at (55.5%,56%). The bridge’s far left pennant pole cap is at (45%,46.5%). The narrow side stream meets the sand at (18%,52%). The central pale summit is at (49.5%,5%). Trace the plate's edges in place before painting. Preserve the silhouette of every visible ridge, the entire waterline, and the exact widths of the existing river, road, bridge and foliage masses. Confine brushwork and material detail to their existing shapes.

At the right grass margin the original rising foreground bank hides the main river. Preserve the broad pale gravel strip behind that grass, including on the right; no new horizontal ribbon of blue water across the vista. Match the reference's clipped mountain peaks at the top edge, and the exact outline of the existing dirt approach. Keep all stream, sand and grass boundaries pixel-locked.

Lock the entire jagged sky/land edge to the source pixel for pixel, particularly the tall RIGHT snow range. The snow tooth just right of two-thirds of the frame is cut by the TOP frame edge; another very tall clipped snow group crowds directly beside it. At the far right the original summit also runs out through the top. Keep every summit and saddle, with no compression to fit the summits inside the frame. Retain the thick left trunk's exact termination in the grass and preserve the road margins.
```

</details>

## B1 · Over the ford

Selected try **2 of 2**. [Target](B1-target.jpg) · [Comparison board](B1-board.jpg)

Try 1 kept the bridge and bars, but softened the notch left of the central summit and repainted the green foothill as several distinct ridges. Try 2 keeps the foothill face readable and restores the notch. The faded band is now a solid poplar, with the narrow slice of landscape still visible to its left. Both water channels and the gravel island retain their positions.

**Prompt anchors.** The near trunk spans x 2% to 11.5% at mid-height. The leftmost bridge post meets the far end of the deck at (71.5%,54.5%). The small tributary ends at (23%,52%). The foreground boulder is centered at (67%,82%). The pale central snow peak is at (50%,4%).

| Landmark | Capture (x, y) px | Target (x, y) px |
|---|---:|---:|
| Trunk edges at mid-height | 17–92,225 | 18–91,225 |
| Far bridge post at deck | 570,246 | 571,246 |
| Tributary outlet | 183,235 | 182,235 |
| Foreground boulder center | 533,366 | 533,366 |
| Central snow summit | 402,17 | 402,17 |

<details>
<summary>Exact prompt · try 1</summary>

```text
Edit the single supplied game screenshot directly. Use it as a registered layout plate, like replacing shaders and meshes over the same depth buffer. Preserve this exact lens, perspective, crop, horizon, subject scale, pose, overlap, and screen positions of all major trunks, terrain contours, props and architecture. Do not redesign, reframe, zoom, populate, add paths or buildings, or move the viewpoint to make it more cinematic. Spend the detail budget inside the existing silhouettes.

Nalati, Xinjiang, in summer; a living gouache, painted not photographic; warm low sun and cool sky; shadows that go blue and violet; haze layering the far hills; the snow range pale behind; grass in clumps that share a height, a lean and a colour, with wind in it; finish, weight and life of the best current console games, but the painted style kept.

V1, 13:00. Over the ford. Make the see-through trunk band at left a solid poplar trunk with bark, preserving both edges of the band and the narrow view to its left. Full-bleed 16:9. HUD off. No people or animals added.

Register these landmarks, measured from the upper left: The near trunk spans x 2% to 11.5% at mid-height. The leftmost bridge post meets the far end of the deck at (71.5%,54.5%). The small tributary ends at (23%,52%). The foreground boulder is centered at (67%,82%). The pale central snow peak is at (50%,4%). Trace the plate's edges in place before painting. Preserve the silhouette of every visible ridge, the entire waterline, and the exact widths of the existing river, road, bridge and foliage masses. Confine brushwork and material detail to their existing shapes.
```

</details>

<details>
<summary>Exact prompt · try 2 · selected</summary>

```text
Edit the single supplied game screenshot directly. Use it as a registered layout plate, like replacing shaders and meshes over the same depth buffer. Preserve this exact lens, perspective, crop, horizon, subject scale, pose, overlap, and screen positions of all major trunks, terrain contours, props and architecture. Do not redesign, reframe, zoom, populate, add paths or buildings, or move the viewpoint to make it more cinematic. Spend the detail budget inside the existing silhouettes.

Nalati, Xinjiang, in summer; a living gouache, painted not photographic; warm low sun and cool sky; shadows that go blue and violet; haze layering the far hills; the snow range pale behind; grass in clumps that share a height, a lean and a colour, with wind in it; finish, weight and life of the best current console games, but the painted style kept.

V1, 13:00. Over the ford. Make the see-through trunk band at left a solid poplar trunk with bark, preserving both edges of the band and the narrow view to its left. Full-bleed 16:9. HUD off. No people or animals added.

Register these landmarks, measured from the upper left: The near trunk spans x 2% to 11.5% at mid-height. The leftmost bridge post meets the far end of the deck at (71.5%,54.5%). The small tributary ends at (23%,52%). The foreground boulder is centered at (67%,82%). The pale central snow peak is at (50%,4%). Trace the plate's edges in place before painting. Preserve the silhouette of every visible ridge, the entire waterline, and the exact widths of the existing river, road, bridge and foliage masses. Confine brushwork and material detail to their existing shapes.

Skyline tracing pass: retain the exact full silhouette of the clipped peaks at upper right, the small deep notches beside the center white peak, and the broad gently rolling green foothill face underneath. Paint across these original planes, with the original sky mask, original dark pine belt and valley floor locked pixel-for-pixel. Preserve the wide braided gravel bars and all original water margins. No new peaks or ridges.
```

</details>

## C1 · Fold at the road bend looking south

Selected try **1 of 1**. [Target](C1-target.jpg) · [Comparison board](C1-board.jpg)

Try 1 kept the central trunk in front of the bridge entrance. The near deck corners, the far waterline and the low point of the wooded skyline register. The painted bark widens the left edge of the trunk slightly. The ridge continues to hide the snow range.

**Prompt anchors.** The foreground poplar trunk spans x 51% to 54.7% at mid-height, occluding the far bridge entrance. The near left deck corner is at (63.5%,74.5%) and the near right corner is at (78.5%,74%). The water touches the far bank at (20%,52.5%). The wooded skyline dips at (30%,24%).

| Landmark | Capture (x, y) px | Target (x, y) px |
|---|---:|---:|
| Trunk edges at mid-height | 408–437,225 | 406–437,225 |
| Near left deck corner | 509,335 | 509,336 |
| Near right deck corner | 625,333 | 625,333 |
| Far waterline at x 20% | 160,237 | 160,236 |
| Skyline dip near x 30% | 240,107 | 240,110 |

<details>
<summary>Exact prompt · try 1 · selected</summary>

```text
Edit the single supplied game screenshot directly. Use it as a registered layout plate, like replacing shaders and meshes over the same depth buffer. Preserve this exact lens, perspective, crop, horizon, subject scale, pose, overlap, and screen positions of all major trunks, terrain contours, props and architecture. Do not redesign, reframe, zoom, populate, add paths or buildings, or move the viewpoint to make it more cinematic. Spend the detail budget inside the existing silhouettes.

Nalati, Xinjiang, in summer; a living gouache, painted not photographic; warm low sun and cool sky; shadows that go blue and violet; haze layering the far hills; the snow range pale behind; grass in clumps that share a height, a lean and a colour, with wind in it; finish, weight and life of the best current console games, but the painted style kept.

V1, 13:00. From the fold at the road bend, facing south to the river and bridge. The wooded ridge hides the distant range from this camera. Full-bleed 16:9. HUD off. No people or animals added.

Register these landmarks, measured from the upper left: The foreground poplar trunk spans x 51% to 54.7% at mid-height, occluding the far bridge entrance. The near left deck corner is at (63.5%,74.5%) and the near right corner is at (78.5%,74%). The water touches the far bank at (20%,52.5%). The wooded skyline dips at (30%,24%). Trace the plate's edges in place before painting. Preserve the silhouette of every visible ridge, the entire waterline, and the exact widths of the existing river, road, bridge and foliage masses. Confine brushwork and material detail to their existing shapes.
```

</details>

## D1 · Bridge deck looking upstream

Selected try **1 of 3**. [Target](D1-target.jpg) · [Comparison board](D1-board.jpg)

Try 1 retained the pennants, rails, both bank rocks, the side inlet on the right and the two channels around the gravel bar. A small snow tooth just beyond the right shoulder of the rounded hill rises roughly 11–12 review pixels (about 2.5% of frame height) above the capture near x 66%. Try 2 improved that shoulder but removed the two bank rocks. Try 3 restored the rocks but painted over the right-bank inlet. Try 1 was selected for its intact river geometry. The local skyline difference is the largest residual in the set.

**Prompt anchors.** The left foreground bridge post top is centered at (24.7%,54%). The green pennant tip is at (34.5%,51%). The blue pennant tip is at (79.3%,46.3%). The upstream nose of the long midstream gravel bar is at (65%,48%). The pointed snow peak between the hills is at (72%,15.7%).

| Landmark | Capture (x, y) px | Target (x, y) px |
|---|---:|---:|
| Left bridge post top center | 197,242 | 197,242 |
| Green pennant tip | 276,230 | 276,230 |
| Blue pennant tip | 635,208 | 635,209 |
| Nose of gravel bar | 520,215 | 519,216 |
| Pointed snow peak between hills | 575,71 | 575,75 |

<details>
<summary>Exact prompt · try 1 · selected</summary>

```text
Edit the single supplied game screenshot directly. Use it as a registered layout plate, like replacing shaders and meshes over the same depth buffer. Preserve this exact lens, perspective, crop, horizon, subject scale, pose, overlap, and screen positions of all major trunks, terrain contours, props and architecture. Do not redesign, reframe, zoom, populate, add paths or buildings, or move the viewpoint to make it more cinematic. Spend the detail budget inside the existing silhouettes.

Nalati, Xinjiang, in summer; a living gouache, painted not photographic; warm low sun and cool sky; shadows that go blue and violet; haze layering the far hills; the snow range pale behind; grass in clumps that share a height, a lean and a colour, with wind in it; finish, weight and life of the best current console games, but the painted style kept.

V1, 13:00. On the bridge deck looking west upstream, through the two wooden rails and the very large cropped pennants. Full-bleed 16:9. HUD off. No people or animals added.

Register these landmarks, measured from the upper left: The left foreground bridge post top is centered at (24.7%,54%). The green pennant tip is at (34.5%,51%). The blue pennant tip is at (79.3%,46.3%). The upstream nose of the long midstream gravel bar is at (65%,48%). The pointed snow peak between the hills is at (72%,15.7%). Trace the plate's edges in place before painting. Preserve the silhouette of every visible ridge, the entire waterline, and the exact widths of the existing river, road, bridge and foliage masses. Confine brushwork and material detail to their existing shapes.
```

</details>

<details>
<summary>Exact prompt · try 2</summary>

```text
Edit the single supplied game screenshot directly. Use it as a registered layout plate, like replacing shaders and meshes over the same depth buffer. Preserve this exact lens, perspective, crop, horizon, subject scale, pose, overlap, and screen positions of all major trunks, terrain contours, props and architecture. Do not redesign, reframe, zoom, populate, add paths or buildings, or move the viewpoint to make it more cinematic. Spend the detail budget inside the existing silhouettes.

Nalati, Xinjiang, in summer; a living gouache, painted not photographic; warm low sun and cool sky; shadows that go blue and violet; haze layering the far hills; the snow range pale behind; grass in clumps that share a height, a lean and a colour, with wind in it; finish, weight and life of the best current console games, but the painted style kept.

V1, 13:00. On the bridge deck looking west upstream, through the two wooden rails and the very large cropped pennants. Full-bleed 16:9. HUD off. No people or animals added.

Register these landmarks, measured from the upper left: The left foreground bridge post top is centered at (24.7%,54%). The green pennant tip is at (34.5%,51%). The blue pennant tip is at (79.3%,46.3%). The upstream nose of the long midstream gravel bar is at (65%,48%). The pointed snow peak between the hills is at (72%,15.7%). Trace the plate's edges in place before painting. Preserve the silhouette of every visible ridge, the entire waterline, and the exact widths of the existing river, road, bridge and foliage masses. Confine brushwork and material detail to their existing shapes.

Trace the original hills and sky across the center valley exactly. The smooth green hill right of center meets the actual sky directly along its crest and upper flanks. Never insert another peak behind that hill where the original shows open sky. Keep the tiny pale summits exactly where visible, the original valley opening, the rightmost cropped view through the white flag, and the original poplar outlines. The foreground gravel bar carries flat shingle texture; do not add standalone boulders.
```

</details>

<details>
<summary>Exact prompt · try 3</summary>

```text
Edit the single supplied game screenshot directly. Use it as a registered layout plate, like replacing shaders and meshes over the same depth buffer. Preserve this exact lens, perspective, crop, horizon, subject scale, pose, overlap, and screen positions of all major trunks, terrain contours, props and architecture. Do not redesign, reframe, zoom, populate, add paths or buildings, or move the viewpoint to make it more cinematic. Spend the detail budget inside the existing silhouettes.

Nalati, Xinjiang, in summer; a living gouache, painted not photographic; warm low sun and cool sky; shadows that go blue and violet; haze layering the far hills; the snow range pale behind; grass in clumps that share a height, a lean and a colour, with wind in it; finish, weight and life of the best current console games, but the painted style kept.

V1, 13:00. On the bridge deck looking west upstream, through the two wooden rails and the very large cropped pennants. Full-bleed 16:9. HUD off. No people or animals added.

Register these landmarks, measured from the upper left: The left foreground bridge post top is centered at (24.7%,54%). The green pennant tip is at (34.5%,51%). The blue pennant tip is at (79.3%,46.3%). The upstream nose of the long midstream gravel bar is at (65%,48%). The pointed snow peak between the hills is at (72%,15.7%). Trace the plate's edges in place before painting. Preserve the silhouette of every visible ridge, the entire waterline, and the exact widths of the existing river, road, bridge and foliage masses. Confine brushwork and material detail to their existing shapes.

Trace the original hills and sky across the center valley exactly. The smooth green hill right of center meets the actual sky directly along its crest and upper flanks. Never insert another peak behind that hill where the original shows open sky. Keep the tiny pale summits exactly where visible, the original valley opening, the rightmost cropped view through the white flag, and the original poplar outlines. The foreground gravel bar carries flat shingle texture; do not add standalone boulders.

Preserve BOTH existing bank rocks, including the dark rock tucked under the upper rail at far left and the rock on the bare bank at far right above the rail. The rightmost snowy pointed mountain reaches almost the top edge just left of the right poplar crown. Keep that sliver of snowy peak, and all the original valley contours. Keep the sky visible between distant tree crowns precisely as in the capture. Treat gravel on the bar as painted texture inside the existing outline.
```

</details>

## E1 · Wolf's grass looking east

Selected try **2 of 2**. [Target](E1-target.jpg) · [Comparison board](E1-board.jpg)

Try 1 placed several isolated rocks across the empty lower third of the gravel bank. Try 2 restores the open foreground and keeps the two prominent original rocks, including the clipped one on the right. The left grass edge changes locally with the painted blades. The bridge, river margin and distant hill retain their placement.

**Prompt anchors.** The foremost poplar trunk in the center cluster meets the grass at (54.5%,41%). The left bridge entrance pole meets the deck at (74.7%,45.4%). The near boulder on the left half of the gravel bank is centered at (52.4%,55%). The water meets the gravel bank at the right frame edge at y 51.5%. The rounded high hill behind the pennants crests at (78.5%,21%).

| Landmark | Capture (x, y) px | Target (x, y) px |
|---|---:|---:|
| Foremost central trunk at grass | 436,185 | 436,187 |
| Left bridge pole at deck | 597,204 | 597,204 |
| Boulder center | 419,247 | 419,246 |
| Water meets right edge | 799,231 | 799,232 |
| Rounded hill crest | 627,95 | 631,95 |

<details>
<summary>Exact prompt · try 1</summary>

```text
Edit the single supplied game screenshot directly. Use it as a registered layout plate, like replacing shaders and meshes over the same depth buffer. Preserve this exact lens, perspective, crop, horizon, subject scale, pose, overlap, and screen positions of all major trunks, terrain contours, props and architecture. Do not redesign, reframe, zoom, populate, add paths or buildings, or move the viewpoint to make it more cinematic. Spend the detail budget inside the existing silhouettes.

Nalati, Xinjiang, in summer; a living gouache, painted not photographic; warm low sun and cool sky; shadows that go blue and violet; haze layering the far hills; the snow range pale behind; grass in clumps that share a height, a lean and a colour, with wind in it; finish, weight and life of the best current console games, but the painted style kept.

V1, 13:00. From the wolf's grass looking east to the fold. The broad pale foreground is the existing exposed gravel bank. Full-bleed 16:9. HUD off. No people or animals added.

Register these landmarks, measured from the upper left: The foremost poplar trunk in the center cluster meets the grass at (54.5%,41%). The left bridge entrance pole meets the deck at (74.7%,45.4%). The near boulder on the left half of the gravel bank is centered at (52.4%,55%). The water meets the gravel bank at the right frame edge at y 51.5%. The rounded high hill behind the pennants crests at (78.5%,21%). Trace the plate's edges in place before painting. Preserve the silhouette of every visible ridge, the entire waterline, and the exact widths of the existing river, road, bridge and foliage masses. Confine brushwork and material detail to their existing shapes.
```

</details>

<details>
<summary>Exact prompt · try 2 · selected</summary>

```text
Edit the single supplied game screenshot directly. Use it as a registered layout plate, like replacing shaders and meshes over the same depth buffer. Preserve this exact lens, perspective, crop, horizon, subject scale, pose, overlap, and screen positions of all major trunks, terrain contours, props and architecture. Do not redesign, reframe, zoom, populate, add paths or buildings, or move the viewpoint to make it more cinematic. Spend the detail budget inside the existing silhouettes.

Nalati, Xinjiang, in summer; a living gouache, painted not photographic; warm low sun and cool sky; shadows that go blue and violet; haze layering the far hills; the snow range pale behind; grass in clumps that share a height, a lean and a colour, with wind in it; finish, weight and life of the best current console games, but the painted style kept.

V1, 13:00. From the wolf's grass looking east to the fold. The broad pale foreground is the existing exposed gravel bank. Full-bleed 16:9. HUD off. No people or animals added.

Register these landmarks, measured from the upper left: The foremost poplar trunk in the center cluster meets the grass at (54.5%,41%). The left bridge entrance pole meets the deck at (74.7%,45.4%). The near boulder on the left half of the gravel bank is centered at (52.4%,55%). The water meets the gravel bank at the right frame edge at y 51.5%. The rounded high hill behind the pennants crests at (78.5%,21%). Trace the plate's edges in place before painting. Preserve the silhouette of every visible ridge, the entire waterline, and the exact widths of the existing river, road, bridge and foliage masses. Confine brushwork and material detail to their existing shapes.

Leave the lower third of the frame open as in the supplied screenshot. Render the fine packed gravel texture with flat marks of paint. Do not scatter new individual stones, rocks, foreground props, flowers or plants onto it. Keep the exact two prominent rocks, including the clipped right rock, and only the tiny stones already present near the bridge. Match the grass-to-gravel boundary on the left and keep the existing distant skyline.
```

</details>


## Order 2.10 · B1 and E1 made again from the game's own capture

Order 2.2 cut the ground of the corner and pinned the cameras again. B1's eye
came down 0.84 m onto the ramp, and E1 now stands in the wolf's tall grass, so
the two targets above no longer lay over their captures. Both were made again
on 2026-12-13 by a Codex worker (`codex exec`, gpt-6.2-sol, its built-in image
generator) from the hand's own capture at those cameras (build 3c09d2c, 13:00),
with the bible's prompt (11.9) and anchors read off the capture. Each was
flipped against its capture; the try kept and the reasons are below. The
sections for B1 and E1 above describe the targets these replace.

### B1

**Selected try 2.** It kept the cascade smooth and the gravel bars flat. The poplar, fence opening and bridge line up closely, and the braided channels and bar tips remain recognizable. The outer snow ridges still differ, the upper lobe of the bare earth patch sits about three percentage points farther right, and the boulder beside the bridge is less distinct. This was the closest of the three tries.

| Landmark | Capture (x%, y%) | Target (x%, y%) |
| --- | --- | --- |
| Cascade meets gravel | (23.5, 50.3) | (23.5, 50.5) |
| Central poplar trunk meets grass | (49.5, 45.4) | (49.6, 45.3) |
| Fold gate opening, midpoint at ground | (62.7, 40.2) | (62.7, 40.4) |
| Bridge end pole caps | (71.6, 39.6) and (78.7, 39.5) | (71.6, 39.8) and (78.6, 39.8) |
| Bridge deck at right edge | (100, 53.5) | (100, 53.7) |
| Near grass crest, typical band across frame | y 82–85 | y 81–85 |
| Bare earth patch, upper lobe | (44, 89) | (47, 89) |
| Central pale summit, apex | (50.1, 4) | (50.1, 4) |
| At x 50, gravel-facing channel edges | y ≈ 53/55, 60, 72 | y ≈ 53/55, 60, 72 |

| Try | Review |
| --- | --- |
| 1 | Redrew the outer skyline and added raised rocks around the gravel bars and cascade. |
| 2 | Restored the smooth cascade and flat bars. Some skyline and foreground detail still drifted. |
| 3 | Held the main framing but brought raised rocks and heavier whitewater back around the channel edges and cascade. |

### E1

**Selected try 3.** The tall straw grass still dominates the frame, with the gravel strip, the dark opening at the far right and the near trunk’s overlap closer to the capture. The bridge and pennant poles stayed aligned. Some blade tips and distant ridge notches still shifted, and the paint added more distinct snow accents to the background. This was the closest overall match to the foreground layout after three tries.

| Landmark | Capture (x%, y%) | Target (x%, y%) |
| --- | --- | --- |
| Tall grass, left edge | Fills below y ≈ 5 | Fills below y ≈ 5 |
| Tall grass, right edge | Tall blades from y ≈ 55 | Tall blades from y ≈ 56 |
| Near poplar, visible trunk | (43, 5) to (43.6, 35) | (43, 5.3) to (43.5, 36.5) |
| Green bank crest | (48, 32) to (72, 41) | (48, 32.5) to (72, 41) |
| Pennant pole caps | (74.9, 31.3) and (80.1, 29.6) | (74.9, 31.3) and (80, 29.6) |
| Bridge deck at right edge | (100, 41) | (100, 41.3) |
| Pale gravel strip at x 60 | (60, 45.4) | (60, 45.5) |

| Try | Review |
| --- | --- |
| 1 | Lowered the foreground grass around the near poplar, exposed more trunk and changed the shape of the gravel opening. |
| 2 | Recovered the grass and gravel boundaries, with extra trunk still exposed and a broader opening below the right bridge edge. |
| 3 | Brought the near trunk overlap and far-right openings closer to the capture. Some ridge and grass contours still drifted. |

### Exact edit prompts

#### B1 try 1

```text
Edit the single supplied game screenshot directly. Use it as a registered layout plate, like replacing shaders and meshes over the same depth buffer. Preserve this exact lens, perspective, crop, horizon, subject scale, pose, overlap, and screen positions of all major trunks, terrain contours, props and architecture. Do not redesign, reframe, zoom, populate, add paths or buildings, or move the viewpoint to make it more cinematic. Spend the detail budget inside the existing silhouettes.

Nalati, Xinjiang, in summer; a living gouache, painted not photographic; warm sun and cool sky; shadows that go blue and violet; haze layering the far hills; the snow range pale behind; grass in clumps that share a height, a lean and a colour, with wind in it; finish, weight and life of the best current console games, but the painted style kept.

13:00. South ramp above the ford, looking north over the braided river to the fold. Register these landmarks, measured from the upper left: the side stream's cascade meets the gravel at (24%, 50%). The tall central poplar's trunk meets the grass at (49.5%, 44.5%). The fold's fence gate is at (58%, 40%). The bridge's left end posts stand at (72%, 46%) and its deck runs off the right edge at y 53%. The near grass crest crosses the whole bottom of the frame at about y 82%, with a bare earth patch at (45%, 93%). The central pale summit is at (49%, 10%). Three channels of water cross the frame between pale gravel bars; keep each bar and channel where it is.

Trace the plate's edges in place before painting. Preserve the silhouette of every visible ridge, the entire waterline, and the exact widths of the existing river, gravel bars, bridge, fences and foliage masses. Confine brushwork and material detail to their existing shapes. Full-bleed 16:9. HUD off. No people or animals added.
```

#### B1 try 2

```text
Edit the single supplied game screenshot directly. Use it as a registered layout plate, like replacing shaders and meshes over the same depth buffer. Preserve this exact lens, perspective, crop, horizon, subject scale, pose, overlap, and screen positions of all major trunks, terrain contours, props and architecture. Do not redesign, reframe, zoom, populate, add paths or buildings, or move the viewpoint to make it more cinematic. Spend the detail budget inside the existing silhouettes.

Nalati, Xinjiang, in summer; a living gouache, painted not photographic; warm sun and cool sky; shadows that go blue and violet; haze layering the far hills; the snow range pale behind; grass in clumps that share a height, a lean and a colour, with wind in it; finish, weight and life of the best current console games, but the painted style kept.

13:00. South ramp above the ford, looking north over the braided river to the fold. Register these landmarks, measured from the upper left: the side stream's cascade meets the gravel at (24%, 50%). The tall central poplar's trunk meets the grass at (49.5%, 44.5%). The fold's fence gate is at (58%, 40%). The bridge's left end posts stand at (72%, 46%) and its deck runs off the right edge at y 53%. The near grass crest crosses the whole bottom of the frame at about y 82%, with a bare earth patch at (45%, 93%). The central pale summit is at (49%, 10%). Three channels of water cross the frame between pale gravel bars; keep each bar and channel where it is.

Trace the plate's edges in place before painting. Preserve the silhouette of every visible ridge, the entire waterline, and the exact widths of the existing river, gravel bars, bridge, fences and foliage masses. Confine brushwork and material detail to their existing shapes. Full-bleed 16:9. HUD off. No people or animals added.

The last edit redrew the skyline, roughened the waterfall, and added raised rocks to the gravel bars: trace the original cropped snow masses and every notch of the skyline, the original smooth cascade and all three channel edges directly from the screenshot. Keep the flat gravel surface and the exact shapes and positions of the foreground grass crest and bare earth opening; paint gravel detail into the surface without adding any standalone stones.
```

#### B1 try 3

```text
Edit the single supplied game screenshot directly. Use it as a registered layout plate, like replacing shaders and meshes over the same depth buffer. Preserve this exact lens, perspective, crop, horizon, subject scale, pose, overlap, and screen positions of all major trunks, terrain contours, props and architecture. Do not redesign, reframe, zoom, populate, add paths or buildings, or move the viewpoint to make it more cinematic. Spend the detail budget inside the existing silhouettes.

Nalati, Xinjiang, in summer; a living gouache, painted not photographic; warm sun and cool sky; shadows that go blue and violet; haze layering the far hills; the snow range pale behind; grass in clumps that share a height, a lean and a colour, with wind in it; finish, weight and life of the best current console games, but the painted style kept.

13:00. South ramp above the ford, looking north over the braided river to the fold. Register these landmarks, measured from the upper left: the side stream's cascade meets the gravel at (24%, 50%). The tall central poplar's trunk meets the grass at (49.5%, 44.5%). The fold's fence gate is at (58%, 40%). The bridge's left end posts stand at (72%, 46%) and its deck runs off the right edge at y 53%. The near grass crest crosses the whole bottom of the frame at about y 82%, with a bare earth patch at (45%, 93%). The central pale summit is at (49%, 10%). Three channels of water cross the frame between pale gravel bars; keep each bar and channel where it is.

Trace the plate's edges in place before painting. Preserve the silhouette of every visible ridge, the entire waterline, and the exact widths of the existing river, gravel bars, bridge, fences and foliage masses. Confine brushwork and material detail to their existing shapes. Full-bleed 16:9. HUD off. No people or animals added.

The previous edit moved the left and right snow shoulders and redrew the ridge notches: keep the large pale snow masses already cut off by the top and side edges, and recolor each original sky, snow, and rock shape in place with low-contrast gouache, retaining its exact boundary. The previous near water edge and foreground grass crest also crept up: preserve the original flat gravel, all water edges including the bar tips, and the bare earth opening pixel for pixel, adding only surface brushwork and no props.
```

#### E1 try 1

```text
Edit the single supplied game screenshot directly. Use it as a registered layout plate, like replacing shaders and meshes over the same depth buffer. Preserve this exact lens, perspective, crop, horizon, subject scale, pose, overlap, and screen positions of all major trunks, terrain contours, props and architecture. Do not redesign, reframe, zoom, populate, add paths or buildings, or move the viewpoint to make it more cinematic. Spend the detail budget inside the existing silhouettes.

Nalati, Xinjiang, in summer; a living gouache, painted not photographic; warm sun and cool sky; shadows that go blue and violet; haze layering the far hills; the snow range pale behind; grass in clumps that share a height, a lean and a colour, with wind in it; finish, weight and life of the best current console games, but the painted style kept.

13:00. Standing in tall ripe grass (a wolf could lie in it), looking east toward a wooden bridge. Register these landmarks, measured from the upper left: tall straw-yellow grass fills everything below a line running from (0%, 5%) at the left edge down to (100%, 55%) at the right edge; it stays tall grass, do not replace it with gravel, sand or a path. The near poplar's trunk runs from (43%, 5%) down to (43%, 33%). A short green bank crest runs from (48%, 34%) to (72%, 43%). The bridge's two pennant poles stand at (75%, 34%) and (80%, 33%), and its deck runs to the right edge at y 43%. A strip of pale gravel shows between the green bank and the tall grass at about (60%, 45%).

Trace the plate's edges in place before painting. Preserve the silhouette of every visible ridge, the entire waterline, and the exact widths of the existing river, gravel bars, bridge, fences and foliage masses. Confine brushwork and material detail to their existing shapes. Full-bleed 16:9. HUD off. No people or animals added.
```

#### E1 try 2

```text
Edit the single supplied game screenshot directly. Use it as a registered layout plate, like replacing shaders and meshes over the same depth buffer. Preserve this exact lens, perspective, crop, horizon, subject scale, pose, overlap, and screen positions of all major trunks, terrain contours, props and architecture. Do not redesign, reframe, zoom, populate, add paths or buildings, or move the viewpoint to make it more cinematic. Spend the detail budget inside the existing silhouettes.

Nalati, Xinjiang, in summer; a living gouache, painted not photographic; warm sun and cool sky; shadows that go blue and violet; haze layering the far hills; the snow range pale behind; grass in clumps that share a height, a lean and a colour, with wind in it; finish, weight and life of the best current console games, but the painted style kept.

13:00. Standing in tall ripe grass (a wolf could lie in it), looking east toward a wooden bridge. Register these landmarks, measured from the upper left: tall straw-yellow grass fills everything below a line running from (0%, 5%) at the left edge down to (100%, 55%) at the right edge; it stays tall grass, do not replace it with gravel, sand or a path. The near poplar's trunk runs from (43%, 5%) down to (43%, 33%). A short green bank crest runs from (48%, 34%) to (72%, 43%). The bridge's two pennant poles stand at (75%, 34%) and (80%, 33%), and its deck runs to the right edge at y 43%. A strip of pale gravel shows between the green bank and the tall grass at about (60%, 45%).

Trace the plate's edges in place before painting. Preserve the silhouette of every visible ridge, the entire waterline, and the exact widths of the existing river, gravel bars, bridge, fences and foliage masses. Confine brushwork and material detail to their existing shapes. Full-bleed 16:9. HUD off. No people or animals added.

The last edit lowered the grass along the central poplar and exposed too much of its trunk, so trace the screenshot's actual jagged yellow blade tips and keep exactly the same grass-to-trunk overlap, sparse green blades at the upper left, and openings onto gravel and water at the right. Match the original muted ridge silhouettes and the mostly upright mixed lean of the grass clumps; paint within those existing shapes, without prominent new seed heads or added snow peaks.
```

#### E1 try 3

```text
Edit the single supplied game screenshot directly. Use it as a registered layout plate, like replacing shaders and meshes over the same depth buffer. Preserve this exact lens, perspective, crop, horizon, subject scale, pose, overlap, and screen positions of all major trunks, terrain contours, props and architecture. Do not redesign, reframe, zoom, populate, add paths or buildings, or move the viewpoint to make it more cinematic. Spend the detail budget inside the existing silhouettes.

Nalati, Xinjiang, in summer; a living gouache, painted not photographic; warm sun and cool sky; shadows that go blue and violet; haze layering the far hills; the snow range pale behind; grass in clumps that share a height, a lean and a colour, with wind in it; finish, weight and life of the best current console games, but the painted style kept.

13:00. Standing in tall ripe grass (a wolf could lie in it), looking east toward a wooden bridge. Register these landmarks, measured from the upper left: tall straw-yellow grass fills everything below a line running from (0%, 5%) at the left edge down to (100%, 55%) at the right edge; it stays tall grass, do not replace it with gravel, sand or a path. The near poplar's trunk runs from (43%, 5%) down to (43%, 33%). A short green bank crest runs from (48%, 34%) to (72%, 43%). The bridge's two pennant poles stand at (75%, 34%) and (80%, 33%), and its deck runs to the right edge at y 43%. A strip of pale gravel shows between the green bank and the tall grass at about (60%, 45%).

Trace the plate's edges in place before painting. Preserve the silhouette of every visible ridge, the entire waterline, and the exact widths of the existing river, gravel bars, bridge, fences and foliage masses. Confine brushwork and material detail to their existing shapes. Full-bleed 16:9. HUD off. No people or animals added.

The last edit still exposed the lower part of the near trunk and changed the openings below the bridge and the distant ridge notches: trace those exact edges from the original screenshot, including the grass blades that overlap the trunk and interrupt the gravel and water. Keep the original grass height and density across each part of the frame, with its mostly upright lean, straw-yellow masses and green streaks at the upper left, and use soft gouache strokes inside that outline.
```

## Order 2.10 · A1 made again from the game's own capture

Order 2.2 laid the drove road down A1's bank, so the A1 target above (painted
over V1's frame) no longer lay over its capture. It was made again on
2026-12-13 by a Codex worker (`codex exec`, gpt-6.2-astra, its built-in image
generator) from the hand's own capture at A1 (build a3cc1f9, 13:00, HUD off),
with the bible's prompt (11.9) and anchors read off the capture, and flipped
against it. C1 and D1 keep their first targets: their cameras did not move
(C by 3 cm) and their captures still lie under them.

Selected **try 3**. The narrow gravel tongue is visible between two channels of shallow water behind the left trunks. The dark spruce, bridge gate, four white yurts and two named mountain peaks line up closely with the capture. The road stays sunlit across its width. I saw no added people, animals, buildings, paths or sheep-sized rocks.

Try 1 lowered the upper-right snow range enough to show sky above summits that the capture crops. Try 2 recovered more of the high snow mass but merged the two left water channels. Try 3 gives the closest river outline of the three. Registration is still approximate along the upper-right snow skyline, and the spruce has more distinct, spreading lower branches. The cascade also has brighter horizontal bands.

### A1 landmarks

Visual estimates from the two registered 1280 × 720 halves of the board. Coordinates are percentages of each half, measured from its upper-left corner and rounded to roughly half a percentage point. Trunk positions use the visible grass contact. For the peaks, the measurement uses the tip. The road measurement uses its first continuous exposed span at the crest. These positions were read from the images, so some differ from the approximate guides in the edit prompt.

| Landmark | Capture (x%, y%) | Target (x%, y%) |
| --- | --- | --- |
| Thick left poplar base | 12, 59.5 | 12, 59.5 |
| Dark spruce base | 24.5, 58 | 24.5, 58 |
| Three other poplar bases, left to right | (32, 55.5), (42.5, 54), (55.5, 56) | (32, 55.5), (42.5, 54.5), (55.5, 56) |
| Tops of the two bridge gate poles | (45, 46.5), (49.5, 46.5) | (45, 46.5), (49.5, 46.5) |
| Side cascade, midpoint | 20, 48.5 | 20, 48.5 |
| Four-yurt row, outer span at wall height | 68–80.5, 40.5 | 68–80.5, 40.5 |
| Exposed road crest, approximate span | 47–66, 57 | 48–66, 57 |
| Road at bottom edge | 0–100, 100 | 0–100, 100 |
| Central pale summit | 49.5, 4.5 | 49.5, 5 |
| Dark triangular peak | 81.5, 6 | 81.5, 6.5 |
| Left gravel tongue, upstream image-left tip | 4.5, 55 | 4.5, 55 |

### A1 exact edit prompts

Each try used the original the capture as its sole reference image.

#### A1 try 1

```text
Edit the single supplied game screenshot directly. Use it as a registered layout plate, like replacing shaders and meshes over the same depth buffer. Preserve this exact lens, perspective, crop, horizon, subject scale, pose, overlap, and screen positions of all major trunks, terrain contours, props and architecture. Do not redesign, reframe, zoom, populate, add paths or buildings, or move the viewpoint to make it more cinematic. Spend the detail budget inside the existing silhouettes.

Nalati, Xinjiang, in summer; a living gouache, painted not photographic; warm sun and cool sky; shadows that go blue and violet; haze layering the far hills; the snow range pale behind; grass in clumps that share a height, a lean and a colour, with wind in it; finish, weight and life of the best current console games, but the painted style kept.

13:00. South bank, looking north down a dirt drove road to the river and a wooden bridge. Register these landmarks, measured from the upper left: the thick left poplar's trunk meets the grass at (12%, 58%). A dark spruce stands at x 24.5%, its trunk meeting the grass at (24.5%, 56%); keep it a dark spruce. Poplar trunks meet the grass at (32%, 54%), (42.5%, 53%) and (55.5%, 55%). The bridge's two gate poles stand at (45%, 49%) and (49.5%, 49%). The side stream's cascade is at (20%, 48%). A row of white yurts sits at (69% to 80%, 40%). The dirt road fills the bottom of the frame from x 22% to the right edge and narrows to x 47% to 57% at y 56%. The central pale summit is at (49.5%, 8%) and a dark triangular rock peak at (81%, 10%). The sun is high and behind the camera: there are no tree shadows across the road; do not add any. The far bank beyond the grass is a flat bar of pale river gravel with still, shallow water at its left; keep it a flat gravel bar and do not turn it into a row of boulders or a rocky shore, and do not add rapids or white water.

Trace the plate's edges in place before painting. Preserve the silhouette of every visible ridge, the entire waterline, and the exact widths of the existing river, gravel bars, road, bridge, fences and foliage masses. Confine brushwork and material detail to their existing shapes. Full-bleed 16:9. HUD off. No people or animals added.
```

#### A1 try 2

```text
Edit the single supplied game screenshot directly. Use it as a registered layout plate, like replacing shaders and meshes over the same depth buffer. Preserve this exact lens, perspective, crop, horizon, subject scale, pose, overlap, and screen positions of all major trunks, terrain contours, props and architecture. Do not redesign, reframe, zoom, populate, add paths or buildings, or move the viewpoint to make it more cinematic. Spend the detail budget inside the existing silhouettes.

Nalati, Xinjiang, in summer; a living gouache, painted not photographic; warm sun and cool sky; shadows that go blue and violet; haze layering the far hills; the snow range pale behind; grass in clumps that share a height, a lean and a colour, with wind in it; finish, weight and life of the best current console games, but the painted style kept.

13:00. South bank, looking north down a dirt drove road to the river and a wooden bridge. Register these landmarks, measured from the upper left: the thick left poplar's trunk meets the grass at (12%, 58%). A dark spruce stands at x 24.5%, its trunk meeting the grass at (24.5%, 56%); keep it a dark spruce. Poplar trunks meet the grass at (32%, 54%), (42.5%, 53%) and (55.5%, 55%). The bridge's two gate poles stand at (45%, 49%) and (49.5%, 49%). The side stream's cascade is at (20%, 48%). A row of white yurts sits at (69% to 80%, 40%). The dirt road fills the bottom of the frame from x 22% to the right edge and narrows to x 47% to 57% at y 56%. The central pale summit is at (49.5%, 8%) and a dark triangular rock peak at (81%, 10%). The sun is high and behind the camera: there are no tree shadows across the road; do not add any. The far bank beyond the grass is a flat bar of pale river gravel with still, shallow water at its left; keep it a flat gravel bar and do not turn it into a row of boulders or a rocky shore, and do not add rapids or white water.

Trace the plate's edges in place before painting. Preserve the silhouette of every visible ridge, the entire waterline, and the exact widths of the existing river, gravel bars, road, bridge, fences and foliage masses. Confine brushwork and material detail to their existing shapes. Full-bleed 16:9. HUD off. No people or animals added.

At the upper right, trace the snow-range outline from the capture: its high summits are cut off by the top edge, so do not lower them into view or open a band of blue sky above them. Paint the far gravel bar as one level, fine-grained pale strip, keeping every existing opening of still water at the same width and adding no large rocks.
```

#### A1 try 3

```text
Edit the single supplied game screenshot directly. Use it as a registered layout plate, like replacing shaders and meshes over the same depth buffer. Preserve this exact lens, perspective, crop, horizon, subject scale, pose, overlap, and screen positions of all major trunks, terrain contours, props and architecture. Do not redesign, reframe, zoom, populate, add paths or buildings, or move the viewpoint to make it more cinematic. Spend the detail budget inside the existing silhouettes.

Nalati, Xinjiang, in summer; a living gouache, painted not photographic; warm sun and cool sky; shadows that go blue and violet; haze layering the far hills; the snow range pale behind; grass in clumps that share a height, a lean and a colour, with wind in it; finish, weight and life of the best current console games, but the painted style kept.

13:00. South bank, looking north down a dirt drove road to the river and a wooden bridge. Register these landmarks, measured from the upper left: the thick left poplar's trunk meets the grass at (12%, 58%). A dark spruce stands at x 24.5%, its trunk meeting the grass at (24.5%, 56%); keep it a dark spruce. Poplar trunks meet the grass at (32%, 54%), (42.5%, 53%) and (55.5%, 55%). The bridge's two gate poles stand at (45%, 49%) and (49.5%, 49%). The side stream's cascade is at (20%, 48%). A row of white yurts sits at (69% to 80%, 40%). The dirt road fills the bottom of the frame from x 22% to the right edge and narrows to x 47% to 57% at y 56%. The central pale summit is at (49.5%, 8%) and a dark triangular rock peak at (81%, 10%). The sun is high and behind the camera: there are no tree shadows across the road; do not add any. The far bank beyond the grass is a flat bar of pale river gravel with still, shallow water at its left; keep it a flat gravel bar and do not turn it into a row of boulders or a rocky shore, and do not add rapids or white water.

Trace the plate's edges in place before painting. Preserve the silhouette of every visible ridge, the entire waterline, and the exact widths of the existing river, gravel bars, road, bridge, fences and foliage masses. Confine brushwork and material detail to their existing shapes. Full-bleed 16:9. HUD off. No people or animals added.

Trace the upper-right snow-range silhouette from the plate, including exactly where the frame crops through the snow, and retain the muted, low-contrast layers behind the green hills. In the left river reach, trace the long flat pale gravel tongue that splits the shallow blue water behind the first two trunks, preserving both slim water channels and all their edges; keep the rest of the gravel bar flat, pale and fine-grained.
```
