---
label: suite
title: suite｜紅了整套重跑
description: 現在：只紅在沒改過的檔、單跑會過的測試，land 仍整套重跑，有時同一個指令跑兩次。 缺什麼：suite.js 在同一個 sha 先單跑紅的那個檔一次再判紅。 不補會怎樣：5 個 bundle 各多跑 6 到 27 分鐘的整套。
state: done
link: lib/suite.js
done:
  at: 2026-11-18
  sha: 6240dce77
  disposition: done
  session: 857d9661-8e92-4a05-a400-e6303b65d18e
---

來源：2026-11-16 fankeel-retro-all 跨 16 個 bundle（docs/90-agent/records/2026-11.md#x-2026-11-16）。 證據：8a936b78 turn 41、74139e7c turn 39、eba3464c land、5d0f1b0f turn 58、b7a7d8d4 turn 41。相關：test-1。
要做成：lib/suite.js 對只在本次紅、base 不紅的測試檔先單跑一次，過了就記成 flaky 不判紅。
擴充（2026-11-17 suite 加速判決，路線第 1 步）：lib/suite.js:330 的 retryOnce 目前只在所有失敗都落在同一個檔時才重跑；改成可容納數個紅檔，紅檔在同一個 sha 各自單跑，單跑過的記成 flaky，base 比對只跑這幾個檔，不再整套重跑。判決：[suite-speed](../judgements/2026-11-17-suite-speed.md)、[suite-speed-runtime](../judgements/2026-11-17-suite-speed-runtime.md)。
完成條件：一個測試顯示整套裡一條單跑會過的紅，suite.json 記成 flaky、整套結果是綠。
完成條件：兩個不同檔各有一條單跑會過的紅，suite.json 把兩條都記成 flaky、整套結果是綠；base 比對只跑這兩個檔（斷言跑的檔清單），把 retryOnce 改回只認單一檔就會失敗。

## 完成紀錄

suite 紅的檔各自單獨重跑，最多 10 個，不再整套重跑。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-857d9661)

- commit 6240dce77
