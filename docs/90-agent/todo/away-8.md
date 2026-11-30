---
label: away
title: 退回 build 的 gate 無預答
description: verify 離開後被退回 build，awayAnswers 只預答這站起每一站，回頭再進的站沒有答案
state: done
done:
  at: 2026-11-11
  sha: 498a3459b
  disposition: done
  session: 2624ae72-988f-4968-b5cb-ea36a0771433
---

來源同上判決第四節 B。lib/registry.js:857-861 awayAnswers 只取 route.slice(indexOf(stage))，在 verify 離開就不替 build 寫答案。
會失敗的測試，放 tests/task-away.test.js：步驟 start --route plan,build,verify,land、stage build、stage verify、away、stage build，在 build-2.md 寫一道合法的 `Build -> Verify` gate 後問它；斷言 allow，答案 Go to Verify (Recommended)；今天的結果（推論，未跑）deny HOLD。
要決定的事：「這站起每一站」要不要包含回頭會再進的站。
完成條件：決定寫進 2026-11-05-away-entrance.md（docs/03-decisions/2026-11-05-away-entrance.md），測試照決定鎖住。

## 驗收證據

2026-11-30 實跑輸出（away-8.txt，35 行）：

```text
$ node --test tests/task-away.test.js
TAP version 13
# Subtest: away with no stage pre-answers every stage on the route, and marks leaving
ok 1 - away with no stage pre-answers every stage on the route, and marks leaving
  ---
  duration_ms: 695.4811
  type: 'test'
  ...
# Subtest: away with stages takes preanswer's syntax, and refuses a stage off the route
ok 2 - away with stages takes preanswer's syntax, and refuses a stage off the route
  ---
  duration_ms: 760.1441
  type: 'test'
  ...
# Subtest: every stage entry prints the away rule with this task script and session
ok 3 - every stage entry prints the away rule with this task script and session
  ---
  duration_ms: 573.8892
  type: 'test'
  ...
# Subtest: task and down clear leavingAt and stopped with the pre-answer
ok 4 - task and down clear leavingAt and stopped with the pre-answer
  ---
  duration_ms: 1380.5461
  type: 'test'
  ...
1..4
# tests 4
# suites 0
# pass 4
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 3515.7356
```

## 完成紀錄

使用者決定包含：task.js away 預答路線上每一站，退回後再進的站也有答案，決定寫進 away-entrance 決定頁。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-10-2624ae72)

- commit 498a3459b
- commit 92c346c63
