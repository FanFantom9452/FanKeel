# Build 第二輪：修 fast suite 的紅燈

結論：fast suite 從 10 項失敗降到 2 項（7439 pass, 2 fail @ 82663c6c）。剩下的 `tests/contract.test.js`（docs 索引頁數）與 `tests/seen.test.js`（tiktok-sources.md is gone）有同一個原因：未追蹤的 `docs/90-agent/reference/tiktok-sources.md` 還在。刪檔被 hook 擋下，所以這裡修不了，已記為 plan-5 一類的刪檔缺口；那個檔刪掉後 docs 頁數回到 38，README 的 Thirty-eight 就對了。

- tests/todo-gap-wording-b.test.js, tests/todo-skill-wording-a.test.js +2/-2 — build skill 的 `todo.js new` 那行從 663 搬到 669（commit 294b1093a），測試重釘
- tests/station-doc.test.js +1/-2 — 拿掉頁面已沒有的 "newest three" 斷言（Now、Work、Mobile 都沒有這個畫面）
- tests/pane.test.js +1/-1 — 讀 todo 資料夾只讀檔案，因為未追蹤的 `docs/90-agent/todo/.fankeel/` 目錄造成 EISDIR（該目錄仍該清掉，我沒刪）
- scripts/skills-check.js +14, tests/skills-cli.test.js +24 — 認得 render.js 的 probe 旗標（`--a11y` 等），有兩個新測試
- docs/90-agent/reference/documents.md, docs/90-agent/plans/2026-11-19-dispatch-measures-design.md, lib/planindex.js — 生命期表補 editor.js、review.js、review.css；frontmatter 路徑加反引號；拿掉沒人 import 的 `BLOCKED` 匯出

done: 沿用上一輪 ledger；本輪是修紅燈，不在 ledger 內
docs-check: 本輪沒重跑（只改 documents.md 一列與一個 frontmatter）
task-check: none
listed: 無
deferred: I 組沒做。它的 Task 1 要刪 Projects.css 與 Sessions.css（刪檔被擋），Task 2、3 要改 Mobile.tsx、sessions.ts、spend.ts 並同步 station.md 一堆行號；整組留在收工清單。

沒做或沒查：這幾個小修沒派 reviewer（我自己看了 diff，都是測試或一行改動）；render 審查與啟動 station 仍是缺口；9 個舊頁與 tiktok-sources.md 的刪除仍被擋；沒重跑 docs-check 全文。

reads:
.fankeel/build/task-20261120T223132/suite.tap — 剩下兩項失敗的內容
docs/90-agent/todo/plan-5.md — 刪檔被擋的原因，含 tiktok-sources.md
docs/90-agent/plans/2026-11-21-todo-patrol-i-dead-code.md — 沒做的 I 組

```json gate
{
  "plain": {
    "done": "我修了 8 項紅測試，commit 三個，重跑 fast suite 後剩 2 項。",
    "result": "suite 是 7439 pass、2 fail，兩項都因為未追蹤的 tiktok-sources.md 還在，刪檔被 hook 擋下。",
    "decide": "要帶著這 2 項已知紅燈進 Verify，還是先解除刪檔限制再回來。",
    "risk": "因為沒派 reviewer、沒看畫面、I 組沒做、舊頁沒刪，這些仍是缺口。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，suite 剩 2 項因刪檔被擋的紅燈，怎麼走？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "剩下 2 項紅燈只因 tiktok-sources.md 刪不掉；進 Verify 重驗，刪檔、I 組、render 審查寫進收工清單。"},
        {"label": "Stay in Build", "description": "留在 build，等你解除刪檔限制後刪 tiktok-sources.md 與 9 個舊頁，再補 I 組。"},
        {"label": "暫停", "description": "先停住，等你決定刪檔與啟動 station 的限制。"}
      ]
    }
  ],
  "next": "suite 剩 2 項因刪檔被擋的紅燈；進 Verify 或等解除刪檔限制"
}
```
