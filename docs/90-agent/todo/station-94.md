---
label: station
title: 英文設定封存頁橫向溢出
description: 英文介面 #/settings/detail/archive 的 v9-page 有 x 方向 overflow，base 上就有
state: done
link: assets/station/settings-page.css
done:
  at: 2026-11-11
  sha: 2e9c31c70
  disposition: done
  session: ad5edafe-012e-4fb5-acc8-6138b93e92ab
---

來源：2026-11-10 任務 task-20261110T080238 的 render 審查（render-2.md）。英文介面打開 #/settings/detail/archive，lib/layout.js 回報 overflow: v9-page x；改動前的基底 f85af36 用同一份 steps 檔拍也一樣，所以不是該任務造成的，可能是英文側欄標籤撐寬。要做成：找出撐寬 v9-page 的區塊，讓英文標籤在窄寬度換行或縮小。
完成條件：英文介面 #/settings/detail/archive 用 render.js --layout 拍，overflow 不再列出 v9-page x，並有一條會擋回歸的測試。

## 完成紀錄

英文設定封存頁在 390 寬有測試擋 help tip 超出視窗，land 時用 render.js --layout 實拍英文介面 390 與 1280，overflow 與 clipped 都是空的。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-11-ad5edafe)

- commit fdf183753
- commit 58744dc6a
- commit 2e9c31c70
