# Plan：TODO 全表盤點

docs/90-agent/plans/2026-11-09-todo-patrol.md — 6 tasks

1. cards/ 由寫卡片的人宣告忽略 — lib/taskcard.js, .fankeel/.gitignore, tests/taskcard-ignore.test.js
2. commit.js 在有 active 條目時帶 trailer — scripts/commit.js, tests/commit-trailer.test.js
3. land 與任務卡改用 task-<started> 這個鍵 — scripts/land.js, lib/taskcard.js, skills/fankeel-land/SKILL.md, tests/land.test.js, tests/taskcard.test.js
4. brief 測試一律量參考根，fit 壓進上限 — lib/render.js, tests/brief.test.js, tests/brief-task-cut.test.js
5. 手機細節按鈕的 click 測試 — tests/mobile-dom.js, tests/fixtures/mobile-station.js, tests/station-mobile-gate-detail.test.js
6. 量 statusline 的 current_usage 是快照還是累計（Dispatch: user，最後）— docs/90-agent/reports/2026-11-08-hook-usage-payload.md, docs/90-agent/reference/sources.md

constraints: 12 lines, from map.md
lint: fankeel ledger — lint: clean
reviewer: 1 gap, fixed（Task 3 補上測試標題改名）

從 do now 拿掉兩條，留在 Ready：

- 跨機搬移手冊：三種去向之一要靠 `migrate.js pack`，腳本不存在，無法照實寫。
- verify 變異者用 worktree：需要設計決定（有依賴的專案 worktree 內沒有 `node_modules`、isolation 的基準 sha、未 commit 的 worktree 誰清）。

未確認：reviewer 沒有重量 brief 大小，`TASK_FLOOR` 從 400 降到 300 是否足夠，要到 Task 4 跑測試才知道。

```json gate
{
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 全表盤點，核准這 6 個任務開工嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Build (Recommended)",
          "description": "核准計畫開工：5 個實作者任務，最後量 current_usage 由你親手做。跨機搬移手冊和 verify worktree 留在 Ready。"
        },
        {
          "label": "Stay in Plan",
          "description": "沒有未決的問題。若要把拿掉的兩條加回或改任務範圍，說明後我重寫計畫。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，計畫留在 docs/90-agent/plans。next 會設成：核准 2026-11-09-todo-patrol 後進 build。"
        }
      ]
    }
  ]
}
```
