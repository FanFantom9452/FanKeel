---
label: station
title: `render-main.tsx`｜import 壞
description: 現在：未追蹤的 `station-ui/src/render-main.tsx:1` 還 import 已刪的 Live、Home、List，tsc 在該檔失敗。 缺什麼：沒改成新元件或沒移除該檔。 不補會怎樣：型別檢查永遠有一個紅，真的新錯會被蓋過。
state: done
done:
  at: 2026-11-19
  sha: e6bf35127
  disposition: done
---

來源：audit, task-20261118T051205 (TODO 全表盤點 / station 重做), station-ui/src/render-main.tsx:1
要做成：把 render-main.tsx 改 import 現存的元件，或該檔已無用就移除。
完成條件：station-ui 跑 tsc 時 render-main.tsx 沒有診斷。

## 完成紀錄

render-main.tsx 與 vite.render.config.ts 在收工後照 plan gate 的核可刪掉，station-ui 的 tsc 不再有診斷. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-18-9ee11437)

- commit b9abf36f1
