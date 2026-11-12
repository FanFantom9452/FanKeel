---
label: verify
title: ERD 只看改到的表缺相鄰表
description: gate 頁 ERD 的只看改到的表開關漏了外鍵相鄰的表，亮色主題與 412 寬沒看過
state: done
link: lib/erd.js
done:
  at: 2026-11-13
  sha: ebf5f0ab2
  disposition: done
---

來源：H 組報告（task-20261111T232250 的 build-g44）的 unverified。只看改到的表開關不含相鄰表，因為 lib/erd.js 的 foreignKeys 沒匯出；摺疊鈕讀屏器唸成展開鈕；亮色主題與 412 寬沒拍過；schema-erd-pane 區塊 mockup 沒有；空狀態標題顯示 0。

要做成：匯出 foreignKeys 讓開關帶進相鄰表，摺疊鈕補上正確的讀屏標示，亮色與 412 寬各拍一張。

完成條件：開關開著時改到的表與它外鍵相連的表都顯示，且亮色主題與 412 寬的 render 截圖各一張通過。

## 完成紀錄

開關開著時會畫出改到的表與外鍵相連的表，摺疊鈕有給讀屏器的說明。淺色主題與 412 寬各拍一張，畫面審查都判定可以出；相鄰表只靠較細的灰框區分，不太顯眼。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-12-dc55dfdb)

- commit ebf5f0ab2
- commit b5978371d
