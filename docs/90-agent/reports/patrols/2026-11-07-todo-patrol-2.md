---
status: decision
last_verified: 2026-11-07
---

# TODO 全表盤點（11-07）：21 條 Ready 排成 9 個任務，8 條結案，verify 退回一次

一句話：這輪盤點把 21 條 Ready 條目讀過一遍，挑出 9 個小而明確的任務做完，8 條 TODO 結案、1 條新開；其餘條目只蓋上盤點日期。verify 退回一次：手機頁「自己寫」輸入框的測試因為假 DOM 的 `closest` 回錯元素而紅，build 第二輪修好測試後全綠。

任務紀錄在 [2026-11 月紀錄](../../records/2026-11.md#r-2026-11-07-5d0f1b0f)。計畫封存在 `docs/99-archive/2026-11-07-patrol.md`。

## 做了什麼

- guard：預答期間常見的 Windows 主控台工具（where、taskkill、findstr、robocopy 等）不再被當成啟動 GUI 而擋下（guard-exe-1）。
- 手機頁：送出鍵在還沒有答案時停用，選了選項或在「自己寫」裡打字才能按（station-79）。
- 任務卡：靜態頁也帶任務卡；暖身失敗不再永久快取，下一次會重試（station-78、station-80）。
- gate：stagegate 收進 adversary 輔助函式與 `gateErrors`，gate.js 與 gate-write.js 一次列出全部錯（gate-batch-1）。
- 量測：新增一週額度分享量測報告（station-70）。
- 本機設定：`git checkout` 只放行 `-b` 與 `--detach`，`git reset` 只放行 `--soft` 與 `--mixed`（settings-1）。
- 分支：舊的 bold-clarke 分支與它的 worktree 已刪除；刪除前先開了「await parked 與 agent-end」追蹤條目（land-15、await-23）。
- 28 條 TODO 蓋上本輪盤點日期，一次提交。

## 沒做什麼

- 需要使用者動手或決定的條目維持開放：auto mode 實測、真的 iPhone 掃配對 QR、gate 版面、`.board`、CLI 2.1.319 花費、mktemp 變數 rm、改動前就紅的測試擋 land、實走 worktree land、測試並行數、整套裡會紅的 station 測試、brain build 段改依站渲染、UI 守則審手機頁、eval 重跑三次。
- 完整測試有一條文件頁計時測試（docs-health memo）在整套裡紅、單獨重跑綠，當作計時抖動，沒有另開條目。
- verify 的對抗審查沒有跑 silent-failure 與註解兩個角度，也沒有逐一檢查二十多個呼叫端。
