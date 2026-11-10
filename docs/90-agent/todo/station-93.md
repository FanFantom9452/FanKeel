---
label: station
title: 英文設定封存頁橫向溢出
description: 英文介面 #/settings/detail/archive 的 v9-page 有 x 方向 overflow，base 上就有
state: ready
link: assets/station/settings-page.css
---

來源：2026-11-10 任務 task-20261110T080238 的 render 審查（render-2.md）。英文介面打開 #/settings/detail/archive，lib/layout.js 回報 overflow: v9-page x；改動前的基底 f85af36 用同一份 steps 檔拍也一樣，所以不是該任務造成的，可能是英文側欄標籤撐寬。要做成：找出撐寬 v9-page 的區塊，讓英文標籤在窄寬度換行或縮小。
完成條件：英文介面 #/settings/detail/archive 用 render.js --layout 拍，overflow 不再列出 v9-page x，並有一條會擋回歸的測試。
