---
status: design-intent
last_verified: 2026-11-16
---

# 交棒任務在 profile 下自己走完 land — A 組（land）Implementation Plan

**Goal:** land 鎖蓋到主線測完才放（`land.js release`），被鎖時印照打就能等的一行，`land.js clean` 在交棒中先自證成果已在主線上再動手。
**Architecture:** `lib/landlog.js` 的 `STEPS` 多一個 `'test'`，`land.js release` 在主 checkout 跑測試、寫 land-log 的 `test` 行、綠才放 `.fankeel/land.lock`；`scripts/version.js` 升版不再放鎖。`land.js clean` 在 `awayInForce(data)` 且有 worktree 時檢查 merge done、分支在主線、主線上有合併後的綠 `test` 行、worktree 乾淨四項，任一不成立就排進收工清單、什麼都不動。
**Tech Stack:** Node.js `>=22.13`（package.json `engines`），`node:test`，`git`；沒有任何 npm 相依。
**Spec:** [../../../.fankeel/build/task-20261116T080406/design.md](../../../.fankeel/build/task-20261116T080406/design.md)
**Planned at:** 5f8b4397f

索引：[2026-11-16-handover-land-index.md](2026-11-16-handover-land-index.md)，本檔是 `A land` 列。

## Global Constraints

- `node <plugin>/scripts/map.js` @ 5f8b4397f：2688 markdown files, 6 planned；plan bucket 是 `docs/90-agent/plans`（`.fankeel/map.md` filing）。
- 本專案根目錄沒有 `CLAUDE.md`；約定取自 `CONTRIBUTING.md:36-41` 與現有原始碼：不加相依（"no new dependency"）、不在 `hooks/` 加新檔。
- `package.json`：`"engines": { "node": ">=22.13" }`；`"test": "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js"`；`"test:fast"` 多 `--test-skip-pattern=@slow`。會跑 git 的測試名稱結尾加 ` @slow`（`tests/land.test.js:55` 起的慣例）。
- `tests/subprocess-timeout.js:12`：沒指定 timeout 的 `execFileSync`/`spawnSync` 一律 120000 ms。
- 測試的暫存目錄只從 `tests/tmp.js` 取（`tmp('<prefix>')`），不用系統 temp 直接建。
- 縮排：`scripts/*.js`、`lib/*.js`、`tests/land*.test.js` 四個空格；`tests/suite.test.js` 兩個空格（新的 `tests/suite-tree-main.test.js` 跟它一樣用兩格）。`'use strict';` 開頭，CommonJS `require`。
- commit 主旨用 conventional 前綴（`feat:`、`fix:`、`test:`、`docs:`、`chore:`，見 `git log`）；升版不是本組任務（索引最後一行）。
- 不動 `tests/land.test.js:111` 與 `:123` 的全等斷言：非交棒的 clean 輸出不變。
- 測試裡跑測試命令一律用 `--command "node -e 0"` 這類快命令，紅的用 `node -e "process.exit(1)"`。
- `scripts/suite.js:533`：有自己 worktree 的紀錄給 `--tree` 會被拒（`tests/suite.test.js:248` 釘住），所以合併後的綠燈事實是 land-log 的 `test` 行，不是 `suite.json`。
- `lib/landlog.js:98` `dropLock(root, sessionId)` 只在持有者是自己時刪鎖；`takeLock` 對活著的鄰座回 `{ ok: false, holder: { session, task, stage } }`。
- 本組從別組只取 `awayInForce(data) → boolean`（`lib/guard.js:971`，已匯出；索引 `## 共用介面` 第一列）。B 組會改 `lib/guard.js`，但不改這個函式的行為。

## Risks

- `lib/landlog.js` 的 `state()` 規則是「第一個 done 為準」；`test` 照這規則，先紅後綠時會一直讀到紅 — Task 1 — 先寫 `tests/landlog.test.js` 的「latest test run stands」測試，再改 `state()` 對 `test` 用最新一行。
- `resume` 逐一走 `landlog.STEPS` 並呼叫 `NEXT[step]`，`STEPS` 多了 `'test'` 卻沒有 `NEXT.test` 會丟例外，而且 `tests/land.test.js:216-227` 與 `tests/landlog.test.js` 的 `next: none` 會變 — Task 1 — 同一個任務補 `NEXT.test`、`shown` 的 test 分支，並重釘那兩處。
- `version.js` 不再放鎖後，`tests/landlog.test.js` 兩條「bump 後 `readLock` 為 null」以及「沒有 `--session` 靠鎖找 session」那條的 `0.3.0` 會變成被拒 — Task 1 — 重釘成「鎖仍在，`release` 之後才放」。
- `release` 自己跑測試，不經 `scripts/suite.js` 的機器鎖（`withLock` 沒匯出）；兩個 session 同時在主線跑全套會互相拖慢 — Task 1 — 不處理，`release` 只在拿著 land 鎖時才有合併可放，同一時間只會有一個。
- 沒有 worktree 的任務走 `merge --branch`（`mergeBranch`），它拿鎖但不寫 land-log 的 merge，所以 `release` 對它回 `no merge done` — Task 2 — 這種任務靠 clean 成功時的那次放鎖；Task 2 的 `main()` 對 code 0 的 clean 一律 `dropLock`，含 "no worktree — nothing to clean"。
- 主 checkout 的路徑比對：git 在 Windows 印 `F:/…`，macOS 的 tmp 是 `/private/var/…` — Task 2 — (c) 兩邊都用 `mainCheckout()` 的結果再 `path.resolve`，測試用 `fs.realpathSync` 或 regex 比，不拿 `tmp()` 原字串比。
- 交棒中真的跑 clean 要先過 B 組的 guard 放行；本組測試直接呼叫 `land.main`，不經 hook — Task 2 — hook 那一段由 B 組的 `tests/guard-preanswer.test.js` 證，不在本組範圍。

## Task 1: 定性測試、land-log 的 `test` 行、`land.js release`、版本不放鎖、等待行

