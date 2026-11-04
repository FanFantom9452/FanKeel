- lib/tune.js +44/-9 — `localOf` 把 Vite、webpack、styled-components 的雜湊 class 還原成原始名字；`classHit` 認 `styles.x`、`styles['x']`、`const X = styled`，未命中再退回逐字比對（修掉底線開頭手寫 class 的回歸）；`sourcesOf` 逐字找不到時剝掉結尾 id 找樣板
- scripts/tune.js +1 — `--proxy` 啟動時在 stderr 提醒 cookie 只看主機名稱、localStorage 登入要重登（stderr 先於 stdout 網址那行寫出，網址行不變）
- tests/tune.test.js +~50 — 七個測試：四條規則、Emotion 反例、底線 class 不退步、stderr 提醒

done: 3 of 3 — 設計檔案表（2 個 implementer 提交，皆經 reviewer；第一輪的底線 class 回歸已修並複審為 clean）
suite: 全套 6525 過、5 敗；已知 3 個是 worktree 長路徑的 brief.test.js，另 2 個我沒能辨認名稱（重跑 brief、station、tune 三檔只剩那 3 個敗），疑為全套負載下逾時，未確認
docs-check: 0 fixed、本次檔案無新發現；既有的 gone/moved 發現都不在本次範圍
Ruling: docs/03-decisions/2026-09-23-render-review.md:26 寫「data-block 必須逐字寫在檔案裡」，現在有樣板前綴的例外；那是已定稿的決策紀錄，不改。
未能檢查：Trovara 實際 class 格式與 Docker dev server 的 Host 檢查，留給使用者實測。

reads:
lib/tune.js — localOf、classHit、sourcesOf 的新規則
scripts/tune.js — serve 的 stderr 提醒
tests/tune.test.js — 七個新測試

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : tune 雜湊 class、拼接 data-block、proxy 同主機提醒","options":[{"label":"Go to Verify (Recommended)","description":"三個檔案已建完並審過；全套 5 敗中 3 個是已知的長路徑問題，另 2 個未辨認，請 verify 重跑確認。"},{"label":"Stay in Build","description":"若要先查清那 2 個未辨認的失敗再往下，留在 build。"},{"label":"暫停","description":"先停在這裡，next 設為「從 build 的 gate 繼續」。"}],"multiSelect":false}],"next":"從 build 的 gate 繼續：進 verify，重跑全套確認 2 個未辨認的失敗"}
```
