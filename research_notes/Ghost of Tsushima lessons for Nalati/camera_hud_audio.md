# Ghost of Tsushima and Ghost of Yōtei: camera, HUD, menus, presentation and sound

Scope: Ghost of Tsushima (PS4, July 2020), Director's Cut and Iki Island
(PS4/PS5, August 2021), the PC port (Nixxes, May 2024) and Ghost of Yōtei
(PS5, October 2025, plus its 2026 Complete Edition patch). This note builds
on, and does not repeat, `Building a top tier MMO zone/game_feel.md` section 4
(generic camera rules) and section 7 (A Sound Effect interview: blade foley,
wind splines, mix states), and `ui_hud.md` (the guiding wind GDC 2021 talk,
the weenie taxonomy and the alert-icon removal).

Labels used on every line:
- **[P]** primary: said or published by Sucker Punch staff, its composers,
  its music team (PlayStation Studios Creative Arts) or its porting studio
  (Nixxes; marked as such).
- **[S]** secondary: press, analysts, guides, players.
- **[M]** my own measurement from an image (method stated).
- **[I]** my own inference.

Research limit, stated plainly: the shared web-search budget for this session
ran out after 12 searches. The rest of the work used direct fetches of known
URLs (many outlets, among them IGN, Polygon, The Verge, GamesIndustry.biz,
EW, GameSpot and Push Square, refused automated fetches) and frames I
measured myself. Several questions below therefore end in real gaps, listed
as such.

Phone reference used in every "transfer" block: iPhone 17 Pro class,
about 402 x 874 pt, so portrait aspect (w/h) = 0.46 and landscape = 2.17.

---

## 1. The exploration camera: distance, height, field of view, hero size, sky, gallop and slopes, and how fights, duels, standoffs, stealth and interiors differ

### Takeaway
Sucker Punch has published **no** camera distances, heights or field-of-view
values for either game, and I found no talk by a camera designer. What is
public: the PC port's field-of-view slider is relative (players report a
-25 to +25 range) and does not move the camera back; Ghost of Yōtei's Miike
mode "zooms the camera in closer" for combat; a Yōtei accessibility toggle,
"Wind Gust Camera", exists. In the frames I measured, the hero stands about
25% of frame height in a wide exploration shot, with the horizon near
mid-frame, and fills about half the frame or more in combat. The 2018 riding
demo kept horse and rider large and close.

