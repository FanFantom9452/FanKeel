---
status: design-intent
task: task-20261124T130719
---

# land 的清理（E land-clean）Implementation Plan

**Goal:** land 的 claude/* 確認行經 `residue.js --remove <path>` 走 `removeWorktree` 刪乾淨，land skill 交代 `unregistered <path>` 行怎麼處理，SKILL.md 仍在 33400 bytes 以內。
**Architecture:** `scripts/residue.js` 新增 `removeTrees(root, paths)`，只收 `worktreesOf(root)` 列出的 linked worktree，逐條呼叫 sweep 的 `take()` 用的同一個 `removeWorktree(root, p, { force: true })`，印出 `removed`、`left` 或 `refused`。land skill 兩處改字，並在同檔刪掉三句重複的話抵銷位元組。
**Tech Stack:** Node >= 22.13（`package.json` engines），`node:test`、`node:util` 的 `parseArgs`，沒有任何 npm 依賴。
**Spec:** [2026-11-24-todo-patrol-5-design.md](2026-11-24-todo-patrol-5-design.md) §5
**Planned at:** bb829ffeb

## Global Constraints

- `skills/fankeel-land/SKILL.md` 的上限是 33400 bytes（`tests/skill-size.test.js:21`），現在正好 33400；不放寬上限，在同一個檔裡等量刪字。本計畫量過：兩處加字 +44、+35，三處刪字 −23、−32、−74，改完是 33350 bytes。`tests/skill-size.test.js` 屬於 C 組，本組不改它。
- `skills/fankeel-land/SKILL.md` 的 `last_verified: 2026-11-16` 不改：`tests/worktree-land-order.test.js:32` 斷言這一行。
- 本組改字時不能碰到下列被測試釘住的字串：`never retried with \`-D\``、`spent agent branches`、`` `git branch -D <name>` ``（`tests/worktree-docs.test.js:19-21`）；`One order:` 之後依序的 `land.js merge --session <id>`、`` (`version.js`) ``、`` then `task.js land` ``、`land.js release --session <id>`、`` then `land.js clean` ``（`tests/land-skill-handover.test.js:34-43`）；`(\`git merge main\`, no \`-m\` when handed over), then run the suite; no script checks it.` 與 `` `task.js land` reads the worktree's suite record, so it runs before `land.js clean`, and does not check the bump. ``（`tests/worktree-land-order.test.js:28-30`）；`No \`push: ask\` line: say the \`branch:\` line, and \`land.push\` decides as before.`（`tests/skill-branch.test.js:36`）。
- `scripts/*.js` 縮排 4 個空白，`'use strict';`；`lib/` 不反過來 require `scripts/`（CONTRIBUTING.md:20）。
- 每個 export 都要有 importer，新的測試檔要先 `git add` 才會被 `tests/source.test.js` 看到（CONTRIBUTING.md:24）。
- 碰 git 的測試名稱結尾加 ` @slow`，`test:fast` 用 `--test-skip-pattern=@slow` 跳過（`package.json` scripts）。
- scratch 目錄一律用 `tests/tmp.js`，不用系統 temp 自己開。
- `docs/90-agent/todo/*.md` 一律透過 `scripts/todo.js` 改：在 `F:/ymlab/fankeel` 下跑 `node F:/ymlab/fankeel/scripts/todo.js done <id> --sha <sha>`（index）。
- 實作者只跑自己的測試檔；整套 `suite.js --fast` 由 parent 在 commit 一組之前跑。

## Risks

- `removeWorktree` 遇到 git 不認得的目錄時，git 回 `is not a working tree`，`letGo()` 成立，就會 `rmSync` 整個目錄（`lib/worktree.js:57-60`）——`--remove` 若直接把任意路徑丟進去，打錯一個路徑就刪掉一棵非 worktree 的樹 — Task 1 — `removeTrees` 先比對 `worktreesOf(root)`（已排除 main 與目前所在的 worktree，`scripts/residue.js:240-249`），不在清單裡的一律 `refused`，不呼叫 `removeWorktree`；測試釘住一個普通目錄與 main checkout 都留著。
- `git worktree list` 在 Windows 印正斜線、使用者貼的是反斜線，比對失準就全被 refused — Task 1 — 兩邊都過 `real()`（`scripts/residue.js:487`，realpath 後在 win32 轉小寫）再比。
- land skill 刪字時碰到別的測試釘住的句子 — Task 2 — 三處刪的字已用 `git grep` 對過 tests/（`unbumped` 只出現在 `tests/suite-release.test.js` 的函式名；`Those files exist nowhere else`、`After the handover a push is queued` 沒有測試引用）；改完先跑 Task 2 的測試，再跑 `node --test tests/worktree-docs.test.js tests/land-skill-handover.test.js tests/worktree-land-order.test.js tests/skill-branch.test.js tests/skill-size.test.js`。
- design §5 的驗收寫在 `tests/residue-sweep-gc.test.js` 與 `tests/land-skill-handover.test.js`，但本組的 owns 是新檔 `tests/residue-remove.test.js` 與 `tests/land-skill-unregistered.test.js` — Task 1、Task 2 — 驗收內容（含 junction 的樹移除後目錄不在、不在 `git worktree list`；skill 有 `/unregistered/`）照搬進這兩個新檔，舊檔不動。

## Task 1: residue.js --remove

**Files:**
- Modify: `scripts/residue.js` — 新增 `removeTrees(root, paths)`，`parseArgs` 收 `--remove`（可重複），入口在 `--sweep` 之前處理它，`module.exports` 加 `removeTrees`
- Read: `lib/worktree.js` — `removeWorktree(root, dir, { force })` 回 `{ removed, left, refused }`
- Read: `tests/residue-sweep-gc.test.js` — `repo()`、`junction()` 的寫法照抄
- Read: `tests/tmp.js` — scratch 目錄
- Test: `tests/residue-remove.test.js`

**Interfaces:**
- Consumes: `removeWorktree(root, dir, { force: true }) → { removed: boolean, left: boolean, refused: string | null }`（`lib/worktree.js:46`）；`worktreesOf(root) → [{ path, branch, head, prunable, inUse }]`（`scripts/residue.js:223`）；`real(p) → string`（`scripts/residue.js:487`）
- Produces: `removeTrees(root: string, paths: string[]) → string[]`，每條一行，三種之一：`removed <path>`、`left <path> — unregistered, but its directory is still on disk`、`refused <path> — <why>`；`<path>` 是 `path.normalize(path.resolve(root, p))`。CLI：`node scripts/residue.js --remove <path> [--remove <path> ...] [--root <dir>]` 印這些行，有任何 `refused` 時結束碼 1，否則 0；`--remove` 沒給值時印 `residue.js: --remove needs a path` 結束碼 2。

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test.

   In `tests/residue-remove.test.js`, write:

   ```js
   'use strict';
   // docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md §5 (land-19): land's
   // 全部刪 sends each confirm line's claude/* tree through residue.js --remove,
   // which calls the removeWorktree sweep uses, so a junction inside does not
   // leave the directory on disk.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync, spawnSync } = require('node:child_process');
   const { removeTrees } = require('../scripts/residue.js');
   const tmp = require('./tmp.js');

   const SCRIPT = path.join(__dirname, '..', 'scripts', 'residue.js');

   function repo() {
       const root = tmp('fankeel-rm-');
       const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
       git('init', '-q');
       git('config', 'user.email', 't@example.com');
       git('config', 'user.name', 'T');
       // No trailing slash: Git for Windows may see a junction as a symlink.
       fs.writeFileSync(path.join(root, '.gitignore'), '.claude/worktrees/\nnode_modules\n');
       fs.writeFileSync(path.join(root, 'base.txt'), 'base\n');
       git('add', '-A');
       git('commit', '-qm', 'first');
       return { root, git };
   }

   function junction(target, link) {
       if (process.platform === 'win32') execFileSync('cmd', ['/c', 'mklink', '/J', link, target], { stdio: 'ignore' });
       else fs.symlinkSync(target, link, 'dir');
   }

   // A desktop session's tree, .claude/worktrees/<name> on claude/<name>, with a
   // junctioned node_modules pointing outside the repository.
   function claudeTree(r, name) {
       const where = path.join(r.root, '.claude', 'worktrees', name);
       r.git('worktree', 'add', '-q', '-b', 'claude/' + name, where);
       const outside = tmp('fankeel-rm-outside-');
       fs.writeFileSync(path.join(outside, 'keep.txt'), 'keep');
       junction(outside, path.join(where, 'node_modules'));
       return { where, outside };
   }

   const listed = (r, name) => r.git('worktree', 'list', '--porcelain').includes('/' + name);
   const remove = (root, ...paths) => spawnSync(process.execPath,
       [SCRIPT, ...paths.flatMap((p) => ['--remove', p]), '--root', root], { encoding: 'utf8' });

   test('--remove takes a claude/* tree with a junction inside: directory gone, unregistered, target kept, branch left @slow', () => {
       const r = repo();
       const t = claudeTree(r, 'x');
       const run = remove(r.root, t.where);
       assert.equal(run.status, 0, run.stdout + run.stderr);
       assert.equal(run.stdout.trim(), 'removed ' + path.normalize(t.where));
       assert.equal(fs.existsSync(t.where), false, 'the directory is gone');
       assert.equal(listed(r, 'x'), false, 'git worktree list no longer names it');
       assert.equal(fs.readFileSync(path.join(t.outside, 'keep.txt'), 'utf8'), 'keep', 'the junction target survives');
       assert.match(r.git('branch', '--list', 'claude/x'), /claude\/x/, 'the branch is git branch -D\'s, not --remove\'s');
   });

   test('--remove repeats, and refuses a directory git does not list without touching it @slow', () => {
       const r = repo();
       const a = claudeTree(r, 'a');
       const b = claudeTree(r, 'b');
       const plain = path.join(r.root, 'plain');
       fs.mkdirSync(plain);
       fs.writeFileSync(path.join(plain, 'mine.txt'), 'mine');
       const run = remove(r.root, a.where, plain, b.where);
       assert.equal(run.status, 1, 'a refused line exits 1');
       assert.deepEqual(run.stdout.trim().split(/\r?\n/), [
           'removed ' + path.normalize(a.where),
           'refused ' + path.normalize(plain) + ' — not a linked worktree of this repository',
           'removed ' + path.normalize(b.where),
       ]);
       assert.equal(fs.readFileSync(path.join(plain, 'mine.txt'), 'utf8'), 'mine', 'a plain directory is never deleted');
       assert.equal(fs.existsSync(a.where) || fs.existsSync(b.where), false);
   });

   test('removeTrees refuses the main checkout and leaves it whole @slow', () => {
       const r = repo();
       assert.deepEqual(removeTrees(r.root, [r.root]), ['refused ' + path.normalize(r.root) + ' — not a linked worktree of this repository']);
       assert.equal(fs.existsSync(path.join(r.root, 'base.txt')), true);
   });

   test('--remove with no path says so and exits 2', () => {
       const run = spawnSync(process.execPath, [SCRIPT, '--remove'], { encoding: 'utf8' });
       assert.equal(run.status, 2);
       assert.match(run.stderr, /residue\.js: --remove needs a path/);
   });
   ```

2. Run it and watch it fail.

   ```
   node --test tests/residue-remove.test.js
   ```

   Expected: every case fails — `removeTrees is not a function`, and the CLI cases print the scan report instead of `removed …`.

3. Write the implementation.

   In `scripts/residue.js`, directly above `const AGENT_SWEPT = /^worktree-agent-|[\\/]agent-[^\\/]+$/;` (around :760), add:

   ```js
   // design 2026-11-24-todo-patrol-5 §5 (land-19): land's 全部刪 sends each
   // confirm line's claude/* tree here, through the removeWorktree take() uses,
   // so a junction inside does not leave the directory on disk. Only a path
   // worktreesOf lists: it already drops the main tree and the one this runs in,
   // and removeWorktree deletes outright a directory git says is not a working tree.
   function removeTrees(root, paths) {
       const known = new Map(worktreesOf(root).map((w) => [real(w.path), w]));
       return paths.map((p) => {
           const name = path.normalize(path.resolve(root, p));
           const w = known.get(real(name));
           if (!w) return 'refused ' + name + ' — not a linked worktree of this repository';
           if (w.inUse) return 'refused ' + name + ' — in use by a live session';
           const r = removeWorktree(root, w.path, { force: true });
           if (r.refused) return 'refused ' + name + ' — ' + r.refused;
           if (r.left) return 'left ' + name + ' — unregistered, but its directory is still on disk';
           return 'removed ' + name;
       });
   }
   ```

   In `scripts/residue.js`, replace the whole `parseArgs` function (around :786-789) with:

   ```js
   // A declared flag given no value comes back `true` rather than a string, so the
   // default is restored by type; `strict: false` keeps an unknown flag silent.
   // `--remove` repeats; a bare `--remove` is kept as `true` so main can refuse it.
   function parseArgs(argv) {
       const { values } = parseArgv({ args: argv, strict: false, allowPositionals: true, options: { root: { type: 'string' }, sweep: { type: 'boolean' }, 'dry-run': { type: 'boolean' }, remove: { type: 'string', multiple: true } } });
       const remove = [].concat(values.remove === undefined ? [] : values.remove);
       return { root: resolveRoot(typeof values.root === 'string' ? values.root : undefined), sweep: values.sweep === true, dryRun: values['dry-run'] === true, remove };
   }
   ```

   In `scripts/residue.js`, in the `if (require.main === module) {` block, directly after `const args = parseArgs(process.argv.slice(2));`, add:

   ```js
       if (args.remove.length) {
           if (args.remove.some((p) => typeof p !== 'string' || !p)) {
               process.stderr.write('residue.js: --remove needs a path\n');
               process.exit(2);
           }
           const lines = removeTrees(args.root, args.remove);
           process.stdout.write(lines.join('\n') + '\n');
           process.exit(lines.some((l) => l.startsWith('refused ')) ? 1 : 0);
       }
   ```

   In `scripts/residue.js`, replace the last line with:

   ```js
   module.exports = { scan, report, defects, emptyDirs, sizeOf, parseArgs, sweep, sweepLines, worktreeLine, removeTrees };
   ```

4. Run it and watch it pass.

   ```
   node --test tests/residue-remove.test.js
   node --test tests/residue-sweep-gc.test.js tests/residue.test.js
   ```

   Expected: 4 pass in the first; the second stays green (its `parseArgs` callers only read `root`, `sweep` and `dryRun`).

5. Commit.

   ```
   git add tests/residue-remove.test.js scripts/residue.js
   git commit -m "feat: residue.js --remove takes a claude/* tree through removeWorktree"
   ```

## Task 2: land skill — `--remove` 與 `unregistered` 行

**Files:**
- Modify: `skills/fankeel-land/SKILL.md` — :462-465 加 `unregistered <path>` 的處理、:488-490 改成 `residue.js --remove`，並在 :456、:397-398、:521-522 刪字抵銷
- Read: `scripts/residue.js` — Task 1 的 `--remove` 印的三種行，skill 照抄
- Read: `scripts/land.js` — :358-360 印的 `unregistered <path> (its directory is still on disk; residue.js --sweep deletes it once quiet)`
- Test: `tests/land-skill-unregistered.test.js`

**Interfaces:**
- Consumes: Task 1 的 `node scripts/residue.js --remove <path>`，每條印 `removed <path>`、`left <path> — …` 或 `refused <path> — …`
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the exact text and the byte count; transcription plus tests.

1. Write the failing test.

   In `tests/land-skill-unregistered.test.js`, write:

   ```js
   'use strict';
   // docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md §5: the land skill's
   // claude/* step removes through residue.js --remove (land-19), the worktree
   // paragraph says what an `unregistered <path>` line from land.js clean means
   // (land-20), and the skill stays inside its cap with nothing raised.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');

   const ROOT = path.join(__dirname, '..');
   const SKILL = 'skills/fankeel-land/SKILL.md';
   const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
   const para = (start) => {
       const p = read(SKILL).split(/\r?\n\r?\n/).find((x) => x.startsWith(start));
       assert.ok(p, 'the ' + start + ' paragraph');
       return p.replace(/\s+/g, ' ');
   };

   test('the worktree paragraph says an unregistered line goes in the report and is not retried', () => {
       const t = para('**A task with its own worktree.**');
       assert.match(t, /never retried with `-D`\. `unregistered <path>` goes in the report, not retried: `residue\.js --sweep` deletes it\./);
       assert.doesNotMatch(t, /A red suite leaves both in place/);
   });

   test('the line the skill names is the one land.js clean prints', () => {
       assert.match(read('scripts/land.js'), /'unregistered ' \+ at\.wt\.path \+ ' \(its directory is still on disk; residue\.js --sweep deletes it once quiet\)'/);
   });

   test('the claude/* step runs residue.js --remove, not git worktree remove', () => {
       const t = para('**Agent branches.**');
       assert.match(t, /全部刪: `residue\.js --remove <path>` per path not `-` \(`removed`, `left` or `refused` each\), then `git branch -D <branch>`\./);
       assert.doesNotMatch(t, /git worktree remove/);
       assert.match(read('scripts/residue.js'), /'removed ' \+ name/);
   });

   test('the land skill stays within 33400 bytes', () => {
       const bytes = Buffer.byteLength(read(SKILL));
       assert.ok(bytes <= 33400, SKILL + ' is ' + bytes + ' bytes');
   });
   ```

2. Run it and watch it fail.

   ```
   node --test tests/land-skill-unregistered.test.js
   ```

   Expected: the first and third cases fail (the sentences are not there yet); the second and fourth pass.

3. Write the skill text: two additions, three cuts.

   In `skills/fankeel-land/SKILL.md` (:463-465), replace:

   ```text
   git said it — never retried with `-D`. A red suite leaves both in place, as
   above.
   ```

   In `skills/fankeel-land/SKILL.md`, with:

   ```md
   git said it — never retried with `-D`. `unregistered <path>` goes in the report, not
   retried: `residue.js --sweep` deletes it.
   ```

   In `skills/fankeel-land/SKILL.md` (:489-490), replace:

   ```text
   or `留著`; 全部刪: per line `git worktree remove <path>` unless `-`,
   then `git branch -D <branch>`. Handed over:
   ```

   In `skills/fankeel-land/SKILL.md`, with:

   ```md
   or `留著`; 全部刪: `residue.js --remove <path>` per path not `-`
   (`removed`, `left` or `refused` each), then `git branch -D <branch>`. Handed over:
   ```

   In `skills/fankeel-land/SKILL.md` (:455, inside the `One order:` sentence), replace the line:

   ```text
   `.fankeel/worktrees/<id8>/` on branch `fk/<id8>`. One order: the suite in the worktree (`unbumped` is null on `fk/<id8>`, so no bump), then
   ```

   In `skills/fankeel-land/SKILL.md`, with:

   ```text
   `.fankeel/worktrees/<id8>/` on branch `fk/<id8>`. One order: the suite in the worktree (no bump on `fk/<id8>`), then
   ```

   In `skills/fankeel-land/SKILL.md` (:396-398), replace:

   ```text
   That case prints `push: land.push — <true|false|unset>`, so a report always
   has a `push:` line to copy. After the handover a push is queued for the
   收工清單 like every push.
   ```

   In `skills/fankeel-land/SKILL.md`, with (the **Handed over.** paragraph already says `do not push`):

   ```md
   That case prints `push: land.push — <true|false|unset>`, so a report always
   has a `push:` line to copy.
   ```

   In `skills/fankeel-land/SKILL.md` (:521-522), replace:

   ```text
   Worktree removal refused for uncommitted files never gets `--force` on your own
   initiative. Those files exist nowhere else. Show the user
   ```

   In `skills/fankeel-land/SKILL.md`, with:

   ```md
   Worktree removal refused for uncommitted files never gets `--force` on your own
   initiative. Show the user
   ```

   Measured at bb829ffeb with these five replacements: 33400 → 33350 bytes. If HEAD has moved and the file is over 33400 after the edits, cut inside the same five spans only; do not touch `tests/skill-size.test.js`.

4. Run it and watch it pass, then the neighbours that pin land skill text.

   ```
   node --test tests/land-skill-unregistered.test.js
   node --test tests/worktree-docs.test.js tests/land-skill-handover.test.js tests/worktree-land-order.test.js tests/skill-branch.test.js tests/skill-size.test.js tests/stall-skill.test.js
   ```

   Expected: 4 pass; the second line stays green.

5. Commit and close both TODOs.

   ```
   git add tests/land-skill-unregistered.test.js skills/fankeel-land/SKILL.md
   git commit -m "docs: land skill removes claude/* through residue.js --remove and says what unregistered means"
   node F:/ymlab/fankeel/scripts/todo.js done land-19 --sha <the sha this commit printed>
   node F:/ymlab/fankeel/scripts/todo.js done land-20 --sha <the sha this commit printed>
   ```

   Run the two `todo.js done` lines from `F:/ymlab/fankeel`. land-19 closes here rather than in Task 1 because its 完成條件 needs both the CLI and the skill step.

## Coverage

| promise | task |
|---|---|
| `scripts/residue.js` 加 `--remove <path>`，可以給很多次；它走 :611 已有的 `removeWorktree(root, p, { force: true })`，然後印出 removed、left 或 refused。 | Task 1 |
| `skills/fankeel-land/SKILL.md:489` 把「逐行 `git worktree remove`」改成 `residue.js --remove <path>`。 | Task 2 |
| 同一個檔在 :466 附近補一句：`unregistered <path>` 寫進報告、不重試，由 sweep 刪掉（`scripts/land.js:359`）。 | Task 2 |
| land skill 已經用到上限 33400 bytes，所以要刪掉等量的字，例如 :463 那句重複 :456 的話。 | Task 2 — :463-465 的 `A red suite leaves both in place, as above.` 刪掉（重複 :443 的 Red 處理），另刪 :456、:397-398、:521-522 三處，改完 33350 bytes |
| 驗收：`tests/residue-sweep-gc.test.js` 建一棵含 junction 的樹，跑 `--remove <path>` 之後目錄不見，也不在 `git worktree list` 裡；`tests/land-skill-handover.test.js` 斷言有 `/unregistered/`。 | Task 1（`tests/residue-remove.test.js` 的 junction 案）、Task 2（`tests/land-skill-unregistered.test.js` 的 unregistered 案）— 依 index 的 owns 改放新檔，舊兩檔不動 |
