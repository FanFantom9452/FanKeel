---
label: css
title: UI 樣式｜13 個死 class
description: 現在：`node scripts/css-dead.js station-ui/src` 回報 13 個死 class（Docs.css 的 dk-left、dk-head；Settings.css 的 st-head、st-sec-title、st-h2、st-legend-h、st-jump、st-sec-head、st-badge-bad、st-steps；Weekly.css 的 sd-wk-sec、sd-wk-sec-h；`station-ui/src/index.css:148` 的 sd-step-mark）。 缺什麼：這些規則沒被任何 tsx 引用，也沒刪。 不補會怎樣：死樣式越積越多，css-dead 在 audit 階段每次都紅。
state: done
done:
  at: 2026-11-19
  sha: 1e9d97bcb
  disposition: done
  session: 9ee11437-c379-4d13-928a-afa21ed78420
---

來源：task-20261118T051205 audit 階段，css-dead.js 輸出，`station-ui/src/index.css:148`
要做成：確認 13 個 class 真的沒被引用後刪掉規則；另 4 個 maybe（dk-sb-current、dk-sb-planned、is-warn、is-over）是字串組出的，保留。
完成條件：node scripts/css-dead.js station-ui/src 回報 0 dead，station-ui 測試全綠。

## 完成紀錄

css-dead.js 對 station-ui/src 回報 0 dead，四個 CSS 檔的死 class 都刪了，並加了 css-dead 測試. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-18-9ee11437)

- commit 1e9d97bcb
- commit 225f0068f
