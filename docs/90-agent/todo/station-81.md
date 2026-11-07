---
label: station
title: gate 路由文件與用量快照
description: 新路由與 hookusage 快照加總未文件化/未驗證
state: ready
---

來源:11-08 build 整枝審查。應成為:station.md 補 GET /station/page/<id>/<path>、phone.json gate.page 欄位與 lib/gatepage.js(source_of_truth);並用 2.1.319 實測 hookusage.js:46-49 的 context_window.current_usage 是否為快照,避免重複加總。完成:兩頁寫入且 payload 形狀有實測紀錄。
