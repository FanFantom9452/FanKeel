---
label: inject
title: 下一站拆分｜等 eval
description: 現在：只拆了 design；plan 24.7K、verify 20.6K、build 47K、land 34.9K 進站時整份讀。 缺什麼：選哪一站下一個拆、拆哪幾段。 不補會怎樣：每次進站都讀用不到的分支段落，長 session 費用照疊。
state: blocked
group: skill 注入分段拆分
timing: after: design 拆分的 eval 結果是不變差
stamp: 2026-11-28
accept: c00605dabccb86808d9649d0d0139358e4d8c3cd204fdbe76d878fc475f7b51f
---

來源：2026-11-28 討論；判決 docs/90-agent/judgements/2026-11-26-todo-skill-injection.md 量過 skill 分支專用段落約 63K/296K（21%），是進站一次性成本。build 最大，但一進站就用得到的內容也最多，不一定最划算。
判決的邊界（不動、不重判、不憑名稱猜的項，照判決不在本條重開）：docs/90-agent/judgements/2026-11-26-todo-skill-injection.md:54 docs/90-agent/judgements/2026-11-26-todo-skill-injection.md:63 docs/90-agent/judgements/2026-11-26-todo-skill-injection.md:90 docs/90-agent/judgements/2026-11-26-todo-skill-injection.md:91 docs/90-agent/judgements/2026-11-26-todo-skill-injection.md:122 docs/90-agent/judgements/2026-11-26-todo-skill-injection.md:135 docs/90-agent/judgements/2026-11-26-todo-skill-injection.md:162 docs/90-agent/judgements/2026-11-26-todo-skill-injection.md:228 docs/90-agent/judgements/2026-11-26-todo-skill-injection.md:238 docs/90-agent/judgements/2026-11-26-todo-skill-injection.md:271。
要做的：每站量出「條件成立才用得到」的段落 bytes，挑可搬出比例最高的一站，照 design 的做法搬到步驟檔、留一行指標。

## 要做的
- skills/fankeel-plan/SKILL.md — 量出「條件成立才用得到」的段落 bytes 與占比。
- skills/fankeel-verify/SKILL.md — 同上。
- skills/fankeel-build/SKILL.md — 同上。
- skills/fankeel-land/SKILL.md — 同上；四站比完挑可搬出比例最高的一站，照 design 的做法（skills/fankeel-design/mockup.md）把那幾段搬到步驟檔、原處留一行指標。
- docs/90-agent/reports/next-skill-split.md（新檔） — 每站可搬出的 bytes 與比例、選定哪一站與理由、eval 前後通過數。
- tests/skill-size.test.js — 選定那站的上限在同一個變更裡調低到搬後的大小。

## 驗收
- user: docs/90-agent/todo/inject-9.md 「下一站拆分｜等 eval」

## 不算完成
- limit: tests/skill-size.test.js
- touch: skills/fankeel-design/SKILL.md

驗收改過：2026-11-29 改成三段驗收
