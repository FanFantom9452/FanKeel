---
status: design-intent
last_verified: 2026-11-14
---

# TODO 全表盤點 11-14 E 組：land 文件 Implementation Plan

**Goal:** land skill 的失敗段改成先跑 `land.js resume`，並把 land-16 對照實際 worktree land 找到的一處落差寫進 skill 與開發指南，然後關掉 land-16。
**Architecture:** 只改文件與鎖文件文字的測試。Task 1 用 task-20261113T134726 的實際 land 對照文件順序、補上落差並騰出 SKILL.md 的位元組；Task 2 在騰出的空間把 step 7 的失敗句換成 `land.js resume`（A 組產出），最後用 Task 1 的 commit 關 land-16。
**Tech Stack:** Node >= 22.13（`package.json` `engines`），`node:test`、`node:assert/strict`，不加依賴。
**Spec:** [2026-11-14-land-log-design.md](2026-11-14-land-log-design.md)
**Planned at:** 3278b4d35

## Global Constraints

- 專案沒有 `CLAUDE.md`；commit 主旨要過 profile 的 `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`（`.fankeel/sessions/*.json` 的 `profile`）。
- `skills/fankeel-land/SKILL.md` 的位元組上限是 28000（`tests/skill-size.test.js:21`，`'fankeel-land': 28000`，斷言是 `<=`）；現在 27939。本組不擁有 `tests/skill-size.test.js`，所以不能調上限，只能在 SKILL.md 內騰位置。照本計畫的文字，Task 1 後 27827、Task 2 後 27986（以 `.fankeel/build/task-20261113T220349/scratch/e-bytes2.js` 量過）。
- `tests/worktree-land-order.test.js` 釘住兩頁的 `last_verified`；兩頁改成 `2026-11-14`，測試同步改。`docs/02-architecture/users.md` 不動，它那條斷言維持 `2026-11-13`。
- `tests/skills.test.js` 有多條 fankeel-land 段落斷言（:915、:1178、:1266、:1272、:1280、:1478）；本組改動的段落不在其中，改完跑 `node --test tests/skills.test.js` 確認。
- skill 與開發指南內文是英文；TODO 條目內文是繁體中文。
- TODO 條目用 `node scripts/todo.js done <id> --sha <sha> --session <id>` 關（`scripts/todo.js:9` 的 usage），在任務所在的 checkout 跑（worktree 裡就用 worktree 的 scripts/todo.js，不要 `--root` 指回 main）。
- 實作者只跑自己的測試檔；完整快速套件由 build 的 parent 跑。

## Risks

- A 組的 `land.js resume` 實際印出的字和 `## 共用介面` 的形狀不同 — Task 2 — 先跑 `node <plugin>/scripts/land.js resume --session 00000000-0000-4000-8000-000000000000`（應印 `no land-log for task-...` 或拒絕未知 session），並 grep `scripts/land.js` 有 `resume` 與 `no land-log for task-`；不符就停下回報，不改 A 的檔。
- Task 2 先於 Task 1 做會讓 SKILL.md 超過 28000（27939 + 159 = 28098）— Task 2 — 先跑 `wc -c skills/fankeel-land/SKILL.md`，必須是 27827；不是就表示 Task 1 還沒落地。
- Task 2 後只剩 14 位元組餘裕；SKILL 失敗段寫的是 `` `no land-log` `` 而不是完整的 `no land-log for task-<started>`，省下的位元組才放得進這一句 — Task 2 — 照計畫原文抄，不要補長。
- 別的 session 在 E 組之前改了 SKILL.md 那幾行，`old` 文字找不到 — Task 1、Task 2 — 每步先 grep 原句；找不到就停下回報，不自行改寫。

## 對照紀錄（land-16，排 plan 時已查）

task-20261113T134726 在 `fk/3e073ad0` 做，registry `.fankeel/sessions/3e073ad0-5c3d-4dec-b3f4-a032dc185d77.json` 的 `worktree` 是 `.fankeel/worktrees/3e073ad0`。實際順序：

