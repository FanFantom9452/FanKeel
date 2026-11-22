# Build — TODO 全表盤點（第四輪）

- scripts/station.js +13/-1 — station-data.js 在請求帶 gzip 時回 gzip（A1）
- station-ui/src/lib/poll.js、App.tsx、assets/station-v2/app.js — 20 秒 timeout 與 in-flight guard，bundle 重建（A2）
- lib/todo.js、scripts/todo.js、docs/90-agent/reference/todo.md、tests/todo-amend.test.js — 新增 `todo.js amend`（E）；另一次修正拿掉沒人用的 `TIMING_KINDS` 匯出
- docs/90-agent/todo/station-103.md — 用 amend 記下原話，改成等手機版重做 session（C2）

done: A 0 of 2、E 1 of 1、C 1 of 2、B 與 D 沒做。A 兩個 task 已 commit 並過 reviewer，但 ledger 不收，因為 render 審查回 `recapture`（28888 上跑的 station 還是舊程式，沒有 gzip；28889-28891 起不來，hook 擋下啟動）。因此 A 沒記 complete，程式已在 main。
docs-check: clean
task-check: none
listed: none
deferred: B 三條截圖（station-ui-10、-12、-17）要先重啟 28888、起 28889-28891，記到收工清單；D 三個 Desktop 親手點的 task 記到收工清單，條目維持開著。
cache-2 / cache-3 沒關：量到 1 次快取過期造成的重寫（本次 build 自己的 brain，間隔 372 秒，5 分鐘快取已過期），而你的規則是 0 才關。
suite: 7460 pass、3 fail。contract 與 seen 兩個紅燈來自鄰居未追蹤的 docs/90-agent/reference/tiktok-sources.md，不是這輪；source 那個是我們的 `TIMING_KINDS`，已修並 commit，重跑綠。
hands: 1, 2, 3
ruling: amend 的 readFileSync catch 把所有失敗都說成「no entry」，跟 close() 同寫法，照本地做法留下。

reads:
docs/90-agent/plans/2026-11-22-todo-patrol-4-index.md — 組別與建置順序
.fankeel/build/task-20261121T160736/review-2026-11-22-todo-patrol-4-a-phone-poll-2.txt — A 的實作回報
docs/90-agent/todo/cache-2.md — 沒關的條目與條件
docs/90-agent/todo/station-103.md — 已改寫的條目

```json gate
{
  "plain": {
    "done": "我做完 todo.js amend、手機輪詢止血的程式碼，並把「等版面重新設計任務」那條改成等手機版重做；B 的截圖和 D 的 Desktop 實點沒做。",
    "result": "E 完成；A 的 gzip、timeout 與重建 bundle 已 commit，但 render 審查沒過所以 ledger 沒記完成；快取重寫那兩條因量到 1 次過期重寫而保持開著。",
    "decide": "你要決定是先進 Verify，由 verify 重啟 station 後補 render 與截圖，還是回 Build 先重啟 28888 再補。",
    "risk": "gzip 沒有在跑著的 station 上實測，也沒在手機上試；兩個測試紅燈（contract、seen）來自鄰居的未追蹤檔，不是這輪。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，A 的 render 沒過、B 與 D 沒做，要進 Verify 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Verify (Recommended)", "description": "照 Recommended 走：把 A 的 render 缺口、B 的三組截圖與 D 的 Desktop 實點全記進收工清單，進 Verify 驗已 commit 的 amend 與 gzip 程式。" },
        { "label": "Stay in Build", "description": "留在 Build，等你放行重啟 28888 並起 28889-28891 後補 A 的 render 和 B 的截圖。" },
        { "label": "暫停 Build", "description": "停在 build，next 記成：重啟 station 後補 A render 與 B 截圖。" }
      ]
    }
  ],
  "next": "重啟 28888、起 28889-28891 後補 A 的 render 與 B 截圖；D 與 cache 兩條在收工清單。"
}
```
