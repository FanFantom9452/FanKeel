---
label: station
title: 週報按鈕點擊範圍與間距
description: weekly 頁的按鈕 tap target 太小，themebtn 間距不足
state: done
done:
  at: 2026-11-10
  sha: 25cab5db8
  disposition: done
  session: cef42791-f223-4048-8318-4701aa328925
---

來源：2026-11-10 TODO 全表盤點的 build 收尾，B 組報告留下的遺留項，尚未處理，也不阻擋這次交付。週報頁（weekly）按鈕的點擊目標小於手機建議尺寸，themebtn 與鄰近控制的間距也太窄，手機上容易點錯。應成為：按鈕夠大、控制之間有間距。完成條件：週報頁在 305px 與 412px 下按鈕至少 44px 見方、themebtn 與鄰近控制有足夠間距，真頁截圖與 a11y 探針都通過。

## 完成紀錄

手機寬度下週報的複製按鈕拉到 44px 高，主題按鈕和通知鈴之間留 8px；305px 標題被蓋住另記一條 TODO。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-10-cef42791)

- commit d2b0e8424
- commit 61fd9fd17
- commit 25cab5db8
