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
