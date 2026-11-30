---
label: render
title: render 檔案格｜網址寫死路徑
description: 現在：`.fankeel/render.json` 第 3 行 files 格的 url 寫死 project=F%3A%5Cymlab%5Cfankeel。缺什麼：project 沒從執行所在的 repo 取，也沒有 render.js 填的佔位符。不補會怎樣：換到 worktree 或別的 checkout，files 格開錯專案或空頁，拍不到東西。
state: done
done:
  at: 2026-11-21
  sha: 69d67510e
  disposition: done
  session: feff56b7-4bed-4cdb-9176-2857e1ecd490
---

來源：build 階段, task-20261119T031644, `.fankeel/render.json:3`
要做成：files 格的 project 取自執行所在的 repo（或用 render.js 會填的佔位符），不再寫死磁碟路徑。
完成條件：`tests/render-json-cells.test.js` 加一條測試，render.json 任何 url 含寫死的磁碟路徑（如 F%3A）就紅，改完轉綠。

## 驗收證據

2026-11-30 實跑輸出（render-10.txt，47 行，末 40 行）：

```text
  ...
# Subtest: the cells of the pages the redesign took away are gone
ok 2 - the cells of the pages the redesign took away are gone
  ---
  duration_ms: 0.3545
  type: 'test'
  ...
# Subtest: the schema cells are gone with the ERD the gate page no longer draws
ok 3 - the schema cells are gone with the ERD the gate page no longer draws
  ---
  duration_ms: 1.4849
  type: 'test'
  ...
# Subtest: the settings-archive cells are gone with the archive step the 偏好 page does not have
ok 4 - the settings-archive cells are gone with the archive step the 偏好 page does not have
  ---
  duration_ms: 0.3687
  type: 'test'
  ...
# Subtest: render.json parses with the three 工作 tab cells
ok 5 - render.json parses with the three 工作 tab cells
  ---
  duration_ms: 1.0249
  type: 'test'
  ...
# Subtest: audit-9: the J plan tallies the drawn and generated diagrams the three pages hold
ok 6 - audit-9: the J plan tallies the drawn and generated diagrams the three pages hold
  ---
  duration_ms: 11.3484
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
# duration_ms 91.998
```
