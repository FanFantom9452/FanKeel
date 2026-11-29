---
label: upstream
title: negations｜誤報引用與選項行
description: 現在：group D 修正後，`docs/90-agent/judgements/2026-11-24-workflow-users-first.md` 仍誤報 8 行，`docs/90-agent/judgements/2026-11-26-todo-skill-injection.md` 仍誤報 10 行（`lib/upstream.js` negations）。缺什麼：分辨真正不採用行與引用或選項行的規則。不補會怎樣：--from 繼續誤擋，todo-writer 被迫把無關句子塞進 body。
state: done
group: negations 誤報
timing: if: --from 再因引用句、清單列或選項行誤擋一條 TODO
stamp: 2026-11-29
accept: 4c51332ff8915a8b0ee9145bdfa1b9edfda89cf374be228e16c90e5b859a0e72
done:
  at: 2026-11-29
  sha: acf7fd34d
  disposition: done
  session: bcdd05f8-6660-4e15-9002-a6b3fb8e316d
---

來源：plan, task-20261128T145612, lib/upstream.js:16；量測見 docs/99-archive/2026-11-28-todo-acceptance-d-negations-notes.md。workflow-users-first 剩 19,23,33,34,35,121,150,209；todo-skill-injection 剩 54,63,90,91,122,135,162,228,238,271，多為非「使用者原話」標題下的使用者引用、清單列、選項行。

## 要做的
- lib/upstream.js — negations 加一條規則，排除引用句、清單列與選項行，只留真正的不採用行。
- tests/upstream-negation-lines.test.js（新檔） — 對上述兩份 judgement 跑 negations：列出的行不含上列引用、清單列、選項行，且真正的不採用行仍被列出。
- tests/upstream-negation.test.js — 兩份回歸例現在斷言的 8 條與 10 條，照新規則改成剩下的真正不採用行。

## 驗收
- run: node --test tests/upstream-negation-lines.test.js

## 不算完成
- skip: tests/upstream-negation.test.js
- skip: tests/upstream.test.js
- touch: lib/todolint.js

驗收改過：2026-11-29 改成三段驗收

## 完成紀錄

negations 檢查不再把引用的字和選項行算成否定. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-29-bcdd05f8)

- commit acf7fd34d
