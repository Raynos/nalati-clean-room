# 0.9 horse and rider: review

Model: opus (Claude Opus 5.5, `claude-opus-5-5`).

Method: I read every clip on the page frame by frame (I pulled frames from
the page's own media with ffmpeg: full-res stills, stride strips and zooms).
For the two pairs where both sides are the game, I also compared every
decoded frame (PSNR and difference images). Frame numbers are 0-based, at
24 fps (frame 48 = 2.00 s). "Ours" means the game side.

---

## Pair 1 (B1): gallop, side-on, about 10 m

**A** is the reference (a black horse at a gallop across sand, the camera
behind and to the side). **B** is ours. They differ in every frame.

1. **Can I judge it?** Yes.
2. **Faults in ours:**
   - **The bird floats.** A falcon hangs in the air about half a metre
     behind and above the rider's head, touching nothing (clearest at
     f24–35 and f30). It bobs on its own beat, out of step with the rider.
     At this distance it reads as a stray brown blob that follows the
     rider around.
   - **The rider is a peg.** He sits bolt upright through the whole gallop:
     no forward seat, no give at the hips, no visible hands or reins, no
     legs down the horse's side. From f0 to f191 he only rides up and down
     with the horse. A gallop with a passenger who isn't riding costs the
     player the feeling of speed.
   - **The horse is a stiff tube on legs.** Across a full stride (f0–11)
     the back line hardly changes and the neck and head do not pump. The
     legs cycle under a body that does not pitch. The tail is a flat dark
     paddle held straight out behind and never swings. The mane is a thin
     ridge. In A the whole body rocks, the head reaches and the tail lashes.
   - **Nothing comes off the ground.** No dust, no thrown earth, no
     hoofprints on the road (f0–90). A leaves sand puffs and a trail of
     prints behind every stride.
   - **The legs disappear.** From about 3 s (f72) he leaves the road. Tall
     grass then swallows the hooves and much of the cannons through f96–191,
     so the gallop reads as a body sliding over the grass.
   - **The horse is pinned to the frame.** The camera locks onto him while
     the ground and hills slide past. In A the horse moves through the
     frame and away. Ours looks like a treadmill.
   - **The shadow** is a soft blue smear under the belly. A's shadow is a
     sharp cast shape with legs in it.
3. **What makes ours the smaller thing?** Ours has no weight. A body that
   does not pitch, a rider who does not ride, a tail that does not move and
   ground that is never touched together make a cut-out pulled along a track.
   It is not a matter of taste.
4. No job on this pair.

## Pair 2 (B19): a herd at a full run, close, phone frame

**A** is the reference (chestnut horses running past, filling the frame).
**B** is ours. They differ in every frame.

1. **Can I judge it?** Yes. The pack's clip is 7 s, not the bar's 10, so
   I judged 7 s.
2. **Faults in ours:**
   - **See-through horses.** At f34–49 (1.4–2.0 s), horses passing within
     a few metres of the lens are drawn in a screen-door stipple. Several
     dithered bodies are half-there, and they cross the rider and each other
     at the most dramatic moment of the shot. A player sees ghost horses.
   - **It is not close.** The camera sits far behind the rider, who is a
     figure about a tenth of the screen tall in the lower middle. No horse
     ever fills the frame. A is nothing but horse: flanks, manes, muscle and
     legs at arm's length.
   - **The herd leaves.** At f0 there is a dense mass of horses ahead and to
     the left. By f84 (3.5 s) a handful are left. By f126 (5.25 s) there are
     one or two, and by f147 there are none, with a grey rock filling the
     bottom right. The last two seconds of "the run beside the herd" are a
     lone rider in a field.
   - The herd horses are small, uniform silhouettes with stiff tails, and
     their manes never fly. There is no dust over the herd.
   - Half the frame is sky, which is wasted on a phone.
3. **What makes ours the smaller thing?** Ours keeps the herd at a distance
   and then loses it. A puts you inside it. On top of that, ours shows ghost
   horses at the one moment they come near.
4. No job on this pair.

## Pair 3 (B3): rider chest-up at a walk, about 2 m, by day

**A** is the reference (a still: a rider on a grey horse by a misty lake,
reins in hand). **B** is ours (a clip). They differ throughout.

1. **Can I judge it?** Yes, for the look. A is a still, so I cannot compare
   motion.
