---
label: plan
title: plan 分組依大小切
description: plan 只依相依關係分組，一組 2,268 行、12 個任務全由一位 planner 寫，其他組寫完也得等它；分組要依大小設上限
state: done
done:
  at: 2026-11-12
  sha: a622d87a5
  disposition: done
  session: 605f7e5a-5c45-454d-8d83-d94b819655f8
---

來源：task-20261111T131810（離開後工作流強化）的 plan 站，使用者問「為甚麼 PLAN 檔案寫這麼久，這些沒辦法平行處理嗎」，並要求記成 TODO。
現況：plan 站 22:53 到 23:48 約 55 分鐘。三位 planner 同時寫，但三組大小懸殊：docs/99-archive/2026-11-11-plan-handover-a-core.md 2,268 行 12 個任務、-b-station.md 1,049 行 4 個、-c-docs.md 515 行 3 個；index（-index.md:18）只依 build 時的相依排組，A 組內部是日誌→誤判→交棒三塊，寫計畫時彼此不需要等。plan agent 等 planner 期間 cache 過期，pane 顯示 ♻×2.3（hooks/pane-agents.ts:183 的整份重寫標記）。
要做：plan skill 與 index 規則加一條分組大小上限（例如一組任務數或預估行數），超過就依 spec 的段落再切成獨立的 planner 組；build 時的相依仍照 index 的 depends on 欄排序。
完成條件：plan 的 index 規則寫明分組上限；ledger 或 plan lint 對超過上限的組報錯，並有一條測試；用本 task 的 spec 重拆時 A 組會被切成至少三組。

## 完成紀錄

ledger.js 讀 plan 索引做 lint，擋共用檔、每組超過 3 個 task 或 800 行。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-12-605f7e5a)

- commit f426f9ee5
- commit fe71a7fa2
- commit a622d87a5
