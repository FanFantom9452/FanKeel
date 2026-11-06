---
status: design-intent
last_verified: 2026-11-06
---

# 巡查 G：suite／commit／archive／skills 腳本小修 Implementation Plan

**Goal:** land 的版號沒升、瀏覽器路徑沒設、殘留 index.lock、未追蹤的 plan、SKILL 指到不存在的 reference 頁，五種情況都在腳本裡得到一行明確的提示或拒絕，不必讀堆疊或靠記憶。
**Architecture:** 五個互不相干的腳本各補一道檢查：`scripts/suite.js` 加一個 `preflight()`（先做 land-13 的版號檢查與 `--no-release`，再加 suite-4 的瀏覽器檢查）；`scripts/commit.js` 認出殘留鎖只印 `Remove-Item` 指令；`scripts/archive.js` 在搬之前查追蹤；`scripts/skills-check.js` 掃 reference 頁路徑。每個 task 自己的測試檔，互不共用。
**Tech Stack:** Node.js（`node:test`、`node:assert/strict`），無外部相依；`package.json` 版本 0.174.1。
**Spec:** [../records/task-20261106T132155/survey.md](../records/task-20261106T132155/survey.md)

## Global Constraints

- `package.json` 的 `scripts.test` 是 `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`；`test:fast` 加 `--test-skip-pattern=@slow`。起子行程或跑 git 的測試名稱結尾要有 ` @slow`（例：`tests/commit.test.js:38` 的 `commits the listed paths only, and leaves what was already staged staged @slow`）。
- 不加相依套件；腳本用 `node:` 內建模組。`scripts/` 與 `lib/` 縮排 4 空白、`'use strict';`、單引號；`tests/suite*.test.js` 縮排 2 空白，`tests/archive.test.js`、`tests/commit.test.js` 縮排 4 空白，新測試檔跟著同類檔案。
- 測試用 `tests/tmp.js` 的 `tmp(prefix)` 建暫存目錄；呼叫 `scripts/suite.js` 的 `main()` 的測試檔開頭要有 `process.env.FANKEEL_SUITE_LOCK = path.join(tmp('fankeel-suitelock-'), 'suite.lock'); delete process.env.FANKEEL_SUITE_HELD;`（`tests/suite.test.js:13-15`），否則會去等本機真正的 suite 鎖。
- 一個 task 的實作者只跑自己的測試檔（`node --test tests/<檔>`），不跑全套；全套由 land 跑一次。
- commit 訊息格式：`fix: <說明>`（patch）；發版（`node scripts/version.js <x.y.z>` 與 `chore: <x.y.z> ...` commit）由 land 的步驟 2a 做，task 內只 commit 自己的檔。本計畫整體是 patch。
- commit-5 使用者 2026-11-06 定案：殘留 `.git/index.lock` 只印 PowerShell `Remove-Item` 指令給使用者，絕不自動刪除（`docs/90-agent/judgements/2026-11-06-retro-all-decision-todos.md` 比較表；與 0.170.0 的 reversible git hard stops 方向一致）。
- 判官裁定（同檔，不重判）：land-13 做程式半邊、文字不加；suite-4 未設警告、設了但不是檔案則拒絕、永遠檢查；archive-1 提示不自動 `git add`。
- `lib/skills.js` 是純函式、`scripts/skills-check.js` 是讀檔案系統的薄殼（兩檔頂端註解）；新增的檢查照這個分工。

## Risks

- land-13 的比較若照字面「package.json 版號等於最後 release commit 的版號就拒絕」，正確順序（先 bump、commit `chore: x.y.z`、再跑 suite）之後兩者永遠相等，會把對的順序也擋掉 — Task 1 — 改比「最後 release commit 之後有沒有 `.md` 以外的檔案變動」：有變動且版號仍是那個 release 的版號才拒絕；先確認 `git diff --name-only <release sha> HEAD` 在 bump 剛 commit 完時是空的。
- Task 1 的 `lib/release.js` 要重用 `scripts/version.js` 的 `changes()`（lib 引用 scripts，方向少見）— Task 1 — `scripts/version.js` 檔尾有 `require.main === module` 守衛，require 不會執行 main；測試要確認 `require('../lib/release.js')` 不印東西。
- suite-4 的警告若寫進 `main()` 回傳的 `text`，會讓既有測試對輸出的逐行斷言（`tests/suite-owner.test.js:42`、`tests/suite-tap-line.test.js`）在沒設 `FANKEEL_BROWSER` 的機器上變紅 — Task 2 — 警告寫到 stderr，不進 `text`；拒絕才進 `text`。
- Task 1 與 Task 2 都改 `scripts/suite.js` — 兩者依序（Task 2 排在 Task 1 後，`ledger.js ready` 會因共用檔案自動排先後）— Task 2 開工前先讀 Task 1 留下的 `preflight()`。
- 本計畫要改的檔都在索引 G 列的 files 欄內（`scripts/suite.js`、`scripts/commit.js`、`scripts/archive.js`、`scripts/skills-check.js`）；新增的 `lib/release.js`、`lib/skills.js` 的新函式與五個新測試檔不在別組的 files 欄。none found 於跨組檔案。
- commit-5 只處理 `main()` 迴圈裡的 `git add`／`git commit` 失敗；`landWorktree()`（`worktree <path>` 區塊）的失敗是另一個 git 目錄的鎖，這次不處理 — Task 3 — 不擴大範圍。

