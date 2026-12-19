# The polished 30 s trailer

What ships beside it, and how to remake it, is in [README.md](README.md).

`nalati-trailer-30s.mp4`: 1920x1080, 30 fps, about 11 Mbps, 43 MB,
-13 LUFS. Made 2026-12-18 and held to thirty points (B1-B30) a polished
room trailer must meet. The edit is `trailer-30` in
`tools/media/trailer/cuts.json`, its shots are the `t30-*` scenes in
`tools/media/trailer/shots.js`, the card is the `t30` card variant in
`tools/media/adapter.js`, and the sound-design layer is
`tools/media/trailer/design-30.json` (`polish.mjs`).

## What the room is proud of (B26)

Ticked: in the cut, and a stranger would name it from the frame.
20 of 26 are in (77%).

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
- [x] The mini dungeon: the Hall of the Forty and its wights
      (t30-wights)
- [x] A living storm: rain sheets and a bolt down (t30-walker-storm)
- [x] The Storm Walker, the giant inside the storm (t30-walker-storm)
- [x] Altyn Khan in his gold chamber under the mound (t30-khan)
- [x] The fight bursting out of the mound onto the steppe (t30-burst)
- [x] The fight ending at a gallop: the duel in the saddle
      (t30-duel-a, t30-duel-b)
- [x] The painted golden hour: the race, the mound, the duel
- [ ] The stone warriors waking at dusk: the axe met the stone cleanly
      at last, but a struck warrior never stirs, so the blow read as
      hitting a statue
- [ ] The golden eagle cast from the arm: shot, but she reads only as
      a speck at any distance that also holds the rider
- [ ] Ghost riders on the ridges at night: shot twice, the charge
      never read in the dark and the hero sat still
- [ ] Leopards on the crags: shot twice, they spring once and then
      keep out of frame, so the hero swings at air
- [ ] A lit night: none survived (the ghost shot was the night)
- [ ] Throwing javelins: no shot

## The storyboard (B21)

17 picture slots on a 120 bpm grid (one beat 0.5 s, 15 frames), 60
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

6. 8.0, beats 16-22, **t30-race**. The Valley Sprint: the rider comes
   through past a rival and takes the road. Camera: leads,
   three-quarter front. Hero faces the lens. Sound: boom, race horn.
7. 11.0, beats 22-26, **t30-tame**. The stallion bucks and rears under
   him by the striped peak. Camera: orbit at his front quarter. Hero
   faces the lens. Sound: whoosh, the rear twice.
8. 13.0, beats 26-28, **t30-sabre**. Steppe Whirlwind flings a wolf
   pack. Camera: front quarter, push. Hero faces the wolves. Sound:
   heavy swing, a yelp.
9. 14.0, beats 28-31, **t30-archer**. Loosing at a raider riding at
   him; the arrow lands on beat 30. Camera: flank. Hero rides screen
   right. Sound: bow, the arrow's hit.
10. 15.5, beats 31-34, **t30-lance**. The lance couched from the first
    frame; its point meets a Grave Robber on beat 32 and he goes down
    in frame. Camera: flank, low. Hero rides screen right. Sound: the
    impact on the contact frame.
11. 17.0, beats 34-36, **t30-kokpar**. The rider bursts out of the
    kokpar scrum, low over the neck. Camera: low, fixed, drifting.
    Hero rides at us. Sound: cheer.
12. 18.0, beats 36-40, **t30-wights**. Three wights in the Hall of
    the Forty. Camera: his left front, the columns behind. Hero faces
    them. Sound: moan, armour hit; riser into 20 s.

### 20-26 s, the bosses (score: the boss tune at intensity 0.8)

13. 20.0, beats 40-43, **t30-walker-storm**. The Storm Walker in his
    storm, a bolt down by the rider at his feet. Camera: low, beyond
    the rider. Hero gallops across. Sound: boom, giant roar, the
    crack on beat 42.
14. 21.5, beats 43-45, **t30-khan**. Altyn Khan's sabre against the
    hero in the gold chamber. Camera: side-on to both. Hero faces the
    khan. Sound: khan laugh, parry.