**Files:**
- Modify: `scripts/land.js` — 等待行取代 :128/:185 的 "— not waiting"；新 `release` 動詞（:327 白名單、`USAGE`、`--command`）；`resume` 認 `test` 步
- Modify: `scripts/version.js` — 刪掉 :229 的 `landlog.dropLock`
- Modify: `lib/landlog.js` — `STEPS` 加 `'test'`；`state()` 對 `test` 取最新一行；匯出 `entries`；檔頭註解
- Read: `scripts/suite.js` — :533 對有 worktree 的紀錄拒絕 `--tree`，`main` 匯出於 :604
- Read: `lib/suite.js` — `runSuite`（:284）、`runDeclared`（:345）、`declared`（:167）、`testCommand`（:149）、`readRecord`（:549）
- Read: `lib/guard.js` — `worktreeOf`（已被 `scripts/land.js:29` 引用）
- Read: `lib/registry.js` — `readSession`、`writeSession`
- Read: `tests/suite.test.js` — :248 的同類拒絕測試，fixture 寫法照抄
- Read: `tests/tmp.js` — 新測試的暫存目錄 `tmp(prefix)`
- Read: `scripts/task.js` — 測試以子程序 `task.js start` 開兩個 session（A、B）
- Test: `tests/suite-tree-main.test.js`
- Test: `tests/land-release.test.js`
- Test: `tests/land.test.js`
- Test: `tests/landlog.test.js`

**Interfaces:**
- Consumes: `suite.runSuite(projectRoot, command) → { sha, ok, pass, fail, … }`、`suite.runDeclared(tree, 'daily', entries)`、`suite.declared(tree)`、`suite.testCommand(projectRoot)`（`lib/suite.js`，既有）
- Produces: `node <plugin>/scripts/land.js release --session <id> [--root <dir>] [--command "<cmd>"]` — 綠印 `land.js: released land.lock — suite green at <sha8> in <main>` exit 0；紅印 `land.js: suite red at <sha8> in <main> — land.lock kept; fix it on main, or task.js stuck` exit 1；沒有 merge done 印 `land.js: no merge done in the land-log — nothing to release` exit 1
- Produces: land-log 一行 `{"step":"test","phase":"done","at":"<iso>","data":{"sha":"<40 hex>","tree":"<主 checkout 絕對路徑>","ok":<bool>,"pass":<n|null>,"fail":<n|null>}}`；`landlog.STEPS` 含 `'test'`；`landlog.entries(file) → row[]`（新匯出）；`landlog.state(file).test` 是最新的那一行
- Produces: 被鎖時 `land.js: <id8> (<task>, <stage>) holds .fankeel/land.lock — wait: node <plugin>/scripts/wait.js --for <id8> --session <id>, then run the same land.js merge again`，exit 1；`scripts/version.js` 升版不放鎖

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:494)

1. **Write the qualifying test.** 新檔 `tests/suite-tree-main.test.js`，它今天就會過——過了正是結論：

   In `tests/suite-tree-main.test.js` (new file), write:

   ```js
   'use strict';
   // The qualifying test of docs/90-agent/plans/2026-11-16-handover-land-a-land.md
   // Task 1 (design.md `unverified:`): can `suite.js --tree <the main checkout>`
   // record a green run on the merged main for a task that has its own worktree?
   // It cannot: scripts/suite.js refuses --tree for such an entry and writes no
   // suite.json. That is why `land.js release` runs the merged main's tests itself
   // and writes the land-log `test` line that `land.js clean` reads while away.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync } = require('node:child_process');
   const tmp = require('./tmp.js');

   // main() takes the machine lock; a scratch one keeps this file off the real one.
   process.env.FANKEEL_SUITE_LOCK = path.join(tmp('fankeel-suitelock-'), 'suite.lock');
   delete process.env.FANKEEL_SUITE_HELD;
   const suite = require('../lib/suite.js');
   const registry = require('../lib/registry.js');
   const { main } = require('../scripts/suite.js');

   const git = (dir, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();
   const ID = 'abcdef0123';

   test('suite.js --tree <the main checkout> is refused for an entry with its own worktree and writes no suite.json @slow', () => {
     const dir = tmp('fankeel-suite-tree-main-');
     git(dir, ['init', '-q']);
     fs.mkdirSync(path.join(dir, '.fankeel'));
     fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'build/\n');
     fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'node -e 0' } }));
     git(dir, ['add', '.']);
     git(dir, ['commit', '-qm', 'a']);
     const rel = '.fankeel/worktrees/abcdef01';
     git(dir, ['worktree', 'add', '-q', '-b', 'fk/abcdef01', path.join(dir, rel)]);
     const data = { task: 't', stage: 'land', active: true, started: '2026-11-16T08:04:06.000Z', worktree: { path: rel, branch: 'fk/abcdef01' } };
     registry.writeSession(dir, ID, data);
     const mainTree = git(dir, ['rev-parse', '--show-toplevel']);
     const r = main(['--session', ID, '--root', dir, '--tree', mainTree, '--command', 'node -e 0']);
     assert.equal(r.ok, false);
     assert.match(r.text, /has its own worktree/);
     assert.equal(suite.readRecord(dir, data), null);
   });
   ```

2. **Run it.** 它過（拒絕與不寫紀錄都成立），所以照 design 的 `unverified:` 走 land-log `test` 行：

   ```sh
   node --test tests/suite-tree-main.test.js
   ```

