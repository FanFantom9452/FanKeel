---
label: station
title: 讀不到檔案的文案補下一步
description: focus-page.js:182 與 gate-tab.js:190 只說「檔案在，但打不開」，沒有下一步
state: ready
link: assets/station/focus-page.js
---

來源：task-20261108T235318 verify 的延後清單，reader 核對過目前仍如此。assets/station/focus-page.js:182 的 focus.planUnreadable 與 assets/station/gate-tab.js:190 的 det.gateRunUnreadable 都是「讀不到 {p}：檔案在，但打不開。」，只有兩段，沒告訴使用者原因（被其他程式占用或沒有讀取權限）與下一步（稍後重新整理、檢查檔案權限）。要補成四段式並同步英文與測試。完成的標準：兩條文案都有下一步，且有測試斷言新字串。
