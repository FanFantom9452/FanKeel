---
label: pane
title: Pane｜build 任務完成數與耗時
description: 現在：build 時 Pane 總覽看不到計畫任務的完成數與每個任務花的時間，只有 Tasks 分頁的藥丸算 done/total，任務列的分鐘數讀自 subagent，ledger 也沒記每個任務的時間。 缺什麼：總覽上從 ledger 來的 done/total，以及 ledger 裡每個任務的耗時。 不補會怎樣：build 跑很久時看不出進度與哪個任務慢。
state: ready
accept: 3865b2f4d7706e05a687554a2af1c6d474725304e7c1a483ad37ce7e478c1c8b
---

來源：Pane 總覽討論, `hooks/pane-svg.ts:939-940`（Tasks 分頁藥丸算 done/total）、`hooks/pane-status.ts:584-613`（任務列的分鐘讀自 subagent）；相關判決 `docs/90-agent/judgements/2026-11-27-pane-build-progress.md`

## 要做的

- scripts/ledger.js：為每個任務記開始與結束時間。
- hooks/pane-status.ts：總覽顯示 ledger 來的 done/total，每個任務列顯示耗時。
- hooks/pane.ts：planOf 不再「有 ledger 才算」，沒有 ledger 時退回最新一個有任務標題的計畫 claim，像 groupsOf 一樣不要求 ledger 也畫出 0/N。
- tests/pane-build-progress.test.js（新檔）：跑一個多任務、沒有 subagent 的 ledger，總覽有 done/total、每個任務有耗時。

## 驗收

- run: node --test tests/pane-build-progress.test.js

## 不算完成

- skip: tests/pane-build-progress.test.js

驗收改過：2026-11-29 舊條目補成三段，讓 todo-check 能讀到驗收
