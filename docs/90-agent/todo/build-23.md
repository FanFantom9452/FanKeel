---
label: build
title: build｜修正輪也派 reviewer
description: 現在：verify 退回 build 後的修正輪沒有計畫 ledger，task-20261126T160536 的 build 第 2 輪沒派 reviewer 與 render reviewer，412 寬被裁留給 verify 抓。缺什麼：沒有計畫的修正輪也照 step 5 派 reviewer，改到頁面就派 render reviewer，並把 verify 這輪新加的檢查列進修正輪的 brief。不補會怎樣：同一種漏檢一再讓 verify 退回，交棒中第二次退回就停下等人。
state: done
accept: 36e1bc30782a8373934d729dd2625adb55ca2657da58a368ac06e2e582233c01
done:
  at: 2026-11-29
  sha: 9446f1ed0
  disposition: done
  session: bcdd05f8-6660-4e15-9002-a6b3fb8e316d
---

來源：docs/90-agent/records/2026-11-28-build-verify-loops.md（away-17）。
現況：verify 退回 build 後的修正輪沒有計畫 ledger，task-20261126T160536 的 build 第 2 輪沒派 reviewer 與 render reviewer，412 寬被裁留給 verify 抓。skills/fankeel-build/SKILL.md 目前沒有一句講 verify 退回後、沒有計畫的修正輪怎麼派 reviewer（2026-11-29 grep「fix round with no plan」0 處）。

## 要做的
- skills/fankeel-build/SKILL.md — 加一句以「A fix round with no plan」開頭：verify 退回 build、沒有計畫的修正輪照 step 5 派 reviewer，改到頁面就派 render reviewer，並把 verify 這輪新加的檢查列進修正輪的 brief
- tests/build-review-checks.test.js — 加一個測試釘住上面那句（測試名寫 build-23），句子被刪或改掉 reviewer／render reviewer 任一半就紅

## 驗收
- measure: count-matches "fix round with no plan" skills/fankeel-build/SKILL.md >= 1
- measure: count-matches build-23 tests/build-review-checks.test.js >= 1

## 不算完成
- skip: tests/build-review-checks.test.js

驗收改過：2026-11-29 改成三段驗收

## 完成紀錄

build skill 寫明沒有計畫的修正輪也派 reviewer，測試釘住. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-29-bcdd05f8)

- commit 9446f1ed0
- commit 2a36a9333
