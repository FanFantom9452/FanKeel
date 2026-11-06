---
label: survey
title: survey 列考量點與 map 落後
description: survey 與 orient 印出 map 之後的 commit 並在落後 N 個以上時重跑 map，survey 報告新增必填「考量點」列
state: done
link: skills/fankeel-survey/SKILL.md
stamp: 2026-11-06
done:
  at: 2026-11-07
  sha: ee3e13862
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

來源：docs/90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md。map.md 已蓋 HEAD 章，但 survey 不比對目前 HEAD，map 落後時照舊讀；報告也不要求列出此任務會碰到的風險。

要做：survey 報告與 orient 印 git log <map HEAD>..HEAD --oneline，落後超過 N 個 commit 就重跑 map；報告加必填「考量點」列：此任務會碰到的硬停類別、是否會在使用者不在時執行、活著的鄰座 session 的路徑。

涉及檔案：skills/fankeel-survey/SKILL.md、scripts/survey.js、scripts/orient.js、lib/map.js。

完成條件：survey 報告與 orient 都印落後的 commit；超過 N 重跑 map；報告缺「考量點」列會被檢查擋下；有測試。

## 完成紀錄

orient 比對 map 是否落後，survey 重建落後的 map 並列出考量點. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit 22a438769
- commit ee3e13862
