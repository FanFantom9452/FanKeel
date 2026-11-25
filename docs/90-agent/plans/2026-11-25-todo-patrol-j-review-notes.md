# group J review — notes for the plan session

1. **`scripts/docs-audit.js` is in no group's owns, and Task 1 needs it under `Modify:`.** It is the only writer of `.fankeel/audit.json` (`scripts/docs-audit.js:494-531`), and audit-15's 完成條件 asks for a test over writing and comparing findings (audit-15.md:21). No other group names the file, so adding it is not a conflict. Add `scripts/docs-audit.js` to J's owns cell in the index. Task 1 lists it as `scripts/docs-audit.js:488-1172`, which keeps the task under READ_CAP. If you will not add it, Task 1 cannot meet audit-15 within J's owns.

2. **dedup-1 step 5 (slimmer) is not in J's owns.** `agents/fankeel-slimmer.md` is in no row. Part of dedup-1's 完成條件, "slimmer 在本專案記憶上產出三分類對照" (dedup-1.md:33, :35), is therefore not planned. It cannot be added to J without going over a cap: Task 1 already has three `Modify:` entries (FILE_CAP), and a fourth task would break TASK_CAP. Either give it its own row (owns `agents/fankeel-slimmer.md`, one task: add the three-way sort — 已吸收 / 專案蓋過預設 / plugin 文字有誤 — next to `:41-45`, then one slimmer run over this project's memory), or keep dedup-1 open after land with that part left.

3. **dedup-1 step 1 pairs outside J's owns.** J handles only the design/implementer pair (Task 3, `**Dispatch:** user`). These are left for `memory-check.js --rules` and the audit reader to list at the next audit:
   - `skills/fankeel/SKILL.md:141` × `skills/fankeel-survey/SKILL.md:294` (A owns survey; J owns the fankeel skill but leaves it as instructed).
   - `skills/fankeel/SKILL.md:294` × `skills/fankeel-land/SKILL.md:238` (G owns land).
   - The context.md paragraph in 8 agent files (`agents/fankeel-judge.md:69`, `agents/fankeel-reviewer.md:304` and `agents/fankeel-verifier.md:53` are word-for-word). J owns only reviewer and implementer.
   - `hooks/agent-end.js:75` × `hooks/budget.js:109`, which no group owns.

   So dedup-1's "第 1 點各對已處理或標為刻意" cannot close at this land: the plan's Coverage marks these pairs, the slimmer sort and the fankeel-dist run as left open, and the dedup-1 entry stays open — no new task. `skills/fankeel/SKILL.md` stays untouched.

4. **Task 3 writes `.fankeel/audit.json`** through `memory-check.js --judged`, but only if the user calls the pair deliberate. J's index row now owns it, and Task 3 lists it under `Files:` as `Modify:`; it is staged in Task 3's commit.

5. **"在 fankeel-dist 上跑" (dedup-1.md:35).** Task 1 step 11 runs `--rules` on this source checkout. The dist run (`--root F:/ymlab/fankeel-dist`) has to wait for the release at land, so the land checklist should carry it.
