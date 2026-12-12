# Process techniques that raise the ceiling of agent-built games

Scope: process only (harness, review, scope, human taste, budgets). Rendering,
character and UI craft are covered elsewhere. Date of research: 2026-12-12.
Labels used: [MEASURED] = numbers reported from a run or benchmark;
[SELF-REPORTED] = builder's own claim, unverified; [OPINION] = practitioner
view; [OLDER] = before 2026. Items marked "not re-fetched" are well-known
sources cited from prior knowledge, not re-read in this session; the report
writer should treat their exact wording as unverified.

## 1. Long-running autonomous work: how multi-hour and multi-day runs are structured

### Takeaway
The best-documented harnesses all split the work into three roles (a
planner that writes an ambitious spec, a generator that builds one slice at a
time, and a separate evaluator that drives the running app and can fail the
work against hard thresholds). They keep state in files and git, not in the
context window. Every part of the harness stands for something the model
can't yet do alone, and those assumptions should be tested again with each
new model.

### Cited Findings
- Anthropic, "Harness design for long-running apps" (Prithvi Rajasekaran,
  24 Mar 2026). Planner, generator and evaluator, inspired by GANs. The
  planner turns a 1 to 4 sentence prompt into a product spec and stays
  high-level on technical design "so early errors don't cascade". Without
  it "the generator under-scoped and built less feature-rich apps". The
  planner is called essential —
  [Anthropic](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- Same post, "sprint contracts": before each sprint the generator and the
  evaluator agree what "done" means and how it will be tested. They talk
  through files. Sprint 3 alone had 27 criteria. Each grading criterion
  (product depth, functionality, visual design, code quality) has a hard
  threshold, and failing any one fails the sprint —
  [Anthropic](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- Same post, [MEASURED, single runs]. Retro game maker (level editor, sprite
  editor, entity behaviours, play mode): solo run 20 min / $9, with the
  core feature broken (entities did not respond to input). Full harness
  6 hr / $200, a 16-feature spec over ten sprints, playable but with rough
  physics and an unjumpable wall in an AI-built level. Quality difference
  "immediately apparent" at over 20x the cost —
  [Anthropic](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- Same post, [MEASURED]. Simplified harness on Opus 4.6 (browser DAW):
  planner 4.7 min / $0.46; build rounds of 2h07 / $71, 1h02 / $37 and
  11 min / $5.9; QA rounds of 7 to 10 min / $3 to $4 each. Total 3h50 /
  $124.70. Sprints were removed and QA ran once at the end, yet QA still
  caught real gaps (clips that could not move, recording missing) —
  [Anthropic](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- Same post, what is load-bearing. Context resets were needed for Sonnet
  4.5 ("context anxiety", wrapping up early) and dropped for Opus 4.5+ in
  favour of compaction. The evaluator "is worth its cost only when the task
  sits beyond what the model does reliably alone". Method: remove one
  component at a time, not a radical cut —
  [Anthropic](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- Anthropic, "Effective harnesses for long-running agents" (Justin Young,
  26 Nov 2025) [OLDER]. An initializer agent writes `init.sh`,
  `claude-progress.txt`, a first git commit and a JSON feature list (200+
  features for a claude.ai clone, all starting as failing). Coding agents
  may only flip a `passes` field, and editing or removing tests is
  "unacceptable". JSON was chosen because the model is less likely to
  overwrite it than Markdown —
  [Anthropic](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)
- Same post, failure modes: "one-shotting" (building too much, running out
  of context mid-feature) and "premature completion" (a later session sees
  progress and declares the job done). The cures are one feature per
  session, and starting each session with git log, the progress file and
  `init.sh` plus a basic end-to-end test, so bugs the last session left
  behind are caught before new work starts —
  [Anthropic](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)
- Anthropic, "Building a C compiler with parallel Claudes" (Nicholas
  Carlini, 5 Feb 2026) [MEASURED]. 16 Opus 4.6 agents, about 2,000
  sessions over two weeks, about 2B input and 140M output tokens, "just
  under $20,000", about 100k lines. A bash loop relaunches each agent in a
  fresh container. Tasks are claimed with lock files in git, and there is
  no orchestrator —
  [Anthropic](https://www.anthropic.com/engineering/building-c-compiler)
- Same post: "the task verifier is nearly perfect, otherwise Claude will
  solve the wrong problem." On time blindness, Claude "will happily spend
  hours running tests instead of making progress", so the harness offers a
  `--fast` deterministic 1% / 10% sample. To limit context pollution it
  prints only a few lines, logs to files, and puts ERROR plus the reason on
  one line so grep finds it —
  [Anthropic](https://www.anthropic.com/engineering/building-c-compiler)
- Same post: late in the project new features often broke old ones. The
  fix was CI with stricter enforcement so commits could not break existing
  tests. Specialised agents handled dedup, performance, code-quality
  critique and docs. The author warns that passing tests can be mistaken
  for finished work —
  [Anthropic](https://www.anthropic.com/engineering/building-c-compiler)
- OpenAI, "Harness engineering" (Ryan Lopopolo, 11 Feb 2026)
  [SELF-REPORTED]. About 1M lines and about 1,500 PRs in five months by 3
  to 7 engineers, with no hand-written code. Single Codex runs often take
  6+ hours. A single large instruction file failed: it "crowded out
  context", went stale, and couldn't be checked. AGENTS.md is now about 100
  lines and serves as a table of contents into a `docs/` system of record
  (plans with progress logs, specs, quality grades), with CI linting that
  the docs are fresh —
  [OpenAI](https://openai.com/index/harness-engineering/)
- Same post: Codex copies whatever patterns exist, including bad ones, so
  the code drifts. Engineers spent "every Friday, about 20% of the week"
  cleaning up AI slop until recurring background "garbage collection" and
  "doc-gardening" agents took over, opening small refactor PRs that are
  reviewed in under a minute. A quality document grades each domain and
  layer over time. The app is made legible through Chrome DevTools, per-
  worktree logs, metrics and traces, and video recording of repro and fix —
  [OpenAI](https://openai.com/index/harness-engineering/)
- Cursor, "Scaling long-running autonomous coding" (Wilson Lin, Jan 2026).
  Flat peer agents "churned" without progress. Planners (recursive
  sub-planners), workers who don't know the wider system, and a judge at
  the end of each cycle that decides whether to continue, with each
  iteration starting fresh against drift and tunnel vision —
  [Cursor](https://cursor.com/blog/scaling-agents);
  [Simon Willison summary](https://simonwillison.net/2026/jan/19/scaling-long-running-autonomous-coding).
  A later Cursor post says the executor role was overloaded and split
  further — [Cursor](https://cursor.com/blog/self-driving-codebases)
- Anthropic, "How we built our multi-agent research system" (June 2025)
  [OLDER, not re-fetched]. An Opus lead with Sonnet subagents beat
  single-agent Opus by 90.2% on an internal research eval. Multi-agent
  runs use about 15x the tokens of chat, and token spend explained most of
  the performance variance. Multi-agent is best for broad parallel work and
  worse for tightly coupled work such as most coding —
  [Anthropic](https://www.anthropic.com/engineering/multi-agent-research-system)
- Role-team structures for games. Spell Cascade used six named Claude Code
  Teams roles with blocked-by dependencies and files each agent must not
  touch, and closed 9 of 17 tasks in one session. Void Balls ran eight
  parallel agents, each owning a domain, to a first playable in 10 days
  (about 29k lines of C#, 88 test files) [SELF-REPORTED] —
  [nativefirst.ai roundup, 12 Nov 2026](https://nativefirst.ai/blog/agent-built-games-2026/)

### Inferences
- For a 60k-line existing codebase the "initializer" step becomes a
  re-baselining step: write one machine-readable acceptance file (JSON) per
  zone feature or room. Each entry holds test steps, the evidence required
  (still, clip, telemetry number) and a `passes` flag that only the
  evaluator may flip. The generator may not edit the criteria.
- Sprint contracts are the missing link between a 56-criterion review and
  the build. The review grades after the fact, while a contract agrees the
  bar and the evidence before work starts. Write contracts per slice, not
  per criterion.
- Fable 5.2 is newer than the models these harnesses were tuned on. By
  Anthropic's own rule, re-test whether sprints, resets and the evaluator
  are still load-bearing. The evaluator almost certainly is, because
  9.5/10 game quality sits far beyond what the model does reliably alone,
  which is exactly where Anthropic says the evaluator pays.
- Keep CLAUDE.md as a roughly 100-line map. Put plans, progress logs,
  quality grades per room and system, and an art and feel bible in docs/,
  and lint them for staleness.

### Gaps
- No published harness was found that ran for days specifically on a 3D
  game at this scale. The closest are Anthropic's retro game maker
  (6 hr, 2D, an editor more than a game) and Saltline (8 hr, one FPS
  level).
- No source compares role-team setups against a single generator plus an
  evaluator on game quality with blind scoring.

## 2. Self-critique that actually works

### Takeaway
Self-review is lenient. What works is a separate evaluator that can only
judge and never build, that drives the live build (it does not read code),
whose bar is set with few-shot examples scored by a human, and that has
hard pass/fail thresholds. Vision models now catch about 80% of obvious
glitches in stills and clips. They are weak on clipping, body poses,
pinpointing a moment in time, and anything to do with feel.

### Cited Findings
- "Agents confidently praise their own mediocre work, especially on
  subjective tasks like design. A separate, tuned evaluator is far more
  tractable than making a generator self-critical." —
  [Anthropic, Mar 2026](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- Out of the box "Claude was a weak QA agent": it found real issues, then
  "talked itself into approving them", and tested superficially. The
  author tuned the QA prompt over several rounds by comparing its logs with
  his own judgement. Even after tuning it "still tested superficially and
  missed bugs in deeply nested features." —
  [Anthropic](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- The frontend evaluator was calibrated "with few-shot examples containing
  detailed score breakdowns to reduce score drift". Design and originality
  carried more weight than craft and functionality because Claude already
  does those by default. Penalising generic "AI slop" pushed it to take
  aesthetic risks. "The wording of the criteria noticeably shaped the
  visual style." Scores rose over 5 to 15 iterations, then plateaued, and
  runs took up to 4 hours. At iteration 10 the generator chose to pivot
  (to a 3D gallery) rather than refine —
  [Anthropic](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- Driving the app as a user "dramatically improved performance" compared
  with unit tests or curl checks. The vision and browser tools still miss
  some things (native alert modals) —
  [Anthropic, Nov 2025](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)
- VideoGameQA-Bench (Taesiri et al., Sony and U. Alberta, NeurIPS 2025
  D&B, revised Dec 2025) [MEASURED; figures from search snippet, unverified
  against PDF]. Frontier models score about 82.8% on image glitch detection
  and about 78.1% on video. They struggle with body-configuration glitches,
  intricate clipping, common-sense cases and pinpointing when a glitch
  happens. v1 reported useful bug reports for up to 50% of real glitches,
  and a secondary source cites 45.2% best visual-regression accuracy —
  [arXiv 2505.15952](https://arxiv.org/html/2505.15952v2)
- Self-preference bias in LLM judges. Rubric-based grading shows a
  systematic preference for the judge's own outputs or its model family's
  "even when rubrics are entirely objective" —
  [arXiv 2604.06996, 2026](https://arxiv.org/pdf/2604.06996). Counterpoint:
  much of the apparent bias disappears once judge accuracy and severity are
  controlled —
  [arXiv 2601.22548, 2026](https://arxiv.org/pdf/2601.22548);
  [EMNLP Findings 2026](https://aclanthology.org/2026.findings-emnlp.1571.pdf).
  Long chain-of-thought before the verdict reduces the harmful bias —
  [arXiv 2504.03846](https://arxiv.org/html/2504.03846v3). (Read via
  snippets only.)
- A vision judge that compares screenshots of generated game content with
  reference evidence and task rubrics is used in game-generation research —
  [GameAnything, arXiv 2611.29238](https://arxiv.org/pdf/2611.29238)
  (snippet only)
- Persona playtest agents (wilds.ai, Nov to Dec 2026) [MEASURED, small
  n]. 24 simulated players built from Steam, App Store, Reddit and HN
  writing, each with a HEXACO profile and a diary, played the live browser
  game: 2,715 presses, 756 screenshots, 9.1 browser-hours. They found 8
  real problems (wrong price charged, a phone fight pushing HP off screen,
  a crash). Mean "fun" 4.2/10, and 20 of 24 named a moment they would quit.
  The post says AI "cannot show whether people enjoy the game" —
  [wilds.ai](https://wilds.ai/blog/ai-playtesting)
- In one game build the model wrote, unprompted, a bot that played all 12
  stages in a headless browser and checked screenshots. Saltline spent
  about 165 tokens read per token written, mostly on checking work
  (8 hr, about $550, about 445M tokens in) [SELF-REPORTED] —
  [nativefirst.ai](https://nativefirst.ai/blog/agent-built-games-2026/)
- An open-source toolkit runs many screenshot-driven AI playtesters in
  parallel headless sessions, each with its own goal, then merges their
  reports into grouped findings —
  [Preponderous playtester](https://github.com/Preponderous-Software/playtester)
- Claude Code best practices (Anthropic, 2025) [OLDER, not re-fetched].
  Give Claude a visual target (mock or screenshot) and have it compare its
  screenshot and iterate. Results improve markedly after 2 to 3 rounds.
  Have one Claude write and a separate Claude (fresh context) review —
  [Anthropic](https://www.anthropic.com/engineering/claude-code-best-practices)

### Inferences
- The two V1 reviewers are probably Claude-family models with the same
  blind spots as the builder. Score inflation or compression around 6 to 7
  is what the bias literature and Anthropic's QA experience predict.
  Calibrate them. Have the owner score 10 to 20 stills and clips (V1, a
  sibling zone, and shipped reference games), then put those scores in the
  evaluator prompt as few-shot anchors, the way Anthropic did.
- Anchor the scale to shipped games, not to the rubric. "9" should mean
  "holds up side by side with a reference frame or clip from named shipped
  games, at the same framing and time of day". Have the evaluator view
  pairs (ours versus reference) and say which is better and why. Pairwise
  comparison is harder to inflate than absolute scoring.
- Separate the "find problems" pass from the "score" pass. The finder is
  rewarded for the number of defects found, with evidence (frame, time,
  position). The scorer only gets the defect list and the media. This
  counters the "talked itself into approving" failure.
- Re-weight the rubric, as Anthropic did for design versus craft. Weight
  heavily the criteria the model is bad at by default (originality,
  composition, feel, readability in motion). Fold the criteria it already
  passes into a single gate.

### Gaps
- No published measure of how well vision-model scores of game stills
  track human quality scores at the 7 to 9.5 range. Benchmarks measure
  glitch detection, not excellence.
- No source shows a calibrated game-quality evaluator moving a game from
  7 to 9. Anthropic's evaluator gains were on functionality and web
  design.

## 3. Why plateaus happen and what fixes each cause

### Takeaway
Agent-built games plateau because the loop optimises what it can check
(reachability, checklists, feature count). It doesn't optimise the
qualities that make a 9: depth in one place, feel, coherence, and the
absence of rough edges everywhere. Each cause has a known process fix.

### Cited Findings
- Breadth over depth and unverified "done". The generator one-shots and a
  later session declares victory. Fix: a feature list only the verifier can
  flip, and one feature per session —
  [Anthropic, Nov 2025](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)
- Checklist-driven process doesn't buy quality. In Claude Code Game
  Studios' own README test, four builds came from one brief at different
  rigor levels. `minimal` wrote 1 design doc, `standard` wrote 30. Two
  blind reviewers plus a human playtest ranked `standard` last. The 29
  extra docs "bought traceability, not a better game" (maintainer's
  claim, one brief) —
  [DevelopersDigest, 31 Oct 2026](https://www.developersdigest.tech/blog/claude-code-game-studios-49-agents-rigor-analysis-2026).
  The 49-agent hierarchy "can't actually stop you from committing bad
  code" — [Starlog](https://starlog.is/articles/ai-agents/donchitos-claude-code-game-studios)
- Regressions. In the C compiler project new features broke old ones late
  on, fixed by CI that blocks breaking commits —
  [Anthropic](https://www.anthropic.com/engineering/building-c-compiler).
  Codex Mortis (Steam 1.0, 97 Very Positive reviews): human testers found
  about 100 bugs, many from duplicated code paths where the agent patched
  one copy only. The codebase outgrew the agent's context and was rebuilt
  on ECS. "Good programmer, poor architect." [SELF-REPORTED] —
  [nativefirst.ai](https://nativefirst.ai/blog/agent-built-games-2026/)
- Drift and slop pile up because agents copy existing patterns. Fix:
  golden principles as lints whose error messages carry the fix, plus
  recurring garbage-collection agents —
  [OpenAI](https://openai.com/index/harness-engineering/)
- Context loss across sessions. Code contradicted systems built in earlier
  sessions; "don't try to have Claude understand your entire game in one
  conversation" [OPINION] —
  [daily.dev retrospective](https://daily.dev/posts/gamedev-with-claude-code---a-retrospective-olah9ofly);
  fresh sessions for new features worked better than one long one —
  [nativefirst.ai on Capybaras Delivering Food](https://nativefirst.ai/blog/agent-built-games-2026/)
- Tests prove reach, not feel. An agent "cannot judge feel"; a capture is
  one frame, and feel lives between frames. It "tests the situations it
  thinks to try". Headless runs skip the renderer and miss GPU and driver
  failures —
  [Orellana, DEV, Oct 2026](https://dev.to/orellanaed/ai-playtesting-for-godot-an-agent-can-check-that-your-game-works-not-that-it-is-fun-58gd)
- Wrong verifier, wrong problem: "the task verifier is nearly perfect,
  otherwise Claude will solve the wrong problem" —
  [Anthropic](https://www.anthropic.com/engineering/building-c-compiler)
- The evaluator plateau itself. Frontend scores "improved over iterations
  before plateauing" —
  [Anthropic](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- Shader and visual debugging: Claude "can reason about it but can't see
  what's on screen" (no screenshot loop in that setup) [OPINION] —
  [daily.dev retrospective](https://daily.dev/posts/gamedev-with-claude-code---a-retrospective-olah9ofly)
- No human-feel signal. Among published agent-built games, writing the
  player brief, locking the look and judging fun "stayed human in every
  build that published its process" —
  [nativefirst.ai](https://nativefirst.ai/blog/agent-built-games-2026/)

### Inferences
- Sibling zones that plateau near 7 after 2 to 3 plan-build-review rounds
  fit the "evaluator plateau" pattern. Each round fixes the cited defects,
  but the reviewer's bar and blind spots stay fixed, so the score
  converges to the reviewer's ceiling rather than the game's. Raising the
  ceiling takes a new signal (human anchors, reference pairs, motion
  evidence, telemetry), not another round of the same loop.
- A 56-criterion rubric scored evenly rewards raising all criteria a
  little. A 9.5 game is mostly the absence of any weak criterion that
  players notice, plus a few signature moments. Use hard thresholds
  (min-gate) rather than averages, as Anthropic's sprint grading did.
- A 60k-line codebase from many sessions will have Codex-Mortis-style
  duplicate paths. Run a dedup and architecture agent before V2 feature
  work, and CI that blocks regressions in bot, media and perf checks.

### Gaps
- No quantitative study of why agent-built games plateau. The causes above
  come from practitioner reports and adjacent (non-game) harness work.

## 4. Feel and motion: evaluating what a still cannot show

### Takeaway
Feel must be turned into numbers and time series that an agent can read,
because vision models are weak at judging motion. That means per-tick state
logs, deterministic input replays, input-to-response latency, frame strips
and contact sheets, idle-motion checks, and play telemetry. Final feel
calls need a human on the target device.

### Cited Findings
- Per-tick state reads (position, velocity every physics tick) turn "a
  visual impression into a measurable result". Use a fixed fps and seed so
  the same input gives the same run, and replay recorded human input by
  physics tick. Track frame time, draw calls and node counts during play —
  [Orellana, DEV, Oct 2026](https://dev.to/orellanaed/ai-playtesting-for-godot-an-agent-can-check-that-your-game-works-not-that-it-is-fun-58gd)
- Video models struggle to pinpoint when a glitch happens in a clip, and
  with body-pose glitches —
  [VideoGameQA-Bench](https://arxiv.org/html/2505.15952v2)
- Codex records video of a bug repro and of the fix as part of its
  validation loop. A per-worktree observability stack makes timing claims
  (startup time, span duration) testable by the agent —
  [OpenAI](https://openai.com/index/harness-engineering/)
- Interview study of commercial game AI engineers: testing agent behaviour
  is a major pain point, and they often judge by whether it "felt fun to
  play against" [OLDER, 2020] — [arXiv 2009.00541](https://arxiv.org/pdf/2009.00541)
- Phone feel panels in agent-built games. Playtest-only slider panels sit
  behind a URL flag (`?playtest=1`, a FEEL tab). Values persist per device
  in localStorage and have a "Copy values" button to send back to the
  agent. Sliders write into a shared tuning object read every frame.
  Another variant logs each drag, save and revert as a debug event and puts
  the live tuning in the playtest header —
  [PR: feel panel](https://github.com/Elijahbonds/Final-Evolution-Lab-2026-05-12_23-15-57/pull/390);
  [PR: tuning god mode, playtest-and-tune skill](https://github.com/urostripunovic/ecs-ddd-ac-experiement/pull/4)
- Keep all feel values in one file so tuning is a one-line change
  [OPINION] — [gamesbyai.win](https://gamesbyai.win/guides/game-feel-with-ai/)
- Game-industry telemetry. Bungie's Halo 3 lab recorded where players
  died and turned it into heatmaps to rebalance maps [OLDER, 2007, not
  re-fetched] — [Wired](https://www.wired.com/2007/08/ff-halo/).
  Juice as a deliberate pass (tweening, screenshake, particles, sound on
  every action) — "Juice it or lose it", Jonasson and Purho, 2012 [OLDER,
  not re-fetched] — [YouTube](https://www.youtube.com/watch?v=Fy0aCDmgnxg);
  "The Art of Screenshake", Nijman, 2013 [OLDER, not re-fetched] —
  [YouTube](https://www.youtube.com/watch?v=AJdEqssNZ-U)

### Inferences
- Concrete feel evidence an agent can produce headlessly for this game:
  (a) input-to-visible-response latency, timed from synthetic touch event
  to the first frame with pose or camera change, per action (mount, gallop,
  eagle release); (b) per-tick traces of horse speed, camera distance and
  FOV, and rider bob, plotted as small charts the evaluator reads, with
  bands set in a feel bible (e.g. no camera velocity spikes, defined
  acceleration curves); (c) frame strips of 8 to 16 frames at fixed
  intervals across a 2 s action, laid out as a contact sheet, so a vision
  model sees motion arcs, pops and foot sliding in one image; (d) the idle
  frame-diff check (the world should never be static: grass, cloth and
  clouds move); (e) telemetry from the quest bot such as time to first
  meaningful action, time spent lost, stuck or unstuck events, deaths or
  failures per area, rendered as heatmaps over the 500 x 500 m map.
- Treat "time to fun" as a measured target: the seconds from load to the
  first gallop with the eagle in frame, tracked per build.
- The phone feel panel plus a "Copy values" paste-back is the cheapest
  high-value human loop for horse and camera feel (see section 5).

### Gaps
- No published method found for a vision model scoring game feel directly
  from video at a quality level. Sources agree it remains human.
- No published agent workflow that measures input-to-photon latency on a
  real phone automatically. Headless WebKit timing won't reflect device
  compositor latency.

## 5. Human-in-the-loop at the cheapest points

### Takeaway
In every published high-quality agent-built game, a human did three
cheap, high-leverage things: wrote the brief, locked the look, and played
it and said what felt wrong in short notes. The best ratio comes from
choosing among candidates, tuning on device, and keeping a kill list.

### Cited Findings
- The human roles that stayed in every build that published its process:
  writing the player brief, locking the look, judging fun —
  [nativefirst.ai](https://nativefirst.ai/blog/agent-built-games-2026/)
- Grumbulus: an integration audit found 18 bugs before the first human
  play. After the first build, human feedback came as short play-test notes
  in 2 to 5 minute cycles [SELF-REPORTED] —
  [nativefirst.ai](https://nativefirst.ai/blog/agent-built-games-2026/);
  [Gonzo ML](https://gonzoml.substack.com/p/how-we-built-a-full-browser-game)
- Void Balls: human constraints (a seven-colour palette, a two-button
  scheme) set the art direction. Void Explorer: concept art came first and
  was kept as reference images for the agent [SELF-REPORTED] —
  [nativefirst.ai](https://nativefirst.ai/blog/agent-built-games-2026/)
- Capybaras Delivering Food (Cursor Vibe Jam gold, $25k): most of the
  builder's time went to planning and playing, not generating —
  [nativefirst.ai](https://nativefirst.ai/blog/agent-built-games-2026/)
  (the original Medium post returned 403)
- Techno Kitty and similar jam postmortems: almost all time spent playing,
  deciding what felt wrong and describing it. Iterating on feel through
  conversation was "much faster" than by hand [OPINION] —
  [itch.io devlog](https://serpent7776.itch.io/techno-kitty/devlog/1742854/techno-kitty-postmortem-creating-game-without-writing-code);
  [daily.dev retrospective](https://daily.dev/posts/gamedev-with-claude-code---a-retrospective-olah9ofly)
- Aiden's Revenge: a family playtest added a second day of feedback after
  the overnight agent build [SELF-REPORTED] —
  [nativefirst.ai](https://nativefirst.ai/blog/agent-built-games-2026/)
- Anthropic's evaluator was tuned by the author comparing QA logs with his
  own judgement over several rounds, a one-time human cost that pays for
  the whole run —
  [Anthropic](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- "Play the game yourself after each meaningful change, and spend that
  time on feel, not on checks a test could do" [OPINION] —
  [ai-game.dev](https://ai-game.dev/blog/automated-game-testing)
- Codex escalates to humans "only when judgment is needed" —
  [OpenAI](https://openai.com/index/harness-engineering/)

### Inferences
Ranked by minutes of owner time against expected lift:
- (1) Calibrate the evaluator once (30 to 60 min). Score 15 to 20 stills
  and clips including references and V1, and those scores become the
  evaluator's few-shot anchors. This lifts every later review.
- (2) Pick an art direction from a contact sheet (10 min per decision).
  The agent renders 4 to 6 candidate looks of the same framed shot
  (steppe at golden hour, storm front, kurgan at dusk) and the owner picks
  one and writes one sentence on why. That choice locks the bible.
- (3) A phone feel session (20 to 30 min per system). Use the playtest
  panel to tune horse acceleration, turn rate, camera lag and FOV, then
  paste values back. Do it once for riding, once for eagle, once for storm.
- (4) A kill list (10 min per round). After watching the bot's 60-second
  highlight clip, the owner lists the 5 to 10 things that look or feel
  worst. Those become the next sprint's contract, ahead of rubric items.
- (5) A "reference pair" pick (5 min). The owner names the shipped game
  frame each signature shot must match.
- Human taste is the scarce input. Spend it on choosing and ranking, never
  on finding bugs that a bot, a telemetry check or a vision pass can find.

### Gaps
- No controlled data on how much lift each minute of human input gives.
  The ranking above is inference from practitioner patterns.

## 6. Scope strategy for a 9+

### Takeaway
Game-industry practice and agent-harness evidence both point to depth
first. Bring one small "beautiful corner" to final quality and feel,
freeze it as the reference, and only then spread that bar outwards. Cut
content that can't reach the bar.

### Cited Findings
- Tim Cain's stage list: test rooms, prototype, beautiful corner, vertical
  slice. A beautiful corner is "a small area rendered to final shipping
  quality" (e.g. The Outer Worlds' water treatment plant) that shows what
  the finished game will look like. A vertical slice takes one area to
  full completion with nearly all features and final art (secondary wiki
  summary) —
  [Tim Cain stages, wiki](https://turbo-wiki.pages.dev/tim-cain/production/game-production-stages)
- The publisher bar for a slice is to look, feel and play like the final
  game, with limited to no placeholders [OPINION]. Counterpoint: a polished
  slice can mask production reality, and an early flawless slice can delay
  necessary ugly prototyping [OPINION] —
  [Beck Interactive](https://beckinteractivepartners.substack.com/p/the-vertical-slice-meta-part-1-we);
  [Wayline](https://www.wayline.io/blog/vertical-slices-kill-indie-games-2024)
- KILL KNIGHT (PlaySide) built its visual identity around a beautiful
  corner process (snippet only) —
  [Unity blog](https://unity.com/blog/how-playside-studios-built-kill-knight-visual-identity)
- Agent evidence: one feature per session beats one-shotting —
  [Anthropic](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents);
  the planner should be ambitious about scope, but the build goes slice by
  slice — [Anthropic](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- Raise rigor "one system at a time instead of across the whole project"
  [OPINION] —
  [DevelopersDigest](https://www.developersdigest.tech/blog/claude-code-game-studios-49-agents-rigor-analysis-2026)
- Small scope plus strong constraints produced the most polished
  agent-built games in the roundup. The single-HTML, no-asset Cordon 9:
  "with no asset pipeline, there is nothing to break" [SELF-REPORTED] —
  [nativefirst.ai](https://nativefirst.ai/blog/agent-built-games-2026/)

### Inferences
- For V2, pick a beautiful corner of about 60 x 60 m that holds the
  zone's signature: yurt camp edge, horse herd, eagle launch, a burial
  mound on the skyline, and a storm rolling in. Take it to 9.5 under the
  calibrated evaluator and an owner phone session before touching the rest
  of the 500 x 500 m. Freeze its stills and clips as the in-repo
  reference that every other area is compared against.
- "Ten-second clip" targets: define 3 to 5 signature clips (gallop with
  the eagle overhead, storm arrival, mound at dusk, herd stampede). Each
  has a fixed camera path and seed, so the media kit renders it the same
  way every build and the evaluator compares builds pairwise. A clip that
  can't be made great is a candidate for cutting.
- Make a cut list part of the planner's output. Every area or system
  that would score under 8 after one focused sprint is cut or merged, not
  polished evenly. A 500 x 500 m zone at 9.5 can mean a smaller set of
  deep places joined by well-dressed open steppe.

### Gaps
- No agent-built game was found that explicitly used a beautiful-corner-
  first process with before and after quality scores.

## 7. Budgets and which work is safe for cheaper models

### Takeaway
Reported best results cost $100 to $550 per multi-hour single-agent run
and about $20k for a two-week, 16-agent effort. Most tokens go to reading
and checking, not writing. Frontier models should plan and judge, and
cheaper models can do well-specified worker tasks.

### Cited Findings
- [MEASURED] Retro game maker harness: 6 hr / $200, against a 20 min / $9
  solo run. DAW harness: 3h50 / $124.70, of which QA was about $10 —
  [Anthropic](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- [MEASURED] C compiler: 2 weeks, about 2,000 sessions, about 2B in /
  140M out tokens, about $20k —
  [Anthropic](https://www.anthropic.com/engineering/building-c-compiler)
- [SELF-REPORTED] Saltline: 8 hr, about $550 at API prices, 445M in /
  2.7M out (about 165:1 read to write). Courier Quest: 24 hr (13 of human
  attention), 79 prompts, 304 agent runs, 187 commits, $381.95 all-in.
  Aiden's Revenge: about 2 days, 340M tokens. Codex Mortis: about 9 months
  at about $200/month to a Steam 1.0. Void Balls: about $50/month —
  [nativefirst.ai](https://nativefirst.ai/blog/agent-built-games-2026/)
- Cheaper models for workers. Cursor's swarm suggests cheaper models can
  handle most coding when frontier models plan the work —
  [The Decoder](https://the-decoder.com/cursors-agent-swarm-suggests-cheaper-models-can-handle-most-coding-when-frontier-models-plan-the-work/);
  Cursor reports model choice matters for very long runs —
  [Cursor](https://cursor.com/blog/scaling-agents)
- Claude Code Game Studios puts directors on Opus and department leads on
  Sonnet (structure, not outcome evidence) —
  [Starlog](https://starlog.is/articles/ai-agents/donchitos-claude-code-game-studios)
- Multi-agent runs use about 15x chat tokens. An Opus lead with Sonnet
  workers performed best for research [OLDER, not re-fetched] —
  [Anthropic](https://www.anthropic.com/engineering/multi-agent-research-system)
- About 500k tokens were spent on a design doc for a Flappy Bird clone in
  a process-heavy template (Reddit anecdote, older version) —
  [DevelopersDigest](https://www.developersdigest.tech/blog/claude-code-game-studios-49-agents-rigor-analysis-2026)

### Inferences
- Safe for cheaper models (Sonnet-class): running the bot and media kit,
  collecting telemetry, first-pass glitch triage on stills against a clear
  checklist, mechanical refactors and dedup with tests, doc gardening,
  asset and acceptance scripts, perf profiling runs.
- Keep on the frontier model: planning and cut lists, the sprint contract,
  the final evaluator verdict on quality and feel, architecture changes,
  and any judgement against reference frames.
- Budget implication for V2 [inference]: a beautiful corner done with
  harness-style rounds is likely in the hundreds of dollars and tens of
  agent-hours. A full zone rebuild to that bar with parallel agents is
  closer to the C compiler's scale ($ thousands, 1 to 2 weeks). Most of
  the spend should be expected in verification, by the 165:1 and $10-QA
  ratios.

### Gaps
- No published cost figures for any agent-built game rated at or above
  "9/10" by independent reviewers. Codex Mortis (Very Positive on Steam)
  reported only a monthly plan cost over nine months.

## 8. Ranked process changes and anti-patterns (synthesis for V2)

### Takeaway
The changes most likely to move a 6 to 7 agent-built game toward 9+ swap
self-graded breadth for externally anchored depth. Each one gives the loop
a signal it lacks today: human-calibrated and reference-anchored judgement,
motion and feel measured as data, a frozen beautiful corner, and hard
gates that block regressions. All supporting evidence is cited in sections
1 to 7.

### Cited Findings
- Evaluator separation and calibration, hard thresholds, sprint contracts —
  [Anthropic](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- Verifier accuracy, fast sampled tests, CI regression lock —
  [Anthropic](https://www.anthropic.com/engineering/building-c-compiler)
- Feature lists only the verifier flips, one feature per session —
  [Anthropic](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)
- Map-style AGENTS.md, garbage collection, quality grades, video
  evidence — [OpenAI](https://openai.com/index/harness-engineering/)
- Heavy process didn't improve game quality —
  [DevelopersDigest](https://www.developersdigest.tech/blog/claude-code-game-studios-49-agents-rigor-analysis-2026)
- Humans own brief, look and fun —
  [nativefirst.ai](https://nativefirst.ai/blog/agent-built-games-2026/)
- Feel is measured per tick, not seen in a frame —
  [Orellana](https://dev.to/orellanaed/ai-playtesting-for-godot-an-agent-can-check-that-your-game-works-not-that-it-is-fun-58gd)

### Inferences
Ranked list: the ten process changes most likely to move a 6 to 7 toward
9+ (my ranking; evidence strength noted):

1. Calibrate the judge to the owner and to shipped games. Owner-scored
   anchors become few-shot examples. Reviews are pairwise against
   reference frames and clips from named shipped games, and "9" is defined
   as "holds up beside the reference". (Strong evidence that uncalibrated
   self-review is lenient; Anthropic calibrated with few-shot examples.)
2. Beautiful corner first. One roughly 60 m area carries every signature
   element, is taken to 9.5 and frozen as the in-repo reference, and only
   then is the bar spread outwards. (Industry practice and one-feature-at-
   a-time harness evidence.)
3. A separate, adversarial evaluator with min-gates. The finder hunts
   defects with evidence and never builds. The scorer uses hard
   per-criterion thresholds (fail any, fail the slice), not an average of
   56. Re-weight towards what the model is bad at by default. (Strong:
   Anthropic.)
4. Sprint contracts written before building. Each slice states its done
   bar and the exact evidence (stills, clip ids, telemetry bands) in a
   JSON file that only the evaluator may flip. (Strong: both Anthropic
   harness posts.)
5. Feel as data. Per-tick traces of horse, camera and eagle, input-to-
   response latency per action, frame-strip contact sheets, an idle
   frame-diff check, and deterministic seeded replays, all with target
   bands in a feel bible. (Moderate: practitioner and benchmark evidence
   that vision can't judge motion.)
6. Cheap human taste at fixed points: art-direction pick from a
   candidate sheet, phone feel sessions with the slider panel and paste-
   back, and a 10-minute kill list after watching each round's highlight
   clip. Kill-list items outrank rubric items. (Moderate: every published
   good game kept humans on look and feel.)
7. Signature-clip targets: 3 to 5 fixed-seed, fixed-path ten-second clips
   rendered every build, compared with the previous build and the
   reference. The score is the clips, not the criteria count. (Inference
   from video-evidence practice; weak direct evidence.)
8. Lock out regressions. CI runs the quest bot, a fast deterministic
   sample of media shots, and perf budgets on every commit, and blocks
   merges that drop any. (Strong: C compiler, Codex Mortis.)
9. Pay down entropy before and during V2: a dedup and architecture pass
   on the 60k lines, golden-principle lints with the fix in the message,
   recurring garbage-collection and doc-gardening agents, and a quality-
   grade doc per system and area. (Moderate: OpenAI, Codex Mortis.)
10. Planner with a cut list and model tiering. The frontier model plans,
    contracts and judges, while Sonnet-class workers run bots, media,
    triage and refactors. Every area that can't reach 8 after one focused
    sprint is cut or merged. (Moderate: Cursor, Anthropic.)

Process anti-patterns (each with source or reasoning):
- The builder grades its own work, or a same-context reviewer does.
  Leniency and "talking itself into approving" —
  [Anthropic](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- Averaging a long rubric. It rewards even mediocrity and hides the one
  weak criterion players notice (inference; Anthropic used per-criterion
  hard thresholds).
- Rerunning the same plan, build and review loop and expecting a
  different ceiling. Scores plateau at the evaluator's bar —
  [Anthropic](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- Process theatre: dozens of design docs, deep agent hierarchies,
  role-play studios. "Traceability, not a better game" —
  [DevelopersDigest](https://www.developersdigest.tech/blog/claude-code-game-studios-49-agents-rigor-analysis-2026)
- One-shotting large features, and declaring done from progress
  appearance —
  [Anthropic](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)
- Tests that prove reach (the bot finished the quest) treated as proof of
  quality. Passing tests mistaken for finished work —
  [Anthropic](https://www.anthropic.com/engineering/building-c-compiler);
  [Orellana](https://dev.to/orellanaed/ai-playtesting-for-godot-an-agent-can-check-that-your-game-works-not-that-it-is-fun-58gd)
- Judging motion from single stills —
  [VideoGameQA-Bench](https://arxiv.org/html/2505.15952v2)
- Polishing everything evenly across 500 x 500 m instead of finishing one
  corner (inference; industry practice).
- A giant CLAUDE.md as the manual. It crowds context and goes stale —
  [OpenAI](https://openai.com/index/harness-engineering/)
- Letting agents edit or delete the acceptance criteria they're graded
  on — [Anthropic](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)
- Noisy test output and unbounded test runs that pollute context and burn
  time — [Anthropic](https://www.anthropic.com/engineering/building-c-compiler)
- Patching one copy of duplicated logic. Integration bugs across many
  files — [nativefirst.ai](https://nativefirst.ai/blog/agent-built-games-2026/)
- Spending human minutes on bug hunting instead of taste. Human time
  should go to choosing, ranking and feel —
  [ai-game.dev](https://ai-game.dev/blog/automated-game-testing)
- Headless-only verification for a phone-first game. It misses GPU,
  driver and touch-latency issues —
  [Orellana](https://dev.to/orellanaed/ai-playtesting-for-godot-an-agent-can-check-that-your-game-works-not-that-it-is-fun-58gd)

### Gaps
- The ranking is a synthesis. No source measures the marginal effect of
  each change on game-quality scores, and none documents an agent-built
  game going from 7 to 9+ under independent review.
- The nativefirst.ai roundup is a secondary source and its items are
  mostly self-reported. Primary posts for Saltline, Courier Quest and
  Capybaras were not read (one returned 403).
