---
label: gate
title: 照檔案最後的 gate 問而非副本
description: 主控者照 await 的 questions 行問 gate，agent 之後改了 gate，副本過期被擋
state: done
done:
  at: 2026-11-06
  sha: 91276a6f0
  disposition: done
  session: 98589126-41c1-4771-a662-b1652bb9f3fc
---

來源：跨 session 回顧 docs/90-agent/records/2026-11.md#x-2026-11-06。使用者 2026-11-06 裁定全部先記成 TODO，之後交給判官分析並一起討論，不直接套用。

出現在 20dc4607 turn 4、f5b464d1 turn 36、a9d1cac3 的 verify gate，共 3 個 bundle。stage agent 先 Write 交接檔，await.js 就把它當交接印出 questions，接著 agent 才跑 gate-check.js 並修 gate（補暫停選項、把裸 id 換成標題），主控者手上的副本因此過期，hooks/gate.js 回 does not match。回顧給的修改是在 skills/fankeel/SKILL.md 的受控站段落加：等 agent 交回後才從檔案讀 gate，遇到 does not match 就結束回合、收到完成通知再重讀。

要做成：判官決定只改 skill 文字，還是連 await.js 一起改（見另一則 TODO）；完成條件是交接後不再出現副本過期的拒絕。

判決（2026-11-06）：docs/90-agent/judgements/2026-11-06-retro-all-decision-todos.md，處置照該紀錄的比較表。

## 完成紀錄

await 的 questions 改從檔案現在的 gate 經 stageGate 讀出，不再印副本。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-98589126)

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
