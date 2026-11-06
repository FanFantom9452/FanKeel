---
label: leave
title: active 被釋放要留一行紀錄
description: session 仍 active 就被釋放，或 brain 沒交接就返回時，在月紀錄或 station 留一行（站、最後 gate、stopped）
state: done
link: hooks/leave.js
stamp: 2026-11-06
done:
  at: 2026-11-07
  sha: 54ca2473d
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

來源：docs/90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md。hooks/leave.js:89 釋放 session 時只寫 ended；hooks/agent-end.js:46 在 brain 沒交接就返回時也不留痕，任務就這樣默默結束，事後不知道停在哪。

要做：兩處在上述情況各留一行，內容為所在站、最後一道 gate、stopped，寫進月紀錄或 station。

涉及檔案：hooks/leave.js、hooks/agent-end.js。

完成條件：active 時被釋放與無交接返回，各留下一行紀錄；各有測試。

## 完成紀錄

active 被釋放與 brain 沒交接就返回都留一行紀錄. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit bb14f249d
- commit 54ca2473d
