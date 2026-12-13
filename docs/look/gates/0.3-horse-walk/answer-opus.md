# Review 0.3-horse-walk: the horse at a walk

Reviewer: **opus** (Claude Opus 5.5, `claude-opus-5-5`).

Frame numbers below are the page's own (1 to 192; frame n is at
(n-1)/24 s). Pixel figures are measured on the 960 by 540 clips.

## Before the pairs: the page is broken for the film

Served with `node tools/compare/serve.mjs 0.3-horse-walk` (it came up on
26186). Both film clips the page asks for, `refs/b967f4d18f5b8e1c.mp4`
(pair 2, side B) and `refs/db9d766284a10570.mp4` (pair 3, side A), return
`404 not found`. In the browser both `<video>` elements sit at
readyState 0 with media error 4. As served, pairs 2 and 3 show a black box
where the film should be. I judged those two pairs against the film in
the reference pack instead:
`~/projects/game-demos/nalati-side/refs/film/film-wild-25m-walk-sage-clip-01.mp4` (1280 by 720,
24 fps, 192 frames: wild horses walking through sage, 25 m, long lens).
That is the clip the page's wording names, but I could not check that the
page meant this exact cut, or the "shot long" crop of it for pair 2.

A second fact the page does not say: pair 1 A, pair 2's game side and
both sides of pair 4 decode to the same frames (framemd5 is the same on
all 192 frames, the MSE between them is 0). It is one capture shown four
times.

## Pair 1

**Can I judge it?** Yes. It is all picture.

**Do A and B differ?** Yes, on every frame, and only on the horse. The
grass, road and sky are the same pixel for pixel.

- **In B the whole horse sits 3 to 4 px lower than in A**, which is about
  4 to 5 cm at this range. The topline at x = 480 is 236 in A and 240 in B
  at frame 1, 238 and 241 at frame 25, 256 and 260 at frame 97, 279 and
  283 at frame 177. Every frame I sampled (every 8th) shows the same
  3 to 5 px drop. The head goes down with it: at frame 1 the ear tip is
  about 3 px lower in B.
- **The hooves don't drop, so in B they sink into the road.** The ground
  line under the hooves is at the same row in both (about y 334 at
  frame 1). In A each hoof is a black block about 5 px tall under a white
  sock. In B the sock has slid down 3 to 4 px and the black hoof is a 1 to
  2 px sliver: the hoof is buried. At frame 1, column 590 (near fore):
  A's sock runs from y 310 to 328, then the hoof from 329 to 333; B's sock
  runs from 314 to 333, then the hoof from 334 to 335. The other three legs
  show the same.
- Because the body shifts, the horse's whole outline differs between the
  two: back, belly, the pale stripe along the barrel, the muzzle edge and
  the tail line. A difference image shows the full silhouette as a thin
  double line on every frame.
- I found nothing else that differs: same gait phase, same timing, same
  colour (mean luma 118.98 against 119.02).

At play speed a player would see B as a horse wading ankle-deep in the
road, a shorter-legged, heavier-looking animal whose hooves never land.
A at least puts a hoof on the ground.

**Faults a player would notice, in both A and B** (it is the same walk):

1. **The body is a tube, about twice as long as it is tall.** Chest to
   buttock is about 230 px and the withers stand about 122 px off the road
   (frame 1). That is close to 1.9 to 1. Every horse in the film is
   roughly square, body length about equal to height. Ours reads as a
   dachshund or a stretched toy from the first frame to the last.
2. **The legs are short, thin sticks with no working joints.** No knee
   folds or hock flexes you can read, no fetlock breaks over, no hoof
   flips up behind as it leaves the ground. The white socks are flat,
   evenly lit bands like tape, and the hooves are black wedges. At
   frames 4 to 8 and 16 to 19 the near hind swings forward as one rigid
   stick.
3. **The hooves skate.** The camera tracks the horse, so the road scrolls
   under him at about 14 px a frame. A planted hoof should scroll with
   it. Instead the near fore that lands at frame 1 drifts back only
   599 → 524 px over frames 1 to 15, about 5 px a frame. Over those
   15 frames the road moves about 200 px, so the hoof slides forward over
   the ground by about 120 px, a third of a body length, in every stance.
   All four legs do this. At play speed the feet look as if they paddle on
   ice while the ground streams past.
4. **The tail is frozen.** The tail's rear-most pixel sits at x = 338 on
   every one of frames 1 to 72. It is a dark club that never sways, swings
   or lifts with the stride. In the film every tail moves.
