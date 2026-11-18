---
label: test
title: 測試｜兩條 @slow 偶發紅
description: 現在：完整 suite 中 `tests/render-max.test.js:17`（render --max 1 對不回應頁面截圖）與 `tests/fixture-start.test.js:9`（held port 60 秒內拒絕並含 EADDRINUSE）曾紅，單獨重跑通過。缺什麼：沒查是負載、逾時還是程式問題。不補會怎樣：之後再紅時分不出是機器忙還是真錯。
state: done
done:
  at: 2026-11-19
  sha: ce5bc83a0
  disposition: done
  session: 9ee11437-c379-4d13-928a-afa21ed78420
---

來源：audit 階段, task-20261118T051205 (TODO 全表盤點), tests/render-max.test.js:17、tests/fixture-start.test.js:9
要做成：在整套負載下重現這兩條，查出紅的原因（逾時門檻、port 競爭或瀏覽器啟動），調整門檻或修正，或記錄為負載造成。
完成條件：整套連跑數次這兩條皆綠，或原因寫進 docs/01-guide/troubleshooting.md。

## 完成紀錄

兩條 @slow 測試在整套下偶發紅的原因是負載，寫進 docs/01-guide/troubleshooting.md；單獨重跑都綠. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-18-9ee11437)

- commit ce5bc83a0
- commit 209b313c8
