---
status: design-intent
last_verified: 2026-11-16
---

# 交棒後卡住要大聲說 — plan 索引

**Spec:** [2026-11-16-away-stuck-design.md](2026-11-16-away-stuck-design.md)
**Planned at:** f0d5061e9

spec 九節改動十九個檔，遠超一份計畫三個 task、800 行的上限，所以照 fankeel-plan 的拆組規則切成八組。每組是一份一般 plan，`ledger.js --plan <組檔>` 原樣可用。組與組之間只透過下表的介面相連：一組用到另一組的名字，那個名字一定在 `## 共用介面` 裡，形狀照表寫。

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `deletesOf` | A | D, H | `lib/plantasks.js` 匯出 `deletesOf(planText: string) → string[]`：整份計畫所有 `**Files:**` 下 `- Delete: \`<path>\`` 的路徑，去重、反斜線轉正斜線、去掉開頭 `./`，依首次出現排序；沒有就回 `[]` |
| `Delete:` 項目 | A | D, H | 計畫 `**Files:**` 下的一行 `- Delete: \`<path>\``；`parsePlan` 的 task 多一個 `delete: string[]` 欄位，`conflict()` 把它與 `modify` 同等看待 |
| `registry.handover` 第五參數 | B | D, H | `handover(projectRoot, sessionId, answers, rules, deletes)`；`deletes` 是 `string[]`，非陣列時當 `[]`，存成 `data.preanswer.deletes`（副本）。`leave()` 寫的 preanswer 一律 `deletes: []` |
| `preanswer.deletes` | B | C, D, H | session 紀錄 `data.preanswer.deletes: string[]`，路徑相對 repo 根、正斜線；欄位不存在等同 `[]` |
| `registry.addStuck` | B | D, F, H | `addStuck(projectRoot, sessionId, { why: string, run?: string, by: 'model'\|'gate'\|'stop'\|'StopFailure' }) → boolean`：在 `data.stuck`（陣列，新的在後）加 `{ at: <ISO 字串>, why, run: run \|\| null, by }`；task 不是 active 時回 `false` 不寫 |
| `registry.unseenStuck` | B | F, G | `unseenStuck(data) → Array<{ at, why, run, by }>`：`data.stuck` 中沒有 `seen` 欄位的項目，原順序；沒有欄位回 `[]` |
| `registry.markStuckSeen` | B | G | `markStuckSeen(projectRoot, sessionId) → number`：把每筆沒有 `seen` 的 stuck 標 `seen: <ISO 字串>`，回標了幾筆 |
| `task.js stuck` | B | C, F, H | `node scripts/task.js stuck "<why>" [--run "<cmd>"] --session <id>`：呼叫 `addStuck(..., { by: 'model' })`，stdout 一行 `已記下，結束這個回合`，exit 0；沒有 why 時 exit 1 並印用法 |
| 收工清單的 stuck 段 | B | H | `lib/queued.js` `landList(data)` 回傳多一個 `stuck` 陣列（全部 stuck，看過的也列）；`landLines` 在最後多印 `  s<n>. <why> · <run 或 —>` 每筆一行；`writeLandList` 在 `list.queued`、`list.later`、`list.stuck` 全空時才回 `null` |
| `stopReason` 的 stuck 出口 | C | F, H | `lib/guard.js` `stopReason` 的 leavingAt 與 handoverAt 兩段文字結尾多一句：`If every remaining step needs this one, run \`node <plugin>/scripts/task.js stuck "<this step>" --run "<the command>" --session <id>\` and end the turn.` |
| `data.spokeAt` | G | F | session 紀錄的數字欄位（`Date.now()` 毫秒），`hooks/inject.js` 在每個不是 `<task-notification>`、不是 `（手機）` 開頭的 prompt 寫入 |
| `data.nudge` | F | H | session 紀錄 `{ count: number, stage: string, head: string }`，只有 `hooks/stop.js` 讀寫 |
| `commit.js --unlock` | E | H | `node scripts/commit.js --unlock`：交棒中且查無 git 程序時刪鎖並印 `commit.js: removed stale <path> (0 bytes, <N> min, no git running)`；否則印 `staleLockHint` 提示（結尾由「commit.js never deletes it」改為「commit.js removes it itself only during a handover with no git running」）或 `commit.js: no stale index.lock`；在 git repo 內 exit 0，不在 repo 內 exit 1 |
| `hooks/stop-failure.js` | F | H | StopFailure hook：stdin 是 Claude Code 的 payload（`session_id`、`cwd`、`error`），有 active task 時 `addStuck(..., { by: 'StopFailure', why: String(payload.error \|\| 'unknown') })`，並寫一列攔截日誌 `hook: stop-failure`；什麼都不輸出，exit 0 |
| `lib/registry.js` | B | C, D, E, F, G, H | B 組改完後的 session 紀錄模組：上面 `registry.*` 各列的函式，加上現有的 `load`、`update`、`handover`、`preanswerOf`、`handedOver` 不變；其他組只讀不改 |
| `scripts/task.js` | B | H | 多一個 `stuck` 動詞（見 `task.js stuck` 列），其餘動詞不變；H 組只以子程序呼叫 |
| `lib/stop.js` | F | H | F 組改完後匯出 `STALE_MS`、`pendingWork`、`refusal(data, transcriptPath, sessionId?)`、`inHandover(data) → boolean`、`nudgeStep(nudge, stage, head) → { nudge, release }`、`NUDGE_LIMIT = 3`、`NUDGE_WHY = '交棒中推了 3 次沒有進展'` |
| `handoverAt` | C | G | 現有欄位，不是新產出：`registry.handover` 寫入的 ISO 字串（`lib/registry.js:922`），C 組的 `awayInForce`（`lib/guard.js:931`）以它判斷交棒中；G 組以 `Date.parse` 讀，`NaN` 視同沒有 |
| `tests/away-sim.test.js` | H | D | 現有測試 `:108-109` 斷言交棒規則含 `a question it cannot take is refused rather than left waiting`；D 組改 `HANDOVER_ASK` 時保留這句，不改這個測試檔 |
| inject 的 stuck 第一行 | G | H | 使用者開口時注入文字最前面，每筆未看過的 stuck 一行（舊的在前）：`fankeel: 你不在時卡在：<why>；要你跑：<run 或 —>`；輸出後呼叫 `registry.markStuckSeen`，所以下一次不再出現 |
| 交棒題 option one 的說明長度 | D | H | `lib/handoff.js` `formatProblems` 的 100 字上限（`MAX_DESCRIPTION`，`:273`）不套用在交棒 gate（label 等於 `handoverLabels(route).handover`）的 option one，前提是該 task 的計畫有 `Delete:` 路徑；其他選項與其他 gate 照舊 |

