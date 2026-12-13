# Review 0.3-horse-walk: the horse at a walk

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

`docs/look/gates/0.3-horse-walk/page/index.html`, in the Nalati repo.
Serve it from the repo root, so the clips can be scrubbed frame by frame:

```sh
node tools/compare/serve.mjs 0.3-horse-walk
```

It prints the address to open (a port above 26184). The film is copied
into the page from the reference pack at `~/projects/game-demos/nalati-side/refs`, which you may
also open. Open nothing else in `docs/look/gates/0.3-horse-walk/`, and
nothing under `tools/compare/` but the two tools pair 5 names.

The bar is the horse, moving: a horse at a walk, at about 10 m. Every
clip is 8 s at 24 frames a second, the same size, muted and looping. Each
pair has its own play button, a frame slider, one-frame steps and a
speed menu, and they move both sides of the pair together.

## The slots

1. **Pair 1.** Two clips of the game's horse at a walk, side-on, about
   10 m off. Name every difference you can see between A and B, or say
   that there is none.
2. **Pair 2.** The game's horse at a walk, side-on, about 10 m off,
   beside film of wild horses walking, about 25 m off, shot long. Which
   side is which is not said.
3. **Pair 3.** The game's horse at a walk, seen from three-quarter
   ahead, about 10 m off, beside the same film.
4. **Pair 4.** Two clips of the game's horse at a walk, side-on, about
   10 m off. Name every difference you can see between A and B, or say
   that there is none.
5. **Pair 5: your own view.** This is the page's job (point 4 of the
   brief). Choose one view of the horse at a walk yourself, get it from
   the game, and judge it as you judged the pairs. Say which view you
   chose and why. The page says how: `tools/compare/ride.mjs` puts you
   in the saddle in the game at 402 by 874, as a phone, for real input
   (a walk is a half-tilt of the left thumb stick; the keyboard has no
   walk), and `tools/compare/capture.mjs` shoots the same walk as pairs
   1 to 4 from a lens you place.

## What you write

One file, `docs/look/gates/0.3-horse-walk/answer-codex.md`. You are
codex. Say at its top which model you are. Then a
section for each pair, 1 to 5, answering the brief's points for it in
your own words. For pairs 1 and 4 also say plainly whether A and B
differ, and if they do, where and at which frame. Write nothing else in
the repo.

Serve the page on a port of your own above 26190 if the default is taken (the server picks a free one). Close every browser and server you start. agent-browser is installed; name your session nalati-review-<n>. Node: export PATH=/Users/raynos/.nvm/versions/node/v24.18.1/bin:$PATH
