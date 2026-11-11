---
status: design-intent
task: task-20261111T131810
judgement: `docs/90-agent/judgements/2026-11-11-intercept-ledger-flow.md`
todo: 離開後自動工作流不被誤攔截；預答與 gate 要程式強制
---

# 攔截日誌、誤判清理、plan 關卡交棒

一句話：每次 hook 攔下一條 tool call 就記一行；先依日誌修掉判官找到的誤判；再讓 plan 關卡成為交出方向盤的唯一一點，按下去之後各站關卡與站內題都走 (Recommended)，收不回來的動作不管人在不在都排進收工清單，換站順序由 `task.js stage` 擋。

使用者已定的前提（判決 ask human 兩題，皆選 assumed）：交棒後站內題（含 hands）也取 Recommended，要親手做的事記到收工清單；收不回來的動作不分在場一律排隊。

三件事依序落地，後一件用前一件的產物驗收：日誌 → 誤判 → 交棒。

## 1. 攔截日誌

- `lib/intercepts.js` 仿 `lib/timing.js`，每次攔截 append 一行到 `.fankeel/build/intercepts/<UTC 日期>.jsonl`：`at, session, task, agent, stage, hook, rule, decision, digest, mode`。`task` 是 `task-<started>`，沒有進行中的 task 時是空字串，之後的完結任務卡靠它只取一個 task 的攔截。`decision` 為 deny／ask／block／queued／answered；`digest` 是指令或問題的前 200 字、單行；`mode` 為 present／preanswer／handover／away。
- 掛在共同出口：`lib/hook.js` 的 `refuse()`，以及 `hooks/guard.js` 直接寫 stdout 的硬停與 deny、`hooks/gate.js` 的 deny 與代答、`hooks/stop.js` 的 block。
- 寫入失敗或沒有 `.fankeel` 時，hook 的 stdout 與 exit code 與今天逐位元相同。日誌永不改變決定。
- 彙總是 `lib/intercepts.js` 的一支 `summary(root, {since, session, task})`；`scripts/sessions.js --intercepts [--since <date>] [--session <id>] [--task <id>]` 印依 hook＋rule 彙總的表（次數、decision 分布），空時印「沒有攔截」。station 與 CLI 用同一支。
- station 攔截摘要（使用者在 design 關卡追加）：
  - `lib/station.js` 的 session model 加 `intercepts: {total, byRule: [{hook, rule, n, decisions}], recent: [最多 10 條]}`，只讀這個 session 存活那幾天的日誌檔。
  - 首頁 live 頁「等你回答」卡片（`live-wait`）底部加一列 `data-block="today-intercepts"`：「今日攔截 N」，資料從 `gateSummary`（`lib/station.js:866`）帶；不加連結（session 列表不顯示攔截數，點過去找不到東西）。
  - This session 頁（`assets/station/session-page.js`）「經過」分頁在 session-run 與 turn-cost 之間加一塊 `data-block="intercepts"`：總數與規則種數、依 hook 與 rule 的表（結果分布用 chip）、最近 10 條的時間、hook · rule、單行指令摘要（超出截斷，title 看全文）與結果；零筆印「沒有攔截」；容器窄於 600px 時每列改兩行。
  - 沒有日誌檔時 model 給 `{total: 0}`；讀檔失敗時給 `{total: 0, error: '<訊息>'}`，頁面印「攔截日誌讀不到」與訊息，不和「沒有攔截」混在一起。
  - 新字串走 station 既有的 `loc(key, 中文)`，英文 key 一起補（machine profile 的 `ui.lang=en`）。
  - mockup：.fankeel/build/2026-11-11-plan-handover/mockup.html（典型、極端 282 筆 18 種規則、一筆、零筆、讀取中、錯誤）。
- 不做：完結任務卡與逐站歷程重開，另開 TODO「完結任務卡：每個任務留一份可重開的歷程」（判決 docs/90-agent/judgements/2026-11-11-task-closing-card.md），排在本 task 之後，拿本 task 當第一張卡的樣本。

## 2. 誤判清理

- 判決 Summary §3 的 11 種誤判各一條測試，加在 `tests/guard-false-positives.test.js`（guard 類）與 `tests/gate-plain.test.js`（plain 類），每條同時附一條「真的該停的仍被攔」對照：
  - launch：`Start-Sleep -Seconds 10; Get-CimInstance …`、`node -e "const start = 1"`、`ls ".../tool.exe"` 放行；`Start-Process notepad`、直接執行非主控台 `.exe` 仍攔。
  - delete：`cd build && rm -f "$S/a.tmp"`（task scratch 底下）放行；`rm -rf src` 仍攔。
  - merge：`todo.js new` 引號內文含 merge 與反引號放行；`git merge --no-ff x` 仍攔。
  - rules：只是讀到 `profile.json` 這個字（grep、路徑變數）放行；Edit 到 profile.json 仍攔。
  - 唯讀 agent：`sed -n …; grep -i x`、heredoc／程式碼／grep 樣式內的 `>`、`tee /dev/stderr` 不算寫入；`sed -i`、`echo x > a.txt` 仍算。
  - 唯讀 agent 寫自己 task 的 `.fankeel/build/task-*/scratch/` 放行，別處仍拒；判官跑 `context.js add` 放行。
  - 受控站 controller 的 `commit.js > log` 與自己 scratch 的寫入放行。
