---
status: design-intent
last_verified: 2026-11-16
source_of_truth: lib/stop.js, hooks/stop.js, lib/guard.js, lib/registry.js, lib/plantasks.js, lib/stages.js, hooks/gate.js, hooks/resume.js, hooks/inject.js, scripts/task.js, scripts/commit.js, .claude-plugin/plugin.json
---

# 交棒後卡住要大聲說：預先核准刪檔、`task.js stuck`、交棒中的 stop hook

一句話：交棒那一題先讓人核准計畫列出的刪檔清單、commit.js 在安全條件下自己清掉過期的 git 鎖，真的沒路走時用 `task.js stuck` 記下卡在哪與要人打的那一行並顯示在 Pane 與手機；交棒中 stop hook 沒看到 stuck 紀錄就推它繼續，連 3 次沒進展就自己記 stuck 放行；StopFailure 只記成 stuck，不自動叫醒。

來源：判決 `docs/90-agent/judgements/2026-11-15-away-handover-self-stop.md`（17 個交棒 session 中途停 20 次：C 類 12 次、其中刪檔 7 次；D 類 3 次；模型自己收尾 0 次）與使用者在判決的兩個回答（預先核准刪檔含過期鎖檔；外部中斷先只記錄與通知）。survey：`.fankeel/build/task-20261115T080608/survey.md`。

「交棒中」在本頁指 `awayInForce(data)`（`lib/guard.js:931`）：有 preanswer，且有 `leavingAt` 或 `handoverAt`。

## 1. 計畫列出要刪的檔

- 計畫 `**Files:**` 多一種項目 `- Delete: \`<path>\``，`lib/plantasks.js` 的 `ENTRY` 認得它；新增 `deletesOf(planText)` 回傳整份計畫所有 Delete 路徑（去重、正斜線、相對 repo 根）。
- Delete 路徑算進該 task 的檔案（`conflict()` 判斷平行時與 Modify 同等）。
- `skills/fankeel-plan/SKILL.md` 說明：任務要刪的檔寫成 `Delete:`；沒寫的刪除在交棒後照舊被拒並排隊。

## 2. 交棒那一題顯示清單，人核准一次

- `HANDOVER_ASK`（`lib/stages.js:672`）加一句：option one 的 description 列出計畫所有 `Delete:` 路徑，沒有就寫「不刪任何檔」。
- `hooks/gate.js`：交棒 gate（label 等於 `handoverLabels(route).handover`）送出前，讀 task 的 plan.md（`.fankeel/build/task-<started>/plan.md`，沒有就讀 design.md）的 `deletesOf`；任何一條路徑不在 option one 的 description 裡就拒絕，理由列出漏掉的路徑。這樣存進紀錄的清單就是人看過的清單。
- `hooks/resume.js` 在寫交棒時把同一份清單傳給 `registry.handover(..., deletes)`，存成 `preanswer.deletes`。`task.js away` 不帶清單（`deletes` 為空），刪檔照舊排隊。

## 3. guard 只放行清單上的路徑

- `preanswerHit`（`lib/guard.js:883`）的 `delete` 分支：把 `preanswer.deletes` 每條路徑轉成一個 regex（路徑分隔符 `[\\/]`、前後必須是引號、空白或行尾，所以 `src` 不會蓋過 `src/old.js`，反之亦然），併進 `own.allow.delete` 交給現成的 `allowCovers`（`lib/guard.js:871`）。每個被抓到的片段都要對上清單才放行，萬用字元與目錄遞迴刪除對不上任何一條，照舊排隊。
- `preanswer.deletes` 本身屬於 `rules` 硬停的保護範圍（改 session 紀錄，`lib/guard.js:891-895`），交棒後模型改不了。

## 4. 過期的 git 鎖：commit.js 自己清

- `scripts/commit.js` 的 `staleLockHint`（`:230`）保留現有判準：0 位元組、超過 `STALE_LOCK_MS`（5 分鐘）。
- 交棒中，且當下沒有任何 git 程序（Windows `tasklist /FI "IMAGENAME eq git.exe" /NH`，其他平台 `pgrep -x git`；查不了就當作有）時，commit.js 刪掉鎖、印一行 `commit.js: removed stale <path> (0 bytes, N min, no git running)`，重試一次這次的 add／commit。任一條件不成立就照舊只印提示。
- `node scripts/commit.js --unlock` 走同一個函式，給 cherry-pick 等非 commit.js 的 git 指令卡鎖時用；人在時（不是交棒中）它只印提示、不刪。
- 這推翻 commit 4e9d85d80「永不刪鎖」的一半：理由是當時查不了有沒有 git 在跑；這裡多查一次程序清單，且只在交棒中。

## 5. `task.js stuck`：大聲停

- `node scripts/task.js stuck "<卡在哪>" [--run "<要人打的那一行>"] --session <id>`：在 session 紀錄的 `stuck` 清單（新的在後）加一筆 `{ at, why, run, by: 'model' }`，印「已記下，結束這個回合」。不叫 `park`：`lib/handoff.js:821-827` 的 `parked` 已是 stage agent 的等待狀態。
- `lib/guard.js` `stopReason`（`:910-921`）交棒與離開兩段文字加一句：剩下的工作都需要這一步時，跑 `task.js stuck "<這一步>" --run "<指令>"` 再結束。
- `hooks/gate.js` 在交棒中替人答了「暫停」類選項（第二次 Back to 的規定暫停）時，自己寫一筆 `{ by: 'gate', why: '<stage> 第二次退回，照規定暫停' }`。
- 一筆 stuck 在使用者下一次真的開口（第 7 節）時算看過，標 `seen: <at>`；land 的收工清單（`writeLandList`）列出全部 stuck，看過的也列。

