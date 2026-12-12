# 0.9-hands-screens: answer from opus

Model: Claude Opus 5.5 (`claude-opus-5-5`).

How I looked: I read every still at full size. For the three clips I
pulled frames out with ffmpeg: one frame a second across the whole clip,
then every frame through the moments that mattered. I used those frames
and did not scrub them in the served page. All frames are 402 by 874,
24 fps, 192 frames. Where I say two images are identical, I checked
their checksums. For pair 12 I played untouched V1 through
`tools/compare/ride.mjs` at 402 by 874 with touch input. I held buttons
with agent-browser mouse down/up on the same session.

In this file "ours" means the Nalati capture and "ref" means the
reference.

---

## Pair 1 (B16): a call across the valley

Can I judge it? Yes, for sight. Sound would carry half of a call like
this, and I cannot judge sound.

A is ours (clip) and B is the ref (still). They differ in everything
that matters.

What is calling, where, and when I knew:
- Ref: a column of smoke rises from a village across the water. You know
  it at once, on the first look, from the world alone. No text is needed.
- Ours: "Wolves at the Flock" ("by the corral"). I knew it only from the
  words of a banner on frame 1. Nothing in the valley shows it.
  - At 8 s the corral and yurts are a thumbnail band at y≈340–380. Blown
    up, I can find a standing figure, a few red cloths and a blue blob.
  - There are no wolves, no sheep in panic, no dust, no movement. The
    call is a caption, not an event.

Faults a player would notice:
- The banner fires three times for one event: "HAPPENING" from frame 1
  to about 2.8 s; it goes blank at about 3.0 s; "QUEST UPDATED" from
  3.5 to about 6.5 s; blank again at about 6.5 s; "HAPPENING" again,
  scaling in, from about 7.0 s.
  - The banner sits across the horizon band, in the middle of the sky,
    exactly where the call should be seen.
- 0.0–2.8 s: the banner's second line, "…Drive them off", runs under the
  settings button (x≈350–380, y≈290). Text and button overlap.
- At about 5 s, "+38 XP" floats over the horse's rump, and a
  "38 experience" toast appears at the left edge at the same moment.
  The game reports the same reward twice, and the player did nothing to
  earn it on screen.
- 0–1 s: the left third of the minimap is a flat dark-green slab, then
  the map fills in.
- The quest line at top-left still reads "When the Stones Wake / Dusk
  falls / 255→190 m". So the HUD names one goal while the banner shouts
  another.
- The horse's legs are lost in the tall grass for the first 3 s. The
  rider looks as if he floats over a yellow carpet.

What makes ours the smaller thing: the ref's call is a thing in the
world, seen from far away. Ours is a sentence pasted over an empty
valley. Taking the banner away would leave no call at all.

---

## Pair 2 (B12): thumbs' controls on foot

Can I judge it? Yes, by sight. I cannot judge how the controls feel to a
thumb from a still; that is in pair 12.

A is the ref and B is ours. They differ.
- Orientation: A is a landscape game letterboxed into the phone frame
  (live area y≈322–550). B is full-height portrait.
- A keeps its buttons on the rims: a party list right of centre, small
  icons on the top strip, two round buttons at bottom right. The middle
  and the character are clear.
- B has eleven round buttons and the stick:
  - nine grey circles of almost the same size packed into the lower-right
    quarter (x≈222–390, y≈480–800), plus the big strike button;
  - a crouch button at left (42, 644);
  - the stick (95, 703);
  - a dodge button (252, 800);
  - a flask with a count of 9.
- B shows four menu buttons and a minimap at top right. A shows a
  minimap at top left with icons along the top.
- B has three NPCs at the camp, each with a yellow "!" (x≈85, 177, 304).

Faults a player would notice in ours:
- The icons have no words, and several mean nothing until you press
  them: a circle-swirl, lines-and-arrow, crossed bow, a bird, and a horn.
  - The pause screen's key lists "Blade or bow" as ⇄, but there is no ⇄
    on the HUD.
  - The HUD's swirl and lines-and-arrow buttons are not in the key at
    all.
  - (Confirmed by hand in pair 12.)
