---
label: await
title: await 等 gate 過檢查才交接
description: await.js 在交接檔第一次寫入就印 handoff，gate 尚未過 gate-check 就送出
state: decision
---

來源：跨 session 回顧 docs/90-agent/records/2026-11.md#x-2026-11-06。使用者 2026-11-06 裁定全部先記成 TODO，之後交給判官分析並一起討論，不直接套用。

證據來自 f5b464d1（turn 36 印出 no questions: its gate fails next）、20dc4607（gate 含裸 TODO id 也被當成就緒）、a8ffa107 turn 7–8（survey.md 寫到一半就交接）。原因是 scripts/await.js 的 questionsLine 呼叫 readGate 時沒有帶 hooks/gate.js 與 hooks/gate-write.js 用的 ids、patrol、floor 與下一站規則。若 await.js 用相同規則判斷，並等到 agent 交回，主控者拿到的就一定是最終版 gate。

要做成：判官決定是否同時要求 agent 已交回；完成條件是 await 印出的 questions 永遠等於 hook 接受的 gate，有測試。

判決（2026-11-06）：docs/90-agent/judgements/2026-11-06-retro-all-decision-todos.md，處置照該紀錄的比較表。
