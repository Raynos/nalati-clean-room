# Ghost of Tsushima (2020) and Ghost of Yōtei (2025): combat, standoffs, duels, archery, stealth, progression, reception

Research date: 12 December 2026. Scope: combat and stealth design only.

Labels used on every finding:
- **[P]** primary: said or published by Sucker Punch staff (GDC talks,
  PlayStation Blog posts by Sucker Punch staff, official patch notes).
- **[P-SIE]** published by Sony Interactive Entertainment staff, not Sucker
  Punch (treat as near-primary marketing copy).
- **[S]** secondary: press, wikis, reviewers, players.
- **[I]** my inference. Inferences live only in the Inferences sections.

Method note. The two GDC 2021 combat talks were read in full from their
YouTube auto-captions (downloaded with yt-dlp and converted to text). Quotes
from them are therefore from auto-captions: words are reliable, punctuation is
mine. Many press sites (GameSpot, IGN, Eurogamer, Guardian, Push Square,
Destructoid, Gematsu, Fandom wikis) refused automated fetches, and the web
search budget for this session ran out partway through, so some threads stay
open (listed under Gaps). No frame data for parry, dodge or attack timings was
found anywhere: **Sucker Punch has not published parry, perfect-parry or
perfect-dodge windows in ms or frames, and I found no reliable player
measurement.**

