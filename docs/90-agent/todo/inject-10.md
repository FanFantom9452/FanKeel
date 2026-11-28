---
label: inject
title: 每輪注入依段落給｜待討論
description: 現在：每輪注入的是整站規則，不管 design.md 寫到哪一段；全文 2523–2708 字貼著上限。 缺什麼：每輪只注入當下那一段的規則，要不要做、怎麼切。 不補會怎樣：每輪都送用不到的規則，上限沒餘裕，新規則塞不進去。
state: decision
accept: 87a77e5502503234a6d57b322454a10810512f9dc72e80ab97cb479b91a9da56
---

來源：2026-11-28 使用者「先談注入分段」；使用者 11-24 原話（docs/90-agent/judgements/2026-11-24-workflow-users-first.md:33）：「SKILL 注入要縮短 不是每次都把長串規則弄進來 我希望拆的詳細 然後分段給 LLM 做判斷 但是又不能太多輪」。判決 docs/90-agent/judgements/2026-11-26-todo-skill-injection.md 量到每站每輪全文 2523–2708 字元、上限 2640、約五成是固定開銷，每輪可省 47–339 字元（1.8–13%）。docs/90-agent/records/task-20261127T011637/design-2.md:112 寫了依情境 → 方向 → 畫圖 → 審查分段注入的想法。
要談的：每輪注入能省的錢有限（判決結論，docs/90-agent/judgements/2026-11-26-todo-skill-injection.md），是否值得做；要做的話先做 design 站。使用者選了做或不做，寫進這條。做的話 eval 不變差。

判決的邊界（不動、不重判、不憑名稱猜的項，照判決不在本條重開）（`docs/90-agent/judgements/2026-11-24-workflow-users-first.md`、`docs/90-agent/judgements/2026-11-26-todo-skill-injection.md`）：2026-11-24-workflow-users-first.md:19、2026-11-24-workflow-users-first.md:23、2026-11-24-workflow-users-first.md:34、2026-11-24-workflow-users-first.md:35、2026-11-24-workflow-users-first.md:121、2026-11-24-workflow-users-first.md:150、2026-11-24-workflow-users-first.md:209、2026-11-26-todo-skill-injection.md:54、2026-11-26-todo-skill-injection.md:63、2026-11-26-todo-skill-injection.md:90、2026-11-26-todo-skill-injection.md:91、2026-11-26-todo-skill-injection.md:122、2026-11-26-todo-skill-injection.md:135、2026-11-26-todo-skill-injection.md:162、2026-11-26-todo-skill-injection.md:228、2026-11-26-todo-skill-injection.md:238、2026-11-26-todo-skill-injection.md:271

## 要做的
- lib/stages.js — 做的話：design 站每輪規則依 design.md 已寫到的段落只給那一段
- tests/render.test.js — 做的話：量每一段的每輪字數都在上限內，並寫下比現在少幾字

## 驗收
- user: docs/90-agent/todo/inject-10.md 「每輪注入依段落給｜待討論」

## 不算完成
- limit: tests/render.test.js
- limit: tests/profile.test.js

驗收改過：2026-11-29 改成三段驗收
