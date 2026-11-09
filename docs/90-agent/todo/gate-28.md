---
label: gate
title: 盤點 gate 列出抓到的條目
description: patrol 的 survey gate 要讓人看到 do now 的標題
state: done
done:
  at: 2026-11-10
  sha: 8a375c06b
  disposition: done
  session: 84f2054f-63d1-4b41-a366-693c783a6db2
---

來源：2026-11-09 的 TODO 全表盤點，使用者在 survey gate 回覆「盤點的時候 我不知道你抓了那些 這個要不要也用在 gate station 上面 用個輸出規則」。現況：readGate 只驗每個 open 條目有一行處置（skills/fankeel-survey/SKILL.md:386-395），不要求把 do now 的標題放到 gate；station 的 gate 頁把盤點摺成 details，摘要只顯示計數，do now 那組在摺疊內（assets/station/gate-tab.js:63-70）。要變成：patrol survey 的 gate 報告必須在頂部逐條列出 do now 條目的標題，station gate 頁與聊天室 gate 都直接看得到，不用展開、不用開報告。完成標準：一支測試證明 patrol survey 報告缺 do now 標題清單時 gate 被拒，另一支證明 gate 頁未展開就看得到這些標題；手機 gate 同樣看得到。尚未查證 lib/handoff.js 如何組 patrol.groups，以及聊天室 gate 的路徑。

## 完成紀錄

盤點報告把要做的標題列在條目上方，gate 頁不用展開就看得到. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-09-84f2054f)

- commit 8a375c06b
- commit 483cac501
