---
label: station
title: 監控站 96 處小於 12px
description: 站 CSS 有 96 處 font-size 小於 12px，guide 禁止；讓 lint 跑站 CSS 逐步修，或把監控站列為例外並寫理由
state: done
link: assets/station/station.css
done:
  at: 2026-11-04
  sha: 14c5227d405a362b90ab1fc2ab1ac3581007b9e7
  disposition: done
---

來源：2026-11-04 Open Design 比對（docs/90-agent/reports/2026-11-04-open-design-compare.md 第五節），主 session 以文字搜尋 px 單位重數：station.css 82、settings-detail.css 6、settings-page.css 3、project-page.css 2、projects-page、board-edit、sessions-page 各 1，共 96。design-guide.md:58 與 :124 都寫不得小於 12px，但 design-lint.js 只檢查 mockup，監控站的 CSS 從沒被量過。

要做成：二選一待裁決 —— (a) design-lint.js 能吃一般 CSS 檔，對 assets/station/*.css 跑，逐步改到 12px 以上；(b) guide 把監控站密集標籤列為例外，寫下理由與下限。

完成條件：(a) lint 對 assets/station/*.css 零筆；或 (b) guide 有例外條文、下限數字，且站 CSS 沒有低於該下限的值。
