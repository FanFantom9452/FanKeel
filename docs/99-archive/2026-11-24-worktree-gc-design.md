---
status: current
---

# worktree gc：讓 worktree 不再堆積

2026-11-24 手清了 41 個 worktree 和約 20 個孤兒目錄。收尾集中到現有的 `residue.js --sweep`，不另起 `worktree.js`：sweep 的呼叫方只有 `scripts/land.js:422` 和它自己的 CLI，擴充它每次 land 就生效；兩小時安靜與 `git cherry` 兩道門（`scripts/residue.js:453`、`:466`）照用。四個開放點的判決：[2026-11-24-worktree-gc-open-points](../90-agent/judgements/2026-11-24-worktree-gc-open-points.md)，`pick: 1A+2C+3B+4C`。

## 實測（2026-11-24，Node 24.21、Git 2.56.0.windows.2）

- `fs.rmSync(dir, { recursive: true })` 不穿過 junction：目錄刪掉，junction 的目標檔還在。
- `git worktree remove --force` 也不穿過，但刪不掉含 junction 的目錄：登記解除，殘殼留下。今天的 6 個 `station-ui/node_modules` 殘殼就是這樣來的。
- 被忽略的檔案不擋 `git worktree remove`（`scripts/commit.js:220-221`），擋住的是刪目錄那一步，所以補刪殘殼不需要 `--force`。

## 1. 殘殼補刪，三處共用

- 新增 `lib/worktree.js` 的 `removeWorktree(root, dir, { force })`：先 `git worktree remove`，`force` 為真才帶 `--force`；remove 成功後目錄還在，才 `fs.rmSync(recursive, force, maxRetries: 3)`；回傳 `{ removed, left, refused }`。
- `scripts/commit.js:239` 與 `scripts/land.js:350` 改用它，**不帶 `force`**：git 拒絕髒樹的那一層保護照舊（`scripts/commit.js:218-221`），land.js 從此會檢查目錄是否真的不在了。
- 只有 sweep 對已經通過 `sweepable()` 的 worktree 帶 `force`。

## 2. sweep 自動刪的種類

- `fk/<id8>` 分支與它的 `.fankeel/worktrees/<id8>`：registry 裡 id 以 `<id8>` 開頭的 entry 已 stood down 或不存在、`git cherry HEAD fk/<id8>` 沒有 `+`、`sweepable()` 通過，就移除 worktree 並 `branch -D`。sweep 不寫那筆 entry（Invariant 1：不寫別的 session 的檔）；改由 `task.js adopt`（`scripts/task.js:1805`）在抄 `worktree` 欄位前檢查目錄還在，不在就不抄並印一行 `worktree: <path> 已不在，沒接`。entry 還 active 的一律 kept，理由寫「session <id8> 還在」。
- 孤兒目錄：`.fankeel/worktrees/` 底下任何沒有登記的目錄，和 `.claude/worktrees/agent-*` 一樣，兩小時沒動就刪。
- 暫存樹：登記路徑在 `os.tmpdir()` 底下、路徑本身或上層目錄名合 `^fankeel-(ab-pin|base|drive-plugin)-` 的 worktree（`ab-pin` 由 `tests/ab-build-verify.test.js:39` 建在 `<tmp>/fankeel-ab-pin-X/wt`，`base` 由 `scripts/suite.js` 建，`drive.js` 是 `<tmp>/fankeel-drive-plugin-<pid>-<ts>` 本身），HEAD 超過 24 小時、而且沒人在用——建立超過 24 小時（看它的 `.git` 檔的 mtime，讀不到才看目錄的）、`touchedSince` 找不到兩小時內改過的檔（讀不到的路徑一律留下）——才 `worktree unlock` 再 `removeWorktree(force)`，不論有沒有 `locked`；`drive.js` 與 `suite.js` 可能用超過一天的舊提交建樹，只看 HEAD 會刪掉另一個 session 正在跑的樹。留下的照樣在 kept 寫理由。同名但沒登記的暫存目錄，只有它或下一層的 `.git` 檔指回這個 repo 的 git 目錄、且超過 24 小時才刪；別的 checkout 的暫存樹不碰（land 的測試會掃真實的 `%TEMP%`）。暫存樹不看 `git cherry`：它們本來就是丟棄用的。
- 手建、不合任何樣式的（例如 `mainck`）不刪，只算進第 4 節的數字。

## 3. 「已落地」多一條路

