---
status: design-intent
task: task-20261127T172551
---

# start 拒絕與 init 草擬 task 層 Implementation Plan

**Goal:** `task.js start --todo` 的 holder 查找照 `--claude-dir` 找鄰居，拒絕測試有開得出 worktree 的對照組；`onboard.js` 從專案 package.json 的 lint、typecheck、check:* 列出 task 層候選，`--write-task` 核可後只併入 `.fankeel/suite.json` 的 `task` 一鍵；init scout 把這些行併進 suite 草稿，init SKILL 說核可後經 `--write-task` 寫入。
**Architecture:** 三件事。Task 1 是 `scripts/task.js:680` 一行改傳 `claudeDir(opts)`，加上 `tests/task-todo-holders.test.js` 的兩個案例（start-1 的 --force 對照組、task-6 的 --claude-dir 與 CLAUDE_CONFIG_DIR 不同）。Task 2 在 `lib/onboard.js` 加 `taskCandidates`、`candidateLine`、`writeTask`，`scripts/onboard.js` 在檢查列之後印候選行、加 `--write-task`；寫入用文字插入而不是整檔 JSON 重排，所以原有的 daily 一字不變。Task 3 改 `agents/fankeel-init-scout.md` 的 drafts 與 `skills/fankeel-init/SKILL.md` 步驟 1 的 suite 段落，行數不變、位元組守住 cap。Trovara 真實驗收要落地與 plugin update 之後才做得到，留在 Coverage 與 notes。
**Tech Stack:** Node >=22.13（`package.json:8`），CommonJS，`node:test`；沒有任何依賴。
**Spec:** [../../../.fankeel/build/task-20261127T172551/design.md](../../../.fankeel/build/task-20261127T172551/design.md)；本組的規格是 `docs/90-agent/todo/start-1.md`、`docs/90-agent/todo/task-6.md`、`docs/90-agent/todo/init-5.md` 各自的「完成條件：」（index 第 11 行）
**Planned at:** 6e48f8f3a

## Global Constraints

- Node `>=22.13`（`package.json:8`）；`package.json` 沒有 `dependencies`，本組不加任何套件。
- `scripts/`、`lib/` 用 4 格縮排，開頭 `'use strict';`，CommonJS `require`（`lib/onboard.js:1`、`scripts/onboard.js:2`）；`tests/` 用 2 格縮排（`tests/onboard.test.js`）。
- `lib/` 不得 require `scripts/` 或 `hooks/`（`.fankeel/map.md` 的 lib 列：「nothing here reaches into scripts/ or hooks/」）。
- 禁用表（`.fankeel/suite.json:11-24`）：`writeSession(` 只准在 `lib/registry.js`、`lib/migrate-pack.js`、`tests/`；`renameSync(` 只准在 `lib/registry.js`、`tests/`。寫檔用 `registry.writeAtomic(file, contents)`（`lib/registry.js:359`）。task 層 `node scripts/ban-check.js` 會在交件時擋。
- 測試用 `node --test --require ./tests/subprocess-timeout.js <file>` 跑（`package.json:11`）；暫存資料夾一律從 `tests/tmp.js` 拿（`tests/tmp.js:27-31`）。
- `tests/onboard-cli.test.js:122` 斷言用法行結尾是 `usage: onboard.js [--full] [--root <dir>]`（regex 以 `$` 收尾），`:98` 斷言 `full()` 的鍵剛好八個：用法行與 `full()` 都不改。
- 鄰居 session 正在改 `lib/situation.js`、`tests/situation-precedents.test.js`、`skills/fankeel-design/direction.md`、`docs/01-guide/design.md`（index 第 13 行）：不碰。
- `docs/90-agent/todo/*.md` 只透過 `scripts/todo.js` 改，不手改。
- commit 由 controller 跑 `node scripts/commit.js <commit 檔>`（`scripts/commit.js:4-7`：路徑一行一個、空行、訊息）；implementer 不跑 `git`。commit 檔放 `F:/ymlab/fankeel/.fankeel/build/task-20261127T172551/scratch/`。
- CJK 直接寫進工具輸入，不跳脫。

## Risks

