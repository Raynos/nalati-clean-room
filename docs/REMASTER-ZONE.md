# Remaster the whole zone, breadth first

Jake, 2026-12-13: "We need to remaster and remake everything in the zone
every sq m so let's start doing breadth first volume work with biggest 10
impact things."

The bar is a painterly-shaded 3D game (DECISIONS 5e62e13): real geometry and
proportions, painted-detail materials, and strong cinematic light. The
generated targets are retired. The references are real photos of Nalati and
private screenshots in nalati-side/refs/painterly-game/.

## The ten, by how much of every frame they fill

| #  | Thing                                        | Lane           |
|----|----------------------------------------------|----------------|
| 1  | Light, sky, atmosphere and post              | Look (Fable)   |
| 2  | Grass, flowers, bushes and ground cover      | Look (Fable)   |
| 3  | Trees and forests: poplar, spruce, birch     | Look (Fable)   |
| 4  | Ground surfaces: soil, dirt road, gravel     | Fight (Opus)   |
| 5  | Rocks, cliffs and scree                      | Fight (Opus)   |
| 6  | Mountains and far ranges, the vistas         | Fight (Opus)   |
| 7  | The rider and the people                     | Rider (Fable)  |
| 8  | Wolves, beasts, the herd and the flock       | Horse (Fable)  |
| 9  | Water: rivers, lakes, the fall, the ford     | Motion (Opus)  |
| 10 | Camp and props: yurts, fences, carts, balbal | Motion (Opus)  |

## Rules

- **Breadth first.** One pass over every instance of a thing in the whole
  zone, all 43 places, before any second pass on any of it. A pass is built,
  ported, and in the game.
- **One zone board.** Twelve fixed cameras spread over the zone, at noon and
  at evening, on a phone and on a desktop. The look lane builds it as
  `tools/look/zone-board.mjs`. Every lane reshoots it after each pass and
  files it in `docs/look/zone/<thing>-pass<N>/`. The lead sends it to Jake.
- **Meshes are built in Blender by script** wherever the generator can't reach
  the bar. No generated meshes.
- **The phone tier keeps its frame budget.** Cut detail by tier, never the
  thing itself.
- The order of work (V2-BUILD) still runs for the game itself: the horse's
  mind, the chain, the flock, fights and the open reds. Remaster passes come
  between those orders, not instead of the gate.
