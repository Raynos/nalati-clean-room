You are reviewing a game build against reference footage. You were
not told what the builders think of it.

This is one job of a larger review, and the other parts are done. Your job: pair 5 of
docs/look/gates/0.3-horse-walk/task.md, "a view of your own choosing". Read that task file's
brief and its pair 5 section (it says how to shoot your own view of V1's walking horse with
`tools/compare/capture.mjs --angle/--dist-m/--height/--fov`, or ride it by real touch and key input
at 402 by 874 with `tools/compare/ride.mjs`). Choose your own approach and view. The reference to
judge against is film of real horses walking in the reference pack: ~/projects/game-demos/nalati-side/refs/film/ (index
~/projects/game-demos/nalati-side/refs/INDEX.md; e.g. film-wild-25m-walk-sage-clip-01.mp4), and any other walking-horse
row of the index you prefer.

Then answer by the brief, for your view only:
1. Say whether you can judge it from what you have.
2. Name every fault in ours that a player would notice: where, when (frame or second), and what
   it costs the player.
3. What makes ours the smaller thing? If the only differences left are taste or style, say "taste only".
4. Say what you tried, what you understood, and what you wanted to do again.
Do not give scores. Do not say how to fix anything. Do not be kind. The painted style is
deliberate; judge finish, weight and life.

Environment: export PATH=/Users/raynos/.nvm/versions/node/v24.18.1/bin:$PATH first. Serve or open
the untouched V1 build at /Users/raynos/projects/game-demos/nalati-clean-room/.control/dist on a
free port above 26190 (the tools pick one). agent-browser is installed; name your session
nalati-review-5 and close it at the end, and stop any server you start. Write captures only under
/private/tmp/claude-501/s/334591125334/scratchpad/review5/.

Write your answer to docs/look/gates/0.3-horse-walk/answer-codex-pair5.md, saying at its top which model you are.