3. **Write the failing landlog tests.** 在 `tests/landlog.test.js` 的 `a null file is a task with no directory` 測試之後加一條；並重釘兩條 e2e 測試（版本不再放鎖）：

   In `tests/landlog.test.js`, after the test `'a null file is a task with no directory: nothing written, no steps'`, add:

   ```js
   // profile-priority §3: the merged main's test run is a land-log step of its own.
   test('a test line is kept, and the latest test run stands where the first done of any other step does', () => {
       const file = path.join(tmp('fankeel-landlog-'), 'land-log.jsonl');
       assert.ok(landlog.STEPS.includes('test'));
       landlog.done(file, 'test', { sha: 's1', tree: '/m', ok: false, pass: 1, fail: 1 });
       landlog.done(file, 'test', { sha: 's2', tree: '/m', ok: true, pass: 2, fail: 0 });
       assert.deepEqual(landlog.entries(file).map((r) => r.step + ' ' + r.data.sha), ['test s1', 'test s2']);
       assert.deepEqual(landlog.state(file).test, { phase: 'done', data: { sha: 's2', tree: '/m', ok: true, pass: 2, fail: 0 } });
   });
   ```

   In `tests/landlog.test.js`, in the test `'interrupted after merge and version, …'`, replace the line right after `const bumped = …` / `assert.equal(bumped.code, 0, bumped.text);` — `assert.equal(landlog.readLock(dir), null);` — with:

   ```js
       // profile-priority §3: the bump no longer drops the land lock; land.js release does.
       assert.equal(landlog.readLock(dir).session, A);
   ```

   In `tests/landlog.test.js`, at the end of the same test, replace `assert.equal(land.main(['resume', '--session', A, '--root', dir]).text.split('\n').pop(), 'next: none');` with:

   ```js
       assert.match(land.main(['resume', '--session', A, '--root', dir]).text.split('\n').pop(),
           /^next: node \S+\/land\.js release --session aaaaaaaa-1111-2222-3333-444444444444$/);
       assert.equal(land.main(['release', '--session', A, '--root', dir, '--command', 'node -e 0']).code, 0);
       assert.equal(landlog.readLock(dir), null);
       assert.equal(land.main(['resume', '--session', A, '--root', dir]).text.split('\n').pop(), 'next: none');
   ```

   In `tests/landlog.test.js`, in the test `'version.js with no --session finds the landing session by its lock, …'`, replace the body after `assert.equal(version.main(['0.2.0'], dir).code, 0);` with:

   ```js
       assert.equal(landlog.readLock(dir).session, A);
       assert.deepEqual(landlog.state(landlog.fileFor(dir, registry.readSession(dir, A))).version,
           { phase: 'done', data: { from: '0.1.0', to: '0.2.0' } });
       // The lock still names A until release, so a second bump is A's and is refused.
       const held = version.main(['0.3.0'], dir);
       assert.equal(held.code, 1);
       assert.equal(held.text, 'fankeel version — the land-log has version done at 0.1.0 -> 0.2.0; 0.3.0 not set.');
       assert.equal(land.main(['release', '--session', A, '--root', dir, '--command', 'node -e 0']).code, 0);
       assert.equal(landlog.readLock(dir), null);
       assert.equal(version.main(['0.3.0'], dir).code, 0);
   });
   ```

4. **Write the failing release tests.** 新檔：

   In `tests/land-release.test.js` (new file), write:

   ```js
   'use strict';

   // docs/90-agent/judgements/2026-11-16-handover-profile-priority.md §3: the land
   // lock covers the land up to a green suite on the merged main. `land.js release`
   // runs it in the main checkout, logs a land-log `test` line, and only a green run
   // drops the lock. tests/suite-tree-main.test.js says why it is not suite.json.

   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync } = require('node:child_process');
   const tmp = require('./tmp.js');

   const CFG = tmp('fankeel-land-release-cfg-');
   process.env.CLAUDE_CONFIG_DIR = CFG;
   const land = require('../scripts/land.js');
   const landlog = require('../lib/landlog.js');
   const registry = require('../lib/registry.js');
   const version = require('../scripts/version.js');

   const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
   const A = 'aaaaaaaa-1111-2222-3333-444444444444';
   const B = 'bbbbbbbb-1111-2222-3333-444444444444';
   const git = (dir, ...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();

   // A repository whose profile opens a worktree, a bounded task started in it, one commit in the worktree.
   function started() {
       const dir = tmp('fankeel-land-release-');
       git(dir, 'init', '-q');
       git(dir, 'config', 'user.email', 'test@example.invalid');
       git(dir, 'config', 'user.name', 'test');
       git(dir, 'config', 'commit.gpgsign', 'false');
       fs.writeFileSync(path.join(dir, 'a.txt'), 'one\ntwo\nthree\n');
       fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
       fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'sessions/\nworktrees/\nstation.bat\nstation.sh\nbuild/\n');
       fs.writeFileSync(path.join(dir, '.fankeel', 'profile.json'), JSON.stringify({ worktree: 'true' }) + '\n');
       git(dir, 'add', '-A');
       git(dir, 'commit', '-qm', 'base');
       execFileSync(process.execPath, [TASK, 'start', '--session', A, '--task', 'ship it', '--class', 'bounded', '--root', dir, '--claude-dir', CFG],
           { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: CFG }) });
       const wt = path.join(dir, '.fankeel', 'worktrees', 'aaaaaaaa');
       fs.writeFileSync(path.join(wt, 'a.txt'), 'one\ntwo\nTHREE\n');
       git(wt, 'commit', '-qam', 'feat: in the worktree');
       return { dir, wt };
   }

   const merge = (dir) => land.main(['merge', '--session', A, '--root', dir]);
   const release = (dir, cmd) => land.main(['release', '--session', A, '--root', dir].concat(cmd === undefined ? [] : ['--command', cmd]));
   const logOf = (dir) => landlog.fileFor(dir, registry.readSession(dir, A));
   const testRows = (dir) => landlog.entries(logOf(dir)).filter((r) => r.step === 'test');

   test('release with no merge done in the land-log refuses and logs nothing @slow', () => {
       const { dir } = started();
       assert.deepEqual(release(dir, 'node -e 0'), { text: 'land.js: no merge done in the land-log — nothing to release', code: 1 });
       assert.deepEqual(testRows(dir), []);
   });

   test('a green run on the merged main logs a test line at its sha and tree, and drops the land lock @slow', () => {
       const { dir } = started();
       assert.equal(merge(dir).code, 0);
       assert.equal(landlog.readLock(dir).session, A);
       const head = git(dir, 'rev-parse', 'HEAD');
       const res = release(dir, 'node -e 0');
       assert.equal(res.code, 0, res.text);
       assert.match(res.text, new RegExp('^land\\.js: released land\\.lock — suite green at ' + head.slice(0, 8) + ' in \\S.*$'));
       assert.equal(landlog.readLock(dir), null);
       const rows = testRows(dir);
       assert.equal(rows.length, 1);
       assert.equal(rows[0].phase, 'done');
       assert.equal(rows[0].data.sha, head);
       assert.equal(rows[0].data.ok, true);
       assert.ok(path.isAbsolute(rows[0].data.tree), rows[0].data.tree);
       assert.equal(fs.realpathSync(rows[0].data.tree), fs.realpathSync(dir));
   });

   test('a red run keeps the lock and logs ok false; the later green run is the one state() reports @slow', () => {
       const { dir } = started();
       assert.equal(merge(dir).code, 0);
       const head = git(dir, 'rev-parse', 'HEAD');
       const red = release(dir, 'node -e "process.exit(1)"');
       assert.equal(red.code, 1);
       assert.match(red.text, new RegExp('^land\\.js: suite red at ' + head.slice(0, 8) + ' in \\S.* — land\\.lock kept; fix it on main, or task\\.js stuck$'));
       assert.equal(landlog.readLock(dir).session, A);
       assert.equal(testRows(dir)[0].data.ok, false);
       assert.equal(landlog.state(logOf(dir)).test.data.ok, false);
       assert.equal(release(dir, 'node -e 0').code, 0);
       assert.equal(landlog.state(logOf(dir)).test.data.ok, true);
       assert.equal(landlog.readLock(dir), null);
   });

   test('with no --command release runs package.json\'s test, and with none to run it refuses and keeps the lock @slow', () => {
       const { dir } = started();
       assert.equal(merge(dir).code, 0);
       const none = release(dir);
       assert.equal(none.code, 1);
       assert.match(none.text, /^land\.js: no test command in \S.* — pass --command "<cmd>" — land\.lock kept$/);
       assert.equal(landlog.readLock(dir).session, A);
       fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'node -e 0' } }));
       const res = release(dir);
       assert.equal(res.code, 0, res.text);
       assert.equal(landlog.readLock(dir), null);
   });

   test('release is a verb of its own: no --session, or a bare --command, prints usage naming it', () => {
       const bare = land.main(['release']);
       assert.equal(bare.code, 2);
       assert.match(bare.text, /\|release \[--command "<cmd>"\]\|/);
       assert.equal(land.main(['release', '--session', A, '--command']).code, 2);
   });

   // profile-priority §5 test 5: the bump does not let a neighbour in; only A's green release does.
   test('after A merges and bumps, B\'s merge is still refused with the wait line; after A\'s green release B\'s merge goes in @slow', () => {
       const { dir } = started();
       fs.writeFileSync(path.join(dir, 'package.json'), '{\n  "name": "x",\n  "version": "0.1.0"\n}\n');
       fs.mkdirSync(path.join(dir, '.claude-plugin'), { recursive: true });
       fs.writeFileSync(path.join(dir, '.claude-plugin', 'plugin.json'), '{\n  "name": "x",\n  "version": "0.1.0"\n}\n');
       git(dir, 'add', '-A');
       git(dir, 'commit', '-qm', 'chore: manifests');
       execFileSync(process.execPath, [TASK, 'start', '--session', B, '--task', 'other work', '--class', 'bounded', '--root', dir, '--claude-dir', CFG],
           { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: CFG }) });
       const wtB = path.join(dir, '.fankeel', 'worktrees', 'bbbbbbbb');
       fs.writeFileSync(path.join(wtB, 'b.txt'), 'b\n');
       git(wtB, 'add', 'b.txt');
       git(wtB, 'commit', '-qm', 'feat: in the second worktree');
       const mergeB = () => land.main(['merge', '--session', B, '--root', dir]);

       assert.equal(merge(dir).code, 0);
       const bumped = version.main(['0.2.0', '--session', A], dir);
       assert.equal(bumped.code, 0, bumped.text);
       git(dir, 'commit', '-qam', 'chore: 0.2.0');
       assert.equal(landlog.readLock(dir).session, A);
       const before = git(dir, 'rev-parse', 'HEAD');
       const refused = mergeB();
       assert.equal(refused.code, 1);
       assert.match(refused.text, /^land\.js: aaaaaaaa \(ship it, [^)]*\) holds \.fankeel\/land\.lock — wait: node \S+\/wait\.js --for aaaaaaaa --session bbbbbbbb-1111-2222-3333-444444444444, then run the same land\.js merge again$/);
       assert.equal(git(dir, 'rev-parse', 'HEAD'), before);

       assert.equal(release(dir, 'node -e 0').code, 0);
       assert.equal(landlog.readLock(dir), null);
       const passed = mergeB();
       assert.equal(passed.code, 0, passed.text);
       assert.equal(landlog.readLock(dir).session, B);
       // --is-ancestor exits non-zero (execFileSync throws) unless B's branch is in main.
       git(dir, 'merge-base', '--is-ancestor', 'fk/bbbbbbbb', 'HEAD');
   });
   ```

