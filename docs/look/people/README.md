# The people, built in Blender by script

Marat, the rider on the far bank, the thirteen people of the valley, the
riders he races and the people the zone fights (raiders, the dead, the host,
the Guardian and Altyn Khan) each have a body of their own now. Every one
is the rider's base
(`docs/look/rider/README.md`) built again by the rider's clean room
(`~/projects/game-demos/nalati-rider-clean-room`) with numbers of their own:
a face, a skin, a build, a height, clothes and a hat. No generated mesh, no
image-to-3D, no downloaded model. One pass each; the gaps are at the end.

![sheet 1](sheet-1.jpg)
![sheet 2](sheet-2.jpg)
![sheet 3](sheet-3.jpg)
![sheet 4](sheet-4.jpg)

Face pass 2 against pass 1, at the talk camera's 1 m (pass 1 left, pass 2
right; front and three-quarter):

![face pass 2](face-pass2.jpg)

A row a person: the head from 0.8 m (right side, right three-quarter, front,
left three-quarter, left side), then half of them from 2 m (front,
three-quarter, side). Shot in the game on the turntable's stage (10:30, clear
sky) by

    node tools/bodies/people-sheet.mjs --url <a served game> --session <name>

| Sheet | Rows, top to bottom                               |
|-------|---------------------------------------------------|
| 1     | marat, far-rider, elder, smith, healer            |
| 2     | hunter, bard, trader, aruzhan, timur              |
| 3     | kokpar, steward, horsemaster, berkutchi, racer    |
| 4     | raider, raider-hood, raider-helm, wight, khan     |

## Who is who

| Body        | Who                        | Hat    | Beard     | Tris   |
|-------------|----------------------------|--------|-----------|--------|
| marat       | Marat (shepherd)           | kalpak | long      | 13,416 |
| far-rider   | the rider on the far bank  | borik  | moustache | 13,739 |
| elder       | Sarybai (elder)            | kalpak | long      | 13,428 |
| smith       | Temirkhan (smith)          | cap    | short     | 13,371 |
| healer      | Apa Gulzhan (healer)       | scarf  | none      | 11,260 |
| hunter      | Erbol (hunter)             | borik  | short     | 13,778 |
| bard        | Saule (bard)               | cap    | none      | 12,500 |
| trader      | Dauren (trader)            | cap    | short     | 13,372 |
| aruzhan     | Aruzhan (child_aruzhan)    | cap    | none      | 12,229 |
| timur       | Timur (child_timur)        | cap    | none      | 11,475 |
| kokpar      | Nurlan (kokpar_master)     | borik  | short     | 13,763 |
| steward     | Zhanibek (race_steward)    | kalpak | moustache | 12,254 |
| horsemaster | Kozhakhmet (horsemaster)   | borik  | short     | 13,774 |
| berkutchi   | Old Bakyt (eagle_hunter)   | borik  | long      | 13,834 |
| racer       | rivals: blue, white        | borik  | none      | 13,044 |
| raider      | brown, red, wolfskin bands | borik  | short     | 13,772 |
| raider-hood | black, dust bands          | cowl   | moustache | 11,240 |
| raider-helm | Shora the Scarred          | helmet | short     | 13,392 |
| wight       | the dead, host, Guardian   | helmet | none      | 11,813 |
| khan        | Altyn Khan                 | tall   | long      | 13,432 |

Everyone is under the 14,000 triangles `tests/bodies.test.ts` holds anyone
but the player to: the room's first level down, cut to fit (a beard's shells
and a fur hat cost more than a cap).

## What is new in the base

- A beard is real hair: four shells of strands over the skin of the lip, the
  chin and the jaw, cut by one rule the skin under them is tinted by, and for
  a long beard two layers of hair that hang from the chin to the chest. It is
  weighted as the jaw is, so it moves when they speak.
- Hats: the kalpak (white felt in four panels, a dark turned-up brim), the
  skullcap, the woman's scarf (over the crown, round under the chin, out over
  the shoulders), beside the rider's fur-banded borik.
- Age: lines across the forehead, at the eye's corner and between the brows,
  deeper folds from nose to mouth, grey or white hair and brows.
- Build and height: the trunk and limbs thicker or slimmer; the game scales
  the whole body by the file's `height` and a child's head by `head`; an old
  back bends by `stoop`, also while the body follows the game's figure.
- Marat's staff has its joint, and his hand stays on it.
- The sleeve's head is rounded over the shoulder (everyone, the rider too).

## How the game wears them

