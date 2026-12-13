# The horse's build

The horse the game draws (`public/horse/horse.glb`, `horse-mid.glb`,
`horse-far.glb`, `horse-n.png`, `horse-m.png`) is made here, by script, in
Blender 5.2 run headless. Nothing is generated or downloaded: every vertex
comes from the measures in `blender/anatomy.py` and the shapes in
`blender/sculpt.py`, on the game's own skeleton (`../skeleton.json`).

```
tools/horse/room/build.sh --bake --lods
```

| file | what it makes |
| --- | --- |
| `blender/anatomy.py` | his measures: stations, leg rings, head |
| `blender/cage.py` | the quad cage of his left half, with its UVs |
| `blender/sculpt.py` | muscle masses and fine relief, as shapes |
| `blender/body.py` | the cage fitted; game mesh; sculpted mesh |
| `blender/rig.py` | the 45 bones, heat weights, leg cuts, helpers |
| `blender/relax.py` | the weights fitted to the walk's own frames |
| `blender/parts.py` | hooves, eyes, mane, tail, tack, laid reins |
| `blender/bake.py` | Cycles bakes and the two textures |
| `blender/lods.py` | the middle and far bodies, by Decimate |
| `blender/dump.py` | everything out as numbers, `build/horse.json` |
| `walkbones.ts` | the walk's bone frames, for `relax.py` |
| `glb.mjs`, `pack.mjs` | the game's GLB layout; `files.json` |

After the skeleton's 45 bones the files carry 13 helper bones, one at each
leg joint from the elbow and the stifle down and one at the poll. Their
rule rides in the file (`asset.extras.horse.helpers`) and
`src/actors/horse-body.ts` poses them (`poseHelpers`): a helper stands at
its joint and takes half its turn, so the joint's skin keeps its girth.

`files.json` records what the last build wrote, by its bytes; the test
`tests/horse-body.test.ts` holds `public/horse/` to it. Commit it with the
files.

The scripts were worked out in a room of their own, round by round against
photographs of real horses, with a stage and boards; that history (rounds
0 to 5 and their deformation numbers) is in
`docs/look/horse/ROUNDS.md`. Horse A's builder (`../code/build.mjs`) is
kept beside this, unused by the game.
