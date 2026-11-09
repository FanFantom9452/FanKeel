---
label: station
title: 讀不到檔案的文案補下一步
description: focus-page.js:182 與 gate-tab.js:190 只說「檔案在，但打不開」，沒有下一步
state: done
link: assets/station/focus-page.js
done:
  at: 2026-11-10
  sha: e7d55eaa1
  disposition: done
  session: 84f2054f-63d1-4b41-a366-693c783a6db2
---

來源：task-20261108T235318 verify 的延後清單，reader 核對過目前仍如此。assets/station/focus-page.js:182 的 focus.planUnreadable 與 assets/station/gate-tab.js:190 的 det.gateRunUnreadable 都是「讀不到 {p}：檔案在，但打不開。」，只有兩段，沒告訴使用者原因（被其他程式占用或沒有讀取權限）與下一步（稍後重新整理、檢查檔案權限）。要補成四段式並同步英文與測試。完成的標準：兩條文案都有下一步，且有測試斷言新字串。

## 完成紀錄

讀不到檔案時，文案會說明原因和下一步. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-09-84f2054f)

- commit e7d55eaa1
