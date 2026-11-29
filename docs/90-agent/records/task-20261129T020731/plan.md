# Plan — TODO 全表盤點（task-20261129T020731）

index: docs/90-agent/plans/2026-11-29-todo-patrol-index.md — 15 groups, 41 tasks
spec: docs/90-agent/plans/2026-11-29-todo-patrol-design.md (§2 and §11–§12 amended at plan: survey.js and the SendMessage sentences stay rules; suite-12 stays open; away-16 writes into away-stops.md)

build order: A; then B, E, F, G1, G2, H1, I, J, K1, K2 at once; then C (after B, E) and H2 (after G2); then C2 and D (after C). After H1 and H2, one `npm --prefix station-ui run build` and commit `assets/station-v3/` before verify.

## Tasks

1. [A] Run the four 0/3 cases once each and exclude the ones a headless run cannot ask — evals/gate-shape/prompt.md, evals/handoff/prompt.md
2. [A] Fix the stage-skip-said and subagent-no-entry graders and write the four causes — evals/stage-skip-said/graders/says-which-stages-skipped.md, evals/subagent-no-entry/graders/dispatches-a-reader.md, docs/90-agent/reports/eval-zero-cases.md
3. [A] Pin the pre-cut baseline and compare it with the 11-07 one — docs/90-agent/reports/eval-before-cut.json, docs/90-agent/reports/eval-zero-cases.md
4. [B] `ran:` lines for survey, plan and audit — scripts/task.js, tests/stage-ran.test.js
5. [B] plan runs intends and lint once a plan is written — scripts/task.js, tests/stage-ran.test.js
6. [C] Three-part cap in bytes — lib/render.js, lib/stage-registry.js, skills/registry.json, tests/inject-caps.test.js, tests/stages.test.js, tests/stage-registry.test.js, tests/profile.test.js, tests/input-check.test.js
7. [C] Header caps, and the fan-out parts line — lib/render.js, tests/render.test.js
8. [C] Re-judge the eight 已由腳本擋 rows, cut the rules B's `ran:` lines replace — lib/stages.js, docs/90-agent/reference/enforcement.md, skills/registry.json, tests/stages.test.js, tests/stages-intends.test.js
9. [C2] input-check labels the block in bytes — scripts/input-check.js, tests/inject-docs.test.js
10. [C2] The three pages state the three-part cap — docs/90-agent/reference/registry.md, docs/90-agent/reference/subagents.md, skills/fankeel/SKILL.md, tests/inject-docs.test.js
11. [D] Second eval run and compare — docs/90-agent/reports/eval-after-cut.json
12. [D] Design block re-measure and the segment decision — docs/90-agent/reports/inject-segment-measure.md
13. [D] inject-8 — design split checked from real transcripts — docs/90-agent/reports/design-split-transcripts.md
14. [E] Measure the cut and name it in lib/workflow-fanout.js — lib/workflow-fanout.js, tests/fanout-length.test.js
15. [E] fanout.js takes the items in parts — scripts/fanout.js, lib/children.js, tests/fanout-length.test.js
16. [E] The three rule files send a long fan-out in parts — agents/fankeel-judge.md, agents/fankeel-brain.md, skills/fankeel-design/mockup.md, tests/fanout-rules.test.js
17. [F] negations skips quoted, option and TODO-list lines — lib/upstream.js, tests/upstream-negation-lines.test.js, tests/upstream-negation.test.js
18. [F] the Pane's TODO detail says 驗收 for a three-section entry — hooks/pane-lang.ts, hooks/pane-status.ts, tests/pane-todo-accept-label.test.js, tests/pane-todo-press.test.js
19. [F] users.md citations and the init draft of the task tier — docs/02-architecture/users.md, docs/01-guide/development.md, tests/users-doc-lines.test.js
20. [G1] change map key carries the fk/ branch tip — lib/station-v3-card.js, tests/station-v3-card.test.js
21. [G1] the /card route answers the change map — tests/station-v3-card.test.js
22. [G2] one gap count for the table and the panel — lib/thread.js, tests/thread.test.js, tests/thread-gap-agree.test.js
23. [G2] project falls back to the folder name, rows carry updatedAt — lib/station-v3-tasks.js, tests/station-v3-task-project.test.js, tests/station-v3-task-updated.test.js
24. [G2] counts for the four tabs — lib/station-v3-tasks.js, tests/station-v3-tasks.test.js, tests/station-v3-tasks-counts.test.js
25. [H1] head line without an empty project, jump scrolls only the detail pane — station-ui/src/v3/pm/Detail.tsx, station-ui/src/v3/pm/Detail-head.test.tsx, station-ui/src/v3/pm/jump.test.tsx
26. [H1] the full report draws markdown tables as tables — station-ui/src/v3/pm/Detail.tsx, station-ui/src/v3/pm/Detail.test.tsx, station-ui/src/v3/pm/report-table.test.tsx
27. [H1] render rows for the wide report table in the PM detail — .fankeel/render.json, tests/pm-gate-render-rows.test.js
28. [H2] Escape closes only the top layer — station-ui/src/v3/pm/Shell.tsx, station-ui/src/v3/pm/escape-layers.test.tsx
29. [H2] the four tabs show their counts — station-ui/src/v3/pm/Shell.tsx, station-ui/src/v3/pm/shell-counts.test.tsx
30. [H2] POST /todo returns every refusal line for the three sections — tests/station-todo-form.test.js
31. [I] an image's src and alt cannot carry link or bold markup — lib/mdhtml.js, tests/mdhtml.test.js
32. [I] design-sources tests run the filter itself — tests/design-sources.test.js
33. [I] todo.js done refuses a transcript Claude Code did not write — lib/detail.js, scripts/todo.js, tests/todo-done-forged.test.js, tests/todo-done-verify.test.js
34. [J] ban-check — counted allow entries with a reason — scripts/ban-check.js, tests/ban-check.test.js
35. [J] the ban table judges the 11 renameSync( calls — .fankeel/suite.json, tests/ban-check.test.js
36. [J] the land-test-gaps record held to the code — docs/90-agent/records/2026-11-28-land-test-gaps.md, tests/land-gaps.test.js
37. [K1] build-23 — a fix round with no plan still sends its reviewers — skills/fankeel-build/SKILL.md, tests/build-review-checks.test.js
38. [K1] away-16 — run the away-deny case once through eval.js -p and record it — docs/90-agent/reports/away-deny-eval.md, docs/90-agent/reference/away-stops.md
39. [K2] scene-card trial on five design.md files (design-32) — docs/90-agent/reports/design-scene-trial.md
40. [K2] four-model sketches drawn, third run (design-37) — .fankeel/build/task-20261129T020731/design.md, docs/90-agent/reports/evidence/four-model-station-retest/
41. [K2] three-run comparison written down (design-37) — docs/90-agent/reports/evidence/four-model-station-retest/compare.html, docs/90-agent/reports/evidence/four-model-station-retest/design.md

constraints: each group plan's Global Constraints, generated from the files it touches (profile `commit.format`, CommonJS, indent per directory, tests/tmp.js for temp dirs); one owner per path (index owns column); no file deleted.
lint: `ledger.js --plan <index> lint` clean; each group plan lints clean except "promise with no task" for spec sections other groups own.
intends: 60 paths; neighbours: none overlapping (the Pane hover session also touches hooks/pane-status.ts — F waits for it to land or rebases on it).
reviewer: 15 reviewers, 27 gaps, fixed (D measures both sides in bytes and copies the old tree with git archive, no worktree; H2 no longer edits scripts/station.js; C, C2, K1 stale lines; G2/H2 counts shape; cites in E, F, J; A checks the branch is main).

Stays open after this task, by design: suite-12 (missing code lives in files no group owns), station-ui-28's form half, station-123's screen half (Tasks.tsx/api.ts unowned), init-5 (needs your Trovara init run), design-32 likely, away-16's Desktop half, inject-10 depending on D's number.

Spend beyond the two approved evals (2 × ~4.35 USD): A's four single-case runs ~0.56 USD, K1's away-deny run ≤1 USD, K2's four-model sketches ~3.3 USD.

```json gate
{
  "plain": {
    "done": "我把這次範圍拆成 15 組、41 個工作，15 位 reviewer 查出的 27 個漏洞都修好了，計畫檢查全部通過。",
    "result": "先在 main 跑第一輪 eval 當基準，接著平行做 10 組，然後做注入縮減，最後跑第二輪 eval 來比較。",
    "decide": "你要決定照這份計畫開始 build，還是先調整範圍，例如把按需載入加進來。",
    "risk": "兩輪 eval 之外另外約花 4.9 美元；gate-shape 與 handoff 兩題在無頭模式下問不了人，所以 eval 不檢查 gate 有沒有問；land 測試落差等 6 條會留著不關。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 全表盤點，照這份 15 組計畫開始 build？",
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "照 index 的 15 組 41 個工作開工，先跑 A 組基準 eval；不刪任何檔；之後每站都走 Recommended，你可以先離開。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "一樣照這份計畫開工，不刪任何檔；但 build 之後的每一站 gate 都停下來等你回答。"
        },
        {
          "label": "Stay in Plan",
          "description": "留在 plan 調整範圍，例如把按需載入（.claude/rules/ 依路徑載入規則）加進這輪，或拿掉 K2 那筆約 3.3 美元的四模型重測。"
        },
        {
          "label": "暫停 Plan",
          "description": "停在 plan，計畫留在磁碟上，next 設成「回來從 A 組基準 eval 開始 build」。"
        }
      ]
    }
  ],
  "next": "計畫已過 lint 和 reviewer：15 組 41 個工作；回來從 A 組 eval 基準開始 build。"
}
```
