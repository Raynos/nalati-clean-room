# 0.9 people and beasts: answer

Model: opus (Claude Opus 5.5, `claude-opus-5-5`).

How I looked: I served the page (`tools/compare/serve.mjs`, port 26185)
and checked that the pair controls move both clips together. Then I
pulled every clip apart frame by frame with ffmpeg: contact sheets every
12 frames, full frames and zoomed crops at the moments that matter, and a
per-frame pixel comparison wherever both sides of a pair are the game.
Frame numbers below are the page's ("frame N / 192", counted from 1),
with seconds from the clip's start.

---

## Pair 1 (B4): faces at about 2 m

1. **Can judge:** yes, for faces and finish.
2. **Do A and B differ?** Yes, all over. A is ours: a 5 + 5 + 3 grid of
   thirteen people, face on. B is a reference: two men in a forest, one
   seen from behind, one three-quarter with a squint.

   Faults in ours a player would notice (tiles named row/column):
   - **All thirteen wear one face.** The skin tone is the same, the brows
     are flat bars, the eyes are two dark dots with no white, lid or
     catchlight, the nose is a wedge and the mouth is one line. Nobody
     has an expression. Elder, healer, trader and child differ by beard,
     hat and coat colour, never by the face. The cost: I cannot tell the
     people apart once the hat is off-frame, or remember one by face.
   - **Near-duplicates.** r1c4 (green coat, orange cap, black beard) and
     r2c1 (teal coat, orange cap, black beard) are the same man in two
     coats. r2c3 and r2c4 (red coat, blue cap, beardless) are one child
     twice. r2c5 and r3c2 (dark red coat, brown fur hat, black goatee)
     are close. So "thirteen" reads as about ten.
   - **One costume template.** In ten of the thirteen, a yellow or white
     placket stripe runs down the chest of a tube-shouldered coat.
     Nobody has a neck: heads sit straight on the shoulders.
   - **r1c1 elder:** the white beard is a rigid cone glued under the
     chin. **r3c3:** the white beard and hair are one mask, and behind
     him a flat, untextured green band crosses the top third above a
     grey low-poly wall.
   - **r1c2 smith:** his raised arm is frozen and his face is almost
     black in shade, so his features are lost.
   - **r2c2 and r2c4:** tall grass blades cut across the face at 2 m,
     and half of r2c4's face is hidden. r2c2's hair is a flat dark slab
     with no strands, and her hat brim casts no shadow on her face.
   - **r2c5 and r3c1:** the arms are crossed in a rigid X with mitten
     hands.
   - **r2c3 and r3c1:** a pole behind each lines up with the head and
     seems to rise out of the hat.
   - **No light on any face.** No hat shadow, no sun side, no skin
     sheen. B has a hat shadow across the brow, stubble, wet eyes, a
     furrowed brow, a patterned vest and cloth folds.
3. **What makes ours the smaller thing:** the face carries nothing. It
   is a blank mask under thirteen hats, with no age, no eyes and no
   mood.

## Pair 2 (B6): a rider at night, phone frame

1. **Can judge:** yes for sight; the sound cue cannot be judged.
2. **What is coming, and when I knew:** wolves, three, along the road
   from ahead and to the right. Pale specks are on the road at about
   50 m from frame 1 (0.0 s). By frame 37 (1.5 s) I knew they were
   wolves trotting toward the rider. The first bite lands at frame 145
   (6.0 s).
