---
status: design-intent
last_verified: 2026-11-17
---

# TODO 全表盤點 — S3 todo Implementation Plan

**Goal:** 三條小修各一個 task：todo-check 在沒有 TODO 的工作區根看到子 repo 時不再安靜通過、`todo.js new` 擋下說明欄的裸路徑、收工清單的 later 筆記不再在 120 字處被切掉。
**Architecture:** todo-check-root-1 在 `scripts/todo-check.js` 的 `check()` 缺檔分支加一個 `subRepos(base)` 掃描（往下兩層、跳過點開頭與 `node_modules`），`report()`／`main()` 依它印路徑並 exit 1。todo-9 在 `scripts/todo.js` 加 `barePaths(root, value)`，用 `tests/source.test.js:246-258` 同一套切字與 `PATHISH`／`resolveRef`，寫檔前拒絕。later-trunc-1 先重現（短筆記含 `stash@{0}`、`{{x}}` 今天就完整；長筆記在 120 處斷），再把 `MAX_LATER_LEN` 提到 500，並讓 `addNote`（`lib/registry.js:1084`）超長時以 `…` 結尾，讓截斷看得見。
**Tech Stack:** Node.js `>=22.13`（`package.json` `engines`），`node:test` + `node:assert/strict`，無任何 npm 依賴。
**Spec:** [2026-11-17-station-react-design.md](2026-11-17-station-react-design.md)
**Planned at:** e9a7cd3e7

索引：[2026-11-17-station-react-index.md](2026-11-17-station-react-index.md)，本組是 `S3 todo`，第一波就開始，不等任何組；X 組讀本組改過的 `lib/registry.js`（索引 `## 共用介面`：只改 `MAX_LATER_LEN` 與它的截斷處，不改任何函式簽名）。

## Global Constraints

- 來源：`node F:/ymlab/fankeel-dist/scripts/map.js` 寫出 `.fankeel/map.md`，是 HEAD `e9a7cd3e7` 的快照；本計畫的行號全在 `e9a7cd3e7` 讀過。專案根沒有 CLAUDE.md，慣例取自 `CONTRIBUTING.md` 與既有程式。
- `lib/*.js` 是純函式、直接測；`lib/` 不得 reach 進 `scripts/` 或 `hooks/`（`CONTRIBUTING.md:20`）。`scripts/*.js` 是 `lib/` 的薄包裝（`CONTRIBUTING.md:21`）。
- 每個匯出名都要有 importer（`CONTRIBUTING.md:24`）；本組不新增匯出名（`subRepos`、`barePaths` 都只在自己的檔內用）。新測試檔要先 `git add` 才會被 `tests/source.test.js` 看到（`CONTRIBUTING.md:24`）。
- 不加依賴、不在 `hooks/` 加新檔（`CONTRIBUTING.md:40-41`）。
- 4 格空白縮排、`'use strict';`、單引號、分號，照 `scripts/todo.js`、`scripts/todo-check.js`、`lib/registry.js` 現狀。
- `lib/registry.js` 有 1564 行，超過 `READ_CAP`（1500，`lib/plantasks.js`），所以 Task 3 的 `Modify:` 寫行段。
- 測試指令：`package.json` 的 `"test": "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js"`；implementer 只跑自己的測試檔：`node --test tests/<file>`，不跑全套。
- 暫存目錄只用 `require('./tmp.js')`（`tests/todo-new-reason.test.js:14`、`tests/registry-later.test.js:13`）。
- `lib/todo.js` 在本組 owns 裡，但沒有 task 改它：只在 Task 2 當 `Read:`（`folderOf`），整組保持原樣。
- 他組 owns 的參照不列 `Read:`（索引 `## 共用介面` 沒有它們），照步驟裡的行號直接開：`tests/tmp.js`（暫存目錄）、`tests/todo-new-reason.test.js:20-29`（docs.json 夾具與 `args` 形狀，Task 1、2 照抄）、`tests/source.test.js:246-258`（Task 2 照抄的切字規則，不改）、`scripts/task.js`（`cmdNote` :1222-1231 呼叫 `registry.addNote`，:1113 呼叫 `writeLandList`，Task 3 參照）。
- TODO 條目（todo-check-root-1、todo-9、later-trunc-1）不在本組關閉，land 關；升版也在 land。
- Commit 訊息照 `git log`：`fix: …`／`test: …`，結尾 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。

