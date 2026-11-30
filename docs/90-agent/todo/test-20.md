---
label: test
title: 整套裡三個 station 測試會紅
description: station-focus-page、station-focus-route 超過 200 ms，station-serve-docs-settings 連線被重設；單獨跑都會過
state: done
link: tests/station-focus-route.test.js
group: 整套變快
timing: if: 下次 land 前
done:
  at: 2026-11-08
  sha: f77b5736f
  disposition: done
  session: bae6cf91-edfe-4e07-926c-1fffcee10540
---

來源：2026-11-07 task-20261106T192215 的 land，整套連跑三次都紅，改動前的 main（6432d808c）跑整套也一樣。tests/station-focus-page.test.js:166 量到 336–1312 ms、tests/station-focus-route.test.js:42 量到 342–1334 ms，上限都是 200 ms；tests/station-serve-docs-settings.test.js:64 是 read ECONNRESET。四個檔單獨跑 28 pass 0 fail，所以是整套並行時的負載問題。ab-build-verify 的逾時另由「整套：拆最長檔，再量並行數」處理。
要做：(1) 看這三條在整套裡為什麼慢：是 station 首次載入的掃描，還是跟其他測試搶同一個 port 或檔案。(2) 計時上限改成相對於單跑基準的倍數，或把計時斷言移到 @slow 只在單跑時檢查；ECONNRESET 找出是誰先關了 server。
完成條件：整套連跑三次，這三條都不紅；單跑時 200 ms 的檢查仍然有效。

## 驗收證據

2026-11-30 實跑輸出（test-20.txt，77 行，末 40 行）：

```text
  ...
# Subtest: GET /station/doc answers a tracked markdown page and 404 for anything else
ok 2 - GET /station/doc answers a tracked markdown page and 404 for anything else
  ---
  duration_ms: 93.5166
  type: 'test'
  ...
# Subtest: GET /station/suggest answers a project on this page and 404 for any other directory
ok 3 - GET /station/suggest answers a project on this page and 404 for any other directory
  ---
  duration_ms: 83.9815
  type: 'test'
  ...
# Subtest: station-data.js carries profileSpec, and POST /profile writes an agent key and its agent file
ok 4 - station-data.js carries profileSpec, and POST /profile writes an agent key and its agent file
  ---
  duration_ms: 72.4207
  type: 'test'
  ...
# Subtest: POST /profile on an agent key answers 409 and leaves a hand-written agent file alone
ok 5 - POST /profile on an agent key answers 409 and leaves a hand-written agent file alone
  ---
  duration_ms: 33.933
  type: 'test'
  ...
# Subtest: GET /station/prose reads prose.md with its limits and rules; POST /prose writes it and refuses over the ceiling
ok 6 - GET /station/prose reads prose.md with its limits and rules; POST /prose writes it and refuses over the ceiling
  ---
  duration_ms: 64.1434
  type: 'test'
  ...
1..6
# tests 6
# suites 0
# pass 6
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 674.0264
```

## 完成紀錄

三個 station 測試改成切到自己的 fixture；verify 連跑三次全套與 land 兩次全套都沒有紅。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-07-bae6cf91)

- commit b6cd7f636
- commit 5d6a85102
- commit f77b5736f
