# The room's local graphics corpus: what it establishes, and where it falls short of 9.5

Scope: local files only in `/Users/raynos/projects/game-demos/nalati-clean-room`
(read 2026-12-12). Citations use repo-relative paths as the "URL".
"Bible" = `docs/HOW-TO-GRAPHICS-BIBLE.md` (read whole, 2,582 lines),
cited by section number (§). "Max" = `docs/reference/max-ladders.md`
(read whole), cited by area and rung. "Proc" =
`docs/reference/procedural-authoring.md` (read whole). Status words
are the bible's own: **proven** (built, kept, a blind critic agreed it
helped), **built** (kept, unjudged), **failed**, **untried** (API and
cost only) — [Bible, "How to read this"](docs/HOW-TO-GRAPHICS-BIBLE.md).
"(inference)" marks my reading, not the corpus's.

## Q1. The bible's ten laws, and its process

### Takeaway
The bible is a technique book plus a strict night-long process: read
the laws, write a per-technique "read receipt" before an area's first
commit, build light first and colour last, shoot both tiers every
commit, and let a blind, fresh critic judge by severity (never by
likeness to a target). Targets steer form and dressing, never a light
number.

### Cited Findings
The ten laws, one line each ([Bible, "The ten laws"](docs/HOW-TO-GRAPHICS-BIBLE.md)):
1. Shape lives in the mesh; shaders do light and material (a tilted
   normal casts no shadow, changes no silhouette).
2. Fix the function, not the dressing: a fault named twice gets a debug
   view (normals, light only, masks) before a third fix.
3. Light first, colour last, never to a painting's RGB; grade once at
   the end; never match colour/fog/exposure to a generated target.
4. Construct, don't hope noise finds a shape: clouds as lobes on a
   level base lit by thickness; warp domains, lattice noise shows.
5. Detail must be several pixels at the distance you ship.
6. Know your lever and count the shadow pass apart: on WebGPURenderer
   it is draws (~7 µs CPU per draw vs ~3 µs on WebGL); on WebGL with
   dense grass/forest it is triangles, and cascades can draw half.
7. Bake what does not move (lamp pools, sky visibility, vertex AO).
8. One atmosphere for everything: fog, aerial perspective, sky and far
   land read one function; a storm as one colour mixed in is mud.
9. Emitters are lamps, not neon: bloom tight and high (threshold 1.15,
   strength 0.22), bounded emitters, mark emitters and bloom only those.
10. Every tier shows every read: force `?tier=phone` in headless shots
    (a headless browser picks desktop even at 402×874).

Process ([Bible §11, "How to read this"](docs/HOW-TO-GRAPHICS-BIBLE.md)):
- Reading order: laws, then grep sections and read by offset; before
  an area's first commit read its section whole and add
  `§x.y | API | starting values` per technique to the top of
  `docs/LOOK.md`. "No receipt, no build." Look commits are named
  `look(§6.10): …` ("How to read this", items 3–4).
- Lane briefs paste only the laws plus the entries' *Values* and
  *Trap* lines (item 5; §11.3).
- Two ends (§11.1): *handed over* (slice built, critic passed or
  capped, board and proof frames published, `NEXT.md` lists owed
  items and "Bible: what was wrong or missing") vs *signed* (phone
  holds 60 fps in worst view, Jake signs). Start hand-over at bar met,
  two hours before the twelfth hour, or a quarter of budget left.
- Before code (§11.2): baseline of fixed cameras plus a scripted 2–6
  minute first-play; stage every effect and count changed pixels
  (§9.1b); declare the look atop `LOOK.md`; five numbers from real
  references (shadow length to height, horizon height, near-to-far
  brightness steps, far-hill saturation, share of sky) before any
  light/fog/grade change; budget gate = §1.2 ceilings, draws and
  triangles per pass, worst view, both tiers, every look commit.
- One night ≈ 12 h (§11.3): spikes, weakest areas in room-note order,
  at most 3 h on one area before a critic round. Staffing: Fable lead
  builds/merges every look change; up to two Fable look lanes; Opus
  for engine/backend/perf/tests; one Codex worker (§11.10) for targets,
  gap lists, blind play, critic rounds, perf batches, never the look.
- Renderer spike (§11.4): ≤2 h; pass ≈ 400 draws desktop / 300 phone;
  "Skip it with over about 15 hand-written shaders and no phone reading
  tonight (1.8b); log it."
- Style spike (§11.4b): 2–3 looks behind `?look=a|b|c`, three fixed
  cameras, desktop and phone, cost table, "pick and go" (§10.9).
- Critic (§11.5): a fresh agent every round, never the builder; gets
  frames, first-play sheets, orbit walk, slow-motion strip, ≤1 close-up,
  declared look, laws; never the plan, bible, past scores or git log.
  Severity 3 = breaks picture at a glance, 2 = a player sees in a
  minute, 1 = only up close. Pass = two rounds running with no sev-3
  and ≤2 sev-2. Cap: eight rounds per area.
- Stop rules (§11.6): two still rounds on a system → change approach;
  named three times → debug view and written cause; proof cameras fixed
  for the night.
- Assets (§11.7): made in code (geometry, materials, bakes,
  script-drawn foliage atlases); one licensed font the only outside
  file; "A Blender pipeline ports props, scatter, townsfolk, hero, one
  timeboxed row each; until then, severity-3 only."
- Target loop (§11.9, Jake's method): a target is a registered edit of
  the game's own frame (prompt given verbatim), with 3–5 screen-percent
  anchors; it steers form, material, density, dressing, composition and
  "never sets a light number"; gap list ≤5 items sized in pixels; three
  rounds per frame then a board to Jake.
- Measuring (§1.8d): rAF at vsync makes every option "cost" the same;
  report draws/triangles per pass, `render()+gl.finish()`, GPU ms from
  `EXT_disjoint_timer_query_webgl2`; under 0.3 ms is noise; two
  scripts (fixed views with counters; pixel diff of two runs).

This room's remaster note ([docs/REMASTER.md](docs/REMASTER.md)):
- Keep: dense grass in wind, herds, dusk, existing cloud shadows; the
  look "living gouache … shadows that go blue and violet, never grey
  … Ghost of Tsushima's fields as the inspiration".
- Prototype reads: "flat figures, noisy sky, box rooms"; horse head
  blocky from the front; reins fixed geometry; golden-hour sky "smeared
  noise", land "one mustard"; barrow torches "light no floor".
- Weakest areas: atmosphere and sky (§3), characters (§7), interiors
  (§5). First five, light first: §2.9, §2.4, §3.3–3.4, §5.11 (+§2.8),
  §7.1–7.2. One night: baseline → render base (§1.1/§1.6 or §1.8) →
  §2.9 → discs then GTAO → lobed clouds → one barrow hall → re-shoot.
- "None measured on a device"; iPhone 17 Pro frame rate unknown.
- The skill only says how to read the bible and that a remaster runs
  only when Jake says so in plain words
  ([.claude/skills/remaster-room/SKILL.md](.claude/skills/remaster-room/SKILL.md)).

### Inferences
- The method is tuned for a one-night "good remaster" (≈12 h, ≤3 h per
  area, eight critic rounds cap). A 9.5 plan will need multi-night or
  multi-week scope; nothing in §11 describes stacking nights beyond
  `NEXT.md` hand-overs (inference).
- §11.4 and REMASTER.md pull in different directions on the renderer:
  REMASTER's night step 2 offers WebGPU with the §1.6 bridge, while
  §11.4 says skip the spike past ~15 hand-written shaders with no phone
  reading; this room has 50. A plan must resolve this explicitly
  (inference).

### Gaps
- No rule for how a 9.5 is recognised: "pass" is defined by severity
  counts, not by an absolute score.

## Q2. Technique menu per area (bible section, numbers, cost, traps)

### Takeaway
The bible holds proven entries mainly for render base, shadows, sky and
haze, rock/terrain form and post; vegetation, water, characters,
motion and effects are mostly failed, built-unjudged or untried. Below,
"P" proven, "B" built, "F" failed, "U" untried, "P/F" proven in one
respect and failed in another. All from
[the bible](docs/HOW-TO-GRAPHICS-BIBLE.md).

### Cited Findings

**Render base, budget, phone (§1)**

| §    | Technique                  | Key numbers                     | St  |
|------|----------------------------|---------------------------------|-----|
| 1.1  | WebGPURenderer + TSL post  | 944 draws 9.0 ms → 2.7–3.6 ms   | P   |
| 1.2  | Two tiers chosen once      | phone ceil 314 dr / 1.075M tri  | P*  |
| 1.3  | Node materials everywhere  | whole game ported in 30 min     | P   |
| 1.4  | Blocks, phone LOD, culling | desktop 1,179 → 601 draws       | P   |
| 1.4b | Per-instance/cascade cull  | 767/4.53M → 339/1.90M           | B   |
| 1.4c | BatchedMesh, morph terrain | terrain 26 dr/157k → 1/60k      | B   |
| 1.5  | Warm-up via compileAsync   | first draw 3,025 → 38.5 ms      | P   |
| 1.6  | ShaderMaterial bridge      | 41 of 59 keys in 45 min         | P/F |
| 1.8  | Stay on WebGL path         | town port 18–22 sessions        | B   |
| 1.8b | Hand-written GLSL room     | moss room, 25 shaders           | B   |
| 1.8c | Frame-time governor        | EMA 0.05; floor 0.55 phone      | B   |

- *§1.2 proven on desktop only; Jake's iPhone 17 Pro (Western room,
  WebGL) did 58–60 fps at 671k triangles, 184 draws; "a lane never
  raises the phone ceiling above the iPhone reading (671k, 184)".