## Risks

- later 截斷的原因是推論（`trim` 在 `lib/registry.js:893` 會 `.slice(0, max)`，`MAX_LATER_LEN = 120`），沒實跑過 — Task 3 — Step 2 先跑測試：短筆記（含 `stash@{0}`、`{{x}}`，不到 120 字）必須今天就綠、長筆記（`stash@{` 在第 120 字之後）必須紅；若短筆記也紅，原因在大括號，停下回報，不照 Step 3 改。
- 完成條件寫「task.js note 寫入」，但 `requireSession`（`scripts/task.js:290-296`）會比對這台機器上正在跑的 Claude Code session，假 SID 在子行程裡會被拒 — Task 3 — 測試直接呼叫 `registry.addNote`，那正是 `cmdNote` 在 `scripts/task.js:1226` 呼叫的同一個函式，queued.sh 用 `writeLandList`（`scripts/task.js:1113` 呼叫的同一個）產生。
- todo-check-root-1 的 TODO 另提「依 session 的 project（`docs.projectRootsFor`）找專案根」與 `lib/stages.js` 的 land 規則；`lib/stages.js` 不在本組 owns，完成條件也只要子 repo 列出與 `--root` 照常 — Task 1 — 只做完成條件那兩件，`lib/todo.js` 的 `load`（`:609-623`）不改（它的其他呼叫者 `todo.js list` 已會說 no todo folder）。
- 子 repo 掃描在大目錄樹上變慢，或把 fixture 誤認成子 repo — Task 1 — 只在「給定根沒有 TODO.md 也沒有 todo 資料夾」的分支掃、只往下兩層、跳過 `.` 開頭與 `node_modules`、找到一個 repo 就不再往它裡面找；測試釘一個沒有任何 TODO 來源的子目錄不被列出。
- 裸路徑判斷寫得比 `tests/source.test.js` 寬，會擋下原本合法的說明 — Task 2 — 切字的字元類、去引號、去 `:N-M`、跳過 code span、`resolveRef(...) === null` 不算，全部照 `tests/source.test.js:246-258` 逐字；測試釘反引號包住的同一路徑照常寫入。

## Task 1: todo-check 在工作區根看到子 repo 時不通過

**Files:**
- Modify: `scripts/todo-check.js` — 新增 `SKIP_DIRS`、`subRepos(root, depth)`；`check()` 的缺檔分支（:368）多回 `subRepos`；`report()` 的缺檔分支（:572-574）有子 repo 時印路徑；`main()` 的 `ok`（:775）有子 repo 時為 false
- Test: `tests/todo-check-subrepo.test.js`

