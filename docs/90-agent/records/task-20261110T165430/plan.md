# plan — 架構圖精緻化第 1 項：類別圖示出處與授權聲明

docs/90-agent/plans/2026-11-11-board-glyph-notice.md — 1 task

1. NOTICE.md 與類別圖示出處 — NOTICE.md, lib/board-look.js:8-9, tests/notice.test.js

constraints: 6 lines, from package.json, lib/board-look.js, tests/station-jsqr-served.test.js, assets/station/vendor/PELE-LICENSE, profile commit.format
lint: fankeel ledger — lint: clean
reviewer: 1 gap, fixed（NOTICE.md 是新檔，Files 行寫清楚由這個 task 新建）

Lucide 授權原文是 2026-11-11 從 https://raw.githubusercontent.com/lucide-icons/lucide/main/LICENSE 下載的 43 行，原樣抄進 plan。其餘 11 項在 Coverage 標 struck，各自另開任務。

```json gate
{
  "plain": {
    "done": "我寫了 1 個 task 的 plan，lint 是 clean，再派一個 reviewer 審過，它找到的 1 個問題已修進 plan。",
    "result": "build 會在 repo 根目錄新增 NOTICE.md，原樣收錄 Lucide 的 ISC 授權與 Feather 的 MIT 授權，列出 9 個用到 Lucide 圖示的檔；board-look.js 註明每個類別圖示的來源；新測試 tests/notice.test.js 確認之後再有檔提到 Lucide 時，NOTICE.md 也列了它。",
    "decide": "要不要照這份 plan 開始 build。",
    "risk": "ui、service、store 三個圖示只是接近 Lucide 的 monitor、server、database，沒人逐字比過，所以註解寫「drawn after」並一併列入聲明；NOTICE.md 放根目錄，docs 健康檢查會不會把它當未宣告的頁，要等 build 跑完 test:fast 才知道。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : 架構圖精緻化第 1 項，照這份 1 個 task 的 plan 開工？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Build (Recommended)",
          "description": "核准 plan 並開始 build：新增 NOTICE.md、改 board-look.js 的註解、加 tests/notice.test.js，三個檔一起 commit。"
        },
        {
          "label": "Stay in Plan",
          "description": "沒有還開著的決定；要改 plan（例如把 ui、service、store 改成重畫而不是列入聲明）就留在 plan 重寫 Task 1。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡；next 設為「plan 已寫好待核准：docs/90-agent/plans/2026-11-11-board-glyph-notice.md」。"
        }
      ]
    }
  ],
  "next": "照 plan 開始 build，Task 1 由 build 站 agent 執行。"
}
```