3. **Do A and B differ?** Yes. A is the reference still: a rider seen
   side-on in silhouette, moonlit, desaturated, the horse mid-stride.
   B is ours, a clip.

   Faults in ours:
   - **The night is not dark.** The sky is a lit pale blue with one
     black cloud blob that never moves, like a hole in the sky. The
     grass is saturated green. Nothing reads as a silhouette.
   - **The wolves glow.** They are the brightest things in the frame,
     pale white as if lit from within (frames 37–110). That tells you
     where they are at once, but it kills the threat of the dark. A
     wolf at night should be found, not shown.
   - **The horse is a statue.** It stands square, head up, in the same
     pose for all 192 frames. It does not shy, turn or rear when the
     wolves close in at frames 141–185 (5.8–7.7 s), or when it is bitten
     at frames 145, 157 and 185. The rider never turns his head. The
     player gets no warning from the animal they sit on.
   - **Clipping:** at frame 149 (6.2 s) a wolf's head sinks into the
     horse's flank.
   - **The hits are flat screen effects.** The frame floods red at
     frames 145, 157 and 185, a gold ring circles the rider at frame
     145, and a white orb flares on his head at frame 157. Nothing on
     the horse or rider reacts.
   - **An unreadable shape.** A dark spiky shape sits above the
     rider's head the whole clip. It is the eagle (my own ride in pair
     11 showed it), but at night at this size it reads as neither bird,
     hat nor horse.
   - The rider is small, about a sixth of the frame, and has his back
     to the lens, so you never see him watch the wolves.
4. **What makes ours the smaller thing:** nobody in ours is afraid. The
   night shows everything, and the horse and rider do not react.

## Pair 3 (B6): wolves in tall grass by day, phone frame

1. **Can judge:** yes.
2. **What the animals are about to do, and when I knew:** close in and
   attack the walker. They are on screen from frame 1 as two blue-grey
   dots on the road at about 40 m. By frame 25 (1.0 s) they are clearly
   wolves trotting toward him. At frame 61 (2.5 s) one rears up on its
   hind legs, and I took that as "they are coming for me". But the rear
   reads as a dog begging or playing, not as a hunter. The strike
   arrives at frame 145 (6.0 s) from a wolf that came in off the right
   edge at frame 141.
3. **Do A and B differ?** Yes. A is the reference still: one wolf face
   on, half sunk in the grass under bare saplings, ears forward, eyes
   locked on the lens. Its intent is in the stare. B is ours, a clip.

   Faults in ours:
   - **No stalk.** The wolves trot in single file along the open road
     above the grass, heads up, with nothing hidden and no crouch. The
     "tall grass" never covers them. Grass that should hide a hunter
     hides nothing here.
   - **Upright wolves.** At frame 61 (2.5 s) and again at frame 97
     (4.0 s), a wolf stands on its hind legs with its forelegs dangling.
     The one at frame 97 stands right behind the walker's head.
   - **Wolves pass through the walker.** At frame 73 (3.0 s) a wolf's
     body overlaps his back and hip. At frames 109–121 (4.5–5.0 s) a
     wolf's head pokes out from behind his head.
   - **Faces are unreadable.** At every distance the wolves are flat
     blue-grey with no fur break-up, tiny heads and no visible eyes.
     They never look at the walker, so no stare reads.
   - **The leap is half off-screen.** At frame 141 (5.8 s) the leaping
     wolf is cut by the right edge. The bite at frame 145 is a gold ring
     and a tint, and the walker does not move.
   - The walker stands still with his back to the lens for all 8 s. He
     never turns toward the threat.
4. **What makes ours the smaller thing:** the wolves show no intent. They
   are dogs trotting down a road, not a hunter fixing you from cover.

## Pair 4 (B5): an animal at about 20 m, left to itself, against the light

