---
status: design-intent
task: task-20261115T170642
judgement: docs/90-agent/judgements/2026-11-15-trovara-branch-skill-gaps.md
survey: docs/90-agent/records/task-20261115T170642/survey-2.md
---

# 分支離 main 多遠：量、說實話、問（design）

一句話：新增一個量距離的 `lib/branchgap.js`，land、start、station 都讀它；
land 在「沒 worktree、不在基底分支」時不再記 `merge`，一律問併回或留；
其餘五項（起跑、未推送、agent 分支、主題線與快照 tag、`profile show`）都掛在同一個量法上。

起因是 Trovara：十個任務記 `merge`，main 一筆沒收到，`feat/role-workbench`
領先 667、落後 13、沒推約 1,395 筆（判決 96）。使用者在 2026-11-16 的討論定了下面每一條的行為。

## 1. 量距離 — `lib/branchgap.js`

- `gap(dir)` 回 `{ branch, base, ahead, behind, days, unpushed, remotes }`；不是 git repo 回 `null`，從不 throw。
- `base` 的認法從 `scripts/task.js:1771` 的 `onBase` 抽出成 `baseOf(dir)`：`origin/HEAD` 指的那條，沒有就 `main`，再沒有 `master`；`onBase` 改呼叫它，行為不變。
- `ahead`／`behind` 用 `git rev-list --left-right --count <base>...HEAD`；`days` 是 `<base>..HEAD` 最舊那筆 commit 的 committer 日期到今天的整天數，`ahead` 為 0 時是 0。
- `unpushed` 用 `git log --oneline --branches --not --remotes` 的筆數，與 `lib/settingsuggest.js:81` 同一個算法，那裡改呼叫這裡，不留兩份。
- `line(g)` 印一行：`branch: feat/x → main  領先 667、落後 13、離開 8 天、沒推 1395`；在基底上時印 `branch: main  沒推 N`。
- `over(g, limit, theme)` 回超過的理由字串或 `null`：主題線宣告過的分支看到期日，其餘看 `branch.limit`。

## 2. 兩個 profile 新鍵 — `lib/profile.js`

- `branch.limit`：自由值 `<天>d,<筆>`，內建 `3d,100`，先到先算；解析函式照 `phone.hold` 那種 `free` 寫法放在 `KEYS` 旁。
- `branch.theme`：自由值，逗號分隔的 `<分支>@<YYYY-MM-DD>`，例如 `feat/role-workbench@2026-11-30`；宣告的是「刻意開的主題線，預計這天回 main」。不新增物件值的鍵（`KEYS` 只收扁平值，`lib/profile.js:21`）。
- `docs/01-guide/profile.md` 的鍵表加這兩列。

## 3. land 說實話 — `scripts/task.js`、`scripts/land.js`、`skills/fankeel-land/SKILL.md`

- `LAND_VERBS`（`scripts/task.js:73`）加 `stay`，記成 `{ integration: 'stay', branch }`；`lib/profile.js:651` 的 suggest 計數像 `direct` 一樣排除它。
- `task.js land merge` 在「條目沒 worktree、suite 紀錄沒 tree、專案根不在基底分支」時拒絕，訊息寫出目前分支與距離行，並指名兩條路：`land.js merge --branch <分支>` 後再 `task.js land merge --from <分支>`，或 `task.js land stay`。
- `task.js land merge --from <分支>` 記 `{ integration: 'merge', from }`；不帶 `--from` 而在基底上照舊記 `direct`。
- `task.js land` 每次都在輸出加距離行，並把 `{ ahead, behind, days, unpushed }` 寫進 `d.land.gap`。
- `land.js merge --branch <分支>`：工作樹不乾淨就拒絕；`git switch <base>`、`git merge --no-ff <分支>`，訊息與 trailer 和 `fk/<id8>` 那條相同（`scripts/land.js:132`）；衝突時 `merge --abort` 並切回原分支，exit 1。suite 由 skill 在 main 上跑，紅了照 `fk/` 那條的既有退回步驟。
- land skill 第 6 步：專案根不在基底分支又沒有 worktree 時，**`land.integration` 的預設不算數**，一律用 AskUserQuestion 問「併回 main／留在分支」；選併回才跑上面兩步。
- 超過 `branch.limit`（或主題線到期）且 `unpushed > 0` 時，land skill 問「推所有遠端？」，答是就對 `git remote` 列出的每一個都 `git push`；沒超過只印距離行。`land.push` 的預設在這題同樣不算數。

