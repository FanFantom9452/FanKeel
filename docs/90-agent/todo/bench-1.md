---
label: bench
title: bench 停止訊息沒測試
description: callError 轉成 call N of M 的那一行
state: ready
link: scripts/bench.js
---

來源：2026-11-13 TODO 全表盤點的 verify（session dc55dfdb）。變異把 scripts/bench.js 迴圈裡把 callError 的結果轉成「call N of M」停止訊息的那一行換成 null，tests/benchcap.test.js 與 tests/bench.test.js 仍是 43 通過 0 失敗；tests/bench.test.js 只單獨測 callError。要做：補一個測試走過迴圈，檢查呼叫失敗時的停止訊息。
完成條件：把那一行的訊息換成 null 時，至少一個測試轉紅。
