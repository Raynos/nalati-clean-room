# Nalati V2: credits

The source and licence of every file under `public/` that was not made
by a script in this repo, and of every outside model whose output ships.
A gate check (7.12) fails a file with no line here.

| File | Source | Licence | Notes |
|------|--------|---------|-------|
| `public/icon-180.png`, `public/icon-512.png` | Drawn for this game (the sun over the Tian Shan with a gold lozenge), added in `05f24a6`, 2026-11-30, in V1's build (Assisted-by Claude); no script that draws them is kept in this repo | This game's own; the commit records no outside source | Audited at ship 1: flat drawn art, no photograph; the commit names no source, so none is credited. A generator is owed if they are ever redrawn |
| `public/manifest.webmanifest` | Added in `05f24a6` | Made here | Names, colours and the two icons above |
| `public/horse/walk-1.json`, `public/horse/walk-2.json` | The bake-off's two candidate walks (order 2.8). Each is written by `tools/horse/motion/make.mjs` from the numbers of one stride, and only numbers, read from one of the two sources below. Which candidate comes from which source is in the answer key outside the repo | Numbers derived from the sources below | No file of either source is in the repo or in `dist` |

## Sources of numbers (order 2.8, the horse's walk)

| Source | Where | Licence | What was taken |
|--------|-------|---------|----------------|
| Quaternius, "Horse", from the Ultimate Animated Animals pack: its `Walk` clip | https://poly.pizza/m/qvTrSG9pZF (the file is kept in `nalati-side/refs/horse-motion-candidates/`) | CC0 1.0 | One stride of its skeleton's joint places, read by `tools/horse/motion/library.mjs` into `tools/horse/motion/data/quaternius-walk.cycle.json` |
| Eadweard Muybridge, *Animal Locomotion*, plate 574, a horse walking free (Philadelphia, 1887) | Wellcome Collection's scan (kept in `nalati-side/refs/muybridge/`) | Public domain (the scan carries the public domain mark) | 24 frames' joint points, traced by hand into `tools/horse/motion/data/muybridge-574.trace.json`; turned into a stride by `tools/horse/motion/film.mjs` |
| ViTPose++ base (AP-10K animal keypoints), by Xu et al. | https://github.com/ViTAE-Transformer/ViTPose | Apache-2.0 | Tried on the plate's frames and not used: it lost or doubled the far legs. None of its output is in the repo |
| Wild horses walking through sage, Nevada (video) | https://commons.wikimedia.org/wiki/File:Wild_horses_(Equus_ferus)_in_Nevada.webm (kept in `nalati-side/refs/film/`) | Wikimedia Commons, free licence | A reference on the board only; it is never committed |

## Code that ships in `dist` (not files of `public/`)

| Package | Version | Licence | Notes |
|---------|---------|---------|-------|
| three | 0.187.0 | MIT | Bundled by Vite into `dist/assets` |
| @dimforge/rapier3d-compat | 0.21.0 | Apache-2.0 | Bundled; its wasm is inlined in the same bundle |

## Audited, and holds no outside file

At ship 1 (`56de194`): `src/` and the two pages hold no image, font,
sound, model or video file and fetch nothing from another address.
Every sound is synthesised in `src/audio`; every picture is drawn in
code (the three screens' painted still is `src/ui/screen/still.ts`);
type is the player's own system fonts (`--f-ui`, `--f-num`,
`--f-title` name system families and ship none). Nothing from
`~/projects/game-demos/nalati-side/refs` is in the repo or in `dist`. The media in `docs/media`
and `docs/look` are this game's own captures.
