---
status: design-intent
last_verified: 2026-11-16
---

# 分支離 main 多遠：量、說實話、問 — plan 索引

**Spec:** [2026-11-16-branch-gap-design.md](2026-11-16-branch-gap-design.md)
**Planned at:** 3b6a5ec12

spec 八節改動十四個檔，超過一份計畫三個 task、800 行的上限，所以照 fankeel-plan 的拆組規則切成五組。每組是一份一般 plan，`ledger.js --plan <組檔>` 原樣可用。組與組之間只透過下表的介面相連：一組用到另一組的名字，那個名字一定在 `## 共用介面` 裡，形狀照表寫。

切組的依據是 away-stuck（task-20261115T080608）。它還在 build，擁有 `scripts/task.js`、`scripts/commit.js`、`lib/stages.js`、`docs/02-architecture/pipeline.md`。所以本任務把不碰那幾個檔的工作放在 A、B 兩組先跑，碰到的 C、D、E 三組等 away-stuck land 之後，在它留下的程式上重讀再改。C、D、E 的計畫以函式名定位（`cmdLand`、`cmdStart`、`projectRootFor`、`onBase`、`landWorktree`、`INIT` 規則），不以行號定位，因為 away-stuck 會讓行號移動。

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `baseOf` | A | B, C | `lib/branchgap.js` 匯出 `baseOf(dir: string) → string \| null`：`git symbolic-ref --quiet --short refs/remotes/origin/HEAD` 有值時去掉開頭 `origin/` 回傳；否則 `refs/heads/main` 存在回 `'main'`；否則 `refs/heads/master` 存在回 `'master'`；都沒有或不是 git repo 回 `null`。從不 throw |
| `gap` | A | B, C | `lib/branchgap.js` 匯出 `gap(dir: string, now = Date.now()) → { branch: string \| null, base: string \| null, ahead: number, behind: number, days: number, unpushed: number \| null, remotes: string[] } \| null`。不是 git repo 回 `null`，從不 throw。`branch` 是 `symbolic-ref --quiet --short HEAD`，detached 時 `null`；`base` 是 `baseOf(dir)`；`base` 為 `null` 或 `branch === base` 時 `ahead`、`behind`、`days` 都是 `0`，否則 `git rev-list --left-right --count <base>...HEAD` 的左數是 `behind`、右數是 `ahead`；`days` 是 `<base>..HEAD` 最舊一筆的 committer 時間（`%ct`）到 `now` 的整天數（`Math.floor`），`ahead` 為 0 時是 0；`unpushed` 是 `unpushed(dir)`；`remotes` 是 `git remote` 的各行 |
| `unpushed` | A | A | `lib/branchgap.js` 匯出 `unpushed(dir: string) → number \| null`：`git log --oneline --branches --not --remotes` 的非空行數，git 失敗回 `null`。`lib/settingsuggest.js` 的同名函式與 `lib/profile.js` `suggest` 裡那一行都改呼叫它 |
| `line` | A | C | `lib/branchgap.js` 匯出 `line(g) → string`。`g` 為 `null` 回 `''`；`g.branch === g.base` 時回 `branch: <branch>  沒推 <unpushed>`；否則回 `branch: <branch> → <base>  領先 <ahead>、落後 <behind>、離開 <days> 天、沒推 <unpushed>`。`branch` 為 `null` 印 `(detached)`，`base` 為 `null` 印 `?`，`unpushed` 為 `null` 印 `?`。兩個空格是字面的兩個半形空格 |
| `over` | A | C | `lib/branchgap.js` 匯出 `over(g, limit, themes, now = Date.now()) → string \| null`。`limit` 是 `parseBranchLimit` 的回傳，`themes` 是 `parseBranchTheme` 的回傳（`null` 當 `[]`）。`g` 為 `null`、`g.branch` 為 `null` 或 `g.branch === g.base` 回 `null`。`g.branch` 在 `themes` 裡：`now` 晚於 `due` 當天本地時間 23:59:59 回 `主題線 <branch> 預計 <due> 回 <base>，已過期`，否則 `null`（宣告過的主題線不看 `limit`）。其餘：`g.days >= limit.days` 回 `離開 <days> 天，已達 branch.limit 的 <limit.days> 天`；否則 `g.ahead >= limit.commits` 回 `領先 <ahead> 筆，已達 branch.limit 的 <limit.commits> 筆`；否則 `null` |
| `parseBranchLimit` | A | C | `lib/profile.js` 匯出 `parseBranchLimit(s: string) → { days: number, commits: number } \| null`：只收 `^(\d+)d,(\d+)$`，兩個數都要 ≥ 1，否則 `null`。`profile set branch.limit` 對回 `null` 的值拒絕 |
| `parseBranchTheme` | A | C | `lib/profile.js` 匯出 `parseBranchTheme(s: string \| null) → Array<{ branch: string, due: string }> \| null`：`null` 或空字串回 `[]`；逗號分隔，每項 `<branch>@<YYYY-MM-DD>`（`branch` 不含空白與 `@`，日期是真實日期），任一項不合就回 `null`。`profile set branch.theme` 對回 `null` 的值拒絕 |
| `branch.limit` | A | C, E | `lib/profile.js` `KEYS['branch.limit']`：`{ values: [], builtin: '3d,100', free: '`<天>d,<筆>`，例如 `3d,100`，先到先算', desc: <A 組定> }`；讀法 `profile.read(projectRoot, configDir).values['branch.limit']` |
| `branch.theme` | A | C, E | `lib/profile.js` `KEYS['branch.theme']`：`{ values: [], builtin: null, free: '逗號分隔的 `<分支>@<YYYY-MM-DD>`，例如 `feat/role-workbench@2026-11-30`', desc: <A 組定> }`；讀法同上 |
| `stay` | A | C, E | `d.land.integration` 的新值字串 `'stay'`。A 組讓 `lib/profile.js` `suggest` 的 land 紀錄計數像 `'direct'` 一樣跳過它；C 組寫入它 |
| `landClause` | A | E | `lib/profile.js` 現有的 `landClause(values) → string`。profile 有 land 答案時，回傳字串在 `— do that, say so, skip the menu` 之後多一句 `, except off the base branch with no worktree: ask`；沒有答案時的字串不變。E 組的 land skill 段落與它說同一件事，E 組也把 `docs/02-architecture/pipeline.md:534-537` 引的舊字串改成新字串 |
| `tests/render.test.js` | A | E | A 組只改 `:710` 那一個 regex，換成 `landClause` 的新字串；E 組只讀它上限測試的寫法（`:455-530`、`:595-630`），不改這個檔 |
| `land.js merge --branch` | B | E | `node scripts/land.js merge --branch <b> --session <id> [--root <dir>]`。專案 repo 是條目的 `project`（`docs.projectRootsFor`），不是 state 根。工作樹 `git status --porcelain` 非空：exit 1，印 `land.js: uncommitted in <repo>: <n> files — nothing merged`；`baseOf` 回 `null`：exit 1，印 `land.js: no base branch in <repo>`；`<b>` 等於 base：exit 1，印 `land.js: <b> is the base branch — nothing to merge`。否則 `git switch <base>`，`git merge --no-ff --no-edit -m 'merge: <task>' -m <trailers> <b>`（trailers 與 `fk/<id8>` 那條相同）；衝突時 `git merge --abort`、`git switch <b>`，exit 1，印 `conflict <檔> <檔>…` 與次行 `land.js: merge aborted, back on <b>`；成功 exit 0，印 `<base 舊 sha>..<新 sha>` |
| `land.js tag` | B | E | `node scripts/land.js tag [--name <n>] --session <id> [--root <dir>]`。專案 repo 不在 `baseOf` 那條：exit 1，印 `land.js: tag only from <base>; now on <branch>`。名字預設 `snap-YYYY-MM-DD`（本地日期），同名 tag 已存在依序試 `-2`、`-3`…；`git tag -a <name> -m 'snapshot <name>'`；成功 exit 0，印 `land.js: tagged <name> at <sha 前 8 碼>`；`--name` 給的名字已存在：exit 1，印 `land.js: tag <name> already exists` |
| `task.js land stay` | C | E | `node scripts/task.js land stay --session <id>`：寫 `d.land = { integration: 'stay', branch: <gap 的 branch>, at, gap }`，exit 0，第一行含 `land: stay on <branch>`（前面照既有輸出帶 `fankeel — `，E 組以子字串比對） |
| `task.js land merge --from` | C | E | `node scripts/task.js land merge --from <b> --session <id>`：寫 `d.land = { integration: 'merge', from: <b>, at, gap }`。沒有 `--from`、條目沒 worktree、suite 紀錄沒 `tree`、專案根不在基底：exit 1，訊息三行：`land: <branch> is not <base> — nothing was merged`、`line(g)` 那一行、`land: run land.js merge --branch <branch> then task.js land merge --from <branch>, or task.js land stay`。在基底上照舊記 `direct`；`gap()` 為 `null` 或 `base` 為 `null` 時照舊記 `merge` |
| `task.js land` 的距離輸出 | C | E | 每次 `task.js land <verb>` 成功，stdout 最後多一行 `line(g)`；`over(g, …)` 不是 `null` 且 `g.unpushed > 0` 時再多一行 `push: ask — <over 的字串>，沒推 <unpushed>`。兩行出自寫進 `d.land.gap` 的同一次 `gap()` |
| `d.land.gap` | C | E | session 紀錄 `d.land.gap = { ahead: number, behind: number, days: number, unpushed: number \| null }`；`gap()` 回 `null` 時不寫這個欄位 |
| `task.js start` 的分支 | C | E | 不開 worktree 時 `cmdStart` 對專案根算 `gap()`；非 `null` 時條目寫 `branch: { name, base, ahead, behind }`，stdout 多一行 `line(g)`；`g.branch` 與 `g.base` 都非 `null`、兩者不同、且 `g.branch` 不在 `branch.theme` 裡時再多一行 `ask: 切回 <base> 或疊在 <branch> 上` |

