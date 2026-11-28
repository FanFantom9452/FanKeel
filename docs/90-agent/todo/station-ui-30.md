---
label: station-ui
title: PM 詳情｜Escape 連關更多選單
description: 現在：在 PM 任務詳情按 Escape，`station-ui/src/v3/pm/Detail.tsx` 與 `station-ui/src/v3/pm/Shell.tsx` 兩個 Escape 監聽都會觸發，連殼的更多選單也一起關。 缺什麼：沒有只關最上層的規則。 不補會怎樣：使用者只想關詳情，卻把底下的選單也關掉。
state: ready
---

來源：build, task-20261127T225042 render review, station-ui/src/v3/pm/Detail.tsx 與 station-ui/src/v3/pm/Shell.tsx 的 Escape 監聽
要做成：Escape 只關最上層一個開著的層（詳情先關，選單留著），例如處理後 stopPropagation 或共用層級判斷。
完成條件：測試同時開著詳情與更多選單，按一次 Escape 只關詳情、選單仍開；再按一次才關選單。
