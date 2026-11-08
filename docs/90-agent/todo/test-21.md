---
label: test
title: 手機細節按鈕補 click 測試
description: 手機 gate 卡的細節按鈕沒有 click 測試，fixture 也沒有帶長說明的選項
state: done
link: assets/station/mobile.js
done:
  at: 2026-11-09
  sha: f63ec40
  disposition: done
  session: 40436814-e841-4284-ad93-1c4fbfdbd949
---

來源：TODO 全表盤點 11-08 (2) 的 verify。手機 gate 卡的「細節」按鈕（assets/station/mobile.js 約 2227 行的 click 分支）只在 verify 時用 fixture 的複本實點過一次，repo 裡的 tests/fixtures/mobile-station.js 沒有長說明的選項，測試也沒有按這顆按鈕。要變成：fixture 補一條超過 60 字的選項說明，加一個 click 測試。完成條件：測試按一次時說明展開、aria-expanded 變 true，再按一次收回，把 click 分支拿掉時這個測試會紅。verify 另看到展開後上方題幹第二行被卡片捲動區蓋住一部分，同一輪一起看。

## 完成紀錄

手機細節按鈕補上實際點擊的測試. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-08-40436814)

- commit f63ec40
