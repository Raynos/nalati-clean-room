# Code-authored characters, horses and creatures for three.js: remake-quality modelling, surfacing, rigging and animation (late 2026)

Scope note for the report writer: characters, creatures and animation only.
Blender pipelines, environment rendering, combat tuning, UI and process are
covered elsewhere. Research date 2026-12-12. Where a claim is my engineering
judgement rather than a sourced fact it sits under "Inferences". Local
context read on this machine (read-only): the game's quadrupeds are built by
one parametric ring-loft body builder and animated entirely in a vertex
shader from per-instance numbers (gait phase, gait, turn, head, rear), "so a
herd of two hundred galloping horses is a single draw call", with the gait
maths duplicated in GLSL and TypeScript
(`/Users/raynos/projects/game-demos/nalati-clean-room/src/actors/quadruped.ts`,
header comment); humanoids already use a `THREE.SkinnedMesh` with a bone
array and an eyelid bone (`src/actors/humanoid.ts`, lines 824-880).

## 1. Procedural modelling of organic forms in code

### Takeaway
The approach that has been shown to give smooth, well-shaped animals in
three.js from code alone is **SDF sculpting (ellipsoids, round cones, smooth
union with a blend radius `k`, subtraction) meshed per region in Web Workers,
with landmark-driven proportions and automatic rigging**. Lofts are good for
limbs, tails, reins and straps but give blocky heads and hard joins. Catmull-
Clark has no maintained three.js implementation; Loop subdivision does.
Metaball/SDF meshing costs seconds per creature, so build once at load (or
in a worker), cache, and do not rebuild per frame.