**Interfaces:**
- Consumes: none
- Produces: `check(target, now)` 缺檔時的回傳多一個欄位 `subRepos: string[]`（絕對路徑，已排序）；其他欄位與既有回傳不變

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. **Write the failing test.** 新檔。

   In `tests/todo-check-subrepo.test.js`, write:

   ```js
   'use strict';

   // todo-check-root-1: a workspace root that is not itself a repository, with
   // no TODO.md and no todo folder, used to pass while checking nothing. With a
   // sub-repo below it that holds a TODO source, the run fails and names it;
   // --root pointed at the sub-repo checks as before.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');

   const { main, check } = require('../scripts/todo-check.js');
   const tmp = require('./tmp.js');

   const NOW = new Date(2026, 10, 17, 12, 0).getTime();

   function workspace() {
       const ws = tmp('fankeel-todo-check-subrepo-');
       const sub = path.join(ws, 'Trovara');
       fs.mkdirSync(path.join(sub, '.fankeel'), { recursive: true });
       fs.mkdirSync(path.join(sub, 'docs', 'todo'), { recursive: true });
       fs.writeFileSync(path.join(sub, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
           { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
       // A folder with no TODO source is not a sub-repo.
       fs.mkdirSync(path.join(ws, 'notes'), { recursive: true });
       fs.writeFileSync(path.join(ws, 'notes', 'a.txt'), 'x');
       return { ws, sub };
   }

   test('a root with no TODO but a sub-repo todo folder fails and names the sub-repo', () => {
       const { ws, sub } = workspace();
       const r = main(['--root', ws], NOW);
       assert.equal(r.ok, false, r.text);
       assert.ok(r.text.includes(sub), r.text);
       assert.ok(!r.text.includes(path.join(ws, 'notes')), r.text);
       assert.ok(!/Nothing to check/.test(r.text), r.text);
       assert.deepEqual(check(path.join(ws, 'TODO.md'), NOW).subRepos, [sub]);
   });

   test('--root pointed at the sub-repo checks it as before', () => {
       const { sub } = workspace();
       const r = main(['--root', sub], NOW);
       assert.ok(!/sub-repo/.test(r.text), r.text);
       assert.ok(!/Nothing to check/.test(r.text), r.text);
       assert.match(r.text, /^fankeel todo-check: /);
   });

   test('a root with no TODO and no sub-repo still passes with nothing to check', () => {
       const ws = tmp('fankeel-todo-check-subrepo-empty-');
       fs.mkdirSync(path.join(ws, 'notes'), { recursive: true });
       const r = main(['--root', ws], NOW);
       assert.equal(r.ok, true, r.text);
       assert.match(r.text, /Nothing to check\.$/);
   });
   ```

2. **Run it and watch it fail.**

   ```sh
   node --test tests/todo-check-subrepo.test.js
   ```

   第一條紅（今天 `ok: true`、印 `Nothing to check.`）；第二、三條綠。

3. **Write the scan.** 放在 `check()` 之前（`scripts/todo-check.js:350` 的註解上方）。

   In `scripts/todo-check.js`, above `// \`target\` is a TODO.md path, or a project directory` (:350), add:

   ```js
   // todo-check-root-1: a workspace root that is not itself a repository holds
   // its TODO in a sub-repo, and "no TODO.md here" read as "nothing to check"
   // passed land's todo-check while examining nothing. A sub-repo is a folder
   // holding `.fankeel/docs.json` or `TODO.md`; two levels down is where a
   // workspace keeps its repositories, and nothing is searched inside one found.
   const SKIP_DIRS = new Set(['node_modules']);
   function subRepos(root, depth) {
       const left = depth === undefined ? 2 : depth;
       if (left <= 0) return [];
       let names;
       try {
           names = fs.readdirSync(root, { withFileTypes: true });
       } catch (e) {
           return [];
       }
       const out = [];
       for (const d of names) {
           if (!d.isDirectory() || d.name.startsWith('.') || SKIP_DIRS.has(d.name)) continue;
           const dir = path.join(root, d.name);
           if (fs.existsSync(path.join(dir, '.fankeel', 'docs.json')) || fs.existsSync(path.join(dir, 'TODO.md'))) out.push(dir);
           else out.push(...subRepos(dir, left - 1));
       }
       return out.sort();
   }
   ```

4. **Return it from `check()`.** 換掉缺檔那一行。

   In `scripts/todo-check.js`, in `check()`, replace `if (!folder) return { file, missing: true, problems: [], overdue: [], stale: [] };` (:368) with:

   ```js
           if (!folder) return { file, missing: true, subRepos: subRepos(base), problems: [], overdue: [], stale: [] };
   ```

5. **Say it in `report()`.** 換掉缺檔分支。

   In `scripts/todo-check.js`, in `report()`, replace the `if (result.missing) { … }` block (:572-574) with:

   ```js
       if (result.missing) {
           const subs = result.subRepos || [];
           if (subs.length) {
               return ['fankeel todo-check: no ' + result.file + ', and ' + subs.length + ' sub-repo'
                   + (subs.length === 1 ? '' : 's') + ' below it hold a TODO source — nothing was checked.'
                   + ' Run with --root <one of these>:'].concat(subs.map((s) => '  ' + s)).join('\n');
           }
           return 'fankeel todo-check: no ' + result.file + '. Nothing to check.';
       }
   ```

