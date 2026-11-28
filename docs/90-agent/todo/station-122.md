---
label: station
title: PM 詳情頭行｜開頭多分隔點
description: 現在：`station-ui/src/v3/pm/Detail.tsx` 頭行以 row.project 接 · 起頭，單 repo 任務 project 為空，行首出現多餘的 ·。 缺什麼：project 空時沒略過專案與分隔符。 不補會怎樣：多數任務的詳情頭行開頭帶孤立分隔點。
state: ready
---

來源：build, task-20261127T225042 整枝修正輪, station-ui/src/v3/pm/Detail.tsx:191（相關 station-121 專案欄空白）
要做成：row.project 為空時頭行不輸出專案與其後的 ·，其餘欄位照舊。
完成條件：project 為空時頭行開頭沒有分隔符，Detail 測試加一條涵蓋。