| 步驟 | 證據 | 和文件比 |
|---|---|---|
| worktree 裡完整 suite | `.fankeel/build/task-20261113T134726/suite.json`：8444 pass 0 fail @ `f45720ebc` | 一致 |
| `land.js merge` | `2d445bcb3` 2026-11-14 00:03:34，parents `4c6a62d7c`（main）與 `f45720ebc`，trailers 三個齊 | 一致 |
| step 2a 在 main | `3849cb825 chore: 0.220.0 - neighbour waiter` 00:03:51 | 一致 |
| `task.js land` | registry `land.at` 2026-11-13T16:03:56Z，`ended.at` 18:49:25Z，在 record 還 active 時跑 | 一致 |
| `land.js clean` | `.fankeel/worktrees/3e073ad0` 與 `fk/3e073ad0` 都已不在；`eb8e6c7fb` 是 clean 重寫的第二張 task card | 一致 |
| main 先合進 fk/<id8> | 分叉點 `0c0ba3379`，合併時 main 多 12 個 commit（`git rev-list --count f45720ebc..4c6a62d7c`），分支上沒有任何 merge commit；`land.js merge` 沒擋，`task.js land` 收下 `f45720ebc` 的紀錄 | **不一致**：文件寫成該做，但沒有腳本檢查，這次就跳過了 |

查不到的：main 上的 `npm test` 有沒有跑（文件寫明它不留紀錄）；`.fankeel/worktrees/605f7e5a`、`48f63efa` 兩個殘留目錄仍在，不屬於這次 land。

land-16 的完成條件（`docs/90-agent/todo/land-16.md:12`：照文件順序收尾成功、task.js land 有記錄、不一致處已修正）在 Task 1 的文件修正落地後就滿足，所以 Task 2 最後一步用 Task 1 的 commit 關它。

## Task 1: 寫明「main 先合進分支」沒有腳本檢查，並記下 land-16 的證據

**Files:**
- Modify: `skills/fankeel-land/SKILL.md` — `last_verified`；step 7 worktree 段（:398、:403）兩句
- Modify: `docs/01-guide/development.md` — `last_verified`；:297 加兩句證據
- Modify: `docs/90-agent/todo/land-16.md` — 加 11-14 對照段
- Read: `scripts/land.js` — 確認沒有 main-into-branch 檢查
- Read: `scripts/task.js` — 既有斷言引用的拒絕字串
- Test: `tests/worktree-land-order.test.js`

**Interfaces:**
- Consumes: none
- Produces: `skills/fankeel-land/SKILL.md` 剛好 27827 位元組（`wc -c`）——Task 2 的前提，它加的 159 位元組只在這個大小上才不超過 28000；以及 Task 1 的 commit sha，Task 2 用它關 land-16。

**Dispatch:** implementer, sonnet — the plan carries the text; transcription plus tests.

