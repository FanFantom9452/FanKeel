# 任務卡：補齊工作流缺口：中途提問與 gate、commit 檔格式、brain 卡住確認、交棒拒絕 hook 實測、Workflow 扇出實跑

狀態：停在 land
停下原因：沒寫原因
最後一題：Verify→Land→Go to Land (Recommended)

總耗時：1h15m　拆出任務：無

## 要求

補齊工作流缺口：中途提問與 gate、commit 檔格式、brain 卡住確認、交棒拒絕 hook 實測、Workflow 扇出實跑

## 做到了沒

- R1｜沒做｜hooks/gate.js 的 `emit`（:419）照樣呼叫 `registry.gateOpen(root, sid)`，因為 `gateAt` 和 `waited[stage]` 還要靠它記錄等待時間；只有 `isGate(mine, base) || backGate(mine, base)` 成立時，才傳入 `{ stage, hash }`，讓它寫 `gateAsked`。`base` 就是 hashOf 用的那組 questions。｜無
- R2｜沒做｜在 tests/gate.test.js 加一例：build 中途問一題之後，`gateAsked` 仍是空的，`gateAt` 有值；接著問階段尾的 gate，`gateAsked.stage` 變成 build。｜無
- R3｜沒做｜scripts/commit.js：先對還沒 trimStart 的 `body.slice(into[0].length)` 檢查，開頭就是空行時，回 `commit.js: no paths after the into line` 並 exit 1。訊息只有一段時，原本已經會報「no blank line」；這次補的是訊息有兩段以上、第一段被當成路徑的情形。｜無
- R4｜沒做｜agents/fankeel-brain.md:33 那句長句之後，另起一句：「`into <path>` 的下一行起逐行列路徑，然後空一行，再寫訊息。」lib/stages.js 的 COMMIT_RULE 不提格式，所以不動。｜無
- R5｜沒做｜新增 tests/commit-into-nopath.test.js：commit 檔是 `into` 行、空行、兩段訊息。改之前，結果是 exit 0 且訊息的第一行進了提交的路徑，或是 git 回 pathspec 錯誤；改之後是 exit 1，輸出剛好是 `commit.js: no paths after the into line`，而且 HEAD 沒有變。｜無
- R6｜劃掉｜evals/away-deny eval case｜不做。eval.js 跑的是 `claude -p`，scaffold 沒辦法把 session 紀錄設成離開狀態，`-p` 也不一定會觸發 PermissionRequest，所以跑出來的結果證明不了這支 hook（design review 第 6 點）。
- R7｜沒做｜Desktop 實測，Dispatch: user。你在一個 Desktop session 執行 `task.js away` 之後，讓它跑一個 allow 清單以外的呼叫。build 用 `.fankeel/build/intercepts/<日>.jsonl` 裡有沒有 away-deny 那一列來判斷，也看收工清單有沒有排進去、這一輪有沒有繼續。｜無
- R8｜沒做｜把結果用「實測：」開頭，寫進 docs/90-agent/reference/away-stops.md 的 cc 列（:38）。有觸發就刪掉 :48「未解」裡 issue #99887 那行；沒觸發就照判定退回 A：拆掉 hooks/away-deny.js 和 plugin.json 裡的註冊，缺口留在「未解」。｜無
- R9｜沒做｜在 docs/90-agent/reference/subagents.md 列 Workflow 實跑的那一節（:394-421 附近）加一行：11-30 的 verify 扇出實際跑完，報告帶回 render 審查和 adversary 兩個結果，證據是 .fankeel/build/task-20261129T142248/verify.md:29。｜無
- R10｜沒做｜land 時，由 record.js 印出 `todo.js done` 行，主 session 照著執行，結掉 await-30（brain 卡住偵測）和 dispatch-2（Workflow 扇出）；gate-30、stage-agents-20 在 R1 到 R5 通過之後結案；away-16 要等 R7 有結果才結案。｜無

## 還欠