1. **Can judge:** yes.
2. **Do A and B differ?** Yes. A is ours, a clip at sunset. B is the
   reference still: a grey wolf walking side-on along a bank, its full
   body readable against dry grass, head and tail low, with water in
   front.

   Faults in ours:
   - **The animal is not against the light.** The sun sits top centre,
     but the wolf (a long blue-grey body) moves below the horizon,
     against grass. It is lit the same dull purple as the ground, with
     no rim, no outline and no light through the ears.
   - **No legs, no gait.** The grass buries its legs, so from frame 1
     to 65 (0–2.7 s) it is a long blue bar sliding left with no rise
     and fall. From frame 73 to 192 it is a lump half sunk at the
     bottom left. At 20 m I could not have named it a wolf.
   - **"Left to itself", it does nothing.** It walks in a straight
     line, turns once and walks back (frames 181–192). It never stops,
     sniffs, lowers its head, looks up or sits.
   - **A herd steals the shot.** About ten horses gallop left through
     the frame from frame 1 to about 65 (0–2.7 s) and then are gone.
     Their bodies are long and stiff, and their legs splay like rocking
     horses.
   - **A foreground pole** with blue ribbons stands in the middle of
     the frame for all 8 s and cuts the animals as they pass.
   - **A flat blue slab** about 3 m tall leans at the right. It has
     no texture or form and reads as a placeholder. It may be a
     standing stone or a stone foe, but I cannot name it.
3. **What makes ours the smaller thing:** you cannot read the animal.
   Its silhouette is lost in the grass and the light, and it has no
   behaviour of its own.

## Pair 5 (B14): a fight, one way of winning it (sabre), phone frame

1. **Can judge:** look and weight, yes. Feel and sound cannot be
   judged.
2. **Do A and B differ?** Yes. A is the reference still: a blade clash
   at arm's length, a fan of sparks, motion-blurred steel, dark
   weather. Contact fills the frame. B is ours, a clip on foot against
   mounted "Horse Thief" riders.

   Faults in ours:
   - **No contact, ever.** In 8 s no blade meets a body. The flat
     yellow-orange slash ribbons (frames about 25–60, 1.0–2.5 s, and
     frame 157, 6.5 s) cut empty grass. There are no sparks, no
     hit-stop, no flinch, no stagger and no blood.
   - **The kill is never seen.** At frame 34 (1.4 s) "+38 XP" pops up
     in empty grass. No body fell on screen, because the camera had
     swung away.
   - **A hinged death pose.** At frames 1–13 (0–0.5 s) a thief on a
     rearing palomino leans back about 60° from the hips like a hinge.
     By frame 19 he is upright again.
   - **The banner covers the fight.** The "DISCOVERED / Field of Kings
     / Burial mounds of riders older than any song" banner sits over
     the riders' heads from frame 37 to about 110 (1.5–4.6 s).
   - **The hero is tiny.** He is about an eighth of the frame tall, the
     sabre is a few pixels, and nine round HUD buttons cover the
     bottom 40%.
   - **No win.** The surviving thieves keep full red bars. At frame 97
     (4.0 s) the hero hops in place. From about 5 s the last thief has
     ridden off right, and the clip ends with the hero swinging at air.
3. **What makes ours the smaller thing:** there is no impact. It is a
   man waving a sword near horsemen who are 10–20 m away.

## Pair 6 (B14): a fight, another way of winning it (bow), phone frame

1. **Can judge:** look and weight, yes. Feel cannot be judged.
2. **Do A and B differ?** Yes. A is the reference still: a crowd melee
   lit by fire, armoured bodies locked together, light streaks, smoke,
   damage numbers over heads. B is ours: over the shoulder with a drawn
   bow, the riders out on the field.

   Faults in ours:
   - **No arrow and no hit.** The reticle turns yellow at frames 19–31
     (0.8–1.3 s), but no arrow is seen flying, landing or felling
     anyone, and no bar drops. The win this pair is meant to show never
     happens on screen.
   - **A rider goes through the lens.** At frames 55–61 (2.25–2.5 s) a
     thief on a palomino gallops through the camera. At frame 61 his
     torso fills the frame and the bow is drawn through his chest. Up
     close he is a box-headed doll with a flat face.
   - **Nothing to shoot for five seconds.** From frame 73 to 192
     (3–8 s) there is no foe on screen. The bow rolls between upright
     and flat while the reticle stays centred, and the arrow points
     well right of the reticle, so the aim reads wrong.
   - **A stray polygon.** At frames about 153–163 (6.3–6.75 s) a flat
     orange wedge appears in mid-air at the left.
   - **Hands:** peach mittens, with no fingers on the string. The bow
     is a plain brown stick.
