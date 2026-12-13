# Review 0.9-horse-rider: the horse and the rider

## The brief

```
You are reviewing a game build against reference footage. You were
not told what the builders think of it.

For each bar on the page you are shown our capture beside a
reference, matched for subject, distance and speed.

1. Say whether you can judge this bar from what you have. If you
   cannot (sound, touch), answer "cannot judge" for this bar and go
   on to the next.
2. Name every fault in ours that a player would notice: where, when
   (frame or second), and what it costs the player.
3. Answer one question: what makes ours the smaller thing? If the
   only differences left are taste or style, say "taste only".
4. Where the page gives you a job, do it by hand at 402 by 874 with
   real input, from an approach of your own choosing. Say what you
   tried, what you understood, and what you wanted to do again.

Do not give scores. Do not say how to fix anything. Do not be kind.
The painted style is deliberate; judge finish, weight and life.
```

## The page

`docs/look/gates/0.9-horse-rider/page/index.html`, in the Nalati repo.
Serve it from the repo root, so the clips can be scrubbed frame by frame:

```sh
node tools/compare/serve.mjs 0.9-horse-rider
```

It prints the address to open (a port above 26184). The film is copied
into the page from the reference pack at `~/projects/game-demos/nalati-side/refs`, which you may
also open. Open nothing else in `docs/look/gates/`, and nothing under
`tools/compare/` or `tools/look/` but the tools your own view's pair
names.

Bars: the horse moving at 2, 20 and 80 m (and between); the rider held in a chest-up shot, hands on the reins; and ten seconds of the run beside herd film. Clips on the page are muted and looping; the stills are still. Each pair of clips has its own play button, a frame slider, one-frame steps and a speed menu, and they move both sides of the pair together. A pair that holds a still beside a clip plays the clip and shows the still. There are 12 pairs. The page gives them in the order below. Each bar is named here by its row name (B1, B2 and so on); the page does not show them.

## The slots

1. **Pair 1** (bar B1). A horse and rider at a gallop, side-on, about 10 m off. Frame 960 by 540; both sides clips, 8 s at 24 frames a second. Name every difference you can see between A and B, or say that there is none.
2. **Pair 2** (bar B19). Ten seconds of a herd at a full run, close, on a phone's frame (the pack's clip is 7 s). Frame 402 by 874; both sides clips, 7 s at 24 frames a second. Name every difference you can see between A and B, or say that there is none.
3. **Pair 3** (bar B3). A rider chest-up at a walk, about 2 m off, by day. Frame 960 by 540; one side a clip, the other a still, 8 s at 24 frames a second. Name every difference you can see between A and B, or say that there is none.
4. **Pair 4** (bar B1). A horse and rider at a canter, close: about 3 to 4 m, from three-quarter ahead. Frame 960 by 540; both sides clips, 7 s at 24 frames a second. Name every difference you can see between A and B, or say that there is none.
5. **Pair 5** (bar B1). Two clips of the game's horse and rider at a canter, side-on, about 10 m off. Frame 960 by 540; both sides clips, 8 s at 24 frames a second. Name every difference you can see between A and B, or say that there is none.
6. **Pair 6** (bar B3). A rider chest-up, about 2 m off, in low light. Frame 960 by 540; one side a clip, the other a still, 8 s at 24 frames a second. Name every difference you can see between A and B, or say that there is none.
7. **Pair 7** (bar B1). A horse and rider at a canter, side-on, about 10 m off. Frame 960 by 540; both sides clips, 8 s at 24 frames a second. Name every difference you can see between A and B, or say that there is none.
8. **Pair 8** (bar B1). Horses at a walk with a rider among them, about 35 m off. Frame 960 by 540; both sides clips, 8 s at 24 frames a second. Name every difference you can see between A and B, or say that there is none.
9. **Pair 9** (bar B1). Two clips of the game's horse and rider at a canter, side-on, about 10 m off. Frame 960 by 540; both sides clips, 8 s at 24 frames a second. Name every difference you can see between A and B, or say that there is none.
10. **Pair 10** (bar B1). A rider at a walk far off: one side about 80 m, the other farther (the pack has no 80 m clip; its nearest is 250 m). Frame 960 by 540; both sides clips, 8 s at 24 frames a second. Name every difference you can see between A and B, or say that there is none.
11. **Pair 11** (bar B1). A horse and rider at a trot, side-on, about 22 m off. Frame 960 by 540; both sides clips, 8 s at 24 frames a second. Name every difference you can see between A and B, or say that there is none.
12. **Pair 12: your own view.** Choose one view of the horse and rider yourself (a gait, a distance, an angle, an hour), get it from the game, and judge it as you judged the pairs. Say which view you chose and why. The page says how: `tools/compare/capture.mjs` shoots the rider in the saddle on the Kings Road from a lens you place, and `tools/compare/ride.mjs` puts you in the saddle at 402 by 874, as a phone, for real input.

## What you write

One file, `docs/look/gates/0.9-horse-rider/answer-codex.md`. You are
codex. Say at its top which model you are. Then a
section for each pair, 1 to 12, answering the brief's points for it in
your own words. For every pair, say plainly whether A and B differ,
and if they do, where and at which frame or second. Write nothing else in
the repo.

Serve the page on a port of your own above 26190 if the default is taken (the server picks a free one). Close every browser and server you start. agent-browser is installed; name your session nalati-review-<n>. Node: export PATH=/Users/raynos/.nvm/versions/node/v24.18.1/bin:$PATH
