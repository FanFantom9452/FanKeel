---
label: spend
title: 主對話 1h cache write 佔 29%
description: 主對話的 1h cache write 一週 $732.51(29%),要決定是否加閒置或離開前壓縮,以及回報長度上限。
state: blocked
link: scripts/spend.js
group: 一週後重量花費
timing: on: 11-03
stamp: 2026-11-01
---

來源:連結的 judgement 與 docs/90-agent/judgements/2026-10-18-main-session-cost.md。主對話 1h cache write 一週 $732.51,約七成是每回合新增內容(agent 回報、跨 session 轉送、工具結果),19% 是 1h TTL 過期後整段重寫。注意:在 1h 前壓縮不會省掉寫入,因為壓縮本身就要重寫新前綴;能省的是 (a) 縮短每回合新增內容(回報長度、轉送),(b) 使用者離開前、context 大時先壓縮,讓過期後重寫的是小前綴。現況 gate.away(lib/profile.js、hooks/gate.js、hooks/resume.js)只在 gate 問到且回答要離開時才壓縮,沒有閒置觸發。要決定:要不要加閒置或離開前壓縮、要不要設回報長度上限。完成的標準:選定方案,並量出 1h write 佔比下降。

2026-10-20 落地：agent 回報超過 3000 字退回一次，跨 session 訊息超過 2000 字退回；回答「要離開」後下一個問題擱著，在那裡壓縮。2026-10-27 重量 1h cache write 佔比。

2026-10-27 重量（`node scripts/usage-compare.js --before 2026-10-13..2026-10-19 --after 2026-10-20..2026-10-26`）：指令不變，1h cache write 佔總花費 28% → 18%，總花費 $2705.11 → $2739.29，subagent 佔比 33% → 57%；session 數也從 4307 降到 475，分母已變。這只是前後兩週的差異，不把下降歸因於 10-20 落地的措施。

2026-10-27 決定：再量一週。session 數 4307 → 475、subagent 佔比 33% → 57%，分母變了，前後兩週不能直接比。2026-11-03 用同一個 usage-compare 指令再量，--before 2026-10-13..2026-10-19、--after 2026-10-27..2026-11-02。

- 2026-11-02 CC 2.1.314 Desktop／VS Code 已自帶閒置壓縮（200K+ 對話閒置、cache 過期即摘要，changelog :66），「要不要加閒置壓縮」部分 CC 已做；分工見 compact-8 （judgement: docs/90-agent/judgements/2026-11-02-cc-2-1-300-316.md）
- 2026-11-02 分工寫進 docs/01-guide/profile.md：compact.at 設 350000 以上時只在使用者沒離開時輪到 fankeel，離開到 cache 過期由 CC 先壓；沒有 1M 的帳號 350000 以上永遠不會先觸發。「要不要加閒置壓縮」這半不必再自己做，剩下要決定的是離開前壓縮與回報長度上限（compact-8）

2026-11-03 重量（`node scripts/usage-compare.js --before 2026-10-13..2026-10-19 --after 2026-10-27..2026-11-02`）：1h cache write 佔總花費 28% → 15%，總花費 $2705.11 → $921.11，session 數 4307 → 89。分母又變了，只記佔比下降，不歸因。

2026-11-03 結論：不結案，維持 blocked。1h cache write 佔總花費三次量測是 28% → 18% → 15%，但三次的分母都不同（session 數 4307 → 475 → 89、總花費 $2705.11 → $2739.29 → $921.11），18% 與 15% 各自只對 28% 那一個基準週量，兩個後段週彼此也不可比，所以這只是三個佔比，不是趨勢，無法歸因到 2026-10-20 的措施。方案已選定並落地（agent 回報超過 3000 字退回一次、跨 session 訊息超過 2000 字退回、回答「要離開」後在下一個問題壓縮），閒置壓縮由 CC 2.1.314 自己做（compact-8）；但「量出 1h write 佔比下降」這一半在分母不同下無法證明，所以不結案。
