---
label: phone-html
title: station 轉發 gate 頁
description: 手機經已配對連線開 gate 的 HTML 頁：station 新增路由轉發 .fankeel/build/** 的頁面與樣式表，gate 與聊天裡的 127.0.0.1 連結改寫成該路由
state: done
link: scripts/station.js
done:
  at: 2026-11-08
  sha: 34dd1d557
  disposition: done
  session: bae6cf91-edfe-4e07-926c-1fffcee10540
---

來源：phone-html-1（手機點 gate 或聊天裡的 127.0.0.1 mockup 連結是死連結）。2026-11-07 第二輪 TODO 盤點的 survey gate 上，使用者裁定「經 station 轉發」：由 station 代為提供 gate 產生的 HTML，手機走已配對的連線開，並拆成這個新任務；舊條目因此關閉。現況：手機關卡分頁只顯示 mockup 截圖 PNG，即時頁由 tune.js 在 127.0.0.1 提供，只限 loopback，scripts/station.js 的 remote.policy 會拒絕 tailnet 上的 loopback-only 路由。要變成：station 新增一條路由，提供該 session 的 .fankeel/build/** HTML 與它連到的專案樣式表，remote.policy 只對已配對裝置放行；手機聊天與關卡把 127.0.0.1 的 build 連結改寫成該路由，並附在手機開的按鈕。仍待設計時決定：tune overlay 在手機上可用還是僅檢視。完成標準：已配對手機經 tailnet 點關卡中的 mockup 連結，開出有樣式的頁面且每個樣式表都回 200；未配對的請求被拒；有測試涵蓋 policy 與連結改寫。

## 完成紀錄

station 轉發 gate 的 mockup 頁給已配對的手機，關卡分頁有連結；使用者裁定手機上只檢視，不做 tune。真 design gate 上的按鈕沒點過。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-07-bae6cf91)

- commit 76e4799e0
- commit 5fd00458b
- commit 8827e2e73
- commit 393b6b8b7
- commit 34dd1d557
