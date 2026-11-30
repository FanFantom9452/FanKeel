---
label: inject
title: 短版回 null 的 hook 測試
description: 補 hook 層測試：renderMachine 回 null 時 inject 要退回全文
state: done
link: hooks/inject.js
done:
  at: 2026-11-07
  sha: 274bfda9b
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

## 來源

task-20261106T085350 的 verify 與決策紀錄 docs/03-decisions/2026-11-06-controller-machine-turns.md 的「還沒驗的」指出：hooks/inject.js 在 machineState 判定短版、但 renderMachine 回 null 時會退回 render 的全文，這條路徑只在 render 層有測試（tests/render-machine.test.js），hook 層沒有。

## 要變成什麼

tests/inject-machine.test.js 加一個測試：受控段的 entry 讓 renderMachine 回 null（例如缺 started 使 handoff 路徑算不出來），送一筆 peer 交回，斷言輸出仍是全文、含 TODO wanted。

## 完成條件

新測試在把 inject.js 的全文退回拿掉時轉紅，還原後轉綠。

## 驗收證據

2026-11-30 實跑輸出（inject-7.txt，89 行，末 40 行）：

```text
  ...
# Subtest: the tenth machine turn in a row gets the full block
ok 3 - the tenth machine turn in a row gets the full block
  ---
  duration_ms: 1384.5924
  type: 'test'
  ...
# Subtest: the first machine turn after a compaction gets the full block
ok 4 - the first machine turn after a compaction gets the full block
  ---
  duration_ms: 389.7287
  type: 'test'
  ...
# Subtest: a stage no stage agent runs keeps the full block on a hand-back
ok 5 - a stage no stage agent runs keeps the full block on a hand-back
  ---
  duration_ms: 257.5846
  type: 'test'
  ...
# Subtest: the entry records the machine count the hook keeps
ok 6 - the entry records the machine count the hook keeps
  ---
  duration_ms: 255.8478
  type: 'test'
  ...
# Subtest: a machine turn whose short block cannot be computed gets the full block, not nothing
ok 7 - a machine turn whose short block cannot be computed gets the full block, not nothing
  ---
  duration_ms: 386.3114
  type: 'test'
  ...
1..7
# tests 7
# suites 0
# pass 7
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 3703.7504
```

## 完成紀錄

短版回 null 有 hook 測試. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit 274bfda9b
