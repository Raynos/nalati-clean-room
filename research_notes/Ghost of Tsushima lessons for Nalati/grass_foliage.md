# Grass, flower fields and foliage in Ghost of Tsushima and Ghost of Yōtei: a build handbook for three.js WebGL2 on a phone

Research date: 2026-12-12. Scope: blades, LOD, clumps, shading, reaction,
colour fields, the sequel, browser rebuilds, and a WebGL2 phone blueprint.
This goes deeper than section 1 of
`research_notes/Building a top tier MMO zone/rendering_environment.md` and
tries not to repeat it.

How to read the labels:
- **[P]** primary: said or published by Sucker Punch staff.
- **[S]** secondary: press, analysts, fans, third-party code.
- **[I]** my own inference. It is not a published fact.

The main new source is a full auto-caption transcript of Eric Wohllaib's
GDC 2021 talk "Procedural Grass in 'Ghost of Tsushima'" on the GDC YouTube
channel (video `Ibe1JBF5i5Y`, 26 min). I pulled it with yt-dlp and read the
whole thing. Links below jump to the timestamp, so every [P] fact from the
talk can be checked. Auto-captions mishear words: the caption says "Altera"
where he means Outerra, and "lot" or "load" where he means LOD. I have
corrected these silently. The slide PDF is still not public; the GDC Vault
copy is members-only.

Limits on this research:
- The session's web-search budget ran out partway through. Ghost of Yōtei
  flower specifics, any GDC 2026 Yōtei talk, the Director's Cut and posts
  on X were searched less than I wanted. Those holes are listed under Gaps.
- I could not fetch a transcript of Rockenbeck's wind talk (YouTube
  returned HTTP 429), so wind numbers come from the Game Developer write-up.

---

## 1. How the console grass pipeline is organised: tiles, placement, culling, level of detail and frame cost

### Takeaway
Tsushima's grass is stateless and fully regenerated every frame. Per
render tile, compute shaders place blades on a jittered grid and cull
them, then write 16 floats per blade. An indirect, instanced, indexed draw
with no vertex streams then builds each blade in the vertex shader. The
scene considers just over 1 M blades, draws about 83,000 and takes about
2.5 ms end to end [P]. There are two LODs, 15 and 7 vertices per blade.
Low-LOD tiles are twice the size and hold the same blade count, so 3 of
every 4 blades drop out at the switch [P].

### Cited Findings
- **Scene totals [P].** "The scene considers just over 1 million blades
  of grass and renders about 83 000 of them, each individually animating
  with the wind and taking about two and a half milliseconds end to end."
  — [GDC 2021 talk, 01:45](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=105s)
  - The summary slide says "almost a hundred thousand bezier curves on
    screen" — [talk, 24:22](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=1462s)
  - The talk never says whether the 2.5 ms was measured on a base PS4 or
    a PS4 Pro.
- **Why not cards [P].** Grass cards were tried "very early" and
  rejected. Animation tied to the whole card limited the wind, and
  overdraw was a problem at the density wanted.
  — [talk, 01:10](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=70s)
- **Inspiration [P].** The approach was inspired by the Outerra blog post
  "Procedural grass rendering" (the caption mishears it as "Altera").
  — [talk, 01:31](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=91s)