6. **Fail the run in `main()`.** 換掉回傳那一行。

   In `scripts/todo-check.js`, in `main()`, replace `return { text: head.concat(report(result)).join('\n'), ok: result.missing || !result.problems.length };` (:775) with:

   ```js
       const ok = result.missing ? !(result.subRepos || []).length : !result.problems.length;
       return { text: head.concat(report(result)).join('\n'), ok };
   ```

7. **Run it and watch it pass.**

   ```sh
   node --test tests/todo-check-subrepo.test.js
   ```

8. **Commit.** `git add tests/todo-check-subrepo.test.js scripts/todo-check.js`，訊息 `fix: todo-check fails on a workspace root whose TODO lives in a sub-repo`。

## Task 2: `todo.js new` 拒絕說明欄與標題裡的裸路徑

**Files:**
- Modify: `scripts/todo.js` — 新增 `path` require、從 `./docs-check.js` 多取 `PATHISH`、`resolveRef`；新增 `BREAK`、`barePaths(root, value)`；`new` 在 `barTitle` 檢查（:78-81）之後、`todo.add`（:82）之前拒絕
- Read: `scripts/docs-check.js` — 匯出 `PATHISH`、`resolveRef`（:619，轉自 `lib/refs.js`）
- Read: `lib/refs.js` — `PATHISH`（:25）、`resolveRef(root, fromRel, ref) → string|null`（:30-45）
- Read: `lib/todo.js` — `folderOf(root) → string|null`（:338-346）
- Test: `tests/todo-new-barepath.test.js`

**Interfaces:**
- Consumes: none
- Produces: `main(argv, now)` 的 `new` 多一種拒絕：`{ ok: false, text: 'fankeel todo: --description names <ref>[, <ref>] bare — …' }`（`--title` 同形），不寫檔

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. **Write the failing test.** 新檔。

   In `tests/todo-new-barepath.test.js`, write:

   ```js
   'use strict';

   // todo-9: a bare repository path in a TODO entry's description is a
   // frontmatter value nothing reads, and tests/source.test.js:228 fails the
   // whole suite on it. todo.js new refuses it before writing, with the same
   // word rule; a backticked one is a code span docs-check reads, and is filed.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');

   const { main } = require('../scripts/todo.js');
   const tmp = require('./tmp.js');

   const NOW = new Date(2026, 10, 17, 12, 0).getTime();
   const BODY = '來源：todo-9 的測試。\n\n要做成：一條說明欄乾淨的條目。\n\n完成條件：測試綠。';

   function root() {
       const dir = tmp('fankeel-todo-new-barepath-');
       fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
       fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
       fs.mkdirSync(path.join(dir, 'lib'), { recursive: true });
       fs.writeFileSync(path.join(dir, 'lib', 'a.js'), '// a\n');
       fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
           { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
       return dir;
   }
   const args = (dir, title, description) => ['new', '--root', dir, '--label', 'p', '--title', title,
       '--description', description, '--state', 'ready', '--body', BODY];

   test('a bare path in --description is refused and no file is written', () => {
       const dir = root();
       const r = main(args(dir, '路徑｜測試用', '現在：lib/a.js:1 讀錯欄位。 缺什麼：改讀對的。 不補會怎樣：數字錯。'), NOW);
       assert.equal(r.ok, false, r.text);
       assert.match(r.text, /^fankeel todo: --description names lib\/a\.js bare/);
       assert.deepEqual(fs.readdirSync(path.join(dir, 'docs', 'todo')), [], 'no file was written');
   });

   test('a bare path glued to CJK text in --title is refused too', () => {
       const dir = root();
       const r = main(args(dir, 'lib/a.js｜讀錯', '現在：讀錯欄位。 缺什麼：改讀對的。 不補會怎樣：數字錯。'), NOW);
       assert.equal(r.ok, false, r.text);
       assert.match(r.text, /^fankeel todo: --title names lib\/a\.js bare/);
       assert.deepEqual(fs.readdirSync(path.join(dir, 'docs', 'todo')), []);
   });

   test('the same path in backticks is filed', () => {
       const dir = root();
       const r = main(args(dir, '路徑｜測試用', '現在：`lib/a.js` 讀錯欄位。 缺什麼：改讀對的。 不補會怎樣：數字錯。'), NOW);
       assert.equal(r.ok, true, r.text);
       assert.equal(r.text, 'fankeel todo: docs/todo/p-1.md');
   });

   test('a path-shaped word the tree does not have is not refused here', () => {
       const dir = root();
       const r = main(args(dir, '路徑｜測試用', '現在：and/or 兩種寫法。 缺什麼：選一種。 不補會怎樣：讀者猜。'), NOW);
       assert.equal(r.ok, true, r.text);
   });
   ```

