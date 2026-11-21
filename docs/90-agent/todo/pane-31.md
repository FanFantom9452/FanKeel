---
label: pane
title: Pane｜多組 build 沒進度花費
description: 現在：多組 plan 的 build 在 Pane 看不到進度，也沒有每個任務的時間與花費。缺什麼：整體進度條、每組/任務一列（時間、token、錢）、總計列。不補會怎樣：長 build 只能問「現在呢」才知道跑到哪、花多少。
state: done
done:
  at: 2026-11-21
  sha: 73764e8091
  disposition: done
  session: feff56b7-4bed-4cdb-9176-2857e1ecd490
---

Source: user request on 2026-11-20 during task-20261119T031644 (station redesign, 16 group plans, 39 tasks).

Why it is empty today:
- `planOf` (hooks/pane.ts:315) walks `entry.claims` and keeps only `.md` claims. It then looks for `.fankeel/build/<name>/progress.md` (hooks/pane.ts:321).
- An index plus N group plans, each with its own ledger, is not merged.
- The plan files here are untracked, so the claims hold only source files and the Pane gets no plan.

What exists to build on:
- `ledger.js show --plan <group plan>` already prints `done X of Y` per group.
- The cost card is `spendBlock` (hooks/pane-status.ts:733), which sums agent USD (:736).
- Agent spend is read from the transcript by `agentSpend` (hooks/pane.ts:488).
- Plan task rows already get `spendLabel` (hooks/pane-status.ts:458).
- No run-file field names the plan group. `agent-<id>.meta.json` holds only agentType, description and parentAgentId (hooks/pane-agents.ts:3). The group has to be parsed from the description title (hooks/pane-agents.ts:22 `TITLED`) or written into the meta.

What it should become, sketched by the user:
```
build ██████░░ 15 / 39
a-data 2/2 ✓ 41m 1.2M tok $3.10
...
總計 6h40m 21M tok $58
```

Related entries:
- build 報告檔名｜平行組互蓋 (build-20)
- Pane 花費卡｜Subagent 改名 (pane-23)
- Pane｜monitor、workflow 沒列 (pane-18)

完成條件：一個 index + 多組 plan 的 build 在 Pane 顯示整體 done X of Y 進度條、每組一列含經過時間/token/美元、與總計列；plan 檔未追蹤時仍找得到；有 pane-status 測試覆蓋。
