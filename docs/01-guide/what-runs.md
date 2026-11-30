---
status: current
last_verified: 2026-11-04
source_of_truth: .claude-plugin/plugin.json, hooks/mod.ts, hooks/pane.ts
---

# fankeel 在背景做什麼

裝好之後你只會打 `/fankeel`，其餘都由 hook 在 Claude Code 的事件上自動做。這頁一個 hook 一行：什麼時候觸發、做什麼。每個檔案在哪、怎麼改，見 [layout.md](../02-architecture/layout.md)。

每個 hook 在任何情況都以 0 結束：hook 拋錯會擋住它被呼叫的那件事，所以出錯時它寧可什麼都不做。

## 每輪 prompt 與每次回答

| hook | 觸發 | 做什麼 |
|---|---|---|
| `inject.js` | 你送出 prompt | 注入目前 task、這站的規則與報告骨架、其他 live session；`/fankeel` 時注入開場區塊；更新 badge |
| `resume.js` | `AskUserQuestion` 被回答後 | 再送一次這站的規則——回答不是 prompt，沒有這個就沒人提醒 |
| `stop.js` | 主 session 一輪結束時 | stage 還開著、而且沒有背景 Bash、非同步 Agent 或 `SendMessage` 在等時，擋下這次結束一次（`decision: block`）；`stop_hook_active` 表示已擋過，這個擋下就不再重複。交棒中（交棒後你還沒說話）不看 `stop_hook_active`：同一 stage、同一 HEAD 最多擋三次，之後記一筆 stuck 放行。每次結束都把回覆與背景工作記到手機聊天；手機已接上時，沒被 stage 擋下的那次結束（通常是擋過之後的下一次）會等手機訊息最久 `phone.hold` 秒（預設 1800），收到就當下一個指示擋下，這段等待不看 `stop_hook_active`；一樣以 0 結束 |
| `stop-failure.js` | 一輪因 API 錯誤（`rate_limit`、`billing_error` 等）結束時（StopFailure） | 有進行中的 task 時，把錯誤種類記成一筆 stuck，並寫一列攔截日誌；什麼都不印，Claude Code 也忽略它的輸出，所以擋不下也叫不醒 |
| `gate.js` | `AskUserQuestion` 送出前 | 記下 gate 開的時間以量等待；設了 `gate.away` 且你離開時先擋下問題並提示；設了 `gate.station` 時先等監控站上的回答 |

## 編輯與派工

| hook | 觸發 | 做什麼 |
|---|---|---|
| `guard.js` | 寫檔、shell、派 subagent 前 | scope guard：別的 live session 動過的檔，預設先問你；任務進行中派 general-purpose 沒帶 model 就拒絕；`git commit` 前掃 `.fankeel/sensitive.txt` 的字 |
| `touch.js` | Edit、Write、NotebookEdit 之後 | 把動過的檔記進這個 task 的 `claims` |
| `title.js` | 派 Agent 前 | 在 subagent 標題前加上模型、版本與 effort |
| `dispatch-gate.js` | 同一則訊息派的 Agent 超過 profile 的 dispatch.inflight（預設 8）時 | 先問你，附上花費估計 |
| `brief.js` | subagent 開始時 | 告訴它屬於哪個 task、動過哪些檔、回傳值有多貴 |
| `budget.js` | subagent 的每次工具呼叫前後；registry session 的主執行緒工具呼叫 | context 快滿時提醒 subagent 交接，太滿就只准交接；也把主執行緒的工具步驟記到手機聊天 |
| `agent-end.js` | subagent 開始與結束時 | 記下它何時起、何時停，給 Pane 的 agent 樹 |
| `gate-write.js` | Write 之後 | stage agent 寫出 handoff 時，當場檢查它的 gate 格式 |
| `relay-cap.js` | 傳訊息給另一個 session 或 agent 前（`SendMessage`、`mcp__ccd_session_mgmt__send_message`） | 只在這個 session 有進行中的 task 時作用：最長的字串值（含一層巢狀）超過 2000 字就擋下，要你改傳檔案路徑 |
| `wrap-up.js` | 桌面 app 的下一步框（`mcp__ccd_turn__wrap_up`）呼叫前 | 只在這個 session 有進行中的 task 時作用：帶 `ask` 或 `actions` 的呼叫被擋下：使用者在場時，改要求用 AskUserQuestion 問，因為下一步框的決定 station gate 看不到；交棒或 `task.js away` 之後，改要求不要問，直接選標 (Recommended) 的選項，用 `task.js note "later: ..."` 記進收工清單，繼續做，再用只有回顧的呼叫收尾；只有回顧的呼叫照常放行 |

## session 開始與結束

