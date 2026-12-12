# Blender driven by AI agents: the @theparuchh method, good practice, and what to build in Blender for the steppe zone

Research date: 2026-12-12. Evidence labels used on every claim:
- **[direct]**: read directly from the post or page
- **[mirror]**: read through the api.fxtwitter.com JSON mirror of X (it returns the post text, replies and media URLs; x.com itself was not fetched)
- **[image]**: seen by me in frames pulled from the post's video (ffmpeg stills, kept in scratch only)
- **[inferred]**: my own reasoning from the evidence

Mirror URLs: a single post is `https://api.fxtwitter.com/2/conversation/<id>` (the post plus its replies). The timeline is `https://api.fxtwitter.com/2/profile/theparuchh/statuses`, which went back to 2026-11-10 (60 entries) before the cursor ran out. xcancel.com is suspended and nitter.net is offline. The syndication endpoint returned "Rate limit exceeded".

---

## 1. What the two posts show and say, and how @theparuchh gets good results cheaply

### Takeaway
He does not ask Fable to "make a model". There are two routes, chosen by subject:
- **Hard-surface subjects (the robots):** built entirely in Blender Python from one picture. They are hundreds of rigid parts parented to bones, so there is no skin deformation to get wrong.
- **Organic characters (Tam):** the body is a generated mesh, from Tripo on his own account of his pipeline. Claude measures the joints on that mesh, builds a skeleton coloured by body part, weights it, and writes every clip as a Python script.

Two things make it work:
- An "animator subagent" whose rulebook is built from past mistakes.
- Numeric frame-by-frame checks that run before he looks at anything, plus subagents that keep the main context small.

His "cheap" dollar figures are partly a share of a flat subscription, not metered API spend, and some of them cannot be reconciled with any per-token price (see Gaps).

### Cited findings: post 1 (Tam, 2026-12-11)
URL: https://x.com/theparuchh/status/2131418367424696653 (mirror: https://api.fxtwitter.com/2/conversation/2131418367424696653)

- **Full text [mirror]:** "3D animation with Claude Fable 5.2 high, in one prompt, for just $1.50 / Fable didn't just animate him. It also picked the moves to fit his personality. All I gave it were the reference images and who he is / One hour of work, and to me the result looks like it's worth hundreds of dollars / What do you think of Tam, the little thief?"
- **Video and stats [mirror]:** one video, 32.6 s, 1920x1080. 742 views and 21 likes when read.
- **Replies [mirror]:** there are five. None reveal anything about the method. His only substantive reply is "and easy )".
- **What the video shows [image]:**
  - **Blender version:** 5.2.2, read from the status bar.
  - **Outliner:** reference image planes `REF_Tam_front`, `REF_Tam_side`, `REF_Tam_back` and `REF_Tam_3-4` stand around a textured T-pose mesh. There are lights `Key_build`, `Fill_build` and `Rim_build`, and a `Floor_build`.
  - **Mesh:** a dense, triangulated mesh with a baked colour texture. That looks like image-to-3D output, not hand topology [inferred].
- **Rigging sequence [image]:**
  - Joint-marker objects named in Mixamo style (`J_Head`, `J_Hips`, `J_Jaw`, `J_LeftArm`, `J_LeftFoot`...) are placed on the mesh.
  - Next, an armature `Tam_Rig` is drawn with bones coloured by body part: spine and head pink/yellow, left arm blue, right arm red, legs green/orange.
  - Next comes a weight view in which the mesh is tinted by bone influence.
- **Animation [image]:**
  - Pose mode shows motion paths for hands and feet, and a Dope Sheet with keys on every frame. Dense keys like that are typical of a script baking the motion, not hand keys [inferred].
  - A split view puts the solid rig on the left and the rendered result on the right: Tam in a lit medieval market with stalls, barrels, bread and bunting.
  - The timeline runs 0 to 180 frames.
  - Moves include hands-on-hips, a sneaky crouch-walk, peeking, a pocket grab and a jump.

### Cited findings: post 2 (Knopka robot, 2026-12-08)
URL: https://x.com/theparuchh/status/2130341255855145078 (mirror: https://api.fxtwitter.com/2/conversation/2130341255855145078)

- **Full text [mirror]:** "Claude Fable 5.2 built this robot in Blender in just 43 minutes / 567 parts, 110 bones and a singing birds / Robot #2 for my game, from one picture. No Tripo, no hand modeling, no mocap / What it wrote in Blender: / > a hatch that drops open like a little stage, a wind-up bird rides out on a spring and sings 3 phrases / > arms solved with IK in Python: he reaches behind his back, turns the wrist, pulls a screwdriver from a holster and hands it to you / > screen eyes plus a real metal eyelid that blinks with them / > 11 spring tentacles on his head that lag behind every move / > 24 sounds synthesized in code: bird song, hatch, servos, claps, tracks, reverse beep / First 26 seconds: the finished robot with its own sounds. Then how Claude built it, part by part / Meet Knopka. He's moving into my next game, next to Rivet."
- **Video [mirror]:** 49.3 s, 1080p. The only reply is praise.
- **What the video shows [image]:**
  - **Blender version:** 4.0.2 in the status bar. That is not 5.x, so his Blender version varies between projects.
  - **Reference:** the single reference picture stands on an easel inside the 3D scene, so it shows up in every viewport and render next to the model.
  - **Viewports:** the left is solid/clay and the right is rendered (EEVEE look), in a "B-07 SECTOR 7 / SERVICE BAY" set with barrels and hazard stripes.
  - **Build segment:** this is itself a Blender animation. Parts scale in from 0 on keyframes: the Dope Sheet shows `kn_bird_body`, `kn_bird_leg-1` etc. with scale keys. The model goes clay grey, then flat colour per part, then finished worn-paint/rust materials.
  - **Naming:** objects are named systematically (`kn_link.L.00`...`kn_link.L.09` in a `Tracks` collection, `kn_bird_*`).
  - **Rig:** `Knopka_Rig` uses quaternion bones (`torso`, `head`, `lid`, `bird`, `bird_head`, `bird_beak`, `bird_wing.L`...). The action is named `Knopka_bird_song`, with keys on every frame.

### Cited findings: his method across the timeline (Nov 10 to Dec 11, 2026)

**The rules he states (8-tips post, 2026-11-11, 7,037 views)**
https://x.com/theparuchh/status/2120575541107478546 [mirror]

