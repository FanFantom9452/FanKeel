---
label: design
title: gate 頁 a11y 缺口 305/412寬
description: station gate 頁在 305 與 412 寬量到五類 a11y 缺口，11-08 版面調整前就存在
state: done
link: assets/station/gate-frame.css
done:
  at: 2026-11-08
  sha: a6cb436af
  disposition: done
  session: a14cabe8-4598-4d7a-a2dd-b32479f93a46
---

來源：scripts/render.js --a11y --layout 在 305 與 412 寬量測；base f77b5736f 與 5e7f941 結果相同，確認五項都早於 11-08 版面調整。量測檔：C:\Users\user\AppData\Local\Temp\measure-base 與 measure-head。
1. 305 寬橫向捲動：card 最小寬 384px，`gate-frame x` 與 `page` 溢位。
2. 點擊目標小於 44px：button.gq-pick 86x32、button.gt-more 173x32、button.btn、a.gt-talk、button.gmic 40x40、button.gt-task-more 64x24。
3. button.btn 兩顆間距 4px，需要 8px。
4. 對比不足：span.sep 2.82、未命名按鈕 3.46，共六筆。
5. 缺 focus-visible：a.gh-link、button.btn、button.gq-pick、button.gt-more、button.gt-task-more。
完成條件：重跑 render.js --a11y --layout 於 305 與 412 寬，五項皆無發現。

## 完成紀錄

gate 頁在 305 與 412 寬的五類 a11y 缺口已在 gate-frame.css 補齊. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-08-a14cabe8)

- commit a6cb436af
