---
status: design-intent
last_verified: 2026-11-18
---

# 測試倉庫改複製樣板 Implementation Plan

**Goal:** 12 個會自己 `git init` 的測試檔改成從每檔一份的樣板倉庫複製，並讓測試與它開的腳本直接用真的 git 執行檔，建倉庫的秒數砍一半以上。
**Architecture:** 新的 `tests/helpers/repo.js` 在每個測試檔的行程裡為每一種倉庫（空的、有一個 commit 的、帶檔案的）只建一次樣板，之後每個測試用 `fs.cpSync` 把樣板複製進自己的暫存目錄；樣板的 `.git/config` 已寫好身分與 `commit.gpgsign = false`，所以每個倉庫的 init 加三次 config 變成零次 git。它在載入時解析真的 `git.exe`（Windows 上 `Program Files\Git\ucrt64\bin` 或 `mingw64\bin`，找不到就是 `git`），把它的目錄放到 `PATH` 最前面，測試裡剩下的 `execFileSync('git', …)` 和被測腳本開的 git 都不再走 `cmd\git.exe` 外包裝。
**Tech Stack:** Node `>=22.13`（`package.json:8`）的 `node:test`、`node:fs` 的 `cpSync`、Git for Windows；零依賴。
**Spec:** [../todo/test-25.md](../todo/test-25.md)（依據 [2026-11-17-suite-speed-runtime.md](../judgements/2026-11-17-suite-speed-runtime.md) §五第 1–3、7 項，§六第一條）
**Planned at:** 20fa06391

## Global Constraints

- 根目錄 `package.json` 沒有任何 dependency，這份 plan 不加任何套件（judgement §四「破零依賴」不採用）。
- Node 版本下限 `"node": ">=22.13"`（`package.json:8`）；`fs.cpSync` 在這個下限已穩定。
- 測試指令是 `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js "tests/*.test.js"`（`package.json:11`）；快版多 `--test-skip-pattern=@slow`（`package.json:12`）。測試名裡的 ` @slow` 不改。
- 每個暫存目錄都從 `tests/tmp.js` 的 `tmp(prefix)` 拿，它在行程結束時刪掉（`tests/tmp.js:17-31`）；樣板目錄也一樣，不另寫清理。
- helper 放在 `tests/helpers/`，照 `tests/helpers/station-flow.js` 的樣子：`'use strict'`、CommonJS、`require('../tmp.js')`、檔頭一段註解說它從哪個 TODO 來。
- 被改的測試檔維持各自原本的縮排（大多兩格，`tests/profile.test.js` 與 `tests/card-route-e2e.test.js` 四格）與 `'use strict'`；只換建倉庫的那幾行，斷言一行不動。
- commit 訊息要符合 `.fankeel/profile.json` 的 `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`，這組用 `test(repo): …`。
- 實作者只跑自己這個任務列出的測試檔，不跑全套（`ledger.js` brief 的 footer：Run only your own test command, never the full suite）。
- row 的 owns 裡 `tests/argv.test.js`、`tests/stages.test.js`、`tests/init-entry.test.js` 在 20fa06391 沒有任何 git 呼叫（`'init'` 只是 ledger 動詞或 stage 名），這份 plan 不改它們；見 notes。

## Risks

- 直接開 `ucrt64\bin\git.exe` 少了 `cmd\git.exe` 外包裝設的環境變數，用到 sh 的 git 功能（hook）可能壞（judgement §五第 2 項的風險） — Task 1、Task 2、Task 3 — Task 1 的 PATH 測試先確認 `git --version` 由 PATH 上的真 binary 回答；Task 2 先跑 `tests/card-route-e2e.test.js`（它經 `task.js`／`land.js` 走最多被測腳本的 git），紅了就先看是不是這個原因。
- 樣板一律 `git init -b main`，原本沒帶 `-b` 的測試拿的是使用者全域的 `init.defaultBranch` — Task 2、Task 3 — 12 個檔在 20fa06391 都沒有 `master` 字樣（已 grep），改完各檔跑一次確認。
- 樣板的 `.git/config` 多了 `user.name = test`、`user.email = test@example.invalid`，原本某些測試的倉庫沒有本地身分；用 `-c user.name=t` 的呼叫仍以 `-c` 為準 — Task 2、Task 3 — 斷言沒有比對作者名；改完跑該檔。
- 複製出來的工作目錄檔案 inode 與 ctime 跟 index 記的不同，git 會重算雜湊；`status` 仍是乾淨 — Task 1 — Task 1 的測試斷言複製後 `status --porcelain` 為空。
- 完成條件比的是「建倉庫總秒數」，但量得到的是每檔總秒數，檔內還有被測腳本的行程 — Task 3 — Task 1 的計時測試直接比「舊式建法 × 5」對「複製 × 5」，這是建倉庫本身的對照；每檔秒數前後對照另外記下，不要求每檔總秒數減半。