The post is titled "How to build humanoid characters the right way with Claude Fable 5.2 in Blender, starting from a Tripo model, without burning tokens". Its tips:
1. "Generate the body in A-pose ... Claude rigs it much cleaner than a T-pose or a relaxed pose"
2. "Give the weapon its own concept sheet ... One picture of everything is not enough"
3. "Tell Claude to measure joints on the mesh, not guess. Shoulders, elbows, wrists, knees, ankles, 15 finger joints per hand"
4. "Ask for a skeleton coloured by body part. Spine yellow, left arm blue, right arm red, legs green. You see a wrong bone in one second"
5. "Skin weights on a voxel copy. Tripo meshes come in separate pieces (mine had 90), and normal weights tear them. Weights on a voxel copy of the body fix it, and hard gear stays rigid"
6. "Rig the weapon as its own object. The bow got 16 bones"
7. "Make Claude check every frame. Pops, clipping, the bow cutting through the body. Mine checked all 4 clips at 30 fps before showing me anything"
8. "Use subagents ... measuring, checking frames, renders. They run in their own context, so the main session stays light and the whole job costs far fewer tokens"

He signs off: "No mocap, no Mixamo. Every frame is computed".

His replies on the same post [mirror]:
- "At first I didn't tell Fable to use subagents and tokens were flying away at an insane speed."
- "Right after rigging I check the rest pose (the mesh must not move at all) and the shoulders, before any animation. Extra twist bones in the shoulder and forearm help a lot."
- On Tripo UVs: "I don't fight them: I keep the Tripo texture as is and only rig and animate. New props (bow, arrow) get clean UVs made by hand. If you need to repaint, retopo and bake the Tripo texture onto clean UVs in Blender (Selected to Active)."

**What the animator subagent is [mirror]**
https://x.com/theparuchh/status/2121644728886173704

- "I create the model in Tripo, then drop it into Claude Code and tell it which animations I want to make using the animator subagent (a subagent I created purely for animation)."
- "The subagent is a set of rules it follows when creating the animation, plus a set of checks it runs after the animation is done. Stuff like frame-by-frame checks, checks during movement, checks from different angles."
- On a code-only humanoid: "Tried it on Opus, didn't turn out great, humanoids don't come out very well."

**Animations are scripts, not hand keys (stone golem boss, 2026-11-13) [mirror]**
https://x.com/theparuchh/status/2121262643566551374

- "Every rule comes from a mistake we already made: knees never bend backwards, feet never slide, every frame is checked for pops before I see anything."
- "Every animation is a script, not hand-placed keys. When he got one new bone for the thigh plate, all 11 clips rebuilt themselves on the new rig. 'Make the clap 30% faster' was a rebuild, not a redo."
- Rigid stone: "skinned as one soft body first, then cut along the seams into 79 rigid blocks. Every frame each block takes the best-fit rigid pose of the skin under it (a Kabsch fit)." The figures are 79 blocks, 109 bones, 11 clips and "two 5-hour limits".
- In a reply: "You need an agent that will handle this by your rules." He had been doing character animation for a month.

**How he taught it quality (pirate ship) [mirror]**
https://x.com/theparuchh/status/2129652094562902506

- "It took some time until I taught it to do this. Mostly it's frame-by-frame checks and uploaded tutorial videos, that's the whole secret )"

**Tripo for the shape, Claude for rig and motion (61 animations, 2026-11-15) [mirror]**
https://x.com/theparuchh/status/2122022565317108018

- "61 animations for 7 characters in one week with Claude Opus 5.5 and Fable 5.2, on a $100 subscription."
- "Fable 5.2 gives the cleanest result from one prompt, but it burns through limits fast. For big animation sets I went back to Opus 5.5 on Max."
- "A subagent with a rulebook of past mistakes saves more time than any long prompt."
- "Tripo for the shape, Claude for the rig and motion. That split works every time."
- In a reply he says the real cost was "A weekly quota of the $100 subscription, so $25".

**Quadruped checks (ram, 2026-12-05, 3,961 views) [mirror]**
https://x.com/theparuchh/status/2129259516843950456

- "Split the model by texture: horns found by colour and darkness, horns stay rigid, wool bends"
- "Measure joints on the mesh: shoulder, carpus, hock, fetlock"
- "Check every frame with numbers: hooves under the floor, sliding, pops, horns cutting wool, a script checks all 8 clips"
- "Let the model limit the moves: the horns lie on the shoulders, so grazing was impossible and became a buck kick"
- He bills it as "8 animations for $1". The clips are walk, run, paw, ram, buck, rear smash, death and idle.
- In a reply: "It's definitely not there yet for humanoids, but I'm not aiming for a triple-A studio anyway, it's just a hobby)".

**Pangolin (2026-11-12) [mirror]**
https://x.com/theparuchh/status/2120955337565929945

- Cleanup first: "scaled to real size (1.3 m), 17,177 loose vertices welded, the tongue cut out before it could tear"
- "Extra flank bones round the sides. Without them you get a folded taco, not a ball"
- "Two-bone IK on every leg: the paw stays flat and the heel lifts last"
- "The spin is tied to the distance travelled, so the ball rolls instead of skating on ice"

**Flying creature (manta, 2026-11-17) [mirror]**
https://x.com/theparuchh/status/2122728499332923858

- "Build the wing as a grid of bone chains, not one flat plate. Each link towards the edge lags behind the one before it."
- "Check the Tripo model before you rig it. The lips come glued together ... The eyes are balls in holes with nothing to blink with, so we added separate eyelids."
- "The body leads, the wings and tail catch up a beat later. Every strike needs a wind-up ... check every clip from an angle that isn't in your refs."
- The rig has 56 bones, 30 of them in the wings. The work took 6 h.
- In a reply he judges the modelling itself: "In modeling it's definitely at junior level".

**Kraken (2026-11-19) [mirror]**
https://x.com/theparuchh/status/2123469292029047215

- "Every frame of every clip passes 11 automatic checks."
- "Every point of skin belongs to one tentacle only."
- "No segment twists more than 20°, or the tentacle wraps up like a candy wrapper."
- "If the rig can't give you the power, fix the rig, not the animation."
- It took 15 hours and 20% of a weekly limit on Opus 5.5 Max.

**Forest elf (2026-11-18) [mirror]**
https://x.com/theparuchh/status/2123078869829697920

- "AI models come with clothes fused to the body. Raise an arm and the vest goes with it. Keep the arm and leg weights away from the clothes."
- "For a natural walk keep the arms close, feet about 12 cm apart and the knees never fully straight."
- "Give your hero her own light" (a light linked to the character only).
- In a reply: "The most important thing is the set of rules it'll follow, and one of the most important ones is the frame-by-frame check of the model."

**Reusing a rig (Radan, 2026-12-06) [mirror]**
https://x.com/theparuchh/status/2129624208606961821