- `scripts/task.js:716-718` 的註解說「`--claude-dir` moves the badge and nothing else」，那是 `data.configDir` 的理由；本組只改 :680 的 holder 查找，:719 的 `configDir: live.liveConfigDir()` 不動 — Task 1 — 改完後 `rg -n "liveConfigDir" scripts/task.js` 應仍有 :719 那一處。
- 其他測試檔也呼叫 `start --todo`（`tests/task-upstream.test.js`、`tests/upstream.test.js`、`tests/measure-tier.test.js`、`tests/task-todo.test.js`、`tests/task-todo-drop.test.js`），若有人給的 `--claude-dir` 與 `CLAUDE_CONFIG_DIR` 不同，拒絕行為會變 — Task 1 — 動手前 `rg -n "claude-dir" tests/task-upstream.test.js tests/upstream.test.js tests/measure-tier.test.js tests/task-todo.test.js tests/task-todo-drop.test.js` 看一遍，最後 parent 的 `suite.js --fast` 把關。
- `requireSession`（`scripts/task.js:290-307`）用 `live.liveConfigDir()` 確認本 session 在跑；新測試把 CLAUDE_CONFIG_DIR 指到別處時，那裡也要有 A 的存活檔，否則 start 在 holder 檢查之前就失敗、測試假紅 — Task 1 — 測試的 `elsewhere` 目錄裡寫 A 的存活檔，不寫 B 的。
- `git branch --list` 對在別的 worktree 被 checkout 的分支會加 `+ ` 前綴 — Task 1 — 斷言用 `--format=%(refname:short)`。
- `tests/onboard-cli.test.js:126-133` 把整個輸出逐行切開比對八個 `pass`；若它的 fixture 有含 lint 的 package.json，新印的候選行會讓它變紅 — Task 2 — 動手前讀 `tests/onboard-cli.test.js` 的 `project()`，確認 fixture 沒有 package.json；有的話把這件寫進 notes，不改那個檔（不在本組 owns）。
- `lib/onboard.js` 新 require `lib/registry.js`；`lib/registry.js` 不 require onboard 或 suite（已 grep），沒有循環 — Task 2 — none。
- `npm run <name>` 在 Windows 要經過 shell 找 `npm.cmd`；`lib/suite.js:459` 的 `runTaskEntry` 透過 `--task-run` 以 shell 跑，fixture 的 script 是 `node --version` — Task 2 — 第二個測試若報 `npm` 找不到，先在同一個殼裡跑 `npm --version` 確認 PATH。
- `skills/fankeel-init/SKILL.md` 現在 14427 位元組，`tests/skill-size.test.js:27` 的 cap 是 14500；`tests/todo-gap-wording-c.test.js:28` 讀第 182 行、`tests/todo-skill-wording-b.test.js:22` 讀第 176-190 行 — Task 3 — 兩行換兩行，改後 14498 位元組；step 5 跑這三個測試。
- `tests/init-ci.test.js:26-39` 斷言 scout 的 `--collect-only` line left out、which this scout never writes 與 SKILL 的 only after the user approves it、nightly.yml 兩句 — Task 3 — 新文字保留這些原字，step 5 跑它。
- Python 的 ruff、mypy：init-5 說第一版要不要列「找到設定、指令請填」由 design 定，本輪 design 沒涵蓋；本組只讀 package.json，不列 Python — Task 2 — 寫進 notes 檔。

## Task 1: start --todo 照 --claude-dir 找 holder，拒絕測試有 --force 對照組

**Files:**
- Modify: `scripts/task.js:675-691` — holder 查找改傳 `claudeDir(opts)`，註解補一句
- Read: `lib/todoholders.js` — `todoHolders(root, selfId, configDir)`（:10）：`configDir` 只在鄰居紀錄沒有 `configDir` 時當後備（:25）
- Read: `lib/live.js` — `liveConfigDir()`（:28）、`runningSessions`（:95）讀任何 `.json` 存活檔
- Read: `lib/registry.js` — `readSession`、`todosOf`
- Test: `tests/task-todo-holders.test.js`

**Interfaces:**
- Consumes: `claudeDir(opts) → string|null`（`scripts/task.js:119`）；`todoHolders(root, selfId, configDir) → { [todoId]: { sessionId, task, handoff } }`（`lib/todoholders.js:10`）
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 寫會失敗的測試。在 `tests/task-todo-holders.test.js`，把 `start()` 換成多收一個 `env` 參數的版本：

   In `tests/task-todo-holders.test.js`, replace the whole `function start(w, todo, extra, session) { … }` with:

   ```js
   function start(w, todo, extra, session, env) {
     const args = [SCRIPT, 'start', '--task', 'mine', '--route', 'build,land', '--session', session || A,
       '--root', w.root, '--claude-dir', w.cfg, ...extra];
     for (const t of todo) args.push('--todo', t);
     return spawnSync(process.execPath, args, { encoding: 'utf8', cwd: w.root,
       env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: w.cfg }, env || {}) });
   }

   // A git repo with one commit and worktree: 'true', so openWorktree succeeds
   // whenever start gets that far.
   function repo(w) {
     const git = (...a) => execFileSync('git', a, { cwd: w.root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
     git('init', '-q');
     git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '--allow-empty', '-m', 'base');
     fs.writeFileSync(path.join(w.root, '.fankeel', 'profile.json'), JSON.stringify({ worktree: 'true' }));
     return git;
   }
   ```

