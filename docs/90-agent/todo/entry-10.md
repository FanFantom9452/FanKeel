---
title: 工作卡｜四個小問題留待後續
description: 現在：verify 第 4 輪留下焦點環、d-changes、loading、card-wait 四項。缺什麼：逐項修正。不補會怎樣：分隔條焦點環蓋到鄰欄、d-changes 回 404。
state: decision
accept: 752164761dcab9e7e5f20a6ae5b2584296b7de4ed663122f1af4431ab7d1268b
---

來源：.fankeel/build/task-20261129T142248/verify-4.md
## 要做的
- station-ui/src/components/Work.css 的 .wk-split:focus-visible 焦點環與鄰欄重疊，改掉
- station-ui/src/components/Work.tsx 的 d-changes 請求回 404，查路徑
- station-ui/src/components/Work.tsx 補 loading 狀態
- station-ui/src/components/Work.css 讓 card-wait 的畫面對齊 mockup
## 驗收
- user: station-ui/src/components/Work.tsx 的工作卡頁面，說「四項都修好了」
## 不算完成
- skip: 只修其中一項