### Cited Findings
- `threejs-procedural-animals` (MIT, three.js r160+, 2026) generates 24
  animals "sculpted from signed distance fields, auto-rigged and skinned,
  with fur, feathers and scales, and IK gaits and actions. No models, no
  textures, no animation clips." The horse uses a "hooves" body plan with 8
  coat variants (bay, dark bay, chestnut, black, grey, palomino, dun,
  buckskin) and is rideable with seat, stirrup and bit attachments —
  [GitHub README](https://github.com/majidmanzarpour/threejs-procedural-animals)
- Its quality tiers are in vertices: hero 110-130k, high 65-80k (default),
  medium 25-32k, low 11-15k, crowd 5-8k in one draw call; build time
  0.4-6 s per animal in Web Workers, baked `.animal` files load in ~20 ms,
  ~0.1 ms CPU per animal per frame —
  [GitHub README](https://github.com/majidmanzarpour/threejs-procedural-animals)
- Its SDF vocabulary: `ell` (ellipsoid), `sphere`, `cone` (round cone),
  `lens` (almond eyelid aperture), `fin`; `k` = smooth-union radius (0 =
  hard union; "generous k" for muscle masses); `carve: true` subtracts;
  `thin: true` marks parts inflated at coarse tiers. Meshing cell size is
  ~0.7% of shoulder height on the body, about half that on the head, ~1 mm
  for eyelid patches. The head is meshed as a separate region overlapping
  the body across the upper neck and cross-faded; the jaw is a rigid region.
  Joints are authored for the left side and mirrored. Rig scale is measured
  against a 0.5995 m reference (horse ≈ 1.9 units). Horse tail: 6 segments
  — [AUTHORING.md](https://raw.githubusercontent.com/majidmanzarpour/threejs-procedural-animals/main/docs/AUTHORING.md)
- Isosurface extraction in plain JS exists: Mikola Lysenko's MIT `isosurface`
  package offers surface nets, marching cubes and marching tetrahedra (v1.0.0,
  ~2014, old but small) —
  [npm](https://npmjs.com/package/isosurface);
  surface nets is the first dual method (Gibson 1999), and Ju et al. 2002
  coined "dual contouring" —
  [0fps](https://0fps.net/2012/07/12/smooth-voxel-terrain-part-2/),
  [Frisken](https://scholar.harvard.edu/sites/scholar.harvard.edu/files/sfrisken/files/surface_nets_for_multi-label_segmentations.pdf)
- Subdivision: three.js removed its Catmull-Clark `SubdivisionModifier` in
  r125; the official example now points to `three-subdivide` (stevinz), which
  is **Loop** subdivision for `BufferGeometry` —
  [npm three-subdivide](https://www.npmjs.com/package/three-subdivide),
  [three.js example](https://threejs.org/examples/webgl_modifier_subdivision.html).
  `gl-catmull-clark` implements Catmull-Clark for WebGL but warns quality on
  triangle meshes "is generally not as good" (designed for quads) —
  [GitHub](https://www.github.com/Erkaman/gl-catmull-clark)
- Other 2026 code-only three.js characters are primitive-assembled (boxes,
  cylinders, spheres, tori) — e.g. "Nathan's Wonder Parade", December 2026 —
  [three.js forum](https://discourse.threejs.org/t/nathans-wonder-parade-my-new-3d-theme-park-game-100-procedural-no-models-no-textures-no-audio-files/98669);
  or geometry plus canvas textures (procedural knight viewer with GLB export,
  June 2026) — [GitHub](https://github.com/Leks2000/KnigtFreejs)
- A measured trap of multi-part (primitive-assembled) characters: two
  coincident vertices bound to different joints tear apart as soon as the
  joints diverge; welding only coincident vertices barely helped (132-frame
  sweep still showed cracks in 28 frames, 1,410 px); proximity weight
  blending with R = 0.006 × height cut background-through-split pixels from
  974 to 287 but made creases ~16% worse; "removing them entirely requires
  welding the parts into one continuous mesh with a single unified weight
  field" — local skill reference
  `/Users/raynos/.claude/skills/img2-character/reference/character-rigging-animation-1.5.2.md`
  (Stage R2)

### Inferences
- The reviewers' "blocky head from the front" and "hard-rectangle blaze" are
  the predictable output of ring lofts (elliptical cross-sections) plus flat
  per-region colour. An SDF head (skull ellipsoid + muzzle round cone +
  cheek/jowl ellipsoids + nostril and eye carves, smooth union `k` a few cm)
  meshed by surface nets, then smoothed and decimated, gives the soft planes
  of a real equine face. The blaze then becomes a mask painted in the
  head's own surface space (distance from a midline curve, noise-edged), not
  a separate rectangle of geometry.
- Practical hybrid for this codebase: SDF for the head, neck/crest, chest,
  barrel and hindquarters (one continuous skin = no seams, one weight field);
  lofts only for lower legs (cannon, fetlock, pastern, hoof), tail dock,
  ears and tack straps, smooth-unioned into the SDF so there is no seam.
- Main traps: (a) marching-cubes output is uneven and triangle-soupy — use
  surface nets or dual contouring, then a few Laplacian/Taubin smoothing
  passes and a decimation/remesh to the target tier; (b) cost is seconds per
  creature, so meshing must be at load in a worker and cached (the library
  above does exactly this); (c) thin parts (ears, eyelids, lips) vanish at
  coarse cells — mesh them as separate high-resolution regions as the library
  does for eyelids; (d) UVs are absent from isosurfaces — use triplanar or
  object-space procedural shading, or bake to vertex colour.
- Loop subdivision of an existing low-poly loft is a cheap way to round a
  silhouette but shrinks volumes and smears hard creases (hoof rims, lips);
  it is not a substitute for better base shapes.

### Gaps
- I could not view screenshots of `threejs-procedural-animals`, so I cannot
  say how close its horse looks to remake quality; its meshing algorithm,
  smoothing and remesh steps are not documented in the README or
  AUTHORING.md.
- No maintained Catmull-Clark library for current three.js was found.
- No public anatomical-landmark horse generator (other than the library
  above) was found.

## 2. Horse specifics: anatomy, gaits, tack, rider, and how AAA games do it

### Takeaway
Horses read as real when (1) proportions are measured in head-lengths from a
single breed reference, (2) each gait has its correct footfall order, duty
factor and suspension, with **crisp** (not blended) gait transitions and
lead-aware canters, (3) head/neck nod is tied to the gait, and (4) weight-
bearing forelegs never bend. RDR2 did it with a large mocap set plus a
rhythm/phase-synchronised locomotion framework, a terrain layer and a
"personality" layer; Shadow of the Colossus used procedural foot matching;
Ghost of Tsushima-style blend-by-stick-deflection and IK set-ups are
criticised by horse experts. Procedurally, a phase-table gait (per gait:
stride frequency, duty factor, footfall offsets, swing height, bounce, spine
flex) plus exact IK foot planting has been demonstrated in three.js.

### Cited Findings
Anatomy and proportion
- Drawing guide: head is the unit; body ≈ 2.5-3 head lengths; ground-to-
  withers ≈ point-of-shoulder-to-buttock; eye about a third of the way down
  the face — [Art Nerds](https://artnerds.substack.com/p/drawing-horses-general-proportions).
  Contradicted in part by a drawing book giving body ≈ 4 head lengths —
  [Drawing Horses excerpt](https://www.safaribooksonline.com/library/view/drawing-horses/9780929261720/xhtml/ch03.html)
- Neck should be ~1.5 × head length (muzzle to poll) —
  [UMN Extension](https://extension.umn.edu/horse-care-and-management/conformation-horse);
  withers-to-chest-floor ≈ chest-floor-to-ground —
  [UGA](https://fieldreport.caes.uga.edu/publications/B1400/evaluating-horse-conformation/);
  French school (1843): poll height 3 heads, withers 2.5 heads —
  [NCBI archive](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10367726/)
- Pick one breed per model to avoid "unintentionally unproportional" mixed
  traits; Arabians: dished face, high tail carriage — [The Mane Quest](https://www.themanequest.com/blog/2024/7/16/adding-horses-to-your-game-tips-resources-dos-and-donts)

Gaits (numbers)
- Walk: four even beats LH, LF, RH, RF; ~1.4-1.8 m/s; lateral advanced
  placement ≈ 0.25; hind duty factor 0.70-0.60; never airborne. Trot: two-
  beat diagonal couplets; ~2.5-6.5 m/s; LAP 0.50; duty 0.55-0.30; has
  suspension. Canter/gallop: ~9-15 m/s (17-19 racing); canter three-beat,
  gallop four-beat transverse; hind duty ≈0.30 canter to ≈0.20 fast gallop;
  suspension phases — [PMC10451235](https://pmc.ncbi.nlm.nih.gov/articles/PMC10451235)
- Gallop footfall: non-lead hind, lead hind, non-lead fore, lead fore, then
  aerial phase — [Witte et al., J. Exp. Biol.](https://cob.silverchair.com/jeb/article-pdf/209/21/4389/1541743/4389.pdf);
  in the canter the hind feet land nearly together, in the gallop one after
  the other — [IntechOpen](https://intechopen.com/chapters/83285)
- On a lead the inside fore and hind reach further forward —
  [Wikipedia](https://en.wikipedia.org/wiki/Canter_and_gallop); lead changes
  happen in the suspension phase; racehorses change lead to rest the leading
  foreleg — [Montana State Extension](https://animalrangeextension.montana.edu/equine/locomotion.html)
- Game-specific advice from an equestrian game-art writer: separate
  animations per gait; "transitions between gaits should always be crisp";
  do not blend between canter leads; never two bent forelegs at once at
  walk/trot; keep weight-bearing forelegs straight under IK on uneven
  ground; Elden Ring's Torrent, Ghost of Tsushima's horse and My Time at
  Sandrock show IK faults; "use reference footage for everything"
  (Muybridge sequences) — [The Mane Quest](https://www.themanequest.com/blog/2024/7/16/adding-horses-to-your-game-tips-resources-dos-and-donts);
  Ghost of Tsushima blends walk/trot by stick deflection —
  [The Mane Quest on GoT](https://www.themanequest.com/blog/2023/5/1/the-horses-in-ghost-of-tsushima-wonderful-details-and-fundamental-problems)
- Head nod numbers were found only for gaited breeds (flat walk 11-19 cm
  vertical head displacement; fox trot ~12 cm) —
  [PMC10451235](https://pmc.ncbi.nlm.nih.gov/articles/PMC10451235)

How shipped games built horses
- RDR2: "Making the Believable Horses of Red Dead Redemption II", Tobias
  Kleanthous, GDC 2021 — a locomotion system letting the horse change speed
  while staying synchronised with the animation system; slides cover lateral
  movement and turning, syncing rhythm tags and phases across gaits,
  layering "motion types" for styles, and surface reactions (snow, water,
  mud) — [GDC Vault](https://gdcvault.com/play/1027230/AI-Summit-Making-the-Believable),
  [PC Gamer](https://www.pcgamer.com/the-mind-boggling-work-that-went-into-red-dead-2s-incredibly-lifelike-horses);
  talk also covers terrain and "a layer that makes horses responsive and
  believable" — [80.lv](https://80.lv/articles/making-believable-in-game-horses-for-red-dead-redemption-2)
- Ghost of Tsushima: horse motion capture was done (per The Last of Us Part
  II lead animator) — [Denfaminicogamer](https://news.denfaminicogamer.jp/news/200714e);
  no Sucker Punch horse-locomotion talk was found.
- Shadow of the Colossus: a Team Ico presentation lists "Agro, four-legged
  colossi, snakelike colossi" under procedural animation, the same
  technique ICO used to match feet to step heights —
  [Tanaka slides](https://docs.google.com/presentation/d/1cYDabTQGYe09w3PyUU4XLrDn2fHy9X5eJIFUjVDt89U/htmlpresent);
  Agro's animations went through "countless retakes" after the team went
  riding — [glitterberri interview](https://glitterberri.com/?p=3489); Agro
  originally resisted reining-in 2-3 times but this was cut as annoying —
  [Game Developer](https://gamedeveloper.com/design/the-art-of-shadow-of-the-colossus-3-6-designing-agro)

Procedural gait demonstrated in three.js
- `threejs-procedural-animals` gait rows, one per (gait, speed): stride
  frequency, duty factor, footfall offsets [FL, FR, HL, HR] relative to HL
  touchdown, swing height, body bounce, spine flexion; indexed by
  v / sqrt(size); hooves: contact 0.95, curl 70°, couple 0.2, horse sink
  20° front / 16° hind, hoofFlex 25°, front swingBack 0.25 m; "planting is
  exact at any speed" so stance scuff = 0; tail carriage by speed is a table
  — [AUTHORING.md](https://raw.githubusercontent.com/majidmanzarpour/threejs-procedural-animals/main/docs/AUTHORING.md)
- Neural quadruped locomotion in the browser: `ai4anim-webgpu` ports Meta's
  biped and quadruped neural-motion-matching demos (ai4animationpy, Starke &
  Starke) to WebGPU compute + three.js; code CC BY-NC 4.0 (non-commercial);
  Chrome/Edge 113+, Safari support "pending" as of last commit 2026-04-26 —
  [Bright Coding write-up](https://www.blog.brightcoding.dev/2026/10/26/swerikoai4anim-webgpu-browser-neural-motion-matching-with-webgpu),
  [repo](https://github.com/sweriko/ai4anim-webgpu)

Tack
- Essentials: saddle on pad/blanket, bridle with reins, snaffle bit is the
  simplest; "don't leave away the saddle's girth" unless tiny on screen —
  [The Mane Quest](https://www.themanequest.com/blog/2024/7/16/adding-horses-to-your-game-tips-resources-dos-and-donts)
- Reins/rope physics: Jakobsen's velocity-less Verlet + constraint relaxation
  (Hitman) handles cloth, ropes and articulated bodies cheaply —
  [Game Developer](https://gamedeveloper.com/programming/advanced-character-physics),
  [paper](https://edelkas.github.io/n/files/bib/jakobsen.pdf); a later
  implementer would now choose XPBD for stability and timestep invariance —
  [VerletClothMeshComponent](https://www.github.com/NiallHornFX/VerletClothMeshComponent)

### Inferences
- Recommended horse gait model for this game: keep a single phase clock per
  horse, and per gait a row of {stride Hz, duty factor, footfall offsets,
  swing height, bounce, spine flex, head-nod amplitude and phase}. Footfall
  offsets (fraction of stride, relative to LH touchdown), as a starting
  table derived from the cited orders/LAP and to be tuned against Muybridge
  frame strips: walk LH 0, LF ~0.25, RH 0.5, RF ~0.75 (duty ~0.65); trot
  diagonals LH+RF 0, RH+LF 0.5 (duty ~0.4); canter (left lead) RH 0, LH+RF
  ~0.3 together, LF ~0.45, then suspension (duty ~0.3); gallop (left lead)
  RH 0, LH ~0.1, RF ~0.3, LF ~0.4, suspension (duty ~0.2). These numbers
  are my derivation, not a sourced table.
- Gait transitions: switch rows at a defined phase (e.g. at a hind
  touchdown) with a short inertialised blend of the *pose*, not a cross-fade
  of two gait cycles (which produces the impossible both-forelegs-bent
  frames). Lead change: swap the canter row's mirror only during suspension.
- Head and neck: the neck is a spring chain whose target is driven by the
  gait (walk and canter/gallop nod strongly; the trot holds the head nearly
  still), plus look-at toward threats/rider cue. Ears are two independent
  look-at targets (forward = attention, pinned back = anger/effort,
  drooped/sideways = relaxed/tired); tail carriage rises with speed and
  excitement, swishes on flies/annoyance. All are cheap per-horse scalars
  and work in the existing per-instance shader for the herd.
- Rider: seat bone rides the horse's spine at the saddle point; per gait the
  rider changes posture (walk: upright, hips follow; trot: rising trot or sit;
  canter: hips swing with the canter's rocking; gallop: two-point, seat out of
  the saddle, hands forward along the neck). Hands are IK targets placed
  relative to the horse's neck; reins are a Verlet/XPBD rope (6-10 particles
  each side) pinned at bit rings and rider hands, so they follow the hands
  by construction. Stirrup leathers are short rigid chains with a pinned
  end; the foot is IK'd into the stirrup.
- The existing GLSL/TS duplication of gait maths is the right shape for a
  herd; the hero (ridden/named) stallion should move to a real skeleton with
  IK planting and springs, sharing the same gait table, so herd and hero
  agree on footfall.

### Gaps
- The RDR2 slide PDF (>10 MB) could not be fetched; specific numbers
  (animation counts, rhythm-tag scheme details) remain unverified.
- No sourced per-gait stride frequencies or head-nod amplitudes for walk,
  trot, canter and gallop were found (only gaited breeds).
- No primary source on Breath of the Wild horse locomotion was found.
- No source documenting rider-posture-per-gait animation systems in games.

## 3. Humanoids: faces, hands, clothing, silhouettes

### Takeaway
A face that holds a chest-up shot needs real eye construction (sclera ball,
recessed or parallax iris, cornea highlight, lids that wrap the ball and
follow eye pitch), brows and a mouth with a small viseme set, plus non-
periodic blinks, saccades and gaze aversion. A small blend-shape or bone set
is enough and is standard practice; cheap tricks (lids driven from eye
rotation, saccades as additive offsets) are well documented.

### Cited Findings
- Real-time lip sync for games can run on a small set of static poses or
  blendshapes per character, reusable across characters —
  [USC ICT](https://ict.usc.edu/pubs/A%20Practical%20and%20Configurable%20Lip%20Sync%20Method%20for%20Games.pdf);
  viseme shapes can be artist-crafted for stylised characters, animation
  stored as viseme weights per frame —
  [arXiv 2301.06059](https://ar5iv.labs.arxiv.org/html/2301.06059)
- Eyes "do not simply blink at regular intervals"; saccades as small
  additive offsets on eye joints; eyelid blendshape weights mapped from eye
  pitch; periodic gaze aversion (look away briefly, come back) —
  [Animating an Autonomous 3D Talking Avatar](https://arxiv.org/pdf/1903.05448)
- Combining blendshapes can produce unrealistic results needing
  correctives — [patent 8207971](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/8207971)
- Eye shading references: HDRP eye shader (cornea refraction, caustics,
  pupil dilation, limbal darkening, SSS) —
  [Unity docs](https://docs.unity3d.com/Packages/com.unity.render-pipelines.high-definition@14.0/manual/eye-shader.html);
  CryEngine iris parallax with an iris-depth parameter —
  [CryEngine](https://www.cryengine.com/docs/static/engines/cryengine-3/categories/1114113/pages/1048594);
  cheap UV-offset iris parallax without a height map (distorts as weight
  rises) — [Cocos tutorial](https://discuss.cocos2d-x.org/t/tutorial-cocos-creator-practical-and-cost-effective-rendering-character-eyes/54929);
  sphere-cornea parallax breaks at ~70-90° view angles —
  [Polycount](https://polycount.com/discussion/230867/cornea-and-parallax-issue)
- `threejs-procedural-animals` uses an almond "lens" SDF for the eyelid
  aperture with ~1 mm eyelid mesh cells, and its test reports an `eyes:`
  line — [AUTHORING.md](https://raw.githubusercontent.com/majidmanzarpour/threejs-procedural-animals/main/docs/AUTHORING.md)

### Inferences
- Minimum face rig for chest-up talk shots in this game (cost: a few morph
  targets per head, morph targets are native in three.js): visemes AA, E/I,
  O, U, M/B/P, F/V, rest (7); emotion shapes smile, frown, brow-up L/R,
  brow-down/angry, sneer/squint (6); blink L/R (2). Eyes as separate spheres
  rotated by look-at with saccades (small random offsets every few hundred
  ms) and lid follow; upper lid covers a fixed fraction of the iris.
  Stylised (Ocarina-remake/Wind Waker lineage) faces can use painted
  mouth/brow decals swapped or UV-shifted in the shader instead of geometry
  morphs — cheaper and very readable at phone resolution.
- Hands: a mitten-plus-thumb shape with separate index finger reads at game
  distance; full five-finger hands matter only for the hero and for
  close-ups (holding reins, eagle on the arm). Grip poses as 3-4 baked
  finger curls (open, relaxed, fist, rein grip) blended by one scalar.
- Kazakh dress layering (chapan coat over shirt, belt, boots, tall hats such
  as the saukele or fur-trimmed caps) gives silhouette by job; build each
  layer as an offset shell of the body SDF/loft, skinned with the body's
  weights (copied by nearest point) so layers never interpenetrate, plus
  spring bones for hems, tassels and hat flaps.

### Gaps
- No source with blink frequency/duration numbers was found.
- No published stylised-face rig for three.js built in code was found.
- Kazakh costume references were out of scope for searching here.

## 4. Skinning and deformation

### Takeaway
Compute weights in code from geometry, not from bone proximity alone: voxel
geodesic distance or heat diffusion through the solid (so weight cannot leak
across air gaps such as arm-to-torso), harmonic/biharmonic smoothing, top-4
and normalise. Dual-quaternion skinning (DQS) removes candy-wrapper twist
collapse at low cost but needs a custom shader in three.js (none is built
in); a demonstrated three.js creature library uses DQS. Rigid armour should
be parented to bones, not skinned.

### Cited Findings
- Geodesic Voxel Binding (Dionne & de Lasa 2013) computes weights from
  geodesic distance through a voxelised volume; voxelisation can bridge
  narrow gaps (hand to torso) —
  [arXiv 2506.14714](https://arxiv.org/abs/2506.14714); a browser prototype
  (WebGL + TransformFeedback) voxelises the mesh and maps voxel-to-bone
  shortest distances back to vertices —
  [Auto Skinning](https://sketchpunklabs.github.io/autoskinning)
- Volumetric heat diffusion skinning (Rosen 2009): each bone is a heating
  filament in a voxel model; weights from relative heat; distinct from
  Blender's surface "bone heat" —
  [Game Developer](https://gamedeveloper.com/programming/volumetric-heat-diffusion-skinning)
- Bounded biharmonic weights (Jacobson et al., SIGGRAPH 2011): minimise
  Laplacian energy under bound constraints; computed once at bind time;
  support points, bones and cages —
  [paper](https://homes.cs.washington.edu/~jovan/papers/jacobson-2011-bbw.pdf)
- three.js forum (2023): few JS libraries for programmatic weights; people
  use bone envelopes, raycasts, or vertex-to-bone-segment distance with a
  threshold — [three.js forum](https://discourse.threejs.org/t/programmatic-bone-weight-calculation-in-2023/57067)
- `threejs-procedural-animals`: axial chain weights for spine/neck/tail,
  "harmonic limb blend fields", ears/horns blended by SDF distance, neck
  blend cascade over 7 cm past the joint, DQS —
  [AUTHORING.md](https://raw.githubusercontent.com/majidmanzarpour/threejs-procedural-animals/main/docs/AUTHORING.md)
- DQS: LBS pinches near joints (candy wrapper); upgrading LBS to DQS is
  "very easy" with "relatively minor impact on runtime performance";
  Kavan's Cg shader source is published —
  [Kavan DQ page](https://users.cs.utah.edu/~ladislav/dq/),
  [Kavan 2008](https://users.cs.utah.edu/~ladislav/kavan08geometric/kavan08geometric.pdf);
  DQS can bulge at bent knees and elbows —
  [Autodesk](https://download.autodesk.com/global/docs/softimage2014/en_us/files/idef_deforms_DualQuaternionSkinning.htm);
  no maintained three.js DQS library; a forum user struggled porting a
  GLSL DQS shader to TSL for WebGPU —
  [three.js forum](https://discourse.threejs.org/t/having-a-hard-time-figuring-out-tsl-for-webgpu-support-dqs-implementation/84845)
- Gate checks used in a local procedural-rig skill: |1 − Σw| ≤ 2e-7 per
  vertex; max skinIndex ≤ bones − 1; "nothing about a rig is believed until
  it has been evaluated at a sampled time"; build the skeleton only after
  `updateMatrixWorld(true)` or the rest pose never cancels — local file
  `/Users/raynos/.claude/skills/img2-character/SKILL.md` and
  `reference/character-rigging-animation-1.5.2.md`

### Inferences
- Recipe for this game: (1) voxelise the SDF (free: it is already a field)
  at ~1-2 cm; (2) seed each bone segment; (3) geodesic distance or heat
  diffusion through inside voxels only; (4) weights ∝ 1/d^p, smooth with a
  few Laplacian iterations on the surface mesh; (5) top-4, normalise; (6)
  hand-authored overrides for known trouble spots (horse shoulder over
  ribcage, stifle-to-belly fold, human shoulder/armpit, hip-to-thigh).
  Cost: tens to hundreds of ms per figure in a worker at load.
- Use LBS plus twist bones (forearm, upper arm, horse neck split into 3-4
  bones) where DQS is not available; add DQS as an `onBeforeCompile` patch
  of the skinning chunk for the hero horse and named NPCs. Corrective
  morphs (driven by joint angle) for the worst 2-3 joints are cheap in
  three.js (morph influence set per frame).
- Armour (khan, stone warriors): rigid plates parented to bones with small
  gaps and overlaps ("lames") so nothing has to deform; only cloth/leather
  under the plates is skinned.

### Gaps
- No JS implementation of bounded biharmonic weights was found; cost on a
  phone is unmeasured.

## 5. Animation systems that run in the browser

### Takeaway
The proven browser stack is: a state machine whose transitions are
**inertialised** (or dead-blended) rather than cross-faded; procedural
locomotion from phase tables; two-bone analytic IK for legs/arms (CCD in
three.js addons; FABRIK in third-party libs); look-at chains; additive
layers; spring bones (VRM-style, implemented in `@pixiv/three-vrm`) for
hair, tails, tassels and reins; Verlet/XPBD ropes and cloth; Rapier
ragdolls. Motion matching runs in the browser (WebGL and WebGPU demos
exist) but needs a mocap database; learned/neural variants run on WebGPU
but the best-known port is non-commercial. Text-to-motion models with
commercial terms exist (NVIDIA Kimodo) but run offline on NVIDIA GPUs and
produce humans only; quadruped motion-from-video research (Kirin, 4D-Animal)
is promising but not production-licensed.

### Cited Findings
Transitions
- Inertialization (David Bollo, GDC 2018, Gears of War): drop blended
  transitions, switch to the target immediately and decay the offset as a
  post-process; source animation need not be evaluated —
  [GDC Vault](https://gdcvault.com/play/1025165/Inertialization-High-Performance-Animation-Transitions),
  [SIGGRAPH 2017 talk](https://history.siggraph.org/wp-content/uploads/2022/09/2017-Talks-Bollo_High-Performance-Animation-in-Gears-of-War-4.pdf)
- Dead blending (Holden): record pose and velocity at transition,
  extrapolate with velocity decaying by half-life (v ← v·2^(−dt/h)),
  cross-fade extrapolated → destination with smoothstep(t/B); slerp with a
  stored direction avoids ±175° flips; cheap (one integration per joint) —
  [The Orange Duck](https://theorangeduck.com/page/dead-blending); exact
  dampers parameterised by half-life —
  [Spring-It-On](https://theorangeduck.com/page/spring-roll-call)

Motion matching and learned models
- Motion matching (Simon Clavet, Ubisoft, GDC 2016; first shipped in For
  Honor) searches the mocap database for the best frame given input and
  current pose — [GDC Vault](https://www.gdcvault.com/play/1022985/Motion-Matching-and-The-Road),
  [Ubisoft La Forge](https://www.ubisoft.com/en-us/studio/laforge/news/VjEIwquaIyEZZSw5RZI0V/drecon-datadriven-responsive-control-of-physicsbased-characters)
- Learned Motion Matching (Holden et al., SIGGRAPH 2020) keeps neither
  animation data nor matching metadata in memory —
  [Ubisoft La Forge](https://www.ubisoft.com/en-us/studio/laforge/news/6xXL85Q3bF2vEj76xmnmIu/introducing-learned-motion-matching);
  reported 590 MB → ~16.8 MB (unverified secondary) —
  [DTF](https://dtf.ru/gameindustry/181778)
- Browser motion matching: `Motion-Matching-Playground` (vanilla JS +
  three.js; trajectory prediction, feature weighting, inertialisation; user
  supplies clips) — [GitHub](https://github.com/OrpanAp/Motion-Matching-Playground);
  `ai4anim-webgpu` (neural, biped + quadruped, WebGPU compute, fp16 weights,
  one batched dispatch for all agents, instanced SkinnedMesh; CC BY-NC 4.0;
  no benchmarks; Safari pending) —
  [write-up](https://www.blog.brightcoding.dev/2026/10/26/swerikoai4anim-webgpu-browser-neural-motion-matching-with-webgpu)
- Learned extrapolator for dead blending: ~300 KB weights, 2×128 layers,
  ~30 µs/frame on a laptop — [The Orange Duck](https://theorangeduck.com/page/dead-blending)

IK, springs, physics
- three.js ships `CCDIKSolver` (addon, works with SkinnedMesh); no FABRIK in
  core; third-party: `three-ik` (FABRIK, jsantell), `ik-threejs` (CCD, FABRIK
  and hybrid, ball-socket and hinge constraints) —
  [three.js docs](https://threejs.org/docs/pages/CCDIKSolver.html),
  [three-ik](https://www.npmjs.com/package/three-ik),
  [ik-threejs](https://github.com/upf-gti/ik-threejs)
- VRM spring bones: `@pixiv/three-vrm` implements VRMC_springBone with
  sphere colliders (with an "inside" flag) and capsule colliders, plus
  extended colliders —
  [three-vrm docs](https://pixiv.github.io/three-vrm/docs/classes/three-vrm.VRMSpringBoneColliderShapeSphere.html),
  [spec](https://github.com/vrm-c/vrm-specification/tree/master/specification/VRMC_springBone-1.0)
- Rapier ragdolls in three.js: dynamic rigid body per part, joints, sync
  bones each frame — [rapierjs-ragdoll write-up](https://dev.to/mattvb91/realistic-ragdoll-physics-in-threejs-1pko);
  traps: put all parts in one non-self-colliding group, compute anchors after
  positioning bodies, spherical joints lack limits in that API version —
  [tutorial](https://masterallarts.pages.dev/learn/threejs-from-zero/s2-03-joints-ragdoll/)
- Procedural animation with few keys: David Rosen (GDC 2014, Overgrowth)
  used very few keyframes (13 or 14 reported) plus procedural logic —
  [GDC Vault](https://gdcvault.com/play/1020049/Animation-Bootcamp-An-Indie-Approach),
  [Unity forum](https://discussions.unity.com/t/an-indie-approach-to-procedural-animation-gdc-video-talk/538228);
  Rain World's creatures are procedurally animated throughout (GDC 2016
  Animation Bootcamp, free on YouTube) —
  [Game Developer](https://gamedeveloper.com/art/video-animating-i-rain-world-i-and-its-many-squishy-stretchy-creatures)

Generated motion and libraries (licences)
- NVIDIA Kimodo (released 2026-03-16): text + constraints (poses, end-
  effectors, paths, waypoints) → 30-joint SOMA skeleton, 30 fps, ≤10 s;
  trained on ~700 h proprietary mocap; NVIDIA Open Model License, "ready for
  commercial use"; tested on RTX/datacenter GPUs, PyTorch —
  [Hugging Face](https://huggingface.co/nvidia/Kimodo-SOMA-RP-v1); SMPL-X
  checkpoint reportedly R&D-only —
  [secondary](https://akmaier.substack.com/p/riding-the-wave-how-nvidias-kimodo)
- NVIDIA ARDY (real-time autoregressive, reported July 2026, Open Model
  License per a blog; unverified) —
  [aifilms](https://studio.aifilms.ai/blog/ardy-nvidia-real-time-motion-generation)
- Tencent HY-Motion 1.0: >1B-parameter flow-matching text-to-motion, SMPL-
  family output; licence terms not confirmed —
  [arXiv 2512.23464](https://arxiv.org/html/2512.23464v1)
- Quadruped motion from video: Kirin (arXiv 2609.01823, 2026) built 29,979
  SMAL-based quadruped sequences (35 joints) from wild video, text/image-
  conditioned generation; tails not modelled; foot sliding from depth
  ambiguity; licence unspecified ("will be released") —
  [arXiv](https://arxiv.org/html/2609.01823); 4D-Animal (WACV 2026) fits
  SMAL per frame from monocular video —
  [CVF](https://openaccess.thecvf.com/content/WACV2026/papers/Zhong_4D-Animal_Freely_Reconstructing_Animatable_3D_Animals_from_Videos_WACV_2026_paper.pdf);
  hSMAL is a horse-specific SMAL (2021) —
  [arXiv](https://arxiv.org/pdf/2106.10102)
- Licences: LAFAN1 CC BY-NC-ND (unusable commercially) —
  [GitHub](https://github.com/ubisoft/ubisoft-laforge-animation-dataset);
  100STYLE CC BY 4.0 (commercial with attribution) —
  [100STYLE](https://ianxmason.github.io/100style); CMU mocap reported free
  for research and commercial use (secondary sources) —
  [summary](https://www.roboticscenter.ai/datasets/cmu-mocap/); Mixamo:
  royalty-free in games but raw files may not be redistributed (forum
  quotes of FAQ, not current legal text) —
  [Adobe community](https://community.adobe.com/t5/mixamo-discussions/mixamo-faq-licensing-royalties-ownership-eula-and-tos/td-p/13234775);
  MoCap Online bars AI use without written consent —
  [MoCap Online](https://mocaponline.com/pages/standard-license)

### Inferences
- For a code-only game with no mocap, motion matching is the wrong
  centrepiece: its quality comes from the database. The highest-value stack
  is procedural locomotion (phase tables + exact IK planting + spring
  secondary motion) for horses and quadrupeds, and a small set of
  code-authored key poses (Rosen-style, ~10-20 per humanoid archetype)
  interpolated with inertialisation for humans.
- Retargeting generated human motion (Kimodo, 100STYLE, CMU) onto the
  procedural humanoid is feasible offline: map joints by name, transfer
  local rotations relative to each rig's rest pose, rescale root
  translation by leg-length ratio, then foot-lock with IK. Bake to compact
  keyframe JSON per clip. Use 100STYLE (CC BY) or Kimodo-SOMA (commercial)
  only after reading the primary licence; avoid LAFAN1.
- No usable licensed horse mocap or text-to-horse-motion was found; horses
  stay procedural, tuned against Muybridge frame strips.
- Cost on a phone (my estimates, unmeasured): two-bone IK ~µs per limb;
  spring chains of 5-10 particles negligible for a few dozen figures;
  Rapier ragdoll ~11-15 bodies each, affordable for a handful at once;
  neural motion matching on WebGPU depends on Safari/WebGPU and the
  non-commercial port excludes shipping it.

### Gaps
- No benchmark of motion matching or neural locomotion on iPhone Safari.
- Whether `ai4anim-webgpu` now runs on Safari 26 WebGPU (shipped on by
  default in iOS 26) is unknown —
  [WebGPU status](https://github.com/gpuweb/gpuweb/wiki/Implementation-Status).
- No text-to-motion model that runs in the browser was found.
- Kimodo and HY-Motion licence texts not read in primary form.

## 6. Stylised surfacing for figures

### Takeaway
The Zelda (BotW) look on figures is two light bands + a rim that only
appears on lit sides + specular, often with outlines; fur is shells (three.js
open-source exists) or cards, with shell count and texture bandwidth the
phone levers. Coats, blazes, socks and dapples are best painted as
procedural masks in shader or baked to vertex colour at load.

### Cited Findings
- BotW recreation analysis: two lightness bands plus rim and specular on
  top; rim only on surfaces lit by the main directional light —
  [Unity BotW toon shader](https://github.com/ciro-unity/BotW-ToonShader),
  [recreation blog](https://wadeevencline.blogspot.com/2022/04/zelda-breath-of-wild-art-style-in-unity.html);
  rim light that respects light direction and cast shadows —
  [BlenderNation](https://www.blendernation.com/2020/07/15/how-to-get-perfect-rim-lights-toon-shader-tutorial/)
- Shells-and-fins fur for WebGL (no geometry shaders) in three.js —
  [fur-threejs](https://piellardj.github.io/fur-threejs/readme); a modding
  thread calls 20 shell layers "overkill" and stresses mipmaps —
  [Nexus forum](https://forums.nexusmods.com/topic/13516478-shell-mesh-issues);
  fewer textures help mobile bandwidth —
  [three.js forum](https://discourse.threejs.org/t/problems-with-performance-on-mobile-devices/23734)
- `threejs-procedural-animals` uses fur shells with per-region `furLen`
  (short on face and lower legs, long on ruffs, bellies, tails) and a slope
  limit; coat quality switchable at runtime —
  [README](https://github.com/majidmanzarpour/threejs-procedural-animals),
  [AUTHORING.md](https://raw.githubusercontent.com/majidmanzarpour/threejs-procedural-animals/main/docs/AUTHORING.md)
- A 100k-figure three.js crowd generates eyes, stripes, buttons and blinking
  in shaders with no extra geometry —
  [three.js forum](https://discourse.threejs.org/t/one-draw-call-massive-crowd-performance-engineering-in-three-js/89928)

### Inferences
- Horse coat: a short-coat horse barely needs shells; 3-6 shells only on
  mane, forelock, tail, fetlock feathering and winter coats (wild herd in
  snow), with cards for the mane/tail silhouette. Skin: wrap lighting
  (N·L remapped to soften the terminator), warm subsurface tint in the
  shadow band, rim from the key light. Blaze, star, snip, socks: distance-
  field masks in the head's local space with noise-broken edges.
- Gold (khan): stylised metal = matcap or a banded GGX with a warm
  environment term and strong rim; stone (warriors, giant): triplanar noise,
  cavity darkening from the SDF (sample the field slightly inside the
  surface for free ambient occlusion), edge wear on convexities.
- Bake per-vertex AO and cavity from the SDF at load (cheap, costs nothing
  at runtime) — this alone removes much of the "flat figure" complaint.

### Gaps
- No measured cost of shell fur on iPhone Safari was found.

## 7. Crowds and herds

### Takeaway
Three proven paths: (a) the game's current approach — one draw call with all
animation in the vertex shader from per-instance parameters; (b) baked bone
or vertex animation textures (VAT) sampled by instance with per-instance
frame offsets; (c) instanced skinned meshes (bone matrices in a texture).
Instancing cuts CPU/draw calls but not per-vertex cost, so a vertex-budget
LOD chain plus impostors far away is what makes 80-260 horses fit a phone.

### Cited Findings
- GPU Gems 3 skinned instancing: all bone matrices for all frames in a
  texture read in the vertex shader —
  [NVIDIA](https://developer.nvidia.com/gpugems/GPUGems3/gpugems3_ch02.html)
- three.js instanced skinned mesh: PR #22667 (InstancedSkinnedMesh, 2023),
  npm `instanced-skinned-mesh`, Cody Bennett example; instancing only
  reduces CPU overhead, per-vertex cost unchanged; more bones → larger bone
  atlas — [three.js forum](https://discourse.threejs.org/t/optimization-of-large-amounts-100-1000-of-skinned-meshes-cpu-bottlenecks/58196),
  [Cody Bennett](https://x.com/CodyBennett/status/1621211388344410113)
- No BatchedMesh skinning was found; a 2026 PR adds skinned meshes to the
  MeshletDrawingPipeline addon (merge status unknown) —
  [PR #35693](https://github.com/mrdoob/three.js/pull/35693)
- VAT in three.js: `three-vat` patches standard materials via
  `onBeforeCompile` — [GitHub](https://github.com/manthrax/three-vat);
  OpenVAT Blender add-on targets three.js (Z-up → Y-up swizzle) —
  [Blender extensions](https://extensions.blender.org/add-ons/vat/)
- 100k crowd in one draw: shared merged geometry, per-vertex part ID,
  packed instance attributes, shader-side LOD that merges limbs at distance,
  earlier LOD for back-facing figures, amortised updates; 240 fps, <2 ms GPU
  on the author's desktop; no mobile numbers —
  [three.js forum](https://discourse.threejs.org/t/one-draw-call-massive-crowd-performance-engineering-in-three-js/89928)
- Creature library crowd tier 5-8k vertices in one draw call via
  `setLod(2)`; ~0.1 ms CPU per animal —
  [README](https://github.com/majidmanzarpour/threejs-procedural-animals)

### Inferences
- Budget sketch for a herd on iPhone 17 Pro (estimate, must be measured):
  hero horse 30-60k vertices skinned with IK; 8-12 near horses at 10-15k;
  30-60 mid horses at ~3-5k with shader animation; the rest at 1-2k or
  octahedral impostors. 80 horses × average ~5k ≈ 400k skinned/animated
  vertices — comfortable; 260 at that average ≈ 1.3M — needs the impostor
  tier. Shadows double vertex work; use blob/capsule shadows past mid range.
- Keep the existing shader-gait herd (it already delivers one draw call),
  but feed its geometry from the new SDF horse at a low tier and drive it
  from the same gait table as the hero, so herd and hero match. VAT is only
  worth it if horses gain complex non-cyclic actions (rearing, fighting,
  rolling) that the shader maths cannot express.

### Gaps
- No published phone measurements of 80-260 skinned or VAT horses in
  three.js were found.

## 8. Large creatures and bosses

### Takeaway
Giants read as designed characters through shape language and construction
(big-medium-small masses, plates over a body, readable silhouette), scale
cues near them, and weight in motion: slow builds, follow-through, a shake
travelling through the body on footfalls. No technical source specific to
code-built bosses was found; Shadow of the Colossus used procedural foot
placement for its colossi.

### Cited Findings
- Heavy-animation principles: poses that look able to carry the mass;
  momentum builds and carries; familiar landmarks for scale —
  [Jeremy Stewart, Big & Heavy Animation](https://res.cloudinary.com/hrsvcp9vu/image/upload/v1641252319/production-TjoCZY/35240892f15b6625b626/BIG___HEAVY_ANIMATION___LinkedIn.pdf)
- A shake travelling through the body on foot impact sells mass (Total War:
  Warhammer animator) — [80.lv](https://80.lv/articles/a-look-at-beast-animation);
  start a giant's walk from the midsection —
  [Animation Mentor](https://www.animationmentor.com/?p=101320); too fast
  breaks believability, too slow loses excitement (ILM, Kong) —
  [AWN](https://awn.com/vfxworld/ilm-tackles-kong-skull-island)
- SotC used procedural animation for four-legged and snakelike colossi —
  [Tanaka slides](https://docs.google.com/presentation/d/1cYDabTQGYe09w3PyUU4XLrDn2fHy9X5eJIFUjVDt89U/htmlpresent)

### Inferences
- For a 40 m storm giant: time scales roughly with √(size) for gravity-
  bound motion, so a 40 m figure's stride is ~4× slower than a 2.5 m one
  (my physics estimate); add per-footfall camera shake, dust bursts and a
  delayed belly/beard jiggle via springs. Construct it as a body SDF with
  separate large forms (stone or cloud plates, braids, a weapon) so the
  silhouette has holes and protrusions; place it near yurts, horses and
  rocks for scale. Use two-bone IK so its feet plant on the actual terrain.
- Gold khan: armour as rigid lamellar plates on bones (no skinning
  stretch), cloth skirt with spring bones, a strong helmet silhouette;
  surfacing via gold material plus engraved normal detail generated from
  procedural patterns.

### Gaps
- No GDC or technical source on procedural construction of boss characters
  was found.

## 9. Verification

### Takeaway
Automated checks that have shipped in three.js creature work: build every
species, play every action, NaN checks, joint pop and jitter, stance foot
slip, texture stretch at joints, performance budgets, fur-wall and eye
checks, and multi-seed side-by-side renders. A local rig skill adds
sampled-binding checks (a clip that exists may drive nothing) and crack
sweeps across clips × times × azimuths.

### Cited Findings
- `threejs-procedural-animals`: `npm test` builds, moves and plays every
  action for every species; `tools/metrics.mjs` checks joint pops and
  jitter, stance foot slip, pattern stretch at joints and performance
  budgets against `thresholds.json`; six seeds rendered side by side to
  catch clones; debug views for skeleton, IK, SDF primitives and skin
  weights; Chromium for rendering —
  [README](https://github.com/majidmanzarpour/threejs-procedural-animals),
  [AUTHORING.md](https://raw.githubusercontent.com/majidmanzarpour/threejs-procedural-animals/main/docs/AUTHORING.md)
- Local skill gate: sampled-binding check max delta ≤ 2^-23 after seeking
  each clip to five times; skin weight sum and index-range checks; a crack
  sweep of 11 clips × 4 times × 3 azimuths counting background pixels
  through the skin — `/Users/raynos/.claude/skills/img2-character/reference/character-rigging-animation-1.5.2.md`
- Reference: Muybridge sequences for gait timing —
  [The Mane Quest](https://www.themanequest.com/blog/2024/7/16/adding-horses-to-your-game-tips-resources-dos-and-donts)

### Inferences
- Test suite for this game (all headless Chromium plus a phone run):
  turntable stills at 8 azimuths × 3 elevations per figure; "exercise every
  bone" pose sweep to joint limits with crack/self-intersection pixel
  counts; false-colour weight renders per bone; silhouette test (render
  black-on-white, compare outline against a reference horse photo traced
  to a mask, IoU score); gait frame strip (12 frames per stride) beside
  Muybridge plates with footfall timing extracted from hoof heights and
  compared to the phase table; foot-slip metric (stance hoof world
  velocity); a talk-camera close-up still of every named NPC per expression.

### Gaps
- No public "silhouette IoU vs reference photo" tool for three.js was found.

## 10. Best code-only or AI-built three.js characters, 2025-2026

### Takeaway
The strongest public code-only creature work found is
`threejs-procedural-animals` (SDF-sculpted, auto-rigged, DQS, fur shells,
IK gaits, rideable horse, test metrics). Most other code-only 2026 figures
are primitive assemblies. Neural locomotion in the browser exists but is
non-commercial.

### Cited Findings
- `threejs-procedural-animals` as above (MIT; 2 commits, 83 stars at
  fetch) — [GitHub](https://github.com/majidmanzarpour/threejs-procedural-animals)
- Primitive-built: Nathan's Wonder Parade (December 2026) —
  [three.js forum](https://discourse.threejs.org/t/nathans-wonder-parade-my-new-3d-theme-park-game-100-procedural-no-models-no-textures-no-audio-files/98669);
  procedural monsters from spec tables —
  [Momeo/procedural-3D](https://github.com/Momeo/procedural-3D)
- img2threejs: agent skill rebuilding a reference image as a code-only
  procedural three.js model, with a rigged animated fighter demo (2026) —
  [explainx](https://explainx.ai/blog/img2threejs-bunpav-procedural-photo-threejs-july-2026)
- `ai4anim-webgpu` neural biped/quadruped locomotion demo —
  [demo](https://motionsynth.sweriko.com),
  [write-up](https://www.blog.brightcoding.dev/2026/10/26/swerikoai4anim-webgpu-browser-neural-motion-matching-with-webgpu)

### Inferences
- The library's architecture (SDF regions + workers + cached bakes + gait
  tables + exact planting + metrics) is a close template for the V2 horse;
  whether to adopt it directly or re-implement should follow a visual check
  of its horse at hero tier on a phone, its licence (MIT) permits either.

### Gaps
- Visual quality of these projects could not be verified (no screenshots
  viewed); no reviews or scores found.