2. 在 `tests/task-todo-holders.test.js`，把 `test('a refusal opens no worktree', () => { … });` 整段換成下面兩案（拒絕案改用 `repo(w)`，斷言不變；新增 --force 對照組）：

   In `tests/task-todo-holders.test.js`, replace the whole `test('a refusal opens no worktree', …)` block with:

   ```js
   test('a refusal opens no worktree', () => {
     const w = world();
     const git = repo(w);
     neighbour(w, B, { todo: ['t-1'] }, true);
     const r = start(w, ['t-1'], []);
     assert.notEqual(r.status, 0);
     assert.doesNotMatch(git('worktree', 'list'), /worktrees/);
     assert.equal(git('branch', '--list', 'fk/*').trim(), '');
     assert.equal(fs.existsSync(path.join(w.root, '.fankeel', 'worktrees')), false);
     assert.equal(registry.readSession(w.root, A), null);
   });

   // start-1: the control. The same fixture and the same held id with --force
   // does open a worktree, so the refusal above is what kept it closed.
   test('the same held start with --force opens the worktree the refusal kept closed', () => {
     const w = world();
     const git = repo(w);
     neighbour(w, B, { todo: ['t-1'] }, true);
     const r = start(w, ['t-1'], ['--force']);
     assert.equal(r.status, 0, r.stdout + r.stderr);
     assert.match(git('worktree', 'list'), /worktrees[\\/]aaaaaaaa/);
     assert.equal(git('branch', '--list', '--format=%(refname:short)', 'fk/*').trim(), 'fk/aaaaaaaa');
     assert.equal(fs.existsSync(path.join(w.root, '.fankeel', 'worktrees', 'aaaaaaaa')), true);
     assert.equal(registry.readSession(w.root, A).worktree.branch, 'fk/aaaaaaaa');
   });
   ```

3. 在 `tests/task-todo-holders.test.js` 檔尾加 task-6 的案例：

   In `tests/task-todo-holders.test.js`, append at the end:

   ```js
   // task-6: --claude-dir names where a neighbour that recorded no configDir
   // runs. CLAUDE_CONFIG_DIR points elsewhere — A is alive there too, so
   // requireSession passes, and B is not — and the refusal still finds B.
   test('--claude-dir, not CLAUDE_CONFIG_DIR, is where a neighbour with no configDir is looked for', () => {
     const w = world();
     const elsewhere = path.join(w.root, 'cfg-env');
     fs.mkdirSync(path.join(elsewhere, 'sessions'), { recursive: true });
     fs.writeFileSync(path.join(elsewhere, 'sessions', A + '.json'), JSON.stringify({ sessionId: A, pid: process.pid }));
     neighbour(w, B, { todo: ['t-1'], configDir: undefined }, true);
     const r = start(w, ['t-1'], [], A, { CLAUDE_CONFIG_DIR: elsewhere });
     assert.notEqual(r.status, 0, r.stdout + r.stderr);
     assert.match(r.stdout + r.stderr, /refused: t-1 held by live session bbbbbbbb \(other work\)/);
     assert.equal(registry.readSession(w.root, A), null);
   });
   ```

4. 跑測試，看它失敗：

   ```sh
   cd F:/ymlab/fankeel && node --test --require ./tests/subprocess-timeout.js tests/task-todo-holders.test.js
   ```

   最後一案要紅（start 成功，`status` 是 0）；--force 對照組要綠。再做 start-1 的完成條件檢查：暫時把 --force 案例裡 `repo(w)` 寫的 profile 改成 `{ worktree: 'false' }`（只在該案呼叫 `repo(w)` 之後再寫一次 `fs.writeFileSync(path.join(w.root, '.fankeel', 'profile.json'), JSON.stringify({ worktree: 'false' }))`），跑一次看 --force 案例變紅，然後把那一行拿掉。

5. 寫實作。在 `scripts/task.js` 的 holder 查找，把

   ```text
           const held = require('../lib/todoholders.js').todoHolders(root, id, live.liveConfigDir());
   ```

   換成：

   In `scripts/task.js`, inside `if (opts.todo && opts.todo.length && opts.force !== true) {`, replace the `const held = …` line with:

   ```js
           // task-6: a neighbour whose entry names no configDir is looked for
           // under the config dir this command was given — --claude-dir, else
           // the environment's (claudeDir) — not CLAUDE_CONFIG_DIR alone, or a
           // --claude-dir run never sees the session that holds the id.
           const held = require('../lib/todoholders.js').todoHolders(root, id, claudeDir(opts));
   ```

6. 再跑一次，全部要綠：

   ```sh
   cd F:/ymlab/fankeel && node --test --require ./tests/subprocess-timeout.js tests/task-todo-holders.test.js
   ```

7. 寫 commit 檔 `F:/ymlab/fankeel/.fankeel/build/task-20261127T172551/scratch/commit-i1.md`，交給 controller 跑 `node F:/ymlab/fankeel/scripts/commit.js <那個檔>`：

   ```text
   scripts/task.js
   tests/task-todo-holders.test.js

   fix(task): start --todo looks for holders under --claude-dir

   task-6: a neighbour with no configDir was looked for under
   CLAUDE_CONFIG_DIR only. start-1: the refusal test gets a --force
   control that does open the worktree.

   Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
   ```

8. 落地後用這個 commit 的 sha 關掉兩條 TODO：

   ```sh
   cd F:/ymlab/fankeel && node scripts/todo.js done task-6 --sha <Task 1 的 sha> && node scripts/todo.js done start-1 --sha <Task 1 的 sha>
   ```

## Task 2: onboard.js 草擬 task 層，--write-task 只併入 task 一鍵

