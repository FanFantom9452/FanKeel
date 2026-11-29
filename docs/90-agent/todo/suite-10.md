---
label: suite
title: suite｜鄰座的改動擋下整套
description: 現在：認領的共用檔裡只剩鄰座沒提交的一行，整套測試照樣拒跑。缺什麼：只看自己的改動有沒有提交。不補會怎樣：land 被鄰座卡住，只能另開副本，副本路徑又讓 clean 測試變紅。
state: done
link: scripts/suite.js
done:
  at: 2026-11-18
  sha: 7544697
  disposition: done
  session: 83c1dbf8-c3f4-46d0-b461-161381ed7161
---

來源：TODO 全表盤點（11-18 第二輪）的 land。docs/README.md 由這個任務認領，但沒提交的只有鄰座那一行判決索引；scripts/suite.js 的 uncommittedClaims 照樣拒跑。改用 --tree 指向絕對路徑的副本時，suite.js 自己的命令列帶著那條路徑，tests/land.test.js 的三個 clean 測試因此把它算成沒收的行程。
要做成：uncommittedClaims 只算這個 session 自己的 hunk（或只算鄰座沒認領的檔），並讓 --tree 的路徑不會讓 land.test.js 變紅。
完成條件：一個測試擺出「認領檔只有鄰座的未提交行」時，suite.js 照常開跑；land.test.js 在 --tree 跑法下為綠。

## 驗收證據

2026-11-30 實跑輸出（suite-10.txt，261 行，末 40 行）：

```text
  ...
# Subtest: a main checkout not on the land branch refuses the merge and names its branch @slow
ok 21 - a main checkout not on the land branch refuses the merge and names its branch @slow
  ---
  duration_ms: 1745.5054
  type: 'test'
  ...
# Subtest: resume prints each step and the next command, runs nothing, and says when there is no land-log @slow
ok 22 - resume prints each step and the next command, runs nothing, and says when there is no land-log @slow
  ---
  duration_ms: 2106.2958
  type: 'test'
  ...
# Subtest: resume reads a record filed before the merge from the registry entry @slow
ok 23 - resume reads a record filed before the merge from the registry entry @slow
  ---
  duration_ms: 2041.8915
  type: 'test'
  ...
# Subtest: a repository with master and no main merges the task branch into master @slow
ok 24 - a repository with master and no main merges the task branch into master @slow
  ---
  duration_ms: 2209.1162
  type: 'test'
  ...
# Subtest: a land-log that cannot be read exits 1 naming the file, and no other error gets that line @slow
ok 25 - a land-log that cannot be read exits 1 naming the file, and no other error gets that line @slow
  ---
  duration_ms: 1700.605
  type: 'test'
  ...
1..25
# tests 25
# suites 0
# pass 25
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 64496.7878
```

## 完成紀錄

認領檔只有鄰座的未提交行時，suite 照常開跑；land 測試在 --tree 跑法下為綠。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-18-83c1dbf8)

- commit 7544697
