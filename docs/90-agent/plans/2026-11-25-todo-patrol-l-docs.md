---
status: design-intent
task: task-20261125T124742
date: 2026-11-25
---

# TODO 全表盤點 group L docs Implementation Plan

**Goal:** design-2's F1 and F2 rows name the TODO 分頁, and design-20, stall-2 and station-ui-17 close at land with dated records naming what handled each.
**Architecture:** one two-row text edit in a task record; the three closings run at land through `record.js write` and `todo.js done`, never by editing the entry files. stall-2's 完成條件 was superseded rather than met, so its close record says so and names the three entries it was split into.
**Tech Stack:** markdown only; `scripts/ledger.js`, `scripts/record.js`, `scripts/todo.js` as they stand at the sha below.
**Spec:** [2026-11-25-todo-patrol-design.md](2026-11-25-todo-patrol-design.md) §7
**Planned at:** aceb1ea65

## Global Constraints

- No CLAUDE.md in this repo; filing comes from `.fankeel/map.md`: `docs/90-agent/records` is `report`, `docs/90-agent/todo` is `todo`, `docs/90-agent/plans` is `plan`.
- TODO entries close only through `todo.js done <id> --sha <sha> --record "<text>. 詳見 [任務紀錄](<filed path relative to the TODO file>#<anchor>)" --commits <sha,sha>` at land, after `record.js write` prints `filed: <file>#<anchor>` (skills/fankeel-land/SKILL.md:161-162). The entry files `docs/90-agent/todo/design-20.md`, `stall-2.md`, `station-ui-17.md` are never edited by hand.
- `--record` text is plain language (docs/90-agent/reference/plain-language.md): no `path:line`, never edited after; `--commits` names every commit of the work but not the one that writes the record.
- `--disposition` is one of `done`, `measured-no-change`, `abandoned` (lib/todo.js:318); there is no `superseded` value.
- `record.js write` refuses a missing field, a sentence over 160 columns and a bare code (skills/fankeel-land/SKILL.md:150).
- Commit subjects follow the repo's `docs: …` form for docs-only changes (git log: `aceb1ea65 docs: task-20261125T124742 design conclusion`).
- Docs-only change: the release step runs `scripts/version.js` and `scripts/todo-check.js`, not the full suite.
- Only `docs/90-agent/records/task-20261125T080438/design-2.md` is owned by this group (index row L).

## Risks

- design-2.md line 23 (`在 Pane 的 tasks 分頁看`) and line 32 (`使用者說設計放在 tasks`) also say tasks, but design-20 and §7 name only lines 29-30 — Task 1 — Task 1 changes only the F1/F2 step cells and leaves 23 and 32 as the user's recorded words.
- The archived plan that reads design-2 (`docs/99-archive/2026-11-25-pane-todo-flow-entry-a2-tab.md`) has a `**Spec:**` path that no longer resolves from 99-archive, so linting it directly proves nothing — Task 1 — Task 1 lints a scratch copy whose Spec points at design-2.md; at aceb1ea65 that copy prints no flow line.
- stall-2 closed as `done` would claim its watcher-and-chromoting condition was met — Task 1 — Task 1 closes it `--disposition abandoned` with a record saying it was superseded and split.

## Task 1: design-2 F1/F2 say TODO 分頁; close design-20, stall-2, station-ui-17 at land

**Files:**
- Modify: `docs/90-agent/records/task-20261125T080438/design-2.md:29-30` — the steps cell of rows F1 and F2
- Read: `docs/99-archive/2026-11-25-pane-todo-flow-entry-a2-tab.md` — step 3 copies it to scratch for the lint check; not changed
- Create (scratch, untracked): `.fankeel/build/task-20261125T124742/scratch/l-docs-a2-tab.md` — step 3, the Spec-repointed copy that is linted
- Written through scripts at land, not by hand (index line 57: closings go through `record.js write` at land): the task record file `record.js write` files and prints as `filed: <file>#<anchor>` (step 5)
- Written through scripts at land, not by hand: `docs/90-agent/todo/design-20.md`, `docs/90-agent/todo/stall-2.md`, `docs/90-agent/todo/station-ui-17.md` — rewritten by the three `todo.js done` calls in step 5

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, haiku — profile agent.fankeel-implementer.model; docs-only

