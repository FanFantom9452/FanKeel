---
label: await
title: 已有 await 時別再開一個
description: 主控者在同一 agent 已有 await 時又開一個，跳出 already awaiting 白白叫醒主對話
state: done
done:
  at: 2026-11-06
  sha: 8b6a7a4ae
  disposition: done
  session: 98589126-41c1-4771-a662-b1652bb9f3fc
---

來源：跨 session 回顧 docs/90-agent/records/2026-11.md#x-2026-11-06。使用者 2026-11-06 裁定全部先記成 TODO，之後交給判官分析並一起討論，不直接套用。

9 個 bundle 裡有 6 個出現：84774b47、b7a7d8d4、a9d1cac3、7ca77e38、f5b464d1、20dc4607；f5b464d1 一個 session 就約 22 次。原因是 lib/stages.js 的 AWAIT_RULE 要主控者在每次 SendMessage 後都跑 await.js，即使前一個 await 還在等同一個 agent。回顧給的修改是在 AWAIT_RULE 加一句「該 agent 的 await shell 還在跑時不要再開，直接結束回合」；另一條路是改 await.js 讓它安靜掛上而不退出（見另一則 TODO）。

要做成：判官比較改規則文字與改 await.js 兩條路，選一條；完成條件是主控者不再收到 already awaiting 的空喚醒。

判決（2026-11-06）：docs/90-agent/judgements/2026-11-06-retro-all-decision-todos.md，處置照該紀錄的比較表。

## 完成紀錄

guard 在同一 agent 已有存活 await 時擋下第二個 await.js，背景 Bash 不會起跑。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-98589126)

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