## 4. 起跑看分支 — `scripts/task.js`、`skills/fankeel/SKILL.md`、`lib/stages.js`

- `task.js start` 在不開 worktree 時算 `gap(專案根)`，條目寫 `branch: { name, base, ahead, behind }`，輸出加距離行。
- 不在基底、且這條分支不在 `branch.theme` 裡時，輸出多一行 `ask: 切回 <base> 或疊在 <分支> 上`；fankeel skill 說主控看到這行就 AskUserQuestion 問一次。選切回：工作樹乾淨才 `git switch <base>`，不乾淨就說出未提交的檔數、不切。宣告過的主題線只印距離行、不問。
- survey 的規則（`lib/stages.js`）要求 survey 報告抄進那條距離行，gate 的 `plain.risk` 帶它。
- INIT 規則（`lib/stages.js:162`）加一題：工作線是哪條、多久回 main 一次；答案寫成 `branch.limit` 與 `branch.theme`。

## 5. agent 分支清乾淨 — `scripts/commit.js`、`scripts/land.js`

- `scripts/commit.js:217`：`symbolic-ref` 取不到分支名（implementer 先 detach 了）時，從 worktree 目錄名 `agent-<x>` 推出 `worktree-agent-<x>`；那條分支存在、且 `git cherry <base> <分支>` 沒有 `+` 行，才 `branch -D`，否則留下並說出來。
- `land.js clean` 的掃描改看專案 repo（`projectRoot`），不看 state 根（`scripts/land.js:233`，TODO land-18）；仍用 `scripts/residue.js:475` 的 cherry 判斷。
- Trovara 那 66 條的一次性清理不在這個任務裡，是之後的 Trovara 實戰任務。

## 6. 快照 tag — `scripts/land.js`、land skill、新決策頁

- 新決策頁 `docs/03-decisions/2026-11-16-snapshot-tag.md` 推翻 `2026-10-02-worktree-habit.md:28` 的「不打 tag」，只放寬到「從基底打快照 tag」；hotfix、凍結、release 分支仍不做。
- `land.js tag [--name <名>]`：在基底分支 HEAD 打 annotated tag，預設名 `snap-YYYY-MM-DD`，同名已存在就加 `-2`；不在基底上拒絕。
- land skill：併回的分支是 `branch.theme` 宣告過的主題線時，問一次「打快照 tag？」；其餘情況不問，使用者自己說要才打。

## 7. `profile show` 讀對根 — `scripts/task.js`

- `projectRootFor`（`scripts/task.js:1263`）沒給 `--project` 時，先看 cwd 的 `git rev-parse --show-toplevel`；那個目錄在 registry 根底下且有 `.fankeel/profile.json`，就用它，否則照舊退回 registry 根。

## 8. station 顯示

- `lib/taskcard.js:245` 讀 `d.land.gap`，任務卡在收尾那行後面加「領先／落後／沒推」三個數；沒有 `gap` 的舊條目不顯示。

## 測試（先紅後綠）

- `tests/branchgap.test.js`：暫存 repo，main 上 2 筆、分出 `feat/x` 3 筆、main 再 1 筆 → `ahead 3、behind 1`；無遠端時 `unpushed` 等於全部筆數；`over` 在 `3d,100` 與主題線到期日各一例。
- `task.js land merge` 在 `feat/x`、無 worktree 的 fixture：現在記 `merge`，改後 exit 1 且訊息含 `land stay`；`--from feat/x` 記 `merge` 與 `from`。
- `land.js merge --branch feat/x`：合進 main 後 `git log --merges` 多一筆；工作樹髒時拒絕。
- `commit.js`：detached 的 `agent-<x>` worktree，現在留下 `worktree-agent-<x>`，改後被刪；有未落地 commit 時仍留下。
- `profile show`：在 registry 根下的子目錄 repo 裡跑，印那個 repo 的 profile 路徑。
- 產物自我核對：`task.js land` 印的距離行與寫進 `d.land.gap` 的數字出自同一次 `gap()`，測試比對兩者相等。

## 先後

away-stuck（task-20261115T080608）還在 build，也動 `scripts/task.js`、`scripts/commit.js`。本任務的 build 排在它 land 之後；plan 可以先寫。
