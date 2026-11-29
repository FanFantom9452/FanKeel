---
label: gate header
title: gate header 順序測試太弱
description: gate-header-move 測試的第 4 案換成 header 檢查順序有差時會變紅的案例
state: done
done:
  at: 2026-11-01
  sha: 6b83adbc
  disposition: done
---

來源：2026-10-31 TODO 全表盤點的 verify（.fankeel/build/task-20261031T112437/verify.md），使用者在 verify gate 選擇進 land、把這個缺口記成 TODO。tests/gate-header-move.test.js 第 4 個測試用 'SURVEY -> PLAN' 加合法 header，只在問題句正則不再拒絕全大寫站名時才會變紅，formatProblem 改成先檢查 header 也不會讓它失敗，所以它沒有守住檢查順序。要變成：補一個 header 與問題句都不合法、且兩種檢查順序會回報不同欄位的案例，斷言回報的是 questions[0].question。完成標準：把 formatProblem 暫時改成先比對 header 時，這個測試變紅；改回來後全綠。

## 驗收證據

2026-11-30 實跑輸出（gate-header-1.txt，35 行）：

```text
$ node --test tests/gate-header-move.test.js
TAP version 13
# Subtest: gateHeader is the move with an arrow, or the destination alone past twelve columns
ok 1 - gateHeader is the move with an arrow, or the destination alone past twelve columns
  ---
  duration_ms: 0.6265
  type: 'test'
  ...
# Subtest: formatProblem takes the move as the header and refuses the bare stage
ok 2 - formatProblem takes the move as the header and refuses the bare stage
  ---
  duration_ms: 0.5083
  type: 'test'
  ...
# Subtest: past twelve columns the header is the destination alone
ok 3 - past twelve columns the header is the destination alone
  ---
  duration_ms: 0.1123
  type: 'test'
  ...
# Subtest: the question is checked before the header, so a gate wrong on both is reported on the question
ok 4 - the question is checked before the header, so a gate wrong on both is reported on the question
  ---
  duration_ms: 0.0952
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
# duration_ms 76.658
```

## 完成紀錄

換掉 gate header 順序測試的第 4 案：header 和問題句都不合法，所以兩種檢查順序會回報不同欄位，斷言回報的是問題句。把 formatProblem 暫時改成先比對 header 時，這個測試會變紅，改回後全綠。詳見 [任務紀錄](../records/2026-10.md#r-2026-10-31-9cf0c9ad)

- commit 6b83adbc
- commit 96d5ba74
