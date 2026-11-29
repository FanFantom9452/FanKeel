---
label: design
title: 設計走查｜缺漏留言待量
description: 現在：11-14 盤點做了設計走查（流程表編號、render-reviewer 逐條走、卡住回 stuck:）。缺什麼：還沒量到效果，驗收要事先列得出的缺漏留言從 9／94 降到一半以下。不補會怎樣：不知道走查有沒有真的減少漏畫的畫面。
state: watch
group: 設計走查的效果
timing: if: 這版之後完成三個有畫面的任務
stamp: 2026-11-14
accept: 9552c14e4f0168ae1b390f10bb9aef5dd721117515d229c9e2271a6cce2e2443
---

來源：「設計階段與Mockup｜待討論」驗收的第三點，11-14 TODO 盤點（task-20261113T200112）做完前兩項後留下。要做：三個有畫面的任務做完後，數使用者在 design 與 build 留的缺漏留言中事先列得出的那些，和走查之前的 9／94 比；走查的規則在 skills/fankeel-design/SKILL.md 與 agents/fankeel-render-reviewer.md。

## 要做的
- skills/fankeel-design/SKILL.md — 數字沒降到一半以下時，依卡住的地方改走查規則
- agents/fankeel-render-reviewer.md — 同上，render-reviewer 逐條走的規則

## 驗收
- user: docs/90-agent/todo/design-18.md 「這版之後三個有畫面的任務，事先列得出的缺漏留言數算出來了，和 9／94 比降到一半以下；沒降就開了新條目寫下卡在哪」

## 不算完成
- limit: tests/skill-size.test.js

驗收改過：2026-11-29 改成三段驗收
