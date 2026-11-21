---
label: station-ui
title: mockup auto｜說明會變錯
description: 現在：`station-ui/src/lib/profile-setup.ts:58` 的 auto 說明寫「不問就畫，畫完打開頁面」，內建副本在 `assets/station-v2/app.js`。缺什麼：design 入口關卡任務讓 auto 照樣問關卡 A，說明沒跟著改。不補會怎樣：設定頁說 auto 不會問，實際會問，說明與行為不符。
state: done
done:
  at: 2026-11-21
  sha: 3fe1aec91
  disposition: done
---

來源：design 入口關卡 stage, task-20261119T094337, station-ui/src/lib/profile-setup.ts:58（規格 docs/90-agent/plans/2026-11-19-design-entry-gate-design.md §7，分支 fk/69d3790a）；因 station 改版任務正在改寫 station-ui 而未動。待 design 入口關卡任務 merge 進 main 後再做。
要做成：auto 的選項說明改成 auto 照樣問關卡 A，答完不再多問、畫完自動開頁面；重建 bundle。
完成條件：`station-ui/src/lib/profile-setup.ts` 與 `assets/station-v2/app.js` 都不再出現「不問就畫」。

## 完成紀錄

設定頁 mockup auto 的說明改成照樣問關卡 A、畫完自動開頁面；profile-setup.ts 與 app.js 都找不到「不問就畫」。

- commit 3fe1aec91
