---
label: suite
title: 併回 suite --wait 修正
description: e7ad5a323 的 suite.js --wait、SubagentStop 拒絕與 await parked 只在分支上，沒進 main
state: done
done:
  at: 2026-11-06
  sha: d43e5f106
  disposition: done
  session: 98589126-41c1-4771-a662-b1652bb9f3fc
---

來源：跨 session 回顧 docs/90-agent/records/2026-11.md#x-2026-11-06。使用者 2026-11-06 裁定全部先記成 TODO，之後交給判官分析並一起討論，不直接套用。

7ca77e38 的回顧發現 brain 停在自己背景跑的 suite 上，直到 await 逾時，最久一小時；同日三次 build close 與兩次 verify 都卡過。程式修正 e7ad5a323（0.159.1）已存在，但只在分支 claude/bold-clarke-b6690a，main 的 skills/fankeel-build/SKILL.md 仍叫 brain 用 run_in_background 跑 suite 且沒有阻塞等待。涉及 scripts/suite.js、hooks/agent-end.js、scripts/await.js 與 build skill。

要做成：判官確認該分支是否仍適用、與 main 是否衝突，再決定併回或重做；完成條件是 brain 不再停在背景 suite 上。

判決（2026-11-06）：docs/90-agent/judgements/2026-11-06-retro-all-decision-todos.md，處置照該紀錄的比較表。

## 完成紀錄

在 main 重做 suite.js --wait，build close 改在前景等 suite 結果，不再停在背景 suite 上；沒有併回舊分支。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-98589126-2)

- commit d43e5f106
- commit b421ce183
- commit 3b9f3d070
