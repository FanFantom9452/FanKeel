---
label: audit
title: bench --cap 迴圈缺測試
description: bench 的 --cap 上限迴圈沒有測試
state: done
link: scripts/bench.js
done:
  at: 2026-11-13
  sha: 2142696
  disposition: done
  session: dc55dfdb-fa31-4c10-971d-632ddfeb99de
---

來源：2026-11-12 TODO 大批次的 audit（session 605f7e5a）。bench.js 的 --cap 迴圈沒有任何測試，上限邏輯被改壞也不會紅，而這個迴圈決定付費實驗最多花幾次。要做：補一個測試。
完成條件：tests/ 有測試證明跑到 cap 次即停且不多跑，把迴圈判斷刪掉時該測試轉紅。
