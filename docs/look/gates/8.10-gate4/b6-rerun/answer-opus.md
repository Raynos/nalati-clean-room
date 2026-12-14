opus

# Gate 4, the controls again: answer (opus)

All play was by hand in session `nalati-rev-b6` at 402 by 874, real
input only (keydown/keyup, mouse down/up, press). Each door was opened
with the door command (`--warn body`), then "Ride on". I recorded each
fight with agent-browser's `record` and pulled frames from it with
ffmpeg. "rec Ns" means N seconds into that door's recording. "play"
is the play time `doors.mjs where` reported (it counts in coarse
steps). Every door starts at mq_wolves:1, (-50, 90), 10:00, on foot,
130 hp. All shots are in `shots/`.

How the fights went:

- ctl-1: I fought it aggressively, with no guard, and lost the camera
  twice. Six wolves (1, then 3, then 2). Play went from 228 s to 627 s,
  game clock 10:00 to 17:10, down to 44 hp, one potion. The recording
  is complete (rec 0 to 399 s).
- ctl-2: aggressive, with whirlwind. Play went from 228 s to 390 s,
  down to 54 hp at worst, one potion. The recording broke ("encoder
  fell more than 500 ms behind") at rec 39 s, so ctl-2 has three bite
  sequences and the screenshots, no more.
- ctl-3: I mostly held guard (RMB) and watched, then struck. Play went
  from 228 s to 387 s, never below 113 hp. The recording is complete
  (rec 0 to 173 s, 8 fps).

## Part A: the controls

### ctl-1

Before a bite or lunge, did the wolf show what it was about to do?
Barely, and mostly not where I could see it.

- **rec 75 s, play about 318 s, (-50.4, 86.6).** This is the clearest
  sequence I have (`c1-rec075-bite-seq.jpg`, `c1-rec075-bite-zoom.png`).
  - From about -2.0 s to -0.8 s the wolf trots sideways on the dirt
    path 3 to 4 m right of the rider, head low. It is half under the
    H (potion) diamond.
  - At -0.6 s to -0.4 s it stops face-on to the rider, head level.
  - At -0.2 s it rears straight up on its hind legs, muzzle to the
    sky, mouth open.
  - Then "6" lands.
  - The only intent cue is the whole body going vertical for about
    one frame at 5 fps. The muzzle points up, not at the rider. It
    reads as a howl or a sit, not as "here it comes".
- **rec 31 s, play about 258 s, (-53, 85.6)** (`c1-rec031-bite-seq.png`).
  - The wolf is a faint grey smudge in the grass left of the rider at
    -2 s and -0.8 s. Then it passes behind the rider's body and the bite
    lands ("6") with no wolf on screen at all.
  - Nothing was shown, because the rider's body was between the lens
    and the wolf.
- **rec 92 s, play about 330 s, (-49, 103)** (`c1-rec092-bite-seq.png`).
  - No wolf is visible for 2 s. At -0.4 s its head and shoulders rise
    upright behind the rider's head, the same rear-up. Then "6" lands.
- **play about 358 s, (-51, 115.7)** (`c1-13-1.png`,
  `c1-13-1-crop.png`). This is the one time I saw a crouch.
  - The wolf stood in a pale disc of flattened grass, head low and
    forelegs bunched.
  - But its muzzle pointed down and away from the rider (toward the
    lens), not at him.
  - It sat directly under the H and Q diamonds and the JUMP label.
- **Other bites, seen only as numbers.** play about 288 s
  (`c1-08-1.png`), 507 s (`c1-25-3.png`), 567 s (`c1-30-2.png`),
  585 s (`c1-32-1.png`, `c1-32-2.png`) and 615 s (`c1-33-3.png`).
  - Each showed only a red number over the rider and a red arc high
    in the sky. In every one the wolf was hidden in grass, behind the
    rider, or under the right-hand buttons.

### ctl-2

Before a bite or lunge, did the wolf show what it was about to do?
Again a rear-up, or nothing.

- **rec 29 s, play about 281 s, (-49, 88)** (`c2-rec029-bite-zoom.png`,
  `c2-rec029-stand-vs-crouch.png`, `c2-rec-bites-seq.png` rows 5 and 6).
  - At about -1.4 s a wolf pounces across the right of the screen,
    stretched flat in the air, under JUMP.
  - From -1.2 s to -0.8 s it stands about 2 m right of the rider,
    face-on, head level, ears up. It is clearly visible.
  - From -0.6 s to -0.2 s it sinks into the grass until only its ear
    tips and a grey blur show, still under the H diamond.
  - The bite lands (103 to 98 hp).
  - So the crouch here makes the wolf disappear. I could not see a
    flattened pan around it at phone size.
- **rec 8 s, play about 228 s, (-53.9, 85.3)** (`c2-rec-bites-seq.png`
  rows 1 and 2). The wolf is a small grey shape in the grass right of
  the rider at -2 s. It goes behind the rider and "6" lands. Nothing
  readable.
- **play about 281 s** (`c2-03-2.png`). A wolf in mid-lunge, body flat
  and horizontal, right of the rider and under the JUMP circle. I saw
  the lunge, not the moment before it.
- **play about 281 s** (`c2-06-3.png`). A wolf rears tall right at the
  rider's hip, head up toward his chest. It is the same rear-up, about
  1 m away, so it is already the bite.
- **play about 328 s** (`c2-08-2.png`, `c2-08-3.png`). A wolf stands
  bolt upright left of the rider. The next shot is "6", with the wolf
  hidden behind him.
- **play about 328 s** (`c2-10-2.png`, `c2-10-3.png`). The bite came
  from a wolf right in front of the lens on the right, behind the Q
  diamond and the JUMP/GUARD circles.

### ctl-3

Before a bite or lunge, did the wolf show what it was about to do?
The same rear-up. Guarding let me see it, but only as it landed.

- **rec 30 s, play about 258 s, (-54.8, 82.6)** (`c3-rec-bites-seq.png`
  rows 1 and 2, `c3-rec097-030-zoom.png` bottom row).
  - The wolf trots on the path 4 m out.
  - At -0.5 s it stands up tall, face-on, front legs straight and
    muzzle up.
  - At -0.25 s it is at the rider's knee. Then "6".
- **rec 97 s, play about 315 s, (-63, 86)** (`c3-rec-bites-seq.png`
  rows 5 and 6, `c3-rec097-030-zoom.png` top row).
  - At -1.0 s and -0.75 s a wolf is crouched long and low, head forward
    and level toward the rider. This was the clearest crouch I saw in
    any door, and it sat almost wholly under the H diamond and the
    JUMP circle.
  - At -0.25 s a second wolf rears upright 3 m right of the rider,
    muzzle to the sky. Then "6" lands.
  - I could not tell which of the two bit.
- **rec 37 s** (`c3-rec-bites-seq.png` rows 3 and 4). The wolf rears
  upright behind the rider's left shoulder at -0.25 s, then "5".
- **play about 228 s** (`c3-02-1.png` to `c3-02-5.png`), holding
  guard.
  - The wolf crosses from the left on what may be a slightly paler,
    flatter patch (`c3-02-2.png`).
  - It passes behind the rider's legs. "Blocked 1" shows twice
    (`c3-02-3.png`, `c3-02-4.png`) with the wolf hidden behind him.
- **play about 285 s** (`c3-06-3.png`). I was holding guard and still
  took a bite ("6"). The wolf came from behind, at the bottom-left of
  the screen near the lens. I had no warning before the red number.
- **play about 358 s** (`c3-10-2.png`). The wolf reached the rider's
  hip from the left foreground and the bite was blocked. Before it,
  in `c3-10-1.png`, it was a standing wolf at the right edge, not a
  crouch.
- **play about 328 s** (`c3-09-zoom.png`).
  - Left: a standing wolf, head level, beside the rider.
  - Middle: a wolf dropped forward, head low, pointed at the rider.
    It is under the H/Q diamonds and the JUMP label.
  - Right: a wolf reared upright behind the rider, muzzle straight up.

### Between the three

**No difference** that I could pin on the game rather than on how I
played. In all three doors:

- the visible pre-bite cue was the same rear-up, about 0.25 s long,
  muzzle skyward;
- the low crouch showed up rarely (ctl-1 `c1-13-1-crop.png`, ctl-2
  rec 29 s, ctl-3 rec 97 s) and was hidden by grass or the right-hand
  buttons each time;
- the six wolves came as 1, 3 and 2 from the same place;
- the bites cost 5 or 6.

Things I saw that I cannot attribute to the door:

- ctl-1's camera jammed into the rider's back at play 228 s
  (`c1-02.png`, rider dithered and filling the screen). The other two
  doors did not do this on the same first step.
- The second group came to me in ctl-2 and ctl-3 but waited at its
  marker in ctl-1. It looks tied to when the first wolf died, not to
  the door.
- My ctl-2 recording is short, so a difference confined to ctl-2's
  later bites could have escaped me.

## Part C: B6, intent above grass and in darkness

References used (`bars` names B6): `film-wolf-15m-grass-hide-01`,
`photo-wolf-4m-snow-stare-01`, `photo-wolf-6m-grass-side-01`,
`rdr2-rider-6m-dark-silhouette-01`, plus the other RDR2 night rows
for darkness.

### 1. Can I judge it?

- **Above grass: yes**, from the three fights.
- **In darkness: cannot judge.** All three fights ran in daylight, game
  clock 10:00 to 17:10. The darkest moment was an overcast sky at
  16:50 in ctl-1 (`c1-32-1.png`), and the grass was still fully lit.
  Nothing I played is comparable to `rdr2-rider-6m-dark-silhouette-01`.

### 2. Faults a player would notice

1. **The wolf is replaced by its nameplate.**
   - ctl-1, play about 502 s, (-59.4, 78.3), `c1-24-strip.jpg`: three
     "Yearling Wolf" bars over grass, with one wolf barely visible in
     the last frame.
   - The same in `c1-07-3.png`, `c1-07-4.png`, `c1-16-1.png`,
     `c2-07-1.png` and `c2-11-1.png`.
   - The yellow-grey coat is the same value as the sun-lit grass, and
     the head sits below the grass tops at 3 to 6 m.
   - Cost: I fought bars, not animals. I could not tell which way a
     wolf faced or whether it was about to come. In the reference
     (`film-wolf-15m-grass-hide-01`) the wolf's pale ruff, face and
     ears read against the darker scrub at 15 m. Ours does not read at
     4 m.
2. **The tell lasts about 0.25 s and points the wrong way.**
   - Every sequenced bite in all three doors (`c1-rec075-bite-zoom.png`,
     `c3-rec097-030-zoom.png`, `c1-rec092-bite-seq.png`) shows the same
     tell: the wolf rears to vertical with its muzzle up, a quarter
     second before contact.
   - Cost: at phone size it reads as a sit or a howl, and by the time
     it reads the bite has landed. I could guard only by holding RMB
     all the time.
   - The crouch-and-point that would be a fair warning appeared three
     times in about 25 bites, and each time it was hidden (fault 4).
3. **Bites come from behind the rider's body.**
   - `c1-rec031-bite-seq.png`, `c1-30-2.png`, `c2-08-3.png`,
     `c3-02-3.png`.
   - The camera puts the rider between the lens and the wolf, so the
     wolf vanishes behind the white coat for the last half second.
   - Cost: no cue at all. The red arc that then appears high in the
     sky (`c1-30-2.png`, `c3-02-3.png`, `c3-06-3.png`) is a screen's
     height from where the wolf is.
4. **The right-hand buttons sit exactly where the wolves circle.**
   - `c1-13-1-crop.png` (the crouch under H, Q and JUMP),
     `c2-rec029-stand-vs-crouch.png`, `c2-10-3.png`,
     `c3-09-zoom.png` (middle), `c3-rec097-030-zoom.png` (top).
   - The wolves keep about 2 to 4 m right of the rider, which at this
     camera is the band from x 280 to 400 and y 560 to 760, under the
     H/Q diamonds and the JUMP/GUARD circles.
   - Cost: the one readable windup in each door was behind UI.
5. **The crouch makes the wolf disappear.**
   - `c2-rec029-stand-vs-crouch.png`: standing, the wolf is a clear
     grey face. Crouched 0.4 s later, only its ear tips show above the
     stems.
   - The flattened-grass ring around a crouched wolf (`c1-13-1-crop.png`)
     is a slightly paler green disc. In moving, wind-lit grass it is one
     pale patch among many (`c3-02-2.png`, `c3-11-1.png`, where whole
     areas look combed flat).
   - Cost: the windup hides the animal it is meant to show.
6. **The camera goes into the grass.**
   - ctl-3, play about 285 s, (-61, 82.6), `c3-07-strip.jpg`: blades
     across the lens, rider half-hidden, no wolf visible for three
     shots.
   - Also `c1-26-2.png` and `c1-26-3.png`.
   - Cost: fully blind for about 2 s in a pack fight.
7. **The camera flips sides and the direction keys flip with it.**
   - `c1-05-1.png` to `c1-07-4.png` and `c1-12-1.png`: the camera swings
     to face the rider from the front mid-fight.
   - Measured with `where` in ctl-1 at play 442 s: S held 1.2 s moved
     me west, then a 3.5 s S hold moved me 20 m east.
   - Cost: steps go the wrong way and swings miss. In ctl-1 I swung
     about 30 times at the first wolf before one landed.
8. **The camera can be dragged under the ground.**
   - ctl-1, play about 288 s, `c1-08-1.png` to `c1-08-3.png`: a drag
     pitched the camera up from below the rider into open sky, with
     the rider dithered.
   - `c1-02.png`: on the first step the camera was jammed into the
     rider's back.
   - Cost: no wolves in view while being bitten (hp 130 to 113 during
     `c1-08` and `c1-09`).
9. **Guard gives no sense of direction.** ctl-3 play about 285 s,
   `c3-06-3.png`: a bite landed while I held guard, from a wolf behind
   and to the left. Nothing in front of the rider said which side to
   face.

### 3. What makes ours the smaller thing?

In the references a wolf is read by its head. In
`film-wolf-15m-grass-hide-01` and `photo-wolf-4m-snow-stare-01` it is
read by the pale muzzle and ruff, the dark eyes and the upright ears,
held above or through the cover and turned on the viewer. You know
where it is looking from 15 m. In
`rdr2-rider-6m-dark-silhouette-01` it is read by a clean dark shape
against a lighter field.

Ours is read by a red bar and a red number. In the grass the wolf's
coat has the grass's value, its head sits below the stems, and its
one warning:

- is a quarter-second rear with the nose to the sky;
- is usually behind the rider's body or under the buttons.

The animal never looks at you long enough to be a threat you can
answer. That is not taste.

### 4. The job, by hand

- **What I tried.**
  - ctl-1: charge and swing, with direction taps toward where the
    nameplate was.
  - ctl-2: the same, opening with the whirlwind.
  - ctl-3: stand in the grass holding guard, let them come, and strike
    after a block.
- **What I understood.**
  - Whirlwind and guard win the fight. Reading the wolves does not
    come into it.
  - I won all three, and the hp lost fell from 86 to 17 as I stopped
    trying to see the wolves and simply held guard.
  - The nameplates tell me where a wolf is, never what it is about to
    do.
  - The game's own tell exists (the rear-up, and rarely a crouch in a
    pale disc), but I only ever confirmed it afterwards, frame by
    frame, in the recording. I never saw it live in a way I could act
    on.
- **What I wanted to do again.** Stand still with the wolves in front
  of me and the camera behind, and watch one crouch from 4 m with
  nothing covering it. I could not arrange that once: the camera kept
  turning to face the rider, and the wolves kept to the right-hand
  third under the buttons.
