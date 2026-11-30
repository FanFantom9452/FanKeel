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

## 驗收證據

2026-11-30 實跑輸出（bench-1.txt，281 行，末 40 行）：

```text
  ...
# Subtest: role --dry prints one line per run — each item × each round × each arm — naming the item, the relay on haiku and the haiku arm's profile key
ok 34 - role --dry prints one line per run — each item × each round × each arm — naming the item, the relay on haiku and the haiku arm's profile key
  ---
  duration_ms: 319.4904
  type: 'test'
  ...
# Subtest: pool keeps at most width jobs in flight and runs every one
ok 35 - pool keeps at most width jobs in flight and runs every one
  ---
  duration_ms: 33.7687
  type: 'test'
  ...
# Subtest: two runs prepared side by side: only the haiku one holds an override, and nothing reaches the config dir
ok 36 - two runs prepared side by side: only the haiku one holds an override, and nothing reaches the config dir
  ---
  duration_ms: 545.8991
  type: 'test'
  ...
# Subtest: runAll: a job that throws still leaves a row naming it with the error, and the other jobs run
ok 37 - runAll: a job that throws still leaves a row naming it with the error, and the other jobs run
  ---
  duration_ms: 3.2942
  type: 'test'
  ...
# Subtest: role refuses to start when a control is judged wrong: exits 1, names the selftest failure, writes no runs.jsonl and spawns no claude
ok 38 - role refuses to start when a control is judged wrong: exits 1, names the selftest failure, writes no runs.jsonl and spawns no claude
  ---
  duration_ms: 283.7707
  type: 'test'
  ...
1..38
# tests 38
# suites 0
# pass 38
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 6142.355
```

## 完成紀錄

停止訊息搬進 callStop 並補了測試；land 時把那一行換成 null，有 2 個測試轉紅。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-13-7c85ff16)

- commit eba748ad7
- commit f25ffa050