2. **Faults in ours:**
   - **No reins, no bridle.** The bar asks for hands on the reins. Ours has
     both hands laid flat on the horse's neck, one on top of the other, for
     all 192 frames. There is no rein, no bit and no headstall. Each hand is
     a single paddle with the fingers merged, and the far hand slips into
     the near cuff (f0, f60). A has a hand closed on the reins, reins running
     to the bit, and a bridle.
   - **The face is a faceted block** with tiny painted eyes and a painted
     mouth. It does not change in 8 s: no blink, no glance, no breath. The
     hair is a flat brown slab behind the ear.
   - **The framing cuts the head.** The hat's feathers and the falcon are
     cut off by the top edge in every frame. There is no headroom.
   - **The horse's neck is a dark flat slab** with a thin saw-tooth edge for
     a mane. There is no horse head in shot at all. A shows the horse's head,
     a full mane, the bridle, the saddle and the rider's leg.
   - **Hardly any motion at a walk.** The rider bobs a few pixels across 8 s.
     The shoulders, head and arms never answer the horse's walk.
   - The light is flat and even, with no rim or modelling. A's figure has
     backlight and atmosphere.
3. **What makes ours the smaller thing?** The rider is not holding anything
   and not riding anything we can see. Ours is a figure resting on a dark
   slab. A is a man on a horse with reins in his hand.
4. No job on this pair.

## Pair 4 (B1): canter, close, about 3–4 m, three-quarter ahead

**A** is the reference (a rider on a dun horse, the camera chasing
alongside, ground rushing). **B** is ours. They differ throughout.

1. **Can I judge it?** Yes.
2. **Faults in ours:**
   - **The horse's head is cut off by the right edge** at f0, f40 and f120.
     The muzzle is lost on and off through the clip. The lens is nearer side
     than three-quarter ahead.
   - **The head is a box** with a white stripe painted down it. No eye
     reads, and there is no bridle, no reins and no tack beyond a cloth.
   - **The neck is one thick slab** joining the head to the body without a
     throat.
   - **The legs are sticks** with hard white sock bands and black block
     hooves.
   - **The back stays flat through the stride** (f60–75), with none of the
     rocking-horse rise and fall that makes a canter a canter.
   - **The rider's leg is a brown boot block** hanging with no stirrup. He
     is upright and his arms are hidden.
   - The tail is stiff. Grass does not part, and nothing kicks up from the
     road.
   - At 3–4 m every facet shows: the low-poly body and neck catch light in
     flat planes. The painted style does not excuse missing finish at this
     range.
3. **What makes ours the smaller thing?** Up close there is not enough horse
   to look at: a boxy head with no tack, a slab neck, a body that does not
   rock, and a framing that cuts off the head. A has a living, rocking horse
   and a rider working the reins.
4. No job on this pair.

## Pair 5 (B1): two clips of ours, canter, side-on, about 10 m

**A and B do not differ.** Every one of the 192 decoded frames is
identical (PSNR infinite on all frames), and so is every frame I looked at
by eye. (The same footage is the game side of pair 7 and side A of pair 9.)

1. **Can I judge it?** Yes.
2. **Faults:** the same as pair 7 (see there). There is no difference
   between A and B.
3. With no difference between the two, there is nothing to rank.
4. No job.

## Pair 6 (B3): rider chest-up, about 2 m, in low light

**A** is the reference (a still: a rider at dusk by a lake). **B** is ours
(a clip). They differ throughout.

1. **Can I judge it?** Yes, for the look.
2. **Faults in ours:**
   - **Low light is not on the rider.** The sky is purple-gold, but the
     figure is lit as flatly as by day, just tinted. There is no backlight,
     no rim, no falling-off into shadow, and the face is as readable as at
     noon. The hour shows in the sky only. In A the figure sits into the
     dusk: dark side, rim of light, fog behind.
   - **The same rein-less paddle hands** lie flat on the neck for all 8 s.
     There is no bridle.
   - **The head jerks against the frame.** From frame to frame (f0–11) the
     rider's head and shoulders jump up and down in the picture, and the
     falcon behind his head flickers in and out of sight. The head is near
     the top edge or touching it (f0, f72).
   - The face is a block that does not change. The horse's neck is a slab
     with a jagged edge for a mane.
3. **What makes ours the smaller thing?** The hour never reaches him. A is
   a man in the light of a time of day. Ours is the day figure under a
   coloured sky, still holding nothing.
4. No job on this pair.

## Pair 7 (B1): canter, side-on, about 10 m

**A** is ours. **B** is the reference (a palomino loping round an arena,
a rider in the saddle). They differ throughout.

