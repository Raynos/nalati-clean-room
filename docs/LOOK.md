# The look: what was read before it was built

The read receipt (the remaster skill; docs/HOW-TO-GRAPHICS-BIBLE.md):
one line per technique, `§ | API | starting values`, written before an
area's first commit. Look commits name their entry: `look(§4.4): …`.

## Read receipt

- §4.3 | soil tile `DataTexture` 256² made at load (src/world/ground-paint.ts makeSoilTexture: mottle, height, stone id, stone body), read at 4.5 m and 23 m; the sunward side from the tile's slope | stones fade 8 to 30 m; gated off the crown's grass and the packed track
- §4.4 | the roads as a distance to their authored lines, baked to a 1024² `DataTexture` over the grid (makeRoadTexture r: road, g: trail, 12 m reach) | ruts at 0.95 m ± 0.25 from the line; grass crown under 0.45 m; a trail one 0.7 m band; camps trodden all over
- §4.5 | `s.gloss` from wetness only; dry ground and rock 0 | wet edge gloss 0.6 × wet; the new light (src/gfx/light.ts, the look lane) turns it into roughness
- §4.6 | wetness darkens, holds the hue, glosses; puddles in the ruts in rain; the water's edge from a distance to water (makeRoadTexture b, 8 m reach) | darken × (0.6, 0.62, 0.64) to 3.6 m from the water; silt band under 0.95 m; rain on bare ground × 0.58
- §4.2 | rock tone from the soil tile's mottle in three colours, lichen on the sky faces; no painted beds or relief (the bible's failed half) | grey-brown (78,74,70)–(122,116,106), ochre (138,112,80), lichen (106,112,84); strata are pass 5's meshes
- §5.7 | three rocks built in Blender by script (tools/rocks/blender/rocks.py): a superellipsoid cut by 8 fracture planes, beds 0.18–0.26 m (at scale 1) dipped 5–13°, each bed out or back ±10%, grooves 7% where beds part, weathering noise; sharp normals over 34° near, 50° far; sky openness by 24 rays, bed tone, edge in vertex colour | levels near 1,600, mid 360, far 72 triangles; mid to 70 m, the nearest 14 from the near build within 24 m (not on the phone)
- §5.6 | outcrops: runs of 2 to 4 blocks along the contour of rock walls over about 36°, 2.8–5.4 m wide, 4–6.5 m tall, 12% missing, a second course on 40%, standing out of the face | 136 blocks over the zone, in the rocks' own scatter (no new draws)
- §5.8 | outcrops off crests: across the run the ground's bend under 2.4 m at 3, 6 and 9 m, and the ground above standing over the place | as the bible
- light | rocks and ground fill a `Surface` (docs/look/LIGHT.md): rough 0.9 dry, 0.3 wet; rock ao from Blender's sky openness (0.35–1); grain relief by `nrmHeight` on the desktop only | uDetail cuts the relief on the phone
- §5.1 | the far ranges stay one ring mesh of the zone's own height function (layout.ts baseHeight), with crags on the high crests (ranges.ts farCrag: ridged noise at 1/240 m, ±32 m, from 220 m up), normals from the mesh, sky openness per vertex from its four neighbours (`0.8 + rise × 0.045 × 26 / spacing`, 0.5–1.12) as occlusion | snow line 372 ± 55 m, 170 m lower in a gully; snow off faces steeper than N.y 0.34–0.58; rough 0.9, snow 0.6
- §5.3 | crags no finer than about two of the ring's cells out there; none on the first three rings, faded in over rings 3–6 | as the bible
