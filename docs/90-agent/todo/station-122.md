---
label: station
title: PM 詳情頭行｜開頭多分隔點
description: 現在：`station-ui/src/v3/pm/Detail.tsx` 頭行以 row.project 接 · 起頭，單 repo 任務 project 為空，行首出現多餘的 ·。 缺什麼：project 空時沒略過專案與分隔符。 不補會怎樣：多數任務的詳情頭行開頭帶孤立分隔點。
state: ready
accept: 3f3b9452b1cdd63e7e34fdd275759f854c2f8a4f1042390675234ad62a966950
---

來源：在建置 task-20261127T225042（PM station）的整枝修正輪中發現，位置 station-ui/src/v3/pm/Detail.tsx:191（相關 station-121 專案欄空白）。該行目前寫成 `{row.project} · plan {planDone/planTotal 或 —} · {stage 或 —}`，project 為空時行首只剩 ` · plan …`。

row.project 為空時頭行不輸出專案與其後的 ·，其餘欄位（plan 進度、stage）照舊，順序與分隔不變。

## 要做的
- station-ui/src/v3/pm/Detail.tsx — project 為空時頭行略過專案與其後的 ·，plan 與 stage 照舊；project 有值時輸出不變。
- station-ui/src/v3/pm/Detail-head.test.tsx（新檔） — project 空時頭行開頭沒有 ·、仍顯示 plan 與 stage；project 有值時輸出與現在相同。

## 驗收
- run: npx vitest run station-ui/src/v3/pm/Detail-head.test.tsx

## 不算完成
- skip: station-ui/src/v3/pm/Detail.test.tsx
- touch: station-ui/src/v3/pm/Detail.test.tsx

驗收改過：2026-11-29 main 合進來的舊寫法，改成三段
