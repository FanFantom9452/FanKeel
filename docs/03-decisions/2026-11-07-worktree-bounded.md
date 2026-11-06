---
status: decision
last_verified: 2026-11-07
---

# bounded 以上的任務開自己的 worktree，版本在合併後才升（11-07）

一句話：這個 repo 的 profile 改成 `worktree: bounded`，bounded 以上的任務在 `.fankeel/worktrees/<id8>`（分支 `fk/<id8>`）裡做；這類任務的版本號在 `land.js merge` 之後才在 main 上升，`lib/release.js` 的 `unbumped` 遇到 `fk/` 分支不再擋；不走 GitHub PR，也不讓 Claude 在 PR 上審。

來由在 [2026-11-06 判決](../90-agent/judgements/2026-11-06-git-workflow.md)（pick B，使用者答「不 push、不裝」與門檻 `bounded`），以及 task-20261106T192215 的 design 紀錄。修訂 [2026-10-02 worktree 習慣](2026-10-02-worktree-habit.md) 的「`worktree` profile 預設仍是 `false`」：內建值還是 `false`，只改這個專案的設定。

## 決定

- `.fankeel/profile.json` 設 `worktree: bounded`；`land.integration merge`、`land.push false`、`guard deny` 都不變。small 任務照舊直接在 main 上做。
- `lib/release.js` `unbumped(tree)`：`tree` 的 HEAD 在 `fk/<id8>` 時回 `null`，所以在 worktree 裡跑 suite 不用先升版（`tests/suite-release.test.js` 有測）。
- worktree 任務的 land 順序（`skills/fankeel-land/SKILL.md`、`docs/01-guide/development.md`）：worktree 裡跑 suite → `land.js merge` → 要發版的話在 main 上做 2a → `task.js land` → main 上跑 `npm test` → `land.js clean`。沒有 worktree 的任務順序不變。
- build 收尾前重跑 `tests/sources-doc.test.js`（`skills/fankeel-build/SKILL.md`）：`docs/90-agent/records/` 下的紀錄副本也算文件頁，引用了判決就要有 Cited by。

## 為什麼

- 2026-10-16 鄰座 session 把自己的 commit 打到別人開的分支上：分支屬於 checkout，不屬於 session，worktree 才能把它們分開。合併、遇到衝突就 abort、清理，`scripts/land.js` 本來就有。
- 版本號一次動 18 個檔（`scripts/version.js`），兩條平行分支各自升版一定會衝突；改成合併後在 main 上升，分支之間就沒有這個衝突。
- 門檻選 `bounded` 而不是 `true`：近 40 筆 commit 裡有 39 筆是文件或小修，每筆都開 worktree、多跑一次六分鐘的 suite 划不來。

## 放棄了什麼

- GitHub PR 加 Claude GitHub Action（`@claude` 審查、auto-fix）：main 比 `origin/main` 多 567 筆、從來不 push、沒有 `.github/`，10-29 的判決也拒過 CI；Gitea 不支援。要在本機請 agent 審查，用 verify 的 adversary、audit 或 `/code-review`。
- `worktree: true`：每個 docs 小改都要合併、多跑一次 suite。
- 刪 `claude/bold-clarke-b6690a`：上面有一筆 commit 沒進 main，等使用者決定。