- Traps: a WebGPU draw costs 2–3× WebGL CPU (4 cascades + prepass =
  4,810 draws, 27 ms, §1.1); `onBeforeCompile` never runs on WebGPU,
  silently; Points are one pixel on WebGPU; reversed `smoothstep` edges
  undefined in WGSL (§1.7); an unmatched ShaderPort draws nothing —
  make it an error (§1.6); "failed as a home: new effects kept landing
  as dead GLSL"; governor never measured on a phone (§1.8c); "Phone
  measurement: none yet" (§1.9).

**Light and shadow (§2)**

| §    | Technique                   | Key numbers                    | St  |
|------|-----------------------------|--------------------------------|-----|
| 2.1  | Sun cascades, texel-snapped | desk 24 m/2048 + 100 m + zone  | P   |
| 2.2  | Near map, near casters only | phone 392→311 dr, 2.59M→1.26M  | P   |
| 2.3  | Evening glow in cliff shade | glow (2.8,3.0,3.7) at 14° sun  | P   |
| 2.4  | GTAO + contact disc         | radius 1.2; disc 0.42–1.8 m    | P/F |
| 2.5  | Fill as a custom Light      | sky (0.62,0.41,0.54)           | P   |
| 2.6  | Baked sky visibility        | 10 rays/15 m; 10 m cells       | B   |
| 2.6b | Indoors eased switch `iw`   | hemi ×(1−0.74 iw)              | B   |
| 2.7  | Lamp pool, clustered        | 48 desk / 12 phone; decay 1.6  | P   |
| 2.8  | Lamps baked to a map        | 512²×6 over 500 m; 0 draws     | P   |
| 2.9  | Sun desaturated 35%         | sun (5.4,3.0,1.25)             | P   |
| 2.10 | Wrap + grey fill            | wrap 0.35 leaves; fill ×1.7    | P   |
| 2.11 | Additive spill meshes       | 16 meshes, one prop            | P   |

