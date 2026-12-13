# Horse motion: what the five routes can use

Sourcing beside order 2.8 (the bake-off). Written 2026-12-12 by the
sourcing lane. Nothing here is built, installed (beyond two small
pose-model files in scratch) or committed. Every licence below was read
from the source page unless the line says "unverified". Rule applied
(plan section 15): free and openly licensed sources and the machine's
own models only. Anything paid, "free for personal use", or unclear is
in the rejected lists, with the reason.

Files made outside the repo:

- `~/projects/game-demos/nalati-side/refs/muybridge/`: 20 high-resolution Muybridge plates, the
  1878 card, `INDEX.md`, and `_checks/` (contact sheet, pose check).
- `~/projects/game-demos/nalati-side/refs/horse-motion-candidates/`: the five small CC0 / CC-BY
  glTF files from section 1, with an `INDEX.md`.

## 1. Free horse motion

Short answer: no free source has all four gaits, and none has a rider.
The one clean, open, skinned horse with real clips is Quaternius's, and
it has a walk and a gallop only. Trot and canter must come from route 2
(keyed over Muybridge), route 4 or route 5.

### 1.1 Usable

**Quaternius horse (best find).** CC0, glTF, skinned.

- URLs: https://poly.pizza/m/qvTrSG9pZF ("Horse"),
  https://poly.pizza/m/bEdE4rmZy9 ("White Horse"), same rig. Source
  pack: https://quaternius.com/packs/ultimateanimatedanimals.html
  (formats FBX, OBJ, Blend, glTF).
- Licence, quoted: the pack page says "CC0" and "free to use in
  personal and commercial projects"; each Poly Pizza page shows
  "CC0 1.0".
- Skeleton, read from the GLB: 50 joints, of which 38 deform (Body,
  Back, Torso x3, Neck x3, Head, 8 ear bones, front legs as Shoulder /
  UpperLeg / LowerLeg, back legs as Shoulder / Leg / UpperLeg /
  LowerLeg, Tail x7) and 12 are IK helpers (pole targets, IK legs, FF
  and FFB feet). Names use `.L` and `.R`.
- Clips: Idle, Idle_2, Idle_Headlow, Eating, Walk (1.17 s, 29 keys),
  Gallop (0.58 s, 15 keys), Gallop_Jump, Jump_toIdle, Attack_Kick,
  Attack_Headbutt, Idle_HitReact_Left and Right, Death. No trot, no
  canter. Gallop and walk are in place.
- Retarget to our ~45 bones: plausible and the closest match found. The
  38 deforming bones are near our count. The legs end at a lower leg
  with no pastern or hoof bone, so our extra leg bones must be driven
  by the leg's end rotation, and our feet pinned by our own foot
  solver (7.1 already plants feet). Not measured here: the order of
  its footfalls. Its cycle rates (walk 0.85 strides/s, gallop 1.7)
  sit under 7.1's table (0.95 and 2.3) and would be re-timed.
