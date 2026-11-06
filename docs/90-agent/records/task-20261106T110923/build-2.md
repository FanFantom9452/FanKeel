- tests/hook-sight.test.js (new) — 跑真的 hooks/inject.js 與 hooks/resume.js，檢查 registry 的 pid（CLAUDE_PID）與 account（設定目錄登入）；改名 CLAUDE_PID 或拿掉 resume.js 的 live.sightOf() 都會變紅（已實測）
- docs/90-agent/reference/station.md +9/-3 — 裁定：已記的帳號也蓋過執行中列的即時查詢（列顯示 session 起始的帳號）；pid 被重用且 `.key` 殘留時會誤判在跑，不加防護、只寫明（Node 無可攜的程序啟動時間，live.js 已把重用視為上限）

done: 3 of 3 — 回 build 的三項（測試缺口、帳號裁定、pid 重用裁定），範圍 2661f033..f7b2070b，審查 clean
docs-check: clean（station.md 另有 3 筆既有的「carries no quote」，不在本次改的行）
快速 suite：6646 過、1 失敗（tests/serve.test.js 的「3 秒內自行結束」計時測試，suite 負載下偶發；單獨跑 15/15 過，未動該檔）。
沒能檢查：2.1.319 的 hook 環境是否真有 `CLAUDE_PID`、結束時是否刪 `.key`，需真機。

reads:
- tests/hook-sight.test.js — 新測試，確認它擋得住 hook 不傳 sight
- docs/90-agent/reference/station.md — 兩段新增的裁定文字
- lib/live.js — keyAlive 與 sightOf，真機驗證時對照

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 站台帳號修正與 CLI 2.1.319 存活判定","options":[{"label":"Go to Verify (Recommended)","description":"已補上跑真 hook 的 pid／account 測試並實測會變紅，帳號與 pid 重用兩個邊角已裁定並寫進 station.md；審查 clean。快速 suite 僅一個計時測試在負載下偶發失敗，單獨跑過。"},{"label":"Stay in Build","description":"若要改成執行中的列優先用即時帳號查詢，或要替 pid 重用加防護，留在 build 再做。"},{"label":"暫停","description":"先停在這裡，之後再決定。"}],"multiSelect":false}],"next":"Verify：重跑 suite 與對手審查，確認新測試擋得住"}
```