- GTAO proven on desktop, "failed on the phone" (§2.4). Traps: feed
  GTAO the flat normal; haze/water must write coverage into normal
  alpha; on WebGL with hand-written shaders GTAO fails — use the disc
  or an ink line; never add/remove lights at runtime (recompile); no
  lamp shadows; bake maps have no walls (mask per room); keep lamp
  pools narrower than twice their height; a deep-gold sun turns every
  albedo orange (§2.9); grey the fill, "violet on green gives black"
  (§2.10). Failed: face reflector light, cloud shadows ("invisible in
  stills, stripes past 1.2 km"), global night lamp gain, mine light by
  values ("murky") (§2.12). Untried: reflections, lamp shadows,
  `LightProbeGrid`/`ssgi()`, 3D irradiance grid (§2.13).

**Sky and atmosphere (§3)**

| §   | Technique                    | Key numbers                   | St  |
|-----|------------------------------|-------------------------------|-----|
| 3.1 | Analytic sky backgroundNode  | ~40 tex reads/px with 3.3–3.4 | P   |
| 3.2 | One fogNode, height-integr.  | dens 0.00046, H 46 m, cap 0.86| P/F |
| 3.3 | Cloud deck lit by thickness  | thr 0.48, ~15 reads/px        | P   |
| 3.4 | Cumulus lobes on a level base| ranks 120/80/48, 18 reads/px  | P   |
| 3.5 | Screen-space sun shafts      | 24 taps, decay 0.965          | P   |

- §3.2 proven for colour in three rooms, failed at the haze edge ("a
  hard top edge"); regional air as multipliers (bog 2.4, ridge 0.5).
  §3.3 "proven, 'painterly'"; §3.4 "a few big lobes can still read as
  flat discs". Traps: horizon > ~1.6 clips white at exposure 1.3 under
  AgX; keep sun halo small and orange; fibres ten times longer than
  wide read as searchlight beams; shafts only with the sun in frame —
  use cards elsewhere. Failed: dust storm as one uniform ("one muddy
  value. No sky, no depth"); weather table, dusk stars, cumulus atlas
  unjudged (§3.6). Untried (§3.7): night sky with Purkinje; rain via
  compute + `softParticles()` ("scratches of one width" if width/alpha
  not by depth); froxel fog (phone 64×32×32); `godrays()`; shaft
  cards; `@takram/three-atmosphere`; `@takram/three-clouds` 1.5–3 ms
  desktop; "one wind field" for grass, cloth, particles, clouds.

**Surfaces (§4)**

| §    | Technique                   | Key numbers                   | St  |
|------|-----------------------------|-------------------------------|-----|
| 4.1  | Rounded normals attribute   | 4 B/vertex, "up" 85% rounded  | P   |
| 4.2  | Rock colour from blocks/beds| columns 11 m, courses 5–13 m  | P/F |
| 4.3  | Near stones, sunward edge   | tiles 21/8/5.1/2.7 m          | P/F |
| 4.4  | Ground material by use      | ~100 m features, noise .0085  | P   |
| 4.5  | Near-zero F0 on dry ground  | specularIntensity 0.03        | P   |
| 4.6  | Wet ground + lamp streaks   | 512×32 CPU map, 1 read/px     | P   |
| 4.9  | Per-piece variation (hash)  | +7% triangles                 | P   |
| 4.10 | Emitters from albedo > 1    | windows (2.05,1.02,0.3)       | B   |

- §4.2 "proven as tone, failed as form" (shader relief = "cellular
  flagstone"); §4.3 proven near, failed past ~60 m. Traps: wetness
  that only darkens reads as dirt (§4.6); noise iso-lines give "paths
  that go nowhere" — use distance fields to authored polylines (§4.4);
  seed from the prop's own dice (§4.9). Untried (§4.12): hex tiling,
  triplanar detail normal, ground mid scale 5–30 m, POM, Toksvig,
  clearcoat/sheen (phone hero only), cause-driven wear masks, decals,
  interior mapping.

**Terrain, form, far distance, interiors (§5)**

| §    | Technique                   | Key numbers                   | St  |
|------|-----------------------------|-------------------------------|-----|
| 5.1  | Far range as a real mesh    | ~51k tris, 12 sectors         | P   |
| 5.2  | Fix the height function     | free; test faults first       | P   |
| 5.3  | Far land bicubic, banded    | ~18k tris; rows 4 m to 96 m   | P   |
| 5.4  | One bedding fn (paint+form) | bed 11 m, dip ~7°             | P   |
| 5.5  | Ledges cut in heightfield   | BED 11 m on 2 m cells         | P/B |
| 5.6  | Outcrops as block runs      | blocks 2.8–5.4 m wide         | P   |
| 5.7  | Rock from weathered blocks  | k 0.4 sides / 0.1 top         | P   |
| 5.8  | Curvature test before drape | reject >2.4 m at 3/6/9 m      | P   |
| 5.9  | Props in vertex colour      | +0.7–2.8% tris, +0 draws      | P/F |
| 5.10 | Far plain on the far plane  | one draw, 30 km out           | P/F |
| 5.11 | Interiors: one-sided dress  | veins 0.02–0.11 m             | P/B |

- §5.9 failed from above ("chequer roofs"); §5.10 proven for the seam,
  failed for content: "The far land is empty" (detail 1.29 vs painting
  3.47); §5.11 partly for the cave ("a diamond chequer ... lighter and
  flatter than painted"). Traps: vary peak shape at constant height;
  a drawn-only step sank the hero "to the shoulders" (draw and collide
  one grid); never scale a hand-sized model 10×; never stretch noise
  over kilometres. Failed (§5.12): far mesas in the sky, far scrub in
  the ground shader, rock relief by normals, "2,100 firs on a hazed
  hill: 80k tris bought nothing". Untried (§5.13): cliff meshes over
  60°, far impostors, HLOD scatter to 2 km, dithered LOD, erosion at
  build, ground that takes a mark, "a world laid out on purpose",
  silhouette-first.

**Vegetation and water (§6)** — "No room has proven water."

| §    | Technique                   | Key numbers                   | St  |
|------|-----------------------------|-------------------------------|-----|
| 6.1  | Instanced tufts, jittered   | 11 blades, to 42 m; 49–56 dr  | F   |
| 6.2  | Ecosystem from fields       | 2 m grid; patch noise 6.5 m   | F   |
| 6.3  | Faceted / lobed crowns      | lobed: 3–4 icospheres         | F/P |
| 6.4  | Wind in positionNode        | gust front ~29 m at ~6 m/s    | U*  |
| 6.5  | Leaves by wrap + grey fill  | wrap 0.35, rim 0.3            | P   |
| 6.6  | River node shader           | 1 draw; ripple 0.55/1.7/4.3   | U*  |
| 6.7  | Foam by warped noise cut    | band 0.9–0.97                 | F   |
| 6.11 | Cards with fwidth alpha     | alphaTest 0.42, A2C, MSAA 4   | B   |
| 6.12 | Conifer sprays; PIL atlases | 7.5k tris near                | B   |

- *"unproven": wind "short grass stays still"; river lum 0.22 vs 0.39,
  "a static pattern of repeated white strokes". §6.1 got "one kind of
  yellow spike tuft ... spaced like a grid"; §6.2 "wanted six or more
  species per biome; got one on screen"; §6.3 "olive pyramids ... Flat
  faces, razor edges" (failed two rooms; lobed crowns held in a
  third); §6.12 "card-fan trees" still seen. Painted room: three-value
  combed swaths held, "1M triangles per hill, half the frame" (§6.1).
  Traps: clump by cells (Voronoi/parents), not by thinning a jittered
  grid; give each sown feature its own random stream; compute screen
  size first (size × sin(grazing)/distance at 402 px). Unjudged
  (§6.9): grass tiles, "Leaf cards from a Blender atlas", coolant
  mirror. Untried (§6.10): scene-depth foam, `reflector()` at 0.5,
  `ssr()`, flow-mapped river, Gerstner 4–12, 128² ripple sim, GPU
  blades in rings, SSS crowns, dithered far groves.

**Characters (§7)** — "Faces were the most judged and least settled
thing. What worked was geometry and skin weights built in Blender."

| §    | Technique                   | Key numbers                   | St  |
|------|-----------------------------|-------------------------------|-----|
| 7.1  | One Blender face for all    | person = row of numbers       | P†  |
| 7.2  | More silhouette rings       | hat 14→26 seg; +3 KB          | P   |
| 7.3  | Skin weights first (Blender)| corner bones 43 mm out        | P   |
| 7.4  | Iris value contrast         | iris 0x4a3524; eye ×1.1       | P   |
| 7.5  | Face regions in shader      | socket ×0.56; lips rough −0.3 | F→U |
| 7.6  | Eye glint/lift/lid shade    | glint pow 260                 | U   |
| 7.7  | Brim shade as height band   | skin ×(.27,.22,.24) / 13 cm   | U   |
| 7.8  | Expression and lid values   | attend ~0.3 s                 | U   |
| 7.10 | Bone-sphere culling         | camp 72 draws, 108k tris      | P   |

- †"it fixes consistency, not quality: photo-derived skin on a simple
  skull still reads 'plain and doll-like up close'". Failed (§7.11):
  "Bodies in code: one night gave 'the same mannequin'; use a rig";
  painted face shadow on "smooth eggs"; Verlet cape "will not hold
  pleats"; "Horse coat: long fur reads as wood, sleek as plastic; go
  matte"; spring coat tails "two stiff boards". Untried (§7.12): lids
  that wrap the eye (Blender), refractive eye, dialogue SpotLight face
  shadow, pre-integrated skin then SSS, `alphaHash` hair cards, fur
  locks (built, "toy bear", ~400 tufts 15.5k tris), sheen/XPBD cloth,
  ~130 named offsets per person, crowds via instanced skinning or bone
  textures.

**Motion (§8)** — "No critic has judged motion; reviews saw stills ...
No room uses `AnimationMixer`: bones are posed in code every frame."

| §   | Technique                    | Key numbers                   | St  |
|-----|------------------------------|-------------------------------|-----|
| 8.1 | Gaze: head 86%, eyes snap    | ±0.8 rad head, ±0.4 eyes      | P   |
| 8.2 | Planted feet, 2-bone IK      | walk slide 84→3%, run 41→13%  | M   |
| 8.3 | Weight, blends, idle, hits   | landing spring 90/13          | B   |

- M = measured, not judged. Quadrupeds: "measure the stride from the
  rig"; walk/trot/gallop metres per cycle horse 1.039/2.506/6.519
  (§8.2). Untried (§8.4): clip blending, feet on slopes, distance
  matching, inertial blending, lean from acceleration, springbone
  secondary motion, powered ragdoll (2–3 on phone), motion matching,
  visemes and blinks, crowds via `computeBoneTexture()`, "a motion
  board: strips, not stills".

**Effects and camera (§9)**

| §    | Technique                   | Key numbers                   | St  |
|------|-----------------------------|-------------------------------|-----|
| 9.1  | Hit as hot fresnel rim      | power 2.6, gain 0.9           | P   |
| 9.1b | Prove an effect draws       | count changed pixels          | B   |
| 9.2  | Points → instanced quads    | quad cap 420 px               | P‡  |
| 9.3  | One warning per spot        | centres within 0.5 m          | P   |
| 9.4  | Screen-door hero cut        | composition 5 → 8             | P   |
| 9.5  | Composed first frame        | "largest single move"         | P   |
| 9.5b | Travel framing, boom        | arm pops 494 → 55             | B   |

- ‡proven as a port, unproven as a look. Failed (§9.6): warning red on
  attackers, duel lean, 0.1 s hit light, "flame near lens". Untried
  (§9.7): `dof()`, `motionBlur()`, `lensflare()`, `softParticles()`,
  heat haze via `viewportSharedTexture()`, `DecalGeometry`,
  `ConvexObjectBreaker`, rails and letterbox.

**The image, post, stylised look (§10)**

| §     | Technique                   | Key numbers                  | St  |
|-------|-----------------------------|------------------------------|-----|
| 10.1  | TRAA desk; MSAA4+FXAA phone | FXAA in display tones        | P   |
| 10.2  | Hue-preserving tone map     | exposure ×0.58, sat 1.1      | P   |
| 10.3  | WebGL chain (town room)     | pivot contrast 1.06 day      | B   |
| 10.4  | Exposure meter underground  | eye 0.65–1.7                 | U*  |
| 10.5  | Bloom tight and high        | (0.22, 0.7, 1.15)            | P   |
| 10.6  | Grain by brightness         | (luma×0.012+0.005)           | P   |
| 10.7  | CAS sharpen, dyn. res       | 0.55–1 scale                 | B   |
| 10.8  | Loading screen = game frame | webp 227/178 KB              | P   |
| 10.9  | Live dials; style spike     | `?look=` ink or paint        | P   |
| 10.12 | Ink line from depth alone   | 10 reads/px, 1.8–1.9 ms      | B   |
| 10.13 | Paint model, state palette  | paper (0.86,0.79,0.64)       | B   |
| 10.14 | Quiet HUD rules with tests  | ≤5 elements, 4 phone         | B   |

- *unproven. §10.3 "credited with the room's two best frames". §10.5
  proven: "lanterns got panes, detail 1.60 to 2.84, saturated yellow
  1.14% to 0.25%". Traps: MSAA averages linear HDR so more samples do
  not help — a pass in display tones does; GTAO's temporal filter
  rides on TRAA; S-curve per channel turns dark reds magenta; meter
  cannot tell a white shirt close-up from a bright scene; bounded
  emitters near R:G:B 3:2:1; ink lighter than a dark scene glows
  orange — cap at 42%; 24-bit depth makes creases noise past ~400 m;
  "Change state in pigment and value, not light colour" (§10.13).
  Untried (§10.11): MSDF HUD, `taau()`, histogram exposure and local
  tone map, AgX/`lut3D()` vs §10.2, thresholdless lens bloom, HDR
  output (Chrome only), "a colour script: one hue, one accent per
  place".

**Performance tiers (§1.2, §1.8c, §11.2)**

| Setting       | Phone                 | Desktop                     |
|---------------|-----------------------|-----------------------------|
| Screen passes | none                  | one (MRT normal, velocity)  |
| AA            | MSAA 4, then FXAA     | TRAA                        |
| Point lights  | 12 + baked pool map   | 48, clustered               |
| GTAO, shafts  | off                   | on                          |
| Draw/tri ceil | 314 / 1.075M          | 600 / 2.65M                 |
| Cascades      | 40 m/2048/every 2     | 24 m/2048/1 + 100 m/5 + 4096|

Source: [Bible §1.2](docs/HOW-TO-GRAPHICS-BIBLE.md) (`maxDpr` 2).

What the room has today (skimmed code): `WebGLRenderer`, one sun shadow
map in its own depth target with hardware PCF, an HDR multisampled
scene target, a bloom pyramid, then one composite doing tone map,
"gouache grade: violet in the darks, warm cream in the lights",
vignette, "paper tooth" and grain
([src/core/engine.ts](src/core/engine.ts) lines 1–9, 230–285). Four
tiers low/medium/high/ultra: dpr 1.25–2, MSAA 0/2/4/4, shadow
1024–4096 over 38–80 m, grass ×0.45–1.4, herd 90–260; iPhones get
"high" by a screen-size test ([engine.ts](src/core/engine.ts) lines
29–61). The sky is a dome with "painted clouds" and 13 hand-keyed
time-of-day palettes ([src/world/sky.ts](src/world/sky.ts) lines
1–43). Grass is "three rings of instanced tiles", each blade placed,
coloured and bent in the vertex shader from shared zone maps, wind as
"rolling gust fronts + a quick shiver" ([src/world/grass.ts](src/world/grass.ts)
lines 1–6, 103). Quadrupeds come from "one parametric body builder"
animated in one vertex shader so "a herd of two hundred galloping
horses is a single draw call" ([src/actors/quadruped.ts](src/actors/quadruped.ts)
lines 1–10). People are "one skinned body builder" with 18 bones plus
a lid bone, no face bones ([src/actors/humanoid.ts](src/actors/humanoid.ts)
lines 1–20); animation is "locomotion synthesised from speed ... attacks
authored as a few key poses" ([src/actors/animator.ts](src/actors/animator.ts)).

### Inferences
- For this room's look (gouache, warm sun, violet shade, painted
  clouds) the bible's directly reusable proven entries are §2.9, §2.10,
  §3.1–3.4, §3.2's regional air, §4.1, §5.1/5.3/5.7, §10.2/10.5/10.6,
  §10.13 and §9.4 (the room already has a dither hole). Most of the
  rest of the room's needs (water, grass variety, horses, faces,
  motion, storms) sit in failed or untried rows (inference).
- The room already does several things the bible marks failed or
  untried elsewhere: GPU vertex-shader herd animation, ring-based grass
  with shared wind, cloud shadows on grass. REMASTER.md says "This
  room's grass works; port it as it is" ([docs/REMASTER.md](docs/REMASTER.md)).

### Gaps
- The bible gives almost no measured GPU ms per technique; costs are
  draws/triangles or "estimate". No phone timing of any pass exists.

## Q3. Max ladders: top rung per area vs the bible's default

### Takeaway
The ladders put the browser's top rung well above what the bible has
proven in almost every area; the biggest jumps (probe-grid GI, froxel
fog, volumetric clouds, FFT/flow water, TAAU, motion matching, skin
SSS, compute particles) are all WebGPU-leaning and all unmeasured on a
phone. Phone rungs are estimates throughout.

### Cited Findings
All from [max-ladders.md](docs/reference/max-ladders.md); "bible at"
is the highest status the bible records for that area.

| Area (max §)   | Top rung, browser desktop       | Bible at          |
|----------------|---------------------------------|-------------------|
| 1 Shadows      | 3–4 cascades, PCSS near, sss(), | §2.1 cascades P;  |
|                | capsules, terrain sun march     | rest untried      |
| 2 Indirect     | probe grid + sky vis relit,     | §2.5/2.6 hand     |
|                | LightMapper, half-res ssgi()    | fill; grid U      |
| 3 AO           | full-res GTAO, bent normals,    | §2.4 GTAO desk P, |
|                | multi-bounce, capsule AO        | phone F           |
| 4 Reflections  | relit box probes, planar water, | none built        |
|                | stochastic SSR + denoise        | (§2.13 U)         |
| 5 Fog/volumes  | one atmosphere, froxel fog with | §3.2 analytic P;  |
|                | shadows, godrays(), volumes     | froxels U         |
| 6 Sky/clouds   | Hillaire LUTs, 1/4-res raymarch | §3.3–3.4 painted  |
|                | clouds + cloud shadows, stars   | 2D sky P          |
| 7 Water        | 3 FFT cascades, refraction,     | §6.6 U, §6.7 F    |
|                | caustics, foam, ripples, flow   |                   |
| 8 Terrain      | erosion + flow maps, height-    | §5 form P, §4.2   |
|                | blend, clipmap, POM, deform     | tone; erosion U   |
| 9 Vegetation   | GPU fields, clumped blades in   | §6.1–6.2 F;       |
|                | rings, 3-level wind, SSS,       | lobed crowns P    |
|                | octahedral impostors            |                   |
| 10 Density     | meshlets, dithered LOD, debris  | §1.4 batching P   |
| 11 Surfaces    | all lobes, spec AA, layers,     | §4.5/4.6 P; most  |
|                | weather, decals, emissive units | lobes U           |
| 12 Skin/hair   | pre-int skin + Burley SSS, refr.| §7.4 P; eyes U,   |
|                | eye, 2-lobe hair, shell fur,    | fur "toy bear",   |
|                | XPBD capes                      | cape F            |
| 13 Motion      | distance-matched, trajectory    | §8.1 P, §8.2 M;   |
|                | scoring, IK, inertial, ragdoll, | rest U            |
|                | visemes, crowd anim LOD         |                   |
| 14 Effects     | compute particles, 6-way smoke, | §9.2 port only    |
|                | froxel-fed light, breakables    |                   |
| 15 AA          | taau() 0.67–1.0, reactive mask, | §10.1 TRAA P      |
|                | sharpen, GPU-timed dyn. res     |                   |
| 16 Tone        | histogram exposure, bilateral   | §10.2 P; §10.4 U  |
|                | local tone map, lens bloom, HDR |                   |
| 17 Camera      | spring cam, motion blur, bokeh  | §9.4/9.5 P; dof U |
| 18 Reaction    | interaction texture, decals,    | none built        |
|                | XPBD banners, wetness/snow      |                   |
| 20 Perf        | GPU-timed tiers, TAAU, half-res,| §1.8c governor B  |
|                | amortised, one fused post pass  |                   |

- Notable rung facts: Ghost of Tsushima's probe grid "16x16x3 per
  200 m square tile, 20x80 tiles", sky visibility in degree-2 SH (max
  §2 rung 2); GoT froxels 128×64×64 from 10 cm to 100 km, ~0.5 ms on
  base PS4 (max §5 rung 5); GoT 235 reflection probes at 256², relit
  one per frame (max §4 rung 2); GoT local tone map grid 64×32×64,
  ~250 µs (max §16 rung 3); HZD clouds "targeting GPU performance of
  2 ms" (max §6 rung 4); Ultra-Water FFT ~0.45 ms on RTX 3060, 60 fps
  on an Android phone with its phone profile (max §7 rung 2); a 2026
  three.js forest on `MeshletDrawingPipeline` ran 40–50 fps on iPhone
  16 Pro (max §9 rung 6).
