---
label: docs
title: station 文件｜寫著已死的區塊
description: 現在：`docs/90-agent/reference/station.md` 仍寫 `settings-phone` 區塊，但 `station-ui/src/components/Settings.tsx` 沒有；也還描述 Sessions、專案、舊 Session 頁分頁、文件，只標「沒有路由畫它」而沒刪。 缺什麼：沒有把這些段落刪掉或改成現況。 不補會怎樣：讀者照文件找不到區塊與元件，以為它們還在用。
state: done
done:
  at: 2026-11-21
  sha: b6d885849
  disposition: done
  session: feff56b7-4bed-4cdb-9176-2857e1ecd490
---

來源：build 階段, task-20261119T031644, docs/90-agent/reference/station.md（對照 station-ui/src/components/Settings.tsx）
要做成：待 station-ui-19 刪掉死元件後，把 station.md 中 settings-phone 與所有「沒有路由畫它」的元件段落刪除或改成現況。
完成條件：station.md 只提到存在或有路由畫的區塊與元件，docs-check 對它乾淨。

## 完成紀錄

station.md 與舊頁註解改成現況。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-21-feff56b7)

- commit 50cedfcb7
- commit b6d885849
