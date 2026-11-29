---
status: design-intent
task: task-20261129T020731
date: 2026-11-29
---

# TODO 全表盤點 — design

survey: docs/90-agent/records/task-20261129T020731/survey.md
answer: docs/90-agent/records/task-20261129T020731/survey-answer.md

This route has no design stage. This page collects what the survey settled with the user. Every section below comes from the survey report, the four 11-29 judgements, or the TODO entry it names. The plan stage splits it into groups.

## Approach

The work comes in three parts.

- First, a baseline eval on main, before any injection change.
- Then the injection cut and the three-part cap.
- Then a second eval run, compared with the first.

The other TODO entries are independent of each other and run beside these. The one hard ordering: §1 runs before every other section lands. Its result is the baseline the second run compares against (docs/90-agent/judgements/2026-11-29-inject-regression-eval.md:56).

## 1. Eval baseline, before the cut

- Run `node scripts/eval.js --all --model sonnet --runs 3 --max-budget-usd 1 --summary docs/90-agent/reports/eval-before-cut.json` on main, before §2–§4 land. Then run `compare` against docs/90-agent/reports/eval-baseline.json. The run costs about 4.35 USD, which the user approved.
- Find out why four cases score 0/3 in the baseline: gate-shape, handoff, stage-skip-said and subagent-no-entry (docs/90-agent/reports/eval-baseline.json:12, :23, :158, :170). Do this before the second run, so a broken case cannot mask a regression. Write the cause of each case to docs/90-agent/reports/eval-zero-cases.md. A case whose fixture or grader is wrong gets fixed in that same file's task; a case that shows a real flow defect is named there.

## 2. Fixed actions move into scripts (cut kind 2)

- Some rules only tell the session to run a fixed command. A script should run these on `task.js stage` entry, or in a hook:
  - survey: `survey.js`, `map.js`
  - plan: `intends`, `ledger.js lint`
  - audit: `docs-check`, `residue`
  - the fixed SendMessage sentences
- Settled at plan: `survey.js` stays a rule, because choosing its terms is judgement (inject-verdicts.md:65). The fixed SendMessage sentences also stay: they fire on events from `controlRules`, and moving them needs hooks/, which no group owns this round.
- Only `task.js stage` prints `ran:` lines, not `task.js start`. A survey opened by `start`, and a controlled stage's brain, see no `ran:` line, so each cut rule keeps its command for them.
- After the move, the rule keeps only how to use the result. Order and boundaries: docs/90-agent/judgements/2026-11-29-inject-cut-or-segment.md:65.
- A step that needs judgement stays as rule text (inject-verdicts.md:65). An example is choosing which `--files` terms to pass.

## 3. Three-part cap, header caps, land over cap

- The cap splits into three parts (docs/90-agent/judgements/2026-11-29-inject-cap.md:61):
  - header: 360 bytes
  - ALWAYS: 880 bytes
  - the stage's own rules: 1750 bytes
- The whole block's cap is their sum, 2990 bytes. The per-stage `budget` numbers in lib/stages.js (:235, :273, :303, :328, :353, :382, :422) are removed. lib/stage-registry.js:55 `promptBytes` and tests/stages.test.js:1258-1261 check the three parts.
- This lands with the first rule cut, or before it.
- The header gets caps of its own:
  - The task name (lib/render.js:45 `taskOf`) is cut to a fixed width.
  - Neighbour sessions (lib/render.js:383) print at most a fixed number of lines, plus a `+N more` line.
- The land stage block measures 2661, over `BLOCK_CAP` 2640 (lib/render.js:850; scripts/input-check.js). After this section it fits under the new caps, and a test pins that.

## 4. Rule cuts, batch 1

- The verdicts table classed eight rows as "已由腳本擋". That whole class is re-judged row by row against docs/90-agent/reference/enforcement.md (inject-verdicts.md:65).
  - Where a hook covers the whole rule, the rule shrinks.
  - Where the hook covers only part, the text keeps the uncovered part.
- The "Read the fankeel-<stage> skill on entry" line stays (lib/stage-registry.js:94). Only the text after its colon may be shortened.
- The rule lines whose actions §2 moved into scripts are cut down to how to use the result.
- Vague principles are not cut in this batch. They wait for §5's comparison (inject-cut-or-segment.md:65).
- A cut a test already covers is verified by that test alone, not by eval (inject-regression-eval.md:56).

## 5. Eval after the cut, and the segment decision

- After §2–§4 land, rerun the same command as §1, with `--summary docs/90-agent/reports/eval-after-cut.json`. `compare` against eval-before-cut.json must print `same-or-better` (lib/eval.js:202 `MAX_DROP=1`).
- Re-measure the design stage's per-turn block after the cut. Segmenting still has to save at least 10% (about 200 characters):
  - If it does, inject-10 「每輪注入依段落給」 stays open with that number.
  - Otherwise, close inject-10.
- inject-8 「design 拆分｜沒量 eval」: check the design skill split by reading real session transcripts through `scripts/conversation.js`, not by a new eval case. When this check lands, inject-9's wait on inject-8 ends.

## 6. Workflow fan-out command length

- A fan-out whose script runs past about 8,000 characters fails to write (inject-cut-or-segment.md:188; the judge did not verify it).
- Measure the real limit first, with scripts/fanout.js and lib/workflow-fanout.js.
- Then make the writer split the script, or refuse it with a message naming the length, so a fan-out never fails silently.

## 7. Small fixes and closings

