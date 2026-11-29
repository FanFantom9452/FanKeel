---
status: design-intent
task: task-20261124T130719
---

# todo-writer 寫到主 checkout Implementation Plan

**Goal:** `todo.js new` 不會再把 worktree session 的 TODO 寫進主 checkout：它拒收相對路徑的 `--root`，也拒收落在 `--root` 外面的檔案；todo-writer 一律用 brief 給的絕對 root，回報的路徑取自 todo.js 印出的那一行。
**Architecture:** 兩處擋。第一處在 `scripts/todo.js` 的 `new` 一開頭，`--root` 不是絕對路徑就拒絕，什麼都不寫。原因是 `lib/registry.js:135` 的 `resolveRoot` 會把相對路徑接在 `findStateRoot(cwd)` 上，而 agent 每次呼叫的 cwd 都會被重設回主 checkout。第二處在 `todo.add` 寫完檔之後，用 `fs.realpathSync.native` 比對寫出的檔案在不在 `--root` 底下；不在就刪檔、拒絕。這樣連 root 底下有 junction 通到別棵樹的情況也擋得住。agent 檔只改文字。
**Tech Stack:** Node >=22.13（`package.json` 的 `engines`），CommonJS，`node:test`；沒有任何依賴。
**Spec:** [2026-11-24-todo-patrol-5-design.md](2026-11-24-todo-patrol-5-design.md) §7，以及 `docs/90-agent/todo/todo-11.md`
**Planned at:** bb829ffeb

## Global Constraints

- Node `>=22.13`（`package.json:8`）；`package.json` 沒有 `dependencies`，本組不加任何套件。
- `scripts/`、`lib/` 用 4 格縮排，開頭寫 `'use strict';`，用 CommonJS `require`（`scripts/todo.js:2`）；`tests/` 用 2 格縮排（`tests/todo-files.test.js`）。
- 測試用 `node --test --require ./tests/subprocess-timeout.js <file>` 跑（`package.json:11`）；暫存資料夾一律從 `tests/tmp.js` 拿，不直接呼叫 `os.tmpdir()`（`tests/tmp.js:3-7`）。
- `tests/agents.test.js:672-674` 斷言 `agents/fankeel-todo-writer.md` 裡要有 `node <plugin>/scripts/todo.js list --root <root>`、`node <plugin>/scripts/todo.js new --root <root>`、`` `filed: <id>` ``、`` `dup: <id>` ``、`` `refused: <why>` ``、`` `found:` ``、`` `foundGaps` ``；這幾樣都要原字保留。`tests/agents.test.js:669-670` 斷言 frontmatter 是 `tools: [Read, Grep, Glob, Bash]`、`model: sonnet`。
- `todo.js` 的每個訊息都以 `fankeel todo: ` 開頭（`scripts/todo.js:27-201`），新加的拒絕也一樣。
- `docs/90-agent/todo/*.md` 只能透過 `scripts/todo.js` 改，不手改（index 第 15 行）。
- 寫 CJK 時直接寫進工具輸入，不要跳脫。
- commit 由 controller 跑 `scripts/commit.js`（commit 檔格式見 `scripts/commit.js:4-6`）；implementer 不跑 `git`。

## Risks

- 現有測試裡，可能有人用相對路徑的 `--root` 呼叫 `todo.js new`，新的拒絕會讓它們變紅 — Task 1 — 已用 Grep 查過 `tests/` 底下每一個 `['new', '--root', …]`（`tests/todo-files.test.js:105`、`:224`，`tests/todo-from.test.js:40`，`tests/todo-gap.test.js:29`），全都傳 `tmp()` 給的絕對路徑。implementer 動手前先跑 `rg -n "'new'" tests` 再確認一次。
- 沒給 `--root` 的 `new` 仍然沿用 cwd（`resolveRoot(undefined)`），design 只要求擋相對路徑 — Task 1 — 這個行為本組不改；todo-writer 的文字（Task 2）規定一律要給絕對 root。
- 在 Windows 上，`os.tmpdir()` 可能帶 8.3 短檔名，比對時 `path.relative` 兩邊必須都先轉成 realpath，否則同一棵樹會被誤判為在外面 — Task 1 — `realOf` 的兩端都用 `fs.realpathSync.native`，第一案（合法的 worktree）會先抓到這個問題。
- 第三案用 `fs.symlinkSync(…, 'junction')`；Windows 不需要管理員權限，POSIX 會忽略這個型別、建成目錄 symlink — Task 1 — 第三案在 macOS／Linux 也走同一條路，不另外分支。
- `agents/fankeel-todo-writer.md` 改字後，`tests/agents.test.js:666` 必須仍然通過 — Task 2 — Global Constraints 列出的字串一律原字保留，只新增、不刪改；最後由 parent 跑 `suite.js --fast` 來把關。

