# Game feel handbook: third-person melee, mounted combat, riding, camera, touch aim, animation and sound

Scope: feel only (not zone design, UI layout, rendering or asset pipelines).
Every number is tagged as either CITED (with source) or CONVENTION / INFERENCE
(my synthesis, no single authoritative source). Frame counts assume 60 fps
(1 frame = 16.7 ms) unless the source says otherwise. Research date: 2026-12-12.

Context reminders from the brief that the inferences answer: the V1 camera sat
inside the hero's hat in dialogue and clipped into wolves and rock; telegraphs
were a flat orange strip hidden in tall grass; both reviewers died at level 1;
hits lacked weight; animation scored 5.9/10; all audio is WebAudio synthesis.

---

## 1. Melee feel: hit-stop, shake, anticipation/recovery, buffering, cancels, targeting, magnetism, dodge, stagger, reactions

### Takeaway
The best-documented AAA source (Santa Monica's GDC 2019 God of War talk) says
close-camera melee only feels good when the systems are "on the player's side":
liberal target selection that never swings at air, "suck-to-target" that scales
down with angle, hit reactions bent back onto the screen ("Strike Assist"), and a
token system that lets only about 2 grunts attack at once. Hit-stop scales with
damage and is capped (Smash: about 0.65 frames per damage point plus 6, cap 30
frames), but action games use far less than fighters, and Capcom learned that
too much reads as sluggish and too little reads as weightless.

### Cited Findings

Targeting, magnetism, lock-on (God of War 2018, Mihir Sheth, GDC 2019)
- Target selection blends left stick (primary intent), right stick/camera and other factors; a pure "centre reticle like a shooter" approach failed ("Why can't I hit that enemy - he's right there!") — [Sheth, GDC 2019 slides](https://media.gdcvault.com/gdc2019/presentations/Sheth_Mihir_EvolvingCombat.pdf)
- Rule: if any viable enemy candidate exists the system always picks it; you cannot attack into empty space instead of a valid target. With no target, Kratos attacks straight along the camera direction — [Sheth](https://media.gdcvault.com/gdc2019/presentations/Sheth_Mihir_EvolvingCombat.pdf)
- If Kratos has a target, all attacks auto-rotate to face it — [Sheth](https://media.gdcvault.com/gdc2019/presentations/Sheth_Mihir_EvolvingCombat.pdf)
- "Suck-to-Target" (attack magnetism): each attack specifies a range, speed and stop distance; it was reworked to reach the target at a specific time in the animation ("a simplified form of motion warping"); range scales down with the target's angle from Kratos ("the wider the angle, the lower the range") because lateral sucking looks longer and more jarring through a close camera. The hardest difficulty dramatically reduced suck distance — [Sheth](https://media.gdcvault.com/gdc2019/presentations/Sheth_Mihir_EvolvingCombat.pdf)
- Ranged (axe throw) used shooter "Aim Friction" (reticle slows over targets) and "Zoom Snapping" (snap to nearby target when aim is pulled), both "tuned very liberally" — [Sheth](https://media.gdcvault.com/gdc2019/presentations/Sheth_Mihir_EvolvingCombat.pdf)
- Lock-on was added late due to playtest demand; it starts on the current soft target, switches by right-stick flick in screen space (not list cycling), still lets the player change camera elevation, and pulling aim keeps the lock target so release returns to it — [Sheth](https://media.gdcvault.com/gdc2019/presentations/Sheth_Mihir_EvolvingCombat.pdf)
- Zelda's Z-targeting came from chanbara (sword-fight) shows at Toei Kyoto Studio Park; the problem it solved was fighting several enemies — one is highlighted, the others are effectively "on hold"; a visible marker (an upside-down triangle) shows the current target — [Iwata Asks, Ocarina of Time 3D](https://iwataasks.nintendo.com/interviews/3ds/zelda-ocarina-of-time/1/2); [Siliconera summary](https://www.siliconera.com/2011/06/16/z-targeting-in-the-legend-of-zelda-ocarina-of-time-was-inspired-by-ninjas/)

Crowd pressure, positioning, hit reactions (God of War)
- Aggression tokens: enemies are scored periodically (can-become-aggressive, designer priority with a range, currently targeted, on/off-screen + camera angle + distance) and handed tokens from a fixed pool (example pool: 14 tokens, enemy types claim different counts). On normal difficulty against a pack of draugr only 2 enemies are aggressive at once; values change per difficulty — [Sheth](https://media.gdcvault.com/gdc2019/presentations/Sheth_Mihir_EvolvingCombat.pdf)
- An interrupted (hit-reacting) aggressive enemy keeps its tokens briefly, blocking others: a deliberate "power play" reward for offence — [Sheth](https://media.gdcvault.com/gdc2019/presentations/Sheth_Mihir_EvolvingCombat.pdf)
- Positioning: aggressive enemies are constrained to a crescent in front of the player (min/max distance and angle) so they stay on screen; off-screen enemies stay in the same world-space quadrant and are never forced on screen until the player looks; an on-screen enemy only goes off screen if the player caused it — [Sheth](https://media.gdcvault.com/gdc2019/presentations/Sheth_Mihir_EvolvingCombat.pdf)
- Off-screen threat indicators: edge-of-screen flashes were misread as damage indicators; final design is arrows circling the hero, red for incoming attacks, subtle white for idle nearby enemies, purple for ranged — [Sheth](https://media.gdcvault.com/gdc2019/presentations/Sheth_Mihir_EvolvingCombat.pdf)
- Hit-reaction translation was substantially reduced for the close camera (moving forward shows less of the arena); "Strike Assist" snaps a victim's reaction trajectory towards a blend of the camera forward vector and its original direction so hit enemies stay on screen; per-attack blend amount; juggles use a per-reaction "float height" ceiling relative to the player and hand-animated falls (not physics) "since the bounce of juggling always had to feel good"; hit reactions fire invisible collision volumes that bump neighbours (larger for air reactions) — [Sheth](https://media.gdcvault.com/gdc2019/presentations/Sheth_Mihir_EvolvingCombat.pdf)
- Camera strafe assist: camera weights enemies to a centre point while the player moves or evades laterally, and re-orients toward the attack direction; can be turned off — [Sheth](https://media.gdcvault.com/gdc2019/presentations/Sheth_Mihir_EvolvingCombat.pdf)

Hit-stop
- Smash Bros hitlag scales with damage. Ultimate: floor((d x 0.65 + 6) x moveMultiplier x electric(1.5) ...); Brawl: floor(d x 0.3846 + 5). Cap 30 frames (Brawl onward). Attacker freezes on the contact frame; victim shakes in the first frame of its flinch. No knockback or no damage means zero hitlag — [SmashWiki, Hitlag](https://www.ssbwiki.com/Hitlag)
- Sakurai: hitstop is common in 2D fighters and rare in 3D fighters; he capped maximum freeze regardless of damage; in Smash the flinch-to-hurt pose transition takes 4 frames during hitstop so it does not pop (fan translation of his Famitsu column) — [Source Gaming translation](https://sourcegaming.info/2015/11/11/thoughts-on-hitstop-sakurais-famitsu-column-vol-490-1/)
- Sakurai published a video on "eight hit stop techniques" (stop, shake, magnification combinations; content not transcribed here) — [GoNintendo](https://www.gonintendo.com/contents/13581-sakurai-s-latest-game-dev-video-features-8-hit-stop-techniques)
- Capcom (Monster Hunter Wilds): after World players said hitstop was "too strong", the beta was lighter and felt "a little bit lighter than what was intended"; the final game added hit stops and extra sound effects "that make it feel like you are hitting the actual monsters" — [MP1st interview with Tokuda and Tsujimoto](https://mp1st.com/news/monster-hunter-wilds-interview-designing-the-game-to-welcome-newcomers); [PC Gamer](https://www.pcgamer.com/games/rpg/capcom-if-youre-listening-monster-hunter-wilds-needs-its-hitstop-back/)
- Tutorial-grade example: time scale to 5 % for 0.07 s (about 3 frames at 30 fps); warns long hitstop reads as lag — [Godot hitstop devlog](https://angelofcuriosity.itch.io/cozy-rpg-combat-sfx/devlog/1798819/make-every-hit-in-godot-4-feel-heavy-hitstop-screen-shake-flash-and-layered-sounds) (non-AAA source)

Camera shake
- Eiserloh (GDC 2016 "Juicing Your Cameras With Math"): accumulate a 0-1 "trauma" value per impact that decays over time; shake = trauma squared (or cubed) times max offset/angle, driven by smooth (Perlin) noise rather than random jitter — [GDC Vault](https://gdcvault.com/play/1023146/Math-for-Game-Programmers-Juicing); implementation reference with exponent 2.0 because linear "doesn't feel punchy" — [Bevy 2D screen shake example](https://bevy.org/examples/camera/2d-screen-shake/)
- Nesky: offer a shake intensity setting; avoid shake while walking (or make it low-frequency and toggleable) — [Nesky part 2 (Habr translation)](https://habr.com/en/articles/272825)
- Vlambeer "Art of Screenshake" adds, in order: animation and sound, lower enemy HP, bigger effects, hit pause, player knockback/recoil, enemy knockback, permanence (debris/smoke), slow motion — [Game Developer](https://gamedeveloper.com/design/vlambeer-co-founder-shares-advice-on-building-better-action-games); [DK Liao recreation breakdown](https://dkliao.itch.io/the-art-of-screenshake-recreation/devlog/451576/quick-breakdown-of-all-the-effects)

Anticipation, active, recovery; buffering and cancels
- Every attack = Anticipation, Attack, Recovery. Anticipation time = player reaction time (rule of thumb 0.25 s = 15 frames at 60 fps) + the player's response trigger time + a difficulty buffer. Worked example: a block that becomes active 10 frames after press needs at least 18 frames (30 fps) of anticipation. Active phase should be only a few frames; recovery length is the window of opportunity you want to grant. Keep critical actions under 100 ms input lag; one game lost 10 frames on every action waiting to tell tap from hold — [GDKeys, Anatomy of an Attack](https://gdkeys.com/keys-to-combat-design-1-anatomy-of-an-attack/)
- Hollow Knight's Hornet at 30 fps: dash 15 f anticipation / 10 f attack / 10 f recovery; throw 20 f anticipation — [GDKeys](https://gdkeys.com/keys-to-combat-design-1-anatomy-of-an-attack/)
- Smash buffer: 10 frames at the end of most moves in Smash 4, 9 frames in Ultimate; only the first buffered action executes — [SmashWiki, Buffer](https://www.ssbwiki.com/Buffer)
- Dodge invulnerability: Elden Ring light/medium roll 14 i-frames at 30 fps (about 467 ms; about 28 frames at 60 fps); 17 with specific talismans (single wiki source, light vs medium differences disputed) — [Elden Ring wiki](https://eldenring.wiki.gg/wiki/Invincibility_Frames)
- Ghost of Tsushima: combat pillars "speed, sharpness, and precision" (Chris Zimmerman); stances mainly change stagger rather than raw damage; a blue glint marks parryable attacks and red marks unblockables that need a dodge — [GamesRadar](https://www.gamesradar.com/ghost-of-tsushima-combat-stances-parries-and-more-explained/); [Collider](https://collider.com/ghost-of-tsushima-combat-explained/)

### Inferences
- Hit-stop ladder (CONVENTION, consistent with the sources' range, not cited
  per game): light sabre 3-4 frames (50-67 ms), heavy sabre / spear thrust 6-8
  frames (100-133 ms), couched-lance or finisher 10-14 frames (167-233 ms), hard
  cap 18 frames in an action game (Smash's 30-frame cap is a fighter). Freeze
  attacker on the contact frame; shake the victim 1-2 px-equivalent along hit
  direction during the freeze; resume with the victim's reaction already 1-4
  frames in (Sakurai's 4-frame transition). Apply hit-stop to the two
  combatants only, never to the camera, HUD, audio or other actors.
- Smash's formula gives a good damage-scaling shape: frames = 6 + 0.65 x d. For
  this game, a sane rescale is frames = 2 + 0.12 x (damage as % of enemy max
  HP), clamped 2..14 (INFERENCE, tune by eye).
- Shake (CONVENTION from Eiserloh): trauma += 0.2 light, 0.4 heavy, 0.7 lance
  or giant stomp; decay 1.5-2.0 trauma/s; offset = trauma^2 x (max 0.25 m
  translation, 2-3 deg rotation), noise frequency 15-25 Hz; mounted gallop shake
  is separate, low-frequency and tied to footfalls. Rotation shake reads better
  than translation in third person. Expose a 0-100 % slider.
- Level-1 survival fix: copy the token idea. Cap simultaneous attackers to 1 at
  level 1-3, 2 later; enemies that are hit keep their token so the player's
  offence buys safety. Wolves should circle in the on-screen crescent, not flank
  off-screen; any off-screen attack must announce itself with an arrow and a
  sound at least 600 ms ahead.
- Magnetism on phone must be stronger than on desktop (touch aim has no fine
  stick deflection). Start: 3 m lunge range at 0 deg falling to 1 m at 60 deg,
  never above 90 deg; arrive at the hit frame, not at attack start.
- Input buffer (CONVENTION): 150 ms (9 frames, matching Smash Ultimate) for
  attack-into-attack and attack-into-dodge; dodge cancels allowed from the
  first active frame onward on light attacks, after the active frames on heavy
  attacks. Never wait to distinguish tap from hold on the attack button; use
  separate buttons or fire the light attack immediately and upgrade it.
- Dodge (CONVENTION, Elden Ring-scale): 250-450 ms invulnerability starting by
  frame 2-3 of the roll; total roll 600-750 ms; last 150 ms cancellable.
- Checklist (bot or frame-strip verifiable):
  - Hit-stop frames per attack class logged and within band; zero hit-stop
    when damage is 0.
  - With 6 wolves engaged at level 1, never more than 1 (later 2) in an
    attack state in the same 1 s window.
  - Attack pressed with an enemy within lunge range and less than 60 deg:
    hit lands in 100 % of 200 scripted trials; with no enemy, swing goes
    along camera forward.
  - Victim's screen position after a combo-ender stays inside the central
    80 % of the frame in at least 90 % of trials (Strike Assist check).
  - Buffered input pressed 150 ms before recovery end always executes;
    pressed 200 ms before never does.
  - Every off-screen attack spawns an indicator at least 600 ms before
    its active frame.

### Gaps
- No frame-exact hit-stop values from God of War, Ghost of Tsushima, Elden Ring,
  Monster Hunter or Genshin developer talks were found; only Smash publishes a
  formula. The GoW talk transcript does not mention hit-stop at all.
- Genshin Impact / ZZZ perfect-dodge windows and damage-number design rules: no
  developer source found.
- Damage numbers: no authoritative source found; treat as a design choice.
- Ghost of Tsushima's own GDC combat talks were not located in search.

---

## 2. Enemy telegraphs: readable in tall grass, at night, on a small portrait screen; fair level-1 difficulty

### Takeaway
A telegraph is fair when the gap between warning and hit exceeds reaction time
plus the time the player's answer takes to come out, plus a difficulty buffer.
Readability comes from multiple redundant channels (pose/silhouette, a weapon
glint in a reserved colour, a sound cue, then a ground shape), and from a unique
silhouette readable at about 10 m or more. Ground decals are the weakest channel
in tall grass and should never be the only one.

### Cited Findings
- Anticipation formula and 0.25 s reaction rule of thumb (see section 1) — [GDKeys](https://gdkeys.com/keys-to-combat-design-1-anatomy-of-an-attack/)
- Enemies need a unique silhouette readable at about 10+ m and animations that telegraph state and intent (summarising Matthias Worch, GDC 2014) — [Level Design Book, Enemy design](https://book.leveldesignbook.com/process/combat/enemy)
- Dark Souls 3: several attacks share an opening pose with different durations; players distinguish them by animation nuance plus SFX/VFX hints — [Game Developer, Anatomy of an Enemy Attack in Dark Souls 3](https://www.gamedeveloper.com/game-platforms/anatomy-of-an-enemy-attack-in-dark-souls-3)
- One dedicated danger colour family kept off player effects, strong edge contrast, no heavy bloom on threat shapes; example timing budget "telegraph onset 120-220 ms; hold 250-550 ms depending on enemy tier" (one team's numbers, small blog) — [Gamineai, combat VFX readability](https://www.gamineai.com/blog/top-down-combat-vfx-readability-2026-color-timing-system-busy-screens)
- Weapon trail VFX during the active phase marks the dangerous part and direction — [GDKeys](https://gdkeys.com/keys-to-combat-design-1-anatomy-of-an-attack/)
- Ghost of Tsushima uses glint colour language: blue = parryable, red = unblockable (dodge) — [Collider](https://collider.com/ghost-of-tsushima-combat-explained/)
- God of War: red arrows for incoming attacks, white for idle, purple for ranged; edge flashes were misread as damage — [Sheth](https://media.gdcvault.com/gdc2019/presentations/Sheth_Mihir_EvolvingCombat.pdf)
- Primary feedback (touch, proprioception, and sound as "primary reinforcement") lets practised players be "100 % confident"; visuals are secondary and "never the solution to fixing poor primary feedback" — [Zach Gage, Controls You Can Feel, GDC 2012](https://media.gdcvault.com/gdc2012/slides/Summit_Smartphone%20&%20Tablet/Gage_Zach_ControlsYouCanFeel.pdf)

### Inferences
- Channel stack for every enemy attack, in order of time (INFERENCE built from
  the sources above):
  1. Pose: a distinct wind-up silhouette, exaggerated for phone (lean back,
     weapon high) starting at T minus anticipation.
  2. Rim flash: a 2-3 frame full-body rim/fresnel flash in the reserved danger
     colour at anticipation start, plus a weapon glint (blue = can parry,
     red = must dodge). Rim and glint draw over grass (depth-test off or a
     stencil outline), so tall grass cannot hide them.
  3. Sound: a per-enemy wind-up cue (wolf snarl, sword draw) starting with
     the pose; it must be audible over music (duck music 3-6 dB for 300 ms).
  4. Ground shape: only for area attacks; draw as an outline with an inner
     fill that grows to the edge at the hit moment (a timer you can read),
     projected over grass tops not at soil level.
- Colour language for the steppe (INFERENCE): green/gold grass and dusk skies
  make orange and yellow low-contrast. Reserve saturated red-magenta for
  "must dodge" and cyan-blue for "parryable"; never use those hues for the
  player's own VFX or for loot. At night raise telegraph emissive, not scene
  brightness. Check colour-blind safety with a deuteranopia filter: the two
  telegraph colours must still differ in luminance.
- Level-1 fairness (CONVENTION derived from the GDKeys formula, plus touch
  latency): phone input adds roughly 50-100 ms over a pad (see section 8), so
  first-zone enemies need 700-900 ms anticipation, mid-zone 500-600 ms, bosses
  350-450 ms only on attacks that have been taught. A level-1 wolf bite should
  do at most 10-12 % of player HP; a player standing still should survive at
  least 8 consecutive hits from one level-1 enemy.
- Checklist:
  - For every enemy attack, anticipation duration logged and at least the
    zone minimum (900/600/400 ms).
  - Frame-strip at 50 % grass density, portrait 393 x 852 pt viewport: the
    rim flash is visible (pixel colour test in the enemy's bounding box)
    at 5, 10 and 20 m, day and night.
  - Every attack has a sound cue whose onset is at or before the pose onset.
  - Bot that dodges on the cue with 350 ms reaction survives 100 % of
    level-1 encounters; a bot that never dodges but attacks survives at
    least 1 wolf at level 1.

### Gaps
- No AAA developer talk found that gives telegraph durations or colour rules
  specifically; numbers above are derived, not cited.
- No source found on telegraph readability in tall grass specifically.

---

## 3. Mounted combat and riding: a horse that feels alive

### Takeaway
Rockstar's horses work because the horse is steered toward a destination, not
driven like a car: four gaits each with a min/ideal/max speed, turns that pivot
at the front feet with lateral drift, stops that decelerate through a real cycle
(with room to change your mind), predictive collision avoidance tuned so you can
still hit a tree, terrain/snow/water reactions, and rider animation synced to
hoof-fall "rhythm tags". Team Ico tried a horse that ignored rein-ins two or
three times and dropped it as annoying; a little autonomy is charm, a lot is
friction. No reliable published formula exists for couched-lance damage beyond
"kinetic energy of the weapon": Bannerlord dropped Warband's explicit speed
bonus for physics.

### Cited Findings
Red Dead Redemption 2 (Rockstar, GDC 2021, Tobias Kleanthous)
- Four gaits (walk, trot, canter, gallop); each has min, ideal and max speed; animation selection is tied to the exertion needed, not a fixed speed; gait transitions run continuous acceleration and deceleration cycles checked over a fixed window — [Game Developer](https://gamedeveloper.com/design/rockstar-s-quest-for-the-ultimate-video-game-horse); [GDC Vault](https://gdcvault.com/play/1027230/AI-Summit-Making-the-Believable)
- Blending uses linear, angular and lateral velocity; clusters split into incline, decline and flat and by lead foot (left/right) = 6 blend spaces; about 6,300 motions shared with other animals and humans; 19 breeds — [Game Developer](https://gamedeveloper.com/design/rockstar-s-quest-for-the-ultimate-video-game-horse)
- Turning in place pivots at the front feet, not the body centre; lateral movement lets the horse drift while turning; the looser turn conveys "steering toward a destination" — [Game Developer](https://gamedeveloper.com/design/rockstar-s-quest-for-the-ultimate-video-game-horse)
- Stops use a custom deceleration cycle that leaves room for the player to change their mind — [Game Developer](https://gamedeveloper.com/design/rockstar-s-quest-for-the-ultimate-video-game-horse)
- Predicted-path collision checks steer with lateral motion; tuned back so players can still ride into a tree; cliff edges tagged by designers trigger a speed-penalty calculation (distance, speed, next footfall) to reach a halt animation — [Game Developer](https://gamedeveloper.com/design/rockstar-s-quest-for-the-ultimate-video-game-horse)
- Reads pitch, "deep surfaces" (water, snow, mud, snow depth) and wind; utility-AI motivations (agitation, tiredness, injury) change animations and can override player control; patting lowers agitation except near danger — [Game Developer](https://gamedeveloper.com/design/rockstar-s-quest-for-the-ultimate-video-game-horse)
- Rider bob syncs to horse "rhythm tags" (footfalls and body high/low points) — [Game Developer](https://gamedeveloper.com/design/rockstar-s-quest-for-the-ultimate-video-game-horse)

Shadow of the Colossus (Agro), Breath of the Wild, Ghost of Tsushima, Elden Ring, KCD
- Ueda: Agro originally resisted rein-ins "two or three times" at a gallop; "it got annoying, so we gave up on that idea" — [Siliconera, translated developer interviews](https://www.siliconera.com/how-shadow-of-the-colossus-colossi-came-to-life/); rationale "a real horse ... doesn't always obey. It's not like a car" — [VGFacts](https://www.vgfacts.com/game/shadowofthecolossus)
- Agro lets the player fight from horseback, critical for some colossi (e.g. Dirge, where only the horse can outrun the colossus and the player alternates riding and shooting its eyes) — [Wikipedia](https://en.wikipedia.org/wiki/Shadow_of_the_Colossus); [CBR ranking](https://www.cbr.com/shadow-colossus-fights-ranked/)
- Breath of the Wild: "The sound of hooves matches the animation of the horse galloping"; a dedicated animal designer and programmer worked on it (Aonuma) — [Zelda Dungeon citing IGN](https://www.zeldadungeon.net/a-dedicated-animal-designer-worked-hard-to-make-horse-hooves-sound-super-realistic-in-breath-of-the-wild/); in-game advice to practise horseback archery at a trot before a gallop — [Zelda Dungeon wiki](https://zeldadungeon.net/wiki/Horseback_Archery_Drill)
- Ghost of Tsushima: the horse cannot die; it gets scared and runs away (Jason Connell) — [GamesRadar](https://gamesradar.com/your-horse-cant-die-in-ghost-of-tsushima-and-were-eternally-grateful); hero and horse breathing change with fatigue and injury — [A Sound Effect](https://www.asoundeffect.com/ghost-of-tsushima-sound/); Ghost of Yotei added horse jumping and speed-boost flower lines — [GamingBible interview](https://www.gamingbible.com/features/ghost-of-yotei-developer-interview-833781-20251008)
- Elden Ring: Torrent exists to make the huge map convenient, is spectral so it can be summoned and dismissed instantly, and was designed for vertical traversal (double jump, spirit springs) — [GamesRadar, Famitsu summary](https://gamesradar.com/elden-ring-is-larger-and-more-complex-than-originally-planned)
- Kingdom Come Deliverance 2 used a real horse in motion capture — [GamesRadar](https://gamesradar.com/games/rpg/if-you-liked-red-dead-redemption-2s-ultra-realistic-horses-kingdom-come-deliverance-2-devs-also-used-a-real-horse-in-the-motion-capture-studio); players report Warhorse declined requests to aim and shoot while riding (fan report) — [KCD forum](https://forum.kingdomcomerpg.com/t/unrealistic-horse-controls-solved/62811)

Lance and mounted archery
- Bannerlord: "As our calculations are physically based, we no longer need to calculate an extra 'speed bonus' like we do in the previous games" — [PC Gamer](https://www.pcgamer.com/mount-blade-2-bannerlord-explains-how-damage-is-determined-in-combat); community-derived couch formula uses 0.5 x mass x speed^2 with a skill term, capped at 430 J (unverified) — [Nexus Mods article](https://www.nexusmods.com/mountandblade2bannerlord/articles/450)
- Mount & Blade horse archery: reticle accuracy penalty grows with horse speed; Horse Archery skill offsets it — [StrategyWiki](https://strategywiki.org/wiki/Mount%26Blade/Mounted)

### Inferences
- Gait table (CONVENTION; real horse figures are approximate common knowledge,
  game speeds should be faster than life): walk 1.6-2 m/s, trot 3.5-4.5 m/s,
  canter 6-8 m/s, gallop 12-15 m/s, race sprint 16-18 m/s with stamina drain.
  Accelerate one gait at a time, each transition 0.4-0.8 s, timed to land on a
  footfall; decelerating from gallop to stop takes 1.2-1.8 s and 8-15 m unless
  a "hard stop" (skid animation) is used.
- Turning (INFERENCE from RDR2): max yaw rate falls with speed: about 180 deg/s
  at walk, 90 at trot, 60 at canter, 35-45 at gallop. Visual lean into the
  turn 5-12 deg at gallop, proportional to lateral acceleration, through a
  critically damped spring (halflife 0.15-0.25 s). Pivot point at the
  forelegs; add lateral drift instead of rotating on the spot.
- Autonomy (INFERENCE from RDR2 + Ueda): the horse follows roads and avoids
  rocks/trees by predicted-path checks 1-2 s ahead, but never refuses a
  direct input for longer than about 250 ms; refuse only at tagged cliff edges.
  A "hold to follow road" mode (BotW-style; not sourced here) frees the thumb
  for the bow.
- Whistle (INFERENCE from Elden Ring and RDR2): the horse should arrive within
  5-8 s from up to 150 m, approaching from behind the camera so the player sees
  it arrive, and decelerate to stop beside the player, not on top of him.
- Couched lance damage (INFERENCE): damage = base x (closing speed / 10 m/s)^2,
  capped at 2.5x, and only when speed is at least canter; this matches the
  physics shape Bannerlord uses. Lance contact should play the longest hit-stop
  in the game (10-14 frames), a strong rotational shake, a lance-break chance
  and a distinct "crack" layer.
- Mounted archery (INFERENCE from M&B and BotW): spread grows with gait (walk
  1x, trot 1.5x, canter 2x, gallop 3x) but shrinks during the gallop's
  "suspension phase" (all hooves off the ground) to near walk accuracy: this
  rewards timing release to the hoof rhythm, as real mounted archers do. Allow
  shooting to the side and rear (the Parthian shot) with a 270-300 deg yaw
  limit in first person, the horse keeping its heading.
- Colossus fights (INFERENCE from SotC Dirge): the giant must be faster than
  the player on foot and slower than the player at a gallop; its weak points
  open only when the player is riding at the right distance and angle.
- Checklist:
  - Gait speeds logged at steady state are within band; footfall events
    per second match gait (walk 4-beat, trot 2-beat, canter 3-beat,
    gallop 4-beat with a suspension phase).
  - From full gallop, a stop input reaches 0 m/s in 1.2-1.8 s.
  - Horse yaw rate never exceeds the per-gait cap.
  - Rider hip vertical motion is phase-locked to horse footfalls
    (cross-correlation peak at 0 +/- 2 frames).
  - Whistle bot test: horse arrives within 8 s from 150 m in 95 % of
    spawn points, never stops inside a collider.
  - Hoof audio surface ID matches the ground material under each hoof.

### Gaps
- The RDR2 GDC 2021 slide PDF (hosted on a third-party site) was too large to
  fetch; no numeric speeds, yaw rates or camera values from Rockstar were
  obtained.
- No developer source found on Ghost of Tsushima horse speeds or camera, on
  Breath of the Wild's road-following, or on Elden Ring mounted combat design.
- No developer source found on Ghost of Yotei horseback archery.
- No published Warband couched-lance speed-bonus formula was found.

---

## 4. Camera: the classic rules, close combat camera, collision and occlusion, conversation and vista framing, third-to-first-person

### Takeaway
Nesky's 50 mistakes reduce to: move the camera closer rather than around when
obstructed, use a sphere collider and several whisker rays, let the player's
input outrank every automatic behaviour, tie distance and FOV to pitch, never
change FOV quickly, delay automatic hints after manual input, and use an S-curve
on stick input. God of War proves a close over-the-shoulder camera can carry
multi-enemy combat only with combat systems built around it (on-screen crescent,
quadrant memory, threat arrows, strike assist).

### Cited Findings
- Nesky (GDC 2014, camera designer of Journey) — [GDC Vault](https://gdcvault.com/play/1020460/50-Camera); full list in [Habr translation part 1](https://habr.com/en/post/272401) and [part 2](https://habr.com/en/articles/272825). Key rules:
  - Closer cameras are less likely to be blocked (4); when obstacles block, cast rays from the character at several angles; respect the 30-degree rule for cuts (5)
  - When the player steers toward an obstacle, move the camera closer to the character rather than pushing it away (6); use a sphere collider so the camera never enters geometry (7, 10)
  - Prioritise constraints per degree of freedom, player input highest (8)
  - Let the camera pass thin obstacles such as pillars (9); rise over gentle slopes using surface normals (11); rear ray to avoid getting trapped (12)
  - Size the character's collider so the near plane never cuts the character (13)
  - Change distance smoothly with pitch (14); widen FOV as the camera nears the ground looking up (15); tie distance and FOV to pitch so objects don't pulse in size (16)
  - When running, orient the camera by velocity, not stick, so it doesn't face walls (23); at ledges, look down ahead (25); uphill, raycast ahead (26)
  - Use lateral offset (rule of thirds) not rotation (27); for near targets offset sideways/back, for distant targets rotate (31, 32)
  - Delay automatic hints after manual camera input (35); disable a hint after it fires once for experienced players (36); provide invert (37)
  - S-curve (logistic) on stick input (39); clamp the character's offset from screen centre and lead in the movement direction after sustained running (40)
  - Avoid rapid FOV changes when aiming or accelerating (42); shake setting (43); ignore small jumps vertically (45); hard cut rather than a fast swoop when taking control (46); decelerate near rotation limits (47)
- God of War 2018: a player-controlled close camera "that never cut"; early prototypes made players panic, evade constantly and mash; fixes were the tracking/targeting/engaging systems in section 1 — [Sheth](https://media.gdcvault.com/gdc2019/presentations/Sheth_Mihir_EvolvingCombat.pdf)
- God of War insight: moving forward shows less of the arena and moving backward shows more, so close cameras push players into kiting; attack translation was reduced to compensate — [Sheth](https://media.gdcvault.com/gdc2019/presentations/Sheth_Mihir_EvolvingCombat.pdf)
- Cinemachine Third Person Follow rig: shoulder offset, vertical arm length, camera side, camera distance, per-axis damping, camera radius, separate "damping into collision" and "damping from collision"; illustrative values shoulder (0.7, 0.3, -0.5), arm 0.5, distance 2 — [Unity Cinemachine 3.1 docs](https://docs.unity3d.com/Packages/com.unity.cinemachine@3.1/manual/CinemachineThirdPersonFollow.html)
- Dead zone / soft zone (Framing Transposer): target moves freely inside the dead zone; in the soft zone the camera re-frames at the damping rate — [Cinemachine docs](https://docs.unity3d.com/Packages/com.unity.cinemachine@3.1/manual/CinemachineThirdPersonFollow.html)
- Unreal Spring Arm: target arm length, probe sphere size for collision, camera lag speed (UI range 0-1000) — [Epic API docs](https://dev.epicgames.com/documentation/en-us/unreal-engine/API/Runtime/Engine/USpringArmComponent)
- Eiserloh's talk also covers framing and types of smoothed motion — [GDC Vault](https://gdcvault.com/play/1023146/Math-for-Game-Programmers-Juicing)
- Widening FOV raises perceived speed in racing games — [Springer](https://rd.springer.com/chapter/10.1007/978-3-319-55834-9_14); narrowing FOV during fast motion is a common sickness mitigation (no significant difference between methods in one study) — [arXiv 2103.05200](https://arxiv.org/abs/2103.05200); players report speed-FOV boosts causing nausea — [Minecraft feedback](https://feedback.minecraft.net/hc/en-us/community/posts/17765198730765-Turn-FOV-altered-by-gameplay-into-a-slider)

### Inferences
- Default on-foot rig (CONVENTION): distance 3.2-3.8 m, shoulder offset
  0.45-0.6 m right, pivot at 1.55-1.65 m (upper chest, not head), pitch range
  -60 to +70 deg, vertical FOV 55-60 deg landscape. Portrait needs a wider
  vertical FOV (65-75 deg) and a centred character (offset under 0.25 m),
  because the horizontal view is very narrow.
- Combat rig: pull back to 4.5-5.5 m and raise 0.3 m when 2 or more enemies
  are aggressive; blend over 0.6-0.8 s with a critically damped spring.
- Mounted rig: distance 5.5-7 m, pivot 2.3-2.6 m, FOV +6 to +10 deg at gallop
  over 0.8-1.2 s (never faster; Nesky 42); offer an FOV-kick toggle. Yaw lag
  behind the horse's heading, halflife 0.25-0.35 s, so turns are felt; the
  camera leads 1-2 m in the travel direction at speed (Nesky 40).
- Collision (fixes the V1 rock/wolf clipping): sphere-cast from pivot to
  desired position with radius at least the near plane's half-diagonal plus
  0.1 m (about 0.2-0.3 m); pull in fast (halflife 0.05 s), ease out slowly
  (0.4-0.6 s). Treat thin colliders (grass, branches, small wolves) as
  pass-through and fade them instead (dithered alpha within 1.5 m of the
  camera). Creatures never push the camera: fade them.
- Never let the camera inside the hero: when collision pull-in brings
  distance under 1.0 m, fade the hero to dithered transparency rather than
  entering the hat (the V1 bug). For dialogue, use a fixed two-shot or
  over-the-shoulder shot authored from the speakers' head positions:
  camera at 1.6-2.2 m from the listener's shoulder, 30 deg off the line of
  action, never crossing it (180-degree rule, Nesky 20); 85-50 mm
  equivalent (vertical FOV 20-30 deg).
- Vista framing (INFERENCE): when the player stops on a crest for 2 s with no
  input, ease the pitch up to the horizon and widen FOV 5 deg; cancel on any
  input.
- Third to first person (bow draw; INFERENCE): move the camera from shoulder to
  eye along a curve over 180-250 ms (ease-out), blend FOV in the same window,
  hide the head mesh at the half-way point, and keep the aim point stable:
  the world point under the crosshair before the switch must still be under
  the crosshair after it (raycast the third-person reticle and solve the
  first-person yaw/pitch to look at it). Reverse on release in 150-200 ms.
- Checklist:
  - Over a 30-minute bot route, camera position is never inside any
    collider (sphere overlap test at radius 0.15 m) and never within 0.5 m
    of the hero's head bone unless hero fade is active.
  - Near-plane intersection with any mesh is 0 frames in dialogue shots.
  - FOV changes never exceed 15 deg/s.
  - After manual camera input, no automatic re-orientation for at least
    1.5 s.
  - Aim switch: crosshair world point drift under 0.5 deg across the
    transition.

### Gaps
- Nesky's talk as fetched gives almost no numeric values (only the 30-degree,
  180-degree rules). God of War's camera distances and FOVs are not public in
  the talk. No authoritative default values were found for Cinemachine or the
  Unreal spring arm. All camera numbers above are CONVENTION.

---

## 5. Touch controls: sticks, look curves, aim assist, gyro, PUBG-style fire-drag, button layouts, haptics, portrait

### Takeaway
Touch aim needs everything a pad needs and more: a floating stick that appears
under the thumb and saturates in about 1 cm, separate look sensitivities for
hip, ADS and gyro, a firing button you can drag to aim (PUBG and CoD Mobile),
slowdown and magnetism for touch, and optional gyro using Jibb Smart's rules
(natural 1:1 sensitivity, acceleration up to 75 deg/s, tightening and smoothing
under 5 deg/s, no aim assist on gyro). iOS Safari has no Vibration API; the only
haptic route is the `<input type="checkbox" switch>` control, and since iOS 26.5
it reportedly only fires when the finger lands on a real switch.

### Cited Findings
- Dynamic (floating) sticks avoid looking at the HUD to reposition; they needed high sensitivity, reaching maximum input after about 1 cm of thumb travel (dual-stick mobile shooter postmortem) — [Game Developer](https://www.gamedeveloper.com/design/the-challenges-of-developing-for-pc-and-mobile-part-1-controls)
- Virtual-stick deadzones are expressed as a fraction of radius; library defaults are 0 (Godot), 0.2 (Codename One), 0.4 (GDevelop); rescale output so it starts at 0 at the deadzone edge — [Godot VirtualJoystick](https://docs.godotengine.org/en/stable/classes/class_virtualjoystick.html); [Codename One](https://www.codenameone.com/javadoc/com/codename1/gaming/VirtualJoystick)
- PUBG Mobile exposes separate camera (free look), ADS and gyroscope sensitivity sets per scope; fan-guide values: no scope 110-150 %, red dot about 70-75 %, 2x about 33-38 %, 3x about 24-28 %; gyro 200-400 % (fan guides, values vary) — [VideoGamer](https://www.videogamer.com/guides/pubg-mobile-best-sensitivity-settings); [XP-Pen](https://www.xp-pen.com/blog/best-sensitivity-settings-for-pubg-mobile.html)
- CoD Mobile aim assist "will aid in aiming a weapon at an enemy when aiming down sights" (no mechanics disclosed) — [Activision blog](https://blog.activision.com/call-of-duty/2019-10/Getting-a-Grip-on-the-Call-of-Duty-Mobile-Controls)
- Halo terms: "magnetism"/friction slows turn rate when the reticle crosses an enemy; "auto-aim"/bullet magnetism bends shots slightly toward targets near the reticle within a range limit — [Halopedia Magnetism](https://halopedia.org/Magnetism); [Halopedia Aim assist](https://www.halopedia.org/Aim_assist); [Halo 1 analysis](https://goooooouwa.github.io/gaming/2020/02/07/aim-assist-on-halo-1.html)
- God of War used friction and zoom-snap "tuned very liberally" (see section 1) — [Sheth](https://media.gdcvault.com/gdc2019/presentations/Sheth_Mihir_EvolvingCombat.pdf)
- Gyro (Jibb Smart, GyroWiki): sensitivity 1 = real turn equals in-game turn; allow up to 10; acceleration interpolates sensitivity 1 to 2 between 0 and 75 deg/s; tightening threshold about 5 deg/s (input scaled by speed/threshold below it); tiered smoothing only below about 5 deg/s; never a minimum-velocity cutoff; a gyro-off ("lift the mouse") input; recalibrate; "Don't add aim assist to gyro aiming"; local-space gyro as default — [GyroWiki, Good Gyro Controls part 1](http://gyrowiki.jibbsmart.com/blog:good-gyro-controls-part-1:the-gyro-is-a-mouse)
- Nesky: gyro needs continuous recalibration of neutral; S-curve on stick — [Nesky part 2](https://habr.com/en/articles/272825)
- Genshin Impact mobile: Normal Attack lower right, Elemental Skill to its left, Burst further left; jump and sprint nearby — [Game8](https://game8.co/games/Genshin-Impact/archives/297508); a review found the buttons "a bit too close together and small", causing accidental glider failures — [Destructoid](https://www.destructoid.com/?p=260491)
- iOS haptics: Safari never implemented `navigator.vibrate`; Safari 17.4+ `<input type="checkbox" switch>` triggers the Taptic Engine when toggled; since iOS 26.5 it reportedly fires only when a finger lands on a real switch (so the switch must sit under the touched button); older versions approximated patterns with pulses about 55 ms apart — [haptics library docs](https://haptics.kushagragolash.dev/); [Maximiliano Firtman](https://x.com/firt/status/2028807962295230776); [web-haptics-polyfill](https://doublej.github.io/web-haptics-polyfill/) (community sources, not Apple documentation)
- Touch and proprioception are primary feedback; sound is primary reinforcement — [Gage, GDC 2012](https://media.gdcvault.com/gdc2012/slides/Summit_Smartphone%20&%20Tablet/Gage_Zach_ControlsYouCanFeel.pdf)

### Inferences
- Floating move stick (CONVENTION): spawns at first touch anywhere in the
  left 45 % (landscape) or bottom-left 50 % (portrait); radius 60-70 pt;
  deadzone 0.12-0.18 of radius with rescale; full speed at about 1 cm (about
  60 pt) of travel; base follows the thumb if dragged past 1.3x radius.
- Look drag (CONVENTION): base 0.20-0.30 deg per pt hip-fire in first person,
  0.12-0.18 ADS; acceleration curve: output = input x (1 + k x speed), k set
  so a fast 300 pt flick in 100 ms turns about 120-150 deg; apply aim-friction
  0.4-0.6x while the reticle is within 3-4 deg of a target's hitbox; never
  apply magnetism while the finger is still.
- PUBG-style fire-drag (INFERENCE): fire button on the right acts as both trigger and
  look pad: touching it fires (or starts the draw), dragging it rotates the
  view with ADS sensitivity; a second left-side fire button for claw grips.
  For the bow: touch = start draw, hold = draw/steady, drag = aim, lift =
  release; drag past an outer ring to cancel.
- Bow assist on touch (INFERENCE): bullet magnetism, not reticle snap. An arrow released
  within 2.5 deg (screen-space) of a target's centre mass gets its launch
  vector bent toward it by up to 1.5 deg, scaled down with distance; off on
  desktop mouse, low on gyro (per Jibb Smart, none on gyro).
- Gyro (follow GyroWiki): off by default, enabled only while the bow is drawn,
  sensitivity 1.0-2.0 natural, accel to 75 deg/s, tighten under 5 deg/s, a
  recalibrate button. iOS Safari needs `DeviceOrientationEvent.requestPermission()`
  from a tap (convention, not verified in this research).
- Action buttons (CONVENTION; Apple's 44 pt minimum hit target is common
  knowledge, not fetched here): primary attack 72-84 pt, dodge 60-68 pt,
  skills 52-60 pt, minimum 44 pt, at least 10-12 pt gaps; primary on the
  thumb's natural rest (about 70-110 pt from the right and bottom edges in
  landscape), arc the others around it. Portrait one-handed mode: everything
  in the bottom 40 % of the screen; camera auto-follow stronger, because the
  thumb cannot both look and attack.
- Haptics plan: a tiny light tick on hit landed, a stronger double pulse on
  parry and lance impact, only through switch overlays under the buttons
  that are physically tapped (iOS 26.5+ behaviour); everything must work
  without haptics.
- Checklist:
  - Every interactive control's hit area is at least 44 x 44 pt and does
    not overlap another's.
  - Synthetic touch bot: stick reaches 100 % output by 60 pt travel; 0 %
    inside deadzone; no jump at the deadzone edge.
  - Fire-drag bot: a 100 pt drag on the fire button moves the view by the
    ADS factor, and the bow fires on lift.
  - Aim-assist bot: with assist on, 2.0 deg aim error still hits a
    standing wolf at 20 m in at least 90 % of trials; at 5 deg it misses.

### Gaps
- No PUBG Mobile, CoD Mobile, Genshin, Wuthering Waves or ZZZ developer talk on
  touch layouts, button sizes or aim-assist parameters was found; all
  numbers there are fan guides or CONVENTION.
- iOS 26.5 haptic change comes from library documentation and social posts,
  not WebKit release notes; verify on device.

---

## 6. Animation for feel: procedural layers, inertialisation, root vs code motion, minimum clip sets

### Takeaway
Modern AAA transitions are a post-process (inertialisation) rather than a
crossfade: The Coalition removed blended transitions in Gears of War 4 for it.
A normal blend time is about 0.2 s. Critically damped springs with a halflife
parameter are the framerate-independent workhorse for velocity, lean, look-at
and inertialisation. Rockstar's horse needs only four gaits but splits them by
slope and lead foot (6 blend spaces) and syncs the rider to hoof rhythm.

### Cited Findings
- Inertialisation (David Bollo, The Coalition, GDC 2018): Gears of War 4 eliminated blended transitions and handled motion transitions as a post-process — [GDC Vault](https://gdcvault.com/play/1025165/Inertialization-High-Performance-Animation-Transitions)
- Dead blending (an inertialisation variant): extrapolate the source pose with its velocity and crossfade to the destination; "something like 0.2 seconds" is a normal blend time and 1 s "unrealistically long"; uses an exact damper with a halflife and smoothstep on the blend alpha — [Daniel Holden, Dead Blending](https://theorangeduck.com/page/dead-blending)
- Critically damped spring: halflife parameterisation, damping d = 4 ln2 / halflife, framerate-independent exact update; used for smoothing, character velocity controllers (goal velocity from stick; spring's integral predicts the trajectory, as in Learned Motion Matching) and inertialisation offsets — [Holden, Spring-It-On / Spring Roll Call](https://theorangeduck.com/page/spring-roll-call)
- Motion matching (Simon Clavet, For Honor, GDC 2016): every frame search the mocap database for the frame best matching current pose and desired future trajectory; deliberately brute force — [GDC Vault](https://www.gdcvault.com/play/1022985/Motion-Matching-and-The-Road); [Game Watch summary](https://game.watch.impress.co.jp/docs/news/749136.html)
- RDR2 horses: 4 gaits; incline/decline/flat x left/right lead = 6 blend spaces; blending on linear, angular and lateral velocity; rider rhythm tags — [Game Developer](https://gamedeveloper.com/design/rockstar-s-quest-for-the-ultimate-video-game-horse)
- God of War procedurally scaled animation translation in script for fast iteration; reduced root-motion translation of reactions and attacks, relying on suck-to-target for reach — [Sheth](https://media.gdcvault.com/gdc2019/presentations/Sheth_Mihir_EvolvingCombat.pdf)
- Smash: 4-frame transition from flinch to hurt pose during hitstop — [Source Gaming](https://sourcegaming.info/2015/11/11/thoughts-on-hitstop-sakurais-famitsu-column-vol-490-1/)
- Shadow of the Colossus animators went riding for a day; poor animations went through many retakes — [Siliconera](https://www.siliconera.com/how-shadow-of-the-colossus-colossi-came-to-life/)

### Inferences
- Layer stack per character (INFERENCE): base locomotion (clip blend or a
  small motion-matching set) -> inertialised transitions (0.15-0.25 s) ->
  procedural lean (spring on lateral acceleration) -> foot IK (two-bone IK
  to Rapier ground raycasts, pelvis drop = lowest foot offset, clamp
  0.25 m) -> look-at (head 60 %, neck 30 %, spine 10 %, clamp 70 deg yaw,
  halflife 0.1-0.15 s) -> additive hit reaction (directional flinch,
  150-300 ms, weighted by hit strength) -> secondary motion (springs on
  hat flaps, sleeves, mane, tail, quiver; halflife 0.08-0.2 s).
- Root motion vs code motion (INFERENCE): code drives locomotion velocity
  (spring controller, so input response is immediate and the physics capsule
  is authoritative); clips are speed-warped to match. Attacks use root motion
  scaled at runtime by the magnetism solver to hit a target point on the
  contact frame (God of War's approach).
- Minimum clip sets for an AAA read (CONVENTION, my estimate):
  - Humanoid on foot: idle (2 variants), walk, jog, sprint, start/stop for
    jog and sprint, turn-in-place 90/180, strafe 4-way at walk, jump
    start/loop/land, dodge 4-way (or 1 + rotation), sabre light chain x3,
    heavy x1, spear thrust chain x2, block, parry, bow draw/hold/release,
    javelin throw, hit react front/back/left/right light + heavy knockdown
    + get-up, death x2, mount/dismount left side, talk gestures x3.
    About 45-55 clips.
  - Horse: idle (2), walk, trot, canter (left and right lead), gallop
    (left and right lead), start and stop per gait boundary, sliding stop,
    turn-in-place, rear, jump take-off/air/land, head-toss/snort idle
    break, hit react, fall/death, drink/graze. About 25-30 clips; RDR2's
    split by slope is a later upgrade.
  - Rider on horse: seated idle synced to each gait (rhythm tags), lean
    left/right additive, sabre swing left/right, lance couch pose, bow
    draw/release to front, left, right and rear (Parthian), whistle.
    About 15-20 clips.
- Checklist:
  - No transition pops: per-bone angular velocity spike under a threshold
    (e.g. under 1,500 deg/s) on transition frames.
  - Foot sliding: planted foot world drift under 2 cm per contact phase.
  - Feet within 3 cm of the ground on 30 deg slopes (foot IK test).
  - Every hit produces a visible additive flinch within 2 frames.

### Gaps
- No published minimum clip counts from any studio; the counts above are an
  estimate. No exact halflife values were published in the Holden articles.

---

## 7. Sound as feel: layering, variation, ducking, adaptive music, Zelda and Ghost lessons, WebAudio synthesis, iOS rules

### Takeaway
Sound is the fastest feedback channel ("primary reinforcement" in Gage's terms)
and is where much of "weight" lives: Capcom fixed Monster Hunter Wilds' feel
with hitstop and added hit sound effects together. Ghost of Tsushima builds
impacts from recorded slicing and clangs, drives a wind system towards the
objective, keeps exploration music sparse so wildlife leads the mix and runs
mix states per mission; Breath of the Wild uses short piano phrases and
silence. WebAudio synthesis is credible for wind, whooshes, UI, thuds and hoof
transients but weaker for flesh, metal and voices than recorded samples; iOS
needs a gesture to unlock, mutes Web Audio with the silent switch unless the
Audio Session is "playback", and interrupts audio in the background.

### Cited Findings
- Monster Hunter Wilds: final version has "hit stops and additional sound effects that make it feel like you are hitting the actual monsters" — [MP1st](https://mp1st.com/news/monster-hunter-wilds-interview-designing-the-game-to-welcome-newcomers)
- Ghost of Tsushima (A Sound Effect interview, Brad Meyer, Josh Lord): impacts built from razors and box cutters slicing fruit, vegetables and cloth, "forward but not overly exaggerated"; sword blanks scraped, clanged and swung; accurate iaido sheathing over "a stylized metallic shing"; Ghost techniques get "stingers and sweeteners"; hero and horse breathing vary with fatigue and injury — [A Sound Effect](https://www.asoundeffect.com/ghost-of-tsushima-sound/)
- Ghost of Tsushima guiding-wind audio: sound travels on three splines pointing at the objective, one over the player and one on each side about 5 m away; gusts take on nearby terrain (grass rustle, bamboo clack); bamboo flute layers; avoid "buildup of white noise" — [A Sound Effect](https://www.asoundeffect.com/ghost-of-tsushima-sound/)
- Ghost of Tsushima mixing: sparse exploration music so wildlife and ambience are "loudest in the mix"; infiltration lowers Foley and ambience; combat sounds move forward as music intensifies; "elaborate mix states throughout every mission"; data-driven ambience emitters — [A Sound Effect](https://www.asoundeffect.com/ghost-of-tsushima-sound/)
- Hoof sounds in Ghost of Tsushima change with speed and terrain (reviewer observation) — [KitGuru](https://www.kitguru.net/desktop-pc/mustafa-mahmoud/kitguru-games-why-got-hits-different-sounds-sensations-and-subtleties/); BotW hoof audio is synced to the gallop animation — [Zelda Dungeon](https://www.zeldadungeon.net/a-dedicated-animal-designer-worked-hard-to-make-horse-hooves-sound-super-realistic-in-breath-of-the-wild/)
- Breath of the Wild: piano as predominant instrument (a series first) to accentuate ambient sound — [Zelda Dungeon](https://www.zeldadungeon.net/breath-of-the-wilds-soundtrack-makes-heavy-use-of-piano-and-environmental-s/); open-field music is short piano phrases with long silences reflecting "areas of sparsity and density" — [The Crimson](https://thecrimson.com/article/2022/9/22/legend-of-zelda-breath-of-the-wild-turns-five-sequel)
- Layering: weapon sounds break into mechanics, low end, close detail, far detail and tail; the tail may fire at a different time from the body — [Splice](https://splice.com/blog/?p=16617); impact and body components can be recombined randomly (Audiokinetic Impacter) — [Audiokinetic](https://blog.audiokinetic.com/impacter-launch-blog/)
- Variation: random-no-repeat playback plus pitch and volume randomisation per spawn (FMOD example uses pitch randomisation 0.33, unit unstated) — [GameDev.net FMOD tutorial](https://gamedev.net/tutorials/audio/music-and-sound-fx/using-fmod-designer-to-create-explosion-sound-e-r2752); some sounds need repetition for recognition; listening fatigue comes from repetition — [A Sound Effect, immersion](https://www.asoundeffect.com/?p=123022)
- Procedural audio: Farnell's 2005 demo generated fire, water, wind, rain, animals, footsteps, guns and vehicles "at low quality" — [Designing Sound interview](https://designingsound.org/2012/01/18/procedural-audio-interview-with-andy-farnell/); Web Audio can generate sound fully procedurally from noise buffers — [O'Reilly, Web Audio API ch. 6](https://www.oreilly.com/library/view/web-audio-api/9781449332679/ch06.html); classic procedural models still synthesise lower quality than samples or physical modelling — [arXiv 2303.02396](https://arxiv.org/pdf/2303.02396)
- iOS Safari: an AudioContext must be resumed inside a user gesture; a passive touchstart may not count — [js2devlog](https://js2devlog.com/en/devlog/ios-safari-audio-unlock); the silent switch mutes Web Audio; `navigator.audioSession.type = "playback"` ignores the switch but pauses other apps' audio (version support reported variously from 16.4/17) — [cotorano blog](https://bgm.cotorano.com/blog/ai-ios-silent-switch-web-audio/)
- Leaving the page moves the context to "interrupted" and it must be resumed — [MDN AudioContext.state](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/state); open WebKit bugs report contexts not resuming after background (suspend-then-resume on visibilitychange as a workaround) — [WebKit 276016](https://bugs.webkit.org/show_bug.cgi?id=276016); [WebKit 291892](https://bugs.webkit.org/show_bug.cgi?id=291892); [WebKit 263627](https://bugs.webkit.org/show_bug.cgi?id=263627)

### Inferences
- Impact recipe in WebAudio (INFERENCE): four layers per hit, scheduled
  sample-accurately at the contact frame (start audio at hit-stop start, not
  after it):
  1. Transient: 3-8 ms filtered noise click (high-pass 2-4 kHz), sets
     timing.
  2. Body: pitched thump, sine or triangle sweep 180->60 Hz over 60-120 ms
     for flesh, or 3-5 inharmonic partials (ratios like 1, 2.76, 5.4) with
     150-600 ms decay for metal-on-metal.
  3. Texture: band-passed noise burst (cloth/leather/fur), 40-100 ms.
  4. Tail/sweetener: low boom 40-60 Hz on heavy hits only; a "crack" on
     lance hits; a short reverb send.
  Weight comes from body pitch and tail length scaling with hit class:
  light hits higher and shorter, heavy hits lower and longer.
- Variation (CONVENTION): random +/- 1-2 semitones on body pitch, +/- 2 dB
  gain, random-no-repeat among at least 3 variants per layer; keep the
  transient identical so the timing cue stays recognisable.
- Ducking (CONVENTION): sidechain-style gain on the music bus: -4 to -6 dB
  for 250-400 ms on player hits and enemy wind-up cues; -8 dB under
  dialogue with 150 ms attack, 600 ms release.
- Music states (INFERENCE from GoT/BotW): exploration = sparse dombra or
  sybyzghy-style phrases with silences of 30-90 s, ambience leads; riding =
  rhythmic layer that locks to the gallop tempo (gallop about 2-2.5 strides/s
  maps to 120-150 BPM; INFERENCE); combat = percussion layer in on first
  aggression, out 4-6 s after the last enemy disengages; boss = authored
  track with phase stingers. Transition on bar lines with 1-2 bar crossfades.
- Hooves: one transient per hoof contact event from the animation, with
  surface-dependent filter (steppe grass: low-passed thud; packed earth:
  sharper; stone: bright click; water: splash noise; snow: crunch noise),
  gait-dependent loudness. Desync between audio and visual footfall must
  stay under 1 frame.
- Synthesis vs samples (INFERENCE): synthesis is good for wind (filtered noise
  with slow LFO on cutoff, gusts by envelope), whooshes (band-pass sweep
  tied to blade velocity), hoof thuds, UI, bowstring twang (Karplus-Strong),
  fire; it is weak for voices, horse whinnies, wolf howls and realistic
  flesh/metal. For a 9.5/10 target, a small set of recorded or generated
  samples for voices, whinnies, howls and blade rings, processed and varied
  by WebAudio, is likely to beat pure synthesis.
- iOS rules: unlock on the first `pointerup`/`click`/`touchend` (not a passive
  touchstart): create or resume the context, play a 1-sample silent buffer,
  then set `navigator.audioSession.type = "playback"` if available (warn
  that it pauses the user's music; offer a setting). On `visibilitychange`
  to visible: suspend then resume, and show a "tap to resume sound" toast
  if state is not "running" after 500 ms.
- Checklist:
  - Every hit event logs an audio schedule time within 1 frame of the
    contact frame.
  - No identical sample+pitch combination plays twice in a row.
  - Music bus gain drops by at least 4 dB within 50 ms of a wind-up cue.
  - Audio context state is "running" within 1 s after first tap and
    after returning from background (automated in WebKit/iOS simulator).
  - Hoof transient timestamps align with animation contact events
    (+/- 16 ms).

### Gaps
- No source found giving AAA semitone/dB variation ranges; numbers above are
  CONVENTION.
- No developer statement found on Ghost of Tsushima's hoof-surface system
  or music-state transition rules beyond the mix descriptions.
- iOS bug status for 2026 releases was not confirmed.

---

## 8. Measurement: latency budgets, time-to-kill, time between meaningful inputs, bot and frame-capture checks

### Takeaway
Players notice about 100 ms of latency and find about 200 ms annoying; skilled
players gain measurably from 85 ms down to 25 ms; touch dragging is sensitive
at 25 ms or less. Keep critical actions under 100 ms input-to-photon. iOS
Safari renders at 60 fps by default even on 120 Hz phones, which sets the frame
budget. Feel can be measured by logging every input, state change and hit
event with timestamps and checking them against bands, plus frame strips.

### Cited Findings
- 100 ms latency is noticeable and 200 ms annoying (studies cited) — [arXiv, G-SYNC at 60 Hz](https://arxiv.org/html/2506.19084v1); about 200 ms input-to-visible lag is distracting — [Wikipedia, Input lag](https://en.wikipedia.org/wiki/Input_lag)
- NVIDIA aim-trainer study: most skilled players more than doubled median score at 25 ms vs 85 ms — [NVIDIA developer blog](https://developer.nvidia.com/blog/improving-player-performance-with-low-latency-as-evident-from-fps-aim-trainer-experiments/)
- Latency on direct-touch dragging affects performance from about 25 ms; users distinguished 1 vs 6 ms when dragging (as summarised in latency literature) — [Univ. of Alberta, latency in games (GI 2014)](https://webdocs.cs.ualberta.ca/%7Ewfb/publications/C-2014-GI-Latency.pdf)
- Target under 100 ms for critical actions; Super Meat Boy, Hollow Knight and MW2 met it; GTA4 and Battlefield 3 averaged about 160 ms — [GDKeys](https://gdkeys.com/keys-to-combat-design-1-anatomy-of-an-attack/)
- Safari page rendering is locked to 60 fps by default on ProMotion devices; turning off the "Prefer Page Rendering Updates near 60fps" feature flag allows up to 120 Hz — [MacRumors](https://www.macrumors.com/how-to/enable-smoother-120hz-browsing-in-safari/); [WebKit bug 173434](https://bugs.webkit.org/show_bug.cgi?id=173434)
- God of War measured feel by playtest behaviour: early builds showed players panicking, evading constantly and mashing; success was players staying "offensive and confident" with multiple enemies — [Sheth](https://media.gdcvault.com/gdc2019/presentations/Sheth_Mihir_EvolvingCombat.pdf)

### Inferences
- Budget at 60 fps (INFERENCE): touch event to game state at most 1 frame,
  state to animation start at most 1 frame (first motion pose visible on
  the frame after input; no waiting for tap/hold), plus render/composite
  2-3 frames, giving about 67-83 ms. Measure in-engine with `event.timeStamp`
  vs the rAF timestamp of the first frame whose pose differs; measure
  end-to-end with a 240 fps phone camera filming a finger tap.
- Feel metrics a bot can log (INFERENCE):
  - Input-to-first-motion frames per action (target 1, max 2).
  - Hit confirm latency: contact frame to first feedback (hit-stop, flash,
    sound) = 0 frames.
  - Time between meaningful inputs in combat: 0.4-1.2 s median
    (CONVENTION; under 0.3 s reads as mashing, over 2 s as dead air).
  - Time-to-kill (CONVENTION): level-1 wolf 3-5 light hits / 2-4 s; elite
    15-30 s; storm-giant phase 60-120 s; player death at level 1 should
    require at least 3 unanswered telegraphed hits in a row.
  - Idle-to-threat: no enemy attack lands within 1.5 s of aggro start.
  - Deaths per first hour for a novice-profile bot (random dodge timing,
    350 ms reaction): target 0-1 at level 1-2.
- Frame-strip review protocol (INFERENCE): capture 12-frame strips at 60 fps around
  each hit (from -6 to +6 frames of contact): the strip must show a wind-up
  pose, a frozen contact pose (hit-stop), a flash or spark, a victim flinch,
  and camera displacement. For telegraphs, capture strips at onset, mid and
  active in grass, at night and in portrait.
- For animation scoring, measure foot slide, transition pops and
  hoof/rider sync automatically (see section 6 checklist) before human review.

### Gaps
- No studio-published bot or frame-capture methodology for feel was found;
  methods above are inferred.
- No published data on time-to-kill or time between inputs for the named
  games.
- Whether iOS 26 Safari changed the 60 fps default by December 2026 was not
  confirmed.
