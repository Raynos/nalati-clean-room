# The polished 30 s trailer

`nalati-trailer-30s.mp4`: 1920x1080, 30 fps, about 11 Mbps, 43 MB,
-13 LUFS. Made 2026-12-18 and held to thirty points (B1-B30) a polished
room trailer must meet. The edit is `trailer-30` in
`tools/media/trailer/cuts.json`, its shots are the `t30-*` scenes in
`tools/media/trailer/shots.js`, the card is the `t30` card variant in
`tools/media/adapter.js`, and the sound-design layer is
`tools/media/trailer/design-30.json` (`polish.mjs`).

## What the room is proud of (B26)

Ticked: in the cut, and a stranger would name it from the frame.
21 of 26 are in (81%).

- [x] The whole valley in one view: the Künes, the bridge, Aq Bulaq,
      the steppe and the snow range (t30-valley)
- [x] Veil of the Snow Maiden, the waterfall in the spruce (t30-falls)
- [x] The kings' burial mounds under a pink evening sky (t30-kings)
- [x] Aq Bulaq at dusk: yurts, the ribbon pole, the cook fire, the
      camp people (t30-camp)
- [x] The wild herd running free on the sky meadow (t30-herd)
- [x] Horse racing: the Valley Sprint, rivals alongside (t30-race)
- [x] Breaking the wild stallion, rearing under the striped peak
      (t30-tame)
- [x] The sabre and its Steppe Whirlwind skill (t30-sabre)
- [x] Wolf packs (t30-sabre)
- [x] The recurve bow at the gallop (t30-archer)
- [x] Raiders on horseback and on foot (t30-archer, t30-lance)
- [x] The spear that becomes a lance at the gallop (t30-lance)
- [x] Kokpar, the goat-grab on horseback (t30-kokpar)
- [x] The stone warriors waking at dusk (t30-stones)
- [x] The mini dungeon: the Hall of the Forty and its wights
      (t30-wights)
- [x] A living storm: rain sheets and a bolt down (t30-walker-storm)
- [x] The Storm Walker, the giant inside the storm (t30-walker-storm)
- [x] Altyn Khan in his gold chamber under the mound (t30-khan)
- [x] The fight bursting out of the mound onto the steppe (t30-burst)
- [x] The fight ending at a gallop: the duel in the saddle
      (t30-duel-a, t30-duel-b)
- [x] The painted golden hour: the stones, the mound, the duel
- [ ] The golden eagle cast from the arm: shot, but she reads only as
      a speck at any distance that also holds the rider
- [ ] Ghost riders on the ridges at night: shot twice, the charge
      never read in the dark and the hero sat still
- [ ] Leopards on the crags: shot twice, they spring once and then
      keep out of frame, so the hero swings at air
- [ ] A lit night: none survived (the ghost shot was the night)
- [ ] Throwing javelins: no shot

## The storyboard (B21)

18 picture slots on a 120 bpm grid (one beat 0.5 s, 15 frames), 60
beats. Every cut is on a whole beat (`"grid": true`). Times are
seconds on the trailer's clock. "Hero" says which way he faces.

### 0-8 s, the world (score: the title tune, its beat every 2 cuts)

1. 0.0, beats 0-4, **t30-valley**. The whole valley in morning light
   over the bridge. Camera: glide in and down. No hero. Sound: boom,
   an eagle cry.
2. 2.0, beats 4-8, **t30-falls**. The waterfall between spruce, its
   mist. Camera: slow push in. No hero. Sound: whoosh.
3. 4.0, beats 8-11, **t30-kings**. The great mound, pink clouds.
   Camera: drift toward the mound. No hero. Sound: whoosh.
4. 5.5, beats 11-14, **t30-camp**. The camp fire and ribbon pole at
   dusk. Camera: push in, low. Hero small by the fire, facing us.
   Sound: whoosh.
5. 7.0, beats 14-16, **t30-herd**. The rider in the stampede under the
   peak. Camera: flank, tracking. Hero faces his run. Sound: neigh,
   whinny, riser into 8 s.

### 8-20 s, the play (score: the gallop, stride pinned to 120)

6. 8.0, beats 16-21, **t30-race**. The Valley Sprint, rivals beside
   him. Camera: leads, three-quarter front. Hero faces the lens.
   Sound: boom, race horn.
7. 10.5, beats 21-23, **t30-tame**. The stallion rears under him.
   Camera: orbit at his front quarter. Hero faces the lens. Sound:
   whoosh, the rear.
8. 11.5, beats 23-25, **t30-sabre**. Steppe Whirlwind flings a wolf
   pack. Camera: front quarter, push. Hero faces the wolves. Sound:
   heavy swing, a yelp.
9. 12.5, beats 25-28, **t30-archer**. Loosing at a raider at the
   gallop. Camera: wide flank. Hero rides screen right. Sound: bow,
   arrow by.
10. 14.0, beats 28-32, **t30-stones**. The axe bites a stone warrior
    at arm's length while a second swings a spear at him. Camera: his
    front quarter, foes to the side. Hero faces them. Sound: stone
    wake, slam on the axe's contact (beat 29).
11. 16.0, beats 32-34, **t30-lance**. At the gallop the lance meets a
    Grave Robber standing his ground beside the rider's line. Camera:
    flank, low. Hero rides screen right. Sound: spear, the impact on
    the contact frame (beat 33).
