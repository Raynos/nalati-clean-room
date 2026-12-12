# Ghost of Tsushima and Ghost of Yōtei: wind, particles, sky, light, colour and art direction (a handbook for a painterly three.js phone game)

Research date: 12 December 2026. Covers Ghost of Tsushima (PS4, July 2020),
Director's Cut and Iki Island (Aug 2021), the PC port (Nixxes, May 2024) and
Ghost of Yōtei (PS5, 2 Oct 2025; Complete Edition 1 Oct 2026).

How to read the labels:
- [P] primary: said or published by Sucker Punch staff (talk slides,
  PlayStation Blog posts by staff, direct interview quotes).
- [S] secondary: press, analysts, wiki, fans, or a press paraphrase.
- "Inference:" marks my own reasoning. Every bullet under Inferences is
  inference unless it cites something.
- Under each section, "Transfer (technique)" is what anyone may use;
  "Their look (do not copy)" is Sucker Punch's own identity.

What this goes beyond: the earlier note `Building a top tier MMO zone/
rendering_environment.md` sections 1-3 and 8 already list the headline
facts (froxel 128x64x64, SH probes, cloud paraboloid 768^2, fuzz lerp with
wrap n=2 w=0.2, ACEScg red tweak, Purkinje, vorticles, biome emitter,
Yōtei cloud depth and god-ray targets). Below adds the formulas,
constants, costs, art-direction quotes, and phone-checkable rules, and
corrects two points (the "60,000 leaves" figure and the particle count).

Source availability this session: Patry 2020 and 2021 slide decks and the
Rockenbeck GDC 2021 slide PDF were read in full (the wind PDF is mostly
pictures and video placeholders, with no speaker notes). The web search
budget ran out partway, so photo-mode option lists, Tsushima weather-state
lists and Digital Foundry figures could not be confirmed (see Gaps).

---

## 1. Art direction as rules: what both teams said they were making

### Takeaway
Both games state one intent: nature tells the story, everything moves, and
colour is bold, grouped and simplified so a few big colour masses carry the
mood. Tsushima's rules: "stylized realism" on physically based lighting that
artists may bend; "everything moves"; bold single-colour foliage pockets;
limit foliage types per biome; strip noise; the sky sets the mood. Yōtei
keeps these and pushes further: "living painting", a motif colour (yellow),
regions keyed to one season and palette each, and "constantly simplifying".

### Cited Findings

Tsushima: stated goals and pillars
- Rendering goals slide: "Transport players to 1274 Japan; Huge open world;
  Beautiful, living, breathing; Continuous time of day with dynamic weather;
  Recreate the style of classic samurai cinema; 'Kurosawa Mode'; Dramatic
  lighting, wind, clouds, haze, and fog" [P] — [Patry, SIGGRAPH 2021 slides](https://advances.realtimerendering.com/s2021/jpatry_advances2021/index.html)
- "Art direction called for 'stylized realism'. Lighting models are
  physically based. Materials authored with physically plausible values,
  some photogrammetry ... Lighting can deviate from physical correctness.
  Artists can globally adjust to achieve desired look" [P] — [Patry 2020 slides](https://blog.selfshadow.com/publications/s2020-shading-course/patry/slides); same text in [Patry 2021](https://advances.realtimerendering.com/s2021/jpatry_advances2021/index.html)
