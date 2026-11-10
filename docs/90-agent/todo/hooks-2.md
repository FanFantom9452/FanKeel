---
label: hooks
title: hook 每次記下花了幾秒
description: 並跑時分不出是 fankeel 的 hook 拖慢還是機器或 Desktop 慢，因為 hook 從沒記過耗時
state: done
link: hooks/inject.js
done:
  at: 2026-11-10
  sha: f470defa2
  disposition: done
  session: d5f2863c-5018-46fd-97cc-986b32035bff
---

來源：判決 2026-11-09-parallel-session-contention 的第二步：inject.js 每個 prompt 讀全部 registry 檔、guard 與 budget 每次 tool call 都 spawn node，機制會隨 session 數放大，卻沒有任何耗時紀錄。要做成：每個 hook 結束時 append 一行 {at, session, hook, ms, activeSessions, registryEntries} 到 .fankeel/build/timing/<date>.jsonl，stop.js 摘要超過 2 秒的次數。完成標準：一個測試跑一次 hook 後 timing 檔多一行且欄位齊全；判決的 would-flip 條件（8 個並跑時中位數 ≥2 秒）可以從這個檔算出來。

## 完成紀錄

每個 hook 跑完都記下花了幾秒，stop.js 會說有幾次超過 2 秒。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-10-d5f2863c)

- commit c2ec38c31
- commit 0f3a650f1
- commit 53d0edfae
- commit f470defa2