- "Reuse a proven skeleton: the 65-bone rig of Roan, an earlier NPC, refit joint by joint to a squat 2.25 m body, so his approved clips transfer 1:1."
- "bone heat on a watertight voxel copy, sampled back."
- "hips height fixed per frame, leg IK in the throw, 0 mm ankle drift."
- The pipeline: "Concept sheet -> Tripo 3D mesh -> 65-bone rig, weights and 8 clips in Blender 5.2, all done by Claude Opus 5.5 in Claude Code."

**Moth from a raw Tripo mesh (Moonveil, 2026-12-07) [mirror]**
https://x.com/theparuchh/status/2129982708893753423

- The workflow went from a raw Tripo mesh to 9 animations in 49 minutes.
- "974 loose pieces ... Claude sorted each one into a body part by position and size."
- The tails run "a small simulation on every frame".

**The other robots, all built from code**

| Robot | Date | Time | Parts / bones | Cost claimed |
|---|---|---|---|---|
| Rivet | Dec 7 | 31 min | 276 / 161 | 3% of a weekly limit |
| Simmer | Dec 9 | 20 min | 299 / 22 | none given |
| Echo | Dec 9 | none given | none given | $0.50 for 8 clips |

Post URLs: Rivet [2130008188032286838](https://x.com/theparuchh/status/2130008188032286838), Simmer [2130735734281613497](https://x.com/theparuchh/status/2130735734281613497), Echo [2130716138942124387](https://x.com/theparuchh/status/2130716138942124387). All [mirror]. Rivet came from one image and Simmer from a Nano Banana 3 picture.

- **Rivet:** "every part written in code from a single image", "42 links per track that stay still on the floor", "screen eyes in a shader", "a green mohawk on spring physics". Asked why not Sonnet, he answered: "about 3% of the Max plan's weekly limit went on it. I don't think Sonnet could pull off this quality."
- **Simmer:** "Nano Banana 3 drew this robot. Claude Fable 5.2 built it in Blender in just 20 minutes ... 299 parts and 22 bones, every one written in code."
- **Echo:** "every bolt, scratch and rust spot was built in Blender, no mocap."

**Model pairing to save tokens (2026-11-30) [mirror]**
https://x.com/theparuchh/status/2127464945591963980

- "Fable burns through limits much faster than Opus, so don't hand it the whole task. Opus 5.5 does the heavy part: architecture, code, scripts ... Fable 5.2 gets the quality pass: how the assets look, materials, light, small details. Fable still has to read what Opus built, but reading costs far less than writing."

**Mechanical props that come apart (diesel generator, 2026-11-23) [mirror]**
https://x.com/theparuchh/status/2124957749163495868

- A whole-object Tripo generation "looked fine from across the room. Up close, the parts blended together."
- The fix: "a reference image for each part in ChatGPT, then used Tripo to turn the main components into separate 3D models. Claude Fable 5.2 assembled them in Blender and added the frame, hoses and cables. If players need to take a part off, model it separately from the start."

**Pirate ship cost comparison [mirror]**
https://x.com/theparuchh/status/2129652094562902506 and his reply 2129607793522901422

- "Sonnet 5.5 xhigh: 2 h 11 min, ~$0.10, 178K tokens / Opus 5.5 xhigh: 4 h 29 min, ~$0.20, 178K tokens / ... both had the scene ready in about 30 minutes. The 2-hour gap is render time."
- "Both ran in Claude Code with Blender 5.2 on the same 4-core cloud CPU, no GPU. Cycles, 1080p ... Cost is at API list prices, tokens are output tokens ... The grey turntable is one script, one camera, one light for both ships."

**Render speed tests [mirror]**
https://x.com/theparuchh/status/2130461880191779046

- "6 samples + denoiser instead of 48 samples: 17 s vs 99 s, the same picture."
- "haze from the Depth pass in the compositor instead of volumetric fog."

**The forma tool [mirror]**
https://x.com/theparuchh/status/2129607548315779077

- He promoted an MCP tool called "forma" (`claude mcp add forma -- npx -y -p forma-3d forma-3d-mcp`). He claims "Blender code - 9,333 tokens, 4 of 6 parts right first try / forma - 731 tokens, 6 of 6".
- A reply calls it "bs btw lol / the idea is interesting but the rest sucks". I did not verify the tool.

**Other shape**
- His profile reads "Building an online RPG with AI. Code, systems, worldbuilding", with 1,984 followers [mirror].
- His exports target Unity ("ready for Unity"), not three.js [mirror]. He renders with EEVEE/Cycles for X videos [image].

### Inferences
- **Why the robots look good:**
  - They are rigid hard-surface assemblies. Every part is a primitive or extruded profile with bevels and its own material, parented to a bone, so nothing has to deform.
  - That is the case where code-built Blender modelling shines, and he chooses robots and mechanical props for the code-only route on purpose.
  - For deforming organic characters he uses a generator mesh and spends his effort on the rig and motion.
- **Why it is cheap in tokens:**
  - Rules and checks are a persistent file, not re-prompted.
  - Subagents take the image-heavy measuring and render-review work out of the main context.
  - Opus writes and Fable polishes.
  - Clips are parametric scripts, so changes are re-runs.
  - The "$1.50" style numbers are, in his own replies, sometimes a share of a $100/month Max plan ("so $25"), sometimes "API list prices" on output tokens only. They should not be read as metered full cost.
- **The real "secret", in his words:** "frame-by-frame checks and uploaded tutorial videos", plus a rulebook built from his own mistakes. It took him about a month of iteration to get there.
- **What he has the model look at:** these artefacts are what replace a human eye:
  - the reference image in-scene (easel or REF planes)
  - a split solid/rendered viewport
  - a skeleton coloured by part
  - motion paths
  - frame sheets
  - multi-angle renders including angles not in the refs
  - numeric checks: floor penetration, foot slide, pops, clipping, rest pose unchanged, joint limits

### Gaps
- No repo, prompt file, skill file or rulebook from @theparuchh is public in the window I could read. He says "there's a post somewhere with the set of rules", but it is older than 2026-11-10, where the mirror's timeline cursor ended.
- Whether he drives Blender live through MCP or headless is never stated. The Tam and Knopka videos show the full Blender UI, which suggests a live session (MCP or a running GUI) [inferred]. His Radan reply says "in Claude Code".
- Tam's mesh source is not stated in the Tam post. His pipeline posts say Tripo for humanoids, so Tam is very likely Tripo [inferred].
- The cost figures don't add up. 178K output tokens at "~$0.10" implies about $0.56 per million output tokens, which matches no frontier list price I know of. Treat his dollar figures as marketing approximations.

---

## 2. The four extra posts the owner named

### Takeaway
Two are real and useful as method:
- **The castle repo (LexnLin):** shows the structure of a large Python-built Blender scene.
- **The beach post (rewind02):** shows exactly the Blender-for-hero-pieces, three.js-for-light-and-scatter split the owner wants.

One is a research curiosity: Stefan_3D_AI's scripted sculpting. It is not game-ready.

One is very probably a repost of an AI-generated video falsely credited to Fable, Blender and three.js (0xDeliriumm). Ignore it.

### Cited findings

**0xDeliriumm, solarpunk city (2026-12-11, 129K views)**
https://x.com/0xDeliriumm/status/2131426489035894954

- **Claim [mirror]:** "Claude Fable 5.2 + Three.js + Blender just built a full solarpunk city that looks like Unreal Engine 5 ... under $10 in tokens."
- **Replies [mirror]:** they overwhelmingly call it fake: "this is AI video by diffusion model", "Wireframe pass through please. Or post the .blend", "the original video was made with v9 images then a video model" (translated from Chinese).
- **Frames [image]:** several carry a faint "Inspirationism" watermark at the bottom centre. The scenes show photoreal people and garbled signage typical of video diffusion.
- **Conclusion [inferred]:** not agent-built 3D. Not usable as evidence.

**Stefan_3D_AI, scripted sculpting (2026-11-25, 87K views)**
https://x.com/Stefan_3D_AI/status/2125493150517268588

- **Text [mirror]:**
  - "Setup: Fable 5.2 via Hermes Agent, Blender 4.5 with its stock sculpt brushes, GPT Image 2.5 for the concept, one RTX 5080 PC."
  - "The script builds the base itself from 700 balls of clay."
  - "32,139 strokes: 21,896 for the shape, 10,243 for the paint."
  - "A 3D guide generated from the concept keeps the strokes on target."
  - "522k vertices at the end."
  - "10.5 minutes per run, $1.48 of generation credits."
- **Frames [image]:** a werewolf head. The overlay reads "image-to-sculpt v3 · op N/32139" and shows passes ("fit: draw r=0.20, pass 2/2" ... "paint r=0.04"). The guide on the left is itself a 3D render.
- **Critics in replies [mirror]:** "You just generated a mesh first and then traced it". "if the guide is already an image to 3D mesh then the strokes are kind of tracing it".
- **Same author, better pipelines:**
  - **Bathtub buggy [mirror]** (https://x.com/Stefan_3D_AI/status/2129510368720601210): parts are generated separately as Meshy T3 low-poly quads. In his words: "The agent rebuilt the tire and rim from profiles and baked the surface detail into a texture. The wheel dropped from roughly 48K to 4.8K triangles" and "baked the textures for all its parts into a shared atlas". That is real game-ready practice.
  - **MetaHuman [mirror]** (https://x.com/Stefan_3D_AI/status/2131301828709220380): Blender 5.2 via MCP fits a template to a Meshy multi-view head, bakes it onto template UVs, then the rig is done in Unreal.
  - **Model comparison [mirror]** (https://x.com/Stefan_3D_AI/status/2131711904339157296): "Same prompt, same tiger design ... GPT-6.3 Astra: 51 min, $15.86 / Claude Fable 5.2: 91 min, $39.50 / Gemini 4 Neon: 39 min, $6.47". The tiger meshes came from Tripo P2.
- **Inference:** scripted sculpting yields a 522k-vertex sculpt that still needs retopo, UVs and a bake. For a phone game it is a source of high-poly detail at best, not a pipeline.

**LexnLin, castle on a cliff (2026-11-15, 16K views)**
https://x.com/LexnLin/status/2122112228522623459 [mirror], repo https://github.com/Leonxlnx/castle-cinematic [direct, via gh api]

- **Post [mirror]:** "no pre-made 3D assets or textures were used, it's roughly 9k lines of python in Blender". In replies he says he runs "3 ultras and 3 max accs".
- **README [direct]:**
  - "One prompt plus reference images went to Claude Fable 5.2 in Claude Code, with the instruction to work on its own and not ask questions."
  - "Sub-agents built the rest in parallel: landscape, sky and vegetation (Fable 5.2), water, fire and props (Opus 5.5)."
  - "about 9.5 million triangles and 78 procedural materials, lit by one sun and 146 small lights."
  - "1080 frames at 3840x2160, rendered with EEVEE on a laptop with an integrated Radeon 780M ... about 5.5 hours."
  - "If a tower looks wrong, the fix is a number in a Python file."
- **Structure [direct]:**
  - `scene/layout.py` holds coordinates and anchors ("do not edit").
  - `scene/common.py` is a mesh builder plus a node DSL.
  - `scene/mats.py` is a shared material registry.
  - `scene/mods/<name>.py` holds one module per subsystem, each exposing `build(ctx)`.
  - `tools/bl.ps1` is "THE ONLY allowed way to run Blender (max 2 jobs at once + low priority + RAM guard)".
- **AGENT_BRIEF.md rules [direct]:**
  - "Iterate at <= 1280x720 and <= 16 samples. A preview build+render should stay under ~2 minutes."
  - "Look at every render you make; fix what looks fake. Realism beats cleverness. Compare with the references."
  - "Own only your files."
  - "Respect your triangle budget."
  - "Anything animated must be driven by the frame number ... deterministic."
- **API notes file [direct]:** `docs/blender52_api_notes.txt` is titled "Blender 5.2.3 API notes ... (verified by introspection on this machine)". Its points:
  - "'Fac' sockets were renamed to 'Factor'"
  - "there is NO Composite node and NO scene.node_tree" (use `scene.compositing_node_group`)
  - "CompositorNodeMixRGB / SunBeams / MapValue no longer exist"
  - "Sky texture types: SINGLE_SCATTERING, MULTIPLE_SCATTERING, PREETHAM, HOSEK_WILKIE (no 'NISHITA')"
  - "Engine id: 'BLENDER_EEVEE'"
  - many shadow-casting point lights "made a test render take 200 s and 10 GB RAM"
  - It also contains a raw socket listing for every shader node used.
- **Inference:** this is offline cinematic work, not game assets. 78 procedural materials would not export to glTF without baking, and 9.5M triangles is far over budget.
- **Inference:** three habits transfer directly:
  - an introspected API-notes file, so the agent does not hallucinate old socket names
  - a module-per-subsystem layout with a shared brief
  - a guarded launcher

**rewind02, tropical beach (2026-11-29, 11.6K views)**
https://x.com/rewind02/status/2127009358349206001 [mirror]

- **Text:** "build a tropical beach in the browser with claude fable 5.2 + blender + three.js... model the hero pieces in blender and let three.js do the light". The steps:
  1. "image gen: 2–3 references for the look"
  2. "blender + mcp: fable builds the island: sand dunes, rocks"
  3. "blender: fable models the hero props: pier, hut, umbrella, lanterns"
  4. "blender: 4–5 palm types with leaves that bend, exported as one glb"
  5. "three.js: fable adds shallow water: color by depth, caustics"
  6. "three.js: palms scattered with InstancedMesh, swaying in the wind"
  7. "three.js: day to night ... bloom on the lights"
  8. "three.js: a slow drone camera path"
- **Frames [image]:** a real-time-looking three.js scene. There is a plank pier with rope rails, a thatched hut and instanced palms, with depth-tinted water and visible rocks. A night version has warm lantern bloom. The geometry reads as modest-poly props with good lighting.
- **A reply worth keeping [mirror]:** "it pasted sRGB hex values into a linear shader and the tone map washed them out".
- **Account [mirror]:** rewind02 credits others' work in sibling posts ("dev: Stefan_3D_AI" on the Unreal MMORPG post), so it may be a curator and not the builder [inferred]. The workflow is still the clearest statement of the split the owner wants.

### Inferences
- **Template for this game:** rewind02's split is the one to copy. Hero meshes are made in Blender and exported as one GLB per family. Scatter, wind, water, sky, time of day and post-processing are done in three.js.
- **Second layer:** @theparuchh's rig and motion rules sit on top of that for the creatures.

### Gaps
- The beach project has no repo, cost or time figures.
- The Stefan sculpt code is not public; it may be on his Patreon, which was not checked.

---

## 3. A practical method for agent-driven Blender that yields game-ready three.js assets

### Takeaway
Treat Blender as a headless, scripted build step:
- Every asset is a rerunnable `.py` file that produces a `.glb`.
- Shapes are measured from orthographic references, never eyeballed from perspective art.
- Every procedural material is baked to textures or vertex colours before export.
- Every clip is a script on one rest pose, checked by numbers.
- A fresh critic agent compares renders with the references.
- The GLB is validated, compressed and re-loaded in three.js before it counts as done.

Use the live MCP connection to explore. Freeze what works into scripts.

### Cited findings: tools (late 2026)

**Official Blender MCP connector**
- **[direct]** Anthropic's 2026-04-28 page (updated 2026-05-01) says "The Blender developers have created an MCP connector, which is now officially available for Claude". It offers "a natural-language interface to its Python API" and works with "other LLMs in addition to Claude". Blender took Anthropic's money "as a one-time donation" — https://www.anthropic.com/news/claude-for-creative-work
- **Setup [mirror]**, per a guide article (https://x.com/semichenkko/article/2125607927939551327, read through https://api.fxtwitter.com/semichenkko/status/2125607927939551327):
  - It needs Blender 5.1+.
  - Install from blender.org/lab/mcp-server, enable "Allow Online Access", then "Start MCP Bridge Server".
  - "the MCP server runs model-generated code in Blender with no guards."
  - The official and community add-ons "both use port 9876. Run one, disable the other."
  - blender.org returned 403 to my fetch, so I could not read the Lab page directly.

**Community "MCP for Blender" (ahujasid) [direct]**
https://github.com/ahujasid/blender-mcp

- Twelve tools, including `execute_blender_code`, `look` (it "renders views (viewport, camera, angles, animation frames) in several shading modes"), `get_scene_info`, `generate_3d` (Tripo, Hunyuan3D, Rodin, Meshy) and `search_assets`/`import_asset` (Poly Haven, Sketchfab, Poly Pizza).
- It needs Blender 3.0+.
- Warnings: timeouts are common; the socket has "no authentication or encryption"; "ALWAYS save your work before using it".

**Headless versus MCP [mirror]**
- The guide article: "Most good workflows use both: explore live, then freeze what works into scripts." Its CLAUDE.md starter is: "Run Blender as: blender -b file.blend --python script.py / Save every step as its own .py file. Never edit a .blend by hand. / After every build, render a PNG and open it."
- A Japanese creator (152K views) found the Blender CLI cheaper in tokens than MCP, with the hedge "(気のせいかもしれません…)", which means "it may be my imagination". https://x.com/patch2ptach/status/2124027005129851055

**A 14-tool open-source pipeline list [mirror]**
https://x.com/0xKense1/status/2123879132090245223

- Blender MCP, EL4CTEO/blender-skills ("28 skills ... modeling, UVs, rigging and LODs"), build123d, building_tools, the Tripo add-on and SDK, AutoRemesher, RetopoFlow, PyMeshLab, xatlas, Material Maker, ArmorPaint, meshoptimizer.
- None of these were verified by me.

**Blender versions, from a secondary guide [direct]**
https://app.cinevva.com/guides/blender-5-for-game-artists

| Version | Released | Status |
|---|---|---|
| 5.0 | 2025-11-18 | unsupported |
| 5.1 | 2026-03-17 | unsupported |
| 5.2 LTS | 2026-07-14 | supported to July 2028 |
| 5.3 | planned 2026-11-10 | the current manual is 5.3 |

- The guide says the 5.2 glTF exporter "Adds EXT_meshopt_compression and KHR_meshopt_compression export and import"; Draco is still available.
- The castle repo's notes cite 5.2.3, and the Tam video shows 5.2.2 [image].

**Python API breaking changes you must tell the agent about**
- **5.0 [direct]:** `bpy.types.Action` lost `fcurves`, `groups` and `id_root`. Scripts must go through slots and channelbags — https://docs.blender.org/api/5.0/change_log.html, via search snippet
- **5.0 [direct]:** the release notes say these changes break Python backward compatibility. "When creating a driver via Python, it will no longer create an F-Curve modifier but instead create 2 keyframes." — https://developer.blender.org/docs/release_notes/5.0/animation_rigging/, via search snippet
- **Per the cinevva guide [direct]:**
  - Use `bpy_extras.anim_utils.action_ensure_channelbag_for_slot`.
  - `scene.node_tree` became `scene.compositing_node_group`.
  - `BLENDER_EEVEE_NEXT` became `BLENDER_EEVEE`.
  - BGL was removed.
  - 5.1 moved to Python 3.13.
  - 5.2 changed the Geometry Nodes modifier input API to `modifier.properties.inputs.<identifier>.value`.
  - The C++ FBX importer (`bpy.ops.wm.fbx_import`) is the 5.0 default.
- **Practitioner list [direct]:** the castle repo's introspected list adds 'Fac'→'Factor', no Composite node, and no Nishita sky (see section 2).

### Cited findings: glTF export facts (Blender manual, glTF 2.0 page, 4.5 edition) [direct]
https://docs.blender.org/manual/en/4.5/addons/import_export/scene_gltf2.html (fetched with curl; the 5.x URL 404s because the page moved)

- **Materials export only a metal/rough subset:**
  - "The core material system in glTF supports a metal/rough PBR workflow with the following channels ... Base Color, Metallic, Roughness, Baked Ambient Occlusion, Normal Map (tangent space, +Y up), Emissive."
  - "The glTF base color is determined by looking for a Base Color input on a Principled BSDF node ... If an Image Texture node is found to be connected to the Base Color input, that image will be used."
  - "glTF requires that images be in PNG or JPEG format."
  - So noise, voronoi and other procedural nodes do not carry over; they must be baked [inferred from the stated rules].
- **AO needs a special node group:** baked AO only exports through a custom node group named "glTF Material Output" with an "Occlusion" input. "glTF stores occlusion in the red (R) channel".
- **Vertex colours:** "Use Vertex Color Material: Export vertex color when used in material node tree as Base Color multiplier. This is the default."
- **Axes:** "Y Up: Export using glTF convention, +Y up."
- **Modifiers:** "Apply Modifiers: Export objects using the evaluated mesh."
- **Curves:** "curves and other non-mesh data are not preserved, and must be converted to meshes prior to export."
- **Animation:**
  - "An action will be exported if it is the active action on an object, or it is stashed to an NLA track ... If you have multiple actions you want to export, make sure they are stashed!"
  - "Merge Animation ... by Action (using slot), by NLA Track Name, or no merge."
  - "Sampling Rate", "Optimize Animation Size", "Export Deformation Bones only", "Reset Shape Keys between each action".
- **Skinning:** "Bone influences ... Models may appear incorrectly in many viewers with value different to 4 or 8."
- **Instancing:** "GPU Instances: Export using EXT_mesh_gpu_instancing" (instances must be meshes with no children).
- **Compression:** Draco with quantisation settings.

### Cited findings: optimisation and validation tools [direct]
https://gltf-transform.dev/cli

- `gltf-transform optimize input.glb output.glb --compress draco --texture-compress webp`.
- "Defaults in the optimize command may not be ideal for all scenes."
- Other commands: `inspect` (finds geometry-heavy scenes, texture-heavy scenes and draw-call problems), `validate` ("Validate model against the glTF spec"), `meshopt`, `draco`, `simplify`, `weld`, `instance`, `join`, `palette`, `resample`, `resize`, `etc1s`/`uastc` ("KTX + Basis").

### Cited findings: practitioner recipes for the steps (guides read through the mirror)

The main source is the 0xKense1 article "Create 3D Game Models for Free: Opus 5.5 + Blender + Tripo (15 Steps)" (https://x.com/0xKense1/status/2118717647357395170, 1.0M views) [mirror]. The 13-rules guide is the second source.

**Route choice**
- "Use code for anything you could measure with a ruler and a generator for anything you'd have to sculpt."
- "Opus is weak at copying an organic shape from a picture: a character built from code comes out as a toy robot."
- Don't send buildings to image-to-3D either: "It returns almost square footprints ... textures come out noisy."

**Reference sheets**
- "Ask for flat orthographic views, because a perspective sheet can't be measured and every guessed number becomes a gap."
- "Image tools often draw the left view as a mirror of the right."
- The turnaround prompt: "front, right side, back. Orthographic, same height, A-pose ... Empty hands ... flat even light, no shadows."

**Numbers first**
- Write `parts.json` "every part ... with its start and end along the length in cm ... and which part it attaches to. Show me the list and wait for my OK."

**Rules file for props**
- "Units: metres. Origin at the base centre. Forward is -Y. / Budget: [2,000] triangles ... / Max 3 materials ... / Bevel hard edges 2 mm, 1 segment. Apply all modifiers before export. / Renders: 768 px, orthographic, the same view as the reference, side by side with it. / Max 3 fix rounds per part, then stop and show me."

**One part per prompt**
- "Build one part per prompt in a fresh session, because a whole-prop brief re-renders everything on every fix and the renders pile up in the context."
- The assembly check: "gap to the part it attaches to (must be 0) ... total triangle count and the bounding size against parts.json. Render front, side and 3/4."

**Clean a generated mesh first**
- "Turn it to face the engine's forward axis, feet on 0 ... apply transforms. / Merge vertices by distance and print the count of loose parts. / Recalculate normals; list flipped faces, holes and zero-length normals. / Decimate a copy to [budget] triangles, keep its UVs, and bake the base colour and a normal map from the original onto it."
- "Tripo GLBs come in facing +X."
- Budgets: "up to 20,000 triangles for Roblox ... 40,000 to 70,000 for a Unity hero, 3,000 for crowds". "238 full models on screen ran at 9 fps".

**Split the fused shell**
- "Tag every face as one part: head, torso, arm L/R ... Use the texture colour and the position on the body ... Render one flat colour per part."

**Joints**
- "Render the model orthographic, front and side, 5 cm grid ... write hips, spine ... toes to joints.json in metres. Draw them as dots on the renders."
- "a shoulder joint 3 cm too high stretches the whole sleeve."

**Weights by rule**
- "torso and [collar, scarf, coat] get 0 on every arm bone / the head bone moves only head and hair / each hand is 100% on its hand bone ... / max 4 bones per vertex, then normalize."
- "If automatic weights fail on a generated mesh with holes, bind a voxel-remeshed copy ... then transfer the weights back."
- "Never smooth weights across two tagged parts."

**Pose test**
- "arms up 90 degrees, arms forward 60, a step with each leg, head turned 60 ... print the longest stretched edge against the rest pose and the 10 worst vertices with their bone."

**Clips**
- "Store the rest pose ... Limits: knees and elbows bend one way, wrists max 60 degrees, spine max 30 degrees per bone ... walk.py (exactly two footsteps, 1 s, loop), 30 fps. Feet planted with IK ... The last frame must match the first."
- For attacks: "Key poses as joint angles: guard, wind-up, strike, follow-through, guard ... wait for my OK before adding in-betweens."

**Clip checks**
- "foot slide while the foot is planted (cm), the lowest vertex (must stay above the floor), the hips height range and the difference between the first and last frame of loops. Render a frame sheet per clip."

**Export**
- FBX: "Apply Transform off, Add Leaf Bones off, scale 1. Import it back into an empty scene, play every clip and print the bone count, triangle count and height."
- The guide claims Blender's docs mark Apply Transform "as broken with armatures". That applies to FBX, not glTF.

**Measure, don't eyeball** (13-rules guide [mirror])
- "Self-grading lies. A model will tell you its moth looks great while it reads as a white diagram."
- Compare measured proportions, for example "Nyxera's piranha came back as a crocodile until the jaw was measured: 0.52 vs 0.37".
- Density: "share of dark pixels in the object's bounding box, yours vs the reference. Below 0.8 is a fail".

**Critic loop** (13-rules guide [mirror], describing the Fable floor-plan build)
- "the builder never grades its own work, a fresh critic that has seen nothing gets the renders next to the real photos and returns at most 5 problems, each with a fix in numbers."

**Job description file** (Nyxera article, https://x.com/Nyxera0x/status/2118689860437315679, 576K views [mirror])
- "I stopped writing prompts and wrote Claude a job description: what the build should look like, where the camera goes, what to check before I see anything, and one rule above all of them. Nothing gets filmed until I say yes."
- "a checklist. 10 to 12 numbered lines on what this one picture stands on."
- "Smooth surfaces lose: a long white shell reads as a toy however many rounds it gets."

### Step-by-step method for this project [inferred, synthesised from the above]

1. **Brief file per asset family.**
   - Write a `BLENDER_RULES.md` that the agent reads first.
   - Contents: units in metres, Z-up in Blender (the exporter writes +Y up), the forward axis (pick one and state it: three.js convention is -Z forward after export, which corresponds to Blender +Y [inferred]), origin at the base centre, triangle and texture budgets, and the material subset that exports (Principled BSDF plus image textures plus vertex colours).
   - Add a verified API-notes file made by introspection on the installed Blender (5.2 LTS), as the castle repo did.
   - Add a "corrections go into this file" rule.
2. **References made for measuring.**
   - Get orthographic front, side, back and top views, one per file, flat light, A-pose, empty hands.
   - For the horse and wolf, include a side view with a ground line and a scale bar.
   - Put the references into the Blender scene as image planes, as @theparuchh does, so every review render shows model and reference together.
3. **Numbers before geometry.**
   - Write `parts.json` / `joints.json` and approve it.
   - Measure proportions on the reference: head-to-body ratio, leg length, withers height.
4. **Build in a script, never by hand.**
   - Hard-surface parts: bmesh or curves, then a Bevel modifier (2 mm, 1 to 2 segments, angle limit), then Weighted Normal, then triangulate on export.
   - Organic parts if built in code: Skin modifier or metaball blockout, then Subdivision, then shrinkwrap onto a guide mesh, or a generator mesh cleaned per step 5.
   - One part per subagent or session.
5. **Clean generated meshes.**
   - Steps: orient, apply transforms, merge by distance, count loose parts, fix normals, decimate a copy to budget, UV it with Smart UV Project or xatlas, bake base colour and normal "Selected to Active" from the original.
   - Then split the shell into tagged parts.
6. **Materials: bake everything procedural.**
   - Cycles bake of diffuse colour, normal and AO into a small atlas per asset (512 to 1024 px on phone). Alternatively, bake into vertex colours for stylised assets.
   - Wire the export material as Principled BSDF plus image textures, plus the "glTF Material Output" group for AO.
7. **Rig by measurement.**
   - Joints are read off grid renders. Bones are coloured by part. Weights go on a voxel copy, then rule-based weights, max 4 influences, normalised.
   - Check that the rest pose is unchanged. Run a pose-test stretch report.
8. **Clips as scripts on one rest pose.**
   - Joint limits, IK foot planting, loop seam equals 0, root motion decided up front.
   - Use 5.x slotted-action APIs. Stash every action to NLA so the glTF exporter picks it up.
9. **Numeric clip checks plus a frame sheet per clip.**
   - Checks: foot slide in cm, floor penetration, pops (angular velocity spikes), self-intersection probes, loop delta.
   - Then a fresh critic subagent compares turntable and frame sheets with the references and returns at most 5 numeric fixes. Cap at 3 rounds.
10. **Export.** glTF binary with these settings:
    - +Y up, apply modifiers, deform bones only
    - 4 influences
    - sampling at 30 fps with optimise on
    - shape keys only if used
    - meshopt compression (5.2+, secondary source)
11. **Post-process and validate.**
    - `gltf-transform inspect` for draw calls, triangles and texture memory.
    - `gltf-transform validate`.
    - `optimize`, with texture compression to KTX2 (`etc1s` for colour, `uastc` for normals) or WebP.
12. **Prove it in the real renderer.**
    - Load the GLB headless in the game's own three.js r187 page (GLTFLoader with MeshoptDecoder and KTX2Loader).
    - Play every clip, print triangle, bone and draw-call counts, and screenshot it in game lighting next to the Blender render.
    - The Blender beauty render is not the deliverable; the in-engine frame is.

### What bad agent Blender work looks like, and the check that catches it

| Failure | Check that catches it |
|---|---|
| Primitive soup / toy robot | Generator or guide mesh; critic vs reference |
| Floating or gapped parts | parts.json gap = 0 per part (assembly script) |
| No bevels, razor edges | Bevel 2 mm rule; grazing-light close-up |
| Faceted shading, broken normals | Report flipped and zero-length faces |
| White discs, black triangles | Zero-length normal check |
| Procedural material lost in-engine | Bake step; glTF re-import shows it |
| Huge files | gltf-transform inspect; budgets in the rules file |
| Second face on the back of the head | View-slot check; render the back |
| Clothes stretch with arms | Rule-based weights; pose-test stretch report |
| Spikes from weight smoothing | No smoothing across tagged parts |
| Foot slide, floor clipping, pops | Per-frame numeric checks on every clip |
| Loop hitch | First frame minus last frame = 0 |
| Clip breaks on another rig | One rest pose; scripts rebuild clips on the rig |
| Only one clip exports | Stash actions to NLA (glTF manual) |
| Washed-out colours | sRGB vs linear check (beach reply) |
| Self-grading "looks great" | Fresh critic, numbers, max 5 issues |
| Context blow-up from renders | 768 px renders; part per session |

Sources for the table: the 0xKense1 article "When it breaks" list, the 13-rules guide, the @theparuchh posts and the Blender glTF manual (all cited above). The pairing of failure to check is my synthesis.

### Inferences
- **The single biggest cause of bad agent Blender work:** the agent judges its own render by eye, in perspective, without numbers and without the reference beside it. Every good practitioner replaced that with measurement plus a separate critic.
- **The second biggest:** building organic shapes from primitives in code.
- **The third, specific to game assets:** shipping procedural Blender materials, which silently disappear in glTF.

### Gaps
- **Phone budgets:** I found no source that states a triangle or texture budget for iPhone Safari three.js. The numbers in section 4 are my own estimates and should be confirmed by a profiling pass in this game.
- **three.js r187 and KHR_meshopt_compression:** whether GLTFLoader in r187 reads `KHR_meshopt_compression` (as opposed to `EXT_meshopt_compression`) is unverified. Export with EXT, or check the loader source.
- **Token and time per asset outside @theparuchh:** I found little. The Tripo price is "1 credit = $0.01 ... expect about 60 credits ($0.60)" per textured multiview model, and "auto-rig (25 credits)" [mirror, 0xKense1 article].
- **Primary docs:** I could not read the official Blender Lab MCP page (403), the 5.x glTF manual page (moved), or the 5.2 Python release notes (403). The cinevva guide is secondary.

---

## 4. Which of this game's assets to do in Blender, and which to keep procedural in three.js

### Takeaway
Practitioners agree on one line: code for anything you could measure with a ruler, a sculpt or generator plus a Blender rig for anything organic that deforms. That puts the **horse, rider, wolf and eagle** in Blender. Today they are where the "blocky low-poly" reviews land.

The **gold-armoured giant** is the ideal @theparuchh-style hybrid: a skinned body under rigid bevelled armour plates parented to bones.

The **yurt, burial mounds, terrain, grass, rocks, sky, water and VFX** stay procedural in TypeScript, as the owner prefers. Blender's only role there is optional baked texture or detail atlases.

### Cited findings
- **Generator for organic, code for measurable [mirror]:** "Code (free): crates, guns, houses ... vehicles. Generator: characters, animals, anything organic ... What went wrong for everyone at first: asking Claude to build a character in code. It comes out as a toy robot every time." — 13-rules guide
- **@theparuchh on code-only humanoids [mirror]:** "Tried it on Opus, didn't turn out great, humanoids don't come out very well." "Tripo for the shape, Claude for the rig and motion." — https://x.com/theparuchh/status/2121644728886173704, https://x.com/theparuchh/status/2122022565317108018
- **Hard-surface rigid assemblies in pure code [mirror]:** 276 to 567 parts in 20 to 43 minutes, and the golem's rigid Kabsch-fit blocks. That is the method for the armoured boss — https://x.com/theparuchh/status/2130341255855145078, https://x.com/theparuchh/status/2121262643566551374
- **Quadruped rigging [mirror]:** measure joints on the mesh (shoulder, carpus, hock, fetlock), split rigid parts by texture, and numeric hoof checks. That maps directly onto the horse and wolf — https://x.com/theparuchh/status/2129259516843950456
- **Flying creature [mirror]:** wings as grids of bone chains with lag. Maps onto the eagle — https://x.com/theparuchh/status/2122728499332923858
- **Separate rigged props [mirror]:** "Rig the weapon as its own object" and "Give the weapon its own concept sheet". That covers the rider's bow, lance or dombra and the boss's weapon — https://x.com/theparuchh/status/2120575541107478546
- **Blender for hero meshes, three.js for the rest [mirror]:** "model the hero pieces in blender and let three.js do the light". Palms are made in Blender, then "scattered with InstancedMesh, swaying in the wind" in three.js — https://x.com/rewind02/status/2127009358349206001
- **Crowd copies [mirror]:** "Make the 3,000-triangle crowd copy too: a crowd of full 40,000-triangle models drops the frame rate hard." — 0xKense1 article

### Recommendation per asset [inferred, from the cited practice plus the phone-first constraint]

Shape and look:

| Asset | Where | Why |
|---|---|---|
| Horse | Blender | Organic and deforming; the main "blocky" complaint |
| Rider | Blender | Humanoid; needs A-pose, measured joints, rule weights |
| Wolf | Blender | Quadruped; shares the horse method, smaller |
| Eagle | Blender | Bone-chain wings; feather cards baked to atlas |
| Gold giant boss | Blender | Skinned body plus rigid bevelled gold plates |
| Saddle, bow, weapons | Blender | Measurable; bevels and baked AO pay off |
| Yurt | Code (TS) | Ruler-measurable lattice; seeded variants |
| Burial mounds | Code (TS) | Terrain-like; noise and stone scatter |
| Terrain, grass | Code (TS) | Instancing, wind, LOD: three.js's strength |
| Rocks | Code or Blender | Optional: 3 to 5 baked rocks, instanced |
| Sky, water, VFX, light | Code (TS) | Real-time shaders; nothing to export |

How each Blender asset is rigged and animated:

| Asset | Rig and animation |
|---|---|
| Horse | Measured quadruped rig; gait clips as scripts |
| Rider | Shares a rest pose with the saddle socket |
| Wolf | Same rig template as the horse |
| Eagle | Wing bone grid; glide, flap and stoop clips |
| Gold giant boss | Body rig; plates parented to bones (golem method) |
| Saddle, bow, weapons | Bow gets its own bones (string keeps its length) |

Notes on the plan:

- **Horse plus rider as one system.** Build one rest pose with a saddle socket bone, so rider clips (sit, trot posting, gallop lean, draw bow) are authored against the horse's back motion.
  - Keep runtime procedural layers in three.js on top of baked clips: head look-at, foot IK on uneven terrain, blend trees. That keeps "procedural" where it is cheap and strong, while Blender supplies the believable shape and base motion.
- **Mesh source for the organic set.** Choose one route:
  - **(a) Generator, then Blender.** Tripo, Meshy or Hunyuan, about $0.60 per textured model per the 0xKense1 article. Then clean, decimate and bake. This is the most reliable route per practitioners.
  - **(b) Pure Blender code.** If the owner rules out generators: Skin modifier or metaball blockout from orthographic refs, then subdivision, then scripted sculpt passes against the refs (Stefan's approach), then retopo or decimate and bake. Expect more iterations and a toy-like risk.
  - Either way the GLB must be the baked low-poly result.
- **Budgets for an iPhone 17 Pro Safari target (my estimates; profile to confirm):**
  - horse 12k to 20k triangles
  - rider 10k to 15k triangles
  - wolf 5k to 8k triangles, plus a 1.5k to 2k crowd LOD for packs
  - eagle 3k to 5k triangles
  - boss 25k to 40k triangles
  - one 1024 px atlas (colour plus normal, KTX2) per creature, 2048 px for the boss
  - at most 4 influences per vertex
  - skeletons of roughly 40 to 70 bones
- **Yurt in code, with optional Blender help.** It is parts with known dimensions: kerege lattice wall, uuk roof poles, shangyrak crown, felt cover, door. That is exactly the "measure with a ruler" class, and seeded variants and instancing in TypeScript beat a static GLB.
  - Blender's optional role: bake a felt plus ornament (koshkar muiz) texture atlas or AO once, then load it as a texture.
- **Burial mounds and steppe stay procedural.** Optionally bake a tiling stone or kurgan-cap detail texture in Blender. No meshes are needed.

### Gaps
- There is no practitioner source specific to horse-and-rider rigs driven by an agent. The plan above extrapolates from @theparuchh's ram, pangolin and humanoid posts.
- There is no source on the cost and time of Rigify versus scripted custom rigs in agent pipelines. Practitioners in this window all write custom scripted rigs. One reply recommends Auto-Rig Pro's heat maps over the others; that is opinion only (https://x.com/theparuchh/status/2125649440199369030 reply by PhaseTw00 [mirror]).
- Whether the owner accepts generator meshes (Tripo and similar) as "Blender done right" is a decision for the owner, not a research finding.
