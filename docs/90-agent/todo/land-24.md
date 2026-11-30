---
label: land
title: land 併回｜撞名未追蹤檔
description: 現在：`scripts/land.js:255-264` 併回前只查 worktree 有沒有未 commit 的東西，不查主 checkout 的未追蹤檔；`scripts/task.js:1055` foundRefusal 只讀主 checkout 的 TODO 編號，逼 session 把分支上的 TODO 複製過去。缺什麼：併回前把撞名的未追蹤檔移開。不補會怎樣：task-20261128T145612 交棒中 land 卡住等人 142 分（`docs/90-agent/judgements/2026-11-29-neighbour-task-slow.md`）。
state: decision
accept: 15063dfbc6bd8d4e11c12c197ee942dab189665cdf532561334504b163dbebd5
---

來源：/fankeel-ask, docs/90-agent/judgements/2026-11-29-neighbour-task-slow.md, scripts/land.js:255-264

`docs/90-agent/judgements/2026-11-29-neighbour-task-slow.md` 的根因：plan 把 TODO commit 在分支上，又把主 checkout 未追蹤的 inject-8、9、10 搬進分支；foundRefusal 只讀主 checkout，session 只好把分支的 TODO 複製過去（`queued.sh:140` 自承「為 foundRefusal 複製」，audit 換 land 時又複製了 todo-12、todo-13）；`land.js merge` 先跑 11.8 分全套測試才在 git merge 撞到這些未追蹤副本；交棒中刪檔一律 deny（`docs/90-agent/reference/enforcement.md:119`，例外只有 land 的 merge 和任務自己的 `land.js clean`）；卡住項目附的刪除指令漏了第 8 份 upstream-1，使用者刪完重跑又被擋 28 分，雖然 `build.md:31`（04:00）早已把 upstream-1 列在要刪的清單。卡住這塊和 11-16 那次同一家（交棒擋住 land 收尾），它的修法「人回到 land 開口就結束交棒」這次幫不上，因為人不在。和 11-20 那次半同型：一樣是「重工加沒人在場時卡住」，但這次重工不是最大塊，卡住的原因也不是權限詢問。

估計：這次可省約 142 分，約全程 23%；只在使用者不在時才省這麼多，人在場時約省幾分鐘。`land.js merge` 本來就是交棒的例外，不需要新權限；但「自動移開主 checkout 的未追蹤檔」是政策決定，所以本條是 decision，動工前先問使用者。

同一份裡的其他否定句（todo.js new --from 要求帶上）：brief 要 reader 核對背景、不要照抄）；不在磁碟根目錄或整個 `.fankeel` 跑 find／grep -r，本條的實作與測試只用 git 列未追蹤檔；mutation 目錄數與派工數讀不到（逐字稿已刪，不可得）；交棒中 session 照規定不能自己搬（刪）主 checkout 的檔，所以移開要由 `land.js merge` 自己做；`suite.js` 在 worktree 裡不能用（`BUILD/verify.md:6`），所以驗收用 `node --test` 直接跑。

上面那份說兩件（land.js 移開、foundRefusal 改讀 worktree）都沒有既有 TODO；這裡併成一條，因為單改 foundRefusal 只讓 8 份副本裡 5 份不產生，inject-8、9、10 仍擋路，省不到那 114 分，兩件要一起驗。相鄰但不是這件事的條目：away-16（離開時權限詢問改 deny）、todo-13（lint 拒絕還不存在的測試檔）、build-23（修正輪也要有審查者）。
## 要做的
- scripts/land.js：merge 在第 258 行檢查 worktree 之後、跑全套測試與第 264 行 `git merge` 之前，算出分支新增的路徑（`git diff --name-only --diff-filter=A <base>...<branch>`）和主 checkout 的未追蹤檔取交集；撞到的檔移到 `.fankeel/build/<task>/moved-untracked/`（移開，不刪），在 land 輸出與 land-log 列出，然後照常併回。內容與分支相同或不同都只移開，不比對。
- scripts/task.js：foundRefusal（第 1055-1056 行）在任務有 worktree 時讀 worktree 的 TODO 編號，不再讀主 checkout，session 就不必把 TODO 複製到主 checkout。
- tests/land-untracked-clash.test.js（新檔）：主 checkout 有一份與分支新增路徑同名的未追蹤檔時，`land.js merge` 併回成功、那份檔出現在 moved-untracked/、輸出列出它的路徑；另一案：任務有 worktree 時 foundRefusal 讀得到只在分支上的 TODO 編號。
## 驗收
- user: docs/90-agent/todo/land-24.md 「同意 land merge 自動把主 checkout 撞名的未追蹤檔移到任務 build 資料夾」
- run: node --test tests/land-untracked-clash.test.js
## 不算完成
- limit: scripts/land.js 不得刪除主 checkout 的未追蹤檔，只能移開
- skip: 只改 foundRefusal 而 land merge 遇到撞名未追蹤檔仍然失敗
- skip: 撞名檢查放在全套測試之後，撞牆前仍先空跑一次 suite

驗收改過：2026-11-29 cold read 第 2 輪：補 todo-12、13 副本、build.md:31 已列 upstream-1、與 11-16 同家
