# Remaster: Nalati Grasslands

A graphics remaster takes this room to the maximum look and feel. The
method is `docs/HOW-TO-GRAPHICS-BIBLE.md`: read its ten laws first,
then each area's section whole before building in it. It starts when
Jake says to remaster this room, not before.

## Keep

The dense grass in wind, the herds and the dusk (the audit's read of
its strength), and the cloud shadows already on the grass and ground.
The look, in `ZONE-DESCRIPTION.md`:

> Painterly, a living gouache: a warm low sun, a cool sky, soft
> painted light, shadows that go blue and violet, never grey.
> Sky-blue haze layering the far hills, cloud shadows sliding over the
> grass, wildflower drifts, the snow range pale on the horizon.
> Ghost of Tsushima's fields as the inspiration.

## What reads as prototype

Graphics scored 6.3 of 10 at `67c24b9`, which is still the room's head.
The audit's read: flat figures, noisy sky, box rooms. `NEXT.md` adds: a
close-up does not yet read as a shipped PS5 game; the horse's head is
blocky from the front; the reins are fixed geometry. In the golden-hour
still the sky is smeared noise and the land goes one mustard; in the
barrow's Hall of the Forty the torches light no floor and the hero
barely marks it *(inference, from the stills)*. The weakest areas:
atmosphere and sky (bible §3), characters (§7), interiors (§5).

## Where the picture is made today

- `src/core/engine.ts`: three's `WebGLRenderer` (line 142); one sun
  shadow map in its own depth target, HDR with MSAA, a bloom pyramid
  (threshold 1.55, strength 0.7), then a composite with tone map,
  gouache grade, vignette and paper tooth. Four tiers, low to ultra:
  shadow maps 1024 to 4096 over 38 to 80 m, grass 0.45 to 1.4, herd 90
  to 260.
- `src/gfx/globals.ts`: shared uniforms and GLSL (shadow lookup, fog
  with a sun-side colour); `materials.ts` (with the dither hole that
  keeps the rider readable behind trees), `textures.ts`, `fx.ts`.
- `src/world/`: `sky.ts` (dome, painted clouds, the time-of-day
  palette), `grass.ts` (cloud shadow per blade root), `terrain.ts`.
- 50 hand-written `ShaderMaterial` uses in 17 files, the most of these
  four rooms; no `onBeforeCompile`; three 0.187. No model files.

## Numbers to hold

None measured on a device. `NEXT.md`: frame rate on the iPhone 17 Pro
is unknown, and grass, herd and tree density change only on the next
start. Measure the baseline there first.

## Already in the room

- `docs/media/`: three-view stills, 17 golden frames (dawn, golden
  hour, storm, night, the gold chamber), "Weak:" captions.
- `tools/shot.sh`, `tools/play.sh`, `tools/poses.sh` take screenshots;
  `SHOT_W=402 SHOT_H=874` for phone size. Dev port 26183.
- No look doc yet. Start `docs/LOOK.md` with the look lines above.

## First five from the bible

In build order, light first:

1. **bible §2.9, the sun desaturated, the colour put in the sky.** "A
   warm low sun, a cool sky": paint keeps its hue at golden hour
   instead of every albedo going one gold.
2. **bible §2.4, contact: GTAO, and a disc under every figure.** Riders,
   herds and stones in tall grass, and figures on bare floors.
3. **bible §3.3–3.4, clouds.** The noisy sky: clouds built as lobes on a
   level base, lit by thickness toward the sun (law 4).
4. **bible §5.11, interiors.** Box rooms: barrow halls with depth, beams
   and floors in the mesh, lit by their torches (with §2.8 for the
   pools).
5. **bible §7.1–7.2, a head that holds a close-up.** Flat figures:
   faces, hats and the horse's head modelled to hold the talk camera.

## Traps that apply

- **Law 4.** The sky is the room's loudest fault. The Western room spent
  eight commits on noise clouds before lobes on a base held.
- **The grass (bible §6).** Grass as a lit field failed in the Western
  room's ecosystem kit. This room's grass works; port it as it is.
- **Cloud shadows (bible §2.12).** Unproven in the Western room:
  invisible in stills, stripes past 1.2 km. The look asks for them; fade
  them with distance and check they read.
- **Law 8.** Storms you watch coming: a storm as one colour mixed into
  everything is mud.
- **Faces (the industrial town room's failures).** Bake face masks where
  the mesh is and check them in false colour; exercise every bone before
  tuning a pose.
- **The port (bible §1.6).** 50 hand-written shaders: make an unknown
  shader an error, not an empty draw.
- **Law 10.** Four tiers: shoot low as well as ultra.

## One night, in order

1. Baseline: shoot the golden frames in three views, HUD off; write
   the read receipt and the look lines into `docs/LOOK.md`.
2. Render base: `WebGPURenderer` with the bridge (bible §1.1, §1.6),
   or stay on WebGL (§1.8); grass and herd must match the baseline.
3. Desaturate the sun, put the colour in the sky palette (§2.9).
4. Contact discs, then GTAO on desktop (§2.4).
5. Rebuild the clouds as lobes on a base (§3).
6. One barrow hall rebuilt with form and baked torch pools (§5, §2.8).
7. Re-shoot every golden frame, low tier included, and compare.
