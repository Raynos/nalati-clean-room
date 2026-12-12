# 0.3 V1's horse at a walk: controls

| Control               | Codex (gpt-6.2-sol)         | Opus (claude-opus-5-5)   |
|-----------------------|-----------------------------|--------------------------|
| Identical pair (4)    | no difference, frames 1-192 | no difference, 192 frames|
| Planted fault (1)     | found: horse ~4 px lower    | found: only the horse    |
| Own view (5)          | judged (answer-codex-pair5) | judged (answer-opus)     |

The comparison works. Both reviewers found the film missing from the
served page (its git-ignored copies were lost with a worktree) and
judged pairs 2 and 3 against the pack's film directly. Codex's own view
was done by a fresh Codex session, its first sandbox having no port.
Answers: answer-codex.md, answer-codex-pair5.md, answer-opus.md.