## Task 1: tests/helpers/repo.js 與它的測試

**Files:**
- Modify: `tests/helpers/repo.js` — 新檔：`findGit`、`GIT`、`gitEnv`、`git`、`init`、`builds`
- Read: `tests/tmp.js` — `tmp(prefix)` 的暫存目錄與結束時清理
- Read: `tests/helpers/station-flow.js` — helper 的檔頭與 require 樣式
- Test: `tests/repo-template.test.js`

**Interfaces:**
- Consumes: `tmp(prefix) → string`（`tests/tmp.js:27`）
- Produces: `require('./helpers/repo.js')` 匯出 `{ GIT, findGit, gitEnv, git, init, builds }`：
  - `GIT: string` — 真的 git 執行檔絕對路徑，找不到時是 `'git'`
  - `findGit(env = process.env, platform = process.platform, exists = fs.existsSync) → string`
  - `gitEnv(extra?: object) → object` — `process.env` 加上 `GIT_CONFIG_COUNT`／`GIT_CONFIG_KEY_n`／`GIT_CONFIG_VALUE_n`（`gc.auto=0`、`maintenance.auto=false`、`commit.gpgsign=false`、`tag.gpgsign=false`），再蓋上 `extra`
  - `git(dir: string, args: string[], env?: object) → string` — 用 `GIT` 跑，回 trim 過的 stdout，失敗就 throw
  - `init(dir: string, opts?: { branch?: string, commit?: boolean | string, files?: Record<string, string> }) → string` — 把樣板複製進 `dir`（不存在就建），回 `dir`；`commit: true` 等於 `'init'`，字串是那個 commit 的訊息，commit 用 `--allow-empty`；`files` 先寫進樣板並 `add -A`
  - `builds() → number` — 這個行程建過幾個樣板
  - 載入時，`GIT` 是絕對路徑就把 `path.dirname(GIT)` 放到 `process.env.PATH` 最前面

**Dispatch:** implementer, sonnet — plan 裡有完整程式碼，照抄加跑測試。

1. Write the failing test。在 `tests/repo-template.test.js` 寫：

   In `tests/repo-template.test.js`:

