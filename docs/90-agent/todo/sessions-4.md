---
label: sessions
title: sessions --waits 等待報表
description: 擱置，要用時再做：內文存算法，照寫一個 build task
state: done
done:
  at: 2026-11-11
  sha: 342413a35
  disposition: done
  session: ad5edafe-012e-4fb5-acc8-6138b93e92ab
---

擱置。來源同上判決第四節 C 與第五節；現在不做因為非 .md 變動就要升版並重跑測試。
算法：
1. 每個 tool_use 記 id、工具名、指令、timestamp；以 tool_result 的 tool_use_id 配對，等待等於兩個 timestamp 相減；配法同 lib/detail.js:689-705，但另寫函式，不動 gateWaitsOf（它的輸出進 spansOf，改了會動到既有時間計算）。
2. 指令照第一輪判決 docs/90-agent/judgements/2026-11-10-state-machines-time-waste.md 約 :277-291 的 11 條正規式分類，先中先算。
3. 前景呼叫封頂 15 分；背景指令用 task-notification 補回，通知時間是送達時間。
4. 等人（AskUserQuestion）另列；輸出時數、次數、中位、p90，首行印涵蓋起訖。
完成條件：假紀錄測試（三筆前景、一筆背景、一筆等人）的輸出與手算一致，仿 tests/sessions.test.js:139-191；第一輪那批 transcript 若還在，總量對得上第一輪表的量級（約 52.4 h、suite 佔 34.9%）。