3. **What makes ours the smaller thing:** nothing is hit and nobody is
   close. A loose ring of riders passes, and the shot is never shown
   landing.

## Pair 7 (B6): two clips of the game's wolves in tall grass by day

1. **Can judge:** yes.
2. **Do A and B differ?** **No.** I compared every frame decoded: the
   pixels are identical on all 192 frames (the files differ only in
   their bytes). Both are also identical, frame for frame, to pair 3's
   clip and to pair 9's B.
3. The faults are those of pair 3: the open trot on the road, the
   upright wolves at 2.5 s and 4.0 s, the wolf through the walker at
   3.0 s, the leap cut by the edge at 5.8 s, and a walker who never
   reacts.
4. **What makes ours the smaller thing:** as in pair 3, there is no
   intent.

## Pair 8 (B4): faces at about 2 to 3 m

1. **Can judge:** yes.
2. **Do A and B differ?** Yes. A is the reference still: two characters
   in a sunlit desert. Their hair is in clumps of strands. The woman's
   face shows lids, lashes and a set mouth. They wear metal-trimmed
   armour, a scarf and a bandolier, and cast clear shadows on the sand.
   B is ours, and it is **byte for byte the same image as pair 1's A**:
   the thirteen-person grid.

   Faults in ours: all of pair 1's. One mask under thirteen hats; the
   duplicate pairs (r1c4/r2c1, r2c3/r2c4); grass across faces (r2c2,
   r2c4); the cone beard (r1c1); the flat green band (r3c3); mitten
   hands crossed in an X; no necks; no light on any face.
3. **What makes ours the smaller thing:** the faces have no eyes, age or
   mood. Hat and coat colour do all the telling-apart.

## Pair 9 (B6): two clips of the game's wolves in tall grass by day

1. **Can judge:** yes.
2. **Do A and B differ?** **Yes, from about frame 43 (1.75 s).** Frames
   1–42 match apart from encoder noise in the grass. After that the
   wolves take different paths:
   - Frame 43 (1.75 s): in A one wolf already rears at mid-distance
     near the road. In B three small wolves are still in file on the
     road.
   - Frame 49 (2.0 s): in A a wolf rears right beside the walker's left
     shoulder and a second rears at right. In B two wolves are still
     small on the road.
   - Frame 61 (2.5 s): in A a wolf crosses at the walker's right hip.
     In B a wolf rears on the road with two others.
   - Frame 73 (3.0 s): in A the wolves hang back at mid-distance in the
     grass. In B a wolf's body overlaps the walker's right side.
   - Frame 145 (6.0 s): in A two wolves stand at his right, overlapping
     each other, with red specks at his left shoulder and no ring. In B
     one wolf leaps and a gold ring and a tint mark the hit.
   - Frame 176 (7.3 s): in A a ring circles the walker and a wolf is at
     the left edge. In B the walker stands alone with a wolf at the
     bottom-right edge.
   - Frame 187 (7.75 s): the walker stands alone on both sides.

   Faults, in both: the same as pair 3. Upright wolves (A at 1.75 s and
   2.0 s, B at 2.5 s and 4.0 s); wolves passing into the walker (A at
   2.5 s, B at 3.0 s); two wolves merged into one body (A at 6.0 s); no
   stalk; flat faces; a walker who never turns.
3. **What makes ours the smaller thing:** as in pair 3, there is no
   intent. A only moves the rear-up closer and sooner.

## Pair 10 (B5): animals standing against the low sun at about 20 m

