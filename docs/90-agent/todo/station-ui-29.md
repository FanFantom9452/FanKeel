---
label: station-ui
title: PM 詳情｜程式跳轉捲整頁
description: 現在：1280 寬點 PM 任務詳情的程式跳轉，整頁被捲約 177px 並露出黑帶，因為 `station-ui/src/v3/pm/shell.css` 的殼比視窗高，而 `station-ui/src/v3/pm/Detail.tsx` 的詳情窗格自己有捲動。 缺什麼：殼沒有鎖在視窗高度內，跳轉也沒限定只捲詳情窗格。 不補會怎樣：使用者每次跳程式都看到黑帶、版面跑掉。
state: ready
---

來源：build, task-20261127T225042, render review, `station-ui/src/v3/pm/shell.css` 與 `station-ui/src/v3/pm/Detail.tsx`
要做成：殼高限制在視窗內（如 100vh/overflow hidden），程式跳轉只捲詳情窗格。
完成條件：1280x900 的 render 截圖顯示點程式跳轉只捲詳情窗格，沒有黑帶。
