---
label: phone-html
title: 手機開 gate 的 HTML 頁
description: 手機點 gate/聊天裡的 127.0.0.1 mockup 連結目前打不開，需專屬路由與配對限制
state: done
done:
  at: 2026-11-07
  sha: 24ccd964e
  disposition: abandoned
---

來源：本次 mobile 手機頁畫面設計階段，使用者問 CHAT 裡出現要查看 GATE 產生的 HTML 時，手機能否開啟、有無專屬跳轉方式；範圍過大故記錄。現況：手機『關卡』分頁只顯示 mockup 截圖 PNG（scripts/station.js:821-836）；即時 mockup 與其他 gate HTML 由 tune.js 在 127.0.0.1:<port> 提供，僅限 loopback，所以聊天或關卡裡的 http://127.0.0.1:7819/.fankeel/build/.../mockup.html 連結在手機上是死連結；remote.policy（scripts/station.js:528-536、:918）會拒絕 tailnet 上的 loopback-only 路由。目標：提供專屬方式從手機開 gate 的 HTML，例如 station 新增路由，提供 session 的 .fankeel/build/** HTML 及其連結的專案樣式表，且 remote.policy 只對已配對裝置放行；手機聊天與關卡把 127.0.0.1 的 build 連結改寫成該路由，並附『在手機開』按鈕。待決定（需使用者拍板、涉及遠端安全做法）：tune overlay 在手機上可用，還是僅檢視。完成標準：已配對手機經 tailnet 點關卡中的 mockup 連結，開出有樣式的頁面且每個樣式表皆回 200；未配對請求被拒；有測試涵蓋 policy 與連結改寫。

## 完成紀錄

使用者在 2026-11-07 的 survey gate 裁定經 station 轉發，這條決定條目因此由新的 Ready 條目 phone-html-2 取代，不再單獨留著。

- commit 24ccd964e
