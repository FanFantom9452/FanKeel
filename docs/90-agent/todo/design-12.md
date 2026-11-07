---
label: design
title: 手機主按鈕與數字脈絡檢查
description: `assets/station/mobile.js` 各畫面的實心 .cta 數量與花費／token 數字的脈絡（趨勢）要在手機上看過
state: done
link: assets/station/mobile.js
done:
  at: 2026-11-08
  sha: 5a0f0e868
  disposition: done
  session: bae6cf91-edfe-4e07-926c-1fffcee10540
---

來源：ui-guide 審查結果規則 1 與 4（原轉 design-9），這兩條在手機頁都還未修正，需要在手機上實際看過才能判斷。
要做：在手機上逐頁數 .cta 實心按鈕（mobile.js 第 725、881、1332、1452、1460 行），每頁只留一顆；看花費與 token 數字是否附趨勢等脈絡，缺的補上。
完成條件：每個手機畫面最多一顆實心 .cta；花費與 token 數字旁都有脈絡（趨勢或分母）。

## 完成紀錄

每個手機畫面最多一顆實心主按鈕，花費旁標出占比；渲染時對話頁與完成列都看到占比。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-07-bae6cf91)

- commit 5a0f0e868
