# Design — 硬停人不在時排隊、git 指令依可逆性細分

class: bounded　route: survey → design → plan → build → verify → land
frontend: 否 — band、Pane、station、/m 只在既有那一格多一個「+N」，不新增畫面，不畫 mockup。

## 一句話

人離開時（`leavingAt` 有值）硬停改回 `deny` 並把指令記進 `stopped` 清單，讓 agent 跳過這一步、繼續做不依賴它的事；人回來的第一句話把清單交給 controller 去問。同時把 delete／push 依「git 自己救不救得回來」細分。

## 0. 依據：30 個 session 的實測（10-29～11-05，22,307 次 shell 呼叫，含子 agent）

若全程預答，現行硬停會攔：delete 632、launch 41、merge 20、push 13。delete 的 632 次中，464 次（73%）是 implementer 在自己的 agent worktree 裡 `git reset --hard <base>` 歸零；48 次（8%）刪暫存；28 次（4%）是 heredoc 內文裡的字被誤判；主 checkout 裡真的刪東西的約 92 次（15%）。launch 幾乎都是用 Chrome 開 mockup 和 gate 頁。push 實際只有 4 次，都是使用者自己叫的。掃描腳本：`.fankeel/tmp/fkscan.js`。沒量到：有沒有哪一次刪除真的造成損失。

使用者在 design 的決定（11-06）：
- agent worktree 內的刪除放行，只限指令沒碰到 worktree 外的路徑。
- 刪 `.fankeel/build`、`.fankeel/tmp` 與暫存放行。
- `git rm`、`git branch -d`、push 到 `fk/*` 不放行，照樣排隊。
- 排隊的指令要留給使用者回來時查看，每條附上 agent 說明它是做什麼的，並給一份可以執行的腳本。launch 也走這條路。

## 1. 排隊（TODO：硬停在人不在時改為排隊）

- 每一條排隊紀錄存 `{kind, command, why, cwd, at}`。`why` 取 Bash／PowerShell 工具輸入裡的 `description`，也就是 agent 自己寫的「這條在做什麼」；`cwd` 取 payload 的 `cwd`。不用 agent 多做任何事。
- 使用者回來的第一句話（`hooks/inject.js`，在 `clearAway` 之前）：清單非空時，寫出 `.fankeel/build/task-<started>/queued.sh`，每條前面加註解（時間、kind、why），並 `cd` 到記下的 `cwd`，整份腳本預設不執行任何一條（每條都是註解掉的指令）；同時注入一行，要 controller 把每條的 why 和指令列給使用者，用 AskUserQuestion 多選問要跑哪幾條，再逐條執行。這時人在場，硬停照常 ask，由使用者點頭。
- 排隊時記下的 HEAD 若和回來時不同，腳本在那條旁邊註明「排隊後 HEAD 已移動，先確認」。

- `lib/guard.js` `preanswerStop(data, command)`：`leavingAt` 是數字時回排隊的 reason（`fankeel: queued while you are away — …: skip this step, carry on with work that does not need it, list it under 還剩什麼 in your handoff`）；只有預答、人在場時照舊回 `ask` 的 reason。
- `hooks/guard.js`：排隊時發 `permissionDecision: 'deny'`，否則照舊 `ask`；兩種都呼叫 `setStopped`。掃描擋下時照舊不寫。
- `lib/registry.js` `setStopped` 改成附加到清單 `stopped: [{kind, command, why, cwd, head, at}]`：同一條指令（`command` 加 `cwd`）不重複，最多 20 條，滿了丟最舊的。腳本裡寫完整指令，畫面顯示時才切 120 字。新增 `stoppedOf(data)`，讀舊的單一物件也當成一條。
- `lib/mobile.js`、`lib/station.js`、`hooks/pane-band.ts`、`hooks/pane-status.ts`：顯示最新一條，後面加 `+N`。TS 兩處各寫一份小的 normalizer（mod 不能 require lib）。
- `hooks/mod.ts:24-27` 註解改正：ask 交給人是「等人」，不是「沒人就拒絕」；排隊走的是 deny，不經 decider。

## 2. git 細分（TODO：git 指令依可逆性細分硬停）

新指令都歸入既有的 `delete` 類，不新增類別——已預答的 task 存的 `stops` 清單才不會漏掉新類。

