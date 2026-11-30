---
label: diagram
title: 圖字寬測試補 @ % emoji
description: measure.js 的 @、% 字寬沒有測試，變異存活；emoji 落在 0.66 預設欄
state: done
link: lib/diagram/measure.js
done:
  at: 2026-11-07
  sha: a9d9e498a
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

來源：自有圖引擎 Phase 1（task-20261105T165851）的 verify。變異測試把 lib/diagram/measure.js:13 的 /[MW@%]/ 改成 /[MW]/ 之後，tests/diagram-wrap.test.js 仍然 9 個全過，所以 @ 與 % 量成 1em 這件事沒有任何測試釘住。對抗審查另外指出 emoji 等符號落在 0.66 的預設欄，只有真 Chrome 看得到是否低估。要做成：diagram-wrap.test.js 加一個含 @、% 的標籤寬度案例（改回 /[MW]/ 會失敗），並在 tests/render-layout.test.js 的 @slow 真 Chrome 案例加一個含 emoji、diamond、detail、固定 w 的 fixture。完成的標準：那個變異被抓到，且真 Chrome 對新 fixture 的 svgText 為空。

## 驗收證據

2026-11-30 實跑輸出（diagram-1.txt，161 行，末 40 行）：

```text
  ...
# Subtest: classify: a drawn board adds svgText for a label past its shape and svgOverlap for two shapes that cross, per svg
ok 9 - classify: a drawn board adds svgText for a label past its shape and svgOverlap for two shapes that cross, per svg
  ---
  duration_ms: 0.3319
  type: 'test'
  ...
# Subtest: classify: a page with no drawn board keeps the old five keys
ok 10 - classify: a page with no drawn board keeps the old five keys
  ---
  duration_ms: 0.1716
  type: 'test'
  ...
# Subtest: --layout on drawn boards: no label spills its node, and only the pinned pair crosses @slow
ok 11 - --layout on drawn boards: no label spills its node, and only the pinned pair crosses @slow
  ---
  duration_ms: 15619.0076
  type: 'test'
  ...
# Subtest: classify: jobBelow lists first and find blocks below the first screen, and is absent with no jobs
ok 12 - classify: jobBelow lists first and find blocks below the first screen, and is absent with no jobs
  ---
  duration_ms: 0.3073
  type: 'test'
  ...
# Subtest: --layout measures a job against its data-kind frame @slow
ok 13 - --layout measures a job against its data-kind frame @slow
  ---
  duration_ms: 3882.7946
  type: 'test'
  ...
1..13
# tests 13
# suites 0
# pass 13
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 34334.4304
```

## 完成紀錄

圖字寬測試補 @ % emoji. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit a9d9e498a