## Task 1: todo.js new 拒絕相對 root 和落在 root 外的檔案

**Files:**
- Modify: `scripts/todo.js` — 在 `new` 加相對 `--root` 的拒絕；`todo.add` 之後加 `insideRoot` 檢查；檔頭用法註解補一行
- Read: `lib/registry.js` — `resolveRoot`（:135），說明相對 root 為什麼會落到主 checkout；本組不改
- Read: `lib/todo.js` — `add`（:536）回傳 `{ id, file, path }`、`folderOf`（:338）、`newId`（:409）；fixture 也用 `lib.add` 建立既有條目
- Read: `tests/tmp.js` — 暫存資料夾
- Read: `tests/todo-files.test.js` — 參考 fixture 的 `docs.json` 形狀（:37-50）和 `main(args, NOW)` 的呼叫方式（:105-116）
- Test: `tests/todo-root-worktree.test.js`

**Interfaces:**
- Consumes: `todo.add(root, fields) → { id, file, path }`（`lib/todo.js:536`），`file` 是相對於 root 的 posix 路徑，`path` 是 `path.join(root, file)`
- Produces: `todo.js new` 遇到相對的 `--root` 時印 `fankeel todo: --root <value> is relative — …`，結束碼 1，什麼都不寫；遇到檔案落在 root 外時印 `fankeel todo: not filed — <file> landed at <real path>, outside --root <root> — …`，結束碼 1，檔案已刪掉。`scripts/todo.js` 內部有 `realOf(p) → string` 與 `insideRoot(root, file) → boolean`，都不 export

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 寫會失敗的測試。新建 `tests/todo-root-worktree.test.js`，內容如下：

   In `tests/todo-root-worktree.test.js`, the whole file:

   ```js
   'use strict';

   // docs/90-agent/todo/todo-11.md: a todo-writer sent from a worktree session
   // filed into the main checkout twice, and once took a number the worktree
   // already had. todo.js new now refuses a relative --root, and an entry whose
   // file lands outside the --root it was given.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { spawnSync } = require('node:child_process');

   const lib = require('../lib/todo.js');
   const { main } = require('../scripts/todo.js');
   const tmp = require('./tmp.js');

   const SCRIPT = path.join(__dirname, '..', 'scripts', 'todo.js');
   const NOW = new Date(2026, 10, 24, 12, 0).getTime();
   const DESC = '現在：a worktree files an entry. 缺什麼：nothing filed yet. 不補會怎樣：the test has nothing to find.';
   const BODY = '來源：a worktree session filing one entry.\n要做成：one entry in the worktree.\n完成條件：the entry is in the worktree folder.';
   const DOCS = JSON.stringify({ buckets: [{ path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] });

   // A checkout as findStateRoot sees one: .fankeel/sessions, a todo bucket,
   // and the entries named, each filed through lib.add.
   function project(prefix, ids) {
     const dir = tmp(prefix);
     fs.mkdirSync(path.join(dir, '.fankeel', 'sessions'), { recursive: true });
     fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
     fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), DOCS);
     for (const id of ids) {
       lib.add(dir, { id, label: 'tw', title: id + '｜既有', description: '現在：x 缺什麼：y 不補會怎樣：z',
         state: 'ready', body: '完成條件：x' });
     }
     return dir;
   }

   const files = (dir) => fs.readdirSync(path.join(dir, 'docs', 'todo')).sort();
   const args = (root) => ['new', '--root', root, '--label', 'tw', '--title', '條目｜在 worktree',
     '--description', DESC, '--state', 'ready', '--body', BODY];

   test('new under an absolute worktree root files there, numbered after the worktree\'s own entries', () => {
     const mainDir = project('fankeel-todoroot-main-', ['tw-1', 'tw-7']);
     const wt = project('fankeel-todoroot-wt-', ['tw-1', 'tw-3']);
     const before = files(mainDir);
     const made = main(args(wt), NOW);
     assert.equal(made.ok, true, made.text);
     assert.equal(made.text, 'fankeel todo: docs/todo/tw-4.md');
     assert.ok(fs.existsSync(path.join(wt, 'docs', 'todo', 'tw-4.md')), 'the entry is in the worktree');
     assert.deepEqual(files(mainDir), before, 'the main checkout gained nothing');
   });

   test('new refuses a relative --root before writing anything, from a cwd in the main checkout', () => {
     const mainDir = project('fankeel-todoroot-main-', ['tw-1']);
     const wt = project('fankeel-todoroot-wt-', ['tw-1']);
     const before = [files(mainDir), files(wt)];
     for (const rel of ['.', path.relative(mainDir, wt)]) {
       const r = spawnSync(process.execPath, [SCRIPT].concat(args(rel)), { cwd: mainDir, encoding: 'utf8' });
       assert.equal(r.status, 1, r.stdout + r.stderr);
       assert.match(r.stdout, /^fankeel todo: --root .+ is relative/);
     }
     assert.deepEqual([files(mainDir), files(wt)], before, 'neither tree gained a file');
   });

   test('new refuses an entry whose file lands outside --root, and leaves no file in either tree', () => {
     const mainDir = project('fankeel-todoroot-main-', ['tw-1']);
     const wt = tmp('fankeel-todoroot-wt-');
     fs.mkdirSync(path.join(wt, '.fankeel', 'sessions'), { recursive: true });
     fs.mkdirSync(path.join(wt, 'docs'), { recursive: true });
     fs.writeFileSync(path.join(wt, '.fankeel', 'docs.json'), DOCS);
     fs.symlinkSync(path.join(mainDir, 'docs', 'todo'), path.join(wt, 'docs', 'todo'), 'junction');
     const before = files(mainDir);
     const out = main(args(wt), NOW);
     assert.equal(out.ok, false, out.text);
     assert.match(out.text, /^fankeel todo: not filed — docs\/todo\/tw-2\.md landed at .+, outside --root /);
     assert.deepEqual(files(mainDir), before, 'the main checkout gained nothing');
   });
   ```

