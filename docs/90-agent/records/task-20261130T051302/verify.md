# verify — Pane 無站台啟動鈕

結論：新功能的測試都過，可以進 land；但完整 fast suite 我沒能等到結束，這一點要你知道。

```
$ node --test tests/pane-start-press.test.js   (在 worktree d4f709ef)
ℹ tests 6  ℹ pass 6  ℹ fail 0
```

```
$ node --test tests/sources-doc.test.js   (在 main)
ℹ pass 1  ℹ fail 1  — cites-but-not-listed: docs/90-agent/records/task-20261129T142248/design.md
```

```
$ node scripts/suite.js --session d4f709ef-… --fast --root F:/ymlab/fankeel
suite: waiting — pid 49272 has run the suite in …worktrees\d4f709ef since 14:19; no output recorded yet
```

- idle → starting（第二次按不重跑）→ live，測試 1 過 — held
- failed → 重按會再跑一次，測試 2、3 過 — held
- exit 0 但沒有 serve.json 算失敗；丟錯或超過 12 秒也算失敗，晚到的回覆不改狀態，測試 4、5 過 — held
- 終端機按鈕型態（啟動鈕、啟動中純文字、失敗鈕、站台鈕），測試 6 過 — held
- sources-doc 掛點不是本任務造成：在 main 上同樣掛 — held
- 完整 fast suite 全綠 — 未驗證：suite.js 在 worktree 找不到 session，用 `--root` 改跑後被鎖住（有另一個程序已在跑），我沒等到結果；build 只跑過 pane*、overview-parity、sources-doc，541 過 1 掛
- docs: none（what-runs.md、profile.md、users.md 已由 build 的 fixer 改成按下會啟動；docs-check 輸出只有既有的 bare-code 提示，沒指向 Pane 頁）
- fixed here: none
- adversary: nothing（reviewer 1 個，sonnet，沒有推翻任何 R1–R7 的列）。兩點提醒：R4「放不下時裁短、版本號先讓位」沒有測試守著（tests/pane-start-press.test.js:106 只測短字）；12 秒上限的測試是直接呼叫計時回呼，沒跑真計時器。安全：失敗文字經 esc 進 SVG，指令參數固定，0 項發現。

未驗證：Desktop 真機上 `$.process.run` 的 env 與 stderr 欄位；完整 suite。

reads:
.fankeel/build/task-20261130T051302/render-verify.md — render 三態 ship 紀錄
hooks/pane.ts — pressStart
tests/pane-start-press.test.js — 新測試，缺 R4 裁短測試

```json gate
{
  "plain": {
    "done": "我跑了新測試 6 個全過，確認 sources-doc 在 main 上也掛，並請一個 reviewer 找漏洞。",
    "result": "結果：啟動、啟動中不重跑、起來後變站台鈕、失敗可重試都有測試守著；reviewer 沒推翻任何需求。",
    "decide": "要你決定：完整 suite 沒跑完，是否仍進 land（land 會跑完整 suite）。",
    "risk": "完整 fast suite 被鎖住沒等到；失敗字樣裁短沒有測試；Desktop 真機沒按過。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : Pane 啟動鈕新測試全過，完整 suite 沒跑完，進 land？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Land (Recommended)", "description": "land 會跑完整 suite，那裡紅就擋住；sources-doc 的掛點在 main 也有，不是本次造成。" },
        { "label": "Back to Build", "description": "回 build 補失敗字樣裁短的測試，再回 verify。" },
        { "label": "Stay in Verify", "description": "留在 verify，等完整 suite 跑完再看結果。" },
        { "label": "暫停 Verify", "description": "先停，next 記成「verify 完成待 gate：Pane 啟動站台按鈕」。" }
      ]
    }
  ],
  "next": "verify 完成待 gate：Pane 啟動站台按鈕"
}
```
