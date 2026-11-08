- hooks/pane.ts +10 — session.start 讀 `$.plugin.root/package.json` 的 version（失敗為 null），傳給 band 與 Pane
- hooks/pane-band.ts +3、hooks/pane-svg.ts +5 — band 第一列 head 加 `v<version>`（null 為 `v?`），終端與 SVG 一致
- hooks/pane-status.ts +5/-1 — Pane foot 與無任務區塊加一行 `fankeel v<version>`
- docs/90-agent/reference/statusline.md +2 — 說明版本來自 `$.plugin.root`
- tests/pane-band、pane-svg、pane-status、pane.test.js +64/-15 — 新測試（含經過 pane.ts 的一則）與九則既有版面測試更新

done: 1 of 1 — 無 plan，file table 一組；範圍 9f2854dd9..7b05b6186（分支 fk/1e1e18e7）
docs-check: clean（statusline.md 無發現；其餘為 station.md 等既有行號偏移，不屬本次範圍，未動）

整個範圍的審查（含先前未審的修正輪）回 clean；`node --test tests/pane-*.test.js tests/pane.test.js` 255 通過、0 失敗。
未能檢查：`suite.js --fast` 在 worktree 回報沒有 active entry；改在主目錄跑，那裡沒有本分支的變更，結果不代表本分支，land 的合併後套件才算數。`$.plugin.root` 在真實 CLI 與 Desktop 是否指向載入的那份，測試只用假的 `$`，留給 verify 兩邊各開一個 session 看 pane。
偏離：未帶 version 時不畫（只有 null 畫 `v?`），實際呼叫端一律帶，審查確認安全。

reads:
hooks/pane.ts — session.start 讀版本與傳入 band／status 處（約 701、775、825 行）
tests/pane.test.js — 經過 pane.ts 的版本測試
docs/90-agent/reference/statusline.md — 第 77 行新增的句子

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : pane 顯示當前 fankeel 版本","options":[{"label":"Go to Verify (Recommended)","description":"進入 verify：pane band 與 Pane foot 已顯示版本，審查 clean、pane 測試 255 通過。verify 需在 CLI 與 Desktop 各開一個 session，確認 $.plugin.root 指向載入的那份。"},{"label":"Stay in Build","description":"留在 build：目前沒有未決的決定，只有 fast suite 未能在這個 worktree 跑成；選這項會補跑。"},{"label":"暫停","description":"停在 build，next 設為「Verify：確認 CLI 與 Desktop 的 pane 版本字樣」。"}],"multiSelect":false}],"next":"Verify：在 CLI 與 Desktop 各開 session 確認 pane 顯示的版本來自 $.plugin.root"}
```