- `src/play/people.ts`: each NPC keeps the game's own figure and animator
  (the habits, the turn to you, the talk). `BODY_OF` names whose body they
  wear. At most five are held at once (three on a phone). It is fetched when
  the lens comes within 36 m, one at a time, follows
  the figure joint for joint (`Figure.follow`), and is let go past 70 m
  (`releaseBodyFile`: its geometry and maps leave the card). Until it is
  read, and if it cannot be, V1's figure is drawn. Their eyes go to you
  within 7 m; the jaw moves while the talk is theirs.
- The corner's Marat and far rider are the same files
  (`src/play/corner-cast.ts`, unchanged).
- Maps for anyone but the player: the skin's and the hair's colour and the
  skin's relief at 1024 px, the rest 512 px, the eye 256 px, all lossless
  WebP. A body with its maps is 2.1 to 3.0 MB to fetch and about 26 MB on the
  card.

## Building and porting again

In the room, for each name of `blender/people.py`:

    tools/build.sh <name> 1024
    node tools/port.mjs <name> <this checkout> <name> 1 npc

## Fighters and rivals

V1 made each fighter and each rival rider from a look. Each is still V1's
figure and animator; `dress` (`src/actors/figure.ts`) fetches a built body,
which follows the figure joint for joint, carries what he holds and takes his
flash and fade. V1's mesh is hidden. If the file cannot be read, V1's figure
stays.

| V1 look         | Body        | Cloth map       |
|-----------------|-------------|-----------------|
| raider_brown    | raider      | its own         |
| raider_red      | raider      | raider_red      |
| raider_wolfskin | raider      | raider_wolfskin |
| raider_black    | raider-hood | its own         |
| raider_dust     | raider-hood | raider_dust     |
| raider_scar     | raider-helm | its own         |
| wight_bone      | wight       | its own         |
| wight_gold      | wight       | wight_gold      |
| wight_crowned   | wight       | wight_crowned   |
| ghost_pale      | wight       | ghost_pale      |
| ghost_frost     | wight       | ghost_frost     |
| ghost_void      | wight       | ghost_void      |
| ghost_black     | wight       | ghost_black     |
| guardian_gilded | wight       | guardian_gilded |
| khan_gold       | khan        | its own         |
| rival red       | kokpar      | its own         |
| rival blue      | racer       | its own         |
| rival white     | racer       | coat_white      |
| rival black     | raider-hood | its own         |
| rival gold      | steward     | its own         |

The host and the Guardian are the wight's body in their own cloth, so one set
of maps serves all the dead (`docs/FEEL.md`, the load budget). A ghost's skin,
hair and eyes take V1's colour for his look in the shader (`Figure.spirit`).
The dead and the khan are built at a man's height: the game
gives them V1's sizes (the Guardian stands three times a man). The fire in
their eyes is V1's colour for the look, given off by the eye itself
(`Figure.glow`). A ghost rider is seen through, as V1's was, by the body's
fade. The stone warriors and the Storm Walker are not people and stay V1's.

The tables are `BUILT_BODY` (`src/play/actorviews.ts`) and `RIVAL_BODY`
(`src/play/ridingviews.ts`). A second cloth map is built in the room by
`tools/build.sh <name> 1024 1 <look>`.

## Known gaps

- One pass each. No face has been tuned beyond its first numbers.
- The wolfskin raider has no pelt collar. The scarred raider has no scar. The
  cowl does not cover the mouth.
- The helmet is plates riveted into a pointed dome with an aventail of small
  plates; it has no nasal and no plume. The khan's headdress is a tall cap of
  red felt sewn with gold plaques and a neck guard of gold plates, in the
  spirit of the Issyk Golden Man (the reference is in the side folder, not
  copied); it has no arrows or beasts on it. Gold is a hammered colour map
  under the cloth's light: there is no metal in the figure's shader.
- Nobody wears body armour: V1's plates, capes and the khan's mantle are not
  built.
- The dead are grey and sunken with dark hollows for eyes, by their skin's
  map and their head's numbers; the Guardian has the wight's face. The dead's
  skin still takes the living skin's red in its shade.
- Face pass 2 is one round. The moustache is still a dark bar at its middle,
  the hood's folds are soft, and the lid's shadow and the wet line are hard
  to see at 1 m.
- Several fur hats are close in shape; only their colours differ.
- The valley's women share the men's coat cut.
- Nobody has an animation of their own beyond V1's joints.
- The frame cost of a full camp of built bodies has not been measured.
