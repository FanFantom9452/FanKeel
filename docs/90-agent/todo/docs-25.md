---
label: docs
title: station.md｜v3 四路由沒列
description: 現在：`docs/90-agent/reference/station.md:1061-1063` 的 v3 路由清單只列 now.json、sessions、spend、card/gate/tab。 缺什麼：沒有 /station/v3/tasks、/station/v3/threads、/station/v3/s/<id>/thread、/station/v3/s/<id>/report?stage=。 不補會怎樣：讀文件的人不知道 PM 任務頁用哪些端點、查詢參數與回傳形狀。
state: done
done:
  at: 2026-11-29
  sha: 1c8c78eed
  disposition: done
  session: f04f976c-247d-43c8-8f1e-734688d69c3c
---

來源：build task-20261127T225042，docs/90-agent/reference/station.md:1061-1063；路由在 scripts/station.js:937，由 lib/station-v3-tasks.js 與 lib/thread.js 組出；report 路由見 scripts/station.js:937 的 regex 與 lib/station-v3-tasks.js reportOf
要做成：路由清單補四條。tasks 查詢 cursor、limit（1 到 100），回 {rows, next}；threads 查詢 kind（req、commit、evidence，預設 req）、project、limit、cursor，回 {rows, next}，next 非 null 時頁可能短或空；s/<id>/thread 回該 session 的 thread 加 stages、gate、spend，沒這個 session 回 404；s/<id>/report?stage= 回該 session 指定階段的報告（形狀依 reportOf）。
完成條件：路由清單寫出 tasks、threads、thread、report 這四條與其查詢和形狀，docs-check 乾淨。

## 完成紀錄

鄰座 commit 1c8c78eed 已在 station.md 補上 tasks、threads、thread、report 四條 v3 路由，land 時合併 main 後確認並結案。

- commit 1c8c78eed
