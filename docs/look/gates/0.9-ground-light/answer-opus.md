# 0.9-ground-light: answer from opus

Model: **Claude Opus 5.5** (`claude-opus-5-5`).

How I looked. I read every clip and still that the page loads, from
`page/media/` and `page/refs/`, frame by frame with ffmpeg. I made
side-by-side frames at the same frame number, tiled frames across time,
and made difference maps, motion maps and per-frame luminance traces.
I did not drive the page's own players in a browser, because ffmpeg
gives the same frames exactly. Frame numbers below count from 1, as the
page's counter does, and seconds are frame ÷ 24. For pair 15 I played
the game myself through `tools/compare/ride.mjs` at 402 × 874 with touch
input. Every browser and server I started is closed.

Two facts from the files bear on the whole page:

- **Pair 11 A, pair 11 B, pair 2 A and pair 12 A are the same footage.**
  Their files differ, but every decoded frame is identical (PSNR is
  infinite on all 192 frames).
- **Pair 8 B and pair 14 B are the same game clip**, also
  frame-identical. Pair 1 B and pair 13 A are the same camera at two
  hours.

Across the page, the game's footage is the side that is not
photographic or AAA-captured: pair 1 B, 2 A and B, 3 B, 4 A, 5 B, 6 A,
7 A, 8 B, 9 B, 10 A, 11 A and B, 12 A, 13 A and 14 B.

---

## Pair 1 (B9): a river bank at first light (stills)

**Can I judge it?** Yes.

**A and B differ completely.** A is a reference: a rider on a dark bank
at dawn, low sun behind cloud, mist on the water, a jetty, smoke, wet
stones. B is the game.

**Faults in ours (B) a player would notice:**

- **Nothing says first light.** The sky is a midday blue with white
  cumulus. There is no low sun, no warm side-light, no haze, no mist on
  the water. I measured B against pair 13 A, the same camera at midday:
  B is only about 18 % darker (mean luma 112 against 136), and the sky
  and clouds are the same. A player sees noon dimmed slightly, not
  dawn. The long blue-grey shadow bands across the road (x 250–960,
  y 330–540) are the only sign of a low sun. With a high, white sky
  above them they look like dark paint on the road, not shadows.
- **The "river" is a strip of pale grey cobbles** (x 0–960,
  y 265–310). The only water is a thin flat blue ribbon at the left
  (x 0–300, y 285–305). A striped blue chute climbs the bank at
  x 165–215, y 230–290, so the water appears to run uphill. Water at
  dawn should be the brightest surface in the frame. Here it is barely
  there, and it has no reflection, sheen or mist.
- **The far range has a cone peak striped with regular horizontal
  bands** (x 735–835, y 40–135). The grey rock patches pasted onto the
  green slopes have flat tops (x 760–960, y 125–175 and x 160–230,
  y 140–175). They read as slabs, not rock.
- **The poplars are columns of flat leaf cards with hard outlines**
  (x 275–335, 360–445 and 495–575). At 30–60 m every card still shows,
  so the trees look like stacked paper.
- **The grass verges are a wall.** Grass meets the road in a hard
  vertical edge (x 0–460, y 290–330 and x 610–960, y 290–330). Nothing
  grows on the road edge or the dirt.

**What makes ours the smaller thing:** A is lit by one dawn sun through
air you can see, and the water and mist carry that light. B has no air
and no sun of its own, and its water is a grey band. It is the midday
frame, dimmed.

---

## Pair 2 (B9): two clips of the game's horse at dusk

**Can I judge it?** Yes.

**A and B differ, in one place only: the long shadow on the road ahead
of the horse.** In frames 1–42 the two clips match apart from codec
grain (about 37 dB everywhere). From frame 43 (1.8 s), B's shadow
stripe on the road fades while A's stays dark and hard. The strip is
x 580–960, y 334–348, from the front hooves to the right edge of the
frame. The gap is widest at frames 77–108 (3.2–4.5 s): there A shows a
crisp blue-grey bar the width of a pencil line, ruled straight to the
frame edge, and B shows only a soft, faint smear. The two converge
again by frame 143 (6.0 s), and from there to frame 192 they match.
The horse, the grass, the sky, the far hills and the timing are the
same in both.

