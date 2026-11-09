---
label: station
title: 重試成功後錯誤訊息自動消失
description: 多處「可以再按一次」的錯誤訊息，重試成功或狀態變了之後不會自己清掉
state: ready
link: assets/station/float.js
---

來源：task-20261108T235318 verify 的延後清單。送出失敗、對話讀取失敗、設定寫入失敗等訊息都叫使用者再按一次，但成功之後或狀態改變時沒有統一清掉舊的錯誤行（例如 assets/station/float.js 的 answerPost 把狀態記在 view.pg、assets/station/settings-page.js 的 st.err 與 view.err 各自處理）。要逐處核對哪些會殘留，補上自清除並各加一個先紅後綠的測試。尚未逐條追蹤，動手前先列出哪些訊息確實殘留。完成的標準：每條有重試的訊息，成功後畫面上不再留著舊的錯誤。
