---
label: workflow
title: workflow｜任務都沒用Workflow
description: 現在：fankeel 的扇出全走一次回應多個 Agent，Workflow 工具從不被叫用。 缺什麼：skill 沒有任何一條叫它用，也沒有 profile 開關與 agent 數上限的接法。 不補會怎樣：多 reader、審查、批次 TODO 都不能一次跑完再回報，dispatch.inflight 也管不到 Workflow。
state: decision
---

來源：2026-11-16 使用者。
現況：fankeel 的扇出全走一次回應多個 Agent；Workflow 工具只在使用者明確 opt-in 時可用（docs/90-agent/reference/subagents.md:243 列出五種），fankeel skill 沒有一條叫它用，所以從不用。只有 plan-path workflow group 會經 lib/plantasks.js 變成 Workflow script（subagents.md:370-395）。使用者決定加 profile 開關 dispatch.workflow（同日另開任務實作），並問 Workflow 的 agent 數能否沿用 dispatch.inflight 的上限。
要決定：哪些工作（多 reader 扇出、審查、批次 TODO、verify lens）在開關打開時改走 Workflow 一次跑完再回報；agent 數上限怎麼由 dispatch.inflight 帶進 workflow script。
完成條件：開關打開時至少一類扇出改走 Workflow 並有測試；關閉時行為不變；workflow 的同時 agent 數受 dispatch.inflight 限制。
