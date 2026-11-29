---
label: pane
title: Pane｜build 任務完成數與耗時
description: 現在：build 時 Pane 總覽看不到計畫任務的完成數與每個任務花的時間，只有 Tasks 分頁的藥丸算 done/total，任務列的分鐘數讀自 subagent，ledger 也沒記每個任務的時間。 缺什麼：總覽上從 ledger 來的 done/total，以及 ledger 裡每個任務的耗時。 不補會怎樣：build 跑很久時看不出進度與哪個任務慢。
state: ready
---

來源：Pane 總覽討論, `hooks/pane-svg.ts:939-940`（Tasks 分頁藥丸算 done/total）、`hooks/pane-status.ts:584-613`（任務列的分鐘讀自 subagent）；相關判決 `docs/90-agent/judgements/2026-11-27-pane-build-progress.md`
要做成：ledger 為每個任務記開始與結束時間；Pane 總覽顯示 ledger 來的 done/total，每個任務列顯示耗時。
完成條件：測試跑一個有多任務的 ledger，總覽輸出含 done/total，且每個任務有耗時；沒有 subagent 也有耗時。