- 你｜R1 沒做，決定要做還是劃掉：hooks/gate.js 的 `emit`（:419）照樣呼叫 `regist…｜[關卡](#/work/ba97e2ca/gate)
- 你｜R2 沒做，決定要做還是劃掉：在 tests/gate.test.js 加一例：build 中途問一題之後，`…｜[關卡](#/work/ba97e2ca/gate)
- 你｜R3 沒做，決定要做還是劃掉：scripts/commit.js：先對還沒 trimStart 的 `body…｜[關卡](#/work/ba97e2ca/gate)
- 你｜R4 沒做，決定要做還是劃掉：agents/fankeel-brain.md:33 那句長句之後，另起一句：「…｜[關卡](#/work/ba97e2ca/gate)
- 你｜R5 沒做，決定要做還是劃掉：新增 tests/commit-into-nopath.test.js：comm…｜[關卡](#/work/ba97e2ca/gate)
- 你｜R7 沒做，決定要做還是劃掉：Desktop 實測，Dispatch: user。你在一個 Desktop s…｜[關卡](#/work/ba97e2ca/gate)
- 你｜R8 沒做，決定要做還是劃掉：把結果用「實測：」開頭，寫進 docs/90-agent/reference/a…｜[關卡](#/work/ba97e2ca/gate)
- 你｜R9 沒做，決定要做還是劃掉：在 docs/90-agent/reference/subagents.md 列…｜[關卡](#/work/ba97e2ca/gate)
- 你｜R10 沒做，決定要做還是劃掉：land 時，由 record.js 印出 `todo.js done` 行，主…｜[關卡](#/work/ba97e2ca/gate)
- agent｜land.md 還沒寫｜gate-30
- 你｜停在 land：沒寫原因｜[關卡](#/work/ba97e2ca/gate)

## 決定

- survey：Survey -> Design | fankeel : 補齊工作流缺口，照 bounded 進 design 嗎？ → Go to Design (Recommended)
- survey：brain 卡住偵測（已落地）與 Workflow 扇出（11-30 已實跑）要用現有證據結案嗎？ → 兩條都結 (Recommended)
- build：Build -> Verify | fankeel : 補齊工作流缺口，build 完成並修了一輪，要進 verify 嗎？ → Go to Verify (Recommended)
- verify：Verify -> Land | fankeel : 補齊工作流缺口，驗證通過，要進 land 嗎？ → Go to Land (Recommended)
- design：Design -> Build | fankeel : 補齊工作流缺口，照這個做法進 build 嗎？ → 未回
- design：拒絕 hook 的 Desktop 實測什麼時候做？ → 未回
- design：Design -> Build | fankeel : 補齊工作流缺口，照這個做法進 build 嗎？ → Go to Build — 交棒，之後全部走 Recommended (Recommended)
- design：拒絕 hook 的 Desktop 實測什麼時候做？ → verify 時我來做 (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-30 | 6m | 15k tok | [survey.md](survey.md) |
| design | 2026-11-30 | 5m | 33k tok | [design.md](design.md) |
| build | 2026-11-30 | 24m | 23k tok | [build.md](build.md) |
| verify | 2026-11-30 | 16m | 12k tok | [verify.md](verify.md) |
| land | 2026-11-30 | 24m | 24k tok | land.md（還沒寫） |

收尾距離：領先 0、落後 0、沒推 22

設計重來：0 次（停留）

## 攔截

- 共 11 次
- guard other：4 次
- gate preanswer：2 次
- budget other：1 次
- gate gate19-format：1 次
- guard controlled-stage：1 次
- guard delete：1 次
- guard merge：1 次

## Commit

- `c169bb905` fix: mid-stage question no longer records gateAsked
- `7d629fdda` fix: refuse a commit file with no paths after into
- `a7ea021bc` docs: note verify fan-out returned render and adversary results
- `178eacc97` fix: review findings on into-line test and verify citation

## 檔案

- agents/
  - `fankeel-brain.md`
- docs/
  - 90-agent/
    - reference/
      - `subagents.md`
- hooks/
  - `gate.js`
- scripts/
  - `commit.js`
- tests/
  - `commit-into-nopath.test.js`
  - `commit-worktree.test.js`
  - `gate.test.js`