12. 17.0, beats 34-36, **t30-kokpar**. The rider bursts out of the
    kokpar scrum. Camera: low, fixed, drifting. Hero rides at us.
    Sound: grab, cheer.
13. 18.0, beats 36-40, **t30-wights**. Three wights in the Hall of
    the Forty. Camera: his left front, the columns behind. Hero faces
    them. Sound: moan, armour hit; riser into 20 s.

### 20-26 s, the bosses (score: the boss tune at intensity 0.8)

14. 20.0, beats 40-43, **t30-walker-storm**. The Storm Walker in his
    storm, a bolt down by the rider at his feet. Camera: low, beyond
    the rider. Hero gallops across. Sound: boom, giant roar, the
    crack on beat 42.
15. 21.5, beats 43-45, **t30-khan**. Altyn Khan's sabre against the
    hero in the gold chamber. Camera: side-on to both. Hero faces the
    khan. Sound: khan laugh, parry.
16. 22.5, beats 45-48, **t30-burst**. Altyn Khan rises on the crest
    and the mound erupts round him: a gold ring, a column, earth flung
    up. Camera: low under the crest, close. Sound: mound burst on beat
    46.
17. 24.0, beats 48-50, **t30-duel-b**. The heroic close-up: the rider
    at the gallop, sabre up, coming at the lens, the khan riding in.
    Camera: his front quarter, close. Sound: khan roar, parry.
18. 25.0, beats 50-52, **t30-duel-a**. Both at the gallop side by side
    at one size, sabres crossing. Camera: leads them from in front.
    Hero faces the khan. Sound: heavy swing, the hit.

### 26-30 s, the card (score: victory)

19. 26.0, beats 52-60, **card-t30**. NALATI in the game's own title
    type over the wild herd grazing under the striped peak at golden
    hour, the lens drifting; GRASSLANDS on the brass rule, "A tale of
    the high steppe" and the tag line on a dark band. Sound: an eagle
    cry, the sting.

## The bar (B1-B30)

Read from `review.mjs`'s report and its strips on the shipped file,
then frame by frame at the start, middle and end of every cut.

| Item | Pass | Note                                                   |
|------|------|--------------------------------------------------------|
| B1   | yes  | 1920x1080, 30 fps, yuv420p, High, 30.00 s, faststart   |
| B2   | yes  | 11.2 Mbps, 43 MB (its own cap, 45 MB, in floors.json)  |
| B3   | yes  | -13.1 LUFS, true peak -1.4 dBTP, no drop-out           |
| B4   | yes  | frame 0 is the whole valley in morning light           |
| B5   | yes  | no flat frame; the screen flash is held down           |
| B6   | yes  | 18 shots, 1.0-2.5 s, card 4.0 s, no freeze            |
| B7   | yes  | face or three-quarter, or flanked at the gallop        |
| B8   | yes  | rides and runs move with the ground                    |
| B9   | yes  | on the ground or in the saddle, weapon out             |
| B10  | yes  | one subject and one action per shot                    |
| B11  | yes  | foes made tough; every swing lands in frame            |
| B12  | yes  | clean mode: no rings, beams, plates or numbers         |
| B13  | no   | a boulder slides into the herd shot's last 0.15 s      |
| B14  | yes  | no pop-in or seams seen                                |
| B15  | yes  | every frame has a subject                              |
| B16  | yes  | no place, angle or action twice (the duel is a reverse)|
| B17  | yes  | every lens moves on an eased glide                     |
| B18  | yes  | horizon level; nothing under the card's text           |
| B19  | yes  | gallops run screen right; the khan stays right         |
| B20  | yes  | morning, noon, dusk, storm, gold chamber, golden hour  |
| B21  | yes  | world 0-8, riser into 8, play 8-20, bosses 20-26, card |
| B22  | yes  | whole beats only; bolt, slam and burst on a beat       |
| B23  | yes  | in-points mid-move, out before the action dies         |
| B24  | yes  | no supers                                              |
| B25  | yes  | the title over the living herd, centred, readable      |
| B26  | yes  | 21 of 26 (81%)                                         |
| B27  | yes  | 12 places, herd, race, kokpar, 4 weapons, 2 bosses     |
| B28  | yes  | 20-26 s cuts every 1-1.5 s on the bosses               |
| B29  | yes  | title, gallop, boss, victory follow the acts           |
| B30  | yes  | booms 0/8/20, two risers, whooshes, hits, sting        |

## Notes for the next pass

- The herd shot: the Horse-Master rides through the left of the frame
  in its first half second and a boulder enters on the lens side a
  second later. The window between is 20 frames; the cut takes 30, so
  the boulder shows for the last few. A lens on his left flank puts
  the herd through the lens; a start further up the meadow is the fix.
- The eagle, the ghost riders and the leopards were each tried and cut
  (see the list above); they are the room's missing pride.
- Lightning: the game's flash is scaled down in clean mode, so a bolt
  reads as light, not as a white frame the review takes for a cut.
- Hits: in clean mode a struck body keeps a short glow instead of
  going white head to foot, and the chromatic punch is off; both read
  as a glitch at trailer size (an outside review caught the khan and
  his horse blown white with red and blue fringes).
- The lance: its reach is long, so a thrust at the first chance lands
  with the foe still metres off. The shot holds the foe beside the line
  and thrusts only inside the lance's own length.