2. 跑這個測試，看它失敗：

   ```sh
   cd F:/ymlab/fankeel && node --test --require ./tests/subprocess-timeout.js tests/todo-root-worktree.test.js
   ```

   第一案應該會通過（`add` 本來就照 root 寫）；第二案會失敗，因為 `.` 被接受了，主 checkout 多出 `tw-2.md`；第三案也會失敗，因為 `ok` 是 `true`。

3. 寫實作。在 `scripts/todo.js` 的 `judgementOf` 之後、`const USAGE` 之前，加入：

   In `scripts/todo.js`, after `judgementOf` and before `const USAGE`, add:

   ```js
   // todo-11: a todo-writer sent from a worktree session filed into the main
   // checkout twice. A relative --root is joined onto findStateRoot(cwd)
   // (lib/registry.js resolveRoot) and an agent's cwd is reset to the main
   // checkout, so `new` takes only an absolute one; and the file it wrote must
   // sit under that root once links are resolved — a junctioned folder under
   // the root can carry it into another tree.
   function realOf(p) {
       try {
           return fs.realpathSync.native(p);
       } catch (e) {
           return path.resolve(p);
       }
   }

   function insideRoot(root, file) {
       const rel = path.relative(realOf(root), realOf(file));
       return rel !== '' && rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel);
   }
   ```

4. 在 `scripts/todo.js` 的 `if (cmd === 'new') {` 裡、`const state = …` 那行之前，加入：

   In `scripts/todo.js`, inside `if (cmd === 'new') {`, before `const state = str('state') || 'decision';`, add:

   ```js
               const given = str('root');
               if (given && !path.isAbsolute(given)) {
                   return { text: 'fankeel todo: --root ' + given + ' is relative — new takes the absolute root the brief'
                       + ' names; a relative one is joined onto the state root above the cwd (resolveRoot,'
                       + ' lib/registry.js), which from a worktree session can be the main checkout', ok: false };
               }
   ```