## 組

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A 量距離與兩個鍵 | [2026-11-16-branch-gap-a-gap.md](2026-11-16-branch-gap-a-gap.md) | §1（`onBase` 改呼叫那半句除外）、§2、§3 第一點的 suggest 排除 `stay`、§3 第六點在 `landClause` 的那半句、測試第一點 | `lib/branchgap.js`, `lib/profile.js`, `lib/settingsuggest.js`, `docs/01-guide/profile.md`, `tests/branchgap.test.js`, `tests/profile-branch.test.js`, `tests/profile.test.js`, `tests/inject.test.js`, `tests/render.test.js` | 350 | `baseOf`、`gap`、`unpushed`、`line`、`over`、`parseBranchLimit`、`parseBranchTheme`、`branch.limit`、`branch.theme`、`stay`、`landClause`、`tests/render.test.js` | none |
| B land.js 併回、清理、快照 | [2026-11-16-branch-gap-b-landjs.md](2026-11-16-branch-gap-b-landjs.md) | §3 第五點、§5 第二點、§6 第一與第二點、測試第三點 | `scripts/land.js`, `docs/03-decisions/2026-11-16-snapshot-tag.md`, `docs/03-decisions/2026-10-02-worktree-habit.md`, `docs/README.md`, `tests/land-branch.test.js`, `tests/land-tag.test.js` | 350 | `land.js merge --branch`、`land.js tag` | A |
| C task.js 說實話 | [2026-11-16-branch-gap-c-taskjs.md](2026-11-16-branch-gap-c-taskjs.md) | §1 第二點的 `onBase` 改呼叫 `baseOf`、§3 第一至第四點、§4 第一與第二點的 `task.js start` 部分、§7、測試第二、第五、第六點 | `scripts/task.js`, `tests/task-control.test.js`, `tests/task-land-stay.test.js`, `tests/task-start-branch.test.js`, `tests/profile-show-root.test.js` | 400 | `task.js land stay`、`task.js land merge --from`、`task.js land` 的距離輸出、`d.land.gap`、`task.js start` 的分支 | A；外加 away-stuck land 之後 |
| D agent 分支清乾淨 | [2026-11-16-branch-gap-d-commit.md](2026-11-16-branch-gap-d-commit.md) | §5 第一與第三點、測試第四點 | `scripts/commit.js`, `tests/commit-agent-branch.test.js` | 150 | none | none；外加 away-stuck land 之後 |
| E skill、規則與任務卡 | [2026-11-16-branch-gap-e-skills.md](2026-11-16-branch-gap-e-skills.md) | §3 第六與第七點、§4 第二點的 skill 部分與第三、第四點、§6 第三點、§8 | `lib/stages.js`, `lib/taskcard.js`, `skills/fankeel-land/SKILL.md`, `skills/fankeel/SKILL.md`, `docs/02-architecture/pipeline.md`, `tests/skill-size.test.js`, `tests/taskcard-gap.test.js`, `tests/stages-branch.test.js`, `tests/skill-branch.test.js` | 300 | none | A, B, C；外加 away-stuck land 之後 |