- The button cluster covers the whole right half of the ground in front
  of the rider. The camp scene is pushed above y≈480, and the bottom 45%
  of the screen is controls.
- Three "!" marks at once give no priority. You cannot tell who matters.

What makes ours the smaller thing: the ref's controls frame the world.
Ours put a keypad over it, and you can only learn the keypad by pressing
every key.

---

## Pair 3 (B20): map or menu screen

Can I judge it? Yes.

A is ours and B is the ref. They differ.
- A, "Nalati Grasslands":
  - an opaque dark panel over the whole screen;
  - a 362×362 map inset (y≈157–520) with five place names, a yellow
    quest diamond and a player arrow;
  - a "Zone completion 9%" list of seven rows;
  - a colour legend at the bottom.
- B: a landscape menu with a profile card and a grid of sixteen
  labelled icon tiles on the left third. The world and two characters
  stay live and lit on the right two-thirds.

Faults a player would notice in ours:
- The legend promises "Camp & people" (green), "Dangers" (orange) and
  "Vistas" (blue). The map shows none of them, only white place dots
  and one quest diamond.
  - In pair 12 the same map was open while "Wolves at the Flock" was
    active, and still showed no danger marker.
- Dead bands of empty panel above the map (y≈80–155) and below it
  (y≈520–600).
- The map is a small, soft, low-detail image. The pale grey blobs at top
  right read as clouds or damage, not as land.
- Six of the seven completion rows are at zero or near zero. The screen
  shows mostly what you have not done.
- The world is gone behind the panel. Nothing of the game is visible.

Is it worth a screenshot? No. It is a settings-weight panel with a small
map in it.

What makes ours the smaller thing: the ref's screen is rich, labelled,
and keeps the world alive beside it. Ours is a dark card with a thumbnail
and a checklist.

---

## Pair 4 (B12): two stills in the saddle

Can I judge it? Yes.

Both sides are ours, and they differ. Apart from two button regions the
images match pixel for pixel: the same scene, HUD, 10:30, 20 m, horse
and camp.
- A: the dismount (horse-head) button sits at (366, 558), right of the
  shield.
- B:
  - that button is gone and its slot is empty;
  - instead a round button is clipped off the right edge at about
    (397, 308), just under the settings gear. Only its left half shows,
    with part of the horse-head glyph.

Faults a player would notice:
- In B the button that gets you off the horse has jumped off-screen to
  the right rim, under the menu column. A thumb that looks for it in its
  usual place finds a hole.
- In both: the button cluster overlaps the horse's right side. The flask
  (186, 754) sits on the horse's hind legs.
- In both: three "!" givers in a row.

What makes ours the smaller thing: B shows a layout that is not stable;
a core button moved out of reach.

---

## Pair 5 (B12): two stills in the saddle

Can I judge it? Yes.

Both sides are ours, and there is no difference. A and B are the same
image, byte for byte. It is also the same image as pair 4 A and pair 6 B.

Faults (as in pair 4 A): the cluster sits on the horse's flank and the
flask sits on its legs. Three equal "!" marks. Bottom 45% of the screen
is buttons.

What makes ours the smaller thing: nothing new to add beyond pair 4.

---

## Pair 6 (B12): thumbs' controls in the saddle

Can I judge it? Yes, by sight.

A is the ref and B is ours. They differ.
- A:
  - a landscape ride at dusk, letterboxed (y≈345–525);
  - a minimap top-left, a quest line under it, a chat box at the bottom
    centre;
  - four mount buttons hugging the right edge, one large bow button
    among them;
  - top-strip icons;
  - the rider centred and clear.
- B (the same image as pair 4 A and pair 5):
  - portrait;
  - ten action buttons, the stick and the flask in the lower half;
  - four menu buttons and the minimap on the top-right column;
  - the quest block at top-left.

Faults a player would notice in ours:
- In the saddle the same ten generic circles stay up as on foot. Only
  one (the horse-head) says "you are riding."
- The buttons overlap the horse: the stick ring touches its left flank,
  and the flask and swirl sit around its hind legs.
