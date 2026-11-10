---
label: render
title: 單頁截圖 --max 不準
description: render.js 單頁路徑用 spawnSync，--max 計時器要等呼叫回來才響
state: done
done:
  at: 2026-11-10
  sha: 31992236a
  disposition: done
---

來源：任務紀錄 r-2026-11-10-ec953041（agent 殘留程序）的 verify。scripts/render.js 單頁路徑兩次 spawnSync 各有 120 秒上限，--max 預設 540 秒時最晚晚約 240 秒才停，這段時間瀏覽器仍在跑。
完成條件：單頁路徑改用非同步 spawn，--max 1 跑一張慢頁面，2 秒內以 exit 1 結束並且沒有留下帶該 profile 的瀏覽器。