5. 在 `scripts/todo.js` 裡，`const made = todo.add(root, { … });` 的結尾 `});` 之後、`// docs-check-1:` 註解之前，加入：

   In `scripts/todo.js`, after the closing `});` of `const made = todo.add(root, {` and before the `// docs-check-1:` comment, add:

   ```js
               if (!insideRoot(root, made.path)) {
                   const landed = realOf(made.path);
                   fs.unlinkSync(made.path);
                   return { text: 'fankeel todo: not filed — ' + made.file + ' landed at ' + landed + ', outside --root '
                       + root + ' — a link under the root leads out of it; file from the tree the entry belongs to', ok: false };
               }
   ```

6. 在 `scripts/todo.js` 的檔頭用法註解裡，把 `//   node todo.js new     --label <w> …` 這一行換成下面兩行：

   In `scripts/todo.js`, replace the header line `//   node todo.js new     --label <w> --title <t> --description <d> --state <s> --body <text>` with:

   ```js
   //   node todo.js new     --root <absolute dir> --label <w> --title <t> --description <d> --state <s> --body <text>
   //                        a relative --root, or a file landing outside it, is refused (todo-11)
   ```

7. 再跑一次，三案都要通過：

   ```sh
   cd F:/ymlab/fankeel && node --test --require ./tests/subprocess-timeout.js tests/todo-root-worktree.test.js
   ```

8. 寫 commit 檔 `F:/ymlab/fankeel/.fankeel/build/task-20261124T130719/scratch/commit-f1.md`，交給 controller 跑 `node F:/ymlab/fankeel/scripts/commit.js <那個檔>`：

   ```text
   scripts/todo.js
   tests/todo-root-worktree.test.js

   fix(todo): new refuses a relative --root and a file outside it

   todo-11: a worktree session's todo-writer filed into the main checkout.

   Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
   ```

## Task 2: todo-writer 一律用絕對 root，照印出的那一行回報

**Files:**
- Modify: `agents/fankeel-todo-writer.md` — 第 3 步補絕對 root 的規定，第 4 步改成照 `fankeel todo:` 那一行回報，Refusals 加一條，`last_verified` 改成 2026-11-24
- Modify: `docs/90-agent/todo/todo-11.md` — 只透過 `todo.js done` 關掉，不手改
- Read: `tests/agents.test.js` — :666-675 斷言的字串要原字保留
- Test: `tests/todo-root-worktree.test.js` — 在 Task 1 的檔尾加一案

**Interfaces:**
- Consumes: Task 1 的拒絕訊息 `fankeel todo: --root <value> is relative` 與 `fankeel todo: not filed — <file> landed at …`（agent 文字會提到這兩種拒絕）
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 寫會失敗的測試。在 `tests/todo-root-worktree.test.js` 的檔尾加入：

   In `tests/todo-root-worktree.test.js`, append at the end:

   ```js
   test('fankeel-todo-writer takes the brief\'s absolute root and reports the path todo.js printed', () => {
     const flat = fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-todo-writer.md'), 'utf8').replace(/\s+/g, ' ');
     assert.match(flat, /`<root>` is the absolute path the brief names/);
     assert.match(flat, /never a relative one/);
     assert.match(flat, /from the `fankeel todo: <file>` line it printed/);
     assert.match(flat, /never a path you put together yourself/);
     assert.match(flat, /A root in the brief that is not absolute\./);
   });
   ```

2. 跑測試，看新加的這一案失敗：

   ```sh
   cd F:/ymlab/fankeel && node --test --require ./tests/subprocess-timeout.js tests/todo-root-worktree.test.js
   ```

3. 改 `agents/fankeel-todo-writer.md`。frontmatter 的 `last_verified: 2026-11-18` 改成：

   In `agents/fankeel-todo-writer.md`, replace the frontmatter line `last_verified: 2026-11-18` with:

   ```md
   last_verified: 2026-11-24
   ```

