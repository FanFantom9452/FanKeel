`task.js away` 是「我要走了」的唯一入口：一次寫 `leavingAt` 與這站起每一站的預答，硬停的 ask 由 mod 標成只有人能答並把被擋的指令記進紀錄，band、Pane 與手機卡片各從同一筆紀錄畫出一行「離開中 · 代答了哪幾站 · 停在哪等什麼」。

不是前端工作：三個介面各加一段文字，沒有版面變動，所以不畫 mockup；你可以在 gate 推翻。

## 1. 入口 `task.js away`

- `node task.js away [<stage>[=暫停]...] --session <id>`：沒有站名就是現在這站到路線結尾每一站都走 `(Recommended)`；`land=暫停` 之類沿用 `preanswer` 的語法。
- 邏輯放 `lib/registry.js` 新函式 `leave(projectRoot, sessionId, answers)`：一次 `update` 同時寫 `leavingAt` 與 `preanswer`；`scripts/task.js` 的 `cmdAway` 只做路線檢查後呼叫它（這個檔瘦身任務持有，build 最後才動）。
- 現在這站也預答：`preanswerFor` 讀 `answers[mine.stage]`，所以 build 做到一半說要走，build 自己的 gate 也放行。這點改寫 11-03 決策「只在 plan gate 問」那一句，新決策頁說明。
- `lib/context.js` 的 `AWAY_QUESTION` 加第三個選項「要離開，後面的站自己過」；`hooks/resume.js` 答到它時呼叫同一個 `leave`。gate.away=ask 的人與打 `away` 的人走同一條路。
- 進站規則一句話：使用者說要走，controller 跑 `task.js away`，不用 `note` 代答。放 `lib/stages.js` 的 `PREANSWER_HOLD` 旁（持有檔，最後動）。
- `inject.js` 的 `clearAway` 不變：使用者回來打字就清 `leavingAt`、`awayAt`、`stopped`；`preanswer` 留著，因為那是這個 task 的答案，不是離開狀態。

## 2. 硬停交給人

- `lib/guard.js` 匯出 `STOP_PREFIX`（`fankeel: this task's gates are pre-answered`），`preanswerStop` 用它開頭。
- `hooks/mod.ts` 的 `tool.check` matcher 從 `Agent` 擴到 `Agent`、`Bash`、`PowerShell`；`personDecides` 認 `GATE_PREFIX` 或 `STOP_PREFIX`。mod 引擎 require 不到 lib/，前綴在 mod.ts 寫成字面值，`tests/mod-decider.test.js` 照現有第 57 行的做法鎖到 `lib/guard.js` 原始碼。
- `hooks/guard.js` 發出硬停 ask 時，呼叫 `registry.setStopped(root, id, { kind, command: 前 120 字, at })`；`emitCommit` 那條路一樣。這是「在等什麼」唯一的資料來源。
- mod 沒載入時：ask 照現況交給 mode 的 decider，決策頁寫明 auto mode 下不保證硬停等人。

## 3. 回來摘要

- 三個介面讀同三個欄位：`leavingAt`（離開多久）、`preanswered`（哪幾站代答過）、`stopped`（停在哪等什麼）。
- band：`hooks/pane-band.ts` 第一列在 gate 群之後加一段 `離開中 2h · 代答 build verify · 停 land: git push`，用 GUARD 色；超過欄寬時照現有 drop 順序先掉。
- Pane：`hooks/pane-status.ts` 加一列 `away`，同三件事，`notes` 之上。
- 手機：`lib/mobile.js` 的 `mobileModel` 每個 session 多一個 `away: { since, preanswered: [stage], stopped: { kind, command } }`；`assets/station/mobile.js` 的 `card` 在 `chip(x)` 旁加 `離開中` 晶片，展開區多一行。
- 字樣跟 `ui.lang` 走，兩邊各一份 renderer，因為 mod 與 lib 不能互相 require；驗證時比對兩邊對同一筆紀錄列出的站名一致。

## 4. 文件

