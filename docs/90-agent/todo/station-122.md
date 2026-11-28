---
label: station
title: PM 詳情頭行｜開頭多分隔點
description: 現在：`station-ui/src/v3/pm/Detail.tsx` 頭行以 row.project 接 · 起頭，單 repo 任務 project 為空，行首出現多餘的 ·。 缺什麼：project 空時沒略過專案與分隔符。 不補會怎樣：多數任務的詳情頭行開頭帶孤立分隔點。
state: ready
---

來源：在建置 task-20261127T225042（PM station）的整枝修正輪中發現，位置 station-ui/src/v3/pm/Detail.tsx:191（相關 station-121 專案欄空白）。該行目前寫成 `{row.project} · plan {planDone/planTotal 或 —} · {stage 或 —}`，project 為空時行首只剩 ` · plan …`。
要做成：row.project 為空時頭行不輸出專案與其後的 ·，其餘欄位（plan 進度、stage）照舊，順序與分隔不變。
完成條件：project 為空時頭行開頭沒有分隔符且仍顯示 plan 與 stage；project 有值時輸出與現在相同；station-ui/src/v3/pm/Detail.test.tsx 加一條涵蓋 project 空的情況。
