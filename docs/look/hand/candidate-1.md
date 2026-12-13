# The hand: candidate 1

What "a living gouache" means when you are building a mesh, a
material or a light for Nalati V2. Written for order 0.6 from the
corner's sixty frames and five targets (`v1/` and `targets/` below
are in `docs/look/corner/`), the photographs of the place and the
Ghost of Tsushima stills (`nalati/` and `tsushima/` below are in
`~/projects/game-demos/nalati-side/refs/`), and the graphics bible. The hex values here are a
guide for the eye. They are never numbers to match a capture or a
target to (bible law 3, 11.9).

## The hand in four rules

Gouache is opaque paint laid in flat shapes. Four rules make this
hand, and each can be checked on a capture.

1. **A stroke is one flat shape with a direction, and it is one size
   on the screen.** It has one colour and no gradient inside. Its
   long side points the way something real goes: the wind for grass,
   the hang of the twig for leaves, the flow for water, the bedding
   for rock, the fall for cloth, the lie of the coat on a body, the
   fall line of a far slope. It is about a hundredth of its distance
   wide: 2 cm at 2 m, 20 m at 2 km. Through the look cameras' lenses
   (`docs/look/cameras/corner.json`) that is 7 px across a phone
   402 px wide, and 15 px in the 2560 px captures. A thing less than
   half a stroke wide is not drawn. It joins its neighbour.
2. **Values are few, and fewer with distance.** Near, a form has a
   light, a half-tone, a shadow and one accent. At 200 m it has a
   light and a shadow. At 2 km it has one value for each plane, and
   the air does the rest.
3. **An edge is hard or it is gone. It is never blurred.** Softness
   comes from two colours being close, not from fuzz. Every form has
   an edge that is found and an edge that is lost: found at the
   crest and the sun side, lost at the foot and the shade side.
4. **The sun is warm, a shadow is the sky's colour, and the order of
   values does not change with the hour.** The hour changes hue and
   how far apart the values stand. It never changes which is lighter.