5. **Re-pin `tests/land.test.js`.** :185-194 的等待行與 :208-229 的 resume（`STEPS` 多了 `test`）：

   In `tests/land.test.js`, replace the test `'another live session holding the land lock refuses the merge, naming its task and stage @slow'` (:185-194) with:

   ```js
   // profile-priority §3: the refusal is a line to type, not "not waiting".
   test('another live session holding the land lock refuses the merge, naming its task and stage and the wait line @slow', () => {
       const { dir, wt } = started();
       edit(wt, 'one\ntwo\nTHREE\n');
       registry.writeSession(dir, B, { task: 'other work', stage: 'land', active: true, claims: [],
           started: new Date().toISOString(), updated: new Date().toISOString() });
       fs.writeFileSync(landlog.lockPath(dir), JSON.stringify({ session: B, pid: 1, at: new Date().toISOString() }) + '\n');
       const before = git(dir, 'rev-parse', 'HEAD');
       const scripts = path.join(__dirname, '..', 'scripts').replace(/\\/g, '/');
       assert.deepEqual(merge(dir), { text: 'land.js: bbbbbbbb (other work, land) holds .fankeel/land.lock — wait: node ' + scripts
           + '/wait.js --for bbbbbbbb --session ' + A + ', then run the same land.js merge again', code: 1 });
       assert.equal(git(dir, 'rev-parse', 'HEAD'), before);
   });
   ```

   In `tests/land.test.js`, in the test `'resume prints each step and the next command, …'`, replace from `const lines = resume(dir).text.split('\n');` through the closing `assert.equal(git(dir, 'rev-parse', 'HEAD'), head);` with:

   ```js
       const lines = resume(dir).text.split('\n');
       assert.deepEqual(lines.slice(0, 5), ['merge done ' + head, 'version pending', 'record pending', 'card pending', 'test pending']);
       assert.match(lines[5], /^next: node \S+\/version\.js <x\.y\.z> --session aaaaaaaa-1111-2222-3333-444444444444$/);
       assert.equal(lines.length, 6);
       const file = logOf(dir);
       landlog.begin(file, 'version', { from: '0.1.0', to: '0.2.0' });
       assert.equal(resume(dir).text.split('\n')[1], 'version begun 0.1.0 -> 0.2.0');
       assert.match(resume(dir).text, /\nnext: node \S+\/version\.js 0\.2\.0 --session /);
       landlog.done(file, 'version', { from: '0.1.0', to: '0.2.0' });
       landlog.done(file, 'record', { anchor: 'r-2026-11-14-aaaaaaaa' });
       landlog.done(file, 'card', { slug: 'task-x' });
       const waiting = resume(dir).text.split('\n');
       assert.deepEqual(waiting.slice(0, 5), ['merge done ' + head, 'version done 0.1.0 -> 0.2.0',
           'record done r-2026-11-14-aaaaaaaa', 'card done', 'test pending']);
       assert.match(waiting[5], /^next: node \S+\/land\.js release --session aaaaaaaa-1111-2222-3333-444444444444$/);
       landlog.done(file, 'test', { sha: head, tree: dir, ok: false, pass: 0, fail: 1 });
       assert.equal(resume(dir).text.split('\n')[4], 'test red ' + head.slice(0, 8));
       assert.match(resume(dir).text, /\nnext: node \S+\/land\.js release --session /);
       landlog.done(file, 'test', { sha: head, tree: dir, ok: true, pass: 1, fail: 0 });
       assert.deepEqual(resume(dir).text.split('\n').slice(4), ['test done ' + head.slice(0, 8) + ' green', 'next: none']);
       assert.equal(git(dir, 'rev-parse', 'HEAD'), head);
   });
   ```

