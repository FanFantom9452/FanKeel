---
status: decision
last_verified: 2026-11-16
---

# 收尾量分支離 main 多遠，不在 main 就問、不再假記 merge（11-16）

一句話：新增 `lib/branchgap.js` 量目前分支離基底分支多遠（領先、落後、離開幾天、沒推幾筆）；`task.js land merge` 在沒 worktree、又不在基底分支時拒絕，改成 `land.js merge --branch` 真的併回，或 `task.js land stay` 誠實記「留在分支」；起跑、survey、任務卡都印同一行距離，agent 分支併完就刪。

來由：Trovara 十個任務的 land 都記 `merge`，main 一筆也沒收到；`feat/role-workbench` 領先 main 667 筆、落後 13 筆、約 1,395 筆沒推（[判決](../90-agent/judgements/2026-11-15-trovara-branch-skill-gaps.md)）。設計見 [branch-gap design](../99-archive/2026-11-16-branch-gap-design.md)。

## 決定

- 量法只有一份：`lib/branchgap.js` 的 `gap`／`line`／`over`／`baseOf`，`onBase` 與 `lib/settingsuggest.js` 的未推送筆數都改呼叫它。
- 兩個新 profile 鍵：`branch.limit`（`<天>d,<筆>`，內建 `3d,100`）與 `branch.theme`（`<分支>@<YYYY-MM-DD>` 的主題線宣告）。
- land：`LAND_VERBS` 加 `stay`；不在基底又沒 worktree 時 `land merge` exit 1 並指名兩條路；`--from <分支>` 記真的併回；每次把距離寫進 `d.land.gap`。land skill 在這種情況下不理 `land.integration` 的預設，一律問併回或留；超過門檻又有沒推的就問推所有遠端。
- 起跑：不在基底、也不是宣告過的主題線時，`task.js start` 印 `ask:` 行，主控問一次切回或疊上去。
- `commit.js` 在 implementer 先 detach 的 worktree 上，由目錄名推出 `worktree-agent-<x>`，`git cherry` 乾淨才刪；`land.js clean` 改掃專案 repo。
- `profile show` 先看 cwd 所在的 repo。快照 tag 另見 [2026-11-16-snapshot-tag.md](2026-11-16-snapshot-tag.md)。

## 為什麼

- 假的 `merge` 讓使用者以為工作在 main 上，八個月後才發現；拒絕比默記便宜。
- 預設不算數：`land.integration merge` 是「在 main 上時直接合」的答案，不是「不在 main 時也當作合了」的授權。
- 門檻用天數與筆數先到先算，借 trunk-based development 的短命分支上限；主題線用宣告的到期日，因為刻意的長線本來就會超過三天。

## 放棄了什麼

- 預設開 worktree：Trovara 的 docker 與 E2E 綁在主 checkout，開了也不會用。
- 物件值的 profile 鍵：`KEYS` 只收扁平值，主題線改用逗號分隔的自由字串。
- 這次不清 Trovara 的 66 條 agent 分支、也不併回 role-workbench，那是之後的 Trovara 實戰任務。
