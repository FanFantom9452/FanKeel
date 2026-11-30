---
label: pane
title: Pane 計數｜卡住的算 running
description: 現在：Pane 顯示 191 running，實際只有 1–2 個在跑。缺什麼：沒記到結束的 agent 永遠算 running。不補會怎樣：看不出哪些 agent 真的還在做、哪些早就沒回來。
state: done
done:
  at: 2026-11-18
  sha: 1e2cec6d8
  disposition: done
  session: 857d9661-8e92-4a05-a400-e6303b65d18e
---

來源：2026-11-17 在「TODO 全表盤點」這個 task 中，使用者看到 Pane 顯示「Agents 362 · 191 running · 171 done」，但 ListAgents 只顯示一個 brain 在跑。

原因：hooks/pane-status.ts:551 把 n.end === null 的 agent 算成 running，done 是 total − running（第 559 行）。Claude Code 只有時候才會寫下 agent 的結束（hooks/pane-agents.ts 檔頭第 7-11 行說明）；否則結束時間要從 .fankeel/build/agents-<session>.json 經 lib/agentends.js 取得。沒記到結束的 agent，它那一列（第 553 行）的分鐘數會一直長。

要變成什麼：running 只計真正還活著的 agent，用「太久沒回報」的過期門檻，或在能設 end 的地方做存活檢查。每個 agent 那一列顯示已跑多久，很久沒回報的 agent 用不同標記區分。

修法（判決 docs/90-agent/judgements/2026-11-17-six-fixes-design.md，第 1 項 b）：
- 病因是 lib/agentends.js:17 的 KEEP = 200：A 派了 362 個 agent，至少 162 個已結束的被擠出名單，又被算回 running。拿掉這個上限或改成依時間淘汰。
- end 為 null、而且自己和所有子孫的 transcript 都超過門檻沒寫入的，標成「沒動靜」，不算 running。Pane 已經有每個檔的修改時間（hooks/pane.ts:465），不要每 250 毫秒讀 transcript 尾巴。
- 門檻沿用 lib/handoff.js:879 的 11 分鐘（BUSY_MS），不要用 10 分鐘，也不要再造第三個數字。
- 檔案：lib/agentends.js、hooks/pane-agents.ts、hooks/pane.ts、hooks/pane-status.ts、tests/pane-status.test.js、tests/pane-agents.test.js。不碰 station-ui（station 的數字走 lib/usage.js:278，是另一套）。

完成條件：測試涵蓋超過 200 筆結束紀錄和過期 end-null 兩種情況；這兩種 agent 都不算 running，Pane 的 running 數和真正活著的 agent 一致。

## 驗收證據

2026-11-30 實跑輸出（pane-26.txt，613 行，末 40 行）：

```text
  ...
# Subtest: an agent with no stop whose transcript went quiet STALL_MS ago is stalled; one still writing under it keeps it running
ok 20 - an agent with no stop whose transcript went quiet STALL_MS ago is stalled; one still writing under it keeps it running
  ---
  duration_ms: 0.2258
  type: 'test'
  ...
# Subtest: a stopped agent is never stalled, and a quiet parent whose every child stopped is, however recently they stopped
ok 21 - a stopped agent is never stalled, and a quiet parent whose every child stopped is, however recently they stopped
  ---
  duration_ms: 0.1731
  type: 'test'
  ...
# Subtest: workflowNode is stalled while it runs and every open agent under it is stalled
ok 22 - workflowNode is stalled while it runs and every open agent under it is stalled
  ---
  duration_ms: 0.2969
  type: 'test'
  ...
# Subtest: agentUnsent: a final text after a refused SubagentHandback, none through, is unsent
ok 23 - agentUnsent: a final text after a refused SubagentHandback, none through, is unsent
  ---
  duration_ms: 0.507
  type: 'test'
  ...
# Subtest: agentTree: an unsent agent is open and, quiet STALL_MS, stalled, even with a stop recorded
ok 24 - agentTree: an unsent agent is open and, quiet STALL_MS, stalled, even with a stop recorded
  ---
  duration_ms: 0.1802
  type: 'test'
  ...
1..24
# tests 24
# suites 0
# pass 24
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 129.2356
```

## 完成紀錄

停住的 agent 不再算成在跑，結束紀錄改依時間淘汰。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-857d9661)

- commit 1e2cec6d8
- commit 68e171a25
- commit 1b88a3ff7