**Faults a player would notice (in both clips):**

- **A ruled shadow stripe runs down the road** from the horse's
  forelegs out of frame (clearest in A at 3.2–4.5 s). It is not
  horse-shaped, it does not move with the legs, and it reads as a line
  painted on the road.
- **The horse:** see pair 6. The walk is a loop of four poses with a
  rigid body.
- **The hour does not reach the ground.** The grass in the foreground
  is the same green as at noon, only greyer.

**What makes ours the smaller thing:** the comparison is ours against
ours. Neither side has a dusk that touches the horse. A sunset sky
hangs over a scene lit as flat as day.

---

## Pair 3 (B9): a horse at a walk, at night (A still, B clip)

**Can I judge it?** Yes.

**A and B differ completely.** A (the reference) is a dark rider on a
grassy hill under a starfield and Milky Way. The trees are black
shapes and the grass is lit only by cold moonlight. B is the game's
walk at night.

**Faults in ours (B):**

- **It is day-for-night, not night.** The mean luma of the foreground
  grass is 38, and the grass keeps a saturated mid-green
  (x 0–960, y 360–540). The far meadows and hills are a lit blue-green.
  The sky is lighter than the hills, and it is overcast blue with
  pinkish cloud. There are no stars and no moon. A player sees a blue
  filter over the day scene.
- **The horse throws a shadow at night with no source in the sky.** A
  dark smear lies under and behind the hooves (x 180–350, y 345–360).
- **The horse:** see pair 6. The same four-pose loop.

**What makes ours the smaller thing:** A's night has a sky worth
looking up at, and the land goes black under it. B's night is the noon
scene turned blue, with nothing in the sky.

---

## Pair 4 (B9): a horse in the morning; a rider at dawn (A clip, B still)

**Can I judge it?** Yes.

**A and B differ completely.** A is the game's walk in the morning. B
(the reference) is a rider seen from behind, riding into a low sun in
haze. A god-ray bloom spreads from the horizon, the cacti and scrub
are rim-lit, the water shines, birds fly, and a long shadow runs back
toward the lens.

**Faults in ours (A):**

- **Morning looks like day.** A and pair 6 A (day) are the same frame
  with a different grade (luma 99 against 113, and slightly bluer). The
  sky is the same blue-and-white, there is no sun in the frame, no glow
  near the horizon and no haze. The grass is the same green.
- **One cue says it is not noon: a short, hard dark bar on the road
  behind the hind legs** (x 230–330, y 338–346, at 4 s). It is a bar,
  not a horse's shadow.
- **The horse is lit evenly from every side.** Nothing is rim-lit or
  back-lit.

**What makes ours the smaller thing:** the reference's morning is the
sun: it is the subject. Ours has no sun, so the hour is told only by a
grade.

---

## Pair 5 (B8): a yurt at about 8 m (stills)

**Can I judge it?** Yes.

**A and B differ completely.** A (the reference) is a real ger. Its
felt is wrinkled and sagging, orange straps cut into it, the door is
carved, it stands on a stone footing with gear around it, and smoke
rises from a stovepipe. B is the game's yurt.

**Faults in ours (B):**

