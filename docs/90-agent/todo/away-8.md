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

## 完成紀錄

使用者決定包含：task.js away 預答路線上每一站，退回後再進的站也有答案，決定寫進 away-entrance 決定頁。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-10-2624ae72)

- commit 498a3459b
- commit 92c346c63