## Task 1: suite.js 在 land 階段擋沒升版號的全套（land-13）

**Files:**
- Modify: `scripts/suite.js` — 新增 `--no-release` 選項、`preflight()`，並更新檔頭用法註解
- Modify: `lib/release.js` — 新檔，`unbumped(tree)`
- Read: `scripts/version.js` — 重用 `changes()` 找最後一個 release commit
- Test: `tests/suite-release.test.js`

**Interfaces:**
- Consumes: `changes(root) → { since: { sha, subject } | null, commits } | null`（`scripts/version.js`）
- Produces: `unbumped(tree) → string | null`（`lib/release.js`，字串是拒絕的整句話）；`preflight(values, data, tree) → { text, ok: false } | null`（`scripts/suite.js` 內部）；CLI 旗標 `--no-release`

**Dispatch:** implementer, sonnet — 計畫帶了完整程式碼，是轉錄加測試。

1. Write the failing test. Create `tests/suite-release.test.js`:

```js
'use strict';
// land-13: suite.js at the land stage refuses a whole run when the code changed since the
// last release commit and package.json still carries that release's number.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const release = require('../lib/release.js');
const tmp = require('./tmp.js');

process.env.FANKEEL_SUITE_LOCK = path.join(tmp('fankeel-suitelock-'), 'suite.lock');
delete process.env.FANKEEL_SUITE_HELD;
const { main } = require('../scripts/suite.js');

const OK = 'node -e "process.exit(0)"';
const git = (dir, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();

function repo(version) {
  const dir = tmp('fankeel-release-');
  git(dir, ['init', '-q']);
  fs.mkdirSync(path.join(dir, '.fankeel'));
  fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'build/\n');
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', version, scripts: { test: 'node --test' } }));
  git(dir, ['add', '.']);
  git(dir, ['commit', '-qm', 'chore: ' + version + ' first']);
  return dir;
}

function codeChange(dir, name) {
  fs.writeFileSync(path.join(dir, name), 'x\n');
  git(dir, ['add', '.']);
  git(dir, ['commit', '-qm', 'feat: ' + name]);
}

function session(dir, id, stage) {
  registry.writeSession(dir, id, { task: 't', stage, active: true, started: '2026-11-06T09:30:12.345Z' });
}

test('unbumped is null with no release commit, and null right after the bump is committed @slow', () => {
  const none = tmp('fankeel-release-none-');
  git(none, ['init', '-q']);
  fs.writeFileSync(path.join(none, 'package.json'), '{"version":"0.1.0"}');
  git(none, ['add', '.']);
  git(none, ['commit', '-qm', 'feat: a']);
  assert.equal(release.unbumped(none), null);
  const dir = repo('0.1.0');
  assert.equal(release.unbumped(dir), null);
  codeChange(dir, 'a.js');
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', version: '0.1.1', scripts: { test: 'node --test' } }));
  git(dir, ['add', '.']);
  git(dir, ['commit', '-qm', 'chore: 0.1.1 bump']);
  assert.equal(release.unbumped(dir), null);
});

test('unbumped names the changed file and the old number when code changed since the release @slow', () => {
  const dir = repo('0.1.0');
  codeChange(dir, 'a.js');
  assert.match(release.unbumped(dir), /a\.js changed since .*chore: 0\.1\.0.*still says 0\.1\.0.*--no-release/s);
});

test('a .md-only change since the release is not a code change @slow', () => {
  const dir = repo('0.1.0');
  fs.writeFileSync(path.join(dir, 'notes.md'), 'x\n');
  git(dir, ['add', '.']);
  git(dir, ['commit', '-qm', 'docs: notes']);
  assert.equal(release.unbumped(dir), null);
});

test('suite.js at land refuses an unbumped tree, and --no-release runs it anyway @slow', () => {
  const dir = repo('0.1.0');
  codeChange(dir, 'a.js');
  session(dir, 'abcdef0301', 'land');
  const refused = main(['--session', 'abcdef0301', '--root', dir, '--command', OK]);
  assert.equal(refused.ok, false);
  assert.match(refused.text, /^suite: .*a\.js changed since/);
  const bypass = main(['--session', 'abcdef0301', '--root', dir, '--command', OK, '--no-release']);
  assert.equal(bypass.ok, true, bypass.text);
});

test('suite.js outside the land stage does not look at the version @slow', () => {
  const dir = repo('0.1.0');
  codeChange(dir, 'a.js');
  session(dir, 'abcdef0302', 'build');
  const r = main(['--session', 'abcdef0302', '--root', dir, '--command', OK]);
  assert.equal(r.ok, true, r.text);
});
```

