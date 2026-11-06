# TODO 全表盤點 — plan

docs/90-agent/plans/2026-11-07-patrol.md — 9 tasks

1. guard 放行常見 Windows 主控台工具 — lib/guard.js:427, tests/guard-launch-exe.test.js
2. 手機送出鍵沒答案時停用 — assets/station/mobile.js:702-720, :2215-2281, assets/station/mobile.css:771
3. 靜態檔也有任務卡 — lib/taskcard.js, tests/station-task-card.test.js, tests/taskcard-static.test.js
4. 任務卡暖身失敗不永久快取 — lib/taskcard.js, tests/taskcard-retry.test.js
5. stagegate 收 adversary helpers 與 `gateErrors` — lib/stagegate.js, scripts/gate-check.js, tests/stagegate-errors.test.js
6. gate.js／gate-write.js 一次列出全部錯 — hooks/gate.js:429-438, hooks/gate-write.js:70-83, tests/gate-batch.test.js
7. 一週額度量測表 — docs/90-agent/todo/station-70.md, docs/90-agent/reports/2026-11-07-quota-share-measurement.md
8. 收窄 checkout 與 reset 放行（in-session）— .claude/settings.local.json
9. 處理 bold-clarke 分支（in-session，刪除前問使用者）— docs/90-agent/todo/land-15.md
Patrol stamps — 28 個 TODO 條目的 stamp，build 開頭一次提交，不進 ledger

constraints: 8 lines, from CONTRIBUTING.md and package.json
lint: fankeel ledger — lint: clean
reviewer: 5 gaps, fixed（四個任務的 Files 補上關閉的 TODO 檔；任務 2 已到 FILE_CAP，改為註明；任務 1 的 `git add TODO.md` 拿掉）
groups: 4 — 任務 3 先於任務 4（同檔 lib/taskcard.js）；任務 3 的測試讀 lib/taskcard.js，ledger 提醒未宣告，順序已保證
neighbours: none

```json gate
{"questions":[{"header":"Plan→Build","question":"Plan -> Build | fankeel : TODO 全表盤點","multiSelect":false,"options":[{"label":"Go to Build (Recommended)","description":"照 2026-11-07-patrol.md 的 9 個任務建：7 個派 sonnet 實作者，settings 與 bold-clarke 在本 session 做，刪分支前問你；開頭先提交 28 個 TODO stamp。"},{"label":"Stay in Plan","description":"沒有待決的事；計畫 lint clean，審查的 5 處已修。"},{"label":"暫停","description":"next 設為：plan 已寫好且 lint clean，下一步進 build。"}]}],"next":"plan 已寫好且 lint clean，下一步進 build"}
```
