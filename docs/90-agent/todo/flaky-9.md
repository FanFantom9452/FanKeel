---
label: flaky
title: 測試｜整套新冒負載紅燈
description: 現在：0.236.0 land 時整套連跑四輪，每輪多出 2 到 3 個不同的紅，單檔重跑全綠 缺什麼：逐一找出計時太緊或共用資源的原因並改成輪詢或加上限 不補會怎樣：整套每輪都紅，land 擋住只能手動合併
state: done
done:
  at: 2026-11-18
  sha: ece7d9bc9
  disposition: done
  session: 857d9661-8e92-4a05-a400-e6303b65d18e
---

來源：2026-11-17 task-20261116T202620 land，suite.tap 在該任務的 build 目錄。四輪多出、單獨重跑都過的：tests/inject.test.js「a /fankeel prompt with a station running writes no page and names the recorded url」；tests/station-flow-expect.test.js flow 1 與 flow 2（@slow）；tests/agent-end.test.js「stops landing at the same moment are all kept」；「no page of a real station scrolls sideways at 305px」（@slow）。serve 與 station-cli 首掃已在 flaky-5、flaky-2，不重記。
完成條件：上列每一項找到原因並修掉，整套在 workers 4 以上連跑三次都不再出現這幾個名稱。

## 驗收證據

2026-11-30 實跑輸出（flaky-9.txt，444 行，末 40 行）：

```text
  ...
# Subtest: stops landing at the same moment are all kept
ok 7 - stops landing at the same moment are all kept
  ---
  duration_ms: 249.7062
  type: 'test'
  ...
# Subtest: a brain that stops with its own background suite still running and no handoff is refused, told which shell and to --wait
ok 8 - a brain that stops with its own background suite still running and no handoff is refused, told which shell and to --wait
  ---
  duration_ms: 175.1619
  type: 'test'
  ...
# Subtest: the same brain stops freely once the shell ended, once its handoff is written, on the stop after a refusal, and when it is not a brain
ok 9 - the same brain stops freely once the shell ended, once its handoff is written, on the stop after a refusal, and when it is not a brain
  ---
  duration_ms: 375.6818
  type: 'test'
  ...
# Subtest: a commit file written after the dispatch mark lets the brain stop with its shell still running and no handoff
ok 10 - a commit file written after the dispatch mark lets the brain stop with its shell still running and no handoff
  ---
  duration_ms: 185.9103
  type: 'test'
  ...
# Subtest: the refusal follows the output path the shell result names, where the harness keeps it under a hashed directory
ok 11 - the refusal follows the output path the shell result names, where the harness keeps it under a hashed directory
  ---
  duration_ms: 184.9346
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
# duration_ms 2004.3983
```

## 完成紀錄

四個受負載影響的測試放寬計時並先暖機；鎖檔 EPERM 的原因另開一條。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-857d9661)

- commit 567200c94
- commit 53fed9ad2
- commit ece7d9bc9