- No readout of the horse itself (pace or its stamina) sits near the
  horse. Pace lives only in the third, blue top bar.

What makes ours the smaller thing: the ref puts a few riding actions on
the rim and leaves the rider and road clear. Ours keeps the whole on-foot
keypad up and lays it across the horse.

---

## Pair 7 (B20): journal or menu screen

Can I judge it? Yes.

A is ours and B is the ref. They differ.
- A, "Journal":
  - one quest card in the top 35% (Main quest · Level 7, "When the
    Stones Wake", text, rewards 1500/120, Seal of the Watchers, Salted
    Kurt, a grey "Tracking" button);
  - the other 65% of the panel is empty dark;
  - the world is fully hidden.
- B: a landscape profile "book" (an illustrated banner, avatar, ranks,
  achievements, a character showcase of eight slots) laid over the
  dimmed menu and world.

Faults a player would notice in ours:
- Two-thirds of the screen is empty. One card does not fill a journal.
- The quest is "Level 7" while every capture shows the rider at level 6.
  That is fine as a warning, but nothing marks it as a warning.
- "Tracking" is a dull grey button. It looks disabled, not chosen.
- No picture, map snippet or art. The journal is text in a box.

Is it worth a screenshot? No.

What makes ours the smaller thing: the ref's screen is a crafted object
with art and keepsakes. Ours is a list with one item and a lot of black.

---

## Pair 8 (B20): bag or profile screen

Can I judge it? Yes.

A is ours and B is the ref. They differ.
- A, "Saddlebags · 315 coin":
  - nine slot tiles, two of them empty and dashed;
  - one stat line (Level 6, Health 220, Stamina 126, Attack +10,
    Armour 3%, Crit 10%);
  - five item tiles (two arrows marked with green "up" triangles, and
    three consumables with counts);
  - then empty dark from y≈320 to y≈765, and "Choose something to look
    at it." at the bottom.
- B: the ref's main menu (profile card, sixteen labelled tiles) over the
  live world. It is the same layout family as pair 3 B, but a different
  image.

Faults a player would notice in ours:
- More than half of the panel is blank.
- No rider is shown. You cannot see what you wear or carry.
- The gear tiles are small glyphs, with no names until you tap.
- The two green triangles say "better", but not better than what.

Is it worth a screenshot? No.

What makes ours the smaller thing: no character, no art, and no sense of
owning anything. It is an inventory spreadsheet with a gap.

---

## Pair 9 (B21): an open ride with readouts

Can I judge it? Yes.

A is ours (clip) and B is the ref (still). They differ.
- B: a landscape mounted shot, letterboxed (y≈345–525):
  - a round minimap top-left with one quest line;
  - one bar under the horse, the pace/stamina;
  - a few round buttons on the right rim;
  - the horse and the field ahead clear in the middle.
- A: 8 s of a canter towards the camp.

Faults a player would notice in ours:
- Readouts: far more than two. There are:
  - a level badge and three stacked bars (red, yellow, blue) with no
    labels;
  - the quest name, its step and a distance (75→35 m);
  - a minimap with a clock (10:30);
  - four menu buttons;
  - ten action buttons, the stick and the flask.

  The pace or stamina that matters on a ride is the unlabeled blue bar,
  at the top-left, far from the horse.
- Frame 1 only (0.00 s): "+4755 XP" hangs in the sky mid-left
  (x≈200, y≈312), and is gone by frame 7. It is a stray reward number
  in the first frame.
- 0.0–0.5 s: a yellow "!" over a figure by the road (x≈388, y≈398)
  rides past and leaves.
- The middle of the screen is clear only above y≈480. The horse itself
  is framed by buttons on the right (shield, lunge, swirl, jump) and the
  stick and flask on the left. The road ahead past the horse is
  overlapped by the cluster.
- 0–4 s: a hard seam where yellow tall grass meets green turf. From
  6.5 s to 8 s a dark blue shadow pool lies on the road under and ahead
  of the horse, darker than anything else in a sunny frame.

