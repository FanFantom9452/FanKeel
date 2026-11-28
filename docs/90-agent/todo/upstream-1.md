---
label: upstream
title: negations｜誤報引用與選項行
description: 現在：group D 修正後，`docs/90-agent/judgements/2026-11-24-workflow-users-first.md` 仍誤報 8 行，`docs/90-agent/judgements/2026-11-26-todo-skill-injection.md` 仍誤報 10 行（`lib/upstream.js` negations）。缺什麼：分辨真正不採用行與引用或選項行的規則。不補會怎樣：--from 繼續誤擋，todo-writer 被迫把無關句子塞進 body。
state: watch
stamp: 2026-11-29
---

來源：plan, task-20261128T145612, lib/upstream.js:16；量測見 docs/90-agent/plans/2026-11-28-todo-acceptance-d-negations-notes.md。workflow-users-first 剩 19,23,33,34,35,121,150,209；todo-skill-injection 剩 54,63,90,91,122,135,162,228,238,271，多為非「使用者原話」標題下的使用者引用、清單列、選項行。
要做成：negations 加一條規則，排除引用句、清單列與選項行，只留真正的不採用行。
完成條件：對上述兩份 judgement 跑 negations，列出的行不含上列引用、清單列、選項行，且真正的不採用行仍被列出（附測試）。
