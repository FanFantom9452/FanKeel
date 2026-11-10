# plan — 架構圖精緻化第 2 項：標題換行不變副標

docs/90-agent/plans/2026-11-11-board-title-wrap.md — 1 task

1. 續行留在標題、副標跟節點字色 — lib/diagram/wrap.js:59-72, lib/chartroom/geometry/scene.js:29-33, lib/chartroom/geometry/shapes.js, tests/board-title-wrap.test.js

constraints: 8 lines, from package.json, lib/chartroom/README.md, tests/chartroom-vendor.test.js, tests/diagram-wrap.test.js, lib/chartroom/geometry/measure.js, profile commit.format
lint: fankeel ledger — lint: clean
reviewer: clean

```json gate
{
  "plain": {
    "done": "我寫了 1 個 task 的 plan，lint 是 clean，再派一個 reviewer 審過，它回 clean。",
    "result": "build 會讓自動換行的長標題每一行都用標題的大小畫，作者手寫的第二行仍是副標；節點有自己的字色時，副標用那個顏色、淡一點。新測試 tests/board-title-wrap.test.js 守住這三件事。",
    "decide": "要不要照這份 plan 開始 build。",
    "risk": "在站台或 gate 頁的瀏覽器裡改名後重畫，不經過換行那一步，那張圖仍是舊樣子；reviewer 只讀了程式，沒有跑測試。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : 架構圖精緻化第 2 項，照這份 1 個 task 的 plan 開工？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Build (Recommended)",
          "description": "核准 plan 並開始 build：改 wrap.js、scene.js、shapes.js 三個檔，加 tests/board-title-wrap.test.js，一起 commit。"
        },
        {
          "label": "Stay in Plan",
          "description": "沒有還開著的決定；要改副標的淡度（現在是 0.75）或範圍就留在 plan。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡；next 設為「plan 已寫好待核准：docs/90-agent/plans/2026-11-11-board-title-wrap.md」。"
        }
      ]
    }
  ],
  "next": "照 plan 開始 build，Task 1 由 build 站 agent 派 implementer（sonnet）執行。"
}
```
