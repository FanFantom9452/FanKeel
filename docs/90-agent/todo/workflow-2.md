---
label: workflow
title: workflow｜任務都沒用Workflow
description: 現在：fankeel 的扇出全走一次回應多個 Agent，Workflow 工具從不被叫用。 缺什麼：skill 沒有任何一條叫它用，也沒有 profile 開關與 agent 數上限的接法。 不補會怎樣：多 reader、審查、批次 TODO 都不能一次跑完再回報，dispatch.inflight 也管不到 Workflow。
state: done
done:
  at: 2026-11-16
  sha: 195be3434
  disposition: done
  session: 38dcb7d2-b90b-4e91-8a4c-7b1c76405d97
---

來源：2026-11-16 使用者。
現況：fankeel 的扇出全走一次回應多個 Agent；Workflow 工具只在使用者明確 opt-in 時可用（docs/90-agent/reference/subagents.md:243 列出五種），fankeel skill 沒有一條叫它用，所以從不用。只有 plan-path workflow group 會經 lib/plantasks.js 變成 Workflow script（subagents.md:370-395）。使用者決定加 profile 開關 dispatch.workflow（同日另開任務實作），並問 Workflow 的 agent 數能否沿用 dispatch.inflight 的上限。
要決定：哪些工作（多 reader 扇出、審查、批次 TODO、verify lens）在開關打開時改走 Workflow 一次跑完再回報；agent 數上限怎麼由 dispatch.inflight 帶進 workflow script。
完成條件：開關打開時至少一類扇出改走 Workflow 並有測試；關閉時行為不變；workflow 的同時 agent 數受 dispatch.inflight 限制。

## 完成紀錄

加了 profile 開關 dispatch.workflow：打開時 survey、verify、audit 與判官的讀取扇出改寫成一支依 dispatch.inflight 分批的 Workflow script，由主對話跑完一次交回；宿主是否真的開 Workflow 還要實跑一次確認。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-16-38dcb7d2)

- commit d52e3979f
- commit 8d59d0da8
- commit 08e1a3a2b
- commit cb411576f
- commit 99f3ec3c8
- commit 1992bd32e
- commit 4b0ee059e
- commit 195be3434
