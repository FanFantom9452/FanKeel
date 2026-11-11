---
status: decision
last_verified: 2026-11-06
---

# 人不在時硬停改排隊（11-06）

一句話：`leavingAt` 有值時，預答 task 的硬停不再 `ask` 一個不在的人，而是 `deny` 並記進 `stopped` 清單（附 agent 自己的 `description`、`cwd` 與 HEAD），工作繼續；使用者回來的第一句話寫出 `queued.sh`（每條都註解掉），controller 列給使用者多選要跑哪幾條。（已由 [2026-11-11 plan 關卡交棒](2026-11-11-plan-handover.md) 修訂：`handoverAt` 有值時同樣排隊）agent 自己的 worktree 內的刪除與刪 fankeel 暫存不再是硬停。

修訂 [2026-11-03 先問完、剩下自己跑](2026-11-03-preanswered-gate.md) 的「硬停等人」（:8、:21）與 [2026-11-05 人離開的一個入口](2026-11-05-away-entrance.md) 的「`stopped = { kind, command, at }`」（:20）。來由在 docs/90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md 與 task-20261105T221424 的 design 紀錄。

排隊只限 `leavingAt`、收工清單等使用者回來才寫：已由 [2026-11-11 plan 關卡交棒](2026-11-11-plan-handover.md) 修訂。`handoverAt` 或 `leavingAt` 有值時都 deny 並排隊，reason 以 `fankeel: queued` 開頭；`queued.sh` 在 land 關卡前就寫好，land 的報告逐條列出。

## 決定

- `lib/guard.js` `preanswerStop(data, command, cwd)`：`leavingAt` 是數字時回 `QUEUE_PREFIX` 開頭的 reason；人在場（只有預答）照舊回 `STOP_PREFIX` 的 ask。（已由 [2026-11-11 plan 關卡交棒](2026-11-11-plan-handover.md) 修訂：`handoverAt` 有值時同樣排隊）`hooks/guard.js` 對前者發 `deny`。
- `stopped` 是清單，最新的在最後，最多 20 條；同一條指令同一個 `cwd` 只留最新一條；每條 `{kind, command, why, cwd, head, at, queued}`，`why` 取 Bash／PowerShell 工具輸入的 `description`。舊的單一物件讀成一條（`stoppedOf`）。
- 使用者下一句真話（`hooks/inject.js`，`clearAway` 之前）：有 `queued` 的條目就寫 `.fankeel/build/task-<started>/queued.sh`，每條都註解掉，附時間、kind、why、cwd，HEAD 已移動的那條標「check before running」；並注入一行要 controller 列出每條、用 AskUserQuestion 多選、只跑選到的。這時人在場，硬停照常 ask。（已由 [2026-11-11 plan 關卡交棒](2026-11-11-plan-handover.md) 修訂：`handoverAt` 有值時同樣排隊）
- delete 類細分：新增 `git clean`、`git checkout -- <path>`／`git checkout .`、`git restore`（`--staged` 除外）、`git stash drop|clear`、`git worktree remove -f|--force`、`git reset <旗標> --hard`。放行：`cwd`（或指令開頭 `cd` 的目錄）是 `.claude/worktrees/agent-*` 或 `.fankeel/worktrees/<id8>`，指令開頭 `cd` 的目標得是 worktree 本身或其下，且指令沒有 `..`、變數、或 worktree 外的絕對路徑（fankeel 暫存與 `.fankeel/build/` 的讀取除外）；`--` 之後每個字都當路徑。任何地方的 `rm` 只刪白名單路徑：全由一般字元組成，且以大小寫完全相符的 `.fankeel/build/`、`.fankeel/tmp/`、`/tmp/` 或 `$TMP/` 開頭；其他一律算 delete。heredoc 內文先遮掉再比對，餵給 shell 的 heredoc 不遮。
- `git rm`、`git branch -d/-D`、所有 `git push`、merge、launch 照樣是硬停：使用者在 design 決定不放行。

## 為什麼

- 2026-11-04 夜 verify agent 因 git push 停了 40 分鐘：`ask` 交給 `decider: 'person'` 是等人，不是拒絕；人不在時整條線停住。
- 30 個 session（10-29～11-05，22,307 次 shell 呼叫）若全程預答，delete 會攔 632 次。其中 464 次是 implementer 在自己的 worktree `git reset --hard` 歸零，48 次刪暫存，28 次是 heredoc 內文誤判；真正在主 checkout 刪東西的約 92 次。不細分，人一離開 build 幾乎每個 task 都會卡。
- `description` 是 agent 每次呼叫 shell 本來就寫的，拿它當「這條在做什麼」不必多一個步驟。

## 放棄了什麼

- 用 `git ls-files` 判定 tracked 讓 `git rm` 放行：使用者不放行 `git rm`，就不需要。
- push 到 `fk/*` 放行：實測只有使用者自己叫過 push，且這個專案 `land.push` 是 false。
- launch 只開本機頁時放行：人不在，開了也沒人看；排隊後回來再開。
- 回來時自動執行選到的指令：仍由 controller 在人在場時逐條跑，硬停照常 ask。（已由 [2026-11-11 plan 關卡交棒](2026-11-11-plan-handover.md) 修訂：`handoverAt` 有值時同樣排隊）

## 還沒驗的

- agent 收到排隊的 deny 後，在真實的 stage agent 裡是否繼續做別的事而不是停掉整站：只有 reason 文字引導。