- 新決策頁 `docs/03-decisions/2026-11-05-away-entrance.md`：入口、現站也預答、硬停 decider、`stopped` 欄位、mod 沒載入的退路、通知不做（留在「通知做回來，不走第三方」）。
- `docs/90-agent/reference/registry.md` 加 `stopped` 與 `leave` 的寫入者（持有檔，最後動）。
- `lib/profile.js` 的 `gate.away` 說明文字補第三個選項。
- 不改任何 SKILL.md：瘦身任務加了大小上限與 rationale 檢查。

| file | change | dispatch |
|---|---|---|
| lib/registry.js | `leave`、`setStopped`，`clearAway` 多清 `stopped` | implementer, sonnet |
| lib/guard.js、hooks/guard.js | `STOP_PREFIX` 匯出；硬停 ask 時寫 `stopped` | implementer, sonnet |
| hooks/mod.ts、tests/mod-decider.test.js | matcher 擴到 Bash/PowerShell，第二個前綴，鎖到 guard.js 原始碼 | implementer, sonnet |
| lib/context.js、hooks/resume.js | `AWAY_QUESTION` 第三選項，答到就 `leave` | implementer, sonnet |
| hooks/pane-band.ts、hooks/pane-status.ts | 離開中一段、`away` 一列 | implementer, sonnet |
| lib/mobile.js、assets/station/mobile.js | `away` 欄位與晶片 | implementer, sonnet |
| docs/03-decisions/2026-11-05-away-entrance.md、lib/profile.js | 決策頁；gate.away 說明 | implementer, sonnet |
| scripts/task.js、lib/stages.js、docs/90-agent/reference/registry.md | `cmdAway` 薄包裝與 USAGE；一句進站規則；欄位說明。瘦身任務持有，最後一組，它 land 前被 guard 擋 | implementer, sonnet |

每一組不共檔、互不餵資料，依 design 規則把 `plan` 加回路線，build 順序由 plan 定：最後一組等瘦身 land。

proves it done: `tests/mod-decider.test.js` 新測試，Bash 的 `tool.check` 回 `{decision:'ask', reason:<STOP_PREFIX…>}` 時帶 `decider:'person'`，現在紅（matcher 只有 Agent）；`tests/task-away.test.js`，build 站的 entry 跑 `task.js away` 後 `leavingAt` 有值且 `preanswer.answers` 是 `{build,verify,land}` 全 `Recommended`，現在紅（沒有這個子命令）；`tests/guard-preanswer.test.js`，硬停後紀錄有 `stopped.kind === 'push'`；artefact 一列：同一筆紀錄，band 列出的代答站名與 mobile.json 的 `away.preanswered` 相同。
against the map: `docs/03-decisions/2026-11-03-preanswered-gate.md` 是現行決策，本設計改寫它「只在 plan gate 問」一句，新決策頁接在後面；`2026-10-19` 不動（仍不跨 task）；map 其餘無衝突。
unverified: `decider: 'person'` 對 Bash 的 ask 在真實 auto mode 是否真的擋住分類器，型別檔沒有這個欄位。
spec: .fankeel/build/task-20261104T200130/design.md

```json gate
{"questions":[{"header":"Design→Plan","question":"Design -> Plan | fankeel : 人離開的流程，進 plan？","multiSelect":false,"options":[{"label":"Go to Plan (Recommended)","description":"接受這個做法：task.js away 一次寫 leavingAt 與現站起每站的預答，mod 把硬停 ask 標成只有人能答並記 stopped，band、Pane、手機各畫一行；不畫 mockup；plan 把八組排成先不碰撞、task.js 與 stages 最後。"},{"label":"Stay in Design","description":"還有一個決定沒定：away 不帶站名時 land 要不要一起預答，還是預設 land=暫停留給人。"},{"label":"暫停","description":"next 設為「design 已寫在 design.md，回來先決定 land 預設」。"}]}],"next":"Go to Plan：八組拆任務，task.js 與 stages 那組等瘦身 land"}
```