1. **Can judge:** yes.
2. **Kinds I see in ours (A):** loose horses, about six at the left,
   bay and brown, some grazing. One chestnut horse ridden by a man with
   a lance (a raider?), centre. A pale grey horse half hidden behind
   him. A low blue-purple lump in the grass at the lower left (around
   x 180–250, y 325) that I cannot name: a beast lying down, a dead one
   or a rock. A dark figure half behind the blue slab at the right
   (around x 745–760): person or foe, I cannot tell. The flat blue slab
   itself. A faint white ring on the ground around the slab.
3. **Do A and B differ?** Yes. B is the reference still: one wolf
   sitting face on against dry grass, ears up and legs straight, named
   in a glance.

   Faults in ours:
   - **No silhouette against the low sun.** The sun is up at top
     centre, but every animal stands below the horizon, against grass,
     lit from the front by the same purple haze. Nothing is outlined.
   - **The lump in the grass and the figure behind the slab cannot be
     named.** That is exactly the beast/dead distinction this bar asks
     for.
   - **The foreground pole** blocks a fifth of the frame, between the
     herd and the rider.
   - **The slab** has no texture or form.
   - The horses' legs are thin sticks, and the rider's lance is a line
     that runs through the pale horse behind him.
4. **What makes ours the smaller thing:** you cannot name what you are
   looking at. In B one animal is read in a glance. In A a field of
   shapes needs a caption.

## Pair 11: my own view

**What I chose and why.** Beasts and the dead side by side, against the
low sun: wolf, boar, leopard, raider, ghost and wight at 18 m, lens at
1.3 m, hour 19.4. Pairs 4 and 10 never put the dead beside beasts, and
that is half of B5. (`capture.mjs --scene compare/beasts`; it put the
lens on the same rise as pairs 4 and 10, with the pole and slab, not
where I asked with `at`.)

**What I saw (8 s clip):**
- 0–3 s, left horizon: two long, low, dark-blue shapes and a brown hump
  slide left, half sunk in the grass with no legs showing, and leave by
  the left edge. I cannot tell the wolf from the leopard. The boar is a
  hump. None of them stands against the sky.
- 0–3 s: a pale, glowing blue-white rider on a white horse (the ghost)
  crosses from centre right to the left. It is the only thing that
  reads as "dead", and it reads by tint and glow, not by shape. In
  silhouette it is the same rider-on-horse as the raider.
- I could not find a second dead figure for the wight anywhere in the
  8 s.
- The raider, a chestnut horse with a lance, is at the right edge at
  0–0.5 s and crosses again at 5–8 s.
- **Fault:** six kinds asked for, about three told apart, and those
  only by colour. Wolf, leopard and boar are the same low smear. Beast
  and dead share one silhouette.

**By hand (ride.mjs, 402 by 874, real touch, the camp at 30,120,3.4,
13:00):**
- **What I tried.** Two runs. First, walked the stick up 14 px for 3 s,
  then 4 s, toward the camp, taking shots. Second, walked 5.5 s, steered
  right, then dragged the camera 350 px twice and tilted it, to get in
  front of the rider and onto a face.
- **What I understood.** I reached Temirkhan, the smith ("Smith and
  Tack-Maker"). At his nearest he was about 70 px tall on 874, with a
  face about 6 px across. He waves one stiff raised arm and faces away
  from me. In the first run the rider's own back covered him. "+38 XP"
  and the "Tack & Blades" discovery banner popped up over him as I
  arrived. No talk prompt appeared on the HUD within about 5 m. When I
  turned the camera round onto my own rider, his face was a peach oval
  with no readable eyes at about 5 m. The eagle floats behind him, and
  that is the dark spiky shape from pair 2.
- **What it costs.** In play, the follow camera never brings anyone
  close to the 2 m of pairs 1 and 8. People are told apart by the name
  plate floating over them, not by face, posture or voice.
- **What I wanted to do again.** Get off the horse, walk up to the
  smith, and see him turn and look at me. I could not find how, and he
  never turned.

**What makes ours the smaller thing:** you can't tell beast, man and
dead apart by shape. Colour and name plates do the work a silhouette
should do.
