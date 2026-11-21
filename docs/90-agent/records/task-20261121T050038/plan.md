docs/90-agent/plans/2026-11-21-todo-patrol-2-index.md — 6 組，還沒做的 task 共 14 個

# Plan：TODO 全表盤點（第二輪）

build order: D, M, N at once; I after D; F after D, I and N; G after F.

M scripts-fix（新，2 tasks）
1. tabCounts 在兩組以上時讀總計 — hooks/pane-svg.ts, tests/pane-svg-groups.test.js
2. planNamedIn 也讀後面的 `<path>.md — <n> tasks` 行 — lib/stages.js, tests/plan-named-in.test.js

N close-out（新，3 tasks）
1. 註解與停止訊息改講現在的頁名 — lib/station.js:1180-1185, station-ui/src/lib/phoneWhy.ts, docs/90-agent/todo/station-115.md
2. 路由測試鎖住手機經 peer 回答 gate，關三條已做完的條目 — tests/peers-forward-gate.test.js, docs/90-agent/todo/station-111.md, station-ui-14.md, station-ui-15.md
3. 報告寫法留 custom：判決檔補記、只提交 prose.style 一行 — docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md, .fankeel/profile.json, docs/90-agent/todo/prose-1.md

沿用上一輪（照 ledger 接著做）
- D shell-cleanup 0/3 — 工作頁清掉控制、舊 quota 網址、刪舊頁與 LEGACY
- I dead-code 0/3 — 刪 Projects.css、Sessions.css 與只有測試在用的 export
- F bundle-render 1/3 — Task 1 重建 bundle 比位元組、Task 3 重拍 /m 305 與 412 寬和 28888
- G scripts 2/3 — Task 3 是 `Dispatch: user`（Desktop 按遠端 chip），照交棒規則進收工清單

constraints: 8 lines, from map.md
lint: fankeel ledger — lint: clean（index 與 M、N 兩組）
reviewer: 4 gaps, fixed

found:
- 「render 判定｜算到別人 commit」已由隔壁 session 在 3c46cb566 修好、166874995 關檔；M 組的 Task 3 拿掉，Coverage 標 struck — no TODO needed, closed as task-5
- `station-ui/src/lib/review.ts:84` 仍寫「舊 Sessions 比較」，survey 說已沒有是錯的；N 組 Task 1 把「station 註解｜講舊頁名」縮成剩這一處、不關 — tracked in station-115
- 「檔案頁語法色｜深色看不清」與「Pane｜Desktop 實機沒點過」放不進 N 組的 FILE_CAP，index 排進收工清單 — tracked in station-ui-17

隔壁 fa35a5b7 的檔（scripts/tune.js、tests/tune-queue-page.test.js、tests/task-render-gate.test.js）沒有一組會改。intends：none。

```json gate
{
  "plain": {
    "done": "我寫了第二輪的 index，新寫 M、N 兩組計畫，D、I、F、G 沿用上一輪，lint 全部乾淨，兩個 reviewer 找到的 4 處都改好了。",
    "result": "還沒做的 task 共 14 個；render 判定那條隔壁已經修好，所以 M 組只剩 2 個 task。",
    "decide": "要不要照這份計畫交棒進 build，以及核准計畫裡列出的 12 個刪檔。",
    "risk": "D、I 組是上一輪寫的，行號可能已經移動；遠端 chip 你沒回答，所以 Desktop 按遠端 chip 那一項會進收工清單，不會在這次做。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 全表盤點，照這份計畫進 build 嗎？",
      "options": [
        {"label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "核准 6 組、14 個 task，之後一路走 Recommended 不再問；一併核准刪除：station-ui/src/components/Sessions.tsx、station-ui/src/components/Sessions.test.tsx、station-ui/src/components/Projects.tsx、station-ui/src/components/Projects.test.tsx、station-ui/src/components/Project.tsx、station-ui/src/components/Project.test.tsx、station-ui/src/components/List.tsx、station-ui/src/components/List.test.tsx、station-ui/src/components/List.css、station-ui/src/components/Projects.css、station-ui/src/components/Sessions.css、docs/90-agent/plans/2026-11-19-station-redesign-l-bundle.md。"},
        {"label": "Go to Build — 每站照問", "description": "核准同一份計畫與同一批刪檔，但 build、verify、land 的關卡都照常停下來問你。"},
        {"label": "Stay in Plan", "description": "留在 plan，改某一組的切法或把某條延到下次。"},
        {"label": "暫停 Plan", "description": "先停在這裡；next 設成「plan 已寫好，從交棒關卡接著問」。"}
      ],
      "multiSelect": false
    }
  ],
  "next": "plan 已寫好，從交棒關卡接著問"
}
```
