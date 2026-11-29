---
label: gate
title: gate 檢查一次列出全部錯
description: formatProblem 只回第一個錯，改成收集全部格式問題一次回報
state: done
done:
  at: 2026-11-07
  sha: f3eb98fdc
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

來源：判決 docs/90-agent/judgements/2026-11-05-gate-json-by-script.md（使用者問 gate 的 question JSON 能不能改由腳本產生）。判官量了近 14 天 2,828 份站 agent 紀錄，每個 gate 平均被退 0.44–0.58 次；SBIR 那次改兩輪，是因為 lib/handoff.js 的 formatProblem 碰到第一個錯就回傳，第二個錯要等改完再退一次。要變成：formatProblem 與 ruleProblem 收集全部機械性問題，scripts/gate-check.js 與 hooks/gate-write.js 一次印出全部。注意 tests/gate-header-move.test.js 第 4 案斷言回報的是問題句欄位，改成全列後要讓它改成斷言清單的順序或內容。完成標準：一個 option one 與 option two 標籤大小寫都錯的 gate，gate-check 一次回報兩個問題。

## 驗收證據

2026-11-30 實跑輸出（gate-23.txt，35 行）：

```text
$ node --test tests/gate-header-move.test.js
TAP version 13
# Subtest: gateHeader is the move with an arrow, or the destination alone past twelve columns
ok 1 - gateHeader is the move with an arrow, or the destination alone past twelve columns
  ---
  duration_ms: 0.647
  type: 'test'
  ...
# Subtest: formatProblem takes the move as the header and refuses the bare stage
ok 2 - formatProblem takes the move as the header and refuses the bare stage
  ---
  duration_ms: 0.5105
  type: 'test'
  ...
# Subtest: past twelve columns the header is the destination alone
ok 3 - past twelve columns the header is the destination alone
  ---
  duration_ms: 0.1258
  type: 'test'
  ...
# Subtest: the question is checked before the header, so a gate wrong on both is reported on the question
ok 4 - the question is checked before the header, so a gate wrong on both is reported on the question
  ---
  duration_ms: 0.0984
  type: 'test'
  ...
1..4
# tests 4
# suites 0
# pass 4
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 75.6765
```

## 完成紀錄

gate 檢查一次列出全部機械性錯誤. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit f3eb98fdc
