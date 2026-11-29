# E fanout — notes for the plan session

## The failure is in the Bash tool, before fanout.js runs

This session's transcripts were read
(`C:/Users/user/.claude/projects/F--ymlab-fankeel/bcdd05f8-6660-4e15-9002-a6b3fb8e316d/subagents/*.jsonl`).
Every `fanout.js write ... --items - <<'EOF'` command of 7,129 characters or fewer ran.
Six of 13,478–22,072 characters failed with `/usr/bin/bash: -c: line N: unexpected EOF while looking for matching`,
and one of 41,628 failed with `ENAMETOOLONG ... uv_spawn`.
Two of the failures carried only the heredoc's own quotes, so length is the cause, not quoting.
The written scripts reach 19,453 bytes and still run, so the script's length is not what fails.
The plan's table lists every call.

So scripts/fanout.js never sees the failing call, and no check inside it can refuse one.
The plan gives fanout.js `add` plus `write --pending`, so items can go in parts under `PART_MAX`.
It also adds a message that names the length when a cut stdin does arrive.

## Rule lines: E's three tasks, and one test file E's row lacks

The row's owns now hold agents/fankeel-judge.md, agents/fankeel-brain.md, lib/children.js and
skills/fankeel-design/mockup.md. lib/render.js:721 `fanoutCommand` stays group C's, by the
共用介面 row `fanout.js add`.

`ledger.js lint` allows 3 `Modify:` files per task, and at most 2 tasks may write one test file.
So the four lines are split this way:

- Task 2 also changes lib/children.js `heldReason`. Its test goes in tests/fanout-length.test.js.
- Task 3 changes the three markdown files. Its test is a new file, **`tests/fanout-rules.test.js`**.

That test path is not in E's owns cell yet. Please add `tests/fanout-rules.test.js` to row E's
owns in the index. Without it, the only way to stay inside the owns is to merge Tasks 1 and 2,
and that loses the split between opus measuring the cut and sonnet transcribing the code.

The sentence is the same in all four places, written out word for word. Two `partsRule` copies
pin it to `PART_MAX`, one in each test file. C's line in `fanoutCommand` should use the same
words, so all five places read alike. The C-side test can copy `partsRule` too.

The 共用介面 row writes the commands as `fanout.js add <stage> --items -` and `write <stage>`.
The real flags (Task 2) are `--session <id> --stage <stage>`, and every line in E uses them.
C should use the flag form as well.

## No TODO entry

§6 names no TODO entry. inject-cut-or-segment.md:189 says the judge could not open one. Land has nothing to close for E unless the plan session opens an entry first.
