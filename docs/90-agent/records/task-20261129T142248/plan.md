# Plan — 交棒盤點：分段注入、工作流、任務卡、stage 與 redesign（task-20261129T142248）

index: docs/90-agent/plans/2026-11-29-handoff-sweep-index.md — 18 groups, 45 tasks
spec: docs/90-agent/plans/2026-11-29-handoff-sweep-design.md（R1–R24；R17 目標 3、R19 在 plan 站修正）

build order: A, C, D, F1, F3, G1, J1, J2, K, N, O 先做；B 等 A；F2 等 F1、F3；G2 等 B、G1；I 等 F2、N、J1、J2；J2 Task 3 等 J1；K Task 3 等 I Task 3；E 等 F2；M 等 F2、F3；L 等 F1。I Task 3 第 5 步拍圖留到 verify。

## Tasks

1. [A] mockup 派遣前查 Read mockup.md — hooks/guard.js, tests/mockup-read-guard.test.js
2. [B] measure the design split before and after — docs/90-agent/reports/design-split-eval.md, docs/90-agent/todo/inject-8.md
3. [B] the plan skill's split section moves into split.md — skills/fankeel-plan/SKILL.md, skills/fankeel-plan/split.md, docs/90-agent/todo/inject-9.md, tests/skill-size.test.js, tests/plan-skill-caps.test.js, tests/planindex-fields.test.js, tests/plan-planner-notes.test.js, tests/plan-planner.test.js, tests/planindex.test.js
4. [B] measure the plan split and keep or revert it — docs/90-agent/reports/design-split-eval.md, docs/90-agent/todo/inject-9.md, skills/fankeel-plan/SKILL.md, tests/skill-size.test.js, tests/plan-skill-caps.test.js, tests/planindex-fields.test.js, tests/plan-planner-notes.test.js, tests/plan-planner.test.js, tests/planindex.test.js
5. [C] survey 的 `doc differs:` 規則與模板行 — lib/stages.js, skills/registry.json, docs/90-agent/reference/enforcement.md, tests/stages-branch.test.js, tests/render.test.js
6. [C] design 分段——`designSegment` 與 `rulesFor` 只留該段規則 — lib/stages.js, skills/fankeel-survey/SKILL.md, skills/registry.json, tests/inject-segment.test.js, tests/stage-registry.test.js, tests/skill-size.test.js
7. [C] 每輪注入傳段落——`subsFor` 讀 design.md — lib/render.js, tests/inject-segment.test.js
8. [D] `todo.js done` demands this run's output or the user's words — scripts/todo.js, docs/90-agent/reference/todo.md, tests/todo-done-evidence.test.js, tests/todo-done-verify.test.js, tests/todo-done-forged.test.js, tests/todo-files.test.js
9. [D] `todo.js reopen` and `scripts/sha-only.js` — scripts/todo.js, scripts/sha-only.js, docs/90-agent/reference/todo.md, tests/sha-only.test.js
10. [D] Re-run the sha-only done entries in this repository — docs/90-agent/todo/*.md, lib/todolint.js, tests/sha-only.test.js
11. [E] 列出沒走到 land 的任務並分類 — scripts/stalled.js, tests/stalled.test.js
12. [E] `--apply` 補卡，並對本專案真跑一次 — scripts/stalled.js, tests/stalled.test.js
13. [F1] down writes the card every time, with `--reason` and a fixed end — scripts/task.js:196-210, scripts/task.js:1842-1889, scripts/record.js:764-789, tests/down-card.test.js
14. [F1] foundRefusal reads TODO ids from the task's worktree too — scripts/task.js:1042-1069, tests/found-refusal-worktree.test.js
15. [F2] 卡頭狀態、design 的回答、設計重來 — lib/taskcard.js, tests/task-card-schema.test.js, tests/card-route-e2e.test.js
16. [F2] `## 做到了沒`、`## 還欠`、schema 頁與 users.md — lib/taskcard.js, docs/90-agent/reference/task-card.md, docs/02-architecture/users.md, tests/task-card-promises.test.js, tests/card-md.test.js
17. [F3] `lib/redocount.js` 與測試 — tests/redocount.test.js
18. [F3] 判決驗收句寫明來源與試數結果 — docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md:201-201
19. [G1] merge 前移開撞名的未追蹤檔 — scripts/land.js, tests/land-untracked-clash.test.js
20. [G1] release 只跑進了 git 的測試；residue 列出沒進 git 的測試檔 — scripts/land.js, scripts/residue.js, tests/land-tracked-tests.test.js
21. [G2] main's red count, in lib, on the CLI and the station page; the detail fallback keeps `history` — lib/mainred.js, scripts/station.js:1150-2012, docs/90-agent/reference/station.md:270-890, tests/main-red.test.js, tests/station-doc.test.js, tests/station-detail-history.test.js
22. [G2] verify and audit text, the record's 落地了沒 column, the land-gaps pins — skills/fankeel-verify/SKILL.md, skills/fankeel-audit/SKILL.md, docs/90-agent/records/2026-11-28-land-test-gaps.md, tests/main-red.test.js, tests/land-gaps.test.js
23. [G2] R3 verify half — split verify only if B's verdict, the budget and its own eval allow it — skills/fankeel-verify/SKILL.md, skills/fankeel-verify/render.md, docs/90-agent/reports/verify-split-eval.md, tests/mockup-match.test.js, tests/render-preflight.test.js, tests/render-quality.test.js, tests/render-reviewer-layout.test.js, tests/render-walk.test.js, tests/blocks.test.js, tests/skills.test.js, tests/render-json-repo.test.js
24. [I] parseCardMd 讀卡頭、做到了沒、還欠、設計重來，session 頁 CardTab 列出來 — lib/gatepage.js, station-ui/src/components/Session.tsx, tests/gatepage-records.test.js, tests/fixtures/station-card/card.md, station-ui/src/components/Session.test.tsx
25. [I] 工作頁 TaskCard 照方向 A 重排 — station-ui/src/components/Work.tsx, station-ui/src/components/Work.css, docs/90-agent/records/task-20261129T142248/mockup.html, station-ui/src/components/Work.test.tsx
26. [I] fixture station、bundle 重建、work-card 拍圖 — assets/station-v2/app.js, assets/station-v2/app.css, tests/fixtures/station-card/station.js
27. [J1] station-122 與 station-ui-29 — 頭行與跳轉的守門 — station-ui/src/v3/pm/jump.test.tsx
28. [J1] station-ui-32 UI 半邊 — 全文表格不靠 GatePage — station-ui/src/v3/pm/report-table.test.tsx
29. [J1] station-ui-31 — 刪 v3 舊首頁與舊關卡頁 — station-ui/src/v3/home/index.ts, station-ui/src/v3/task/index.ts, station-ui/src/v3/task/gate.css, station-ui/src/v3/task/GateAnswer.test.tsx, station-ui/src/v3/render-fixes2.test.tsx, station-ui/src/components/GatePage.test.tsx, tests/v3-dead-pages.test.js
30. [J2] 在跑的列寫「在跑 N 分前」 — station-ui/src/v3/pm/Tasks.tsx, station-ui/src/v3/pm/Tasks-age.test.tsx
31. [J2] 已做完的三條重跑驗收、存證據 — .fankeel/build/task-20261129T142248/evidence/station-ui-30.txt, .fankeel/build/task-20261129T142248/evidence/station-124.txt, .fankeel/build/task-20261129T142248/evidence/station-ui-33.txt
32. [J2] rebuild the v3 bundle — assets/station-v3/app.js, assets/station-v3/app.css
33. [K] ledger 記每個任務的開始與結束 — scripts/ledger.js:430-1170, tests/pane-build-progress.test.js
34. [K] Pane tasks 分頁的計畫步驟逐列畫 ledger 的耗時 — hooks/pane-status.ts:290-835, hooks/pane.ts:1-374, tests/pane-build-progress.test.js
35. [K] pane-todo 豁免、render reviewer 照豁免判、work-card 頁；R18 兩頁重跑 — .fankeel/render.json, tests/pane-todo-press.test.js, agents/fankeel-render-reviewer.md, tests/pm-gate-render-rows.test.js
36. [L] re-measure the three hook comments — hooks/agent-end.js:27-33, hooks/title.js:4-11, hooks/pane-agents.ts:1-9
37. [L] re-measure the reference-page sentences — docs/90-agent/reference/subagents.md, docs/90-agent/reference/registry.md:945
38. [L] registry.md names `downReason` and `downAt` — docs/90-agent/reference/registry.md:380-397
39. [M] 量測腳本寫出報告的量測與機械結論 — docs/90-agent/reports/design-scene-trial.md
40. [M] 人讀複核、給使用者的清單、記回 design-32 — docs/90-agent/reports/design-scene-trial.md, docs/90-agent/todo/design-32.md
41. [N] 答案檔逐題追加，讀者照舊拿最新 — lib/handoff.js:200-1520, tests/station-remote.test.js:170, tests/resume.test.js:414, tests/resume-board-changes.test.js:96-97, 106-107, tests/gate-history.test.js
42. [N] gate 頁列出過去的關卡 — station-ui/src/components/GatePage.tsx, station-ui/src/components/GatePage-history.test.tsx
43. [N] station 把過去的關卡送進 gate detail，並帶 main 紅燈 — lib/station.js:800-1617, lib/station-v3-card.js:17-270, tests/gate-history.test.js
44. [O] comment-refs.js scanner and its tests — scripts/comment-refs.js, tests/comment-refs.test.js
45. [O] time it on Trovara, wire it by the result, tell the implementer — scripts/docs-check.js:593-608, scripts/docs-audit.js:1241-1277, agents/fankeel-implementer.md:88-92, tests/comment-refs.test.js

constraints: each group plan's Global Constraints from map.js and the files it touches (commit.format, CommonJS, indent per directory, tests/tmp.js); one owner per path (index owns column, 共用介面 for every crossing).
lint: `ledger.js --plan <index> lint` clean; each group plan alone lints clean except "no ## Coverage row" for R-sections other groups own.
intends: 60 paths from the 18 group plans (the design has no file table). `task.js stage plan` did not run intends/lint: planFileFor looks in the main checkout, not the worktree — noted, not fixed here.
reviewer: 18 reviewers, 8 clean, 18 gaps in 10 groups, fixed (J1 test edits written out instead of a deleted notes file; B planindex test, shell vars; E merged-then-deleted branch now gets a card; F2 repo-relative evidence, TODO links, e2e test; N resume-board test; C survey template copy; D, F3, I, K Files lines). Index lint clean after.

Delete: station-ui/src/v3/home/Home.tsx, Home.test.tsx, Rail.tsx, Rail.test.tsx, station-ui/src/v3/task/GatePage.tsx (J1 Task 3, station-ui-31) — via fankeel-mover.

Land-time items: .fankeel/build/task-20261129T142248/plan-fixes.md (survey cap 27100→27200 before verify; verify/plan cap and cite fixes if a split is kept; F2 evidence paths need verify reports copied into records — TODO if not).

Spend: verify-split eval ~1.45 USD (G2 Task 3 stops without approval) — asked as a separate question at this gate. J1's 「抽 renderer」 became an assertion that Detail does not depend on GatePage.

```json gate
{
  "plain": {
    "done": "做了什麼：我把 R1–R24 拆成 18 組、45 個工作，18 位 reviewer 查出 10 組共 18 個漏洞，我都修好並 commit 了，索引檢查通過。",
    "result": "結果：先平行做 A、C、D、F1、F3、G1、J1、J2、K、N、O，其餘照依賴順序接上；J1 會刪 v3 舊首頁與舊關卡頁的 5 個檔。",
    "decide": "要你決定：照這份計畫開始 build，並決定 verify 拆分的 eval 要不要多花約 1.45 美元。",
    "risk": "還沒驗過或有風險：計畫裡的測試都還沒實跑；survey 的大小上限要在 verify 前調高；卡片上的 verify 證據連結可能開不了，land 時檢查；J1 的「抽 renderer」改成只斷言不依賴 GatePage。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : 交棒盤點，照這份 18 組計畫開始 build？",
      "options": [
        { "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "照 index 18 組 45 個工作開工；Delete: v3 Home.tsx、Home.test.tsx、Rail.tsx、Rail.test.tsx、GatePage.tsx；之後每站走 Recommended" },
        { "label": "Go to Build — 每站照問", "description": "一樣照這份計畫開工、刪同樣 5 個檔；但 build 之後每一站的 gate 都停下來等你回答" },
        { "label": "Stay in Plan", "description": "留在 plan 調範圍，例如拿掉 M 場景卡試跑或 G2 的 verify 拆分" },
        { "label": "暫停 Plan", "description": "停在 plan，計畫留在磁碟上；next 設成「回來從 A、C、D 等第一批開始 build」" }
      ]
    }
  ],
  "next": "計畫已過 lint 與 18 位 reviewer：18 組 45 個工作；回來從第一批 A、C、D、F1、F3、G1、J1、J2、K、N、O 開始 build。"
}
```
