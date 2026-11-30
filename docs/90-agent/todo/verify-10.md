---
label: verify
title: 專案 lint｜併入任務交件聯鎖
description: 現在：build 的每個任務不跑專案自己的檢查，Trovara 三次到 verify 才發現 tsc、eslint、ruff 沒過，退回 build 重做。 缺什麼：suite.json 的 task 層，每任務提交後跑、起點就紅的不准變多，沒通過時 ledger.js complete 拒絕標完成。 不補會怎樣：專案禁用的寫法與型別錯誤要等 verify 或 reviewer 的模型判斷才擋，每次退回整段 build。
state: done
link: lib/suite.js
done:
  at: 2026-11-16
  sha: c513917a9
  disposition: done
---

來源：docs/90-agent/judgements/2026-11-13-ai-engineer-summit-2026.md:204,267。研討會 SpaceX SI「逆信任金字塔」第一層：用確定性的硬規則（例：禁用某寫法、目錄強制分離）先擋，模型後判。判官原判「交給各專案自己的 linter」，但這是「交給外部工具」型的判定；依使用者 2026-11-09 定的長期方向（fankeel 長成整套工具），2026-11-13 使用者要求記成待辦。

2026-11-16 由 watch 轉 ready，併入 task-20261115T200411（參照 Lauren Tan〈All Code Is Slop〉的任務）。原本的觸發條件「漏過 reviewer、到 land 後才被發現而重做」沒有一字不差地發生：Trovara 的三次（task-20261110T005523 tsc 17 個錯、task-20261108T182406 react-refresh 規則、task-20261101T081750 ruff 新增違規）都在 verify 被抓到，退回 build 重做，不是 land 之後。判決 docs/90-agent/judgements/2026-11-15-all-code-is-slop-rejudge.md 認為這已是同一種代價，設計定稿時一併轉入。

形狀也改了：不是 profile 的 verify.lint 一個鍵、只在 verify 跑，而是 .fankeel/suite.json 的 task 層（條目 {dir, run}，可多目錄多指令），build 開頭記基準，每個任務提交後、派 reviewer 之前跑 suite.js --task；紅、起點就紅卻變多、或新增擋級的跳過檢查註解，就不派 reviewer、退回 implementer，ledger.js complete 拒絕標完成。verify 的 Always run 在有宣告時改讀這一層。

完成條件：暫存 repo 宣告一條會非零結束的 task 檢查時，ledger.js complete 對改到檔的 range 非零結束並印出該條與該跑的指令（設計成功條件 1）；沒宣告 task 層的專案，tests/suite-tiers.test.js 與 tests/ledger-render.test.js 一字不改仍綠（成功條件 6）；Trovara 一個讓 tsc -b 出錯的任務在 build 標不了完成、reviewer 沒被派（成功條件 7(a)）。

## 驗收證據

2026-11-30 實跑輸出（verify-10.txt，203 行，末 40 行）：

```text
  ...
# Subtest: a --render file that is not disposition: ship is refused even on a range touching no page
ok 13 - a --render file that is not disposition: ship is refused even on a range touching no page
  ---
  duration_ms: 603.0074
  type: 'test'
  ...
# Subtest: a range changing a page of a project render.json is refused, and accepted with a ship file
ok 14 - a range changing a page of a project render.json is refused, and accepted with a ship file
  ---
  duration_ms: 908.7033
  type: 'test'
  ...
# Subtest: a registry root below the git toplevel matches src relative to itself
ok 15 - a registry root below the git toplevel matches src relative to itself
  ---
  duration_ms: 718.8755
  type: 'test'
  ...
# Subtest: complete with no --range is refused when the plan sits under a project whose render.json names src
ok 16 - complete with no --range is refused when the plan sits under a project whose render.json names src
  ---
  duration_ms: 468.8485
  type: 'test'
  ...
# Subtest: a workspace root above the repository refuses a page range, and accepts it with a ship file
ok 17 - a workspace root above the repository refuses a page range, and accepts it with a ship file
  ---
  duration_ms: 904.5619
  type: 'test'
  ...
1..17
# tests 17
# suites 0
# pass 17
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 15625.2443
```

## 完成紀錄

docs/90-agent/records/2026-11.md#r-2026-11-16-27982090

- commit c513917a9
