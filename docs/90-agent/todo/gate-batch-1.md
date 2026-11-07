---
label: gate-batch
title: 控制端 gate 一次報全部錯
description: gate-check 與 gate-write 已一次列出全部問題，但控制端的 gate 否決仍只讀第一個
state: done
done:
  at: 2026-11-07
  sha: 42b8659c7f14ce051f4cb1e8bba69dd6f5e0092c
  disposition: done
  session: 5d0f1b0f-5821-4ba3-847f-99bff972d32b
---

來源:11-06 patrol 整條分支審查。gate-23 讓 scripts/gate-check.js 與 hooks/gate-write.js 一次列出全部 gate 問題，但 hooks/gate.js:432-435 控制端否決只讀 gate.invalid 與 gate.detail 的第一個，多個錯仍要來回多輪。另外 verify 報告的 adversary 行規則只在 gate-check.js，gate.js 與 gate-write.js 都不查，跳過 gate-check 的 verify brain 不會被擋。要做:讓 gate.js 與 gate-write.js 走 gateProblems()，並在其中檢查 adversary 行，補真的呼叫者的測試。完成標準:一個有三個錯的 gate 在控制端被否決時三個錯一起列出。

## 完成紀錄

關卡檢查一次列出全部錯誤，不必改一個再跑一次。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-07-5d0f1b0f)

- commit 295d1b3e2
- commit 42b8659c7