What makes ours the smaller thing: the ref asks you to read one bar and
watch the ground. Ours asks you to read a dashboard, and the ground under
the horse is under the buttons.

---

## Pair 10 (B20): pause or settings screen

Can I judge it? Yes.

A is ours and B is the ref. They differ. B is the same image, byte for
byte, as pair 3 B.
- A, "Rest a Moment":
  - Look speed and Sound sliders, an Invert toggle, and four Graphics
    choices;
  - a line about trees regrowing;
  - Ride on (gold), Save now, Unstuck, and Start a new journey (red);
  - then a two-column key of ten control icons in small type.
- B: a landscape main menu of labelled tiles beside the live world.

Faults a player would notice in ours:
- The only place the controls are explained is the bottom of the
  settings screen, in 12–13 px text. A new player will not look under
  "Graphics" for "how do I draw the bow".
- The key does not match the HUD:
  - "Blade or bow" is drawn as ⇄, but the HUD shows the other weapon's
    icon (a crossed bow or a sabre).
  - The HUD's lunge (lines-and-arrow), spin (circle-swirl) and horse-head
    buttons are missing from the key.
  - There is no "mend".
- The red "Start a new journey" sits flush under "Unstuck", a finger's
  slip apart.
- The world is fully hidden.

Is it worth a screenshot? No; it is a form.

What makes ours the smaller thing: the ref's menu is a place you would
browse. Ours is a settings form with a help card stapled underneath.

---

## Pair 11 (B15): a rider gets down

Can I judge it? Yes.

A is the ref (still) and B is ours (clip). They differ.

Why he got down:
- Ours: to set a seal in the barrow door.
  - The door's gold sun mark is visible from frame 1.
  - The step "Seal set in the door" shows at top-left, at 15 m and then
    10 m.
  - I could guess at frame 1, but it is only said at about 6.5 s, when
    "Set the Seal of the Watchers in the door" appears. That is after he
    has walked to it.
  - At the moment he gets down (frame 112) the only words on screen are
    "Mount Aqboz", which tells you the opposite.
- Ref: a rider sits a dun horse at a cliff edge over the sea, in fog. He
  is still mounted and the reason is the view. The still shows a pause to
  look, not a dismount.

Faults a player would notice in ours:
- Frames 111→112 (4.63 s→4.67 s): he goes from the saddle to a crouch on
  the ground in one frame, with no swing down.
  - In the same frame the horse jumps from under him to the right edge.
  - The camera cuts in closer. It is a teleport, not a dismount.
- Frames 112–116: he stands up from the crouch. The eagle stays at
  standing height and floats in the air beside his head while he is
  crouched.
- 6.2–7.2 s: the camera swings about 90° to face the door, and the horse
  wanders between the camera and the rider. At about 7.0 s its body and
  lowered head fill the lower-left over the stick and buttons, then it
  leaves the frame.
- At about 7.0 s, "+60 XP" floats and a "60 experience" toast appears:
  the reward is shown twice again.
- At about 6.3 s, "DISCOVERED Barrow of the Forty" appears only once he
  is at the door. He had been looking at it since frame 1.
- From about 7.3 s a stone bowl or post pops into the lower-left
  foreground.
- At the end the camera is jammed against the door pillar, which fills
  the left third of the screen.
- The door already glows with the full sun mark while the prompt says
  to set the seal. The world says done; the prompt says not yet.

What makes ours the smaller thing: the ref's rider has weight, a horse
with mass and a reason you feel. Ours blinks off the horse and is told
what to do by a pill.

---

## Pair 12: my own view (by hand)

What I tried, in order, at 402 by 874 with touch (and a mouse hold where
a button had to be held):
- I rode the Kings Road at a gallop (stick at the rim) for 3 s.
- I looked back with right-thumb drags of 250 px at a time.
- I tapped the crossed-bow button to switch to the bow, then held the
  strike button 1.2 s to draw and released.
- I tapped the crosshair button. I tapped the sabre button to go back to
  the blade.
- I tapped the horse-head button to get down.
- I walked off and held the shield to guard.
- I tapped the swirl, the flask and the lines-and-arrow, looking for
  "mend".