1. Write the failing test. 把 `tests/worktree-land-order.test.js` 整檔換成：

   In `tests/worktree-land-order.test.js`, replace the whole file with:

   ```js
   'use strict';
   // land-16 (patrol 2026-11-13): the two worktree lands of 2026-11-13 each merged
   // main into fk/<id8> first (a15381dfe, 1cc1b6fac), and 605f7e5a's record has no
   // `land` because task.js land refuses an entry that is no longer active. The
   // land skill and the development guide say both. users.md names station v2.
   // land-16 (sweep 2026-11-14): task-20261113T134726 landed as 2d445bcb3 with
   // twelve main commits not on fk/3e073ad0 and nothing refused it, so both pages
   // say no script checks the main-into-branch merge.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');

   const ROOT = path.join(__dirname, '..');
   const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
   const flat = (rel) => read(rel).replace(/\s+/g, ' ');

   test('the refusal the pages quote is the one task.js land prints', () => {
       assert.match(read('scripts/task.js'), /fail\('No active entry for this session under ' \+ root\)/);
   });

   test('land.js merge does not check that main was merged into the branch', () => {
       assert.doesNotMatch(read('scripts/land.js'), /main into/);
   });

   test('land skill: main is merged into fk/<id8> before the worktree suite, and the order runs while the record is active', () => {
       const t = flat('skills/fankeel-land/SKILL.md');
       assert.match(t, /`merge: main into fk\/<id8> before landing`\), then run the suite; no script checks it\./);
       assert.match(t, /`No active entry for this session`/);
       assert.match(t, /`task\.js land` reads the worktree's suite record, so it runs before `land\.js clean`, and does not check the bump\./);
       assert.ok(t.indexOf('before landing') < t.indexOf('`land.js merge` merges `fk/<id8>`'), 'the new sentences sit before the merge paragraph');
       assert.match(read('skills/fankeel-land/SKILL.md'), /^last_verified: 2026-11-14$/m);
   });

   test('development guide says the same two things, and that nothing checks the merge', () => {
       const t = flat('docs/01-guide/development.md');
       assert.match(t, /`merge: main into fk\/<id8> before landing`/);
       assert.match(t, /`No active entry for this session`/);
       assert.match(t, /Nothing checks that this merge happened: `land\.js merge` and `task\.js land` both pass a branch that never took `main`/);
       assert.match(t, /`2d445bcb3`: twelve `main` commits not on `fk\/3e073ad0`, suite record at `f45720ebc`/);
       assert.match(read('docs/01-guide/development.md'), /^last_verified: 2026-11-14$/m);
   });

   test('users.md names station v2 at /v2 and the versions station-ui/package.json pins', () => {
       const t = flat('docs/02-architecture/users.md');
       const dev = JSON.parse(read('station-ui/package.json')).devDependencies;
       assert.match(t, /`\/v2`/);
       assert.match(t, /`station-ui\/`/);
       assert.ok(t.includes('React ' + dev.react), 'React ' + dev.react);
       assert.ok(t.includes('Vite ' + dev.vite), 'Vite ' + dev.vite);
       assert.match(t, /`assets\/station-v2\/`/);
       assert.match(t, /roles ↔ render\.json: match/);
       assert.match(read('docs/02-architecture/users.md'), /^last_verified: 2026-11-13$/m);
   });
   ```

2. Run it and watch it fail:

   ```
   node --test tests/worktree-land-order.test.js
   ```

   預期：`land skill: ...` 與 `development guide ...` 兩條失敗，其餘通過。

3. Write the SKILL.md edits. 三處，都是原地換字：

   In `skills/fankeel-land/SKILL.md`, frontmatter line 6, replace `last_verified: 2026-11-13` with:

   ```md
   last_verified: 2026-11-14
   ```

   In `skills/fankeel-land/SKILL.md`, line 398, replace
   `then run the suite. Run the whole order while the record is active: \`task.js land\` refuses otherwise (\`No active entry for this session\`), as with \`605f7e5a\`.`
   with:

   ```md
   then run the suite; no script checks it. Run the whole order while the record is active: `task.js land` refuses otherwise (`No active entry for this session`).
   ```

   In `skills/fankeel-land/SKILL.md`, line 403, replace
   `Step 2a on main (\`version.js <next>\`, commit \`chore: x.y.z\`) is where \`task.js land\` follows, before \`land.js clean\`: it reads the worktree's suite record, so it stops once the worktree is gone, and it does not check the bump.`
   with:

   ```md
   `task.js land` reads the worktree's suite record, so it runs before `land.js clean`, and does not check the bump.
   ```

   改完 `wc -c skills/fankeel-land/SKILL.md` 必須是 27827。

4. Write the development guide edits:

   In `docs/01-guide/development.md`, line 3, replace `last_verified: 2026-11-13` with:

   ```md
   last_verified: 2026-11-14
   ```

   In `docs/01-guide/development.md`, line 297, right after the sentence `Run the suite there after that merge, so the green record describes what \`land.js merge\` will produce.` insert (same line, one space before):

   ```md
   Nothing checks that this merge happened: `land.js merge` and `task.js land` both pass a branch that never took `main`, and the green record then describes only the branch tip. task-20261113T134726 landed that way (`2d445bcb3`: twelve `main` commits not on `fk/3e073ad0`, suite record at `f45720ebc`), so the `npm test` on `main` is then the only run of the merged tree.
   ```