## 組

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A 計畫的 Delete 項目 | [2026-11-16-away-stuck-a-delete.md](2026-11-16-away-stuck-a-delete.md) | §1 | `lib/plantasks.js`, `lib/detail.js`, `scripts/ledger.js`, `skills/fankeel-plan/SKILL.md`, `agents/fankeel-planner.md`, `tests/plantasks-delete.test.js` | 250 | `deletesOf`、`Delete:` 項目 | none |
| B stuck 紀錄 | [2026-11-16-away-stuck-b-record.md](2026-11-16-away-stuck-b-record.md) | §2 第三點、§5 第一與第四點 | `lib/registry.js`, `scripts/task.js`, `lib/queued.js`, `tests/registry-stuck.test.js`, `tests/task-stuck.test.js`, `tests/queued-stuck.test.js` | 350 | `registry.handover` 第五參數、`preanswer.deletes`、`registry.addStuck`、`registry.unseenStuck`、`registry.markStuckSeen`、`task.js stuck`、收工清單的 stuck 段 | none |
| C guard 放行清單 | [2026-11-16-away-stuck-c-guard.md](2026-11-16-away-stuck-c-guard.md) | §3、§5 第二點 | `lib/guard.js`, `tests/guard-preanswer.test.js` | 200 | `stopReason` 的 stuck 出口 | none |
| D 交棒題的刪檔清單 | [2026-11-16-away-stuck-d-gate.md](2026-11-16-away-stuck-d-gate.md) | §2、§5 第三點 | `lib/stages.js`, `hooks/gate.js`, `hooks/resume.js`, `hooks/gate-write.js`, `lib/handoff.js`, `lib/stagegate.js`, `tests/gate-handover.test.js` | 450 | 交棒題 option one 的說明長度 | A, B |
| E 過期鎖 | [2026-11-16-away-stuck-e-lock.md](2026-11-16-away-stuck-e-lock.md) | §4 | `scripts/commit.js`, `docs/90-agent/reference/collisions.md`, `tests/commit-lock.test.js` | 250 | `commit.js --unlock` | B, C |
| F 交棒中的 stop hook | [2026-11-16-away-stuck-f-stop.md](2026-11-16-away-stuck-f-stop.md) | §6、§8 | `lib/stop.js`, `hooks/stop.js`, `hooks/stop-failure.js`, `.claude-plugin/plugin.json`, `docs/01-guide/development.md`, `docs/02-architecture/pipeline.md`, `tests/fixtures/flows/hooks.mmd`, `tests/stop.test.js`, `tests/stop-failure.test.js`, `tests/contract.test.js`, `tests/hook.test.js` | 450 | `lib/stop.js`、`data.nudge`、`hooks/stop-failure.js` | B, C |
| G 回來先看到 | [2026-11-16-away-stuck-g-return.md](2026-11-16-away-stuck-g-return.md) | §7 | `hooks/inject.js`, `hooks/pane.ts`, `hooks/pane-status.ts`, `lib/mobile.js`, `lib/station.js`, `assets/station/mobile.js`, `tests/inject-stuck.test.js`, `tests/mobile-away.test.js`, `tests/pane-stopped.test.js` | 450 | `data.spokeAt` | B |
| H 文件與整段模擬 | [2026-11-16-away-stuck-h-docs.md](2026-11-16-away-stuck-h-docs.md) | §9、完成條件的 `tests/away-sim.test.js` | `docs/90-agent/reference/away-stops.md`, `tests/away-sim.test.js`, `tests/away-stops.test.js` | 250 | none | A, B, C, D, E, F, G |

build order: A, B, C 同時；D、E、F、G 等 A、B、C 都完成後同時；H 最後。

`hooks/stop-failure.js` 是 `hooks/` 下的新檔，CONTRIBUTING.md 把它列為 Behavior 等級的改動，由 land 階段在合併說明裡交代，不屬於任何一組的 task；`.claude-plugin/plugin.json` 只有 F 組改，其他組不得碰。
