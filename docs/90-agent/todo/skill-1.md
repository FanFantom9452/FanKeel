---
label: skill
title: land SKILL｜超過位元組上限
description: 現在：fankeel-land 的 SKILL.md 有 33309 位元組，上限 32100，skill-size 測試在 main 上是紅的 缺什麼：把 land skill 修剪回上限內，或有理由地調高上限 不補會怎樣：整套多一個固定紅燈，蓋過真正的新失敗
state: done
link: skills/fankeel-land/SKILL.md
done:
  at: 2026-11-18
  sha: e2a55522d
  disposition: done
  session: 857d9661-8e92-4a05-a400-e6303b65d18e
---

來源：2026-11-17 task-20261116T202620 land 的整套，tests/skill-size.test.js「every SKILL.md has its own byte cap, and none grows past it」：fankeel-land is 33309 bytes, cap 32100。由 main 上 95813489c 帶進來。
完成條件：node --test tests/skill-size.test.js 全過。

## 驗收證據

2026-11-30 實跑輸出（skill-1.txt，29 行）：

```text
$ node --test tests/skill-size.test.js
TAP version 13
# Subtest: input-check --skills lists every stage skill with its size
ok 1 - input-check --skills lists every stage skill with its size
  ---
  duration_ms: 29.6798
  type: 'test'
  ...
# Subtest: every SKILL.md has its own byte cap, and none grows past it
ok 2 - every SKILL.md has its own byte cap, and none grows past it
  ---
  duration_ms: 4.9292
  type: 'test'
  ...
# Subtest: design step 3 lives in mockup.md, and SKILL.md points at it once
ok 3 - design step 3 lives in mockup.md, and SKILL.md points at it once
  ---
  duration_ms: 0.4342
  type: 'test'
  ...
1..3
# tests 3
# suites 0
# pass 3
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 132.1515
```

## 完成紀錄

land SKILL 在這次開始前就已經在大小上限內，這次只確認並關閉。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-857d9661)

- commit e2a55522d