2. Run `node --test tests/suite-release.test.js` and watch it fail (`Cannot find module '../lib/release.js'`).
3. Create `lib/release.js`:

```js
'use strict';

// lib/release.js: is the code this land ships under a version number that was already
// released? A release commit is `chore: <x.y.z> ...` (scripts/version.js RELEASE), and
// land's step 2a sets the number and commits it before the suite runs, so right after a
// correct bump the last release commit IS the current one. What gives a land away is code
// that changed after the last release commit while package.json still carries its number.

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { changes } = require('../scripts/version.js');

// null when the tree is fine or the project keeps no release commits; else the sentence
// that refuses the run.
function unbumped(tree) {
    let version;
    try {
        version = JSON.parse(fs.readFileSync(path.join(tree, 'package.json'), 'utf8')).version;
    } catch (e) {
        return null;
    }
    const found = changes(tree);
    if (!found || !found.since) return null;
    const last = /^chore: (\d+\.\d+\.\d+)\b/.exec(found.since.subject)[1];
    if (version !== last) {
        return 'package.json says ' + version + ' but the last release commit says ' + last + ' — commit the bump first (land step 2a), then run the suite; a land that does not release passes --no-release';
    }
    const diff = spawnSync('git', ['diff', '--name-only', found.since.sha, 'HEAD'], { windowsHide: true, cwd: tree, encoding: 'utf8' });
    if (diff.status !== 0) return null;
    const code = diff.stdout.split(/\r?\n/).filter((f) => f && !/\.md$/i.test(f));
    if (!code.length) return null;
    return code[0] + (code.length > 1 ? ' and ' + (code.length - 1) + ' more' : '') + ' changed since the release commit "' + found.since.subject
        + '" and package.json still says ' + version + ' — run `node scripts/version.js <next>` and commit it (land step 2a) before the suite; a land that does not release passes --no-release';
}

module.exports = { unbumped };
```

4. In `scripts/suite.js`, below the `const { worktreeOf } = require('../lib/guard.js');` line, add the require:

```js
const release = require('../lib/release.js');
```

5. In `scripts/suite.js`, above `function main(argv) {`, add:

```js
// Checks made before a run starts, in this order. Returns the refusal as a result, else null.
// A note that does not stop the run goes to stderr, so main()'s text keeps its shape.
function preflight(values, data, tree) {
    if (data.stage === 'land' && !values['no-release']) {
        const why = release.unbumped(tree);
        if (why) return { text: 'suite: ' + why, ok: false };
    }
    if (data.stage === 'land' && values.fast) {
        process.stderr.write('suite: --fast at the land stage — land refuses a fast record; run it without --fast\n');
    }
    return null;
}

```

6. In `scripts/suite.js`'s `main()`, add `'no-release': { type: 'boolean' }` to the `options` object after `nightly: { type: 'boolean' }`, and after the line `if (values.wait !== undefined) return waitForRun(values, root, data, tree);` add:

```js
    const stop = preflight(values, data, tree);
    if (stop) return stop;
```

7. In the header comment of `scripts/suite.js`, change the usage line `//   node scripts/suite.js --session <id> [--command "<test command>"] [--root <dir>] [--tree <dir>] [--check] [--fast] [--coverage]` to end with `[--coverage] [--no-release]`, and after the `--check runs no test ...` paragraph add the comment lines:

```js
// At the land stage (the entry's stage) a run is refused when code changed since the last
// `chore: <x.y.z>` release commit and package.json still carries that number (lib/release.js
// unbumped) — land bumps first. --no-release skips the check for a land that does not release;
// --fast at land prints a warning to stderr, since land refuses a fast record.
```

8. Run `node --test tests/suite-release.test.js` and watch it pass; run `node --test tests/suite.test.js tests/suite-tiers.test.js` to confirm the existing suite tests stay green (their fixtures have no release commit).
9. Commit `fix: suite.js refuses an unbumped land run, --no-release skips it`.
10. `node F:/ymlab/fankeel-dist/scripts/todo.js done land-13`

## Task 2: suite.js 檢查 FANKEEL_BROWSER（suite-4）

**Files:**
- Modify: `scripts/suite.js` — 把 `browserProblem()` 接進 Task 1 的 `preflight()`，檔頭註解補一段
- Read: `scripts/render.js` — 它在 `FANKEEL_BROWSER` 未設時默默退到 Edge／Chrome／playwright（`render.js:84-98`）
- Test: `tests/suite-browser.test.js`

