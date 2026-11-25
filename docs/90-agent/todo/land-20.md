---
label: land
title: land clean 未登記行｜沒交代
description: 現在：land.js clean 可能印出 unregistered <path>（目錄仍在、之後由 sweep 清），land skill 第 462-463 行沒說看到它要怎麼辦。缺什麼：一句交代——抄進報告、不重試。不補會怎樣：land agent 可能把它當失敗重跑或漏報。
state: done
done:
  at: 2026-11-25
  sha: 6d9008736
  disposition: done
  session: 12404e2d-af65-4f62-8036-d871bcdae8e1
---

來源：audit, task-20261124T070856, skills/fankeel-land/SKILL.md:462-463；scripts/land.js:359
要做成：land skill 的 clean 段加一句：看到 unregistered 行就抄進報告、不重試，殘殼由之後的 sweep 收。SKILL.md 已達 33400 byte 上限，新增字要等量刪減。
完成條件：land skill 說明 unregistered 行的處理，skills-check 仍在 byte 上限內。

## 完成紀錄

land skill 交代 clean 留下的未登記行. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-25-12404e2d)

- commit 6d9008736
- commit 97fcedb51
- commit 8c16b6846
- commit f7d0c191f
- commit 63f78b58f
- commit 718a5b637