## 6. 交棒中的 stop hook

- `lib/stop.js` `refusal()` 新增交棒分支，條件全成立才擋：交棒中；使用者自交棒（或 `leavingAt`）以來沒開口（第 7 節的 `spokeAt` 早於兩者中較晚的一個）；沒有未看過的 stuck；沒有背景工作（現有 `pendingWork`）；`awayAt` 未設（現有）。
- 擋下的文字：「交棒中，路線還沒走完：做下一步。真的沒有能做的，跑 `task.js stuck …` 再結束。」不再有「在等使用者就再結束一次」那句。
- `hooks/stop.js:89` 交棒分支不看 `stop_hook_active`，改看紀錄裡的 `nudge = { count, stage, head }`：stage 或 HEAD 變了就歸零（有進展）；同一 stage、同一 HEAD 下第 3 次要擋時改成自動寫 stuck `{ by: 'stop', why: '交棒中推了 3 次沒有進展' }` 並放行。Claude Code 自己的連續 8 次上限在這之外。
- 人在時（非交棒）的 `idle-stage` 行為不變：每次停推一次，`stop_hook_active` 為真就放行。

## 7. 人回來時先看到

- `hooks/inject.js`：不是 `<task-notification>` 的 prompt 把 `spokeAt = Date.now()` 寫進紀錄；有未看過的 stuck 時，注入的第一行是「fankeel: 你不在時卡在：<why>；要你跑：<run>」，然後標看過。
- Pane（`hooks/pane.ts:219-234`、`hooks/pane-status.ts:496`）與手機（`lib/mobile.js:74-80`、`lib/station.js:725`、`assets/station/mobile.js` 的 `sm-away`）的「離開中」改成 `leavingAt` 或 `handoverAt` 任一成立就顯示；有未看過的 stuck 時多一行「卡住：<why> · <run>」，沿用 `sm-away` 與 away 區塊現有樣式，不新增畫面。

## 8. StopFailure：只記錄

- `.claude-plugin/plugin.json` 註冊 `StopFailure`，指向新檔 `hooks/stop-failure.js`：有 active task 時寫一筆 stuck `{ by: 'StopFailure', why: <payload.error>，例如 rate_limit、billing_error }`，並寫一列攔截日誌（`hook: stop-failure`）。輸出一律被 Claude Code 忽略（官方文件），所以不擋、不叫醒。
- 不加定時叫醒、不加外部看守：使用者在判決第二題選了「先只記錄與通知」。

## 9. 文件

- `docs/90-agent/reference/away-stops.md`：`delete` 一列改為「清單上的路徑放行，其餘排隊」；`idle-stage` 一列寫交棒分支；新增 `stuck` 與 `StopFailure` 兩列。

## 完成條件

每一條是一個現在會失敗、做完會過的測試：

- `tests/stop.test.js`：交棒中、`stop_hook_active: true`、沒有 stuck → hooks/stop.js 回 `decision: block`（現在放行）；同 stage 同 HEAD 第 3 次 → 寫入 `by: 'stop'` 的 stuck 並放行；`spokeAt` 晚於 `handoverAt` → 放行。
- `tests/guard-preanswer.test.js`：交棒中、`preanswer.deletes: ['src/old.js']`，`rm src/old.js` 放行；`rm src/other.js`、`rm -rf src`、`rm src/*.js` 照舊排隊。
- `tests/plantasks.test.js`（或現有的 plan 測試）：`- Delete: \`a/b.js\`` 被 `deletesOf` 讀到，並讓兩個都碰 `a/b.js` 的 task 判為衝突。
- `tests/gate-handover.test.js`：計畫有 Delete、交棒 gate option one 沒列 → 拒絕並列出漏掉的路徑；列了 → 照舊作答，`preanswer.deletes` 等於清單。
- `tests/commit-lock.test.js`（新）：交棒中、0 位元組 6 分鐘的鎖、程序查詢回「沒有 git」→ 鎖被刪、重試；程序查詢回「有 git」或不在交棒中 → 只印提示、鎖還在。程序查詢以參數注入，測試不碰真的 tasklist。
- `tests/stop-failure.test.js`（新）：payload `error: 'rate_limit'` → 紀錄多一筆 `by: 'StopFailure'` 的 stuck。
- `tests/mobile-away.test.js`、`tests/pane-stopped.test.js`：只有 `handoverAt` 的紀錄也有 away 區塊；有未看過的 stuck 時顯示那一行。
- `tests/away-sim.test.js`：交棒後 build 撞到未列清單的刪檔、沒別的可做 → 模擬跑 `task.js stuck`，stop hook 放行，下一次 inject 第一行是那筆 stuck。
- 全套測試綠。

## 沒驗過

- 「當下沒有 git 程序」是否足以保證刪鎖安全：編輯器的 git 整合會短暫起 git 再結束，0 位元組又超過 5 分鐘的鎖在那之間被它重新拿走的機率沒量過。
