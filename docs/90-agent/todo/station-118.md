---
label: station
title: v3 分頁｜重啟後不重載
description: 現在：`scripts/station.js:748` 只在新的 loopback 載入 `/v3` 時回 restartPage，v3 頁輪詢 /station/v3/*.json 不跑過期檢查，v2 的 GET / 與 GET /f/<id>/<tab> 有檢查。 缺什麼：v3 JSON 路由或 `station-ui/src/v3/Shell.tsx` 的 now.json 輪詢，沒有偵測 station 重啟或 plugin 檔變動。 不補會怎樣：開著的 v3 分頁一直顯示舊 station 的資料，使用者不知道已過期。
state: done
done:
  at: 2026-11-28
  sha: f847f5702
  disposition: done
---

來源：audit, task-20261127T011637 (Station v3), scripts/station.js:748。11-27 build 第三輪後 :28888 的舊 station 沒重啟，開著的 /v3 分頁照樣輪詢舊資料，看不出 bundle 已換。
要做成：v3 JSON 回應帶 build id 或啟動時間，Shell.tsx 輪詢時比對，不同就重載或顯示橫幅。
完成條件：測試中 v3 輪詢打到重啟後的 station，頁面重載或顯示橫幅。

## 完成紀錄

v3 bundle rebuilt with change map and restart banner

- commit f847f5702
- commit 7b0ac06d1