- Patry thanks "Jason Connell for the many discussions about sky color":
  the art director was in the loop on the physical sky model itself [P] —
  [Patry 2021, acknowledgements](https://advances.realtimerendering.com/s2021/jpatry_advances2021/index.html)
- "The world of Tsushima is built around two pillars: natural beauty and
  manmade order." "Behind that stillness is a world of motion." "In the
  end, this bold use of color in nature became a theme for our game."
  "By limiting the types of foliage in biomes, we were better able to
  bring a sense of freshness to each area"; the team also tried "reducing
  noise on textures" — Joanna Wang, Environment Art Lead [P] — [PlayStation Blog, Crafting the world of Tsushima, 9 Jul 2020](https://blog.playstation.com/2020/07/09/crafting-the-world-of-tsushima/)
- Jason Connell (art director, later co-creative director), Flicks
  interview, 17 Jul 2020 [P, direct quotes]:
  - "When you're playing a game, 90% of the colour and mood and emotion
    comes from your upper hemisphere." "Everything above the horizon line
    is going to set the mood."
  - "How should the colours make you feel? How should the motion and
    movement make you feel?"
  - "Everything moves—clothes, hair, trees, bushes, grass." "It manifests
    itself both visually and aurally in our game." "That is where true
    beauty happens, when gameplay functionality meshes well with some
    strong visual statement."
  - "maybe we can play with the composition of the trees and the plants to
    make it feel more exaggerated and more memorable." "So many Kurosawa
    movies open with really wide expansive shots, where a person is like
    drowning in a sea of green." "I love Ran. Good composition, good
    colours." "I just flipped through the colour thumbnails and looked for
    good compositions and interesting colour choices."
  - On wind and sound: "I want to hear the wind more. You're on a
    mountaintop, it should be muffling in your ear." "The wind we have
    through the game, I doubled or tripled it ... It's even more
    expressive. The flap of someone's sleeve, for example, is more
    exaggerated."
  - On the black-and-white mode: "Because we created a world that has
    multiple weather conditions, it made the black & white harder." "We
    tried to really showcase the really deep blacks ... Don't have a lot of
    white on the screen, and have good dark blacks. It feels more dramatic,
    and more cinematic." — all [Flicks NZ](https://flicks.co.nz/features/kurosawa-and-samurai-films-inspired-ps4-game-ghost-of-tsushima)
- Designers exaggerated the dominant foliage per region into "little
  pockets of massive boldness and beauty" (VG247 interview); the Golden
  Forest used orange and yellow trees rather than realistic variety; wind
  chosen as the game's "visual calling card"; foliage took about 1.5 years
  to react properly; Fleming: Japanese design "celebrate[s] negative
  space", so simple architecture and a minimal HUD [S, wiki summary of
  staff interviews] — [Wikipedia, Ghost of Tsushima](https://en.wikipedia.org/wiki/Ghost_of_Tsushima)
- Influences named by Connell include Breath of the Wild and Shadow of the
  Colossus [S] — [Wccftech](https://wccftech.com/ghost-of-tsushima-art-direction-was-inspired-by-zelda-and-shadow-of-the-colossus-says-dev/)
- Kurosawa was "one of our reference guides, especially early on about how
  we wanted it to feel" (Connell); the Sanjuro standoff shaped duels (Fox);
  for Kurosawa Mode the team studied Kurosawa's lighting to set shadows and
  the tone curve, and strengthened the wind [P quotes, S paraphrase] —
  [Den of Geek, 8 Jul 2020](https://www.denofgeek.com/?p=600501)
- VFX direction: "everything needed to move"; one global wind drives trees,
  grass, cloth, ropes, smoke, fire and sparks; duels are "stylish beauty in
  motion" not perfect realism; samurai films cited for "mud, blood, & steel"
  — Matt Vainio, Lead VFX Artist [P] — [PlayStation Blog, 12 Jan 2021](https://blog.playstation.com/2021/01/12/how-stunning-visual-effects-bring-ghost-of-tsushima-to-life/)
- Iki Island (2021) keeps bold colour but uses a different palette so it
  reads as a different place [S] — [Wikipedia](https://en.wikipedia.org/wiki/Ghost_of_Tsushima)

Yōtei: stated intent (Joanna Wang, now Art Director)
- "It's not only about how the world looks, but what we want the player to
  feel." "we're constantly simplifying, stripping away anything that
  doesn't matter" (so path and goal stand out); "bold color palettes that
  set the mood the moment you enter a space"; Tsushima taught "how powerful
  it is when nature tells the story" and "how color, light and weather can
  guide a player's heart without a single word"; with enough layering of
  shape, colour and motion "the world stops feeling like a level and starts
  feeling like a living painting"; "The wind feels stronger, the sky
  stretches wider and the weather is unpredictable"; Oni "lean into intense
  reds and warm, destructive hues", Kitsune cooler blues and whites; each
  region "has its own moment in the year" (Oshima pink spring, Yōtei
  Grasslands green summer, Tokachi and Ishikari gold and deep red autumn,
  Teshio white winter); Ishikari Plain concept: yellow grass blown to one
  side by constant gusts; "We had lots of iteration" balancing theme,
  shape, colour and content density [P] — [VFX Voice, 14 Apr 2026](https://vfxvoice.com/video-games-ghost-of-yotei/)
- "By stripping away distractions, the main themes stand out more clearly,
  while details enrich the world." "Each region has its own personality, a
  different seasonal feel, and its own colour palette." "more dramatic,
  more vibrant, and more alive than Tsushima." Yellow (ginkgo) is Atsu's
  lost home; "you'll see yellow appear in important places, almost like
  dots that players connect" [P via Automaton] — [GamingBolt, 22 Sep 2025](https://gamingbolt.com/ghost-of-yotei-art-director-explains-why-the-yellow-cover-is-important-to-story-and-themes)
- "Japan has a long history of art, such as woodblock and ink painting,
  which we really studied ... going as far as studying how they painted a
  blade of grass." "We are using our digital ways to try to mimic this
  traditional painting." [P] — [CGMagazine, 10 Oct 2025](https://www.cgmagonline.com/interviews/tsushima-to-ghost-of-yotei/)
- "We painted orange-yellow trees around all of the hills and left the
  golden field in the middle." The Guiding Wind: "It's part of the
  identity of Ghost, so we wanted to double down on it." [P] —
  [MobileSyrup, 25 Sep 2025](https://mobilesyrup.com/2025/09/25/ghost-of-yotei-sucker-punch-joanna-wang-art-director-interview/)
- A "60:30:10" colour rule plus minimalism to strip visual noise so key
  colours are not drowned out [S, search-result summary of Automaton
  coverage; I could not open the article body to confirm wording] —
  [Automaton](https://automaton-media.com/en/news/how-does-ghost-of-yotei-feel-so-japanese-even-to-japanese-people-we-talk-to-the-devs-about-the-responsibility-of-making-games-outside-your-own-culture/)
- Art director "wanted the RPG to look like a living painting"; "When the
  wind blows, the trees know how strong the wind is" [P quote in headline]
  — [GamesRadar](https://www.gamesradar.com/games/open-world/ghost-of-yoteis-art-director-wanted-the-rpg-to-look-like-a-living-painting-but-the-detail-required-stresses-even-me-out-when-the-wind-blows-the-trees-know-how-strong-the-wind-is)
- Yōtei adds Miike and Watanabe filter modes next to Kurosawa Mode [S] —
  [Wikipedia, Ghost of Yōtei](https://en.wikipedia.org/wiki/Ghost_of_Y%C5%8Dtei)

### Inferences
- The rule set, distilled (inference from the quotes above):
  1. Sky first: the upper hemisphere carries the mood (Connell's 90%).
  2. Everything moves, from one wind, and you hear it.
  3. Exaggerate the dominant species per area into one colour mass; fewer
     plant types per biome, not more.
  4. Remove texture noise; let colour planes and silhouettes read.
  5. Physical lighting as a base, then bend it globally for the look.
  6. Weather and light are story tools, picked per moment and per region.
  7. One motif colour, used sparingly as wayfinding "dots".
  8. Wide shots with a small figure in a big field.
- Cut to stay clean (what they said they removed): HUD markers and compass
  replaced by wind; texture noise; foliage variety per biome; anything
  "that doesn't matter" to path and goal.

Transfer (technique), with checks a script can run:
- Sky share: in the game's default third-person framing on flat steppe,
  sky (depth == far plane) covers 35-50% of the frame. Check: depth-buffer
  histogram on 5 fixed camera poses.
- Colour masses: per screenshot, k-means (k=6) in OKLab; the largest
  cluster covers 50-65% of pixels, the second 20-35%, an accent cluster
  3-12% (the 60:30:10 idea, attribution unverified). Check on 10 poses x 4
  times of day.
- Noise ceiling: mean high-pass energy (image minus 9 px Gaussian blur) of
  terrain-only pixels below a set threshold (calibrate once on an approved
  frame); a failing frame means texture noise crept back.
- Species per biome patch: at most 2 dominant grass colours plus 1 flower
  accent per 100 x 100 m cell. Check in the generator's output.
- Accent motif: the game's chosen motif colour (our own, not yellow ginkgo)
  occupies under 3% of frame area except at authored landmarks.

Their look (do not copy): yellow-ginkgo motif and red maple, silver pampas
seas, torii and shrine framing, samurai-film duel staging, black-and-white
"Kurosawa Mode", Oni-red and Kitsune-blue faction palettes, haiku slides.
The steppe needs its own motif colour, its own species masses (feather
grass, wormwood, wild tulip or poppy patches), and its own film language.

### Gaps
- The exact "60:30:10" wording and source are unconfirmed (article body
  unreadable; search budget ran out).
- No art-of book excerpts were reached; no published colour script images
  with values.
- The GamesRadar Yōtei article body did not load; only the headline quote.

---

## 2. Wind (Rockenbeck, GDC 2021, plus Vainio's VFX post)

### Takeaway
The wind is cheap on purpose: "Vector + Noise + 'Vorticles' (+
Displacement)" [P]. No fluid solve. One authored vector per weather, its
magnitude varied by scrolling Perlin noise (visible gusts), particle-only
curl noise, a small global array of vorticles summed brute force, and local
displacement from characters. Grass, foliage joints, cloth and ~100K GPU
particles all read the same inputs. Sucker Punch did not publish the wind
texture resolution, gust wavelength or millisecond cost.

### Cited Findings
- Slide outline: "SCOPE: PS4; Volume Over Accuracy; What We Did
  (Differently)". "WIND MODEL: Vector + Noise + 'Vorticles' (+
  Displacement)" [P] — [Rockenbeck slides PDF](https://media.gdcvault.com/GDC+2021/Rockenbeck-Bill-Blowing+from+the+West.pdf)
- Session description: handles "thousands of pieces of cloth, hundreds of
  thousands of particles, and millions of blades of grass" while "making
  the most of the PlayStation GPU" [P] — [GDC Vault session](https://gdcvault.com/play/1027124/Blowing-from-the-West-Simulating);
  [GDC news](https://gdconf.com/news/see-how-ghost-tsushima’s-guiding-wind-came-life-gdc-2021)
- "We're not doing any real modeling of fluid dynamics." Ambient wind is "a
  single authored vector" that "might, for instance, vary with the
  weather"; "the main wind vector has a constant direction" and magnitude
  varies with "time-varying Perlin noise", visible as gusts across grass;
  particles add higher-frequency curl noise "to sort of make things swirl
  around more" [P quotes via S write-up] — [Game Developer](https://www.gamedeveloper.com/design/using-vorticles-to-simulate-wind-in-i-ghost-of-tsushima-i-)
- Vorticles: invisible wind-making particles; each has position,
  orientation, radius and a direction vector in a local frame (shown as
  three spheres: swirl, linear gust, outward blast); emitters append to one
  small global array; samplers loop the whole list and sum; fine "up to
  hundreds of vorticles"; opt-in per emitter, used in few places (campfire
  updraft, candles snuffed by a sword swing, arrows scaring animals) [P
  slide diagrams; quotes via S] — [Rockenbeck slides p9-10](https://media.gdcvault.com/GDC+2021/Rockenbeck-Bill-Blowing+from+the+West.pdf);
  [Game Developer](https://www.gamedeveloper.com/design/using-vorticles-to-simulate-wind-in-i-ghost-of-tsushima-i-)
- Wind does not flow around mountains; particles take "several height map
  samples out in front" and gain upward velocity; local disturbances such
  as footfall feed particles, grass and foliage [P via S] — [Game Developer](https://www.gamedeveloper.com/design/using-vorticles-to-simulate-wind-in-i-ghost-of-tsushima-i-)
- Gusts, final design: two procedural layers, (1) a large noise pattern
  scrolling along the wind direction, (2) a texture scrolling across the
  terrain for fine grass detail; the coarse layer also drives trees and
  bushes so foliage moves with the grass. A first attempt drove grass waves
  with particles: "The visual quality on the grass was good, but it looked
  wrong for trees and bushes", and it cost too much [P] — [Vainio, PlayStation Blog](https://blog.playstation.com/2021/01/12/how-stunning-visual-effects-bring-ghost-of-tsushima-to-life/)
- Trees and plants have joints that respond to local wind speed, separate
  trunk and branch controls, and noise ripples over leaf surfaces [P] —
  [Vainio](https://blog.playstation.com/2021/01/12/how-stunning-visual-effects-bring-ghost-of-tsushima-to-life/).
  The foliage slide shows a hierarchy of pivots (trunk, branch, twig,
  leaf) bending downwind [P diagram] — [Rockenbeck slides p18](https://media.gdcvault.com/GDC+2021/Rockenbeck-Bill-Blowing+from+the+West.pdf)
- Player and horse push grass with displacement particles; grass returns on
  a damped wave (overshoot and settle), not a linear snap; rolling and
  dodging also make wind [P] — [Vainio](https://blog.playstation.com/2021/01/12/how-stunning-visual-effects-bring-ghost-of-tsushima-to-life/)
- Grass pipeline slide: height map + grass kind map + params -> Grass CS
  -> blade list -> indirect draw VS/PS [P] — [Rockenbeck slides p25](https://media.gdcvault.com/GDC+2021/Rockenbeck-Bill-Blowing+from+the+West.pdf)
- Cloth: compute shader, 512 threads per group, node positions in LDS,
  "1152 max" (appears to be the node cap per cloth; inference from slide
  layout); "Verlet Integration: Gravity, Wind, Inertia, Damping"; "To do it
  'right' takes full matrix inversion. We're not doing that"; spring sets,
  anchors, collisions, "maintaining side", layering [P] — [Rockenbeck slides p31-48](https://media.gdcvault.com/GDC+2021/Rockenbeck-Bill-Blowing+from+the+West.pdf)
- Guiding Wind: "a single vector pointing from the hero towards a current
  goal", summoned by touchpad swipe [P via S] — [Game Developer](https://www.gamedeveloper.com/design/using-vorticles-to-simulate-wind-in-i-ghost-of-tsushima-i-).
  Connell asked whether particles could show quest direction; it aims
  straight at the goal and leaves path-finding to the player; it took about
  a week to build and a year to refine [P; S for timing] — [Vainio](https://blog.playstation.com/2021/01/12/how-stunning-visual-effects-bring-ghost-of-tsushima-to-life/); [Wikipedia](https://en.wikipedia.org/wiki/Ghost_of_Tsushima)
- Kurosawa Mode strengthens the wind [S paraphrase of staff] — [Den of Geek](https://www.denofgeek.com/?p=600501)
- Yōtei: "When the wind blows, the trees know how strong the wind is" [P]
  — [GamesRadar](https://www.gamesradar.com/games/open-world/ghost-of-yoteis-art-director-wanted-the-rpg-to-look-like-a-living-painting-but-the-detail-required-stresses-even-me-out-when-the-wind-blows-the-trees-know-how-strong-the-wind-is);
  wind moves vegetation, clothing, weapon tassels and hanging cloth; GPU
  cloth with multiple layers and collisions [P] — [Bentley, Yōtei tech deep dive](https://blog.playstation.com/?p=411201)

### Inferences
- Form of the field (inference): w(x,t) = dir x speed x (1 + a x
  gust(x - dir x speed x t)) + vorticles(x) + displacement(x), where gust is
  low-frequency 2D noise. Only particles add curl. Everything samples the
  same function, which is why the world "moves as one".
- The wind field is evaluated per sample in shaders, not stored in a 3D
  grid (no grid resolution is ever mentioned; the vorticle loop and noise
  sampling imply an analytic field). Unconfirmed.

Transfer (technique), three.js WebGL2 on phone:
- One GLSL include `wind.glsl` with `uniform vec4 uWind; // xy dir, z speed
  m/s, w time` and `uniform sampler2D uGust;` (a tiling 128x128 R8 noise
  baked at load). Every moving material (grass, felt flaps, mane, tail,
  banners, smoke, particles) calls `windAt(worldXZ)`. Check: a CI grep that
  every shader with `uTime`-driven motion includes `wind.glsl`, and no
  material has its own sin(time) sway.
- Gust layers: large layer wavelength 40-80 m scrolling at the wind speed;
  fine layer 3-6 m scrolling at about 1.5x (numbers are inference; Sucker
  Punch published none). Check: the 2D FFT of a grass-bend capture over the
  zone shows peaks near both bands.
- Coherence test: sample grass tip offset, a felt flap angle and a particle
  velocity at one point for 10 s; pairwise correlation of their downwind
  components above 0.7.
- Vorticles: a uniform array of at most 16 vec4 pairs (pos+radius,
  dir+type) summed in the vertex shader; the horse gallop, the eagle's
  wingbeat, lightning blasts and yurt chimney updraft write into it. Cost is
  16 iterations per vertex: fine for particles, too dear for 100K+ grass
  vertices, so grass reads only the nearest 2-4 (CPU-sorted).
- Damped spring-back for grass push: x(t) = A e^(-t/0.4 s) cos(2 pi 1.5 t)
  (constants are inference). Check: overshoot visible (first crossing below
  zero) and settles under 5% amplitude by 1.5 s.
- Cloth on phone: Verlet on CPU in JS for 6-20 small cloths (prayer
  flags, yurt door felt, rider sash) at 8-64 nodes each, 2-4 constraint
  iterations; Tsushima's 512-thread GPU cloth needs compute (WebGPU).
- Weather sets the base vector and gust amplitude: calm a=0.2 at 1-3 m/s;
  breezy a=0.5 at 5-8 m/s; storm front a=0.9 at 12-18 m/s (inference).
  Check: each weather preset's (speed, a) pair lies in its band.

Their look (do not copy): the Guiding Wind as a navigation mechanic and
the touchpad summon ("part of the identity of Ghost"), the windicator's
white streaks and leaf trails, haiku-like leaf swirls at duel moments.
A steppe game can use the shared-wind technique but should give wayfinding
its own carrier (e.g., the eagle, a herd's movement, a smoke column).

### Gaps
- No published wind texture size, gust wavelengths, speeds, or ms cost.
- The talk video (GDC Vault) was not transcribed; the slide PDF holds no
  speaker notes, so cloth spring-set and anchor details are titles only.
- Hair, manes and horse tails reading the wind is not stated for Tsushima;
  Yōtei mentions clothing, tassels and hanging cloth only.

---

## 3. Particles: counts, types, collision, settling

### Takeaway
Particles are GPU-emitted, updated and drawn, in an expression language
compiled to shader code (Infamous: Second Son system). Published counts:
"~100K particles" on the wind slide, "hundreds of thousands" in the
session text, "tens of thousands of leaves" on screen (Vainio). Yōtei:
"around a quarter million" particle effects (Wang). One camera-following
emitter reads a biome map instead of hundreds of placed emitters.

### Cited Findings
- "Particles emitted, updated, and rendered entirely on the GPU; ~100K
  particles; Highly programmable; Expression-based language compiled into
  PSSL; Building blocks; New extensions for wind and terrain" [P] —
  [Rockenbeck slides p6](https://media.gdcvault.com/GDC+2021/Rockenbeck-Bill-Blowing+from+the+West.pdf).
  Contrast: the session text says "hundreds of thousands of particles" [P]
  — [GDC Vault](https://gdcvault.com/play/1027124/Blowing-from-the-West-Simulating). The two
  likely differ in scope (live budget vs total); not resolved.
- "Tens of thousands of leaves" on screen, each a disc that rotates under
  torques when it contacts the ground; leaves land on water, flow with
  currents, fall over waterfalls and sink; duel leaves part when characters
  move fast, settle with a falloff, and noise lets the wind lift them again;
  a QA bug (leaves resting unburnt by a campfire) was fixed with an upward
  wind emitter [P] — [Vainio](https://blog.playstation.com/2021/01/12/how-stunning-visual-effects-bring-ghost-of-tsushima-to-life/)
- The earlier note's "upwards of 60,000 leaf particles" came from a search
  summary; the Crafting-the-world article does not contain it. Treat as
  unverified [S].
- Biome system: placed tree emitters spawned leaves only within ~50 ft of
  trees (invisible from horseback) and hundreds of trees cost too much; the
  final system reads a biome map from the lighting team's growth mask,
  noise-blended between biomes, and one camera-following system replaced
  hundreds of placed ones; growth still places birds at forest edges, crabs
  and gulls on beaches, herons in paddies, cranes in marshes, fog banks at
  forest edges; the VFX team was "only two people for most of the
  development" [P] — [Vainio](https://blog.playstation.com/2021/01/12/how-stunning-visual-effects-bring-ghost-of-tsushima-to-life/)
- Particle types named for Tsushima: leaves, pollen, pampas fluff, ash,
  smoke, sparks, fire, blood droplets and strings, lanterns, candles;
  particles also spawn rigged animated meshes (frogs, birds, fish, crabs,
  bugs) that scatter when a low-strength wind sphere reaches them [P] —
  [Vainio](https://blog.playstation.com/2021/01/12/how-stunning-visual-effects-bring-ghost-of-tsushima-to-life/).
  Fireflies, petals, embers, snow and rain are not described in that post.
- Particle lighting: an optional "haze lighting" mode samples the froxel
  volume's in-scattered light Li and multiplies by opacity (bicubic when
  opacity exceeds a threshold); a multiple-scattering scale r_MS, lerped by
  v.l and by opacity, brightens front-lit thick particles (strength reduced
  for back-scatter) [P] — [Patry 2021](https://advances.realtimerendering.com/s2021/jpatry_advances2021/index.html)
- Yōtei: "around a quarter million of particle effects" [P] —
  [CGMagazine](https://www.cgmagonline.com/interviews/tsushima-to-ghost-of-yotei/);
  GPU particles sample terrain material, deformation and water flow
  (land on and flow down a river); snow knocked off trees spawns snow
  particles; weapon "cut buffer" spawns particles above cut grass;
  conservative rasterisation for small particles under PSSR [P] —
  [Bentley](https://blog.playstation.com/?p=411201)

### Inferences
- Pattern: particles are a world system (biome-aware, wind-driven,
  terrain-aware, haze-lit), not per-effect props. The "alive" read comes
  from a constant ambient layer, not from bursts.

Transfer (technique), phone:
- Stateless ambient particles: positions computed in the vertex shader from
  (seed, time, wind) with wrap-around in a camera-centred box (e.g., 60 x
  20 x 60 m); no simulation buffer, no readback. Budget 3,000-8,000 quads
  on phone, 15,000-30,000 desktop (inference). Check: renderer.info draw
  calls for ambient particles == 1-2; instance count within the tier budget.
- Screen size: ambient motes 2-6 px at 1080p-equivalent, under 1% of frame
  area total in clear weather, so they read as air not noise. Check: count
  particle fragments via an occlusion-query-free proxy (render particles
  alone to a 256x256 target; covered pixels under 1%).
- Biome lookup: a 64x64 RGBA "biome texture" over the 500 m zone (7.8 m
  texels) gives particle type weights (seed fluff over feather grass, dust
  on bare slopes, petals over flower patches, snow above a height line).
  The same texture drives grass colour, so particles always match ground.
- Settle and collide cheaply: clamp y to the heightmap sampled in the
  vertex shader, and when a particle's phase says "landed", lay it flat and
  fade over 2-4 s; look-ahead one heightmap sample along velocity and add
  upward speed (Tsushima's float-over rule). Check: no particle fragment
  below terrain depth in a depth-compare debug pass.
- Light them with the haze colour (sample the same analytic fog in-scatter
  as the scene) so motes glow at golden hour and vanish in shade.
- Iterated GPU particles (ping-pong float textures) work in WebGL2 but cost
  fill and bandwidth; use only for the herd's dust and the storm's rain.

Their look (do not copy): red maple and ginkgo leaf storms, pampas fluff
streams, blood strings, floating lanterns, the windicator's leaf trail.
Steppe equivalents in our own style: feather-grass seed silk, dry wormwood
dust, hoof-kicked earth, eagle down, wind-torn snow off peaks.

### Gaps
- No published counts for pollen, fireflies or snow particles, or
  per-type budgets; no ms cost for the particle system.
- Particle collision beyond terrain height (e.g., against rocks) is not
  described.

---

## 4. Sky, clouds, haze and god rays (Patry 2021, Yōtei 2025)

### Takeaway
One precomputed atmosphere lights everything: sky, clouds, haze and fog
particles. Bruneton-style 3D LUTs (altitude, sun or moon angle, view angle)
with multiple scattering and an analytic Earth shadow, resampled to 2D per
frame; a custom LMS-like colour space for Rayleigh accuracy; 2.5D clouds
raymarched into a paraboloid texture timesliced over 60 frames; haze in a
froxel grid with analytic density and "divide by opacity" anti-aliasing.
Yōtei adds clouds in front of geometry, faster storm motion, a light-space
cloud shadow map, god rays from it, and art-placed "god ray targets".

### Cited Findings
All [P] from [Patry 2021](https://advances.realtimerendering.com/s2021/jpatry_advances2021/index.html) unless noted.
- Atmosphere: "All of our atmospheric lighting used pre-calculated 3D
  LUTs": Rayleigh and Mie in-scattering (divided by phase functions),
  indexed by altitude, sun/moon polar angle and view polar angle; multiple
  scattering (Bruneton08, Elek09, Yusov13); analytic Earth shadow; a
  parallel LUT stores radiance divided by phase (average irradiance) for
  lighting clouds, haze and fog without precision loss.
- Shadowing is applied to Mie irradiance and ambient occlusion to Rayleigh
  irradiance (Mie is strongly forward; Rayleigh near-uniform). Haze uses
  average sky visibility for AO, plus a rain shadow map for interiors.
- Each frame the 3D LUTs are resampled into 2D for current sun and moon
  angles, upsampled with cubic filtering "to avoid aliasing at sunrise and
  sunset".
- Custom Rayleigh colour space: "The atmosphere drives most of our world
  lighting, so getting Rayleigh scattering right was important." Primaries
  L (0.6501, 0.3495), M (0.1711, 0.7959), S (0.1520, 0.0218), white D65
  (0.3127, 0.3290); Rayleigh coefficients beta_R = [0.0076224, 0.012935,
  0.024845] per km, fitted so RGB rendering matches spectral transmittance.
- Clouds (after Schneider 2015, Hillaire 2016): 768x768 paraboloid texture,
  RGB11F channels R = Mie, G = Rayleigh, B = transmittance; three textures
  (two scroll and lerp, one being rendered, timesliced over 60 frames);
  density anti-aliasing reduces density where radial or angular texture
  derivatives are high (stops horizon shimmer).
- Cloud phase: Henyey-Greenstein with g set by depth into cloud (product of
  light transmittance and segment transmittance): 0 -> g = -0.15
  (backscatter), 1 -> g = 0.85 (forward); "Gives 'silver lining' for
  backlit clouds, dark edges for front-lit clouds"; backscatter scaled by
  ~2.16 to stand in for multiple scattering (from a simulation at albedo
  0.9).
- Haze: froxels 128 W x 64 H x 64 D over 10 cm to 100 km, slice depth
  grows by 1.2x per slice; only analytic, integrable densities: exponential
  d(z) = d_e e^(-z/k_e) and a sigmoidal falloff transcribed as d(z) =
  lerp(d0, d1, 0.5 z^2/(z^2 + k_s^2) + 0.5) (as transcribed this only spans
  0.5-1; the slide may use a signed form; not resolved); "Local variation
  added with particles". One compute dispatch; front-to-back integration;
  temporal filtering of shadow and ambient fraction (RG16F) and local light
  (RGB11F); async compute ~0.5 ms on base PS4.
- Haze anti-aliasing: store in-scattered radiance divided by opacity and
  re-apply opacity per pixel; L/alpha ~ c x mean(Li) is smooth even when L
  is not (derivation on slides). Tricubic B-spline filtering adds under
  50 us over trilinear on PS4 Pro; measured 363 / 430 / 667 us (trilinear /
  bicubic / tricubic) on base PS4 1080p, 430 / 443 / 483 us on Pro 1800cb.
- Yōtei: clouds can render in front of geometry; faster cloud motion for
  storms; each cloud-map texel stores average depth and squared depth
  (parallax while scrolling, statistical occlusion of mountains); three
  cloud frames blended instead of two; light-space cloud shadow map drives
  god rays in volumetric fog "even far from the camera"; artists place "god
  ray targets" where cloud holes are more likely; local fog volumes in
  16-bit float [P] — [Bentley, Yōtei tech deep dive](https://blog.playstation.com/?p=411201).
  "an all-improved cloud system that uses particles, mist and haze to
  utilize the depth of the space" [P] — [Wang, CGMagazine](https://www.cgmagonline.com/interviews/tsushima-to-ghost-of-yotei/)

### Inferences
- The atmosphere is the single colour source for sky, haze, cloud light
  and ambient (section 5), so the sky and the land always agree. That is
  the main "painterly unity" lever, and it is a technique, not a look.
- Scale problem for a 500 m zone (computed): with Tsushima's Rayleigh
  coefficients, transmittance over 500 m is 0.996 (L) to 0.988 (S); real
  air gives about 1% haze across the whole zone. Painterly depth layering
  needs density about 50-100x physical (e.g., sigma_ext ~1.7 per km gives
  50% transmittance at 400 m), or painted far ranges beyond the zone edge.

Transfer (technique), WebGL2 phone:
- Sky: a Hillaire-style transmittance LUT (256x64) and multi-scatter LUT
  (32x32) built at load, sky-view LUT (192x108) refreshed every 4-8 frames
  or when the sun moves 0.25 deg. Use Patry's LMS beta_R if lighting in a
  custom space, or the usual Rec.709 values otherwise. All feasible with
  fragment shaders into float or half-float render targets.
- Haze: no froxels on phone (compute and 3D writes are WebGPU territory and
  too dear); analytic per-pixel fog in every material: exponential height
  fog with in-scatter colour from the sky-view LUT at the view direction,
  plus a Mie lobe toward the sun (g ~0.75, inference). Check: a far ridge at
  350-450 m has 35-60% fog weight in clear noon, 60-85% in storm.
- Layering check: the luminance difference between three successive ridge
  bands (near 50 m, mid 200 m, far 450 m) shrinks band to band by a
  factor 1.5-3 (aerial perspective reads as value steps).
- Clouds: a 2.5D cloud layer raymarched in a fragment shader into a
  256x256 (phone) or 512x512 (desktop) dome or paraboloid texture,
  timesliced over 30-60 frames into a third texture while two finished
  ones lerp (exact Tsushima scheme). Cost per frame is 1/30-1/60 of the
  march. HG g from -0.15 to 0.85 by depth, backscatter x2.16. Check: frame
  time delta with clouds on vs off under 0.5 ms on the phone tier.
- Cloud shadows: reuse the cloud transmittance channel projected along the
  sun as a 128x128 shadow texture over the zone; it also gates god-ray
  strength (Yōtei idea). God rays on phone: screen-space radial blur at
  1/4 res from the sun, masked by depth and cloud shadow; 16-24 samples.
- Mist that "parts" and valley fog banks: a few large soft camera-facing
  cards lit by the haze colour (Tsushima adds local variation "with
  particles"), not volume marching.

Their look (do not copy): the Kurosawa-style heavy fog duels, Yōtei's
specific stormy cloud speeds and Hokkaido skies. The steppe's own sky:
high continental clarity, big cumulus building to storms, dust haze low
and warm, snow peaks catching the last light.

### Gaps
- LUT resolutions for Tsushima's atmosphere were not given on the slides.
- Cloud raymarch step counts and density noise were not given.
- No Yōtei aurora rendering detail was published (aurora exists as a
  weather effect per IGN via [Wikipedia](https://en.wikipedia.org/wiki/Ghost_of_Y%C5%8Dtei) [S]).

---

## 5. Lighting: how sky light reaches the ground, sun bounce, directionality

### Takeaway
Ambient light is the live sky projected to quadratic SH every frame and
multiplied by baked SH sky visibility, plus a "bounced sky visibility"
term times average sky colour, plus sun or moon bounce off an imaginary
ground and wall plane (modulated by cloud shadow), plus a 25%
"directionality boost" so SH does not look flat. This is the physical root
of "warm sun, cool shade, warm underside".

### Cited Findings
All [P] from [Patry 2021](https://advances.realtimerendering.com/s2021/jpatry_advances2021/index.html).
- Grid of quadratic SH probes, 16x16x3 per 200 m tile (12.5 m spacing),
  20x80 tiles; tetrahedral meshes override in towns and castles.
- Offline: irradiance and mono degree-2 SH sky visibility. Runtime:
  project sky to SH, multiply by sky visibility, convolve with cosine lobe.
- Bounce: full transfer matrices cost 9x memory, so they light the world
  with a uniform white sky to capture "bounced sky visibility", multiplied
  at runtime by the average sky colour (SH band 0).
- Sun/moon bounce: reflect the light in an imaginary ground and wall,
  project -r_g and -r_w to SH (windowed), scale by RGB light intensity
  "modulated by dynamic cloud shadow", multiply by bounced sky SH, add.
- Directionality boost: lerp toward a delta in the direction of the linear
  SH maximum; "Used 25% boost in all weather states"; free.
- Deringing (Sloan 2017) of sky luminance and final irradiance at runtime;
  one Newton step.
- Cost on base PS4: sky luminance to SH 60 us incl. deringing; tetrahedral
  mesh (~5,000 probes) full update 60 us; grid update (73 tiles) 123 us.
- Specular: 235 relightable reflection probes (256x256x6, albedo BC1,
  normal+depth BC6H), relit round-robin one per frame in async compute,
  700 us per probe (relight 347, mips 37, GGX convolve 250, BC6H 60);
  cube-map shadow tracing with 4x4 PCF; specular horizon occlusion code is
  on the slides.
- Limitation noted: "Bounced light assumption (shadowing ~ sky visibility)
  is often wrong. Bounced light either too strong or too dim."
- Yōtei: ray-traced GI (short range) on top of improved baked lighting,
  targeting 60 fps on PS5 Pro; RT chosen for GI not reflections [P] —
  [Bentley](https://blog.playstation.com/?p=411201)

### Inferences
Transfer (technique), phone:
- Compute L2 SH (9 RGB coefficients) of the sky on the CPU from the
  analytic sky model at 64-128 directions every 0.5 s of game time or on
  weather change; no GPU readback. Pass as a uniform array.
- Per-vertex sky visibility baked at generation: horizon angles in 8
  directions from the heightfield (terrain), crown depth (trees), and a
  dome visibility of 0.4-0.6 inside the yurt doorway.
- Ambient = SH(n) x skyVis + sunColour x groundAlbedo x 0.5(1 - n.y) x
  sunVis x cloudShadow (the imaginary ground plane) + a weak wall term.
- Directionality: lerp the SH evaluation 25% toward the dominant direction
  (Patry's value). Check: on a white test sphere under overcast sky, the
  top-to-bottom ambient ratio is at least 1.6:1 (flat SH gives ~1.2:1;
  threshold is inference).
- Shadow tint check (gouache): sample a grass patch in sun and in a cast
  shadow at noon clear; the shadow's OKLab hue rotates toward blue by
  10-30 deg and its chroma is at least 0.6x the lit chroma (never grey).
  Tsushima gets this physically from sky SH; a painterly game may push it.
- Avoid: RTGI, relit cube-map probes (one static or slowly refreshed
  environment map is enough on steppe; there are few mirrors, the same
  reason Yōtei skipped RT reflections).

Their look (do not copy): nothing here is a "look"; it is all technique.
The tint strength and bounce warmth are where the steppe's own colour
script lives.

### Gaps
- The sun/moon bounce plane albedo and wall placement were not published.

---

## 6. Exposure, tone mapping, white balance and night

### Takeaway
Exposure is driven by illuminance, not by image luminance, to break the
exposure-albedo feedback loop; luminance only takes over when highlights
exceed a threshold. A bilateral-grid local tone operator compresses sky vs
land. Tonemapping is per-channel in a modified ACEScg (red x 0.713 -> 0.75)
to avoid clipping to cyan, magenta, yellow and reds bending yellow at
sunset. Artists grade with 32^3 Photoshop LUTs plus a white balance
("pick what white becomes") folded into the matrix for free. Night uses a
Purkinje shift so night is blue and readable, not darker day.

### Cited Findings
All [P] from [Patry 2021](https://advances.realtimerendering.com/s2021/jpatry_advances2021/index.html).
- Exposure: in Infamous, the "Exposure <-> Albedo feedback loop" pushed
  albedos too dark; they made a diffuse colour reference chart and
  "Switched to a primarily illuminance-based exposure system. Use luminance
  only if highlight luminance exceeds threshold. E.g. Fire particles,
  bright specular highlights."
- Dynamic range: "Skies drove most of our lighting. Brighter than
  environment. Wanted to avoid losing color." Analogy to graduated
  filters, bounce cards, dodging and burning.
- Bilateral grid (Chen 2007): 64 W x 32 H x 64 D in log luminance, built
  alongside the histogram, ~250 us on PS4 at 1080p. Output I_o = c(B - M) +
  d(I_i - B) + M (B bilateral log luminance, M midpoint, c contrast scale,
  d detail strength). Ringing fix: blend 40% bilateral with 60% very wide
  2D Gaussian (radius 13 on the 64x32 image), upsampled to 256x128 with
  bicubic B-spline. Example caption: "Typical In-Game Settings (75% High
  Contrast, 100% Low Contrast)"; another: "50% Detail Strength Boost".
- Colour space: per-channel Reinhard c/(1+c) in Rec.709 clips saturated
  colours to C/M/Y; desaturate-tonemap-resaturate was cut; of ACES AP0,
  ACEScg, Rec.2020 and DCI-P3, ACEScg was best but "still bent reds too
  much towards yellow"; red primary x moved 0.713 -> 0.75, reducing the
  yellow shift at sunset "without desaturating yellows too much".
- Grading: "Photoshop + 32x32x32 sRGB LUTs. Still favored by Art
  Director"; banding limited how far they could push; white balance is
  "Free, since we can roll it into the Rec.709 => tonemap matrix. Worked so
  well that we didn't need to change our grading approach." The artist
  picks "the color they wanted white to change to"; Von Kries in Bradford
  LMS.
- Purkinje shift: goals "Make night feel like night, and not just darker
  day" and "Increase visibility in dark areas". RGB -> LMSR via Smits
  reflectance spectra under D65; gain g_i = [1 + (0.33/m_i)(q_i + k_i
  q_R)]^(-1/2), m = [0.63721, 0.39242, 1.6064], k_L = k_M = 0.2, k_S =
  0.29; opponent matrix A = [[-1,1,0],[-1,-1,1],[1,1,0]]; K = 45, S = 10,
  k3 = 0.6, r_w = 0.139, p = 0.6189. Shader: `lmsr = M*rgb; gain =
  rsqrt(1 + lmsr.xyz); rgb += Mgain*gain*lmsr.w`. Example frame at
  "Average Illuminance 0.05 lux".
- Kurosawa Mode: lighting studied from Kurosawa films shaped shadows and
  the curve [S paraphrase] — [Den of Geek](https://www.denofgeek.com/?p=600501);
  "It takes the colour version and puts an orchestrated filter over it",
  deep blacks, little white on screen [P] — [Flicks](https://flicks.co.nz/features/kurosawa-and-samurai-films-inspired-ps4-game-ghost-of-tsushima)

### Inferences
Transfer (technique), phone:
- Exposure rule: exposure = c x pi / E, where E is the analytic illuminance
  on a horizontal surface from sun + sky (already known from the sky
  model) and c is a constant set once so a 0.18 grey card in noon sun maps
  to scene value 0.18. Optionally compress the night range: exposure = c x
  pi / E^0.8 so night stays darker than day (inference, art choice).
  Checks: (1) the exposure value never reads the frame buffer (no
  feedback); (2) turning the camera from sky to dark grass changes the
  exposure by 0.00 EV; (3) a 0.18 grey card at noon, at golden hour and
  under full moon lands within +-0.3 EV of its per-time target.
- Highlight override: only if the 99th-percentile luminance (from a
  32x32 downsample every 8 frames) exceeds 8x the expected white, pull
  exposure down by at most 1 EV (campfire, lightning).
- Tone curve: in three.js 0.187 use AgX or Khronos Neutral (both are
  hue-stable compared with per-channel curves), or a custom shader that
  tonemaps in an ACEScg-like space with red x = 0.75 (Patry). Check: an
  HDR sunset red (1.0, 0.25, 0.05) x 8 shifts hue toward yellow by under
  10 deg after tonemapping; a sky blue keeps saturation above 0.5x input.
- White balance as a 3x3 matrix uniform (Bradford Von Kries from "what
  white becomes") multiplied before the tone curve: zero extra passes.
  Check: no added render pass in the frame graph for white balance.
- Grade: a procedural 16^3 or 32^3 LUT generated in code at load per
  time-of-day key (dawn, noon, dusk, night, storm) and lerped; lift
  shadows toward the shadow tint, warm the highlights.
- Local tonemap on phone: replace the bilateral grid with a 64x32 log
  luminance mip, blurred, and apply I_o = c(B - M) + d(I_i - B) + M with
  c = 0.75, d = 1.0 (Patry's typical settings, as captioned). This is a
  plain blur not a bilateral one, so halos are a risk; keep c above 0.7.
  One extra tiny pass; cheap.
- Purkinje: copy the constants; it is a mat4x3 multiply, rsqrt and a mat3.
  Apply when E under ~3 lux, full by 0.05 lux. Check: the night frame's
  mean OKLab hue lies in the blue range (around 230-270 deg) with chroma
  above 0.02, and shadow detail stays above black (5th-percentile
  luminance above 0.02 display).

Their look (do not copy): Kurosawa Mode's black-and-white, grain and
letterbox; the named Miike and Watanabe filters; the art director's
specific LUT grades. The steppe needs its own grade keys.

### Gaps
- The illuminance threshold, exposure compensation curve and adaptation
  speed are not published.
- The modified ACEScg green and blue primaries are presumably unchanged;
  only the red x change is stated.

---

## 7. Material shading for a steppe: fuzz on felt and coats, cloth, foliage, wet

### Takeaway
Tsushima's deferred materials are Lambert + optional translucency +
optional simplified asperity scattering ("fuzziness") + isotropic GGX;
anisotropic GGX and the full anisotropic fuzz BRDF are forward. The fuzz
model was used "for moss, felt, horse coats, and some cloth". The cheap
deferred version is a lerp with fixed constants and wrap lighting, which
ports directly to a phone shader. Foliage translucency and wet-surface
models were not detailed in either talk.

### Cited Findings
All [P] from [Patry 2020](https://blog.selfshadow.com/publications/s2020-shading-course/patry/slides).
- Deferred: "Lambertian diffuse; Optional translucency; Optional
  simplified asperity scattering (fuzziness); Isotropic GGX specular;
  Optional colored specular via 'metallic' channel". Forward: anisotropic
  GGX, full anisotropic fuzz, subsurface scattering.
- Fuzz is based on Koenderink and Pont's thin single-scattering layer:
  f(u,v) = c_f p(u,v) (1 - exp(-d ((u+v).n)/((u.n)(v.n)))) / ((u+v).n),
  density d = Delta/lambda << 1; "Strongly dependent on view direction".
  The previous ad hoc model was "Fresnel-like term + wrap lighting".
- Phase: Schlick HG p = (1/4pi)(1 - k^2)/(1 - k cos)^2, made fibre-aware by
  using sin(fibre, half-vector); later an SGGX fibre phase with analytic
  normalisation. Base-layer attenuation c_atten = [P_p(u) + c_f(1 -
  P_p(u)) P_s(u)] P_e(v), with P_p = exp(-d/(u.n)), P_e = exp(-d/(v.n)).
- "In Ghost, used for moss, felt, horse coats, and some cloth." Demo
  "velvety horse" parameters: density 0.2, spread 0.2, fibre tilt 23 deg.
- Simplified deferred version: 7-bit fuzziness in the G-buffer; fixed
  density d = 0.5; spread 0.9 (k_Schlick ~ -0.1, alpha_SGGX ~ 0.95); fibre
  direction = vertex normal; fibre albedo c_fiber = 5 x c_Lambert; no base
  shadowing; L_diffuse = lerp(L_Lambert, L_Fuzz, fuzziness); environment
  normals softened by wrap lighting u.n -> (1+n)/(2(1+w)) x (max(u.n + w,
  0)/(1+w))^n with n = 2, w = 0.2 (McAuley 2013); "Inexpensive enough to be
  used on PlayStation 4 hardware".
- Anisotropic specular: SGGX-filtered aniso maps (BC5 normal + BC7 aniso),
  1/4 to 1/8 the size of LEAN; used for silk, lacquer and similar.
- Detail maps: physically based detail maps (bonus slides) and Reoriented
  Normal Mapping (covered in the earlier note).
- Yōtei: characters get muddy, bloody, wet or snowy, driven by a
  directional grid deformed around each character; snow sparkle from
  stable screen-space noise; tessellated deformable snow [P] —
  [Bentley](https://blog.playstation.com/?p=411201)

### Inferences
Transfer (technique), phone, all in a forward GLSL shader:
- Felt yurts, horse coats, sheep wool, moss on rocks: fuzziness 0.5-1.0
  (felt 0.8-1.0, horse coat 0.4-0.7, moss 1.0; inference); d = 0.5;
  fibre = vertex normal; c_f = min(5 x albedo, 1). Check: at grazing view
  (v.n < 0.2) a felt wall is brighter than at normal view by 1.3-2x under
  the same light (the velvet rim); at v.n = 1 it is within 10% of Lambert.
- Use the wrap (n=2, w=0.2) for all soft natural surfaces (grass clumps,
  felt, coats); it doubles as painterly value softening of the terminator.
- Foliage translucency is a flag in Tsushima's G-buffer but undocumented;
  use a standard back-light term: max(0, -n.l) x thinness x leafColour x
  sun, with thinness 0.3-0.6 for grass blades, so backlit grass glows at
  golden hour (inference).
- Wet (rain): darken albedo by 20-35% and raise smoothness (common
  practice, not from Sucker Punch); drive from a global wetness that lags
  rain onset by 20-60 s and dries over 2-5 min (inference).
- Snow sparkle: stable screen-space noise threshold times N.H power; a few
  ALU ops (Yōtei idea).

Their look (do not copy): lacquered armour, silk and velvet aniso hero
costumes; Japanese textile patterns. The steppe's felt, leather, horsehair
rope and wool use the same maths with our own palettes.

### Gaps
- Tsushima's foliage translucency model, wet-surface shading and grass
  lighting model were not covered in the talks found.

---

## 8. Weather, time of day, play, missions, photo mode

### Takeaway
Tsushima: continuous time of day with dynamic weather is a stated
rendering goal; weather grows stormier the more the player uses Ghost
techniques (secondary). Yōtei: dynamic weather modelled on the real
climate around Mount Yōtei, with snow, rain and aurora; storms read through
faster cloud motion. Published detail on the weather state machine,
transition times, day length and photo-mode options was not found this
session.

### Cited Findings
- "Continuous time of day with dynamic weather" [P] — [Patry 2021](https://advances.realtimerendering.com/s2021/jpatry_advances2021/index.html);
  the VFX team had to support "dynamic weather and a 24-hour moving clock"
  [P] — [Vainio](https://blog.playstation.com/2021/01/12/how-stunning-visual-effects-bring-ghost-of-tsushima-to-life/)
- Weather "constantly changing": "You could be sneaking around a Mongol
  war camp on a misty night, but moments later end up watching a beautiful
  sun rise" [P] — [Wang 2020](https://blog.playstation.com/2020/07/09/crafting-the-world-of-tsushima/)
- Weather becomes stormier as the player uses Ghost techniques more [S] —
  [Wikipedia](https://en.wikipedia.org/wiki/Ghost_of_Tsushima)
- 25% directionality boost "in all weather states" implies a discrete set
  of named weather states with per-state lighting parameters [P for the
  phrase; the implication is inference] — [Patry 2021](https://advances.realtimerendering.com/s2021/jpatry_advances2021/index.html)
- Black-and-white mode was harder "because we created a world that has
  multiple weather conditions" [P] — [Flicks](https://flicks.co.nz/features/kurosawa-and-samurai-films-inspired-ps4-game-ghost-of-tsushima)
- Yōtei: dynamic weather inspired by the real climate around Mount Yōtei;
  snow, rain and aurora borealis; "Beauty of Yōtei" free update is a
  visual-only mode for taking photos [S] — [Wikipedia, Ghost of Yōtei](https://en.wikipedia.org/wiki/Ghost_of_Y%C5%8Dtei).
  "the weather is unpredictable" [P] — [VFX Voice](https://vfxvoice.com/video-games-ghost-of-yotei/).
  Storm look: faster cloud motion [P] — [Bentley](https://blog.playstation.com/?p=411201)
- Wang on Yōtei storms as a felt moment: "the darker clouds started coming
  and I even saw a little bit of thunder" (describing her research climb)
  [P] — [MobileSyrup](https://mobilesyrup.com/2025/09/25/ghost-of-yotei-sucker-punch-joanna-wang-art-director-interview/)
- Audio: Connell wants the wind heard and muffling at altitude [P] —
  [Flicks](https://flicks.co.nz/features/kurosawa-and-samurai-films-inspired-ps4-game-ghost-of-tsushima)

### Inferences
- What photo-mode style controls reveal (inference; option list unverified):
  if wind speed and direction, particle type, time of day and weather are
  free sliders, then the look is assembled from a few global parameters
  (wind vector, ambient particle type, sun angle, weather preset, grade),
  not from baked lighting. The talks confirm exactly that architecture:
  relit SH, relit probes, analytic wind, biome-driven particles.
- The weather should be a small set of presets, each a bundle: wind (speed,
  gust a), cloud coverage and speed, haze density and colour, particle
  type and density, wetness target, exposure compensation, grade key,
  ambient audio bed. Transitions lerp the bundle.

Transfer (technique), checks:
- Presets: 5-7 states (e.g., clear, high cloud, building cumulus, storm
  front, rain, after-rain clear, snow squall on peaks). Each state is one
  data object; check that every state defines all bundle fields.
- Transition time 60-180 s game time; no parameter jumps more than 5% per
  second. Check: per-frame delta logging during a forced transition.
- Story pinning: a quest can lock (time, weather) and the lock releases by
  lerp, never by cut. Check: no frame-to-frame jump in sun angle over 0.5
  deg except on fade.
- Play affects weather (the steppe's own rule; Tsushima's version is its
  Ghost-technique link): keep it, if any, to the game's own fiction.
- Audio check: wind bed gain tracks wind speed (correlation above 0.8),
  low-passed when the rider is in the lee of a yurt.

Their look (do not copy): the Ghost-technique-to-storm link, Kurosawa
mode, "Beauty of Yōtei" branding, the Japanese-season-per-region scheme.

### Gaps
- Not confirmed (search budget exhausted): Tsushima's photo-mode option
  list (often reported to include wind, particles, time of day, weather,
  filters and depth of field, but not verified here), any Director's Cut or
  PC changes to it, the PC port's graphics options, Tsushima's full weather
  state list, transition timings and real-time day length.

---

## 9. What Ghost of Yōtei changed in look and atmosphere

### Takeaway
Yōtei is brighter and more saturated by intent ("more dramatic, more
vibrant, and more alive than Tsushima"), organises regions by season and
palette, adds a yellow motif, deep deformable snow, aurora, stronger wind,
wider skies, clouds in front of geometry with parallax and shadow maps,
god rays with art-placed targets, doubled grass and item budgets, about a
quarter million particle effects, and RTGI on PS5 Pro.

### Cited Findings
- Colour identity and seasons [P] — [VFX Voice](https://vfxvoice.com/video-games-ghost-of-yotei/); [GamingBolt](https://gamingbolt.com/ghost-of-yotei-art-director-explains-why-the-yellow-cover-is-important-to-story-and-themes)
- Woodblock and ink painting studied down to how a grass blade is painted
  [P] — [CGMagazine](https://www.cgmagonline.com/interviews/tsushima-to-ghost-of-yotei/)
- Tech (Adrian Bentley, Director of Programming, 23 Oct 2025) [P] —
  [PlayStation Blog](https://blog.playstation.com/?p=411201):
  - Grass and renderable item budget doubled; over 1M trees, rocks and
    bushes culled to ~60,000 rendered items; GPU-driven culling also for
    runtime flower fields; cut buffer for grass and flowers.
  - Terrain tessellation with runtime snow deformation via a displacement
    buffer; snow knocked from trees; stable screen-space snow sparkle.
  - Clouds in front of geometry; average and squared depth per texel;
    three frames blended; light-space cloud shadow map; god rays in fog far
    from camera; artist "god ray targets"; local fog volumes in FP16.
  - Wind on vegetation, clothing, tassels, settlement cloth; layered GPU
    cloth with collisions.
  - RTGI (short range) plus improved baked lighting, 60 fps target on PS5
    Pro; PSSR via dynamic resolution.
- Awards: VES Outstanding Visual Arts in a Real-Time Project, TIGA Best
  Visual Design [S] — [Wikipedia](https://en.wikipedia.org/wiki/Ghost_of_Y%C5%8Dtei)
- Not coming to PC (reported March 2026) [S] — [Wikipedia](https://en.wikipedia.org/wiki/Ghost_of_Y%C5%8Dtei)

### Inferences
- Direction of travel: from "stylized realism" toward "living painting".
  The engine got more physical (RTGI) while the art direction got more
  painterly (bolder colour, more simplification). That split is the lesson:
  physical light as a base, painting done in colour choice and
  simplification, not in a screen filter.
- God-ray targets are an art-direction control over a physical system:
  the team places where light will break through. A steppe game can do the
  same with storm cells (authored holes in coverage over a landmark).

Transfer (technique), checks:
- Authored light-break: a storm preset carries 1-3 "light hole" positions;
  cloud coverage is forced below 0.3 within radius r (40-80 m) of each.
  Check: the cloud shadow texture at those points stays above 0.7
  transmittance during the storm.
- Snow trails (if the zone has snow above the tree line): a 256x256 R8
  deformation texture over the snow area, written by hooves, decayed by
  snowfall at 1-5% per minute; vertex shader displaces snow mesh. WebGL2
  feasible (render-to-texture).

Their look (do not copy): Hokkaido seasons, yellow ginkgo motif, Oni red,
aurora as their signature night spectacle (a steppe night can have its own
sky event, e.g., dry lightning on the horizon or a star field with the
Milky Way).

### Gaps
- No Yōtei SIGGRAPH or GDC talk from 2025-2026 on lighting, sky, wind or
  colour was found (search budget ran out before a full check).
- No Digital Foundry measurements were reached.
- Aurora rendering, sky changes and time-of-day changes: not published.

---

## 10. Adopt as technique vs keep as our own (painterly steppe at phone cost)

### Takeaway
Take the systems and the discipline: one wind for everything, a biome-fed
ambient particle layer, one atmosphere colouring sky, haze and ambient,
illuminance-based exposure, hue-stable tonemap with matrix white balance,
Purkinje night, cheap fuzz on felt and coats, timesliced clouds, sky
first, bold colour masses, fewer species, less texture noise. Keep for
ourselves: the palette, motif colour, species, wayfinding carrier, film
language, weather fiction and every Japanese motif.

### Cited Findings
- The adopt list rests on: [Rockenbeck slides](https://media.gdcvault.com/GDC+2021/Rockenbeck-Bill-Blowing+from+the+West.pdf);
  [Vainio](https://blog.playstation.com/2021/01/12/how-stunning-visual-effects-bring-ghost-of-tsushima-to-life/);
  [Patry 2021](https://advances.realtimerendering.com/s2021/jpatry_advances2021/index.html);
  [Patry 2020](https://blog.selfshadow.com/publications/s2020-shading-course/patry/slides);
  [Bentley](https://blog.playstation.com/?p=411201); [Flicks](https://flicks.co.nz/features/kurosawa-and-samurai-films-inspired-ps4-game-ghost-of-tsushima);
  [Wang 2020](https://blog.playstation.com/2020/07/09/crafting-the-world-of-tsushima/); [VFX Voice](https://vfxvoice.com/video-games-ghost-of-yotei/)

### Inferences

Phone feasibility of each Sucker Punch technique (inference):

| Technique                        | WebGL2 phone | Note                    |
|----------------------------------|--------------|-------------------------|
| Shared analytic wind + gust tex  | yes          | 1 tex fetch per vertex  |
| Vorticles (<=16, summed)         | yes          | particles; few on grass |
| Biome-fed camera emitter         | yes          | 64x64 biome texture     |
| GPU iterated particles (100K)    | partial      | 3-8K stateless instead  |
| GPU compute grass culling        | WebGPU       | CPU tile culling on GL  |
| GPU cloth (512-thread CS)        | WebGPU       | CPU Verlet, few cloths  |
| Bruneton/Hillaire sky LUTs       | yes          | refresh every 4-8 frames|
| Froxel volumetric haze           | too dear     | analytic per-pixel fog  |
| Cloud paraboloid, timesliced     | yes          | 256^2, 1/30 per frame   |
| Light-space cloud shadow map     | yes          | 128^2 over the zone     |
| Live sky to SH + baked sky vis   | yes          | CPU SH, per-vertex vis  |
| Relit reflection probes          | skip         | one env map is enough   |
| Illuminance-based exposure       | yes          | analytic, no readback   |
| Bilateral grid local tonemap     | partial      | blurred 64x32 log mip   |
| Hue-stable tonemap + WB matrix   | yes          | AgX/Neutral or custom   |
| Purkinje shift                   | yes          | ~10 ALU ops             |
| Simplified fuzz + wrap lighting  | yes          | felt, coats, moss       |
| RTGI (Yōtei)                     | no           | out of reach            |

Adopt (technique), with script checks gathered from sections 1-9:
1. One wind: every moving shader includes the same wind function; the
   10 s cross-correlation between grass, felt and particles exceeds 0.7.
2. Ambient particles: 3-8K stateless on phone; 2-6 px; under 1% of frame
   area clear; type from the biome texture; none below terrain.
3. Exposure: illuminance-based; 0.00 EV change when the camera pans from
   sky to ground; grey card within +-0.3 EV of target at 3 times of day.
4. Tonemap: sunset red hue drift under 10 deg; white balance is a matrix,
   zero extra passes.
5. Night: Purkinje on below ~3 lux; night mean hue blue; 5th percentile
   above 0.02.
6. Shadow tint: lit-to-shadow OKLab hue rotates 10-30 deg toward blue,
   chroma kept at least 0.6x.
7. Haze layering: far ridge 35-60% fog weight in clear noon; three ridge
   bands step down in contrast by 1.5-3x each.
8. Sky share 35-50% in default framing; colour masses near 60/30/10.
9. Felt and coats: grazing-angle brightening 1.3-2x via fuzz.
10. Clouds: timesliced march costs under 0.5 ms per frame on phone.

Keep as the steppe's own (look), not Sucker Punch's:
- Palette and motif colour (not yellow-ginkgo, red maple or silver
  pampas); our own species masses (feather grass, wormwood, wild tulips).
- Wayfinding carrier (not the Guiding Wind gust and touchpad).
- Film language and framing references (not samurai-film duels, not a
  Kurosawa-style black-and-white mode).
- Weather fiction and its link to play (not the Ghost-technique storms).
- Night spectacle (not aurora), signature landmark light, faction colours.
- The "gouache" finish itself: Sucker Punch paint through colour choice
  and simplification on a physical renderer; a gouache look on top of that
  base (value grouping, brush breakup, paper grain) is our layer.

### Gaps
- No three.js or WebGL rebuild of Tsushima's specific tonemapper, Purkinje
  shift or fuzz model with measured phone cost was found in this session
  (search budget exhausted); the costs above are inferences from operation
  counts, to be measured on device.
- All check thresholds above are proposals (inference) unless they quote a
  Sucker Punch constant (25% boost, n=2 w=0.2, d=0.5, c_f=5x, g -0.15 to
  0.85, x2.16, red x 0.75, Purkinje constants, 40/60 blur split, 60-frame
  timeslice).
