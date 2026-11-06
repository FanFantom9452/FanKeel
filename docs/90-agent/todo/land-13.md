---
label: land
title: land 發版先 bump 再跑全套
description: land 發版順序錯（先跑 suite 再升版號、用 --fast 回應拒絕），完整 suite 跑兩到三次
state: done
done:
  at: 2026-11-07
  sha: fdd982136
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

來源：跨 session 回顧 docs/90-agent/records/2026-11.md#x-2026-11-06。使用者 2026-11-06 裁定全部先記成 TODO，之後交給判官分析並一起討論，不直接套用。

出現在 b7a7d8d4 turn 41 與 20dc4607 turn 42，共 2 個 bundle。b7a7d8d4 之後 land skill 已加「每次 land 都發版的常設規則等於使用者說了」，但 20dc4607 仍先用 suite.js --fast（約 8 分鐘）回應 --check 的拒絕，被拒後跑全套（約 10 分鐘），之後才升版號，又得再跑一次。回顧給的修改是在 skills/fankeel-land/SKILL.md 第一步補一句明確順序：bump、commit、--check、全套；拒絕不以 --fast 回應。

要做成：判官確認這句是否與現有段落重複、要不要改由 suite.js 在版號未升時直接提示；完成條件是發版的 land 只跑一次全套。

判決（2026-11-06）：docs/90-agent/judgements/2026-11-06-retro-all-decision-todos.md，處置照該紀錄的比較表。

使用者 2026-11-06 加：suite.js 的版號檢查要留明確繞過旗標（例如 --no-release），給本來就不發版的 land 用。

## 完成紀錄

land 擋沒升版號的全套. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit fdd982136
