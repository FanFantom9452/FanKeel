---
label: mobile
title: 範圍面板｜點擊間距 2px
description: 現在：/m 範圍面板（m-scope-sheet）的搜尋輸入 `.m-own`（`station-ui/src/components/Mobile.css:47`）與相鄰 a.m-btn 只隔 2px。缺什麼：設計規則要求點擊目標至少相隔 8px。不補會怎樣：手機上容易點錯，render 審查每次都報同一個 finding。
state: done
done:
  at: 2026-11-25
  sha: d2a8f95b8
  disposition: done
  session: 12404e2d-af65-4f62-8036-d871bcdae8e1
---

來源：verify render review, task-20261121T201432, station-ui/src/components/Mobile.css:47（0.252.0, 146991d1d）
要做成：把範圍面板內 .m-own 與相鄰 a.m-btn 的間距加到至少 8px。
完成條件：412×900 下範圍面板的點擊目標相隔至少 8px，並由 station-ui/src/components/MobileCss.test.tsx 的測試守住。

## 驗收證據

2026-11-30 實跑輸出（mobile-1.txt，9 行）：

```text
$ cd station-ui && npx vitest run src/components/MobileCss.test.tsx

 RUN  v5.1.0 F:/ymlab/fankeel/.claude/worktrees/agent-adf40d7c4b6cc87dd/station-ui


 Test Files  1 passed (1)
      Tests  30 passed (30)
   Start at  01:19:32
   Duration  1.25s (environment 76%, setup 18%, transform 3%, tests 2%, import 1%)
```

## 完成紀錄

範圍面板點擊間距加大，CSS 測試釘住. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-25-12404e2d)

- commit d2a8f95b8
- commit 2f7e28429
