---
status: decision
last_verified: 2026-11-16
---

# 從基底分支打快照 tag（11-16）

一句話：`scripts/land.js tag` 在專案 repo 基底分支的 HEAD 打 annotated tag，預設名 `snap-YYYY-MM-DD`，同名已存在就依序加 `-2`、`-3`；不在基底分支上就拒絕。這一頁推翻 [2026-10-02 worktree 開發習慣](2026-10-02-worktree-habit.md)「沒做的」裡「不打 tag」那半句，但只放寬到「從基底打快照 tag」這一種。

來由：Trovara 的 `feat/role-workbench` 是刻意開的主題線，領先 main 667 筆、落後 13 筆（[判決](../90-agent/judgements/2026-11-15-trovara-branch-skill-gaps.md)）。主題線併回 main 時，沒有一個點可以指著說「併回前的 main 在這裡」。設計見 [branch-gap design](../90-agent/plans/2026-11-16-branch-gap-design.md) §6。

## 決定

- `land.js tag [--name <名>] --session <id>`：專案 repo 是條目的 `project`，不是 state 根；它在 `baseOf` 認出的基底分支上才打，`git tag -a <名> -m 'snapshot <名>'`，印 `land.js: tagged <名> at <sha 前 8 碼>`。
- `--name` 給的名字已存在就拒絕，不移動、不覆寫既有 tag。
- 只在本地打，不 push；推不推仍由 land skill 的推送題決定。
- land skill：併回的分支是 `branch.theme` 宣告過的主題線時，問一次「打快照 tag？」；其餘情況不問，使用者自己說要才打。

## 為什麼

- 2026-10-02 那行「不 push、不打 tag」沒寫理由；那時合併的只有短命的 `fk/<id8>` 分支，沒有值得標記的點。
- 只從基底打，tag 指的永遠是 main 上的一點，不會留下指向沒併回分支的標記。

## 放棄了什麼

- hotfix、凍結、release 分支，以及它們的 tag。
- `land.js merge` 自己打 tag：兩條合併路徑照舊不打。
- 自動推 tag 到遠端。