**Files:**
- Modify: `lib/onboard.js` — 加 `taskCandidates`、`candidateLine`、`writeTask` 與 export
- Modify: `scripts/onboard.js` — 檢查列之後印候選行；加 `--write-task`；檔頭註解補一段
- Read: `lib/json.js` — `readObject(file)`（:13），讀不到或不 parse 回 null
- Read: `lib/registry.js` — `writeAtomic(file, contents)`（:359）、`resolveRoot`（:135）
- Read: `lib/suite.js` — `declared(tree)`（:178）驗 `dir` 存在、`run` 非空
- Read: `tests/onboard-cli.test.js` — :122 的用法行與 :126-133 的逐行比對，本組不改
- Read: `tests/tmp.js`
- Read: `tests/init-skill.test.js` — step 5 一起跑
- Read: `tests/init-auto-mode.test.js` — step 5 一起跑
- Read: `tests/inflight-text.test.js` — step 5 一起跑
- Read: `tests/rejected.test.js` — step 5 一起跑
- Test: `tests/onboard.test.js`

**Interfaces:**
- Consumes: `readObject(file) → object|null`（`lib/json.js:13`）；`registry.writeAtomic(file, contents)`（`lib/registry.js:359`）
- Produces: `lib/onboard.js` 的 `taskCandidates(root) → Array<{ dir: string, run: string, at: string }>`（`dir` 是 `.` 或第一層子目錄名，`run` 是 `npm run <name>`，`at` 是 `<rel>/package.json:<line>`，正斜線；`.fankeel/suite.json` 已有非空 `task` 時回 `[]`）；`candidateLine(c) → 'suite task <dir> — <run> — <at>'`；`writeTask(root) → { ok: boolean, text: string }`。`scripts/onboard.js --root <dir> --write-task` 印 `suite task: wrote <n> entries to .fankeel/suite.json; no other key changed`，結束碼 0；沒得寫時印 `suite task: nothing to write — …`，結束碼 1

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 寫會失敗的測試。在 `tests/onboard.test.js` 檔尾加入：

   In `tests/onboard.test.js`, append at the end:

   ```js
   // init-5: onboard.js drafts the task tier from a project's own lint,
   // typecheck and check:* scripts; --write-task merges only the task key.
   const { spawnSync } = require('node:child_process');
   const cli = require('../scripts/onboard.js');
   const SUITE = path.join(__dirname, '..', 'scripts', 'suite.js');

   const PKG = ['{',
     '  "name": "fixture-frontend",',
     '  "private": true,',
     '  "scripts": {',
     '    "dev": "node --version",',
     '    "build": "node --version",',
     '    "test": "node --version",',
     '    "lint": "node --version",',
     '    "typecheck": "node --version",',
     '    "check:tokens": "node --version",',
     '    "format": "node --version",',
     '    "check:format": "node --version",',
     '    "lint:fix": "node --version"',
     '  }',
     '}', ''].join('\n');
   const DAILY = ['{',
     '  "clean": false,',
     '  "daily": [',
     '    { "dir": "frontend", "run": "npx vitest run" }',
     '  ]',
     '}', ''].join('\n');
   const draftLines = (text) => text.split('\n').filter((l) => l.startsWith('suite task '));

   test('a frontend with lint, typecheck and check:tokens drafts exactly those three, no test or build', () => {
     const root = project({ 'frontend/package.json': PKG, '.fankeel/suite.json': DAILY });
     assert.deepEqual(draftLines(cli.main(['--root', root]).text), [
       'suite task frontend — npm run lint — frontend/package.json:8',
       'suite task frontend — npm run typecheck — frontend/package.json:9',
       'suite task frontend — npm run check:tokens — frontend/package.json:10',
     ]);
   });

   test('--write-task adds only the task key; --task-baseline then finds a task tier and daily is unchanged', () => {
     const root = project({ 'frontend/package.json': PKG, '.fankeel/suite.json': DAILY, 'plan.md': '# plan\n' });
     const w = cli.main(['--root', root, '--write-task']);
     assert.equal(w.code, 0, w.text);
     assert.equal(w.text, 'suite task: wrote 3 entries to .fankeel/suite.json; no other key changed');
     const after = fs.readFileSync(path.join(root, '.fankeel', 'suite.json'), 'utf8');
     assert.ok(after.startsWith(DAILY.slice(0, DAILY.lastIndexOf('\n  ]') + 4)), after);
     const parsed = JSON.parse(after);
     assert.equal(parsed.clean, false);
     assert.deepEqual(parsed.daily, [{ dir: 'frontend', run: 'npx vitest run' }]);
     assert.deepEqual(parsed.task, [
       { dir: 'frontend', run: 'npm run lint' },
       { dir: 'frontend', run: 'npm run typecheck' },
       { dir: 'frontend', run: 'npm run check:tokens' },
     ]);
     const r = spawnSync(process.execPath, [SUITE, '--task-baseline', '--plan', 'plan.md', '--root', root, '--tree', root],
       { cwd: root, encoding: 'utf8' });
     assert.equal(r.status, 0, r.stdout + r.stderr);
     assert.doesNotMatch(r.stdout, /task-check: no task tier/);
     assert.match(r.stdout, /task-check baseline: 3 entries/);
     assert.deepEqual(draftLines(cli.main(['--root', root]).text), [], 'a non-empty task tier drafts nothing');
   });

   test('a project that already has a task tier drafts none — a fixture and fankeel itself', () => {
     const root = project({ 'frontend/package.json': PKG,
       '.fankeel/suite.json': JSON.stringify({ task: [{ dir: '.', run: 'node --version' }] }) });
     assert.deepEqual(onboard.taskCandidates(root), []);
     assert.deepEqual(onboard.taskCandidates(path.join(__dirname, '..')), []);
     const w = cli.main(['--root', root, '--write-task']);
     assert.equal(w.code, 1);
     assert.match(w.text, /^suite task: nothing to write — /);
   });

   test('a root package.json drafts dir ., an empty task list is filled in place, and no suite.json gets one holding only task', () => {
     const rootPkg = project({ 'package.json': PKG, '.fankeel/suite.json': '{\n  "daily": [],\n  "task": []\n}\n' });
     assert.equal(onboard.candidateLine(onboard.taskCandidates(rootPkg)[0]), 'suite task . — npm run lint — package.json:8');
     assert.equal(cli.main(['--root', rootPkg, '--write-task']).code, 0);
     const filled = fs.readFileSync(path.join(rootPkg, '.fankeel', 'suite.json'), 'utf8');
     assert.ok(filled.startsWith('{\n  "daily": [],\n  "task": [\n'), filled);
     assert.equal(JSON.parse(filled).task.length, 3);
     const bare = project({ 'frontend/package.json': PKG });
     assert.equal(cli.main(['--root', bare, '--write-task']).code, 0);
     assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(path.join(bare, '.fankeel', 'suite.json'), 'utf8'))), ['task']);
   });
   ```