```js
'use strict';
// tests/helpers/repo.js (test-25): a template repository per kind, built once
// per test file and copied per test, and the real git binary rather than the
// cmd\git.exe wrapper.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const repos = require('./helpers/repo.js');

test('findGit takes the ucrt64 binary under Program Files on Windows', () => {
  const want = path.win32.join('C:\\PF', 'Git', 'ucrt64', 'bin', 'git.exe');
  assert.equal(repos.findGit({ ProgramFiles: 'C:\\PF' }, 'win32', (p) => p === want), want);
});

test('findGit takes mingw64 where ucrt64 is missing', () => {
  const want = path.win32.join('C:\\PF', 'Git', 'mingw64', 'bin', 'git.exe');
  assert.equal(repos.findGit({ ProgramFiles: 'C:\\PF' }, 'win32', (p) => p === want), want);
});

test('findGit falls back to git when no binary is under Program Files, and off Windows', () => {
  assert.equal(repos.findGit({ ProgramFiles: 'C:\\PF' }, 'win32', () => false), 'git');
  assert.equal(repos.findGit({}, 'linux', () => true), 'git');
});

test('FANKEEL_TEST_GIT names the binary outright', () => {
  assert.equal(repos.findGit({ FANKEEL_TEST_GIT: '/opt/git/bin/git' }, 'win32', () => true), '/opt/git/bin/git');
});

test('the real binary leads PATH, so a bare git spawned from this process is it', () => {
  if (!path.isAbsolute(repos.GIT)) return; // no Program Files binary: nothing was moved
  assert.equal(process.env.PATH.split(path.delimiter)[0], path.dirname(repos.GIT));
  assert.equal(execFileSync('git', ['--version'], { encoding: 'utf8' }),
    execFileSync(repos.GIT, ['--version'], { encoding: 'utf8' }));
});

test('gitEnv carries the quiet settings and lets the caller add to them', () => {
  const env = repos.gitEnv({ GIT_AUTHOR_DATE: '2026-01-01T00:00:00Z' });
  const pairs = {};
  for (let i = 0; i < Number(env.GIT_CONFIG_COUNT); i++) pairs[env['GIT_CONFIG_KEY_' + i]] = env['GIT_CONFIG_VALUE_' + i];
  assert.deepEqual(pairs, { 'gc.auto': '0', 'maintenance.auto': 'false', 'commit.gpgsign': 'false', 'tag.gpgsign': 'false' });
  assert.equal(env.GIT_AUTHOR_DATE, '2026-01-01T00:00:00Z');
});

test('init copies one template per kind: built once, each copy its own repository', () => {
  const before = repos.builds();
  const a = repos.init(tmp('fankeel-repo-a-'), { branch: 'once' });
  const b = repos.init(tmp('fankeel-repo-b-'), { branch: 'once' });
  assert.equal(repos.builds() - before, 1, 'the second init built a template again');
  assert.equal(repos.git(a, ['symbolic-ref', '--short', 'HEAD']), 'once');
  assert.equal(repos.git(a, ['config', 'user.email']), 'test@example.invalid');
  assert.equal(repos.git(a, ['config', 'commit.gpgsign']), 'false');
  fs.writeFileSync(path.join(a, 'x.txt'), 'x\n');
  repos.git(a, ['add', '-A']);
  repos.git(a, ['commit', '-qm', 'x']);
  assert.throws(() => repos.git(b, ['rev-parse', '--verify', '-q', 'HEAD']), 'a commit in one copy reached the other');
});

test('init defaults to main with no commit, and makes the directory it is given', () => {
  const d = repos.init(path.join(tmp('fankeel-repo-parent-'), 'nested', 'inner'));
  assert.equal(repos.git(d, ['symbolic-ref', '--short', 'HEAD']), 'main');
  assert.throws(() => repos.git(d, ['rev-parse', '--verify', '-q', 'HEAD']));
});

test('init with commit and files gives a clean committed tree', () => {
  const d = repos.init(tmp('fankeel-repo-c-'), { commit: 'first', files: { 'README.md': '# r\n', 'docs/a.md': '# a' } });
  assert.equal(fs.readFileSync(path.join(d, 'README.md'), 'utf8'), '# r\n');
  assert.equal(fs.readFileSync(path.join(d, 'docs', 'a.md'), 'utf8'), '# a');
  assert.equal(repos.git(d, ['status', '--porcelain']), '');
  assert.equal(repos.git(d, ['log', '--format=%s']), 'first');
  const e = repos.init(tmp('fankeel-repo-d-'), { commit: true });
  assert.equal(repos.git(e, ['log', '--format=%s']), 'init');
});

// The control the TODO asks for: put back init plus three configs per test and
// this fails. Five of each, the template built before the clock starts.
test('a copy costs under half of building the repository the old way', () => {
  const legacy = () => {
    const d = tmp('fankeel-repo-legacy-');
    for (const args of [['init', '-q'], ['config', 'user.email', 'x@x'], ['config', 'user.name', 'x'], ['config', 'commit.gpgsign', 'false']]) {
      execFileSync(repos.GIT, args, { cwd: d, stdio: 'ignore' });
    }
  };
  repos.init(tmp('fankeel-repo-warm-'));
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < 5; i++) legacy();
  const t1 = process.hrtime.bigint();
  for (let i = 0; i < 5; i++) repos.init(tmp('fankeel-repo-copy-'));
  const t2 = process.hrtime.bigint();
  assert.ok((t2 - t1) * 2n < t1 - t0, 'copies ' + (t2 - t1) / 1000000n + ' ms, builds ' + (t1 - t0) / 1000000n + ' ms');
});
```

2. Run it and watch it fail（`Cannot find module './helpers/repo.js'`）：

```
cd F:/ymlab/fankeel && node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/repo-template.test.js
```

3. Write the minimal implementation。

   In `tests/helpers/repo.js`:

