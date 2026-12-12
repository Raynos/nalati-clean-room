# Rendering a painterly open grassland in three.js (late 2026): technique handbook

Scope: environment rendering and procedural authoring only, for a 500 x 500 m
high-valley zone (grass, river, yurts, poplar and spruce, crags, waterfall,
glacier lake, barrow dungeon, 24-minute day and night, storms) on
three.js 0.187, target iPhone 17 Pro Safari plus desktop.

Labels used below for every technique:
- [3js-phone] shown working in three.js on a phone
- [3js-desktop] shown in three.js or browser WebGPU, desktop only (or no
  phone data published)
- [native] shown only in native engines (console or PC)

Research was done on 2026-12-12. Many "2026" sources are forum posts, Codrops
case studies and third-party blogs; primary vendor sources (Sucker Punch
slides, three.js docs, WebKit blog) are called out where they exist.

---

## 1. Ghost of Tsushima field tech as published by Sucker Punch, and how it maps to three.js

### Takeaway
Sucker Punch published four relevant pieces: Wohllaib's "Procedural Grass"
(GDC 2021), Rockenbeck's "Blowing from the West" wind talk (GDC 2021),
Patry's "Samurai Shading" (SIGGRAPH 2020 PBS course) and Patry's "Lighting,
Atmosphere, and Tonemapping" (SIGGRAPH 2021 Advances). The field look is
not one trick: it is per-blade Bezier grass with Voronoi clumps, one shared
cheap wind field (scrolling noise, not fluid sim) driving grass, trees and
tens of thousands of particles, a physically based sky that lights the
world through SH, haze in a froxel grid, and an art-directed tonemapper
with white balance. Almost all of it maps to three.js instancing plus
vertex shaders; the GPU-compute culling part needs WebGPU (or a CPU/tiled
approximation on WebGL).

### Cited Findings

