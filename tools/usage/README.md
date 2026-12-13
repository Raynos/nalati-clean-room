# Reading the plan usage

`tools/usage/probe.sh` prints this week's usage, for all models and for
Fable, as Claude Code's `/usage` panel shows it:

```
Current week (all models)
52% used
Resets Dec 20 at 3am (America/Panama) · day 1 of 7
Current week (Fable)
69% used
Resets Dec 20 at 3am (America/Panama)
```

How it works: it keeps one Sonnet Claude Code open in an hc terminal named
`usage-probe`, types `/usage` into it as keys, reads the screen, and
closes the panel. Run it again at any time; it reuses the terminal.

- Keys, not `hc send`: `hc send` wraps text in an `<hc>` tag, so a slash
  command sent that way arrives as a message and does not run.
- The status-line cache (`~/.claude/usage-cache.json`, read by
  `~/projects/dotfiles/claude/usage.sh`) has only the all-models week,
  not Fable's.
- The panel needs a few seconds to fill the Fable line; the script waits
  for it.

The lead checks it as lanes report. When Fable nears 93%, the one Fable
lane stops and writes the breadth-first graphics plan for Opus
(`docs/DECISIONS.md`, 2026-12-13, "breadth first").
