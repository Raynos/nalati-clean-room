# Terrain and world building in Ghost of Tsushima (2020) and Ghost of Yōtei (2025)

Labels used on every finding:
- **[P]** primary: said, written or presented by Sucker Punch staff (talk slides,
  PlayStation Blog posts by staff, direct interview quotes).
- **[S]** secondary: press narration, analysts, fans, AI summaries,
  reimplementations.
- **Inference** marks the researcher's own reasoning. Everything under
  "Inferences" and "Transfer rules" is inference unless it cites a source.

The richest primary source turned out to be Adrian Bentley's slide deck
"Zen of Streaming: Building and Loading Ghost of Tsushima" (GDC 2021, 117
slides, free PDF). It holds a short summary of Matt Pohlmann's "Samurai
Landscapes" talk, with the terrain tile numbers. Pohlmann's own talk is a
members-only video on GDC Vault with no public slides; three guessed slide URLs
returned 403. Eric Wohllaib's "Procedural Grass" slide deck is also public. Its
text is mostly headings, because the figures are GIFs and pictures.

Main source URLs (cited inline below as short names):
- Zen of Streaming slides [P]:
  https://media.gdcvault.com/GDC+2021/ghost_streaming_gdc2021.pdf
  (mirror: https://archive.thedatadungeon.com/ghost_of_tsushima_2020/documents/gdc_2021/ghost_streaming_gdc2021.pdf)
- Procedural Grass slides [P]:
  https://archive.thedatadungeon.com/ghost_of_tsushima_2020/documents/gdc_2021/gdc_2021_procedural_grass_in_got.pdf
- Samurai Landscapes abstract [P]:
  https://gdcvault.com/play/1027352/Samurai-Landscapes-Building-and-Rendering

---

## Q1. What does the Samurai Landscapes talk, with its companion talks, say about terrain tiles, maps, blending, growth, far terrain, streaming, memory and frame cost?

### Takeaway
Tsushima's ground is a height-field made of 200 m tiles. Each tile is a stack of
513 x 513 maps at about 0.4 m per texel: height, AO, biome, texture blends,
grass, wetness and water. Artists painted these maps inside the engine. A small
GPU-run rule language then baked texturing and "growth" (placement) from them
each night. At runtime every placed object is a 24 to 32 byte GPU instance,
drawn by compute culling and indirect draws. Far LODs drop out at a random
("stochastic") distance per instance, so there is no hard ring where they end.

### Cited Findings
**The Pohlmann talk itself**
- [P] The abstract says the game is "by far the largest game world the studio
  has ever built". It says "vegetation density and draw distance requirements
  meant authoring millions of object instances". The talk covers "a functional
  programming language interpreted as bytecode on the GPU" that artists use to
  define texture and placement rules, plus the runtime systems that keep this
  data "within budget on the PS4". Programming track, GDC 2021, Matthew
  Pohlmann. — [GDC Vault abstract](https://gdcvault.com/play/1027352/Samurai-Landscapes-Building-and-Rendering)

**Terrain tiles (Bentley's summary slide "Samurai Landscapes – MattP GDC 2021")**
- [P] "ORGANIC TERRAIN: Tiles 200m ~6M budget (~1300)". This means 200 m
  tiles, a budget of about 6 MB per tile, and about 1,300 tiles. — [Zen of
  Streaming slides](https://media.gdcvault.com/GDC+2021/ghost_streaming_gdc2021.pdf)
- [P] "~2.5M of 513x513 maps (~0.4m/texel)". Bytes per texel for each map are
  below. — [Zen of Streaming](https://media.gdcvault.com/GDC+2021/ghost_streaming_gdc2021.pdf)

| Map per terrain texel | Bytes | Format on slide |
|---|---|---|
| Height | 2 | u16 |
| Ambient occlusion | 0.5 | BC4 |
| Biome id | 1 | u8 |
| Texture blends | 5 | rgba8 + u8 |
| Grass (type, height) | 1.5 | u8 + BC4 |
| Wetness | 1 | 2 x BC4 |
| Water flow / depth | 2 to 3 | u8 x 2 to 3 |
| Total | about 13 to 14 | |

- [P] Some terrain is copied to CPU memory: "Height 4b – physics", "Grass 1b –
  AI" (stealth in grass), and "Material etc. from virtual texture – sound, vfx".
  — [Zen of Streaming](https://media.gdcvault.com/GDC+2021/ghost_streaming_gdc2021.pdf)
- [P] The shipped disc held "Terrain 5.2G (1214 tiles)". — [Zen of Streaming](https://media.gdcvault.com/GDC+2021/ghost_streaming_gdc2021.pdf)
- [P] On precision: "Careful of precision at 8km". The fix was to rewrite
  `pos * Inv(mat)` as `(pos – posMat) * Inverse(m)`. — [Zen of Streaming](https://media.gdcvault.com/GDC+2021/ghost_streaming_gdc2021.pdf)

**Terrain rendering**
- [P] Terrain is "Height map + normals + more", with a "513x513 grid for simpler
  sampling". It is "Rendered with 9-index buffers, 64x64 quad grid, Quad-tree
  with neighbor fixup", citing "Terrain Rendering in Frostbite". —
  [Zen of Streaming](https://media.gdcvault.com/GDC+2021/ghost_streaming_gdc2021.pdf)
- [P] "Blends & Virtual Texture – Expensive blending + many decals – See MattP
  talk for more details". The virtual texture cache "Always update[s] 1/36th of
  1 slice per frame". An optimization slide lists "Terrain texture sampling –
  Shared blend values". — [Zen of Streaming](https://media.gdcvault.com/GDC+2021/ghost_streaming_gdc2021.pdf)
- [P] Culling is "Per-triangle culling terrain culling" plus "Occlusion with
  last frame's depth (CPU & GPU)". — [Zen of Streaming](https://media.gdcvault.com/GDC+2021/ghost_streaming_gdc2021.pdf)
- [P] Displacement or tessellation on Tsushima (PS4): no slide mentions it. For
  Yōtei (PS5), Sucker Punch says it "built a terrain tessellation system that
  increases the amount of detail that can be represented by the terrain, and
  which can be dynamically deformed at runtime". — [PS Blog, Yōtei tech deep
  dive (Adrian Bentley)](https://blog.playstation.com/?p=411201)

**Instances, growth and far LOD**
- [P] "GPU COMPUTE RENDERING: Compute + indirect draw. Single 24b-32b per
  instance (all LODs/shaders). 10k instances ~0.3M (vs 12M). ~10M for all far
  LOD in world." The instance struct packs a float3 position, Euler rotation in
  10-11-11 bits, scale in 10-10-10 bits, an 8-bit random byte, a 7-bit tile id,
  a 2-bit probe mask and a 15-bit group. — [Zen of Streaming](https://media.gdcvault.com/GDC+2021/ghost_streaming_gdc2021.pdf)
- [P] "Far LODs drop with stochastic max distance. More details in Samurai
  Landscape talk." — [Zen of Streaming](https://media.gdcvault.com/GDC+2021/ghost_streaming_gdc2021.pdf)
- [P] Mesh LOD distance follows a square curve:
  `distance = (nlod/NLOD_Max)^2 * NLOD_MAX_DISTANCE`, "Up to 12.8km". —
  [Zen of Streaming](https://media.gdcvault.com/GDC+2021/ghost_streaming_gdc2021.pdf)
- [P] Culling bounds for growth: "Grid then bottom-up merge. Group bounds at 64
  grid (or 5m cells). Merge until goal reached (e.g. goal sqrt(count – 4) + 4).
  Terrain & grass – bounds around ¼ of tile." — [Zen of Streaming](https://media.gdcvault.com/GDC+2021/ghost_streaming_gdc2021.pdf)
- [P] "Merging at compile time … Flatten components into big arrays or BVH. Low
  memory footprint instancing. Far LODs stay up to date." — [Zen of Streaming](https://media.gdcvault.com/GDC+2021/ghost_streaming_gdc2021.pdf)

**Grass driven by terrain data (growth at runtime)**
- [P] "RUNTIME GRASS: Grass maps per tile for type/height. Runtime placed blades
  and instanced meshes. Leverages GPU compute rendering. Stochastic grass
  shadowing. Fallback LOD texture blend on terrain. Wind and character
  interaction." — [Zen of Streaming](https://media.gdcvault.com/GDC+2021/ghost_streaming_gdc2021.pdf)
- [P] Placing a blade, step by step: "Turn lane ID into position on tile grid,
  jitter → Distance culling and frustum culling → Determine grass type and
  height from texture at position → Drop lanes that don't have grass →
  Occlusion culling." — [Procedural Grass slides (Wohllaib)](https://archive.thedatadungeon.com/ghost_of_tsushima_2020/documents/gdc_2021/gdc_2021_procedural_grass_in_got.pdf)
- [P] Each blade carries: position, facing, height, width, tilt, bend, side
  curve, grass type, clump facing, clump colour, wind strength at its position,
  and a per-blade hash. Clumps come from a "procedural Voronoi algorithm". —
  [Procedural Grass slides](https://archive.thedatadungeon.com/ghost_of_tsushima_2020/documents/gdc_2021/gdc_2021_procedural_grass_in_got.pdf)
- [P] Blade geometry: "High LOD 15 vertices, Low LOD 7 vertices". The shape is a
  cubic Bézier, with the midpoint driven by bend and tilt. Normals are rounded,
  with a glancing-angle adjustment. Specular anti-aliasing blends toward the
  clump normal. Pixel shader: gloss from a 1D texture; diffuse from a 1D
  texture for the vein plus a 2D texture for colour and alternate colours;
  constant translucency; constant AO. — [Procedural Grass slides](https://archive.thedatadungeon.com/ghost_of_tsushima_2020/documents/gdc_2021/gdc_2021_procedural_grass_in_got.pdf)
- [P] Further slides cover: "Fields <proxy instances> <pampas field>", "<far LOD
  texture on terrain>", "<shadow imposter using terrain and depth dither
  offset>", and "<screen space shadows>". The talk credits Outerra's 2012
  procedural grass blog post. — [Procedural Grass slides](https://archive.thedatadungeon.com/ghost_of_tsushima_2020/documents/gdc_2021/gdc_2021_procedural_grass_in_got.pdf)
- [S] One summary says 3 of every 4 blades are dropped when switching to larger
  (farther) tiles, and that a short blade can be "folded" into two to double
  the density. Global wind is 2D Perlin noise scrolled along the wind
  direction, plus a sine bob per blade with its phase set by the blade hash. —
  [tigerabrodi.blog](https://tigerabrodi.blog/grass-in-ghost-of-tsushima)
- [S] An AI summary of the talk video says each far tile uses an
  artist-authored texture, "to avoid monotonous green fields". It says grass
  height is copied to CPU textures to build physics meshes for stealth, and
  that flowers and pampas are artist meshes placed procedurally by GPU
  instancing. — [gist.ly summary](https://gist.ly/youtube-summarizer/procedural-grass-systems-in-ghost-of-tsushima-achieving-art-direction)
- [S] A forum note says distant blades are drawn "twice as wide for half as
  many". It is unverified. — reported via search summary of the
  [GDC grass session](https://gdcvault.com/play/1027214/contactUs)

**Memory, frame and streaming budgets (PS4)**
- [P] Napkin maths at the start of the project. Second Son's map was "~250 100m
  Tiles" at "~72M" per tile. Tsushima is "~708 km2" in real life; the game was
  guessed at "~64 km2". That gives "6400 100m tiles x 72M = 460G! Or 4M/tile".
  — [Zen of Streaming](https://media.gdcvault.com/GDC+2021/ghost_streaming_gdc2021.pdf)
- [P] Napkin estimates for forests: "Trees in a forest = ~2500. Plus bushes,
  flowers, etc. 10k+ instances. All LODs for tree = 0.6k–1.2k = 12M total.
  Grass or similar stuff – 100k+/1m+." — [Zen of Streaming](https://media.gdcvault.com/GDC+2021/ghost_streaming_gdc2021.pdf)
- [P] Content per tile, before and after optimizing (MB per tile):

| Content per tile | Before | After |
|---|---|---|
| Terrain | 3 | 2.5 |
| Terrain physics | 24 | 0 (from height map) |
| Vegetation | 12 | 1 |
| Lighting | 0.5 | 0.11 |
| Pathing | 6 | 3 |

  — [Zen of Streaming](https://media.gdcvault.com/GDC+2021/ghost_streaming_gdc2021.pdf)
- [P] Memory in MB: GPU heap 1392, of which textures 1120 ("1G texture budget,
  squish when over"). Pack CPU 1040, pack GPU 582, CPU heap 376, shared heap
  330. The game runs at 30 Hz on 6.5 cores. — [Zen of Streaming](https://media.gdcvault.com/GDC+2021/ghost_streaming_gdc2021.pdf)
- [P] Frame-cost wins: "Deferred with Z-equals for cutout – Saved 3+ ms";
  "Drop small shadowed items for perf"; "Cards for tree shadows"; screen-space
  shadows. Pack sizes: "City 44M, Village 24M, Landmark 4M". Missions are
  0.25 to 8 MB each. — [Zen of Streaming](https://media.gdcvault.com/GDC+2021/ghost_streaming_gdc2021.pdf)
- [P] Lighting: "Terrain probes 16x16x3 per tile", "Nearest 16 cubemaps
  self-shadowed", about 44 MB on disc for the whole world. — [Zen of Streaming](https://media.gdcvault.com/GDC+2021/ghost_streaming_gdc2021.pdf)
- [P] Runtime pathing: "Live 20cm subgrids (4 512x512 per tile)". It casts
  "thousands of vertical rays against terrain & physics", uses "Slope
  rejection, disjoint set for connectivity" and "Hierarchical A*", and spreads
  the work over time. — [Zen of Streaming](https://media.gdcvault.com/GDC+2021/ghost_streaming_gdc2021.pdf)

### Inferences
- Inference: 1,214 tiles x (200 m)^2 is about 48.6 km^2 of terrain tiles. The
  napkin guess was 64 km^2. Sea tiles and border tiles probably sit in that
  count, so the land you can play on is smaller. One press figure of "about 12
  square miles" (about 31 km^2) is unverified ([S] via
  [search summary](https://wccftech.com/ghost-of-yotei-has-a-similar-sized-map-to-tsushima-but-it-has-been-designed-to-feel-larger/)).
  Treat island size as not published.
- Inference: "Terrain physics 24M → 0M" means physics reads the height map
  directly (4 bytes of height per texel on the CPU), instead of a baked
  collision mesh. Rapier's `HeightField` collider is the direct analogue.
- Inference: the data design is "paint a few low-resolution masks, derive
  everything at runtime or at nightly bake". The heavy work is grass blades,
  culling and LOD. It is not stored per object.

### Transfer rules (inference; for a 500 x 500 m zone, WebGL2 on a phone)
- T1.1 Height-field layout. A 500 m zone is 2.5 Tsushima tiles across. Use
  one 513^2 height texture (about 0.98 m per texel; 0.5 MB as R16 or 1 MB as
  R32F), or 1025^2 (about 0.49 m per texel; 2 to 4 MB). Store the CPU copy in
  a `Float32Array` for Rapier `HeightField`. Check: the height texture has
  2^n + 1 texels per side, and Rapier's heights equal the render heights at 100
  random points, within 1 cm.
- T1.2 Mask stack. Pack the masks into two RGBA8 textures at 257^2 to 513^2:
  R biome id, G grass density, B grass height, A wetness; then four material
  blend weights. That is about 8 bytes per texel, against about 13 to 14 at
  Tsushima. Cost: 1 to 2 MB of GPU memory. Check: every texel's blend weights
  sum to 255 ± 1, and biome ids sit in [0, nBiomes).
- T1.3 Rules as pure functions. Express texture and growth rules as small pure
  functions of (height, slope, curvature, wetness, biome, distance to water,
  distance to road, painted mask). This is the same idea as Pohlmann's
  functional GPU bytecode. Run them once at load in TypeScript, or in a GLSL
  fragment pass written to a render target. Check: given the same seed and
  inputs, the output hash is the same (deterministic), and one rule change only
  alters the texels it covers.
- T1.4 Instance budget per object. Use about 32 bytes: position (3 x f32),
  rotation and scale packed into one u32 or two halves, a random byte, a
  species/LOD id. Draw with `InstancedBufferAttribute`. 10k trees x 32 B =
  320 KB. Check: the bytes per instance in the buffer are ≤ 32.
- T1.5 Stochastic far fade. Per instance, `maxDist = baseMax * (0.75 +
  0.25 * rand)`, using the random byte. Dither the fade in the fragment shader
  over the last 10 % of the range, so there is no visible ring. Check: a
  histogram of cull distances across instances has a spread ≥ 20 % of the
  mean.
- T1.6 LOD distances on a square curve: `d_n = (n/N)^2 * dMax`. For a 500 m
  zone plus a backdrop, dMax is about 600 m. Check: the LOD thresholds rise
  monotonically and fit d_n / d_N ≈ (n/N)^2 within 5 %.
- T1.7 Culling cells. Group instances into grid cells and merge them bottom-up
  until there are about `sqrt(count - 4) + 4` groups. For about 20k objects
  that is about 145 groups, roughly 40 x 40 m cells. Run frustum culling per
  group on the CPU; this keeps draw calls low on phones. Check: draw calls per
  frame ≤ 150 on the phone preset.
- T1.8 Grass on a phone. Place blades on a jittered grid in the vertex shader
  from `gl_InstanceID`. Sample density and height from the mask; collapse
  blades with zero density to degenerate triangles. Use 15 vertices near and 7
  far, as Tsushima did; phone presets may need 5 and 3. Keep only 1 in 4 blades
  past the first ring. Past about 40 to 60 m, use no blades: tint the terrain
  with the grass colour (Tsushima's "fallback LOD texture blend on terrain").
  Cost: blade vertices dominate. A phone budget of about 100k to 200k blade
  vertices per frame is an inference, not a published figure; measure it.
  Check: blade count per frame ≤ budget, and the colour of terrain at the far
  ring is within ΔE < 5 of the average near grass colour.
- T1.9 Voronoi clumps. Grass and flower patches get a clump id from a cheap
  cellular hash; height, lean and colour are set per clump. This turns uniform
  noise into readable patches at no extra cost. Check: the autocorrelation
  length of blade height is at least 2 to 4 m (not white noise).

### Gaps
- What Pohlmann's talk itself says: the bytecode language's syntax and
  operators, the number of material layers per texel, blend thresholds, rock
  and cliff decal rules, and the far-terrain method for Tsushima. The talk is a
  members-only video; no slides, transcript or write-up were found.
- Grass blades per tile, LOD distances in metres, and frame time in ms for
  grass or terrain are not published in the slides found.
- Number of terrain material types: not found.

---

## Q2. What was generated by rule and what was placed by hand? Which tools did the team build, and how did they cover the island? How did they get the short load times?

### Takeaway
Artists hand-sculpted and hand-painted the terrain shape, cliffs, rock
formations, rivers and roads in the engine. Texturing and "growth" (forests,
bushes, grass, even forest-edge birds, fog and falling leaves) were generated
from masks and expressions by GPU rules, then baked nightly. Grass is generated
again every frame from per-tile maps. A first pipeline built in Maya, with
deformers and chained random placement, was dropped for reliability and speed.
Loads are short because data is pre-merged into large packs that need "a few
reads plus pointer patching", and because the game loads fewer textures on a
warp.

### Cited Findings
- [P] Sucker Punch tried Maya first: "Build it in Maya – Deformers + painting
  for height – Chained randomized placement for asset. Worked, but… Many
  performance and reliability issues." They replaced it with "TERRAIN EDITING
  IN ENGINE: In-engine painting, GPU baked procedural growth/texturing, GPU
  compute occlusion/rendering, Virtual texturing." — [Zen of Streaming](https://media.gdcvault.com/GDC+2021/ghost_streaming_gdc2021.pdf)
- [P] Old approaches listed as retired: "Manually placed assets", "Manually
  authored pathing", "Reusable city streets". New aims: "Large scale/robust
  editing, Procedural tools, … Optimize instance overhead". — [Zen of Streaming](https://media.gdcvault.com/GDC+2021/ghost_streaming_gdc2021.pdf)
- [P] On baking: "Compile time > Runtime … Expensive but smallish data good –
  Procedural blends, placement, etc. – Portals for pathing and AI cover spots –
  Baked nightly." Missions get "Hints to procedural systems". "Snap assets to
  terrain during compile" handles conflicts when the terrain changes under
  placed content. — [Zen of Streaming](https://media.gdcvault.com/GDC+2021/ghost_streaming_gdc2021.pdf)
- [P] Wang (Environment Art Lead, 2020): placing every blade of grass by hand
  was not feasible, so procedural tools let the team build "unbelievably fast"
  and stay flexible when plans changed. Artists kept the "freedom of painting
  grass", and foliage could grow automatically in forests. "Millions of blades
  of grass" load at once. — [PS Blog, Crafting the world of Tsushima](https://blog.playstation.com/2020/07/09/crafting-the-world-of-tsushima/)
- [P] Vainio (Lead VFX Artist) on growth: "we procedurally placed the particle
  systems alongside the trees in the same space by using the same masks and
  expressions". Birds and fog banks at forest edges were also placed by growth.
  Later, one real-time biome map (blue for grassland, green for forest) let
  them "remove hundreds of grown particle systems". The environment instanced
  "hundreds of trees in small spaces". — [PS Blog, VFX of Ghost](https://blog.playstation.com/2021/01/12/how-stunning-visual-effects-bring-ghost-of-tsushima-to-life/)
- [S] A search summary of the same blog says that changing growth rules to fix
  density or holes in one place often broke forest clusters that were already
  working. My own fetch did not show this sentence. — [PS Blog VFX](https://blog.playstation.com/2021/01/12/how-stunning-visual-effects-bring-ghost-of-tsushima-to-life/)
- [P, via portfolio summary] A former environment world-team member says the
  team "sculpted the terrain, built all the cliffs, peaks, and rock formations,
  and shaped rivers, streams, marshes, coast, and waterfalls", plus "hundreds
  of kilometers of roads and paths". The world lead's portfolio mentions
  "hand-sculpting terrain to ensure smooth horse navigation and to help guide
  the player". Both are artist portfolios (staff, so primary in kind), but I
  saw only search snippets because the page returned 403. —
  [blakeovitch ArtStation](https://blakeovitch.artstation.com/projects/0nl2DK)
- [P] Another artist's portfolio covers "birch biomes, osmanthus, persimmon,
  and grappling trees" (search snippet; the page returned 403). — [valek
  ArtStation](https://valek.artstation.com/projects/9m82Bo)
- [P] Wang on Yōtei: "every square inch was built by the team". —
  [MobileSyrup](https://mobilesyrup.com/2025/09/25/ghost-of-yotei-sucker-punch-joanna-wang-art-director-interview/)
- [P] Repository scale: "0.5m – 1.6m files, 700G – 1.5T". Maya files
  numbered 40k to 66k. — [Zen of Streaming](https://media.gdcvault.com/GDC+2021/ghost_streaming_gdc2021.pdf)
- [P] Load times: "Cold Boot ~44s, Fast Travel ~8s, Death < 5s (Delayed load to
  show user tips screen)". The tricks: "Reduce textures by 2.2x when warping
  (~1/4th the memory)", "Minimize reads per file, Aggregate small assets, Merge
  at compile time", packs that load with "a few reads plus pointer patching",
  and one texture manifest at boot holding all metadata and all mips smaller
  than 64. — [Zen of Streaming](https://media.gdcvault.com/GDC+2021/ghost_streaming_gdc2021.pdf)
- [P] Yōtei streaming: "a handful of SSD reads and patching operations per
  location or terrain tile". Only the texture mips and mesh LODs needed for the
  first frame are loaded, with "one read per element". — [PS Blog Yōtei tech
  deep dive](https://blog.playstation.com/?p=411201)
- [P] The VFX team had "two people for most of the development". — [PS Blog
  VFX](https://blog.playstation.com/2021/01/12/how-stunning-visual-effects-bring-ghost-of-tsushima-to-life/)
- Total team size and environment team size: not published in any source found.

### Inferences
- Inference: the split is "hand-author the big forms and the routes, generate
  the cover". Shape (terrain, cliffs, rivers, roads, landmarks) and missions
  are by hand. Surface (textures, trees, bushes, grass, flowers, ambient
  particles) is by rule, gated by painted masks. Hand edits override rules
  through masks, not by moving single instances.
- Inference: placing ambient effects (birds, fog, leaves) with the same masks
  as the trees keeps the effects consistent with the forest automatically.
  Transfer this directly.

### Transfer rules (inference)
- T2.1 Build pipeline: hand-authored control data (spline roads, river spline,
  landmark list, a few painted or analytic masks) → deterministic rules → baked
  arrays, cached by input hash ("only rebuilds if inputs change", as the slides
  say of compile-time merging). Check: running the generator twice with the
  same seed gives byte-identical instance buffers.
- T2.2 Snap at bake. After any terrain change, re-project every placed object
  onto the height-field; any object that floats more than 5 cm or sinks more
  than its burial allowance fails. Check: run this as a script over all
  instances.
- T2.3 Exclusion masks come first. Roads, river, landmark plazas and sightline
  cones (see Q3) write a "no growth" mask before forest rules run. Check: zero
  tree trunks within road half-width + 1.5 m, or within the river bed.
- T2.4 One biome texture for ambient effects. Use a single camera-following
  particle emitter that samples the biome texture (forest → falling leaves,
  meadow → seeds or pollen, river → mist), instead of many emitters placed in
  the world. This is cheap on phones: one draw, a few hundred particles. Check:
  the ambient particle draw count is 1 per type.
- T2.5 Fast load in the browser. Generate in a Web Worker, transfer
  `ArrayBuffer`s, cache the baked buffers in IndexedDB keyed by seed and
  version, and render a low-res first frame before the full grass and tree
  fill. Check: time to first frame under 3 s on a mid phone (target, not a
  published figure).

### Gaps
- Pohlmann's rule examples (for instance tree density by slope or height
  thresholds) are not public.
- How roads were authored (splines, painted, or procedural) and whether road
  edges carved the terrain automatically: no primary detail found beyond
  "hundreds of kilometers of roads and paths" (snippet).
- How fields (rice or farm plots) were made: not found.

---

## Q3. How did the art team compose the land so that riding across open ground stays interesting?

### Takeaway
Three tools did most of the work. First, a landmark rule: something should call
to the player at least every 30 seconds of travel. Second, a strict palette:
few foliage types per biome, and large single-species fields of one colour.
Third, a guiding layer that lives in the world (wind, smoke, birds, foxes,
breadcrumbs) instead of a minimap. Landmarks are tiered by visibility range,
and trees that block a landmark are removed. Yōtei kept all of this. It added
basins and wide fields joined by narrow passes, and it used the distant
mountain and skyline "as the backdrop to help sell the scale".

### Cited Findings
**Landmarks ("weenies")**
- [S, reporting Parker Hamilton's GDC 2021 talk] "Weenies" is a Disney
  Imagineering term for tall landmarks. Three kinds:
  1. **Flags** rise "above the surrounding terrain so they stand out against
     the horizon": smoke signals, buildings, a red maple, a flock of birds.
  2. **Short flags** can be seen only from nearby; they confirm that "your
     instincts were right, there is something here".
  3. **Breadcrumbs** are ground-level markers such as torii gates, "spaced at
     intervals as a soft countdown" to content.
  Each flag's visible range depends on its priority. Flags can emerge from tree
  canopies. — [Game Developer, A taxonomy of weenies](https://gamedeveloper.com/design/a-taxonomy-of-weenies-the-landmarks-that-define-i-ghost-of-tsushima-i-)
- [S, reporting Hamilton] The rule: players should be drawn to something
  "every 30 seconds or less" while travelling. Landmarks were added or removed
  where the interval ran too long or too short. Hamilton said players need not
  reach something every 30 s, only see something that calls to them. Trees and
  bushes were removed where they blocked a weenie (this made the town of
  Komatsu easier to see), and decorative trees were found to hide campfire
  smoke. — [Game Developer](https://gamedeveloper.com/design/a-taxonomy-of-weenies-the-landmarks-that-define-i-ghost-of-tsushima-i-)
- [P] The talk exists: "Exploration in Ghost of Tsushima: Letting the Island
  Guide You", Parker Hamilton, GDC 2021 Design track. — [GDC Vault](https://gdcvault.com/play/1027399/Exploration-in-Ghost-of-Tsushima)

**Guidance that lives in the world**
- [P/S] There is no minimap; wind, smoke columns, animals and fireflies guide
  the player. Foxes lead to Inari shrines and golden birds lead to points of
  interest. Brian Fleming (co-founder) on simplicity and negative space: it
  "has to radiate through everything we do". — [ESPN](https://www.espn.com/esports/story/_/id/29524519/how-made-world-ghost-tsushima)
- [P] The wind particles push upward when terrain is in the way, based on
  "several tests ahead along the path of the particle's motion". — [PS Blog VFX](https://blog.playstation.com/2021/01/12/how-stunning-visual-effects-bring-ghost-of-tsushima-to-life/)

**Colour fields and palette**
- [P] Wang (2020) describes three regions, "more than forty biomes" and
  "hundreds of points of interest". The goal was "if you can see it, you can
  reach it". The team limited foliage types per biome to create a fresher,
  more memorable look. They "pushed colour values, increased translucency, and
  reduced texture noise". The two pillars were natural beauty and manmade
  order. — [PS Blog, Crafting the world](https://blog.playstation.com/2020/07/09/crafting-the-world-of-tsushima/)
- [P/S] Artists created "large fields of single flowers or dense forests of a
  single type of tree". Flower trails served as navigation clues. Sony Japan's
  note was that the game "wasn't green enough". — [VFX Voice](https://vfxvoice.com/?p=13130426)
- [P/S] Pampas fields were built from photos of Japan, then decluttered by
  reusing one iconic element. Red-leaf and golden-leaf forests. — [ESPN](https://www.espn.com/esports/story/_/id/29524519/how-made-world-ghost-tsushima)
- [P/S] Named colour zones include a golden forest, a pampas field, a green
  grass field with water, and yellow swampland. Mountains were deliberately
  limited, because a mountain-heavy map hurts traversal ("less is more"). Wang:
  "we ended up treating our environment like a character". — [IndieWire via
  Yahoo](https://www.yahoo.com/entertainment/ghost-tsushima-sucker-punch-built-200513734.html)
- [S] Jason Connell (art director, later co-creative director) said wind and
  bold colours were on the first slide deck. — [search summary of
  interviews](https://www.dualshockers.com/ghost-tsushima-art-director/)
- [P] Wang (Yōtei, 2025): "in a grass field, we might add only white flowers for
  horses to gallop through, but avoid mixing too many colors … the white
  foreground (flowers) against the green background (grass)". Textures and
  scenes are "denoised" for a painterly look. Every asset must fit "our
  rendering system and color palette". — [Automaton interview](https://automaton-media.com/en/interviews/ghost-of-yotei-pushes-the-limits-of-draw-distance-far-beyond-its-predecessor-thanks-to-the-ps5s-capabilities-we-talk-to-the-devs-about-whats-changed/)
- [P] Wang: the "living painting" look draws on the minimalism of Japanese art:
  "By stripping away distractions, the main themes stand out more clearly,
  while details enrich the world". The team "studied how blades of grass were
  painted in classical works". — [Automaton part 1](https://automaton-media.com/en/news/how-does-ghost-of-yotei-feel-so-japanese-even-to-japanese-people-we-talk-to-the-devs-about-the-responsibility-of-making-games-outside-your-own-culture/)

**Shaping the ground and the views**
- [P] Nate Fox (Yōtei): "The fact that we cannot control what you're looking at
  makes it tremendously harder". The team positions rocks and shrines to frame
  views players are likely to see (paraphrase in article). — [PS Blog
  Spoilercast](https://blog.playstation.com/2025/12/19/ghost-of-yotei-spoilercast-interview-the-games-ending-open-world-design-takezo-the-unrivaled-and-much-more/)
- [P] Rob Davis (Sucker Punch) on Ezo's fields: "very open and in some cases
  they're basins. Other ones have visual occluders like mountains, cliffsides,
  or a blizzard". He also said "giant fields are not necessarily the most
  intuitive start points". On the white flowers that give a speed boost: "you
  do angle towards them intuitively". — [GadgetGuy](https://www.gadgetguy.com.au/ghost-of-yotei-rob-davis-interview)
- [P via S] Wang at GDC 2026: "Instead of asking how big it is, we started
  thinking about how big it should feel." On the island's shape, mountains,
  coastline, ocean and horizon: "We use a lot of them as the backdrop to help
  sell the scale." Narrow paths link large open fields (GamingBolt says "six");
  she calls this a "contrast between openness and confinement". She concluded:
  "the actual playable space wasn't larger than Ghost of Tsushima, but it feels
  larger". — [GamingBolt](https://gamingbolt.com/ghost-of-yoteis-world-feels-bigger-than-tsushima-thanks-to-clever-tricks-says-art-director);
  talk listing: [GDC 2026 speaker page](https://schedule.gdconf.com/speaker/wang-joanna/64239)
  ("When East Meets Western: Art Direction of 'Ghost of Yōtei'", 11 March 2026)

**Spacing and roads**
- Distance between points of interest in metres: not published. The only
  published spacing rule is time-based: 30 seconds or less between calls to
  attention ([S] above).
- Road layout rules: none found.

### Inferences
- Inference: the 30-second rule is about sight, not about content density. It
  can be checked by script with viewsheds from points sampled along a route.
- Inference: the colour rule is "one accent per field". A meadow is green plus
  one flower colour (white), a forest is one species and one leaf colour. Many
  colours mixed in one field read as noise and break the painterly look.
- Inference: Yōtei's "feels bigger" method is compression and release. A
  narrow pass hides the next basin, then the reveal shows a big field with a
  backdrop peak. In a 500 m zone this gives the most perceived space for the
  least ground.

### Transfer rules (inference; 500 x 500 m zone, one mountain backdrop)
- T3.1 Reveal cadence. Sample the main riding routes every 5 m. A "reveal" is
  when a landmark goes from hidden to visible, or a new vista opens (for
  example the visible sky-and-backdrop area jumps by ≥ 15 %). Require at least
  one reveal per 15 s of riding. At a gallop of about 10 to 12 m/s, that is
  every 150 to 180 m. Tsushima's 30 s rule is halved because a 500 m zone
  takes only about 45 to 60 s to cross. Check: the maximum gap between reveals
  along any route is ≤ 15 s at the design speed.
- T3.2 Always something to steer by. From every route sample, at least one
  "flag" (snow peak, waterfall plume, lone tree on a ridge, burial-mound
  silhouette, smoke) must be visible inside a ±60° cone ahead. Check: the
  fraction of route samples with ≥ 1 flag in the forward cone is ≥ 95 %.
- T3.3 Silhouette test. A flag's top must have sky behind it from its main
  viewpoints. Cast a ray from the eye (1.6 m, or 2.4 m mounted) over the
  flag's top point and continue it past; it must not hit terrain or the
  backdrop within the far plane. The flag's apparent height should be ≥ 0.5°,
  which at 300 m means ≥ 2.6 m of the flag above the skyline. Check: run this
  per flag per viewpoint.
- T3.4 Landmark tiers and counts for one zone: 1 backdrop "giant" (the snow
  peak, seen from about 100 % of the zone); 3 to 5 flags (waterfall, crag, a
  big lone tree, the mound group, a cairn or shrine), each seen from ≥ 30 % of
  the open ground; 6 to 12 short flags or breadcrumbs (cairns, stone markers,
  a broken fence) with ranges of 30 to 80 m. Spacing: flags ≥ 120 m apart,
  breadcrumbs every 20 to 40 m along the line to a point of interest.
- T3.5 Sightline clearing. For each pair of (key viewpoint, flag), carve a cone
  about 4° wide into the tree and tall-rock exclusion mask before growth runs.
  This matches Tsushima's removal of trees that blocked weenies. Check: no
  occluding instance intersects any registered sightline ray.
- T3.6 Colour fields. Each open field gets one ground colour plus one accent
  (white, red or blue flowers; gold grass). An accent field should be at least
  40 x 40 m, so it reads as a shape from 200 m or more. Use 3 to 5 such fields
  in the zone, with shapes that follow the terrain (basins, south slopes, the
  river edge). Use at most 3 foliage species per biome. Check: count distinct
  species per biome mask; flood-fill accent patches by area; compute the hue
  of each field.
- T3.7 Compression and release. Put at least 1 or 2 narrow passes (gully, a
  river-cut gap, spruce corridor) ≤ 25 m wide before the big reveals (plateau
  meadow, waterfall basin). Check: along a route, the visible area drops below
  20 % of its maximum and then rises above 60 % within 100 m.
- T3.8 "If you see it, you can reach it." Run a slope-limited flood fill from
  spawn (an assumed horse limit of about 35°; Sucker Punch published no
  figure). Every point that is visible from a route and closer than the zone
  edge must be reachable, or must be explicitly marked as backdrop. Check:
  unreachable visible cells = 0.
- T3.9 Guides that live in the world. Wind direction, smoke and birds circling
  should point at the current goal. Cheap on a phone: 1 particle system each.

### Gaps
- Measured distances between points of interest, road spacing, or road-placement
  rules (switchbacks, grade limits) from Sucker Punch: not found.
- Hamilton's slides or exact visibility ranges per flag tier: not found (the
  talk is members-only).
- Independent measured analysis (essays timing reveals or measuring sightlines
  in either game): not found in the searches done.

---

## Q4. How are rocks, cliffs, trees and forests made?

### Takeaway
Little is published. Trees and vegetation are instanced meshes with LOD chains
of about 0.6 to 1.2 MB per tree across all LODs. Trunks and branches have
separate wind joints with leaf ripple layered on top. Falling leaves number in
the tens of thousands. Leaf textures were photo-scanned on Tsushima. Cliffs and
rock formations were hand-built by the world team, apparently as meshes placed
on the height-field terrain; this is my reading, and no source states the mesh
method. Biomes avoid repetition mainly by limiting variety: one species per
forest and few types per biome.

### Cited Findings
- [P] A forest is about 2,500 trees plus 10k+ bushes, flowers and so on, with
  "All LODs for tree = 0.6k–1.2k = 12M total" (napkin). Vegetation per tile went
  from 12 MB to 1 MB with compact instancing. "Cards for tree shadows." — [Zen
  of Streaming](https://media.gdcvault.com/GDC+2021/ghost_streaming_gdc2021.pdf)
- [P] "Foliage joints respond to local wind speed. Trunks and branches are
  controlled separately, and small leaf ripples are layered on top." This is
  the fetch tool's summary of the post. Trees, grass, cloth and ropes all use
  the same wind. Two layers of procedural gusts move grass, trees and bushes
  together. — [PS Blog VFX](https://blog.playstation.com/2021/01/12/how-stunning-visual-effects-bring-ghost-of-tsushima-to-life/)
- [P] "There can be tens of thousands of leaves on screen at any moment".
  Each leaf is a disc that rotates when it lands. Leaves float and drift on
  water. A wind emitter in each campfire pushes leaves away. Spawning leaves
  only within about 50 ft of trees failed: leaves from a 40 ft canopy did not
  fall into view in time. — [PS Blog VFX](https://blog.playstation.com/2021/01/12/how-stunning-visual-effects-bring-ghost-of-tsushima-to-life/)
- [S] "upwards of 60,000 individual leaf particles" in some cases. — [VFX Voice](https://vfxvoice.com/?p=13130426)
- [P] The team photo-scanned leaves on Tsushima. — [PS Blog, Crafting](https://blog.playstation.com/2020/07/09/crafting-the-world-of-tsushima/);
  [S] they photo-scanned the ground. — [VFX Voice](https://vfxvoice.com/?p=13130426)
- [S] The team took thousands of photos, with close studies of rock types and
  moss. — [ESPN](https://www.espn.com/esports/story/_/id/29524519/how-made-world-ghost-tsushima)
- [S] Sony's Japanese team said the world was "not lush enough, especially
  rock", and the team adjusted rock types. — [IndieWire via
  Yahoo](https://www.yahoo.com/entertainment/ghost-tsushima-sucker-punch-built-200513734.html)
- [P, portfolio snippets] Named tree assets: birch biomes, osmanthus,
  persimmon, "grappling trees". — [valek ArtStation](https://valek.artstation.com/projects/9m82Bo)
- [P] Yōtei: distant mountains hold "over one million items" (trees, rocks,
  bushes), "culled down to about sixty thousand individual items". Characters
  can knock snow off trees and bushes. — [PS Blog Yōtei tech](https://blog.playstation.com/?p=411201)
- [P] Wang (Yōtei): maples in the snow region still hold their leaves "and not
  letting go", which "gives you a little bit of a contrast". Trees carry heavy
  snow that falls on you as you pass. — [MobileSyrup](https://mobilesyrup.com/2025/09/25/ghost-of-yotei-sucker-punch-joanna-wang-art-director-interview/)
- Total number of tree species, whether SpeedTree or in-house tools were used,
  leaf-card counts, canopy lighting model, and cliff construction method: not
  found.

### Inferences
- Inference: "cliffs, peaks and rock formations" built by a terrain team
  alongside a height-field renderer, plus "Snap assets to terrain during
  compile", points to cliff and rock meshes placed over the height-field. That
  is the standard way to show overhangs and vertical faces a height-field
  cannot. It is not stated outright.
- Inference: the leaf-falling lesson is that spawn volumes must be tied to the
  view and to biome data, not to each tree. The canopy's height above the
  ground sets how far ahead leaves must spawn.

### Transfer rules (inference)
- T4.1 Species budget. Use 2 to 3 tree species in the zone (spruce dominant on
  slopes, birch or poplar along the river, one lone accent tree), each with 3
  to 5 seeded variants. Group them as single-species stands. Check: within any
  40 m cell, one species is ≥ 80 % of the trees.
- T4.2 Forest placement by rule. Density = f(slope band, aspect, altitude,
  moisture) × a painted or analytic mask. Spruce on north-facing slopes between
  15° and 35° and above the valley floor; none on slopes above 40° (crags
  instead) or in meadows. Use Poisson-disc spacing with a minimum spacing of
  0.6 to 0.8 x crown diameter inside stands. Add a ragged edge: thin out over
  10 to 20 m with noise, so edges are soft and not hard lines. Check: the
  nearest-neighbour distance distribution has no pairs below the minimum; the
  edge band density falls monotonically.
- T4.3 Edge life. Place forest-edge birds and mist by the same edge mask, as
  Tsushima did. Check: emitters sit only where the distance to the forest edge
  is ≤ 15 m.
- T4.4 Rocks and crags. Make crags as generated meshes (noise-displaced convex
  hulls or stacked strata slabs) placed where slope is ≥ 40° or curvature is
  sharply convex. Bury them by 15 to 30 % of their height so they never float.
  Use a few large rocks, more medium ones and many small ones, in clusters:
  about 1 : 3 : 10 by size class, each cluster around a big "parent" rock.
  Check: every rock's lowest vertex is ≤ 0 below the terrain; the size
  histogram matches the class ratio within ± 30 %.
- T4.5 Falling leaves and needles. Use one camera-locked emitter: spawn in a
  shell 10 to 40 m around the camera, then keep only particles over forest
  texels in the biome texture. For a phone that is a few hundred particles,
  each a quad, in one draw call. Check: particle count ≤ 500 on the phone
  preset.
- T4.6 Distant trees. Past about 120 to 200 m, swap trees for single cross or
  billboard cards with a baked tint. Past the zone edge, bake the forest into
  the backdrop's colour texture (as Yōtei bakes distant mountains into
  textures). Use cards, not shadow maps, for tree shadows at range, as Tsushima
  did. Check: tree draw calls past 200 m equal 1 per species.

### Gaps
- How many tree species are in Tsushima or Yōtei: not published in sources
  found.
- Leaf and canopy lighting (translucency model, AO on canopies): only
  "increased translucency" was found ([P] Crafting post).
- Iki Island (2021): no terrain-technology or art-direction source found;
  searches ran out before I could look further.

---

## Q5. What did Ghost of Yōtei change?

### Takeaway
The map is about the same size as Tsushima's but designed to feel larger. It
has longer sightlines and much higher draw distance. Distant mountains are baked
to textures and models, with over a million items culled to about 60k. The
terrain is tessellated and can deform (snow). The GPU renderer makes twice as
many grass and renderable items. Each region has its own season and palette.
Mount Yōtei sits at the centre as a landmark visible from other regions.

### Cited Findings
- [P] Draw distance came first: "we realized very quickly that we needed to
  improve draw distance … render distant views with high fidelity and accurate
  depth of space. We can now load millions of assets, with tens of thousands
  visible on-screen at once. Real-time particles like leaves, snow, ash and fog
  number in the hundreds of thousands." — Joanna Wang, [Automaton](https://automaton-media.com/en/interviews/ghost-of-yotei-pushes-the-limits-of-draw-distance-far-beyond-its-predecessor-thanks-to-the-ps5s-capabilities-we-talk-to-the-devs-about-whats-changed/)
- [P] Adrian Bentley (Director of Programming): the GPU compute renderer
  produces twice as much grass and as many renderable items. For longer
  sightlines, distant mountains use baked models with detailed terrain
  materials stored in textures. Distant mountains hold over 1M items, culled to
  about 60,000. Terrain tessellation adds detail and supports runtime
  deformation (snow). Grass and small plants react to a "cut buffer" of weapon
  sweeps. Clouds can render in front of geometry, and per-texel depth moments
  estimate how clouds hide mountains. A light-space cloud shadow map produces
  distant god rays. — [PS Blog Yōtei tech deep dive](https://blog.playstation.com/?p=411201)
- [P] Map size: Nate Fox said it is "roughly on par" with Tsushima, with "more
  density" ([S] via [GamePro](https://www.gamepro.de/artikel/ghost-of-yotei-open-world-map-groesse,3432078.html)
  and [Automaton](https://automaton-media.com/en/news/ghost-of-yoteis-map-is-about-the-same-size-as-ghost-of-tsushimas-the-devs-didnt-want-to-compromise-on-density-for-a-larger-map/)).
  Connell: "Hokkaido is obviously much larger … so we concentrated our efforts
  on making the world appear larger than it actually is" ([S] via
  [Wccftech](https://wccftech.com/ghost-of-yotei-has-a-similar-sized-map-to-tsushima-but-it-has-been-designed-to-feel-larger/)).
- [P] Mount Yōtei: "It sits right in the heart of the map. This massive,
  isolated volcano mountain that you can see from other regions." — Wang, via
  [VFX Voice](https://vfxvoice.com/video-games-ghost-of-yotei/) (search
  snippet). On the climb: "when I saw the snow started, there's no green
  anymore." — [MobileSyrup](https://mobilesyrup.com/2025/09/25/ghost-of-yotei-sucker-punch-joanna-wang-art-director-interview/)
- [P] Regions by season and colour: spring at the bottom of the map, with
  "cherry blossoms covering the ground"; the middle is summer, with bamboo
  grass spreading "from field to forest all the way to the mountain"; autumn
  has "orange-yellow trees around all of the hills and left the golden field in
  the middle"; in the snow region, maples keep their leaves for contrast. —
  Wang, [MobileSyrup](https://mobilesyrup.com/2025/09/25/ghost-of-yotei-sucker-punch-joanna-wang-art-director-interview/)
- [P] "Each region has its own personality, a different seasonal feel, and its
  own color palette." Theme colour: a lemon-yellow (ginkgo), "not orange-yellow,
  not egg-yellow", placed in important spots "almost like dots that players
  connect". — Wang, [Automaton part 1](https://automaton-media.com/en/news/how-does-ghost-of-yotei-feel-so-japanese-even-to-japanese-people-we-talk-to-the-devs-about-the-responsibility-of-making-games-outside-your-own-culture/)
- [S] Each region was tied visually to one of the Yōtei Six. — [Press Start, via
  search summary](https://press-start.com.au/features/2025/10/02/ghost-of-yotei-interview/)
- [S] "wide open sightlines and massive fields large enough to support entire
  herds of animals". — [DBLTAP](https://www.dbltap.com/features/ghost-of-yotei-interview)
- [P] Wang, on fields: "You cannot just have a field and only have its look";
  "we are merging the environments, how the visuals look, with the gameplay".
  — [MobileSyrup](https://mobilesyrup.com/2025/09/25/ghost-of-yotei-sucker-punch-joanna-wang-art-director-interview/)
- [P] Connell (Spoilercast): "some of our first stabs at this were way too
  open". — [PS Blog Spoilercast](https://blog.playstation.com/2025/12/19/ghost-of-yotei-spoilercast-interview-the-games-ending-open-world-design-takezo-the-unrivaled-and-much-more/)
- [S] Dev quote via a press summary: Tsushima was "filled to the brim with thick
  blades of grass across its rolling hills, but it was quite obvious where the
  game's draw distance stopped". — reported via search summary of
  [Push Square](https://www.pushsquare.com/news/2025/09/we-can-now-load-millions-of-assets-ghost-of-yotei-dev-explains-technical-leap-on-ps5)
- 2026 talks: Wang's GDC 2026 Art Direction Summit talk (see Q3). A GDC 2026
  combat talk, "Honing the Blade", also exists but is off topic. —
  [GDC schedule](https://schedule.gdconf.com/session/honing-the-blade-evolving-combat-for-ghost-of-ytei/913736)
- PC version of Tsushima (2024, Nixxes): reviewers found the "Level of Detail"
  setting mainly sets draw distance and is among the costliest settings [S]
  ([Digital Trends](https://digitaltrends.com/computing/ghost-of-tsushima-pc-performance-best-settings)).
  No Nixxes technical write-up on terrain or grass was found.

### Inferences
- Inference: Yōtei's lesson for a small zone is to spend the budget on the
  backdrop and the far view (baked mountains, clouds in front of peaks,
  atmospheric depth). Do not spend it on extra playable ground. The giant
  peak does the work that many mid-distance landmarks would otherwise do.
- Inference: the visible edge of grass draw distance was a known Tsushima
  weakness. Hide it with the far terrain tint (T1.8) and with fog/aerial
  perspective, not with distance alone.

### Transfer rules (inference)
- T5.1 One giant. Place the snow peak so that it is visible from ≥ 90 % of
  route samples, and so that its summit sits 3° to 12° above the horizon from
  the zone centre. For example, at 3 to 6 km away a 2,000 m relative height
  gives about 18° to 34°, which is too tall; scale and distance should be set
  by this angle check. Check: run the angle check from a grid of points.
- T5.2 Bake the backdrop. Make the peaks and far ridges a single low-poly mesh
  (≤ 20k triangles) with a baked colour and normal texture, and with
  height-based aerial-perspective fog in the shader. Do not use a live
  height-field out there. Cost: 1 to 2 draws, 1 to 4 MB of textures.
- T5.3 Seasonal or colour identity per sub-area. Even within one zone, give
  each sub-area one signature colour: valley floor green plus white flowers;
  plateau meadow gold grass plus blue or red flowers; spruce slopes dark
  blue-green; crags warm grey; peaks white. Check: the mean hue of each
  sub-area's ground differs from its neighbours by ≥ 25° or by ≥ 15 % in
  value.
- T5.4 Snow and trace deformation, if wanted: write to a small render-target
  "trail" texture (256^2 to 512^2) around the rider and sample it in the
  terrain and grass vertex shaders. This mirrors Yōtei's deformation and cut
  buffer. Cost: 1 extra small pass per frame.

### Gaps
- Draw distance in km, grass range in m, the terrain tile size for Yōtei, and
  the tessellation factor: not published.
- A full list of Yōtei's regions with their palettes: the search budget ran
  out before I could fetch it.
- Digital Foundry's own measurements: only second-hand coverage found.

---

## Q6. For a 500 x 500 m zone with one mountain backdrop, what rules follow, and how can a script check composition?

### Takeaway
Treat the zone as one Yōtei basin: a backdrop giant, a few flags, a few
single-accent colour fields, narrow passes before reveals, and forests grown by
mask with sightline cones cut out. Verify it with a headless script that samples
routes, computes viewsheds against the height-field and trees, and counts
reveals, silhouettes, colour-field areas and reachability. Tsushima's published
rules (30 s calls to attention, few foliage types per biome, single-species
fields, removal of blocking trees, "see it, reach it") all become numeric
checks.

### Cited Findings
These rules rest on the findings already cited above. The most important:
- [S] A call to attention every 30 s or less; flags stand against the horizon;
  blocking trees are removed. — [Game Developer](https://gamedeveloper.com/design/a-taxonomy-of-weenies-the-landmarks-that-define-i-ghost-of-tsushima-i-)
- [P] Fewer foliage types per biome; pushed colour; reduced texture noise; "if
  you can see it, you can reach it". — [PS Blog Crafting](https://blog.playstation.com/2020/07/09/crafting-the-world-of-tsushima/)
- [P] Single-accent fields ("only white flowers … against the green"). —
  [Automaton](https://automaton-media.com/en/interviews/ghost-of-yotei-pushes-the-limits-of-draw-distance-far-beyond-its-predecessor-thanks-to-the-ps5s-capabilities-we-talk-to-the-devs-about-whats-changed/)
- [P/S] Openness against confinement; the backdrop sells the scale. —
  [GamingBolt on GDC 2026](https://gamingbolt.com/ghost-of-yoteis-world-feels-bigger-than-tsushima-thanks-to-clever-tricks-says-art-director)
- [P] Growth from masks and expressions; ambient effects on the same masks. —
  [PS Blog VFX](https://blog.playstation.com/2021/01/12/how-stunning-visual-effects-bring-ghost-of-tsushima-to-life/)

### Inferences: zone recipe and checker (all inference)

**Budget sketch for a 500 x 500 m zone on a phone (targets, to be measured)**

| Item | Proposed budget |
|---|---|
| Height-field | 513^2 or 1025^2, R16/R32F |
| Mask textures | 2 x RGBA8 at 513^2 (about 2 MB) |
| Trees (instanced) | 3k to 8k, 2 to 3 species, 32 B each |
| Rocks (instanced) | 300 to 1,500 in 3 size classes |
| Grass blades on screen | about 30k to 60k, 7 or 5 verts |
| Draw calls | ≤ 150 phone, ≤ 400 desktop |
| Backdrop mesh | ≤ 20k tris, baked texture |
| Ambient particles | ≤ 500 phone, 1 draw per type |

**Layout recipe**
1. Author the control data by hand in code: river spline, 1 to 2 road or trail
   splines, the landmark list with tiers, 1 to 2 narrow passes, the meadow and
   plateau outlines.
2. Shape the terrain: a base of large forms (valley trough, plateau shelf,
   flanking ridges), then a medium layer of noise kept below about 15° on
   riding ground. Carve the river and roads with a smooth falloff (road grade
   ≤ 12 %, a 1 to 2 m shoulder). Tsushima hand-sculpted for "smooth horse
   navigation" and kept mountains out of the playable core; do the same.
3. Write the exclusion masks: roads, river, landmark plazas, sightline cones
   (T3.5).
4. Run the growth rules (T4.2, T4.4, T1.8, T3.6) and then the ambient-effect
   masks (T4.3, T4.5).
5. Snap everything and validate (T2.2).

**Composition checker (headless script, Node with no GPU, or a worker)**
- Viewshed: from each route sample (every 5 m, eye at 2.4 m mounted), march
  rays to each landmark's sample points (top, middle, base) against the
  height-field. Treat tree crowns as spheres in a coarse 8 m occupancy grid.
  Cost: about 100 samples x 20 landmarks x 3 points x about 100 steps = 600k
  steps, well under a second in JS.
- Reveal count: compare visible-landmark sets between consecutive samples.
  Convert distance to time at the design speed and report reveals per minute
  and the longest gap. Pass if the longest gap is ≤ 15 s and the rate is ≥ 4
  per minute.
- Silhouette: T3.3 sky-behind test plus apparent height ≥ 0.5°.
- Forward guidance: T3.2 coverage ≥ 95 %.
- Giant visibility: T5.1 ≥ 90 % of samples, plus the elevation-angle band.
- Colour fields: flood-fill the accent masks. Pass if there are 3 to 5 fields,
  each ≥ 1,600 m^2, and no more than 1 accent hue per field. Use a
  species-dominance check per 40 m cell (T4.1).
- Openness profile: the visible-area fraction per sample. Require at least one
  compression-then-release event (T3.7) on the main route.
- Reachability: a slope-limited flood fill (T3.8). Count the visible but
  unreachable cells that are not marked as backdrop; this must be 0.
- Clutter: the share of route samples where more than 3 flags crowd the view
  within 20° of each other. Keep it low, in line with Fleming's simplicity and
  "negative space".

**Spacing guidance (inference, scaled from the 30 s rule)**
- At a design gallop of 10 to 12 m/s, a 15 s reveal gap is 150 to 180 m. A
  500 m route then needs about 3 reveals. With the giant always visible, this
  is met by 3 to 5 flags plus terrain-driven vista openings.
- Points of interest the player actually reaches: about 4 to 6 in the zone,
  roughly 100 to 200 m apart. This number is a guess and should be tuned by
  playtest, because Sucker Punch published no distances.

### Gaps
- Sucker Punch has published no numeric POI spacing, field sizes, horse speed,
  slope limits, or viewshed tooling. All the numbers in this section are
  derived and must be tuned by playtest.
- No public source shows Sucker Punch running automated composition checks.
  The checker is a proposal based on their stated rules, not a description of
  their tools.
- Research was cut short by the session's web-search limit. Not yet searched:
  Iki Island art notes, a Yōtei region list, Digital Foundry's original videos,
  Jasmin Patry's SIGGRAPH 2021 lighting talk (which may hold far-terrain or
  atmosphere detail), and art-book excerpts ("The Art of Ghost of Tsushima",
  "The Art of Ghost of Yōtei").
