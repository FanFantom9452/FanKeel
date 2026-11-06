---
label: render
title: 無障礙五項檢查
description: 任務「渲染審查升級」的規格之一：render.js 的 DevTools 路徑加 reflow、focus-visible、state-contrast、tap-target(44×44/8px)、reduced-motion 寫進 index.json；有 error 就不能 ship
state: done
link: scripts/render.js
done:
  at: 2026-11-07
  sha: dc257d071
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

任務「渲染審查升級」（architectural，另起）的規格之一。來源：2026-11-04 Open Design 比對（建議 1）。scripts/design-lint.js:4-5 只讀 mockup 自己的 style，guide 第 89、94、95 行（不橫捲、可見 focus、44×44 點擊目標）目前只靠 agent 自查。五項檢查接在 render.js 已有的 DevTools 路徑（lib/layout.js）上；因為 render-gate 規定所有格子都走 CDP，五項檢查對每一格都有效。

要做成：五項檢查進 render.js，每格結果寫進 index.json；agents/fankeel-render-reviewer.md 的 Evidence 段加：任何一格有 error，disposition 不能是 ship。門檻用 FanKeel 的 44×44、間距 8，不用 OD 的 24px。

完成條件：一個 fixture 頁含 outline:none 無替代樣式的按鈕與 400px 固定寬區塊，改前 index.json 沒有這兩筆、改後有；node --test 覆蓋。

相關：[判決](../judgements/2026-11-04-od-design-checks.md)、[瀏覽器研究](../../../.fankeel/build/task-20261104T042157/research-browser.md)、[動態內容研究](../../../.fankeel/build/task-20261104T042157/research-dynamic.md)、規格總條目 [render-gate](render-gate.md)。

## 完成紀錄

渲染審查多了無障礙五項檢查. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit dc257d071
- commit bd601871a
- commit 395978816
