---
status: design-intent
---

# worktree gc：讓 worktree 不再堆積

2026-11-24 手清了 41 個 worktree 和約 20 個孤兒目錄。它們來自四個建立方，各有一個沒人收尾的缺口。這份設計把收尾集中到現有的 `residue.js --sweep`，不另起 `worktree.js`：sweep 已經在 land 收尾時跑（`scripts/land.js:422`），已經有「兩小時內沒人動過」與 `git cherry` 兩道門（`scripts/residue.js:466`），缺的只是它認得的種類。

## 實測（2026-11-24，Node 24.21、Git 2.56.0.windows.2）

- `fs.rmSync(dir, { recursive: true })` 不穿過 junction：目錄刪掉，junction 的目標檔還在。
- `git worktree remove --force` 也不穿過，但它刪不掉含 junction 的目錄：登記解除，殘殼留下。今天的 6 個 `station-ui/node_modules` 殘殼就是這樣來的。
- 所以缺口不是刪錯，是 git 刪完沒有人補刪殘殼。

## 1. 殘殼補刪，三處共用

- 新增 `lib/worktree.js` 的 `removeWorktree(root, dir)`：`git worktree remove --force`，之後目錄還在就 `fs.rmSync(recursive, force, maxRetries: 3)`，回傳 `{ removed, left }`。
- `scripts/residue.js` 的 sweep、`scripts/land.js:350` 移除 `.fankeel/worktrees/<id8>`、`scripts/commit.js:239` 移除 agent worktree，三處都改用它。land.js 從此會檢查目錄是否真的不在了。

## 2. sweep 認得的種類

- `fk/<id8>` 分支與它的 `.fankeel/worktrees/<id8>`：registry 裡 id 以 `<id8>` 開頭的 entry 已 stood down 或不存在、`git cherry HEAD fk/<id8>` 沒有 `+`、`sweepable()` 通過，就移除 worktree 並 `branch -D`。entry 還 active 的一律 kept，理由寫「session <id8> 還在」。
- 孤兒目錄：`.fankeel/worktrees/` 底下任何沒有登記的目錄，和 `.claude/worktrees/agent-*` 一樣，兩小時沒動就刪。
- 暫存樹：登記路徑在 `os.tmpdir()` 底下、路徑本身或上層目錄名合 `^fankeel-(ab-pin|base|drive-plugin)-` 的 worktree（`ab-pin`／`base` 是 `<tmp>/fankeel-ab-pin-X/wt`，`drive.js` 是 `<tmp>/fankeel-drive-plugin-<pid>-<ts>` 本身），HEAD 超過 24 小時就 `worktree unlock` 再 `removeWorktree`；不論有沒有 `locked`。同名但沒登記的暫存目錄超過 24 小時就刪。暫存樹不看 `git cherry`：它們本來就是丟棄用的。
- Desktop app 的 `claude/*` 分支、`.claude/worktrees/<非 agent->` 目錄：永遠不刪，只算進 orient 的數字。

## 3. 「已落地」多一條路

- `git cherry` 標 `+` 的 commit，若 HEAD 的歷史裡有一筆 `作者、author date、subject` 三者相同的 commit，就當作已落地。cherry-pick 和 rebase 保留 author date，所以換了 hash 也對得上；今天 4 個 `NOT-in-main` 的 HEAD 都是這種。
- 有未提交檔的 worktree 照舊 kept，不猜它的 diff 是否已進 main。

## 4. orient 顯示

- `orient.js` 在 worktree 數大於 0 時印一行：`worktrees: <登記數> (<可清數> 可清 — residue.js --sweep)`；可清數來自 `sweep(root, { dryRun: true })`，不刪任何東西。
- 登記數超過 profile 的 `worktree.limit`（新鍵，整數，內建 `10`）時，同一行結尾加 `— 超過 worktree.limit <n>`。只警告，不擋。

## 5. 建立方收尾

- `docs/90-agent/reports/evidence/2026-10-09-build-verify-ab/ab.sh` 是存證，不改；它中途被殺留下的樹由第 2 節的 24 小時規則接手。
- `drive.js`、`suite.js` 已有 `finally`，不動。

## 不做

- 不自動刪 `claude/*`：那是 Desktop app 的 session，fankeel 看不到它是不是還開著。
- 不比對未提交 diff。
- 不新增 `worktree.js` 指令：`residue.js --sweep` 就是 gc。

## 驗證

`tests/residue-sweep-gc.test.js`，現在會紅，做完會綠。在暫存 repo 裡建：(a) stood-down session 的 `fk/<id8>` worktree，已落地；(b) active session 的 `fk/<id8>` worktree；(c) 25 小時前、`locked initializing` 的 `fankeel-ab-pin-*` 暫存樹；(d) HEAD 是 cherry-pick 換過 hash 的 `agent-*` worktree；(e) 含一個 junction（非 Windows 用 symlink）指向 repo 外目錄的 `agent-*` worktree；(f) `.fankeel/worktrees/` 下沒登記的目錄。跑 `sweep()` 後 a、c、d、e、f 的目錄都不在、b 還在，junction 的目標檔還在；`dryRun` 回報同樣的清單卻什麼都沒刪。產物檢查：orient 印的可清數等於同一次 dryRun 的 removed＋orphans 數。
