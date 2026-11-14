---
label: pane
title: Pane tab 選單｜四處瑕疵未驗
description: 現在：Pane tab 選單已上線，但 hooks/pane.ts 與 hooks/pane-tabs.ts 有四處註解與程式不符或去重鍵相撞，Desktop 實機行為也沒驗。 缺什麼：四處修正，以及在真 Desktop 點過 tab 切換、縮放對齊與長清單。 不補會怎樣：註解誤導後人，真的 Svg 錯誤可能被 logOnce 吃掉看不到，實機上 tab 可能點了沒換畫面或對不齊。
state: ready
link: hooks/pane.ts
---

來源：task-20261114T160107 的 verify 報告 .fankeel/build/task-20261114T160107/verify.md，對手找到四個輕微問題，另加沒驗過的 Desktop 實機行為。
1. hooks/pane.ts:933 一帶的 ui.message 沒檢查 e.element === 'hit'，註解說「別的 plugin 的」不符程式。補檢查，或改註解。
2. hooks/pane-tabs.ts 註解寫「左鍵」，程式沒檢查按鍵。補檢查，或改註解。
3. hooks/pane.ts:933 註解提到 y，程式沒用。改註解。
4. hooks/pane.ts:958 的 logOnce 鍵與 Svg 錯誤共用，之後真錯誤會被去重吃掉。改用各自的鍵。
5. 沒驗過：真實 Desktop 裡按 tab 後畫面是否換掉、不同縮放下 Client 格寬是否對齊、9 個 agent 或 38 個 tasks 的長清單要不要捲動。
完成條件：四點修完且測試通過、Desktop 實機點過六個 tab 切換正確。
