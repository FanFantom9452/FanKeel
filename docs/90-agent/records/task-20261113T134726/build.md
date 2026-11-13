- lib/live.js +23/-1、lib/registry.js +33 — presumedGone 與 waitersOn、waitersLine
- scripts/wait.js +164 — `--for`、`--why`、`--branch` 等鄰座；`windowsHide` 於收尾補上
- scripts/task.js、hooks/inject.js — 持有者看見誰在等；`down` 在有等待者時拒絕，help 補 `--force`
- skills/fankeel-land/SKILL.md、skills/fankeel/SKILL.md — 紅燈停止點啟動 wait.js；Clear out 改用 `show --all`
- docs（shell 決策、collisions、registry、design、subagents、survey 行號）— 補 presumedGone 例外、waitingFor、pid，並修正位移引用
- tests（live、waiters、wait、task-waiters）(new/changed) — 各路徑都有測試

done: 3 of 3 — ledger show；收尾修正已提交 40c40dd38..464f32128
docs-check: 5 項位移已自動修正，剩 1 項（survey 行號）改指 task.js:590；其餘為舊 todo 頁的已消失連結，非本次造成
整枝審查找到 7 項，第二位審查者確認 5 項；已修：wait.js 缺 windowsHide（套件測試抓到）、land skill 超過 28000 位元組上限、文件過時敘述。未改：等待者不顯示於 station 頁（設計未要求）。
suite --fast：8241 通過、0 失敗（464f32128 之前的樹）；未設 FANKEEL_BROWSER，渲染測試用預設瀏覽器。
未檢查：未做頁面渲染檢查（本次無頁面變更）。

reads:
scripts/wait.js — `--for` 的等待與標記邏輯
scripts/task.js — cmdDown 拒絕與 cmdShow 過濾
lib/registry.js — waitersOn、waitersLine
skills/fankeel-land/SKILL.md:105 — 紅燈停止點的新流程

```json gate
{"plain":{"done":"三項任務全部完成並通過逐項審查，收尾再做整枝審查、快速套件與 docs-check，修掉七項發現中確認的五項。","result":"快速套件 8241 通過、0 失敗；因為三項功能都有測試，所以 wait.js --for、持有者看見等待者、land 紅燈等待都已能運作。","decide":"是否進入 Verify，驗證整枝變更。","risk":"等待者尚未顯示於 station 頁與等待者自己的提示；渲染測試未設 FANKEEL_BROWSER；收尾修正後的樹只跑過相關測試與一次全套件前的狀態。"},"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : neighbour waiter，要進入驗證嗎？","options":[{"label":"Go to Verify (Recommended)","description":"三項任務完成、快速套件全綠、整枝審查已處理；進入驗證會再以對抗審查與變異測試檢查。"},{"label":"Stay in Build","description":"再補等待者在 station 頁與等待者自身提示的顯示，這是設計沒要求的選項。"},{"label":"暫停","description":"停在這裡，之後再接手 Verify。"}],"multiSelect":false}],"next":"Build 完成，等你決定進入 Verify。"}
```