```js
'use strict';
// A git repository for a test, copied from a template this test file builds
// once per kind (test-25). Building one is init plus three configs, 537 ms;
// copying the template is 23 ms. And the real git binary rather than Git for
// Windows' cmd\git.exe wrapper, which starts a second process to run it:
// 42 ms a call against 57-59 (docs/90-agent/judgements/2026-11-17-suite-speed-runtime.md §五).
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('../tmp.js');

// FANKEEL_TEST_GIT first, for a machine whose git lives elsewhere; then the
// two places Git for Windows puts its binary; then whatever PATH says.
function findGit(env = process.env, platform = process.platform, exists = fs.existsSync) {
  if (env.FANKEEL_TEST_GIT) return env.FANKEEL_TEST_GIT;
  if (platform !== 'win32') return 'git';
  const roots = [env.ProgramW6432, env.ProgramFiles, 'C:\\Program Files'].filter(Boolean);
  for (const root of roots) {
    for (const sub of ['ucrt64', 'mingw64']) {
      const file = path.win32.join(root, 'Git', sub, 'bin', 'git.exe');
      if (exists(file)) return file;
    }
  }
  return 'git';
}

const GIT = findGit();
// Leading PATH, so the bare `git` the test files still spawn, and the git the
// scripts under test spawn, are the binary too. Each test file is its own
// process, so this reaches no other file.
if (path.isAbsolute(GIT)) process.env.PATH = path.dirname(GIT) + path.delimiter + (process.env.PATH || '');

// Settings that only ever start extra processes or prompt: carried in the
// environment instead of a `git config` call each.
const QUIET = [['gc.auto', '0'], ['maintenance.auto', 'false'], ['commit.gpgsign', 'false'], ['tag.gpgsign', 'false']];

function gitEnv(extra) {
  const env = Object.assign({}, process.env, { GIT_CONFIG_COUNT: String(QUIET.length) });
  QUIET.forEach(([key, value], i) => {
    env['GIT_CONFIG_KEY_' + i] = key;
    env['GIT_CONFIG_VALUE_' + i] = value;
  });
  return Object.assign(env, extra || {});
}

function git(dir, args, env) {
  return execFileSync(GIT, args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: gitEnv(env) }).trim();
}

// What the old per-test `git config` calls wrote, written once into the
// template's own config, so every copy carries it.
const IDENTITY = '[user]\n\tname = test\n\temail = test@example.invalid\n[commit]\n\tgpgsign = false\n';

const templates = new Map();
let built = 0;

function template(opts) {
  const branch = opts.branch || 'main';
  const message = opts.commit === true ? 'init' : (opts.commit || null);
  const files = opts.files || {};
  const key = JSON.stringify([branch, message, files]);
  if (templates.has(key)) return templates.get(key);
  const dir = tmp('fankeel-repo-tpl-');
  git(dir, ['init', '-q', '-b', branch]);
  fs.appendFileSync(path.join(dir, '.git', 'config'), IDENTITY);
  for (const [name, body] of Object.entries(files)) {
    const full = path.join(dir, name);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, body);
  }
  if (Object.keys(files).length) git(dir, ['add', '-A']);
  if (message) git(dir, ['commit', '-q', '--allow-empty', '-m', message]);
  built += 1;
  templates.set(key, dir);
  return dir;
}

// Copies the template's entries into dir, beside whatever dir already holds:
// the tests write their files first and add them after, as they did with init.
function init(dir, opts = {}) {
  const tpl = template(opts);
  fs.mkdirSync(dir, { recursive: true });
  for (const name of fs.readdirSync(tpl)) {
    fs.cpSync(path.join(tpl, name), path.join(dir, name), { recursive: true, preserveTimestamps: true });
  }
  return dir;
}

module.exports = { GIT, findGit, gitEnv, git, init, builds: () => built };
```

4. Run it and watch it pass（同一條指令，全部 10 條綠）。

5. 記下改前的每檔秒數，給 Task 3 對照。此時 12 個檔還沒改：

```
cd F:/ymlab/fankeel && mkdir -p .fankeel/build/task-20261117T162222/scratch && for f in card-route-e2e docs-check ledger ledger-lint ledger-ranges map orient profile survey task-control todo-check-folder worktree-paths; do s=$(date +%s%N); node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/$f.test.js > .fankeel/build/task-20261117T162222/scratch/g-repo-$f.tap 2>&1; c=$?; echo "$f $(( ($(date +%s%N)-s)/1000000 )) exit=$c"; done | tee .fankeel/build/task-20261117T162222/scratch/g-repo-before.txt; grep -v ' exit=0$' .fankeel/build/task-20261117T162222/scratch/g-repo-before.txt; echo "red $?"
```

   每行帶 `exit=<code>`；最後一行 `red 1` 表示 12 檔都是 exit 0。有任何 `exit=` 不是 0 的檔，先看它的 `g-repo-<檔名>.tap`，那是改前就紅、不是本組造成的，寫進 `ledger.js complete 1` 的備註再往下。

