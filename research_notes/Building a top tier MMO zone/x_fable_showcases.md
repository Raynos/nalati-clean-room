# What X shows about building top-tier games and 3D worlds with Fable 5.2 and its peers (to 2026-12-12)

Evidence tags used on every claim:

- **[M]**: read through a mirror. Post text, replies and media lists came from
  `https://api.fxtwitter.com/2/conversation/<id>`, which returns the same
  text X shows. Nearly every X claim below is [M].
- **[D]**: read directly. Files in a public GitHub repo read raw, or video
  frames I downloaded from `video.twimg.com` and looked at myself.
- **[2]**: second-hand. A list, newsletter, aggregator or another account
  describing someone else's work.

All dates are the post's UTC date. Fable 5.2 and Mythos 5.2 shipped on
2026-11-09 ([Zvi](https://thezvi.substack.com/p/fable-and-mythos-52-the-system-card),
[neurohive](https://neurohive.io/en/news/claude-fable-5-2/) [2]). Prices in the posts:
Fable 5.2 costs $8 per million input tokens and $40 per million output. Opus
5.5 costs $4 and $20, half as much. Fable thinking is always on, and the docs
advise starting at effort "high"
([field guide, @cryptowluha, 2026-11-11](https://x.com/cryptowluha/status/2120486770869514741) [M], citing Anthropic docs [2]).

---

## 1. Which posts show the highest-quality games and worlds, and how were they made?

### Takeaway

The most impressive Fable 5.2 work shown on X comes from long runs that are
directed and checked. Single prompts rarely produce it. The common recipe has
four parts:
- a target picture (generated or real);
- an agent that orchestrates parallel sub-agents, each owning one area;
- image-to-3D or Blender-by-code for hero assets, with procedural code for the
  world;
- a blind judge or critic working from screenshots, with the human playing
  every build and naming what feels wrong.

The strongest recent proof is Orrow (@jsnnsa, 2026-12-04): about 1,600 agents,
169,000 lines, and 302 human messages. Its author says the decisive input was
"taste, said out loud, over and over". Of the six owner-named examples, three
are offline Blender films or sculpts, not playable worlds. One, the solarpunk
city, is very probably an AI-generated video and not a build.

### Cited Findings

#### What the prior capture already covers (10 lines)

The prior capture is `docs/reference/x-demos.md` plus 22 post files, written 2026-12-02. It covers:
1. **The Golden Line (@prasenx):** source read. three 0.187 WebGPU, six sun keys, haze, baked hill shadows, a "world-taste" skill, and a critic loop stopped after 2 rounds.
2. **Nacre and its film mode (@Ainthropos):** one-file WebGL2. Capsule bodies, two-bone leg IK, crowds baked to a bone texture, a `__game()` capture hook for self-review.
3. **Cloud City and glsl-studies (@gokayfem):** wind, wear and 30-biome shader libraries.
4. **Octahedral impostors (@vladkrutenyuk):** bake and runtime maths for far forests.
5. **Zero Point Zero (@apekshik):** about 25 shader grime factors, with light baked in Blender.
6. **Exponential (@scottstts):** Fable foundation plus another model ("neon") for polish.
7. **The O'Neill-cylinder surf (@KaladinOG):** three 0.187 WebGPU, baked terrain light.
8. **Horizon Drive (@synthwavedd):** wet asphalt, and weather as a table of about 40 numbers.
9. **Frames-only entries:** MengTo's village and Tideworks skills (fixed-station compare loop), BUNKER (Opus builds, Fable polishes), the tank (photo-compare check suite), the Typhoon port (23 rounds of a blind critic naming the "5 worst giveaways"), Serpent's Sun (Spawn), the Blade Runner street (Unreal), the four-pose walk, the Ainthropos creators. One is flagged fake: the Crimson Desert "game in a day".
10. **Gap it leaves:** it is mostly about rendering. It barely covers the Nov 9–25 launch wave (Saltline, Meng To, Guizang, the Perplexity games), the Dec 3–12 posts (Orrow, BLIGHT, Neon Coast, Abyssal Garden's prompt, Last Lantern's prompt), or the gameplay and feel lessons. Those are the focus below.

#### Owner-named examples

The coordinator asked for these first. All six were read through the mirror,
with replies and media lists. I downloaded four videos and read 8-frame
contact sheets myself [D].

**A. @0xDeliriumm, "solarpunk city", 2026-12-11**
- Post: <https://x.com/0xDeliriumm/status/2131426489035894954>
- **The claim [M]:** "Claude Fable 5.2 + Three.js + Blender just built a full
  solarpunk city that looks like Unreal Engine 5. volumetric lighting, wet
  street reflections, vegetation growing through highways, moving traffic
  and crowds … Fable wrote the scene logic, generated geometry in Blender and
  handled the lighting … under $10 in tokens". 1,215 likes, 129k views. There
  is no link to a build, repo or prompt.
- **What the frames show [D]:** a faint "Inspirationism" watermark sits in the
  same place on every frame of the 34 s video. The frames include a
  walking woman in a beige coat shot from behind, with photographic cloth and
  hair motion, and dense signage whose lettering is garbled when cropped.
- **What the top replies say [M]:**
  - "all the text are fucked up. this is AI video by diffusion model instead
    of rendered and modeled from Blender" (157 likes);
  - "If this is indeed a navigable world, should be easy to host it" (19).
- **The account [M]:** its other recent posts are a model-comparison
  ("Opus 5.6 vs Astra 6.2 … $6.10 … $11.40",
  [2130068227870851440](https://x.com/0xDeliriumm/status/2130068227870851440))
  and true-crime threads. It does not show a building practice.
- **Uses:** claimed Fable 5.2 + three.js + Blender; no harness named; claimed
  under $10; no time given.
- **Verdict:** treat it as not evidence. It is near-certainly a video model's
  output re-captioned as a build. This is inferred from the watermark, the
  garbled text, the photographic people, no build link, and the implausible
  cost.
- **The one lesson:** it is still a usable look target. Wet reflective
  walkways, vegetation layered over hard architecture, and haze between
  depth planes are the art-direction cues. A dream-loop target image could
  borrow them, but nobody should cite this as proof of what Fable can build.

**B. @Stefan_3D_AI, "AI Sculpting Is Here", 2026-11-25**
- Post: <https://x.com/Stefan_3D_AI/status/2125493150517268588>
- **The post [M]:**
  - "Setup: Fable 5.2 via Hermes Agent, Blender 4.5 with its stock sculpt brushes, GPT Image 2.5 for the concept, one RTX 5080 PC."
  - "The script builds the base itself from 700 balls of clay."
  - "32,139 strokes: 21,896 for the shape, 10,243 for the paint."
  - "A 3D guide generated from the concept keeps the strokes on target."
  - "522k vertices at the end."
  - "10.5 minutes per run, $1.48 of generation credits."
- **The frames [D]:** the overlay reads "image-to-sculpt v3 · op N/32139",
  with pass labels such as "fit: draw r=0.035, pass 4/4" and "paint: r=0.04,
  pass 2/2". A werewolf head goes from a clay-ball block-in to a final
  painted sculpt beside the concept image.
- **The top critical reply [M]:** "You just generated a mesh first and then
  traced it with worse texturing. This keeps you too reliant on the 3d
  generation" (@polymat_io). So the "3D guide" is a generated mesh.
- **Nearby posts from the same author:**
  - **Starry Night in Blender (2026-12-03) [M]:** Fable wrote "a Python paint
    simulator" with 33,936 strokes and 8.3M vertices, laid down "in four
    passes, from broad strokes to fine detail"
    ([2128591565870518627](https://x.com/Stefan_3D_AI/status/2128591565870518627)).
  - **The Unity bathtub buggy (2026-12-06) [M]:** 15 h; Hermes Agent on Fable
    5.2 plus Opus 5.5; Meshy T3; GPT Image 2.5; Blender 5.2; Unity 6. Details
    in the catalogue below.
  - **The MetaHuman head (2026-12-11) [M]:** under 2 h, with Fable at "Max
    Effort in Claude Code"
    ([2131301826431705456](https://x.com/Stefan_3D_AI/status/2131301826431705456)).
  - **Gemini 4 Neon against Fable 5.2 (2026-12-05) [M]:** "$36 vs $558 to
    build three games … The difference in visual quality, gameplay polish
    and detail was hard to ignore"
    ([2129221676827283935](https://x.com/Stefan_3D_AI/status/2129221676827283935)).
  - **GPT-6.3 Astra against Fable 5.2 (2026-12-12) [M]:** "In my tests it's
    now better than Fable 5.2 at 3D and game dev … GPT-6.3 Astra: 51 min,
    $15.86; Claude Fable 5.2: 91 min, $39.50; Gemini 4 Neon: 39 min, $6.47"
    ([2131711904339157296](https://x.com/Stefan_3D_AI/status/2131711904339157296)).
  - **The Unreal MMORPG:** @rewind02 credits Stefan_3D_AI as its developer
    (see D).
- **Uses:** Blender, plus a generated mesh as the guide; output is an offline
  sculpt. Harness is Hermes Agent with Fable 5.2. $1.48 and 10.5 minutes per
  run.
- **The one lesson:** coarse-to-fine passes measured against a 3D reference
  are what make code-driven modelling converge: block-in, then shape at
  shrinking brush radius, then paint. The same pattern fits procedural
  terrain or mound sculpting in our own code.

**C. @LexnLin, "castle on a cliff", 2026-11-15**
- Post: <https://x.com/LexnLin/status/2122112228522623459>
- **The post [M]:** "no pre-made 3D assets or textures were used, it's roughly 9k lines of python in Blender". Sound is the only thing not made in code.
- **Accounts used [M]:** "3 ultras and 3 max accs".
- **Repo [D]:** <https://github.com/Leonxlnx/castle-cinematic>. The README says:
  - "One prompt plus reference images went to Claude Fable 5.2 in Claude
    Code, with the instruction to work on its own and not ask questions."
  - Fable wrote the framework, castle, terraces, cameras, grading and render
    pipeline.
  - "Sub-agents built the rest in parallel: landscape, sky and vegetation
    (Fable 5.2), water, fire and props (Opus 5.5)."
  - The scene has about 9.5M triangles and 78 procedural materials, lit by
    one sun and 146 small lights.
  - EEVEE renders 1080 frames at 4K on an integrated Radeon 780M, at 16–20 s
    per frame, about 5.5 h in total.
  - "If a tower looks wrong, the fix is a number in a Python file."
- **The prompt [D]:** in `PROMPT.md`, German as sent, quoted in section 3.
  It has three rules (watch CPU/GPU/RAM; spend at most about 99% of the 5-hour limit;
  use sub-agents but "NO heavy workflows"). It asks for 10–15 h of
  iteration, "DO NOT CREATE SOUNDS YOURSELF", and "ultra detailed".
- **The four follow-ups [D]** include:
  - "it doesn't look detailed enough: the mountains in the background ULTRA detailed, like 16x more detailed textures";
  - "careful, one light is WAY too glaring".
- **The frames [D]:** a sunset castle with mist in the valley, a wet marble
  terrace reflecting lights, an infinity pool, a large gothic window and
  stained glass, red maples, and snow peaks. It is strongly art-directed:
  one warm/cool palette and a hero composition per shot.
- **Uses:** Blender, pure code, offline render. Fable 5.2 in Claude Code with
  Fable and Opus sub-agents. About 20 h wall clock with the laptop asleep
  overnight; no cost stated.
- **The one lesson:** split the world into modules owned by parallel
  sub-agents (castle, terrace, landscape, sky, vegetation, water, props,
  cameras, comp), and keep one human note per round about the biggest
  visible fault (detail at distance, over-bright lights).

**D. @rewind02, "tropical beach", 2026-11-29**
- Post: <https://x.com/rewind02/status/2127009358349206001>
- **The post [M]**, quoted:
  - "build a tropical beach in the browser with claude fable 5.2 + blender + three.js... model the hero pieces in blender and let three.js do the light"
  - "step 1: image gen: 2–3 references for the look"
  - "step 2: blender + mcp: fable builds the island: sand dunes, rocks"
  - "step 3: … hero props: pier, hut, umbrella, lanterns"
  - "step 4: blender: 4–5 palm types with leaves that bend, exported as one glb"
  - "step 5: three.js: … shallow water: color by depth, caustics, rocks visible underneath"
  - "step 6: … palms scattered with InstancedMesh, swaying in the wind"
  - "step 7: … day to night: sun becomes moon, lanterns glow, bloom on the lights"
  - "step 8: … a slow drone camera path"
- **The frames [D]:** turquoise depth-coloured shallows with dark rock
  patches seen through the water, a pier and hut, dense palms, and a night
  version with warm lanterns and a blue moonlit sea. At the end the camera
  goes inside the canopy, where it looks blurry and low-detail.
- **A useful reply [M]:** "it pasted sRGB hex values into a linear shader and
  the tone map washed them out. If the water is a custom shader, the
  turquoise from your references is the first thing I'd check" (@Velkrux).
- **The quoted post: an Unreal MMORPG, 2026-11-28 [M]**
  ([2126708438008758615](https://x.com/rewind02/status/2126708438008758615)).
  It describes an Unreal 5.9 MMORPG prototype:
  - "connect fable 5.2 to unreal so it runs python in the editor";
  - the brief was "mmorpg, 5 races, classes, quests, mounts, glider";
  - Higgsfield MCP plus Tripo made 119 models;
  - GPT-6.2 Astra "reviews progress and sends notes";
  - "you: play each build, send screenshots and notes";
  - builds were saved at 1B, 4.7B and 10B tokens;
  - Fable used about 8B tokens and Opus 5.5 about 4.5B;
  - "the rule that saves the project... whatever you don't give feedback on
    stays weak (dev: Stefan_3D_AI)".
- **Nearby posts:**
  - **World-turtle flight (2026-12-11):** "the trick is a prompt that
    describes the journey and the feeling, not the code … 'take your time,
    this needs to be a visual and audio masterpiece' tells the model what
    level you expect"
    ([2131411647537283223](https://x.com/rewind02/status/2131411647537283223)) [M].
  - **Godot city builder:** "if the models are code, keep one style rulebook:
    palette, roof pitch, wall thickness"
    ([2126660672012394782](https://x.com/rewind02/status/2126660672012394782)) [M].
- **Uses:** Blender hero pieces (GLB model files), with three.js handling
  light, water, instancing and day-night. Model is Fable 5.2 via Blender MCP.
  No cost or time stated.
- **The one lesson:** this is the split that matches our stack. A few hero
  meshes modelled by code in Blender and exported as one GLB. Water, wind
  sway, instancing, the time-of-day ramp and bloom live in three.js. The
  same location at night counts as a second place for free.

**E. @theparuchh, "Tam the little thief", 2026-12-11** (short entry; another
researcher covers it in depth)
- Post: <https://x.com/theparuchh/status/2131418367424696653>
- **The post [M]:** "3D animation with Claude Fable 5.2 high, in one prompt,
  for just $1.50. Fable didn't just animate him. It also picked the moves to
  fit his personality. All I gave it were the reference images and who he
  is. One hour of work".
- **Uses:** Blender with a code-built character. Fable 5.2 at effort high.
  $1.50 and 1 h.
- **The one lesson:** give the character's personality, not a move list, and
  let the model choose the acting.

**F. @theparuchh, "Knopka the robot", 2026-12-08** (short entry)
- Post: <https://x.com/theparuchh/status/2130341255855145078>
- **The post [M]:**
  - "built this robot in Blender in just 43 minutes. 567 parts, 110 bones … from one picture. No Tripo, no hand modeling, no mocap";
  - "arms solved with IK in Python";
  - "11 spring tentacles on his head that lag behind every move";
  - "24 sounds synthesized in code".
- **Sister posts [M]:**
  - Rivet: 276 parts and 161 bones in 31 min, at "about 3% of the Max plan's
    weekly limit … I don't think Sonnet could pull off this quality"
    ([2130008188032286838](https://x.com/theparuchh/status/2130008188032286838)).
  - forma MCP: "Blender code - 9,333 tokens, 4 of 6 parts right first try;
    forma - 731 tokens, 6 of 6"
    ([2129607548315779077](https://x.com/theparuchh/status/2129607548315779077)).
- **Uses:** Blender, pure code. Fable 5.2. 43 min.
- **The one lesson:** secondary motion (spring tentacles, lagging parts),
  IK-driven gestures and sound synced to motion are what make a code-built
  creature feel alive. That applies directly to horse manes, tails and an
  eagle's feathers.

#### Catalogue: the newest and strongest posts not in the prior capture

The selection comes partly from the community index
[fengyiqicoder/awesome-fable-5.2](https://github.com/fengyiqicoder/awesome-fable-5.2)
(488 entries, last updated 2026-12-12; read its `data/works.json` [D]).
Every post below was then opened through the mirror.

1. **Orrow, by @jsnnsa, 2026-12-04**
   - Post and play link: <https://x.com/jsnnsa/status/2128957518655180985>, <https://www.spawn.co/@j/orrow>. 7.2k likes, 1.33M views [M].
   - **What it is:** a huge alien-world exploration piece on Spawn. "100s of places that tell a story … a few dozen hours to see everything … still loads in a few seconds" [M].
   - **How it was made [M]:**
     - "over 1,600 Fable 5.2 agents" in one week, writing 169,000 lines;
     - "18 workflows, the biggest with 281 agents";
     - the author sent 302 messages, "most at the start while we made a huge plan, and then about a dozen 30-45 minute speech-to-text brain dumps of my thoughts after exploring";
     - he started from "a pile of midjourney pictures" and "40-50 prompts over a few hours brainstorming".
   - **The turn [M]:** "that first version was mostly a look. the places didn't add up to anything … i think we can do much better than a world of dioramas … asked what single world could hold all of them … then i asked who lives here". Claude came back with "they've all been telling one story already". Travel design: "i wanted it to feel like morrowind … nothing just teleports you. claude's rule was: nothing here should carry you".
   - **Notes the author sent [M]:** "why does this door lead nowhere", "where is his head and neck is he okay?", "this geometry is a mess look ^.^".
   - **What changed it most [M]:** "the steps feel like little dioramas instead of part of a giant whole", "nothing has the gravitas or execution quality of the city". "you can't get that from more agents. it's taste, said out loud, over and over."
   - **Craft details [M]:** "not procedural. every tree, prop, animal, pathing, interaction crafted"; music was added late against Claude's first instinct. Reactions: "a huge poem you move through" (@sterlingcrispin, [2128968660412948763](https://x.com/sterlingcrispin/status/2128968660412948763)); "There are no quests or maps, just your curious mind" (@JureTriglav).
   - **Lesson:** a world becomes a place once it has lore, an inhabitant logic and one travel rule. The human's job is to walk the world and dictate long notes on taste.

2. **BLIGHT, by @xikhar, 2026-12-08**
   - Post and play link: <https://x.com/xikhar/status/2130128573747036616>, <https://xikhar.github.io/blight> [M].
   - **What it is:** a soulslike boss demo on three.js in the browser.
   - **How it was made [M]:** "Assets made using Tripo H3.5 and other models on fal. Characters rigged and animated by Fable 5.2 in Blender". "the characters were generated in high quality parts, remeshed, and assembled by fable". Cost "Around $1000 dollars in api pricing", in under 2 days. Add "?god" to the URL for invulnerability. "I didn't put dynamic graphics this time so you'd need a decent system".
   - **Reception [M]:** harsh: "this has to be a parody" (64 likes). The author says it "would not look the same as something made by a team".
   - **Lesson:** generate the character in parts, remesh, and let the agent assemble and rig. Ship a debug URL flag. Without adaptive quality, phones are locked out.

3. **Emberwick, a pixel metroidvania by @xikhar, 2026-11-30**
   - Posts: <https://x.com/xikhar/status/2127443467651747840> (6.3k likes, 975k views); breakdown video at <https://x.com/xikhar/status/2127886539103609325> [M].
   - **What it is:** "No game engine. No libraries. No sprites … rendered natively as pixels in real time using WebGL2", made "in a day" with Fable 5.2 and fal MCP [M].
   - **Method [M]:** "I start with 1-3 references, and have fable create more level designs, character and element sheets … using those models. it discards the bad ones … video models can animate how the things should move. then it reproduces against all that procedurally." Also: "Graphics still needed reference images and videos generated on fal for high quality designs and consistency." And: "try adding fal mcp to your agent if your game visuals/sounds suck".
   - **Lesson:** generate reference video of the motion, then rebuild it procedurally. This suits horse gaits and an eagle's flight.

4. **Neon Coast, by @RasterRain (listed as @IndieRoom_), 2026-12-01**
   - Post and play link: <https://x.com/RasterRain/status/2127679719244181962>, <https://meshy.land/g/neon-coast-diy57ugzvugx>. 1.6k likes, 880k views [M].
   - **What it is:** a cop-chase racer in a seaside town: 12 cars, 3 timed laps. Fable 5.2 plus Meshy Agent, about 10 h and $170, "zero hand modeling" [M].
   - **The six steps [M]:**
     1. "Find a few browser games built entirely in code that you think look cool. Have the agent read through them and ask: 'What makes these look so good? break down the techniques.'"
     2. "Big shapes first, then materials, then details. Give me 2-4 options for any look decision. Screenshot each step and wait for my OK."
     3. "When done, record a video or GIF to self-test … screenshot its work each round and fix just the most obvious problem."
     4. "Everything on the street can be smashed or sent flying. Make smashing through stuff feel satisfying." / "What do popular racing games show on screen when you boost?"
     5. "The agent can't judge how things sound … 'For every sound effect, make 10 variations from parameters. I'll pick.' It built me a listening page: 37 sounds, 10 takes each."
     6. "Lock the gameplay, then ship it."
   - **Credit [M]:** the author notes "my friend's an actual game designer so that's prob why it looks this good".
   - **Lesson:** a listening page for sound, one fix per round, and options at every look decision.

5. **Abyssal Garden, by u/Any-Reputation8118 (Noniv), shared 2026-11-14 and 2026-12-03**
   - Posts: <https://x.com/VaibhavSisinty/status/2121623397767778549>, <https://x.com/Arcane_Aii/status/2128472439676129393> [M]; repo <https://github.com/Noniv/abyssal-garden> [D].
   - **What it is:** a 96–97 KB single-file underwater world in raw WebGPU, built from one prompt in Claude Code. "A visual-critic subagent checked the renders … About 2-3 hours of actual model work" [M].
   - **The verbatim `prompt.txt` [D]:** quoted in section 3. Key parts: ranked priorities, perf targets as numbers, a critic that "sees ONLY your renders, never your code or reasoning" with 6 fixed poses plus a fly-through recording, and "DONE WHEN: both verification gates pass".
   - **README [D]:**
     - about 180 fps at 1440p on an RTX 5070 Ti;
     - a Galaxy A16 phone gets about 20 fps on Low;
     - "The scene is already running, blurred, behind the start menu, so most of that tuning is done before you dive in";
     - "If loading crashes the tab … the page starts again one level lower";
     - keys 1–6 jump to the six critic viewpoints.
   - **Lesson:** gates written as numbers, plus a render-only critic, plus adaptive quality that tunes behind the menu.

6. **Mist-Locked Gate (雾锁山门), by @op7418 (Guizang), 2026-11-12**
   - Post and play link: <https://x.com/op7418/status/2120694045299327187>, <https://op7418.github.io/guizang-game-skill/> [M]; skill repo <https://github.com/op7418/guizang-game-skill> [D].
   - **What it is:** a top-down xianxia action game with 5 rigged characters, a combo/dodge/parry/riposte system, a two-phase boss with a cutscene, and voice. It ships as a ~33 MB single HTML file or an 8 MiB mini-app build. It runs on phones [D].
   - **How it was made:**
     - "about 6 hours and 450 million tokens"; the post's 4.5 billion figure was a speech-to-text typo, which the author corrected [M][D];
     - "not one-shot … I let it change many rounds" [M];
     - "I play-tested Mist-Locked Gate 7 times and reported 5 to 10 problems each round … notes were things like 'the movement is stiff' and 'hits feel weak'. The agent turns those into proper terms, looks them up and fixes them" [D].
   - **Three insistences [D]:** "give it reference videos, tell it to research before it builds, and stop it from reinventing tools when a real asset tool is available". And: "Concept image first, then image-to-3D was a different league" than text-to-3D.
   - **Lesson:** the published combat-feel and pitfalls checklists. Section 2 summarises them.

7. **Saltline, by @felixrieseberg (Anthropic), 2026-11-09**
   - Post and play link: <https://x.com/felixrieseberg/status/2119925633564463609> (15k likes), <https://claude.ai/artifact/BGY1SztrAYcJQHSsnHHGmp> [M].
   - **What it is:** a rain-soaked container-port FPS. "one-shot prompts without human feedback … models, sounds, textures. ~$550 at API pricing, ~2.7M output and 445M input tokens, heavily cached. Took 8 hours" [M].
   - **The prompt [M]:** "You know, you should also build me a FPS. Insanely detailed quality pls, something that looks visually like it can keep up with AAA. Make it small in scope (like a tiny level) but otherwise impressive photorealistic graphics" ([reply](https://x.com/felixrieseberg/status/2119927483994907024)).
   - **Replies [M]:**
     - "it runs on my iphone with ultra settings" (@grepmoney, 256 likes);
     - "Smart that it doesn't include any human enemies, as this is where it would show the model weaknesses" (@NilesSankey);
     - a user who tried the same ask got "a similar result … not much different at all from Opus", and another replied that Felix's prompt "looks like a continuation of an existing session and expectations might have already been set" (@yuchen0z).
   - **Lesson:** "Make it small in scope … but otherwise impressive" is the scope rule. A tiny level done to AAA density beats a big one done thin.

8. **Meng To's Dark Souls-like ("Reliquary"), @MengTo, 2026-11-15**
   - Post: <https://x.com/MengTo/status/2121896633848017145> [M].
   - **What it is:** three.js in the browser with no build step. "Fable 5.2 + Opus 5.5 in Claude Code, Seedream 5.0 Pro, Tripo 3D", built in 3 days.
   - **Step 1 [M]:** "One prompt to Fable 5.2, with @anshuc's dream-loop and my workflow-score-to-target and design-action-combat skills. 6 hours and 12 prompts later: a playable level and a boss."
   - **Step 2 [M]:** "Fable 5.2 coordinates side threads on Opus 5.5, one per area: lighting, effects, characters, props, UI, sound. Up to nine at once, each owning its files."
   - **Step 3 [M]:** "Seedream 5.0 Pro draws each concept in a strict A-pose on grey, then Tripo 3D turns it into a GLB. 29 are in the game. They come unrigged, so the agent wrote the rig and animations in code."
   - **Prompts [M]:** "keep working until 8 out of 10"; "Always give me the screenshots before/after, video before/after for animations".
   - **Honest limits [M]:** "The video is a scripted bot … Strict judges still score most of it 5 to 6 out of 10, it takes over 10 seconds to load, and the walk got rejected 4 times". "walk and run took at least 8 tries. maybe bc i was using medium effort". "agents are terrible at sound design rn with synthetic procedural sounds".
   - **Lesson:** run a lead agent with area-owning sub-agents, a score-to-target skill, and before/after video for every animation change.

9. **Meng To's turn-based game, @MengTo, 2026-11-19**
   - Post: <https://x.com/MengTo/status/2123355714693521766> [M].
   - **Method [M]:** "Fable 5.2's first move wasn't code. It generated a fake screenshot of the finished game, then built toward it. A fresh agent scored each round out of 10." Characters came through Hi3D MCP: the agent "uploaded each one → checked the cost first → started all four at once → kept checking until they were done → downloaded each model as a GLB".
   - **Lesson [M]:** "the picture makes the model, not polygons. Flat light, arms out, plain grey." It is now a skill, [game-dev-character-model](https://github.com/mengto/skills/tree/main/agent-skills/game-development/game-dev-character-model). Caveat: the thread is partly a sponsored challenge entry (a "Paid partnership" reply).

10. **Age of Dragon, by M__Houser (via @sorenxet), 2026-11-11**
    - Post: <https://x.com/sorenxet/status/2120623841059738078> [M][2].
    - **What it is:** a 12 × 12 km island with 79 places, 482 Tripo models "Claude rigs … in Blender on one shared skeleton", 80K lines of three.js "written through Tesana", 694 animations, 34 quests, 56 enemies and 20 bosses.
    - **The critique loop:** "25 rounds of screenshots and fixes, 19,347 screenshots in total". 21B+ tokens over 4 days.
    - **Lesson:** one shared skeleton across all creatures. Count critique rounds in the tens.

11. **8848 and Aphelion Station, Perplexity demos via @AravSrinivas, 2026-11-28 and 2026-11-30**
    - Posts: <https://x.com/AravSrinivas/status/2126731322123227495>, <https://x.com/AravSrinivas/status/2127435993674641499> [M].
    - **Method [M]:** "multi-agent effort mode, with Fable 5.2 as orchestrator and Gemini Neon subagents". The Everest survival game cost ~$1,160 and the arena shooter ~$1,240.
    - **Aphelion's effects [M]:** "Neon subagents studied an open-source GLSL shader collection and the weapon effects of shipped shooters, then wrote their own as real-time shaders: volumetric plasma bolts … raymarched fireballs with shockwaves and heat distortion, branching arc lightning, and scorch marks that glow and cool".
    - **Getsumen Express (2026-11-21) [M]:** stations and train built "in Blender with Python scripts", hero props by Tripo and Meshy then cleaned in Blender, terrain and sound procedural, "tested every build in Chrome on a rented cloud GPU", ~$730 on Fable 5.2 xhigh ([post](https://x.com/AravSrinivas/status/2124174082522685820)).
    - **Lesson:** have sub-agents study reference effects from shipped games before writing their own shaders.

12. **The Last Lantern, by @kevin_t_ngo, 2026-12-03**
    - Post: <https://x.com/kevin_t_ngo/status/2128480691809890782> [M]; prompt at <https://github.com/kevintngo/last-lantern/blob/main/PROMPT.md> [D].
    - **What it is:** a 90s-cartoon tower defense. Assets from fal ("$9 for all the audio … $60-100 for the images"), with GPT Image 2.6 for sprites and maps [M].
    - **Prompt highlights [D]:** "LIGHT IS THE STAR", a camera spec, "THE BATTLE MUST BE CONSTANT", and "Nothing passes through anything it should not". The prompt also says "There are other agents working on this: don't look at their work". It is quoted in section 3.
    - **Lesson:** a feel-first prompt that names light, camera, pacing and collision rules in plain words.

13. **HOLLOWCORE, by @kevin_t_ngo, 2026-12-06**
    - Post: <https://x.com/kevin_t_ngo/status/2129620714445844975> (1.1k likes) [M].
    - **What it is:** an anime bullet-hell built with fal and Fable 5.2, open source at <https://github.com/kevintngo/hollowcore>.
    - **Reception [M]:** replies single out "Effects are so good" and "satisfying sound design". Ngo is prolific: Voidlight Depths (164 kB single file), Lumenwake, Reelbound (Unreal 5.9, 4 days, "claude worked overnight").

14. **CRASHTERRA, by @iamchuck504, 2026-12-03**
    - Post and play link: <https://x.com/iamchuck504/status/2128353925380080013>, <https://crashterra.vercel.app> [M].
    - **What it is:** a single-prompt FPS made in 2 h 40 min. "Claude Fable 5.2 as the orchestrator with Opus 5.5 and Astra 6.2 working alongside it". TypeScript plus three.js with no asset files. "The objective was not to make it look realistic but stylized, colorful and fun".
    - **Lesson:** a stylised target is easier to hit in one shot than realism.

15. **Snowdrift, by @ExponentLabs_, 2026-11-30**
    - Post: <https://x.com/ExponentLabs_/status/2127326828301894088> (428k views) [M].
    - **What it is:** a desktop and mobile drift racer.
    - **Lessons stated [M]:**
      - "Claude modelling on its own with Blender didn't work well, it was better to use Tripo to create the base model and have Claude refine";
      - "Claude can synthesise sound … but using ElevenLabs was better";
      - for the sky, Claude's attempts or a panorama didn't fit, and it "needs ChatGPT to generate separate images";
      - "Using Ultracode was a mistake, it just burnt through my usage limit very quickly";
      - mobile controls were "one button to toggle gas, and a 3d model turntable control to steer".

16. **MAAD MAXXING, by @Andrew_Blumson, 2026-11-11**
    - Post and play link: <https://x.com/Andrew_Blumson/status/2120599812512833557>, <https://maad-maxxing.vercel.app/> [M].
    - **What it is:** a three.js plus WebGPU car-combat game, "100% code. No assets", with audio from ElevenLabs.
    - **Method [M]:** "It isn't just the prompt. It's my skill.md that I have built over two years with almost 50,000 words of reference data and lessons learned from previous game builds."
    - **Design [M]:** "must have used the words chaos and chaotic 100 times … the camera switches constantly". It holds a locked 60 fps on an M4 Air and "scales resolution on slower machines".
    - **Lesson:** an accumulated personal skill file is the moat.

17. **Lumenvale, by @sai0xgen, 2026-11-12**
    - Post and play link: <https://x.com/sai0xgen/status/2120758436581589369>, <https://claude.ai/artifact/9bekwKPUpCNDqEfgR8zwQa> [M].
    - **What it is:** an open-world fantasy game with 7 shrines and gliding, one 650 KB file playable on PC and phone. Made in about 4 h with about 70M tokens, "$45". It "rendered all 3,960 trailer frames and composed the soundtrack itself".

18. **CROSSTOWN, by @mattshumer_, 2026-11-10 onward**
    - Post: <https://x.com/mattshumer_/status/2120282133503820150> (7.5k likes, 3.85M views) [M]. Play at <https://nyc.somethingbig.ai/> [2].
    - **What it is:** an open-world New York preview. "Rockstar took 8 years. Fable 5.2 is gonna do it in 7 days." His tricks are in a YouTube video (<https://m.youtube.com/watch?v=M--oC9_5HI8>, not watched).
    - **Critics [M]:** "You still posted a vid with z fight and clipping".
    - **Lesson:** a GTA claim invites close scrutiny. Z-fighting and clipping are the first things critics catch.

19. **Templo do Véu, by @ViktorKav, 2026-12-03**
    - Post: <https://x.com/ViktorKav/status/2128450766751019209> [M]; repo <https://github.com/viktorkav/templo-do-veu> [D].
    - **What it is:** a soulslike built in one day where "Astra 6.2 fez o 3D no Blender, o Sol 6.2 programou em Godot e o Fable 5.2 coordenou" (Astra 6.2 did the 3D in Blender, Sol 6.2 coded it in Godot, and Fable 5.2 coordinated).
    - **Repo [D]:** a builder contract (`docs/CONTRATO.md`) listing the temple layout, character dimensions, combat states, the files each team owed, and the review criteria. The shipped animations are Mixamo captures retargeted to the final rigs.
    - **Lesson:** write a builder contract per front.

20. **The Unity bathtub buggy, by @Stefan_3D_AI, 2026-12-06**
    - Post: <https://x.com/Stefan_3D_AI/status/2129510365717565648> (3.2k likes) [M].
    - **Method [M]:**
      - 17 part references from one concept, with "Moving parts got their own images with the joints visible";
      - the generated tyre "was slightly oval and had a second shell inside. The agent rebuilt the tire and rim from profiles and baked the surface detail into a texture", cutting it from about 48K to 4.8K triangles;
      - "A three.js browser rig tested three tire setups over the same bumps … The curb test measured 1.47 g with a rigid tire and 1.33 g with the final setup".
      - It used about 50% of a weekly Claude Max allowance.
    - **Lesson:** measure feel in numbers (g-forces over a test track), not only by eye.

21. **Glasslight and Cloud Surfing, by @Aurelien_Gz, 2026-12-01 to 2026-12-04**
    - Posts: <https://x.com/Aurelien_Gz/status/2127812013065691228>, <https://x.com/Aurelien_Gz/status/2128890930107208027> [M]; repos [D].
    - **Glasslight [M]:** "filmed the light reflections from my glass of water and it almost recreated it 1:1 in real time".
    - **Cloud Surfing README [D]:** one 723 KB HTML file, WebGL2, phone controls. Volumetric clouds ray-marched through a 120 km world, a weather map, detail chosen per pixel, an empty-space skip pyramid, "rendered at reduced resolution and reprojected over time", sound "synthesised live … that follow your speed, altitude, turns".
    - **Lesson:** filming the real phenomenon and giving it as the reference works for light and caustics. This is directly relevant to storms and steppe skies.

22. **Painted Valley and Oil Paint, via @vibelancer and @BlendiByl, 2026-11-11 and 2026-11-12**
    - Posts: <https://x.com/vibelancer/status/2120926306930209095>, <https://x.com/BlendiByl/status/2120341251178594532> [M][2].
    - **Painted Valley [M]:** "every thing gets 2 colors, lit and shade … far ground gets 0 fine pattern, it would shimmer … mountains: a height map marched once into a strip of paint … a small kuwahara pass … the cloak is real cloth, physics on rapier … alone each trick is mid. together a 2 km valley … look like an animated film background".
    - **Oil Paint [M]:** about 1.5M brush strokes "pinned to a tree, the ground or the character, so nothing swims".
    - **Lesson:** a stylised look made of restraint, with Rapier cloth on the hero.

23. **Other names worth knowing [2]**, from the index and the vibegamer list:
    - Turbo Tails (@petergyang): a kart racer in three prompts, including "Let's make mobile work please";
    - Cayley (@lionel_mora): a flight sim in 8,851 lines;
    - Gilt & Gutter and What the Water Keeps (@kevin_t_ngo): Tripo characters rigged by Fable;
    - Tidewright (@felixrieseberg): a "Painterly" sea toggle;
    - Leonida Springs (@notjazii, 2026-12-08): a GTA-style boating game built in one day with Tripo, Blender and three.js.
    - Sources: [vibegamer 3D list](https://vibegamer.io/blog/claude-fable-5-2-3d-games), [index](https://github.com/fengyiqicoder/awesome-fable-5.2).

#### Exposed as fake or doubtful

- **@imantiai's "tropical island FPS" (2026-11-10):** the author later wrote
  "Alright, I'll come clean. This wasn't actually created by Fable 5.2 … It
  was GPT 6.7 Astra", then called it an "Engagement experiment". The replies
  identify the footage as Crysis
  ([post](https://x.com/imantiai/status/2119979537320534135) [M]). Its
  "telemetry stats" are invented.
- **@0xDeliriumm's solarpunk city (2026-12-11):** see owner-named example A.

### Inferences

- **Quality comes from the loop, not the model.** The high-quality projects share a target image, a separate judge, and human play notes:
  - Saltline is the only celebrated zero-feedback build, and its own replies question how the prompt was set up.
  - Every gameplay-heavy hit (Orrow, Mist-Locked Gate, Meng To, Neon Coast, the Unreal MMORPG) depended on a human playing and naming feel problems.
- **Pure code in three.js versus Blender:**
  - The most polished playable three.js work keeps world, light, water, wind and effects in code.
  - It brings in a small number of hero meshes: from image-to-3D (Tripo, Meshy, Hi3D), or from Blender scripts written by the agent (rewind02, Getsumen, theparuchh).
  - For our horses, eagle and rider, the evidence favours code-built or Blender-scripted rigs with strong secondary motion over hand-placed joints.
- **Offline films are a different product:** the castle, sculpt and Starry Night are offline Blender renders at 16–20 s per frame. They show taste and modelling ability, but not real-time budgets on an iPhone.

### Gaps

- I did not open the live builds of Orrow, BLIGHT, Neon Coast or Lumenvale,
  and I measured nothing about their frame rate on phones.
- xikhar's breakdown video, Matt Shumer's "tricks" video, Stefan's Gemini
  comparison video, and ViktorKav's YouTube process video were not watched.
- PSDWizzard's two-part tutorial is an X article
  (<https://x.com/i/article/2131129165805924352>) whose body the mirror did
  not return.
- The Higgsfield write-ups of Sunwarden and Skyfire returned metadata only.
  The details given for them in search snippets (896 m of terrain, 19 sites,
  a home-written post-processing pipeline) are unverified.
- No Reddit or Hacker News thread was found that critically benchmarks Fable
  5.2 game output. The search returned aggregators only.

---

## 2. What separates a "wow" result from generic AI output? (weighted to gameplay and feel)

### Takeaway

Builders name the same separators again and again:
- a picture or video target before code;
- a judge that sees only renders or recordings;
- scope kept small but dense;
- light treated as the subject;
- secondary motion and weight in animation;
- sound picked by a human from variations, or made with a real tool;
- many rounds of human play notes about feel: camera, hit-stop, pacing,
  traversal, doors that go nowhere.

The top gameplay lesson comes from Orrow and Mist-Locked Gate. Feel and
coherence come from a person playing and naming problems in plain words, which
the agent then turns into technique.

### Cited Findings

**Look and art direction**
- **Picture first:**
  - "the picture makes the model, not polygons. Flat light, arms out, plain grey" ([MengTo](https://x.com/MengTo/status/2123355801620546000)) [M];
  - "Concept image first, then image-to-3D was a different league" ([Guizang README](https://github.com/op7418/guizang-game-skill)) [D];
  - "I start with 1-3 references" ([xikhar](https://x.com/xikhar/status/2127485802242584595)) [M].
- **Target screenshot, not concept art:** the dream-loop skill says "avoid using words like 'concept art' … prompt the image model for a real in-engine screenshot of the target. Not a cinematic shot, photo, painting" ([dream-loop SKILL.md](https://github.com/achimala/dream-loop)) [D].
- **Steal technique from the best:** "Have the agent read through them and ask: 'What makes these look so good? break down the techniques'" ([RasterRain](https://x.com/RasterRain/status/2127680290273603988)) [M]. The Aphelion sub-agents "studied an open-source GLSL shader collection and the weapon effects of shipped shooters" ([AravSrinivas](https://x.com/AravSrinivas/status/2127435993674641499)) [M].
- **Restraint and palette:** "a painted background reads as paint because of what is left out … every thing gets 2 colors, lit and shade … far ground gets 0 fine pattern, it would shimmer" ([vibelancer](https://x.com/vibelancer/status/2120926306930209095)) [M]. And "if the models are code, keep one style rulebook: palette, roof pitch, wall thickness" ([rewind02](https://x.com/rewind02/status/2126660672012394782)) [M].
- **Light as the subject:** "LIGHT IS THE STAR … only a handful cast real shadows at any time … flashes come from a small reused pool of lights" ([Last Lantern PROMPT.md](https://github.com/kevintngo/last-lantern/blob/main/PROMPT.md)) [D]. Two warnings about over-bright light:
  - "one light is WAY too glaring" ([castle PROMPT.md](https://github.com/Leonxlnx/castle-cinematic)) [D];
  - "Effects all white: bloom overexposed, lower the colour peak" (Guizang `references/pitfalls.md`, translated) [D].
- **Colour space:** sRGB hex pasted into a linear shader washes out under tone mapping ([reply to rewind02](https://x.com/rewind02/status/2127009358349206001)) [M].

**Animation and life**
- **Walk cycles are the slowest thing to get right:**
  - "by far the walking and running. took too many prompts"; "walk and run took at least 8 tries. maybe bc i was using medium effort" ([MengTo](https://x.com/MengTo/status/2121898061970706465)) [M];
  - the field guide's tip from Loktar: "ask it to use skeletal animation, then have it analyze the walk cycle frame by frame until it decides the motion is right" ([cryptowluha](https://x.com/cryptowluha/status/2120486770869514741)) [M][2].
- **Weight [D]:** "a move has at least five key poses: wind-up → a held charge (a little deeper than the wind-up, held about 0.08 s) → a fast swing (quartic ease-out) → follow-through overshoot → back to idle. A move with only wind-up, swing, return looks stiff." Also: "Do not guess joint angles. Write poses in character space … hand targets, sword direction, foot placement … two-bone solves". Also: "Wide sleeves, long hair and capes moving rigidly with the bones look dead … add spring bones." (Guizang `references/characters-animation.md`, translated.)
- **Secondary motion and personality:**
  - theparuchh's robots have "11 spring tentacles … that lag behind every move", "a green mohawk on spring physics" ([1](https://x.com/theparuchh/status/2130341255855145078), [2](https://x.com/theparuchh/status/2130008188032286838)) [M];
  - "It also picked the moves to fit his personality" ([theparuchh](https://x.com/theparuchh/status/2131418367424696653)) [M].

**Gameplay feel, camera and combat**

Guizang `references/combat-feel.md`, translated [D]:
- **Hit-stop:** "Hit-stop per character, not global: attacker and target each freeze a few frames (light about 0.06–0.09 s, heavy about 0.10–0.13 s) … global slow-down makes the whole fight sticky". "Buffer input during hit-stop".
- **Fights:** "Few, tough enemies: three or four per wave, able to take four or five hits … Only one melee attacker at a time; the rest circle outside". "Dodge has top priority: it can cancel attacks, casting, guard, potions, and cuts hit-stop". "Attack magnetism: on swing pick the nearest enemy near the aim line … slide to just-in-reach".
- **Camera:** "Lock the zoom range narrow (e.g. 0.95–1.3×) … leash the focus: at most 3–4 m from the hero … mouse pull on the camera very small … camera height = max(camera, terrain) every frame … tall objects between camera and hero fade out".
- **Getting stuck:** "a full-map scan test: sample a grid, push in eight directions for dozens of frames, then check you can leave from where it stopped". This is directly relevant to recent "never stuck" fixes.

Meng To's design-action-combat skill [D]:
- "Treat combat as explicit state machines with visible, testable timing … For each … action, define: startup, active window, recovery, cancellation rules, resource cost, contact shape, damage/posture outcome, cooldown, and feedback."
- "Keep visuals downstream of resolved simulation events."

Pacing and reactivity:
- "THE BATTLE MUST BE CONSTANT … never a long stretch of an empty road" ([Last Lantern](https://github.com/kevintngo/last-lantern/blob/main/PROMPT.md)) [D].
- "Everything on the street can be smashed or sent flying. Make smashing through stuff feel satisfying" ([RasterRain](https://x.com/RasterRain/status/2127680832383135847)) [M].
- "think chaotic and adrenaline like playing Flappy Bird" ([Andrew_Blumson](https://x.com/Andrew_Blumson/status/2120623137369018823)) [M].

**World coherence (what MMO feel means)**
- Orrow's turn from "a world of dioramas" to "a place" came from three questions: "what single world could hold all of them"; "who lives here … who is the player"; and a travel rule, "nothing here should carry you. things are already going somewhere, and you can go with them" ([jsnnsa](https://x.com/jsnnsa/status/2128957518655180985)) [M].
- An MMO prototype's rule: "whatever you don't give feedback on stays weak" ([rewind02, MMORPG post](https://x.com/rewind02/status/2126708438008758615)) [M].

**Sound**
- "agents are terrible at sound design rn with synthetic procedural sounds" ([MengTo](https://x.com/MengTo/status/2121901329803362378)) [M].
- "The agent can't judge how things sound … make 10 variations from parameters. I'll pick" ([RasterRain](https://x.com/RasterRain/status/2127680952872874435)) [M].
- "using ElevenLabs was better" ([ExponentLabs_](https://x.com/ExponentLabs_/status/2127326833498820615)) [M].
- "DO NOT CREATE SOUNDS YOURSELF" ([castle prompt](https://github.com/Leonxlnx/castle-cinematic)) [D].
- The counter-case: earshot, a sound-design skill ([repo](https://github.com/Leonxlnx/earshot)), was used by Meng To. Positive examples are HOLLOWCORE's "satisfying sound design" (reply) and Cloud Surfing's speed- and altitude-driven synthesis ([README](https://github.com/Aureliengmz/cloud-surfing)) [D].

**Scope and iteration count**
- Scope: "Make it small in scope (like a tiny level)" ([Felix](https://x.com/felixrieseberg/status/2119927483994907024)) [M]. And "one feature at a time, tested in the game, before the next one exists" ([sorenxet quoting afterthewinddev](https://x.com/sorenxet/status/2120514197674975640)) [M][2].
- Iteration counts reported:
  - Typhoon port: 23 rounds (prior capture);
  - Age of Dragon: 25 rounds and 19,347 screenshots ([sorenxet](https://x.com/sorenxet/status/2120623841059738078)) [M][2];
  - Guizang: 7 play-tests with 5–10 notes each [D];
  - Meng To: 12 prompts to playable, then 3 days [M];
  - Orrow: 302 messages plus about 12 dictated notes of 30–45 minutes [M].

### Inferences

Ranked cross-cutting lessons, with the count of independent posts or repos
(distinct authors) that support each:

1. **A human plays each build and names feel problems in plain words; the agent converts them into technique (9).** Sources: Orrow; Mist-Locked Gate; Meng To; Neon Coast; the rewind02/Stefan MMORPG; the castle follow-ups; Snowdrift; afterthewinddev's one-feature rule; the Unity buggy test track. This is the main lever on the "beyond graphics" gap.
2. **A blind or fresh-context judge that sees only renders or recordings, scores against a rubric, and loops to a numeric bar (8).** Sources: Abyssal Garden; dream-loop; Meng To's workflow-score-to-target; the Golden Line and Typhoon port (prior capture); Age of Dragon; the Ruinnation review ([2](https://www.ruinnation.com/ai/17121-claude-fable-5-2-review-tests-cost-benchmarks)); the rewind02 MMORPG's Astra reviewer.
3. **A target image or video before code: a generated "in-engine screenshot", real photos, or filmed reference (8).** Sources: Meng To ×2; xikhar; dream-loop; Glasslight; rewind02's beach; the castle; Stefan's sculpt; Orrow's Midjourney pile.
4. **A lead agent orchestrates parallel sub-agents that each own an area or files (8).** Sources: Meng To (up to 9); the castle modules; Orrow (281 in one workflow); Perplexity Fable + Neon; CRASHTERRA; the Unreal MMORPG; Templo do Véu; LexnLin's launch world ([2119880654858977333](https://x.com/LexnLin/status/2119880654858977333)).
5. **Hero assets from an image followed by image-to-3D or Blender-by-code; rigging and animation by the agent in code; world, light and effects procedural (8).** Sources: Meng To; Guizang; BLIGHT; Getsumen; Gilt & Gutter; Snowdrift; rewind02's beach; Age of Dragon. Pure-code counter-examples: Abyssal Garden, Saltline, CRASHTERRA, theparuchh.
6. **Small scope with AAA density (5).** Sources: Felix; Guizang (one area, one encounter, one boss); Meng To (one level and a boss); afterthewinddev; Abyssal Garden's bounded world.
7. **Sound needs a human ear or a real tool; agents cannot judge audio (5).** Sources: Meng To; RasterRain; ExponentLabs_; the castle prompt; earshot as the attempted fix.
8. **Light is the subject, with a limited shadow budget and pooled flashes; watch for over-bright light (4).** Sources: Last Lantern; castle; Guizang pitfalls; rewind02's night version.
9. **Animation weight: five-pose attacks, frame-by-frame walk review, spring secondary motion, personality-driven acting (4).** Sources: Guizang; Loktar via the field guide; theparuchh; Meng To's walk rejections.
10. **Adaptive quality and mobile paths built in from day one (5).** Sources: Abyssal Garden (tunes behind the menu, steps down after a crash); MAAD MAXXING (resolution scaling); Cloud Surfing (phone stick); Snowdrift (one-button gas); Guizang (touch stick, mini-app build). BLIGHT is the counter-example ("you'd need a decent system").
11. **A long personal skill file is the real moat (4).** Sources: Andrew_Blumson's 50,000-word skill.md; Guizang's skill; Meng To's skill library; xikhar's pixelcore and papercraft skills.
12. **World coherence: lore, who lives here, travel rules, nothing "carries" you (1 strong source).** Orrow. Weak evidence, but it bears most directly on "MMO feel".

### Gaps

- No post gives a measured before/after on gameplay feel, for example
  play-test scores, that isolates which feel fix moved a reviewer's score.
- Nobody shown here built a mounted-animal locomotion system such as a
  horse, or a flying creature under player control. The closest are the
  buggy suspension tests and generated-video-to-procedural motion
  (xikhar).

---

## 3. Prompts, skills, CLAUDE.md rules and harness tricks shared verbatim

### Takeaway

The most reusable verbatim artefacts are:
- the Abyssal Garden prompt (ranked priorities, numeric gates, a render-only critic, a done-when line);
- the dream-loop judge prompt and its exit and stall rules;
- Meng To's score-to-target skill;
- the Last Lantern feel-first prompt;
- the castle prompt's resource and limit rules.

All are public. Read-direct copies are quoted below.

### Cited Findings

- **Abyssal Garden `prompt.txt`, verbatim** ([repo](https://github.com/Noniv/abyssal-garden)) [D]:
  - "PRIORITIES (in this order when they conflict) 1. Visual quality 2. Stable frame pacing at the target spec 3. Small bundle size"
  - "Zero per-frame JS allocations (no GC stutter). Preallocate all buffers."
  - "2560×1440 at full resolution. GPU frame time ≤ 11 ms average, no frame > 16.7 ms during a scripted 60 s fly-through."
  - "World: bounded, but the boundaries can't be visible from the starting area"
  - "VERIFICATION - Visual critic: a separate subagent that sees ONLY the your renders, never your code or reasoning. Give it 6 fixed camera poses, rendered at 2560×1440 in GPU-accelerated Chrome, plus a short recording of the fly-through to catch shimmer, aliasing, popping and banding. It returns prioritized, concrete defects. Iterate until it reports nothing above 'minor'. - Performance: GPU timestamp queries plus a frame-time log from the scripted fly-through. Report average, 99th percentile and max."
  - "DONE WHEN: both verification gates pass. Deliver index.html, the bundle size, the perf report and the critic's final review."
- **dream-loop judge prompt (Pro workflow), verbatim excerpts** ([repo](https://github.com/achimala/dream-loop)) [D]:
  - "Composition (0-3) … Lighting (0-3) … Materials (0-3): … Ensure assets don't look blocky, plasticky, smooth, or fake … Details (0-1)"
  - "Avoid non-actionable feedback like 'This tree looks fake.' You need to name exactly what's giving that impression and how the agent should fix it."
  - "If the product regressed, it should score worse."
  - Exit rule: "score >= 8 and target FPS acceptable: done!"
  - Stall rule: "Stall approaching: the best score hasn't improved by a full point in 2 rounds, or the judge has named the same gap 2 times in a row. Stop making incremental tweaks. Step back and rethink the entire approach … Stalled: … Stop and ask the user".
  - Time budget: "Don't degrade visual fidelity to hit the time budget."
  - Assets: "Do not just make procedural assets out of laziness".
- **workflow-score-to-target, verbatim excerpts** ([MengTo/Skills](https://github.com/MengTo/Skills/tree/main/agent-skills/workflow/workflow-score-to-target)) [D]:
  - "Score them one by one, never as one blob."
  - "Name the benchmark the user judges against … A 7 means nothing without one."
  - "A bar the user sets once is a standing rule for that kind of work. Record it where future work will see it".
  - "break each item into 3–5 criteria, 0–2 points each … foot slide under 10% of travel speed"
  - "Score from renders, recordings or measurements of the actual thing, never from the code … Hand the captures to a fresh subagent that didn't do the work … Use two blind judges per item if you can, and take the lower score"
  - "Never round up to reach the bar."
  - "Fix the lowest items first".
- **Meng To's short steering prompts** ([thread](https://x.com/MengTo/status/2121896842300686560)) [M]:
  - "keep working until 8 out of 10"
  - "Always give me the screenshots before/after, video before/after for animations"
  - UI prompts: "Give me a UI concept for the bottom bars as well, for the entire UI of the game" / "Build it" / "use more border gradients/uneven/shadowy/noisy" / "generate transparent pngs for these icons" ([thread](https://x.com/MengTo/status/2121896773111456024)) [M].
- **Last Lantern `PROMPT.md`, verbatim excerpts** ([repo](https://github.com/kevintngo/last-lantern/blob/main/PROMPT.md)) [D]:
  - "Research the best tower defense games and base our game on those exact mechanics, but with our theme."
  - "The camera … eases smoothly toward the heaviest fighting, with a gentle push-in for a boss and a small shake on explosions; it never jumps or hunts back and forth."
  - "The overall vibe is dark, but never so dark that you cannot see"
  - "Do not use bright saturated colours, glossy plastic materials, a clean modern look"
  - "Nothing passes through anything it should not"
  - "easy to read on a phone … run smoothly at 60 fps and start with zero console errors"
  - "There are other agents working on this: don't look at their work, and don't look at other work on our computer."
- **Castle prompt rules, translated by the author** ([PROMPT.md](https://github.com/Leonxlnx/castle-cinematic)) [D]:
  - "1. watch CPU, GPU and RAM. my laptop must not crash"
  - "2. watch your limits … do work that uses ~99% of the 5h limit or less, not more"
  - "3. use yourself and then subagents. NO heavy workflows because that breaks rule 2 … Fable 5.2 medium-xhigh or Opus 5.5 medium-xhigh subagents"
  - "you should finish everything without asking questions".
  - Harness guard in the repo: `tools/bl.ps1` "runs Blender at most twice in parallel and refuses to start when free RAM is under 7 GB".
- **Neon Coast step prompts** ([thread](https://x.com/RasterRain/status/2127680477699998103)) [M]:
  - "Big shapes first, then materials, then details. Give me 2-4 options for any look decision. Screenshot each step and wait for my OK."
  - "When done, record a video or GIF to self-test. Keep refining until it looks good enough."
  - "For every sound effect, make 10 variations from parameters. I'll pick."
  - "Tune it so that the player must finish 3 big laps as fast as possible while cops are chasing."
- **Felix's Saltline prompt:** quoted in section 1 ([reply](https://x.com/felixrieseberg/status/2119927483994907024)) [M]. Felix: "the age of prompt engineering is basically over".
- **Bar-setting lines:**
  - "take your time, this needs to be a visual and audio masterpiece" ([rewind02](https://x.com/rewind02/status/2131411647537283223)) [M];
  - "be ambitious" / "don't constrain yourself with compute", suggested in reply to people who could not reproduce Saltline ([@yuchen0z](https://x.com/yuchen0z/status/2120023835600634361)) [M].
- **Prompting advice relayed in the field guide** ([cryptowluha](https://x.com/cryptowluha/status/2120486770869514741)) [M][2]:
  - "Don't ask Fable 5.2 to 'optimize my prompt'. Ask it to write a task brief you could hand directly to an engineer" (credited to Voxyz);
  - "Anthropic's docs even warn that prompts written for older models tend to be too prescriptive for this one";
  - "Fable 5.2 for planning, Opus 5.5 for execution" (credited to Matt Shumer);
  - "Peter Gostev let Fable 5.2 run overnight at Max effort on a Roman city … the bill was $2,618".
- **Guizang skill: process rules, translated** ([pitfalls.md](https://github.com/op7418/guizang-game-skill)) [D]:
  - "User provided generation tools but you didn't use them and assembled assets yourself → whole version thrown out."
  - "Started without looking at the references → whole version thrown out."
  - "Said 'done' without actually looking → user finds the problem on opening, trust drops."
  - Testing: "the tab doesn't render when hidden, use a manual frame-step hook"; "after frame-stepping a screenshot is sometimes stale, trust the state values".
  - Inputs: "When a direction key is pressed, remove its opposite from the held set; clear the set when any modifier is pressed or released or the window blurs or refocuses … do NOT count Shift".
- **Repo conventions [D]:**
  - Meng To's `CLAUDE.md` in his skills repo: "Keep docs procedural: checklists, recipes, pitfalls, workflows … Prefer constraints and defaults (durations, spacing, hierarchy)." ([CLAUDE.md](https://github.com/MengTo/Skills/blob/main/CLAUDE.md)).
  - Guizang's "self-test tooling goes in on day one": frame stepping, URL flags that jump to a stage, an F3 diagnostics panel ([README](https://github.com/op7418/guizang-game-skill)).

### Inferences

- The strongest pattern is a prompt that declares verification gates, not
  techniques: the Abyssal Garden prompt's "DONE WHEN". Pair it with the
  dream-loop stall rule, so the agent changes approach instead of nudging
  values when a score plateaus.
- Every public game skill (Guizang, Meng To, earshot, dream-loop) puts its
  value in pitfalls and timing numbers, not in style adjectives.

### Gaps

- MengTo's `design-action-combat` was read. I did not read his
  `build-mobile-threejs-games`, `build-game-camera-controls`,
  `optimize-threejs-games`, `test-playable-web-games` or `tune-enemy-ai`
  skills (paths are in the repo tree).
- Andrew Blumson's 50,000-word skill.md is private.

---

## 4. What Fable 5.2 is unusually good or bad at for game work

### Takeaway

**Praised for:**
- long autonomous runs (8 h, overnight, days);
- orchestrating many sub-agents;
- planning prompts for asset tools;
- rigging and animating unrigged meshes in code;
- Blender-by-Python modelling of hard-surface or mechanical things;
- recreating physical light from filmed references;
- packing and optimising builds;
- story coherence.

**Criticised for:**
- walk and run cycles;
- sound design;
- organic modelling from scratch;
- generic or "slop" art without a strong reference;
- over-bright light;
- cost and limits;
- results that only look AAA in a curated video.

A same-day comparison claims GPT-6.3 Astra now beats Fable 5.2 at 3D and game
dev, at under half the cost.

### Cited Findings

**Good at**
- **Long autonomous runs:** 8 h with no feedback ([Felix](https://x.com/felixrieseberg/status/2119925633564463609)) [M]; "builds outward for days, overnight, while i slept" ([Orrow](https://x.com/jsnnsa/status/2128957518655180985)) [M]; "claude worked overnight on those days too" ([kevin_t_ngo](https://x.com/kevin_t_ngo/status/2128357017987498351)) [M].
- **Orchestration:** Fable leads, with Opus, Neon or Astra as workers (Meng To, the Perplexity games, CRASHTERRA, Templo do Véu, the castle; links in section 1) [M][D]. "Fable gives the orders, Gemini does the shooting" (reply to Aravind) [M].
- **Planning asset generation:** "it's good at planning the prompts" ([MengTo](https://x.com/MengTo/status/2123365140246757858)) [M]. Through the Hi3D MCP it "checked the cost first → started all four at once" [M].
- **Rigging and animating from code:**
  - "They come unrigged, so the agent wrote the rig and animations in code" ([MengTo](https://x.com/MengTo/status/2121896705679638593)) [M];
  - "Fable automatically generated the rigging-related animations on its own" ([@arrakis_ai, Fable 5, earlier](https://x.com/arrakis_ai/status/2065364457837228377)) [2];
  - BLIGHT characters rigged in Blender [M].
- **Blender by code:**
  - 567-part and 276-part robots in 31–43 min ([theparuchh](https://x.com/theparuchh/status/2130341255855145078)) [M];
  - a 9k-line castle [D];
  - a 32,139-stroke sculpt [M].
  - Matthew Berman, as relayed: "the most capable model they've used for 3D, especially at controlling Unreal Engine and Blender" ([field guide](https://x.com/cryptowluha/status/2120486770869514741)) [2].
- **Physical light:** "almost recreated it 1:1 in real time" ([Aurelien_Gz](https://x.com/Aurelien_Gz/status/2127812013065691228)) [M].
- **Optimisation and packing:** "All the raw assets may total 100+ MB; it squeezed them to 30 MB without much quality loss" ([op7418](https://x.com/op7418/status/2120694594409312403), translated) [M].
- **Coherence and naming:** "claude went back through every room first, and came back with this: 'they've all been telling one story already'" ([Orrow](https://x.com/jsnnsa/status/2128957518655180985)) [M].
- **Speed compared with Opus:** on the same Cathedral of Ice prompt, Fable took 1h57m and $81.10, Opus 5.5 took 3h11m and $45.97 ([EnvolDev](https://x.com/EnvolDev/status/2119907318729245180)) [M].

**Bad at, or caveats**
- **Locomotion:** "walk and run took at least 8 tries" ([MengTo](https://x.com/MengTo/status/2121899063897641049)) [M]. An Opus user notes "every model gets imported backwards, or floating in the air", and after trying Fable: "Same issues, same quality" ([@W0lfByteStudios](https://x.com/W0lfByteStudios/status/2120018367083897220)) [M].
- **Sound:** quotes in section 2 (Meng To, RasterRain, ExponentLabs_, the castle) [M][D].
- **Organic modelling from scratch:** "Claude modelling on its own with Blender didn't work well" ([ExponentLabs_](https://x.com/ExponentLabs_/status/2127326833498820615)) [M]. "I first let the agent generate models straight from text and they were poor" (Guizang README) [D]. "this would take forever with just procedural code" ([MengTo](https://x.com/MengTo/status/2123372782297981349)) [M].
- **Strict scores stay mid:** "Strict judges still score most of it 5 to 6 out of 10" ([MengTo](https://x.com/MengTo/status/2121896852497039431)) [M]. BLIGHT replies: "this has to be a parody" ([xikhar](https://x.com/xikhar/status/2130128573747036616)) [M]. "maybe i can have fable grade it to not look so gpt-ish" ([kevin_t_ngo](https://x.com/kevin_t_ngo/status/2128496091230564791)) [M]. "It doesn't really look good (or real) tho" (reply on Glasslight) [M].
- **Art details:** z-fighting and clipping in CROSSTOWN (reply) [M]; over-bright lights (castle) [D]; blown bloom (Guizang) [D].
- **Cost and limits:**
  - "Fable burns through limits much faster" (BUNKER, prior capture);
  - "Using Ultracode was a mistake … by default Claude doesn't switch to lower cost models like Opus 5.5 for simpler tasks" ([ExponentLabs_](https://x.com/ExponentLabs_/status/2127326833498820615)) [M];
  - "multi agent runs burn tokens fast because every parallel worker keeps reading the same game files" (reply to the 8848 post) [M];
  - reported costs run from $45 (Lumenvale) and $170 (Neon Coast) through $550 (Saltline) and about $1,000 (BLIGHT) to $1,160–1,240 (Perplexity) and $2,618 (Gostev) [M][2].
- **Competition, as of 2026-12-12:** Stefan_3D_AI on GPT-6.3 Astra: "In my tests it's now better than Fable 5.2 at 3D and game dev", at 51 min and $15.86 against 91 min and $39.50 ([post](https://x.com/Stefan_3D_AI/status/2131711904339157296)) [M]. One tester and one test. Earlier, the same author found Fable clearly ahead of Gemini 4 Neon on quality ([post](https://x.com/Stefan_3D_AI/status/2129221676827283935)) [M].

### Inferences

- For this project, Fable 5.2 fits as the lead and planner that owns the
  loop, the judge rubric and the integration. Cheaper models can do bulk
  edits. Locomotion and sound are the two places to budget extra rounds and
  human review.
- **Horses (inferred):** the evidence points to building gaits from reference
  video, procedurally. Gaits should be checked by frame-by-frame numeric
  probes (foot height, slide) and judged on recordings, not stills.

### Gaps

- I found no systematic three.js-community evaluation of Fable's shader
  correctness, and no iPhone Safari performance data for any featured build
  beyond one reply ("runs on my iphone with ultra settings" on Saltline).
- Mythos 5.2 appears in no game post. It goes only to vetted organisations
  ([pasqualepillitteri](https://pasqualepillitteri.it/en/news/34182/anthropic-opens-mythos-5-2-to-individuals-with)) [2],
  so it has no separate game-building evidence.

---

## 5. Which accounts post the most useful craft

### Takeaway

The most useful accounts for method are:
- @MengTo: skills, process threads and honest scores;
- @op7418: an open skill full of combat and pitfall detail;
- @xikhar: reference-to-procedural, and the pixelcore and papercraft skills;
- @kevin_t_ngo: open repos with their prompts;
- @Stefan_3D_AI and @theparuchh: Blender and agent pipelines with costs;
- @rewind02: step-by-step workflows;
- @jsnnsa: large-scale direction;
- @Aurelien_Gz: open-sourced rendering experiments.

### Cited Findings

One line each, all [M] unless marked:
- **@MengTo:** ships playable three.js games with full threads, prompts, strict-judge scores, and a large public skills repo ([Skills](https://github.com/MengTo/Skills) [D]).
- **@op7418 (Guizang):** a Chinese creator whose AGPL game skill holds combat-feel, animation, pitfalls and packaging notes ([repo](https://github.com/op7418/guizang-game-skill) [D]).
- **@xikhar:** Emberwick and BLIGHT. Uses fal MCP references then procedural rebuild; the papercraft skill is used by others ([papercraft](https://github.com/xikhar/papercraft), via [ofilipeflores](https://x.com/ofilipeflores/status/2126690948092436543)).
- **@kevin_t_ngo:** very prolific (fal plus Fable); open-sources games with `PROMPT.md` (Last Lantern, HOLLOWCORE, Voidlight).
- **@Stefan_3D_AI:** Blender, Unity and Unreal agent pipelines with exact times, credits and model comparisons. Credited developer of the Unreal MMORPG.
- **@theparuchh:** code-built Blender robots with IK, springs and synthesized sound; cost and token comparisons; the forma MCP.
- **@rewind02:** numbered step-by-step workflows (beach, MMORPG, Byzantine builder, world turtle); good one-line rules.
- **@LexnLin (Leon Lin):** the castle and launch-day world; author of the earshot sound skill ([earshot](https://github.com/Leonxlnx/earshot) [D]).
- **@jsnnsa:** Orrow and Spawn. Large-scale agent direction and an essay on taste.
- **@Aurelien_Gz:** Glasslight and Cloud Surfing, open source with detailed READMEs [D].
- **@achimala / @anshuc:** dream-loop, the target-image plus judge skill [D].
- **@felixrieseberg:** Anthropic engineer; Saltline, Tidewright and The Clockmaker's Heart as Claude artifacts.
- **@AravSrinivas:** posts Perplexity Fable-orchestrated games with costs.
- **@RasterRain / @IndieRoom_:** the Neon Coast six-step thread. The same post id resolves to @RasterRain in the mirror and to @IndieRoom_ in the index, possibly a rename.
- **@Andrew_Blumson:** three.js plus WebGPU arcade games; the skill.md-as-moat argument.
- **@prasenx:** Golden Line (prior capture), Sky Islands (open source, under 100 KB), Firefly Jar.
- **@BlendiByl:** Oil Paint, Small Magic, KICKOFF; open source on patch.gg [2].
- **@vibelancer:** breaks down other people's open-source demos into numbered tricks (Painted Valley).
- **@cryptowluha:** the Fable 5.2 field guide, a round-up of launch-week methods and costs.
- **@sorenxet:** an aggregator. Useful method summaries (Age of Dragon, afterthewinddev), but second-hand.
- **@iamchuck504, @ExponentLabs_, @sai0xgen, @ViktorKav:** single strong projects with candid method notes.
- **@PSDWizzard:** hard-surface modelling and retopology with Fable, plus agentic texturing with fal Patina. A tutorial article came out 2026-12-10.
- **Prior-capture accounts** (see `docs/reference/x-demos.md`): @Ainthropos, @gokayfem, @vladkrutenyuk, @apekshik, @scottstts, @KaladinOG, @synthwavedd, @Izkimar.
- **Treat with caution:** @0xDeliriumm (likely AI video) and @imantiai (admitted fake). Aggregators such as @minchoi, @VaibhavSisinty, @RoundtableSpace and @Arcane_Aii re-post others' work with hype; use them only to discover posts.

### Inferences

- To see new method first, watch these accounts and the daily-updated
  [awesome-fable-5.2 index](https://github.com/fengyiqicoder/awesome-fable-5.2):
  @MengTo, @op7418, @xikhar, @kevin_t_ngo, @Stefan_3D_AI, @theparuchh,
  @rewind02 and @jsnnsa.

### Gaps

- I found no posts by the well-known three.js core or WebGPU developers
  commenting on Fable 5.2 game output. A targeted search returned only
  hobbyist and aggregator content.
