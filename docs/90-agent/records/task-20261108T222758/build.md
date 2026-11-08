# Build 報告：TODO 全表盤點

- lib/gatepage.js、scripts/judge.js、tests/judge*.test.js — 每筆判決都有頁面與 `station:` 網址（Task 1，另有一輪修測試）
- scripts/commit.js +tests — `withTrailers` 不重複加 trailer（Task 2）
- lib/slug.js、scripts/migrate.js、scripts/memory-check.js — `migrate.js plan` 唯讀第一刀，含 `unreadable` 行（Task 5）
- lib/render.js、skills/fankeel-verify、agents/fankeel-brain|mutator — 變異者在 worktree 跑，並收到 `root`（Task 7）
- docs/01-guide/migrate.md、docs/README.md、skills/fankeel-ask — 搬機手冊與 `station:` 行（Task 6、9）
- docs/90-agent/todo：commit-8 結案；test-19、chartroom-1 改回 Blocked（外部 repo 不動，Task 10）；新增 judge-7（`stationUrl` 專案根在外時的限制）

done: 9 of 10 — Task 4（手機 gate 在 390x680 的量測）未做：沒有可用的瀏覽器（三次都是 `Browser is already in use`），station-83 條目維持開啟，未驗證。
docs-check: 修了 4 處（migrate.md 輸出說明與長句、fankeel-ask 的 station 行、documents.md 的 memory-check 引用、sources.md 的 Cited by），改過的頁面無剩餘；其他頁面的發現沒有逐項讀。
suite: 快速套件在 11501718a 跑過，7169 過、13 紅，之後的修正只動文件，沒有重跑。能辨認的紅是別的 session 的未追蹤檔（scripts/quota.js、tests/station-live-*、station-waiting）與另一份未追蹤判決頁造成的 Cited by；其餘幾條沒有逐項辨認。
deferred: station 網址在專案根於 registry 根之外時指到 `..` — docs/90-agent/todo/judge-7.md

reads:
docs/90-agent/plans/2026-11-09-todo-patrol.md — 計畫與 Task 4 的量測步驟
.fankeel/build/task-20261108T222758/build.md — 本報告
docs/90-agent/todo/station-83.md — 仍開啟的條目

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : TODO 全表盤點，手機 gate 量測尚未做，要進 Verify 嗎？","options":[{"label":"Go to Verify (Recommended)","description":"9 個 task 已完成、審過並提交；手機 gate 沒量到，該 TODO 條目維持開啟，verify 會把它當未驗證，另有幾條紅測試來自別的 session 的未追蹤檔。"},{"label":"Stay in Build","description":"先在 390x680 量手機 gate 再往下；量到 overlap:false 就能結案，量到 true 則成為新 task。"},{"label":"暫停","description":"停在這裡；9 個 task 已落在 main，手機 gate 與其餘紅測試的辨認之後再接。"}]}],"next":"Build 完成 9 of 10，手機 gate 未量測；等使用者決定進 Verify。"}
```
