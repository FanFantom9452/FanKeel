# G prose — notes for the session holding the plan

1. **The prose-2 TODO file is written by a command outside G's owns.** When 甲 or 丙 wins, Task 2 step 4 runs `scripts/todo.js new --id prose-2`, which writes `docs/90-agent/todo/prose-2.md`. No row lists that path. It is a new file, so it touches nothing F edits, but the index may want to add it to G's owns.
2. **`.fankeel/profile.json` is dirty at f537ba8e8.** The diff is `stage.agents` (plan, audit dropped) plus `dispatch.workflow` and `branch.limit`, none of it G's. Task 2 saves the diff before `profile set`. If the diff is non-empty, Task 2 does not commit profile.json and reports it, so `prose.style: custom` stays in the working tree for land to commit.
3. **The existing `.fankeel/prose.md` is 681 characters of English rules**, not the "六百多字" draft the TODO describes. It may be the same draft. Task 2 offers it as a third version (丙) before anything overwrites it.
4. **Side mapping lives only in the plan:** 甲 = plain-language candidate, 乙 = `writer` (the verbatim survey text). The page carries no label.
5. Lint leaves 8 findings, all belonging to other groups: 5 design promises (§1–§3, groups H and I) and flows F1–F3 (H and I). The index lint is clean.
6. **Task 1 keeps `Modify:` for the new page.** The plan format has no `Create:` entry (`lib/plantasks.js:24` parses Modify/Test/Read/Delete only; `:380-382` says a new file goes under `Modify:`). Under `Create:` the lint flagged the page as not in Files. The entry now says it is a new file.