5. Write the TODO evidence. 在檔尾加一段（不改 frontmatter；關閉在 Task 2 最後一步用 `todo.js done` 做）：

   In `docs/90-agent/todo/land-16.md`, append at the end of the file:

   ```md

   2026-11-14 TODO 全表盤點：對照 task-20261113T134726（fk/3e073ad0，merge 2d445bcb3）。實際順序是 worktree 裡完整 suite（8444 通過 @ f45720ebc）→ land.js merge → main 上 chore: 0.220.0（3849cb825）→ task.js land（record 還 active，有 land 紀錄）→ land.js clean（worktree 與分支都已移除，clean 重寫了 task card eb8e6c7fb），和文件一致。不一致的一處：main 在分叉後多了 12 個 commit，這次沒有先把 main 合進 fk/3e073ad0，land.js merge 和 task.js land 都沒擋，suite 紀錄只代表分支頂端；已在 skills/fankeel-land/SKILL.md 與 docs/01-guide/development.md 寫明沒有腳本檢查這一步，tests/worktree-land-order.test.js 鎖住。main 上的 npm test 有沒有跑，repo 裡沒有紀錄可查。完成條件已滿足，以這次文件修正的 commit 關閉。605f7e5a、48f63efa 兩個殘留目錄不屬於本條。
   ```

6. Run it and watch it pass:

   ```
   node --test tests/worktree-land-order.test.js tests/skill-size.test.js tests/skills.test.js
   ```

7. Commit: `docs: land-16 worktree land compared with 2d445bcb3`。記下這個 commit 的短 sha，Task 2 step 7 用。

## Task 2: land 失敗段改成先跑 `land.js resume`，並關 land-16

**Files:**
- Modify: `skills/fankeel-land/SKILL.md` — step 7 `**Merge:**` 段（:385-388）
- Modify: `docs/90-agent/todo/land-16.md` — 由 `todo.js done` 關成 `state: done`
- Read: `scripts/land.js` — A 組的 `resume` 子指令與 `no land-log for task-` 字串
- Read: `scripts/todo.js` — `done <id> --sha <sha> [--session <id>]`（:9）
- Test: `tests/worktree-land-order.test.js`

**Interfaces:**
- Consumes: `land.js resume`（A 組，`## 共用介面`）：`node <plugin>/scripts/land.js resume --session <id>`，exit 0，不執行任何步驟；每步一行 `<step> <done|begun|pending>[ <data>]`，順序 `merge`、`version`、`record`、`card`；最後一行 `next: <該跑的指令>`，四步都 done 時 `next: none`；沒有 land-log 時只印 `no land-log for task-<started>`。Task 1 的 SKILL.md 大小（27827）與 commit sha。
- Produces: `skills/fankeel-land/SKILL.md` 的失敗段文字（A 組依 `## 共用介面` 不改這頁）；`docs/90-agent/todo/land-16.md` 為 `state: done`。

**Dispatch:** implementer, sonnet — the plan carries the text; transcription plus tests.

1. 先確認前提：`wc -c skills/fankeel-land/SKILL.md` 是 27827（Task 1 已落地），`scripts/land.js` 有 `resume` 與 `no land-log for task-`。任一不符就停下回報。

2. Write the failing test. 在檔尾加：

   In `tests/worktree-land-order.test.js`, append at the end of the file:

   ```js

   test('land skill: a red or cut-off land resumes from land.js resume, which runs nothing', () => {
       const para = read('skills/fankeel-land/SKILL.md').split(/\r?\n\r?\n/).find((p) => p.startsWith('**Merge:** from the main repo root'));
       assert.ok(para, 'the **Merge:** paragraph of step 7');
       const t = para.replace(/\s+/g, ' ');
       assert.match(t, /`node <plugin>\/scripts\/land\.js resume --session <id>`/);
       assert.match(t, /runs nothing/);
       assert.match(t, /`merge`, `version`, `record`, `card` as `done`\/`begun`\/`pending`/);
       assert.match(t, /run its `next:` line; `next: none` is done, and `no land-log` means land as usual\./);
       assert.doesNotMatch(t, /investigate/);
       const land = read('scripts/land.js');
       assert.match(land, /resume/);
       assert.match(land, /no land-log for task-/);
   });
   ```

3. Run it and watch it fail:

   ```
   node --test tests/worktree-land-order.test.js
   ```

   預期：只有新加的那條失敗。

