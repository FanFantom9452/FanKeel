---
label: gate
title: 中途提問｜build.md 判已問
description: 現在：build 階段中途用 AskUserQuestion 問一題，`hooks/gate.js` 的 gateOpen 就蓋 gateAsked，registry 與 await 把 build.md 真正的階段尾 gate 當成已問過。 缺什麼：gateOpen 分不出中途提問與階段尾 gate，也沒有能先紅的測試可指。 不補會怎樣：階段尾 gate 被跳過或不再提問，人沒看到就放行。
state: done
accept: 71cfe04f33a74d90a76018126a8d55223ac2333263ddca4c55537db7967eedd3
done:
  at: 2026-11-30
  sha: c169bb905
  disposition: done
  session: ba97e2ca-ffe8-4190-810b-997d4871af77
---

來源：build, task-20261130T094009, `hooks/gate.js`:419；design 在 F:/ymlab/fankeel/.fankeel/build/task-20261130T094009/design.md 的「不做」行，此題留待另一張。

## 要做的
- hooks/gate.js gateOpen 只在階段尾 gate 才蓋 gateAsked，中途提問不蓋
- lib/registry.js 讀 gateAsked 處（780-789 行）不把中途提問算成已問
- scripts/await.js 讀 gateAsked 處（464-472 行）同上
- tests/gate.test.js 加一例：中途問一題後 build.md 的 gateAsked 仍為空

## 驗收
- user: tests/gate.test.js 「build 中途問一題後，階段尾的 gate 仍會問人」

## 不算完成
- touch: tests/gate-reask.test.js

## 驗收證據

2026-11-30 使用者原話：「build 中途問一題後，階段尾的 gate 仍會問人」

## 完成紀錄

gate.js 現在只在真正的階段尾 gate 蓋上已問記號，中途提問不再讓 gate 被跳過；新測試改前紅、改後綠，你看過後確認。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-30-ba97e2ca)

- commit c169bb905
- commit 178eacc97