- **Outerra 2012, the ancestor [S].**
  - A geometry shader emits one 7-vertex, 5-triangle, 3-segment strip per
    blade.
  - Short blades fold into a V and drop the third segment, which doubles
    apparent density.
  - The finest level has 4 blades per canopy texel, with a canopy of
    about 30 cm.
  - Each LOD level halves the blade count and doubles the width of the
    blades that remain.
  - The demo reached 45 m of grass and "400k+" blades.
  - [Outerra blog](https://outerra.blogspot.com/2012/05/procedural-grass-rendering.html)
- **Tile hierarchy [P].**
  - The world is chopped into tiles. Each tile holds textures for terrain
    height, terrain material, grass type and grass height.
  - Each tile is subdivided further into the tiles actually rendered,
    which sample sub-rectangles of the parent's textures.
  - "The textures are 512 by 512 which ends up meaning we have one texel
    every 39 centimeters or so."
  - [talk, 02:45–03:13](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=165s)
- **Placement [P].** There is one compute dispatch per render tile. Each
  lane takes a grid position in the tile and adds a random offset.
  Distance culling and frustum culling follow. — [talk, 03:18](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=198s)
- **Rejection and occlusion [P].** Blades of the "null" grass type or
  zero height are dropped. Occlusion culling was added late, and he calls
  it a "small performance [win]" in most shots.
  — [talk, 03:41](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=221s)
- **Grass type map [P].**
  - Each tile has a 512x512 map of 8-bit indices into an array of
    artist-authored grass-type parameter sets.
  - Bilinear filtering is meaningless on indices, and a point sample shows
    the texel grid.
  - Instead: a gather of the 4 texels, then a random choice of one type,
    weighted by position relative to the 4 texel centres. This gives a
    dithered transition.
  - [talk, 03:56–04:42](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=236s)
- **Per-blade record [P].** Each surviving blade writes 16 floats:
  position (3), 2D facing (2), wind strength at the blade, a
  position-based hash, grass type, clump data and shape parameters.
  — [talk, 04:45](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=285s)
- **What feeds the shape parameters [P].** The per-blade hash, the clump,
  the wind, terrain slope, "things moving through the grass and pushing it
  out of the way", camera position "and more". How strongly each one acts
  is set per grass type. — [talk, 05:25](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=325s)
- **Two compute passes [P].** Pass 1 fills instance data and accumulates
  the blade count. Pass 2, a single wavefront that "takes almost no time",
  copies that count into the tile's indirect draw arguments. Then the
  vertex and pixel shaders run. — [talk, 07:08](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=428s)
- **Memory: double-buffered batches [P].** The instance buffer holds 8
  tiles' worth of blades. Four tiles go through compute while the previous
  four draw. — [talk, 07:42](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=462s)
- **The draw [P].** "Instanced indexed draw call and no vertex streams":
  each vertex is built from vertex index and instance ID alone. There is
  one draw call per tile, and a tile is either high LOD or low LOD.
  — [talk, 08:11](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=491s)
- **Vertex counts [P].** "[High] LOD grass has 15 verts per blade while
  the low LOD has 7." — [talk, 08:20](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=500s)
- **Vertex spacing [P].** An artist parameter rescales where vertices sit
  along the blade, because curvature is not evenly distributed.
  — [talk, 08:46](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=526s)
- **No popping between LODs [P].** The high LOD blends toward the low LOD
  shape as it nears the switch distance.
  — [talk, 08:55](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=535s)
- **Density step [P].** "The low LOD tiles are twice the size of the high
  LOD tiles but have the same number of grass blades", so blades are twice
  as far apart. To hide the seam, high-LOD tiles "LOD out three out of
  every four grass blades before they transition."
  — [talk, 09:10](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=550s)
  - He lists this as a weakness: draw distance is tied to tile size. Future
    work is to "disassociate the LODing out from the size of a tile" so
    grass distance can be pushed further.
    — [talk, 23:53](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=1433s)
- **Folded short grass [P].** If grass is short enough, a blade's
  vertices are folded into two blades. A "which of the two blades" value
  comes from the vertex ID. An idea taken from Outerra.
  - With an odd vertex count, one blade gets one fewer vertex, which
    leaves "a weird triangle on one side".
  - For the low LOD's smaller blade, "we don't have a tip" because the low
    poly count showed when animating, even at distance.
  - [talk, 09:32–10:11](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=572s)
- **Other loaded systems [P].** The nearest 3x3 tiles keep their
  procedural asset streams in memory. See section 4.
  — [talk, 18:43](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=1123s)
- **Artist tuning [P].** Wohllaib thanks environment art lead Joanna Wang
  for "endlessly tweaking the two score parameters it took to make a rat's
  nest of vertices look like actual grass."
  — [talk, 25:29](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=1529s)
- **SimonDev's reading [S].** A three.js rebuild video reads the talk as
  swapping "four high level of detail tiles for one low".
  — [SimonDev, How do Major Video Games Render Grass?](https://www.youtube.com/watch?v=bp7REZBV4P4)

### Inferences
- [I] Parent tile size: 512 texels x 0.39 m ≈ 200 m. That matches the
  200 m tiles of Patry's SH probe grid quoted in the earlier notes, so
  Tsushima's world tiles are probably 200 m. Not stated outright in the
  grass talk.
- [I] Culling efficiency: 83 k of about 1 M considered is 8.3%. More than
  90% of candidate blades die in compute through frustum, distance, null
  type, zero height and occlusion. On WebGL, without compute, that
  rejection has to happen at tile level on the CPU, or blades become
  zero-area triangles in the vertex shader.
- [I] Strip topology: 15 vertices is 7 left/right pairs plus a single tip
  vertex, which makes 13 triangles. 7 vertices is 3 pairs plus a tip,
  making 5 triangles, the same as Outerra's strip. Worst case for 83 k
  blades all at high LOD is 83 k x 15 ≈ 1.25 M vertices and about 1.08 M
  triangles per frame.
- [I] Blade spacing quadruples in area per LOD step: tile edge x2 with
  the same count means a quarter of the density. Over two steps (high,
  low, then the far texture) density falls 1 → 1/4, then to the painted
  ground.
- [I] 16 floats is 64 bytes per blade. False Earth's WebGPU rebuild also
  landed on 64 bytes per instance (four vec4).

### Gaps
- Not published: render-tile size in metres, blades per tile, blade
  density per m², LOD switch distance, grass draw distance. They may be on
  slides that are not public.
- The meaning of "two score parameters" (40 per grass type?) is not
  defined in the talk.
- The 2.5 ms figure does not say which PS4 or what resolution.

### Transfer to three.js WebGL2 phone (checkable numbers)
- **Geometry.** Make a vertex-stream-free blade.
  - Build one `InstancedBufferGeometry` whose only per-vertex attribute is
    a `Uint8` vertex index (0..14). SimonDev's Quick_Grass does exactly
    this.
  - Use `gl_InstanceID` plus a per-draw tile-origin uniform to rebuild the
    blade's grid cell, then a hash for jitter.
  - That leaves no per-instance buffer at all: 0 bytes per blade.
  - Check: geometry attribute list = `[vertIndex]` plus index; instance
    attributes = none.
- **LOD.** Use the two Tsushima vertex counts, 15 and 7.
  - The low tier tile edge is 2x the high tier edge, with the same
    `instanceCount`.
  - In the high tier, fade out blades with `hash(cell) > 0.25` across the
    last 20% of the high ring (shrink height and width to 0). That gives
    the same seamless 3-of-4 drop.
  - Check: `instanceCount(high) == instanceCount(low)` and
    `tileEdge(low) == 2 * tileEdge(high)`.
- **Grass type map.** WebGL2's GLSL ES 3.00 has `texelFetch` but no
  `textureGather` (gather arrived in ES 3.1).
  - Either do 4 `texelFetch` reads and a hash-weighted pick, or jitter the
    UV by `±0.5 texel` with the blade hash before a NEAREST sample. Both
    reproduce the dither.
  - Store the map as `R8` with `NEAREST` filtering.
  - Check: material uniform `grassTypeMap.magFilter === NearestFilter`.
- **Culling.**
  - Do frustum culling per tile on the CPU, with tiles 8–16 m on an edge.
  - Inside the vertex shader, push rejected blades (type 0 or height 0)
    outside the clip volume, e.g. `gl_Position = vec4(2.,2.,2.,1.)`, so
    they cost vertex work but no raster.
  - Check: no fragment shader invocations for type-0 blades. Verify with a
    debug colour.

---

## 2. Blade shape, animation inputs and Voronoi clumping

### Takeaway
A blade is a cubic Bezier.
- The tip is placed from tilt and facing.
- The midpoint is pushed up and out by bend.
- Width steps along the side vector and tapers to the tip.
- The normal is the curve derivative crossed with the side vector [P].

Clumps come from a 3x3-cell jittered Voronoi. A clump can set height,
point all blades one way, pull blades toward its centre or face them away
from it, and choose the blade colour column [P].

### Cited Findings
- **Why Bezier [P].** Positions and derivatives are trivial, so normals
  are easy, and control points give shape and animation control.
  — [talk, 10:28](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=628s)
- **Control points [P].** "To start we decide the position of the tip
  relative to the base. This is controlled by the tilt parameter … as
  well as the facing. Next we define the midpoint which is controlled by
  the bend parameter. If bend is zero the midpoint lies along the line
  between base and tip; values larger than zero push it up and away from
  that line." — [talk, 10:54](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=654s)
- **Split blades [P].** They "keep the same general shape but push the
  two blades apart", so both face roughly the same way while covering more
  ground. — [talk, 11:18](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=678s)
- **Position, width and normal [P].** The 0..1 parameter along the blade
  is fed to the Bezier.
  - The side vector is the facing with x and y swapped and one negated.
  - The vertex steps along the side vector by the blade width (computed in
    compute), "scaled by where we are along the blade … taper down as we
    reach the tip".
  - Normal = cross(Bezier derivative, side vector).
  - [talk, 11:42–12:05](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=702s)
- **Unity rebuild [S].** A faithful Unity rebuild uses 4 control points
  from height, width, tilt and bend, and pushes vertices toward the tip.
  - Its per-blade struct: position, rotAngle, hash, height, width, tilt,
    bend, surfaceNorm, color, windForce, sideBend,
    clumpColorDistanceFade.
  - Its 10 clump parameters: pullToCentre, pointInSameDirection,
    baseHeight, heightRandom, baseWidth, widthRandom, baseTilt,
    tiltRandom, baseBend, bendRandom.
  - [Unity-Grass, Cain Rademan](https://cainrademan.github.io/Unity-Grass/)
  - "sideBend" is that author's addition. Tsushima's talk does not mention
    a side curve.
- **Why clumps [P].** Before clumping, fields "looked mostly like grass
  you'd want to golf on". More per-blade randomness "just looked random".
  Real fields vary with morning shade and soil nitrogen.
  — [talk, 05:46](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=346s)
- **Clump algorithm [P].** "For any given position in our 2D space we
  look at the nearest nine points on a grid; each point is jittered
  according to hash … then we assign this 2D sample point to the nearest
  point's clump." The shared clump and the distance to its centre drive
  the other parameters. — [talk, 06:20](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=380s)
- **What a clump can do [P].** It can:
  - adjust height
  - make all blades "point in the same direction"
  - "pull the blades closer to the clump point"
  - make blades "face away from the clump point"
  - or combine these
  - [talk, 06:46](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=406s)
- **Clumps also pick colour [P].** The clump selects the U coordinate of
  the colour texture (section 3) and the far "common normal" used against
  specular aliasing (section 3).
  — [talk, 14:47](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=887s);
  [talk, 15:54](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=954s)
- **Animation in the vertex shader [P].** Facing is already wind-bent in
  compute. The vertex shader adds "simple bobbing": a sine wave whose
  phase is offset by the per-blade hash and by position along the blade,
  which gives a sway. — [talk, 13:00](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=780s)
- **Arc length [P].** Bezier arc length "is not very easy to calculate
  and hard to control"; it varies as the blade animates. That is "not
  noticeable" if the animation stays constrained.
  — [talk, 13:21](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=801s)
- **Seamless clump borders [S].** False Earth blends between the two
  nearest Voronoi centres to avoid seams. Its wind pushes control points
  by 0.08, 0.15 and 0.25 of height x wind strength, so the tip moves most.
  — [Codrops, False Earth](https://tympanus.net/codrops/2026/04/21/false-earth-from-webgl-limits-to-a-webgpu-driven-world/)

### Inferences
- [I] A workable control-point layout consistent with the talk:
  - `P0 = base`
  - `P3 = base + up*h*cos(tilt) + facing*h*sin(tilt)`
  - `P1 = mix(P0, P3, 1/3) + up*bend*h*k`
  - `P2 = mix(P0, P3, 2/3) + (up + facing)*bend*h*k`
  - where `k` is about 0.25.
  - Sucker Punch did not publish exact P1/P2 formulas. Treat this as a
    starting point.
- [I] The clump effects are cheap in a vertex shader. Each one is a lerp
  between the per-blade value and the clump value, weighted by an artist
  strength:
  - facing toward the clump direction
  - position toward the clump centre
  - height toward the clump height
- [I] For a steppe, "pull to centre" plus "face away from centre" gives
  tussock (bunch-grass) shapes. That is the dominant growth form of
  feather grass and fescue, and it is the most important clump preset to
  build.

### Gaps
- Not published: Tsushima's clump cell size, jitter amount, default
  strengths, and the per-type tilt and bend ranges.

### Transfer to three.js WebGL2 phone (checkable numbers)
- **Voronoi in the vertex shader.** 9 hashed cells (3x3 loop) per vertex
  cost 9 hashes x 15 vertices per blade.
  - Better: run the Voronoi once per blade into a small texture, or use a
    precomputed `RGBA8` "clump map" baked at load. Make it 256² over the
    zone tile or tiled (R = clump id hash, GB = offset to centre,
    A = distance).
  - Read it with one texelFetch per vertex.
  - Check: clump map `width*height <= 512*512`, filter NEAREST.
- **Clump cell size.** Start at 1.5–3 m for tussock steppe (tunable).
  - Expose `pullToCentre`, `faceAway`, `sameDirection`, `heightVar` and
    `colourColumn` (5 uniforms per grass type).
  - Check: 5 or more clump uniforms per type.
- **Bobbing.** `sin(time*w + hash*6.283 + t*phaseAlongBlade)` with
  amplitude scaled by `t^2` (t = 0..1 along the blade), so the root never
  moves.
  - Check: displacement at t = 0 equals 0 (unit test the GLSL by porting
    it to TS).

---

## 3. Shading: normals, edge-on widening, gloss, translucency, AO, shadows and the far ground

### Takeaway
Shading is cheap and mostly authored.
- Normals tilt outward to fake roundness.
- Blades seen edge-on are pushed wider in view space.
- Distant normals lerp to a per-clump normal, and gloss drops, to stop
  glitter.
- Colour comes from a 2D texture: V runs along the blade, U is picked by
  clump.
- AO and translucency are constants ramped along the blade [P].
- Shadows come from a raised, dither-depth terrain impostor plus
  screen-space shadows [P].
- Far grass is replaced by an artist-authored terrain texture, so flower
  colour survives [P].

### Cited Findings
- **Rounded normals [P].** "We tilt the normals of the grass blades
  outward a bit; this helps give the grass blades a more natural rounded
  look and is a lot cheaper than adding more verts."
  — [talk, 13:45](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=825s)
- **Edge-on widening [P].** "We slightly shift the blade's verts in view
  space when the blade's normal is orthogonal to the view vector … which
  both means we spend less time rasterizing very thin triangles and the
  field has a fuller look." — [talk, 14:04](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=844s)
- **SimonDev's widening [S].** He feeds `dot(viewDir, grassNormal)`
  through an easing curve, then ramps it back down at fully orthogonal,
  "otherwise you get this weird crisscross".
  — [SimonDev video](https://www.youtube.com/watch?v=bp7REZBV4P4)
- **Unity's widening [S].** The Unity rebuild rotates each vertex about
  the local Bezier tangent instead.
  — [Unity-Grass](https://cainrademan.github.io/Unity-Grass/)
- **Specular glitter [P].** "Very aliased specular highlights in the mid
  to far distance especially in the rain … the grass is very glossy … it
  ended up glittering."
  - Fix 1: as camera distance grows, lerp the output normal "towards a
    common normal for the grass clump".
  - Fix 2: reduce gloss in the pixel shader, treating gloss as subpixel
    normal variance.
  - [talk, 14:25–15:08](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=865s)
- **Material [P].** Grass writes to the deferred G-buffer.
  - Gloss is "a simple 1D texture that we stretch across the width of the
    blade and repeat down the length".
  - Diffuse uses two textures. A 1D texture gives the vein down the blade
    and variation across its width. A 2D colour texture's V axis gives
    colour along the length (dark base fading to light). Its U axis "is
    controlled by the clump".
  - [talk, 15:16–16:06](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=916s)
- **Clump colour kept small [P].** "In practice the color differences
  between clumps is authored to be very small to maintain our painted
  look." — [talk, 16:08](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=968s)
- **Translucency and AO [P].** Both are constants varying along the
  blade.
  - The caption reads: "translucency is fairly low at the base of the
    grass blade where it's thickest and reduces towards the tip". This is
    ambiguous: the base is thickest, so physically translucency should
    rise toward the tip.
  - AO is dark near the base and lighter toward the tip.
  - [talk, 16:18](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=978s)
- **Why baked AO instead of SSAO [P].** Grass writes no velocity, so
  temporally accumulated SSAO cannot follow it.
  - Velocity would need last frame's wind and "the displacement buffer
    from last frame", plus per-blade data stored for the vertex shader.
    That was impractical in performance and memory.
  - Constantly waving blades would make temporal AO "a splotchy and
    glittery mess" anyway.
  - [talk, 16:44–17:44](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=1004s)
- **Shadows [P].** Running the full grass pipeline per shadow-casting
  light is "very expensive". It is used only in rare cases.
  - Normally an impostor is used: "We raise the verts of the terrain to
    match the height of the grass at that location then offset the depth
    we write out to the shadow map in a dithered pattern." With shadow
    filtering this roughly matches grass shadow density.
  - The flaw is hard edges from the discrete proxy mesh.
  - Fine detail comes from screen-space shadows. That suits grass because
    it is thin and small on screen.
  - [talk, 21:09–22:30](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=1269s)
- **Far LOD [P].** Parts of the island can be seen almost whole.
  - A view-dependent terrain shading driven by clump normals was tried and
    was "impractically expensive".
  - It also would have broken colour fields: "large fields of bright red
    spider lilies would have LODed out to green grass".
  - Instead: "render an artist authored texture at that place in the
    terrain instead of the underlying material … inexpensive and works
    well enough."
  - [talk, 19:21–20:12](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=1161s)
- **Unity's ground blend [S].** The Unity rebuild blends distant terrain
  colour toward the grass-top colour and fades base AO with distance.
  — [Unity-Grass](https://cainrademan.github.io/Unity-Grass/)
- **Look direction [P].** Environment art pushed for "pushing color
  values, increasing translucency, and reducing texture noise".
  — [PlayStation Blog, Crafting the world of Tsushima](https://blog.playstation.com/2020/07/09/crafting-the-world-of-tsushima/)
- **Fuzz and wrap lighting [P].** Patry's cheap fuzz and wrap lighting
  (n = 2, w = 0.2) is already in the earlier notes. It is not repeated
  here.

### Inferences
- [I] On a forward renderer such as three.js, the whole material fits in
  the vertex shader plus about 20 fragment ALU ops:
  - colour = `texture(ramp, vec2(clumpU, t))`, a 32x8 generated
    `DataTexture`
  - AO = `mix(aoBase, 1.0, t)`
  - translucency = `mix(trBase, trTip, t) * pow(saturate(dot(V, -L)), p)`
  - spec = Blinn-Phong on the rounded normal, gloss scaled down with
    distance
- [I] For a gouache look, shrink or drop specular gloss and lean on
  translucency backlight plus the colour ramp. The glitter problem then
  mostly goes away. Keep the distance lerp to the clump normal anyway: it
  is what makes distant clumps read as soft colour patches.

### Gaps
- Not published: the outward normal tilt angle, the thickening amount,
  the distance range of the normal lerp, translucency and AO constants,
  and gloss values.

### Transfer to three.js WebGL2 phone (checkable numbers)
- **Rounded normal.** `N = normalize(N_flat + side * (u*2-1) * 0.3..0.6)`,
  where u = 0 is the left edge and 1 the right.
  - Check: `|dot(N_left, N_right)| < 0.95`.
- **Edge-on widening.**
  - `w = 1 - abs(dot(normalize(N.xz), normalize(V.xz)))`
  - Shift view-space x by `sign(u-0.5) * width * w * k`, with `k` about
    0.5–1.0, faded to 0 as `w → 1` (SimonDev's anti-crisscross).
  - Check: rendered blade width at 90° ≥ 1.5 px at 20 m on a 1179-px-wide
    portrait buffer.
- **Distance normal lerp.**
  - `N = mix(N, clumpN, smoothstep(15., 60., dist))`
  - `gloss *= 1 - smoothstep(15., 60., dist)`
  - Check: in a static camera at 40 m, the frame-to-frame luminance
    variance of the grass is below a threshold.
- **Shadows.** Do not put blades in the three.js shadow map on a phone.
  - The cheapest faithful analogue of the impostor: the terrain receives
    shadows, plus a darkening term `ao * cloudShadow` on blades.
  - Optional desktop extra: render the terrain into the shadow map with
    `customDepthMaterial`, offset by `grassHeight * dither(fragCoord)`.
  - Check: `grassMesh.castShadow === false` on the phone tier.
- **Far ground.** The terrain shader blends to a per-grass-type "far
  colour" (the average top colour of that type, or the flower colour for
  flower types) over 0.7–1.0 x grass max distance.
  - Check: at the max distance, the mean terrain colour differs from the
    mean grass colour by less than ΔE 5 (render both and compare).

---

## 4. Pampas, flower fields, reeds, bamboo, ferns and leaves: why fields read as one colour

### Takeaway
Flowers and pampas are not grass blades. They are artist-authored meshes
placed procedurally by a compute pass inside the grass-type regions.
Fields read as one colour because of four things:
- art direction chose single-species swaths "as if painted there by a
  giant brush stroke";
- clump colour variation was kept very small;
- the far LOD swaps to a painted texture that keeps the flower colour;
- the team limited foliage variety and pushed colour values [P].

### Cited Findings
- **Single-colour swaths [P].** "Instead of having fields of many
  intermingled types of flowers, shrubs and ferns for instance, we opted
  to have large swaths of a single type of flower as if painted there by
  giant brush stroke." — [talk, 00:54](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=54s)
- **One system for all fields [P].** The same grass system makes "our
  giant fields of pampas grass, our burnt out fields and our huge fields
  of flowers". — [talk, 01:59](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=119s)
- **Assets placed in fields [P].** "We also procedurally place full
  artist authored assets throughout the fields … spider lilies, tiny
  flowers or most often pampas grass."
  - They are drawn by a GPU-instanced draw system, not game objects. The
    growth systems emit "a stream of minimal data, just position,
    orientation and culling information".
  - [talk, 17:58](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=1078s)
- **Placement on tile load [P].** On tile load a compute shader produces
  the same stream for field assets. The "nearest 3x3 tiles to the camera"
  are kept and the rest dropped.
  - Placement: a random position in the tile is kept if the grass type
    there matches the asset's type.
  - The jitter was a stub, but artists used it to plant rice crops "which
    worked pretty great so I just left it as is".
  - [talk, 18:35–19:19](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=1115s)
- **Stealth grass [P].** "Each stealth grass type has pampas flowers in
  it but the actual stealthiness comes from the grass itself."
  - Grass types are flagged stealth or decorative and return a constant
    height to physics meshes built from CPU copies of the GPU textures.
  - [talk, 20:17–21:08](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=1217s)
- **Pampas makeup [P].** Fields are "a mix of procedurally-generated
  triangles for the grass" plus "modeled assets for the pampas stalks and
  tufts".
  — [PlayStation Blog, VFX of Ghost of Tsushima, Matt Vainio](https://blog.playstation.com/?p=345372)
- **The test that set the look [P].** Joanna Wang (environment art lead)
  recalls a grassland test: "a sea of white fluffy pampas flowers dancing
  in the wind", "rolling wave patterns flowing round after round, and
  white particles flying in the air". The team tested:
  - limiting foliage variety
  - pushing colour values
  - increasing translucency
  - reducing texture noise
  - "this bold use of color in nature became a theme for our game"
  - limiting foliage types per biome gave each area "a sense of
    freshness"
  - 40+ biomes
  - [PlayStation Blog, Crafting the world of Tsushima](https://blog.playstation.com/2020/07/09/crafting-the-world-of-tsushima/)
- **Leaves [P].** "Tens of thousands of leaves on screen at any moment".
  - They land on water and flow with the current.
  - Duels use persistent leaves that react to the player and AI.
  - A noise pattern "temporarily allowed leaves to be picked up from the
    ground by the passing wind".
  - [PlayStation Blog, Vainio](https://blog.playstation.com/?p=345372)
- **Ferns and ginkgo [P].** These were future work, not shipped through
  the grass system: "ferns, ginkgo leaves or even small rocks could have a
  very similar vertex count to our current grass but would be more
  difficult to procedurally generate."
  — [talk, 23:22](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=1402s)
- **Grass on meshes [P].** Also future work: grass on artist geometry
  flagged as a "grass surface", to remove awkward edges where assets meet
  terrain. — [talk, 22:38](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=1358s)

### Inferences
- [I] The "one colour from far away" effect has four mechanisms, all
  reproducible:
  - one species per region, set by the type map;
  - very low within-field hue variance (clump U offsets differ by a few
    percent of value);
  - flower heads are bright, unshaded-looking colour (high translucency,
    low texture noise);
  - the far terrain is painted the flower colour, so distance
    concentrates rather than dilutes the colour.
- [I] Because flowers are separate instanced meshes, their density can be
  far lower than the grass. Their colour carries through the far-ground
  texture, not through instance count.

### Gaps
- Not published:
  - pampas and flower mesh vertex counts
  - instance densities and the asset cull distance
  - how reeds and bamboo were built (bamboo is likely ordinary
    trees/props; no source found)
  - the white, purple and yellow flower field specifics in Tsushima
    (beyond spider lilies and "tiny flowers")
- How burnt fields differ from green fields (probably just a grass type
  with different colour and parameters) is not detailed.

### Transfer to three.js WebGL2 phone (checkable numbers)
- **Type map.** Use an `R8` texture, at most 512² over the 500 m zone
  (about 1 m texels; Tsushima used 0.39 m).
  - Each type holds: blade params, colour ramp column, far colour, and
    optionally a flower asset id and its density.
  - Check: number of grass types ≤ 16; every type has a far colour.
- **Flower and feather-grass plumes.** Give each its own small
  `InstancedMesh`, 20–80 triangles per head (inference), placed on tile
  load from the same hash and type-map test as Tsushima.
  - Keep only the 3x3 tiles around the camera.
  - Check: no flower instance exists outside the 3x3 tile window.
- **Colour discipline.** Clump colour offset ≤ 4% in value and ≤ 6° in
  hue within one type.
  - Check by script on the generated ramp texture: the max hue spread per
    type column is ≤ 6°.
- **Steppe analogue.** Each tall grass type ships with a plume asset, as
  Tsushima's stealth grass ships with pampas. Feather-grass awns catch
  backlight; that is the pampas role.

---

## 5. Reaction: wind, bodies, sword cuts, fire and trampling

### Takeaway
Wind is one shared field: 2D Perlin noise scrolled downwind, giving one
push value times one direction, sampled identically on CPU and GPU. Grass
gets one extra Perlin layer and a per-blade sine bob [P].

Bodies push grass through a displacement buffer, with a damped-wave
spring-back so grass overshoots and settles [P]. Its size and lifetime
are not published.

Sword cuts on grass arrive only in Yōtei, as a "cut buffer" [P]. Fire
and burnt fields are a separate grass type; no live burning of grass is
described.

### Cited Findings
- **Wind design [P].** A unified wind "sampled on CPU and GPU" with
  "relatively minimal overhead … the wind is effectively 2D Perlin noise
  shaped by user parameters and scrolled in the direction that the wind
  is blowing". It gives "a single wind push force value at a location",
  combined with a 2D wind direction.
  - "For grass and some particle systems we do an additional layer of
    Perlin noise to get more complex motion."
  - [talk, 12:11–12:50](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=731s)
- **Wind and gameplay [P].** Wind gives "a sense of direction" for the
  Guiding Wind mechanic, and "the grass reacts to the player and enemies
  moving through it". — [talk, 02:08](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=128s)
- **Two gust layers [P].** "A large noise pattern that scrolls with the
  wind direction", plus "a texture that scrolls across the terrain for
  smaller details on the grass". Wind speed is also sampled "to add
  additional turbulence as the wind speed increases".
  — [PlayStation Blog, Vainio](https://blog.playstation.com/?p=345372)
- **Wind talk write-up [S].** Rockenbeck's wind talk, as written up:
  - one authored wind vector, its magnitude varied by time-varying Perlin
    noise "visible on large fields of grass when you can see gusts of
    winds blow through";
  - grass and foliage take "local disturbances, such as character
    footfalls";
  - vorticles are summed brute force, "even up to hundreds";
  - emitters opt in only "for relatively few places".
  - [Game Developer](https://gamedeveloper.com/design/using-vorticles-to-simulate-wind-in-i-ghost-of-tsushima-i-)
- **Body displacement [P].** "We did actually end up using the particle
  grass displacement tech, but for pushing the grass around as the player
  and horse run through it." A damped wave keeps the grass from snapping
  back "in a linear and unnatural fashion": "the grass loses and then
  regains displacement values in smaller and smaller amounts".
  — [PlayStation Blog, Vainio](https://blog.playstation.com/?p=345372)
- **A displacement buffer exists [P].** Wohllaib names "the displacement
  buffer from last frame in case the player was walking over this grass"
  as something velocity output would need.
  — [talk, 17:02](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=1022s)
  - [I] So the buffer is resampled each frame in the compute pass. That
    fits the "things moving through the grass" input to the blade
    parameters at [05:25](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=325s).
- **Fire [P].** Wind affects "fires, sparks, smoke – pretty much
  everything". Candles snuff out past a wind threshold, and sword swings
  carry wind emitters. — [PlayStation Blog, Vainio](https://blog.playstation.com/?p=345372)
  - Burnt fields are one of the grass system's field types.
    — [talk, 01:59](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=119s)
- **Yōtei cuts [P].** "Cut buffer": weapon sweeps are drawn into it each
  frame, and cuttable geometry samples it and spawns particles where it
  was cut. This "allows Atsu to cut most grass, flowers and small plants
  in the game." — Adrian Bentley, Director of Programming,
  [PlayStation Blog, Yōtei tech deep dive](https://blog.playstation.com/?p=411201)
  - GamingBolt adds that particles spawn "above the cut line".
    — [GamingBolt](https://gamingbolt.com/ghost-of-yotei-devs-explain-how-they-made-its-vast-reactive-world-run-fast-on-ps5) [S]
- **Browser trail datapoint [S].**
  - A WebGPU rebuild keeps trail memory on a 4 cm grid over a 30 m area at
    about 0.15 ms per frame.
  - Grass recovers in about 1 s, slower when wet.
  - A flat "foot" presses grass to 1/3 of its height.
  - Up to 4 sphere pressers.
  - [webgpu-grass](https://github.com/jakobholmelund/webgpu-grass)
- **Grassworks influence map [S].** A camera-following influence map with
  customisable size and resolution; "influence fades over time so blades
  return smoothly".
  — [three.js forum, Grassworks](https://discourse.threejs.org/t/high-performance-grass-rendering-in-three-js-webgpu/94175)

### Inferences
- [I] Tsushima's displacement is probably a camera-centred 2D texture.
  Actors (and "particles", per Vainio) are rendered into it, and the
  compute pass reads it per blade to bend facing and tilt. The damped
  wave is a per-texel spring integrated over time. Sizes are unpublished.
- [I] The grass reaction is deliberately decoupled from physics: no
  per-blade state survives a frame. All memory lives in two textures, the
  wind noise and the displacement buffer.

### Gaps
- Not published: displacement buffer resolution, world extent, decay
  constants, damping ratio, wave frequency, the Perlin noise scales and
  scroll speeds.
- No Sucker Punch source describes grass trampling persisting (lying
  flat) or burning live in Tsushima.

### Transfer to three.js WebGL2 phone (checkable numbers)
- **Wind texture.**
  - One `RG8` 256² tileable noise generated in code at startup.
    R = large gust and G = fine detail, or two octaves.
  - Sample it once per vertex at the blade base (same UV for all 15
    vertices) with two scroll rates: gust about 1/40 m⁻¹ scale at about
    wind speed, detail about 1/4 m⁻¹ at 1.5x.
  - Share the same uniform block with trees, yurt felt flaps, the eagle's
    feather flutter and particles.
  - Check: every wind-reactive material reads the same `uWindTex`,
    `uWindDir` and `uWindTime` uniforms (grep the shader sources).
- **Trail buffer.** A ping-pong `HalfFloatType` RGBA render target
  following the camera, snapped to texel steps.
  - R and G hold displacement xz, B holds velocity magnitude (or store
    velocity xz in BA).
  - Each frame, splat the horse, rider, herd animals and eagle downdraft
    as discs, then integrate a damped spring:
    - `v += (-k*d - c*v)*dt`
    - `d += v*dt`
    - with ζ about 0.3–0.5 for the visible overshoot.
  - Suggested size: 128² over 32 m (25 cm per texel) on the phone, 256²
    on desktop.
  - Check: `target.width <= 128` on the phone tier, and a 1-pixel impulse
    decays below 1% within 1.5–3 s.
- **Herds.** A 40-horse herd is 40 splats per frame into a 128² target.
  That is trivial (one instanced quad draw).
  - Check: one draw call for all splats.
- **Cuts and fire (optional).** A second channel in the same target can
  store "cut height" (Yōtei-style) or "burnt" as persistent state with no
  decay.
  - Check: the channel persists across 600 frames when no new writes
    occur.

---

## 6. What Ghost of Yōtei (2025), the Director's Cut (2021) and the PC port (2024) changed

### Takeaway
Yōtei's published changes are mostly about budget and the GPU-driven
pipeline:
- 2x the grass and renderable items the GPU compute renderer may produce;
- flower fields generated at runtime through the same path;
- a weapon cut buffer for grass, flowers and small plants;
- snow displacement;
- "everything on the screen to move with the wind" [P].

Analysts single out the white-flower fields, which guide the player and
give a horse speed boost, and the density of reactive foliage [S]. I
found no Sucker Punch grass-specific talk for Yōtei. The Director's Cut
and the PC port have no published grass changes beyond the PC LOD
setting [S].

### Cited Findings
- **Doubled budget [P].** "We also doubled the amount of grass and
  renderable items our GPU compute renderer is allowed to produce."
  - Compute job chains "perform occlusion culling, memory allocation,
    fill out draw records". A distant mountain view of more than 1 M
    trees, rocks and bushes is "culled down to about sixty thousand
    individual items".
  - Used also for "runtime-generated data, like our broad fields of
    flowers".
  - Adrian Bentley,
    [PlayStation Blog, Yōtei tech deep dive (23 Oct 2025)](https://blog.playstation.com/?p=411201)
- **Wind and snow [P].** "Everything on the screen to move with the
  wind", including cloth, weapon tassels and hanging cloth. Grass deforms
  under wind and character motion.
  - Snow: "particles and geometry are rendered to a displacement buffer
    as characters walk, roll and fight through it".
  - [PlayStation Blog, Yōtei deep dive](https://blog.playstation.com/?p=411201)
- **Draw distance [P, via press].** "Landing that feeling required longer
  sight lines" — Bentley, quoted by
  [GamingBolt](https://gamingbolt.com/ghost-of-yotei-devs-explain-how-they-made-its-vast-reactive-world-run-fast-on-ps5).
  - Automaton's headline says Yōtei "pushes the limits of draw distance
    far beyond its predecessor" — [Automaton](https://automaton-media.com/en/interviews/ghost-of-yotei-pushes-the-limits-of-draw-distance-far-beyond-its-predecessor-thanks-to-the-ps5s-capabilities-we-talk-to-the-devs-about-whats-changed/)
    (body not retrieved).
- **Wind-aware trees [P, via press].** Art director: "When the wind
  blows, the trees know how strong the wind is"; the look goal was a
  "living painting".
  — [GamesRadar](https://www.gamesradar.com/games/open-world/ghost-of-yoteis-art-director-wanted-the-rpg-to-look-like-a-living-painting-but-the-detail-required-stresses-even-me-out-when-the-wind-blows-the-trees-know-how-strong-the-wind-is)
  - A search summary of the same article says trees decide how many
    leaves fall from wind strength, and that about a quarter million
    particles can be loaded. I did not see that text on the page, so it
    is unverified [S].
- **More tech later [S].** The team "plans to reveal more in 2026"; no
  venue named.
  — [80.lv](https://80.lv/articles/sucker-punch-breaks-down-tech-that-brought-ghost-of-y-tei-s-world-to-life)
- **Digital Foundry review [S].** "Fields of white flowers guide the
  player organically. Ride through these flowers and you're rewarded with
  a traversal speed boost … The sheer density of reactive foliage all
  swaying and responding to your movement".
  — [DF Review, 08:08](https://www.youtube.com/watch?v=awGgkogvvm8&t=488s)
  - Sprinting through leaf-covered arenas leaves trails of fluttering
    leaves. The original "had something like this too, but it was much
    less robust … not leaving the trails or producing as many leaves".
    — [DF Review, 06:44](https://www.youtube.com/watch?v=awGgkogvvm8&t=404s)
  - DF names no grass LOD, density or pop-in measurements in the review
    transcript. I grepped it for "pop", "LOD" and "grass".
- **DF Best Graphics of 2025 [S].** "Still has some of my favorite grass
  rendering in a game … the way they interact with the player and stretch
  out across the land … beyond just like a bunch of flat grass textures".
  — [DF, 02:22](https://www.youtube.com/watch?v=cNE2QC7BShw&t=142s)
- **PC port, 2024 [S].**
  - Game8's table lists PS5 LOD as High and the PC port offering enhanced
    foliage LOD — [Game8](https://game8.co/articles/latest/ghost-of-tsushima-pc-port-brings-significant-visual-upgrades)
  - GamingBolt reports LOD the same on both platforms —
    [GamingBolt](https://gamingbolt.com/ghost-of-tsushima-pc-vs-ps5-graphics-comparison-performance-visual-parameters-and-more)
    (conflicting).
  - Reviewers say the Level of Detail setting governs draw distance and
    quality drops sharply below High.
    — [Yahoo/Digital Trends](https://ca.news.yahoo.com/ghost-tsushima-great-pc-port-201243760.html)
  - No separate grass-density slider was found.

### Inferences
- [I] The white flowers are a gameplay overlay on the colour-field idea.
  A grass type that is visible from far (bright far colour), reacts to
  the horse, and is readable by gameplay (speed boost) shows a type map
  doubling as a gameplay map. That is the same move as Tsushima's
  stealth-grass flag.
- [I] "Doubled budget" against Tsushima's ~83 k blades suggests on the
  order of 150–200 k blades per frame on PS5. That is an extrapolation;
  Sucker Punch gave no absolute number.

### Gaps
- No Yōtei grass or foliage GDC or SIGGRAPH talk found as of this
  session. The search budget ran out before I could check GDC 2026
  listings fully.
- Not found: Yōtei flower species, flower mesh budgets, how far the white
  flowers render, and how the speed boost is detected.
- Director's Cut (2021) PS5 grass changes: none found.

### Transfer to three.js WebGL2 phone (checkable numbers)
- **Type map as gameplay.** Mirror the type map on the CPU (it is
  generated in code, so keep the `Uint8Array`). Rapier or gameplay can
  then query "tall grass" or "flower meadow" at the horse position in
  O(1).
  - Check: `typeAt(x, z)` on the CPU equals the GPU sample for 1,000
    random points.
- **Reactive meadow trail.** Use the section 5 trail buffer, with flower
  heads given 1.5x the displacement response of grass.
  - Check: the flower material reads `uTrailTex`.
- **Distance.** Yōtei went for longer sight lines through painted far
  ground and mountains, not more blades.
  - Check: the far-colour blend exists, and the grass max distance is
    ≤ 80 m on the phone.

---

## 7. Browser and engine rebuilds of this grass (2020–2026): technique, counts, frame rates, phone data

### Takeaway
Many web rebuilds exist, but none publishes a phone measurement of
Tsushima-style blade grass.
- The best-documented WebGL one is SimonDev's Quick_Grass (three.js,
  2023): a vertex-ID blade, two LODs, "millions" of blades at about
  1.5 ms on an unnamed GPU.
- 2025–2026 work moved to WebGPU/TSL with compute culling (False Earth,
  threejs-worldgen grass at ~700 k blades, Grassworks, webgpu-grass).
- One project is explicitly an AI-agent skill (CK42BB, a Claude Code
  skill) with phone targets but no measurements.

### Cited Findings
Each entry below was read from code or the project page.

| Project | API | Blades/LOD | Perf | Phone |
|---|---|---|---|---|
| SimonDev Quick_Grass 2023 | WebGL | 3,072/100 m², 6/1 seg | 1.5 ms | none |
| Bruno Simon folio 2025 | WebGPU | 78,400 single tris | n/a | n/a |
| False Earth 2026 | WebGPU | >1 M; 15/5/2 seg | n/a | none |
| threejs-worldgen grass | WebGPU | ~700 k; 4 LODs | n/a | n/a |
| Grassworks 2026 (paid) | WebGPU | dithered LOD | n/a | n/a |
| webgpu-grass 2026 | WebGPU | leaves to 18 m | 7-13 ms | none |
| CK42BB skill 2026 | WGPU+GL2 | target 50-100k | none | target |
| Codrops fluffiest 2025 | WebGL | 1 M cards, 3 LOD | n/a | tiers |
| techredux part 1 | WebGL | >1 M merged | 60 fps M1 | none |

- **SimonDev Quick_Grass [S, code read].** Uses an `Uint8` `vertIndex`
  attribute and half-float instance offsets.
  - `NUM_GRASS = 32*32*3` = 3,072 blades per 10 m x 10 m patch
    (≈30.7 blades/m²).
  - `GRASS_SEGMENTS_HIGH = 6` (14 vertices per face) and
    `GRASS_SEGMENTS_LOW = 1` (4 vertices per face). The index buffer
    emits a second, reversed face for back-facing.
  - `GRASS_LOD_DIST = 15` m, `GRASS_MAX_DIST = 100` m, blade 0.1 m wide x
    1.5 m tall.
  - [Quick_Grass source](https://github.com/simondevyoutube/Quick_Grass/blob/main/src/base/render/grass-component.js)
  - The video says "somewhere in the millions" of blades at "something
    like 1.5 milliseconds on the GPU". It uses a rotation about x instead
    of a Bezier, two rotated normals blended for roundness, and an eased
    view-space thickening.
    — [SimonDev video](https://www.youtube.com/watch?v=bp7REZBV4P4)
  - Announced as free code on X — [X post](https://x.com/iced_coffee_dev/status/1724447362129518816)
- **Bruno Simon folio-2025 [S, code read].** TSL/WebGPU, but the trick is
  plain-vertex-shader portable.
  - `subdivisions = 280` gives 78,400 one-triangle (3-vertex) blades in a
    camera-following square.
  - Positions wrap with `mod(pos - centre + half, size)`, so one static
    buffer follows the player forever with no re-upload.
  - Each blade rotates to face the camera (the extreme form of edge-on
    widening).
  - Blades sit 0.6 m tall x 0.1 m wide, scaled up 40–50% when the view
    area exceeds 2,000 m².
  - Colour and shadow come from the terrain colour node, and the normal
    is straight up, so grass lights exactly like the ground and blends
    into it.
  - Masked-out blades are moved 100 m up.
  - [folio-2025 Grass.js](https://github.com/brunosimon/folio-2025/blob/main/sources/Game/World/Grass.js)
- **False Earth [S].** WebGL came first and hit frame-rate and draw-call
  limits, plus the pain of packing data into FBO pixels for GPGPU. Then it
  moved to WebGPU.
  - Character push uses radial falloff weighted by t² and flattens blade
    height.
  - Expanding ring waves (ring width 20% of radius) are summed per blade.
  - The only phone note is that shader compiles can stall on some mobile
    GPUs, handled by an async-compile timeout.
  - [Codrops, False Earth](https://tympanus.net/codrops/2026/04/21/false-earth-from-webgl-limits-to-a-webgpu-driven-world/)
- **threejs-worldgen grass [S].** ~700 k blades on screen, 12 presets, 4
  LODs, 25 m tiles to 200 m, 16 interactors, deterministic tile
  streaming, per-frame rebuild time budget, back-lit translucency and
  root darkening. Built on WebGPURenderer.
  — [threejs-worldgen grass](https://askalice.github.io/threejs-worldgen/grass/)
- **Grassworks [S].** Paid, WebGPU/TSL, threads from 8 Sep to 24 Nov 2026.
  - Lower LODs are strict subsets of higher LOD blades in the same
    positions, with spatial dithering between LODs (the Tsushima 3-of-4
    idea, generalised).
  - Camera-following influence map with fade.
  - [three.js forum](https://discourse.threejs.org/t/high-performance-grass-rendering-in-three-js-webgpu/94175)
- **webgpu-grass [S].** three.js r187 TSL, archived 30 Nov 2026.
  - Leaves stop once narrower than 1/3 px; near squares at 2, 5 and 10 mm
    spacing; leaves to 18 m, tufts to 48 m, horizon blades (16-triangle
    ring) to 84 m.
  - Two-scale gust field plus a figure-eight leaf swing.
  - M-series laptop at 2048x1536: grass and ground 7–13 ms.
  - "No phone … tested".
  - [webgpu-grass](https://github.com/jakobholmelund/webgpu-grass)
- **CK42BB procedural-grass-threejs [S].** "A Claude Code skill".
  - Quadratic-Bezier tapered strips.
  - Targets: mobile 50–100 k blades, 3 segments, one InstancedMesh;
    desktop 200–500 k, 5 segments, LOD rings; WebGPU 0.5–2 M.
  - Three wind layers (global sway, gust fronts, per-blade flutter).
  - Targets only; no benchmarks.
  - [GitHub](https://github.com/CK42BB/procedural-grass-threejs)
- **Proposed official TSL grass example [S].** Issue #35755, opened
  30 Nov 2026. GPU-generated endless grass and terrain, a compute pass
  for blades pressed by a ball, `ReadbackBuffer` for ground height. No
  counts given.
  — [mrdoob/three.js #35755](https://github.com/mrdoob/three.js/issues/35755)
- **Codrops "fluffiest grass" [S].** Alpha-card clumps (not blades).
  - FPS dropped before 500 k instances.
  - 16x16 chunks with per-chunk InstancedMesh and 3 LODs made 1 M
    instances possible.
  - Fog and matching terrain colour hide the cutoff.
  - Three quality settings for phones, no phone fps.
  - [Codrops](https://tympanus.net/codrops/2025/02/04/how-to-make-the-fluffiest-grass-with-three-js/)
- **techredux part 1 [S].** More than 1 M blades merged into one geometry
  at about 60 fps on an M1 Mac.
  — [techredux](https://techredux.co/insights/threejs-grass-from-single-blade-to-million-blade-field/)
- **Engine rebuilds useful for technique [S].**
  - GodotGrass: view-space stretch "as suggested in the Ghost of Tsushima
    GDC talk", cellular-noise clumps, a simplex domain warp at the tips,
    and a note that grass shadow mapping has "very high performance cost".
    — [GodotGrass](https://github.com/2Retr0/GodotGrass)
  - Unity-Grass (section 2) —
    [Unity-Grass](https://cainrademan.github.io/Unity-Grass/)
  - Al-Ro's WebGL grass (100,000 instanced quads, two-sine wind, base
    darkening) — [al-ro](https://al-ro.github.io/projects/grass/)
- **Phone context from the earlier notes.** An r187 WebGPU forest with
  custom grass ran at 40–50 fps on an iPhone 16 Pro. That was the only
  phone-measured three.js vegetation datapoint found there.

### Inferences
- [I] The stateless, vertex-ID-driven blade transfers to WebGL2 almost
  unchanged. The parts that do not transfer are:
  - the compute culling and append, which needs storage buffers and
    indirect draws (WebGPU only);
  - Yōtei's GPU occlusion-culling chain.
  Everything else (Bezier, clumps, widening, normals, colour ramp, wind
  texture, displacement texture, far colour) is plain vertex and fragment
  work.
- [I] Bruno Simon's wrap-around trick replaces tile streaming on WebGL
  for the near ring. One buffer of N blades over a square of side S
  follows the camera with zero CPU work. Nested rings with a hole in the
  middle can do the same for further rings.

### Gaps
- No published phone (iPhone or Android) frame times for any
  Tsushima-style blade grass in the browser.
- No 2025–2026 X posts with numbers were found beyond SimonDev's 2023
  post. The search budget ran out before a fuller sweep of X.

### Transfer to three.js WebGL2 phone (checkable numbers)
- **Start from Quick_Grass's geometry pattern** (Uint8 vertex id,
  half-float or no instance data). Add Tsushima's Bezier, clumps and
  outward normals, plus Bruno Simon's wrap-around for ring 0.
  - Check: per-blade instance bytes ≤ 8 (half-float xz jitter), or 0
    (hash-derived).
- **Measure on the phone before trusting any desktop number.** Every
  number in this section is desktop.
  - Check: a scripted benchmark logs grass GPU ms via
    `EXT_disjoint_timer_query_webgl2` where available, else frame-time
    deltas with grass on and off, on the iPhone 17 Pro in portrait and
    landscape.

---

## 8. Blueprint for a WebGL2 phone version: layout, rings, budgets, and what replaces compute

### Takeaway
Use 3 rings of stateless, hash-driven blades drawn as instanced 15- and
7-vertex strips.
- Cull per tile on the CPU, at roughly 40–60 draw calls.
- Keep the visible-blade budget about 1/2 of Tsushima's PS4 figure
  (~40 k blades, ≤ 0.5 M vertices) until measured.
- Paint the far ground in each type's far colour.
- Drive all motion from one shared wind texture and one camera-centred
  damped-spring trail texture.

Compute culling, indirect args and occlusion culling are replaced by CPU
tile culling and zero-area vertex rejection.

### Cited Findings
- Tsushima reference budget: ~83 k drawn blades, 15 or 7 vertices,
  2.5 ms, PS4 [P] —
  [talk, 01:45](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=105s)
- Tsushima's density step: 2x tile edge, same count, 3/4 of blades faded
  [P] — [talk, 09:10](https://www.youtube.com/watch?v=Ibe1JBF5i5Y&t=550s)
- Desktop browser reference: Quick_Grass, LOD at 15 m, max 100 m,
  ~31 blades/m² [S] —
  [Quick_Grass](https://github.com/simondevyoutube/Quick_Grass/blob/main/src/base/render/grass-component.js)
- False Earth's tiers: 15 segments 0–5 m, 5 segments 5–20 m, 2 segments
  beyond, with per-instance jitter on the LOD distance [S] —
  [Codrops](https://tympanus.net/codrops/2026/04/21/false-earth-from-webgl-limits-to-a-webgpu-driven-world/)
- Agent-skill phone target: 50–100 k blades, 3 segments [S, unmeasured]
  — [CK42BB](https://github.com/CK42BB/procedural-grass-threejs)

### Inferences
All of the following is [I]: a proposed design, sized by arithmetic from
the cited numbers.

**Ring layout.** Sector area assumes about 75° horizontal FOV in
landscape. In portrait the horizontal FOV is narrower, so fewer blades.

| Ring | Radius | Verts | Blades/m² | ~Visible blades |
|---|---|---|---|---|
| 0 near | 0-10 m | 15 | 80 | ~5.2 k |
| 1 mid | 10-30 m | 7 | 20 | ~10.5 k |
| 2 far | 30-80 m | 7, 2x wide | 5 | ~18 k |
| ground | 80 m+ | 0 | far colour | 0 |

- **Arithmetic.**
  - Visible sector area ≈ π(r₂² − r₁²) x 75/360. Ring 0 is about 65 m²,
    ring 1 about 524 m², ring 2 about 3,600 m².
  - Total about 34 k blades and about 0.28 M vertices: 5.2 k x 15 plus
    28.5 k x 7. Triangles about 0.21 M.
  - Tile-granular culling wastes perhaps 1.5–2x, so budget for 50–70 k
    submitted blades.
- **Why the ratios.** Densities drop 4x per ring, exactly as Tsushima
  does. Ring 2 doubles width (as Outerra does) to keep coverage. This is
  well under Tsushima's 83 k x 15 worst case.
- **The real phone cost is fragment work.** Long thin triangles and
  overdraw dominate, so:
  - keep the fragment shader ALU-only (no texture except one ramp);
  - render grass after opaque terrain, so early-z rejects hidden blades;
  - widen edge-on blades (fewer sub-pixel triangles, exactly Wohllaib's
    stated reason).

**Instancing layout.**
- One `InstancedBufferGeometry` per LOD (15- and 7-vertex strips).
- The only vertex attribute is `vertIndex: Uint8`.
- Per tile: one draw with uniforms `uTileOrigin`, `uTileSize`,
  `uCellsPerSide`.
- The blade cell comes from `gl_InstanceID`, and the jitter, type,
  height, facing and clump all come from hash plus textures.
- Ring 0 can instead be one Bruno-Simon wrap-around buffer of 64x64 cells
  over 10 m x 10 m around the camera. Its blades are then stable as the
  camera moves.
- Draw calls: about 20–40 tiles for rings 1–2 plus 1 for ring 0.
  WebGL2 has no indirect draws. `WEBGL_multi_draw` (used by three.js
  `BatchedMesh`) could cut calls where supported. I have not verified its
  iOS Safari support in this session.

**Per-blade variety, all in the vertex shader from 2–3 hashes.**
- height: type base x clump x (1 ± 0.3 hash)
- width
- tilt (0–35°)
- bend (0–0.4)
- facing: clump-pulled, wind-bent
- a fold flag when height < about 0.25 m (Outerra/Tsushima doubling)
- colour column offset from the clump

**Clumps.** A baked RGBA8 clump map, one texelFetch per vertex.

**Edge-on widening, rounded normals, distance normal lerp, gloss
fade.** As in section 3, about 15 ALU ops.

**Ground blending.** The terrain fragment shader mixes toward
`farColour[type]` with `smoothstep(0.7*R, R, dist)`. Grass blades fade
height (not alpha) to 0 over the last 10% of R. Alpha-blended grass is
too costly on a phone.

**Actor trails.** A 128² RGBA16F ping-pong over 32 m with a damped spring
(section 5). The blade reads it at its base and bends facing and tilt
away, scaled by t².

**Wind.** One 256² RG8 noise texture shared with every swaying system.
Per blade: gust value → tilt and bend boost along the wind direction.
Detail value plus hash-phased sine bob → tip flutter. Wind amplitude
fades out in ring 2, as False Earth does.

**What needs compute, and what replaces it on WebGL2.**

| Console/WebGPU step | WebGL2 replacement |
|---|---|
| Per-blade compute + append | Hash in vertex shader, fixed count |
| Indirect draw args | Fixed instanceCount per tile |
| GPU frustum/dist cull | CPU per-tile cull; VS clip-out |
| GPU occlusion cull | Skip (small win per Wohllaib) |
| Asset placement compute | CPU on tile load (3x3 tiles) |
| textureGather type dither | 4 texelFetch or jittered NEAREST |
| Grass shadow impostor | Receive-only; AO x cloud shadow |
| Displacement in compute | RTT ping-pong spring pass |

### Gaps
- No iPhone 17 Pro GPU numbers for this workload exist. All budgets above
  are arithmetic, not measurements.
- `WEBGL_multi_draw` availability on current iOS Safari is unconfirmed
  here.

### Transfer to three.js WebGL2 phone (checkable numbers)
A script can assert all of the following:
- **Blade budget.** `sum(instanceCount of drawn grass tiles) <= 70000` on
  the phone tier and `<= 150000` on desktop.
- **Vertex budget.** `sum(instanceCount * vertsPerBlade) <= 500000`
  (phone).
- **Draw calls.** Grass draw calls per frame ≤ 48 (phone).
- **Ring radii.** 10/30/80 m (phone); desktop may use 15/45/120 m.
- **LOD count.** Exactly 2 strip geometries with 15 and 7 vertices
  (`index.count` = 39 and 15 for 13 and 5 triangles).
- **Density step.** Density ratio between consecutive rings = 4 ± 0.5.
- **Grass time.** Grass GPU time ≤ 3 ms at DPR 1.5 on the iPhone 17 Pro
  (measured, portrait and landscape). If over, drop ring-2 density first,
  then ring-1.
- **No transparency.** No grass material has `transparent: true`. Grass
  writes depth (`depthWrite: true`) and renders after terrain.
- **Shared textures.** Shared wind texture ≤ 256², trail target ≤ 128²
  (phone), clump map ≤ 512², type map ≤ 512².
- **No per-frame uploads.** Zero per-frame JavaScript loops over blades:
  CPU per-frame grass work is O(tiles), not O(blades).