4. Write the SKILL.md edit. 把 :385-388 四行整段換掉：

   In `skills/fankeel-land/SKILL.md`, replace the four lines starting `**Merge:** from the main repo root, checkout base, pull, merge, then **re-run the` and ending `investigate. Green, then clean the worktree, then \`git branch -d\`.` with:

   ```md
   **Merge:** from the main repo root, checkout base, pull, merge, then **re-run the
   suite on the merged result**. Green: clean the worktree, then `git branch -d`.
   Red, or cut off part-way: nothing is pushed; keep branch and worktree, run
   `node <plugin>/scripts/land.js resume --session <id>` (runs nothing; prints
   `merge`, `version`, `record`, `card` as `done`/`begun`/`pending`) and run its
   `next:` line; `next: none` is done, and `no land-log` means land as usual.
   ```

   改完 `wc -c skills/fankeel-land/SKILL.md` 必須是 27986（上限 28000）。

5. Run it and watch it pass:

   ```
   node --test tests/worktree-land-order.test.js tests/skill-size.test.js tests/skills.test.js
   ```

6. Commit: `docs: land failure resumes from land.js resume`。

7. Close land-16 on Task 1's commit (the doc fix that meets its 完成條件), from the checkout this task runs in, check the folder, and commit:

   ```sh
   node scripts/todo.js done land-16 --sha <Task 1 step 7 的短 sha> --session <this task's session id>
   node scripts/todo-check.js
   git add -u docs/90-agent/todo/land-16.md
   git commit -m "docs: close land-16"
   ```

   It rewrites `docs/90-agent/todo/land-16.md` to `state: done` with a `done:` block (`at`, `sha`, `disposition`, `session`), as docs/90-agent/todo/record-6.md:5-12 shows.

## Coverage

| promise | task |
|---|---|
| `scripts/land.js resume --session <id>`：印每一步的狀態與下一步該跑的指令，不自己執行；skills/fankeel-land/SKILL.md 失敗段（:386-388）改成「先跑 `land.js resume`」。 | Task 2（SKILL 失敗段）；`resume` 本身是 group A |
| survey land-16：worktree 新順序沒走過，對照實際 land 修文件或關條目 | Task 1（對照與文件修正）、Task 2 step 7（關條目） |
| 新增 `lib/landlog.js`：一個 task 一份 `.fankeel/build/task-<started>/land-log.jsonl` | group A |
| 匯出 `begin(file, step, data)`、`done(file, step, data)`、`state(file)` | group A |
| 記錄的步驟固定四個，都是重跑會重複副作用的：`merge`（data：base、sha）、`version`（data：from、to）、`record`（data：anchor）、`card` | group A |
| `scripts/land.js merge`：步驟為 done 時印 `already done: merge <sha>` | group A |
| `scripts/version.js <next>`：在 task 有 land-log 時 | group A |
| `scripts/record.js write`：`record` 已 done 時印 `already done: record <anchor>` | group A |
| push 不進紀錄：它是硬停，land 不跑它。 | group A |
| `land.js merge` 開跑前取 `.fankeel/land.lock`（用 lib/suitelock.js:147 的 `acquire`，owner 為 session id） | group A |
| 取鎖前檢查主 checkout 目前在 `main`（或 profile 的 land 目標分支），不在就拒絕並印目前分支，這是 collide 判決 :78 的第二半。 | group A |
| 另一個活著的 session 持鎖時，`land.js merge` 拒絕並印持鎖 session 的 task 與 stage | group A |
| `.fankeel/audit.json` 加 `rejected: [{target, kind, date, why}]` | group B |
| `scripts/docs-audit.js --reject <target> --kind <k> [--why <text>]` 附加一筆 | group B |
| `docs-audit.js` 列 merge/move/cut 候選時，略過 `rejected` 裡同 target+kind 的 | group B |
| skills/fankeel-audit/SKILL.md 的 gate 段：使用者拒絕的每一條，在收尾前跑一次 `--reject` | group B |
| slimmer、retro 也有同樣問題（agents/fankeel-slimmer.md:68）；這輪不做，TODO 另開一條。 | group B |
| `tests/landlog.test.js`：模擬 merge done、version done 後中斷 | group A |
| `tests/land.test.js` 加：另一 live session 持鎖時 merge 被拒 | group A |
| `tests/docs-audit.test.js` 加：`--reject` 後同一候選不再出現 | group B |