6. Commit：`test(repo): template repositories copied per test, real git binary first on PATH`。

## Task 2: ledger、worktree、card-route、profile、task-control 七個檔改用樣板

**Files:**
- Read: `tests/helpers/repo.js` — Task 1 的 `init`，本任務只呼叫、不改
- Read: `tests/repo-template.test.js` — `init` 各種 `opts` 的用法範例
- Test: `tests/ledger-ranges.test.js`
- Test: `tests/ledger-lint.test.js`
- Test: `tests/ledger.test.js`
- Test: `tests/worktree-paths.test.js`
- Test: `tests/card-route-e2e.test.js`
- Test: `tests/profile.test.js`
- Test: `tests/task-control.test.js`

**Interfaces:**
- Consumes: `init(dir: string, opts?: { branch?: string, commit?: boolean | string, files?: Record<string, string> }) → string`（Task 1，`tests/helpers/repo.js`）
- Produces: 這七個檔不再有 `'init', '-q'` 的 git 呼叫，且都 `require('./helpers/repo.js')`（Task 3 的守門測試讀這兩件事）

**Dispatch:** implementer, sonnet — 每處都是照下面的行號把幾行換成一行，plan 有逐處程式碼。

每個檔都先在 `const tmp = require('./tmp.js');` 那行下面加一行 require（行號是 20fa06391 的；由下往上改，行號不會跑）。

1. 先跑一次這七個檔，確認改前全綠（紅的先記下，不是本任務造成的）：

```
cd F:/ymlab/fankeel && node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/ledger-ranges.test.js tests/ledger-lint.test.js tests/ledger.test.js tests/worktree-paths.test.js tests/card-route-e2e.test.js tests/profile.test.js tests/task-control.test.js
```

2. Write `tests/ledger-ranges.test.js`。第 252-255 行（`freshRepo` 的 init 與三個 config）換成下面一行，第 231-234 行（`@slow` 那條測試裡同樣的四行）也換成同一行；第 18 行下加 require：

   In `tests/ledger-ranges.test.js`, line 18 之下：

```js
const repos = require('./helpers/repo.js');
```

   In `tests/ledger-ranges.test.js`, 第 252-255 行與第 231-234 行各換成：

```js
  repos.init(dir);
```

3. Write `tests/ledger-lint.test.js`。第 60-63 行（`freshRepo` 本體）換成一行，第 18 行下加 require：

   In `tests/ledger-lint.test.js`, line 18 之下：

```js
const repos = require('./helpers/repo.js');
```

   In `tests/ledger-lint.test.js`, 第 60-63 行換成：

```js
  repos.init(dir);
```

4. Write `tests/ledger.test.js`。第 384-387 行（`freshRepo` 本體）換成一行，第 17 行下加 require：

   In `tests/ledger.test.js`, line 17 之下：

```js
const repos = require('./helpers/repo.js');
```

   In `tests/ledger.test.js`, 第 384-387 行換成：

```js
  repos.init(dir);
```

5. Write `tests/worktree-paths.test.js`。第 12 行下加 require；第 101-104 行換成 `repos.init(other);`，第 99 行換成 `repos.init(root);`，第 83-86 行與第 47-50 行各換成 `repos.init(root);`：

   In `tests/worktree-paths.test.js`, line 12 之下：

```js
const repos = require('./helpers/repo.js');
```

   In `tests/worktree-paths.test.js`, 第 101-104 行換成：

```js
  repos.init(other);
```

   In `tests/worktree-paths.test.js`, 第 99 行、第 83-86 行、第 47-50 行各換成：

```js
  repos.init(root);
```

6. Write `tests/card-route-e2e.test.js`。三個測試（第 43-48、100-105、120-125 行）各是 init、兩個 config、寫 README.md、add、commit `init` 六行，各換成一行；第 12 行下加 require：

   In `tests/card-route-e2e.test.js`, line 12 之下：

```js
const repos = require('./helpers/repo.js');
```

   In `tests/card-route-e2e.test.js`, 第 120-125 行、第 100-105 行、第 43-48 行各換成：

