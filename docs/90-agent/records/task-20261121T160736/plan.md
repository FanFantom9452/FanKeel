# Plan — TODO 全表盤點（第四輪）

docs/90-agent/plans/2026-11-22-todo-patrol-4-index.md — 5 groups, 11 tasks

A phone-poll（A、E 先同時跑）
1. station-data.js 依 Accept-Encoding 回 gzip — scripts/station.js:749-759, tests/station-data-gzip.test.js
2. 輪詢加 in-flight guard 和 20 秒 timeout，重建 bundle — station-ui/src/lib/poll.js, station-ui/src/App.tsx, assets/station-v2/app.js

E todo-amend
1. `todo.js amend`：改還開著的條目，加帶日期的段落 — lib/todo.js, scripts/todo.js, docs/90-agent/reference/todo.md, tests/todo-amend.test.js

B render（A 之後）
1. 拍 /m 離開列 305 與 412 寬，關 station-ui-10 — docs/90-agent/todo/station-ui-10.md
2. 重拍 28888 仍存在的列，證明 Projects、Sessions 頁已移除，關 station-ui-12 — docs/90-agent/todo/station-ui-12.md
3. 拍檔案頁深淺主題程式碼，關 station-ui-17 — docs/90-agent/todo/station-ui-17.md

C todo-close（E 之後）
1. 數過期快取造成的重寫，關 cache-2 與 cache-3 — docs/90-agent/todo/cache-2.md, docs/90-agent/todo/cache-3.md
2. station-103 用 amend 記下原話與三個可重現步驟，改等手機版重做 — docs/90-agent/todo/station-103.md

D desktop-hands（最後，你親手點）
1. Pane 實機第 1-7 步，關 pane-21，封存 l-bundle — docs/90-agent/plans/2026-11-19-station-redesign-l-bundle.md, -l-bundle-notes.md
2. 遠端 chip 第 8、9 步，users.md 補一句，關 pane-30 — docs/02-architecture/users.md
3. 封存 k-ready，關 station-ui-21 — docs/90-agent/plans/2026-11-19-station-redesign-k-ready.md, -k-ready-notes.md

constraints: 10 lines in A（每組各自從 CLAUDE.md、package.json 與測試產生）
lint: index 與 5 組都是 fankeel ledger — lint: clean
reviewer: 5 個 reviewer；A、E clean；B 3 gaps、C 4 gaps、D 7 gaps 與 E 審查指出的 C 1 gap 都已修
neighbours: A 的 6 個路徑 intends 與鄰居比對：none。手機版重做 session 已收到通知，會避開 scripts/station.js 的送出段、App.tsx 的 useStation、poll.js
Delete: 計畫裡沒有任何 Delete: 路徑；封存用 git mv，不是刪除
plan 站你答的兩題：cache 兩條只數快取過期造成的重寫，量到 0 就都關；`todo.js amend` 加成 E 組（功能，版本升 minor）

```json gate
{
  "plain": {
    "done": "我把這輪盤點寫成 5 組、11 個 task 的計畫，派 5 個 reviewer 檢查過，缺口都修好了。",
    "result": "A 修手機點進 session 卡在讀取中的問題，E 新增 todo.js amend，B 補拍三組截圖，C 關掉 cache 兩條並改寫版面重設計那條，D 是你在 Desktop 親手點的三個 task。",
    "decide": "你要決定照這份計畫進 build，以及之後的站要交棒給我照 Recommended 走，還是每站照問。",
    "risk": "gzip 修法沒有透過手機 tailnet 實測，build 完要你在手機上重開一次；B 的截圖要起 28888 到 28891 的 station，hook 擋下時會延到 land；D 要你用 --debug 開 Desktop。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 全表盤點，照這份計畫開始 build 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "照 5 組 11 個 task 開工：A、E 先跑，B 跟在 A 後，C 跟在 E 後，D 留到最後；之後每站都走 Recommended，D 的親手點記到收工清單。不刪任何檔。" },
        { "label": "Go to Build — 每站照問", "description": "照同一份計畫開工，但每一站結束時都停下來問你；D 到時候會等你在 Desktop 點完再收尾。" },
        { "label": "Stay in Plan", "description": "沒有還沒決定的事；留下來就是改某一組的做法或拿掉某一條。" },
        { "label": "暫停 Plan", "description": "停在 plan，next 記成：照 2026-11-22-todo-patrol-4-index.md 開 build，A、E 先跑。" }
      ]
    }
  ]
}
```