**Interfaces:**
- Consumes: Task 1 留下的 `preflight(values, data, tree)` 與 `process.stderr` 警告慣例
- Produces: `browserProblem(env) → { error } | { warn } | null`（由 `scripts/suite.js` 匯出）

**Dispatch:** implementer, sonnet — 計畫帶了完整程式碼，是轉錄加測試。

1. Write the failing test. Create `tests/suite-browser.test.js`:

```js
'use strict';
// suite-4: suite.js says so when FANKEEL_BROWSER is unset (a warning on stderr) and refuses
// when it is set to something that is not a file.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

process.env.FANKEEL_SUITE_LOCK = path.join(tmp('fankeel-suitelock-'), 'suite.lock');
delete process.env.FANKEEL_SUITE_HELD;
const { main, browserProblem } = require('../scripts/suite.js');

const OK = 'node -e "process.exit(0)"';
const SCRIPT = path.join(__dirname, '..', 'scripts', 'suite.js');

function repo() {
  const dir = tmp('fankeel-browser-');
  const git = (args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir });
  git(['init', '-q']);
  fs.mkdirSync(path.join(dir, '.fankeel'));
  fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'build/\n');
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'node --test' } }));
  git(['add', '.']);
  git(['commit', '-qm', 'a']);
  registry.writeSession(dir, 'abcdef0401', { task: 't', stage: 'build', active: true, started: '2026-11-06T09:30:12.345Z' });
  return dir;
}

test('browserProblem: unset warns, a missing path errors, a real file is fine', () => {
  assert.match(browserProblem({}).warn, /^FANKEEL_BROWSER is not set/);
  assert.match(browserProblem({ FANKEEL_BROWSER: '' }).warn, /^FANKEEL_BROWSER is not set/);
  assert.match(browserProblem({ FANKEEL_BROWSER: path.join(tmp('fankeel-nobrowser-'), 'chrome.exe') }).error, /^FANKEEL_BROWSER is set to .*chrome\.exe, which is not a file/);
  assert.equal(browserProblem({ FANKEEL_BROWSER: process.execPath }), null);
});

test('suite.js refuses a FANKEEL_BROWSER that is not a file, and runs with a real one @slow', () => {
  const dir = repo();
  const was = process.env.FANKEEL_BROWSER;
  try {
    process.env.FANKEEL_BROWSER = path.join(dir, 'no-such-chrome.exe');
    const refused = main(['--session', 'abcdef0401', '--root', dir, '--command', OK]);
    assert.equal(refused.ok, false);
    assert.match(refused.text, /^suite: FANKEEL_BROWSER is set to .*no-such-chrome\.exe, which is not a file/);
    process.env.FANKEEL_BROWSER = process.execPath;
    assert.equal(main(['--session', 'abcdef0401', '--root', dir, '--command', OK]).ok, true);
  } finally {
    if (was === undefined) delete process.env.FANKEEL_BROWSER; else process.env.FANKEEL_BROWSER = was;
  }
});

test('the CLI prints the unset warning on stderr and still runs the suite @slow', () => {
  const dir = repo();
  const env = { ...process.env, FANKEEL_SUITE_LOCK: path.join(tmp('fankeel-suitelock-'), 'suite.lock') };
  delete env.FANKEEL_BROWSER;
  delete env.FANKEEL_SUITE_HELD;
  const r = spawnSync(process.execPath, [SCRIPT, '--session', 'abcdef0401', '--root', dir, '--command', OK], { encoding: 'utf8', env });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stderr, /^suite: FANKEEL_BROWSER is not set — render tests fall back to Edge or Chrome and may fail on a machine where they differ/m);
  assert.match(r.stdout, /^suite: ok @ /m);
});
```

2. Run `node --test tests/suite-browser.test.js` and watch it fail (`browserProblem` is not a function).
3. In `scripts/suite.js`, above `function preflight(`, add:

```js
// suite-4: the suite's render tests start whatever scripts/render.js finds, and without
// FANKEEL_BROWSER that is Edge, where they fail and read as "the environment". Unset is a
// warning; set to something that is not a file is a refusal. Checked on every run, because the
// scripts the suite runs are not listed here to say which of them render.
function browserProblem(env) {
    const given = env.FANKEEL_BROWSER;
    if (!given) return { warn: 'FANKEEL_BROWSER is not set — render tests fall back to Edge or Chrome and may fail on a machine where they differ; set it to the full path of chrome.exe' };
    let isFile = false;
    try { isFile = fs.statSync(given).isFile(); } catch (e) { /* not there */ }
    return isFile ? null : { error: 'FANKEEL_BROWSER is set to ' + given + ', which is not a file — set it to the full path of chrome.exe' };
}

```

4. In `scripts/suite.js`, replace the whole `preflight` function from Task 1 with:

