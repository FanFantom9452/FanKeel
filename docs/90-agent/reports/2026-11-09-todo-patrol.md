---
status: current
last_verified: 2026-11-09
---

# TODO 全表盤點（11-09）：做了什麼、沒做什麼

一句話：Ready 裡五條做完了（`cards/` 進 .gitignore、commit 帶 Task trailer、brief 測試不再綁路徑長度、手機細節按鈕有 click 測試、gate 路由文件與用量快照），其餘的不是缺資料、要使用者決定，就是還在等，另外開了三條後續。

一份計畫，6 個任務；任務 6 是和使用者一起做的量測。

## 做了什麼

- 「cards/ 加進 .gitignore」：任務卡目錄現在由程式宣告忽略，新增一個測試。
- 「commit 也帶 Task trailer」：有 active 條目時，`commit.js` 的 commit 帶 `Fankeel-Task: task-<started>` 與 `Fankeel-Session`。land 的 merge 和任務卡也改用同一個鍵，`mergeOf` 新舊兩種鍵都查。
- 「brief 測試又綁回路徑長度」：brief 的上限一律以參考根量，`TASK_FLOOR` 從 400 降到 300。
- 「手機細節按鈕補 click 測試」：新增一個 tap 測試，涵蓋 `dt` 分支。
- 「gate 路由文件與用量快照」：量了 statusline 的 `current_usage`，結果是每次 API 呼叫的快照，不是累計。數字與判定寫在 [2026-11-08-hook-usage-payload.md](2026-11-08-hook-usage-payload.md)，這份不重複。

## 範圍加了兩處

使用者在 build 中核准了兩處範圍：`lib/probes/a11y.js` 開焦點模擬，並先送一個 Shift 鍵。原因是 headless 下用腳本設的焦點一直量不到 `:focus-visible`。這個修改有兩條測試，Shift 鍵那條拿掉兩行就變紅。

## verify 退回一次

第一輪 verify 把「brief 測試不再綁路徑長度」退回 build。在 93 字元的長路徑副本上，plan 輪的 brief 量到 9533，超過 9500 上限。根因是 `cutTask` 算 `keep` 時用參考根量 note，但「這刀有沒有縮短」的守衛用 note 的原始長度。note 含 `PLUGIN_ROOT`，在長路徑下變長，守衛以為切了也不會變短，就留下整行任務。build 把守衛改成同樣用參考根量。第二輪 verify 在 135 字元的 git clone 上重跑，86 過、0 敗。

## 驗過、沒驗過

- 快速套件第二輪是 7158 過、12 敗。11 個失敗屬別人未提交的 `scripts/quota.js` 與 station 測試檔；第 12 個單獨重跑就綠，是全套負載下的偶發。
- 沒驗過：不在負載、不帶他人檔案下的單一全綠；adversary 想做的「撤掉修正看測試變紅」只在 93 與 131 字元的修正前證明過。

## 沒做什麼

- 「跨機搬移手冊」：它依賴一支還不存在的腳本，先不寫。
- 「verify 變異者用 worktree」：要先做設計決定。
- 「ask 判決即時顯示在 station」、「migrate.js 跨機搬移專案」、「在真的 iPhone 上驗證配對 QR」：都要使用者決定或動手。
- 「實走一次 worktree land」、「iPhone 掃配對 QR」、「整套：拆最長檔再量並行數」：還在等前提。

## 新開的三條

verify 的 adversary 找到兩個行為缺口，render reviewer 看到一個舊問題，都記成 TODO：

- `withTrailers` 不檢查訊息是否已有 `Fankeel-Task:`，重跑 commit 檔會出現兩組 trailer。
- `mergeOf` 遇到格式不符的 `started` 時不寫 `Fankeel-Task`，任務卡的 `merge` 無聲變成 null；目前沒找到真實呼叫者。
- 手機 gate 頁在 680 高度時，固定在底部的送出列蓋住下一個選項；早於這次任務。
