# Verify — TODO 全表盤點（第四輪）

結論：已 commit 的 gzip、輪詢 guard 與 timeout、重建的 bundle、`todo.js amend` 和 「station 等版面重新設計任務」那條的改寫都成立；兩個紅燈來自鄰居未追蹤的檔案，不是這輪。真實 station 上的畫面檢查這次做不到，所以沒有宣稱。

```
$ node --test tests/station-data-gzip.test.js tests/station-v2-poll.test.js tests/todo-amend.test.js
ℹ tests 15 / ℹ pass 15 / ℹ fail 0
```

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session c0bc1ec9-0efd-4385-8da6-8895efbb1cfd --fast
suite: 7461 pass, 2 fail @ d78d04b6 — still red: tests/contract.test.js, tests/seen.test.js
```

```
$ node --test tests/contract.test.js tests/seen.test.js
✖ every fact of the four TikTok rows is on seen.md, and tiktok-sources.md is gone
AssertionError: docs/README.md does not say "Thirty-nine pages"; docs/ holds 39 ... tiktok-sources.md
(git status: ?? docs/90-agent/reference/tiktok-sources.md — 鄰居的未追蹤檔)
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
152 cited with no quote（既有，不是這輪）；沒有指向 todo.md、amend、poll.js 的新失效
```

- /station/station-data.js 帶 gzip 時回 gzip，解壓後與不壓的回應逐位元組相同；不帶時照舊 — held（tests/station-data-gzip.test.js:61-78，走真的 serve 路徑；scripts/station.js 的 gzip 失敗會退回純文字）
- 輪詢 in-flight guard 與 20 秒 timeout — held（poll.js 的 `readOnce`、`guarded`；測試用永遠不回的 fetch，驗的是 readOnce 自己的計時與 abort）
- 重建的 bundle — held，但只到「含有 HEAD 的邏輯」：assets/station-v2/app.js 有 AbortController、`guarded` 的忙碌旗標、2e4，且 useStation 呼叫它。我沒有重新建置來比對逐位元組相同。
- `todo.js amend` 與用在 station-103 — held（tests/todo-amend.test.js 通過；station-103.md 已有使用者原話、`timing: after: 手機版重做 …`、`stamp: 2026-11-22`）
- 真實 station 上的渲染檢查 — 沒做：28888 跑的是舊程式，28889-28891 起不來；沒有 `.fankeel/render.json` 的渲染結果可引用。這不是通過。
- A 的 ledger 兩個 task 仍未記 complete，B 的截圖與 D 的 Desktop 實點仍在收工清單，cache-2/cache-3 仍開著。
- docs: docs/90-agent/reference/station.md:110 寫 `scripts/station.js:1775` 是 `function main() {`，現在在 :1807；這輪的 gzip 加了 13 行，但這行在這輪之前就已偏（前一版在 :1791）。其他 lib/station.js 的偏移也是既有的。
- fixed here: none（沒有需要 fixer 的 docs 頁；沒有 verify-commit.md）
- adversary: nothing（一個 reviewer，sonnet；`## Security` 透鏡 0 個發現。它指出兩個它沒查的缺口：App.tsx 的 guarded 接線只靠 bundle 文字驗證，沒有測試跑 useStation；bundle 沒重建比對。）

dispatched: 1 reviewer（adversary）。沒有派 render reviewer，因為沒有可渲染的 station。

reads:
docs/90-agent/todo/cache-2.md — 沒關的條目與關閉條件
docs/90-agent/todo/station-103.md — 已改寫、等手機版重做的條目
.fankeel/build/task-20261121T160736/build.md — 收工清單要記的 A 的 render、B 截圖、D Desktop 實點

```json gate
{
  "plain": {
    "done": "我跑了 15 個針對性測試、fast suite 和 docs-check，並請一位 reviewer 挑證據的毛病；它沒挑出問題。",
    "result": "gzip、輪詢 guard 與 timeout、bundle、todo.js amend 和 「station 等版面重新設計任務」那條的改寫都成立；fast suite 7461 過、2 紅。contract 與 seen 兩個紅燈，是因為鄰居有一個未追蹤的 tiktok-sources.md。",
    "decide": "你要決定是現在進 Land，還是留在 Verify 等 station 重啟後補渲染檢查。",
    "risk": "沒有在真實 station 上看過畫面或 gzip；App.tsx 的接線只靠 bundle 文字驗證，bundle 也沒重建比對；A 的 ledger、B 截圖、D 實點和兩條快取重寫的條目都還沒收。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : TODO 全表盤點，程式與條目都驗過、只差真實 station 的畫面，進 Land 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Land (Recommended)", "description": "進 Land：已 commit 的 gzip、guard、amend 都有測試證據；渲染檢查、B 截圖、D 實點與 兩條快取重寫的條目 一起留在收工清單，兩個紅燈是鄰居的檔案。" },
        { "label": "Stay in Verify", "description": "留在 Verify，等 28888 重啟、28889-28891 能起來後補渲染檢查；在那之前這輪的畫面行為沒有證據。" },
        { "label": "暫停 Verify", "description": "停在 verify，next 記成：重啟 station 後補渲染檢查，再決定進 Land。" }
      ]
    }
  ],
  "next": "重啟 28888、起 28889-28891 後補渲染檢查；否則帶著收工清單進 Land。"
}
```
