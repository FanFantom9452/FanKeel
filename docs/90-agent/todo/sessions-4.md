---
label: sessions
title: sessions --waits 等待報表
description: 擱置，要用時再做：內文存算法，照寫一個 build task
state: done
done:
  at: 2026-11-11
  sha: 342413a35
  disposition: done
  session: ad5edafe-012e-4fb5-acc8-6138b93e92ab
---

擱置。來源同上判決第四節 C 與第五節；現在不做因為非 .md 變動就要升版並重跑測試。
算法：
1. 每個 tool_use 記 id、工具名、指令、timestamp；以 tool_result 的 tool_use_id 配對，等待等於兩個 timestamp 相減；配法同 lib/detail.js:689-705，但另寫函式，不動 gateWaitsOf（它的輸出進 spansOf，改了會動到既有時間計算）。
2. 指令照第一輪判決 docs/90-agent/judgements/2026-11-10-state-machines-time-waste.md 約 :277-291 的 11 條正規式分類，先中先算。
3. 前景呼叫封頂 15 分；背景指令用 task-notification 補回，通知時間是送達時間。
4. 等人（AskUserQuestion）另列；輸出時數、次數、中位、p90，首行印涵蓋起訖。
完成條件：假紀錄測試（三筆前景、一筆背景、一筆等人）的輸出與手算一致，仿 tests/sessions.test.js:139-191；第一輪那批 transcript 若還在，總量對得上第一輪表的量級（約 52.4 h、suite 佔 34.9%）。

## 驗收證據

2026-11-30 實跑輸出（sessions-4.txt，89 行，末 40 行）：

```text
  ...
# Subtest: --breakdowns counts fankeel's own Stop nudge apart from a real hook error
ok 9 - --breakdowns counts fankeel's own Stop nudge apart from a real hook error
  ---
  duration_ms: 67.4523
  type: 'test'
  ...
# Subtest: a Stop nudge is told apart in an object item and in a system line's text as well
ok 10 - a Stop nudge is told apart in an object item and in a system line's text as well
  ---
  duration_ms: 2.9097
  type: 'test'
  ...
# Subtest: --breakdowns counts the four kinds per transcript, each with its time
ok 11 - --breakdowns counts the four kinds per transcript, each with its time
  ---
  duration_ms: 83.6313
  type: 'test'
  ...
# Subtest: --breakdowns counts a stand-down that follows another task's land
ok 12 - --breakdowns counts a stand-down that follows another task's land
  ---
  duration_ms: 4.3295
  type: 'test'
  ...
# Subtest: maxPeak is the highest peak and maxStep the biggest rise between two requests
ok 13 - maxPeak is the highest peak and maxStep the biggest rise between two requests
  ---
  duration_ms: 66.0888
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
# duration_ms 459.8774
```
