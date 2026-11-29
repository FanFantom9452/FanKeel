# 任務卡：TODO 全表盤點：逐條判定，再和使用者討論工作流相關條目

總耗時：5h36m　拆出任務：無

## 要求

逐條盤點 TODO，跑兩輪 eval 量注入縮減，順手把能做的條目做完

## 決定

- survey：Survey -> Plan | fankeel : TODO 全表盤點，plan 要怎麼排這次的範圍？ → Go to Plan (Recommended)
- build：Build -> Verify | fankeel : TODO 全表盤點，要現在進 Verify 嗎？ → Go to Verify (Recommended)
- build：Build -> Verify | fankeel : TODO 全表盤點，修正輪做完了，要進 Verify 嗎？ → Go to Verify (Recommended)
- build：Build -> Verify | fankeel : 兩個畫面問題處理完，進 Verify 重拍嗎？ → Go to Verify (Recommended)
- verify：Verify -> Build | fankeel : TODO 全表盤點，這版要怎麼處理？ → Back to Build (Recommended)
- verify：Verify -> Land | fankeel : TODO 全表盤點，渲染瑕疵還在，怎麼處理？ → 暫停 (Recommended)
- verify：Verify -> Land | fankeel : TODO 全表盤點，重拍都過了，進 Land 嗎？ → Go to Land (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-29 | 59m | 15k tok | [survey.md](survey.md) |
| plan | 2026-11-29 | 39m | 203k tok | [plan.md](plan.md) |
| build | 2026-11-29 | 1h50m | 57k tok | [build.md](build.md) |
| verify | 2026-11-29 | 22m | — | [verify.md](verify.md) |
| build | 2026-11-29 | 22m | — | [build-2.md](build-2.md) |
| verify | 2026-11-29 | 13m | — | [verify-2.md](verify-2.md) |
| build | 2026-11-29 | 31m | — | [build-3.md](build-3.md) |
| verify | 2026-11-29 | 24m | — | [verify-3.md](verify-3.md) |
| land | 2026-11-29 | 16m | 28k tok | land.md（還沒寫） |

收尾距離：領先 0、落後 0、沒推 3885

## 攔截

- 共 124 次
- budget other：54 次
- guard read-only-agent：18 次
- guard delete：14 次
- guard other：9 次
- gate preanswer：7 次
- stop idle-stage：6 次
- guard controlled-stage：4 次
- gate survey-links：2 次
- guard one-await：2 次
- wrap-up away-wrap-up：2 次
- gate away-unanswered：1 次
- gate plain-shape：1 次
- guard launch：1 次
- relay-cap other：1 次
- wake-gate other：1 次
- wrap-up other：1 次

## Commit

- `f4a78be04` docs: four judgements on per-turn injection rules
- `a4334892d` fix: exclude gate-shape and handoff from headless eval
- `2a7ea7b34` fix: eval graders read the trace, at most one reader
- `acf7fd34d` fix: upstream negations skip quoted words and option lines
- `00c3887d0` fix: pane TODO accept label reads 驗收 for a three-section entry
- `250cc3be8` docs: users.md line citations
- `7f20c9ae9` fix: change map refreshes on a new fk/ branch commit
- `64eb7e2fd` fix: summaryOf gaps agree with the thread panel
- `5ab08e4d6` fix: task rows read the folder name as project and carry updatedAt
- `6f74352b4` fix: render rows for the PM report table
- `185208af3` fix: image alt and src cannot inject markup
- `617d48dae` test: design sources filters go red when removed
- `ce7e79350` fix: todo done refuses a forged conversation file
- `fa6d51488` fix: ban-check allow entries carry a max count
- `adddf848a` docs: land test gaps record pinned by a test
- `f4db35475` fix: measured fan-out command length
- `dc5c3bcab` docs: eval-zero-cases stage-skip-said stops at build
- `606ee68c4` fix: pane accept label follows where done came from
- `bc762ac69` fix: fan-out cut wording says one session measured it
- `ddc544c8d` fix: todo done fails closed on a caller with no transcript
- `921737042` fix: ban-check table judges every renameSync call
- `1065eb90b` fix: station v3 tasks answer counts for the shell tabs
- `83f57f120` docs: eval baseline before the injection cut
- `982fbb7e2` test: card endpoint answers the change map blocks
- `161ea2282` feat: fanout.js add and write --pending send a long fan-out in parts
- `8b9363e92` fix: PM detail head has no leading dot and jumps scroll the pane
- `d1125a567` feat: task.js stage runs its fixed commands and prints ran: lines
- `9446f1ed0` fix: a fix round with no plan still sends the reviewer
- `df7177502` fix: PM detail draws a stage report's markdown tables
- `eddadf26d` feat: task.js stage plan runs intends and lint once a plan is written
- `ffa9167c0` docs: agents and mockup say a long fan-out goes in parts
- `aadf47d52` fix: PM shell Escape closes only the top layer
- `60bd6e7bf` feat: injection cap is three parts in bytes
- `b20d8e498` feat: PM shell tabs show their counts
- `0a697e452` feat: header caps task name and neighbour lines, and the fan-out parts line
- `710f78312` chore: station v3 bundle after H1 and H2
- `be029eca1` test: whole-injection readable-size cap 3500
- `98a360382` feat: stage rules read the ran: lines and the eight 已由腳本擋 rows are re-judged
- `fe5f0e899` test: POST /todo returns every refusal line for the three sections
- `3905d7d1d` docs: enforcement.md citations follow the current lines
- `2a36a9333` test: fankeel-build skill cap 48400 for the fix-round sentence
- `32db4a2e1` fix: input-check labels the injection cap in bytes
- `2eec05141` docs: pages state the three-part injection cap
- `21be88814` docs: design block re-measure and the segment decision
- `ca1cca7c7` docs: design split transcripts — the mockup read leaks
- `335aa7064` test: registry, subagents and fankeel skill state the three-part cap
- `9cd20bfa2` docs: eval after the injection cut
- `9fbe4c559` fix: pins and citations this build moved
- `74e1edf60` fix: header cap holds for long and CJK task names
- `469bc7ffa` fix: Escape layer test no longer passes on an empty list
- `51aa9ae31` docs: three-part cap in pipeline and scanners, sources rows for this build
- `319680925` fix: short threads pages are followed on their own; PM counts guarded on every tab
- `5a0e4342c` fix: build review check fits the SKILL.md byte cap

## 檔案

- .fankeel/
  - `render.json`
  - `suite.json`
- agents/
  - `fankeel-brain.md`
  - `fankeel-judge.md`
- assets/
  - station-v3/
    - `app.js`
- docs/
  - 01-guide/
    - `development.md`
    - `scanners.md`
  - 02-architecture/
    - `pipeline.md`
    - `users.md`
  - 90-agent/
    - judgements/
      - `2026-11-29-inject-cap.html`
      - `2026-11-29-inject-cap.md`
      - `2026-11-29-inject-cut-or-segment.html`
      - `2026-11-29-inject-cut-or-segment.md`
      - `2026-11-29-inject-regression-eval.html`
      - `2026-11-29-inject-regression-eval.md`
      - `2026-11-29-inject-verdicts.html`
      - `2026-11-29-inject-verdicts.md`
      - batches/
        - `2026-11-29-inject-regression-eval.html`
    - records/
      - `2026-11-28-land-test-gaps.md`
    - reference/
      - `enforcement.md`
      - `profile-keys.md`
      - `registry.md`
      - `sources.md`
      - `subagents.md`
    - reports/
      - `design-split-transcripts.md`
      - `eval-after-cut.json`
      - `eval-before-cut.json`
      - `eval-zero-cases.md`
      - `inject-segment-measure.md`
  - `README.md`
- evals/
  - gate-shape/
    - `prompt.md`
  - handoff/
    - `prompt.md`
  - stage-skip-said/
    - graders/
      - `says-which-stages-skipped.md`
  - subagent-no-entry/
    - graders/
      - `dispatches-a-reader.md`
- hooks/
  - `pane-lang.ts`
  - `pane-status.ts`
  - `pane-survey.ts`
- lib/
  - `children.js`
  - `detail.js`
  - `mdhtml.js`
  - `render.js`
  - `stage-registry.js`
  - `stages.js`
  - `station-v3-card.js`
  - `station-v3-tasks.js`
  - `thread.js`
  - `upstream.js`
  - `workflow-fanout.js`
- scripts/
  - `ban-check.js`
  - `fanout.js`
  - `input-check.js`
  - `task.js`
  - `todo.js`
- skills/
  - fankeel/
    - `SKILL.md`
  - fankeel-build/
    - `SKILL.md`
  - fankeel-design/
    - `mockup.md`
  - fankeel-verify/
    - `SKILL.md`
  - `registry.json`
- station-ui/
  - src/
    - v3/
      - pm/
        - `Detail-head.test.tsx`
        - `Detail.test.tsx`
        - `Detail.tsx`
        - `Shell.tsx`
        - `escape-layers.test.tsx`
        - `jump.test.tsx`
        - `report-table.test.tsx`
        - `shell-counts.test.tsx`
      - pm-tabs/
        - `CrossTab.test.tsx`
        - `CrossTab.tsx`
        - `model.ts`
- tests/
  - `ban-check.test.js`
  - `build-review-checks.test.js`
  - `commit-req.test.js`
  - `design-sources.test.js`
  - `fanout-length.test.js`
  - `fanout-rules.test.js`
  - `inject-caps.test.js`
  - `inject-docs.test.js`
  - `input-check.test.js`
  - `land-gaps.test.js`
  - `mdhtml.test.js`
  - `pane-survey.test.js`
  - `pane-todo-accept-label.test.js`
  - `pane-todo-press.test.js`
  - `pm-gate-render-rows.test.js`
  - `profile.test.js`
  - `render.test.js`
  - `resume.test.js`
  - `skill-size.test.js`
  - `stage-ran.test.js`
  - `stage-registry.test.js`
  - `stages-intends.test.js`
  - `stages.test.js`
  - `station-todo-form.test.js`
  - `station-v3-card.test.js`
  - `station-v3-task-project.test.js`
  - `station-v3-task-updated.test.js`
  - `station-v3-tasks-counts.test.js`
  - `station-v3-tasks.test.js`
  - `thread-gap-agree.test.js`
  - `thread.test.js`
  - `todo-done-forged.test.js`
  - `todo-done-verify.test.js`
  - `todo-gap-wording-b.test.js`
  - `todo-skill-wording-a.test.js`
  - `upstream-negation-lines.test.js`
  - `upstream-negation.test.js`
  - `users-doc-lines.test.js`
  - `worktree-land-order.test.js`