1. **Can I judge it?** Yes.
2. **Faults in ours:**
   - **No rocking.** Across a stride (f0–15) the back line and the rider
     stay level. The canter's lift-and-drop through the forehand and the
     head nod are missing. In B the horse rocks, the head nods each stride
     and the rider's seat follows the horse.
   - **The rider is fixed upright.** There are no reins in his hands and the
     falcon floats free beside his head (f0–191).
   - **The tail is a stiff paddle and the mane is a thin ridge.** B's tail
     swings and flows.
   - **The hooves vanish.** From about f96 (4 s), the horse leaves the road
     for tall grass and the hooves and lower legs are lost.
   - There is no dust. B's palomino kicks dust from the arena floor every
     stride.
   - The camera locks onto the horse while the ground slides past.
3. **What makes ours the smaller thing?** Ours has no rocking motion and no
   rider who rides. B, filmed on a phone in a dusty arena, still has a
   canter, because the horse rocks and the rider goes with it.
4. No job on this pair.

## Pair 8 (B1): horses at a walk with a rider among them, about 35 m

**A** is ours. **B** is the reference (a Nalati herd on a slope with a rider
among them, snow peaks behind). They differ throughout.

1. **Can I judge it?** Yes.
2. **Faults in ours:**
   - **Dithered horses.** At f24 (1.0 s) two horses in the middle of the
     field (a grey and a black) are drawn in see-through stipple.
   - **Horses pass through each other.** At about f130 (5.4 s) the black
     horse in front and the brown horse beside it share space. A palomino's
     head runs into another body at right.
   - **A wall of horses.** About a hundred horses stand packed in one band
     across the field, shoulder to shoulder, all the same size. B has a herd
     of a few dozen, loosely spaced, with mares, foals and yearlings, heads
     down grazing, each body different.
   - **Every horse is the same mould.** The silhouettes are interchangeable
     and only the coat colour changes. There are no foals.
   - **The rider is lost.** At 35 m in ours he is a dark speck in the middle
     band, with nothing to set him apart. In B he sits above the herd and
     reads at once.
3. **What makes ours the smaller thing?** Ours is a crowd of copies with
   ghosts and collisions. B is a herd of different animals with families in
   it, and a man among them.
4. No job on this pair.

## Pair 9 (B1): two clips of ours, canter, side-on, about 10 m

**A and B differ, in every frame from f0 to f191**, and only on the horse.
The background, camera and rider are identical (PSNR about 31 dB on every
frame, with the differences only along the horse's outline, blaze and
socks).

- **B's horse sits lower than A's.** At f60 the ears are about 3 px lower
  in B, and the white socks and hooves are lower by the same amount. At
  f140, on the grass, a hoof A shows is buried in grass in B and a sock
  reaches further down.
- **B's rider stays at the same height as A's** (the hat top is at the same
  pixel row at f60). So in B the horse has sunk into the ground by a few
  centimetres while the rider holds his height above it.
- The horse is lower in B on every frame.

1. **Can I judge it?** Yes, by scrubbing.
2. **What a player would notice:** at 10 m this is 2–3 px, so at play speed
   it barely shows. On the road (f0–90) B's hooves look shorter and flatter,
   as if pressed into the dirt. On the grass (f96 on) more of each hoof is
   gone. A player who looks at the feet would see B's horse wading.
3. **What makes B the smaller thing?** B's horse does not stand on the
   ground: his feet go into it.
4. No job.

## Pair 10 (B1): a rider at a walk, far off

**A** is the reference (a rider walking toward the lens at about 250 m on
scrubland). **B** is ours (side-on at a walk, said to be about 80 m). They
differ throughout. The distances are not matched, so I judged what ours shows
at its own distance.

1. **Can I judge it?** Partly. The distances and angles differ, but I can
   judge whether ours reads at range.
2. **Faults in ours:**
   - **Tall grass covers him.** The foreground grass band rises through the
     clip. By f144–191 it reaches the horse's hooves, and by the end it
     cuts across the legs.
   - **The walk barely reads.** The legs move in small steps (f0–12, f180)
     and the body does not nod. At this size a walk should show as the head
     nodding and the legs swinging.
   - **The falcon reads at range.** Even at this distance it is a dark blob
     floating above the rider's shoulder, apart from him (f0, f180).
   - The horse is pinned to the frame while the yurts and trees slide past.
     No dust comes up.
   - The silhouette does read as horse and rider, with the head, the hat,
     and the white socks catching light.
3. **What makes ours the smaller thing?** At range ours is a clean cut-out
   that does not walk. A is a tiny rider in haze who is still plainly
   walking. The haze and dryness of A's landscape are taste only, but the
   walk not reading is not.
4. No job.