5. **A pale stripe runs the length of the barrel**, shoulder to croup, at
   the same height in every frame. With the length, it makes the body read
   as a pipe, not ribs and muscle. No shoulder or quarter mass shifts under
   the coat as the legs move.
6. **The neck is thin and set straight up and forward, the head small**,
   with one spike for ears, and the mane is a thin dark edge. There is a
   head nod: the nose moves about 8 px forward and back and 6 px up and
   down every 11 frames, two nods a stride. But it is small and perfectly
   regular. No give through the neck, no look around, no change in eight
   seconds.
7. **A bluish rim runs along the belly and legs**, and the shadow is a flat
   blue-grey smear stretched along the road under him. It does not grow
   or shrink at the hooves, so it does not seat him.
8. **He walks fast for a walk.** A stride is about 22 frames (0.92 s), and
   the road moves about 336 px/s, which is roughly a body length a second.
   With the feet skating, it reads as a horse being slid along at a brisk
   pace while his legs mark time.
9. **Capture faults that colour the read:**
   - The horse sinks down the frame through the clip: the topline at
     x = 480 goes from 236 (frame 1) to 282 (frame 185), and the hooves
     from y 335 to 353 by frame 72. The framing drifts and the hooves end
     near the foreground grass.
   - The road's steps alternate about 11 and 17 px a frame (frames 1 to 24
     and on). It is a 60 Hz game cut to 24 fps on a 2-then-3 cadence, so
     the background judders on every pan.

**What makes ours the smaller thing:** the horse is a shape on a scrolling
road, not a weight on the ground. A long rigid tube on short peg legs,
whose hooves never take his weight (they skate), whose tail and body never
answer the step, and whose one sign of life, the nod, repeats like a
metronome. It is not taste.

## Pair 2

**Can I judge it?** The page cannot be judged as served: side B (the film)
is a 404 and shows black. Against the pack's film clip, yes.

**Which is which:** A is the game, B is the film. A is the same capture as
pair 1 A and pair 4, frame for frame.

**Faults in ours a player would notice, against the film:**

- **Proportion.** The film horses (dun, white, bay, chestnut) are deep,
  round-barrelled and about square, with long legs about as long as the
  body is deep, heavy necks and big heads. Ours is about 1.9 times longer
  than tall, with peg legs and a pin head (frame 1 onward). Even at 25 m
  and soft with haze, any film horse reads as more animal than ours at
  10 m.
- **Legs.** In the film, frames 157 to 189, the bay and the chestnut fold
  knee and hock on every step. The fetlock bends and the hoof leaves the
  ground and comes down, and the bay's shadow meets each hoof. Ours swing
  stiff from the top (frames 4 to 8, 16 to 19) and slide while planted
  (frames 1 to 15).
- **Weight.** The film horses' backs and quarters roll with each step; the
  bay's head drops and lifts with its own rhythm. Ours bobs a few pixels on
  a fixed 11-frame beat and nothing rolls.
- **Life.** The film has eight seconds of choices: horses pause, turn
  heads toward each other and the camera, change pace (the foal breaks
  into a trot at the end), and swish tails. Ours does one loop for eight
  seconds: frozen tail, fixed head carriage, same stride.
- **Surface.** The film coats have muscle shading, darker points, manes
  and tails of hair catching light. Ours is one flat brown with a pale
  stripe down the barrel and a blue rim. The painted style is allowed;
  what isn't there is mass under the paint.
- **Ground contact.** In the film each hoof stands in its own small shadow
  in the dust. Ours has one long blue smear and hooves that skate.

**What makes ours the smaller thing:** the film horses carry weight and
decide things. Ours is a rigid, wrongly proportioned shape that loops a
leg cycle while the world slides past. Proportion, joints, contact and the
frozen tail come before any question of style.

## Pair 3

**Can I judge it?** Not as served: side A (the film) is a 404 and shows
black. Against the pack's film clip, yes, though the film has no horse
coming three-quarter ahead at a walk, so this pair can only be judged as
"does this read as a living horse" against film horses.

**Faults in ours (side B) a player would notice:**

- **From this angle the length hides itself**, which only confirms pair
  1: from three-quarter ahead (frames 1, 7, 13, 19 and on) he looks
  near-normal in the body. The side view is where the tube shows.
- **Stick legs again.** Four thin, even-width poles with white bands, no
  knee or hock shape, no hoof lift you can read at this size. At 10 m he
  is small in frame (about 90 px tall), so the legs read as four lines
  scissoring.
