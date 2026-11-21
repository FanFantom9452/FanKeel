# Plan：TODO 全表盤點（第三輪）

docs/90-agent/plans/2026-11-21-todo-patrol-3-index.md — 3 組，6 個 task 要跑（O 2、I 3、F 1）

1. O Task 1 bucket 可以指單一檔 — lib/docs.js, tests/docs-single-file-bucket.test.js, docs/90-agent/reference/documents.md
2. O Task 2 review.ts 註解不講舊頁 — station-ui/src/lib/review.ts
3. I Task 1 TODO 面板樣式搬家、刪兩個舊 CSS — TodoPanel.css, TodoPanel.tsx, PageTaps.test.ts
4. I Task 2 Mobile.tsx、sessions.ts 拿掉未用 export — Mobile.tsx, sessions.ts, station.md:150-680
5. I Task 3 spend.ts 拿掉未用 export — spend.ts, station.md:250-1260
6. F Task 3 重建 bundle、拍 /m 305/412 與 28888、關檔 — assets/station-v2/, .fankeel/render.json

build order: O → I → F

constraints: 7 lines (O), from map.md, CLAUDE.md, package.json
lint: fankeel ledger — lint: clean（四份都是）
reviewer: 3 gaps, 2 fixed — F 的 Coverage 補上檔案頁語法色那一列；I 的 station.md 行號從 1154 改成 633（Task 2）與 1086（Task 3）。第三條（新檔寫 `Modify:` 不寫 `Create:`）不改，因為 plan 技能規定新檔就寫 `Modify:`。
intends: none（沒有鄰居碰到這些檔）

```json gate
{
  "plain": {
    "done": "我寫了第三輪的 index 和新的 O 組計畫，I、F 兩組沿用上一輪的計畫，F 組重拍那一步之前補了先重建 bundle 的一段。",
    "result": "要跑 6 個 task，順序是 O、I、F，四份計畫的 lint 都通過，reviewer 找到的兩個缺口已經補上。",
    "decide": "要不要照這份計畫進 build，以及之後的關卡要不要全部交給 Recommended。",
    "risk": "I 組會刪 Projects.css 和 Sessions.css；F 組要重啟 28888 的 station 才能重拍；I 計畫裡 Projects.css 的行號沒有重新對過。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 全表盤點，照這份計畫進 build 嗎？",
      "options": [
        {"label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "核准計畫，之後走 Recommended；刪 station-ui/src/components/Projects.css、station-ui/src/components/Sessions.css"},
        {"label": "Go to Build — 每站照問", "description": "核准同一份計畫和同樣兩個刪檔，但之後每個關卡照常問你。"},
        {"label": "Stay in Plan", "description": "沒有還沒定的事；選這個是要改某個 task 的做法或順序。"},
        {"label": "暫停 Plan", "description": "先停在這裡，next 設成「plan 已寫好，從 Plan→Build 關卡接著問」。"}
      ],
      "multiSelect": false
    }
  ],
  "next": "plan 已寫好，從 Plan→Build 關卡接著問"
}
```
