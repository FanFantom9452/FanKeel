---
status: design-intent
task: task-20261113T220349
---

# land 步驟紀錄、land 鎖、audit 被拒紀錄

來源：TODO「land 紀錄｜原狀存檔續跑」與「audit｜被拒的刪減會重提」，11-14 盤點 survey gate 決定這輪一起設計。land 部分併入 docs/90-agent/judgements/2026-11-13-parallel-sessions-overlap.md:78 的「先給 scripts/land.js 加鎖」。

## 1. land 步驟紀錄

- 新增 `lib/landlog.js`：一個 task 一份 `.fankeel/build/task-<started>/land-log.jsonl`，每行 `{step, phase: "begin"|"done", at, data}`；用 `fs.appendFileSync` 逐行附加，讀時略過最後一行殘缺的 JSON。
- 匯出 `begin(file, step, data)`、`done(file, step, data)`、`state(file)` → `{ [step]: {phase, data} }`；不另做框架。
- 記錄的步驟固定四個，都是重跑會重複副作用的：`merge`（data：base、sha）、`version`（data：from、to）、`record`（data：anchor）、`card`（task card commit）。worktree remove、branch -d、scratch、procs 已冪等或由 sweep 收，不記。
- `scripts/land.js merge`：步驟為 done 時印 `already done: merge <sha>` 並 exit 0，不再合併；begin 沒 done 時（中斷在合併中），檢查 sha 是否已在 HEAD 歷史裡，在就補 done，不在就照常合併。
- `scripts/version.js <next>`：在 task 有 land-log 時，`version` 已 done 而 `<next>` 不等於紀錄的 `to` 時拒絕並印紀錄值；等於就照現行 :83 跳過。
- `scripts/record.js write`：`record` 已 done 時印 `already done: record <anchor>` 並不再附加新節；不改沒有 land-log 時的現行行為（anchor `-2`）。
- `scripts/land.js resume --session <id>`：印每一步的狀態與下一步該跑的指令，不自己執行；skills/fankeel-land/SKILL.md 失敗段（:386-388）改成「先跑 `land.js resume`」。
- push 不進紀錄：它是硬停，land 不跑它。

## 2. land 鎖

- `land.js merge` 開跑前取 `.fankeel/land.lock`（用 lib/suitelock.js:147 的 `acquire`，owner 為 session id），在 `version` done 時由 version.js 釋放；鎖主是已結束的 session 時視為過期。
- 取鎖前檢查主 checkout 目前在 `main`（或 profile 的 land 目標分支），不在就拒絕並印目前分支，這是 collide 判決 :78 的第二半。
- 另一個活著的 session 持鎖時，`land.js merge` 拒絕並印持鎖 session 的 task 與 stage，不等待。

## 3. audit 被拒紀錄

- `.fankeel/audit.json` 加 `rejected: [{target, kind, date, why}]`；`target` 是提議指向的路徑或 `path:line`，`kind` 是 `cut`|`merge`|`move`|`rule`。
- `scripts/docs-audit.js --reject <target> --kind <k> [--why <text>]` 附加一筆（同 target+kind 不重複），沿用 :491 的寫法。
- `docs-audit.js` 列 merge/move/cut 候選時，略過 `rejected` 裡同 target+kind 的，報告末印 `rejected earlier: N`。
- skills/fankeel-audit/SKILL.md 的 gate 段：使用者拒絕的每一條，在收尾前跑一次 `--reject`；提出程式碼刪減前讀 `rejected`。
- slimmer、retro 也有同樣問題（agents/fankeel-slimmer.md:68）；這輪不做，TODO 另開一條。

## 成功條件

- `tests/landlog.test.js`：模擬 merge done、version done 後中斷，重跑 `land.js merge`、`version.js` 同一版、`record.js write`：版號只升一次、record 只一節、log 每步各一個 done。現在會失敗（沒有 land-log）。
- `tests/land.test.js` 加：另一 live session 持鎖時 merge 被拒；主 checkout 不在 main 時被拒。
- `tests/docs-audit.test.js` 加：`--reject` 後同一候選不再出現，`rejected earlier: 1`。
