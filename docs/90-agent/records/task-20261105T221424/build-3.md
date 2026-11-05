# Build 報告 — 硬停人不在時排隊、git 指令依可逆性細分

- lib/guard.js、tests/guard-split.test.js — heredoc 遮掉、git 依可逆性細分、worktree 與暫存的刪除放行、人不在時回排隊的 reason
- lib/registry.js、tests/away-leave.test.js — `stopped` 改成最多 20 條的清單，舊的單一物件仍讀得了
- hooks/guard.js、hooks/mod.ts、tests/away-queue.test.js — 人不在時 deny 並排隊，人在時照舊 ask；補了 warn 與 block 兩種 commit 掃描的測試
- lib/queued.js（新）、hooks/inject.js、tests/queued.test.js — 使用者回來時寫出 queued.sh，寫入失敗時把指令直接放進注入的那一行
- lib/mobile.js、lib/station.js、hooks/pane-band.ts、hooks/pane-status.ts — 最新一條加 `+N`
- docs/03-decisions/2026-11-06-away-queue.md（新）、兩份舊決策的指標、docs/README.md、docs/01-guide/profile.md、兩份 reference 的行號

done: 8 of 8 — ledger 全部 complete；每個 task 與每一輪修正各有一位 reviewer，另有一次整支 branch review
suite: 快速套件 6522 過、1 敗。敗的是 `no frontmatter key nothing reads carries a repository path`，指向 docs/90-agent/todo/eval-3.md 的 `description: scripts/eval.js`；這個檔是更早的 commit 5158fa508 開 TODO 時加的，不在本次範圍，沒有改。
docs-check: 已用 docs-moved.js 修了 4 條，fixer 修了 3 條；剩下的（anchor-tiers 的 past-end、brain-2 的 BRIEF_MAX、11-03 一句話那行 185 欄寬、兩個 todo 的 bare-code）在 build 前就存在，本次沒動。
Ruling：task 5 的 render 跳過（只在既有文字欄位尾端加 ` (+N)`，沒改標記或樣式）；task 1/2 的註解與讀取端落差由同一份計畫的 task 3、4、5 補上。
還沒驗的：agent 收到排隊的 deny 後在真實 stage agent 裡是否繼續做別的事；fkscan 重跑（delete 632 降到約 92）；掃描 deny 與串接 push 的真實情境。留給 verify。

reads:
docs/03-decisions/2026-11-06-away-queue.md — 這次改的決定與它說會做的事，verify 逐項對
lib/guard.js — 硬停細分與 free delete 的正則，要用真指令驗
hooks/guard.js — 人不在時 deny 並排隊的入口
hooks/inject.js — 回來時寫 queued.sh 與清掉清單的順序
tests/source.test.js — 唯一紅的測試，確認它在 BASE 就紅

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 硬停人不在時排隊、git 指令依可逆性細分","options":[{"label":"Go to Verify (Recommended)","description":"8 個 task 都已 build 並過 review；快速套件 6522 過、1 敗，那一敗是一份 eval 相關 TODO 條目的 frontmatter 路徑，早於本次 build，不在範圍。接著驗 agent 收到排隊 deny 後的真實行為與 fkscan 重跑。"},{"label":"Stay in Build","description":"未定：要不要先把那條 TODO 條目的測試也順手修掉，再進 verify。"},{"label":"暫停","description":"停在 build，不進 verify。"}],"multiSelect":false}],"next":"進 verify：驗排隊 deny 的真實行為與 fkscan 重跑"}
```
