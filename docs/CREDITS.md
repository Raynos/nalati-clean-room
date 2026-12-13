# Nalati V2: credits

The source and licence of every file under `public/` that was not made
by a script in this repo, and of every outside model whose output ships.
A gate check (7.12) fails a file with no line here.

| File | Source | Licence | Notes |
|------|--------|---------|-------|
| `public/icon-180.png`, `public/icon-512.png` | Drawn for this game (the sun over the Tian Shan with a gold lozenge), added in `05f24a6`, 2026-11-30, in V1's build (Assisted-by Claude); no script that draws them is kept in this repo | This game's own; the commit records no outside source | Audited at ship 1: flat drawn art, no photograph; the commit names no source, so none is credited. A generator is owed if they are ever redrawn |
| `public/manifest.webmanifest` | Added in `05f24a6` | Made here | Names, colours and the two icons above |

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