6. **Run them and watch them fail.**

   ```sh
   node --test tests/landlog.test.js tests/land-release.test.js tests/land.test.js
   ```

   預期：`STEPS.includes('test')`、`landlog.entries is not a function`、`release` 印 usage、等待行與 resume 的行數不符、版本測試的 `readLock(dir).session` 讀到 null；§5 測試 5 那條在升版後 `readLock(dir)` 已是 null，B 的 merge 直接過。

7. **Implement `lib/landlog.js`.**

   In `lib/landlog.js`, replace the last two sentences of the header comment (`The lock is judged by its session, … until version.js releases it.`) with:

   ```js
   // keeps two sessions from landing into one main checkout at once. The lock is
   // judged by its session, not its pid: land.js exits the moment merge is done,
   // and the lock has to outlive it until `land.js release` finds the merged main
   // green (or a clean succeeds). profile-priority §3: version.js no longer drops it.
   ```

   In `lib/landlog.js`, replace `const STEPS = ['merge', 'version', 'record', 'card'];` with:

   ```js
   // `test` is the merged main's run, logged by `land.js release`: done only, with
   // { sha, tree, ok, pass, fail }. `land.js clean` reads it while away.
   const STEPS = ['merge', 'version', 'record', 'card', 'test'];
   ```

   In `lib/landlog.js`, replace the `state` function with:

   ```js
   // { [step]: { phase, data } }: the first done stands; otherwise the latest line.
   // A `test` line is a run, not a side effect a rerun would repeat: its latest stands.
   function state(file) {
       const out = {};
       for (const row of entries(file)) {
           if (row.step !== 'test' && out[row.step] && out[row.step].phase === 'done') continue;
           out[row.step] = { phase: row.phase, data: row.data && typeof row.data === 'object' ? row.data : {} };
       }
       return out;
   }
   ```

   In `lib/landlog.js`, replace the `module.exports` line with:

   ```js
   module.exports = { STEPS, fileFor, begin, done, entries, state, lockPath, readLock, takeLock, dropLock };
   ```

8. **Implement `scripts/version.js`.**

   In `scripts/version.js`, in `main`, replace the two lines

   `if (fresh) landlog.done(land.file, 'version', { from, to: next });` / `if (land) landlog.dropLock(at, land.sid);` with:

   ```js
       if (fresh) landlog.done(land.file, 'version', { from, to: next });
       // profile-priority §3: the land lock is kept past the bump; `land.js release` drops it once main is green.
   ```