2. **Run it and watch it fail.**

   ```sh
   node --test tests/todo-new-barepath.test.js
   ```

   前兩條紅（今天照寫）；後兩條綠。若第三條紅，看 `r.text`：`checkFile`（:92）對反引號路徑的回報才是原因，停下回報。

3. **Import what the check needs.** 換掉 :15 那一行，並在 `fs` 之後加 `path`。

   In `scripts/todo.js`, replace `const fs = require('node:fs');` and `const { checkFile } = require('./docs-check.js');` (:14-15) with:

   ```js
   const fs = require('node:fs');
   const path = require('node:path');
   const { checkFile, PATHISH, resolveRef } = require('./docs-check.js');
   ```

4. **Write `barePaths`.** 放在 `gapRefusal` 之後（:34 之後）。

   In `scripts/todo.js`, after `gapRefusal` (:21-34), add:

   ```js
   // todo-9: tests/source.test.js:228-264 fails the whole suite on a repository
   // path written bare in a frontmatter value nothing reads, and description and
   // title are two of those. The same words, the same PATHISH, the same "only if
   // it resolves", asked before the file exists instead of after a seven-minute
   // run. Words break at whitespace, commas and CJK text or punctuation; a code
   // span is removed whole first and is docs-check's to read.
   const BREAK = /[\s,\u3000-\u303f\uff00-\uffef\u4e00-\u9fff]+/;
   function barePaths(root, value) {
       const from = path.posix.join(todo.folderOf(root) || '.', 'new.md');
       const out = [];
       for (const word of String(value || '').replace(/`[^`]*`/g, ' ').split(BREAK)) {
           if (word.includes('`')) continue;
           const ref = word.replace(/^["']+|["'.]+$/g, '').replace(/:\d+(?:-\d+)?$/, '');
           if (!ref || !PATHISH.test(ref)) continue;
           if (resolveRef(root, from, ref) === null) continue;
           if (!out.includes(ref)) out.push(ref);
       }
       return out;
   }
   ```

5. **Refuse before writing.** 插在 `barTitle` 那段（:78-81）之後、`const made = todo.add(` 之前。

   In `scripts/todo.js`, in `main()`, after the `if (!todo.barTitle(str('title'))) { … }` block (:78-81), add:

   ```js
               for (const flag of ['title', 'description']) {
                   const bare = barePaths(root, str(flag));
                   if (bare.length) {
                       return { text: 'fankeel todo: --' + flag + ' names ' + bare.join(', ') + ' bare — a frontmatter'
                           + ' value nothing reads, which tests/source.test.js fails the suite on. Wrap it in backticks,'
                           + ' or put it in --link or --body.', ok: false };
                   }
               }
   ```

6. **Run it and watch it pass.**

   ```sh
   node --test tests/todo-new-barepath.test.js
   node --test tests/todo-new-reason.test.js
   ```

   第二行是既有測試，確認 `new` 的其他拒絕順序沒變。

7. **Commit.** `git add tests/todo-new-barepath.test.js scripts/todo.js`，訊息 `fix: todo.js new refuses a bare path in the description or title`。

## Task 3: later 筆記不在 120 字處被切掉

**Files:**
- Modify: `lib/registry.js:41-47` — `MAX_LATER_LEN` 由 `120` 改成 `500`，註解說明為何
- Modify: `lib/registry.js:1074-1085` — `addNote` 的 later 分支（:1084）超過上限時以 `…` 結尾；`laterOf`（:1074-1076）與所有函式簽名不改
- Read: `lib/queued.js` — `landList(data)`（:57-63）、`writeLandList(file, data, headOf)`（:101-119），`# h<n>. <later>` 那行（:108）
- Test: `tests/later-note-intact.test.js`
- Test: `tests/registry-later.test.js` — :66-74 那條 test 釘住 120，Step 5 換成釘 500 與 `…`

**Interfaces:**
- Consumes: none
- Produces: `MAX_LATER_LEN = 500`（`lib/registry.js` 匯出，名稱不變）；`addNote(projectRoot, sessionId, note) → boolean` 簽名不變，later 超過 500 字時存成前 499 字加 `…`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. **Write the reproduction test.** 新檔。兩條筆記：短的不到 120 字、含 `stash@{0}` 與 `{{x}}`；長的把 `stash@{` 放在第 120 字之後，形狀照 Trovara 的 queued.sh 第 19 行。

   In `tests/later-note-intact.test.js`, write:

   ```js
   'use strict';

   // later-trunc-1: Trovara's queued.sh line 19 and its session file both ended
   // at "stash@{". Reproduced here: a short note holding stash@{0} and {{x}}
   // was always whole — the brace is not the cause — and a long one was cut at
   // MAX_LATER_LEN (120), which is where "stash@{" happened to fall.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const registry = require('../lib/registry.js');
   const { writeLandList } = require('../lib/queued.js');
   const tmp = require('./tmp.js');

   const SID = 'aaaaaaaa-0000-4000-8000-0000000000b3';
   const SHORT = 'git stash pop stash@{0}，範本 {{x}} 原樣';
   const LONG = 'Task 1 step 3 — ' + '被 guard 擋的 rm -rf build/out 要親手做；'.repeat(4)
       + 'Task 2 TLCA 註解批 ruff E501 紅，改動收在 stash@{0}，回來跑 git stash pop stash@{0} 再修；範本 {{x}} 原樣。';

   function fresh() {
       const root = tmp('fankeel-later-intact-');
       registry.writeSession(root, SID, {
           task: 'later intact', route: ['plan', 'build', 'verify', 'land'], stage: 'land', active: true,
           started: '2026-11-17T00:00:00.000Z', updated: new Date().toISOString(),
       });
       return root;
   }

   function landed(root) {
       const file = path.join(root, 'queued.sh');
       writeLandList(file, registry.readSession(root, SID), () => null);
       return fs.readFileSync(file, 'utf8');
   }

   test('a short later note with stash@{0} and {{x}} stays whole in the session file and queued.sh', () => {
       const root = fresh();
       assert.equal(registry.addNote(root, SID, 'later: ' + SHORT), true);
       assert.deepEqual(registry.laterOf(registry.readSession(root, SID)), [SHORT]);
       assert.ok(landed(root).includes('# h1. ' + SHORT + '\n'));
   });

   test('a Trovara-length later note holding stash@{0} and {{x}} past column 120 stays whole', () => {
       assert.ok(LONG.indexOf('stash@{') > 120, 'the note reproduces the cut only if stash@{ is past 120');
       assert.ok(LONG.length < registry.MAX_LATER_LEN);
       const root = fresh();
       assert.equal(registry.addNote(root, SID, 'later: ' + LONG), true);
       const data = registry.readSession(root, SID);
       assert.deepEqual(data.later, [LONG], 'the session file holds the whole note');
       assert.deepEqual(registry.laterOf(data), [LONG]);
       assert.ok(landed(root).includes('# h1. ' + LONG + '\n'));
   });

   test('a later note over the cap ends in … so the cut can be seen', () => {
       const root = fresh();
       assert.equal(registry.addNote(root, SID, 'later: ' + 'y'.repeat(registry.MAX_LATER_LEN + 50)), true);
       const [kept] = registry.laterOf(registry.readSession(root, SID));
       assert.equal(kept.length, registry.MAX_LATER_LEN);
       assert.ok(kept.endsWith('…'));
   });
   ```

2. **Run it and watch which fail.**

   ```sh
   node --test tests/later-note-intact.test.js
   ```

   要的結果：第一條綠（大括號今天就沒事）、第二條在 `LONG.length < registry.MAX_LATER_LEN` 或 `data.later` 那行紅、第三條紅（沒有 `…`）。第一條若紅，原因不是上限——停下，回報 `laterOf` 讀回的實際內容，不做 Step 3、4。

3. **Raise the cap.** 換掉 :46 那一行，註解接在 :43-45 之後。

   In `lib/registry.js`, replace `const MAX_LATER_LEN = 120;` (:46) with:

   ```js
   // later-trunc-1: 120 cut Trovara's note mid-sentence at "stash@{" — a hands
   // step names a command, a path and why, and that does not fit in 120. 500 is
   // a cap on a runaway note, not on a sentence; over it the cut ends in … so
   // the reader sees there was more.
   const MAX_LATER_LEN = 500;
   ```

4. **Make the cut visible.** 換掉 :1084 那一行；`trim`（:893）與 `laterOf`（:1074-1076）不改——存下的字串已經不超過上限，`laterOf` 的 `trim` 對它是原樣。

   In `lib/registry.js`, in `addNote`, replace `const later = trim(raw.replace(LATER_NOTE, ''), MAX_LATER_LEN);` (:1084) with:

   ```js
           const whole = trim(raw.replace(LATER_NOTE, ''), Infinity);
           const later = whole.length > MAX_LATER_LEN ? whole.slice(0, MAX_LATER_LEN - 1) + '…' : whole;
   ```

5. **Update the test that pinned 120.** 上限改成 500 之後，`tests/registry-later.test.js:71-73` 會紅；整條 test 換掉。

   In `tests/registry-later.test.js`, replace the test `'a later entry is cut at MAX_LATER_LEN, a repeat is dropped, and a legacy later: note still reaches the 收工清單'` (:66-74) with:

   ```js
   test('a later entry is cut at MAX_LATER_LEN with …, a repeat is dropped, and a legacy later: note still reaches the 收工清單', () => {
       const root = fresh({ notes: ['later: Task 9 — 舊格式'] });
       assert.equal(registry.addNote(root, SID, 'later: ' + 'x'.repeat(600)), true);
       assert.equal(registry.addNote(root, SID, 'later: ' + 'x'.repeat(600)), false);
       const data = read(root);
       assert.equal(registry.MAX_LATER_LEN, 500);
       assert.equal(registry.laterOf(data)[0].length, registry.MAX_LATER_LEN);
       assert.deepEqual(landList(data).later, ['Task 9 — 舊格式', 'x'.repeat(499) + '…']);
   });
   ```

6. **Run it and watch it pass.**

   ```sh
   node --test tests/later-note-intact.test.js
   node --test tests/registry-later.test.js
   ```

   第二行驗 Step 5 換過的那條 test 與檔內其他 test 照常綠。

7. **Commit.** `git add tests/later-note-intact.test.js tests/registry-later.test.js lib/registry.js`，訊息 `fix: later notes keep their text past 120 characters`。

## Coverage

| promise | task |
|---|---|
| todo-check-root-1：暫存工作區根無 TODO、子目錄 repo 有 todo 資料夾，對根跑 todo-check 時 exit 非 0 並印出子 repo 路徑 | Task 1 |
| todo-check-root-1：以 --root 指向子 repo 時照常檢查 | Task 1 |
| todo-check-root-1：lib/stages.js 的 land 規則依 session 的 project（docs.projectRootsFor）找專案根 | struck — `lib/stages.js` 不在 S3 owns，完成條件不要求；見 Risks 第三條 |
| todo-9：一個測試顯示說明欄含裸路徑時 todo.js new 拒絕、不寫檔 | Task 2 |
| later-trunc-1：用含 stash@{0} 的文字重現，找出截斷點並修正 | Task 3 |
| later-trunc-1：later 筆記含 stash@{0} 與 {{x}}，session 檔與產生的 queued.sh 都保留完整原文 | Task 3 |
| 15 條小修（survey 的 do-now）各自一個小 task，plan 排 | Task 1, Task 2, Task 3 |