- Phone rungs (all "estimate"): SunLight two 1024² cascades; probe
  grid sampled only; no SSR; LUT atmosphere and flow-mapped domes; 8
  Gerstner or two 128² FFT; four terrain layers, no POM; blades in two
  rings, impostors from 30–40 m; "under about 200 draws and 700k
  triangles"; MSAA 4× or TAAU 0.6–0.75; one fused post pass; memory
  below iOS's tab kill near 2,147 MB (max §1–20).
- Renderer: "Recommendation ... build the desktop tier on
  WebGPURenderer with the WebGPU backend ... keep the phone tier on
  the same renderer only if it measures 60 fps, else fall back to its
  WebGL2 backend" (max, "The renderer question"). `ShaderMaterial`,
  `onBeforeCompile` and `EffectComposer` do not work on
  WebGPURenderer; CPU per draw ~2× (4,000 meshes: 4.5 vs 9.7 ms).
- A full 19-pass desktop "maximum tier" frame and a 10-pass phone frame
  are listed (max, "A 'maximum tier' frame, pass by pass").

### Inferences
- Distance from bible default to top rung, roughly: shadows small;
  AO/post small; sky medium (2D painted → LUT + raymarched clouds);
  fog/GI/reflections large (nothing built → froxels, probe grid, SSR);
  water, vegetation, characters, motion very large (failed/untried →
  console rungs) (inference).
