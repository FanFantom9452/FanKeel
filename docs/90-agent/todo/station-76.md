---
label: station
title: 舊列無帳號誤畫不明
description: 舊 rc-seen 列沒有 accountId 被畫成帳號不明
state: done
done:
  at: 2026-11-07
  sha: 67dba07fe
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

來源：station-accounts 的整支分支審查。rc-seen.json 舊資料（保留 48 小時、無遷移）與舊版 peer 的列沒有 accountId 鍵，手機與 live 頁都把它畫成紅色帳號不明，但提示說讀不到，實際是從未記錄。應分辨鍵缺席與明確 null，缺鍵的列不畫錯誤徽章。見 lib/rcseen.js:31、assets/station/mobile.js:482、assets/station/live-page.js 的 idOf。完成標準：測試涵蓋缺鍵與 null 兩種輸入，缺鍵時徽章不出現或顯示中性狀態。混版 peer 也屬此例：tailnet 上較舊的 fankeel peer 送來的列同樣沒有 accountId 鍵，會被歸成一個假的「帳號不明」群組，完成標準一併涵蓋。

## 完成紀錄

缺鍵的舊列不再畫成帳號不明. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit 67dba07fe