2. 跑測試，看新加的四案失敗（`cli.main` 不認 `--write-task`、`taskCandidates` 不存在；今天第一案印零行）：

   ```sh
   cd F:/ymlab/fankeel && node --test --require ./tests/subprocess-timeout.js tests/onboard.test.js
   ```

3. 寫實作。在 `lib/onboard.js` 的 `const profile = require('./profile.js');` 之後加：

   In `lib/onboard.js`, after `const profile = require('./profile.js');`, add:

   ```js
   const { readObject } = require('./json.js');
   const registry = require('./registry.js');
   ```

4. 在 `lib/onboard.js` 的 `cheap()` 之後、`module.exports` 之前加：

   In `lib/onboard.js`, after `function cheap(…) { … }` and before `module.exports`, add:

   ```js
   // init-5 (docs/90-agent/todo/init-5.md, judgement 2026-11-27
   // constraint-sink-video): the task tier drafted from what the project
   // already runs. <root>/package.json and each first-level <root>/*/package.json;
   // a script named lint or typecheck, or starting check:, and none whose name
   // holds format or fix — test and build are not checks (rejudge :237). A
   // project whose .fankeel/suite.json already holds a non-empty task drafts
   // nothing. Python's ruff and mypy are not read in this version.
   const SUITE_JSON = path.join('.fankeel', 'suite.json');

   function isCheckName(name) {
       return (name === 'lint' || name === 'typecheck' || name.startsWith('check:')) && !/format|fix/.test(name);
   }

   function packageDirs(root) {
       const out = fs.existsSync(path.join(root, 'package.json')) ? ['.'] : [];
       let entries = [];
       try {
           entries = fs.readdirSync(root, { withFileTypes: true });
       } catch (e) {
           return out;
       }
       const dirs = entries.filter((d) => d.isDirectory() && !d.name.startsWith('.') && d.name !== 'node_modules').map((d) => d.name).sort();
       for (const d of dirs) if (fs.existsSync(path.join(root, d, 'package.json'))) out.push(d);
       return out;
   }

   const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

   // The 1-based line of `"<name>":` at or after the "scripts" line; 0 when not found.
   function lineOf(lines, name) {
       const from = Math.max(lines.findIndex((l) => /"scripts"\s*:/.test(l)), 0);
       const re = new RegExp(escapeRe(JSON.stringify(name)) + '\\s*:');
       for (let i = from; i < lines.length; i++) if (re.test(lines[i])) return i + 1;
       return 0;
   }

   function taskCandidates(root) {
       const current = readObject(path.join(root, SUITE_JSON));
       if (current && Array.isArray(current.task) && current.task.length) return [];
       const out = [];
       for (const dir of packageDirs(root)) {
           const rel = dir === '.' ? 'package.json' : dir + '/package.json';
           let text;
           try {
               text = fs.readFileSync(path.join(root, rel), 'utf8');
           } catch (e) {
               continue;
           }
           if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
           let pkg;
           try {
               pkg = JSON.parse(text);
           } catch (e) {
               continue;
           }
           const scripts = pkg && pkg.scripts && typeof pkg.scripts === 'object' ? pkg.scripts : {};
           const lines = text.split(/\r?\n/);
           for (const name of Object.keys(scripts)) {
               if (!isCheckName(name) || typeof scripts[name] !== 'string' || !scripts[name].trim()) continue;
               out.push({ dir, run: 'npm run ' + name, at: rel + ':' + lineOf(lines, name) });
           }
       }
       return out;
   }

   function candidateLine(c) {
       return 'suite task ' + c.dir + ' — ' + c.run + ' — ' + c.at;
   }

   // The approved draft into .fankeel/suite.json, by inserting text: every
   // other key keeps its bytes (init-5 完成條件 2, daily 一字不變). A missing
   // file becomes one holding only task; an empty `"task": []` is filled in
   // place; a file that does not parse, or a task key that is not an empty
   // list, is refused with nothing written.
   function writeTask(root) {
       const entries = taskCandidates(root);
       const nothing = (why) => ({ ok: false, text: 'suite task: nothing to write — ' + why });
       if (!entries.length) return nothing('no lint, typecheck or check:* script, or .fankeel/suite.json already has a task tier');
       const file = path.join(root, SUITE_JSON);
       const items = entries.map((e) => '    { "dir": ' + JSON.stringify(e.dir) + ', "run": ' + JSON.stringify(e.run) + ' }');
       const block = '"task": [\n' + items.join(',\n') + '\n  ]';
       let text = null;
       try {
           text = fs.readFileSync(file, 'utf8');
       } catch (e) {
           if (e.code !== 'ENOENT') return nothing('.fankeel/suite.json could not be read — ' + e.message);
       }
       let next;
       if (text === null) {
           next = '{\n  ' + block + '\n}\n';
       } else {
           let raw;
           try {
               raw = JSON.parse(text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text);
           } catch (e) {
               return nothing('.fankeel/suite.json does not parse');
           }
           if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return nothing('.fankeel/suite.json is not an object');
           const empty = /"task"\s*:\s*\[\s*\]/;
           if (Object.prototype.hasOwnProperty.call(raw, 'task')) {
               if (!empty.test(text)) return nothing('.fankeel/suite.json has a task key that is not an empty list');
               next = text.replace(empty, block);
           } else {
               const end = text.lastIndexOf('}');
               const head = text.slice(0, end).replace(/\s*$/, '');
               next = head + (Object.keys(raw).length ? ',' : '') + '\n  ' + block + '\n' + text.slice(end);
           }
           try {
               JSON.parse(next.charCodeAt(0) === 0xFEFF ? next.slice(1) : next);
           } catch (e) {
               return nothing('the merged .fankeel/suite.json would not parse');
           }
       }
       fs.mkdirSync(path.dirname(file), { recursive: true });
       registry.writeAtomic(file, next);
       return { ok: true, text: 'suite task: wrote ' + entries.length + ' entr' + (entries.length === 1 ? 'y' : 'ies') + ' to .fankeel/suite.json; no other key changed' };
   }
   ```

