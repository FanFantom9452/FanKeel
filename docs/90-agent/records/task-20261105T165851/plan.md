# Plan：自有圖引擎 Phase 1

docs/90-agent/plans/2026-11-06-diagram-guarantees.md — 4 tasks

1. 保守字表與長標籤換行 — lib/diagram/measure.js, lib/diagram/wrap.js, tests/diagram-wrap.test.js
2. I1–I6 驗證 — lib/diagram/verify.js, tests/diagram-verify.test.js
3. board.js 接線、兩個 fixture、決定頁 — lib/board.js, docs/03-decisions/2026-11-06-diagram-guarantees.md, docs/99-archive/2026-10-20-chartroom-board-design.md, tests/diagram-board.test.js, tests/fixtures/{long-label,pinned-overlap}.board
4. 真瀏覽器量 SVG 字框與節點相交 — lib/layout.js, docs/02-architecture/layout.md, tests/render-layout.test.js

constraints: 9 lines, from map.md, lib/chartroom/README.md, the vendored geometry and tests/render-layout.test.js
lint: clean（3 groups：1+2 同時、3、4）
reviewer: 8 gaps, fixed — layout.md 一列放進 Task 4；pinned-overlap 的 `a|b` 與 I2／I4 的改動回寫 design 並進 Coverage；Task 3 先跑基準；levelmark.board 補進兩個 Read；Task 2 測試 helper 的斷行語法錯誤修好
dispatch: 4 implementers，全部 opus（architectural 的下限）

```json gate
{"questions":[{"header":"Plan→Build","question":"Plan -> Build | fankeel : 照這四個任務開工？","options":[{"label":"Go to Build (Recommended)","description":"接受 docs/90-agent/plans/2026-11-06-diagram-guarantees.md 的 4 個任務：measure／wrap 與 verify 先同時做，再接 board.js，最後真 Chrome 量測；4 個 opus implementer，各自跑自己的測試。"},{"label":"Stay in Plan","description":"沒有待決的問題；若你要改任務切法或 dispatch 模型，選這個說。"},{"label":"暫停","description":"next 設為：plan 已過 lint 與 reviewer，等你決定進 build。"}],"multiSelect":false}]}
```
