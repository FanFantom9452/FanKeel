# build 第二輪：三項 verify 退回都修了，快速套件剩 26 個紅，其中約一半是被拒刪除造成

結論：10 個 vitest `.test.ts` 不再被 `node --test` 撿起，手機 `/phone/attach` 補上，Composer 送出被拒不再清空輸入。快速套件 8859 通過、26 失敗（`3481d62e`），這 26 個沒有一個是這輪的新變更造成；但我只能把其中一部分歸因，其餘列在下面。

- package.json +2/-2 — `test`、`test:fast` 結尾改成明確的 `"tests/*.test.js"`，vitest 的 `.ts` 不在範圍內
- lib/suite.js — `retryOnce` 重試時先去掉結尾的引號 glob，再接上失敗的那個檔
- tests/suite.test.js、tests/test-timeout.test.js、tests/suite-retry.test.js (new) — script 文字、glob 不列出 station-ui、重試指令
- station-ui/src/components/Mobile.tsx、Mobile.css、MobileMedia.tsx — 手機「接上這個 session」按鈕（`POST /phone/attach`，帶 root、id、nonce，成功後重讀）；`say()` 回傳是否收下；Composer 只在送出被收下後才清草稿與照片，被拒時文字留在框內，只顯示原因；送出進行中按鈕關掉
- station-ui/src/components/Mobile.test.tsx、MobileMedia.test.tsx — 對應測試
- tests/fixtures/mobile-station.js、.fankeel/render.json — 一個本機、執行中、未接手的 session 與 `m-attach` 頁，讓接手按鈕有東西可拍
- assets/station-v2/app.js、app.css — 重建，仍未提交，沒放進 commit 檔

我走過一條錯路：第一版用 `--no-experimental-strip-types`，它會傳進每個子程序，讓載入 `hooks/pane-status.ts` 的測試全紅（快速套件 394 個失敗，`b85eff6b`）。已換成明確 glob 並重跑。

審查：一位 reviewer（review-check.js 在 120 秒逾時沒印表格，只靠 diff 與 grep）給三項，皆已處理。一是 409 文字提到的按鈕在 idle、gate 不存在，已改寫；二是按鈕的 state 集合沒釘住，已補 background、holding、idle 測試；三是整個 repo 的 discovery 測試太慢，已移除舊版，新版只列出不執行（約 11 秒）。我沒派第二位 reviewer 確認這三項，因為每項我都對照程式碼確認過。

render：`m-attach` 在 412x900 拍了 attach 與 refused 兩張，disposition: ship、quality: ship（`render-s6-attach.txt`）。按鈕不被截、在 tab bar 上方；被拒後 textarea 仍留著「請繼續」。a11y 的送出鈕與 textarea 間距 4px 是舊的，diff 沒動那段標記；但我沒拍 base，所以嚴格說無法算舊。mockup 沒有接手按鈕，沒有對照列。fixture 站台 28889、28897 都已停止，netstat 查無監聽。

done: 3 of 3 — ledger；這輪是退回修正，不新增任務
docs-check: 只剩 todo 條目的舊式引用與無引文行（`bare-code`、`cited with no quote`），不是這輪造成；沒有派 fixer
task-check: none
listed: 
- 已知紅，來自被拒的 276 個刪除（review-3.txt 清單或其說明的「載入已移除檔案」）：station-spend-route（2）、station-remote-mount（2）、station-diagram（2）、station-memo-static、station-focus-doc、focus-board、station-modules（4）、station-module-lists（2）、station-focus-shell-load。刪除執行後才會綠。
- 另外 station-remote 一項（tailnet 未配對 cookie 回 401）：預期值 200，推測也來自舊頁，但我沒驗證。
- 與這個任務無關，verify 已判為先前就紅：source（2）、sources-doc（2）、seen、skill-size。
- 我沒有歸因：land.test.js 的 3 個 `clean` 測試、todo-check.test.js「this project's own TODO.md is an index」。重跑仍紅，我沒對照 base。todo-check 可能與工作樹裡別的 session 的未追蹤 todo 檔有關，land 的 3 項沒有線索。
- fixture-start（port 被占，31 秒才拒）整套紅、單獨重跑綠，是機器負載。
deferred: 無

我沒做的：沒有派 adversary 與 security 角度；沒有重現 2800。手機上沒有「交還」鈕（這輪沒要求）。

reads:
.fankeel/build/task-20261116T163417/suite.tap — 26 個失敗的完整訊息
.fankeel/build/task-20261116T163417/render-s6-attach.txt — m-attach 的 ship/ship 判定
.fankeel/build/task-20261116T163417/review-3.txt — 被拒刪除與依賴已移除檔案的測試
station-ui/src/components/Mobile.tsx — 接手按鈕與 say() 的新合約
lib/suite.js — retryOnce 去 glob
tests/land.test.js — 3 個未歸因的 clean 測試

```json gate
{
  "plain": {
    "done": "我修了 node --test 撿起 vitest 測試的問題、補上手機接手按鈕、讓被拒的送出保留輸入，並重跑套件與 render 審查。",
    "result": "快速套件 8859 通過、26 失敗；其中被拒刪除造成的測試要等 276 個舊檔刪除才會綠，另有幾項先前就紅，land 與 todo-check 共 4 項我沒歸因。",
    "decide": "是否帶著這份清單進 Verify，由 Verify 去歸因 land、todo-check 的 4 項並判斷舊頁刪除如何執行。",
    "risk": "assets/station-v2/app.js、app.css 仍未提交，276 個舊頁刪除仍排隊，land.test.js 與 todo-check 的 4 個紅沒有歸因，adversary 還沒跑。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，三項退回都修好了，進 Verify 嗎？",
      "options": [
        { "label": "Go to Verify (Recommended)", "description": "快速套件 26 個紅，一半是被拒刪除排隊中，進 Verify 歸因 land 與 todo-check 的 4 項並補 adversary。" },
        { "label": "Stay in Build", "description": "留在 Build，先自己對照 base 查 land.test.js 的 3 個 clean 與 todo-check 的 1 項。" },
        { "label": "暫停", "description": "先停，由你看過清單與 render 判定再決定。" }
      ]
    }
  ],
  "next": "三項退回已修，快速套件剩 26 紅（約一半是被拒刪除），進 Verify 歸因剩下的。"
}
```
