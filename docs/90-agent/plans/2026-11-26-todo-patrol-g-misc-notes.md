---
status: design-intent
task: task-20261126T144538
date: 2026-11-26
---

# G misc — notes for the plan session

1. hooks-3 does not close in this group. Its 完成條件 is every place the 2026-11-26 judgement lists, and most sit outside G's `owns`:
   - `hooks/agent-end.js:45`, `hooks/title.js:6`, `docs/90-agent/reference/registry.md:942` — no group owns them;
   - `hooks/pane-agents.ts:7` — H owns it (every `.ts` F does not own);
   - `docs/90-agent/reference/subagents.md:657`, `:735-738`, and the 冷讀 1 list `:379`, `:691`, `:710`, `:719`, `:729`, `:1009` — G owns the file, but the brief limited G to `:752-754`; adding them is a fourth line of work the brief did not name.
   G's Task 3 does `hooks/stop.js:71`, `:98-104` and `subagents.md:752-754`. Someone (J, or a next round) should append that progress to hooks-3 and leave it ready.
2. Measured at plan time on Claude Code 2.1.332, probe files in `.fankeel/build/task-20261126T144538/scratch/hooks3/`: `claude -p` with `CLAUDE_CODE_CHILD_SESSION=1` still wrote a transcript and Stop got a `transcript_path` that exists. That goes against the memory note "Child-session marker kills transcripts" at least for `claude -p` on 2.1.332; the note's own case (a terminal inheriting the marker, station $0) was not reproduced here. Worth a look before the note is relied on again.
3. foreign-model-3 stays open after Task 2: its 完成條件 needs a real n/n run on a self-hosted model, and ollama is not installed on this machine.
