---
label: suite
title: suite｜紅了整套重跑
description: 現在：只紅在沒改過的檔、單跑會過的測試，land 仍整套重跑，有時同一個指令跑兩次。 缺什麼：suite.js 在同一個 sha 先單跑紅的那個檔一次再判紅。 不補會怎樣：5 個 bundle 各多跑 6 到 27 分鐘的整套。
state: decision
link: lib/suite.js
---

來源：2026-11-16 fankeel-retro-all 跨 16 個 bundle（docs/90-agent/records/2026-11.md#x-2026-11-16）。 證據：8a936b78 turn 41、74139e7c turn 39、eba3464c land、5d0f1b0f turn 58、b7a7d8d4 turn 41。相關：test-1。
要做成：lib/suite.js 對只在本次紅、base 不紅的測試檔先單跑一次，過了就記成 flaky 不判紅。
完成條件：一個測試顯示整套裡一條單跑會過的紅，suite.json 記成 flaky、整套結果是綠。