- gate 的 plain 檢查：同一則訊息先印 plain 再問，第一次就通過。兩個原因都修：一、`plainUnprinted` 讀 transcript 讀不到時等到最多 300ms 再讀一次；二、注入給 controller 的規則與 `plainPrinted` 認的格式一致（本 task 實測：印了四行沒加「做了什麼：」等字首，被拒）——規則文字直接寫出要印的四個字首。
- stop hook 的判決回覆檢查（`lib/askreply.js`）：同一個 task 已歸檔的判決，之後每一回合都被要求重貼完整區塊（本 task 實測：沒有新判決的回合也被擋）。改成只檢查歸檔判決的那一回合，以及該判決 `questions:` 答完的那一回合。測試：歸檔後下一回合的回覆不含區塊，stop 不擋。
- 驗收：把判決盤點表裡人工標為無害的不重複指令重放過今天的 `lib/guard.js`，全部回 null；標為真該停的全部回原類別。

## 3. plan 關卡交棒

- 預答不再是 plan 關卡後的另一題。plan 關卡（路線沒有 plan 時是 design 關卡）的選項固定為：`Go to Build — 交棒，之後全部走 Recommended (Recommended)`、`Go to Build — 每站照問`、`Stay in Plan`、`暫停 Plan`。`lib/render.js` 的關卡規則與 `lib/stages.js` 的 `PREANSWER_ASK` 照改，`hooks/gate.js` 的 isGate 認得這兩個 Go to Build 標籤。
- `hooks/resume.js` 看到交棒選項被答：一次寫入路線上每一站的預答（沿用 `registry.awayAnswers`）與新欄位 `handoverAt`。答「每站照問」兩者都不寫。`handoverAt` 不因使用者下一句話而清（與 `leavingAt` 不同），task 換新或 down 時清。
- `hooks/guard.js`：`handoverAt` 或 `leavingAt` 有值時，push／delete／merge／launch／rules 一律 deny 並排進 stopped（`queued:true`），reason 以 `fankeel: queued` 開頭。
- 收工清單在 land 關卡前寫成 `queued.sh`（沿用 `lib/queued.js`），land 的報告列出每一條；不再只在使用者回來打字時才寫。
- 交棒後的站內題：單題、恰好一個 `(Recommended)` 的 AskUserQuestion 由 `hooks/gate.js` 代答並記一行 `answered`；零個或多個照問。hands 題（`scripts/task.js` 的 hands 段與 `skills/fankeel-build/SKILL.md` 的 hands 段）加一項「晚點做，記到收工清單 (Recommended)」，選了就記 TODO 並列進收工清單。
- `task.js stage <後面的站>`：目前這站的關卡沒有作答紀錄就拒絕，exit 非 0、stage 不變。作答紀錄由 `registry.gateClose` 寫入 `gateAnswered: {stage, at}`。往回（Back to）與 `down` 不受限。
- 規則頁：`docs/90-agent/reference/enforcement.md` 加一節「換站順序」：plain 四行 → 關卡 →（plan 關卡即交棒）→ hands 題 → `task.js stage`；寫明交棒、預答、away 三者的範圍差別。
- 決定頁：新開 `docs/03-decisions/2026-11-11-plan-handover.md`；`2026-10-19-no-unattended-gate.md` 標明「宣告離開時 gate 仍問人」那半句已被 11-03／11-05／本頁修訂、「不加 profile 常備答案」那半句仍成立；`2026-11-03-preanswered-gate.md` 與 `2026-11-06-away-queue.md` 加修訂連結。

## 成功條件（現在會失敗，做完會通過）

- `tests/intercepts.test.js`：guard 收到 `rm -rf src`（預答中）後日誌恰好多一行，hook guard、rule delete、decision ask；放行的指令不多一行；寫入失敗時 stdout 與今天相同。
- `tests/guard-false-positives.test.js`：上面 11 種各一條放行、一條仍攔。
- `tests/gate-plain.test.js`：帶四行 plain 的 assistant 訊息在 hook 啟動後 200ms 才寫入 transcript，第一次問就通過。
- `tests/gate-preanswer.test.js`：答交棒選項後 `preanswer` 與 `handoverAt` 都在；答「每站照問」都不在；進 plan 的文字不再要求問 header `預答` 的題。
- `tests/guard-split.test.js`：只有 `handoverAt`、沒有 `leavingAt` 時，`git push origin main` 回 deny、reason 以 `fankeel: queued` 開頭、stopped 帶 `queued:true`。
- `tests/task-stage-order.test.js`：`stage plan` 後未答關卡就 `stage build`，exit 非 0、stage 不變；關卡答完後 exit 0。
- `tests/intercepts.test.js` 另一條：每行的 `task` 等於該 session 的 `task-<started>`；沒有 task 時是空字串。
- `tests/station-intercepts.test.js`：日誌三行分屬兩個 session，被問的 session `intercepts.total` 是 2、`byRule` 次數相加為 2；沒有日誌檔時 `total` 是 0、不丟例外，頁面 HTML 有 `data-block="intercepts"` 與「沒有攔截」。
- 產物檢查：同一天的 intercepts 日誌，`sessions.js --intercepts` 的總數等於檔案行數；station 上某 session 的總數等於 `sessions.js --intercepts --session <id>` 的總數。

## 沒驗證的

- 現有測試裡大量直接連跑 `task.js stage` 的 fixture，加上換站順序檢查後要補 `gateAnswered`；數量沒數。
- `hooks/mod.ts` 在 hooks.json 的 modules 裡，執行期是否真的載入未驗證；日誌不依賴它。
