# build 收尾：站台帳號與 .key 存活判定

- lib/registry.js, lib/live.js, lib/desktop.js, lib/station.js, hooks/inject.js, hooks/resume.js — 停掉的 session 鎖定當時帳號；只寫 .key 的 CLI 2.1.319 也判定在跑；`touch` 查帳號若拋錯，不再丟掉 pid、時間與 `used`
- tests/station-accounts.test.js, tests/live.test.js, tests/registry-sight.test.js (new) — 新增測試，含 `sightOf` 單獨測試與「帳號查詢拋錯」測試
- docs/90-agent/reference/station.md, registry.md — 補上新欄位與停掉的列不標帳號
- docs/90-agent/todo/station-77.md (new) — TODO：CLI 2.1.319 花費顯示 $0

done: 1 of 1 — 設計的檔案表整張；範圍 43ac27bd5..9b306f23c、9b306f23c..7450399db（TODO）、7450399db..64eed4b7a（審查修正）、64eed4b7a..58a76e7ed（補修兩項審查意見）
suite: 6644 pass，1 項第一次失敗、重跑通過（`tests/serve.test.js` 的「a process that probes a station exits on its own within 3 seconds」，是限時的計時測試，與本次無關，suite.json 記為 ok）@ 58a76e7e
docs-check: 本次改的頁面沒有新的壞參照；全庫另有 9 項既有問題，不是這次造成的，未動。版本未改。

未驗證（交給 verify 在真機上做）：
- session e2564c5c 的 registry 項目有沒有多出 `pid`、是否移到 Running：在 fankeel、EMU3000_Web、KilnPC、claude-kit、sec-test 的 `.fankeel/sessions/` 都找不到它；它的對話目錄在 SBIR-ProjectWorkspace，該專案沒有 `.fankeel/sessions`。
- CLI 2.1.319 的 hook 環境有沒有 `CLAUDE_PID`。
- 最後一輪補修沒有另派審查者，由我讀過 diff（`lib/registry.js` 只多一個 try/catch）並跑過兩個測試檔。`sightOf` 的測試第一次就通過，沒看過紅燈。

reads:
- docs/90-agent/reference/station.md — 帳號與存活判定的新說法，verify 對照真機畫面
- lib/station.js — 帳號與 `keyAlive` 的取用處
- lib/live.js — `keyAlive` 的 pid 比對與 `sightOf`
- docs/90-agent/todo/station-77.md — 花費 $0 的 TODO，verify 不必當缺陷

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 站台帳號修正與 CLI 2.1.319 存活判定","options":[{"label":"Go to Verify (Recommended)","description":"兩項審查意見都已補修並提交，suite 在 commit 58a76e7e 為 6644 通過，唯一一次失敗是無關的計時測試且重跑通過。verify 需在真機確認 session e2564c5c 的 registry 項目有沒有 pid、是否變成 Running。"},{"label":"Stay in Build","description":"再派一位審查者看最後一輪補修，或補上其他想要的測試。"},{"label":"暫停","description":"先停在這裡，之後再決定要驗證還是回頭審查。"}],"multiSelect":false}],"next":"Verify：到真機查 session e2564c5c 是否有 pid 並移到 Running"}
```