15. 22.5, beats 45-48, **t30-burst**. The standing stones on the crest
    at sunrise; on beat 46 the mound erupts, and Altyn Khan rides up
    inside the light. Camera: low under the crest, close. Sound: mound
    burst on beat 46.
16. 24.0, beats 48-50, **t30-duel-b**. The khan and the rider knee to
    knee at the gallop, both whole in the frame. Camera: flank,
    tracking. Hero faces his run. Sound: khan roar.
17. 25.0, beats 50-52, **t30-duel-a**. From in front: the sabre comes
    round across the khan's waist on beat 51 and he reels. Camera:
    leads them. Hero faces the lens. Sound: heavy swing, the hit.

### 26-30 s, the card (score: victory)

18. 26.0, beats 52-60, **card-t30**. NALATI in the game's own title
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
| B3   | yes  | -13.3 LUFS, true peak -2.3 dBTP, no drop-out           |
| B4   | yes  | frame 0 is the whole valley in morning light           |
| B5   | yes  | no flat frame; the screen flash is held down           |
| B6   | yes  | 17 shots, 1.0-3.0 s, card 4.0 s, no freeze             |
| B7   | yes  | face or three-quarter, or flanked at the gallop        |
| B8   | yes  | rides and runs move with the ground                    |
| B9   | yes  | on the ground or in the saddle, weapon out             |
| B10  | yes  | one subject and one action per shot                    |
| B11  | yes  | lance, arrow and duel land on the beat, on the body    |
| B12  | yes  | clean mode: no rings, beams, plates or numbers         |
| B13  | yes  | boulder and lens-side post are outside the cut         |
| B14  | yes  | the khan is in the saddle before the light finds him   |
| B15  | yes  | every frame has a subject                              |
| B16  | yes  | no place, angle or action twice (the duel is a reverse)|
| B17  | yes  | every lens moves on an eased glide                     |
| B18  | yes  | horizon level; nothing under the card's text           |
| B19  | yes  | gallops run screen right until kokpar and the duel     |
| B20  | yes  | morning, noon, dusk, storm, gold chamber, golden hour  |
| B21  | yes  | world 0-8, riser into 8, play 8-20, bosses 20-26, card |
| B22  | yes  | whole beats only; arrow, lance, bolt, burst, blow on one |
| B23  | yes  | in-points mid-move, out before the action dies         |
| B24  | yes  | no supers                                              |
| B25  | yes  | the title over the living herd, centred, readable      |
| B26  | yes  | 20 of 26 (77%)                                         |
| B27  | yes  | 12 places, herd, race, kokpar, 4 weapons, 2 bosses     |
| B28  | yes  | 20-26 s cuts every 1-1.5 s on the bosses               |
| B29  | yes  | title, gallop, boss, victory follow the acts           |
| B30  | yes  | booms 0/8/20, two risers, whooshes, hits, sting        |

## Notes for the next pass

- The herd shot: the Horse-Master rides out of the left of the frame
  and a boulder enters on the lens side at frame 36. The cut takes
  frames 6 to 35.
- The race shot: a waymark crosses the lens at frame 98; the cut ends
  before it.
- The eagle, the ghost riders, the leopards and the stone warriors
  were each tried and cut (see the list above); they are
  the room's missing pride.
- Lightning: the game's flash is scaled down in clean mode, so a bolt
  reads as light, not as a white frame the review takes for a cut.
- Hits: in clean mode a struck body keeps a short glow instead of
  going white head to foot, and the chromatic punch is off; both read
  as a glitch at trailer size (an outside review caught the khan and
  his horse blown white with red and blue fringes).
- Contact: the game strikes at a fixed point of a swing and from metres
  away. `contact()` in shots.js holds the strike until the blade itself
  is at the foe's body, so flash, flinch and sound share one frame, and
  `skin()` draws the flash at the body. The foe is held at a place
  where that weapon's own path crosses him: the mounted sabre's second
  cut sweeps 1.5 m out on the right, so the khan rides there.
- The lance is couched by the stance alone. Pressing attack swings it
  up and down first, so the shot never presses it: the hit is called on
  the frame the point arrives.
- Nobody's blow lands on the hero in the lance and duel shots, and the
  swing arcs are off in the duel: seen edge on they are a bar of light.
