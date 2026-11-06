---
label: gate
title: 非 brain 不能寫交接檔
description: 研究員等非 brain subagent 覆寫 stage 交接檔，報告與 gate 被抹掉
state: decision
---

來源：跨 session 回顧 docs/90-agent/records/2026-11.md#x-2026-11-06。使用者 2026-11-06 裁定全部先記成 TODO，之後交給判官分析並一起討論，不直接套用。

a8ffa107 turn 8：researcher 把它的來源表寫進 survey.md，蓋掉了 survey 報告與 gate，來源表本身也永久遺失。hooks/gate-write.js 目前只檢查 gate 格式，不看是誰寫的。若能認出寫入者不是 stage brain（reader、researcher、fixer 等）就拒絕寫 <stage>.md，這類覆寫就不會發生。

要做成：判官確認 hook 能否可靠分辨寫入的 agent 類型；完成條件是非 brain 寫交接檔被拒並有測試。

判決（2026-11-06）：docs/90-agent/judgements/2026-11-06-retro-all-decision-todos.md，處置照該紀錄的比較表。
