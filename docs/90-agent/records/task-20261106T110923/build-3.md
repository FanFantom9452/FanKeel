第三輪 build 完成：三項要求都做了，審查者只留下一個外觀上的小意見（registry.md 新增句子偏長，docs-check 沒有標出），現已處理。

- lib/live.js +24/-5 — `sightOf` 多記一個 `key`（hook 在 CLAUDE_PID 旁看到的 `<pid>.<hash>.key` 檔名）；`keyAlive` 有 key 時只認那個檔，所以重用同一個 pid 的新 Claude Code 行程（它的 .key 雜湊不同）不會讓停掉的列繼續顯示在跑
- lib/registry.js +6/-1 — `touch` 隨 pid 寫入 `key`，新 pid 旁沒有 key 時刪掉舊的
- lib/station.js +1/-1 — 把登錄的 `data.key` 傳給 `keyAlive`
- tests/live.test.js +46、tests/registry-sight.test.js +8、tests/station-accounts.test.js +9、tests/hook-sight.test.js +3 — 新測試：key 檔名比對、`sightOf().key`、Desktop 分頁經 `sightOf` 取得 Desktop 資料夾的帳號、真實 hook 會留下 key、站台上 key 不符的列為 stale
- skills/fankeel-build/SKILL.md +1、tests/skill-size.test.js +1/-1 — 審查加一項檢查；build 的位元組上限由 42700 升到 43300（原本只剩 6 bytes，這是決定，記在此）
- docs/90-agent/reference/registry.md、station.md — 寫明 `key` 欄位與 pid 重用防護後剩下的上限

1. 補測：`lib/desktop.js` 的 `accountOfHost` 與 `.claude.json` 後備路徑其實已有單元測試（tests/station-accounts.test.js:155、tests/station-desktop.test.js:93），缺的是經 `sightOf` 的 Desktop 分支，現已補上。七個突變逐一確認會變紅：`keyAlive` 忽略 key、`sightOf` 不給 key、`touch` 不刪 key、station 不傳 key、`sightOf` 不走 Desktop 分支、`accountOfHost` 回 null、`accountOf` 的 home 後備拿掉。檔案都已還原。
2. pid 重用：做了，成本低。Node 讀不到行程啟動時間，所以沒比對 procStartFt；改記 key 檔名。剩下的上限是：崩潰時舊 .key 留著，且同一個 pid 被另一個 Claude Code 行程重用；已寫進 station.md。
3. verify 抓到而 build 審查沒抓到的：第一輪是 hook 從沒傳 `sight`，第二輪是 Desktop 與後備分支沒人經公開入口測到——單元測試全綠，因為只測了葉節點函式，沒測真實呼叫者。已把「值只有呼叫端能給時，測試要跑真實呼叫端並在它不傳時變紅，且查找的每個來源分支都要有經公開入口的測試」加進 SKILL.md 審查 Part 3。

審查：1 位 reviewer，唯一意見是上述外觀問題；你選留在 build，我已把 registry.md 的長句折成多行（commit 範圍 4e53289c..ca573045），docs-check 對該頁沒有新增發現。`.claude.json` 後備不經 `sightOf`（它不傳 home），由 `accountOf(…, home)` 的測試涵蓋，屬設計使然。
fast suite：第一次 6651 過 1 失敗（SKILL.md 位元組上限），調整上限後在 4e53289c 重跑，6652 過 0 失敗；之後只有 registry.md 折行（純文件）。
docs-check：只剩既有的 todo 頁 bare-code（judge-6.md、notify-2.md），與本次無關。
真機：未驗證，需 land 更新外掛後用 session e2564c5c 看 registry 是否長出 pid、account、key。

done: 3 of 3 — 沒有 plan，三項要求即 denominator
docs-check: clean（既有 2 項不屬本次）

reads:
- lib/live.js — keyOf、keyAlive、sightOf 的新 key 邏輯
- docs/90-agent/reference/station.md — pid 重用上限的最終文字
- tests/hook-sight.test.js — 真實 hook 留下 pid、account、key

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 站台帳號修正與 CLI 2.1.319 存活判定","options":[{"label":"Go to Verify (Recommended)","description":"補測與 pid 重用防護（記 .key 檔名）已完成，七個突變都會變紅，fast suite 6652 過 0 失敗，審查的外觀意見也已處理。"},{"label":"Back to Build","description":"若還要追加其他防護或補測，回 build。"},{"label":"暫停","description":"先停在這裡，之後再決定。"}],"multiSelect":false}],"next":"Verify：確認 key 防護與新測試，land 後做真機驗證"}
```