| 指令 | 現在 | 之後 | 理由 |
|---|---|---|---|
| delete 類任一指令，`cwd` 在 agent worktree（`.claude/worktrees/agent-*`、`.fankeel/worktrees/`）內，且指令裡沒有 worktree 外的路徑（沒有 `cd`／`-C` 到外面，也沒有指向外面的絕對路徑） | 停 | 放行 | worktree 整個可丟；實測佔 delete 的 73% |
| `rm`／`Remove-Item`，每個路徑都在 `.fankeel/build/`、`.fankeel/tmp/`、`mktemp` 的目錄或系統 temp 下 | 停 | 放行 | 暫存；實測 8% |
| heredoc 內文（`<<'EOF'` 到 `EOF`）裡出現的字 | 誤判 | 先遮掉再比對 | 實測 4% 是誤判 |
| `git rm`（任何形式）、`git branch -d`／`-D` | 停 | 停 | 使用者決定不放行 |
| 其他 `rm`／`del`／`rmdir`／`Remove-Item` | 停 | 停 | — |
| `git reset [旗標…] --hard`（含 `-q --hard`） | 漏 `-q` | 停 | 正則補上中間的旗標 |
| `git clean`（無 `-n`／`--dry-run`） | 不攔 | 停 | 刪掉未追蹤的檔 |
| `git checkout -- <path>`、`git checkout .`、`git restore`（不只 `--staged`） | 不攔 | 停 | 丟掉未提交的改動 |
| `git stash drop`／`clear` | 不攔 | 停 | — |
| `git worktree remove -f`／`--force` | 不攔 | 停 | — |
| `git push`（任何目的地） | 停 | 停 | 使用者決定不放行；實測只有使用者自己叫過 |
| launch（含用 Chrome 開本機頁） | 停 | 停 | 排隊後列在回來的清單和腳本裡 |

survey 第三點的 `git ls-files` 不用做：`git rm` 不放行，所以不需要判定 tracked。

## 3. 決策

- 新增 `docs/03-decisions/2026-11-06-away-queue.md`，修訂 11-03 的 `:8,17` 與 11-05 的 `:8,18`（「等人」、`stopped` 是單一物件），並在兩份舊檔各加一行指過去。

## 檔案

| file | change | dispatch |
|---|---|---|
| lib/guard.js | HARD_STOPS 細分；preanswerStop 分 leaving／present | implementer, sonnet |
| hooks/guard.js | leaving 時發 deny | implementer, sonnet |
| lib/registry.js | stopped 改清單＋stoppedOf | implementer, sonnet |
| hooks/inject.js | 回來時寫 queued.sh、注入清單與「多選問要跑哪幾條」 | implementer, sonnet |
| lib/mobile.js、lib/station.js、hooks/pane-band.ts、hooks/pane-status.ts | 最新一條＋`+N` | implementer, sonnet |
| hooks/mod.ts | 註解改正 | implementer, sonnet |
| docs/03-decisions/2026-11-06-away-queue.md＋兩份舊決策 | 新決策＋指過去的一行 | implementer, sonnet |
| tests/guard-preanswer.test.js、tests/away-queue.test.js（新）、tests/phone-stop.test.js、tests/mod-decider.test.js、tests/mobile-away.test.js | 斷言 | 隨各自的實作 task |

proves it done: 新的 tests/away-queue.test.js 現在會失敗，之後通過：
- `leavingAt` 有值時，`git push origin main` 得到 `deny` 加排隊 reason，`stopped` 長度 1，`why` 等於工具輸入的 `description`；同一條再跑一次，長度仍是 1。
- 只預答、沒有 `leavingAt` 時，仍是 `ask`。
- 回來的那一句話寫出 `queued.sh`（每條都註解掉，附 why 和 cwd）並注入清單，然後才清掉。

guard-preanswer 的新案例：
- `cwd` 在 agent worktree 內的 `git reset --hard abc` 和 `rm -rf .fankeel/tmp/x` 不再命中；同一個 worktree 裡 `cd F:/ymlab/fankeel && rm a.js` 仍命中。
- `cat > x.js <<'EOF'` 內文裡的 rm 不命中。
- `git clean -fd`、`git reset -q --hard`、`git checkout -- a.js`、`git rm a.js` 命中 delete。

產出物的檢查：band 和 /m 顯示的 `+N`、`queued.sh` 的條數，三者與 `stoppedOf` 的長度一致；把 `.fankeel/tmp/fkscan.js` 對同樣 30 個 session 重跑，delete 命中從 632 降到約 92。
against the map: lib/guard.js、hooks/guard.js（map.md:55,66）只改硬停那一段，掃描、唯讀 agent、controlled stage 的 deny 不動；與 current 頁不衝突。
unverified: agent 收到排隊的 deny 後，在真實的 stage agent 裡是否真的繼續做別的事，而不是把整站停掉——只有 reason 文字在引導它。
spec: .fankeel/build/task-20261105T221424/design-3.md

```json gate
{"questions":[{"header":"Design→Plan","question":"Design -> Plan | fankeel : 硬停人不在時排隊、git 指令依可逆性細分","options":[{"label":"Go to Plan (Recommended)","description":"照 design-3.md：人離開時硬停改 deny 並排隊（附 agent 的 description 與 cwd），回來時寫 queued.sh、多選問要跑哪幾條；worktree 內刪除與刪暫存放行，git rm／branch -d／push／launch 照樣排隊。"},{"label":"Stay in Design","description":"未定：none。"},{"label":"暫停","description":"停在 design，不進 plan。"}],"multiSelect":false}]}
```