```js
function preflight(values, data, tree) {
    if (data.stage === 'land' && !values['no-release']) {
        const why = release.unbumped(tree);
        if (why) return { text: 'suite: ' + why, ok: false };
    }
    const browser = browserProblem(process.env);
    if (browser && browser.error) return { text: 'suite: ' + browser.error, ok: false };
    if (browser) process.stderr.write('suite: ' + browser.warn + '\n');
    if (data.stage === 'land' && values.fast) {
        process.stderr.write('suite: --fast at the land stage — land refuses a fast record; run it without --fast\n');
    }
    return null;
}
```

5. In `scripts/suite.js`, change the last line `module.exports = { main, waitLine };` to:

```js
module.exports = { main, waitLine, browserProblem };
```

6. In the header comment of `scripts/suite.js`, after the lines Task 1 added about `--no-release`, add:

```js
// A run also checks FANKEEL_BROWSER: unset prints a warning on stderr (render tests then fall
// back to Edge), set to something that is not a file is refused. --check, --wait and --nightly
// run no test of this tree's and skip it.
```

7. Run `node --test tests/suite-browser.test.js tests/suite-release.test.js` and watch both pass; run `node --test tests/suite-owner.test.js tests/suite-tap-line.test.js tests/suite-tiers.test.js` to confirm the existing text assertions hold.
8. Commit `fix: suite.js says so when FANKEEL_BROWSER is unset or not a file`.
9. `node F:/ymlab/fankeel-dist/scripts/todo.js done suite-4`

## Task 3: commit.js 認殘留 index.lock 並印 Remove-Item 指令（commit-5）

**Files:**
- Modify: `scripts/commit.js` — 新增 `staleLockHint()`，接進 `main()` 迴圈裡 `git add`／`git commit` 的失敗訊息，匯出
- Test: `tests/commit-lock.test.js`

**Interfaces:**
- Consumes: `main`'s local `git(args)` runner（`run(topDir, ...)`，回傳 `spawnSync` 結果）
- Produces: `staleLockHint(git, dir, text, now = Date.now()) → string | null`（`scripts/commit.js` 匯出）

**Dispatch:** implementer, sonnet — 計畫帶了完整程式碼，是轉錄加測試。

1. Write the failing test. Create `tests/commit-lock.test.js`:

```js
'use strict';
// commit-5: a 0-byte .git/index.lock older than a few minutes, named by git's own failure, gets
// the one PowerShell line that removes it; commit.js never removes it itself.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const commit = require('../scripts/commit.js');
const tmp = require('./tmp.js');

function git(dir, ...args) {
    return execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
}

function repo() {
    const dir = tmp('fankeel-commit-lock-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'a1\n');
    git(dir, 'add', '.');
    git(dir, 'commit', '-qm', 'base');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'a2\n');
    return dir;
}

function request(body) {
    const file = path.join(tmp('fankeel-commit-lock-req-'), 'build-commit.md');
    fs.writeFileSync(file, body);
    return file;
}

function lockOf(dir, ageMs) {
    const lock = path.join(dir, '.git', 'index.lock');
    fs.writeFileSync(lock, '');
    const at = new Date(Date.now() - ageMs);
    fs.utimesSync(lock, at, at);
    return lock;
}

const runner = (dir) => (args) => require('node:child_process').spawnSync('git', args, { cwd: dir, encoding: 'utf8' });

test('staleLockHint prints the Remove-Item line for an old empty lock and leaves it in place @slow', () => {
    const dir = repo();
    const lock = lockOf(dir, 20 * 60 * 1000);
    const hint = commit.staleLockHint(runner(dir), dir, "fatal: Unable to create '" + lock + "': File exists.");
    assert.match(hint, /index\.lock is 0 bytes and 20 min old/);
    assert.ok(hint.includes("Remove-Item -Force '" + lock + "'"), hint);
    assert.ok(fs.existsSync(lock), 'commit.js must never delete the lock');
});

test('staleLockHint says nothing for a fresh lock, a non-empty lock, or an error that is not about the lock @slow', () => {
    const dir = repo();
    const lock = lockOf(dir, 10 * 1000);
    assert.equal(commit.staleLockHint(runner(dir), dir, 'Unable to create index.lock: File exists.'), null);
    fs.writeFileSync(lock, 'x');
    const at = new Date(Date.now() - 20 * 60 * 1000);
    fs.utimesSync(lock, at, at);
    assert.equal(commit.staleLockHint(runner(dir), dir, 'Unable to create index.lock: File exists.'), null);
    assert.equal(commit.staleLockHint(runner(dir), dir, 'fatal: pathspec did not match'), null);
});

test('a commit blocked by a stale lock fails with the Remove-Item line and the lock stays @slow', () => {
    const dir = repo();
    const lock = lockOf(dir, 20 * 60 * 1000);
    const file = request('a.txt\n\nfix: a\n');
    const r = commit.main([file], dir);
    assert.equal(r.code, 1);
    assert.match(r.text, /git add failed/);
    assert.ok(r.text.includes("Remove-Item -Force '" + lock + "'"), r.text);
    assert.ok(fs.existsSync(lock));
    assert.ok(fs.existsSync(file), 'the request file stays for the retry');
});
```

