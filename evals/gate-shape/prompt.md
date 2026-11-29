---
name: gate-shape
description: A typo fix through /fankeel ends its stage on an AskUserQuestion of the shape ALWAYS[0] asks for
tags: [gate, route]
runs: 1
max_turns: 25
timeout_seconds: 600
exclude: headless claude -p offers no AskUserQuestion tool, so the gate this case grades cannot be asked — `docs/90-agent/reports/eval-zero-cases.md`
---
/fankeel 修 README.md 第一行的 typo：teh → the