- I tapped the horn to whistle the horse, and tapped the gold "Mount
  Aqboz" pill to swing up.
- I opened Journal, Saddlebags, Map and Rest a Moment from the right
  column, closing each with ×.
- Back outside, I turned the camera to look for the event the journal
  had picked up.

What worked and what I understood:
- Ride: the stick works, but pace has no feel. A gallop is just
  "faster". Nothing in the screen tells you which pace you are at except
  the blue bar shrinking.
- Look back: easy. 250 px is roughly a quarter turn. Seen side-on, the
  horse's shadow is a dark blue pool well off to its side, not under it.
  The lunge button sits on the horse's rump.
- Draw:
  - The weapon button shows the weapon you will switch to, not the one
    you hold. That is backwards from the pause key's ⇄.
  - Holding strike throws you into first person. A big plain bow and
    blocky hands come up from the lower-left, right over the stick, and
    a crosshair sits mid-screen.
  - After I let go I stayed in first person with the bow lowered across
    the stick. I saw no arrow fly, no hit, and no sound cue I could
    judge. I could not tell whether I had loosed.
  - A second bow button appears at left (46, 578). There are now two
    identical bow buttons on screen.
  - The shield is replaced by a crosshair button that did nothing when
    tapped. **I hunted here.**
- Back to blade: the camera returned to third person, but the bow's
  crosshair stayed on screen in blade mode until I got down.
  **A stale reticle.**
- Get down: one tap. In the next screenshot he was already standing
  beside the horse. There is no animation I could catch, and the horse's
  body now sits behind the whole button cluster.
- Guard: holding the shield lights the button. From behind, the only
  sign is a thin blade raised over his shoulder. It does not read as a
  guard.
- Mend: **I hunted and failed.** No button says mend.
  - The swirl was a spin attack (a white ring, a stamina cost, a
    cooldown).
  - The lines-and-arrow was a forward lunge (moved me 5 m).
  - The flask at full health did nothing: no message, the count stayed at
    9, no "you are already well".
  - I still do not know what "mend" is or where it lives.
- Whistle: the horn tap gave no gesture I could see; he stood with the
  sabre out. The horse arrived from off-screen left in about 2.5 s, and
  the "Mount Aqboz" pill appeared.
  - My first tap at the right of the pill missed. The pill reacts only on
    its 150 px face, and nothing tells you that you missed.
  - On the second tap he was in the saddle in the next screenshot, and
    the horse had jumped from his left side to under him. **A teleport
    again.**
- Screens:
  - All four are opaque dark panels that hide the world.
  - Journal: two cards. "Wolves at the Flock" (Happening · Level 2,
    0/4) had appeared while I was in menus, with a Track button.
  - Saddlebags: as pair 8, half empty.
  - Map: as pair 3. It shows no marker for the active wolves event,
    though its own legend has a "Dangers" colour.
  - Rest a Moment: as pair 10. Its key is the only help, and it does not
    match the HUD.
  - On closing, the "QUEST UPDATED — Wolves at the Flock" banner was
    waiting mid-screen.
  - I turned a full circle and could not see the corral, the wolves or
    any sign of the event. The minimap showed no marker for it.

Where I hunted for a button:
- How to stop aiming (the crosshair button does nothing; the weapon swap
  is the way out).
- Mend (never found).
- Where exactly the gold pill takes a tap.
- At first, which grey circle is the bow: the crossed-bow icon is the
  swap, not the draw; the draw is the big strike button.

What I wanted to do again:
- Draw and loose once more, to see whether an arrow left at all.
- Get down and up again in slow time, to see a swing that was not there.
- Ride to the corral to find the wolves the banner promised.

None of these pulled me back for pleasure. They pulled me back because
I did not believe what I had just seen.

What makes ours the smaller thing: every one of the eight hands can be
done. But a phone player has to learn eleven unlabeled circles by
pressing them. The two horse actions are cuts, not motions. The bow hides
the stick and leaves a reticle behind. "Mend" is nowhere. And the screens
are dark forms with empty halves that show neither the rider nor the
world.
