# The light: one model, one interface

Every surface in the zone is lit by one function. A material says what its
surface is; the light decides how it looks under the sun, the sky and a
fire. The key follows the surface's normal, so a normal map reads.

- The code: `src/gfx/light.ts`, the chunk `LIGHT_GLSL`.
- How a material gets it: `LIGHT_GLSL` is spliced into `GLSL_LIGHT`
  (`src/gfx/globals.ts`). A fragment shader that includes `GLSL_COMMON`,
  `GLSL_SHADOW` and `GLSL_LIGHT` has all of it. No new import.
- Fragment shaders only (the normal helpers use screen derivatives).
- Owner: the look lane. Ask the lead before adding a field or a uniform.

## The surface

```glsl
Surface s = surface(albedo, N);   // every other term at its plain value
s.rough = 0.6;                    // set what differs
s.shadow = cloudShadow(vWorld) * sunShadow(vWorld + N * 0.06, dot(N, uSunDir));
vec3 col = lightSurface(s, vWorld);
gl_FragColor = vec4(applyHaze(col, vWorld), 1.0);
```

| Field    | Plain | Meaning                                              |
|----------|-------|------------------------------------------------------|
| `albedo` | given | Base colour, linear, no light or shade painted in    |
| `N`      | given | World normal, unit, after any map, facing the eye    |
| `rough`  | 0.85  | 1 chalk to 0.05 still water: the highlight's size    |
| `wrap`   | 0     | 0 hard solid to 1 soft mass: key goes round the edge |
| `thin`   | 0     | 0 opaque to 1 a leaf: sun comes through from behind  |
| `sheen`  | 0     | Fuzz that catches the sun at a grazing angle         |
| `ao`     | 1     | 1 open to 0 shut in: the surface's own occlusion     |
| `shadow` | 1     | 1 in the sun to 0 in cast or cloud shadow            |
| `edge`   | 0     | Shade-side edge: 0 the sky's colour to 1 its own     |

Always start from `surface()`. A field added later then breaks nothing.

Values to start from:

| Surface            | rough | wrap | thin | sheen |
|--------------------|-------|------|------|-------|
| Dry soil, rock     | 0.9   | 0    | 0    | 0     |
| Wet stone, mud     | 0.3   | 0    | 0    | 0     |
| Bark, timber       | 0.8   | 0    | 0    | 0     |
| Leaves             | 0.55  | 0.5  | 0.7  | 0.1   |
| Grass blades       | 0.6   | 0.6  | 0.6  | 0.2   |
| Felt, wool, fur    | 0.9   | 0.3  | 0    | 0.4   |
| Skin               | 0.55  | 0.35 | 0    | 0.1   |
| Cloth, a flag      | 0.8   | 0.2  | 0.3  | 0.1   |
| Still water        | 0.05  | 0    | 0    | 0     |

## The functions

| Function                        | Gives                                |
|---------------------------------|--------------------------------------|
| `surface(albedo, N)`            | A `Surface` at its plain values      |
| `lightSurface(s, wp)`           | The lit colour: linear, before haze  |
| `lightKey(s)`                   | The key's share, 0 to 1, with shadow |
| `lightFill(s)`                  | Sky fill and land bounce, with `ao`  |
| `nrmMap(N, wp, uv, t)`          | A uv normal map laid on `N`          |
| `nrmWorld(map, N, wp, perM, k)` | A world-projected normal map on `N`  |
| `nrmHeight(N, wp, h, k)`        | Relief from a height made in GLSL    |

`lightSurface` adds, in order: the fill and the key; sun through thin
things; sheen; an edge of sky on the shade side; the sun's highlight and the
sky in smooth things; firelight; lightning.

A lane with a term of its own (skin's red at the edge of the light, an
eye's glint) adds it after `lightSurface`, scaled by `lightKey(s)`.

Three such terms are a body's own and stay in its material, not here:

- A person's own bounce. The light's bounce is the sunlit meadow's. What
  faces down on a rider is lit by his coat and chest; skin adds that itself.
- Sun through skin. `thin` is a leaf's: its through-colour is yellow-green.
  An ear's red is skin's own term, with `thin` left at 0.
- A strand highlight on hair. Hair passes `rough` of 0.72 or more, so the
  sky is not mirrored in it, and adds its strand highlight after the light.

The edge on the shade side is the sky's colour. On skin and dark hair that
is a blue line under the nose and a violet braid: set `edge` near 0.8 there
and the edge is the surface's own colour, as bright, on the same dial.

## What the light does itself

Do not add these in a material. They would be counted twice.

- Rain: an open surface is darker and glossier by `uWeather.x`.
- Firelight from the four nearest flames (`uFires`).
- Lightning.
- The grey in a soft mass's fill (`wrap` or `thin` over 0.25).

## What stays the material's

- `shadow`: `cloudShadow(wp) * sunShadow(wp + N * 0.06, dot(N, uSunDir))`.
  Use the geometry's normal for the shadow lookup, not the mapped one.
- Haze: `applyHaze(col, wp)` after the light.
- Glow: add emissive after the light.
- `moonRim` for bodies at night, as now.

## Normals and maps

- `nrmMap`: `t` is `texture2D(map, uv).xyz * 2.0 - 1.0`, +z out of the
  surface and +y up the image (glTF's way). No tangent attribute is needed:
  the frame comes from screen derivatives, and a mirrored uv is right.
- `nrmWorld`: for ground, rock and bark with no uv. The map's r and g are
  the slope (0.5 is flat). It tiles every `1 / perM` metres. Three planes
  on the desktop tier, the one plane `N` faces most on the phone tier.
- `nrmHeight`: `h` is a height in metres, any smooth function of place. For
  ruts, cracks, pebbles and ripples that the shader works out.
- Call all three outside any branch on a varying. Screen derivatives are
  undefined at such a branch's edge.
- A material's second map is packed as the rider's are: r occlusion,
  g roughness, b thin. Feed them to `ao`, `rough` and `thin`.
- Flip `N` for a back face before a map is laid on it:
  `if (!gl_FrontFacing) N = -N;`.

## Uniforms

All are in `G` (`src/gfx/globals.ts`) and shared by every material that
spreads `globalUniforms()`.

| Uniform      | Type  | Meaning                                         |
|--------------|-------|-------------------------------------------------|
| `uSunDir`    | vec3  | To the key: the sun by day, the moon by night   |
| `uSunColor`  | vec3  | The key's colour and strength                   |
| `uAmbSky`    | vec3  | The fill from above                             |
| `uAmbGround` | vec3  | The fill from below                             |
| `uFires[4]`  | vec4  | The nearest flames: xyz place, w strength       |
| `uWeather`   | vec4  | x rain wetness, y lightning, z night, w storm   |
| `uLightK`    | vec4  | New. Look dials: fill, bounce, rim, highlight   |
| `uDetail`    | float | New. 0 on the phone tier, 1 on the desktop's    |

`uDetail` is how a material cuts cost on the phone: skip a second map read
or a fine layer when it is 0. Cut detail, never the thing. The quality can
change while the game runs, so this is a uniform and not a define.

## The older interface

`Paint` and `paintLight(Paint s, vec3 wp)` still compile and now run the
same light: `gloss` becomes `rough`, and `thin` is 0. A material moves to
`Surface` when its lane remasters it. Under the hand (`HAND`), land that
carries `HAND_LAND` keeps the hand's two-value light until that kind of
land has had its pass.

## Cost

No texture is read by `lightSurface`. It is one `normalize`, two `pow`
and a highlight. `nrmMap` and `nrmHeight` read nothing either. `nrmWorld`
reads its map three times on the desktop tier and once on the phone tier.
