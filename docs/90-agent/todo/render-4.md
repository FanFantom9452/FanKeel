---
label: render
title: 資料密集頁壓力測試
description: 任務「渲染審查升級」的規格之一：render.js 加 --stress（名稱 60 字、數字 9,999,999、文字 2.5 倍、根字級 20px），只回報壓力後才出現的問題；先套監控站
state: done
link: scripts/render.js
done:
  at: 2026-11-07
  sha: eedafb78d
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

任務「渲染審查升級」（architectural，另起）的規格之一。來源：2026-11-04 Open Design 比對（建議 2），參考 OD 的 stress-overflow、stress-truncation、large-text-overflow。監控站 assets/station/ 是資料密集畫面，長名稱與大數字是實際會遇到的資料。

要做成：scripts/render.js 加 --stress，對 .fankeel/render.json 宣告的頁面各跑一次，和沒壓力的那次比對 lib/layout.js 的 overflow/clipped/overlap，只留新增的（無 title 截斷也算）；併入 render-reviewer 矩陣。壓力格同樣走 render-gate 的載入失敗流程。假資料注入方式（改 DOM 文字節點，或靠頁面自己的 fixture）在 plan 站定。

完成條件：對監控站跑一次 --stress，輸出列出至少能人工確認的一筆新增問題，或寫明零筆；node --test 有一個會因壓力才溢出的 fixture。

相關：[判決](../judgements/2026-11-04-od-design-checks.md)、[瀏覽器研究](../../../.fankeel/build/task-20261104T042157/research-browser.md)、[動態內容研究](../../../.fankeel/build/task-20261104T042157/research-dynamic.md)、規格總條目 [render-gate](render-gate.md)。

## 完成紀錄

渲染審查多了資料密集頁壓力測試. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit eedafb78d
- commit bd601871a
