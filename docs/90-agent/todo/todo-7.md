---
label: todo
title: 已結案條目可補完成紀錄
description: todo.js done 對已結案條目直接拒絕，太早關的條目無法再補上任務紀錄連結
state: done
done:
  at: 2026-11-07
  sha: f5875d102
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

來源：跨 session 回顧 docs/90-agent/records/2026-11.md#x-2026-11-06。使用者 2026-11-06 裁定全部先記成 TODO，之後交給判官分析並一起討論，不直接套用。

7ca77e38 的 land 發現 design-6 與 station-73 在 build 時就被關，沒有完成紀錄；land 再跑 todo.js done 時得到 already done，紀錄連結補不上。若 scripts/todo.js 對已結案條目接受 --record 與 --commits，並在缺少時附加 ## 完成紀錄 段（已有則仍拒絕），land 就能修補太早結案的條目。

要做成：判官決定是否允許補寫、已有完成紀錄時怎麼處理；完成條件是太早結案的條目能補上紀錄，有測試。

判決（2026-11-06）：docs/90-agent/judgements/2026-11-06-retro-all-decision-todos.md，處置照該紀錄的比較表。

## 完成紀錄

已結案條目可補完成紀錄. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit f5875d102