Correction to the brief: "Master of the Katana: Melee Combat in Ghost of
Tsushima" (GDC 2021) is by **Chris Zimmerman** (Sucker Punch co-founder,
"studio head emeritus", who also programmed much of the melee). **Theodore
(Ted) Fishman** (lead combat designer, at Sucker Punch 11 years) gave the
other GDC 2021 combat talk, "Honoring the Blade: Lethality and Combat Balance
in Ghost of Tsushima". Both are covered below.
- Zimmerman talk: [GDC Vault](https://gdcvault.com/play/1027194/Master-of-the-Katana-Melee);
  [YouTube](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- Fishman talk: [GDC Vault](https://www.gdcvault.com/play/1027184/Honoring-the-Blade-Lethality-and);
  [YouTube](https://www.youtube.com/watch?v=dKS2kaI3aXE)

What this file does not repeat from `game_feel.md` sections 1 and 2: God of
War's token pool, crescent positioning, suck-to-target, Strike Assist,
hit-stop ladders, shake, the GDKeys anticipation formula, 150 ms buffers,
Elden Ring i-frames, the four-channel telegraph stack, the colour-blind check.
Where a rule here builds on one of those, it says so in one line.

---

## 1. The two GDC 2021 talks: goals, timings, turn-taking, parry, stagger, stances, reactions, glints, difficulty

### Takeaway
Sucker Punch built the melee on one hard fact, that a simple visual reaction
takes about 300 ms while Jin's fast attacks take under 250 ms, and solved it
by giving only the first enemy attack in a sequence a wind-up, letting
several enemies' sequences overlap as long as each hit lands at a distinct
time, and promising that perfect play takes no damage however many enemies
attack. Balance rests on a "lethality contract": a hard cap on hits to kill
(about 3 to 5 for ordinary enemies, 10 to 12 worst case), difficulty that
never raises enemy HP or stagger values, and defence (block, parry, stagger
meter) carrying the challenge instead of HP.

### Cited Findings

Design goals and constraints
- [P] Three studio-wide goals and constraints: "immersive" (a time machine to
  feudal Tsushima), "grounded" ("no monsters and no magic, just mud, blood
  and steel"), "accessible" (a game "millions of people would enjoy") —
  [Zimmerman GDC 2021](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] Melee is "the backbone of the story": the plot "hinges on melee combat
  overwhelming you as a player while still feeling fair", which pushes the
  player into underhanded (Ghost) tactics — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] The samurai fantasy was defined as "discipline and precision": "a sense
  of stillness and readiness despite danger and a burst of explosive action at
  exactly the right moment" — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] The two chosen skill tests: (1) "precise timing" and (2) "a quick and
  accurate reaction to enemy actions", both "under high pressure from your
  enemies". Distance judgement and stick precision were deliberately not the
  skill — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] "If you play the game perfectly you won't get hit no matter how many
  enemies are attacking you ... you could dance between the raindrops" —
  [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] Pillars for lethality: "a handful of cuts is enough to fell the
  toughest enemy"; "you're never more than a few mistakes away from dying";
  making enemies absorb more damage meant "the sword no longer felt sharp" —
  [Zimmerman, PlayStation Blog, 23 June 2020](https://blog.playstation.com/2020/06/23/ghost-of-tsushima-mastering-the-katana/)
- [P] "Combat is designed to be lethal both ways" (Nate Fox) —
  [PS Blog Q&A, 29 May 2020](https://blog.playstation.com/2020/05/29/ghost-of-tsushima-your-questions-answered/)

Timings (the only published numbers)
- [P] Human reaction "for a simple visual stimulus and a simple player
  response, it's maybe 300 milliseconds"; Jin's fast attacks "take less than
  250 milliseconds" — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I);
  same 0.3 s figure in [Zimmerman PS Blog](https://blog.playstation.com/2020/06/23/ghost-of-tsushima-mastering-the-katana/)
- [P] Katana weight "roughly two to three pounds"; one Mongol has a five-hit
  combo, and only the first hit needs reaction time — [Zimmerman PS Blog](https://blog.playstation.com/2020/06/23/ghost-of-tsushima-mastering-the-katana/)
- [P] Rule set: "initial enemy attacks have a wind-up so that you have time
  to react; follow-up enemy attacks in a combo can be fast since you're
  anticipating instead of reacting; and player attacks can also be fast since
  NPC reaction times aren't limited" — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] Human anticipation "can be close to perfect ... you can all clap along
  to the beat of a song" (why follow-ups may be fast) — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] NPCs given human-scale reaction delays ("if you dodged to your left the
  NPCs took a few hundred milliseconds to track") was "a disaster ... sloppy,
  buggy"; the target is the choreographed movie fight, so "enemies track your
  movement instantly" — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] Heavy attacks "can be cancelled at any point" — [Zimmerman PS Blog](https://blog.playstation.com/2020/06/23/ghost-of-tsushima-mastering-the-katana/)
- Not published: wind-up lengths per enemy, parry and perfect-parry windows,
  dodge invulnerability, recovery frames. Fishman confirms the windows exist
  as tuning knobs ("timing for parry and dodge") that vary by difficulty, but
  gives no values — [Fishman GDC](https://www.youtube.com/watch?v=dKS2kaI3aXE)

How many attack at once; turn-taking
- [P] The "square-spam" problem: with slow NPC wind-ups and fast player
  attacks, "you could just poke guys during their wind-up and win". Fixes:
  a shieldman archetype that blocks quick attacks; brutes "so big that poking
  them with a sword wouldn't interrupt their attacks"; and, most important,
  overlapping attack sequences — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] Overlap rule: "we could start an NPC wind-up while the last NPC was
  still finishing their attack sequence, as long as all the attacks landed at
  distinct times ... This turned multiple enemies attacking you effectively
  into a single sequence with a long wind-up only happening early at the
  beginning" — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] "There will often be two or even three attackers in the middle of an
  attack sequence at once" — [Zimmerman PS Blog](https://blog.playstation.com/2020/06/23/ghost-of-tsushima-mastering-the-katana/)
- [P] Group aggressiveness and combo length are separate difficulty knobs —
  [Fishman, PS Blog, 25 Nov 2020](https://blog.playstation.com/2020/11/25/honoring-the-blade-the-lethality-contract-and-combat-balance-in-ghost-of-tsushima/)
- [P] The time it takes to stagger a defended enemy is the time the others get
  to attack: "that heavy shield guy ... could slow you down so other enemies
  would come in like that spear"; stagger speed was "a huge element of our
  encounter design and how we actually got enemy variety" — [Fishman GDC](https://www.youtube.com/watch?v=dKS2kaI3aXE)
- [P] Archers firing into melee was "not fun" (players cleared every archer
  first, every fight); archers holding fire meant they were forgotten and then
  shot you. Final rule: archers shout a cue before firing, nearby Mongols
  duck, and "if you hear [it] you can dodge and you're not going to get hit
  ... direction doesn't matter" — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
  (the caption renders the shout as "dosh", glossed as Mongolian for "duck")

Block, parry, perfect parry, mash exploit
- [P] Hold L1 to block most attacks safely, with no counter chance. Pressing
  "just before" a hit makes a parry: the attacker "is spun past you
  interrupting his combo", Jin gains Resolve, and "we even interrupt any
  wind-ups [his] buddies have started to give you a clean chance to
  counter-attack" — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I);
  [Zimmerman PS Blog](https://blog.playstation.com/2020/06/23/ghost-of-tsushima-mastering-the-katana/)
- [P] Perfect parry (an unlocked technique): press "as the attack lands";
  stuns the attacker, opens a special counter, grants "a large amount of
  Resolve" — [Zimmerman PS Blog](https://blog.playstation.com/2020/06/23/ghost-of-tsushima-mastering-the-katana/);
  [S] costs 1 technique point, no prerequisite, unlocks Perfect Healing Parry —
  [Fextralife](https://ghostoftsushima.wiki.fextralife.com/Perfect+Parry)
- [P] Exploit: "flutter the block button ... and parry every single attack".
  Internal testers "knew it was an exploit ... knew they weren't having fun,
  but they kept doing it". Fix: "we track an effective block time that ignores
  button mashing" — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] Rule 1, "hide the cheese": players play the way they think is most
  effective even when it is less fun, and resent you either way; "make sure
  the most effective way to play the game is also the most enjoyable" —
  [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] Too much enemy blocking and parrying was "too frustrating"; one tested
  behaviour was cut as "Too defensive, looks ridiculous" — [Fishman GDC](https://www.youtube.com/watch?v=dKS2kaI3aXE);
  [Fishman PS Blog](https://blog.playstation.com/2020/11/25/honoring-the-blade-the-lethality-contract-and-combat-balance-in-ghost-of-tsushima/)
- [P] Mongols gained blocking, parrying and dodging late in development —
  [Zimmerman PS Blog](https://blog.playstation.com/2020/06/23/ghost-of-tsushima-mastering-the-katana/)

Stagger and guard break
- [P] Not all attacks do stagger damage: light attacks are faster, heavy
  attacks do the stagger damage; heavy attacks were made faster and given more
  block damage. One heavy to break a block "felt pretty mechanical", so
  several are needed — [Fishman GDC](https://www.youtube.com/watch?v=dKS2kaI3aXE);
  [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] The block meter's "real purpose ... is to flash when you hit the guy
  with a heavy attack": a signal that the action worked, accepted as a UI
  compromise in a game meant to have almost none. In the matching stance the
  flash is bigger ("we don't tell you this") — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] Enemies must be staggered or parried before their health can be
  depleted (defence protects low HP) — [Fishman GDC](https://www.youtube.com/watch?v=dKS2kaI3aXE);
  [S] [Wikipedia](https://en.wikipedia.org/wiki/Ghost_of_Tsushima)
- [P] Difficulty "never increased their HP or their stagger values because
  stagger had similar implications [as] HP ... this guy just feels like a
  wall" — [Fishman GDC](https://www.youtube.com/watch?v=dKS2kaI3aXE)

Stances against enemy types
- [P] Four archetypes map to four stances: Stone (swordsmen), Water
  (shieldmen), Wind (spearmen), Moon (brutes) — [Fishman PS Blog](https://blog.playstation.com/2020/11/25/honoring-the-blade-the-lethality-contract-and-combat-balance-in-ghost-of-tsushima/);
  [S] names per [Wikipedia](https://en.wikipedia.org/wiki/Ghost_of_Tsushima)
- [P] Stance attacks "Stagger enemies twice as fast", "but not additional
  damage"; "players can count, they can tell" — [Fishman PS Blog](https://blog.playstation.com/2020/11/25/honoring-the-blade-the-lethality-contract-and-combat-balance-in-ghost-of-tsushima/);
  [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] Deliberately "not a hard solve": mismatched attacks are reversed or
  dodged more, but "you didn't have to do it", because in an open world the
  player may not yet own the stance — [Fishman GDC](https://www.youtube.com/watch?v=dKS2kaI3aXE)
- [P] Zimmerman rejects "lock and key" enemies (immune except to one ability)
  as immersion-breaking; use "carrots instead of sticks" — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] Stances arrived midway through development and first tested badly:
  players kept the first stance, or switched once and never again — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)

Lethality numbers and progression bands
- [P] Hits to kill without upgrades pushed "to like maybe four or five, maybe
  three in some cases"; worst case (meeting the toughest enemy before any
  upgrade) "maybe 10 to 12 hits to kill" — [Fishman GDC](https://www.youtube.com/watch?v=dKS2kaI3aXE)
- [P] A hard maximum hits-to-kill across all enemies "even with upgrading
  weapons"; enemy HP is the "last resort" knob — [Fishman PS Blog](https://blog.playstation.com/2020/11/25/honoring-the-blade-the-lethality-contract-and-combat-balance-in-ghost-of-tsushima/)
- [P] Rejected: RPG level scaling and level skulls ("felt really gamey");
  an orange armour shield over red HP keeping enemies at 3 to 4 hits ("really
  opaque"); playtest verdicts: "like I was hitting them with a foam bat", "is
  this a pool noodle" — [Fishman GDC](https://www.youtube.com/watch?v=dKS2kaI3aXE)
- [P] Where HP had to rise, it was justified by visibly heavier armour on the
  character art — [Fishman GDC](https://www.youtube.com/watch?v=dKS2kaI3aXE)
- [P] Map split into enemy-tier regions (white intro, then orange, blue, red,
  green) with a story choke point so the top tier cannot be met early —
  [Fishman GDC](https://www.youtube.com/watch?v=dKS2kaI3aXE)
- [P] Players "were more accepting of slightly more hits with less
  information": at about 5 to 6 hits no HP bar is needed, only a low-health
  indicator; the stagger bar became a lighter arc — [Fishman GDC](https://www.youtube.com/watch?v=dKS2kaI3aXE)
- [P] Three player models for balance: linear (main story only), average,
  wide (all side content). Wide players overlevelled in the first region and
  "steamroll[ed]"; accepted as part of "becoming the Ghost" —
  [Fishman GDC](https://www.youtube.com/watch?v=dKS2kaI3aXE)

Hit reactions and damage feedback
- [P] "Sparks versus blood": blood means damage taken; sparks mean super
  armour, not interrupted. "Players would have a hard time reading that,
  especially because the combat speed was very fast"; "we didn't quite nail
  that" — [Fishman GDC](https://www.youtube.com/watch?v=dKS2kaI3aXE)

Glints and sounds
- [S] Blue glint marks attacks to parry; red glint marks unblockable attacks
  to dodge — [Collider](https://collider.com/ghost-of-tsushima-combat-explained/).
  Yōtei keeps the rule: "combination attacks must be parried, and unblockable
  attacks must be evaded" — [S] [Wikipedia, Ghost of Yōtei](https://en.wikipedia.org/wiki/Ghost_of_Y%C5%8Dtei)
- [P] The only sound cue Sucker Punch described in detail is the archer shout
  (above). No staff source on glint sounds was found.

Target selection and camera
- [S] At launch there was no lock-on; Jin swung toward the enemy in the
  direction of the left stick — [Push Square via search summary](https://www.pushsquare.com/news/2021/07/ghost_of_tsushima_free_update_adds_combat_lock-on_option_to_hide_quiver_and_new_legends_mode)
  (page refused direct fetch)
- [P] Kunai aim "had to be fast ... you were using the joystick", so the team
  accepted imprecision (see section 3) — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [S] Critics said the camera and lack of lock-on made it hard to control the
  battlefield as enemies swarmed — [Wikipedia reception summary](https://en.wikipedia.org/wiki/Ghost_of_Tsushima)

Difficulty modes
- [P] Launch: Easy, Normal, Hard; on Hard "Mongols are more aggressive, and
  players must be precise"; "we never increase the health of enemies" (Fox,
  May 2020) — [PS Blog Q&A](https://blog.playstation.com/2020/05/29/ghost-of-tsushima-your-questions-answered/)
- [P] Across difficulties enemy damage rises; aggression, move sets and the
  parry and dodge timing are tuned; HP and stagger never change —
  [Fishman GDC](https://www.youtube.com/watch?v=dKS2kaI3aXE)
- [P] Lethal (post-launch): the player dies in about 2 hits, so player damage
  was raised so enemies also fall in 1 to 2; "battles could be over in a
  second"; it narrowed the progression band but "was actually more successful
  than we thought", with players replaying duels for no-hit runs —
  [Fishman GDC](https://www.youtube.com/watch?v=dKS2kaI3aXE);
  [Fishman PS Blog](https://blog.playstation.com/2020/11/25/honoring-the-blade-the-lethality-contract-and-combat-balance-in-ghost-of-tsushima/)
- [P] Skilled players master by tightening timing; "upgrades, armor, and
  charms relax those limits" — [Fishman PS Blog](https://blog.playstation.com/2020/11/25/honoring-the-blade-the-lethality-contract-and-combat-balance-in-ghost-of-tsushima/)

Telemetry
- [P] Early on, light attacks were "like 90-something percent" of player
  attacks. At ship: light under 65 %, heavy a little over 20 %, the rest
  super attacks, Ghost tools, stance attacks, standoffs. Players who mixed
  verbs scored the game higher, and nudging more players to mix raised
  scores (so causality ran that way) — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] About 35 full-team internal playtests and about 25 external ones over
  six years, half of the external ones week-long natural playthroughs —
  [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] Reaction slows as complexity rises: more possible attackers, more
  distinct wind-ups and more player options all lengthen response time; the
  job is to "ladle in the right amount of complexity" — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)

### Inferences
Touch transfer (each item names a bot-checkable limit; numbers are [I]):
- [I] **Schedule by impact time, not by attacker count.** Copy the overlap
  rule: any number of enemies may be in a sequence, but impacts from
  different enemies must be at least a set gap apart, and only the first
  impact of a merged sequence needs a full wind-up. Touch gap: level 1-3:
  900 ms, levels 4-8: 650 ms, 9-15: 450 ms. Combo follow-ups by the same
  enemy may come at 250-350 ms (anticipated). Check: log every enemy impact
  timestamp; assert no two impacts from different enemies fall closer than
  the level's gap; assert the first impact after 1.5 s of no impacts had a
  wind-up at least the zone minimum from `game_feel.md` section 2.
- [I] **Perfect-play oracle.** Sucker Punch's promise ("perfect play takes no
  damage") is checkable: a bot with 0 ms reaction that parries every blue,
  dodges every red and dodges on every archer cue must finish every encounter
  at full HP, at every level. Any damage it takes is an unfair design case
  (two impacts too close, an off-screen hit, a grass-hidden hit).
- [I] **Parry anti-mash.** Judge the parry from an "effective press time":
  if the guard button was pressed within 400 ms after a previous release,
  treat the press as the earlier one, so fluttering cannot hit the window.
  Check: a bot tapping guard at 8-10 Hz parries no more often than a bot
  pressing once at a random time.
- [I] **A parry buys a clean window.** On a successful parry, cancel or
  hold any other enemy wind-up that would land within the next 700 ms (touch)
  so the counter cannot be punished. Check: after a parry, zero enemy impacts
  within 700 ms in 1,000 simulated group fights.
- [I] **Light pokes must not win.** Give wolves and raiders an
  uninterruptible first wind-up frame band, give one raider type a shield that
  blocks light strikes, and make the stone warrior a "brute" that sparks on
  light hits. Target attack mix from telemetry, modelled on Ghost's: basic
  attacks under 65 % of player attacks by level 5 (the reviewers saw
  1,542 : 17, about 99 %), heavy or guard-break over 20 %, skills and tools
  the rest. Check: a bot that only taps basic attack should clear level 1
  wolves but fail the first shield raider pair more often than a mixed bot.
- [I] **Hits-to-kill table as a test.** Normal enemies 3-5 sabre hits at
  their tier, worst case 10-12; difficulty may raise enemy damage, aggression
  and tighten windows, never HP or guard values. Check: a script computes
  hits to kill for every enemy at every level and weapon tier and fails if
  any value leaves its band.
- [I] **Two damage reads, not one.** Ghost's own admitted weakness was sparks
  vs blood at speed. On a phone, make "hurt" and "not interrupted" differ in
  three channels at once (colour, sound, haptic or screen pulse), and keep
  the guard meter flash as the reward signal for a heavy or matched hit.
- [I] **Target selection without lock-on suits one thumb**: swing at the
  enemy nearest the stick direction (or, with no stick input, nearest the
  camera forward), as in `game_feel.md`. Lock-on stays optional (Ghost added
  it later, section 5).

### Gaps
- No parry, perfect-parry, dodge or perfect-dodge window in ms or frames, no
  wind-up lengths, no recovery frames: not published by Sucker Punch, and no
  measured player data found (Steam threads that discuss it were behind an
  age wall; the Fextralife pages give no numbers).
- How the "effective block time" filter works: Zimmerman put that detail in
  the GDC 2021 chat window, which is not part of the recording.
- Combat camera rules (distance, framing of groups): not covered by either
  talk; no staff source found.
- Glint audio design: no staff source found.
- A GameSpot article "Why Ghost Of Tsushima Doesn't Have A Lock-On Mechanic"
  (July 2020) exists per Wikipedia's reference list but refused fetch, so the
  stated reason for omitting lock-on is unverified.

---

## 2. Standoffs and duels: inputs, windows, feints, camera, staging, why they stick

### Takeaway
Standoffs were built around one feeling, tension, taken from the end of
Kurosawa's Sanjuro: a staged walk into place, hold-to-ready and
release-to-strike from a sheathed sword, and enemy strikes faster than in
normal combat because the player faces one simple stimulus. Duels went the
other way from the lethality contract: more hits to kill, a health bar, and
phases split by sword clashes, because a duel over in seconds was not what
players wanted from a boss.

### Cited Findings
Standoffs (Tsushima)
- [P] Inspiration: the hillside duel at the end of Sanjuro; "the magic ... is
  going to be capturing that feeling of tension, this sense of stillness and
  incipient danger that explodes into action" — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I);
  [S] [Wikipedia](https://en.wikipedia.org/wiki/Ghost_of_Tsushima)
- [P] Every choice serves tension: "we take our time setting things up ...
  you watch the characters walk into place"; the control model differs from
  normal combat: "we have you hold a button to ready yourself then release it
  to attack, which is inherently a tense thing"; the strike is iaijutsu, the
  katana starting in the scabbard, "and that leaves you vulnerable too" —
  [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] "Since it's a simple stimulus and response, the enemy movements can be
  faster than their normal attacks; they don't have long wind-ups in a
  standoff ... you know that you're going to have less time to react than you
  do in normal gameplay, and that makes it feel more dangerous" —
  [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] What had to be near-final before playtest data could be trusted:
  animation, sound, VFX, time slow-down, control model, camera; it was
  prototyped "in an empty test world" and shown as a rigged demo at E3 2018.
  Making it systemic later was "mostly engineering work" — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] Fishman: standoffs and assassinations "nailed that feeling of
  lethality", but standoffs only cover how a fight starts, which is why the
  lethality contract was needed for the rest — [Fishman GDC](https://www.youtube.com/watch?v=dKS2kaI3aXE)
- [S] Inputs: D-pad up to challenge (enemies must be unaware of the
  player as an assassin); hold triangle, release as the enemy attacks; a win
  gives 3 Resolve — [Fextralife, Standoff](https://ghostoftsushima.wiki.fextralife.com/Standoff)
- [S] Standoff Streak (1 technique point): after a win, another enemy rushes
  in and can be killed by pressing attack as he swings, +1 Resolve; Improved
  Standoff Streak exists, chain length not given on the wiki —
  [Fextralife, Standoff Streak](https://ghostoftsushima.wiki.fextralife.com/Standoff+Streak)
- [P] The standoff prompt is available even in Ghost (stealth) play (Fox) —
  [PS Blog Q&A](https://blog.playstation.com/2020/05/29/ghost-of-tsushima-your-questions-answered/)
- [S] Reviewers singled out standoffs as evoking samurai film —
  [Wikipedia reception summary](https://en.wikipedia.org/wiki/Ghost_of_Tsushima);
  in Yōtei, "cutting an enemy down in a single slash during a standoff never
  got old" — [Inverse review, Hayes Madsen, 8/10](https://www.inverse.com/gaming/ghost-of-yotei-review)

Duels (Tsushima)
- [P] "Duels are boss fights": applying the lethality contract made them
  "over in seconds", which "is not what players wanted"; they wanted "a skill
  challenge ... a longer fight, enemies more defensive, more agile" —
  [Fishman GDC](https://www.youtube.com/watch?v=dKS2kaI3aXE)
- [P] Fixes: raise hits to kill, attack speed, damage, move variety and
  evasion; bring back a health bar (both for epic feel and to show progress
  once hits are high); split the fight into phases marked by sword clashes,
  each with its own HP, because one high-HP phase felt like a slog —
  [Fishman GDC](https://www.youtube.com/watch?v=dKS2kaI3aXE);
  [Fishman PS Blog](https://blog.playstation.com/2020/11/25/honoring-the-blade-the-lethality-contract-and-combat-balance-in-ghost-of-tsushima/)
- [P] Lethal difficulty drew repeat duel attempts ("I want a no-hit run") —
  [Fishman GDC](https://www.youtube.com/watch?v=dKS2kaI3aXE)
- [S] Collider calls duels "among the best moments in the game" —
  [Collider](https://collider.com/ghost-of-tsushima-combat-explained/)

Duels and standoffs (Yōtei)
- [S] Duels are cinematic one-on-ones on dramatic backdrops with a camera
  "that shifts toward a 3D fighting-game style"; stealth and ranged tools do
  not work because bosses deflect projectiles; the last Saito phase forces
  repeated parries of blue attacks with no dodge option, which the reviewer
  called an "unexpected difficulty spike" — [Wccftech, Alessio Palumbo](https://wccftech.com/review/ghost-of-yotei-exploring-the-price-of-vengeance-in-17th-century-ezo/amp/)
- [P] Saito "will attack you with every weapon that you will need to
  counter", ending "Katana versus Katana" (Jason Connell, creative director) —
  [PS Blog Spoilercast, 19 Dec 2025](https://blog.playstation.com/2025/12/19/ghost-of-yotei-spoilercast-interview-the-games-ending-open-world-design-takezo-the-unrivaled-and-much-more/)
- [P] Optional duel Takezo the Unrivaled: "Our combat team set it to what
  many of us thought was impossible"; a gameplay coder beat it without
  upgrades on his fourth try; it "was not in anyone's plans at the beginning"
  — [PS Blog Spoilercast](https://blog.playstation.com/2025/12/19/ghost-of-yotei-spoilercast-interview-the-games-ending-open-world-design-takezo-the-unrivaled-and-much-more/)
- [S] The wolf can stand beside Atsu in standoffs — [Wccftech](https://wccftech.com/review/ghost-of-yotei-exploring-the-price-of-vengeance-in-17th-century-ezo/amp/);
  standoffs return and remove "a couple of enemies before joining the fight"
  — [TheSixthAxis, 9/10](https://www.thesixthaxis.com/2025/09/25/ghost-of-yotei-review/)

### Inferences
- [I] Why they stick: the standoff is the one place Ghost removes
  complexity (one enemy, one input, one stimulus) and so can make the enemy
  faster than normal while staying fair. Tension comes from staging (walk-in,
  stillness, held input, sheathed weapon, slow-motion), not from difficulty.
- [I] **An original steppe opening, "the stirrup stand"**: when the rider
  approaches an unaware raider band or a pack, an optional prompt halts the
  horse at 15-25 m. The rider rises in the stirrups and holds the strike
  button (draws the bow or couches the lance); the band's champion (raider)
  or pack leader (wolf) paces, feints with a half-charge, then commits. The
  player releases on the commit: a bow release or a lance pass kills the
  champion outright. On foot the same pattern uses the sabre. Wind across the
  grass and the horse's breath are the stillness; feints are the tension.
- [I] Standoff timing for touch (hold-release on a 120+ px button):
  - Feint: a visible half-move (head dip, horse rear, wolf crouch) lasting
    300-500 ms, then a return to idle; releasing during a feint fails.
  - Commit: release counts if it lands 0-350 ms after the commit frame on
    phone, 0-280 ms on desktop. Judge the release by the `pointerup` event's
    `timeStamp`, not the next frame.
  - Lose: the champion lands one heavy hit (about 40 % of player HP at level
    1) and the band attacks; never an instant death.
  - Win: +3 resource; with the streak upgrade, up to two more rush in one at
    a time, each commit 250 ms faster than the last.
  - Check: a bot releasing at commit + 200 ms (phone) wins 100 %; a bot
    releasing at any feint loses 100 %; a bot releasing at random wins under
    10 %.
- [I] Boss duels (three bosses): phases split by a clash beat (a mash or
  timed press that resets the camera), each phase 8-15 player hits; only
  bosses show an HP bar; normal enemies show at most a low-health cue.
  Check: count hits per phase in logged fights and assert the band.
- [I] Avoid Yōtei's Saito mistake: never remove the dodge from a phase on a
  touch device; a parry-only phase multiplies touch latency error.

### Gaps
- Standoff windows (release timing, feint lengths), the exact failure penalty
  and the streak cap: not published; wikis did not fill them in.
- What Yōtei changed in standoff inputs (if anything): no primary source
  found before the search budget ran out.
- Duel camera rules in Tsushima: no staff source found.

---

## 3. Bow, thrown and area tools, stealth in grass, awareness, fear; criticism of stealth and AI

### Takeaway
Ghost made its ranged and stealth tools very lethal on purpose (they serve
the "Ghost" story) and got players to use them by making them easier, not by
forcing them: three kunai per throw instead of one, one tool on one button
instead of chorded inputs (30-40 % more use), and ammo drops biased to keep
players confident. Critics still called the stealth rudimentary and the enemy
AI weak in both games.

### Cited Findings
Bow and slowed aim
- [S] Short half-bow (normal and fire arrows) and longbow (heavy and
  explosive arrows); Concentration slows time for precise headshots; no zoom
  — [Collider](https://collider.com/ghost-of-tsushima-combat-explained/)
- [P] "The Longbow packs a much heavier punch, and has the power to knock
  enemies back" (Fox) — [PS Blog Q&A](https://blog.playstation.com/2020/05/29/ghost-of-tsushima-your-questions-answered/)
- [P] Headshots kill because players expect them to: "if I use an arrow and
  hit them [in the] head they should die" — [Fishman GDC](https://www.youtube.com/watch?v=dKS2kaI3aXE)
- [S] Archery upgrades are Concentration, Mental Fortitude, Improved Mental
  Fortitude; clean headshots kill — [Fextralife, Stealth](https://ghostoftsushima.wiki.fextralife.com/Stealth)

Ghost tools
- [P] Kunai change: start by throwing three daggers, not one. "Given the
  constraints in our aiming model, that it had to be fast, that you were
  using the joystick ... by throwing three daggers we tripled the chance that
  you'd hit the target you were meant to hit." The game shows which target it
  thought you meant (the middle dagger); "players didn't care that we
  misinterpreted their input" — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] Control change: from chorded (hold R1 + face button per tool) to one
  tool assigned to R1 at a time: "immediately we saw 30 to 40 [percent] more
  use of ghost tools"; cause: cognitive load under pressure made players fall
  back to square and triangle — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] Ammo psychology: lots of ammo in the world; drops are biased toward
  the kind you are low on; and "even if you're full of kunai we will still
  drop kunai for you occasionally", or players conclude it is scarce and
  hoard. Result: Ghost tools about 5 % of attacks — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] Assassinations, kunai and smoke bombs were made "very lethal" to fit
  the Ghost story ("those Kunai are a little bit too easy to get from bodies
  ;)") — [Fishman PS Blog](https://blog.playstation.com/2020/11/25/honoring-the-blade-the-lethality-contract-and-combat-balance-in-ghost-of-tsushima/)
- [S] Tool list: smoke bomb (blind, escape), wind chime (quietly lures the
  nearest enemy in radius), firecracker (lures several), kunai (stun,
  sometimes kill), sticky and black-powder bombs, blowgun with poison or
  hallucination darts (victims attack allies) — [Fextralife](https://ghostoftsushima.wiki.fextralife.com/Stealth);
  [Wikipedia](https://en.wikipedia.org/wiki/Ghost_of_Tsushima);
  [Collider](https://collider.com/ghost-of-tsushima-combat-explained/)

Assassination, chains, hearing, detection
- [P] Chain assassination (E3 2018 demo, three Mongols from the rafters) is
  "naturally limited" (three enemies close together, reachable from above),
  "so you really don't have to worry about it being overpowered, you can
  really crank things up". It deliberately uses "a very slow targeting model"
  to draw out anticipation, unlike the fast targeting everywhere else, then
  flashy camera and slow-motion — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] The first assassination is already clean and effective: "there's no
  phase of clumsy and noisy assassinations ... even though that would have
  made way more sense for the story" — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] Falcons were added "to make stealth more of a challenge" —
  [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [S] Focused Hearing (upgrades Far Hearing, Stealth Hearing, Killer's
  Instinct) highlights enemies by sound at range and raises sneak speed;
  Shoji Assassination kills one unaware enemy through a paper door —
  [Fextralife, Stealth](https://ghostoftsushima.wiki.fextralife.com/Stealth)
- [S] Detection modifiers: Charm of Shadows −10 % enemy detection speed;
  Ronin Attire −10 % detection, +15 % melee damage; Ghost Armor −20 %
  detection, 15 % chance to terrify, −1 kill needed for Ghost Stance —
  [Fextralife, Stealth](https://ghostoftsushima.wiki.fextralife.com/Stealth)
- [P] Lethal: "enemies detect you faster" (patch 1.05) — [S] reported by
  [Kotaku](https://kotaku.com/ghost-of-tsushima-patch-adds-higher-difficulty-lower-1844519018)

Fear
- [S] Ghost Stance: earned by stealthily killing an enemy leader or by seven
  kills without taking damage; L3+R3; kills up to three enemies with deadly
  strikes — [Fextralife, Ghost Stance](https://ghostoftsushima.wiki.fextralife.com/Ghost+Stance)
- [S] Some charms terrify nearby enemies after a perfect parry —
  [Collider](https://collider.com/ghost-of-tsushima-combat-explained/)

Criticism
- [S] Several critics found the stealth "too rudimentary"; critics said the
  AI was inadequate — [Wikipedia reception summary](https://en.wikipedia.org/wiki/Ghost_of_Tsushima)
- [S] Yōtei: enemies called "sloppy" and "unresponsive even on higher
  difficulties", in a review that otherwise praised the combat —
  [GamingBolt](https://gamingbolt.com/ghost-of-yoteis-combat-takes-everything-tsushima-did-and-perfects-it);
  base infiltration "repetitive" ("sighed at yet another enemy base") —
  [Inverse](https://www.inverse.com/gaming/ghost-of-yotei-review)
- [S] Collider, by contrast, called stealth "pretty robust", possibly "OP" —
  [Collider](https://collider.com/ghost-of-tsushima-combat-explained/)

### Inferences
- [I] **Archer cue that works on a muted phone.** Ghost made the arrow an
  audio cue because the screen was already full. Many phone players play
  muted, so the cue must have a visual twin, and Ghost already supplies one:
  other enemies duck. In the steppe: a raider archer shouts, nearby raiders
  crouch below the grass line (a big, readable silhouette change), and a
  small edge marker appears; any-direction dodge avoids the arrow. Lead time
  from shout to impact 900 ms at level 1, 600 ms later. Check: every enemy
  arrow has a cue event at least that long before impact, and a dodge at
  cue + 400 ms (any direction) never takes damage.
- [I] **Forgiving thrown tools for thumbs.** Throwing knives (or a bola)
  throw three in a fan (about ±8°) at the target nearest the drag direction;
  highlight the target the game picked. Check: in 500 scripted throws with
  ±15° aim error at 8 m, the intended target is hit at least 90 %.
- [I] **One tool slot.** One tool button with a quick swap (tap a small
  icon or swipe on the button), never a chorded or radial-under-pressure
  input. Ghost's +30-40 % came from cutting cognitive load, and two thumbs
  have even less room.
- [I] **Ammo drops**: bias to the lowest stock and drop occasionally even
  when full. Check: telemetry shows tool use per fight never collapses after
  a player first runs out.
- [I] **Bow slow-time on touch**: hold the bow button to draw; a held draw
  in the air (from the saddle or a jump) enters slow time at 25-35 % speed
  for at most 2.5 s, draining a meter; headshots on raiders always kill at
  their tier. Check: headshot kill rate 100 % on non-elite raiders.
- [I] **Grass stealth that cannot be cheesed**: crouching in grass taller than
  1.0 m makes the rider unseen beyond 4 m; moving fast in grass shows a
  parting wave enemies can see at 12 m; standing still for 1 s triggers
  "listen", outlining enemies within 25 m through grass and rock (Focused
  Hearing analogue). Chain kills only when targets are naturally grouped
  (two within 3 m), so the chain can be strong. Check: detection meters,
  ranges and the listen radius are logged and asserted.
- [I] **Fear as a reward**: a perfect parry or stealth kill of a pack leader
  makes nearby wolves flee for 4-6 s (wolves are pack animals, so this is
  grounded); raiders get a 15 % terrify chance from a gear perk. Fear should
  shorten fights, never lengthen them.

### Gaps
- Pampas-grass hiding rules (heights, ranges, how detection meters fill),
  enemy search behaviour and awareness states: no staff source found; the
  wiki pages fetched do not cover them.
- Exact names of the critics behind the "rudimentary stealth" and
  "inadequate AI" lines: Wikipedia's summary names them only by surname
  (Williams, Saltzman); outlet pages refused fetch.
- Concentration's time scale and duration: not found.

---

## 4. One resource for healing and specials; armour and charms; pacing new verbs

### Takeaway
Ghost uses one resource, Resolve, earned by skilful acts (parries, perfect
parries, standoffs, assassinations) and spent on healing or the strongest
techniques, so skill feeds survival. Progression is a "tripod": character
upgrades, player skill and player knowledge, and Zimmerman's rule is that
every new verb's first use must be easy, obviously effective and emotionally
rewarding, with the best ideas front-loaded.

### Cited Findings
Resolve (Tsushima), Spirit (Yōtei)
- [P] "The 'circles' are Jin's Resolve, which he uses to heal or to perform
  his most intense attacks" (Fox) — [PS Blog Q&A](https://blog.playstation.com/2020/05/29/ghost-of-tsushima-your-questions-answered/)
- [P] Parry earns Resolve; perfect parry earns "a large amount" —
  [Zimmerman PS Blog](https://blog.playstation.com/2020/06/23/ghost-of-tsushima-mastering-the-katana/);
  [S] standoff win 3 Resolve, streak kill +1 — [Fextralife](https://ghostoftsushima.wiki.fextralife.com/Standoff)
- [P] Player Resolve gain is one of the listed balance knobs —
  [Fishman PS Blog](https://blog.playstation.com/2020/11/25/honoring-the-blade-the-lethality-contract-and-combat-balance-in-ghost-of-tsushima/)
- [S] Bamboo Strikes raise max Resolve; hot springs raise max health; Inari
  shrines add charm slots — [Wikipedia](https://en.wikipedia.org/wiki/Ghost_of_Tsushima)
- [P] Lower Intensity Combat (patch 1.05): "when you use resolve to heal,
  enemies won't attack you" — [S] as reported by [Kotaku](https://kotaku.com/ghost-of-tsushima-patch-adds-higher-difficulty-lower-1844519018)
- [S] Yōtei's Spirit "works like Tsushima's Resolve": heal or power moves —
  [Wikipedia, Ghost of Yōtei](https://en.wikipedia.org/wiki/Ghost_of_Y%C5%8Dtei);
  drinking a sake bottle restores Spirit — [Wccftech](https://wccftech.com/review/ghost-of-yotei-exploring-the-price-of-vengeance-in-17th-century-ezo/amp/)

Armour and charms
- [P] Armour pieces mix and match visibly (Connell); some side missions give
  armour sets; the sword "will grow with Jin", improving both "stats and the
  appearance" — [PS Blog Q&A](https://blog.playstation.com/2020/05/29/ghost-of-tsushima-your-questions-answered/)
- [P] The first samurai armour "is better in all ways than the stuff you
  start with ... and it's much sharper looking" — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [S] Light armour plays as a stealthy ninja, heavier armour gives defence
  but slower attacks — [Fextralife, Armor](https://ghostoftsushima.wiki.fextralife.com/Armor);
  Ghost Armor and Ronin Attire stealth numbers in section 3
- [S] A charm widens the parry and dodge window (Charm of Kagu-Tsuchi,
  amount not found) — [search summary of player threads](https://steamcommunity.com/app/2215430/discussions/0/4330853251134320161);
  [Collider](https://collider.com/ghost-of-tsushima-combat-explained/)
- [P-SIE] Yōtei armour perks change verbs, not just stats: Armour of the
  Undying (triggers only when "weapon-aligned"): staggers restore health,
  wider perfect parry and dodge windows; Bounty Master Armour: wider perfect
  parry window but "regular parries are disabled", extra counters, more
  Spirit; Dragonfly Armour: a timed glint at full bow draw, and firing during
  it boosts damage and range and grants Concentration; Crimson Kimono: kunai
  chain assassinations, lower detection; Nine Tail Armour: quickfire damage,
  less assassination noise. Builds: three loadouts at first, up to five —
  [PS Blog builds guide, Eric Whelan, 15 Oct 2025](https://blog.playstation.com/2025/10/15/ghost-of-yotei-builds-guide-creative-ways-to-slay-the-six/)
- [P-SIE] Yōtei charm examples: perfect parries restore health; parries add
  stagger; headshots extend Concentration; "Yumi locks on and fires two
  arrows"; smoke bomb heals; assassinations may terrify nearby enemies —
  [PS Blog builds guide](https://blog.playstation.com/2025/10/15/ghost-of-yotei-builds-guide-creative-ways-to-slay-the-six/)

Pacing new verbs
- [P] Progression "tripod": character progression, player skill, player
  knowledge; each given a distinct role — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] Rule: "make the first experience awesome. The first time players use a
  new ability it should be easy to pull off, obviously effective and
  emotionally rewarding"; "don't ... weaken the first version of the ability
  so that the player has a reason to upgrade it"; "the most important 15
  minutes of your game is the first 15 minutes" — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] Water stance onboarding, three steps: (1) obvious value (shield blocks
  break twice as fast, bigger meter flash); (2) "dynamic training": "we wait
  for you to be one-on-one with the shieldman, then the training kicks in,
  clock slows down, we walk you through switching"; (3) anticipation: stances
  are earned by spying on and killing leaders, and progress toward the next
  is celebrated — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] Order of first tools chosen by ease: kunai first "because it's the
  easiest to use and most effective" — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] Players "satisfice": they stick with the first strategy that works,
  especially under pressure with no safe place to experiment; so encourage
  under-used verbs (carrots) rather than nerf over-used ones (sticks) —
  [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] Varied content is the more reliable lever because "players can't avoid
  it": falcons, archetype mixes, enemies with very different attacks, arenas
  with limited mobility, fights beside allies — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] Over-levelling is acceptable as "becoming the Ghost"; "it's okay to be
  a little bit overpowered"; Fishman preferred that to players feeling
  ineffective — [Fishman GDC](https://www.youtube.com/watch?v=dKS2kaI3aXE);
  [Fishman PS Blog](https://blog.playstation.com/2020/11/25/honoring-the-blade-the-lethality-contract-and-combat-balance-in-ghost-of-tsushima/)
- [P] Yōtei: "that's about mastering weapons, becoming more confident, more
  capable"; melee weapons were placed so no one misses them, firearms hidden
  for discovery ("Range weapons are not as core") (Connell) —
  [PS Blog Spoilercast](https://blog.playstation.com/2025/12/19/ghost-of-yotei-spoilercast-interview-the-games-ending-open-world-design-takezo-the-unrivaled-and-much-more/)

### Inferences
- [I] **Resource that pays for skill, not mashing.** One "spirit" meter:
  basic hits give almost nothing (0-2 % each), parry 15 %, perfect parry
  35 %, standoff win 50 %, stealth kill 25 %; heal costs 35 %, a weapon skill
  25-50 %. This directly attacks the 1,542 : 17 ratio: skills become fuel
  from defence. Check: simulate 100 level-3 fights with a basic-only bot and
  assert it can afford under 1 heal per fight; a parrying bot affords 2+.
- [I] Healing on touch: a 0.8-1.0 s heal that enemies respect at levels 1-3
  (Ghost's Lower Intensity rule as the default early, not an option), then
  normal from level 4. Check: no enemy impact during a heal at levels 1-3.
- [I] Gear that changes a verb (Yōtei's "regular parries disabled, perfect
  window wider") reads well on the body and gives build identity; give each
  of 3-4 armour sets one verb-changing perk and show it in silhouette (felt
  coat for stealth, lamellar for guard, light kit for archery).
- [I] **Fifteen-level verb pacing** (one new verb at most every level, the
  first use staged one-on-one, the first version strong):

| Lvl | New verb (first use staged)               | Enemy that teaches it  |
|-----|-------------------------------------------|------------------------|
| 1   | Sabre light, guard, dodge                 | single wolf            |
| 2   | Parry (blue tell)                         | lone raider            |
| 3   | Heavy / guard break, meter flash          | shield raider          |
| 4   | Bow (draw-release), headshot              | raider archer          |
| 5   | Mounted sabre pass                        | boar on open ground    |
| 6   | Stirrup stand (standoff)                  | raider band champion   |
| 7   | Perfect parry, spirit heal upgrade        | raider duellist        |
| 8   | Lance couch and charge                    | ghost rider            |
| 9   | Grass stealth kill, listen                | camp sentries          |
| 10  | Throwing tool (one slot)                  | snow leopard on rocks  |
| 11  | Lance vs stone warrior matchup            | stone warrior          |
| 12  | Chain stealth kill                        | grouped sentries       |
| 13  | Slow-time saddle shot                     | ghost rider pack       |
| 14  | Fury (Ghost Stance analogue)              | mixed raid             |
| 15  | Boss 3 uses every matchup                 | final boss             |

  Check: each verb's tutorial trigger fires only when the player is alone
  with its teaching enemy (no other hostile within 25 m), and the first use
  succeeds for a scripted average bot at least 90 % of the time.

### Gaps
- Resolve costs per technique, max nodes, and gain per action: not found in
  fetched sources (the Fextralife Resolve page 404s).
- Charm of Kagu-Tsuchi's exact widening: not found.
- Yōtei's Spirit numbers: not found.

---

## 5. After launch: Lethal and Lower Intensity, lock-on, Iki Island, PC

### Takeaway
Within two weeks of launch Sucker Punch added Lethal (faster detection,
tighter windows, both sides deadlier) and Lower Intensity Combat (an
accessibility setting that relaxes timing); a year later the Director's Cut
patch added optional lock-on, and Iki Island added shamans that buff nearby
enemies and a horse charge. Lethal in particular hit the fantasy harder than
expected.

### Cited Findings
- [P] Patch 1.05 (27 July 2020): Lethal makes enemy weapons and Jin's katana
  more deadly, enemies more aggressive, detection faster, parry and dodge
  windows tighter — [S] as reported by [Kotaku](https://kotaku.com/ghost-of-tsushima-patch-adds-higher-difficulty-lower-1844519018)
  and the [Gematsu listing](https://gematsu.com/2020/07/ghost-of-tsushima-version-1-05-update-launches-today-adds-lethal-difficulty-and-new-accessibility-options)
  (the official notes page itself refused fetch)
- [P] Lower Intensity Combat (1.05): enemies do not attack while you heal,
  detect you more slowly, some red-glint unblockables become blockable, and
  heavy attacks can interrupt brute combos — [S] [Kotaku](https://kotaku.com/ghost-of-tsushima-patch-adds-higher-difficulty-lower-1844519018)
- [P] Fishman on why Lethal: "something that was not just harder ... felt
  maximally lethal"; it was "an experiment" and succeeded — [Fishman GDC](https://www.youtube.com/watch?v=dKS2kaI3aXE)
- [P] Director's Cut announcement: a patch adds "the option to enable a
  target lock-on during combat" plus alternate controller layouts (Andrew
  Goldfarb, Sucker Punch) — [PS Blog, 1 July 2021](https://blog.playstation.com/2021/07/01/ghost-of-tsushima-directors-cut-arrives-on-ps5-and-ps4-consoles-on-august-20/)
- [S] Lock-on arrived with patch 2.04 (Iki Island); Gameplay > Target Lock,
  off by default; "On" toggles with D-pad up and the right stick switches
  targets; "Swap on Defeat" moves to the next enemy automatically —
  [Game Rant](https://gamerant.com/ghost-of-tsushima-lock-on-how/)
- [S] Reason given in press: players had asked for lock-on since launch; the
  original left-stick system was "a kind of lock-on" — [Push Square, via search summary](https://www.pushsquare.com/news/2021/07/ghost_of_tsushima_free_update_adds_combat_lock-on_option_to_hide_quiver_and_new_legends_mode)
- [S] Iki Island: shamans buff enemies in range (more aggression and resolve)
  while chanting, so kill them first; new spear brutes "near impossible to
  perfectly dodge away from"; multi-weapon enemies test stance switching;
  the horse charge tramples foot enemies but some found it "under utilized";
  others felt Iki's enemies were "mostly just another bunch of Mongols" —
  [review summaries via search](https://www.gamepressure.com/ghost-of-tsushima/shamans-how-to-eliminate/zeee40);
  [Wikipedia](https://en.wikipedia.org/wiki/Ghost_of_Tsushima)
- [P] Iki adds "new techniques, new enemy types", new armour for Jin and his
  horse — [PS Blog, 1 July 2021](https://blog.playstation.com/2021/07/01/ghost-of-tsushima-directors-cut-arrives-on-ps5-and-ps4-consoles-on-august-20/)
- [P] Legends patches show the same levers used again: 2.12 "Increased the
  base assassination speed. Stealth attacks are now faster and quieter";
  2.14 raised Wind Stance stagger damage against spear enemies; 2.18
  "Significantly lowered resolve gains of Black Powder Bombs" —
  [official patch notes](https://www.playstation.com/en-us/games/ghost-of-tsushima/patch-notes/)
- [S] PC (Nixxes, 16 May 2024): no combat-design changes reported;
  Metacritic PS4 83, PS5 87, PC 89; over 13 million sold by September 2024 —
  [Wikipedia](https://en.wikipedia.org/wiki/Ghost_of_Tsushima)

### Inferences
- [I] Ghost's assist and challenge modes move only timing, aggression,
  detection and damage, never enemy HP. For the phone game, ship three
  modes from day one: Gentle (no attacks during heal, windows +40 %, one
  attacker sequence at a time), Normal, Lethal (both sides die in 2-3 hits,
  windows −25 %). Check: one table of per-mode multipliers, and a test that
  enemy HP and guard values are identical across modes.
- [I] Iki's shaman is a clean "priority target" pattern: in the steppe a
  raider drummer or shaman that speeds up nearby attackers' wind-ups by
  15 % while alive gives group fights a decision without a lock-and-key
  immunity.
- [I] Lock-on on touch: optional, a tap on an enemy locks it, a swipe on the
  lock icon cycles in screen space, and "swap on defeat" is the default,
  since a thumb has no free right stick.

### Gaps
- Official 1.05 and 2.04 notes verbatim (playstation.com and Sucker Punch
  pages refused or no longer list them).
- Iki shaman buff values and chant range: not found.
- Any PC-specific combat changes (keyboard parry timing, frame-rate
  dependence of windows): none found.

---

## 6. Ghost of Yōtei (October 2025): weapons for stances, disarm, wolf, ranged, duels, enemies, reception

### Takeaway
Yōtei replaced stances with five melee weapons that each counter enemy types,
added two-way disarming and throwing picked-up weapons, a summonable wolf,
firearms, and enemies with longer combos; reviewers mostly called the combat
deeper than Tsushima's but iterative, and some faulted the enemy AI and
repetition. Metacritic 86.

### Cited Findings
Weapons and matchups
- [S] Melee: katana, dual katana, yari, kusarigama, ōdachi; ranged: two bows,
  tanegashima (matchlock rifle), tanzutsu (matchlock pistol); the stance
  system became a "weapon counter system" — [Wikipedia, Yōtei](https://en.wikipedia.org/wiki/Ghost_of_Y%C5%8Dtei)
  (Wikipedia lists the bows as hankyu and yumi; Wccftech calls the yumi the
  shortbow and the hankyu the longbow, which reverses the usual meaning of
  hankyu, "half bow"; treat bow naming as unsettled.)
- [S] Matchups reported by reviewers: dual katana good against yari; ōdachi
  has an edge on brutes — [Inverse](https://www.inverse.com/gaming/ghost-of-yotei-review);
  katana "always best to use against other katana wielders", yari breaks the
  guard of dual-weapon users — [TheSixthAxis](https://www.thesixthaxis.com/2025/09/25/ghost-of-yotei-review/);
  kusarigama "a perfect crowd control tool" — [GamingBolt](https://gamingbolt.com/ghost-of-yoteis-combat-takes-everything-tsushima-did-and-perfects-it)
- [S] Every weapon works against every enemy; some are "better suited" —
  [TheSixthAxis](https://www.thesixthaxis.com/2025/09/25/ghost-of-yotei-review/);
  GamingBolt advises against switching "simply based on stagger damage"
- [S] Each weapon has its own skill tree and is taught by a master in a
  region — [Wccftech](https://wccftech.com/review/ghost-of-yotei-exploring-the-price-of-vengeance-in-17th-century-ezo/amp/);
  five-branch skill tree overall (Core, Melee, Onryō, Revenge, Wolf), points
  from Altars of Reflection — [Notebookcheck](https://www.notebookcheck.net/Ghost-of-Yotei-vs-Ghost-of-Tsushima-What-s-new-in-combat-exploration-and-progression.1056156.0.html);
  [Wccftech](https://wccftech.com/review/ghost-of-yotei-exploring-the-price-of-vengeance-in-17th-century-ezo/amp/)
- [P] Connell: "the hand to hand weapons were a great source of pleasure for
  players"; "the lethal precision ... is sort of dead center of the
  experience" — [PS Blog Spoilercast](https://blog.playstation.com/2025/12/19/ghost-of-yotei-spoilercast-interview-the-games-ending-open-world-design-takezo-the-unrivaled-and-much-more/)
- [S] Combat designed to feel like "a classic samurai movie" (The Verge, July
  2025, as cited) — [Wikipedia, Yōtei](https://en.wikipedia.org/wiki/Ghost_of_Y%C5%8Dtei)

Disarm, Howl, enemies
- [S] Disarming attacks can make Atsu or enemies drop weapons; dropped
  weapons can be picked up and thrown — [Wikipedia, Yōtei](https://en.wikipedia.org/wiki/Ghost_of_Y%C5%8Dtei);
  enemies disarming you is easy to miss and "very important" —
  [GamingBolt](https://gamingbolt.com/ghost-of-yoteis-combat-takes-everything-tsushima-did-and-perfects-it)
- [S] Onryō's Howl: after five consecutive kills without taking damage, one
  non-boss foe drops his weapon and kneels; the Ghost Stance upgrade affects
  several nearby enemies after eight kills — [Wccftech](https://wccftech.com/review/ghost-of-yotei-exploring-the-price-of-vengeance-in-17th-century-ezo/amp/)
- [S] Basic enemies now use multi-hit strings to parry hit by hit (in
  Tsushima mostly bosses did); enemies flank "from all directions", set
  traps, try to trip the horse; regular troops switch weapons mid-fight —
  [GamingBolt](https://gamingbolt.com/ghost-of-yoteis-combat-takes-everything-tsushima-did-and-perfects-it);
  enemies "can chain quick combos that remove large chunks of health" while
  common foes have low health — [Wccftech](https://wccftech.com/review/ghost-of-yotei-exploring-the-price-of-vengeance-in-17th-century-ezo/amp/)
- [P] Small encounter types came from "how would people operate in this
  place?"; "That smoke bomb guy might have been one of the very first ones"
  (Nate Fox) — [PS Blog Spoilercast](https://blog.playstation.com/2025/12/19/ghost-of-yotei-spoilercast-interview-the-games-ending-open-world-design-takezo-the-unrivaled-and-much-more/)

Wolf, ranged, stealth
- [S] The wolf is built by freeing wolves from dens and trappers; it can save
  Atsu from execution, be called near outposts, join assassinations and
  standoffs — [Wccftech](https://wccftech.com/review/ghost-of-yotei-exploring-the-price-of-vengeance-in-17th-century-ezo/amp/);
  "one of Yotei's biggest new highlights" — [Inverse](https://www.inverse.com/gaming/ghost-of-yotei-review)
- [S] New tools: kunai, bombs, blinding powder, matchlock pistol alongside
  the bows and rifle; weapon oils for elemental damage — [Notebookcheck](https://www.notebookcheck.net/Ghost-of-Yotei-vs-Ghost-of-Tsushima-What-s-new-in-combat-exploration-and-progression.1056156.0.html);
  firecrackers removed, thrown sake bottles distract or stun —
  [Wccftech](https://wccftech.com/review/ghost-of-yotei-exploring-the-price-of-vengeance-in-17th-century-ezo/amp/)
- [S] Lighter emphasis on stealth than Tsushima, per a review in search
  results (source page not opened) — see Gaps
- [P] Post-launch: New Game Plus (patch 1.100.000, 24 Nov 2025) adds "new
  harder difficulty options" and another upgrade tier for armour and weapons
  — [PS Blog, Andrew Goldfarb](https://blog.playstation.com/2025/11/19/new-game-plus-comes-to-ghost-of-yotei-november-24/);
  [S] Legends co-op (10 March 2026); Complete Edition with Echoes of
  Sekigahara and the rogue-like "Most Wanted" (1 October 2026); no PC
  release planned per a March 2026 report — [Wikipedia, Yōtei](https://en.wikipedia.org/wiki/Ghost_of_Y%C5%8Dtei)

Reception (combat)
- [S] Metacritic 86 (138 reviews); OpenCritic 94 % recommend; GameSpot
  praised "fantastic combat", Eurogamer "great swordplay" but a "dated open
  world"; about 3.3 million sold by 2 November 2025 —
  [Wikipedia, Yōtei](https://en.wikipedia.org/wiki/Ghost_of_Y%C5%8Dtei)
- [S] For: "much deeper than its predecessor" — [TheSixthAxis, 9/10](https://www.thesixthaxis.com/2025/09/25/ghost-of-yotei-review/);
  "takes everything Tsushima did, and perfects it" — [GamingBolt](https://gamingbolt.com/ghost-of-yoteis-combat-takes-everything-tsushima-did-and-perfects-it)
- [S] Against or mixed: "a small step forward, rather than a leap"; inputs
  "surprisingly simple"; battles "blend together after a few dozen hours" —
  [Inverse, 8/10](https://www.inverse.com/gaming/ghost-of-yotei-review);
  "only iterative changes in some places" — [TechRadar](https://www.techradar.com/gaming/ghost-of-yotei-review);
  enemies "sloppy" — [GamingBolt](https://gamingbolt.com/ghost-of-yoteis-combat-takes-everything-tsushima-did-and-perfects-it);
  the Saito parry-only phase — [Wccftech](https://wccftech.com/review/ghost-of-yotei-exploring-the-price-of-vengeance-in-17th-century-ezo/amp/)

### Inferences
- [I] Yōtei's shift from stances to weapons makes the matchup visible on the
  body (you see a spear vs a sword) and gives each matchup its own move set,
  but it costs switching speed and adds inputs. On a phone, weapon swap must
  be one tap or a swipe, usable mid-combo, with no animation lock over
  150 ms. Check: measure swap-to-first-active-frame time per weapon pair.
- [I] **Steppe matchups (Ghost rule: 2× guard break with the right weapon,
  same HP damage, never immunity)**:

| Enemy          | Best answer        | Why (grounded)                       |
|----------------|--------------------|--------------------------------------|
| Wolf pack      | Sabre              | fast low cuts, circling foes         |
| Boar           | Lance (set)        | its charge runs onto the point       |
| Raider sabre   | Sabre (parry)      | duel of like weapons                 |
| Raider shield  | Lance / heavy      | reach and weight break the guard     |
| Snow leopard   | Bow, then sabre    | it holds high rocks, then pounces    |
| Stone warrior  | Lance charge       | mass breaks stone; sabre sparks      |
| Ghost rider    | Bow from saddle    | outruns melee, shot at range         |

  Check: time-to-break-guard with the matched weapon is at most 0.5× the
  unmatched time for every row, and every unmatched weapon can still win.
- [I] Disarm on touch: a raider's heavy can knock the sabre away (red tell),
  leaving 3 s with bow or fists to pick it up; the player's perfect parry on a
  raider can disarm him and the dropped weapon becomes a throwable. Keep
  disarm off at levels 1-4.
- [I] Yōtei's "five kills without damage" Howl is a clean streak reward that
  pays for skilled play; a steppe "fury" at five clean kills is a cheap,
  checkable counter to one-button play (streak resets on any damage).
- [I] Companion: a summoned animal ally (a golden eagle fits the steppe and
  is not a wolf copy) that pins one enemy for 3 s, at most once per fight,
  answers the "five wolves at once" problem without lowering wolf counts.

### Gaps
- A primary account of Yōtei's weapon-counter rules (which weapon counters
  which enemy, and by how much) was not found; the State of Play deep dive
  (July 2025) video was age-gated to automated download, and the matchup list
  above comes only from reviews.
- The claim that weapon switching in combat is less smooth than Tsushima's
  stance switching appeared in a search summary of reviews, but I could not
  open the review to confirm it.
- Yōtei's parry and dodge windows, glint colours beyond blue and red, and
  standoff changes: not found.
- IGN, GameSpot and Eurogamer reviews refused fetch; their combat comments
  are known only from Wikipedia's quotes.

---

## 7. For touch on a phone: windows, tells through grass and night, attacker limits, a steppe opening, matchups, verb pacing

### Takeaway
Ghost's own levers transfer almost directly to a thumb game: one wind-up per
merged sequence with distinct impact times, a parry that cannot be mashed and
buys a clean window, difficulty that never inflates HP, matchups that double
guard damage instead of locking enemies, one tool on one button, and an
opening standoff that removes complexity so the strike can be fast. Ghost
published no frame windows, so every number below is an [I] starting value
for tuning, chosen to be bot-checkable.

### Cited Findings
- [P] 300 ms simple reaction; under 250 ms player fast attacks; follow-ups
  may be fast; enemies track instantly — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] Reaction slows with more possible attackers, more distinct wind-ups and
  more player options — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] Windows tighten on Lethal; armour and charms relax them; the Lower
  Intensity option turns some red unblockables blockable —
  [Fishman PS Blog](https://blog.playstation.com/2020/11/25/honoring-the-blade-the-lethality-contract-and-combat-balance-in-ghost-of-tsushima/);
  [Kotaku](https://kotaku.com/ghost-of-tsushima-patch-adds-higher-difficulty-lower-1844519018)
- [P] Archers made an audio cue; other enemies duck to amplify it —
  [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] Sparks vs blood was hard to read at speed — [Fishman GDC](https://www.youtube.com/watch?v=dKS2kaI3aXE)
- [P] Dynamic training waits until the player is one-on-one with the
  teaching enemy, then slows time — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)
- [P] Chorded tool input cut tool use; one tool on one button raised it
  30-40 % — [Zimmerman GDC](https://www.youtube.com/watch?v=1ih5BxnJu2I)

### Inferences
Timing windows widened for touch (all [I])
- [I] Judge every timed input by the browser event's own `timeStamp`
  (`pointerdown`, `pointerup`), compared with the simulation time of the
  enemy's impact, not by the frame on which the game noticed it. This
  removes up to one frame of polling error plus main-thread jank from the
  window. Then add a fixed touch allowance.

| Window (ms before impact) | Desktop | Phone | Lethal |
|---------------------------|---------|-------|--------|
| Parry (blue)              | 180     | 240   | 0.75x  |
| Perfect parry             | 80      | 110   | 0.75x  |
| Dodge i-frames start      | 2 fr    | 1 fr  | same   |
| Perfect dodge             | 120     | 160   | 0.75x  |
| Archer cue to impact      | 700     | 900   | 600    |
| Standoff release after go | 280     | 350   | 220    |

  Check: inject synthetic pointer events at known offsets around each impact
  in a headless run; the boundary offsets must succeed and offsets 20 ms
  outside must fail, on both input profiles.

Tells that read through 1.2 m grass and at night
- [I] Ghost's glint sits on the weapon, which for a standing raider is above
  1.2 m grass, but a wolf's head (about 0.8 m) and a boar are below it. Rule:
  every tell must have at least one element whose world height is above the
  local grass height + 0.2 m, or draw over grass. For low animals the tell
  is a body action that rises: a wolf's rear-and-crouch, hackles
  particle above the grass line, a grass-parting wave travelling ahead of a
  charge. Check: for each enemy's tell keyframe, sample the tell marker's
  world Y against the grass height map; fail if below.
- [I] Night: tells use emissive colour and sound, and Ghost's "others react"
  trick: when a raider winds up a red attack, his neighbours step back.
  Group reactions are large silhouettes and survive darkness better than a
  small glint.
- [I] Separate "hurt" from "unstoppable" in three channels (Ghost's
  admitted sparks-vs-blood weakness).

Attacker limits by level (expressed as impact gaps, section 1)

| Levels | Merged sequences | Min gap between foes' impacts |
|--------|------------------|-------------------------------|
| 1-3    | 1                | 900 ms                        |
| 4-8    | 2                | 650 ms                        |
| 9-12   | 3                | 450 ms                        |
| 13-15  | 3 + archers      | 400 ms                        |

- [I] Five level-1 wolves can stay, but only one may be in a bite sequence at
  a time; the others circle and growl (pack theatre). Check: in a level-1
  five-wolf fight, log bite impacts; no two wolves' impacts within 900 ms;
  the perfect-play bot from section 1 ends at full HP.

A staged one-on-one opening for a steppe rider (original)
- [I] The "stirrup stand" (section 2): halt, rise, hold, read feints, release
  on commit; win kills the champion and the next two come one at a time,
  each commit faster. It suits one thumb (hold-release on one big button),
  the steppe (long sightlines, a mounted champion, wind in the grass), and
  wolves (the pack leader's stare-down; win scatters the pack for 4-6 s).

Weapon-against-enemy matchups that make the player switch
- [I] Use Ghost's rule, not Yōtei's stronger version: matched weapon breaks
  guard 2× faster, same HP damage, every weapon can still win; show the
  match with a bigger guard-meter flash. See the table in section 6.

Pacing new verbs across fifteen levels
- [I] One verb per level at most, its first use staged one-on-one with its
  teaching enemy and strong from the start; the best verbs (parry, stirrup
  stand, lance charge) by level 8, not saved for the end (Zimmerman: the
  first 15 minutes and first hour matter most). See the table in section 4.
- [I] Telemetry targets: basic attacks under 65 % of player attacks by
  level 5; tool use above 5 %; at least one parry per fight in 80 % of fights
  after level 2. If a target misses, make the under-used verb easier or
  clearer (carrot), never weaken the basic attack (stick).

### Gaps
- No Sucker Punch frame data exists to calibrate the table above; the numbers
  are starting points only.
- No study found on mobile browser touch latency for action-game timing
  windows specifically; the allowance above is an inference.
