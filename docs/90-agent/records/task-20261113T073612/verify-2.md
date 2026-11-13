# verify — land 只測自己的 commit

結論：乾淨 checkout 的完整 suite 在 fankeel 本身跑得起來，沒有因缺少被 git 忽略的檔案而紅；build 留下的三個紅燈裡，兩個 `index.html` file:// 案在改動前的 382312343 也是紅的，其餘不是本次造成。對抗審查找出一個未修的缺口（`--baseline mine` 找不到任何 commit 時仍標成 `mine@sha`），我判斷屬邊角，沒有擋 land，但沒有再派 opus 複核，這點要你知道。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 9d7e05f6-7a12-4508-b91a-edbcc1f65b83        (完整，乾淨 checkout)
suite: 8419 pass, 4 fail @ 1592ceb7
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 9d7e05f6-7a12-4508-b91a-edbcc1f65b83 --fast  (共用資料夾)
suite: 8215 pass, 5 fail @ 1592ceb7
$ node --test tests/suite-clean.test.js
ℹ pass 6 / ℹ fail 0
$ (在 git archive 出的 382312343 跑 board-page、fixture-start、station-v2-bundle)
✖ index.html opened from file:// runs app.js and React draws the page
✖ index.html opened from file:// draws the shell and says the station cannot be read
$ node docs-check.js
1 reference that no longer resolves: docs/90-agent/todo/model-3.md:12 lib/stages.js:791
```

- 新的完整 suite 預設在 HEAD 的臨時 checkout 跑 — held：完整跑 8419 過，4 個紅，沒有一個是缺被忽略檔造成的
- 6 個新測試 — held（6 過 0 敗）
- 三個紅燈本來就紅 — 部分 held：兩個 file:// 案在 382312343 同樣紅；EADDRINUSE 案與 board-page 案單獨跑都過，兩次全套跑裡紅的組合不同（fast 紅 5 個含 board 兩案，完整跑紅 4 個含一個 `@slow` 螢幕截圖案），符合與鄰座爭用埠或環境（FANKEEL_BROWSER 未設）有關，但我沒在 382312343 的完整跑裡重現，所以是推論
- docs: 本任務沒有讓頁面變假；docs-check 剩的 `model-3.md:12` 在 build 前就存在
- fixed here: 無
- adversary: 一個缺口 → build（未交 opus 複核）：`revertMine` 找不到任何帶 trailer 的 commit 時回傳 null，baseline 仍記成 `mine@<sha>`，`againstBase` 會信它；`started` 缺漏時 `--since=undefined` 也沒先擋。另 `uncommittedClaims` 的 git status 無 catch，出錯會是未捕捉的例外。它說的「clean 路徑沒在 fankeel 自身跑過」已由上面的完整跑回答。

我不能確認的：adversary 沒有執行測試，它的三點是讀碼所得；我沒有為那三點再派複核。

reads:
lib/suite.js — againstBase 與 recordBaseline 如何信任 `mine@<sha>`
scripts/suite.js — revertMine 的零 commit 情形、uncommittedClaims 的 catch
.fankeel/build/task-20261113T073612/suite.tap — 本次完整跑的四個紅燈

```json gate
{
  "plain": {
    "done": "做了什麼：我在 fankeel 本身跑了乾淨 checkout 的完整 suite，也在 382312343 上對照三個紅燈，並請一位對抗審查讀了證據。",
    "result": "結果：完整跑 8419 過、4 敗，新測試 6 案全過；兩個 file:// 案在改動前就紅，其他紅燈單獨跑會過，應是埠或瀏覽器環境造成。",
    "decide": "要你決定：是否接受 `--baseline mine` 找不到 commit 時仍標成 `mine@sha` 的邊角缺口，帶著進 land。",
    "risk": "還沒驗過或有風險：EADDRINUSE 與 board 案是否本來就會偶發紅只是推論，缺口那一點沒經 opus 複核。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : land 只測自己的 commit 驗完了，進 land 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Land (Recommended)", "description": "進 land；缺口只在手動跑 --baseline mine 且沒有自己的 commit 時才發生，會誤標基準，我會把它記成待辦。" },
        { "label": "Back to Build", "description": "回 build 修 revertMine 零 commit 時要拒絕、started 缺漏先擋、uncommittedClaims 加 catch，再回來驗。" },
        { "label": "Stay in Verify", "description": "留在 verify，例如先派 opus 複核對抗審查的三點再決定。" },
        { "label": "暫停 Verify", "description": "先停在這裡，之後從 verify 接著做。" }
      ]
    }
  ],
  "next": "verify 完成：完整 suite 8419 過 4 敗，缺口一個未修，等你決定進 land"
}
```
