---
label: bench
title: bench 停止訊息沒測試
description: callError 轉成 call N of M 的那一行
state: done
link: scripts/bench.js
done:
  at: 2026-11-13
  sha: eba748ad7
  disposition: done
  session: 7c85ff16-9a90-4076-9cc5-70c54a539caa
---

來源：2026-11-13 TODO 全表盤點的 verify（session dc55dfdb）。變異把 scripts/bench.js 迴圈裡把 callError 的結果轉成「call N of M」停止訊息的那一行換成 null，tests/benchcap.test.js 與 tests/bench.test.js 仍是 43 通過 0 失敗；tests/bench.test.js 只單獨測 callError。要做：補一個測試走過迴圈，檢查呼叫失敗時的停止訊息。
完成條件：把那一行的訊息換成 null 時，至少一個測試轉紅。

## 完成紀錄

停止訊息搬進 callStop 並補了測試；land 時把那一行換成 null，有 2 個測試轉紅。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-13-7c85ff16)

- commit eba748ad7
- commit f25ffa050