5. 在 `lib/onboard.js` 把 `module.exports = { cheap, treeChecks, NAMES };` 換成：

   In `lib/onboard.js`, replace the `module.exports` line with:

   ```js
   module.exports = { cheap, treeChecks, NAMES, taskCandidates, candidateLine, writeTask };
   ```

6. 在 `scripts/onboard.js` 的 `main(argv)`，把 `parseArgs` 那一行的 `options` 換成多認 `write-task`（用法行原字不動，`tests/onboard-cli.test.js:122`）：

   In `scripts/onboard.js`, inside `main(argv)`, replace the `({ values } = parseArgs({ … }));` line with:

   ```js
           ({ values } = parseArgs({ args: argv, strict: true, options: { full: { type: 'boolean' }, root: { type: 'string' }, 'write-task': { type: 'boolean' } } }));
   ```

7. 在 `scripts/onboard.js` 的 `main(argv)`，把 `const root = resolveRoot(values.root);` 到 `return { text: lines.join('\n'), … };` 這四行換成：

   In `scripts/onboard.js`, inside `main(argv)`, replace the lines from `const root = resolveRoot(values.root);` through the final `return` with:

   ```js
       const root = resolveRoot(values.root);
       if (values['write-task']) {
           const w = onboard.writeTask(root);
           return { text: w.text, code: w.ok ? 0 : 1 };
       }
       const checks = values.full ? full(root, profile.configDirOf()) : base(root, profile.configDirOf());
       const lines = Object.keys(checks).map((k) => (checks[k].info ? 'info ' : checks[k].pass ? 'pass ' : 'fail ') + LABELS[k] + ' · ' + checks[k].evidence);
       // init-5: the task-tier draft, after the checks and never a fail of its own.
       const drafts = onboard.taskCandidates(root).map(onboard.candidateLine);
       return { text: lines.concat(drafts).join('\n'), code: Object.values(checks).every((c) => c.pass) ? 0 : 1 };
   ```

8. 在 `scripts/onboard.js` 檔頭註解，`// by hand is a question about the project, not a nag.` 那行之後加：

   In `scripts/onboard.js`, after the header comment line `// by hand is a question about the project, not a nag.`, add:

   ```js
   //
   // After the checks, one `suite task <dir> — npm run <name> — <path:line>` per
   // lint, typecheck or check:* script in <root>/package.json or a first-level
   // <root>/*/package.json, none when .fankeel/suite.json already holds a task
   // tier (init-5). `--write-task`, run once the user approves that draft,
   // merges it into .fankeel/suite.json as the `task` key and touches no other.
   ```