- Smaller Quaternius horses, same licence: 28 joints, Walk, WalkSlow,
  Run (https://poly.pizza/m/F8HAAcLeBL); 17 joints, Walk, Run
  (https://poly.pizza/m/D3hAeqeDBE). Only as cross-checks.

**mirada "Galloping Horse" (gait reference only).** CC-BY 3.0, credit
required. https://poly.pizza/m/idqRg0ucZ7, author "Google Data Arts
Team"; the same horse is three.js `examples/models/gltf/Horse.glb`
("model by mirada from rome", `webgl_morphtargets_horse.html`). Format:
GLB with 16 morph targets and one clip, no skeleton. Retarget: not a
skeleton, but 16 rotoscoped gallop frames of vertices; the hoof
vertices give a footfall timing to compare against Muybridge. Poly
Pizza's page is the only licence statement found; the three.js repo has
none for the file.

**OpenGameArt "Pony" (cartoon, gallop only).** CC0, Blender file, "has
a rig and a gallop animation". https://opengameart.org/node/64873.
Too stylised to be the base; a second gallop to compare.

**Sketchfab "Akhal-Teke Stallion, Rigged & Animated"** (animalanimator).
CC-BY 4.0, "provided you give clear attribution", downloadable, 3
clips, 162k faces, anatomical skeleton.
https://sketchfab.com/3d-models/akhal-teke-stallion-rigged-animated-3d-model-3d6e93ffd4154c308ee2e35cfde3bc42
Unverified: the three clips' names (download needs a Sketchfab login).
Worth one look because a stallion with an anatomical skeleton could
hold a trot. Credit string: animalanimator.com.

### 1.2 Rejected, with the reason

- Truebones Zoo (FBX/BVH quadruped mocap, includes horse): paid now
  ("free access has ended" per Truebones' own posts), and its terms
  forbid redistributing the files. UniMate's README says the Zoo
  "license does not permit redistribution".
- Feral Motion horse on Fab (walk, trot, canter, gallop, in place):
  paid listing; no free licence found.
- PFERD (Poses for Equine Research Dataset; 5 horses, mocap C3D/FBX;
  walk, trot, canter, no gallop, no rider): dataset licence is "Data
  Copyright License for non-commercial scientific research purposes"
  and code is CC BY-NC-SA 4.0. Not usable. Its numbers are a useful
  private cross-check of footfall timing only if the lead says so.
- Vienna Horse Data Collection (https://horse.cs.uni-bonn.de): the page
  would not load (timeout). A search snippet says CC BY-SA 3.0.
  Unverified, and share-alike is a bad fit; do not use without reading.
- Sketchfab "Star Equestrian - Base Horse Animations" (114 clips,
  tagged CC-BY): its description says "Extracted By" a third party from
  another studio's game, and its tags say fanart. The CC-BY label is
  the extractor's, not the owner's. Unclear provenance: reject.
- Free3D "horse 7274" (walk, trot, gallop, Rigify): "royalty-free"
  licence, not open. Reject.
- Superhive / Blender Market / CGTrader / Unity / Fab horse packs: paid.
- Mendeley "Kinematic data from owner-sound horses" (IMU, walk and
  trot): no skeleton, no licence found. Reject.
- OpenGameArt "Rigged Horse" (CC0): a rig, no clips. Useful only as a
  bone layout, which Quaternius already gives.

## 2. Muybridge, the ground truth

Downloaded to `~/projects/game-demos/nalati-side/refs/muybridge/` (103 MB; `INDEX.md` lists the
plates and which are side-on). Source of the scans: Wellcome Collection
(public domain mark, IIIF full size 7682 x 6072 px, whole sheet
including mount). Example:
`https://iiif.wellcomecollection.org/image/B11860613.JP2/full/full/0/default.jpg`
is plate 626 (gallop, 16 frames). Work IDs and plate numbers came from
Wellcome's catalogue API
(`https://api.wellcomecollection.org/catalogue/v2/works?query=Muybridge+Animal+locomotion`).
Pictures are fetched by plate; Wellcome's own titles ("a horse
cantering" on plate 596) are loose, so use the Penn catalogue below for
what a plate shows.

Which plate is which gait (from the 1887 catalogue of plates, Penn
Archives
https://archives.upenn.edu/wp-content/uploads/2018/01/muybridge-animal-locomotion-catalogue.pdf):

- Walking: plates 574 to 587 (574 is 24 lateral frames, free horse).
- Trotting: 596 to 614 (596 free horse; 597 to 604 ridden).
- Canter: 615 to 623.
- Gallop: 624 to 635.
- Jumping a hurdle 636 to 647; rearing and tricks 648 to 652.

Plates were checked by eye: 574 (24 frames, side), 626 (16 frames, side,
jockey up), and the contact sheet of all 20. Plates 575 and 604 are
front or rear views, not side; the rest have a side row.

Other sources, with what I found:

- Library of Congress (e.g. https://www.loc.gov/item/97502309/,
  `hdl.loc.gov/loc.pnp/cph.3b00681` for plate 626): scripted
  downloads are met by a Cloudflare challenge (HTTP 403). Open in a
  browser if wanted. Not worked around.
- Wikimedia Commons (BPL and DPLA copies,
  `File:Animal locomotion. Plate NNN (Boston Public Library).jpg`, public
  domain): the horse plates are only 1500 px wide. Rate-limited to a
  crawl; fine for one-offs. The 1878 "Horse in Motion" card is here and
  was downloaded (1536 x 952).
- Met Open Access, object 266439 ("Animal Locomotion ... Volume IX,
  Horses", public domain): 26 images, about 2.4 MB each
  (`images.metmuseum.org/CRDImages/ph/original/DP275xxx.jpg`). Lower
  resolution than Wellcome's and not captioned per plate.
- Wellcome plates tagged `cc-by-nc` (for example 616) were skipped
  although the work is public domain; the tag is Wellcome's.

## 3. A free animal-pose model

### 3.1 Recommended: ViTPose++ in `transformers`

- Models: `usyd-community/vitpose-plus-small` (133 MB),
  `-base` (502 MB), `-large` (1.74 GB), `-huge` (3.60 GB).
  Licence: the Hugging Face metadata says `apache-2.0` for all four.
- The animal experts are inside: the transformers documentation says
  ViTPose++ has 6 expert heads, "COCO validation 0, AiC 1, MPII 2,
  AP-10K 3, APT-36K 4, COCO-WholeBody 5", chosen by
  `dataset_index`. AP-10K covers 54 species; the page I read did not
  list them, so horses in it are unconfirmed, but the plate 626 check
  below reads a horse. (The model card's own text does
  not mention animals; the documentation does.)
- Runs on this Mac: yes, tested. Python
  `~/ml/img2mesh/trellis-mac/.venv/bin/python` (torch 2.14.0 with MPS,
  transformers 5.17.0) loaded both models with no install and read 16
  frames in 0.6 to 0.9 s on MPS. Weights for the test are in the
  scratch folder (`.../scratchpad/vp/small` and `/base`); fetch again
  with the pattern from `~/projects/weights/MODELS.md`:
  `ONLY='^(config\.json|preprocessor_config\.json|model\.safetensors)$'
  bin/fetch-repo.sh usyd-community/vitpose-plus-base` (not run).
- It is top-down: it needs a box per frame. Our render is controlled,
  so the box is known and no detector is needed.
- Labels: AP-10K's 17 keypoints are left eye, right eye, nose, neck,
  root of tail, left and right shoulder, elbow and front paw, left and
  right hip, knee and back paw. The AP-10K README: "we use 'hip' to
  denote the knees for unguligrade and digitigrade animals". So legs
  come out as four named paws, left and right by the animal's own
  side, not "near" and "far". Seen from the side, near is the animal's
  right when the horse faces right in the picture, and its left when it
  faces left. The model has no idea of near; it can swap sides when the
  far leg is hidden.
- Check I ran (`~/projects/game-demos/nalati-side/refs/muybridge/_checks/`): plate 626, 16
  frames, one hand-set box per frame, `dataset_index=3`.
  `vitpose-plus-base-ap10k-pl626.jpg` is the overlay and
  `run-vitpose.py` the script. Read by eye, not scored: base found
  nearly all four paws in about three quarters of frames, with the
  left and right paws alternating plausibly; it misses or doubles the
  far legs when they cross the near ones (frames 1 to 4). Small
  (`vitpose-plus-small-...jpg`) is clearly worse and loses front paws.
  This is a 140-year-old sepia photograph with a rider, a harder case
  than our own render on a flat background. It says the route is worth
  trying; the bake-off's contact test (is the order of the four feet as
  in 7.1, each contact within one video frame) is what decides it.
- Data licence caveat: the AP-10K repository says "The dataset follows
  CC-BY-4.0 license" (https://github.com/AlexTHU/AP-10K, read through a
  mirror, https://github.com/superz678/ap-10k). A search result says
  MMPose's documentation calls AP-10K non-commercial; I did not find
  that line myself. The weights ship as Apache-2.0. We ship nothing from
  the model (only measurements of our own render), but credit ViTPose
  and AP-10K in `docs/CREDITS.md` and let the lead decide.

### 3.2 Others

- MMPose RTMPose (AP-10K, APT-36K, Horse-10 configs): MMPose code is
  Apache-2.0 per a mirror's README; RTMPose AP-10K checkpoint, 256 x 256,
  reported AP 0.722. It needs the mmcv / mmdet stack, which is a poor
  fit for Apple Silicon. Not tried. ViTPose++ gives the same data
  through plain PyTorch.
- DeepLabCut SuperAnimal-Quadruped: code is LGPL-3.0; the weights
  (`mwmathis/DeepLabCutModelZoo-SuperAnimal-Quadruped`; detector 518 MB,
  HRNet-w32 173 MB, pose model 160 MB) are under a "Modified MIT"
  licence whose grant reads "non-exclusive, and non-transferable license
  for academic, non-commercial purposes only", with a separate
  commercial licence from EPFL. 39 keypoints, single animal, left and
  right paws as above. **Reject**: not openly licensed for our use. Not
  tried on this Mac.
- APT-36K (video clips of 30 species, 17 keypoints): no licence found; a
  dataset, not a model. Its expert is inside ViTPose++ (index 4), which
  is the one to try for video-like input.

## 4. What is already on this machine

All from `~/projects/weights/MODELS.md` and
`~/projects/localai/docs/animation-models.md`.

**Still to video: Wan.**

- `AbstractFramework/wan2.2-ti2v-5b-diffusers-8bit`, Wan2.2 TI2V-5B,
  18.19 GB, Apache-2.0, installed at
  `~/projects/weights/manual/AbstractFramework/wan2.2-ti2v-5b-diffusers-8bit`.
  First-frame image-to-video, native 1280 x 704, at most 121 frames at
  24 fps (5 s).
- Runtime: `~/ml/video/venv/bin/mlxgen` (Python 3.12, mlx-gen 0.38.0).
  Flags confirmed from `mlxgen generate --help`: `--model`, `--image`,
  `--prompt`, `--negative-prompt`, `--width`, `--height`, `--frames`,
  `--fps`, `--steps`, `--guidance`, `--seed`, `--output`. Run:
  `~/ml/video/venv/bin/mlxgen generate --model <dir above> --image
  side.png --prompt "..." --width 1280 --height 704 --frames 97 --fps 24
  --seed 1 --output take.mp4`.
- Go through `~/ml/imagegen/run-locked.sh LOG COMMAND...`: the
  machine-wide model lock, waits for memory, never evicts others (the
  localai animation note says the same lock covers video). Do not use
  `bin/evict.sh`.
- Not timed by me. No generation time is written in either doc. The
  Wildshard runner named in MODELS.md (`wan-run.sh`) is not on this disk.
- Also installed: `Wan-AI/Wan2.1-VACE-1.3B-diffusers` (7.68 GB,
  Apache-2.0), `--video-path control.mp4 [--video-mask-path ...]
  [--reference-image ...]`, 480p. It takes a control video, which could
  hold a keyed pose or depth clip as guidance.
- Present but undocumented in MODELS.md: Lightricks LTX-2.5 under
  `~/projects/weights/manual/Lightricks/` and `~/ml/video/ComfyUI-LTXVideo`.
  Licence not read; do not rely on it.

**Motion for a skeleton: UniMate v2.**

- `Linzhan/UniMate` step-100000 checkpoint, 1.186 GB, plus
  `google/flan-t5-base`, 0.994 GB. Code and weights MIT (repo `LICENSE`
  read by the weights lane); FLAN Apache-2.0. Weights at
  `~/projects/weights/manual/Linzhan/UniMate/unimate_uniml3d_f60_v2/`.
  Code at `~/ml/animation/unimate` (commit 5d6aabe).
- It writes motion for a skeleton you give it from the skeleton's rest
  pose and a text prompt ("a horse trots"), 60 frames at 30 Hz (2 s),
  UniML3D covers bipeds and quadrupeds. It does not make bodies.
  Measured on MPS in the pilot: 19 to 47 s a clip, peak 2.6 GB.
- Run: the working rider pipeline is
  `~/projects/localai/bin/unimate/` (`setup.sh`, `prepare_rider.py`,
  `sample_rider.py`, `decode_motion.py`, `blender_animate.py`, README
  there) with its own venv under `runtime/unimate/`; the older pilot
  used `~/ml/img2mesh/trellis-mac/.venv/bin/python` with `PYTHONPATH`
  set to `~/ml/animation/unimate/deps`, `~/ml/animation/unimate` and
  `~/ml/animation/Motion`, through `run-locked.sh`. The Wildshard
  adapter scripts that README names are not on this disk. A horse
  needs a new adapter (rest-pose input from our skeleton, canonical
  facing +Z, then back to our bind frame); localai's note says the same.
- Warnings: (1) the README says the training data are Truebones Zoo
  (commercial, no redistribution), Mixamo (Adobe terms) and Objaverse-XL
  (per-object licences). Weights are MIT and the plan allows "the
  machine's own models", but whether generated motion carries any claim
  from that data is unknown to me; record it in CREDITS and let Jake
  see it. (2) localai's own note: a finite output can still deform or
  move the wrong way; nothing is accepted without a moving comparison,
  which is what 2.8 does. (3) Gaits as text prompts may not hit 7.1's
  footfall; the bake-off's check settles it. (4) Foot contacts and
  root drift are not locked in its output; our own solver plants the
  feet.

## 5. Free horse sounds (head start for 2.11)

URLs and licences only. Sound is chosen by script, not by ear, so none
of this has been listened to.

**Freesound, craigsmith, "Vintage Animals - Horses 1, 2, 3 (Red Lib)",
all 36 sounds CC0** (licence line read on each sound's page: "Creative
Commons 0 ... copy, modify, distribute and perform the sound, even for
commercial purposes"). Packs:
https://freesound.org/people/craigsmith/packs/27162/ ,
https://freesound.org/people/craigsmith/packs/27163/ ,
https://freesound.org/people/craigsmith/packs/27164/ . Sound pages are
`https://freesound.org/people/craigsmith/sounds/ID/`. Quality warning
from the uploader: these are digitised 1930s to 1960s film effects, 48
kHz 24-bit mono, not fully restored, with tape hiss and sometimes birds
or voices (read on 479705). A head start and reference, not a final.

By surface (IDs):

- Grass: 479704 (R13-32 Horse in Tall Grass), 479778 (R17-27 Horses in
  Tall Grass), 479739 (R14-02 Slow Trot on Grass), 479694 (R13-22 Runs
  on Soft Ground).
- Dirt: 479698 (R13-26 Muffled Hooves on Dirt).
- Stone and cobble: 479699 (Gallops and Stops on Stone), 479701 (Slow
  Pace on Stone), 479769 (R14-38 Gallops on Cobblestone).
- Wood: 479700 (R13-28 Horse on Rickety Wooden Bridge).
- Water: 479696 (Horse in Water Then Land), 479771 (R14-40 Horses in
  Water).
- Pavement: 479697.
- Gaits: 479743 (long steady walk), 479779 (walks by), 479774 (trotting,
  quiet), 479738 and 479742 (gallop, gallop by), 479768 (gallop and
  stop), 479733 (running into distance), 479736 and 479737 (small herd
  running, large group), 479703 and 479702 (comes in from distance,
  approach and stop).
- Breath and snort: 479705 (R13-33 Horse Breath and Snort), 479741
  (R14-04 Horses Heavy Breathing).
- Also CC0, a different pack: https://freesound.org/people/craigsmith/sounds/481917/
  (R26-18 Foley Horse Hooves Walking).

**BigSoundBank (Joseph Sardin), CC0.** Page statement on
https://bigsoundbank.com/horse-gallop-arrival-tall-grass-s1848.html:
"CC0 (public domain): Free and royalty-free". Its licence page lists
CC0 1.0, WTFPL or public domain dedication for files marked "Free and
Royalty Free", "Use, including for commercial purposes", attribution
"not mandatory". I read the CC0 line on one sound only; check each
sound's page. Clean recordings, 11 s and up, WAV/FLAC.

- Gallop in tall grass: s1848, s1849, s1850, s1851.
- Trot in tall grass: s1852, s1853, plus s0610 "Horse Trotting".
- Walk on a path: s1854. Gallop: s0611.
- Breath: s0285, s0286, s0287, s1543 (all "Breath of a horse").
- Neigh and whinny: s0863, s0284, s0859, s1541, s1542, s0460, and "Little
  neighing call" s1212 to s1218.
- Hooves on concrete or stone: s0496, s0498, s0979.
- Page URL form: `https://bigsoundbank.com/<slug>-s<NUMBER>.html`; the
  numbers above are from its search for "horse".
- Not on the site: nicker, hooves on water or wood.

**With a credit, if needed.** OpenGameArt "Horse gallop on different
surfaces" (https://opengameart.org/node/167525): licence shown
"CC-BY 4", samples are a mix of CC0 and CC-BY 4.0, per-sample licences
in `credits.txt` inside `archive.zip` (44.6 KB; grass, dirt, hall,
muffled). OpenGameArt "Horse Gallop Loop"
(https://opengameart.org/node/132682, Alan McKinney, CC BY 3.0).

**Rejected.** Mixkit horse sounds (14 clips; the page links a "Mixkit
License" whose terms I could not read), ElevenLabs sound effects
("royalty-free", not open), Artlist, Motion Array, Splice, BudgetPixel
and Freesound items under Sampling+ or non-CC0 (for example prosounder
32727, Sampling+). BBC Sound Effects is non-commercial and not listed.
Ours must also pass the measures in section 8 of the plan.

## 6. Recommended shortlist, per route

1. **Code (route 1).** Nothing to source. Use Muybridge plates 574, 596,
   618, 626 beside it to judge footfall and phase; they are on disk.
2. **Blender keyed (route 2).** Key from the Muybridge plates: walk 574
   (24 lateral frames, free horse), trot 596 and 598 (ridden), canter
   618 and 620, gallop 626 (16 frames, jockey) and 625 or 627. Check
   the keyed skeleton against the Quaternius 50-joint horse for bone
   layout and a free walk and gallop to compare against.
3. **Free library (route 3).** Quaternius horse (CC0): Walk and Gallop
   only. For trot and canter this route has nothing free and open, so
   it can enter the bake-off for the walk and the gallop, and for the
   other gaits only if the Akhal-Teke clips turn out to hold them (one
   look, then drop). No library has a rider; ride him by the rider's
   own motion.
4. **Motion model (route 4).** UniMate v2, installed, MIT weights.
   Needs a horse adapter built on localai's `bin/unimate`. Record the
   training-data caveat in CREDITS before it ships.
5. **Film (route 5).** Wan2.2 TI2V-5B (Apache-2.0, installed) for the
   take, `mlxgen` through `run-locked.sh`; ViTPose++ base (Apache-2.0
   weights, 502 MB, `dataset_index=3`) to read the four paws,
   box known from our flat-ground render. Do not use DeepLabCut's
   weights (non-commercial). The first thing to measure: does it keep
   near and far legs apart when they cross, which plate 626 showed it
   does not always do.
6. **Sound (2.11).** Freesound craigsmith CC0 packs by surface, and
   BigSoundBank CC0 for clean neighs, breath and tall-grass gaits.
   Credit both in `docs/CREDITS.md`.

Credits to enter when used: Wellcome Collection (Muybridge plates,
public domain), Quaternius, mirada / Google Data Arts (CC-BY 3.0),
ViTPose, AP-10K, Wan, UniMate, craigsmith, Joseph Sardin.
