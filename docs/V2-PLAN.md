# Nalati V2: the plan

> Written by: Claude (Fable 5.2), with Jake, 2026-12-12, at `dcd2961`.
> One voice, the game director's. It carries Jake's 28 decisions of
> the same day (section 14). The 179-idea draft is now
> `docs/V2-BRAINSTORM.md` and commits us to nothing. Where the two
> disagree, this file wins.

## 1. The game

> "Then you have a long summer ahead. Good. Long summers make
> riders." Sarybai, chapter one.

**Nalati is a rider's summer, half of it in the saddle and half of
it on your own feet.** You walk into a Kazakh summer camp because the
elder sent for a rider and your mother sent you. By the last sunrise
you can ride anything on the steppe and stand against anything under
it, and the valley rides out behind you.

V1 already says this. Its first doubt ("Mother sent me. I hope that is
the same thing") and its last joke ("Saule is already making the
song. She says it needs more horses") are the two ends of the game.
V1 tells it in words. V2 puts it in the player's hands.

I am making four promises to the player. Everything in this plan
serves one of them, and what serves none is cut.

1. **One horse, and he is half of you.** You choose him and name him,
   and you would know him across the valley with every label off. He
   has a mind: he notices things before you do, refuses what is
   stupid, and learns across the summer.
2. **Two crafts, and knowing when to change.** Riding and fighting
   on foot are equals. In the saddle you read the ground and the
   animals, and choose a line and a gait. On foot you read the enemy,
   and choose a stance and a distance. Neither rewards pressing
   faster. And a good rider knows when to get down.
3. **The valley has work, and people who notice.** It is a herders'
   summer: flocks, foals, wolves, storms, races, kokpar. Other riders
   share it, answer the same calls, and remember what you did.
4. **You read the world, not the screen.** Wind in the grass, smoke,
   a horn, the eagle, your horse's ears, a wolf's shoulders, the hour
   of the day. The screen can stay quiet because the world is doing
   its job.

**The herder's test.** I ask four questions of anything proposed for
this game, now or later:

- Is it riding or fighting on foot, or does it send you to one of
  them?
- Does reading the situation better make you better at it?
- Would a herder know what it is?
- Can you follow it with the HUD off?

A thing that answers no to all four belongs to another game.

**Up and down.** The two halves are held together by the moment of
getting down and the moment of getting back up. A horse cannot go
everywhere: not into a yurt, up a crag, behind a waterfall or under a
mound. Getting down is a decision, and it should change what you owe
someone: the mares still tied in the thieves' camp, the singer who
cannot climb. On foot you are slower, lower and half blind in tall
grass, so getting back up is a relief. Every chapter after the first
has one designed fight in the saddle and one on foot. A foot fight
that could be lifted out without the story noticing is wrong, and I
would sooner redesign the chapter than fill the space with wolves.

## 2. Where V1 stands

V1 is a whole zone: eleven chapters, a fresh save that reaches a
three-phase boss finished at a gallop, races, kokpar, happenings,
bounties, and a day cycle that changes what walks the valley. Two
reviewers scored it 6.16 of 10 on the 56-row rubric.

| Group                | Nalati R1 | Best any room has scored |
|----------------------|-----------|--------------------------|
| G, the look          | 6.33      | 7.2                      |
| W, the zone          | 7.08      | 7.4                      |
| M, the MMO           | 6.42      | 7.3                      |
| A, bodies and motion | 5.88      | 6.9                      |
| U, the screens       | 4.90      | 7.2                      |
| P, polish            | 6.33      | 6.7                      |

The reviewers gave 8 to the quests, the enemies, the bosses, the hub
and the zone's identity, and both wanted to ride on into another
zone. What they marked down:

- Both died at level 1 inside five minutes.
- The horse came late. At fifteen minutes one had reached the
  Horse-Master and the other had a bow. "The story holds the horse
  behind repeated foot hunts, so the central promise arrives late."
- The horse and the herd were "the blockiest things in the game".
- Nothing read as other players. "The camp feels like a village, not
  an MMO hub."
- A bot pressed attack 1,542 times and a skill 17 times.
- The screens: no loading screen, a crowded HUD, hints left showing.

Five sibling rooms have had a V2 or a V3 and each stopped near 7. In
864 merged scores across all rooms there is no 9. The pattern in
their rounds is the same every time. Adding a missing thing moved a
row by two to four points. How a thing feels in a played moment moved
by 0.2 or less. Look work cost the most and paid the least. And near
7, a round lost as many rows as it won.

My first answer was 179 ideas. A second model read that draft cold
and forecast 7.7 for it. Its reason is the lesson this plan is built
on: the draft delivered sights, not acts. A test like "thirty horses
run beside you and the phone holds its frame rate" can be passed by
holding the stick forward. Nobody gives a 9 to something they
watched. They give it to something they did, got wrong, understood,
and wanted to do again.

So this plan is built from acts. It has two of them, riding and
fighting on foot, and it makes both deep before it makes anything
wide.

## 3. The horse

V1's horse has four gaits, a turning circle that widens with speed,
and he balks or rears at a brink. Those are right and they stay. He
is also boxy, with a slab for a head and reins that do not follow the
hands. Mounting is instant. The gallop has to be held and it drains
his wind (`src/actors/player.ts:395-402`). Called from far off, he is
placed 38 m behind the camera and passes through rock on his way in
(`src/play/game.ts:1031-1064`).

**His body.** The largest art and animation budget in the game goes
to this one animal. He is judged moving, at 5 m, 20 m and 80 m, never
from a still. Each gait has its true footfall: four beats at the
walk, two at the trot, three at the canter, four at the gallop with a
moment when no hoof is down. Hooves meet the ground they land on. His
weight shifts on a slope and he leans into a turn. Mane and tail ride
the wind. The same body, drawn more cheaply, is every other horse in
the valley, so the herd stops reading as toys. The herd is as many as
a phone can draw with each one a horse, and it reads as hundreds
through dust, sound and distance.

**His mind.** He does the small things himself. He picks his footing,
takes a fence you have lined him up for, shortens his stride down a
steep bank, and will not go over a brink. You never fight him for the
obvious; you ask him for what is not obvious. And he notices. His
ears and head go to a wolf in the grass, a rider on the ridge, the
herd on the wind. He is the game's threat warning, so the screen
does not need one.

**Whose doing it was.** Three things share the reins: your thumb,
his judgment and the camera. When a foal misses a gate, the rider
has to be able to say which of the three did it. So his help is
always the same and always shows: he checks his stride before a
bank, and his ears go forward before he shies. It never adapts to
how well you ride. And the camera follows the line; it never changes
it.

**What he learns.** There is no bond meter and no horse levels. He
changes at seven firsts, each in a chapter, and each changes how he
behaves for good:

| Chapter | His first                                         |
|---------|---------------------------------------------------|
| 3       | He comes to the whistle                           |
| 4       | He holds his line with the reins dropped          |
| 5       | He takes water and the steep path                 |
| 7       | He runs at night                                  |
| 10      | He stands when the dead ride past                 |
| 12      | He no longer shies at thunder                     |
| 14      | He chooses you over the herd                      |

The journal records them in a herder's words ("He takes water now").

**Choosing him.** On the Sky Meadow three stallions look back at you.
They differ in coat and in manner, and in nothing with a number on
it. You pick one, stay on him by riding him, and name him.

**Keeping him.** He cannot die and has no health bar. A hard blow can
throw you, or make him bolt, and then you are on foot in tall grass
until he answers the whistle. When he comes he comes over the ground,
heard before he is seen, and you can swing up as he passes without
stopping him.

**Dressing him.** What you win goes on him: the saddle Kozhakhmet's
son rode, race ribbons in his mane, a kokpar blanket, a bridle from
the smith. There are three tack slots and each choice changes the
ride a little and the look a lot. A stranger should be able to read
your summer off your horse.

## 4. In the saddle

**Line and gait.** The left thumb gives the line. The gait is
something you ask for and he holds. Tilt the stick for walk, trot and
canter as today. Push it to the rim and he gallops; V1 does that
much on a phone already (`src/core/input.ts:236-242`). What is new
is that he keeps the gallop while your thumb relaxes to steer, until
you ease him back, and that the gallop is free. His wind pays only
for the burst: a short surge for a jump, a catch, a charge. V1
rations the game's signature behind a held thumb and a draining bar;
V2 does not.

**Room.** A horse at a gallop needs room to turn and room to stop. V1
has this (`src/actors/steed.ts:78`) and it is the source of the
skill: you set up a turn before you reach it. V1's speeds are the
starting values, 1.9, 4.4, 8.6 and 14.8 m/s (`steed.ts:9`). Turning
circle, stopping distance and time to gallop are measured, tuned in
play, and kept in `docs/FEEL.md`.

**A small valley for a fast horse.** The zone is 500 m square and
that does not change. At a gallop that is 34 seconds from edge to
edge, so the valley must be built for lines, not straight runs. It
has three levels: the river floor, the Field of Kings, and the Sky
Meadow above the rim, with the crags over all of it and the barrow
under it. The river, the fords, the marsh, the mounds and the
Coiling Dragon road each make a rider choose a line. Open gallops
belong to the Sky Meadow and two long lanes on the valley floor, and
they feel like a release because the rest does not allow them.

**The camera rides with him.** It sits low behind at a walk, pulls
back and widens with speed, and swings to the outside of a turn so
you can see where the line goes. In portrait the horse sits in the
lower third and the sky has the top half. A herd pulls the camera
wide enough to see its shape. It never enters rock, an animal or the
rider. With the bow or the javelin in hand it stays outside you, a
close view over the shoulder, so you still see horse and rider. V1's
stretched wide-screen frame is fixed first
(`src/core/camera.ts:199`).

### Herding

This is the valley's own act, and V1 has the animals for it and does
not use them. The herd already gives each foal a mother, passes alarm
between neighbours, and flees from pressure (`src/game/ai/herd.ts`).
Yet Storm Front credits "Foals brought in" when the rider reaches a
yurt, and Stampede is won by reaching the herd and killing three
thieves (`src/game/data/quests-side.ts:289-316`). No animal has to
arrive anywhere.

V2 makes them arrive. Animals move away from pressure, and your
horse is pressure. Come up slowly behind and they drift ahead of you.
Ride at them and they scatter. Swing wide past the lead animal's
shoulder and she turns. Ease off and they settle. Success is counted
at a gate: how many came through, and in what state.

It scales by animal. Sheep bunch and forgive. Mares with foals need
room and patience. The wild herd at a full run can only be turned,
never stopped, and turning it is the hardest riding in the game. A
beginner brings a flock home untidily. A rider brings it home without
breaking it, and can tell you how.

### The pass

A fight from the saddle is a pass: you ride a line by an enemy and
strike as you go. Speed is the force, the line is the aim, and the
moment is yours to pick. There are no stances in the saddle. Gait
and line do that work. Each weapon wants a different pass.

| Weapon  | The pass it wants                                       |
|---------|---------------------------------------------------------|
| Lance   | A straight gallop, head on. The heaviest blow there is. |
| Sabre   | A canter alongside, either side, cutting as you go by.  |
| Axe     | A slow pass close in, hewing down on stone and shield.  |
| Bow     | Any gait, any direction; best on the still moment.      |
| Javelin | Thrown ahead from close in, to stop a charge.           |

The spear becomes the lance at a gallop, as the zone description
says. Miss with it and you are past, with a turning circle between
you and a second try.

The bow has the one new rule in the saddle. A galloping horse has a
moment in every stride when no hoof is down. Loose then and the shot
is at its best: steadier, harder, farther. You can see the moment in
him, hear it in the hooves and feel it in the music. Off the beat is
still a fair shot that goes where you aimed, and a slower gait is
steady all the time, so nobody misses for want of rhythm. V1 named
its bow chapter "The Still Moment" and this is what the name is for.
Turning to shoot behind works because he holds the line by himself.

The enemies answer in the same terms, which is what the zone
description means by enemies worthy of mounted combat. Wolves come
from behind for the hocks. The riders in red meet your line with
their own. The stone warriors are slow walls with a wide swing to
ride outside of. The ghost host rides beside you along a ridge at
night. The Storm Walker is a giant to pass under between lightning
strokes. The Khan asks for all of it at once.

### Races, kokpar and the courier ride

All three are in V1 and all three stay, because they are riding with
nothing else in the way. The three race routes teach the line: the
valley floor, the Coiling Dragon, the Sky Meadow. Rivals are the
valley's named riders, and your own best run rides against you as a
ghost. Kokpar is one field and one game, deepened: the snatch from
the ground at speed, the carry, the shoulder, the line to the goal,
and a second match against a team that plays you differently. The
snatch is also how a lost lamb is picked up, so a side quest teaches
it early. The courier ride is the whole height of the valley against
the sun. No new sports are added.

### The eagle

Aqqanat is the guide. Cast her from the fist and she climbs and
circles over what you are looking for, or stoops on what you mark.
For a few seconds you see the valley from her height, as the zone
description promises, with what she has found picked out below. Then
you are back in the saddle, looking up at her. She replaces the
arrow on the screen once you have her. You do not fly her.

## 5. On foot

You are on foot where a horse cannot go: in a yurt, on the leopard
crags, behind the waterfall, inside the stone circle, in the barrow.
And you are on foot when you have been thrown. This half of the game
is the equal of the other. It gets its own depth, its own proof
(stage 2) and half of the designed fights.

**Stances.** V1 has five weapons and ten skills, two to a weapon, and
its players barely touched the skills. V2 turns each skill into a
stance, named from it. A weapon has two stances and each is strong
against one kind of enemy. You read what is in front of you and
stand to it.

| Weapon  | Stance    | Strong against                          |
|---------|-----------|-----------------------------------------|
| Sabre   | Falcon's  | Blades: men, and the dead who are armed |
| Sabre   | Whirlwind | A pack that comes from every side       |
| Spear   | Impaler's | A charge: boar, leopard, a rushing man  |
| Spear   | Herder's  | Many small things kept at a distance    |
| Axe     | Breaker's | Stone, shield and armour                |
| Axe     | Uran      | Enemies whose nerve can be broken       |
| Bow     | Eagle's   | One far thing, with a full draw         |
| Bow     | Fan       | Several close things, with quick shots  |
| Javelin | Hail      | A loose crowd at middle range           |
| Javelin | Tengri's  | One heavy thing, with one heavy throw   |

A stance changes four things: how the weapon strikes, what the guard
does, how you move, and the stance's own move, which is V1's skill of
the same name. In Falcon's a guard timed to the blow is a parry, and
the answer is the riposte. In Impaler's the guard sets the spear and
a charge runs onto it. In Breaker's there is no guard at all, only a
slow blow that nothing made of stone survives. The guards are new
work: V1's Falcon's Riposte, for one, is a dashing cut today.

The stances are a summer's repertoire, not a menu. They arrive one at
a time across the first three acts, as V1's skills do, each with the
enemy that teaches it. The wrong stance is never useless; it is
slower work, and the fight tells you so. Most fights have more than
one good answer, by distance and footing, so two players can win the
same fight differently. And nobody is asked to change weapon and
stance and read a tell in the same second: a fight is built round one
weapon's pair, with the other weapons a choice made before it.

Each kind of enemy shows what it asks for in how it stands and moves:
a pack circles, a charger paws and lowers its head, a blade squares
up, stone does not flinch. No icon says which stance to use. Stances
are for foot fights only.

**Fair first.** One attacker at a time before level 4. A windup that
shows above the grass. Grass that parts where a wolf is moving, so
the field itself gives him away. A blow from behind is always heard
first. The bow on foot is first person, as the README asks.

**Climbing and puzzles.** Some places are a way up or a thing to work
out, and there is something at the top worth the trouble. The verbs
are few: jump, pull up, edge along a ledge. The puzzles are made of
what the valley already has: the hour and its shadows, wind, water,
and the stones. The stone circle, where V1's script says the shadows
"fall the wrong way", is the first of them. The Leopard Crags, the
cave behind the waterfall and the barrow are the largest.

**The barrow.** Chapter 15 takes the horse away from you, and the
fight with its Guardian has to be the best thing on foot in the game.
If it is not, his absence is only an inconvenience.

**Thumbs.** Five things sit under the right thumb, in an arc, and no
more. In the saddle: strike, the weapon's move, burst, ease, and
whistle. On foot: strike, the stance's move, guard, dodge, jump.
Above the arc sits the weapon badge: a tap changes stance, a hold
opens the weapon wheel. A hold is used wherever a sixth button would
otherwise be needed. V1 defines thirteen pad buttons
(`src/ui/hud.ts:73-89`). On a desktop the same things are on the
mouse and the keys nearest the left hand. These are starting
layouts, to be settled in play.

## 6. The valley

**The people.** Thirteen named people live at Aq Bulaq and each has a
day: where they work, eat, sleep, and what they do when a storm
comes. They talk while they walk and ride, and so do you. No scene
holds the player still for forty seconds of typed lines again.

**Other riders.** About ten riders from other camps share the valley.
They come in by the four roads, take work from the board, ride the
races, play kokpar, sit at the fire, and leave. They have names and
horses you learn to recognise. They greet you and you can answer
with one tap. They talk in a short local chat about what is true
right now: where the herd is, that a storm is building, that somebody
just beat your time. On a phone that is one line that fades. On a
desktop it is a panel, as an MMO player expects. And they ride with
you. At a call one of them takes the near flank and holds it, and
you change your line because you trust them there. Riders who only
announced the weather would be extras. These are hands, and they are
the reason the camp reads as a hub and the valley as shared.

**Calls.** V1's five happenings become calls for riders. A call is
something you can see or hear from anywhere: a smoke signal, a horn,
dust, birds going up. Whoever is near rides to it, and that includes
the other riders. Each has a result the valley keeps for a while: the
flock is whole or it is not, the foals are in or they are scattered
across the meadow until someone gathers them. No two ask the same
thing of a rider:

| Call                     | What it asks                             |
|--------------------------|------------------------------------------|
| Wolves at the Flock      | Stay between the wolves and the sheep    |
| Stampede                 | Turn the wild herd before the escarpment |
| Ambush on the Kings Road | Keep the camels moving; meet the raiders |
| Storm Front              | Bring the foals in ahead of the weather  |
| Procession of the Dead   | Shadow the host by night, unseen         |

**Your yurt.** When you bring the camp's mares home in chapter 7, the
camp raises a yurt for you. It holds your bed, which is how you wait
for dusk or for night; your chest; the rack where his tack hangs; and
a wall for what you have won. It is the one home in the game, in the
one camp. There is no housing system beyond it.

**Your name.** The camp's regard for you is one thing, not a set of
factions, and it is told by what people call you. You arrive as
Kenzhe's child. The camp renames you three times over the summer, at
the stallion, at the mares brought home, and at the storm. Each name
opens something: a seat at the elder's fire, the right to ride for Aq
Bulaq at the feast, the smith's best tack, and how many riders answer
the horn at the end. Deeds move it. Kills alone do not.

**Finding things.** V1's collectibles all stay: fifteen hoards, ten
ribbons, eight petroglyphs and five vistas. Each kind is given a
meaning and several ways to be found. A hoard is grave gold the
riders in red took from a mound, and it can be put back. A
petroglyph is a line of the old song. A ribbon is tied for someone at
the pole. Some finds you see only from the height of a saddle. Some
the eagle shows you, or your horse notices. Some are readable only
when the low sun rakes the rock, and some are at the top of a climb.
Two new kinds join them: things for the wall of your yurt, and tunes
Saule does not know yet. Something should catch a rider's eye every
20 to 40 seconds; V1 measured 30 to 60.

**Two side stories.** Two threads are too good to lose and do not
belong in the main line, so they are told beside it.

- *The Forty.* Put the grave gold back in the mounds it came from.
  Each hoard returned lays some of the Khan's forty riders to rest,
  and they do not ride against you at the end.
- *The Leopard and the Snow.* V1's two quests on the crags become one
  long climb on foot to the snow line: the White Leopard, the snow
  lotus, and the highest view in the valley.

**Levels and reward.** Levels run 1 to 20 in five bands of four, and
the Khan is level 20. Fighting levels you, and a player who only
wants to hunt can hunt through every band. The valley's other work
pays too, so nobody is sent to grind wolves. An enemy's level shows
in the colour of its name, as an MMO player expects. Falling costs a
minute, never ten: you wake at the nearest fire with your horse
beside you. Weapons come in five kinds with a few steps each. Tack is
the other half of what you earn. Money is tenge and there is one of
it. V1's rares and elites stay, the Grey Mother and the White Leopard
among them, and each gets one thing that only it does.

**The song.** The journal is Saule's song about you. A chapter adds
a verse. A deed adds a line: the flock you kept whole, the race you
took from Zhanibek's best rider. It is the quest log, the record of
what the horse has learned, and the reason to open the journal at
all. At the end she sings it.

**The summer goes on.** After the Khan the valley keeps its days. The
herd moves pasture with the hour. The board offers three jobs a day
from a pool. Rival riders slowly better their race times, so yours
do not stand for ever. Calls keep coming. Nothing here is a checklist
that empties.

## 7. The summer

The main story grows from eleven chapters to sixteen and from level
15 to level 20. Nothing is stretched. Each of the five new chapters
answers a question V1's own script asks and leaves open, and each
leaves the valley changed for good.

| V1 raises it                              | V2 answers it in       |
|-------------------------------------------|------------------------|
| "Riders in red": fought, never explained  | Riders in Red          |
| The elder's knot, carried to one man      | Feast of Four Roads    |
| "A last verse no one sings"               | The Verse No One Sings |
| The seals "were already broken". By whom? | What Was Taken         |
| A Host that rides only by night. Why?     | The Empty Meadow       |

**The story in four acts.** *The rider* (chapters 1 to 4): you
become one. *The signs* (5 to 8): the stones turn their faces toward
the Golden Mound, riders in red are on the roads, and the first of
three seals comes into your hands. *The seals* (9 to 12): the camps
gather, and you carry home the horn and the heart, only to learn that
all three were broken before you touched them. *The gold* (13 to 16):
the riders in red lost their own pasture and have been opening the
small mounds for grave gold to buy winter fodder. That is what
loosened his sleep: the stones turned, the Host rode, the storm
walked. "All under this sky is gold, and gold is mine." Putting the
gold back lays his riders to rest, but it cannot mend a seal. The
dead take the wild herd to ride out on at dawn. So you go under the
mound that night and open the last door yourself, to meet him
before his riders are mounted.

Each act ends on something that cannot be undone. *The rider:* one
stallion chosen out of three, and Marat's mare given back. *The
signs:* the Watchers lie broken in the Field of Kings, and four
riders in red are dead by your hand. *The seals:* the council has
voted to leave the valley at the summer's end, and the grave is
open. *The gold:* Aq Bulaq has paid for the gold with its own
pasture, and the running ground is empty.

| #  | Chapter                      | Lv | Act       |
|----|------------------------------|----|-----------|
| 1  | The Summer Road              | 1  | The rider |
| 2  | Grass Taller Than a Saddle   | 2  | The rider |
| 3  | A Horse Is the Wind          | 3  | The rider |
| 4  | The Still Moment             | 4  | The rider |
| 5  | The Lotus Ride               | 5  | The signs |
| 6  | Wings Over the Field         | 7  | The signs |
| 7  | Riders in Red (new)          | 8  | The signs |
| 8  | When the Stones Wake         | 10 | The signs |
| 9  | Feast of Four Roads (new)    | 11 | The seals |
| 10 | The Host on the Ridge        | 12 | The seals |
| 11 | The Verse No One Sings (new) | 13 | The seals |
| 12 | Tengri's Table               | 15 | The seals |
| 13 | What Was Taken (new)         | 16 | The gold  |
| 14 | The Empty Meadow (new)       | 17 | The gold  |
| 15 | The Barrow of the Forty      | 18 | The gold  |
| 16 | The Sleeper in Gold          | 20 | The gold  |

Chapters 3 and 4 have swapped places since V1, so the horse comes
before the bow. Every chapter has one designed fight in the saddle
and one on foot:

| #  | In the saddle                   | On foot                         |
|----|---------------------------------|---------------------------------|
| 1  | Drive a flock home on a mare    | Arrive; no fight yet            |
| 2  | Ride between wolf and flock     | Wolves in the tall grass        |
| 3  | Stay on a wild stallion         | A boar on the cliff road        |
| 4  | Shoot on the beat at a gallop   | Hunt on foot with the bow       |
| 5  | A running fight up the valley   | Two red scouts at the hut       |
| 6  | Ride down what Aqqanat marks    | Climb to the eyrie; leopards    |
| 7  | Cut the mares out of the drive  | Their camp; the leader's duel   |
| 8  | Ride rings round walking stone  | The Captain inside the circle   |
| 9  | A kokpar the Host rides into    | The bout in the ring            |
| 10 | A night fight along the ridge   | Kara Bek, unhorsed, at the cairn|
| 11 | Bring Saule across by night     | The climb behind the waterfall  |
| 12 | Pass under the Storm Walker     | Thrown, until he comes back     |
| 13 | Run the gold home past the dead | Back to back at the small mound |
| 14 | Turn the herd from the mound    | Hold the barrow mouth           |
| 15 | Through the Forty to the door   | The barrow and its Guardian     |
| 16 | Ride a king down at sunrise     | The Khan in the gold chamber    |

### The five new chapters

**7. Riders in Red.** At night the riders in red run off the camp's
mares, Marat's old mare among them. You owe that mare. The chase goes
the length of the valley in the dark, and if the drive reaches the
Kings Road it is gone off the edge of the world. You cut the mares
out of it. Then you get down, because some are still tied on the
picket line in the thieves' camp, and there you meet their leader,
who is a better rider than you and says so. V1's courier has already
killed four of these riders on the Lotus Ride; the leader knows their
names. In the camp there is gold that came out of a grave. The camp
raises your yurt.

**9. Feast of Four Roads.** Sarybai's knot goes out by all four
roads and the camps come in. The other riders the player has been
passing all summer are now guests at the fire. The chapter is the
council, not a programme of games: the elders argue whether to leave
the summer pasture, and they vote to go at the summer's end. There is
one bout in the ring and one kokpar, you ride for Aq Bulaq, and the
leader of the riders in red rides against you under truce. The Host
comes down off the ridge into the middle of the game. Someone has to
answer it, and that is why you go up the ridge.

**11. The Verse No One Sings.** Saule knows there is a last verse to
the song of Altyn Khan and does not know the words. They are cut in
rock behind the waterfall. You bring her across the valley by night
with the Host's outriders after her, and then climb, alone, where
she cannot. What you read there changes the next chapter twice over.
The seal and the horn you have been carrying home are not trophies;
they are two of his three locks. And the thing on Tengri's Table is
the third, so you ride up to see whether it still holds, and the
verse tells you the only way it can be hurt if it does not. If the
climb told the player nothing new it would be padding, and I would
fold it into chapter 10.

**13. What Was Taken.** With all three seals in hand and broken,
Sarybai goes with you to the riders in red for the gold. Their
leader will not give it up, and has a reason: the gold is their
winter. So Aq Bulaq pays for it. Sarybai offers its own lower
pasture and a share of the mares you brought home, in front of both
camps, and the four dead are spoken of. Then the gold has to cross
the Field of Kings at dusk with the dead riding after it, and the
two of you carry it. At the small mound you fight back to back on
foot while it is laid down. The riders in red ride with the valley
from here.

**14. The Empty Meadow.** The dead ride bone, and bone cannot go
out under the sun. To leave the valley at dawn the Forty need living
horses. So the Host comes for the wild herd, and the running ground
where you chose your stallion is swept toward the mound. This is the
hardest herding in the game, with every rider in the valley on a
flank, and you cannot save all of it. The mares and foals turn. The
stallions go under. Yours stops at the door, looks at the herd, and
comes back to you. The stallions are alive under the mound until
sunrise, which is why you go down tonight.

### The first fifteen minutes

The reviewers play fifteen minutes by hand before anything else, so
this is the most important stretch of the game. In V1 it is two wolf
hunts and an archery drill on foot. In V2, with times as targets:

- **0:00.** The river, below the camp. Marat the shepherd has a hurt
  ewe across his knees, a scattered flock and a saddled old mare. He
  asks if you can sit a horse. You are riding inside the first
  minute.
- **0:40.** You drive a dozen sheep up the River Road. The mare is
  slow and kind and will not gallop. The camp comes into view over
  the rise as the flock goes through the corral gate. Sarybai has
  watched you do it.
- **3:00.** Wolves at the flock. One wolf first, in the open, whose
  intent you can read. Then a pair. You fight from the mare with the
  plain sabre Sarybai hands up to you.
- **5:30.** The wolves' lying-up place in the tall grass west of
  camp, on foot. "Stay low and keep the wind in your face. Let them
  come to you." Your first stance, against one wolf and then three.
- **8:00.** Marat needs his mare for the high pasture and takes her
  back. "I have no horse, Grandfather." Erbol tells you where the
  wild herd runs. You walk the Coiling Dragon road, and you feel the
  difference.
- **10:00.** The Rim of the Sky. The whole valley behind you, framed,
  and the herd on the running ground ahead. Kozhakhmet: "You walked.
  Good. Now you know what a horse is for."
- **11:30.** You come at the herd through tall grass with the wind
  in your face. Three stallions look back. You choose, swing up, and
  stay on.
- **15:00.** He has stopped, "sweating and proud". You name him. You
  are sitting on your own horse at the top of the valley with all of
  it below you.

Marat's mare is the reason this works. The player has ridden, lost
it, and walked, so the stallion is wanted before he is offered. And
in chapter 7 the debt to Marat comes due.

### The last fifteen

The zone description gives the ending and V1 built it: the Khan
breaks out of the mound, you whistle, and the fight ends at a gallop
at sunrise. V2 adds no new system to it. It asks for each thing the
summer taught, once. On foot in the gold chamber, the stances,
against a king who uses every weapon. Then the whistle, and he comes
through
the falling earth, and the wild herd comes out of the mound behind
him. The line, to stay with a king across the Field of Kings. The
still moment, for the bow at a full gallop. The pass, for the lance.
And the horn you took from the Host: the riders you helped all
summer answer it, the riders in red among them, and together you
turn the freed herd across the Khan's path. Then the sun clears the
snow range.

The five set pieces the zone description asks for are the wild herd
at a run, the stones waking at dusk, the host on the ridge, the giant
in the storm, and that sunrise. Each must hold as a ten-second clip
shot in portrait.

## 8. What you see and hear

**The look** is the zone description's and I change none of it: a
living gouache, a warm low sun and a cool sky, shadows that go blue
and violet, haze layering the far hills, the snow range pale behind.
It should be recognisable to someone who has stood in the real
Nalati. The work follows `docs/HOW-TO-GRAPHICS-BIBLE.md`. What this
plan adds is what the picture has to do for the player:

- **Show the wind.** One wind moves the grass, the trees, the
  ribbons, his mane, the smoke, the rain and the dust. A gust is a
  wave you can watch cross the valley. V1 has two winds that never
  meet (`src/gfx/globals.ts:37`, `src/play/skylife.ts:976-1017`).
  Kozhakhmet's warning, that the storm "has been walking against the
  wind", should be something you can see.
- **Show what passed.** Grass presses flat under hooves and springs
  back slowly, so a herd leaves a road and a wolf leaves a wake. Dust
  hangs behind a gallop.
- **Show what is coming.** A storm is a thing in the sky that you
  watch walk toward you for minutes, with its own rain and light.
- **Show the hour.** The day cycle is the best thing in V1. It runs
  22 minutes (`src/world/sky.ts:153`). The story leans on it harder:
  dusk for the stones, night for the host, one real sunrise for the
  Khan. The puzzles lean on it too.
- **Show intent.** An enemy's body says what it is about to do and
  what it asks of you, above the grass and in the dark.
- **Give the grass a body.** Fewer, better blades in clumps that
  share a height, a lean and a colour. V1's blades have five
  vertices near and three far, and by estimate it draws 300,000 of
  them (`src/world/grass.ts:221-245`).
- **Go beyond the edge.** The play space is 500 m. The world you see
  is twenty kilometres of steppe and range, painted in layers.

**The sound** is all made in code already, with no audio files and a
music director (`src/audio/audio.ts:1-8`), and that is what lets the
hoofbeat be the drum. Each gait has its beat on each ground: grass,
dirt, stone, water, wood. The dombra takes its rhythm from the gait
you are riding, sparse at a walk and full at a gallop, so the music
is something you play by riding. On foot the music thins to breath,
grass and the thing you are listening for. Saule plays at the fire,
and the tune she plays there is the one the last chase runs to.

**The screen.** In the saddle on open ground the screen shows the
valley and almost nothing over it. A thing appears when it is needed
and goes when it is not: health when you are hurt, his wind when you
spend it, the quest line when it changes. In a fight the target's
name, level and health come up, with your stance and whatever is
acting on you or on it. Markers are things in the world.

A desktop gets the whole of what a desktop MMO player expects: a
target frame, effects, a bar with its keys shown, chat, a minimap and
a tracker. The same rule holds there. All of it is present in a
fight and at camp, and most of it is gone on an open ride.

The map, the journal, the bag, the character sheet, the shops and
the settings all exist and all work, on a phone in portrait and
landscape and on a desktop. They are drawn in the camp's own
materials: felt, leather, horn and brass, with the ram's-horn
ornament of the felt carpets. The loading screen is a painted still
and a line of the song. A hint is shown once.

## 9. What I took, what I bent, what I cut

**From the reference games I took craft, never parts.**

- Ghost of Tsushima: restraint. One wind, a quiet screen, a land that
  shows the way. Its mounted combat is thin and its horse is
  transport; here those are half the game.
- Shadow of the Colossus, which the zone description names and my
  first draft forgot: one rider, one horse with a will of his own,
  and something enormous.
- Genshin Impact: what a thumb can reach. Five things in an arc.
- Black Desert: that a desktop player wants depth in the hands.
- Where Winds Meet: one player in a world that feels shared.

No system from any of them is in this plan. No guiding gust, no
element reactions, no skill chains, no party of companions. Stances
are an old idea that many games share. Nalati's are its own: ten of
them, each named from one of V1's ten skills, two to a weapon, keyed
to what a herder would meet.

**From the README and the zone description I bent five things.**

1. *"With a ranged weapon in hand the game goes first person."* On
   foot this stays. In the saddle it puts the camera in the rider's
   eyes for the one thing the zone is named for, and you stop seeing
   horse and rider (`src/actors/player.ts:372,538`). In the saddle
   the bow and the javelin keep a close third-person view over the
   shoulder.
2. *"Levels 1 to 15, levelled by fighting"*, and *"a final boss ...
   at level 15"*. Levels 1 to 20, the Khan at 20. Fighting still
   levels you through every band, and the valley's other work pays
   as well.
3. *"Hundreds of horses."* The herd is as many as a phone can draw
   with every one a horse. V1's tiers ask for 90 to 260
   (`src/core/engine.ts:30-33`).
4. *"A full HUD ... like modern MMOs."* The full set, as section 8
   describes, in a fight and at camp. Not a ring of forty icons
   round an open ride.
5. *"Kokpar, races and a courier ride."* All three stay. I add no
   further sports.

Everything else in both files stands: the 500 m cube, the four
roads, the biomes, the five set pieces, the real places, the gouache,
the weapons, the enemies, the dungeon, the boss in gold.

**From the brainstorm**, by its group letters:

- *Cut:* the party, challenge and faction systems; the return
  calendar; the six new sports; flying as the eagle; companions;
  directional skill chains; layout editors; a second and third
  currency; any housing beyond one yurt.
- *Brought back, because they fit:* a yurt of your own and the
  camp's name for you; puzzles and climbing on foot; and every one
  of V1's collectibles, with more kinds added.
- *Folded into ordinary work:* the method group (A) and the proof
  group (L). Measuring, playing by hand and cutting are how the work
  is done, not features.
- *Kept, and rebuilt:* the first fifteen minutes (B), the camera
  (C), fair fights with turns and tells from D, the horse (E), the
  riders, chat and calls from F, one wind, the grass and the painted
  forms from I, the quiet screen and the loading screen from J, and
  the hoofbeats from K.

## 10. How it is built

Still TypeScript, three.js on WebGL, and Rapier; still about 43,600
lines that work. The architecture has one rule: **one of each.** One
horse, one wind, one clock, one sense of who has noticed whom, one
fighting body. Each is a single system that everything else reads.
That is cheaper than 179 features and it is why the pieces fit.

**One horse.** Today the rider's horse, the herd and the riding
games are three separate things (`src/actors/steed.ts`,
`src/game/ai/herd.ts`, `src/play/riding.ts`). V2 has one gait model.
From a speed it gives a stride phase and footfall events, and the
animation, the hoof sound, the dust, the pressed grass, the camera
and the music all read those same events. V1 already raises an event
when a hoof lands (`steed.ts:41`); V2 makes it the source of all of
these. The stallion, Marat's mare, every rider's horse, the red
riders', the ghost host's and the Khan's use it in full. The herd
uses it cheaply: instanced bodies whose pose is looked up from the
stride phase.

**One fighting body.** The player, the riders, the men in red and the
armed dead are one humanoid with one set of stances, guards and
reactions. A stance is data: its strikes, its guard, its move, its
movement, and the kinds it is strong against. An enemy kind is data
too: how it stands, what it telegraphs, what it asks for. The ten
skills in `src/game/data/skills.ts` become the ten stances' moves.
Attack turns are shared across every group near the player, not
counted per spawn group as today (`src/game/ai/common.ts:302`).

**One wind.** One function of place and time, the same on the
processor and in the shaders, with a direction, a strength and a
moving gust front. Grass, trees, cloth, mane, smoke, rain, dust, the
eagle and the wind sound read it. So do the animals: scent travels
downwind. Nothing in `src/game/ai/` reads the wind today.

**One clock.** The day already drives the sky and the spawns. It
also drives the people's days, the herd's pasture, the board, the
shadow puzzles, and the story's dusk, night and sunrise.

**One sense.** A single service knows who has noticed whom: wolf and
sheep, horse and wolf, herd and rider, enemy and player. The
animals' behaviour, the horse's ears, the herd's alarm, the sound and
the few HUD cues all read it, so they never disagree.

**Herding** is a field of pressure. Sheep live in one simulation
today and horses in another (`src/game/ai/critters.ts`,
`src/game/ai/herd.ts`). The field is laid over both, so a ewe and a
mare answer a rider by the same rule. Each animal has a distance at
which it starts to move away and a shoulder line that decides which
way. Riders, wolves and the storm are all sources. A new objective
type counts animals through a gate volume.

**The body in the world.** Mounted, rider and horse are one enlarged
capsule today (`src/core/physics.ts:74-86`) and fence rails are flat
boxes at the mean height of two posts
(`src/world/props.ts:367-387`), which is where the snags come from.
The horse gets a shape as long as he is, that turns with him, and
looks ahead for footing, fences and brinks. On foot, pulling up and
edging along use marked ledges, not free climbing of any surface.

**The story's data.** Five new chapters, two side stories, the yurt
and the camp's names are new entries in the quest, place and item
data that V1 already has. The level curve is re-cut for 20 once the
chapters are fixed.
`src/game/progression.ts:7` sets the cap at 15 today.

**The phone.** The test device is an iPhone 17 Pro in portrait.
Nothing in this room has ever been measured on one. V1's figures are
from a desktop at phone size: 60 fps, 162 draw calls, 2.02 M
triangles. The target is 60 on the phone in the ride, and never
under 30 in the heaviest moment, the herd in a storm. A `?tier=phone`
switch names what a phone gets; today a sharp phone is handed `high`
(`src/core/engine.ts:51-61`). I cannot run a real phone. Stage 0
gives Jake a link that opens the current build on his, and the build
records its own frame times for him to send back.

**Proof.** There is no gate script today. `pnpm gate` runs the type
check, the tests, the build, and a headless run that replays
recorded rides and fights, compares the feel numbers to their bands,
and takes fixed shots. It proves nothing about feel. Feel is proved
by a person, or a fresh agent playing blind with real input at 402
by 874, and never by the builder.

**Saves** follow `docs/SAVES.md`. The chapter swap and the new
chapters are written so that no save moves backwards.

## 11. The order of work

Ten stages. Each ends on a better game than the one before, and each
ends with a push to GitHub. The first three are small on purpose.

**How it runs.** Jake has said to build without waiting for him once
he has approved this plan. At each gate I send him clips, comparison
boards and a link to the build, and carry on with whatever does not
depend on his answer. I stop for him only when there is a real choice
to show: two horse bodies, three coats, two thumb layouts. The
reviews are mine to run: a Codex reviewer and an Opus reviewer,
started fresh under `hc`, given the build and the rubric and nothing
else. I work with at most five helpers at once, of which at most two
are Fable; the rest are Opus.

**0. Clear the ground.** Fix only what stands in the lap's way: the
snags, the camera inside things, the stretched lens, key names on a
phone, the rescue from deep water, the two winds and the missing
phone tier (appendix A, items 5, 6 and 13 to 17). The other ten are
fixed in the stage that reaches them. Build `pnpm gate` and the link
for Jake's phone. Measure V1's feel numbers into `docs/FEEL.md`. Turn
appendix B into a sheet with one line for each rubric row. Find the
review procedure that produced `docs/REVIEW-R1.md` and run it on the
V1 pin `62b9bfe` with my two reviewers: they must land within 0.3 of
6.16 before anyone trusts them. *Done when* each of the seven is
shown fixed in a played capture.

**1. One lap.** One circuit of about 300 m: the bridge, the River
Road, the corral gate, the river bank, and back. On it: the horse's
body and gaits, made by whichever route wins the bake-off, and the
rider on him; line and gait under the thumb; the riding camera;
hooves on every ground; grass that answers the one wind and his
feet; the quiet screen. The ground keeps V1's art for now. Nothing
else in the game is touched.

> **Gate 1: another lap.** Blind players ride it and I send Jake the
> lap, the two horse bodies side by side, and the numbers. It passes
> if nothing about the horse reads as a toy at 5 m, if a first-time
> rider takes a second lap unasked, and if the frame rate holds. If
> three rounds cannot pass it, I say so plainly, show the best
> attempt beside the alternatives, and build nothing on top of it.

**2. One job, one fight, and the getting down.** On the same lap.
*The job:* bring a flock through the gate, then a mare and her foal,
then stop one wolf with one pass. *The fight:* on foot in the grass
by the river, with the sabre and the spear only, four stances,
against one mixed encounter: a pack and a man with a blade. The
other six stances are not written until these four are proven on a
thumb. *The getting down:* a rough chapter 7 on V1's valley with
rough figures: cut the mares out, see the ones still tied, choose
where to leave the horse. The animals' moment of noticing and the
enemies' moment of intent get the animation and the sound. Two more
looks ahead are cheap and use V1 as it stands: the bow from the
saddle on the existing Khan chase, in portrait, with the sound on and
off; and a herd in a storm on a phone that has been running for ten
minutes.

> **Gate 2: does it carry over.** For the job, a second gate
> approached from another side, with the horse's help and the camera
> unchanged: can the player say where the mare will turn before she
> does? For the fight: can the player say when changing stance was
> worth the time, and can two players win the same fight two
> different ways? Naming the right stance for a species would only
> show a memorised table. For the getting down: ask what made them
> leave the horse. If the answer is "the game told me to", section 1
> is not working yet. If nothing carries over in a half, that half
> has no skill in it yet, and stage 3 does not start.

**3. The rider: chapters 1 to 4.** The opening, from the river to
the named stallion and the bow, with the ground along its route
built to the final look, and Marat, Sarybai, Erbol and Kozhakhmet as
finished people. The loading screen, the title, and the faults on
this route (appendix A, items 1 to 4, 7 and 12) belong to this stage.

> **Gate 3: strangers.** My two reviewers play the first fifteen
> minutes alone and score only the rows an opening can show, named
> before they start. Jake gets the build and a clip. What the
> reviewers tried, understood and wanted to do again decides what
> the next stages spend on. A row in scope under 9 has its work
> redone before the valley gets it.

**4. A valley that calls.** The five-minute loop, everywhere a rider
goes between chapters: the other riders and their chat, the people's
days, the five calls, the three races with rivals and ghosts,
kokpar's second match, the board, your yurt, your name, the things
to find, the song. The valley floor, the camp and the Sky Meadow are
brought to the opening's standard as this is built.

**5. The signs: chapters 5 to 8.** The courier ride, Aqqanat and the
crags, the riders in red, the stones. Climbing and the first puzzle
arrive here. Each chapter's ground is brought to the standard as it
is reached, and its enemies get their bodies.

**6. The seals: chapters 9 to 12.** The feast, the ridge, the verse
behind the waterfall, the Storm Walker.

**7. The gold: chapters 13 to 16.** The wager, the empty meadow, the
barrow, the Khan. The two side stories are finished here, since both
pay off in the ending. A save is kept from a real run at the start of
each level band, so anyone can play a late fight by hand.

> **Gate 4: the middle and the end.** From those saves my reviewers
> play by hand one call, one race, a kokpar match, a fight in the
> saddle and a fight on foot in each band, and the last fifteen
> minutes. This is the first true word on the shared valley and the
> late game. An opening cannot give it.

**8. Every screen.** Map, minimap, journal, bag, character, tack,
shops, chat, settings, the desktop layout, the landscape layout,
hints, saves. These are plain delivery work and they are where V1
lost the most points, so they get a whole stage and a finished
standard of their own. Appendix A's items 8 to 11 are fixed here at
the latest.

**9. Proof.** Two full runs by hand on a phone-sized screen from a
new save to the song. A storm on Jake's phone for ten minutes. Then
the full review by my two reviewers, of all of it.

The look is never built ahead of the game. Ground is finished when
the play on it is. The siblings show what the other order costs: one
fell from 7.07 to 6.94 after a 912-commit remaster.

V1 cost about $301. Two siblings have each spent $1,100 to $1,200
and sit near 7. This plan is larger than either. Each stage's report
to Jake says what was built and what it cost in time.

## 12. The number

Jake's target is 9.5. I will build to it and I will not promise it.

Two cold forecasts exist, both from the second model. It put the
179-idea draft at 7.7. It put the narrower version of this plan, in
which fighting on foot was small, at 8.1 in a range of 7.6 to 8.6,
and said the opening "could earn an individual 9". It named three
things that hold the rest down: whether a player can tell cause from
effect when thumb, horse and camera share the reins; whether the
middle of the game keeps the opening's quality; and everything an
opening cannot show.

Jake's decisions since then make the game wider: fighting on foot as
an equal, sixteen chapters, a yurt, climbing. The same reader puts
this version at 8.0, in a range of 7.4 to 8.7. The top of the range
went up, because the longer story has more human material in it: a
home earned by bringing the mare back, and the people who took her
won over. The middle went down a little, because the plan now owes
thirty-one designed fights, ten stances and five more chapters, all
at one standard. Its sharpest point: gate 2 tests each craft on its
own, and the expensive bet is that they feel better together. That
is why a rough chapter 7 is now in stage 2.

No forecast reaches 9.5. The plan's answer is to prove each half
small before spreading it (stages 1 and 2), and to build the rest an
act at a time.

The arithmetic is hard. Two rows are scored only on a real phone.
The map row is capped at 8 by the rubric. For the rest to average
9.5, more than half of all rows must be a 10 and the others a 9. A
zone or MMO row that reviewers could not play by hand is capped at
6, so every chapter has to be reachable by them.

No reviewer pair has ever agreed on a 9 for anything. That may be
the rooms, or it may be the reviewers. Gate 3 is the first real
evidence. It speaks only for the opening. But if the best fifteen
minutes I can make earns 8s, a 9.5 for the whole is not coming by
this road, and I will say so to Jake then, with the scores.

## 13. Still open

Three things are not settled by Jake's answers.

1. **The go.** He asked to see this plan before the build starts.
2. **His phone.** Nothing here can be measured on an iPhone without
   him. The build goes on without waiting, and whatever he sends
   back is acted on when it arrives.
3. **The push.** He asked for a push at the end of each stage. The
   first push is at the end of stage 0.

## 14. What Jake decided

On 2026-12-12, in answer to 28 questions. His words are quoted where
he wrote his own.

| Question          | Decision                                        |
|-------------------|-------------------------------------------------|
| Vision            | Riding and combat on foot as equals             |
| Opening           | The lent mare first; horse before bow           |
| Horse rules       | The gallop is free; he cannot die               |
| Bow in the saddle | Third person; first person on foot              |
| Foot combat       | Stances, each strong against a kind of enemy    |
| Fight split       | About half and half, fixed in each chapter      |
| Phone moves       | "Let's try 5 and use a hold where needed"       |
| The still moment  | A bonus on the beat, never a penalty            |
| Seats             | Stances on foot only                            |
| Horse body        | A bake-off; no generated meshes                 |
| Stallions         | Three, differing in looks and manner only       |
| Horse growth      | Seven story firsts; no meter                    |
| Herd size         | Fewer, better horses                            |
| Other riders      | About ten, with chat                            |
| Levelling         | Either way; "we can take it to 1-20"            |
| Desktop HUD       | Quiet on a ride, full in a fight                |
| Level cap         | "Make it a full 20, more story", no padding     |
| Cuts              | "Evaluate what content fits"; more collectibles |
| Look work         | Go-ahead; "you build autonomously"              |
| Frame rate        | 60 as the target, 30 as the floor               |
| Story to 20       | The Khan is the finale, at level 20             |
| Bring back        | Your own yurt and standing; puzzles, climbing   |
| Gates             | Show and keep going                             |
| Reviews           | "Use hc ... and do it yourself"                 |
| New chapters      | The director chooses what fits the main line    |
| Commits           | On main, with a push at each stage              |
| Start             | After he has seen this plan                     |
| Agents            | Five helpers at most, two of them Fable at most |

On the new chapters he added that the forty riders and the leopard
and the snow should be optional side quests if they do not fit the
main line. Both are, in section 6. Reviews use Codex's default model
and Opus.

## 15. Rules for every session

- Ask the herder's test before building anything not in this plan.
- The builder never grades its own work.
- Proof is a played capture by real input at 402 by 874 on
  `?tier=phone`, then landscape, then desktop. A bot proves reach.
- Motion is never judged from a still.
- A number from research is a starting value. The tuned value goes
  in `docs/FEEL.md`.
- A fault named twice gets its cause found before a third fix.
- No stand-ins. A thing not at the standard is cut, and the cut is
  written down.
- Methods, not signs: nothing a player could name as another game's.
- Look work follows the graphics bible, and never runs ahead of
  play.
- One browser session, closed after each look; ports 26183 and
  26184; no iOS Simulator.
- Saves keep their `nalati.` keys. Nothing calls
  `localStorage.clear()`.
- Small commits on main whose subjects say what the game now does. A
  push at the end of each stage, and not before.
- At most five helpers at once, at most two of them Fable.

## 16. Risks

- **Two halves become two games.** This is the largest risk Jake's
  decisions add. The answer is in section 1: one habit, and the
  getting down and getting up between them. If a chapter's foot
  fight could be lifted out without the story noticing, it is wrong.
- **The horse does not come alive.** Living things made in code have
  read as mannequins in every room. It is the first thing built and
  the first gate.
- **Stances turn into a lock and key.** If each enemy has one right
  stance, the player learns a table, not a craft. Fights need more
  than one good answer, and gate 2 tests for that on four stances
  before the other six are written.
- **The player cannot tell why.** Thumb, horse and camera all act on
  the line. If cause and effect blur, there is nothing to learn.
- **Herding is fiddly on a thumb.** It may need the horse to help
  more than I expect. Gate 2 finds that out on one flock.
- **Sixteen chapters at one standard.** It is nearly half as much
  story again as V1, with thirty-one designed fights. Building an
  act at a time, each on finished ground, is how it stays even. If
  time runs short the side stories go first, then the after-game.
- **The middle thins out.** Section 6 gives each call its own ask,
  and gate 4 plays the middle by hand.
- **The breadth rows are left behind.** Stage 8 is theirs alone.
- **The still moment may be too fine for a phone.** It is a bonus
  and never a tax. If thumbs cannot find it, the window widens.
- **The phone is unmeasured**, and I cannot measure it myself.
- **Reviewers may never write a 9.** See section 12.
- **Scope returns.** Every cut idea was a good idea. The herder's
  test and the list of cuts are how it stays out.

## Appendix A. Fix first

None of these is fixed at head. Causes are from the code. Items 5,
6 and 13 to 17 stand in the lap's way and are fixed in stage 0; the
rest are fixed in the stage that reaches them.

1. **Level-1 deaths.** Attack turns are counted per spawn group
   (`src/game/ai/common.ts:302`); the story's wolves and the roaming
   yearlings stand 12.8 m apart (`src/game/data/spawns.ts:14,83`);
   the quest group refills every 25 s; the raid can roll at level 1.
2. **Tells hidden by grass and dark.** The ground strip lies 0.09 m
   up (`src/gfx/fx.ts:71-77`); wolves wind up for 0.4 to 0.6 s in a
   low pose (`src/game/ai/beasts.ts:251,272-276`).
3. **Level-9 ghosts at the level-3 horse step.** Ghost path 2
   crosses it (`src/world/layout.ts:314`).
4. **The tracker points into the cliff.** Straight-line distance and
   a minimap diamond (`src/play/game.ts:722-743`); no waymark on the
   switchback.
5. **Snags.** Rails and the mounted capsule, as in section 10; one
   box for a cart and no collider on balbals, to be confirmed.
6. **Camera inside things.** The talk camera makes no collision cast
   (`game.ts:1157-1186`).
7. **No vista shot.** `onVista` shows a banner (`game.ts:265`), and
   one reviewer met the Rim at night on a blank frame.
8. **Right-click toggles aim** (`src/core/input.ts:109,172`).
9. **Escape closes one panel a press** (`input.ts:64`,
   `src/ui/menus.ts:343`, `game.ts:1004`).
10. **A bought coat does not show** (`game.ts:625-628`,
    `src/actors/humanoid.ts:814`).
11. **Lambs are fiddly.** Pick-up radius 1.8 m
    (`src/play/director.ts:169`).
12. **No loading screen.** Progress is reported and nothing listens
    (`src/world/world.ts:64-68`).
13. **The stretched frame** (`src/core/camera.ts:199`). Re-shoot the
    media after.
14. **Key names on a phone.** One stray key event clears the touch
    flag (`input.ts:87`).
15. **Rescued from deep water.** The unstuck watch fires after 3 s
    of standing in it.
16. **Two winds.** Write the weather's wind into the shaders'.
17. **No phone tier.** `?q=` has four levels and a sharp phone gets
    `high` (`src/core/engine.ts:16-33,51-61`).

## Appendix B. The 56 rows

What a reviewer should meet in V2, row by row, with V1's score. This
is the start of stage 0's row sheet, not the finished one.

| Row                       | R1 | What they meet in V2                  |
|---------------------------|----|---------------------------------------|
| G1 Look and feel          | 6  | A painted steppe that moves as one    |
| G2 Detail of the zone     | 6  | A horse and a camp that bear a close  |
|                           |    | look                                  |
| G3 Light and image        | 7  | The day cycle, with the story on it   |
| G4 Composition            | 6  | Framed arrivals: camp, rim, mound     |
| G5 Biomes look distinct   | 7  | Three levels, crags and the barrow    |
| G6 Effects                | 6  | Dust, wakes, gusts, a walking storm   |
| W1 First five minutes     | 6  | Riding and herding inside one minute  |
| W2 Zone depth             | 8  | Up to the snow, down under the mound  |
| W3 Zone quests            | 8  | Sixteen chapters, two side stories    |
| W4 Zone enemies           | 8  | Each kind asks for a pass or a stance |
| W5 Special bosses         | 8  | Walker mounted, Guardian on foot, Khan|
| W6 Combat activities      | 7  | Calls, bounties, a fight of each half |
| W7 Non-combat activities  | 7  | Herding, races, kokpar, climbs, eagle |
| W8 Exploring pays         | 7  | Six kinds of find, each with meaning  |
| W9 Density and flow       | 6  | Something every 20 to 40 seconds      |
| W10 Built well            | 6  | No snag, no seam, no lens in rock     |
| W11 Happenings            | 6  | Calls seen from afar, with results    |
| W12 Pillars and signature | 8  | The horse early, and beautiful        |
| M1 Feels alive            | 5  | Ten riders, people with days, chat    |
| M2 Levels and con colours | 6  | Name colours by level; five bands     |
| M3 A hub                  | 8  | A camp with your own yurt in it       |
| M4 Quests, chat, shops    | 6  | The board, the chat, the song         |
| M5 Loot and economy       | 6  | Tack and weapons that are choices     |
| M6 Core loop              | 6  | Ride, work, fight, wear it on him     |
| M7 Combat is fun          | 5  | The pass in the saddle; ten stances   |
| M8 Movement and mounts    | 7  | Line and gait; a free gallop; climbs  |
| M9 Camera controls        | 6  | A camera that rides with him          |
| M10 Audio (coverage)      | 8  | Every gait on every ground            |
| M11 World systems, return | 7  | A summer that goes on                 |
| M12 Another zone?         | 7  | Four roads out and a reason to ride   |
| A1 Main character model   | 5  | A rider finished to the horse's level |
| A2 Main character motion  | 6  | A real seat; a swing-up at the run    |
| A3 Combat animations      | 6  | Ten stances you can tell apart        |
| A4 Enemy models           | 6  | Wolves, riders, stone, the Khan       |
| A5 Enemy animations       | 7  | Intent you can read above the grass   |
| A6 NPC models             | 6  | Thirteen people you can tell apart    |
| A7 NPC animations         | 5  | People who work, ride and sit         |
| A8 Mounts and creatures   | 6  | One true horse body, used by all      |
| U1 Title screen           | 8  | Kept, re-shot through the fixed lens  |
| U2 Loading screen         | 0  | A painted still and a line of song    |
| U3 HUD minimal            | 4  | The valley, and almost nothing on it  |
| U4 HUD on the phone       | ?  | Five things under the thumb           |
| U5 HUD on desktop         | 6  | The full desktop set, quiet on a ride |
| U6 Minimap                | 6  | Small, calm, true to the ground       |
| U7 World and zone map     | 5  | A felt map of the valley and roads    |
| U8 Character, inventory   | 5  | Rider, horse and tack on one sheet    |
| U9 Quest HUD and log      | 7  | One line on screen; the song behind   |
| U10 Chat and shop UI      | 4  | One line on a phone, a panel on a desk|
| U11 Hints once            | 4  | Each hint once; no builder's marks    |
| P1 No placeholder         | 6  | Nothing standing in for something     |
| P2 No slop                | 6  | Nothing a second look embarrasses     |
| P3 Every seen m2 polished | 6  | Ground finished where play is         |
| P4 Physics                | 5  | A horse-shaped horse; true fences     |
| P5 Stability              | 7  | Two clean runs to the end by hand     |
| P6 Frame rate             | ?  | 60 on the phone; 30 in a storm herd   |
| P7 Sanity check of done   | 8  | A new save reaches the song           |
