# The hand, candidate 2: one brush, three values, edges found by the sun

Order 0.6. Read from the five targets and sixty V1 frames (`v1/` and
`targets/` below are under `docs/look/corner/`), the Nalati photographs
(`nalati/` is under `~/projects/game-demos/nalati-side/refs/`) and the graphics bible. Every
size and hex is a starting value. A hex names a colour's family; it is
never a number to match a frame to (bible, law 3 and 11.9).

**The view.** Gouache is flat, opaque and matte. So the hand is not a
filter over the picture, and it is not bristle or canvas tooth. It is
four habits, built in meshes, vertex colour, light and the one haze, so
that they hold still when the horse moves.

1. **One brush.** Nothing in the land is drawn finer than its distance
   divided by 150. Far things get bigger strokes, not smaller ones.
2. **Three values.** Every mass is a lit shape, a shade shape and one
   accent. The turn between them is a step, not a gradient.
3. **Edges found by the sun.** Each form has one edge found, on its sun
   side, and one lost, into its own shadow. There is never a line.
4. **Crisp is kept for the living and the made.** The land is quiet,
   broken and middle in value. Animals, people, tack, felt, the bridge
   and smoke are cut clean, and hold the frame's darkest dark, cleanest
   light and smallest marks.

The fourth is the place itself: in
`nalati/nalati-herd-80m-slope-01.jpg` the horses are the darkest,
sharpest marks and the land behind them is soft. It is also promise 4.
The busiest thing in a frame is the thing to read.

## One brush: how far detail goes

![Four depths of camera A1, target over V1](candidate-2/brush.jpg)

*Target over V1 at four depths of A1. The two bars, one stroke and the
smallest mark, are the same length in every window.*

The phone's lens is 66° tall at 402 by 874
(`docs/look/cameras/corner.json`), so a metre at distance d is 673/d
pixels. The smallest mark, d/150, is about 4 px; a stroke, d/40, about
17 px. On the desktop tier they are 10 and 39 px.

| At     | Finest | A stroke is               | Built as                    |
|--------|--------|---------------------------|-----------------------------|
| 2 m    | 1.3 cm | Stroke: a blade, a leaf,  | Blades and leaves as cards, |
|        |        | a pebble, a rein's braid  | stones as meshes            |
| 20 m   | 13 cm  | Clump: a tuft, a bough,   | One card a clump; crown     |
|        |        | a stone, a rail           | lobes; no blade past 5 m    |
| 200 m  | 1.3 m  | Mass: a swath of grass, a | Ground colour in swaths;    |
|        |        | crown's lit side, a horse | two values a crown          |
| 2 km   | 13 m   | Plane: a slope face, a    | Far mesh, one colour a      |
|        |        | fir stand, a terrace line | plane; firs as a dark belt  |
| 20 km  | 130 m  | Flat band: a snow plane,  | Range mesh in two values,   |
|        |        | a ridge, a haze layer     | no texture; the one haze    |

Anything finer than "Finest" at the distance it is seen is cut: it
shimmers on a phone and it is noise around the ewe. The living and the
made may go to half that size. V1 breaks the rule both ways
(`v1/A1-1300.jpg`): its range carries strata lines under a pixel on the
phone, and its grass is one blade repeated to the far bank. Its crown
cards are the right size and the wrong value: all one lime, so no crown
has a shade side.

## Edges

![Five edges, cut from the targets](candidate-2/edges.jpg)

| Edge   | What it is                          | Where                       |
|--------|-------------------------------------|-----------------------------|
| Crisp  | Cut clean, inside one pixel         | Bodies, tack, felt, wood,   |
|        |                                     | waterlines, crests on sky   |
| Broken | Wanders a stroke wide, with strays  | Grass ends, crowns, bark,   |
|        | and gaps; made of cards, not blur   | leaf shadow, foam           |
| Lost   | Two shapes meet in one value        | Shade side into its shadow; |
|        |                                     | feet; the foot of a range   |
| Soft   | Blurred over several strokes        | Weather only: cloud, smoke, |
|        |                                     | dust, rain, cloud shadow    |

