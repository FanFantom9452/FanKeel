---
label: await
title: await parked 與 agent-end
description: bold-clarke 的 e7ad5a323 有兩項不在 main：await.js 的 parked、agent-end 對背景 shell 的攔截
state: done
done:
  at: 2026-11-07
  sha: 6a99a24e6358f61508d05ce6ae9a56160986e958
  disposition: done
---

來源：land-15。e7ad5a323（claude/bold-clarke-b6690a，已刪）的 scripts/await.js parked（--park 300 秒）與 hooks/agent-end.js 在 brain 還有背景 shell 且未寫 handoff 時攔一次 SubagentStop，main 上都沒有；suite --wait 已由 d43e5f106 補上。要做：重寫這兩段並附測試（原測試在 e7ad5a323 的 tests/await-parked.test.js、tests/agent-end.test.js）。完成條件：兩個測試通過。

## 驗收證據

2026-11-30 實跑輸出（await-23.txt，107 行，末 40 行）：

```text
  ...
# Subtest: stops landing at the same moment are all kept
ok 7 - stops landing at the same moment are all kept
  ---
  duration_ms: 373.4985
  type: 'test'
  ...
# Subtest: a brain that stops with its own background suite still running and no handoff is refused, told which shell and to --wait
ok 8 - a brain that stops with its own background suite still running and no handoff is refused, told which shell and to --wait
  ---
  duration_ms: 196.7153
  type: 'test'
  ...
# Subtest: the same brain stops freely once the shell ended, once its handoff is written, on the stop after a refusal, and when it is not a brain
ok 9 - the same brain stops freely once the shell ended, once its handoff is written, on the stop after a refusal, and when it is not a brain
  ---
  duration_ms: 408.9657
  type: 'test'
  ...
# Subtest: a commit file written after the dispatch mark lets the brain stop with its shell still running and no handoff
ok 10 - a commit file written after the dispatch mark lets the brain stop with its shell still running and no handoff
  ---
  duration_ms: 204.0171
  type: 'test'
  ...
# Subtest: the refusal follows the output path the shell result names, where the harness keeps it under a hashed directory
ok 11 - the refusal follows the output path the shell result names, where the harness keeps it under a hashed directory
  ---
  duration_ms: 197.6737
  type: 'test'
  ...
1..11
# tests 11
# suites 0
# pass 11
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 2254.0107
```

## 完成紀錄

await.js parked 與 agent-end 攔截重寫回 main，附 tests/await-parked.test.js、tests/agent-end.test.js

- commit 6a99a24e6358f61508d05ce6ae9a56160986e958
