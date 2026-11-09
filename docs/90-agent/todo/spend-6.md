---
label: spend
title: 主對話 1h cache write 佔 29%
description: 主對話的 1h cache write 一週 $732.51(29%),要決定是否加閒置或離開前壓縮,以及回報長度上限。
state: done
link: scripts/spend.js
group: 一週後重量花費
timing: on: 11-10
stamp: 2026-11-07
done:
  at: 2026-11-10
  sha: a47317a56
  disposition: done
  session: 84f2054f-63d1-4b41-a366-693c783a6db2
---

來源:連結的 judgement 與 docs/90-agent/judgements/2026-10-18-main-session-cost.md。主對話 1h cache write 一週 $732.51,約七成是每回合新增內容(agent 回報、跨 session 轉送、工具結果),19% 是 1h TTL 過期後整段重寫。注意:在 1h 前壓縮不會省掉寫入,因為壓縮本身就要重寫新前綴;能省的是 (a) 縮短每回合新增內容(回報長度、轉送),(b) 使用者離開前、context 大時先壓縮,讓過期後重寫的是小前綴。現況 gate.away(lib/profile.js、hooks/gate.js、hooks/resume.js)只在 gate 問到且回答要離開時才壓縮,沒有閒置觸發。要決定:要不要加閒置或離開前壓縮、要不要設回報長度上限。完成的標準:選定方案,並量出 1h write 佔比下降。

2026-10-20 落地：agent 回報超過 3000 字退回一次，跨 session 訊息超過 2000 字退回；回答「要離開」後下一個問題擱著，在那裡壓縮。2026-10-27 重量 1h cache write 佔比。

2026-10-27 重量（`node scripts/usage-compare.js --before 2026-10-13..2026-10-19 --after 2026-10-20..2026-10-26`）：指令不變，1h cache write 佔總花費 28% → 18%，總花費 $2705.11 → $2739.29，subagent 佔比 33% → 57%；session 數也從 4307 降到 475，分母已變。這只是前後兩週的差異，不把下降歸因於 10-20 落地的措施。

2026-10-27 決定：再量一週。session 數 4307 → 475、subagent 佔比 33% → 57%，分母變了，前後兩週不能直接比。2026-11-03 用同一個 usage-compare 指令再量，--before 2026-10-13..2026-10-19、--after 2026-10-27..2026-11-02。

- 2026-11-02 CC 2.1.314 Desktop／VS Code 已自帶閒置壓縮（200K+ 對話閒置、cache 過期即摘要，changelog :66），「要不要加閒置壓縮」部分 CC 已做；分工見 compact-8 （judgement: docs/90-agent/judgements/2026-11-02-cc-2-1-300-316.md）
- 2026-11-02 分工寫進 docs/01-guide/profile.md：compact.at 設 350000 以上時只在使用者沒離開時輪到 fankeel，離開到 cache 過期由 CC 先壓；沒有 1M 的帳號 350000 以上永遠不會先觸發。「要不要加閒置壓縮」這半不必再自己做，剩下要決定的是離開前壓縮與回報長度上限（compact-8）

2026-11-03 重量（`node scripts/usage-compare.js --before 2026-10-13..2026-10-19 --after 2026-10-27..2026-11-02`）：1h cache write 佔總花費 28% → 15%，總花費 $2705.11 → $921.11，session 數 4307 → 89。分母又變了，只記佔比下降，不歸因。

2026-11-03 結論：不結案，維持 blocked。1h cache write 佔總花費三次量測是 28% → 18% → 15%，但三次的分母都不同（session 數 4307 → 475 → 89、總花費 $2705.11 → $2739.29 → $921.11），18% 與 15% 各自只對 28% 那一個基準週量，兩個後段週彼此也不可比，所以這只是三個佔比，不是趨勢，無法歸因到 2026-10-20 的措施。方案已選定並落地（agent 回報超過 3000 字退回一次、跨 session 訊息超過 2000 字退回、回答「要離開」後在下一個問題壓縮），閒置壓縮由 CC 2.1.314 自己做（compact-8）；但「量出 1h write 佔比下降」這一半在分母不同下無法證明，所以不結案。

2026-11-10 重量（11-03..11-09 這週）：
第一組 `node scripts/usage-compare.js --before 2026-10-13..2026-10-19 --after 2026-11-03..2026-11-09 --verdict`：10-13..10-19 有 4307 個 session、總花費 $2643.92、subagent 佔 32%、1h cache write 佔 29%；11-03..11-09 有 105 個 session、總花費 $400.97、subagent 佔 55%、1h cache write 佔 16%。verdict 行照印：`verdict: cannot be measured — sessions 4307 vs 105 differ by more than 2x; subagent share 32% vs 55% differs by more than 10 points`
第二組 `node scripts/usage-compare.js --before 2026-10-27..2026-11-02 --after 2026-11-03..2026-11-09 --verdict`：10-27..11-02 有 89 個 session、總花費 $881.14、subagent 佔 57%、1h cache write 佔 16%；11-03..11-09 同上（105 個 session、$400.97、55%、16%）。verdict 行照印：`verdict: measurable, 1h cache write share 16% -> 16% (0 points)`
量不出來：對 10-13 基準週，分母不同（原因照第一組 verdict 行）；要量得出來，需要一週的 session 數落在基準週的 2 倍以內、subagent 佔比差在 10 個百分點內。最近兩週彼此可比，但 1h cache write 佔比 16% → 16%，沒有變化（0 個百分點），不能拿來證明 10-20 措施造成下降。不結案，維持 blocked。

## 完成紀錄

usage-compare 會印判定，11-03 到 11-09 因分母不同而量不出來. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-09-84f2054f)

- commit a47317a56
- commit a5e266ae0
- commit 2e0e7ce6f
- commit 0be0cad2f