4. 在 `agents/fankeel-todo-writer.md` 第 3 步，`` `\n` is not a line break — … and `todo.js new` refuses the body. `` 那段之後、`` `ready` when the fix is clear; `` 那段之前，插入一段：

   In `agents/fankeel-todo-writer.md`, after the paragraph ending `and \`todo.js new\` refuses the body.` and before the paragraph opening `` `ready` when the fix is clear``, insert:

   ```md
      `<root>` is the absolute path the brief names — in a worktree session,
      the worktree's — typed whole, never a relative one, `.`, or one put
      together from your cwd: your cwd is reset to the main checkout between
      calls, and a relative `--root` is joined onto the state root above it
      (`resolveRoot`, `lib/registry.js`). `todo.js new` refuses a relative
      `--root`, and an entry whose file lands outside it.
   ```

5. 在 `agents/fankeel-todo-writer.md` 把第 4 步整段（從 `` 4. `todo.js new` prints `` 到 `a second refusal is your answer.`）換成：

   In `agents/fankeel-todo-writer.md`, replace step 4 whole (from `4. \`todo.js new\` prints` through `a second refusal is your answer.`) with:

   ```md
   4. `todo.js new` prints `fankeel todo: <file>`; the id is that file's name
      without `.md`. Take the id, and any path you report, from the
      `fankeel todo: <file>` line it printed — never a path you put together
      yourself: that line is the only word on where the file landed. When it
      refuses, fix the flag it names and run it once more; a second refusal
      is your answer.
   ```

6. 在 `agents/fankeel-todo-writer.md` 的 `## Refusals` 底下，`- No project root in the brief.` 那行之後加一行：

   In `agents/fankeel-todo-writer.md`, under `## Refusals`, after `- No project root in the brief.`, add:

   ```md
   - A root in the brief that is not absolute.
   ```

7. 再跑一次，四案都要通過；`tests/agents.test.js` 那一案則由 parent 的 `suite.js --fast` 把關：

   ```sh
   cd F:/ymlab/fankeel && node --test --require ./tests/subprocess-timeout.js tests/todo-root-worktree.test.js
   ```

8. 寫 commit 檔 `F:/ymlab/fankeel/.fankeel/build/task-20261124T130719/scratch/commit-f2.md`，交給 controller 跑 `node F:/ymlab/fankeel/scripts/commit.js <那個檔>`：

   ```text
   agents/fankeel-todo-writer.md
   tests/todo-root-worktree.test.js

   docs(agents): todo-writer takes the brief's absolute root

   Reports the path from todo.js's own line. todo-11.

   Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
   ```

9. 兩個 commit 都落地之後，用 Task 2 的 sha 關掉這條 TODO（在 `F:/ymlab/fankeel` 下跑）：

   ```sh
   cd F:/ymlab/fankeel && node F:/ymlab/fankeel/scripts/todo.js done todo-11 --sha <Task 2 的 sha>
   ```

   todo-11 的完成條件是「在 worktree session 派 todo-writer 建一筆 TODO」。Task 1 第一案是用腳本模擬這件事；build 若在 worktree 裡跑，controller 可以照常派一次 todo-writer，確認回報的路徑就在 worktree 底下。

## Coverage

| promise | task |
|---|---|
| `scripts/todo.js new` 寫完檔之後，比對 `made.file` 在不在 `--root` 底下；不在就 refuse，並說明原因。相對路徑的 `--root` 會被 `lib/registry.js:135` 接在 `findStateRoot(cwd)` 上，所以也要一併擋下。 | Task 1 |
| `agents/fankeel-todo-writer.md` 規定一律用 brief 給的絕對 root；回報的路徑取自 todo.js 印出的 `fankeel todo:` 那一行，不自己拼。 | Task 2 |
| 驗收（`tests/todo-files.test.js`）：在 worktree 建一筆 TODO，檔案要出現在 worktree 的 docs/90-agent/todo/，編號接 worktree 既有的號；刻意製造會落到主 checkout 的情況，todo.js 要拒絕，主 checkout 也沒有多出檔案。 | Task 1 — 寫在本組擁有的新檔 `tests/todo-root-worktree.test.js`，不是 `tests/todo-files.test.js`（index 的 owns 欄沒有分給本組）。第一案驗「編號接 worktree 既有的號」（tw-4，不是主 checkout 的 tw-8）；第二案（相對 root）和第三案（junction）驗「刻意製造會落到主 checkout」 |