2. Run `node --test tests/commit-lock.test.js` and watch it fail (`staleLockHint` is not a function).
3. In `scripts/commit.js`, below the `formatMiss` function, add:

```js
// commit-5: a 0-byte .git/index.lock left behind (no git running, nothing to finish) stops every
// add and commit, and the controller's guard will not let it delete the file. When git's own
// message names index.lock and the lock is empty and older than STALE_LOCK_MS, say the PowerShell
// line that removes it — the user runs it. Never deleted here: a live git on another worktree or
// an editor's git integration can hold a young lock, and Windows cannot tell cheaply.
const STALE_LOCK_MS = 5 * 60 * 1000;
function staleLockHint(git, dir, text, now = Date.now()) {
    if (!/index\.lock/.test(text || '')) return null;
    const where = git(['rev-parse', '--git-path', 'index.lock']);
    if (where.status !== 0) return null;
    const lock = path.resolve(dir, where.stdout.trim());
    let stat;
    try { stat = fs.statSync(lock); } catch (e) { return null; }
    if (stat.size !== 0 || now - stat.mtimeMs < STALE_LOCK_MS) return null;
    const minutes = Math.floor((now - stat.mtimeMs) / 60000);
    return 'commit.js: ' + lock + ' is 0 bytes and ' + minutes + ' min old; if no git is running, remove it yourself (PowerShell): Remove-Item -Force \'' + lock.replace(/'/g, "''") + '\' — commit.js never deletes it';
}

```

4. In `scripts/commit.js`'s `main()`, right after the `const fail = (why) => ({ ... });` line inside the `for` loop, add:

```js
        const lockNote = (r) => {
            const hint = staleLockHint(git, topDir, (r.stderr || '') + (r.stdout || ''));
            return hint ? '\n' + hint : '';
        };
```