9. **Implement `scripts/land.js`.**

   In `scripts/land.js`, in the header comment, after the sentence ending `…sweeps spent agent worktrees and branches in the project repo … HEAD already has).`, add:

   ```js
   // `release`, after the merge, runs the tests in the main checkout, logs the
   // run as the land-log's `test` line and drops .fankeel/land.lock only when it
   // is green (docs/90-agent/judgements/2026-11-16-handover-profile-priority.md §3).
   ```

   In `scripts/land.js`, in `merge`, replace

   `// §2: one land at a time into this checkout; another live session's lock refuses, never waits.` and the five lines of the `if (!lock.ok) { … }` block that follow `const lock = landlog.takeLock(root, sessionId);` with:

   ```js
       // §2: one land at a time into this checkout; another live session's lock refuses with the line to wait on it.
       const lock = landlog.takeLock(root, sessionId);
       if (!lock.ok) return { text: lockedLine(lock.holder, sessionId), code: 1 };
   ```

   In `scripts/land.js`, in `mergeBranch`, replace the `const lock = landlog.takeLock(root, sessionId);` line and the four-line `if (!lock.ok) { … }` block after it with:

   ```js
       const lock = landlog.takeLock(root, sessionId);
       if (!lock.ok) return { text: lockedLine(lock.holder, sessionId), code: 1 };
   ```

   In `scripts/land.js`, above `function merge(root, sessionId)`, add:

   ```js
   // profile-priority §3: a refused land says how to wait for the holder — a
   // line to type, then the same merge again — instead of "not waiting".
   function lockedLine(h, sessionId) {
       const id8 = h.session.slice(0, 8);
       return 'land.js: ' + id8 + ' (' + (h.task || '?') + ', ' + (h.stage || '?') + ') holds .fankeel/land.lock — wait: node '
           + SCRIPTS + '/wait.js --for ' + id8 + ' --session ' + sessionId + ', then run the same land.js merge again';
   }
   ```

   In `scripts/land.js`, above the comment `// docs/03-decisions/2026-11-16-snapshot-tag.md: an annotated tag at the base`, add:

   ```js
   // The tests of the merged main: --command, else .fankeel/suite.json's daily
   // tier, else package.json's `test` — runSuite's shape, or { error }.
   function runTests(tree, command) {
       const suite = require('../lib/suite.js');
       if (command) return suite.runSuite(tree, command);
       const decl = suite.declared(tree);
       if (decl && decl.error) return { error: decl.error };
       if (decl && decl.daily.length) return suite.runDeclared(tree, 'daily', decl.daily);
       const found = suite.testCommand(tree);
       if (found && found.error) return { error: found.error };
       if (!found) return { error: 'no test command in ' + tree + ' — pass --command "<cmd>"' };
       return suite.runSuite(tree, found);
   }

   // profile-priority §3: the land lock covers the land until the merged main is
   // green. scripts/suite.js:533 refuses --tree for a task with its own worktree
   // (tests/suite-tree-main.test.js), so the run is logged here as the land-log's
   // `test` line, which `clean` reads while away. Red keeps the lock.
   function release(root, sessionId, command) {
       const data = registry.readSession(root, sessionId);
       if (!data) return { text: 'land.js: no session ' + sessionId + ' under ' + root, code: 1 };
       const log = landlog.fileFor(root, data);
       const merged = landlog.state(log).merge;
       if (!merged || merged.phase !== 'done') return { text: 'land.js: no merge done in the land-log — nothing to release', code: 1 };
       const wt = worktreeOf(data);
       const repo = projectRepo(root, data);
       const tree = (wt && mainCheckout(path.resolve(root, wt.path))) || mainCheckout(repo) || path.resolve(repo);
       const r = runTests(tree, command);
       if (r.error) return { text: 'land.js: ' + r.error + ' — land.lock kept', code: 1 };
       landlog.done(log, 'test', { sha: r.sha, tree, ok: r.ok === true, pass: r.pass, fail: r.fail });
       const sha8 = String(r.sha || '').slice(0, 8);
       if (r.ok !== true) return { text: 'land.js: suite red at ' + sha8 + ' in ' + tree + ' — land.lock kept; fix it on main, or task.js stuck', code: 1 };
       landlog.dropLock(root, sessionId);
       return { text: 'land.js: released land.lock — suite green at ' + sha8 + ' in ' + tree, code: 0 };
   }
   ```

   In `scripts/land.js`, in the `NEXT` object, after the `card:` entry, add:

   ```js
       test: (id) => 'node ' + SCRIPTS + '/land.js release --session ' + id,
   ```

   In `scripts/land.js`, replace the `shown` function with:

   ```js
   function shown(step, d) {
       if (step === 'merge') return d.sha || '';
       if (step === 'version') return d.from && d.to ? d.from + ' -> ' + d.to : '';
       if (step === 'record') return d.anchor || '';
       if (step === 'test') return d.sha ? String(d.sha).slice(0, 8) + (d.ok === true ? ' green' : '') : '';
       return '';
   }
   ```

   In `scripts/land.js`, in `resume`, replace `const phase = !s ? 'pending' : s.phase === 'done' ? 'done' : 'begun';` with:

   ```js
           // A red test line is not done: release is still the next thing to run.
           const phase = !s ? 'pending' : s.phase !== 'done' ? 'begun' : step === 'test' && s.data.ok !== true ? 'red' : 'done';
   ```

   In `scripts/land.js`, replace the `USAGE` line and the first lines of `main` up to and including the `if (!['merge', …` check with:

   ```js
   const USAGE = 'land.js: usage: land.js merge [--branch <b>]|clean|release [--command "<cmd>"]|resume|tag [--name <n>] --session <id> [--root <dir>]';

   function main(argv) {
       const { values, positionals } = parseArgs({ args: argv, strict: false, allowPositionals: true,
           options: { session: { type: 'string' }, root: { type: 'string' }, branch: { type: 'string' }, name: { type: 'string' }, command: { type: 'string' } } });
       const verb = positionals[0];
       // strict: false hands back `true` for a string flag given no value.
       const bad = (k) => values[k] !== undefined && typeof values[k] !== 'string';
       if (!['merge', 'clean', 'release', 'resume', 'tag'].includes(verb) || typeof values.session !== 'string' || bad('branch') || bad('name') || bad('command')) {
           return { text: USAGE, code: 2 };
       }
   ```

   In `scripts/land.js`, in `main`, after `if (verb === 'tag') return tag(root, values.session, values.name);`, add:

   ```js
       if (verb === 'release') return release(root, values.session, values.command);
   ```

   `shown` 對紅的 test 只印 sha8（`test red <sha8>`），綠的印 `<sha8> green`，與 step 5 的斷言一致。

10. **Run them and watch them pass.**

    ```sh
    node --test tests/suite-tree-main.test.js tests/landlog.test.js tests/land-release.test.js tests/land.test.js
    ```

11. **Commit.**

    ```sh
    git add lib/landlog.js scripts/version.js scripts/land.js tests/suite-tree-main.test.js tests/land-release.test.js tests/land.test.js tests/landlog.test.js
    git commit -m "feat: land.js release holds the land lock until main is green"
    ```

## Task 2: 交棒中 `land.js clean` 先自證再刪

**Files:**
- Modify: `scripts/land.js` — `clean` 在 :265 之後、`closingLines` 之前做四項自證；拒絕時 `setStopped` 排隊；成功印 `proved:` 行；`main` 對成功的 clean 放鎖
- Read: `lib/guard.js` — `awayInForce(data)`（:971，已匯出；共用介面），`worktreeOf`
- Read: `lib/registry.js` — `handover(projectRoot, sessionId, answers, rules, deletes)`（:931）、`setStopped(projectRoot, sessionId, kind, command, extra)`（:1020）、`stoppedOf`（匯出於 :1546）
- Read: `lib/landlog.js` — Task 1 匯出的 `entries`、`state`、`dropLock`
- Read: `tests/tmp.js` — `tests/land.test.js` 的 `started()` 取暫存目錄
- Test: `tests/land.test.js`

**Interfaces:**
- Consumes: `awayInForce(data) → boolean`（`lib/guard.js`，B 組不改行為）；`landlog.entries(file) → row[]`、`landlog.state(file)`（Task 1）；land-log `test` 行 `{ sha, tree, ok, pass, fail }`（Task 1）；`node <plugin>/scripts/land.js release --session <id> [--root <dir>] [--command "<cmd>"]`（Task 1，測試用來寫綠的 test 行）
- Produces: `awayInForce(data)` 且有 worktree 時，四項任一不成立：`registry.setStopped(root, sessionId, 'delete', 'node <plugin>/scripts/land.js clean --session <id>', { queued: true, why })`，印 `land.js: not cleaning while away — <項>`，exit 1；`<項>` 是 `merge not done`、`<branch> is not in <base>`、`no green test line on <main> after the merge`、`<worktree> has uncommitted files` 之一
- Produces: 全成立時照舊清除，第二行印 `proved: <branch> <tip8> is in <base> at <merge8>, suite green at <sha8>; look back: git log <merge8>^1..<merge8>^2`；任何 code 0 的 clean 都 `landlog.dropLock(root, sessionId)`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:494)

