---
label: suite
title: ban-check｜基線全紅
description: 現在：task 層 ban-check 基線在每個 sha 都是紅的，共 11 處 renameSync(，分在 `hooks/inject.js`、`lib/gatereport.js`、`lib/phone.js`、`lib/suitelock.js`、`lib/taskcard.js`、`scripts/commit.js`、`scripts/compact-window.js`、`scripts/migrate.js`、`scripts/tune.js`。 缺什麼：這些處沒改成 registry.writeAtomic，suite.json 允許清單也沒收。 不補會怎樣：ledger 的 complete 因 task-check: red 拒絕，裁定也清不掉，TODO-patrol-6 建置的任務全無法記完成。
state: done
done:
  at: 2026-11-29
  sha: 921737042
  disposition: done
  session: bcdd05f8-6660-4e15-9002-a6b3fb8e316d
---

來源：build, task-20261127T172551, .fankeel/build/task-20261127T172551/build.md:9（hooks/inject.js:397、lib/gatereport.js:451、lib/phone.js:96、lib/suitelock.js:121 與 129、lib/taskcard.js:129、scripts/commit.js:500、scripts/compact-window.js:84、scripts/migrate.js:124、scripts/tune.js:471 與 632）
要做成：逐處判斷：該收攏的改用 registry.writeAtomic，正當的加進 suite.json 允許清單（兩邊都碰鄰居檔案）。
完成條件：suite.js --task-baseline 的 ban-check 是綠的，且 renameSync( 列仍擋新增處。

## 完成紀錄

ban-check 的 renameSync 呼叫都由表判定，允許項帶次數上限與理由. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-29-bcdd05f8)

- commit fa6d51488
- commit 921737042