Grass (Wohllaib, GDC 2021; slides behind GDC Vault, so details come from
summaries and faithful reimplementations):
- The talk covers generating acres of grass within memory and performance
  limits, rendering and animating individual blades, and making thousands of
  blades read as a natural field — [GDC Vault session page](https://gdcvault.com/play/1027214/contactUs)
- Two blade LODs: high 15 vertices, low 7 vertices; the low LOD is used when
  grass is short and much denser — [community breakdown, Stylized Station thread](https://threadreaderapp.com/thread/1688939411575119872)
  (secondary; summarises the talk)
- A 512 x 512 render tile driven by a height map, a grass type map and a
  ground texture; per-blade attributes include position, facing, clump data,
  grass type, height, width, tilt and bend; Voronoi clumping; low-to-high LOD
  transition — from a talk-summary slide deck surfaced only as a search
  snippet (not opened; secondary, unverified), alongside the
  [Stylized Station thread](https://threadreaderapp.com/scrolly/1688939411575119872)
- Blades perpendicular to the camera are stretched horizontally in view
  space "as suggested in the Ghost of Tsushima GDC talk" — [GodotGrass README](https://github.com/2Retr0/GodotGrass)
- A faithful Unity reimplementation of the talk: 15 vertices per blade along
  a cubic Bezier (4 control points from height, width, tilt, bend), vertices
  biased toward the tip; Voronoi clumps with ~10 artist parameters
  (pull-to-centre, point-same-direction, base + random height, width, tilt,
  bend); wind = scrolling 2D Perlin into a sin function that moves control
  points and facing; curved (tilted-outward) normals; normals lerp toward
  terrain normal at distance to kill specular grain; view-space thickening;
  fake AO from blade length; colour = gradient along blade x per-clump colour
  x albedo; distant terrain colour blended toward grass-top colour to mask
  culling — [Unity-Grass by Cain Rademan](https://cainrademan.github.io/Unity-Grass/)
- Fields mix procedurally generated grass triangles with modelled pampas
  stalks and tufts; an early particle-based grass wave looked good but cost
  too much and did not suit trees; the final approach uses two procedural
  gust layers (a large noise pattern scrolling with the wind, plus a
  terrain-scrolling texture for fine motion); the same coarse gust noise
  drives trees and bushes so foliage moves consistently; player/horse push
  grass aside with a damped wave spring-back — [PlayStation Blog, VFX of Ghost of Tsushima](https://blog.playstation.com/?p=345372)

Wind and particles (Rockenbeck, GDC 2021):
- "We're not doing any real modeling of fluid dynamics": one authored wind
  vector (varies with weather), magnitude varied over the map with
  time-varying Perlin noise (visible as gusts across grass); particles add
  higher-frequency curl noise; "vorticles" (invisible wind-generating
  particles with position, orientation, radius, direction) are summed brute
  force from a small global array, working "even up to hundreds of
  vorticles"; particles look ahead several height-map samples and get upward
  velocity so they float over terrain — [Game Developer write-up](https://gamedeveloper.com/design/using-vorticles-to-simulate-wind-in-i-ghost-of-tsushima-i-)
- Art direction asked for "tens of thousands of leaves on screen at any
  moment"; leaves are discs that rotate when landing, float on water and sink
  at waterfalls; a real-time biome system tells one camera-following emitter
  whether it spawned in grassland or forest (replacing hundreds of placed
  emitters), with noise blending between biomes; Guiding Wind particles
  switch to pampas fluff in fields, leaves in forest, ash in burnt areas —
  [PlayStation Blog](https://blog.playstation.com/?p=345372)
- Art director quoted at upwards of 60,000 leaf particles — [search summary of PlayStation Blog coverage](https://blog.playstation.com/2020/07/09/crafting-the-world-of-tsushima/)

Sky, atmosphere, indirect light, tonemapping (Patry, SIGGRAPH 2021):
- "Lighting can deviate from physical correctness"; "Artists can globally
  adjust to achieve desired look" — [Patry 2021 slides](https://advances.realtimerendering.com/s2021/jpatry_advances2021/index.html)
- Atmospheric scattering precomputed into 3D LUTs (altitude, sun/moon angle,
  view angle) with multiple scattering and analytic Earth shadow, resampled
  to 2D per frame; a custom LMS-like 3-primary space chosen to get Rayleigh
  colour right — [Patry 2021](https://advances.realtimerendering.com/s2021/jpatry_advances2021/index.html)
- Haze/fog: froxel grid 128 x 64 x 64, 10 cm to 100 km, exponential slices;
  analytic exponential and sigmoidal height density; ~0.5 ms async on base
  PS4; tricubic filtering to kill noise — [Patry 2021](https://advances.realtimerendering.com/s2021/jpatry_advances2021/index.html)
- Clouds: 768 x 768 paraboloid texture timesliced over 60 frames;
  Henyey-Greenstein g varying with depth (-0.15 to 0.85) for silver lining;
  backscatter x2.16 to fake multiple scattering — [Patry 2021](https://advances.realtimerendering.com/s2021/jpatry_advances2021/index.html)
- Indirect diffuse: quadratic SH probes (16x16x3 per 200 m tile) storing
  irradiance plus SH sky visibility, relit at runtime by projecting the live
  sky to SH (60 us incl. deringing); sun/moon bounce off imaginary ground and
  wall planes modulated by cloud shadow; a 25% "directionality boost" to
  counter flat SH — [Patry 2021](https://advances.realtimerendering.com/s2021/jpatry_advances2021/index.html)
- Exposure is illuminance-based (avoids albedo feedback); local tonemapping
  via a 64x32x64 bilateral grid (~250 us); per-channel tonemapping clips
  saturated colours to cyan/magenta/yellow, so they tonemap in a modified
  ACEScg (red primary x moved 0.713 to 0.75); artists keep 32^3 Photoshop LUTs
  plus a Von Kries white balance folded into a matrix at no cost; night uses a
  Purkinje shift (rod-driven blue shift, constants given) — [Patry 2021](https://advances.realtimerendering.com/s2021/jpatry_advances2021/index.html)

"Samurai Shading" (Patry, SIGGRAPH 2020):
- Art direction called "stylized realism"; deferred Lambert diffuse with
  optional translucency and optional asperity scattering ("fuzz"); GGX
  specular; forward anisotropic GGX with SGGX-filtered aniso maps — [Patry 2020 slides](https://blog.selfshadow.com/publications/s2020-shading-course/patry/slides)
- Asperity scattering (thin single-scattering fuzz layer, anisotropic) is
  used on moss, felt, horse coats and some cloth; the cheap deferred version
  uses fixed density 0.5, fibre = vertex normal, fibre albedo 5x Lambert,
  diffuse = lerp(Lambert, Fuzz, fuzziness), plus wrap lighting with n = 2,
  w = 0.2; "inexpensive enough to be used on PlayStation 4 hardware" —
  [Patry 2020 slides](https://blog.selfshadow.com/publications/s2020-shading-course/patry/slides)
- Detail maps: solve a synthesized map so that synthesized (x) tiled detail
  (overlay blend) equals the artist's target; Reoriented Normal Mapping for
  normals — [Patry 2020 slides](https://blog.selfshadow.com/publications/s2020-shading-course/patry/slides)

Ghost of Yotei (2025) additions:
- Grass and renderable counts doubled with a GPU compute renderer; >1M
  trees/rocks/bushes on far mountains culled to ~60,000 items; flower fields
  generated at runtime with the same GPU-driven path; clouds now render in
  front of geometry with per-texel average depth (parallax while scrolling)
  and squared depth for opacity; a light-space cloud shadow map drives god
  rays in volumetric fog; artists place "god ray targets" where light breaks
  through — [PlayStation Blog, Ghost of Yotei tech deep dive](https://blog.playstation.com/?p=411201)
- The art director wanted Yotei to look like a "living painting"; "When the
  wind blows, the trees know how strong the wind is" — [GamesRadar](https://www.gamesradar.com/games/open-world/ghost-of-yoteis-art-director-wanted-the-rpg-to-look-like-a-living-painting-but-the-detail-required-stresses-even-me-out-when-the-wind-blows-the-trees-know-how-strong-the-wind-is)

Three.js and WebGPU equivalents that exist:
- False Earth (three.js, TSL, WebGPU, Mar/Apr 2026): per-blade params in a
  storage buffer (64 bytes per blade), Voronoi clusters blending between the
  two nearest centres to avoid seams, compute frustum culling appending to a
  visible-index buffer + `geometry.setIndirect()`, ~80% of blades never reach
  the vertex shader, three LOD tiers (15 segments 0-5 m, 5 segments 5-20 m,
  2 segments to horizon) with per-instance jitter on the distance test to hide
  rings, height AO, distant desaturation, "over a million" blades —
  [Codrops, False Earth](https://tympanus.net/codrops/2026/04/21/false-earth-from-webgl-limits-to-a-webgpu-driven-world/) [3js-desktop]
- threejs-grass (open source): infinite terrain-aware WebGPU grass, 12
  presets, four LODs, wind, interaction, tile streaming — [threejs-worldgen grass](https://askalice.github.io/threejs-worldgen/grass/) [3js-desktop]
- Codrops "fluffiest grass" tutorial (Feb 2025, WebGL era) references Tsushima
  — [Codrops](https://tympanus.net/codrops/2025/02/04/how-to-make-the-fluffiest-grass-with-three-js/) [3js-desktop]

### Inferences
- Mapping for this game (all WebGL-feasible today): one `InstancedMesh`
  per LOD ring with a single 15-vertex (near) and 7-vertex (far) blade strip;
  Bezier evaluated in the vertex shader from per-instance attributes (or
  attributes derived in-shader from hashed world position, so no per-blade
  buffer is needed); clump ID from a Voronoi of world XZ; one global
  "wind texture" (large scrolling gust noise) sampled identically by grass,
  poplar leaves, spruce sway, river spray and particles so the field moves as
  one — that shared field is the single most "Tsushima" thing.
- The "living" quality comes from coupling: gusts visible as light/colour
  waves (blade normal bends so the sheen moves), the same gust lifting
  pampas fluff/flower petals, and cloud shadows sliding over it. The project
  already has wind and cloud shadows; the missing pieces are per-clump colour
  variance, view-space thickening, normals rounding, distance normal blend
  to terrain, and particle coupling.
- Use Patry's cheap deferred fuzz (lerp Lambert to fuzz + wrap n=2, w=0.2) on
  felt yurts, moss and sheep-wool props: it is a few ALU ops in a forward
  shader and directly addresses "flat-colour materials" on felt.
- The exposure lesson matters for a 24-minute cycle: drive exposure from
  sun+sky illuminance (known analytically from the sky model), not from
  measured scene luminance, so the field does not pump as it fills the view.
- Purkinje shift is a few lines and gives "blue night, not grey night" for
  free; the white-balance-as-matrix trick gives the art-directed warm sun /
  cool sky control without an extra LUT.

### Gaps
- I could not open Wohllaib's GDC slides; exact blade counts per tile,
  density numbers and the grass lighting model (translucency, specular
  "glint") are only known via secondary sources.
- No published Sucker Punch numbers for flower drifts in Tsushima.

---

## 2. Painterly and gouache looks in real time

### Takeaway
Two families exist: (a) screen-space painterly filters (Kuwahara variants,
line integral convolution strokes, paper/canvas overlays), which are proven
in three.js but are expensive full-screen passes that flicker unless
temporally stabilised; and (b) "authored" painterly shading in the materials
(value grouping by quantised or remapped N.L, shadow tints instead of
darkening, noise-broken terminator, soft spherical foliage normals, fog and
line fading for readability). Shipped games that read as paintings in motion
(Tsushima/Yotei, Sable, BotW) lean on family (b) plus atmosphere; family (a)
is best used lightly, at reduced resolution, and stabilised.

### Cited Findings
- Kuwahara in three.js (Heckel): structure tensor pass (3x3 Sobel) -> Kuwahara
  pass -> final pass (quantisation, two-point colour interpolation,
  saturation 1.5, ACES, paper texture). Box Kuwahara looks "boxy"; Papari
  circular 8-sector version balances quality/perf; Gaussian weights are
  costly, Kang's polynomial weights are cheaper; anisotropic version needs
  alpha >10 (author uses 25) and is the most expensive; recommends the
  polynomial Papari variant for most cases — [Maxime Heckel, On Crafting Painterly Shaders](https://blog.maximeheckel.com/posts/on-crafting-painterly-shaders) [3js-desktop]
- "What the Rain Saw" (three.js, Dec 2026): HDR base -> structure tensor on
  c/(1+c) (so lamps do not swamp walls), blurred twice -> anisotropic
  Kuwahara (8 sectors, polynomial weights, sharpness 16), brush radius grows
  with depth (2.4x at 33 m) -> temporal reprojection (85% history, history
  clamped to 3x3 neighbourhood) -> LIC brush strokes (~28 px, "boil" every
  2 s) -> stroke relief modulates brightness only, never colour -> canvas
  weave and grain. Kuwahara runs at 75% resolution; capping sample radius 9
  to 6 cut cost from 54 ms to 29 ms on an Intel iGPU at 720p; an Adreno 610
  phone lost its WebGL context, so it drops quality tiers; phones keep strokes
  static. Anything meant to move must come after the temporal pass;
  translucent curtains broke reprojection — [Codrops, What the Rain Saw](https://tympanus.net/codrops/2026/12/02/what-the-rain-saw/) [3js-phone at reduced tier]
- Kuwahara-style filters "tend to flicker once the scene moves" — [Codrops, What the Rain Saw (search summary)](https://tympanus.net/codrops/?p=126808)
- Susurrus (three.js, Apr 2026): a simplified Kuwahara (no tensor pass) is
  the only post pass and "the basis of the whole visual style"; author tuned
  the Kuwahara first before finishing models; goal was smooth mobile, no
  benchmarks given — [Codrops, Susurrus](https://tympanus.net/codrops/2026/04/24/susurrus-crafting-a-cozy-watercolor-world-with-three-js-and-shaders/) [3js-desktop, mobile claimed]
- "Still" (three.js WebGPU/TSL, Sep 2026): toon N.L remapped between two
  thresholds and quantised to two bands; shadow and highlight are tints of
  base colour; low-amplitude world-space fBm on the threshold breaks the band
  edge; ink-wash ground shadow = inverted shadow map through smoothstep,
  noise-mottled, with a darker contour kept constant width via fwidth;
  full-frame silk/paper weave multiplied over the scene ("the grid belongs to
  the painting's ground, not to any one object") — [Codrops, Still](https://tympanus.net/codrops/2026/09/09/still-from-akira-to-ink-wash-building-a-generative-garden-in-webgpu/) [3js-desktop]
- Painterly foliage: put a proxy sphere around leaf cards and transfer its
  normals; per-clump smoothing gives more definition than whole-tree
  smoothing; normals can also be computed in the vertex shader but are harder
  for asymmetric trees — [Unreal forum, stylized fluffy tree](https://forums.unrealengine.com/t/stylized-fluffy-tree-style/625736);
  [Anime foliage pipeline tutorial](https://trungduyng.substack.com/p/tutorial-blender-anime-foliage-pipeline)
- Sable (Shedworks, GDC 2022): flat shading; lighting added first for
  readability; distance fog "really, really key" for mid/long range and
  per-biome tone, and the framework for day/night; line opacity fades with
  distance to hide pop-in — [Game Developer](https://www.gamedeveloper.com/marketing/how-shedworks-refined-the-art-of-sable-in-pursuit-of-readability) [native]
- BotW art direction: chosen to make it "easy to lie" and to balance
  playability with realism; slogan "refreshing and full-flavoured" guided
  shaders, lighting, terrain and weather — [Thumbsticks GDC17](https://www.thumbsticks.com/gdc17-designing-zelda-breath-of-the-wild/);
  [Nintendo Everything](https://nintendoeverything.com/zelda-breath-of-the-wild-art-director-on-how-the-wind-waker-hd-shaped-the-games-art-style/) [native]
- 11-11 Memories Retold: graphics programmer Alexander Birke built a
  "painterly render pipeline", inspired by Monet and Turner — [Engadget](https://www.engadget.com/2018-11-15-11-11-memories-retold-paint-art-aardman.html) [native]
- Genshin: "PBR based stylized rendering" with two custom pipelines (Unity
  Dojo talk) — [search summary of Unity Dojo slides](https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi) [native]
- Particle/stroke painterly renderer in three.js after Meier 1996 —
  [brush-renderer](https://www.github.com/madblade/brush-renderer) [3js-desktop]

### Inferences
- For "a living gouache", the weight should sit in material and lighting
  design, with only a light screen-space layer:
  1. Value grouping: remap N.L (or the shadowed sun term) through a soft
     2-3 step ramp with a noise-perturbed threshold (Still's trick) so forms
     read as a few painted values, not smooth CG gradients.
  2. Shadow tint, never grey: shadowed colour = albedo x (sky irradiance,
     which is blue) + a violet bias, i.e. lerp toward a per-time-of-day
     "shadow colour" from the colour script, rather than multiplying by a
     scalar. Keep ambient strongly sky-coloured; the sun term warm.
  3. Brush breakup in object space: a low-frequency world-space or
     triplanar "stroke" noise that perturbs normals and albedo hue/value by
     a few percent, oriented along slope or along the surface's main
     curvature; stable in motion because it is attached to surfaces.
  4. Atmosphere does half the painting: layered sky-blue haze by distance
     (aerial perspective) groups far hills into flat value planes, which is
     exactly what painters do; Sable and Tsushima both say fog is key.
  5. Edge softening: Gouache has soft-lost edges in the distance and crisp
     edges near; a depth-scaled small blur or a reduced-res Kuwahara only on
     far depths gives that without smearing the foreground.
  6. Paper/canvas: a subtle screen-space or world-space grain multiply
     (Still, What the Rain Saw) unifies foreground and distance; keep it
     under ~3-5% amplitude so it does not read as a filter.
- What looks cheap: full-screen Kuwahara at native res (watercolour smear,
  flicker, unreadable text-like boil), hard 2-band toon on everything,
  outlines on foliage, paper texture that swims with the camera at high
  contrast. What holds up in motion: surface-attached breakup, temporal
  stabilisation, value grouping via lighting ramps, haze layers.
- Cost on phone: anisotropic Kuwahara costs ~29 ms on an Intel iGPU at 720p
  even after tuning (What the Rain Saw), so on iPhone it must run at half
  resolution or less, on far depth only, or be replaced by a cheaper
  generalized 4-8 sector version with small radius. Treat it as optional.

### Gaps
- No primary technical sources found for Okami, Eastward, Dordogne, Arcane
  environments, Sable's line shader or BotW's grass/lighting shaders; these
  are art-direction references only in these notes.
- No published phone timing for any Kuwahara variant in three.js.

---

## 3. Sky and atmosphere

### Takeaway
The state of the art is LUT-based physically based sky (Bruneton or
Hillaire): transmittance, multiple-scattering, sky-view and aerial
perspective LUTs, all cheap to sample. In three.js, takram's
three-atmosphere (Bruneton) and three-clouds exist and are Beta; a
Hillaire-style LUT sky is easy to write by hand and is the mobile-safe
choice. Volumetric raymarched clouds work in three.js on desktop but are
pixel-bound; for a phone, painted 2D/2.5D cloud layers with a cloud
shadow map are the safe route, which is also what reads as "painted".

### Cited Findings
- Hillaire 2020: "a set of simple look up tables and parameterizations to
  render a sky and its aerial perspective" — [Hillaire, A Scalable and Production Ready Sky and Atmosphere Rendering Technique](https://diglib.eg.org/handle/10.1111/cgf14050)
- pl-sky: transmittance LUT, multiple-scattering LUT, sky-view LUT and 3D
  aerial-perspective LUT — [pl-sky](https://github.com/hoffstadt/pl-sky) [native]
- webgpu-sky-atmosphere: standalone WebGPU Hillaire implementation, sky as a
  post-process, LUT-only renderer option — [awesome.ecosyste.ms listing](https://awesome.ecosyste.ms/projects/github.com%2Fjolifantobambla%2Fwebgpu-sky-atmosphere) [browser, desktop]
- takram three-atmosphere: Bruneton precomputed scattering for three.js/R3F;
  WebGPU/TSL support added in 0.18.0, requiring three >= 0.182; viewpoint must
  be above the inner sphere; packages are Beta — [three-atmosphere changelog](https://app.unpkg.com/@takram/three-atmosphere@0.19.1/files/CHANGELOG.md);
  [README](https://unpkg.com/@takram/three-atmosphere@0.13.2/README.md) [3js-desktop]
- takram three-clouds: volumetric clouds as a postprocessing-library effect
  (not compatible with the three.js examples EffectComposer); WebGPU support
  was work in progress at last check — [three-clouds README](https://cdn.jsdelivr.net/npm/@takram/three-clouds@0.7.4/README.md) [3js-desktop]
- "Volumetric clouds game ready" (three.js, GLSL): FBM baked into a 3D
  texture at load, raymarched with blue-noise jitter, depth prepass to stop at
  geometry; ~60 fps on a GTX 1060 but one user got 11 fps on an RTX 2080
  ("pixel-bound"); no mobile data — [three.js forum](https://discourse.threejs.org/t/volumetric-clouds-game-ready/86598) [3js-desktop]
- Tsushima clouds were a 768 x 768 paraboloid texture timesliced over 60
  frames — [Patry 2021](https://advances.realtimerendering.com/s2021/jpatry_advances2021/index.html) [native]
- Yotei: cloud map stores average depth per texel (parallax while
  scrolling) and squared depth for opacity; three frames blended for smooth
  motion; light-space cloud shadow map drives god rays — [PlayStation Blog](https://blog.playstation.com/?p=411201) [native]
- Horizon Zero Dawn's volumetric cloudscapes (reference for raymarched
  clouds) — [Schneider, Advances 2015](https://www.advances.realtimerendering.com/s2015/The%20Real-time%20Volumetric%20Cloudscapes%20of%20Horizon%20-%20Zero%20Dawn%20-%20ARTR.pdf) [native]
- Frostbite physically based sky, atmosphere and clouds — [EA Frostbite, Hillaire 2016](https://media.contentapi.ea.com/content/dam/eacom/frostbite/files/s2016_pbs_frostbite_sky_clouds.pdf) [native]
- AURELIA (three.js r180, WebGL 2, Nov 2026): light shafts, mist and storm
  light from one atmosphere; weather changes horizon, ambient and clouds;
  volumetric clouds you can fly into incl. storm anvils; desktop recommended
  — [three.js forum, AURELIA](https://discourse.threejs.org/t/aurelia-a-real-time-landscape-you-can-fly-through/97841) [3js-desktop]
- Forest environment (three.js r187 WebGPU) used fake god-ray shafts as one
  instanced mesh placed over canopy gaps, fading as the viewer approaches;
  40-50 fps on iPhone 16 Pro at high settings — [three.js forum, Forest environment](https://discourse.threejs.org/t/forest-environment-built-with-three-js-and-webgpu/96126) [3js-phone]
- Genshin (third-party analysis): sky colour rendered to a 128x128 texture
  from current lighting and reused for water reflections and fog — [search summary of parsers.vc analysis](https://parsers.vc/news/250124-the-art-of-game-rendering--a-deep-dive-into) (unofficial) [native]

### Inferences
- Recommended mobile sky for this zone: Hillaire transmittance (256x64) +
  multi-scatter (32x32) LUTs computed once at load (or when weather changes),
  a sky-view LUT (~192x108) re-rendered every few frames as the sun moves, and
  aerial perspective as an analytic or small froxel LUT sampled per pixel in
  every material. This replaces the "smeared noise sky" with a correct
  gradient whose horizon automatically matches the haze on far hills, which is
  how you get "sky-blue haze layering the far hills" for free.
- Then art-direct it: Tsushima's "deviate from physical" rule — add a per-time
  colour script that tints Rayleigh/Mie and haze colour, and boost haze
  density in layers (sigmoidal height falloff = valley mist sitting low).
- Clouds that read as painted on phone: 2-3 layers of 2D cloud sheets on a
  dome or paraboloid, density from baked FBM/Worley at load, lit with a
  two-tone (sun-side warm, shade-side cool violet) ramp plus silver lining
  from HG phase; the same density texture, projected along the sun, is the
  cloud shadow map for terrain and grass (already liked). For the storm,
  animate coverage and darken; add a few hero cumulonimbus as raymarched
  impostors rendered at low res and timesliced (Tsushima-style), or as
  billboarded cloud cards.
- Storms in plain sight: rain curtains as large scrolling vertical cards under
  the storm cell, attenuated by aerial perspective; lightning as a flash of
  the sky LUT intensity plus an emissive bolt mesh generated by midpoint
  displacement; wet-surface darkening and specular boost driven by a global
  wetness value.
- Stars and moon: procedural star field in the sky shader (hashed cells),
  moon as a lit sphere impostor; Purkinje shift for night colour (section 1).
- God rays: on phone, screen-space radial blur from the sun position masked
  by depth, or Forest-environment style shaft meshes; true volumetric fog
  shafts only on desktop.

### Gaps
- No phone timings found for takram atmosphere or any three.js raymarched
  clouds.
- I did not confirm Hillaire's published per-platform timings.

---

## 4. Terrain and rock

### Takeaway
"Striped cliffs" come from height-only strata and stretched planar UVs. The
fixes are: triplanar (or biplanar) sampling of procedural detail, strata
driven by a warped height (domain warp + slope noise) rather than raw height,
cliffs as separate meshes (SDF + marching cubes is now proven in three.js for
100K rocks), and material blending by slope, height, curvature and wetness
with noise-broken transitions.

### Cited Findings
- Triplanar mapping: sample three axis projections and blend by world normal;
  makes cliffs and caves easy to texture — [Tuts+ triplanar](https://code.tutsplus.com/use-tri-planar-texture-mapping-for-better-terrain--gamedev-13821a)
- Improved triplanar projections (Jason Booth) — [Medium](https://medium.com/@jasonbooth_86226/improved-triplanar-projections-b990a49637f9)
- Height alone makes terrain look striped; two slope rules (dirt, cliff rock)
  with slope noise "breaks the contour lines up so the result never reads as
  a clean mathematical band"; a triplanar sharpness control — [Terraforge forum post](https://forums.unrealengine.com/t/brahoule-studio-terraforge-material-builder-for-voxel-landscape/2746543) [native]
- Stylised cliff materials expose "large warp, creases, small folds, outline
  break" to break layering — [Superhive product listing](https://superhivemarket.com/products/stylized-rock-cliff-substance-material) (marketing page)
- 100K procedural rocks in three.js: each rock a sphere carved by 14-22
  randomised smooth cuts (SDF), polygonised by marching cubes at two
  resolutions, then icosahedron and box impostors; 8 base shapes x 4 LODs =
  32 draw calls; per-instance scale, squash, rotation, colour, wetness,
  roughness; no textures; FBM colour and normal perturbation near, flat far;
  normal perturbation fades at half the LOD2 distance (saves 12 noise evals
  per fragment); shadow map re-rendered only when the camera moves 4+ units —
  [three.js forum, 100K Procedural Rocks](https://discourse.threejs.org/t/100k-procedural-rocks-brutally-optimized/89578) [3js-desktop]
- Marching cubes for an open world in the browser (2026 series) — [Cinevva blog part 07](https://app.cinevva.com/blog/2026-02-25-open-world-browser-part-07-marching-cubes)
- Yotei uses tessellation for terrain detail and a runtime displacement
  buffer for snow — [PlayStation Blog](https://blog.playstation.com/?p=411201) [native]
- Patry's detail-map layering (solve base so base overlay tiled-detail =
  target; RNM for normals) — [Patry 2020](https://blog.selfshadow.com/publications/s2020-shading-course/patry/slides) [native]

### Inferences
- Strata without stripes: compute strata coordinate s = height + warp(xz)
  (two-octave domain warp, amplitude several metres) + dip (a tilted plane so
  layers are not horizontal), then feed s into a 1D band function whose band
  widths themselves vary by noise; multiply band contrast by a slope mask and
  by a large-scale "erosion" noise so bands appear in patches, never
  continuous. Add vertical streaks (water staining) by stretching noise along
  the gradient direction down the cliff.
- Cliffs as meshes: build crags from SDF (box/sphere unions with smooth
  min, cut by planes for fractured faces, displaced by ridged noise), run
  marching cubes at load into a few unique shapes, instance with transforms,
  and texture with triplanar stroke-noise. Planar fracture cuts are what make
  rock read as rock instead of blobs.
- Layered ground materials, all procedural: grass soil, scree (slope 30-40
  degrees under cliffs, Voronoi pebble pattern), river gravel (Voronoi cells
  with per-cell hue, wet darkening near water line), mud and paths (a path
  distance field baked into a mask texture, darker/wetter with ruts), snow
  (above an altitude band and on up-facing normals, with noise-broken edge
  and blue-violet shadowed snow). Bake the masks once at load into a
  terrain-sized splat texture (e.g. 1024^2 over 500 m = ~0.5 m texel) and add
  per-pixel triplanar detail near the camera only.
- Parallax: on phone, skip POM; use normal-only detail plus height-blended
  material transitions (blend by height of each layer's pattern, not alpha),
  which gives most of the depth read cheaply.
- Decals: path edges, moss on rocks (up-facing mask), lichen spots
  (Voronoi), burial-mound stone rings — as world-space projected masks in
  the terrain shader rather than separate decal meshes, to save draws.

### Gaps
- No published three.js phone timings for triplanar terrain at full screen.
- No primary source found for a specific "warped stratigraphy" shader.

---

## 5. Vegetation variety: trees, bushes, flowers, reeds; impostors and LOD

### Takeaway
Procedural tree geometry is now a solved, MIT-licensed problem in three.js:
EZ-Tree (with LODs and a shared wind update) and a new `TreeGenerator` addon
in three.js examples (branches only, deterministic, pipe-model forking).
Painterly canopies come from leaf cards with spherical/clump-transferred
normals and shared wind. Impostors (octahedral or simple billboards) carry
the distance. A phone has managed ~500 tree instances plus custom grass at
40-50 fps (iPhone 16 Pro, WebGPU).

### Cited Findings
- EZ-Tree: procedural tree generator, dozens of parameters, MIT, npm
  `@dgreenheck/ez-tree`; `generateLODs()` builds a `THREE.LOD` whose levels
  share bark and leaf materials so `update()` animates wind for all levels —
  [EZ-Tree GitHub](https://github.com/dgreenheck/ez-tree); [Codrops, Fractals to Forests](https://tympanus.net/codrops/2025/01/27/fractals-to-forests-creating-realistic-3d-trees-with-three-js/) [3js-desktop; used in phone demo below]
- three.js `TreeGenerator` (examples/jsm/generators): grows trunk, branches
  and twigs as tapered tubes with a parallel-transport frame, pipe-model
  forking, golden-angle roll, phototropism, flared root, gravity droop; one
  indexed BufferGeometry (position + normal); branches only, foliage is a
  separate layer; deterministic per seed — [three.js docs, TreeGenerator](https://threejs.org/docs/pages/TreeGenerator.html)
- Forest environment (three.js r187, WebGPU): six EZ-Tree models instanced to
  ~500 trees, custom grass, falling leaves, spores; most objects moved to a
  meshlet pipeline (not grass or leaves); 30-35 fps base M1 at 1080p and
  40-50 fps iPhone 16 Pro at high; whole scene ~11.7 MB — [three.js forum](https://discourse.threejs.org/t/forest-environment-built-with-three-js-and-webgpu/96126) [3js-phone]
- Space colonisation (Runions et al. 2007) for tree crowns — [Algorithmic Botany paper](https://www.algorithmicbotany.org/papers/colonization.egwnp2007.pdf); three.js implementation — [Torsten Gustafsson](https://torstengustafsson.github.io/pages/projects/treegeneration)
- Spherical/clump normal transfer on leaf cards (see section 2) — [Unreal forum](https://forums.unrealengine.com/t/stylized-fluffy-tree-style/625736)
- Tsushima: the same coarse gust noise drives grass, trees and bushes —
  [PlayStation Blog](https://blog.playstation.com/?p=345372)
- Procedural flowers in three.js: seeded Catmull-Rom stems swept into tubes,
  growth value revealing stems, leaves unfurling; stems merged into one draw;
  per-frame DataTexture carries only changing values; low-poly shadow
  proxies on a separate layer — [Codrops, Still](https://tympanus.net/codrops/2026/09/09/still-from-akira-to-ink-wash-building-a-generative-garden-in-webgpu/) [3js-desktop]
- False Earth spawns flowers in compute with a circular buffer indexed by
  atomicAdd; flowers have Fresnel rim and travelling petal wave — [Codrops, False Earth](https://tympanus.net/codrops/2026/04/21/false-earth-from-webgl-limits-to-a-webgpu-driven-world/) [3js-desktop]

### Inferences
- Species recipes in code:
  - Poplar (Populus, columnar or Asian black poplar along rivers): tall
    straight trunk, many short upward-angled branches (low branch angle,
    strong phototropism in TreeGenerator terms), narrow crown; leaf cards
    small and dense; leaves flutter (poplar's signature) via a high-frequency
    per-card rotation keyed by card ID + gust amplitude, and silver underside
    flashes by flipping normal/albedo on backfaces.
  - Tian Shan spruce (Picea schrenkiana): very narrow conical crown; build
    as a trunk plus whorls of drooping branch "fans" (each fan a curved
    card strip with needle-texture procedurally drawn into an atlas at load),
    sway mostly at the top; dark blue-green with violet shadow side.
  - Elm/willow/bushes: space colonisation into a round crown, leaf-card
    clusters with clump-transferred normals.
- Leaf card texture: draw leaf silhouettes into a canvas/render target at
  load (procedural, no image files), with alpha-to-coverage under MSAA
  (works with the existing MSAA) to avoid alpha-test aliasing.
- Wind in branches: per-vertex hierarchy weights baked at generation
  (trunk 0, branch tips 1, leaf phase random) — the standard "main bend +
  branch detail + leaf flutter" layering, all keyed off the global gust
  texture.
- LOD and impostors: near mesh (full), mid (fewer branches, merged cards),
  far = octahedral or 8-direction impostor baked at load by rendering each
  generated tree into an atlas; beyond ~150 m in a 500 m zone, a single
  "forest band" mesh tinted by aerial perspective may be enough.
- Density budget guidance (inference from the phone demo): hundreds of
  instanced trees with a handful of unique generated shapes is fine on a
  current iPhone; unique tree geometry count matters more for memory and
  draw calls than instance count.
- Flowers: instanced wildflower heads on the grass system (same instancing,
  different blade type) clustered by a low-frequency "drift" noise so they
  appear as painted drifts rather than uniform speckle; reeds along the
  river as another blade type keyed to distance from water.

### Gaps
- No published three.js octahedral impostor phone benchmark found.
- TreeGenerator release version not confirmed (docs page has no version).

---

## 6. Water: river, waterfall, glacier lake

### Takeaway
No ready-made three.js WebGPU river shader combines flow maps, depth foam and
a stylised look; it is assembled from known parts: flow-map two-phase UV
scrolling, depth-difference shoreline foam and absorption colour, cheap
planar or sky-probe reflection, and particle/card mist. Full reflection and
refraction passes are what makes water expensive on phones.

### Cited Findings
- Flow-mapped foam: two out-of-phase scrolling copies of a foam pattern
  blended so motion is continuous; a mask decides where foam appears;
  shoreline distance from depth intersection, crest strength from normal or
  displacement — [GameDev.net shaderlab 53](https://gamedev.net/shaderlab/53-foam-with-flow-mapping/)
- Depth-based shoreline: shallow colour from water-column depth, animated
  foam band at the beach — [WaterThreeJS](https://gitee.com/theyn/WaterThreeJS); shoreline from inverse terrain height — [three.js forum unlit water with foam](https://discourse.threejs.org/t/unlit-water-shader-with-foam/11641)
- Water typically needs extra scene renders for refraction, reflection and
  caustics, which is why it is expensive on phones — [three.js forum, Shade WebGPU thread (search summary)](https://discourse.threejs.org/t/shade-webgpu-graphics/66969?page=10)
- The official `Water` addon is WebGL-based; for TSL reflections the
  reference is the `webgpu_reflection` example — [three.js forum, TSL reflections](https://discourse.threejs.org/t/problem-with-tsl-reflections/77082)
- Susurrus water: very low-res `MeshReflectorMaterial` + animated shader plane
  above it + adjusted lighting, "dirty" but cheap — [Codrops, Susurrus](https://tympanus.net/codrops/2026/04/24/susurrus-crafting-a-cozy-watercolor-world-with-three-js-and-shaders/) [3js, mobile claimed]
- Stylised water in R3F tutorial — [Codrops, stylized water](https://tympanus.net/codrops/2025/03/04/creating-stylized-water-effects-with-react-three-fiber/)
- Tsushima leaves float with the current and sink at waterfalls — [PlayStation Blog](https://blog.playstation.com/?p=345372) [native]

### Inferences
- Braided river: build the channel network procedurally (braids as a
  graph of splines down the valley), carve it into the heightfield, and bake
  a flow-direction texture from spline tangents (plus speed from slope).
  The water surface shader uses two-phase flow-map scrolling of procedural
  ripple normals; braid bars of gravel show through shallow water via depth
  (water surface height minus terrain height, available analytically since
  you own the heightfield — no depth texture needed).
- Colour: glacial meltwater is milky turquoise; absorption by depth from
  pale turquoise at edges to deeper teal; foam where flow speed or slope is
  high (rapids) and along banks (distance-to-bank from the baked mask).
- Reflection on phone: sample the sky-view LUT / an environment probe by
  reflected direction (no extra scene pass), plus screen-space reflection
  only on desktop. For the glacier lake, a planar reflection at quarter
  resolution on desktop; on phone, sky probe plus a mirrored, blurred
  silhouette of the far ridge (a pre-rendered strip) holds up surprisingly
  well because the lake is calm and far.
- Waterfall: a few curved, scrolling strip meshes with stretched noise,
  white at the lip, plus instanced mist cards at the base driven by the global
  wind; a soft additive "spray halo" that scales with sun backlight.
- Shoreline blending: wet darkening of terrain in a band above the water
  line (from the same height difference), not a cyan halo.

### Gaps
- No three.js phone timings for any of these water setups.
- No official three.js WebGPU river/flow-map example found.

---

## 7. Interiors and fire light: torch-lit barrow

### Takeaway
three.js r185+ ships Forward+ clustered lighting for WebGPURenderer
(point lights, spot lights added in r187), with a 128-light IBL example; in
benchmarks clustered lighting is far cheaper than forward past ~8 lights.
On WebGL (and as a phone-safe fallback), the reliable approach is few real
lights plus baked or analytic light pools: per-vertex or lightmap-baked
irradiance from torches computed at load, flicker as a global modulation,
and one shadowed hero light.

### Cited Findings
- `ClusteredLighting` (Forward+) overrides default lighting in
  WebGPURenderer; params maxLights, tileSize, zSlices, maxLightsPerCluster;
  `ClusteredLightsNode` default maxLights 1024; point and spot lights without
  shadows are clustered, others use default lighting — [three.js docs, ClusteredLighting](https://threejs.org/docs/pages/ClusteredLighting.html);
  [ClusteredLightsNode](https://threejs.org/docs/pages/ClusteredLightsNode.html)
- r185 added clustered (Forward+) lighting and removed TiledLighting; r187
  added spot lights to clustered lighting — [Utsubo three.js 2026 changelog](https://www.utsubo.com/blog/threejs-2026-what-changed) (third-party summary)
- A `webgpu_lights_clustered_ibl` example (128 point lights over SkyMesh
  PMREM) is listed on a mirrored PR; a May 2026 PR fixed clustered point
  lights not matching forward falloff — [PR mirror](https://gh.mise.run.place/mrdoob/three.js/pull/33679) (unofficial mirror)
- Benchmark (M1 Pro, Safari 26.6/Chrome 151, three.js r186): 32 forward
  lights cost three.js 53 ms GPU on WebGPU; 512 clustered lights 115-168 ms
  in Chrome for three.js/Babylon, 44-62 ms for all engines in Safari; author:
  "past about 8 lights, use clustered lighting" — [mvaligursky benchmarks](https://github.com/mvaligursky/webgpu-webgl-benchmarks) [desktop]
- A second suite reports three.js 45 ms for 31 forward lights vs 8 ms for 256
  clustered ones (Safari 26, M1 Pro) — [endel benchmarks (search summary)](https://github.com/endel/webgpu-webgl-benchmarks) [desktop]
- Tsushima interiors: tetrahedral SH probe meshes for towns/castles override
  the grid; probes classified interior/exterior with an interior mask to stop
  leaks; local lights do not contribute indirect light; cube-map shadow
  tracing for interiors — [Patry 2021](https://advances.realtimerendering.com/s2021/jpatry_advances2021/index.html) [native]

### Inferences
- Barrow on iPhone, WebGL path: bake torch irradiance into vertex colours or
  a small lightmap at load (you own the geometry, so a CPU or GPU bake with
  a few hundred rays per texel is a one-off cost), store per-torch
  contributions in separate channels or as a small set of "light pool"
  analytic spheres evaluated in the shader (cheap: distance falloff x N.L, no
  shadows), and multiply by a flicker curve per torch. Keep 1-2 real shadowed
  point lights near the player (the torch he carries).
- Gold that reads as gold: metallic F0 ~ (1.0, 0.78, 0.34) with
  moderately low roughness, and crucially something warm and bright to
  reflect — a small local cube probe captured at load inside the barrow (or
  an analytic "torch glints" environment), otherwise metal reflects the
  outdoor sky and reads as grey or brown. Add bloom threshold just under the
  torch specular peaks.
- Fog in shafts: a single additive volumetric cone/card per shaft with
  depth-fade and noise scroll, or a low-res froxel raymarch on desktop.
- Stone halls without box rooms: generate the barrow from a corridor graph
  swept with irregular arch profiles (lofted cross-sections with noise),
  corbelled stone courses as a procedural pattern (see section 9), floors
  with uneven slabs; cut alcoves by CSG-like subtraction at build time.
- WebGPU path: clustered lighting allows dozens of unshadowed torches, but
  the benchmarks above say even clustered lights are not free on Apple GPUs
  (tens of ms for hundreds of lights on an M1 Pro); keep counts to a few dozen.

### Gaps
- No phone benchmark of three.js clustered lighting found.
- iPhone 17 Pro GPU specifics not researched (no source found).

---

## 8. Lighting quality: shadows, AO, GI, tone mapping, AA, bloom

### Takeaway
For an outdoor zone the big wins are: correct sky-driven ambient (SH from
the live sky, times a baked sky-visibility/AO term), warm sun with a
coloured bounce term, cascaded or camera-fitted soft shadows, and a tonemap
that does not hue-shift saturated colours. three.js WebGPU has TRAA, SSGI,
GTAO nodes and soft PCF by default; phone costs are unpublished.

### Cited Findings
- r182: `PCFShadowMap` became soft; `PCFSoftShadowMap` deprecated (removed in
  r186); r183 improved WebGPU shadows and may require reducing bias —
  [Utsubo changelog](https://www.utsubo.com/blog/threejs-2026-what-changed);
  [three.js migration wiki](https://github.com/mrdoob/three.js/wiki/Migration-Guide)
- WebGPU shadow bias differs from WebGL; start around -0.0005 — [three.js forum r182 regression thread](https://discourse.threejs.org/t/webgpu-significant-performance-drop-and-shadow-quality-regression-in-r182-vs-webgl-r170/89322)
- Shadow map memory: 4096 ~64 MB; use 1024 on phones, 2048 for focal shadows —
  [threejsresources mobile guide](https://threejsresources.com/guides/mobile-performance)
- Shadow pass is an additional full-scene render; can halve frame rate on
  bandwidth-limited mobile GPUs — [search summary of mobile optimisation guides](https://threejsresources.com/guides/mobile-performance) (practitioner guide)
- 100K rocks demo re-renders the shadow map only when the camera moves 4+
  units, with quantised positions to stop shimmer — [three.js forum](https://discourse.threejs.org/t/100k-procedural-rocks-brutally-optimized/89578)
- TRAA in WebGPU post: wired from scene colour, depth and velocity MRT; pack
  MRT into smaller formats for performance and memory — [three.js manual, WebGPU post-processing](https://threejs.org/manual/en/webgpu-postprocessing)
- A PR made TRAA blend weight motion-adaptive and SSGI temporal weight
  adaptive (5-30%) to reduce ghosting — [three.js PR 32133](https://github.com/mrdoob/three.js/pull/32133)
- Tsushima GI: SH probes with baked sky visibility relit by the live sky,
  sun/moon bounce off imaginary planes, 25% directionality boost — [Patry 2021](https://advances.realtimerendering.com/s2021/jpatry_advances2021/index.html) [native]
- Tsushima tonemap: per-channel curves clip saturated colours to C/M/Y; they
  used modified ACEScg; white balance in Bradford LMS folded into a matrix —
  [Patry 2021](https://advances.realtimerendering.com/s2021/jpatry_advances2021/index.html) [native]
- three.js offers AgX and Khronos PBR Neutral tone mapping constants
  alongside ACES Filmic — [three.js docs, renderer constants](https://threejs.org/docs/#api/en/constants/Renderer)
- MSAA: turn it off at DPR >= 1.5 on phones to save memory — [threejsresources mobile guide](https://threejsresources.com/guides/mobile-performance)

### Inferences
- Outdoor GI recipe that fits WebGL and phone:
  1. Each frame (or every N frames) project the sky-view LUT to L2 SH
     (9 coefficients) on the GPU or CPU; ambient = SH(n) x skyVisibility.
  2. Sky visibility per vertex/texel baked at load from the heightfield
     (horizon angles in 8 directions = cheap terrain AO), and for trees,
     a per-vertex crown-depth AO from generation.
  3. Bounce: add sunColour x groundAlbedo x (1 - n.y)/2 x sunVisibility
     (Tsushima's "imaginary ground plane"), giving warm underlit faces —
     this is the "warm low sun, cool sky" signature.
  4. Contact shadow/AO near the camera: screen-space short-range AO at
     half res (GTAO node on WebGPU, or a cheap SAO) on desktop; on phone
     rely on baked AO + grass root darkening.
- Shadows: one 2048 (desktop) / 1024 (phone) sun map with camera-fitted
  stable frustum near the player, plus the cloud shadow texture for the far
  field and a baked terrain horizon shadow for long low-sun shadows across
  the valley (cheap and big-impact at golden hour). Full CSM costs extra
  scene passes; a 2-cascade setup is the realistic max on phone.
- Tone mapping: AgX or Khronos Neutral avoid the ACES hue skew toward
  yellow/cyan on saturated greens and sky; then a custom grade (lift shadows
  toward blue-violet, warm highlights) as a 3D LUT generated procedurally at
  load (32^3 or 16^3) — no image files needed, artists can author it as code.
- AA: keep MSAA on desktop; on phone at DPR ~1.5 either MSAA 4x (Apple
  tile GPUs resolve MSAA cheaply in tile memory — an inference about Apple
  GPU architecture, not measured here) or TRAA; TRAA also stabilises grass
  and any Kuwahara pass, but adds ghosting on fast grass motion.
- Bloom: tasteful means a high threshold (only sun disc, torch flames,
  specular glints), wide soft kernel, low intensity (a few percent), and
  tinted warm; mips at quarter resolution.

### Gaps
- No published GTAO/SSGI/TRAA phone timings in three.js.
- No source verified for Apple GPU MSAA cost in Safari WebGL/WebGPU.

---

## 9. Procedural authoring in code: textures, geometry, ornament, near-camera detail

### Takeaway
Everything needed exists as small, proven building blocks: bake noise,
Voronoi and pattern textures at load into render targets (or DataTextures),
generate trees (TreeGenerator, EZ-Tree, space colonisation), rocks (SDF +
marching cubes), layouts (WFC), and use detail maps solved against tiled
procedural layers for close-range density. The key to "foreground and
distance finished to the same standard" is a consistent material system
with distance-faded detail, not more geometry.

### Cited Findings
- SDF rocks with smooth cuts + marching cubes + impostor LODs in three.js —
  [three.js forum, 100K rocks](https://discourse.threejs.org/t/100k-procedural-rocks-brutally-optimized/89578)
- WebGPU marching cubes at 256^3 in the browser (Will Usher) — cited in
  [search summary of 100K rocks thread / references](https://discourse.threejs.org/t/100k-procedural-rocks-brutally-optimized/89578)
- WFC for three.js: high-performance solver (early stage) — [three.js forum](https://discourse.threejs.org/t/building-a-high-performance-wave-function-collapse-solver-for-three-js/81704);
  three-collapse (3D WFC with InstancedMesh) — [GitHub mirror](https://github.xiaohuzi123231346.workers.dev/niko-dellic/three-collapse);
  original algorithm — [mxgmn/WaveFunctionCollapse](https://raw.githubusercontent.com/mxgmn/WaveFunctionCollapse/master/README.md)
- Space colonisation (Runions 2007) — [paper](https://www.algorithmicbotany.org/papers/colonization.egwnp2007.pdf)
- three.js TreeGenerator (tapered swept tubes, parallel transport frames) —
  [three.js docs](https://threejs.org/docs/pages/TreeGenerator.html)
- Procedural FBM baked into a 3D texture at load for clouds — [three.js forum, volumetric clouds](https://discourse.threejs.org/t/volumetric-clouds-game-ready/86598)
- Stems as Catmull-Rom tubes, per-petal pivot packing in vertex colour,
  probability density fields for layout with bare patches to avoid "carpet"
  look, clump "hearts" — [Codrops, Still](https://tympanus.net/codrops/2026/09/09/still-from-akira-to-ink-wash-building-a-generative-garden-in-webgpu/)
- Detail-map solve and RNM normal blending — [Patry 2020](https://blog.selfshadow.com/publications/s2020-shading-course/patry/slides)
- AURELIA: "The world is generated, not assembled" — terrain, vegetation and
  structures placed from one height field and one depth field; lighting and
  vegetation prepared during a 10.6 MB load — [three.js forum, AURELIA](https://discourse.threejs.org/t/aurelia-a-real-time-landscape-you-can-fly-through/97841)
- 100K rocks: no textures; per-instance variation (scale, squash, rotation,
  colour, wetness, roughness) over 8 base shapes — [three.js forum](https://discourse.threejs.org/t/100k-procedural-rocks-brutally-optimized/89578)

### Inferences
- Texture baking at load (WebGL-feasible): render full-screen quads into
  render targets with noise/Voronoi/pattern shaders, generate mipmaps, then
  use them as ordinary textures. Bake once: a 3D or 2D-tiled FBM/Worley
  noise atlas, a leaf/needle atlas, felt and embroidery tiles, stone course
  patterns, grass type and terrain splat masks, cloud density, and the
  grade LUT. This moves per-pixel noise cost out of the frame and is how
  you get "image-texture" density without image files.
- Ornament generators for this setting:
  - Felt (yurt walls): fibre fuzz via Patry's cheap asperity term, plus a
    baked felt-fibre noise (anisotropic short-streak noise) and slight
    lumpiness in the normal; rope bands as swept tubes with a twisted-strand
    normal pattern.
  - Embroidery / shyrdak-style patterns: generate symmetrical ram's-horn
    (kochkor muiuz) motifs as 2D SDF curves (mirror symmetry + polar repeat),
    rasterise into a tile at load, use as albedo + slight normal emboss with
    stitch-direction streaks.
  - Carved stone (barrow, burial-mound stelae): the same 2D SDF motif library
    used as a height map -> normal map, with crevice darkening from the SDF
    distance; weathering by large noise.
  - Yurt frame (kerege lattice, uuk roof poles, tunduk crown): pure
    parametric geometry (instanced cylinders on a lattice, swept poles).
- Geometry: lofts/sweeps for river banks, paths, arches and poles;
  SDF + marching cubes for crags, boulders, burial mounds, glacier ice;
  L-systems or space colonisation for trees; CSG at build time for barrow
  rooms (subtract alcoves, doorways) — all run once at load, then frozen
  into instanced BufferGeometry.
- Near-camera detail density without models: (a) per-pixel triplanar
  stroke/detail noise faded by distance, (b) instanced micro-props scattered
  by rule near the player (pebbles, tufts, flowers, dung, bones near mounds)
  regenerated as the player moves (ring streaming), (c) grass interaction
  and footprints, (d) decal masks. Distance gets the same palette and
  breakup at lower frequency so the two match.

### Gaps
- No primary source found for a three.js shyrdak/felt pattern generator;
  the ornament approach above is inference.
- WFC three.js projects are early-stage; no production-quality example found.

---

## 10. Render base in late 2026: stay on WebGL or move to WebGPURenderer + TSL

### Takeaway
WebGPURenderer is now the centre of three.js development (r187: "eight in
ten changed lines in the core" were on its side) and Safari 26 ships WebGPU
on iOS. But: (1) every ShaderMaterial must be rewritten as TSL/node
materials; (2) on Apple hardware three.js's WebGPURenderer is slower than
WebGLRenderer for many separate meshes and wins only on instancing and
compute; (3) Safari 26.x has had WebGPU regressions (black viewports,
rejected f16 pipelines, large shaders rejected, compileAsync hangs).
For a 50-ShaderMaterial game targeting iPhone, staying on WebGLRenderer
for V2 is the lower-risk base, with a measured WebGPU spike on the
grass/terrain path before committing.

### Cited Findings
Releases and status:
- r171 (Nov 2024) added `three/webgpu` and `three/tsl` entry points; r182
  (Dec 2025) renamed colorBufferType to outputBufferType; r183 (Feb 2026)
  PostProcessing became RenderPipeline, Clock deprecated for Timer,
  read-write storage textures, reversed depth; r184 (Apr 2026) compileAsync
  no longer blocks rendering on WebGPURenderer and node materials run on
  WebGLRenderer through a compatibility layer; r185 (Jun 2026) WebXR on
  WebGPU, clustered lighting, premultiplied alpha change; r186 (Sep 2026)
  removed PCFSoftShadowMap and minified builds, added compileComputeAsync;
  r187 (Oct 30 2026) PMREM on cube render targets, setViewport no longer
  scales by pixel ratio with a render target bound, spot lights in clustered
  lighting — [Utsubo, three.js 2026 changelog](https://www.utsubo.com/blog/threejs-2026-what-changed) (third-party summary; check official notes)
- r187: "eight in ten changed lines in the core were on the side of the new
  WebGPU renderer"; EON rough diffuse BRDF and TSL type promotion — [sirocco18 analysis](https://sirocco18.jp/journal/en/threejs-r187.html); [search summary](https://en.wikipedia.org/wiki/Three.js)
- WebGPURenderer falls back to WebGL 2 where WebGPU is unavailable — [Utsubo](https://www.utsubo.com/blog/threejs-2026-what-changed)

Porting:
- "Custom materials based on ShaderMaterial, RawShaderMaterial and
  modifications of built-in materials via onBeforeCompile() are not supported
  in WebGPURenderer. This part of your application must be ported to node
  materials and TSL." — [three.js manual, WebGPURenderer](https://threejs.org/manual/en/webgpurenderer)
- EffectComposer does not carry over; post must be rebuilt on the TSL stack;
  renderer init is async; use setAnimationLoop — [Utsubo migration guide](https://www.utsubo.com/blog/webgpu-threejs-migration-guide)
- `wgslFn` and `glslFn` let you embed raw WGSL/GLSL functions as nodes, but a
  WGSL-only function will not work in the WebGL fallback, so both snippets
  must be maintained — [three.js docs, FunctionNode](https://threejs.org/docs/pages/FunctionNode.html);
  [three.js forum](https://discourse.threejs.org/t/will-direct-standalone-wgsl-support-be-included/89833)
- Hand-porting GLSL is error-prone ("every second line I get an error");
  transpilers sometimes make mistakes — [three.js forum](https://discourse.threejs.org/t/having-a-hard-time-figuring-out-tsl-for-webgpu-support/84845)
- Pitfalls listed by migration guides: positionLocal under skinning, struct
  storage buffers as arrays, custom light registration, premultiplied alpha —
  [Utsubo](https://www.utsubo.com/blog/threejs-2026-what-changed)

Performance:
- M1 Pro, three.js r186, Safari 26.6/Chrome 151: three.js WebGLRenderer 7 ms
  vs WebGPURenderer 29 ms CPU on the non-instanced many-mesh test; WebGPU won
  on instanced paths; 500k mass instancing ~1.3 ms CPU; 1M-particle compute
  ~7 ms GPU; Safari rejects large shaders and three.js compileAsync can hang
  there; "WebGPU isn't automatically faster" — [mvaligursky benchmarks](https://github.com/mvaligursky/webgpu-webgl-benchmarks)
- Another suite: three.js WebGLRenderer sustains 9.1k per-object meshes vs
  2.5k for WebGPURenderer — [endel benchmarks (search summary)](https://github.com/endel/webgpu-webgl-benchmarks)
- r176 test (May 2025): WebGL 2,562 boxes at 60 fps vs 682 on WebGPU;
  instanced 62,751 vs 31,248 — [ICS MEDIA](https://ics.media/en/entry/250501/)
- Maintainers: WebGPU still being optimised; workaround is instancing and
  batching; r183 fixed r182 regressions; "If you don't need WebGPU-specific
  features, keep using WebGLRenderer" — [three.js forum](https://discourse.threejs.org/t/webgpu-significant-performance-drop-and-shadow-quality-regression-in-r182-vs-webgl-r170/89322);
  [three.js forum WebGPU performance issue](https://discourse.threejs.org/t/webgpu-performance-issue/87939)
- Contrary vendor-style claims of 2-10x gains in draw-call-heavy and compute
  scenes, while cautioning some mobile cases favour WebGL 2 —
  [search summary of practitioner guides](https://threejsresources.com/webgpu/vs-webgl) (not a controlled benchmark)
- Why False Earth moved to WebGPU: WebGL hit a wall on draw calls and GPGPU
  via pixels was "clunky and limited"; storage buffers + indirect draws fixed
  it — [Codrops, False Earth](https://tympanus.net/codrops/2026/04/21/false-earth-from-webgl-limits-to-a-webgpu-driven-world/)

WebGPU on iOS Safari:
- WebGPU shipping in Safari 26.0 for macOS, iOS, iPadOS, visionOS; "WebGPU
  supersedes WebGL on macOS, iOS, iPadOS, and visionOS and is preferred for
  new sites"; WebGL "required significant translation overhead"; Three.js
  works in Safari 26 — [WebKit, Safari 26.0 features](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/)
- navigator.gpu requires iOS 26 / macOS Tahoe or later — [WebKit Bugzilla 299237 (search summary)](https://bugs.webkit.org/show_bug.cgi?id=299237)
- WKWebView does not ship WebGPU on by default — [search summary, Wikipedia WebGPU](https://en.wikipedia.org/wiki/WebGPU)
- WebKit (Safari 26, iOS 26.5) rejects render pipelines whose fragment shader
  writes f16 outputs; three.js WebGPURenderer requests every adapter feature
  incl. shader-f16 — [jsui PR 213](https://github.com/orktes/jsui/pull/213)
- Rerun's viewer rendered black on Safari 26.4 with WebGPU and reverted to
  WebGL on Safari — [rerun issue 12788](https://github.com/rerun-io/rerun/issues/12788)
- A project reports Safari 26.4 regressed it to a black 3D view (WebKit bug
  315186, fixed 2026-05-22) — [f1-game issue 2654 (search summary)](https://github.com/brycejmurrin/f1-game/issues/2654)
- Pipeline creation failure on iPhone 16, iOS 26.6.1 — [Webnado PR 9 (search summary)](https://github.com/Gavin-Sears/Webnado/pull/9)
- iOS kills the WebContent process under memory pressure (jetsam
  per-process-limit) rather than raising device loss — [three.js forum, iOS 26 memory crash](https://discourse.threejs.org/t/memory-limit-crash-on-ios-26/86978);
  [o2.services issue (search summary)](https://github.com/o2alexanderfedin/o2.services/issues/50)
- Phone datapoint: three.js r187 WebGPU forest at 40-50 fps on iPhone 16 Pro
  — [three.js forum](https://discourse.threejs.org/t/forest-environment-built-with-three-js-and-webgpu/96126)

### Inferences
- Decision for V2: stay on WebGLRenderer 0.187 as the shipping base.
  Reasons: the painterly look needs no compute; 50 ShaderMaterials would all
  need rewriting; three.js WebGPU is measurably slower per object on Apple
  hardware; Safari 26.x WebGPU has had several black-screen regressions; and
  iPhone WebGL in Safari is the mature path.
- Hedge: run a two-week spike that ports only the grass (compute cull +
  indirect draw), terrain and sky to TSL on WebGPURenderer, measured on the
  iPhone 17 Pro against the WebGL build. Switch only if the WebGPU build wins
  by a clear margin on the device, and if so plan for the WebGL2 fallback
  (TSL compiles to both; avoid wgslFn-only code).
- If moving: forbid `shader-f16` on Safari (request a device without it or
  probe), warm pipelines with compileAsync behind a loading screen with a
  timeout (False Earth races compiles against a timeout), keep shaders
  small (Safari rejects large shaders), and keep per-object draws low via
  instancing/BatchedMesh.
- Things that genuinely need WebGPU: GPU-driven culling with indirect draws
  for millions of blades, compute particle sims (1M particles ~7 ms on M1
  Pro), clustered lights for dozens of torches. Each has a WebGL
  approximation (CPU chunk culling + LOD rings; vertex-shader-animated
  particles; baked light pools).

### Gaps
- No controlled three.js WebGL vs WebGPU benchmark on an iPhone (any model)
  was found; all head-to-head numbers are on M1 Pro or desktop GPUs.
- I could not confirm the official three.js release notes directly; release
  details come via Utsubo and the migration wiki.
- No source found describing current WebKit WebGPU limits (max buffer
  size, storage buffers per stage) on iPhone.

---

## 11. Phone performance: budgets, scaling, thermals, memory, shader stalls

### Takeaway
Apple does not publish Safari memory limits; tabs are killed silently under
memory pressure (one log shows a ~2 GB WebContent limit). Cap DPR (~1.5),
use 1024 shadow maps, compress or keep textures small, instance aggressively
(draw call guidance ranges 50-100 on mobile), pre-compile shaders behind a
loading screen, and design for a sustained-performance tier (30 fps or
dynamic resolution) because thermal throttling sets in after minutes.

### Cited Findings
- Recent iPhones report DPR 3 (9x pixels vs DPR 1); cap at 1.5 on phones and
  2 on desktop; MSAA off at DPR >= 1.5; 2048 max textures for hero objects,
  1024 otherwise; 2048^2 RGBA ~16 MB (~22 MB with mips); 4096 shadow map
  ~64 MB, use 1024 on phones; Safari kills tabs for memory often without a
  webglcontextlost event; test on a real device for ~5 minutes; Low Power
  Mode can throttle frame rate — [threejsresources mobile guide](https://threejsresources.com/guides/mobile-performance)
- iOS 26 crash log: jetsam "per-process-limit", WebContent memory limit
  2048 (likely MB), ~1.48 GB at pressure relief — [three.js forum](https://discourse.threejs.org/t/memory-limit-crash-on-ios-26/86978)
- Draw call guidance "<100 for desktop, <50 for mobile" or "<100 draw calls
  for 60 fps on mobile" (community rules of thumb) — [search summary of practitioner guides](https://github.com/zakky8/web-optimization) (low authority)
- Thermal throttling: frame rate drops after sustained load; timing varies
  by source (30 s to 5-10 min); mitigation is a sustained 30 fps mode and
  watching rising frame times — [search summary of practitioner guides](https://www.abratabia.com/webgl/webgl-mobile.php) (low authority)
- Shader compile: three.js compiles lazily at first draw; compileAsync
  pre-compiles scene materials; much "shader stutter" is actually first
  texture and geometry uploads — [three.js forum](https://discourse.threejs.org/t/reduce-first-render-lag-renderer-compileasync-is-not-doing-anything/86191)
- KHR_parallel_shader_compile supported on iOS Safari 14.5-26.3 per caniuse —
  [caniuse](https://caniuse.com/wf-khr-parallel-shader-compile); a WebKit bug
  (2023) says it does not prevent blocking — [WebKit bug 251514](https://lists.webkit.org/pipermail/webkit-unassigned/2023-February/1084921.html)
- False Earth races each shader compile against a timeout on mobile GPUs —
  [Codrops](https://tympanus.net/codrops/2026/04/21/false-earth-from-webgl-limits-to-a-webgpu-driven-world/)
- compileAsync can hang in Safari (WebGPU); Safari rejects large shaders —
  [mvaligursky benchmarks](https://github.com/mvaligursky/webgpu-webgl-benchmarks)
- What the Rain Saw drops quality tiers on slow hardware and never climbs
  back; Kuwahara at 75% res; 12k rain drops on phones vs 40k desktop —
  [Codrops](https://tympanus.net/codrops/2026/12/02/what-the-rain-saw/)
- Forest environment: 40-50 fps iPhone 16 Pro (r187 WebGPU, ~500 instanced
  trees, custom grass, meshlets, 11.7 MB) — [three.js forum](https://discourse.threejs.org/t/forest-environment-built-with-three-js-and-webgpu/96126)
- Yotei loads only the mips and LODs needed for the first frame — [PlayStation Blog](https://blog.playstation.com/?p=411201) [native]

### Inferences
- Budget sketch for iPhone 17 Pro at 60 fps target (16.6 ms, plan ~11-12 ms
  GPU to leave thermal headroom), render at DPR ~1.3-1.5 with dynamic
  resolution: sky LUTs ~0.3 ms (amortised), terrain ~1.5 ms, grass ~3 ms,
  trees/rocks ~2 ms, water ~1 ms, shadows ~1.5 ms, post (bloom + grade + AA)
  ~1.5 ms, painterly pass optional ~1 ms at half res. These are planning
  numbers, not measurements.
- Ship with a sustained mode: start at 60, measure frame time over 10-20 s
  windows, step down resolution then density; on thermal drift, lock 30.
- Procedural assets help memory (no image textures), but baked render
  targets still count: keep baked atlases 1024^2 or smaller, use
  RGBA8/RG8, mip only where needed, and dispose generation-time targets.
- Compile stalls: list every material permutation, compile all during the
  loading screen (compileAsync + a fence/timeout), and render one frame of
  each (off-screen) to force texture/geometry upload too; avoid creating new
  materials at runtime (day/night changes should be uniforms, not defines).
- Load/stream: a 500 m zone fits in memory; generate in worker threads at
  load (heightfield, scatter, tree geometry, marching cubes) and transfer
  buffers, generating the near ring first so the first frame shows quickly.

### Gaps
- No published three.js scenes measured on iPhone 17 Pro; the best phone
  datapoint is iPhone 16 Pro.
- No authoritative Apple statement on Safari memory or thermal behaviour.

---

## 12. Best-looking three.js and WebGPU worlds of 2025-2026 and what their authors say

### Takeaway
The standout 2026 pieces are mostly desktop-first and small in scope; only a
few report phone numbers. The ones most relevant to this picture: False
Earth (compute grass), Forest environment (dense forest, phone-measured),
AURELIA (32 km generated landscape with storms, WebGL), What the Rain Saw
and Susurrus (painterly filters), Still (ink-wash TSL shading), Elysium
(stylised world, vanilla three.js/GLSL).

### Cited Findings
- False Earth: WebGPU/TSL, >1M blades, compute culling + indirect draws, 3
  LODs, Voronoi clusters — [Codrops](https://tympanus.net/codrops/2026/04/21/false-earth-from-webgl-limits-to-a-webgpu-driven-world/); [webgpu.com showcase](https://webgpu.com/showcase/false-earth-procedural-planet-webgpu/)
- Forest environment: r187 WebGPU, iPhone 16 Pro 40-50 fps, author says
  performance "isn't still where I really wanted it" but would not
  compromise quality — [three.js forum](https://discourse.threejs.org/t/forest-environment-built-with-three-js-and-webgpu/96126)
- AURELIA (Nov 27 2026): three.js r180 WebGL 2, 32 x 32 km generated from
  one height field and one depth field, volumetric storm clouds, one
  atmosphere drives shafts/mist/storm light, 10.6 MB load, desktop
  recommended — [three.js forum](https://discourse.threejs.org/t/aurelia-a-real-time-landscape-you-can-fly-through/97841)
- What the Rain Saw (Dec 2 2026): anisotropic Kuwahara + LIC strokes +
  temporal reprojection, phone quality tiers — [Codrops](https://tympanus.net/codrops/2026/12/02/what-the-rain-saw/)
- Susurrus (Apr 2026): Kuwahara-only post — [Codrops](https://tympanus.net/codrops/2026/04/24/susurrus-crafting-a-cozy-watercolor-world-with-three-js-and-shaders/)
- Still (Sep 2026): TSL toon + ink wash + silk overlay — [Codrops](https://tympanus.net/codrops/2026/09/09/still-from-akira-to-ink-wash-building-a-generative-garden-in-webgpu/)
- Elysium: gradient fog, stylised water, clouds and stars, stylised sky,
  swaying foliage, fluffy interactive grass; vanilla three.js + GLSL; six
  months full-time — [three.js forum](https://discourse.threejs.org/t/elysium-the-most-beautiful-stylized-world-on-the-web/55541)
- Three.js Grassworks (commercial TSL/WebGPU grass with terrain, trees,
  water, rain) — [three.js forum](https://discourse.threejs.org/t/high-performance-grass-rendering-in-three-js-webgpu/94175)
- threejs-worldgen: biomes, water, forests, cities, infinite grass —
  [threejs-worldgen](https://askalice.github.io/threejs-worldgen/)
- Messenger (Abeto, 2025): tiny walkable planet, three.js + three-mesh-bvh,
  Houdini/Blender modelling — [notes page (secondary)](https://nbaradar.github.io/the-latent-space/Notes-+-Research/Philosophy-+-Sociology/Messenger---Web-Browser-Game); [Awwwards](https://www.awwwards.com/messenger.html)

### Inferences
- None of these combines all of: open terrain, painterly grade, day/night,
  storms, interiors and phone 60 fps. A game that does this at a
  consistent standard would be ahead of the published three.js state of the
  art; the realistic reference bar for "9.5/10" is therefore native
  stylised-realism (Tsushima/Yotei, BotW) judged by stills and motion,
  reached with mobile-scaled versions of their techniques.
- Common lessons the authors report: tune the look first (Susurrus), build
  quality tiers and never thrash between them (What the Rain Saw), compute
  and instancing are where WebGPU pays (False Earth), and dense worlds on
  phones are possible but around 40-50 fps (Forest).

### Gaps
- Bruno Simon's 2025 WebGPU portfolio devlogs and Abeto's Messenger
  rendering details were not retrievable.
- No ranked or reviewed list of "best-looking" three.js worlds exists; the
  selection above is mine, based on relevance and published write-ups.
