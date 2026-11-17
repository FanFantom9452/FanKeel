---
label: await
title: await busy｜自己寫檔也算忙
description: 現在：30 分鐘到時只要任一 activity 檔動過就回 busy，站 agent 自己的 transcript 也算 缺什麼：busy 只看子 agent 的檔，或訊息不再說「its subagents are still writing」 不補會怎樣：站 agent 自己卡在迴圈寫檔時永遠回 busy、不寫 failed 檔，主控收不到失敗
state: done
link: lib/handoff.js
done:
  at: 2026-11-18
  sha: e88578685
  disposition: done
  session: 857d9661-8e92-4a05-a400-e6303b65d18e
---

來源：task-20261116T202620 verify 的 reviewer（docs/90-agent/records/task-20261116T202620/verify.md）。lib/handoff.js awaitHandoff 的 hard timer 用 files() 的 mtime 快照判 busy，files() 是 lib/usage.js agentFiles，包含站 agent 自己的 agent-<id>.jsonl；scripts/await.js lineFor('busy') 卻說 its subagents are still writing。修法二選一：快照排除 o.agentId 自己的檔，或改訊息。
完成條件：一個測試讓只有站 agent 自己的 transcript 在動、等滿 --timeout，印 timeout 並寫 -failed.md（或照選定的修法印改過的訊息），現在會失敗、改完會通過。

## 完成紀錄

busy 判斷不再把 agent 自己寫的檔算成忙碌。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-857d9661)

- commit 411e52853
- commit e88578685