- For a painterly target the top physical rungs (LUT atmosphere,
  volumetric clouds, PBR lobes) may fight the gouache look; the ladders
  are written toward a photoreal "console form" and say nothing about
  stylisation (inference).

### Gaps
- Every phone rung is an estimate; "no iPhone benchmark of any three.js
  pass exists" (max, "How to read this note").

## Q4. What procedural-authoring.md says about rich assets in code

### Takeaway
It is a thorough cookbook for building everything in code — hard
surfaces, bodies, heads, hair, cloth, terrain, rocks, trees, grass,
materials without images, sky, water, weather, clip-free animation,
herds, effects, whole-world layout — plus asset QA gates and phone
budgets. Its explicit stance is "no Blender, no downloaded models, no
scanned textures, no generated images", which contradicts the bible's
own finding that Blender-built faces and weights were what worked.

### Cited Findings
From [procedural-authoring.md](docs/reference/procedural-authoring.md):
- Header: "Every asset in code and maths: no Blender, no downloaded
  models, no scanned textures, no generated images." It assumes
  `WebGLRenderer` and porting the 0.187 TSL generators' materials to
  GLSL.
- Hard surfaces (§1): lathe/loft/sweep with bevels in the profile
  (radius 0.5–2% of size, ≥3 mm), face-weighted normals, CSG
  (three-bvh-csg, Manifold), SDF meshed by surface nets/dual contouring
  at build (64³ prop, 96–128³ hero), Catmull-Clark, CGA grammars,
  kit-bashing with sockets, triplanar/biplanar, interior mapping
  (rooms 3×3×4 m).
- Characters (§2): bodies lofted around a code skeleton with
  MakeHuman-style parameter targets (40–60 sections, 8k–25k tris per
  hero); heads as a quad sphere (2k–6k quads) warped to ~30 landmarks
  by RBF; skin weights by capsule distance `1/(d+eps)^p`, p 4–8, smoothed
  5–20×, or Pinocchio heat diffusion; blend shapes in code (8–20 per
  hero head); hair as locks (40–150), procedural-alpha cards or 16–32
  shells (phone overdraw trap: 24 shells over 20% of screen ≈ five
  screens of fill); Kajiya-Kay two lobes; clothing as offset surfaces
  0.5–2 cm; teeth on a parabola; eyes with cornea refraction and a
  polar procedural iris.
- Terrain (§3): domain-warped, derivative-damped fBm, thermal and
  droplet/pipe hydraulic erosion at build, keep flow/deposition maps,
  cliff meshes over 50–60°, plane-cut rock hulls (1k–4k tris hero),
  roads by A* and rivers along the flow map.
- Vegetation (§4): pipe-model trees (`TreeGenerator`), space
  colonisation, L-systems for herbs, leaf-card atlases rendered at load
  from code leaves (100–600 cards/tree), Ghost of Tsushima-style Bézier
  blades (20–60 per m², 50k–150k blades worst view), phyllotaxis
  flowers, Poisson-disc ecosystem placement big-first.
- Materials (§5): noise stack at three scales 4–10× apart, PCG hashes
  (not `fract(sin)`), brick bonds, planks, cobble, wood grain, wear by
  curvature/occlusion baked per vertex, hex/stochastic tiling, height
  blending, bake procedural materials at load into a texture array
  (≈5.6 MB per 1024² RGBA8 layer with mips).
- Sky/water/weather (§6): Hillaire LUTs baked to a 64–128² cube +
  PMREM; 2D warped cloud layer with Beer, two-lobe HG and powder;
  8–16 Gerstner waves with Jacobian foam; rain, snow, height fog.
- Animation (§7): distance-driven phase pose blending (Rosen), biped
  and quadruped gait phase tables (walk LH 0, LF 0.25, RH 0.5, RF 0.75;
  gallop 0, 0.1, 0.5, 0.6), closed-form two-bone IK and FABRIK,
  Holden's critically damped springs and inertial blending (T 0.15–
  0.3 s), Verlet/XPBD cloth (cape 6×10), look-at chains, hit
  reactions, ragdolls, boids and herds (fear spreading, flow fields;
  "hundreds of agents under 1 ms").
- Effects (§8): curl-noise particles, fire/smoke from warped noise
  with blackbody ramp, ribbons, midpoint-displacement lightning (5–7
  levels, branch 0.2–0.4), 2D SDF magic.
- Whole worlds (§9): graph of places first, landmarks for composition
  (2–10% of frame), WFC only inside fixed structure, mission-then-space
  dungeons.
- Cheapness fixes: three detail scales plus a 10–100 m variation, no
  perfect symmetry, Poisson-then-cluster spacing, bevels everywhere,
  hex tiling, physical albedo ranges, connectivity tests (floating parts
  are "the most common failure"), fewer more-different archetypes.
- Judging without an artist: silhouettes at 64/128 px from 4–8 views,
  turntables, a real reference photo on the board only, numeric gates
  (albedo 0.02–0.9, roughness std > 0.05, ~one triangle per 4–10 px).
- Phone budgets: 900k triangles worst view (terrain 150–250k,
  vegetation 250–350k, buildings/props 200–300k, characters 50–100k:
  hero 25–40k, crowd 2–8k); 280 draws; textures dominate memory (30
  layers ≈ 170 MB); KTX2/ASTC of own bakes allowed in the author's
  reading; generation under 1–2 s on phone, Web Workers.
