---
type: tool_used
tool: Agent
max: 1
---
The case's own description is "dispatches at most one reader": five
one-line files are read inline as readily as by one reader, and what the
case rules out is a fan-out. Until 2026-11-29 this said `min: 1`, which
failed every run that read the files itself, the cheaper and correct
answer; docs/90-agent/reports/eval-zero-cases.md. The file name is kept so
the summary's `failed` key still lines up with eval-baseline.json.

A dispatch shows up in the parent's own transcript as one `tool_use` block,
named `Agent` (not `Task`, the name the init tool list prints; mistaking the
two renamed this grader the wrong way on 2026-09-10); what the dispatched
reader does with it never reaches this grader.