```js
    repos.init(dir, { commit: 'init', files: { 'README.md': '# r\n' } });
```

7. Write `tests/profile.test.js`。六處都是 `g('init', '-q', '-b', 'main');` 加下一行的 `commit --allow-empty -m init`，兩行換成一行（`g` 的宣告留著，後面的 checkout、merge 還在用；只剩宣告沒人用的那幾條也留著，不在本任務範圍）。第 9 行下加 require：

   In `tests/profile.test.js`, line 9 之下：

```js
const repos = require('./helpers/repo.js');
```

   In `tests/profile.test.js`, 第 753-754 行換成：

```js
    repos.init(d, { commit: 'init' });
```

   In `tests/profile.test.js`, 第 729-730 行換成：

```js
    repos.init(app, { commit: 'init' });
```

   In `tests/profile.test.js`, 第 642-643 行、第 196-197 行、第 175-176 行、第 66-67 行各換成：

```js
    repos.init(d, { commit: 'init' });
```

8. Write `tests/task-control.test.js`。第 18 行下加 require；第 993-994、974-975、931-932 行（`init -b main` 加 `commit --allow-empty -m base`）各換成一行；第 911 行換成 `repos.init(dir);`（下面寫檔、add、commit 照舊）；第 845-846、777-778 行各換成一行：

   In `tests/task-control.test.js`, line 18 之下：

```js
const repos = require('./helpers/repo.js');
```

   In `tests/task-control.test.js`, 第 993-994 行、第 974-975 行、第 931-932 行各換成：

```js
  repos.init(dir, { commit: 'base' });
```

   In `tests/task-control.test.js`, 第 911 行換成：

```js
  repos.init(dir);
```

   In `tests/task-control.test.js`, 第 845-846 行、第 777-778 行各換成：

```js
  repos.init(dir, { commit: 'init' });
```

9. 確認七個檔裡已沒有 git init：

```
cd F:/ymlab/fankeel && grep -nE "['\"]init['\"]\s*,\s*['\"]-q" tests/ledger-ranges.test.js tests/ledger-lint.test.js tests/ledger.test.js tests/worktree-paths.test.js tests/card-route-e2e.test.js tests/profile.test.js tests/task-control.test.js; echo "exit $?"
```

   印出 `exit 1`（沒有任何一行）才算完。

10. Run it and watch it pass：步驟 1 那條指令，七個檔全綠。

11. Commit：`test(repo): ledger, worktree, card-route, profile and task-control copy the template`。

## Task 3: survey、orient、map、docs-check、todo-check-folder 改用樣板，加守門測試與前後對照

**Files:**
- Read: `tests/helpers/repo.js` — Task 1 的 `init`，本任務只呼叫、不改
- Read: `tests/ledger-ranges.test.js` — 守門測試讀它（Task 2 改過的檔）
- Read: `tests/ledger-lint.test.js` — 守門測試讀它（Task 2 改過的檔）
- Read: `tests/ledger.test.js` — 守門測試讀它（Task 2 改過的檔）
- Read: `tests/worktree-paths.test.js` — 守門測試讀它（Task 2 改過的檔）
- Read: `tests/card-route-e2e.test.js` — 守門測試讀它（Task 2 改過的檔）
- Read: `tests/profile.test.js` — 守門測試讀它（Task 2 改過的檔）
- Read: `tests/task-control.test.js` — 守門測試讀它（Task 2 改過的檔）
- Test: `tests/survey.test.js`
- Test: `tests/orient.test.js`
- Test: `tests/map.test.js`
- Test: `tests/docs-check.test.js`
- Test: `tests/todo-check-folder.test.js`
- Test: `tests/repo-template.test.js`

**Interfaces:**
- Consumes: `init(dir: string, opts?: { branch?: string, commit?: boolean | string, files?: Record<string, string> }) → string`（Task 1）；Task 2 的 Produces：七個檔不再有 `'init', '-q'` 的 git 呼叫且都 `require('./helpers/repo.js')`
- Produces: none

**Dispatch:** implementer, sonnet — 逐處換行與一條守門測試，plan 有全部程式碼。

1. Write the failing test。在 `tests/repo-template.test.js` 檔尾加守門測試：

   In `tests/repo-template.test.js`, 檔尾加：