9. 再跑一次，全部要綠；再跑 `tests/onboard-cli.test.js` 確認沒被候選行弄紅：

   ```sh
   cd F:/ymlab/fankeel && node --test --require ./tests/subprocess-timeout.js tests/onboard.test.js tests/onboard-cli.test.js
   ```

10. 寫 commit 檔 `F:/ymlab/fankeel/.fankeel/build/task-20261127T172551/scratch/commit-i2.md`，交給 controller 跑 `node F:/ymlab/fankeel/scripts/commit.js <那個檔>`：

    ```text
    lib/onboard.js
    scripts/onboard.js
    tests/onboard.test.js

    feat(onboard): draft the task tier from lint, typecheck and check:*

    init-5: onboard.js lists one suite task line per such script in the
    root or first-level package.json; --write-task merges the approved
    draft as the task key only.

    Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
    ```

## Task 3: init scout 與 init SKILL 帶上 task 草稿

**Files:**
- Modify: `agents/fankeel-init-scout.md:71-74` — `drafts:` 的 suite 那條拆成兩條，多 `suite task …`，草稿形狀多 `"task": [...]`
- Modify: `skills/fankeel-init/SKILL.md:76-77` — 核可後 `suite task` 行經 `--write-task` 寫入，只併入 `task` 一鍵；行數不變、位元組不超過 14500
- Read: `scripts/onboard.js` — Task 2 的候選行與 `--write-task`
- Read: `tests/init-ci.test.js` — :26-39 斷言 scout 與 SKILL 的原字，本組不改
- Read: `tests/skill-size.test.js` — :27 `'fankeel-init': 14500`
- Read: `tests/todo-gap-wording-c.test.js` — :28 讀 SKILL.md 第 182 行
- Read: `tests/todo-skill-wording-b.test.js` — :22 讀 SKILL.md 第 176-190 行
- Read: `tests/worktree-docs.test.js` — :36-42 斷言 scout 的 `the five above`
- Read: `tests/agents.test.js` — :446-456 斷言 scout 的 `## Return`、`drafts:`
- Test: `tests/onboard.test.js`