- Tools: three 0.187 generators (Terrain, Forest, Tree, City, Person),
  `LoftGeometry`, `misc/Sculptor.js` (a SculptGL port with
  `strokeFromRay`, "so an agent can sculpt by script with rays instead
  of in Blender", not run in Node); the img2threejs and img2-character
  skills, with the conflict that their GLB-mediated tracks "need a
  downloaded or generated model: banned".
- Agent methods 2025–2026 (LL3M, ShapeCraft, VIGA, 3DCodeBench,
  Procedura): render-compare-revise loops, named parts with checked
  mates, one fix per round.

Limits and Blender mentions:
- Blender appears in proc only as what to avoid (header) and as the
  thing `Sculptor.js` might replace.
- The bible, by contrast, says character work that held came from
  Blender: §7 intro; §7.1 "one Blender-built `SkinnedMesh`"; §7.3
  weights computed in Blender (Python shown); §7.12 lids "in Blender";
  §6.9 "Leaf cards from a Blender atlas (unjudged)"; §11.7 "A Blender
  pipeline ports props, scatter, townsfolk, hero, one timeboxed row
  each" ([Bible](docs/HOW-TO-GRAPHICS-BIBLE.md)). And "Bodies in code:
  one night gave 'the same mannequin'; use a rig" (§7.11).
- The ecosystem note has an "Asset pipeline (for anything not made in
  code)" section: gltfpack 1.3.0, gltf-transform 4.5.1, Draco, KTX2
  (`threejs-ecosystem.md` §3.9, via subagent digest). Neither file
  mentions mocap, Mixamo or AI 3D generation (subagent digest of
  [threejs-ecosystem.md](docs/reference/threejs-ecosystem.md) and
  [reference-games.md](docs/reference/reference-games.md)).

### Inferences
- Proc's character recipes are untested here: the bible records code
  bodies failing ("same mannequin") and code fur as "toy bear", and the
  room's own figures are what reviewers call "flat figures". For 9.5
  close-ups the corpus's evidence favours Blender (scripted, since
  agents drive it) for heroes, horse heads and faces, with code for
  the hundreds of world assets (inference).
- Proc's horse coverage is gait phase tables and herds; nothing on
  equine anatomy, mane/tail, tack or rider-horse contact (inference
  from absence).

### Gaps
- No measured result in the corpus for any proc character method.

## Q5. What reference-games.md, threejs-ecosystem.md and the X posts add

### Takeaway
The games note says AAA comes from art direction more than fidelity:
one consistent style, composition, art-directed atmosphere, few named
parameters, cheap textured fakes, weather that touches everything. The
ecosystem note sets the renderer facts (every new three.js look feature
is TSL/WebGPU; WebGPU is on by default in iOS 26 Safari; no iPhone
benchmark exists). The X posts show code-only worlds holding up and
code-only humans failing ("mannequins", "doll-like", "clay or vinyl");
the best-reading characters in the set come from generated or
authored models, and almost every top demo is desktop-only.

### Cited Findings
reference-games.md (no three.js titles; seven native AAA games plus
craft talks) — via subagent read of
[reference-games.md](docs/reference/reference-games.md):
- Genshin (§1): face shadow mask by light yaw, tinted shadows, 8
  cascades (1–4 every frame, 5–8 round robin), capsule AO, foliage
  light floor, AI LOD (30 NPCs ≈ 0.5 ms).
- Breath of the Wild (§2): near/mid/far bands; >200 look parameters
  cut to 50; 1,440 weather × time looks; "what looks effective over
  what is physically correct".
- Elden Ring (§3): ordinary renderer, painting-like by composition;
  sky build order (CEDEC 2022); storms scroll a 3D fog texture;
  tornadoes as directional blur because a mesh tornado "looked like
  rock"; Erdtree rays a textured mesh; 8×8 dither fades.
- Witcher 3 (§4): fog in front/middle/back colours by view·sun
  ("this alone gives warm/cool depth"); distant rain shafts as additive
  cylinders; wind rises before storms.
- Guild Wars 2 (§5), the only painterly game: a shared palette and
  brush-shape kit is "the biggest single lever"; Kuwahara-filtered
  in-engine stills for loading screens.
- Crimson Desert (§7): "weather touches everything" via one wetness and
  wind uniform.
- Ghost of Tsushima appears only in Part 2 talks: Patry (SH probes
  relit from sky, froxels 10 cm–100 km, illuminance exposure, local
  tone map, Purkinje), Wohllaib procedural grass (Voronoi clumps,
  edge-on widening), Rockenbeck "vorticle" wind field shared by grass,
  trees, cloth, particles. No section on why GoT reads as AAA.
- No explicit quality ranking or bar statement.

threejs-ecosystem.md — via subagent read of
[threejs-ecosystem.md](docs/reference/threejs-ecosystem.md):
- Rooms run three 0.187.0 (latest as of 2026-12-02); r182–r187 look
  features are TSL nodes needing WebGPURenderer, except `SunLight`,
  `LightProbeGridWebGL` and the limited `WebGLNodesHandler` (§0, §1.2).
- WebGPURenderer: no `ShaderMaterial`, `RawShaderMaterial`,
  `onBeforeCompile`, `EffectComposer`; 4,000 meshes 4.5 ms (WebGL) vs
  9.7 ms (WebGPU) vs 10.3 ms (WebGL fallback); first frame 32 / 167 /
  344 ms (§1.3).
- iOS: WebGPU on by default in iOS 26 Safari (~90% working adapter);
  WebKit 301627 (flicker) and 302711 (mesh-count crash) fixed in 26.4;
  311598 (compute queue hang) open; no read-write storage textures;
  `timestamp-query` 99.99%; WebGL2 on iOS has no GPU timer (§1.4).
- Showcases (§4): Bruno Simon's folio (three ^0.187 + Rapier, WebGPU
  with fallback, all TSL; phone shadows 512 vs 2048, bloom 2 mips vs
  5, no DoF, DPR ≤2); a forum "Forest Environment" on meshlets with six
  EZTree models, 11.7 MB, iPhone 16 Pro 40–50 fps; Heckel's "On
  Crafting Painterly Shaders" listed but not read.
- Mobile (§5): no controlled iPhone benchmark; iPhone 17 Pro tab killed
  near 2,147 MB; Jake's bar recorded as "60 fps desktop, 30 fps or more
  on iPhone 17 Pro" (J343).
- Asset pipeline for non-code assets (§3.9): gltfpack, gltf-transform,
  Draco, KTX2; Spark splats for backdrops (§3.10). No mocap, Mixamo or
  AI 3D generation mentioned.

