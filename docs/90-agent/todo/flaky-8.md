---
label: flaky
title: 測試｜整套 git 逾時成片紅
description: 現在：整套測試偶爾整片 ETIMEDOUT 紅掉，重跑又好。缺什麼：找出是誰卡住 git。不補會怎樣：land 一直重跑整套，一次幾十分鐘。
state: done
link: tests/subprocess-timeout.js
done:
  at: 2026-11-15
  sha: 71dde9ce6
  disposition: done
  session: f0fcb7d0-cee6-4084-8d3c-593439307a36
---

來源：2026-11-15 task-20261114T182415（Pane 按鈕與排版）land 跑完整 suite 四次。第一、二次各只紅 2–3 條計時測試；第三次 8434 過、227 紅，其中 40 條 spawnSync git ETIMEDOUT、24 條 spawnSync node ETIMEDOUT、3 條 bash ETIMEDOUT、47 條 bench-judge.js:33，單條測試 duration 到 287 秒。tests/subprocess-timeout.js 給每個沒設逾時的同步子行程 120 秒，所以是 git／node 子行程真的卡過 120 秒，不是測試寫錯；同一時間記憶體還剩 73 GB，最吃 CPU 的是 cloud-drive-daemon 與 dllhost。build 那次也遇過一輪 95 條 git ETIMEDOUT。

猜測（未證實）：F: 槽上的雲端同步或防毒在掃 suite 開的乾淨 checkout 與大量暫存 repo，讓 git 的檔案 I/O 停住；或另一個 session 同時在跑重的 git 操作。

要變成：suite 紅的時候，能分出「子行程逾時成片」與「真的測試紅」——例如 suite.js 偵測 ETIMEDOUT 占紅燈多數時，在結果行標出 machine stall 並記下當下最吃資源的行程；再查出卡住的元凶（把 suite 的暫存目錄排除在雲端同步／防毒之外試一次）。

完成條件：連跑完整 suite 三次，沒有任何一次出現 10 條以上 ETIMEDOUT；或 suite.js 的紅燈行在 ETIMEDOUT 占多數時明確寫出是機器卡住，並附上當下前三名的行程。

2026-11-15 task-20261115T061851：`scripts/suite.js` 紅燈時從 TAP 數失敗葉子，帶 `ETIMEDOUT` 的超過一半且至少 3 條就在結果行接上 ` — machine stall: <n> of <m> red tests hit a subprocess ETIMEDOUT; busiest now: <前三名行程>`，前三名取自一次 `scripts/stall.js snap`，suite.json 留在 `stall`（`tests/suite-stall.test.js`）。完成條件的後半由此滿足；連跑三次整套的前半在這輪 verify 量。元凶（雲端同步／防毒掃暫存目錄）還沒查。

## 驗收證據

2026-11-30 實跑輸出（flaky-8.txt，57 行，末 40 行）：

```text
  ...
# Subtest: stallLine names the counts and the busiest three, or why they are unknown
ok 3 - stallLine names the counts and the busiest three, or why they are unknown
  ---
  duration_ms: 0.2614
  type: 'test'
  ...
# Subtest: busiestNow runs stall.js snap on the tree and reads the first three of the record it names
ok 4 - busiestNow runs stall.js snap on the tree and reads the first three of the record it names
  ---
  duration_ms: 2.295
  type: 'test'
  ...
# Subtest: busiestNow: a snap that fails or names no readable file gives no processes and why
ok 5 - busiestNow: a snap that fails or names no readable file gives no processes and why
  ---
  duration_ms: 0.7807
  type: 'test'
  ...
# Subtest: main: a red run of three ETIMEDOUT leaves ends its text with the machine stall line @slow
ok 6 - main: a red run of three ETIMEDOUT leaves ends its text with the machine stall line @slow
  ---
  duration_ms: 4177.0952
  type: 'test'
  ...
# Subtest: --wait on a record carrying a stall prints the stall line from suite.json
ok 7 - --wait on a record carrying a stall prints the stall line from suite.json
  ---
  duration_ms: 246.4401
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
# duration_ms 4542.9315
```

## 完成紀錄

suite.js 紅燈時若 ETIMEDOUT 占多數，結果行會標出機器卡住並列出最吃資源的三個行程，有測試鎖住；卡住的元凶還沒查。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-15-f0fcb7d0)

- commit e2c4696e0
- commit 71dde9ce6
