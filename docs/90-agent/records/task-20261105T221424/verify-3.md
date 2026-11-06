# Verify 報告 — 硬停人不在時排隊、git 指令依可逆性細分

結論：這次改動不能直接進 Land。快速套件比 build 時多紅一條（profile 表與 `lib/profile.js` 不同步），design 預期的 delete 數字沒達到，而且 `freeDelete` 放行了兩種不該放行的刪除。三件都要改程式，所以回 build。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session f5b464d1-4188-432e-9392-cac31bd6b991 --fast
suite: 6521 pass, 2 fail @ 2d05065f
not ok 2683 - docs/01-guide/profile.md holds exactly what regenerating the table produces
not ok 3533 - no frontmatter key nothing reads carries a repository path
```

```
$ node .fankeel/tmp/fkscan2.js 30   (同 30 個 session、22,588 次 shell 呼叫，每次呼叫把自己的 cwd 傳給 preanswerHit)
current HARD_STOPS would hit: {"push":29,"delete":169,"merge":20,"launch":41}
```

對照：不傳 cwd 是 238，傳了降到 169。design 說的是 632 降到約 92，沒有達到。剩下的 169 次中，約 98 次是 `S=$(mktemp -d) && rm -rf $S` 這類用變數指向暫存目錄的 rm（`insideOnly` 見到 `$` 一律不放行），約 26 次是 `cd <worktree> && git reset --hard` 但命令後面還有別的絕對路徑，15 次是主 checkout 的 `git checkout -- <檔>`。我沒有逐條證明這三類加起來剛好等於 169。另外 632 是舊資料量（22,307 次呼叫），現在掃的是多了幾個 session 的 22,588 次，兩者不完全同一份。

```
$ node --test tests/away-queue.test.js tests/guard-split.test.js tests/queued.test.js
ℹ pass 19   ℹ fail 0
```

- 人不在時 commit && push 一起跑 — held。`tests/away-queue.test.js:64-107` 真的啟動 hook：無敏感內容時是 deny 並帶 QUEUE_PREFIX 且排進清單；warn 模式的 deny 保留警告；block 模式保留掃描自己的 deny、不排隊。這些測試可以變紅（有一條斷言 block 時清單為空）。
- 排隊 deny 後 agent 的行為 — 未驗證。要真的看需要一個真實 stage agent 在人不在時撞到硬停，這裡跑不出來；只確認了 reason 文字叫它跳過、繼續做不需要的部分、在 handoff 的「還剩什麼」寫出來。
- delete 數字約 92 — did not hold（169）。
- 套件只紅一條 — did not hold，是兩條。`docs/01-guide/profile.md:50` 的 `gate.away` 列在 commit 690fc4610 被手改成「硬停在人不在時被拒絕並排隊」，但這頁由 `lib/profile.js:59` 的 `desc` 生成，那裡仍寫「硬停仍等人」，所以 `tests/profile-table.test.js` 變紅。這是本次分支造成的，修法在 `lib/profile.js`（程式），不是純文件，所以回 build。第二條 `tests/source.test.js` 指向 `docs/90-agent/todo/eval-3.md` 的 `scripts/eval.js`，由 5158fa508 引入，早於本次 BASE，不歸本次。
- 放行規則沒有放錯 — did not hold。我自己重跑確認兩處：(1) `lib/guard.js:458` 的 `scratchOnly` 不擋 `..`，`rm -rf .fankeel/build/../../src` 與 `rm -rf /tmp/../etc/x` 都回 null（直接放行）；(2) 在 agent worktree 裡 `git branch -D main`、`git stash clear`、`git worktree remove -f sibling` 也回 null，但分支、stash 是整個倉庫共用的，不會隨 worktree 一起丟掉。
- docs-check：7 條，全是 build 前就在的（`tour-record.js`、兩條 past-end、`BRIEF_MAX`、185 欄寬、兩個 bare-code），沒有新增。
- docs: `docs/01-guide/profile.md:50` 與 `lib/profile.js:59` 不一致，如上。
- fixed here: none（需動 `lib/profile.js`，不是純文件）。
- adversary: 一位 reviewer（sonnet）。我給它的證據檔路徑不存在（我的疏失），所以它沒有讀證據，只讀 `lib/guard.js:430-467` 提出上述兩個放行漏洞；我已自己重跑證實，兩條都成立 → build。它沒有核對「是否被跑過」，這部分是我自己做的。

reads:
lib/guard.js — scratchOnly 與 insideOnly 補 `..` 檢查；worktree 內只放行 worktree 本地的形式（reset --hard、clean、checkout --、restore）
lib/profile.js — 第 59 行 gate.away 的 desc 改成「硬停被拒絕並排隊」，再跑 `node scripts/profile-table.js`
.fankeel/tmp/fkscan2.js — 重跑 delete 數字的腳本（含 cwd）
tests/profile-table.test.js — 確認轉綠

```json gate
{"questions":[{"header":"Verify→Build","question":"Verify -> Build | fankeel : 硬停人不在時排隊、git 指令依可逆性細分","options":[{"label":"Back to Build (Recommended)","description":"回 build 修三件：lib/profile.js 的 gate.away desc 讓 profile 表轉綠；freeDelete 補 `..` 檢查並收回 worktree 內的 branch -D、stash、worktree remove；delete 數字（169，預期約 92）再評估是否要處理 $(mktemp) 變數"},{"label":"Stay in Verify","description":"不修，先決定 delete 數字 169 對 92 的落差算不算可接受，再回來"},{"label":"Go to Land","description":"帶著兩處放行漏洞與一條新紅測試直接 land；不建議"},{"label":"暫停","description":"先停在這裡，之後再接續"}]}],"next":"Verify 發現 profile 表紅、freeDelete 放行過寬、delete 數字未達預期，回 build 修"}
```