1. Confirm the two rows still read `切到 tasks 分頁`:

   ```sh
   grep -n "切到 tasks 分頁" docs/90-agent/records/task-20261125T080438/design-2.md
   ```

   Expect two lines, 29 and 30. Anything else: stop and report.

2. Write the two rows. In `docs/90-agent/records/task-20261125T080438/design-2.md`, replace lines 29-30 with exactly these (only `tasks` → `TODO` in the steps cell changes):

   ```md
   | F1 | 你 | 回答 survey gate 前看這輪要做哪些任務 | 切到 TODO 分頁 → 看 survey 塊 | `new:pane-todo` | Pane TODO 分頁（取代 notes 分頁） | survey 挑出的本輪任務清單 | 每條 do now 列出 id、標題、挑它的理由；其下一行結論、class、下一站；讀檔清單預設折起，按 `data-action="fold-survey"` 展開看到 8 行與 讀不到／不確定／略過 計數 |
   | F2 | 你 | survey 還在跑時確認不是舊清單 | 切到 TODO 分頁 | `new:pane-todo` | 同上 | survey 塊佔位 | survey 塊只顯示「survey 讀取中…」，不顯示上一輪清單 |
   ```

3. Check the text and the entry lint. The first grep prints nothing, the second prints lines 29 and 30; the lint of the scratch copy prints no `flow` or `No design` line:

   ```sh
   cd F:/ymlab/fankeel
   grep -n "切到 tasks 分頁" docs/90-agent/records/task-20261125T080438/design-2.md
   grep -n "切到 TODO 分頁" docs/90-agent/records/task-20261125T080438/design-2.md
   S=.fankeel/build/task-20261125T124742/scratch && mkdir -p $S
   sed 's#^\*\*Spec:\*\* .*#**Spec:** ../../../../docs/90-agent/records/task-20261125T080438/design-2.md#' docs/99-archive/2026-11-25-pane-todo-flow-entry-a2-tab.md > $S/l-docs-a2-tab.md
   node scripts/ledger.js --plan $S/l-docs-a2-tab.md lint 2>&1 | grep -i "flow\|No design"
   ```

4. Commit only the record file:

   ```sh
   git add docs/90-agent/records/task-20261125T080438/design-2.md
   git commit -m "docs: design-2 F1 F2 say TODO 分頁 (design-20)"
   ```

5. At land, not in build: the three entries close through `record.js write` and then `todo.js done`, never by editing `design-20.md`, `stall-2.md` or `station-ui-17.md`. After `record.js write --session <id>` prints `filed: <file>#<anchor>`, run these three, with `<link>` that filed path written relative to `docs/90-agent/todo/` plus its anchor, and `<sha4>` the step 4 commit:

   ```sh
   node scripts/todo.js done design-20 --sha <sha4> --record "design-2 的 F1、F2 步驟改成切到 TODO 分頁，和實作與 survey 塊所在的分頁一致；照步驟走查不會再走到 tasks 分頁。詳見 [任務紀錄](<link>)" --commits <sha4>
   node scripts/todo.js done stall-2 --sha b1e690f50 --disposition abandoned --record "原本的完成條件（裝卡頓監看程式、遠端桌面改走直連）沒有達成，而是被取代：11-25 查出真正拖慢機器的是孤兒的全碟搜尋程序，不是報告列的網路、負載、Defender 三因。後續拆成三筆：guard-20 擋下全碟搜尋、stall-3 讓卡頓報告先列孤兒程序、land-21 讓收工時收掉自己開的程序。詳見 [任務紀錄](<link>)" --commits b1e690f50
   node scripts/todo.js done station-ui-17 --sha 8fdcc775d --record "檔案頁語法色已改成深淺兩套調色盤，取代只有淺色的預設樣式；配色照使用者在 mockup 選的方案，每種字在底色上的對比都有測試量過。詳見 [任務紀錄](<link>)" --commits 8fdcc775d
   ```

   `b1e690f50` is the commit that filed guard-20, stall-3 and land-21 and appended stall-2's 補記; `8fdcc775d` is `feat: 檔案頁語法色深淺兩套 (station-ui-17)`, whose palettes sit in `FileViewer.tsx` lines 60-72.

## Coverage

| promise | task |
|---|---|
| design-20: docs/90-agent/records/task-20261125T080438/design-2.md:29-30 says TODO 分頁, not tasks 分頁. | Task 1 |
| stall-2 and station-ui-17 close with a dated record naming what handled them. | Task 1 |