build order: A 先跑；B 等 A；C、D 等 A 完成且 away-stuck（task-20261115T080608）land 之後同時；E 等 B、C 都完成。

D 組在 `scripts/commit.js` 判斷 agent 分支「已落地」時用 `git cherry HEAD <分支>`、在主樹（`top`）裡跑，與 `scripts/residue.js` 的 sweep 同一個判法，而不是 spec §5 字面的 `git cherry <base>`：commit.js 把 commit cherry-pick 到任務的 checkout，那時它還沒進 base，拿 base 比會讓每條剛落地的分支都看起來沒落地。

`docs/README.md` 歸 B 組，因為新決策頁 `docs/03-decisions/2026-11-16-snapshot-tag.md` 要在同一個改動裡進索引（CONTRIBUTING.md:25）。`tests/task-control.test.js` 歸 C 組，因為它的 `land merge` 測試（`:927-965`）斷言舊的假 merge，C 組改完後那兩段要改成斷言拒絕。`tests/skill-size.test.js` 歸 E 組，因為 land skill 與 fankeel skill 加的文字超過現有上限的餘裕（各剩 18、19 位元組）。`tests/profile.test.js`、`tests/inject.test.js`、`tests/render.test.js` 歸 A 組，因為三者都釘住 `landClause` 的舊字串（`tests/profile.test.js:83-84`、`tests/inject.test.js:522`、`tests/render.test.js:710`），A 組改 `landClause` 時一起改；E 組只讀 `tests/render.test.js`，所以等 A 完成。`docs/02-architecture/pipeline.md` 也引了 `landClause` 的舊字串（`:534-537`），但 away-stuck 的 F 組也改它，所以歸等 away-stuck 的 E 組，不歸先跑的 A 組。