| hook | 觸發 | 做什麼 |
|---|---|---|
| `carry.js` | session 開啟、`/clear` 或 fork 之後 | 找交接過來或留下的 task，提議接回 |
| `leave.js` | session 結束 | 記下怎麼結束、花了多少，重寫監控站，收掉超過 15 分鐘的殘留 render 瀏覽器，並刪這個 session 的 `.fankeel/tmp/<id8>/` |

## 畫在畫面上的

`hooks/mod.ts` 註冊的 engine module（`compact.ts`、`pane.ts`），不是 command hook：

- **band**：有 task 時在 prompt 上方畫兩行——站名、route 圓點、時間，以及 context 與配額的長條。
- **Pane**：/fankeel init 時就開、之後不自己關，關閉只靠 `/fankeel-panel`；列出 task、plan 的每個 task、subagent 樹、筆記與 TODO。Desktop 的 Pane 頂端有六個分頁：overview、agents、shell、tasks、todo、spend；筆記排在 tasks 分頁最底下。todo 分頁畫 survey 的報告：這輪挑的 TODO、其他分組、結論、分類對應的下一站，讀過的檔收成一行；按一條就整份打開，按回上一層或 Esc 返回；survey 還在讀時寫「survey 讀取中…」。route 畫成雙環：外環是各站，內環是工作與等 gate 的時間。overview 的花費區塊寫總額，下一行是「主對話 $… · 代理 $…」，再下一行並排 ctx 與 7d 的百分比與短條；TODO 區塊緊接在花費之後，是一行：TODO、未結總數，再接各狀態與數量，按下去開 Pane 的 todo 分頁。依狀態分的圓環只畫在 todo 分頁上。底部有兩顆按鈕：「開啟 station」（鍵 s）開這個 session 的頁面，station 沒開時這顆是「啟動監控站」，按下會在背景啟動、寫「啟動中…」，失敗時把原因寫在按鈕上，可以再按；語言鈕（鍵 l）依 中 → EN → 雙語 輪換，並寫進 `pane.lang`（見 profile 頁的 `pane.lang` 一列）。
- **compact**：context 到 profile 的 `compact.at`（預設 350k tokens）時自動壓縮。Desktop 與 VS Code 上，Claude Code 2.1.314 起會在 200K 以上的對話閒置、cache 過期時先自己壓縮（`/config` 的 Idle compaction 可關）。所以 `compact.at` 設 350k 以上時，只在你沒離開時才輪到它。每次決定壓縮、每次嘗試的結果都寫進 `.fankeel/build/compact/<session>.log`（留最後 40 行），Desktop 上查不到 debug log 時看這個檔；沒有這個檔，就是 compact 從沒動過。context 超過 profile 設的 `compact.at` 50k 還沒被壓縮時，每回合的 `context:` 行會多寫一句「nothing compacted there: run /compact now」，這時手動 `/compact`。

Claude Desktop 跑的是安裝當下的快照，新版要 `claude plugin update fankeel@fankeel` 之後才看得到。

## subagent

stage 派出去的 agent 各有一個檔在 `agents/`，固定自己的工具與模型。你不會直接叫它們：

| agent | 做什麼 |
|---|---|
| `fankeel-reader` | 唯讀，讀檔跑 script，只回傳決定問題的那幾行 |
| `fankeel-reviewer` | 唯讀，審 diff、plan 或證據表 |
| `fankeel-implementer` | build 時照 plan 做一個 task，先寫測試 |
| `fankeel-verifier` | verify 時為一個 task 寫證據列 |
| `fankeel-fixer` | 修文件裡的錯句或一行程式 |
| `fankeel-mover` | 搬、併、刪檔，不改內容 |
| `fankeel-mutator` | 對一行做突變、跑測試、再還原，證明測試抓得到 |
| `fankeel-brain` | profile 的 `stage.agents` 指定時，整站在乾淨的 context 裡跑 |
| `fankeel-judge` | `/fankeel-ask` 時把一題交給更強的模型判 |
| `fankeel-writer` | 寫一頁給人看的文件 |
| `fankeel-mockup` | design 時畫前端草圖頁 |
| `fankeel-render-reviewer` | 截圖檢查前端畫面與草圖是否一致 |
| `fankeel-retro` | land 時你同意才跑，讀 session 紀錄提議改 skill |
| `fankeel-slimmer` | 提議修剪每輪都讀進來的 `CLAUDE.md` 與 memory |
| `fankeel-init-scout` | `/fankeel-init` 時跑導入檢查並起草答案 |
| `fankeel-researcher` | 上網研究一個問題：先寫問題與評分表，只算開過的頁，來源分級，以分析收尾，長表寫成檔 |
| `fankeel-planner` | plan 時每組各派一個，一次讀齊檔案再寫那一組的 plan |
