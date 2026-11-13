# Verify 報告：TODO 條目改寫

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session e84bab35-c56c-4a07-a29e-8775325da6c6 --root F:/ymlab/fankeel --fast
suite: 8183 pass, 0 fail @ effd47c8 — workers: 31 — halved for 1 other active session
```

```
$ node F:/ymlab/fankeel-dist/scripts/todo-check.js
fankeel todo-check: 37 entries — 2 ready, 0 needs a decision, 8 blocked, 27 watch. All links resolve, no stale citations, none over the cap.
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
（只剩 render-3、render-4、render-gate 指向 task-20261104 的舊連結，本次之前就有；model-3 為 0 筆）
```

專案宣告的 build／lint 沒另外查（只跑了 test:fast 的快速整套，沒有跑 @slow 真瀏覽器格）。

- 新規則（缺三段式報 `no gap`、標題缺 `｜` 報 `no bar title`）並接上 todo.js new、orient、station 面板 — held（todo-check 0 error；對抗審查讀了四個測試檔，斷言的是確切 kind 與順序，不是空測；station 面板有值畫三行、沒值畫一行，由 `assets/station/project-page.js` 與 `lib/station.js` 的 `gap` 欄位確認）。
- 37 條全部改寫成「對象｜狀態」加三段式 — held（三個 reader 共 37 條逐條對內文與引用檔：只有 model-3 一處不實，已在本階段修）。build 沒查的 `quota-4` 的 `stage.agents`，reader 對 `.fankeel/profile.json` 確認就是 survey、plan、build、verify、audit，held。
- 「改寫只動 title 與 description」 — 部分不成立：survey-1 與 test-1 的內文各改一行（survey-1 去掉「十種語言」、test-1 行號 225 改 229），test-8 的 link 從 README.md 改成 docs/01-guide/development.md。對抗審查與 reader 都認為有理由（描述與內文若不一致就是錯的），不當作缺陷，但偏離設計文字。
- docs: 無新增的假頁。兩處舊內文順帶發現，都不是本次造成：flaky-6 內文說 `scripts/station.js` 第 323 行，現在是第 357 行；test-8 內文完成條件仍說崩潰訊息列在 README.md。
- fixed here: docs/90-agent/todo/model-3.md:4 與 :12，把「只有 design、plan 改送 opus」補成含 survey（lib/stages.js:791 三站都送 opus），fixer 已改，todo-check 重跑 0 error、docs-check 無 model-3 項目；commit 檔 verify-commit.md。
- adversary: nothing（回傳 nothing）。它沒讀 subagent 轉錄，也沒重跑舊樹或變異測試，所以「測試能失敗」是讀碼判斷，不是變異結果；build 報告說跑過 mutate.js，我沒重驗。

未檢查：@slow 真瀏覽器格沒跑；各條目裡引用的過去執行數字（如 4418 次通過、127 次連跑）是條目自己記的，沒重跑；D1–D3、D5 現已逐條查過，但 reader 對少數外部判決檔只確認存在與關鍵詞。

reads:
docs/90-agent/todo/model-3.md — 修過的條目，可確認一行格式
scripts/todo-check.js — 新的兩條 error（311-319）
lib/todo.js — gapOf、barTitle
docs/90-agent/reference/todo.md — 改寫後的 title／description 定義

```json gate
{
  "plain": {
    "done": "跑了快速整套（8183 過 0 敗）、todo-check（0 error）、docs-check，並派三個 reader 逐條核對 37 條改寫和一個對抗審查。",
    "result": "37 條中只有一條（說明哪個模型當主控的那條）不實，漏列 survey 也送 opus，已修；對抗審查沒有推翻任何一列。",
    "decide": "是否進入 audit；沒有需要退回 build 的項目。",
    "risk": "沒跑 @slow 真瀏覽器格，也沒重驗變異測試；三條條目（survey 語言數、測試退化、崩潰訊息各一條）的內文或連結被改，超出設計說的只動標題與描述。"
  },
  "questions": [
    {
      "header": "Verify→Audit",
      "question": "Verify -> Audit | fankeel : TODO 條目改寫，要進入 audit 嗎？",
      "options": [
        { "label": "Go to Audit (Recommended)", "description": "快速整套 8183 過 0 敗，todo-check 0 error，37 條已逐條核對，只修了一條描述；沒有退回 build 的項目。" },
        { "label": "Stay in Verify", "description": "留在 verify，補跑 @slow 真瀏覽器格或變異測試；這兩項目前都沒做。" },
        { "label": "暫停", "description": "先停在這裡，修好的那條描述還沒 commit，之後再接著 audit。" }
      ]
    }
  ],
  "next": "進入 audit：整體檢視這條分支，注意三條條目內文被改、超出設計範圍。"
}
```