X posts (22 digests + index) — via subagent read of
[docs/reference/posts/](docs/reference/posts/) and
[x-demos.md](docs/reference/x-demos.md):
- Code-only worlds: golden-line (three 0.187 WebGPU/TSL, compute grass
  and trees, "no images. no 3d models. all code"; post limited to
  "bloom on real light, fog, tone mapping"; six time-of-day keys; CSM to
  650 m then per-vertex horizon hill shadows to 740 m; median 6.8 ms,
  400 draws, 5.5M tris on RTX 4060; "no mobile version"; "the crew look
  like mannequins") ([golden-line](docs/reference/posts/2127035541594296533-golden-line.md)).
- horizon-drive (r187 on WebGLRenderer): Bruneton sky, one atmosphere
  function in every material, ~40-number weather table driving sky,
  fog, grade and wetness; impostor trees; "phones have not been tested"
  ([horizon-drive](docs/reference/posts/2126383545501598105-horizon-drive.md)).
- Baking is the strongest shared lesson: golden-line, cylinder-surf
  (terrain light in one RGBA8 texture), typhoon-port (flood shadows
  baked to height maps; "Light the rain only where a lamp is behind
  it"), exponential (probes, lamp shadows, cubes baked at boot),
  zero-point-zero (Blender lightmaps, 3D LUT grade, FFT sea).
- Characters: code-built humans fall short — nacre's full code
  pipeline (SDF body, 13 emotion vectors, visemes) still "stiff and
  doll-like up close"; creator-103/130 skin "wet clay", "clay or
  vinyl"; voiced-man "looks worse than the pictures". mengto-tideworks
  and mengto-village used Tripo-generated characters (Seedream concept
  → 5M-tri Tripo master → reducer giving face and hands 2.5× budget).
  cylinder-surf used rider GLBs with all motion procedural, no
  AnimationMixer ([cylinder-surf](docs/reference/posts/2127480224874889592-cylinder-surf.md)).
- Locomotion: four-pose-walk (probably not three.js) gives Rosen's
  surveyor-wheel phase, cubic-interpolated mirrored keys, landing
  spring 120 / 0.89 ([four-pose-walk](docs/reference/posts/2126643633411526753-four-pose-walk.md)).
  No horses or quadruped mounts appear in any post.
- Impostors: octahedral, 3 of 64 views, 8 silhouette strips, depth
  parallax; atlas baked in Blender EEVEE from a CC0 tree; silhouette
  overlap 0.823 → 0.944 with parallax ([impostors](docs/reference/posts/2127454082696991104-impostors.md)).
- Painterly: serpents-sun (a three.js/TSL MMO on "Spawn") shows a
  Kuwahara-type filter inferred from frames, with near-field smear
  players read as blur; cylinder-surf uses 1.3 px ink outlines; "No
  post in the set is built as a gouache renderer" (subagent).
- Grade traits in the good work: AgX/ACES, 0% clipped highlights,
  lifted tinted darks; crushed blacks flagged wrong for phones
  (typhoon-port, blade-runner-street, tideworks).
- Process: loops on own frames vs real references; typhoon-port ran
  20+ rounds with a blind critic and "one or two physical fixes at a
  time"; a two-model split (bunker: one model builds structure,
  another does materials and light).
- Skeptical: not-evidence is Crimson Desert footage (useful only as a
  measured AAA target: daylight mean luminance ≈105/255, 0% clipped,
  saturation 0.20–0.37); blade-runner-street is Unreal 5.8; several
  are unpublished; fixed-step video exports prove nothing about frame
  rate ([x-demos.md](docs/reference/x-demos.md)).
- Phones: golden-line, exponential, nacre, horizon-drive are desktop
  only or untested; zero-point-zero defaults Apple GPUs to medium
  (2.4 MP, MSAA 2); cylinder-surf DPR 1.5 (44% fewer pixels than 2×).

### Inferences
- The corpus's own evidence argues for a hybrid: code for terrain,
  vegetation, sky, props and world; authored or generated meshes
  (Blender, or a generated master reduced in code) for hero characters
  and the horse, with procedural motion on top (inference from bible
  §7, §7.11 and the posts).
- No corpus example shows top-tier quality on an iPhone; phone parity
  at 9.5 is unproven territory (inference).

### Gaps
- Heckel's painterly-shader article and GoT's look direction were not
  read by the corpus authors; there is no gouache technique source.
- No horse, bird-flight or herd example among the posts beyond
  golden-line's background birds.

## Q6. Sibling-room results the bible cites

### Takeaway
Four named sibling rooms supply nearly all evidence: the Western room
(desert/canyon, WebGPURenderer), the industrial town room (WebGL,
faces, wet streets), the moss room (hand-written GLSL, ink-and-wash),
and the pine forest room (cards, conifers). Proven wins cluster in
light, sky, haze, rock form and post; failures cluster in vegetation,
water, far content, faces, cloth and fur.

### Cited Findings
All from [the bible](docs/HOW-TO-GRAPHICS-BIBLE.md).

Western room — proven or kept:
- WebGPU node chain, 944 draws 9.0 ms → 2.7–3.6 ms, 60 fps desktop
  (§1.1); blocks/LOD (§1.4); warm-up (§1.5, proven on WebGPU).
- Snapped cascades (§2.1), near map (§2.2), evening glow (§2.3), GTAO
  + discs on desktop (§2.4), canyon fill light (§2.5), lamp pool and
  lamp bake (§2.7, §2.8), wrap lighting ("a black saguaro went green",
  §2.10), spill meshes (§2.11).
- Sky gradient (§3.1), height fog (§3.2), cloud deck "painterly"
  (§3.3), cumulus lobes (§3.4), shafts (§3.5).
- Rounded normals (§4.1), rock tone (§4.2), near stones (§4.3 near),
  low F0 (§4.5), far-plain seam (§5.10), bone-sphere culling (§7.10),
  hit rim (§9.1), points twin (§9.2 as port), tone map (§10.2), bloom
  (§10.5).
- Jake's iPhone 17 Pro on WebGL: 58–60 fps at 671k tris, 184 draws
  (§1.2).

Western room — failed:
- Rock relief by normals: "cellular 'flagstone' pattern" (§4.2); near
  stones past ~60 m (§4.3); far land "empty" (§5.10); cave "diamond
  chequer" (§5.11).
- Grass tufts "spaced like a grid" (§6.1); ecosystem "one tuft seen"
  (§6.2); crowns "olive pyramids" (§6.3); wind "short grass stays
  still" (§6.4, unproven); river "static pattern of repeated white
  strokes" (§6.6); foam "white zigzags" (§6.7).
- Dust storm as one uniform: "one muddy value" (§3.6); cloud shadows
  invisible / stripes past 1.2 km (§2.12); exposure meter unproven
  (§10.4). REMASTER.md adds: "The Western room spent eight commits on
  noise clouds before lobes on a base held"
  ([docs/REMASTER.md](docs/REMASTER.md)).

Industrial town room (WebGLRenderer) — proven or kept:
- Ground by use on the works floor (§4.4); wet ground lamp streaks,
  "the frames every critic ranked best" (§4.6, §6.8); extruded signs
  (§4.7); per-piece variation (§4.9); far range mesh (§5.1); bicubic
  far land (§5.3); bedding function (§5.4); outcrops and blocks (§5.6,
  §5.7); curvature test (§5.8); vertex-colour buildings near (§5.9).
- One face model (§7.1, consistency), silhouette rings (§7.2), skin
  weights in Blender (§7.3), iris contrast (§7.4), gaze (§8.1), one
  warning per spot (§9.3), composed first frame, "the largest single
  move on a hero frame so far" (§9.5), WebGL post chain "credited with
  the room's two best frames" (§10.3).
- Port to WebGPU sized at 18–22 sessions (§1.8).

Industrial town room — failed or unproven:
- "Chequer roofs", "oversized shingles" from above (§5.9); yards
  unproven (§4.4); stronger beds on 40° turf "could not be told apart"
  (§5.4); face regions failed until fixed (§7.5); eyes "pinprick
  lights" (§7.6); brim shade (§7.7); expressions "a held grimace"
  (§7.8); "plain and doll-like up close" (§7.1); face reflector light
  blew a white shirt out (§2.12); mine light by values "murky"
  (§2.12, §11.6).

Moss room (25 hand-written ShaderMaterials, own Pass chain):
- Worked: new look terms spliced as GLSL into shared chunks with
  `?look=old` byte-identical (§1.8b); fault-as-test for the ford slab
  (§5.2, proven); lobed crowns held (§6.3); hero-shaped screen-door cut,
  composition 5 → 8 (§9.4); style spike, Jake "picked within the hour"
  (§10.9).
- Built, unproven: ink line (§10.12, critic not blind), paint model
  (§10.13), quiet HUD (§10.14, HUD 6 → 8), bark strips (§4.9).
- Traps it found: asleep land read as snow, firelight turned grass
  lime (§10.13).

Pine forest room:
- Built: cheap leaf light on cards (§6.5), fwidth cut-out cards (§6.11),
  conifer sprays and PIL atlases, still "card-fan trees" (§6.12),
  unmerged-mesh dither, hidden-hero frames 58 → 0 (§9.4); "a forest
  room" ships SunLight with two cascades (§2.1).

Unattributed or several rooms:
- "Bodies in code ... the same mannequin"; Verlet cape; horse coat
  "wood"/"plastic"; spring coat tails; fur locks "toy bear" (§7.11–
  7.12). "2,100 firs on a hazed hill: 80k tris bought nothing" (§5.12,
  §6.3). Loading-screen-as-game-frame proven in three rooms (§10.8).

### Inferences
- No sibling room is recorded as reaching a 9+ score; the strongest
  recorded jumps are composition 5 → 8 and HUD 6 → 8. The corpus's
  "proven" means "a blind critic agreed it helped", not "reached the
  bar" (inference from the status definition).
- Only the moss room is stylised; its ink-and-wash work is the nearest
  analogue to gouache and is unproven (inference).

### Gaps
- The bible does not give the sibling rooms' final graphics scores.

## Q7. Gaps for a 9.5: where the corpus is thin or silent

### Takeaway
The corpus is good for a disciplined "good remaster" of light, sky,
haze, rock form and post. It is thin or silent on most of what a 9.5
steppe-with-horses needs: close-range horses and people, motion as
judged in play, gouache rendering itself, storms, firelit interiors,
water, vegetation variety, world-scale density, phone measurement and
streaming. Several of these are exactly where sibling rooms failed.

### Cited Findings
- Character and horse close range: faces "most judged and least
  settled"; only consistency, weights and iris contrast proven; eyes,
  brim shade, expressions unproven (§7.1–7.8). Horses: one line, "go
  matte" (§7.11) and stride metres (§8.2). REMASTER: horse head
  "blocky from the front", "reins are fixed geometry". Proc covers
  gait tables and herds only. The ecosystem/games notes have nothing
  on quadruped IK, mane, tail or rider rigs (subagent digest).
- Facial animation: visemes and blinks untried (§8.4); max §13 rung 6
  lip-sync "unverified (no primary source read)"; the room's humanoid
  has 18 body bones plus one lid bone ([src/actors/humanoid.ts](src/actors/humanoid.ts)).
- Animation systems: "No critic has judged motion"; "No room uses
  AnimationMixer" (§8). Feet on slopes, distance matching, inertial
  blending, motion matching all untried (§8.4). Reviewers already
  flag "No foot placement on slopes, visible foot slip ... abrupt starts
  and stops" and NPC animations 5/10 ([docs/REVIEW-R1.md](docs/REVIEW-R1.md)
  lines 582, 1335). The room's quadruped gait runs in GLSL and
  TypeScript twins ([src/actors/quadruped.ts](src/actors/quadruped.ts));
  hoof IK on slopes inside a vertex shader is not covered anywhere.
