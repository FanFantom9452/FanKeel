---
label: await
title: await 等 gate 過檢查才交接
description: await.js 在交接檔第一次寫入就印 handoff，gate 尚未過 gate-check 就送出
state: done
done:
  at: 2026-11-06
  sha: e6af1cea9
  disposition: done
  session: 98589126-41c1-4771-a662-b1652bb9f3fc
---

來源：跨 session 回顧 docs/90-agent/records/2026-11.md#x-2026-11-06。使用者 2026-11-06 裁定全部先記成 TODO，之後交給判官分析並一起討論，不直接套用。

證據來自 f5b464d1（turn 36 印出 no questions: its gate fails next）、20dc4607（gate 含裸 TODO id 也被當成就緒）、a8ffa107 turn 7–8（survey.md 寫到一半就交接）。原因是 scripts/await.js 的 questionsLine 呼叫 readGate 時沒有帶 hooks/gate.js 與 hooks/gate-write.js 用的 ids、patrol、floor 與下一站規則。若 await.js 用相同規則判斷，並等到 agent 交回，主控者拿到的就一定是最終版 gate。

要做成：判官決定是否同時要求 agent 已交回；完成條件是 await 印出的 questions 永遠等於 hook 接受的 gate，有測試。

判決（2026-11-06）：docs/90-agent/judgements/2026-11-06-retro-all-decision-todos.md，處置照該紀錄的比較表。

## 完成紀錄

await 等 brain 的 SubagentHandback 成功才報 handoff，並用 stageGate 照 hook 規則讀 gate。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-98589126)

- commit 8b6a7a4ae
- commit b207bae9c
- commit e6af1cea9
- commit eb1e6ab3b
- commit 91276a6f0
- commit 0a4324cb6
- commit 2afdebbe5
- commit 1b4c9a3bc
- commit 72a0331a6
- commit 0cc07ea07
- commit 36295d01c
- commit b8698cc68
- commit 5e253df58
- commit 677d886ac