## Pair 11 (B1): trot, side-on, about 22 m

**A** is the reference (a black horse running across sand, away and then
across; it is a canter or gallop, not a trot). **B** is ours (a trot, side
on). They differ throughout.

1. **Can I judge it?** Partly. The reference is not a trot, so I judged our
   trot against what a trot is, and the finish against A.
2. **Faults in ours:**
   - **No bounce.** Across a stride (f0–15) the back and the rider stay dead
     level. A trot is the bouncy gait: two-beat, with the body springing
     between diagonal pairs and the rider posting or bumping. Ours glides.
   - **The legs shuffle low.** The feet hardly lift and there is no clear
     suspension between diagonals.
   - **The rider is fixed**, with no rise or fall and no reins.
   - At f168 and after, a grey rock slab slides into the bottom of the frame
     in the foreground.
   - There is no dust and no hoofprints. A leaves prints and puffs.
3. **What makes ours the smaller thing?** Ours does not move like a trot. A
   different gait in the reference does not change that: ours has no spring
   in it at all.
4. No job.

## Pair 12: my own view

**What I chose:**

- **A capture:** a gallop, lens three-quarter from behind (angle -35),
  6 m off, 1.6 m up, fov 45, at dusk (18.6). I ran it with
  `tools/compare/capture.mjs --control --scene compare/ride`.
- **A ride by hand** at 402×874 with `tools/compare/ride.mjs --hour 18.6`.

**Why:** at a gallop, a player mostly sees the horse from behind and to the
side. The page shows no rear view and no gallop at dusk. I wanted the rump,
the tail, the rider's back, the falcon from behind and low sun on all of it.

### The capture (8 s)

The horse turned with the road, so most of the clip is side-on. The rear
three-quarter view shows best around f120.

1. **Can I judge it?** Yes.
2. **Faults:**
   - **The falcon floats free.** From behind (f120) it is plainly in the
     air: a bird about 40 cm off the rider's shoulder, attached to nothing,
     bobbing on its own. It is the first thing the eye goes to.
   - **The rider's leg is a block** with no stirrup. There are no reins and
     the back is upright.
   - **The flying phase looks like a rocking horse.** At f48–53, all four
     legs are tucked under the body at once while the body stays level.
   - **The tail is a flat paddle** held level with the back. The rump is a
     plain smooth shape.
   - **Dusk light is flat on the horse.** The coat shows no warm side or
     dark side; the hour is in the colour of the hills only.
   - No dust comes off the road in 8 s of gallop. Grass swallows the hooves
     once he is off the road (f72 on).
3. **What makes ours the smaller thing?** From behind, what makes the ride
   (the rider's seat, the tail, the ground being struck) is exactly what is
   missing, and the floating bird sits in the middle of it.

### The ride by hand

**What I tried**, in the saddle on the Kings Road at 18:30, with my own
screenshots from the ride tool:

1. A shot at rest.
2. Four seconds with the left stick pushed 12 px (a walk).
3. Four seconds at 30 px (a trot).
4. Five seconds at 56 px, the rim (a gallop).
5. A right-thumb drag of 160 px to swing the camera to his side.

**What I understood:**

- **At the walk I could not tell he moved.** After 4 s at 12 px, the
  picture was nearly the same as at rest. The quest distance still read
  95 m and the difference image showed only a slight shift. At 30 px the
  distance went from 95 to 105 m. At the rim it went from 105 to 140 m in
  5 s, and he ran off the road onto the grass where the road bent.
- **My left thumb covers the horse.** The riding camera sits low behind
  him and puts horse and rider in the lower left, about a fifth of the
  screen tall. The stick's ring lies over his legs and lower body in every
  moving shot. The right-hand buttons crowd in next to the rider. On a
  phone I was looking at my own thumb more than at the horse's legs.
- From behind at a gallop the legs hardly read: a dark rump and two white
  socks.
- After the drag, the side view caught him mid-stride, still carried by
  the gallop after I let go. Seen this way he is whole, and he is the same
  tube body with a paddle tail and a floating bird.

**What I wanted to do again:**

- Push the walk longer, to see whether the walk moves at all.
- Hold a side view while galloping.
- Turn at speed to see whether the horse leans into the turn.

**What went wrong:** another reviewer was running the same ride tool under
the same session name (`nalati-review-2`) at the same time. I took a second
batch of screenshots mid-gallop through that session name, but they showed
another page (13:00 at the camp, not my 18:30 road), so I have thrown them
out. Nothing in this section rests on them. The findings above come only
from the ride tool's own screenshots of my page.