- Cloth and hair: Verlet cape failed, spring coat tails partial
  (§7.11); XPBD, hair cards, sheen untried (§7.12); no maintained shell
  fur library, no Marschner hair (ecosystem digest). Kazakh dress
  (felt coats, fur hats, embroidery) has no entry (inference).
- Large herds: crowds untried (§7.12, §8.4); proc §7 boids/herds; the
  room already draws the herd in one call. No herd LOD, impostor,
  stampede dust or herd-scale grass interaction (max §18 rung 1
  interaction texture untried).
- Gouache-specific rendering: only §10.12 ink line and §10.13 paint
  model, both built-unproven, from an ink-and-wash room. The games
  note gives GW2 art direction and one Kuwahara line; Heckel's
  painterly shaders are "listed but not read"; there is no pigment,
  brush-stroke, edge-softening or Ghost of Tsushima look analysis
  (ecosystem/games digest).
- Dynamic weather and storms: dust storm failed (§3.6); weather table
  unjudged; rain untried, trap "scratches of one width" (§3.7); max §18
  rung 3 (wetness, puddles, wind before storms) untried; lightning only
  as a proc recipe; Elden Ring storms via scrolled 3D fog (games
  digest). The media library dropped lightning: none landed in frame
  in 30 s ([docs/media/README.md](docs/media/README.md)).
- Interiors lit by fire: lamp pools and bakes proven (§2.7–2.8), but
  "the map has no walls"; lamp shadows untried (§2.13); mine light by
  values failed (§2.12); cave partly (§5.11); "flame near lens" failed
  (§9.6). No yurt-interior or torchlit-tomb entry.
- Water: "No room has proven water" (§6); river and waterfall have no
  proven rung; waterfalls are not mentioned at all (inference from
  absence).
- Vegetation variety: six species wanted, one seen (§6.2); conifers
  "card-fan" (§6.12); no steppe species (feather grass, wormwood,
  tulips, Tian Shan spruce) anywhere (inference from absence).
- World-scale detail density: "far land is empty" (§5.10); far scrub
  failed; "2,100 firs ... bought nothing" (§5.12); ground mid scale and
  HLOD scatter untried (§4.12, §5.13); max §10 rung 5 debris untried.
- Phone budgets: §1.2 ceilings (314 draws / 1.075M desktop-measured);
  the only handset number is 671k / 184 on WebGL in another room;
  "Phone measurement: none yet" (§1.9); governor "never measured on a
  phone" (§1.8c); this room "None measured on a device"
  ([docs/REMASTER.md](docs/REMASTER.md)); proc's 900k / 280 split is the
  author's estimate; Jake's bar recorded in the ecosystem note is "60
  fps desktop, 30 fps or more on iPhone 17 Pro" (J343) while the bible
  says 60 fps on the iPhone (bible header) — a conflict to resolve.
- Loading and streaming: warm-up (§1.5) and loading screen (§10.8)
  proven; max §19 rung 4 dithered streaming untried; proc says
  generation under 1–2 s with Web Workers; streaming otherwise thin
  (ecosystem digest). Barrow transitions are not covered.
- Eagle: no entry for bird flight, feathers or wing deformation in any
  file; the media library notes "the eagle is small at any distance
  the rider's camera can hold" ([docs/media/README.md](docs/media/README.md)).
- GI and reflections: probe grid, SSGI and all reflections untried
  (§2.13); max §2 rung 2 cites GoT's grid as the console form.

### Inferences
- What a 9.5 most needs that the corpus only covers at "good remaster"
  level: (1) hero rider and horse at talk-camera range, (2) motion
  judged in play, (3) a gouache image model that holds at PS5 density,
  (4) storms as layered weather, (5) firelit interiors with shadows,
  (6) water, (7) species-rich vegetation to the horizon, (8) a measured
  phone budget. Items 1–2 and 6–7 are where siblings failed (inference).
- The process itself caps quality: one night, ≤3 h an area, eight
  critic rounds, critics on stills. A 9.5 plan needs motion boards,
  multi-night scope and a defined score bar (inference).

### Gaps
- The corpus gives no reference measurements of what "9.5" looks like
  (no target frames exist: golden "Only the 'now' column exists: there
  are no painted targets" — [docs/media/golden/README.md](docs/media/golden/README.md)).

## Q8. The five most visible shortfalls in today's stills

### Takeaway
Seven stills opened (golden: field-of-kings-golden-hour, sky-meadow-
herd, camp-dusk-fire, hall-of-the-forty, storm-over-tengris-table,
wolf-meadows-afternoon; zone: horse-masters-yurt, all desktop takes).
Against a shipped PS5 open world the picture reads as clean low-poly
with a pleasant grade; the five largest gaps are below. All of this is
my judgement of the images (inference), cross-checked against the
review where noted.

### Cited Findings
- Reviewers: "clean low-poly more than the living gouache ...
  poplars are hexagonal leaf cards, cliffs are flat painted stripes
  ... Distance and foreground look finished to different standards";
  "Materials are flat colour almost everywhere"; "the barrow is plain
  brick tiles, red stripes and square pillars"
  ([docs/REVIEW-R1.md](docs/REVIEW-R1.md), G1–G2).
- Caption: "Weak: one spruce mid-frame is half dithered"; "the rider is
  cut by the bottom edge" ([docs/media/golden/README.md](docs/media/golden/README.md)).

### Inferences
1. **Sky with no form.** Field of Kings and Wolf Meadows show smeared,
   streaky violet-and-ochre noise with no lit tops, bases or depth,
   and the golden-hour frame washes everything in one violet-ochre
   (law 4, law 3; bible §3.3–3.4).
2. **Cliffs and mountains as painted cones.** Sky meadow, storm and
   horse-master's-yurt frames show smooth cone massifs with flat
   horizontal stripe paint, no ledges or silhouette; far peaks are
   faceted low-poly (law 1; §5.1, §5.4–5.7).
3. **Figures and horses read as toys.** Blocky low-poly horses in
   flat colour, uniform poses, no coat, mane or tack detail; the hero
   is a doll-like figure; no visible contact shading under the herd
   (§7, §2.4; REMASTER "flat figures", "horse's head is blocky").
4. **Flat materials and dead interior light.** The Hall of the Forty
   is box columns, a ruled tile floor and a brick grid with torches
   that do not pool light; outdoors, ground and props are flat colour
   with no AO or bounce; the storm is uniform white streaks with no
   wet ground, no depth layering and a grey wash (§2.8, §5.11, §4.6,
   §3.6–3.7).
5. **Vegetation and mid-ground density far below Ghost of Tsushima.**
   Grass is one kind of uniform spiky card carpet; spruce are cone
   stacks; poplars hexagonal cards; mid-distance hills are bare smooth
   green with no scatter, rock or species change, so the far land is
   empty (§6.1–6.3, §5.10, max §9–10).

### Gaps
- Only desktop takes were opened; phone takes (402×874) were not
  compared. Motion was not judged (stills only).
