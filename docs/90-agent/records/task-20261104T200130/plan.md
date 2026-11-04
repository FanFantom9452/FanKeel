plan 寫在 `docs/90-agent/plans/2026-11-05-away-entrance.md`：十個任務，前七個互不共檔可並行，後三個（`scripts/task.js`、`lib/stages.js`、`registry.md`；決策頁與 `docs/README.md`；`lib/profile.js` 與 `docs/01-guide/profile.md`）等瘦身 session land 後才動；`ledger.js lint` clean，一位 fankeel-reviewer 打掉 9 點已全部改進 plan。

## 任務

| # | 檔 | 做什麼 | 等瘦身 |
|---|---|---|---|
| 1 | lib/registry.js | `leave`、`setStopped`、`awayAnswers`；`clearAway` 多清 `stopped` | 否 |
| 2 | lib/guard.js、hooks/guard.js | `STOP_PREFIX`、`preanswerHit`；硬停 ask 前寫 `stopped` | 否 |
| 3 | hooks/mod.ts | 一次註冊 `{ tool: ['Agent','Bash','PowerShell'] }`，兩個前綴都標 `decider:'person'` | 否 |
| 4 | lib/context.js、hooks/resume.js | 離開題第三選項「要離開，後面的站自己過」，答到就 `leave` | 否 |
| 5 | hooks/pane-band.ts、pane-status.ts、pane-lang.ts | band 一段（gate 群後、第一個被丟）、Pane 一塊 `away`、ZH/EN 六鍵 | 否 |
| 6 | lib/station.js、lib/mobile.js | 列多三欄；mobile.json 每列 `away` | 否 |
| 7 | assets/station/mobile.js、mobile.css | state 晶片旁多一支 `離開中`，展開一列 | 否 |
| 8 | docs/03-decisions/2026-11-05-away-entrance.md、docs/README.md | 決策頁與兩列索引 | 是 |
| 9 | scripts/task.js、lib/stages.js、registry.md | `cmdAway` + USAGE；`AWAY_RULE` 每站進站都印；欄位說明 | 是 |
| 10 | lib/profile.js、docs/01-guide/profile.md | `gate.away` 說明補第三選項，重產 profile 表 | 是 |

每個任務都 `implementer, sonnet`，plan 帶完整程式與測試。

## 審查打掉、已改

- `PREANSWER_HOLD` 只在已預答時才印：進站規則改成獨立的 `AWAY_RULE`，`openingLines` 每站都印（Task 9）。
- `tests/away-docs.test.js:15` 釘住舊 desc 字串、`tests/profile-table.test.js` 要求重產 `docs/01-guide/profile.md`：拆成 Task 10，字串保留，表重產。
- matcher 型別是 `MatcherValue = MatcherOne | readonly MatcherOne[]`（index.d.ts:5850-5857），陣列是 one-of：Task 3 改成一次註冊，三次註冊的風險刪掉。
- `P.screen(M, R, now, ui, P)` 沒有第六個引數，展開狀態在 `ui.open['sc:'+id]`：Task 7 測試改對。
- `tests/pane-status.test.js:30` 的 `RAIL` fixture 與 `RAILS` deepEqual：Task 5 同步加 `away`。
- band 那段原本排在 head 後、永不丟，和 design「gate 群之後、照 drop 順序先掉」不符：改回 design 的位置，第一個被丟（Pane 與 /m 仍畫）。
- `chip(x)` 原本會被 away 晶片取代：改成 `awayChip(x)` 放在 state 晶片旁。
- Task 4 第二個測試今天就綠，標成回歸守衛。
- `trim`、`record`/`cut`/`mins`、`minutes`/`GUARD`/`FLAG`、`esc`/`ic('clock')`、`requireSession`/`fail`/`NL`、各測試 harness 的 helper 全部在。

## 風險與未驗

- `decider: 'person'` 對 Bash 的 ask 在真實 auto mode 是否擋住分類器：型別檔沒這欄位，只有單元測試；verify 站記為未驗。
- `task.js stage build` 從 start 直接跳站：`cmdStage` 只拒絕不在路線上的站，不拒跳站，Task 9 的測試可以這樣寫。
- Tasks 1–7 的程式註解引用決策頁早於 Task 8 建頁：沒找到掃程式註解的測試，verify 全套確認。
- 瘦身 session 已進 audit，根目錄 claims 含 `scripts/task.js`、`docs/README.md`；build 先跑 1–7，8–10 第一步查 `task.js show`，對方仍持有就回 `blocked`。

unverified: 真實 auto mode 的 decider；`profile-table.js` 重產後的 diff 是否只有 gate.away 一列（工作樹已有瘦身改動）。
spec: .fankeel/build/task-20261104T200130/design.md
plan: docs/90-agent/plans/2026-11-05-away-entrance.md

```json gate
{"questions":[{"header":"Plan→Build","question":"Plan -> Build | fankeel : 人離開的流程，進 build？","multiSelect":false,"options":[{"label":"Go to Build (Recommended)","description":"接受這十個任務：前七個並行先做，task.js、stages、決策頁索引、profile 表三組等瘦身 land；band 那段照 design 排在 gate 群後、先被丟；mod 一次註冊三個工具。"},{"label":"Stay in Plan","description":"還有一個決定沒定：away 不帶站名時 land 要一起預答（現在的寫法），還是預設 land=暫停留給人。"},{"label":"暫停","description":"next 設為「plan 已寫在 docs/90-agent/plans/2026-11-05-away-entrance.md，lint clean，回來先決定 land 預設再進 build」。"}]}],"next":"Go to Build：先 1–7 並行，8–10 等瘦身 land"}
```
