# Plan — TODO 全表盤點

docs/90-agent/plans/2026-11-21-todo-patrol-index.md — 11 組、28 tasks

A pane-replay 3 · B server-guard 3 · C mobile-session 3 · D shell-cleanup 3 · E settings-text 2 · F bundle-render 3 · G scripts 3 · H docs 2 · I dead-code 3 · J away-guard 1 · K syntax-colour 2

build order: A、B、D、E、H、K 同時；C 等 B；I 等 D；F 等 C、D、E、I、K；G 等 A、F、H；J 等 G。

lint: 11 份與索引都 clean
reviewer: 11 份各審一次，缺口都已補（K 的 station-ui-17 改由 F 拍完深色 diff 截圖後關）

found:
- hooks/pane-svg.ts 的 tabCounts 在 A 改成多組進度後沒人改 — pane-32
- lib/station.js:1182、lib/serve.js:51、review.ts、phoneWhy.ts 還在講舊頁面 — station-115

```json gate
{
  "plain": {
    "done": "我把 22 條可以現在做的 TODO 分成 11 組、28 個 task 寫成計畫，每組派 1 個 opus 寫、1 個 sonnet 審。",
    "result": "11 份計畫和索引的 lint 都乾淨，審查找到的缺口都補了；另外開了 pane-32、station-115 兩條新 TODO。",
    "decide": "你要決定是否交棒讓 build 起一路走 Recommended，以及要不要拿掉一個誤建的空 commit。",
    "risk": "K 的深色語法色要等 F 重建 bundle 才拍得到截圖，所以 K 寫完時還沒看過畫面；計畫裡會刪 14 個檔。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 全表盤點，照這 28 個 task 開工嗎？",
      "options": [
        {"label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "同意後會刪：Sessions、Projects、Project、List 四頁的 tsx、css、test，以及 k-ready、l-bundle 兩份舊計畫。"},
        {"label": "Go to Build — 每站照問", "description": "照同一份計畫開工，但 build、verify、land 每一關都停下來問你。"},
        {"label": "Stay in Plan", "description": "先改某一組的範圍或順序，再往下走。"},
        {"label": "暫停 Plan", "description": "計畫留在 plans 目錄，next 設成「從 build 開始，照索引的 build order」。"}
      ],
      "multiSelect": false
    },
    {
      "header": "空 commit",
      "question": "F 的 planner 誤建了一個空 commit fea737301（沒推），要拿掉嗎？",
      "options": [
        {"label": "拿掉 (Recommended)", "description": "跑 git reset --soft HEAD~1；檔案不動，只是那個空 commit 不見。"},
        {"label": "留著", "description": "不動它，之後跟這次的 commit 一起留在歷史裡。"},
        {"label": "之後再說", "description": "先不處理，land 時再問。"}
      ],
      "multiSelect": false
    }
  ]
}
```