1. **Write the failing tests.** 放在 `tests/land.test.js:126` 那條（`clean before a merge keeps the branch`）之後；`started()`（:24）、`edit()`、`merge`、`clean`、`logOf` 都是檔內既有的：

   In `tests/land.test.js`, after the test `'clean before a merge keeps the branch: git branch -d refuses, said as git said it, never -D'`, add:

   ```js
   // docs/90-agent/judgements/2026-11-16-handover-cleanup-lookback.md §3 改動 2, §4:
   // handed over, clean proves the work is on main before it removes anything.
   const away = (dir) => assert.ok(registry.handover(dir, A, {}, null, []));
   const release = (dir, cmd) => land.main(['release', '--session', A, '--root', dir, '--command', cmd || 'node -e 0']);
   const queued = (dir) => registry.stoppedOf(registry.readSession(dir, A)).filter((e) => e.kind === 'delete' && e.queued === true);
   const kept = (dir, wt) => {
       assert.ok(fs.existsSync(wt), 'the worktree is gone');
       assert.match(git(dir, 'branch', '--list', 'fk/aaaaaaaa'), /fk\/aaaaaaaa/);
   };

   test('handed over and not merged, clean touches nothing and queues itself: merge not done @slow', () => {
       const { dir, wt } = started();
       edit(wt, 'one\ntwo\nTHREE\n');
       away(dir);
       const res = clean(dir);
       assert.deepEqual(res, { text: 'land.js: not cleaning while away — merge not done', code: 1 });
       kept(dir, wt);
       const q = queued(dir);
       assert.equal(q.length, 1);
       assert.match(q[0].command, /land\.js clean --session aaaaaaaa-1111-2222-3333-444444444444$/);
   });

   test('handed over and merged with no green test line on main, clean touches nothing @slow', () => {
       const { dir, wt } = started();
       edit(wt, 'one\ntwo\nTHREE\n');
       assert.equal(merge(dir).code, 0);
       away(dir);
       const res = clean(dir);
       assert.equal(res.code, 1);
       assert.match(res.text, /^land\.js: not cleaning while away — no green test line on \S.* after the merge$/);
       kept(dir, wt);
       assert.equal(queued(dir).length, 1);
   });

   test('a test line that is red, on another tree, or from before the merge does not prove the clean @slow', () => {
       const { dir, wt } = started();
       edit(wt, 'one\ntwo\nTHREE\n');
       const base = git(dir, 'rev-parse', 'HEAD');
       assert.equal(merge(dir).code, 0);
       const head = git(dir, 'rev-parse', 'HEAD');
       const top = git(dir, 'rev-parse', '--show-toplevel');
       const file = logOf(dir);
       landlog.done(file, 'test', { sha: head, tree: top, ok: false, pass: 0, fail: 1 });
       landlog.done(file, 'test', { sha: head, tree: path.join(top, 'elsewhere'), ok: true, pass: 1, fail: 0 });
       landlog.done(file, 'test', { sha: base, tree: top, ok: true, pass: 1, fail: 0 });
       away(dir);
       assert.match(clean(dir).text, /^land\.js: not cleaning while away — no green test line on \S.* after the merge$/);
       kept(dir, wt);
   });

   test('handed over, a branch commit made after the merge is not in main, and clean touches nothing @slow', () => {
       const { dir, wt } = started();
       edit(wt, 'one\ntwo\nTHREE\n');
       assert.equal(merge(dir).code, 0);
       assert.equal(release(dir).code, 0);
       edit(wt, 'one\ntwo\nFOUR\n');
       away(dir);
       assert.match(clean(dir).text, /^land\.js: not cleaning while away — fk\/aaaaaaaa is not in (main|master)$/);
       kept(dir, wt);
   });

   test('handed over, merged and green, an uncommitted file in the worktree still refuses the clean @slow', () => {
       const { dir, wt } = started();
       edit(wt, 'one\ntwo\nTHREE\n');
       assert.equal(merge(dir).code, 0);
       assert.equal(release(dir).code, 0);
       fs.writeFileSync(path.join(wt, 'loose.txt'), 'x\n');
       away(dir);
       assert.deepEqual(clean(dir), { text: 'land.js: not cleaning while away — .fankeel/worktrees/aaaaaaaa has uncommitted files', code: 1 });
       kept(dir, wt);
   });

   test('handed over, merged and green on main, clean removes both and says where to look back @slow', () => {
       const { dir, wt } = started();
       edit(wt, 'one\ntwo\nTHREE\n');
       const tip = git(wt, 'rev-parse', 'HEAD');
       assert.equal(merge(dir).code, 0);
       const m8 = git(dir, 'rev-parse', 'HEAD').slice(0, 8);
       assert.equal(release(dir).code, 0);
       away(dir);
       const res = clean(dir);
       assert.equal(res.code, 0, res.text);
       const lines = res.text.split('\n');
       assert.equal(lines[0], 'removed .fankeel/worktrees/aaaaaaaa, deleted fk/aaaaaaaa');
       assert.match(lines[1], new RegExp('^proved: fk/aaaaaaaa ' + tip.slice(0, 8) + ' is in (main|master) at ' + m8
           + ', suite green at ' + m8 + '; look back: git log ' + m8 + '\\^1\\.\\.' + m8 + '\\^2$'));
       assert.equal(fs.existsSync(wt), false);
       assert.equal(git(dir, 'branch', '--list', 'fk/aaaaaaaa'), '');
       assert.deepEqual(queued(dir), []);
   });

   test('a clean that succeeds drops the land lock it still holds, away or not @slow', () => {
       const { dir, wt } = started();
       edit(wt, 'one\ntwo\nTHREE\n');
       assert.equal(merge(dir).code, 0);
       assert.equal(landlog.readLock(dir).session, A);
       assert.equal(clean(dir).code, 0);
       assert.equal(landlog.readLock(dir), null);
   });
   ```

   `:105`、`:116`（非交棒的 clean，含 `:111`、`:123` 的全等斷言）與 `:126` 不改，維持綠：它們沒有 `registry.handover`，`awayInForce` 為 false，自證不跑。

2. **Run them and watch them fail.**

   ```sh
   node --test tests/land.test.js
   ```

   預期：前五條新測試的 worktree 已被刪（今天 clean 不自證），成功那條沒有 `proved:` 行，最後一條鎖還在。