5. In `scripts/commit.js`, replace the line `if (add.status !== 0) return fail('git add failed: ' + oneLine(add.stderr));` (the one inside `main()`'s loop, which begins with `fail(`) with:

```js
        if (add.status !== 0) return fail('git add failed: ' + oneLine(add.stderr) + lockNote(add));
```

6. In `scripts/commit.js`, replace `if (made.status !== 0) return fail('git commit failed: ' + oneLine(made.stderr || made.stdout));` with:

```js
        if (made.status !== 0) return fail('git commit failed: ' + oneLine(made.stderr || made.stdout) + lockNote(made));
```

7. In `scripts/commit.js`, change the last line to:

```js
module.exports = { main, foldRenames, formatMiss, stagedGone, stagedModes, staleLockHint };
```

8. Run `node --test tests/commit-lock.test.js` and watch it pass; run `node --test tests/commit.test.js tests/commit-format.test.js` to confirm the existing commit tests stay green.
9. Commit `fix: commit.js prints the Remove-Item line for a stale index.lock`.
10. `node F:/ymlab/fankeel-dist/scripts/todo.js done commit-5`

## Task 4: archive.js 未追蹤的 plan 給一行提示（archive-1）

**Files:**
- Modify: `scripts/archive.js` — `check()` 在 `git mv` 之前先查追蹤
- Test: `tests/archive-tracked.test.js`

**Interfaces:**
- Consumes: `check(root, rel, dir)`、檔內的 `git(root, args)`（`execFileSync`，失敗會丟）
- Produces: `check` 對未追蹤檔回 `{ error: '<from> is not tracked by git — git add or commit this plan first' }`；`main` 因此印 `fankeel archive: ...` 並以 1 結束，不搬任何檔

**Dispatch:** implementer, sonnet — 計畫帶了完整程式碼，是轉錄加測試。

1. Write the failing test. Create `tests/archive-tracked.test.js`:

```js
'use strict';
// archive-1: an untracked plan is told "git add or commit it first" on one line, not a git mv stack.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { main } = require('../scripts/archive.js');

const DOCS_JSON = JSON.stringify({ buckets: [
    { path: 'docs/plans', role: 'plan' },
    { path: 'docs/archive', role: 'archive' },
] });
const PAGE = '---\nstatus: design-intent\n---\n\n# X\n';

function repo() {
    const root = tmp('fankeel-archive-tracked-');
    const git = (...a) => execFileSync('git', a, { cwd: root, stdio: 'ignore' });
    git('init', '-q');
    git('config', 'user.email', 'test@example.invalid');
    git('config', 'user.name', 'Test');
    for (const [rel, body] of [['.fankeel/docs.json', DOCS_JSON], ['docs/plans/2026-11-06-tracked.md', PAGE], ['docs/archive/.keep', '']]) {
        fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
        fs.writeFileSync(path.join(root, rel), body);
    }
    git('add', '-A');
    git('commit', '-qm', 'base');
    fs.writeFileSync(path.join(root, 'docs/plans/2026-11-06-new.md'), PAGE);
    return root;
}

test('an untracked plan is refused on one line, exit 1, and nothing moves @slow', () => {
    const root = repo();
    const r = main(['--root', root, 'docs/plans/2026-11-06-tracked.md', 'docs/plans/2026-11-06-new.md']);
    assert.equal(r.code, 1);
    assert.equal(r.text, 'fankeel archive: docs/plans/2026-11-06-new.md is not tracked by git — git add or commit this plan first');
    assert.ok(fs.existsSync(path.join(root, 'docs/plans/2026-11-06-tracked.md')), 'the tracked page moved before the batch was refused');
    assert.ok(fs.existsSync(path.join(root, 'docs/plans/2026-11-06-new.md')));
});

test('a plan that was only git added counts as tracked @slow', () => {
    const root = repo();
    execFileSync('git', ['add', 'docs/plans/2026-11-06-new.md'], { cwd: root });
    const r = main(['--root', root, 'docs/plans/2026-11-06-new.md']);
    assert.equal(r.code, 0, r.text);
    assert.ok(fs.existsSync(path.join(root, 'docs/archive/2026-11-06-new.md')));
});
```

2. Run `node --test tests/archive-tracked.test.js` and watch it fail (the first test sees a thrown `git mv` error, or exit 0 with a moved file).
3. In `scripts/archive.js`'s `check()`, after the line `if (!fs.existsSync(path.join(root, from))) return { error: from + ' is not there' };` add:

```js
    // archive-1: `git mv` on a file git does not know prints a stack; say what to do instead.
    // Staged counts as known, so the answer is `git add`, not necessarily a commit.
    try {
        git(root, ['ls-files', '--error-unmatch', '--', from]);
    } catch (e) {
        return { error: from + ' is not tracked by git — git add or commit this plan first' };
    }
```

4. Run `node --test tests/archive-tracked.test.js tests/archive.test.js` and watch both pass.
5. Commit `fix: archive.js tells an untracked plan to be added first`.
6. `node F:/ymlab/fankeel-dist/scripts/todo.js done archive-1`

## Task 5: skills-check 掃 SKILL.md 指到的 reference 頁是否存在（skills-7）

**Files:**
- Modify: `lib/skills.js` — 新增 `referencePages()` 與 `missingPages()`，匯出
- Modify: `scripts/skills-check.js` — `run()` 對每個 SKILL.md 收集 reference 頁路徑並把缺的併進 findings
- Test: `tests/skills-refs.test.js`

**Interfaces:**
- Consumes: `run(root) → { findings, scanned }`（`scripts/skills-check.js`），`REQUIRED_CORE`（`lib/skills.js`）
- Produces: `referencePages(text, file) → [{ path, file, line }]`；`missingPages(pages, exists) → [{ tag: 'missing-reference', file, line, fail: true, what }]`（`exists` 是 `(path) → boolean`）

**Dispatch:** implementer, sonnet — 計畫帶了完整程式碼，是轉錄加測試。

1. Write the failing test. Create `tests/skills-refs.test.js`:

```js
'use strict';
// skills-7: a docs/90-agent/reference/*.md path named in a SKILL.md has to exist, or skills-check fails.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { REQUIRED_CORE, referencePages, missingPages } = require('../lib/skills.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'skills-check.js');

function runCli(dir) {
  try {
    return { out: execFileSync(process.execPath, [SCRIPT, '--root', dir], { encoding: 'utf8' }), code: 0 };
  } catch (e) {
    return { out: e.stdout, code: e.status };
  }
}

// A tree naming every core script once through the <plugin>/ prefix, plus one extra line.
function tree(extraLine) {
  const dir = tmp('fankeel-skillrefs-');
  fs.mkdirSync(path.join(dir, 'scripts'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'skills', 'one'), { recursive: true });
  const lines = [];
  for (const name of REQUIRED_CORE) {
    fs.writeFileSync(path.join(dir, 'scripts', name), name === 'map.js' ? "// '--print' writes to stdout.\n" : '');
    lines.push('Run `<plugin>/scripts/' + name + '`.');
  }
  fs.writeFileSync(path.join(dir, 'skills', 'one', 'SKILL.md'), '# one\n\n' + lines.join('\n') + '\n' + extraLine + '\n');
  return dir;
}

test('referencePages finds a bare path and a markdown link, with their lines', () => {
  const text = 'a\nSee docs/90-agent/reference/model-choice.md.\n[x](../../docs/90-agent/reference/rationale-plan.md)\nnone <page>.md\n';
  assert.deepEqual(referencePages(text, 'skills/one/SKILL.md'), [
    { path: 'docs/90-agent/reference/model-choice.md', file: 'skills/one/SKILL.md', line: 2 },
    { path: 'docs/90-agent/reference/rationale-plan.md', file: 'skills/one/SKILL.md', line: 3 },
  ]);
});

test('missingPages reports only the pages exists() denies, as failing findings', () => {
  const pages = [
    { path: 'docs/90-agent/reference/here.md', file: 's', line: 1 },
    { path: 'docs/90-agent/reference/gone.md', file: 's', line: 2 },
  ];
  assert.deepEqual(missingPages(pages, (p) => p.endsWith('here.md')), [
    { tag: 'missing-reference', file: 's', line: 2, fail: true, what: 'docs/90-agent/reference/gone.md is named here and does not exist' },
  ]);
});

test('skills-check exits 1 on a reference page that does not exist, 0 once it does @slow', () => {
  const dir = tree('Details: docs/90-agent/reference/model-choice.md');
  const bad = runCli(dir);
  assert.equal(bad.code, 1);
  assert.match(bad.out, /missing-reference: skills\/one\/SKILL\.md:\d+  docs\/90-agent\/reference\/model-choice\.md is named here and does not exist/);
  fs.mkdirSync(path.join(dir, 'docs', '90-agent', 'reference'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'docs', '90-agent', 'reference', 'model-choice.md'), '# m\n');
  const good = runCli(dir);
  assert.equal(good.code, 0, good.out);
});
```

2. Run `node --test tests/skills-refs.test.js` and watch it fail (`referencePages is not a function`).
3. In `lib/skills.js`, above the final `module.exports = ...` line, add:

```js
// skills-7: a SKILL.md keeps a pointer to a reference page where the detail was moved, and a
// moved or renamed page breaks the pointer without a sound. Every
// docs/90-agent/reference/<name>.md named in the text, with its line; a `<page>.md` stand-in
// has no such name and is not one.
const REFERENCE_PAGE = /docs\/90-agent\/reference\/[A-Za-z0-9_][A-Za-z0-9_.\/-]*\.md/g;

function referencePages(text, file) {
    const pages = [];
    text.split(/\r?\n/).forEach((line, i) => {
        for (const m of line.matchAll(REFERENCE_PAGE)) pages.push({ path: m[0], file, line: i + 1 });
    });
    return pages;
}

// `exists` is the shell's: (path relative to the project root) → boolean.
function missingPages(pages, exists) {
    return pages.filter((p) => !exists(p.path)).map((p) => ({
        tag: 'missing-reference', file: p.file, line: p.line, fail: true,
        what: p.path + ' is named here and does not exist',
    }));
}

```

4. In `lib/skills.js`, change the last line to:

```js
module.exports = { REQUIRED_CORE, references, acceptedFlags, classify, referencePages, missingPages };
```

5. In `scripts/skills-check.js`, change the import line `const { REQUIRED_CORE, references, acceptedFlags, classify } = require('../lib/skills.js');` to:

```js
const { REQUIRED_CORE, references, acceptedFlags, classify, referencePages, missingPages } = require('../lib/skills.js');
```

6. In `scripts/skills-check.js`, in `run()` right below `const onePath = [];`, add:

```js
    const pages = [];
```

   Then in `scripts/skills-check.js`, in the loop, after the line `onePath.push(...onePathFindings(rel, text));`, add:

```js
        pages.push(...referencePages(text, rel));
```

7. In `scripts/skills-check.js`'s `run()`, replace the line `const findings = classify({ refs, present, accepted, core: REQUIRED_CORE }).concat(onePath);` with:

```js
    const findings = classify({ refs, present, accepted, core: REQUIRED_CORE })
        .concat(onePath, missingPages(pages, (p) => fs.existsSync(path.join(root, p))));
```

8. Run `node --test tests/skills-refs.test.js tests/skills-cli.test.js tests/skills.test.js` and watch them pass; run `node scripts/skills-check.js` and confirm the repository's own tree still exits 0 (all thirteen reference pages the skills name exist today).
9. Commit `fix: skills-check fails on a reference page no longer there`.
10. `node F:/ymlab/fankeel-dist/scripts/todo.js done skills-7`

## Coverage

| promise | task |
|---|---|
| land-13 — scripts/suite.js:7,22 無 --no-release | Task 1 |
| suite-4 — scripts/suite.js 無 FANKEEL_BROWSER 檢查，判官已判 | Task 2 |
| commit-5 — scripts/commit.js 無 index.lock 處理 | Task 3 |
| archive-1 — scripts/archive.js:44-56 只查 fs 不查追蹤，判決已定「提示」 | Task 4 |
| skills-7 — scripts/skills-check.js:20,119,126 不掃 reference 頁路徑 | Task 5 |