**Interfaces:**
- Consumes: `candidateLine(c) → 'suite task <dir> — <run> — <at>'`（Task 2 的 Produces）；`scripts/onboard.js --root <dir> --write-task`（Task 2 的 Produces）
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 寫會失敗的測試。在 `tests/onboard.test.js` 檔尾（Task 2 的四案之後）加入：

   In `tests/onboard.test.js`, append at the end:

   ```js
   // init-5 要做 2–3: the scout copies onboard.js's suite task lines into its
   // suite.json draft, and init says what approving them writes.
   test('the init scout drafts suite task lines and init names --write-task', () => {
     const flat = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8').replace(/\s+/g, ' ');
     const scout = flat('agents/fankeel-init-scout.md');
     const init = flat('skills/fankeel-init/SKILL.md');
     assert.match(scout, /`suite task <dir> — npm run <name> — <path:line>` for each such line `onboard\.js` printed/);
     assert.match(scout, /"nightly": \[\.\.\.\], "task": \[\.\.\.\] \}`, which this scout never writes/);
     assert.match(init, /`suite task` lines go in by `node <plugin>\/scripts\/onboard\.js --root <project> --write-task`, the `task` key alone/);
     assert.match(init, /only after the user approves it/);
   });
   ```

2. 跑測試，看新案失敗（兩個檔都還沒有 `suite task`）：

   ```sh
   cd F:/ymlab/fankeel && node --test --require ./tests/subprocess-timeout.js tests/onboard.test.js
   ```

3. 改 scout。在 `agents/fankeel-init-scout.md` 的 `drafts:` 清單，把這四行

   ```text
   - `suite daily|nightly <dir> — <run> — <path:line>` for each `run:` line the
     workflows hold, `nightly` where it names `e2e` or `nightly`, `daily` otherwise,
     a `--collect-only` line left out; then the same lines as one `.fankeel/suite.json`
     draft, `{ "daily": [{ "dir", "run" }], "nightly": [...] }`, which this scout never writes;
   ```

   換成：

   In `agents/fankeel-init-scout.md`, under `drafts:`, replace the `suite daily|nightly` bullet (four lines) with:

   ```md
   - `suite daily|nightly <dir> — <run> — <path:line>` for each `run:` line the
     workflows hold, `nightly` where it names `e2e` or `nightly`, `daily` otherwise,
     a `--collect-only` line left out;
   - `suite task <dir> — npm run <name> — <path:line>` for each such line `onboard.js`
     printed, copied as printed; then every `suite` line as one `.fankeel/suite.json`
     draft, `{ "daily": [{ "dir", "run" }], "nightly": [...], "task": [...] }`, which this scout never writes;
   ```

4. 改 init SKILL。在 `skills/fankeel-init/SKILL.md` 步驟 1，把這兩行

   ```text
   Where the scout drafted `suite` lines, show its `.fankeel/suite.json` draft and
   write `<project>/.fankeel/suite.json` only after the user approves it, as approved. For a `nightly` tier, name
   ```

   換成下面兩行（行數不變，第 182 行與第 176-190 行的測試才不會說 line moved；整檔 14498 位元組，cap 14500）：

   In `skills/fankeel-init/SKILL.md`, in step 1, replace the two lines starting `Where the scout drafted` with:

   ```md
   Where the scout drafted `suite` lines, show its draft and write
   `.fankeel/suite.json` only after the user approves it; `suite task` lines go in by `node <plugin>/scripts/onboard.js --root <project> --write-task`, the `task` key alone. For a `nightly` tier, name
   ```

   其後兩行（`<plugin>/assets/ci/nightly.yml` 與 `fankeel never writes it into a project.`）原字不動。

5. 跑本組的測試與斷言這兩個檔原字的測試，全部要綠；再量位元組：

   ```sh
   cd F:/ymlab/fankeel && node --test --require ./tests/subprocess-timeout.js tests/onboard.test.js tests/init-ci.test.js tests/agents.test.js tests/worktree-docs.test.js tests/skill-size.test.js tests/todo-gap-wording-c.test.js tests/todo-skill-wording-b.test.js tests/init-skill.test.js tests/init-auto-mode.test.js tests/inflight-text.test.js tests/rejected.test.js && node scripts/input-check.js --skills | grep fankeel-init
   ```

   `skill-size` 紅就是第 4 步多打了字：對照上面的兩行逐字改回，不要動 `tests/skill-size.test.js`（不在本組 owns）。

6. 寫 commit 檔 `F:/ymlab/fankeel/.fankeel/build/task-20261127T172551/scratch/commit-i3.md`，交給 controller 跑 `node F:/ymlab/fankeel/scripts/commit.js <那個檔>`：

   ```text
   agents/fankeel-init-scout.md
   skills/fankeel-init/SKILL.md
   tests/onboard.test.js

   docs(init): the scout drafts suite task lines, init writes them by --write-task

   init-5: the scout copies onboard.js's suite task lines into its
   suite.json draft; init's step 1 says an approved draft goes in through
   onboard.js --write-task, the task key alone.

   Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
   ```

7. init-5 這時不關：完成條件 4 要在落地、`plugin update` 之後由使用者在 Trovara 重跑 `/fankeel-init`（見 Coverage 與 notes 檔），build 期間做不到。

## Coverage

| promise | task |
|---|---|
| start-1 完成條件：該測試檔跑過；把 --force 案例的開 worktree 拿掉，測試會變紅。 | Task 1（step 2 的 --force 對照組，step 4 暫改 `worktree: 'false'` 驗紅） |
| task-6 完成條件：新測試在 --claude-dir 不同於 CLAUDE_CONFIG_DIR 時，start --todo 對在做的 id 拒絕；修前紅、修後綠。 | Task 1（step 3 測試、step 5 修） |
| init-5 完成條件 1：暫存專案 frontend/package.json 有 lint、typecheck、check:tokens、test、build，.fankeel/suite.json 只有 daily → onboard.js 剛好印三行 `suite task frontend — …`，沒有 test 與 build。今天印零行。 | Task 2（第一個測試） |
| init-5 完成條件 2：同一專案核可寫入後，`suite.js --task-baseline` 不再印 `task-check: no task tier`，原有 daily 一字不變。 | Task 2（第二個測試；「核可寫入」是 `--write-task`） |
| init-5 完成條件 3：已有非空 task 的專案（fankeel 自己）印零行候選。 | Task 2（第三個測試） |
| init-5 要做 2：agents/fankeel-init-scout.md:71-74：drafts 多一種 `suite task …`，照抄 onboard.js 的行；草稿形狀多 "task": [...]。 | Task 3（step 3） |
| init-5 要做 3：skills/fankeel-init/SKILL.md:76-77：有 task 草稿時一句話說核可後會怎樣；.fankeel/suite.json 已存在時只併入 task 一鍵，其他鍵不動。 | Task 3（step 4） |
| init-5 要做 4：使用者文件補一段（docs/01-guide/development.md:40-47 是 suite 段落） | struck — `docs/01-guide/development.md` 歸 A 組 owns；落地後的後續，見 notes 第 1 條 |
| init-5 完成條件 4：真實驗收：Trovara 重跑 init，草稿含 npm run lint、npm run typecheck、npm run check:tokens；核可後 Trovara 下一個 build 任務的紀錄有 task 檢查判定，同時補上 11-16 的條件 7。 | struck — 落地且 `plugin update` 後才跑得到新的 scout，Trovara 的下一個 build 任務也不在本 build 裡；init-5 留著開，步驟見 notes 第 2 條 |
| init-5：Python 的 ruff、mypy 第一版要不要列成「找到設定、指令請填」由 design 定 | struck — 本輪 design 沒涵蓋，第一版只讀 package.json；見 notes |
| design.md `## 做法` 表與 proves it done（Pane、任務卡、mockup.md） | struck — 歸 A、B、D 組，非本組 |
| init-5:52 影片 O_zcc6Xl12g 落地時記進 seen | struck — land 做（`seen.js` 記一筆），列在收工清單 |
| init-5:13 補 11-16 紀錄的條件 7 | struck — 要等 Trovara 下一個 build 任務（完成條件 4），同上一列留給後續 |
