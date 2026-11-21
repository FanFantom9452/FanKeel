# Build：TODO 全表盤點（第三輪）

- lib/docs.js、tests/docs-single-file-bucket.test.js、docs/90-agent/reference/documents.md — docs.json 的 bucket 可以指單一檔（docs bucket 單檔那條已關）
- station-ui/src/lib/review.ts — 兩句註解不再講舊 Sessions 頁（station 註解那條已關）
- station-ui/src/components/TodoPanel.css (新)、TodoPanel.tsx、PageTaps.test.ts；Projects.css、Sessions.css 刪除 — TODO 面板樣式搬家
- station-ui/src/components/Mobile.tsx、lib/sessions.ts、lib/spend.ts 與其測試 — 拿掉只有測試在用的名字；TodoPanel.test.tsx 拿掉讀已刪 Project.tsx 的測試
- assets/station-v2/app.css、review.js — 重建；app.js 814,765 → 743,381 bytes，station 舊頁死碼那條已關

done: O 2 of 2、I 3 of 3、F 2 of 3（ledger；F 只剩截圖那個 task，只做了重建 bundle）
docs-check: 本次改的頁乾淨；殘餘是舊的（舊連結、TODO 裡的裸 commit 碼、station.md 的 MobileSession.tsx 行號）
task-check: none
listed: none
deferred: render 截圖（m-away 305/412、28888 重拍、f-plan、深色 diff）— 28888–28891 都沒起，起程式被擋，已記進收工清單；手機離開列、新 bundle 重拍、檔案頁語法色三條仍開著
found: 快速測試 7451 過、2 紅（docs 索引頁數、tiktok-sources.md 已刪），兩條都來自鄰居未追蹤的 docs/90-agent/reference/tiktok-sources.md，非本次改動。整支分支審查只找到 documents.md 的行號位移，已修。

reads:
docs/90-agent/plans/2026-11-21-todo-patrol-f-bundle-render.md — 截圖步驟（尚未做）
.fankeel/build/task-20261121T100802/build-g1-2026-11-21-todo-patrol-i-dead-code-commit.md — 各 commit 區塊
station-ui/src/components/TodoPanel.css — 新樣式，bundle 已含，需實拍面板確認

```json gate
{
  "plain": {
    "done": "O、I 兩組共五個 task 都做完、審過、進了 main，bundle 也重建了，三條 TODO 已關。",
    "result": "app.js 從 814,765 變成 743,381 bytes；station-ui 的 1103 個測試與 tsc 都過；快速測試 2 紅，來自鄰居的 tiktok-sources.md。",
    "decide": "截圖那個 task 要先起四個測試 station，起程式被擋，要不要現在放行，或直接進 Verify 處理。",
    "risk": "TodoPanel.css 在實機面板上沒拍過；三條截圖相關 TODO 還開著；快速測試 2 紅未處理。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，O、I 已完成、F 截圖未拍，進 Verify 嗎？",
      "options": [
        { "label": "Go to Verify (Recommended)", "description": "O、I 五個 task 與重建已進 main；截圖三條已記進收工清單，Verify 照目前狀態驗。" },
        { "label": "Stay in Build", "description": "先放行起 28888–28891，在 Build 補拍截圖並關那三條 TODO。" },
        { "label": "暫停", "description": "先停在這裡，之後再決定要補拍還是進 Verify。" }
      ]
    }
  ],
  "next": "O、I 完成、F 截圖待拍；進 Verify，截圖三條在收工清單"
}
```