- **A blue patch shows on the chest and belly**: a cold blue fill on the
  underside, from the girth to the forearm, on every frame. Nothing in the
  scene is that colour near him. It looks like a texture or lighting fault,
  not a shadow.
- **The white blaze is a hard, flat white strip** down the face, brighter
  than anything else on him. With the black head it is the one thing the
  eye finds, and it does not move with the nod.
- **The tail and mane are hidden or inert.** No hair moves anywhere on
  the horse in eight seconds.
- **The head nod is the same small metronome**, and the horse holds one
  bearing across the whole clip. No look, no ear, no change.

**What makes ours the smaller thing:** with the length hidden, what's
left is a dark, small, stiff-legged figure. Its only motion is a
mechanical leg cycle and a small nod, against film horses that move as
whole bodies and look at things. Not taste.

## Pair 4

**Can I judge it?** Yes.

**Do A and B differ?** **No. A and B are the same frames.** I found no
difference on any of the 192 frames: decoded frame hashes match on every
frame and the MSE is 0. They are also the same frames as pair 1 A and
pair 2's game side.

The faults are therefore those listed under pair 1 (tube body, peg legs,
skating hooves, frozen tail, barrel stripe, blue rim, metronome nod,
drifting frame, judder), at the same frames.

**What makes ours the smaller thing:** as pair 1.

## Pair 5: my own view

**What I chose and why:** the view a player actually has, in the saddle
at 402 by 874 with my thumb on the stick, through `ride.mjs` (session
`nalati-review-2`). Pairs 1 to 4 are all lenses the player never holds.
The question that matters for a riding game is what the walk looks like
from where you sit. I recorded the screen at 30 fps with
`agent-browser record` while I rode.

**What I tried, in order:**

1. `walk 9 14`: the stick pushed up 14 px for 9 s, a walk, with the chase
   camera behind as the game starts it.
2. `look 160 0`, then `walk 8 12`: I swung the camera to the horse's near
   side and pushed up again, hoping to watch him walk side-on.
3. `steer 8 13 0`: the stick pushed right 13 px with the camera still to
   the side, which finally walked him side-on across the screen at about
   4 to 5 m.

**What I understood:**

- **From behind (try 1) you can barely see the horse walk.** The rider
  and saddle cover the back and the quarters. The thin hind legs alternate
  a little under a **stiff black blade of a tail that hangs straight and
  never swings** (seconds 3 to 4, every frame). The **potion button sits
  exactly over the hooves**: the ground contact, the one place where a walk
  shows its weight, is under a UI disc for the whole ride. The thumb stick
  covers the lower left of the horse.
- **"Up" on the stick means "away from the camera"** (try 2). When I
  swung the camera to the side and pushed up, he spun within about a
  second to face away, and I was back to a view of his rear. You cannot
  watch your own horse walk unless you steer across the camera.
- **Side-on under a rider at close range (try 3), he looks more like a
  horse than in the pairs**: a mane shows, the neck is heavier and the
  body less tubular. It is either a different, closer model than the one
  in pairs 1 to 4, or the tube is far less obvious with a rider on. But
  the walk is the same at heart. The tail is a rigid fan that never moves
  through 8 s. The head barely nods. The rider sits on him like a peg,
  with no hip or shoulder answering the horse's step. **The thumb stick
  covers his hind legs and the dash button his chest** for the whole
  pass, so on a phone the near hind is never in view.
- In the first frames after spawning (the screenshot before try 2), he
  stands with his forelegs splayed apart like a sawhorse.

**Faults a player would notice in this view:** UI over the hooves and hind
legs in every frame of every try; a frozen tail; a rider with no
connection to the gait; a nod too small to see at phone size; a walk you
must steer sideways to see at all.

**What makes ours the smaller thing:** from the saddle the walk has no
signals. In the film a walk shows in the tail, the head and the rhythm of
the back. Here the tail is stiff, the head barely moves, the rider is
rigid, and the hooves are under a button. The player feels movement only
because the ground slides.

**What I wanted to do again:** ride him side-on with nothing over his
legs, slower, to see whether the skating from pair 1 is also there under a
rider at close range. The stick and dash button made that impossible
here, and I did not get a clean read of planted hooves. I also wanted to
shoot the same close side view through `capture.mjs`, to settle whether
the closer, less tubular horse is a different model or the same one, but
I kept to the one view I chose.
