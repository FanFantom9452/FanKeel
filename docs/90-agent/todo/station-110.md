---
label: station
title: 派工分頁｜完成 agent 算在跑
description: 現在：`lib/replay.js:248` 的 stepsOf 只在最後一行是沒有 tool_use 的 assistant 才算 agent 完成，但每個 subagent 都以 SubagentHandback 收尾、最後一行是它的 tool_result，所以 open 一直是 true，`lib/detail.js:1051` statesOf 把全部 agent 讀成 running（派工分頁寫「156 個 agent · 156 個在跑」）。 缺什麼：已回覆的最後一個 SubagentHandback 沒被讀成完成。 不補會怎樣：session 進行中派工分頁的在跑數永遠等於 agent 總數，看不出誰真的還在跑。
state: done
done:
  at: 2026-11-21
  sha: 0cd5c54832
  disposition: done
  session: feff56b7-4bed-4cdb-9176-2857e1ecd490
---

來源：build 階段, task-20261119T031644, `lib/replay.js:248-249`（例：subagents/agent-a034dec0059a14e1b.jsonl）
要做成：stepsOf 把已有 tool_result 的最後一個 SubagentHandback 讀成完成（open=false），加 node 測試，並把 `lib/detail.js` 的 VERSION（現為 12）加一，因為快取的 detail 還帶舊的 open。
完成條件：agent 全部回報完的 session，在工作頁派工分頁顯示 0 個在跑；新測試覆蓋此情況。
