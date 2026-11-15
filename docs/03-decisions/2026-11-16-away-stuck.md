---
status: decision
last_verified: 2026-11-16
source_of_truth: lib/stop.js, hooks/stop.js, lib/guard.js, lib/registry.js, lib/plantasks.js, hooks/gate.js, scripts/commit.js, scripts/task.js, hooks/stop-failure.js
---

# 交棒後卡住要大聲說（11-16）

一句話：交棒之後，session 不再安靜停下。計畫列出要刪的檔，交棒那一題讓人一次核准；過期的 git 鎖由 `commit.js` 在沒有 git 程序時自己清；真的沒路走時用 `task.js stuck` 記下卡在哪、要人打哪一行，並顯示在 Pane 與手機。交棒中 stop hook 會推它繼續，同一站同一個 HEAD 推到第 3 次就自己記一筆 stuck 再放行；StopFailure 只記錄，不叫醒。

來由：判決 [2026-11-15-away-handover-self-stop](../90-agent/judgements/2026-11-15-away-handover-self-stop.md) 查了最近 100 個 session，17 個交棒 session 中途停了 20 次。其中 12 次是只有人能做的事，刪檔占 7 次；模型自己收尾 0 次。使用者回答了判決的兩題：刪檔清單（含過期鎖檔）在交棒時預先核准；外部中斷先只記錄與通知。設計與計畫已封存在 [2026-11-16-away-stuck-design](../99-archive/2026-11-16-away-stuck-design.md) 與 [2026-11-16-away-stuck-index](../99-archive/2026-11-16-away-stuck-index.md)。

## 決定

- 計畫的 `**Files:**` 多一種 `- Delete: \`<path>\``；`lib/plantasks.js` 的 `deletesOf` 讀出整份計畫的刪檔清單，`requireConflicts` 把 Delete 算成寫入。
- 交棒那一題的 option one 必須列出全部 Delete 路徑，漏一條 `hooks/gate.js` 就拒絕。答了之後清單存成 `preanswer.deletes`，`lib/guard.js` 只放行清單上的路徑；萬用字元、目錄遞迴刪除與清單外的刪檔照舊排進收工清單。
- `scripts/commit.js` 遇到 0 位元組、超過 5 分鐘的 `index.lock`，在交棒中且查不到 git 程序時刪掉並重試一次；`--unlock` 給 cherry-pick 這類指令用。人在時只印提示。
- `task.js stuck "<卡在哪>" --run "<要人打的那一行>"` 記一筆卡點。人下次開口時，注入的第一行就是它；Pane 與手機的離開區塊把 `handoverAt` 也算成離開，並多一行卡住的原因。
- 交棒中 stop hook 不看 `stop_hook_active`，改看紀錄裡的 `nudge {count, stage, head}`：有進展就歸零，同站同 HEAD 第 3 次（`NUDGE_LIMIT`）自動寫 stuck 並放行。人在時的 `idle-stage` 照舊。
- 新的 `hooks/stop-failure.js` 接 StopFailure，在有進行中的任務時記一筆 stuck，不擋、不叫醒。

## 為什麼

- 判決的數字顯示，交棒後停下的主因是只有人能做的事，不是模型偷懶。所以要做的是讓人事先核准、或讓停下的理由被看見，而不是把模型推得更用力。
- 刪檔清單在交棒題裡給人看過，guard 只認那份清單，所以放行的範圍正好是人核准過的範圍。
- Claude Code 的 StopFailure 只能觀察，輸出會被忽略；使用者也選了先只記錄，所以不做定時叫醒或外部看守。
- 推 3 次的上限在 Claude Code 自己的連續 8 次上限之內，卡住時會留下紀錄，不會無聲耗掉額度。

## 放棄了什麼

- `commit.js` 永不刪鎖（commit 4e9d85d80）只保留在人在時；交棒中改成多查一次程序清單後刪。編輯器的 git 整合短暫拿鎖的情況沒量過。
- 不叫 `park`：`lib/handoff.js` 的 `parked` 已是 stage agent 的等待狀態。
- 定時叫醒、外部看守：使用者沒選。
- 已知沒驗過的地方：手機卡片的實際畫面、StopFailure 真實 payload 的欄位名、`hooks/stop-failure.js:26` 的守衛是多餘的（拿掉不改行為，audit 判定不補測試）。
