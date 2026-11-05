# Plan — 硬停人不在時排隊、git 指令依可逆性細分

docs/90-agent/plans/2026-11-06-away-queue.md — 8 tasks

1. lib/guard.js：遮掉 heredoc、git 依可逆性細分、worktree 內與暫存的刪除放行、人不在時回排隊的 reason — lib/guard.js, tests/guard-split.test.js
2. lib/registry.js：`stopped` 改成清單（最多 20 條，同指令＋cwd 不重複），`stoppedOf` 讀得了舊的單一物件 — lib/registry.js, tests/away-leave.test.js
3. hooks/guard.js：人不在時 deny 並排隊（記 why、cwd、HEAD），人在時照舊 ask；mod.ts 註解改正 — hooks/guard.js, hooks/mod.ts, tests/away-queue.test.js
4. lib/queued.js＋hooks/inject.js：回來的第一句話寫出 queued.sh（每條都註解掉），並要 controller 多選問要跑哪幾條 — lib/queued.js, hooks/inject.js, tests/queued.test.js
5. lib/mobile.js、lib/station.js：最新一條加 `+N` — lib/mobile.js, lib/station.js, tests/stopped-view.test.js
6. hooks/pane-band.ts、hooks/pane-status.ts：同上 — hooks/pane-band.ts, hooks/pane-status.ts, tests/pane-stopped.test.js
7. 決策頁 2026-11-06-away-queue.md 與 docs/README.md 索引 — docs/03-decisions/2026-11-06-away-queue.md, docs/README.md, tests/away-queue-decision.test.js
8. 11-03、11-05 兩份舊決策各加一行指過去 — docs/03-decisions/2026-11-03-preanswered-gate.md, docs/03-decisions/2026-11-05-away-entrance.md, tests/away-queue-pointers.test.js

constraints: 10 lines, from map.md
lint: clean
reviewer: 4 gaps, fixed
intends: 22 paths, none（沒有鄰座要動同樣的檔）
還沒驗的：agent 收到排隊的 deny 後，在真實的 stage agent 裡是否繼續做別的事，留給 verify。fkscan 重跑（delete 632 降到約 92）也留給 verify。

```json gate
{"questions":[{"header":"Plan→Build","question":"Plan -> Build | fankeel : 硬停人不在時排隊、git 指令依可逆性細分","options":[{"label":"Go to Build (Recommended)","description":"核准 docs/90-agent/plans/2026-11-06-away-queue.md 的 8 個 task 並開始 build：guard 細分與排隊 reason、stopped 清單、hooks/guard 人不在時 deny、回來時寫 queued.sh、四個畫面加 +N、決策頁與兩份舊決策的指標。lint clean，reviewer 4 gaps 已修。"},{"label":"Stay in Plan","description":"未定：none。"},{"label":"暫停","description":"停在 plan，不進 build。"}],"multiSelect":false}]}
```
