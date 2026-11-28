---
label: station-ui
title: PM 詳情｜Escape 連關更多選單
description: 現在：在 PM 任務詳情按 Escape，`station-ui/src/v3/pm/Detail.tsx` 與 `station-ui/src/v3/pm/Shell.tsx` 兩個 Escape 監聽都會觸發，連殼的更多選單也一起關。 缺什麼：沒有只關最上層的規則。 不補會怎樣：使用者只想關詳情，卻把底下的選單也關掉。
state: ready
accept: 657174698de06659eff7a60c6a97ec12f924bc2a711302edae52e48a45880309
---

來源：build, task-20261127T225042 render review, station-ui/src/v3/pm/Detail.tsx 與 station-ui/src/v3/pm/Shell.tsx 的 Escape 監聽

## 要做的
- station-ui/src/v3/pm/Shell.tsx（第 60 行，`return shut(e)` 沒呼叫 `e.preventDefault`） — 更多選單開著時按 Escape，處理後 `e.preventDefault`，讓底下的詳情監聽看到 `defaultPrevented` 就不動；選單沒開時不攔。
- station-ui/src/v3/pm/Tasks.tsx — 詳情的 Escape 監聽維持 `!e.defaultPrevented` 才關，與 Shell 的先後順序無關。
- station-ui/src/v3/pm/escape-layers.test.tsx（新檔） — 同時開著詳情與更多選單，按一次 Escape 只關其中最上層那個、另一個仍開；再按一次才關另一個。

## 驗收
- run: npx vitest run station-ui/src/v3/pm/escape-layers.test.tsx

## 不算完成
- skip: station-ui/src/v3/pm/shell.test.tsx
- skip: station-ui/src/v3/pm/Tasks.test.tsx

驗收改過：2026-11-29 main 合進來的舊寫法，改成三段