```js
// test-25's control in the other direction: a converted file that goes back
// to building its own repositories fails here, by name.
const CONVERTED = ['card-route-e2e', 'docs-check', 'ledger', 'ledger-lint', 'ledger-ranges', 'map',
  'orient', 'profile', 'survey', 'task-control', 'todo-check-folder', 'worktree-paths'];

test('the converted test files take their repositories from the template, not git init', () => {
  for (const name of CONVERTED) {
    const text = fs.readFileSync(path.join(__dirname, name + '.test.js'), 'utf8');
    assert.doesNotMatch(text, /['"]init['"]\s*,\s*['"]-q/, name + '.test.js still runs git init');
    assert.match(text, /require\('\.\/helpers\/repo\.js'\)/, name + '.test.js does not require tests/helpers/repo.js');
  }
});
```

2. Run it and watch it fail（survey、orient、map、docs-check、todo-check-folder 五個名字）：

```
cd F:/ymlab/fankeel && node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/repo-template.test.js
```

3. Write `tests/survey.test.js`。第 14 行下加 require；底下十處 `execFileSync('git', ['init', '-q'], { cwd: X });` 各換成 `repos.init(X);`，其他行不動。由下往上：第 834 行（`sub`）、829（`alpha`）、521（`inner`）、491（`inner`）、457（`inner`）、436（`inner`）、355（`root`）、331（`root`）、309（`inner`）、21（`root`）：

   In `tests/survey.test.js`, line 14 之下：

```js
const repos = require('./helpers/repo.js');
```

   In `tests/survey.test.js`, 第 834 行換成：

```js
  repos.init(sub);
```

   In `tests/survey.test.js`, 第 829 行換成：

```js
  repos.init(alpha);
```

   In `tests/survey.test.js`, 第 521、491、457、436、309 行各換成：

```js
  repos.init(inner);
```

   In `tests/survey.test.js`, 第 355、21 行各換成：

```js
  repos.init(root);
```

   In `tests/survey.test.js`, 第 331 行（迴圈裡，縮排四格）換成：

```js
    repos.init(root);
```

4. Write `tests/orient.test.js`。第 11 行下加 require；由下往上改：

   In `tests/orient.test.js`, line 11 之下：

```js
const repos = require('./helpers/repo.js');
```

   In `tests/orient.test.js`, 第 550-556 行的 `initGit` 整個換成：

```js
function initGit(dir) {
  repos.init(dir);
  return { cwd: dir, stdio: ['ignore', 'ignore', 'ignore'] };
}
```

   In `tests/orient.test.js`, 第 528 行換成：

```js
  repos.init(sub);
```

   In `tests/orient.test.js`, 第 523 行換成：

```js
  repos.init(alpha);
```

   In `tests/orient.test.js`, 第 467 行（迴圈裡，縮排四格）換成：

```js
    repos.init(inner);
```

   In `tests/orient.test.js`, 第 460 行換成：

```js
  repos.init(root);
```

   In `tests/orient.test.js`, 第 355-357 行（`try` 裡的 init 與兩個 config）換成下面一行，第 358-359 行的 add 與 commit 照舊：

```js
    repos.init(root);
```

   In `tests/orient.test.js`, 第 274 行換成：

```js
  repos.init(path.join(root, 'solo'));
```

5. Write `tests/map.test.js`。第 16 行下加 require；第 454-459 行（init、兩個 config、寫 a.md、add、commit `first`）換成一行，第 460 行起的 `git(['rev-parse', …])` 照舊；第 217 行換成一行；第 203-209 行（init、兩個 config、mkdir docs、寫 docs/real.md、add、commit `first`）換成一行，第 202 行的 `git` 宣告留著：

   In `tests/map.test.js`, line 16 之下：

```js
const repos = require('./helpers/repo.js');
```

   In `tests/map.test.js`, 第 454-459 行換成：

```js
  repos.init(dir, { commit: 'first', files: { 'a.md': '# a' } });
```

   In `tests/map.test.js`, 第 217 行換成：

```js
  repos.init(stale);
```

   In `tests/map.test.js`, 第 203-209 行換成：

```js
  repos.init(root, { commit: 'first', files: { 'docs/real.md': '# real' } });
```

6. Write `tests/docs-check.test.js`。第 22 行下加 require；第 443、135、83 行的 `execFileSync('git', ['init', '-q'], { cwd: root });` 各換成一行：

   In `tests/docs-check.test.js`, line 22 之下：