- `git cherry` 標 `+` 的 commit，若 HEAD 的歷史裡有一筆 `作者、author date、subject` 三者相同的 commit，而且 `+` 那筆 `git show --format= -U0` 的增刪行都在 HEAD 那筆的同類行裡，就當作已落地。cherry-pick 和 rebase 保留 author date，所以換了 hash 也對得上；落地後再 `--amend` 或 squash 也不改這三項，所以要比增刪行，多出來的修補才不會隨 `branch -D` 遺失。
- 比的是行的集合，不管在哪個檔、出現幾次。重複的一行、搬到別的檔的文字都算包含在內；只改二進位檔、權限或檔名的 commit 沒有增刪行，一律算包含。這是已知、接受的限制：要騙過它，得在同一個作者、author date、subject 底下只動這幾種東西。
- 重派後的舊 worktree（新 implementer 寫出新的 author date）仍判為未落地、kept；它們靠第 4 節的提醒交到人手上，不猜。
- 有未提交檔的 worktree 照舊 kept，不猜它的 diff 是否已進 main。

## 4. 數字與提醒

- `residue.js` CLI 加 `--dry-run`：印 sweep 會刪與會留的清單，不刪任何東西，背後是 `sweep(root, { dryRun: true })`。
- `orient.js` 在有閒置或可清的 worktree 時印一行（只有活著的 session 的 worktree 時不印）：`worktrees: <閒置數> 閒置 (<可清數> 可清 — residue.js --sweep)`。orient 從不寫入（`scripts/orient.js:17`），只印數字。
- **閒置**＝registry 沒有 active entry 指著、且過了兩小時安靜期的登記 worktree。build 會同時開到 `dispatch.inflight` 個 implementer worktree，所以登記總數不拿來比上限。
- 新 profile 鍵 `worktree.limit`（整數，內建 `10`）。閒置數超過時，orient 那一行結尾加 `— 超過 worktree.limit <n>`，land 報告也印同一行並列出每個 kept 與原因，照 `branch.limit` 的先例（`scripts/task.js:2172-2178`、`hooks/gate.js:563-568`）：land gate 缺這一行就退回。不擋任何建立。

## 5. 觸發點與收尾責任

- sweep 是唯一刪「沒正常結束」的 worktree 的程式。建立方抓不到自己被殺（`drive.js`、`suite.js`、`tests/ab-build-verify.test.js` 都已有 finally，沒有 signal handler），只有事後掃得到。
- 觸發點兩個：land 收尾（現有，`scripts/land.js:422`），以及 `task.js start` 在 `git worktree add`（`scripts/task.js:1530`）之前。start 時 sweep 失敗只印訊息、不擋 start，和 `:744` 對 git 拒絕的處理一樣。
- 不做：`commit.js` 失敗路徑刪 worktree（`:166-171` 刻意留給重派）、`task.js down` 刪 `fk/<id8>`（`:1682-1684` Invariant 5，down 也代表暫停）、給 `ab.sh` 加 trap（它的 worktree 不在暫存目錄）。

## 6. Desktop app 的 `claude/*`

- sweep 自己永遠不刪 `claude/*` 分支與非 agent 的 `.claude/worktrees/<name>`：repo 裡沒有能判斷那個 session 是否還開著的東西。
- 符合「已落地（cherry 或第 3 節）＋沒有 worktree 或 worktree 乾淨＋24 小時沒動」的，land 收尾時合成**一題** AskUserQuestion：一個選項全部刪、一個選項留著。離開模式不問，列進收工清單。這個 24 小時門檻會排除還在用的分支。
- 這把已上線的承諾（`docs/90-agent/records/2026-11.md:83`「桌面 app 的 worktree 不會被碰」，源頭 `docs/90-agent/todo/land-11.md:22`「跳過仍在使用的」）留著：程式不碰，人確認才刪。

## 不做

- 不新增 `worktree.js` 指令。
- 不比對未提交 diff。
- 不擋任何 worktree 的建立。

## 驗證

`tests/residue-sweep-gc.test.js`，現在會紅，做完會綠。在暫存 repo 裡建：(a) stood-down session 的 `fk/<id8>` worktree，已落地；(b) active session 的 `fk/<id8>` worktree；(c) 25 小時前、`locked initializing` 的 `fankeel-ab-pin-*` 暫存樹；(d) HEAD 是 cherry-pick 換過 hash 的 `agent-*` worktree；(e) 含一個 junction（非 Windows 用 symlink）指向 repo 外目錄的 `agent-*` worktree；(f) `.fankeel/worktrees/` 下沒登記的目錄；(g) 已落地、24 小時沒動的 `claude/x` 分支。跑 `sweep()` 後 a、c、d、e、f 的目錄都不在，b 與 g 還在，junction 的目標檔還在；adopt a 的 entry 時不抄 `worktree`、印出已不在；`dryRun` 回報同樣的清單卻什麼都沒刪，並把 g 列為待確認。另一條：`removeWorktree` 不帶 `force` 時，有改過 tracked 檔的 worktree 被 git 拒絕、目錄完整。產物檢查：orient 印的可清數等於同一次 dryRun 的清單長度。
