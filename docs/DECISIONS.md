# Nalati V2: decisions

Each choice the builder made, with its reason. Add only; never edit a
line once written. Approaches are named here before their first try.

- 2026-12-12 · 0.1 · Node is run from nvm's default (v24.18.1); the
  shell's PATH has no node, so every script prefixes that bin folder.
- 2026-12-12 · 0.1 · The build was started by Jake's line "Build Nalati
  V2 ... build the plan to completion, it's approved" in a fresh Opus 5.5
  session, which is taken as the approval the book asks for.
- 2026-12-12 · 0.1 · `agent-browser` is not installed on this machine;
  the chores lane installs it (order 0.1a) before any order that needs a
  browser session.