```js
const repos = require('./helpers/repo.js');
```

   In `tests/docs-check.test.js`, 第 443、135、83 行各換成：

```js
  repos.init(root);
```

7. Write `tests/todo-check-folder.test.js`。第 14 行下加 require；七處 `git(X, ['init', '-q']);`（第 264、255、210、206、193、175、164 行）各換成 `repos.init(X);`，後面的 add、commit 經檔內的 `git` 照舊（它帶日期環境變數）：

   In `tests/todo-check-folder.test.js`, line 14 之下：

```js
const repos = require('./helpers/repo.js');
```

   In `tests/todo-check-folder.test.js`, 第 206 行換成：

```js
  repos.init(fresh);
```

   In `tests/todo-check-folder.test.js`, 第 264、255、210、193、175、164 行各換成：

```js
  repos.init(dir);
```

8. Run it and watch it pass：

```
cd F:/ymlab/fankeel && node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/repo-template.test.js tests/survey.test.js tests/orient.test.js tests/map.test.js tests/docs-check.test.js tests/todo-check-folder.test.js
```

9. 量改後的每檔秒數，和 Task 1 第 5 步的 `g-repo-before.txt` 並排：

```
cd F:/ymlab/fankeel && for f in card-route-e2e docs-check ledger ledger-lint ledger-ranges map orient profile survey task-control todo-check-folder worktree-paths; do s=$(date +%s%N); node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/$f.test.js > .fankeel/build/task-20261117T162222/scratch/g-repo-$f.tap 2>&1; c=$?; echo "$f $(( ($(date +%s%N)-s)/1000000 )) exit=$c"; done > .fankeel/build/task-20261117T162222/scratch/g-repo-after.txt; grep -v ' exit=0$' .fankeel/build/task-20261117T162222/scratch/g-repo-after.txt; echo "red $?"; join .fankeel/build/task-20261117T162222/scratch/g-repo-before.txt .fankeel/build/task-20261117T162222/scratch/g-repo-after.txt | awk '{b+=$2; a+=$4; print} END {print "total", b, a}'
```

   `red 1` 才算綠：12 檔改後都是 exit 0。有不是 0 的就停下，看那個檔的 `g-repo-<檔名>.tap`，修好再量。

   把 `total` 那行（改前、改後毫秒）寫進 `ledger.js complete 3` 的備註。兩份量測要在機器負載相近時跑；`total` 改後不到改前的一半時照實寫下，不改數字——建倉庫本身減半由第 1 步檔裡的計時測試把關。

10. Commit：`test(repo): survey, orient, map, docs-check and todo-check-folder copy the template; guard the twelve`。

## Coverage

| promise | task |
|---|---|
| (1) 每個測試檔建一份樣板倉庫，每個測試 fs.cpSync 複製 | Task 1（`init`、`template`），Task 2、Task 3（12 個檔改用） |
| (2) 直接呼叫真的 git.exe，不走 cmd\git.exe | Task 1（`findGit`、`GIT`、PATH 前置；找不到時退回 `git`） |
| (3) 每個倉庫的 git 啟動從 7 次降到 3 到 4 次，靠環境變數或 -c | Task 1（身分寫進樣板 config、`gitEnv` 的 `GIT_CONFIG_*`；每個複製出的倉庫建立時 0 次 git） |
| (4) 先從最花時間的 15 個檔做起 | Task 2、Task 3 做 12 個；`tests/argv.test.js`、`tests/stages.test.js`、`tests/init-entry.test.js` 在 20fa06391 沒有 git 呼叫 — struck — 沒有可換的建倉庫；見 notes |
| 完成條件：那 15 個檔的建倉庫總秒數比改前少一半以上（suite 的每檔秒數前後對照），且全綠 | Task 1 第 5 步、Task 3 第 9 步（前後對照），Task 1 計時測試（建倉庫本身） |
| 改回每測試 git init 對照就會失敗 | Task 1（計時對照測試）、Task 3（守門測試） |
| judgement §六：先解析出真正的 git 執行檔並放在測試子行程 PATH 的最前面 | Task 1 |
| judgement §六：身分與簽章設定改由環境帶入 | Task 1 |
| judgement §五第 7 項：關掉自動 gc 與維護、關掉簽章 | Task 1（`QUIET`）；不讀系統與全域設定 — struck — Git for Windows 的系統設定帶 `core.autocrlf` 等會改變測試讀回的內容，拿掉的風險大於省下的毫秒 |