Three things the hand is not. It is not the oil texture in the
targets (the ridged paint on D1's pennants, the weave in every sky):
that is the image model's own hand. It is not an ink line. It is not
a filter. The phone tier has no screen pass (bible 1.2). And paint
fixed to the screen swims when the rider moves, in a game that is
judged moving (plan section 15). So the hand is made of things that
ride with the world: meshes, vertex colours, materials and lights.

## Edges

![Edges: target beside V1](candidate-1/edges.jpg)

Crops of `targets/A1-target.jpg` and `targets/B1-target.jpg` beside
the same pixels of `v1/A1-1300.jpg` and `v1/B1-1300.jpg`. Read the
targets for where edges are hard and where they go, not for colour.

**Found.** A hard edge with a clear step in value across it. It goes
where a lit shape sits on a darker one: the sunlit crown on the fir
slope (1), the snow crest on the sky (4), the boulder's top on the
gravel behind it (10), blade tips over the road, each with its own
shadow (7). Also every ridge line, the horse's topline, a yurt's
roof, and all cloth. A found edge is hard at every distance. Nothing
fades a silhouette.

**Broken.** Still hard, but the outline is made of stroke ends. Leaf
clusters stand out past the crown with sky between them (2). The fir
band is toothed along its top (6). Grass tips, cloud edges, a mane.
A tooth is one stroke wide, so the breakup is the same size on the
screen at any range: a dozen leaf clusters round a crown at 20 m,
four or five lobes at 200 m. A form under three strokes wide, 20 px
on the phone, has a smooth outline: a far poplar is a spindle, a
sheep at 150 m is a dab (`nalati/nalati-flock-150m-plain-01`).

**Lost.** Where two neighbours are close in value the edge is let
go, by giving both the same colour there. The trunk's foot and the
grass round it (3). The roots of a clump and the ground under it,
which is painted the meadow's shade colour (8). The boulder's shade
side and the shadow it throws, which are one shape (11). The foot of
every range, which goes into the haze below it (5). A body's legs in
grass. The near waterline is found by one stroke of dark wet gravel
(above 12). A far bank past 200 m is lost in the sky's reflection.

**Inside a form** a stroke differs from the strokes beside it by
less than the form differs from what is behind it. The one firm
inside edge is where light turns to shade, and that turn takes about
a tenth of the form's width, not all of it: lit clumps over shaded
ones (9), a crease on a boulder, a narrow band down a trunk or a
horse's barrel. This is the quiet in the Tsushima stills: wide
fields of one colour, with the contrast kept for the figure
(`tsushima/tsushima-jin-6m-flowers-01`).

**V1** (right-hand crops) has outlines but no light side: every leaf
card is one value and one size at any range, every blade one green.
The boulder turns from light to shade across its whole width and
throws nothing to be lost in. And where grass meets road there is a
blurred band, which is the one edge this hand never uses.

## The palette at each hour

![Palette at four hours](candidate-1/palette.png)

The gravel bar is the corner's grey card: pale, nearly colourless,
and in view from B, D and E. "Light" is the sun on it and "shade" is
a shadow across it, as the screen shows them. The thumbnails are
`v1/B1-0800.jpg`, `B1-1300.jpg`, `B1-1830.jpg` and `B1-2130.jpg`.

| Swatch      | 08:00     | 13:00     | 18:30     | 21:30     |
|-------------|-----------|-----------|-----------|-----------|
| light       | `#DCC9A2` | `#D6CFC2` | `#DBA27C` | `#3F4C7A` |
| shade       | `#6E80A6` | `#5F76A6` | `#6B5C8E` | `#222948` |
| sky high    | `#6E95CC` | `#5A89C8` | `#6F6AA4` | `#1D2850` |
| sky low     | `#DCD9CC` | `#B5C9E2` | `#F0BF90` | `#46558C` |
| haze        | `#B4C3CE` | `#A6BAD0` | `#C6A1A8` | `#2B395F` |
| grass lit   | `#93A54A` | `#7F9C40` | `#A0963F` | `#1F3B36` |
| grass shade | `#3B6658` | `#3F6B50` | `#40525C` | `#12242B` |
| snow        | `#F4E7D0` | `#F5F4F0` | `#F2B8A2` | `#6B79AC` |

The hours are V1's own, which the plan calls its best thing. The
guide keeps their hues and moves three things toward the real place.
Grass goes from emerald (`#5E9B53`, sampled in `v1/B1-1300.jpg`) to
olive (`#4D6523` and `#6F822E` in `nalati/nalati-herd-80m-slope-01`
and `nalati-horses-6m-pair-01`). The air goes from grey-green to
blue (`#84939D` on the far range in `nalati-valley-2km-peaks-01`).
Snow goes from grey (`#A6B1C5`) to the lightest thing in the land.

- **08:00.** Straw light, long slate-blue shadows. Mist lies at the
  foot of the ranges, so the haze is at its palest. Grass is at its
  yellowest where the sun rakes it.
- **13:00.** The light is nearly white, the shadows are short and at
  their bluest (`#506F9E` on the gravel in V1; keep it), the sky is
  deepest overhead. The colour is in the land, not in the light.
- **18:30.** Apricot light, long violet shadows. The low sky is the
  lightest thing in the frame. Snow goes rose, lit grass goes gold,
  shaded grass goes slate.
- **21:30.** One indigo family, with the moon on the gravel as the
  light. The values keep their order at less than half the spread.
  Only fire and lit doors are warm (law 9), and a body beside them
  takes the warm on its found edge.

What holds at every hour:

- **The order.** From light to dark: snow, low sky and lit gravel;
  then haze; then lit grass; then shade on gravel; then grass in
  shade; then fir and wet rock. Shrink a capture to 100 px, take the
  colour out, and the order should still be there.
- **A shadow is local colour under the sky.** Its hue moves toward
  "shade". It never goes grey or black, and no daytime shadow is
  darker than fir.
- **Lit grass leans yellow and shaded grass leans blue.** They are
  two hues, not one green at two brightnesses.
- **The land stays quiet.** Lit grass is its strongest colour. Only
  cloth, flowers and fire are stronger.
- **Going away,** a thing loses its yellow, then its green, then its
  contrast, and ends as "haze".

The five targets say 13:00 but were painted with a lower, warmer sun
(peach under the clouds and long shadows in `A1-target.jpg` and
`C1-target.jpg`). They are no evidence for any hour's palette.

## How far detail goes

![Four distances: target over V1](candidate-1/ladder.jpg)

Tiles from `E1`, `B1`, `A1` and `B1`, target over V1 at 13:00, each
400 px of the 2560 px frame. The white bar is one stroke. The first
three distances are from the camera file and `docs/look/sites.md`;
the last is the range as the plan means it to read.

| At       | 2 m             | 20 m           | 200 m        | 2 km         |
|----------|-----------------|----------------|--------------|--------------|
| Stroke   | 2 cm            | 20 cm          | 2 m          | 20 m         |
| Drawn as | strokes         | clumps         | masses       | flat bands   |
| Grass    | blades, clumped | clumps         | swaths       | one band     |
| Trees    | leaf sprays     | leaf clusters  | lobes        | toothed band |
| Rock     | pebbles         | cobble patches | bars, drifts | beds, planes |
| Water    | dashes, glints  | bands, foam    | two bands    | one band     |
| Bodies   | planes, locks   | planes         | a silhouette | a dab        |
| Values   | 3 and an accent | 3              | 2            | 1 a plane    |

**At 2 m** you see single strokes. A blade is 2 to 3 cm wide and
bent. A pebble is a lit top and a dab of shadow (bible 4.3). Bark is
a few upright plates. A face is its planes; a mane is five to nine
locks; a seam is one stroke. Even here there are no hairs, leaf
veins, weave, wood grain or noise: nothing finer than a stroke.

**At 2 km** you see flat bands. A slope is one green on its way to
haze. Fir is a dark band with a toothed top, lying in the folds and
on the slopes that face north, as it does at the place
(`nalati/nalati-herd-80m-slope-01`, `nalati-hills-300m-green-01`).
Rock is beds. Snow is two values split along the ridges. The only
marks smaller than a band are the ones a rider reads: a road, a
glint on the river, smoke, a gust crossing the grass. Those are kept
and drawn a full stroke wide, whatever their true size.

**Between,** things join; they do not fade or pop. A clump at 20 m
is the colour its blades average to at 2 m, and a swath at 200 m is
the colour of its clumps. V1 does the reverse: it draws firs singly
at 2 km and tuft dots on the 140 m slope, which buzz on the phone
(`v1/B1-1300-p.jpg`), and beds the crag in stripes as strong as
anything near (`v1/A1-1300.jpg`).

## How the hand treats each thing

**Grass.** Clumps of five to nine blades that share a root, a
height, a lean and a colour (plan section 8), each clump one value.
The three values come from neighbours: lit tips, the body, and root
shade shared with the ground. A gust is a band of lighter clumps
that travels. The blades are few and broad, as in
`tsushima/tsushima-grass-2m-storm-01`. At the place the grass
stands tall, with flowers as dots (`nalati/nalati-grass-3m-pool-01`).
Blades stop at about 40 m (bible 6.1). Past that the ground's own
colour carries the swaths: two greens combed along the wind, and
flower drifts as flat patches. Swaths as triangles cost a million a
hill in another room (6.1), so they are colour, not mesh.

**Water.** The river is meltwater over pale gravel. Three flat
bands: the shallows, where the gravel shows; the body, a turquoise
between "grass shade" and "sky high"; and the far reach, which is
"sky low". Short dashes lie along the flow. Glints are a few dashes
of pure light bunched on the sun's side, never spread evenly, which
V1 does (`v1/D1-1300.jpg`). Foam is a broken line one stroke wide at
the head of a riffle and below a rock. One draw (6.6), and no
refraction: no room has proven water, so the hand asks it for paint.

**Trees.** A poplar is a column of five to nine lobes. Each lobe is
one shape that turns from yellow-green to blue-green, with normals
bent from the crown's centre so it never shades like stone (6.3).
Leaf clusters go only on the outline and along that turn, and only
inside 30 m; two to four sky holes near the edge. The trunk is a
light plane and a shade plane. A fir stand is a band, never a count
of trees: 2,100 firs on a hazed hill cost 80k triangles and showed
nothing (6.3).

**Rock.** Planes, with the turn from light to shade as a crease in
the mesh (law 1; relief in a shader failed, 4.2). The top is lit,
the side is "shade", and the shadow it throws belongs to the side.
Bedding gives the stroke its direction: ledges that take light above
and throw shadow below (5.4 to 5.6). Gravel is pebbles at 2 m,
patches at 20 m, and at 200 m a pale band with two or three damp
drifts and no speckle.

**Cloth.** Cloth carries the strong colour: the land is green and
blue, and the people bring the red. Flat local colour in two values,
a few large folds as mesh, every edge found. Ornament is flat shapes
a stroke wide or more; smaller, it becomes its average colour. A
pennant between the eye and the sun goes brighter, not darker.

**Bodies.** They get the hardest edges and the widest values in the
frame, because the game is read from them. A body is one dark or one
light shape against its ground at every hour, and its outline alone
says which animal it is. In
`tsushima/tsushima-rider-3m-sunset-silhouette-01` the rider's back
is found and the horse's legs are lost in grass. Inside a body
there are planes, not gradients, and the belly takes a little of
the ground's colour. Mane, tail and fur are locks that take the
wind. The coat's shine is one broad band. A disc of "shade" under
every body seats it at every hour (bible 2.4). No outline and no rim
glow, except the hit rim (9.1).

**The far ranges.** Three layers at least: green foothills with fir
bands, bare rock, the snow. Each is a step lighter and bluer than
the one in front, hard at its crest and lost in haze at its foot
(`nalati/nalati-valley-2km-peaks-01`). Snow is two values: lit, and
"haze" a step darker. A real mesh in vertex colour, about 51k
triangles (5.1), with no two summits one shape. Clouds are lobes on
a level base (3.4), two values, warm under them when the sun is low.

## What a phone holds

| Part of the hand     | Where it lives                  | Phone cost    |
|----------------------|---------------------------------|---------------|
| Stroke and direction | Mesh: blade, lobe, facet, fold  | Triangles     |
| One size on screen   | Steps near 20 m, 40 m and 200 m | Saves them    |
| Few values           | Vertex colour; a short turn of  | None          |
|                      | light to shade in each material |               |
| Hard edges           | Cut-outs with alpha to coverage | MSAA 4, as    |
|                      | (6.11); no blend, no blur       | now (10.1)    |
| Lost edges           | Shared shade colour; the disc;  | None          |
|                      | the one fog function (3.2)      |               |
| The hour             | Sun, sky and fill as lights     | None          |
|                      | (law 3, 2.9); one grade         |               |

Nothing here needs a pass the phone tier lacks. The triangles are
for the build to count against bible 1.2, where the iPhone reading
is 671k triangles and 184 draws. The hand helps, because it draws
fewer things than V1, each larger: V1 draws some 300,000 blades by
the plan's estimate. The desktop may add contact shade and TRAA. The
hand is whole without them (law 10).

## Checking a frame against this page

1. **Squint.** At 100 px wide, without colour: the order of values
   holds, and every body reads as one shape.
2. **Stroke.** At 402 px wide nothing repeats finer than 3 px, and
   nothing far is busier than anything near.
3. **Edges.** On any form you can point to the found edge and the
   lost one. Nothing in the frame is blurred.
4. **Hour.** The gravel in light and in shade sits in the swatch's
   family at all four hours.
5. **Moving.** On a ride nothing swims and nothing pops: every
   stroke stays on the thing it belongs to.

The figures are made by `candidate-1/figs.sh` and
`candidate-1/palette.sh`; the second holds the table's values.