### Cited Findings
- [P, porting studio] Nixxes lists a "cinematic field of view with
  ultrawide support" for the PC version; no camera-distance option is named —
  [Nixxes project page](https://www.nixxes.com/project/ghost-of-tsushima-directors-cut/)
- [S, players] The PC field-of-view slider is relative, "-25 0 25+"; one
  player claims it reaches "125"; another says it "does not at all change the
  camera distance from the player", which they called the main problem; no
  official fix for the camera sitting close to Jin — [Steam thread A](https://steamcommunity.com/app/2215430/discussions/0/7093810789007979786); [Steam thread B](https://steamcommunity.com/app/2215430/discussions/0/4353367983025301174)
- [S] A popular PC mod (GoTFix) lists "Increase in-game FOV slider limit" —
  evidence that players wanted a wider view than shipped — [Nexus Mods](https://www.nexusmods.com/ghostoftsushima/mods/215)
- [S, players] Console players asked whether the camera can be zoomed out
  (no option on PS4) — [GameFAQs Q&A](https://gamefaqs.gamespot.com/ps4/226261-ghost-of-tsushima/answers/563990-is-there-any-way-for-you-to-zoom-out-the-camera)
- [P] No lock-on at launch, by design. Nate Fox: "We tried to give [the
  Mongols] a feeling of being like a wolf pack that would surround you",
  "only through skill, could you fend them off as they came at you from all
  sides", and lock-on would stop you moving "as quickly between the different
  opponents" (quoted from GameSpot) — [GamerMatters](https://gamermatters.com/sucker-punch-explains-why-ghost-of-tsushima-has-no-lock-on-targeting/)
- [P] The Director's Cut patch added "an option to enable target lock-on
  during combat" for all owners (Andrew Goldfarb, Sucker Punch) — [PlayStation Blog, 1 Jul 2021](https://blog.playstation.com/2021/07/01/ghost-of-tsushima-directors-cut-arrives-on-ps5-and-ps4-consoles-on-august-20/)
- [S] USgamer: the camera angle plus no lock-on made it hard to control the
  battlefield when enemies swarmed from several directions; GamerMatters adds
  that trees block the view and force frequent camera adjustment — [Wikipedia summary of reviews](https://en.wikipedia.org/wiki/Ghost_of_Tsushima); [GamerMatters](https://gamermatters.com/sucker-punch-explains-why-ghost-of-tsushima-has-no-lock-on-targeting/)
- [P] Ghost of Yōtei Miike mode "zooms the camera in closer and adds more
  blood and mud" (Fox and Connell's State of Play deep dive, as reported) —
  [Game Informer](https://gameinformer.com/2025/07/10/ghost-of-yotei-has-new-director-modes-inspired-by-miike-and-watanabe-and-lots-lots-more)
- [P] Jason Connell on Miike mode: inspired by the second half of
  *13 Assassins*; "You get a bit closer in the combat experience" — [WBUR/NPR via WLRN](https://www.wlrn.org/npr-breaking-news/2025-10-03/video-game-blockbuster-ghost-of-yotei-wears-its-cinematic-influences-on-its-sleeve)
- [S] Miike mode tightens framing "during combat"; it is set at new game or
  under Settings > Game > Visuals and combines with the other modes — [AllThings.How](https://allthings.how/miike-mode-in-ghost-of-yotei-what-it-changes-and-how-to-use-it/)
- [S, unverified] One review says the in-game Miike description warns that
  off-screen attacks are harder to see (search-result summary only; page not
  fetched) — [Sportskeeda](https://www.sportskeeda.com/esports/ghost-yotei-players-can-increase-difficulty-unique-mode)
- [P] Ghost of Yōtei accessibility options that touch the camera and framing:
  "Wind Gust Camera" (On/Off), "Enhanced Wind Visibility" (On/Off),
  "Offscreen Detection Indicator" (None / Minimal / Default / Default With
  HUD indicators), "Persistent Centre Dot" (Off / Small / Medium / Large) —
  [PlayStation.com Ghost of Yōtei accessibility](https://www.playstation.com/en-ca/games/ghost-of-yotei/accessibility-options)
- [P] Connell on Yōtei: "much, much further sight lines making the mountains
  feel so far away"; "a bunch of localized volumetric fog"; the wind was
  given features "to sort of guide around big objects" — [Game Informer interview, 17 Jul 2025](https://gameinformer.com/interview/2025/07/17/ghost-of-yotei-directors-share-philosophy-on-balancing-freedom-with-story)
- [S] Photo mode: the "Orbit" camera actually orbits a point close to
  itself, so it moves freely (truck, dolly, crane); focal length and aperture
  are exposed — [The Fourth Focus](https://www.thefourthfocus.com/post/ghost-of-tsushima-photo-mode-hands-on)

My frame measurements ([M]). Method: official Steam screenshots
(1920 x 1080, no HUD, so marketing or photo-mode captures, which may differ
from the live camera) and the two gameplay images on Wikipedia (421 x 237).
Pixel rows were read off downscaled copies; error about +/-3% of frame
height. Hero height = top of head or hat to feet, as a share of frame
height. Horizon = share of frame height from the top.

| Frame                         | Hero h | Horizon | Hero x | Notes       |
|-------------------------------|--------|---------|--------|-------------|
| Tsushima, cliff vista (Steam) | 25%    | 51%     | 44%    | standing    |
| Tsushima, straw cloak (Steam) | 57%    | 40%     | 34%    | 1/3 line    |
| Tsushima, night village fight | ~19%   | n/a     | ~77%   | wide, cine  |
| Tsushima duel, Legends(Steam) | ~85%   | n/a     | centre | very close  |
| Tsushima 2018 demo, riding    | ~88%*  | none    | 36%    | downhill    |
| Yōtei combat (Wikipedia)      | ~50%** | 15%     | 57%    | 3 enemies   |

\* horse plus rider, camera pitched down a slope, no sky in frame.
\*\* Atsu crouched with spear raised; two enemies at 35-45% height on the
frame edges.

- [M] Implied pitch in the Yōtei combat frame: horizon 35% of frame height
  above centre; at an assumed 45-degree vertical FOV this means the camera
  looks down about 16 degrees. The Tsushima cliff vista is level
  (pitch about 0). Distances cannot be measured without the real FOV.
- [I] If Tsushima's live vertical FOV were 45 degrees, a 1.75 m hero at 25%
  frame height means a camera about 8.5 m away; at 55 degrees, about 6.7 m.
  These are illustrative only; the real FOV is not published.

### Inferences
- [I] The franchise's camera habit as far as the evidence goes: wide and
  level when exploring or at vistas (hero small, about 1/4 of frame height,
  horizon near the middle, so about half the frame is sky); close, low and
  pitched down in combat (the hero fills about 1/2 of frame height, the
  horizon pushed to the top 15%, so the ground and enemies fill the frame).
  The 2018 riding demo shows a close follow at walking pace.
- [I] The PC port and the mod show players wanted a *wider* view (field of
  view), not just a different angle. Miike mode shows the studio treats
  "closer" as an optional *intensity* setting, paid for with lost peripheral
  vision. The Yōtei "Offscreen Detection Indicator" and "Persistent Centre
  Dot" exist because a close camera hides threats and causes motion
  discomfort.

**Transfer to a phone browser game (portrait and landscape)**

Converting field of view. Horizontal FOV = 2·atan(tan(vFOV/2)·aspect):

| vFOV | Portrait hFOV (0.46) | Landscape hFOV (2.17) | 16:9 hFOV |
|------|----------------------|-----------------------|-----------|
| 33   | 15.5                 | 65.6                  | 55.5      |
| 45   | 21.6                 | 84.0                  | 72.7      |
| 55   | 26.9                 | 97.1                  | 85.6      |
| 65   | 32.7                 | 108.3                 | 97.1      |
| 75   | 38.9                 | 118.1                 | 107.5     |

- [I] A 33-degree *vertical* FOV in portrait leaves only 15.5 degrees across:
  a tunnel. Even a 33-degree *horizontal* FOV in portrait is narrow. Rule:
  in portrait, fix the **horizontal** FOV and derive the vertical
  (Hor-locked). In landscape, fix the **vertical** FOV (Vert-locked). Blend by
  aspect, so rotating the phone never changes the subject's apparent size by
  more than 15%.
- [I] Named framings with proposed values (derived, not copied; the hero is
  1.75 m and horse plus rider is about 2.6 m):

| Framing      | Land vFOV | Port hFOV | Dist m | Pivot m | Hero h  |
|--------------|-----------|-----------|--------|---------|---------|
| Foot explore | 50        | 44        | 6.5    | 1.5     | 25-30%  |
| Ride, walk   | 50        | 44        | 8.5    | 2.2     | 30-35%* |
| Ride, gallop | 56        | 50        | 10     | 2.3     | 25-30%* |
| Fight, 1     | 48        | 44        | 4.8    | 1.4     | 40-45%  |
| Fight, pack  | 52        | 48        | 7      | 1.6     | 30-35%  |
| Standoff     | 30        | 32        | 9      | 1.2     | 35-40%  |
| Vista halt   | 45        | 42        | 9      | 1.7     | 12-18%  |
| Interior     | 58        | 52        | 3.2    | 1.5     | 45-55%  |

\* horse plus rider. "Port hFOV" means portrait horizontal FOV; in portrait,
distance is scaled so the hero-height band still holds (portrait screens are
tall, so the same hFOV shows the hero larger: pull back about 20-30%).
- [I] Horizon rules: exploration horizon at 40-55% from the top (about half
  the frame is sky; on the steppe the sky is the subject). Fight horizon at
  10-25% from the top (pitch down 12-18 degrees). Portrait: put the hero's
  feet at 62-70% from the top so the sky and the land ahead both fit, not
  dead centre.
- [I] Gallop: widen FOV by at most +6 degrees (landscape vertical), over at
  least 0.8 s, and pull back 1.5 m; never change FOV faster than 10 degrees
  per second. (The current build adds +11 degrees at full rush, too much for
  a portrait lens.) Slopes: keep the horizon within +/-10% of its framing
  value by pitching the camera with the ground's slope, at most 50% of it.
- [I] Bot-checkable rules: (1) in every framing, the hero's projected
  bounding-box height is within the band above in both orientations; (2)
  portrait hFOV is at least 40 degrees outside standoff and dialogue;
  (3) |dFOV/dt| <= 10 degrees per second outside authored cuts; (4) in
  exploration the share of sky pixels in the frame is 35-60% at a pitch of
  0 on flat ground; (5) a "closer" intensity mode is optional and turns on an
  off-screen threat cue automatically.

### Gaps
- No Sucker Punch numbers for camera distance, pivot height, FOV, damping,
  slope or gallop behaviour, for either game. No camera-designer talk or
  interview found (GDC 2021 talks cover combat, grass, guiding wind, art
  research and open-world content, not the camera).
- How the camera changes for stealth, interiors and the Yōtei horse jump is
  not documented in anything fetched. The GDC melee-combat talk ("Master of
  the Katana") was not readable.
- The real PC FOV slider range is player-reported only.
- My measurements use HUD-free marketing frames; live gameplay frames with
  the HUD on would be better. A frame-by-frame capture of live play
  (exploration, gallop, combat, standoff) is the next step.

---

## 2. Authored presentation moments: title card, mission cards, standoffs and duels, haiku and hot springs, vistas, mythic-tale openings, letterboxing, black-and-white mode, transitions, the short loads, and why players screenshot them

### Takeaway
The studio stages its big beats with wind and motion inside the frame
(standoffs are two still figures in moving grass, rain and cloth), with 2D
ink-painted cutscenes for myth, and with a sound punctuation system (gong at
start, thud at the start and end of every tale). Kurosawa mode was built and
playtested as a whole-game mode, which forced shape-not-colour design. Loads
are measured in seconds and some were *lengthened* so tips could be read.
Players have made "millions" of photo-mode images. Yōtei added a past and
present switch, a spyglass, and a screensaver-like "Beauty of Yōtei" mode.

### Cited Findings
- [P] Standoff staging, environment art lead Joanna Wang: wind supports tense
  moments, with two motionless samurai facing off while grass waves, leaves
  fly, cloth blows and rain falls — [PlayStation Blog, 9 Jul 2020](https://blog.playstation.com/2020/07/09/crafting-the-world-of-tsushima/)
- [S] Standoffs were inspired by the ending of *Sanjuro*: wait for the
  opponent to move first, then strike once; USgamer, IGN and GameSpot praised
  them as evoking samurai film. Duels were allowed to run longer because
  players expected boss fights — [Wikipedia, sourced to reviews and interviews](https://en.wikipedia.org/wiki/Ghost_of_Tsushima)
- [S] GameSpot (Edmond Tran): the cinematography often heightened emotional
  scenes — [Wikipedia reception](https://en.wikipedia.org/wiki/Ghost_of_Tsushima)
- [P] 2D ink cutscenes, lead concept artist Ian Jun Wei Chiew: "We skewed
  away from the traditional sumi-e feel" toward "more contrast, hard edges,
  graphic, and thick brush marks"; pipeline: script, storyboard, "fully
  painting each frame", then animation and post. The same direction was
  applied to "our UI, logos, 2D cutscenes", inspired by old samurai film
  posters and graphic design and packaging — [PlayStation Blog, 26 Oct 2020](https://blog.playstation.com/2020/10/26/from-brush-to-blade-the-concept-art-process-behind-ghost-of-tsushima/)
- [P] Mythic tales show their reward up front (for example a fire-covered
  sword), then a 30 to 45 minute mission "with a different style of
  storytelling" (Connell) — [Game Informer, 20 May 2021](https://www.gameinformer.com/2021/05/20/more-than-just-dots-on-a-map-the-challenges-behind-open-world-game-creation)
- [S] Sound punctuation: starting or continuing plays "a decisive and
  attention grabbing gong"; each tale opens and closes with a thud whose
  absence is noticeable; the main menu changes its art, colours and audio
  per mode (base game, Iki Island, Legends); Iki Island's title card uses
  black text instead of white to signal a different tone — [KitGuru, May 2024](https://www.kitguru.net/desktop-pc/mustafa-mahmoud/kitguru-games-why-got-hits-different-sounds-sensations-and-subtleties/)
- [S] Haiku: Jin meditates and the player chooses each line; a localiser
  suggested waka, but haiku was kept for recognition outside Japan; hot
  springs raise maximum health; Destructoid singled out haiku and bathing
  as unique optional content — [Wikipedia](https://en.wikipedia.org/wiki/Ghost_of_Tsushima)
- [S] Haiku composition plays ethereal vocals through both the TV and the
  controller speaker for "depth and echo" — [KitGuru](https://www.kitguru.net/desktop-pc/mustafa-mahmoud/kitguru-games-why-got-hits-different-sounds-sensations-and-subtleties/)
- [P] Kurosawa mode, Connell (via IGN): "We just put the mode on and play the
  game a ton and find out where it breaks"; "you have to change the shape of
  the second icon because the color alone won't work"; cues taken from
  colourblind modes — [GamingBolt](https://gamingbolt.com/?p=442274)
- [S] Kurosawa mode is black and white with film grain and adjusted audio;
  the team asked the Kurosawa estate for the name — [Wikipedia](https://en.wikipedia.org/wiki/Ghost_of_Tsushima); film scratches and imperfections — [KitGuru](https://www.kitguru.net/desktop-pc/mustafa-mahmoud/kitguru-games-why-got-hits-different-sounds-sensations-and-subtleties/)
- [P] Yōtei's Kurosawa mode, Connell: made with the estate; not just grainy
  black and white but constant motion in frame (wind, rain, hair, cloth),
  with the wind "accelerated and accentuated" — [WBUR/NPR via WLRN](https://www.wlrn.org/npr-breaking-news/2025-10-03/video-game-blockbuster-ghost-of-yotei-wears-its-cinematic-influences-on-its-sleeve); "adds film grain and audio effects and more" — [Game Informer](https://gameinformer.com/2025/07/10/ghost-of-yotei-has-new-director-modes-inspired-by-miike-and-watanabe-and-lots-lots-more)
- [P] Connell on the director modes: "We wanted something that was maybe a
  bit more combat-driven and one that was more audible"; "Some people won't
  turn these modes on and won't even know they exist" — [Game Informer interview](https://gameinformer.com/interview/2025/07/17/ghost-of-yotei-directors-share-philosophy-on-balancing-freedom-with-story)
- [P] Yōtei past and present switch: Fox, "You can go back and forth as much
  as you want in the moment to see maybe how this location has changed";
  Connell, players will "mash the button back and forth and see all the cool
  things change very quickly" — [Game Informer interview](https://gameinformer.com/interview/2025/07/17/ghost-of-yotei-directors-share-philosophy-on-balancing-freedom-with-story)
- [P] Yōtei's spyglass marks "interesting locations players want to explore
  without ever entering a menu"; maps to key places are bought from
  cartographers — [Game Informer](https://gameinformer.com/2025/07/10/ghost-of-yotei-has-new-director-modes-inspired-by-miike-and-watanabe-and-lots-lots-more)
- [P] Yōtei v2.0 (Oct 2026) added "Beauty of Yōtei mode", "a
  screensaver-like view of the environments of Ezo" that opens into Photo
  Mode, plus new photo-mode stamps (Andrew Goldfarb) — [PlayStation Blog, 12 Aug 2026](https://blog.playstation.com/2026/08/12/20260813-goy/); [PlayStation Blog, 3 Sep 2026](https://blog.playstation.com/2026/09/03/20260904-goy/)
- [P] Load times, lead engine programmer Adrian Bentley: "It's easier to load
  a lot of data when you keep it compact"; a death reload only re-runs a quick
  "spawn"; some loads hide behind prerecorded in-engine movies; fast travel
  takes "just a few seconds"; death loads were artificially lengthened so a
  tip stays up "more than a fraction of a second". Terrain tiles are about
  2 MB compressed — [Kotaku](https://kotaku.com/ghost-of-tsushima-devs-slowed-down-load-times-so-you-co-1844409624)
- [S] Fast travel about 7 s on PS4 (versus about 12 s in Skyrim) — [Screen Rant](https://screenrant.com/ghost-tsushima-skyrim-load-times-compared/); about 2 s on PS5 Director's Cut for both start-up and fast travel (from a YouTube test) — [PSU](https://www.psu.com/news/ghost-of-tsushima-directors-cut-ps5-removes-loading-screens-takes-2-seconds-to-start-up-or-use-fast-travel)
- [P] Photo mode: "Players have made millions of images using Photo Mode"
  (UI artist Mike Ackerman) — [Ackerman portfolio](https://mikeackerman.art/project/ghost-of-tsushima-ui); the Director's Cut patch brought "new photo mode updates" to all players — [Game Informer, 1 Jul 2021](https://www.gameinformer.com/2021/07/01/ghost-of-tsushima-directors-cut-for-ps5-revealed-with-new-story-content-photo-mode)
- [P] Landmark reveal by colour: the Golden Forest uses only orange and yellow
  ginkgo hues; "You can see it from across the island" (Connell) — [Game Informer, 2021](https://www.gameinformer.com/2021/05/20/more-than-just-dots-on-a-map-the-challenges-behind-open-world-game-creation)
- [P] Vistas named by the environment lead: a cliff-top view of a distant
  storm, sunrise over the shore, a field of white pampas in wind; "if you can
  see it, you can reach it"; more than 40 biomes, each with limited foliage
  types for a memorable identity — [PlayStation Blog, 9 Jul 2020](https://blog.playstation.com/2020/07/09/crafting-the-world-of-tsushima/)

### Inferences
- [I] Why players screenshot: (1) the frame always *moves* (wind in grass,
  leaves, cloth), so stills catch peaks; (2) each biome has a limited,
  saturated palette (one hue family per place); (3) the hero is small against
  big land in the default view; (4) the HUD is nearly empty, so any frame is
  already clean; (5) photo mode is one button away.
- [I] The staging grammar is: stillness of bodies against motion of the
  world; a sound "full stop" (gong, thud) to open and close a beat; colour
  removed (Kurosawa) or pushed (Golden Forest) as a signal.

**Transfer: original presentation moments for a 500 x 500 m steppe zone**
(all [I]; none copies a Ghost scene)
1. *Eagle's circle* (zone arrival): the camera lifts to the eagle for 4-6 s,
   one slow orbit over the zone, the horizon at 45%, then a hard cut back to
   the rider. Once per session; skippable by tap.
2. *Storm front*: when a storm crosses, an authored 3 s shot from low grass
   toward the dark wall, music cut to silence for 1.5 s before the first
   thunder, grass pushed toward the camera.
3. *Herd crossing*: a wild-horse herd passes; on a halt the camera drops to
   0.6 m and widens to frame the herd, letterbox 2.39:1 in landscape only.
4. *Ridge halt vista*: after 2 s with no input on a crest, ease to the vista
   framing over 1.2 s (hero at 12-18% height, horizon at 45-50%). Cancel on
   any touch. At most once per crest per 10 minutes.
5. *Felt-tent hearth*: an interior two-shot at a hearth with a lute player;
   the HUD at zero, the music becomes diegetic (comes from the player
   in the tent).
6. *Night sky*: on first night under a clear sky, tilt to 70% sky for 5 s.
7. *Mission cards*: open and close each quest with one embroidered title
   card held 2.0-2.5 s and one sound mark (a frame-drum hit), never a stacked
   banner.
8. *Photo mode*: one button, HUD off, FOV and roll sliders, and "stamps" in
   felt-embroidery style.
- [I] Rules a bot can check: no two authored shots within 90 s; every authored
  shot can be skipped by one tap within 0.3 s; quest open/close cards never
  overlap (a queue of at most 1, the current build queues 3.5 s banners);
  load or fade to play in under 2 s on a warm cache; letterbox only in
  landscape (in portrait it would waste scarce width).

### Gaps
- No primary source fetched on the exact timing of the post-prologue title
  card, the mission opening and closing card design, letterbox use, or the
  standoff and duel camera angles. (Unverified recollection to check: the
  game's title appears after the prologue as Jin rides out; quests open with
  a brushed title. Not sourced, so not used above.)
- The Red Bull interview with Connell on photo-friendly locations, focal
  length and depth of field returned empty.
- No source found on hot-spring camera staging, or on Yōtei's haiku and
  painting (sumi-e) activities.

---

## 3. What is on screen at rest and what appears when: health and resolve, prompts, objective text, wind instead of a compass, awareness marks, damage feedback; designer statements on removal, and what players asked to be added back

### Takeaway
The stated goal was to "keep the screen as clean as possible" (Connell).
A compass was built, tested and cut because players stared at it, and the wind
gave "the same amount of information". What players asked back: question
marks on the map (added late), a summonable gust when the wind was hard to
see, an optional lock-on (Director's Cut), and, in Yōtei, adjustable
off-screen detection cues, a centre dot and a high-contrast option.

### Cited Findings
- [P] Connell: "our goal and our mission were to actually keep the screen as
  clean as possible"; "There's not your traditional kind of a waypoint system
  or mini-map system that constantly is up in your face"; "There are some
  options in the menus to kind of customize it a little bit"; arrival shows
  "a little bit of a kind of an icon in the world"; "There's obviously pins
  and waypoints inside the map" — [Android Central](https://www.androidcentral.com/ghost-tsushima-creative-director-interview)
- [P] Connell on the cut compass: "a lot of people just stare at the compass
  or icons"; the wind gave "the same amount of information" while players were
  "more immersed"; question marks on the map were a late addition because
  players wanted some direction — [Game Informer, 2021](https://www.gameinformer.com/2021/05/20/more-than-just-dots-on-a-map-the-challenges-behind-open-world-game-creation)
- [P] Reward cadence behind the empty screen: "it couldn't be every three
  minutes – that's too long"; target 30 s to 2 min between small rewards
  (Connell) — [Game Informer, 2021](https://www.gameinformer.com/2021/05/20/more-than-just-dots-on-a-map-the-challenges-behind-open-world-game-creation)
- [P, via student notes] GDC 2021 (Parker Hamilton, lead systems designer):
  the HUD gives a brief prompt only when the wind's target changes; the wind
  turns off near NPCs in dialogue; mission flow was made single-objective;
  Mongol drum sounds mark nearby camps — [GCORES](https://www.gcores.com/articles/168695)
- [S] The guiding wind took about a week to build and about a year of
  refinement; making foliage react to wind took about 1.5 years — [Wikipedia, sourced to USgamer and others](https://en.wikipedia.org/wiki/Ghost_of_Tsushima)
- [S, unverified] Health is the red bar, resolve the gold spheres; a
  user-uploaded presentation (not official) claims health shows only with the
  sword drawn — [search summary of Scribd upload](https://www.scribd.com/document/1056611002/Ghost-of-Tsushima-UI-Presentation); one review puts life, objectives and icons in the four corners — [Kakuchopurei](https://www.kakuchopurei.com/2020/07/ghost-of-tsushima-review-kkp/)
- [P] Combat glints and colour language (already in game_feel.md section 2;
  not repeated). Kurosawa mode forced shape-coded icons, not colour-coded —
  [GamingBolt](https://gamingbolt.com/?p=442274)
- [P] Director's Cut patch: optional lock-on; "an option to hide your quiver
  during gameplay" (removing a body element players found noisy);
  alternate controller layouts — [PlayStation Blog, 1 Jul 2021](https://blog.playstation.com/2021/07/01/ghost-of-tsushima-directors-cut-arrives-on-ps5-and-ps4-consoles-on-august-20/)
- [S] Patch 1.0.5 (2020) added Lower Intensity Combat plus subtitle and HUD
  text options — [DualShockers](https://www.dualshockers.com/ghost-of-tsushima-patch-lethal-mode/)
- [P] Ghost of Yōtei display-related options: Offscreen Detection Indicator
  (None / Minimal / Default / Default With HUD indicators), Persistent Centre
  Dot (Off / Small / Medium / Large), Projectile Indicator, Enhanced Combat
  Cues, Enhanced Wind Visibility, Wind Gust Camera, Large Text, subtitle
  backdrop, names and five text colours, Zeni Hajiki Shot Power Display —
  [PlayStation.com](https://www.playstation.com/en-ca/games/ghost-of-yotei/accessibility-options)
- [P] Yōtei v2.0 patch adds "a new high contrast accessibility option" —
  [PlayStation Blog, 3 Sep 2026](https://blog.playstation.com/2026/09/03/20260904-goy/)
- [P] Yōtei: the shamisen changes the wind's target; Connell, "You learn
  certain songs and those certain songs will guide you to certain things" —
  [Game Informer interview](https://gameinformer.com/interview/2025/07/17/ghost-of-yotei-directors-share-philosophy-on-balancing-freedom-with-story); [Wikipedia, citing IGN and GameSpot](https://en.wikipedia.org/wiki/Ghost_of_Y%C5%8Dtei)
- [P] Yōtei: freezing temperatures in Teshio Ridge reduce maximum health
  (a world-state cue, not a gauge) — [Wikipedia, citing IGN](https://en.wikipedia.org/wiki/Ghost_of_Y%C5%8Dtei)
- [S] Points of interest marked by particles from a distance remove
  "unnecessary UI distractions" — [KitGuru](https://www.kitguru.net/desktop-pc/mustafa-mahmoud/kitguru-games-why-got-hits-different-sounds-sensations-and-subtleties/)

### Inferences
- [I] The pattern: information moves into the world (wind, birds, smoke,
  drums, particles, weather), and the screen keeps only what the body cannot
  show (health, resolve, ammo of tools). Each removal comes with a *summon*
  (gust gesture), a *setting* (detection cue levels), and a *shape* rule
  (icons readable in grey).
- [I] Players asked back for *orientation* (question marks, a gust, a centre
  dot) and *threat awareness* (lock-on, off-screen cues), never for a
  minimap.

**Transfer: a rest-state display for the phone**
- [I] Rest (exploring, no threat, full health): **2 elements** in landscape
  and portrait: the move-stick ghost (shown only under the thumb, 20% opacity
  when idle) and one context button (bottom right) that changes by context
  (mount, talk, gather). Everything else fades out after 3 s of calm.
- [I] Appears on event, then fades:
  - health: when below 100% or a hostile is within 25 m; fades 4 s after
    full and calm;
  - horse stamina: as a thin arc on the context button while galloping only;
  - objective text: 3 s when it changes, or on a two-finger tap;
  - wind summon: an upward swipe anywhere sends a visible gust plus a
    3-spline wind sound to the goal (no arrow);
  - threat: a soft edge glint on the side of an off-screen attacker, settings
    None / Minimal / Default (copy the Yōtei range);
  - damage: a red vignette of at most 25% opacity, at most 400 ms, plus
    haptics (Android) and sound (iOS has no web vibration).
- [I] Combat state: at most 5 elements (health, resolve or stamina arc, two
  attack buttons, one dodge button). The 12 thumb buttons collapse into 4
  context-sensitive ones plus gestures.
- [I] Bot rules: (1) after 5 s idle with no threat, the visible HUD node
  count is at most 2 and the summed opaque HUD area is under 4% of the
  screen; (2) never more than one banner or card on screen; (3) every
  removed element has a summon gesture or setting; (4) all HUD icons stay
  distinct in greyscale (perceptual luminance difference of at least 20%, or
  a different shape); (5) a threat within 10 m and outside the view
  frustum always raises a cue unless the setting is None.

### Gaps
- No primary source lists exactly which Tsushima HUD elements are on at rest
  versus in combat, their fade timings, or the menu names of the HUD toggles.
  Push Square's options guide refused the fetch.
- Telemetry or percentages on how many players kept or reverted HUD options
  are not published.
- Yōtei's full HUD option list (beyond accessibility) was not found.

---

## 4. Menus: map, gear and outfit screens with the live character, technique trees, journal, photo mode, settings: layout, ink and paper styling, typefaces, icons, motion, sound; critics' praise and faults

### Takeaway
What is documented: icons drawn in the language of kamon (Japanese family
crests: flat, symmetric, bold lines, readable small), gear icons made by
simplifying screenshots, colour swatches cut into diamonds, menu art made by
crushing concept art to stark black and white, and a single visual
direction across UI, logos and the 2D ink cutscenes, inspired by samurai film
posters. Menus have a sound script (map: a deep drum and paper rustle;
whoosh on zoom, thud at max zoom). Typefaces, colour values, layout grids
and motion timings are not published.

### Cited Findings
- [P] UI artist Mike Ackerman: the UI is "minimal and unobtrusive, allowing
  immersion while giving the player the information needed"; kamon have
  "simplified, perspective-free, symmetrical shapes and bold lines" that stay
  "easy to read even at small sizes"; gear icons were made from screenshots
  of each item simplified in kamon style; cosmetic colour swatches are
  screenshots placed in a diamond; menu art values were "crushed to create
  striking black and white images that are easy to read"; the UI lead did
  the menu layout; icon sets cover collectables, talents, quests, materials,
  navigation, photo-mode settings, sword kits and four Legends classes —
  [Ackerman portfolio](https://mikeackerman.art/project/ghost-of-tsushima-ui)
- [P] UI, logos and 2D cutscenes share one visual direction, inspired by old
  samurai film posters and modern and traditional graphic design and
  packaging; the cutscenes use "more contrast, hard edges, graphic, and thick
  brush marks" — [PlayStation Blog, Oct 2020](https://blog.playstation.com/2020/10/26/from-brush-to-blade-the-concept-art-process-behind-ghost-of-tsushima/)
- [P] Map design goal: keep map UI minimal so players get back into the world
  quickly; hints range from a bare question mark to showing the reward
  (Connell) — [Game Informer, 2021](https://www.gameinformer.com/2021/05/20/more-than-just-dots-on-a-map-the-challenges-behind-open-world-game-creation)
- [S] Map sound and motion: opening pairs a deep drum beat with paper rustle;
  zooming whooshes with a thud at max zoom; closing uses a slower, quieter
  whoosh and the ambience floods back; opening, closing and unveiling share a
  "painterly" style; each pickup material has its own sound (bamboo, iron,
  arrows, flowers, linen, yew) — [KitGuru](https://www.kitguru.net/desktop-pc/mustafa-mahmoud/kitguru-games-why-got-hits-different-sounds-sensations-and-subtleties/)
- [P] Kurosawa mode forced map icons that differ by shape, not only colour
  (Connell) — [GamingBolt](https://gamingbolt.com/?p=442274)
- [P] Yōtei: spyglass marking without a menu; maps bought from cartographers
  — [Game Informer](https://gameinformer.com/2025/07/10/ghost-of-yotei-has-new-director-modes-inspired-by-miike-and-watanabe-and-lots-lots-more); the director modes sit under Settings > Game > Visuals and can be combined — [AllThings.How](https://allthings.how/miike-mode-in-ghost-of-yotei-what-it-changes-and-how-to-use-it/)
- [P] Yōtei v2.0: keep one armour's look with another's stats (a "transmog"
  request answered) — [PlayStation Blog, 2026](https://blog.playstation.com/2026/09/03/20260904-goy/)
- [S] Photo mode is reached with one d-pad press and can be disabled in
  options; Triangle hides the UI — [Android Central](https://www.androidcentral.com/ghost-tsushima-how-use-photo-mode); [Destructoid](https://destructoid.com/?p=515818)

### Inferences
- [I] Ghost's menu identity comes from three rules: (1) one motif system (crest
  geometry) for every icon; (2) two-value art (black and paper) behind the
  text so text always reads; (3) a physical metaphor with sound (paper,
  drum, brush) for every open and close.

**Transfer: felt-and-gold steppe menu principles**
- [I] Motif: icons built from *felt-appliqué and stitch geometry* (the
  ram's-horn curl, lozenge, running stitch) as flat, symmetric, single-weight
  shapes on a 24 px grid. Draw original marks; do not use real clan tamgas
  (Ghost borrowed the crest *style*, not specific crests for UI).
- [I] Surfaces: dyed felt texture as the panel ground (madder red, indigo,
  undyed cream, charcoal), gold thread only for focus and selection (at most
  10% of a screen's pixels), crushed two-value painted art behind headings.
- [I] Motion and sound: panels "unroll" like a felt mat (180-240 ms
  ease-out); selection is a gold stitch drawn along the edge (120 ms); open is
  a soft frame-drum hit with felt rustle, close is quieter and lets ambience
  back in over 300 ms.
- [I] Live character: gear screen in portrait puts the rider on the top 55%
  (turntable, one-finger rotate) and the list in the bottom 45% within thumb
  reach; in landscape the rider takes the left 50% and the list the right.
- [I] Bot rules: every icon passes greyscale distinctness (see section 3);
  text contrast at least 4.5:1 on felt textures (measure against the darkest
  and lightest texture pixel); every touch target at least 44 x 44 pt; any menu
  reachable in at most 2 taps from play; map open to interactive in under
  250 ms; all menu panels share one open curve and one sound set.

### Gaps
- Typefaces (in-game and logo), colour values, grid, motion timings and the
  layout of the technique tree, journal, gear and settings screens are not in
  any fetched source. No interface critique (for example from a UI archive
  site) could be found before search ran out.
- No source on Yōtei's menu styling beyond the spyglass, cartographer maps
  and photo stamps.

---

## 5. Music and sound: composers and instruments, when music plays and stops, state-following, ambient bed, wind, hooves, swords, voice, haptics, 3D audio, the flute; what Ghost of Yōtei changed (the shamisen, lo-fi mode, other director modes)

### Takeaway
Tsushima split its score between two composers: Ilan Eshkeri wrote character
themes, Shigeru Umebayashi wrote five open-world suites named after moods.
The score was cut into layers for a state-driven system that went beyond
Second Son's three combat states to cover standoffs and Ghost stance.
Exploration music yields to in-world musicians, and combat sounds are quieter
when no enemy is near. On PS5, galloping haptics start strong, fade, and
re-trigger on new ground. Yōtei: composer Toma Otowa (22 tracks), a shamisen
that steers the guiding wind, Watanabe mode (lo-fi tracks during exploration
and combat), and a Kurosawa mode with accentuated wind.

### Cited Findings
- [P] Audio director Brad Meyer: Eshkeri wrote the character themes
  including "The Way of the Ghost"; Umebayashi wrote open-world themes from the
  words Serenity, Occupation, Exile, Haunting and Sanctuary; instruments:
  shakuhachi, koto, shamisen, taiko, chanting, biwa, Mongolian chants (Radik
  Tyulyush); the score was split into layered sections built into a music
  system that responds to player action, difficulty and intensity; an early
  prototype horse-ride track set the score's emotional direction — [PlayStation Blog, 2 Jul 2020](https://blog.playstation.com/2020/07/02/score-of-tsushima-the-soundtrack-of-ghost-of-tsushima/)
- [P] Meyer: "We knew our score had to be heavily melodic and emotional" —
  [PlayStation Blog](https://blog.playstation.com/2020/07/02/score-of-tsushima-the-soundtrack-of-ghost-of-tsushima/); Eshkeri wrote every first London session piece "in one of a handful of traditional Japanese scales" — [The Escapist](https://www.escapistmagazine.com/ghost-of-tsushima-audio-design-interview-brad-meyer-ilan-eshkeri-shigeru-umebayashi-sound-music/)
- [P] Music states: Second Son had three combat intensity states; Ghost
  added standoffs and Ghost stance as states that blend back into exploration
  music; exploration music ducks when Jin meets an NPC playing an
  instrument, and combat music drowns that out; combat sounds (katana swings,
  arrows) are quieter when no enemy is near. Meyer: "We do a lot of balancing
  between the diegetic (in-world) music and the (musical) score so they don't
  compete" — [The Escapist](https://www.escapistmagazine.com/ghost-of-tsushima-audio-design-interview-brad-meyer-ilan-eshkeri-shigeru-umebayashi-sound-music/)
- [P] Eshkeri: built on "the main two or three Japanese pentatonic scales";
  the koto "can only bend upwards"; few key changes because the chant
  instruments are fixed to one key; on the final duel, "I want the player to
  have tears in their eyes while having this fight" — [Den of Geek](https://www.denofgeek.com/games/ghost-of-tsushima-music-ilan-eshkeri)
- [S] Eshkeri wrote about twice as much music as needed; Junko Ueda (Satsuma
  biwa) performs on Jin's theme; the guide bird is a black-naped oriole
  Meyer recorded in Sri Lanka in 2018; Jin's wind chimes are a real fūrin —
  [Wikipedia](https://en.wikipedia.org/wiki/Ghost_of_Tsushima)
- [P] Iki Island (Bill Hemstapat, PlayStation Studios Creative Arts):
  composers Hemstapat and Chad Cannon; Chikuzen biwa (Cyouka Ogata),
  Tsugaru shamisen, koto, shakuhachi, Mongolian throat singing and khomus
  (jaw harp) by Talin Tuya, horsehead fiddle by Zhang Duo, taiko; female
  throat singing plus shamanism gives the villain (the Eagle) "a sense of
  heresy"; a whinny effect inspired by Mongolian playing technique for horse
  combat; the koto solo opening "Lightning in the Storm" is the island theme;
  only 3 taiko players could be in the room during the pandemic, overdubbed
  to sound larger — [PlayStation Blog, 3 Sep 2021](https://blog.playstation.com/2021/09/03/ghost-of-tsushima-the-music-of-iki-island/)
- [S] The flute changes weather (clears rain, calls a storm, brings fog);
  wind chimes invite pickup; bamboo clacks when the wind is summoned among
  it; the pillar-of-honour find plays a biwa riff — [KitGuru](https://www.kitguru.net/desktop-pc/mustafa-mahmoud/kitguru-games-why-got-hits-different-sounds-sensations-and-subtleties/)
- [S] PS5 haptics: adaptive triggers used sparingly, mainly the bow; each
  hoof strike's haptic changes with speed and terrain; long effects such as a
  gallop start strong, fade, and re-trigger on new terrain "to avoid becoming
  overwhelming"; sheathing, flute, haiku and the map gained matching
  haptics; the flute feels "smooth sand-like" — [KitGuru](https://www.kitguru.net/desktop-pc/mustafa-mahmoud/kitguru-games-why-got-hits-different-sounds-sensations-and-subtleties/)
- [P] PS5 Director's Cut: haptics and adaptive triggers across the base game,
  Legends and Iki; "3D audio with stereo headphones (analog or USB)"; Japanese
  lip sync — [PlayStation Blog, 1 Jul 2021](https://blog.playstation.com/2021/07/01/ghost-of-tsushima-directors-cut-arrives-on-ps5-and-ps4-consoles-on-august-20/)
- [S] Awards: Tsushima won D.I.C.E. Audio Design and Original Music, and the
  BAFTA for Audio Achievement — [Wikipedia](https://en.wikipedia.org/wiki/Ghost_of_Tsushima). Yōtei won Golden Joystick Best Audio
  Design, D.I.C.E. Original Music Composition, the BAFTA for Music, and a
  Golden Reel for music editing — [Wikipedia](https://en.wikipedia.org/wiki/Ghost_of_Y%C5%8Dtei)
- [P] Yōtei composer Toma Otowa; "Eastern instrumentation with Western
  flavors" — [Game Informer](https://gameinformer.com/2025/07/10/ghost-of-yotei-has-new-director-modes-inspired-by-miike-and-watanabe-and-lots-lots-more); Connell: rooted in Japanese instrumentation with subtle Western
  touches in strings and phrasing — [WBUR/NPR via WLRN](https://www.wlrn.org/npr-breaking-news/2025-10-03/video-game-blockbuster-ghost-of-yotei-wears-its-cinematic-influences-on-its-sleeve)
- [S] Yōtei soundtrack: 22 tracks (Milan Records, 26 Sep 2025); "Music from
  Watanabe Mode" is a separate 6-track release — [Milan Records](https://milanrecords.com/experience-the-music-from-the-ghost-of-yotei-soundtrack-out-now/); press describes a mix of shamisen, Ainu instruments and Western guitars (search summary, not verified) — [FandomWire](https://fandomwire.com/ghost-of-yotei-soundtrack-every-song-in-sonys-latest-samurai-blockbuster/)
- [P] Watanabe mode, Connell: players were already putting lo-fi music over
  Tsushima videos, so the studio asked Watanabe for "five or six tracks",
  possibly remixes of the score — [WBUR/NPR via WLRN](https://www.wlrn.org/npr-breaking-news/2025-10-03/video-game-blockbuster-ghost-of-yotei-wears-its-cinematic-influences-on-its-sleeve); lo-fi plays during exploration and combat — [Milan Records](https://milanrecords.com/experience-the-music-from-the-ghost-of-yotei-soundtrack-out-now/); v2.0 added new Watanabe tracks "available throughout the entire game" — [PlayStation Blog, 2026](https://blog.playstation.com/2026/08/12/20260813-goy/)
- [P] Yōtei: shamisen songs guide to places (Connell) and change the wind's
  target; the team recorded nature at Shiretoko National Park — [Game Informer interview](https://gameinformer.com/interview/2025/07/17/ghost-of-yotei-directors-share-philosophy-on-balancing-freedom-with-story); [Wikipedia, citing NYT](https://en.wikipedia.org/wiki/Ghost_of_Y%C5%8Dtei)
- [P] Yōtei accessibility: "Campfire Controls" use the controller microphone
  (blowing on the fire) or a simplified input; forging uses the motion
  sensor — [PlayStation.com](https://www.playstation.com/en-ca/games/ghost-of-yotei/accessibility-options)

### Inferences
- [I] The audio design priorities, in order: (1) the world (wildlife, wind,
  in-world musicians) outranks the score at rest; (2) music is a state
  machine with authored states for the signature moments (standoff, Ghost
  stance, duel), not one combat loop; (3) every tool and menu has a physical
  sound; (4) haptics decay over sustained effects and re-trigger on change.
- [I] Iki Island used throat singing, jaw harp and horsehead fiddle as the
  *villain's* sound. A steppe game must present the same family of
  instruments as *home and warmth*, or it will read as borrowed antagonist
  coding to anyone who played Iki.
- [I] Watanabe mode shows a demand for player-chosen music beds; a cheap
  analogue for a synthesised score is a "style" switch (for example a
  drone-only mode).

**Transfer: an audio palette principle for steppe instruments, with a rule
for silence** (all [I]; the instrument list is general knowledge, not
researched here)
- Palette: a plucked two-string lute (dombra-like) for the rider's theme;
  a bowed horsehair fiddle (kobyz-like) for the land, dusk and storms; an
  end-blown flute for open sky; jaw harp and overtone voice only for night
  and spirit places; frame drum for cards and battle. All synthesised:
  Karplus-Strong for plucks, a sawtooth through a formant and bowing-noise
  model for the fiddle, a breath-noise and sine model for the flute.
- Key and scale: one pentatonic mode per place (Ghost used "two or three"
  pentatonic scales); one key change at most per authored scene.
- Silence rule: in exploration, music sounds at most 35% of the time. Each
  cue is 45-120 s, followed by at least 90 s of world-only sound (wind, grass,
  hooves, eagle, herd). Music cuts to silence 1.0-1.5 s before every big
  authored beat (storm front, standoff) and the first note lands on the beat.
- State machine: rest, travel (gallop adds a frame-drum pulse at the gait
  rate), threat, fight (two intensities), standoff (drone only), after-fight
  (5 s sting, then 20 s of nothing), hearth (diegetic only).
- Mix: ambience and wildlife at least 6 dB over music at rest; combat foley
  6 dB lower when no hostile is within 30 m (Ghost's rule, as reported); the
  wind bed's gain follows the shared wind speed.
- Phone: the hoof sound is the "haptic": on iOS (no web vibration API) give
  each hoof strike a low thump whose gain fades over 4 s of steady gallop and
  re-triggers on a new surface (the Ghost haptic rule ported to sound).
- Bot rules: log music-on time over a 20-minute exploration bot route
  (target 35% or less); verify at least 90 s of no-music gaps; verify the
  loudness of the music bus is at least 6 dB under ambience at rest
  (measured RMS); verify that every authored beat has 1.0-1.5 s of music
  silence before it; verify no audio starts before the first user gesture
  (iOS Web Audio unlock).

### Gaps
- No interview with Toma Otowa was found; Yōtei's instrument list (shamisen,
  Ainu instruments such as the tonkori, guitars) is press-reported only.
  Yōtei's sound-design team and methods are undocumented in what was
  fetched (A Sound Effect had no Yōtei article at the guessed address).
- Exactly when Tsushima's exploration music starts and stops (timers,
  triggers) is not published. Kurosawa mode's audio filter is described only
  as "adjusted audio" or "audio effects".
- How the Yōtei shamisen minigame plays, and whether any Yōtei director
  mode changes the HUD, is not documented in fetched sources.

---

## 6. For a phone in portrait and landscape: camera values per framing, a rest-state display with an element count, original presentation moments, felt-and-gold menu principles, and an audio palette with a silence rule

### Takeaway
Ghost proves four transferable things, each with a number: keep the hero
small (about 25% of frame height) and the horizon near mid-frame when
exploring; keep the rest-state screen near-empty and give every removed item
a gesture, a setting or a world cue; script menus as physical objects with
sound; let the world outrank the score. On a 0.46-aspect portrait phone the
first fix is to lock the *horizontal* FOV.

### Cited Findings
- [P] Clean screen as the goal; compass cut because players stared at it —
  [Android Central](https://www.androidcentral.com/ghost-tsushima-creative-director-interview); [Game Informer, 2021](https://www.gameinformer.com/2021/05/20/more-than-just-dots-on-a-map-the-challenges-behind-open-world-game-creation)
- [P] Closer camera framed as an optional intensity mode (Miike) — [Game Informer](https://gameinformer.com/2025/07/10/ghost-of-yotei-has-new-director-modes-inspired-by-miike-and-watanabe-and-lots-lots-more)
- [P] Off-screen detection levels, centre dot, high contrast as options —
  [PlayStation.com](https://www.playstation.com/en-ca/games/ghost-of-yotei/accessibility-options); [PlayStation Blog, 2026](https://blog.playstation.com/2026/09/03/20260904-goy/)
- [P] Music as layered states; world sound first; physical UI sounds —
  [PlayStation Blog, 2020](https://blog.playstation.com/2020/07/02/score-of-tsushima-the-soundtrack-of-ghost-of-tsushima/); [The Escapist](https://www.escapistmagazine.com/ghost-of-tsushima-audio-design-interview-brad-meyer-ilan-eshkeri-shigeru-umebayashi-sound-music/); [KitGuru](https://www.kitguru.net/desktop-pc/mustafa-mahmoud/kitguru-games-why-got-hits-different-sounds-sensations-and-subtleties/)
- [M] Exploration hero at about 25% of frame height, horizon at about 51%;
  combat hero at about 50%, horizon at about 15% (table in section 1)

### Inferences
One checklist for the build (all [I]; values from sections 1-5):

| # | Rule                                              | Check            |
|---|---------------------------------------------------|------------------|
| 1 | Portrait hFOV >= 40 deg except standoff, dialogue | read camera      |
| 2 | Hero height in band per framing, both orientations| project bbox     |
| 3 | Explore: sky 35-60% of frame on flat ground       | pixel classify   |
| 4 | dFOV/dt <= 10 deg/s outside authored cuts         | log per frame    |
| 5 | Gallop FOV gain <= +6 deg, ramp >= 0.8 s          | log per frame    |
| 6 | Idle 5 s, no threat: <= 2 HUD nodes, < 4% area    | DOM/scene count  |
| 7 | At most 1 banner or card on screen at any time    | DOM count        |
| 8 | Each removed HUD item has a gesture or setting    | config audit     |
| 9 | Icons distinct in greyscale (shape or >= 20% L)   | image diff       |
|10 | Off-screen hostile within 10 m raises a cue       | bot scenario     |
|11 | Authored shots >= 90 s apart; skip in <= 0.3 s    | event log        |
|12 | Music on <= 35% of explore time; gaps >= 90 s     | audio bus log    |
|13 | Music bus >= 6 dB under ambience at rest          | RMS meter        |
|14 | 1.0-1.5 s music silence before big beats          | event log        |
|15 | Menu reachable in <= 2 taps; targets >= 44 pt     | UI audit         |
|16 | Fade or load back to play < 2 s on warm cache     | timer            |

- [I] The current build's rest state shows about 9 always-on elements
  (health, stamina and horse bars, level, clock, zone name, tracker, minimap,
  touch pad) and queues 3.5 s banners (from `nalati_current_state.md`).
  Ghost's evidence supports cutting this to 2 at rest and at most 5 in
  combat.
- [I] Identity guard: borrow Ghost's *methods* (crest-style icon system,
  two-value art, world-first sound, wind guidance, director-style modes) but
  not its *signs* (kamon shapes, sumi-e brush, red-and-gold samurai palette,
  shakuhachi). Felt, stitch geometry, the eagle, herd motion and the dombra
  family are the zone's own signs.

### Gaps
- All camera values above are derived, not published. They should be
  validated against a live-play frame capture of Ghost (with the HUD on) and
  by phone playtests in both orientations.
- No accessibility review of either game for small screens exists (neither
  game runs on phones); the PS Vita/handheld analogue was not researched.
- Search budget ran out before interface critiques, photo-mode guides,
  frame analyses and any Yōtei audio or UI talk could be searched for.
