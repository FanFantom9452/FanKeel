---
label: diagram
title: 圖字寬測試補 @ % emoji
description: measure.js 的 @、% 字寬沒有測試，變異存活；emoji 落在 0.66 預設欄
state: ready
link: docs/03-decisions/2026-11-06-diagram-guarantees.md
---

來源：自有圖引擎 Phase 1（task-20261105T165851）的 verify。變異測試把 lib/diagram/measure.js:13 的 /[MW@%]/ 改成 /[MW]/ 之後，tests/diagram-wrap.test.js 仍然 9 個全過，所以 @ 與 % 量成 1em 這件事沒有任何測試釘住。對抗審查另外指出 emoji 等符號落在 0.66 的預設欄，只有真 Chrome 看得到是否低估。要做成：diagram-wrap.test.js 加一個含 @、% 的標籤寬度案例（改回 /[MW]/ 會失敗），並在 tests/render-layout.test.js 的 @slow 真 Chrome 案例加一個含 emoji、diamond、detail、固定 w 的 fixture。完成的標準：那個變異被抓到，且真 Chrome 對新 fixture 的 svgText 為空。