- **A flat blue rectangle hangs in the air at the top right**
  (x 750–940, y 90–130), beside a white card tilted on the pole
  (x 730–785, y 90–165). It is meant to be a flag. It has no folds and
  no thickness, and it reads as a box. This frame fails B8 ("no box,
  stripe or slab") on its own.
- **The yurt is a smooth, faceted cone on a cylinder.** The roof is
  flat-shaded with straight black seam lines, and the wall is a clean
  band. There is no felt, sag, rope tension or wear. The hard blue
  shadow blotch on the roof (x 700–840, y 225–245) has a cookie-cutter
  outline.
- **The yurt is not seated.** Its wall meets the dirt along a hard,
  straight line (y 352) with no footing, darkening, or grass or dirt
  pushed against it.
- **Single grass blades stand on bare dirt** (x 0–960, y 360–540) like
  hairs stuck in the ground, one by one.
- **The yurt is cut off by the right edge of the frame,** so the
  subject is not all in frame.

**What makes ours the smaller thing:** A is a made thing with weight:
felt, straps, stones, smoke. B is a clean toy primitive with a box
for a flag.

---

## Pair 6 (B9): a horse at a walk, by day (A clip, B still)

**Can I judge it?** Yes.

**A and B differ completely.** B (the reference) is a dappled grey seen
from behind the rider, with a packed bedroll and tack, in deep
grass under a big cumulus sky. A is the game's walk.

**Faults in ours (A):**

- **The walk is a loop of four poses.** It repeats every 32 frames
  (1.33 s), and I counted the same four leg poses in all 24 tiles of
  the clip. The barrel, neck and head are rigid: there is no head nod,
  no swing of the back, and no swish of the tail. The tail is a fixed
  dark paddle.
- **The proportions are wrong.** The barrel is a long tube about four
  times the leg height. The neck sticks straight out and the head is
  thin. The legs are short sticks with white socks. A player sees a
  sausage on stilts.
- **A light seam runs the length of the barrel,** from shoulder to
  quarter (y about 265), like a stripe painted on.
- **The ground and the horse show no sign of each other.** The grass
  is not trampled and no dust rises. The shadow sits under the horse,
  but it is a soft blue pool.

**What makes ours the smaller thing:** the reference horse has mass,
tack and a working body. Ours slides through four poses with a body
that does not move.

---

## Pair 7 (B10): a rider meeting a storm, on a phone frame (clips)

**Can I judge it?** Yes, by sight. The sound I cannot judge.

**A and B differ completely.** B (the reference) has a black storm
front over the whole upper half from frame 1. A last sunlit cloud
closes up by about 3 s. Under the cloud the land stays lit gold-green,
and the rider turns toward it. A is the game.

**Faults in ours (A):**

- **No storm is ever visible.** For all 8 s the sky is blue with white
  fair-weather cloud. No front builds and no dark mass sits on the
  horizon. The brightness falls slowly, from a mean luma of 128 at
  frame 1 to 93 at frame 192, like an exposure being turned down.
- **At frame 88 (3.6 s) the whole frame flashes,** from luma 111 to
  148 in one frame, and then fades out over about a second. No bolt
  shows, the sky is still blue, and it reads as a fault, not
  lightning.
- **The sun goes out in one frame.** At frame 88 the horse's shadow
  disappears and never returns. Before that, the "shadow" is a dark
  amorphous blob on the grass, about 40 px to the right of the hooves
  with clear grass between them (x 215–275, y 625–700 at frame 12). The
  horse looks as if it is floating beside its own shadow.
- **Rain starts at about frame 120 (5 s)** as thin white streaks out of
  a blue sky with white clouds. Nothing about the sky changes.
- **The ground changes colour in patches.** The grass shifts from
  green to straw-yellow from about frame 64, in hard-edged patches, so
  the land looks retextured rather than darkened by weather.

**What makes ours the smaller thing:** the reference has a storm you
can watch, a heavy sky with the last light under it. Ours never shows
a storm: the light dims, there is one white frame, and rain falls from
blue sky.

---

## Pair 8 (B11): wind crossing grass and what stands in it (clips)

**Can I judge it?** Yes, by sight. The sound I cannot judge.

**A and B differ completely.** A (the reference) is a field of pale
silvergrass plumes under a black storm sky. Gusts travel through it
as waves: in a space-time plot of the grass band they are diagonal
streaks. B is the game: the camp, with a pole of prayer flags, a fire
and smoke, two yurts and people, in light rain.

**Faults in ours (B):**

- **The grass hardly moves.** The mean frame-to-frame change in the
  grass band (y 340–540) is 0.9 luma levels, against 10.3 in A. It is
  livelier for the first ~40 frames, then settles to about 0.6 from
  frame 48 (2 s) to the end. The space-time plot shows no front
  crossing the frame: what motion there is stays in place.
- **The streamers on the pole are rigid planks.** About ten coloured
  bars radiate straight from the pole (x 130–430, y 15–130). Across
  frames 1, 65, 129 and 192 their outlines change by no more than a
  few pixels. Ribbons in wind should flutter. These read as slabs.
- **No single gust moves grass, flags and smoke together.** The smoke
  starts at frame 1 as nothing. It thickens into a grey sprite above
  the fire by about frame 64 (2.7 s) and leans right by frame 192, on
  its own clock. The flags hold their pose throughout, and the grass
  is still.
- **The rain falls in sunlight.** Faint white streaks fall all the
  time, while the fire, blue sky patches and bright yurts read as fair
  weather.
- **The yurt's flag is the same flat blue box as pair 5's**
  (x 835–895, y 195–210).
- **The ground in front is bare dirt with single blades stuck in it.**

**What makes ours the smaller thing:** in A the wind is a thing you
see move across the land. In B nothing is pushed by the wind, and
grass, flags and smoke each move on their own clock or not at all.

---

## Pair 9 (B8): a ride along a road, on a phone frame (clips)

**Can I judge it?** Yes.

**A and B differ completely.** A (the reference) is a rider at a walk
on a rutted dirt track toward a timber trestle bridge, with conifers
on both sides. The horse's shadow is crisp, horse-shaped and joined to
the hooves. B is the game.

**Faults in ours (B):**

- **The rider is not on the road.** From frame 1 the dirt road is to
  the rider's right (x 255–400). The horse gallops through tall grass
  beside it, crosses a field, and ends on a dirt patch at frame 192.
- **The shadow is a detached blob.** A dark shapeless smudge sits
  behind and to the right of the horse, with a gap of ground between
  it and the hooves. It is clearest on the dirt at frame 192
  (x 195–265, y 700–830, about 30 px off the hooves).
  The horse looks as if it is floating.
- **The grass changes colour in hard-edged patches,** from
  straw-yellow (frames 1–70) to green (frames 120–192), with a visible
  edge where they meet.
- **The river ahead is a flat grey cobble band** with no water showing
  (y 85–135 in the frame-192 crop, full width).
- **A dark shadow patch lies on the grass mid-field with nothing to
  cast it** (x 270–400, y 560–600 at frame 192).
- **The eagle on the rider's fist floats free,** level with the
  rider's head and a hand's width out from it.

**What makes ours the smaller thing:** the reference seats the horse
on a road, with its shadow, ruts and a bridge that the road leads to.
Ours floats a rider across a field next to the road, under a shadow
that does not belong to it.

---

## Pair 10 (B7): grass at 1 to 2 m, the lens turning (clips)

**Can I judge it?** Yes.

**A and B differ completely.** B (the reference) is foxtail barley at
arm's length, shaken by wind. Every head is silky and lit through, the
stems are fine, and the depth of field is shallow. A is the game.

**Faults in ours (A):**

- **The blades are flat, single-colour triangles.** They are
  olive-yellow paper cut-outs with no change of tone along the blade.
  Light does not pass through them, and there are no seed heads, stems
  or tips. At 1–2 m the painted hand is gone: these are polygons, not
  brushwork.
- **Blocky shadow steps sit on the blades.** Hard, rectangular dark
  patches lie across the blades in stair-steps, plainly at 6 s in the
  lower left (x 0–320, y 340–520). They are shadow texels, so B8 fails
  here as well.
- **A dark red rectangle on a post hangs at the top of the frame**
  (x 475–625, y 0–40, frame 5). It is a flat untextured box. By 6 s
  the post has swung to the right edge (x 870–960, y 0–190).
- **Specks of colour float in the air** (a red one at x 660, y 155 and
  a blue one at x 903, y 181, frame 5). These are flowers at a
  distance, but they read as loose pixels.
- **The motion is mostly the turning lens.** The mean frame-to-frame
  change is 5.1, against 9.4 in B, and the blades sway together as
  stiff cards.

**What makes ours the smaller thing:** at arm's length the reference
is thousands of soft, lit, moving hairs. Ours is a few hundred hard
triangles in one colour, with shadow blocks on them.

---

## Pair 11 (B9): two clips of the game's horse at dusk

**Can I judge it?** Yes.

**A and B do not differ.** Every one of the 192 decoded frames is
identical: PSNR is infinite and there is no pixel difference at any
frame. Both are also frame-identical to pair 2 A and pair 12 A.

**Faults a player would notice (in both):** the same as pair 2 A. A
ruled dark stripe on the road ahead of the horse swells from about
1.8 s and is hardest at 3.2–4.5 s. The horse walks in a loop of four
poses with a rigid body (pair 6). The dusk sky does not light the
grass.

**What makes ours the smaller thing:** there is nothing to choose
between A and B. Against the reference dusk in pair 12, both lack a
low sun on the subject.

---

## Pair 12 (B9): a horse at a walk, at dusk (A clip, B still)

**Can I judge it?** Yes.

**A and B differ completely.** B (the reference) is a rider seen from
behind on a wet track at dusk. The puddle shows the pink-lavender
sky, the trees are black against it, the grass falls into shadow, and
the light comes from the sky alone. A is the game: the same footage as
pair 2 A and pair 11.

**Faults in ours (A):**

- **The colour of the hour stops at the horizon.** The sky band is
  apricot and violet (y 0–80). Below it the ground is lit evenly, and
  the grass is the noon green made greyer (mean luma 79 in the grass
  band, saturation 22 against 37 at noon). The horse is lit flat, with
  no warm side and no rim.
- **A ruled shadow stripe runs on the road** from the forelegs to the
  right edge of the frame (x 600–960, y 340–347). It swells from 1.8 s
  and is hardest at 3.2–4.5 s.
- **The horse:** a loop of four poses (pair 6).
- **Nothing in the scene reflects the sky.** There is no water, wet
  ground or sheen.

**What makes ours the smaller thing:** the reference's dusk is in the
ground as much as the sky: the puddle, the black trees, the grass
turning to shadow. Ours paints a dusk sky above a day scene.

---

## Pair 13 (B7): a valley and its ranges at about 2 km, by day (stills)

**Can I judge it?** Yes.

**A and B differ completely.** B (the reference) is a broad green
valley floor, a track across it, a snow-streaked range under heavy
cloud, and true aerial perspective over kilometres. A is the game,
and **it is not a 2 km view.** It is the pair 1 camera at noon: a dirt
road fills the bottom half at 1–10 m, with verges, poplars and a river
band. The range is a backdrop above it.

**Faults in ours (A):**

- **It does not show its subject.** No valley floor is visible at
  distance. The nearest 10 m of road takes about 45 % of the frame.
- **The range is a flat backdrop.** The tone barely grades from the
  middle distance to the peaks, so there is no aerial perspective, and
  no cloud shadows fall on the slopes.
- **A cone peak is striped with regular horizontal rock bands**
  (x 735–835, y 40–135). Grey rock patches with flat tops are pasted on
  the slopes (x 760–960, y 125–175 and x 160–230, y 140–175). They read
  as stripes and slabs.
- **The river is a pale grey cobble band** (y 265–310). A flat blue
  ribbon lies along it, and a striped blue chute climbs the bank
  (x 165–215, y 230–290). The water appears to run uphill.
- **The poplars are leaf cards.** Every card is outlined at 30–60 m
  (x 275–575).
- **The verges stand in hard walls** along the road edges
  (y 290–330).
- **The dirt road is a large mottled texture.** Its blotches repeat at
  about 100 px across the foreground.

**What makes ours the smaller thing:** the reference has distance you
can feel, layer after layer of land going blue into cloud. Ours has
a foreground road and a backdrop, with nothing between them.

---

## Pair 14 (B11): wind crossing a field, fixed lens (clips)

**Can I judge it?** Yes, by sight. The sound I cannot judge.

**A and B differ completely.** A (the reference) is a green barley
field. Big gusts roll through it in visible waves that cross the
frame, the heads bow and spring back in bands, and the light ripples
over the crop. B is **the same game clip as pair 8 B,
frame for frame**: the camp, the flag pole, the fire and smoke, rain,
and sparse blades on dirt.

**Faults in ours (B):** the same as pair 8.

- **The grass is all but still.** The mean frame-to-frame change is
  0.9 luma levels in the grass band, against 19.7 in A: about a
  twentieth of the reference. No wave crosses the frame at any frame.
- **There is no field.** In the foreground, single blades stand on
  bare dirt (x 0–960, y 330–540), so there is no mass for wind to show
  in.
- **The streamers on the pole are rigid bars** that hold their pose
  for all 8 s.
- **The smoke drifts on its own clock,** and rain falls from a
  partly blue sky.

**What makes ours the smaller thing:** A's wind is the picture. B has
no field and no gust, only a camp that stands still in the rain.

---

## Pair 15: my own view, played by hand at 402 × 874

**What I chose and why.** I chose the ford, (1.5, 212), facing north at
06:12, in clear weather, ridden by hand. I chose it because pair 1
claims "a river bank at first light", and the frame on the page showed
neither a river nor first light. I wanted to see whether the game
does better when a player is actually there, on the water, at that
hour, and whether the bank, the water, the horse and its shadow hold
up under a player's own input and camera.

I ran `node tools/compare/ride.mjs --session nalati-review-opus-ground-light --at 1.5,212,3.14 --hour 6.2`
and fed it `walk`, `look` and `shot` commands. The game ran in real
time from that point.

**What I tried:**

1. I took a shot in place: the bridge ahead, the camp-side bank beyond
   it, and a mountain against a pink sky.
2. `walk 4 14` (a walk), then `look 160 0` and `look -320 0` to pan
   right and left along the river.
3. `look 160 0`, then `walk 6 30` twice (a trot). The camera had
   turned, so the horse waded across the river instead of taking the
   bridge.
4. `look 0 60` to look down at the water around the horse.
5. `walk 5 56` (a gallop) up the far bank, then `look 400 0` to swing
   the camera round toward the poplars and the low sun.

**What I understood:**

- **Here the hour reads, unlike pair 1.** At 06:10 the sky is pink and
  apricot, and the haze over the range is lilac. The gravel banks pick
  up the warm light, and the river has real water: a blue moving
  surface with small warm glints. The first-light pair on the page
  shows less than the game can.
- **The horse wades with no contact.** Mid-river (third and fourth
  shots), the legs simply stop at a flat opaque water sheet. There is
  no splash, ring, wake or wet line, and the hindquarters are a dark
  lump sitting on the water. The bank-to-water seam is a ruled pale
  line.
- **The eagle on the rider's fist floats free.** It hangs about
  80 px (at 2× scale) out from the rider's shoulder, in every shot.
- **Boxes in a played frame.** Galloping up the far bank (shot 8), the
  top-left third of the screen was crossed by **large translucent,
  dithered parallelograms**. These were near-camera foliage cards
  fading out as a screen-door pattern, laid over the mountain and sky
  (x 0–430, y 120–620 of the 804 × 1748 shot). It is exactly the "box,
  stripe or slab in a played frame" that B8 forbids, and a player
  would see it every time the camera brushes a tree.
- **The banks show cut slabs and a repeating ripple.** The grass bank
  ends in a raw vertical cut over the gravel, and the gravel carries a
  repeating ripple pattern for its whole width.
- **The quest line reads "Dusk falls" at 06:10 in the morning.** That
  is a HUD fact, not a look fault, but it fights the hour.
- **Input:** a walk at 14 px moved the horse only about 5 m in 4 s, and
  the look drags turned the camera smoothly. The game kept to the
  60 Hz clock, and the hour stayed at 06:10 for the whole minute.

**What I wanted to do again:** cross on the bridge rather than through
the water, to see whether the hooves and planks seat on each other.
Sit still at the ford for a few game-minutes to watch the light change
toward 07:00. Ride the same stretch with `weather: storm`, to see
whether a front can be watched coming over the range here, since
pair 7 never showed one.

**What makes ours the smaller thing here:** the hour and the water are
better in play than the page shows. The things that touch, though,
are not there: a horse in a river with no water around its legs, a
bird held by nothing, and foliage that turns into dithered boxes when
the camera comes close. Those are what a player would notice first.
