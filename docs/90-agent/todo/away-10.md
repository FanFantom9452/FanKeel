---
label: away
title: 排隊上限與備註被擠掉
description: STOPPED_LIST_MAX=20 原是為一次離開設的，交棒後整輪累積；later: 備註與其他備註共用 5 筆上限，verify 或 audit 後加的備註會把 later: 擠掉，收工清單少一行
state: ready
link: lib/registry.js:912
---

來源：2026-11-11 plan-handover build 的整枝審查（lib/registry.js:912、lib/registry.js:41、lib/queued.js:55）。目標：交棒後的排隊清單與 later 備註不會被靜默丟棄（放寬上限或另存欄位）。
完成條件：排隊超過 20 筆與 verify 後再加備註兩種情況各有測試，收工清單仍列全部。
