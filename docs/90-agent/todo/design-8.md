---
label: design
title: mockup 狀態要畫也要查
description: 任務「渲染審查升級」的規格之一：有資料的 data-block 加 data-state=empty|loading|error 變體，render-reviewer 逐一截圖，缺就列 missing
state: done
link: agents/fankeel-mockup.md
done:
  at: 2026-11-07
  sha: 118de3e4c
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

任務「渲染審查升級」（architectural，另起）的規格之一。來源：2026-11-04 Open Design 比對（建議 5），參考 OD 的 data-od-state、state-missing、dead-control、sample-data-thin。design-guide.md:96 寫 Each state is drawn: loading, empty and error，但 design-lint.js 與 render-reviewer 都沒有對應檢查。

要做成：agents/fankeel-mockup.md 規定有資料的 data-block 畫三個 data-state 變體；渲染審查矩陣多一欄狀態，逐格截圖，缺的列 missing；可加 dead-control、sample-data-thin。截圖走 render-gate 的載入失敗流程與動態穩定。哪些 block 算有資料、實作端怎麼觸發三種狀態（render.json 的 act 步驟？）在 plan 站定。

完成條件：一個只畫 populated 的 fixture mockup 被標出缺 empty/loading/error；補齊後 missing 歸零。

相關：[判決](../judgements/2026-11-04-od-design-checks.md)、[瀏覽器研究](../../../.fankeel/build/task-20261104T042157/research-browser.md)、[動態內容研究](../../../.fankeel/build/task-20261104T042157/research-dynamic.md)、規格總條目 [render-gate](render-gate.md)。

## 完成紀錄

mockup 的狀態要畫也要查. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit 118de3e4c
