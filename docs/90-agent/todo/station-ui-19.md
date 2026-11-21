---
label: station-ui
title: station 舊頁｜死碼進 bundle
description: 現在：`station-ui/src/App.tsx:35` 的 LEGACY map 與 Fallback 舊分支沒有路由會走到（now、work、files、review 都已註冊），但 Sessions、Projects、Project、List 與其 CSS、測試約 2500 行仍經這張 map 進 app.js。缺什麼：沒刪，另有未用 export。不補會怎樣：bundle 變大，改版時有人誤改沒人看的頁面。
state: done
done:
  at: 2026-11-21
  sha: 12b2d2da7
  disposition: done
---

來源：build 階段, task-20261119T031644, station-ui/src/App.tsx:35-56
要做成：刪 LEGACY map 與 Fallback 舊分支，及 Sessions.tsx、Projects.tsx、Project.tsx、List.tsx 與其 CSS、測試；刪未用 export：components/Mobile.tsx 的 answersOf(:62)、stageMedians(:241-263)、stopSession(:351)、codeIn 與 sayRefusal 再匯出(:236,:238)，lib/spend.ts:166 的 typesOf、topOf、Top、dailyOf，lib/layout.ts:76 的 saveUi；調整 App.test.tsx 的 mock。
完成條件：上述程式與其測試都刪掉，app.js 重建後變小，station-ui 與根目錄測試整套綠。

## 完成紀錄

D、I 刪完舊頁與未用 export 後重建：app.js 814765 -> 743381 bytes。

- commit 12b2d2da7