3. **Implement it.**

   In `scripts/land.js`, replace `const { worktreeOf } = require('../lib/guard.js');` with:

   ```js
   const { worktreeOf, awayInForce } = require('../lib/guard.js');
   ```

   In `scripts/land.js`, above `function clean(root, sessionId)`, add:

   ```js
   // docs/90-agent/judgements/2026-11-16-handover-cleanup-lookback.md §3 改動 2:
   // handed over or away, nobody sees a worktree go, so four facts come first —
   // (a) the land-log's merge is done with a sha, (b) the main checkout is on the
   // land branch and holds the task branch, (c) a green land-log `test` line ran
   // on that main checkout at a commit holding the merge (land.js release writes
   // it), (d) the worktree has nothing uncommitted. { miss } names the first that
   // fails; { proved } is the line that says where to look back.
   function awayProof(root, at) {
       const log = landlog.fileFor(root, at.data);
       const merged = landlog.state(log).merge;
       if (!merged || merged.phase !== 'done' || !merged.data.sha) return { miss: 'merge not done' };
       const m = merged.data.sha;
       const base = landTarget(at.main);
       const on = run(at.main, ['rev-parse', '--abbrev-ref', 'HEAD']).stdout.trim();
       if (on !== base || run(at.main, ['merge-base', '--is-ancestor', at.branch, 'HEAD']).status !== 0) {
           return { miss: at.branch + ' is not in ' + base };
       }
       const main = path.resolve(at.main);
       const green = landlog.entries(log).filter((r) => r.step === 'test' && r.phase === 'done' && r.data && r.data.ok === true
           && typeof r.data.sha === 'string' && typeof r.data.tree === 'string' && path.resolve(r.data.tree) === main
           && run(at.main, ['merge-base', '--is-ancestor', m, r.data.sha]).status === 0).pop();
       if (!green) return { miss: 'no green test line on ' + at.main + ' after the merge' };
       const status = run(at.where, ['status', '--porcelain']);
       if (status.status !== 0 || status.stdout.trim()) return { miss: at.wt.path + ' has uncommitted files' };
       const tip = run(at.main, ['rev-parse', at.branch]).stdout.trim();
       const m8 = m.slice(0, 8);
       return { proved: 'proved: ' + at.branch + ' ' + tip.slice(0, 8) + ' is in ' + base + ' at ' + m8
           + ', suite green at ' + green.data.sha.slice(0, 8) + '; look back: git log ' + m8 + '^1..' + m8 + '^2' };
   }
   ```

   In `scripts/land.js`, replace the `clean` function with:

   ```js
   function clean(root, sessionId) {
       const at = locate(root, sessionId);
       if (at.done && !at.where) return at.done;
       // Before closingLines and procLines, so a refusal has closed nothing.
       const proof = !at.done && at.wt && awayInForce(at.data) ? awayProof(root, at) : null;
       if (proof && proof.miss) {
           const command = 'node ' + SCRIPTS + '/land.js clean --session ' + sessionId;
           registry.setStopped(root, sessionId, 'delete', command, { queued: true, why: 'not cleaning while away — ' + proof.miss });
           return { text: 'land.js: not cleaning while away — ' + proof.miss, code: 1 };
       }
       const lines = closingLines(root, sessionId, at.data).concat(procLines(root, at.data, at.where));
       if (at.done) return { ...at.done, text: [at.done.text].concat(lines).join('\n') };
       const told = (r) => (lines.length ? { ...r, text: r.text + '\n' + lines.join('\n') } : r);
       const withScratch = (r) => { const l = scratchLine(root, at.data); const t = told(r); return l ? { ...t, text: t.text + '\n' + l } : t; };
       if (!at.wt) return withScratch({ text: 'no worktree — nothing to clean', code: 0 });
       const removed = run(at.main, ['worktree', 'remove', at.where]);
       if (removed.status !== 0) return told({ text: 'land.js: ' + oneLine(removed.stderr || removed.stdout), code: 1 });
       const deleted = run(at.main, ['branch', '-d', at.branch]);
       if (deleted.status !== 0) return told({ text: 'land.js: ' + oneLine(deleted.stderr || deleted.stdout), code: 1 });
       return withScratch({ text: 'removed ' + at.wt.path + ', deleted ' + at.branch + (proof ? '\n' + proof.proved : ''), code: 0 });
   }
   ```

   In `scripts/land.js`, in `main`, replace `const r = clean(root, values.session);` / `if (r.code !== 0) return r;` with:

   ```js
       const r = clean(root, values.session);
       if (r.code !== 0) return r;
       // profile-priority §3: a clean that succeeded is past the land; the lock goes too, once more.
       landlog.dropLock(root, values.session);
   ```

4. **Run them and watch them pass.**

   ```sh
   node --test tests/land.test.js tests/land-release.test.js
   ```

5. **Commit.**

   ```sh
   git add scripts/land.js tests/land.test.js
   git commit -m "feat: land.js clean proves the work is on main before cleaning while away"
   ```

## Coverage

| promise | task |
|---|---|
| scripts/land.js：新 `release` 動詞放鎖 | Task 1 |
| scripts/land.js：被鎖時印 `wait.js --for <id8>` 一行 | Task 1 |
| scripts/land.js：`clean` 交棒中自證（merge done、branch 是 main 祖先、main 上 suite 綠、worktree 乾淨），否則排隊並回 `not cleaning while away — <項>` | Task 2 |
| scripts/land.js：成功印 `proved:`/`look back:` 行，clean 成功也放鎖 | Task 2 |
| scripts/version.js：:229 不再放鎖 | Task 1 |
| tests/land.test.js：cleanup-lookback §4 的 land 三條會失敗測試與對照組；`land.test.js:192` 的 "not waiting" 重釘 | Task 1（:192 重釘）、Task 2（§4 三條加 (b)、(c) 舊線、(d) 對照） |
| unverified: `suite.js --session <id> --tree <main>` 對有 worktree 的 session 是否寫出主線的 `tree` 與 `sha`——plan 第一個任務先寫定性測試；不過就改用 land-log 的 `test` 行由 `release` 寫 | Task 1（`tests/suite-tree-main.test.js` 釘住拒絕，走 `test` 行） |
| 判決三 (c) 先寫定性測試 | Task 1 step 1 |
| profile-priority §5 測試 5：A 的 `land.js merge` 加 `version.js` 升版後 B 的 merge 仍被拒（印等待行），A 的 `land.js release` 綠了之後 B 的 merge 才過 | Task 1 step 4（`tests/land-release.test.js` 最後一條） |
