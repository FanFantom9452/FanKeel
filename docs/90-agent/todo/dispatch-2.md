---
label: dispatch
title: Workflow 扇出｜沒實跑驗證
description: 現在：dispatch.workflow=true 的 await 行 `workflow <path>` 與 judge 的 `workflow: <path>` 回傳只有文字描述，沒人知道扇出最近有沒有跑通。缺什麼：一次端到端實跑與結果回報。不補會怎樣：扇出壞了也沒人發現，使用者開了設定卻拿不到結果。
state: decision
accept: c55d829b21a115fb6750333b647b06dc2e81954e068d661d39e93d8e523137ea
---

來源：survey task-20261130T122045, skills/fankeel/SKILL.md:546, docs/90-agent/reference/subagents.md (### From the fankeel skill)

## 要做的
- skills/fankeel/SKILL.md 在拋棄式 profile 開 dispatch.workflow true，跑一個會扇出的 survey 或 verify stage，確認 await 行交回 workflow <path>，controller 開 Workflow({scriptPath})，跑完結果進 report；然後還原 profile
- docs/90-agent/reference/subagents.md 記下實跑結果與日期

## 驗收
- user: docs/90-agent/reference/subagents.md 「扇出實跑過了，結果有進報告」

## 不算完成
- touch: skills/fankeel/SKILL.md
