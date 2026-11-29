---
label: station-ui
title: PM 詳情｜程式跳轉捲整頁
description: 現在：1280 寬點 PM 任務詳情的程式跳轉，整頁被捲約 177px 並露出黑帶，因為 `station-ui/src/v3/pm/shell.css` 的殼比視窗高，而 `station-ui/src/v3/pm/Detail.tsx` 的詳情窗格自己有捲動。 缺什麼：殼沒有鎖在視窗高度內，跳轉也沒限定只捲詳情窗格。 不補會怎樣：使用者每次跳程式都看到黑帶、版面跑掉。
state: ready
accept: 33e3eae74078f4f73a80050ff3dda614e6b655e24f3a126ec9307b3ef05a6d19
---

來源：build, task-20261127T225042, render review, `station-ui/src/v3/pm/shell.css` 與 `station-ui/src/v3/pm/Detail.tsx`

## 要做的
- station-ui/src/v3/pm/Detail.tsx（第 20 行） — `jump` 不再呼叫 `scrollIntoView`（它會連祖先的 overflow:hidden 外殼一起捲），改成只捲詳情窗格自己（`.pm-detail`）的 scrollTop。
- station-ui/src/v3/pm/shell.css — 殼已是 `100dvh; overflow: hidden`；只在 render 量到殼仍比視窗高時才動這裡。
- station-ui/src/v3/pm/jump.test.tsx（新檔） — 開詳情、點「程式」「花費」「需求線」，斷言 `Element.prototype.scrollIntoView` 沒被呼叫、詳情窗格的 scrollTop 被設定。

## 驗收
- run: npx vitest run station-ui/src/v3/pm/jump.test.tsx

## 不算完成
- skip: station-ui/src/v3/pm/Detail.test.tsx
- skip: station-ui/src/v3/pm/shell.test.tsx
- limit: station-ui/src/v3/pm/shell.css

驗收改過：2026-11-29 main 合進來的舊寫法，改成三段
