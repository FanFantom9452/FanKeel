---
status: current
last_verified: 2026-11-10
---

# TODO 全表盤點（11-10 第六輪）：做了什麼、沒做什麼

一句話：這輪逐條查過 39 條 TODO，只有三條現在能做，三條都做完並結案；預答改規則那條改用規則快照，週報按鈕以 polish 結案，另開兩條新 TODO。

一份計畫、3 個任務，全部在 main 上落地，版號升到 0.199.0。verify 退回 build 一次，第二輪實際執行後確認那個繞過不存在。

## 做了什麼

- 「預答改規則的比對可繞過」（guard-15）：`task.js preanswer` 和 `away` 會把當下的 `preanswer.rules` 存進 registry 的 `preanswer.rules` 快照，`hooks/guard.js` 只讀快照；舊紀錄沒有快照才退回讀 profile。所以 profile 不管被哪種寫法改，都放寬不了硬停。使用者在 plan gate 核准把完成條件讀作「繞過的效果被擋」。
- 同一條的反方向：commit 訊息提到 profile.json 不再被硬停（`lib/guard.js` 的 `readOnlyProfile`）；`-F` 讀檔、`$()` 或反引號夾帶寫入、`&&` 接寫入仍會被擋，`tests/guard-rules-commit.test.js` 釘住。
- 整支分支審查另找到一個錯：自動離開（`hooks/resume.js`）沒帶規則，快照被存成空陣列，使用者自己的 stop 規則會被丟掉；已改成存 null，退回讀 profile。
- 「週報按鈕點擊範圍與間距」（station-92）：599px 以下複製按鈕 44px 高，主題按鈕和通知鈴之間 8px；主題按鈕本身早就是 44px。render 審查給 `ship`／`polish`，使用者裁定以 polish 結案。
- 「手機版 plain 缺段不顯示」（station-91）：c94c59ffa 已修好，這輪只結案。
- Blocked 六條（audit-1、chartroom-1、docs-1、foreign-1、security-1、test-19）條件都沒滿足，蓋今天的章；「knip 認得 CJS namespace」（build-17）沒能重測，因為 npx 下載外部程式被 auto mode 擋下，章沒動。

## verify 看到什麼

第一輪 verify 讀程式碼推出 `git commit -m "$(echo {} > .fankeel/profile.json)"` 會被放行，任務退回 build。build 讀 `maskQuoted` 發現雙引號裡有 `$(` 或反引號時整行不遮，只補了回歸測試。第二輪 verify 直接呼叫 `preanswerHit` 跑六種寫法，五種寫入都回 `rules`，只提及檔名的放行，所以 `lib/guard.js` 沒再改。

週報頁的真頁截圖不在 28888 上拍，因為那個 station 跑的是已安裝的 `fankeel-dist`，沒有這輪的 CSS；改從工作樹在 28892 另起一個 station，用完已關。

land 的完整 suite 第一次紅了兩個 `@slow` 計時測試（render-max、task-render-gate-review），都不在這輪改動的檔案裡；以一半並行度重跑，7704 過，render-max 在整套裡紅一次、單跑通過。

## 沒做什麼

- 「實走一次 worktree land」等下一個開 worktree 的 bounded 任務；「schema 視圖：ERD 切換與 diff」等 alembic 任務。
- 「iPhone 掃配對 QR」與「在真的 iPhone 上驗證配對 QR」：使用者在 survey gate 決定這輪不做，等真機。
- 新開兩條：「預答快照可被改 session 記錄」（guard-16），直接改 `.fankeel/sessions/<id>.json` 仍能改掉快照；「週報 305px 標題被蓋住」（station-93）。

## 詳細

任務紀錄：[r-2026-11-10-cef42791](../records/2026-11.md#r-2026-11-10-cef42791)；計畫：[2026-11-10-patrol-6.md](../../99-archive/2026-11-10-patrol-6.md)。
