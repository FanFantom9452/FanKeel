---
label: inject
title: design 拆分｜沒量 eval
description: 現在：11-27 已把 design SKILL.md 的畫圖步驟搬到步驟檔，21.4K 縮到 12.5K。 缺什麼：判決要求的 eval 前後對照沒跑，紀錄裡沒有數字。 不補會怎樣：不知道拆了有沒有變好，後面各站要不要照拆沒有依據。
state: decision
accept: eeba8580f08f3dd679a8dba688a01bd5c534d31ae57a2aa8db983fc4a79c4abc
---

來源：2026-11-28 使用者問注入分段何時討論；判決 docs/90-agent/judgements/2026-11-24-workflow-users-first.md 任務二（:171 起）要求「量完才決定 plan、verify 要不要跟，eval 沒進步就停」。task-20261127T011637 的 plan-2 排了這次 eval（約 3–5 美元），但 verify/build 紀錄裡找不到結果。
要做的：用 11-05 瘦身那次的量法（7 過 7 敗 → 8 過 6 敗），在拆前的 commit 與現在的 main 各跑一次。
2026-11-29 補（改寫三段時實查）：注入量測的判決 docs/90-agent/judgements/2026-11-26-todo-skill-injection.md:215 量出 design 第 3 步 mockup 可搬 10,052 bytes，這次拆分就是照它做；現在 skills/fankeel-design/SKILL.md 是 12,531 bytes，畫圖步驟在 skills/fankeel-design/mockup.md。11-04 那次的前後對照放在 docs/90-agent/reports/2026-11-04-skill-slim-eval-before.md 與 -after.md。eval 要付費、要使用者手動跑，結果還沒寫進本條，寫不出現在紅的 run:／measure:，改成 decision，由使用者決定跑 eval 或不跑。
判決的邊界（不動、不重判、不憑名稱猜的項，照判決不在本條重開）：docs/90-agent/judgements/2026-11-24-workflow-users-first.md:171 docs/90-agent/judgements/2026-11-24-workflow-users-first.md:19 docs/90-agent/judgements/2026-11-24-workflow-users-first.md:23 docs/90-agent/judgements/2026-11-24-workflow-users-first.md:33 docs/90-agent/judgements/2026-11-24-workflow-users-first.md:34 docs/90-agent/judgements/2026-11-24-workflow-users-first.md:35 docs/90-agent/judgements/2026-11-24-workflow-users-first.md:121 docs/90-agent/judgements/2026-11-24-workflow-users-first.md:150 docs/90-agent/judgements/2026-11-24-workflow-users-first.md:209 docs/90-agent/judgements/2026-11-26-todo-skill-injection.md:215 docs/90-agent/judgements/2026-11-26-todo-skill-injection.md:54 docs/90-agent/judgements/2026-11-26-todo-skill-injection.md:63 docs/90-agent/judgements/2026-11-26-todo-skill-injection.md:90 docs/90-agent/judgements/2026-11-26-todo-skill-injection.md:91 docs/90-agent/judgements/2026-11-26-todo-skill-injection.md:122 docs/90-agent/judgements/2026-11-26-todo-skill-injection.md:135 docs/90-agent/judgements/2026-11-26-todo-skill-injection.md:162 docs/90-agent/judgements/2026-11-26-todo-skill-injection.md:228 docs/90-agent/judgements/2026-11-26-todo-skill-injection.md:238 docs/90-agent/judgements/2026-11-26-todo-skill-injection.md:271

## 要做的
- scripts/eval.js — 照 docs/90-agent/reports/2026-11-04-skill-slim-eval-before.md:8 的跑法（`node scripts/eval.js evals/<case> --model sonnet --runs 1 --max-budget-usd 1`）在拆前 commit 與現在 main 各跑一次；跑完用 `node scripts/todo.js amend inject-8 --append "…"`（或 rewrite）把兩組通過與失敗的數字並列寫進本條；寫明拆後通過數是否不少於拆前（是＝可以往下拆，否＝停在 design 並寫原因）；另外找一個沒有畫面的 design 任務，確認它的對話紀錄裡沒讀畫圖步驟檔，結果一併寫進本條

## 驗收
- user: docs/90-agent/todo/inject-8.md 「design 拆分｜沒量 eval」

## 不算完成
- limit: tests/skill-size.test.js
- touch: skills/fankeel-design/SKILL.md
- touch: skills/fankeel-design/mockup.md

驗收改過：2026-11-29 寫不出現在紅的驗收（eval 要付費手動跑），改 decision 讓使用者驗

驗收改過：2026-11-29 量測結果寫回本條，不另開報告檔；mockup.md 只留在 touch:

2026-11-30 2026-11-29 量了（handoff-sweep B）：before: 554655875 pass 12 fail 0；after: e8431b92b pass 12 fail 0；verdict: split-ok。after 通過數不少於 before＝split-ok，可以往下拆；少於＝stop，停在 design。逐案與花費在 docs/90-agent/reports/design-split-eval.md。