- **Silhouettes.** A body is crisp at any distance it can be seen,
  except where hair leaves it: mane, tail, fetlock and ruff break and
  take the wind. A crown, a grass crest and a bank are broken: one card
  in ten stands a stroke outside the mass. `targets/E1-target.jpg` has
  it where V1 rules the grass off against the gravel.
- **Interior strokes.** The step from lit to shade is ragged and one
  stroke wide on land, rock, crowns and cloth. On a body it is soft, a
  third of the form wide, because weight is read in the turn.
- **Lost and found.** The sun side is found against what stands behind
  it, and at 08:00 and 18:30 carries a thin rim of the hour's light.
  The shade side takes the colour of its own cast shadow, so a belly, a
  trunk's foot and a rock's dark side sink into the ground (the boulder
  in `targets/E1-target.jpg`).
- **At what size.** A shape under three strokes across, 50 px on the
  phone, is one cut shape with one accent and no interior. A sheep at
  150 m is a pale dab over a dark one
  (`nalati/nalati-flock-150m-plain-01.jpg`).
- **Never** an ink line, a depth outline, or blur standing in for
  distance. Distance is haze, in steps.

## The palette at each hour

![Swatches by hour beside V1's own frame](candidate-2/hours.png)

| Role    | 08:00          | 13:00          | 18:30          | 21:30          |
|---------|----------------|----------------|----------------|----------------|
| Light   | milk #FFF1D0   | felt #FFFAEC   | honey #FFCF8E  | tin #7F93C2    |
| Shadow  | dew #5E79B4    | shade #7080BA  | iris #5C4F92   | indigo #171D3D |
| Sky top | wash #5F8FD0   | cobalt #3F72B8 | dusk #50579C   | wool #1A2452   |
| Sky low | skim #DCE6EA   | chalk #A8C4E4  | peach #F4B878  | jade #3F6A78   |
| Haze    | breath #A7BCCB | veil #8AA3B5   | rose #BF98A6   | slate #2B3C63  |
| Grass   | wet #7DA644    | summer #86A23A | straw #A99E3E  | night #25453F  |
| Hollow  | fir #2D5C52    | hollow #3E6C44 | teal #2F5059   | deep #11252B   |
| Accent  | butter #F3D24A | madder #C8463C | peak #F3B9A6   | lamp #FFB25C   |

Light is the sun on white felt. Shadow is a cast shadow on pale ground:
gravel, road, felt, snow. Haze is a green slope at 2 km. Hollow is
grass in shade. Accent is the hour's one loud note, kept small.

**Shadow goes violet on pale ground and blue-green on grass.** Through
the day it runs blue, blue-violet, violet, indigo. Grass in shade never
goes violet: violet light on green is black, so the fill on leaves and
grass is greyed by half (bible 2.10). No black and no grey at any hour.
The colours come from lights, not paint: a sun pulled a third toward
grey, and a sky fill that is a real light (bible 2.9, law 3).

- **08:00, the long-shadow hour.** Much of the open ground near trees
  lies under dew. Mist sits in the river bottom as one band of breath
  that you see over. V1 is closest here (`v1/A1-0800.jpg`).
- **13:00, the green hour, and the one at risk.** Shadows are short, so
  the light gives no variety. It comes from the land (yellow swells,
  blue-green hollows, flowers in drifts) and from cloud shadow: about a
  quarter of a wide frame lies under it, moving on the one wind.
- **18:30, the gold hour.** Every upright has a honey edge. Shadows run
  long. Haze is rose toward the sun and iris away from it. The snow
  turns peak, the brightest warm thing below the sun.
- **21:30, the lamp hour.** All of it is the shadow family in three
  values: sky lightest, land between, bodies and ridges darkest, with a
  tin rim on the moon side. Lamp is the only warm colour and the
  brightest point (law 9).

V1 measured (`bash docs/look/hand/candidate-2/make.sh measure`). Its
gravel shadow is blue at every daylight hour (#576C93, #5B749B,
#515382): keep that. Its lit gravel is grey-mauve at every hour
(#9B929F, #ACA8AC, #917082): the sun never arrives. Its grass slope is
one value at 13:00, a lime (#62A040) the place does not have. Lit grass
in `nalati/nalati-herd-35m-rider-snowpeak-01.jpg` is nearer #6C802F,
and the E1 target holds three values on that slope.

## How the hand treats each thing

- **Grass.** Three values a swath: hollow at the root, grass on the
  blade, light on the windward crest. Colour is set a clump, never a
  blade, and a swath of 5 to 15 m shares a hue. Blades inside 5 m,
  drawn wider than life; one card a clump to 60 m; beyond, the ground's
  own swaths, with a fringe of cards on near crests. A gust is a band
  of the lit value crossing the swath, and the ground runs the same
  band at 2 km. Steep slopes carry terrace lines along the contour, as
  the real ones do. Start under 100k triangles; V1 draws 300,000
  blades by estimate.
- **Water.** The one thing that shines. Three flat values: jade in the
  channel, the bar's own colour in the shallows, sky low at a grazing
  angle. A crisp waterline with a wet band one stroke wide. Glints are
  accents: few, on the sun's side, moving with the flow, bunched where
  the bed breaks the surface. Not a field of white strokes (bible 6.6).
- **Trees.** A poplar is three to five lobes, each lit on one side,
  with two or three crisp sky holes; normals bend from the crown's
  centre so it lights as one mass (bible 6.3). Leaves cast dabs, not a
  blob. Firs are the land's darkest value. They keep to the slope
  turned from the noon sun and stop at the ridge. Past 300 m they are
  one belt with a toothed top, never trees.
- **Rock.** Planes, in the mesh (law 1): a warm top, a violet side, one
  dark crease, each facet a stroke or larger and one colour. Pebbles
  are stones to 8 m, then patches in two values.
- **Cloth.** Felt, ribbons, coats, rugs. Flat dyed colour, matte, the
  most saturated things in the valley: the land never reaches madder.
  Folds join hard. Ornament is cut shapes with crisp edges, as felt
  inlay really is, and no motif is finer than 4 cm.
- **Bodies.** The flattest shapes with the sharpest edges. Coat or hide
  in lit and shade with a soft join, and one accent: the eye, the bit,
  an ear's rim. A dark bay is the darkest thing in a day frame and a
  grey the lightest, so both part from the land. Feet are lost into
  their shadow; the top line, ears to croup to the rider's hat, is
  found. Intent is silhouette first, and must read at 21:30.
- **The far ranges.** Three layers, each a step paler and bluer:
  foothills as masses, fir and rock slopes as planes, the snow range as
  flat bands in two values. Found at the crest, lost at the foot, where
  the haze lies thickest (`nalati/nalati-valley-2km-peaks-01.jpg`).
  Snow lies in the gullies as strokes running downhill, not as a cap,
  and its shade is the hour's shadow. Cloud may take a peak: the
  range's only soft edge.

## What the phone holds

The hand costs no pass. At a pixel ratio of 2 the phone draws 1.4
million pixels; a paint filter reads each one dozens of times and swims
under a moving camera. The hand needs vertex colour; a stepped light
term, its threshold jittered at each vertex; the one fog function every
material already owes (law 8); one cloud-shadow read inside the sun
term, shared by grass, trees and the far mesh; and MSAA 4 with alpha to
coverage for the crisp edges (bible 10.1, 6.11). No normal maps on the
land and no texture finer than the table allows, so textures stay small
and the first load light. The far mesh needs no shadow map: the step
gives its two values. All of it sits inside 200 draws and 1.5 million
triangles.

## What to take from the targets, and what to leave

Take their shapes: combed swaths in three values, lobed crowns with a
lit side, violet dapple on the road, planes on the rock. Leave three
things. The bristle and tooth in the sky of `targets/C1-target.jpg` and
the trunk of `targets/B1-target.jpg` are the image model's hand, not
ours. The blades drawn all the way down the bank in
`targets/A1-target.jpg` and the pebbles dabbed to the far bank in
`targets/D1-target.jpg` make the ground the busiest layer, and that
hides the ewe. And their colour is never read at all.

## Three checks for a gap list

- **Brush.** Blur the phone frame by 2 px. If the land changes, there
  is detail under the brush. The living may change.
- **Values.** Reduce any one mass to three levels. If it changes, it
  holds a gradient or a fourth value.
- **Squint.** Shrink the frame to 100 px wide. It should be five to
  seven shapes, with the living thing still among them.
