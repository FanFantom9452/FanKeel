---
label: gate
title: 非 brain 不能寫交接檔
description: 研究員等非 brain subagent 覆寫 stage 交接檔，報告與 gate 被抹掉
state: done
done:
  at: 2026-11-07
  sha: 4c0fd5db2
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

來源：跨 session 回顧 docs/90-agent/records/2026-11.md#x-2026-11-06。使用者 2026-11-06 裁定全部先記成 TODO，之後交給判官分析並一起討論，不直接套用。

a8ffa107 turn 8：researcher 把它的來源表寫進 survey.md，蓋掉了 survey 報告與 gate，來源表本身也永久遺失。hooks/gate-write.js 目前只檢查 gate 格式，不看是誰寫的。若能認出寫入者不是 stage brain（reader、researcher、fixer 等）就拒絕寫 <stage>.md，這類覆寫就不會發生。

要做成：判官確認 hook 能否可靠分辨寫入的 agent 類型；完成條件是非 brain 寫交接檔被拒並有測試。

判決（2026-11-06）：docs/90-agent/judgements/2026-11-06-retro-all-decision-todos.md，處置照該紀錄的比較表。

下一個要做（2026-11-06 記）：判決的七群依序排，G1（await 那批，0.171.0）與 G2（suite --wait，0.172.0）已 land，這則是 G3，排在下一個。判官的做法：lib/guard.js 的 brainWriteReason 多一條規則，寫入者有 agent_id、baseAgent 不是 fankeel-brain、目標是本 session 目前 stage 的交接檔就拒絕；主執行緒（無 agent_id）不受影響。hooks/guard.js 已把 payload.agent_type 傳進去，所以 hook 能可靠分辨寫入者。大小 patch，約 lib/guard.js 加 2 個測試檔。使用者說要做時，在同一個 session 開新任務。

## 完成紀錄

非 brain 寫 stage 交接檔會被擋. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit 4c0fd5db2