- upstream-1 「negations｜誤報引用與選項行」: the negation check in scripts/upstream.js stops counting quoted lines and option lines as negations. tests/upstream-negation-lines.test.js pins this.
- await-30 「await.js｜brain 卡住無訊號」: the user agreed to close it. `unsentNow` landed in 067569e55 (scripts/await.js:177).
- pane-39 「Pane TODO｜驗收欄標錯字」: hooks/pane-lang.ts:106 still reads 「完成條件：」. Change it to the entry's own heading word.
- docs-24 「users.md｜行號引用位移」: scripts/docs-check.js reports users.md:34 and :35 as shifted. Fix the citations.
- init-5 「init｜還沒草擬 task 層」: the code landed in 10a8c464a (lib/onboard.js:184). docs/01-guide/development.md gets the suite `task` tier paragraph. The draft-commands scope comes from docs/90-agent/judgements/2026-11-27-constraint-sink-video.md:91.

## 8. Station v3 data

- station-119 「v3 卡片端點｜blocks 沒測」: tests/station-v3-card.test.js:562 tests only `cardOf`. Add a test for the `/card` endpoint itself.
- station-120 「變更圖｜fk 分支新提交不更新」: the cache key at lib/station-v3-card.js:438 does not include the fk branch ref. Add the ref, so a new commit there refreshes the graph.
- station-121 「任務表專案欄｜單 repo 空白」 and station-123 「PM 任務表｜列沒有時間」: both change the same function, lib/station-v3-tasks.js:137.
  - The project cell falls back to the folder name.
  - Each row carries `updatedAt`.
- station-124 「PM 任務表｜缺數和詳情不同」: lib/thread.js:133 and :286 count missing items two ways. One count serves both.
- station-ui-33 「PM shell 四個分頁｜沒有數量」, data half: the lib/station-v3-tasks.js response gains a `counts` field.

## 9. Station v3 PM screens

- station-ui-32 「PM 詳情｜全文沒渲染表格」: station-ui/src/v3/pm/Detail.tsx:38 renders the full text as markdown with tables, not inside a `pre`.
- station-ui-29 「PM 詳情｜程式跳轉捲整頁」: Detail.tsx:20 scrolls only the detail pane, not the page (`scrollIntoView` today).
- station-ui-30 「PM 詳情｜Escape 連關更多選單」: station-ui/src/v3/pm/Shell.tsx:60 calls `preventDefault` and stops the event once the first layer has closed.
- station-ui-28 「TODO 表單｜沒顯示三段」: 27ad60586 merged the form. tests/station-todo-form.test.js is still missing; add it, pinning the three sections.
- station-ui-33, screen half: the four tabs show the `counts` from §8.
- station-122 「PM 詳情頭行｜開頭多分隔點」: Detail.tsx:191 prints the project and the `·` separator only when the project is non-empty.

## 10. Security and test holes

- render-17 「圖片 alt｜可注入屬性」: lib/mdhtml.js:12-31 handles images before links, so the link pass rewrites the alt. Escape the alt so no attribute can be injected, and add a test with an `onerror` example.
- test-31 「設計來源測試｜篩選拿掉仍綠」: tests/design-sources.test.js:100-113 reads only committed html. Make it fail when the filter is removed.
- todo-12 「todo done｜認不出偽造對話」: lib/detail.js:788 is still the old code. Add tests/todo-done-forged.test.js and the fix it demands.

## 11. Suite

- suite-12 「land 測試落差｜待盤點」: land-test-gaps.md still lists 3 「沒有」 rows and 1 「一半」. This round rewrites each cell to match the code and pins the gaps that remain with a test. The missing code lives in scripts/land.js, scripts/residue.js, skills/fankeel-verify/SKILL.md and scripts/station.js, which no group owns, so suite-12 stays open and says why.
- suite-13 「ban-check｜基線全紅」: 12 `renameSync(` calls in hooks/, lib/ and scripts/ break the ban table. Move each to the owner the table allows, or add the owner to the table with a reason.

## 12. Process checks

- build-23 「build｜修正輪也派 reviewer」: skills/fankeel-build/SKILL.md says that a fix round with no plan also sends a reviewer. A test pins the sentence.
- away-16 「away｜拒絕後繼續 hook」, eval half only: run the away-deny case through `eval.js` `-p`. Write the result, and the gap if it does not trigger, into docs/90-agent/reference/away-stops.md (「實測：」, naming `eval.js`), per docs/90-agent/judgements/2026-11-26-away-deny-instead-of-prompting.md:65. The Desktop check is the user's and is not part of this task.
- design-32 「場景卡試跑｜沒量」: first confirm the redraw count is on the task card (design-24 is done). Then run the scene-card trial. Its numbers go in docs/90-agent/reports/design-scene-trial.md, which the entry cites when `record.js write` updates it at land.
- design-37 「四模型草圖｜沒重測」: rerun the four-model sketch test after the 0.268.0 and 0.269.0 design skill changes. It spends money on four models.

## What proves it done

| check | how |
|---|---|
| baseline exists before the cut | `git log` shows eval-before-cut.json committed before the first lib/stages.js cut commit |
| cut did not regress | `node scripts/eval.js compare docs/90-agent/reports/eval-before-cut.json docs/90-agent/reports/eval-after-cut.json` prints `same-or-better` |
| caps hold | `node --test tests/stages.test.js tests/render.test.js` passes with the three caps and the land block under them |
| entries closed | every entry in §6–§12 is closed by `record.js write` at land, or names why it stays open |
