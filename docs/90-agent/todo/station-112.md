---
label: station
title: 上傳與配對路由｜沒擋跨站
description: 現在：formOf 會擋跨站 loopback POST，但 `/phone/upload` 與 `/station/remote/pair`（`scripts/station.js:1168`）不經 formOf。缺什麼：這兩條路由沒有同一個跨站檢查，而 station-data.js 會把 nonce 給任何網站。不補會怎樣：跨站網頁仍可對這兩條路由發 POST。
state: done
done:
  at: 2026-11-21
  sha: 4a9ce92d8
  disposition: done
  session: feff56b7-4bed-4cdb-9176-2857e1ecd490
---

來源：build, task-20261119T031644, `scripts/station.js:672` 與 `scripts/station.js:1168`
要做成：把 formOf 的跨站檢查抽成共用 helper，/phone/upload 與 /station/remote/pair 都用它拒絕 cross-site 請求。
完成條件：一個走真實 HTTP 入口的測試，對這兩條路由送 cross-site 請求要被拒；拿掉 helper 時該測試為紅。

## 完成紀錄

上傳與配對路由會擋跨站請求，有測試。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-21-feff56b7)

- commit 4a9ce92d8
