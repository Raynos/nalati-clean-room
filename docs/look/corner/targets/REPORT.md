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
