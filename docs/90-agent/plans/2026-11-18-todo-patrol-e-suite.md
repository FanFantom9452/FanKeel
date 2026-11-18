---
status: design-intent
last_verified: 2026-11-18
---

# TODO 全表盤點 E 組 — suite 鎖與任務交件聯鎖 Implementation Plan

**Goal:** suite 鎖遇到 Windows 的暫時性拒絕（EPERM、EBUSY、EACCES）會重試再放棄（suite-9），`scripts/suite.js` 的 `--task-baseline`／`--task` 補上 entry-6 五條防護裡落在本組檔案的四條（1、3、4 的 suite.js 半邊、5）。
**Architecture:** `lib/suitelock.js` 的 `acquire` 迴圈把三種暫時錯誤數成連續拒絕，`TRANSIENT_TRIES` 次內每次睡 `transientMs` 再試；其餘錯誤照舊丟出。`scripts/suite.js` 的 `taskSetup` 改成先算 root、再以 `path.resolve(realPath(root), plan)` 找計畫（與 `scripts/ledger.js:667` 同一個解析），不再自己回 `no task tier`；`taskBaseline` 在已有 runs 時拒絕；`taskCheck` 在跑檢查前核對 HEAD 等於 range 尾端、檢查會讀的路徑沒有未提交的改動、range 若改了 `.fankeel/suite.json` 則 `task` tier 必須與 range 起點的一樣。entry-6 的第 2 條與第 4 條的 ledger.js 半邊歸 E2 組。
**Tech Stack:** Node >= 22.13（`package.json` `engines`），只用 `node:` 內建模組，`node:test` + `node:assert/strict`。
**Spec:** [../../../.fankeel/build/task-20261117T232931/design.md](../../../.fankeel/build/task-20261117T232931/design.md)（本組的規格是 index 列的兩條 TODO：`docs/90-agent/todo/suite-9.md`、`docs/90-agent/todo/entry-6.md`，與 `docs/90-agent/records/task-20261117T232931/survey.md:27`、`:34`）
**Planned at:** 06785d682

## Global Constraints

- 沒有 dependencies，也不得新增：`package.json` 只有 `engines.node: ">=22.13"` 與 `scripts`。
- `lib/` 與 `scripts/` 是 4 格縮排、`'use strict';` 開頭；`tests/` 是 2 格縮排、`'use strict';`，用 `node:test` 與 `node:assert/strict`（照 `tests/suitelock.test.js:1-10`、`tests/suite-task-cli.test.js:1-12`）。
- 測試的暫存目錄一律從 `tests/tmp.js` 的 `tmp(prefix)` 拿（`tests/tmp.js:27-31`），不自己 `mkdtemp`。
- 測試指令：`node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/<file>.test.js`（`package.json` `scripts.test` 的形狀，只換成單檔）。implementer 只跑自己的測試檔，不跑整套。
- `scripts/suite.js` 的結束碼約定不變：pass 0、red 1、usage 2（`scripts/suite.js:81`）；本組新加的拒絕一律走 `usage()`（`suite: ` 開頭、code 2）或明寫 `code: 2`。
- `task-check.json` 以計畫檔的 basename 定位（`lib/ledger.js:51-61` `ledgerPath`／`taskCheckPath`），兩支腳本的 root 都是 `--root` 給了用 `registry.resolveRoot`、否則 `registry.rootFor({ cwd })`（`scripts/ledger.js:810`、`scripts/suite.js:453`）。
- 鄰居 session 正在改 `hooks/gate.js`、`scripts/sessions.js`、`tests/sessions-intercepts.test.js`、`lib/handoff.js`（index:13），本組不碰。
- 本組不改 `docs/90-agent/reference/registry.md`、`subagents.md`（index 共用介面第一列，F 組照 `docs-check.js` 的 moved 行改）。
- 不 commit、不升版：升版在 land 時於 main 做（index:36）。

## Risks

- `tests/ledger-task-check.test.js:231-235`（不在本組 owns）在 Task 3 之後會變紅：它用未提交的 `writeSuite` 把 RED 換成 GREEN 再跑 `--task`，正是第 5 條要擋的情形 — Task 3 — Task 3 開工前先跑那個檔確認目前是綠的，做完再跑一次；變紅是預期，交回時在 status 行寫 `partial: tests/ledger-task-check.test.js:231 red by design, see notes`，改寫方式在 notes。
- 第 5 條的 HEAD 核對在共用工作樹裡會被鄰居的 commit 推動（記憶：parallel sessions share one checkout）— Task 3 — 沒有 task tier 的專案（起點與現在都沒有）在任何核對之前就回 `task-check: no task tier`，Task 3 的測試 `no tier at the start nor now` 釘住這一點；fankeel 自己的 `.fankeel/suite.json` 沒有 `task`，不受影響。
- 乾淨與否只看 `.fankeel/suite.json` 與 task 各 entry 的 `dir`，不是整棵樹 — Task 3 — 這是刻意的：別處的改動任何 entry 都讀不到；`dir` 為 `.` 時就是整棵樹。root 在樹裡時，這份計畫自己的 ledger 目錄（紀錄寫在那裡）排除在外，Task 3 的 `root inside the tree` 測試釘住。
- Windows 上 `wx` 建立一個被開著的既有檔也可能回 EPERM 而不是 EEXIST — Task 1 — 連續拒絕數在走到 EEXIST 分支時歸零，所以只有「一直拒絕」才會在 `TRANSIENT_TRIES` 次後丟出；Task 1 的測試同時釘住三碼都會重試、ENOSPC 立刻丟出。
- 第 2 條（`complete` 比對 run.n 與 range 起點）與第 4 條的 ledger.js 半邊（`taskTier` 讀工作樹、壞掉當作沒有 tier）要改 `scripts/ledger.js`，由 E2 組（index）負責，E2 在本組之後做。

## Task 1: suite 鎖把 EPERM、EBUSY、EACCES 當暫時失敗重試

**Files:**
- Modify: `lib/suitelock.js` — `acquire` 的建立迴圈加上暫時錯誤的重試，匯出 `TRANSIENT_TRIES`
- Read: `lib/registry.js` — `sleepMs(ms)`（:342），`acquire` 已經在用
- Read: `tests/tmp.js` — `tmp(prefix)`
- Test: `tests/suitelock-eperm.test.js`

**Interfaces:**
- Consumes: `sleepMs(ms)` from `lib/registry.js`
- Produces: `acquire({ file, owner, onWait, pollMs, maxAgeMs, transientMs })` — 新增 `transientMs`（預設 `TRANSIENT_MS` 200）；`module.exports.TRANSIENT_TRIES`（5）

**Dispatch:** implementer, sonnet — 程式與測試都在計畫裡，照抄加測試。

1. Write the failing test. 新建 `tests/suitelock-eperm.test.js`：

In `tests/suitelock-eperm.test.js`, the whole file:

```js
'use strict';
// suite-9: lib/suitelock.js acquire takes a create Windows refuses for a moment
// (EPERM, EBUSY, EACCES: antivirus or another process holding the path) as
// passing, and tries again before it gives up.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const lock = require('../lib/suitelock.js');
const tmp = require('./tmp.js');

const scratch = () => path.join(tmp('fankeel-suitelock-eperm-'), 'suite.lock');
const waited = () => { throw new Error('waited'); };

// fs.writeFileSync refusing the lock's own path with `code` for the first
// `times` calls; every other path, and every later call, goes through.
function refusing(file, code, times) {
  const real = fs.writeFileSync;
  let calls = 0;
  fs.writeFileSync = function (p, ...rest) {
    if (p === file && calls < times) {
      calls += 1;
      const e = new Error(code + ': refused, open \'' + p + '\'');
      e.code = code;
      throw e;
    }
    return real.call(fs, p, ...rest);
  };
  return { calls: () => calls, restore: () => { fs.writeFileSync = real; } };
}

for (const code of ['EPERM', 'EBUSY', 'EACCES']) {
  test('a create refused twice with ' + code + ' is tried again and the lock is taken', () => {
    const file = scratch();
    const r = refusing(file, code, 2);
    try {
      const h = lock.acquire({ file, onWait: waited, transientMs: 1 });
      assert.equal(r.calls(), 2);
      assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).pid, process.pid);
      h.release();
      assert.equal(fs.existsSync(file), false);
    } finally {
      r.restore();
    }
  });
}

test('a create refused every time is thrown after TRANSIENT_TRIES attempts, its code kept', () => {
  const file = scratch();
  const r = refusing(file, 'EPERM', Infinity);
  try {
    assert.equal(lock.TRANSIENT_TRIES, 5);
    assert.throws(() => lock.acquire({ file, onWait: waited, transientMs: 1 }), (e) => e.code === 'EPERM');
    assert.equal(r.calls(), lock.TRANSIENT_TRIES);
  } finally {
    r.restore();
  }
});

test('any other create error is thrown at once, untried', () => {
  const file = scratch();
  const r = refusing(file, 'ENOSPC', Infinity);
  try {
    assert.throws(() => lock.acquire({ file, onWait: waited, transientMs: 1 }), (e) => e.code === 'ENOSPC');
    assert.equal(r.calls(), 1);
  } finally {
    r.restore();
  }
});
```

2. Run it and watch it fail:

```
node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/suitelock-eperm.test.js
```

三個「refused twice」測試因 EPERM／EBUSY／EACCES 第一次就被丟出而紅；`TRANSIENT_TRIES` 測試因 `undefined !== 5` 紅。

3. Write the minimal implementation. In `lib/suitelock.js`, below `const REFRESH_MS = 30 * 1000;` add:

```js
// suite-9: Windows answers a create with EPERM, EBUSY or EACCES while antivirus
// or another process has the path open. That refusal passes; it is tried again
// TRANSIENT_MS apart and thrown only after TRANSIENT_TRIES in a row.
const TRANSIENT = ['EPERM', 'EBUSY', 'EACCES'];
const TRANSIENT_TRIES = 5;
const TRANSIENT_MS = 200;
```

4. In `lib/suitelock.js`, replace the whole `acquire` function (from its comment `// Blocks until this process holds the lock.` to its closing brace) with:

```js
// Blocks until this process holds the lock. onWait(holder, stuck) is called when
// the run starts to wait and again whenever stuck changes: stuck false on a live
// holder, true on a stale one whose file could not be moved — a dead lock someone
// has to delete by hand. A holder judged stale goes through clearStale. A create
// refused for a moment (TRANSIENT) is tried again, transientMs apart; the count
// is of refusals in a row, so a pass that reaches the holder starts it over.
function acquire({ file = lockFile(), owner = {}, onWait = () => {}, pollMs = POLL_MS, maxAgeMs = MAX_AGE_MS, transientMs = TRANSIENT_MS } = {}) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    let said = null;
    let refused = 0;
    for (;;) {
        // Stamped per attempt: a run that waited an hour must not take the lock
        // already older than maxAgeMs.
        const at = new Date().toISOString();
        try {
            fs.writeFileSync(file, JSON.stringify({ ...owner, pid: process.pid, at }) + '\n', { flag: 'wx' });
            return { file, pid: process.pid, at, release: () => release(file) };
        } catch (e) {
            if (TRANSIENT.includes(e.code)) {
                refused += 1;
                if (refused >= TRANSIENT_TRIES) throw e;
                sleepMs(transientMs);
                continue;
            }
            if (e.code !== 'EEXIST') throw e;
        }
        refused = 0;
        const holder = holderOf(file);
        if (holder === null) continue;
        const isStale = stale(holder, Date.now(), maxAgeMs);
        if (isStale) {
            if (clearStale(file, holder)) continue;
            // Taken by someone else meanwhile: judge the new holder. Unchanged means the
            // rename was refused, and that is waited on, said as stuck.
            if (JSON.stringify(holderOf(file)) !== JSON.stringify(holder)) continue;
        }
        if (said !== isStale) { said = isStale; onWait(holder, isStale); }
        sleepMs(pollMs);
    }
}
```

5. In `lib/suitelock.js`, replace the `module.exports` line with:

```js
module.exports = { MAX_AGE_MS, REFRESH_MS, TRANSIENT_TRIES, alive, lockFile, acquire, clearStale, touch, refresher };
```

6. Run it and watch it pass, then run `tests/suitelock.test.js` the same way (the existing lock behaviour is unchanged):

```
node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/suitelock-eperm.test.js tests/suitelock.test.js
```

Mutation that reddens the new tests: delete the `if (TRANSIENT.includes(e.code)) { ... }` block — the three refused-twice tests throw on the first EPERM.

7. Commit: `fix: suite lock retries EPERM, EBUSY and EACCES before it gives up`.

## Task 2: `--task-baseline` 不重跑，`--plan` 照 ledger.js 解析

**Files:**
- Modify: `scripts/suite.js` — `taskSetup` 先算 root、以 `realPath(root)` 解析 `--plan`、回 `noTier` 而不是 stop；`taskBaseline` 已有 runs 時拒絕、換掉沒用過的基準時明說；`taskCheck` 讀 `s.file`；檔頭註解
- Read: `lib/ledger.js` — `taskCheckPath(root, planFile)`（:59）、`isRange`
- Read: `lib/shots.js` — `realPath(p)`（:283），`scripts/ledger.js:667` 用同一個
- Read: `lib/suite.js` — `declared`、`readTaskCheck`、`recordTaskBaseline`、`runTaskEntry`、`taskTimeout`
- Read: `lib/registry.js` — `resolveRoot`、`rootFor`
- Read: `scripts/ledger.js` — `taskTier`（:666-674）的計畫解析，照抄不改
- Read: `tests/suite-task-cli.test.js` — 既有的 `--task` 測試要維持綠
- Test: `tests/suite-task-baseline.test.js`

**Interfaces:**
- Consumes: `taskCheckPath(root, planFile)` from `lib/ledger.js`; `realPath(p)` from `lib/shots.js`
- Produces: `taskSetup(values) → { stop } | { plan, file, tree, root, entries, rec, noTier }`（`plan` 是原字串、紀錄以它定位；`file` 是磁碟上的計畫；`noTier` 為 true 時 `entries` 是 `[]`）；`NO_TIER() → { text: 'task-check: no task tier', ok: true }`；`short(sha) → string`（前 8 碼，空時 `'none'`）；測試檔 helper `repo(task, dirs, extra) → { dir, base, g, write, commit, plan }`、`args(r, root, ...more)`、`check(r, root, range)`

**Dispatch:** implementer, sonnet — 程式與測試都在計畫裡，照抄加測試。

1. Write the failing test. 新建 `tests/suite-task-baseline.test.js`：

In `tests/suite-task-baseline.test.js`, the whole file:

```js
'use strict';
// entry-6: the guards on scripts/suite.js --task-baseline and --task —
// (1) no second baseline once a run is kept, (3) --plan read against --root as
// scripts/ledger.js reads it, (4) the task tier judged as it stood at the
// range's start, (5) HEAD at the range's sha and nothing uncommitted the check reads.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const suite = require('../lib/suite.js');
const ledger = require('../lib/ledger.js');
const { main } = require('../scripts/suite.js');
const tmp = require('./tmp.js');

delete process.env.FANKEEL_TASK_TIMEOUT_MS;
const SUITE = path.join(__dirname, '..', 'scripts', 'suite.js');
const OK = 'node -e "process.exit(0)"';
const RED = 'node -e "process.exit(1)"';
const PLAN = [
  '# p', '', '## Task 1: change', '', '**Files:**', '- Modify: `api/x.js`', '',
  '**Dispatch:** implementer, sonnet — x.', '',
].join('\n');

// A repository whose .fankeel/suite.json declares `task` beside `extra` (task
// null: no task key), one directory per name in dirs, the plan at docs/p.md.
// commit() adds only the paths it writes, so a record under a root inside the
// tree stays untracked.
function repo(task, dirs = [], extra = {}) {
  const dir = tmp('fankeel-taskguard-');
  const g = (...a) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  g('init', '-q', '-b', 'main');
  g('config', 'user.name', 't');
  g('config', 'user.email', 't@t');
  g('config', 'commit.gpgsign', 'false');
  const write = (map) => {
    for (const [f, body] of Object.entries(map)) {
      fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
      fs.writeFileSync(path.join(dir, f), body);
    }
  };
  const commit = (map, msg) => {
    write(map);
    g('add', '--', ...Object.keys(map));
    g('commit', '-q', '--no-verify', '-m', msg);
    return g('rev-parse', 'HEAD').trim();
  };
  const keep = Object.fromEntries(dirs.map((d) => [d + '/.keep', '']));
  const conf = task === null ? { ...extra } : { ...extra, task };
  const base = commit({ ...keep, '.fankeel/suite.json': JSON.stringify(conf), 'docs/p.md': PLAN }, 'base');
  return { dir, base, g, write, commit, plan: path.join(dir, 'docs', 'p.md') };
}

const args = (r, root, ...more) => ['--plan', r.plan, '--root', root, ...more];
const check = (r, root, range) => main(['--task', range, '--n', '1', ...args(r, root)]);

test('entry-6 (1): a second --task-baseline before any run replaces the first and says so', () => {
  const r = repo([{ dir: 'api', run: OK }], ['api']);
  const root = tmp('fankeel-taskguard-root-');
  assert.equal(main(['--task-baseline', ...args(r, root)]).ok, true);
  const again = main(['--task-baseline', ...args(r, root)]);
  assert.equal(again.ok, true, again.text);
  assert.match(again.text, new RegExp('\\ntask-check baseline: replaced the one at ' + r.base.slice(0, 8) + ', which no run had used\\ntask-check baseline: 1 entries at [0-9a-f]{8}$'));
});

test('entry-6 (1): once a run is kept, --task-baseline is refused with exit 2 and the baseline stays', () => {
  const r = repo([{ dir: 'api', run: OK }], ['api']);
  const root = tmp('fankeel-taskguard-root-');
  main(['--task-baseline', ...args(r, root)]);
  const sha = r.commit({ 'api/x.js': 'x\n' }, 'task');
  const ran = check(r, root, r.base + '..' + sha);
  assert.equal(ran.ok, true, ran.text);
  const before = suite.readTaskCheck(root, r.plan).baseline;
  const again = main(['--task-baseline', ...args(r, root)]);
  assert.equal(again.code, 2, again.text);
  assert.equal(again.text, 'task-check baseline: refused — ' + ledger.taskCheckPath(root, r.plan) + ' already holds 1 run judged against the baseline at ' + r.base.slice(0, 8) + '; delete that file to start the build over');
  assert.deepEqual(suite.readTaskCheck(root, r.plan).baseline, before);
});

test('entry-6 (3): a relative --plan is read under --root, as ledger.js reads it, from any working directory', () => {
  const r = repo([{ dir: 'api', run: OK }], ['api']);
  const elsewhere = tmp('fankeel-taskguard-cwd-');
  const env = { ...process.env };
  delete env.FANKEEL_TASK_TIMEOUT_MS;
  const cli = (...more) => spawnSync(process.execPath, [SUITE, ...more, '--plan', 'docs/p.md', '--root', r.dir], { cwd: elsewhere, encoding: 'utf8', windowsHide: true, env });
  const base = cli('--task-baseline');
  assert.equal(base.status, 0, base.stdout + base.stderr);
  assert.equal(fs.existsSync(ledger.taskCheckPath(r.dir, 'docs/p.md')), true);
  assert.equal(suite.readTaskCheck(r.dir, 'docs/p.md').baseline.sha, r.base);
  const sha = r.commit({ 'api/x.js': 'x\n' }, 'task');
  const got = cli('--task', r.base + '..' + sha, '--n', '1');
  assert.equal(got.status, 0, got.stdout + got.stderr);
  assert.equal(suite.readTaskCheck(r.dir, 'docs/p.md').runs[sha].ok, true);
});
```

2. Run it and watch it fail:

```
node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/suite-task-baseline.test.js
```

第一個測試沒有 `replaced` 行而紅；第二個因第二次基準結束碼 0 而紅；第三個因 `--plan docs/p.md` 以 cwd 解析找不到、結束碼 2 而紅。

3. Write the minimal implementation. In `scripts/suite.js`, replace the line `const { isRange } = require('../lib/ledger.js');` with:

```js
const { isRange, taskCheckPath } = require('../lib/ledger.js');
const { realPath } = require('../lib/shots.js');
```

4. In `scripts/suite.js`, replace the whole `taskSetup` function and the comment above it (from `// The plan, its tree (--tree, else the git top of the plan's directory), the` to its closing brace) with:

```js
// The plan, its tree (--tree, else the git top of the plan's directory), the
// root its ledger is under (scripts/ledger.js's reading of --root), the task
// tier and the record so far — or { stop }, a usage error. entry-6 (3): --plan
// is resolved against that root, as scripts/ledger.js taskTier resolves it
// (`path.resolve(realPath(root), plan)`), not the working directory, so both
// scripts read one plan, one tree's suite.json and one task-check.json for the
// same --plan string. `file` is the plan on disk, `plan` the string records are
// keyed by; `noTier` says the tree declares no task tier, and the caller decides.
function taskSetup(values) {
    if (typeof values.plan !== 'string' || !values.plan) return { stop: usage('--plan <file> is required with --task and --task-baseline.') };
    if (values.tree !== undefined && typeof values.tree !== 'string') return { stop: usage('--tree needs a directory.') };
    if (values.root !== undefined && typeof values.root !== 'string') return { stop: usage('--root needs a directory.') };
    const root = values.root ? registry.resolveRoot(values.root) : registry.rootFor({ cwd: process.cwd() });
    const file = path.resolve(realPath(root), values.plan);
    if (!fs.existsSync(file)) return { stop: usage('--plan ' + values.plan + ' does not exist under ' + root) };
    const tree = values.tree ? path.resolve(values.tree) : (gitOut(path.dirname(file), ['rev-parse', '--show-toplevel']) || '').trim();
    if (!tree || !fs.existsSync(tree)) return { stop: usage(values.tree ? '--tree ' + values.tree + ' does not exist' : values.plan + ' is not inside a git repository — pass --tree <dir>') };
    const decl = suite.declared(tree);
    if (decl && decl.error) return { stop: usage(decl.error) };
    const entries = decl ? decl.task : [];
    const rec = entries.length ? suite.readTaskCheck(root, values.plan) : null;
    if (rec && rec.unreadable) return { stop: usage(rec.unreadable + ' does not parse — delete it and run --task-baseline again') };
    return { plan: values.plan, file, tree, root, entries, rec, noTier: !entries.length };
}

const NO_TIER = () => ({ text: 'task-check: no task tier', ok: true });
const short = (sha) => (typeof sha === 'string' && sha ? sha.slice(0, 8) : 'none');
```

5. In `scripts/suite.js`, replace the whole `taskBaseline` function and its comment (from `// 做法 1: every entry once, before the first task's BASE, kept as the baseline.` to its closing brace) with:

```js
// 做法 1: every entry once, before the first task's BASE, kept as the baseline.
// entry-6 (1): refused once a run is kept — those runs were judged against the
// start already recorded, and a second baseline would move it under them. One
// that no run has used yet is replaced, and the output says so.
function taskBaseline(values) {
    const s = taskSetup(values);
    if (s.stop) return s.stop;
    if (s.noTier) return NO_TIER();
    const runs = s.rec ? Object.keys(s.rec.runs) : [];
    if (runs.length) {
        const against = s.rec.baseline ? 'the baseline at ' + short(s.rec.baseline.sha) : 'no baseline';
        return { text: 'task-check baseline: refused — ' + taskCheckPath(s.root, s.plan) + ' already holds ' + runs.length + ' run' + (runs.length === 1 ? '' : 's') + ' judged against ' + against + '; delete that file to start the build over', ok: false, code: 2 };
    }
    const sha = commitIn(s.tree, 'HEAD');
    const timeout = suite.taskTimeout();
    const entries = s.entries.map((e) => suite.runTaskEntry(s.tree, e, timeout));
    suite.recordTaskBaseline(s.root, s.plan, { sha, at: new Date().toISOString(), entries });
    const lines = entries.map((e) => 'baseline ' + e.dir + ': ' + e.run + ' — exit ' + exitOf(e) + ', ' + e.lines + ' lines, ' + e.ms + ' ms');
    const replaced = s.rec && s.rec.baseline ? ['task-check baseline: replaced the one at ' + short(s.rec.baseline.sha) + ', which no run had used'] : [];
    return { text: lines.concat(replaced, ['task-check baseline: ' + entries.length + ' entries at ' + (sha ? sha.slice(0, 8) : 'no repo')]).join('\n'), ok: true };
}
```

6. In `scripts/suite.js`, inside `taskCheck`, replace these three lines:

```
    const s = taskSetup(values);
    if (s.stop) return s.stop;
    const named = namedFor(fs.readFileSync(s.plan, 'utf8'), n);
```

with, in `scripts/suite.js` `taskCheck`:

```js
    const s = taskSetup(values);
    if (s.stop) return s.stop;
    if (s.noTier) return NO_TIER();
    const named = namedFor(fs.readFileSync(s.file, 'utf8'), n);
```

7. In `scripts/suite.js`, in the header comment, replace the line `// that, adds lib/lenses.js suppressionsFor's verdict on the range's diff and` through `// Exit: pass 0, red 1, usage 2; no task tier prints \`task-check: no task tier\`, exit 0.` with:

```js
// that, adds lib/lenses.js suppressionsFor's verdict on the range's diff and
// keeps the Run under <sha> in task-check.json beside the plan's ledger.
// --plan is read under the registry root, as scripts/ledger.js reads it (entry-6 (3)).
// --task-baseline is refused, exit 2, once task-check.json holds a run (entry-6 (1)).
// Exit: pass 0, red 1, usage 2; no task tier prints `task-check: no task tier`, exit 0.
```

8. Run it and watch it pass, together with the existing `--task` tests:

```
node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/suite-task-baseline.test.js tests/suite-task-cli.test.js tests/ledger-task-check.test.js
```

Mutations that redden them: delete the `if (runs.length) { ... }` block (test 2 exits 0); change `path.resolve(realPath(root), values.plan)` back to `path.resolve(values.plan)` (test 3 exits 2); drop `replaced` from the `concat` (test 1).

9. Commit: `fix: suite.js --task-baseline refuses once a run is kept; --plan read under --root`.

## Task 3: `--task` 核對 HEAD、乾淨的樹、range 起點的 task tier

**Files:**
- Modify: `scripts/suite.js` — 新增 `SUITE_JSON`、`tierAt`、`dirtyFor`；`taskCheck` 整支換掉；檔頭註解
- Read: `lib/ledger.js` — `taskCheckPath`
- Read: `lib/shots.js` — `realPath`
- Read: `lib/suite.js` — `checkTask`、`recordTaskRun`、`declared` 的 entry 形狀 `{ dir, run }`（:199）
- Read: `tests/suite-task-cli.test.js` — 既有的 `--task` 測試要維持綠
- Read: `tests/ledger-task-check.test.js` — :214-236 會因本任務變紅，見 Risks 與 notes
- Test: `tests/suite-task-baseline.test.js`

**Interfaces:**
- Consumes: from Task 2 — `taskSetup(values) → { stop } | { plan, file, tree, root, entries, rec, noTier }`, `NO_TIER()`, `short(sha)`, and the test helpers `repo(task, dirs, extra)`, `args(r, root, ...more)`, `check(r, root, range)` in `tests/suite-task-baseline.test.js`
- Produces: `tierAt(tree, sha) → { task: [{ dir, run }] } | { error: string }`；`dirtyFor(tree, entries, skipDir) → string[] | null`

**Dispatch:** implementer, sonnet — 程式與測試都在計畫裡，照抄加測試；核對的先後已寫在步驟裡。

1. Write the failing tests. Append to `tests/suite-task-baseline.test.js`, below the last test:

In `tests/suite-task-baseline.test.js`, append:

```js
const TIER_CHANGED = (r) => 'suite: the range changes the task tier in .fankeel/suite.json — it is judged by the tier at ' + r.base.slice(0, 8) + '; put that change in a commit outside the task\'s range';

test('entry-6 (4): a range that drops the task tier is refused, not passed as no task tier', () => {
  const r = repo([{ dir: 'api', run: RED }], ['api']);
  const root = tmp('fankeel-taskguard-root-');
  const sha = r.commit({ 'api/x.js': 'x\n', '.fankeel/suite.json': '{}' }, 'drop');
  const got = check(r, root, r.base + '..' + sha);
  assert.equal(got.code, 2, got.text);
  assert.equal(got.text, TIER_CHANGED(r));
  assert.equal(suite.readTaskCheck(root, r.plan), null);
});

test('entry-6 (4): a range that swaps a red check for a green one is refused', () => {
  const r = repo([{ dir: 'api', run: RED }], ['api']);
  const root = tmp('fankeel-taskguard-root-');
  const sha = r.commit({ 'api/x.js': 'x\n', '.fankeel/suite.json': JSON.stringify({ task: [{ dir: 'api', run: OK }] }) }, 'swap');
  const got = check(r, root, r.base + '..' + sha);
  assert.equal(got.code, 2, got.text);
  assert.equal(got.text, TIER_CHANGED(r));
});

test('entry-6 (4): a range that changes only another tier of suite.json runs as before', () => {
  const r = repo([{ dir: 'api', run: OK }], ['api']);
  const root = tmp('fankeel-taskguard-root-');
  const sha = r.commit({ 'api/x.js': 'x\n', '.fankeel/suite.json': JSON.stringify({ daily: [{ dir: 'api', run: OK }], task: [{ dir: 'api', run: OK }] }) }, 'daily');
  const got = check(r, root, r.base + '..' + sha);
  assert.equal(got.ok, true, got.text);
  assert.equal(got.text, 'green api: ' + OK + ' — exit 0, 0 lines\ntask-check: pass');
});

test('entry-6 (4, 5): no tier at the start nor now is no task tier, even with HEAD moved on', () => {
  const r = repo(null, ['api']);
  const root = tmp('fankeel-taskguard-root-');
  const first = r.commit({ 'api/x.js': 'x\n' }, 'one');
  r.commit({ 'api/y.js': 'y\n' }, 'two');
  assert.deepEqual(check(r, root, r.base + '..' + first), { text: 'task-check: no task tier', ok: true });
});

test('entry-6 (5): HEAD not at the range\'s sha is refused, and nothing is recorded', () => {
  const r = repo([{ dir: 'api', run: OK }], ['api']);
  const root = tmp('fankeel-taskguard-root-');
  const first = r.commit({ 'api/x.js': 'x\n' }, 'one');
  const second = r.commit({ 'api/y.js': 'y\n' }, 'two');
  const got = check(r, root, r.base + '..' + first);
  assert.equal(got.code, 2, got.text);
  assert.match(got.text, new RegExp('^suite: HEAD in .+ is ' + second.slice(0, 8) + ', not ' + first.slice(0, 8) + ' — the check runs on this tree and is recorded under ' + first.slice(0, 8) + '; check it out there, or pass --tree <a worktree at it>$'));
  assert.equal(suite.readTaskCheck(root, r.plan), null);
});

test('entry-6 (5): an uncommitted edit under an entry\'s dir is refused, naming the file', () => {
  const r = repo([{ dir: 'api', run: OK }], ['api']);
  const root = tmp('fankeel-taskguard-root-');
  const sha = r.commit({ 'api/x.js': 'x\n' }, 'task');
  r.write({ 'api/x.js': 'changed\n' });
  const got = check(r, root, r.base + '..' + sha);
  assert.equal(got.code, 2, got.text);
  assert.equal(got.text, 'suite: uncommitted changes under what the check reads: api/x.js — ' + sha.slice(0, 8) + ' does not hold them, yet the run would be recorded under it; commit them, or pass --tree <a clean worktree at ' + sha.slice(0, 8) + '>');
});

test('entry-6 (4, 5): an uncommitted .fankeel/suite.json is refused even when no entry\'s dir holds it', () => {
  const r = repo([{ dir: 'api', run: RED }], ['api']);
  const root = tmp('fankeel-taskguard-root-');
  const sha = r.commit({ 'api/x.js': 'x\n' }, 'task');
  r.write({ '.fankeel/suite.json': JSON.stringify({ task: [{ dir: 'api', run: OK }] }) });
  const got = check(r, root, r.base + '..' + sha);
  assert.equal(got.code, 2, got.text);
  assert.match(got.text, /^suite: uncommitted changes under what the check reads: \.fankeel\/suite\.json — /);
});

test('entry-6 (5): an untracked file outside every entry\'s dir does not stop the check', () => {
  const r = repo([{ dir: 'api', run: OK }], ['api']);
  const root = tmp('fankeel-taskguard-root-');
  const sha = r.commit({ 'api/x.js': 'x\n' }, 'task');
  r.write({ 'notes.txt': 'scratch\n' });
  const got = check(r, root, r.base + '..' + sha);
  assert.equal(got.ok, true, got.text);
});

test('entry-6 (5): a root inside the tree — the record it writes there is not a change the check reads', () => {
  const r = repo([{ dir: '.', run: OK }]);
  assert.equal(main(['--task-baseline', ...args(r, r.dir)]).ok, true);
  const sha = r.commit({ 'a.txt': 'a\n' }, 'task');
  const got = check(r, r.dir, r.base + '..' + sha);
  assert.equal(got.ok, true, got.text);
  assert.equal(suite.readTaskCheck(r.dir, r.plan).runs[sha].ok, true);
});
```

2. Run it and watch it fail:

```
node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/suite-task-baseline.test.js
```

`drops the task tier` 拿到 `task-check: no task tier`；`swaps` 與 `HEAD not at` 與兩個 uncommitted 測試結束碼不是 2；其餘（`only another tier`、`no tier at the start`、`untracked outside`、`root inside the tree`）此時已綠，它們釘住的是不該被擋的情形。

3. Write the minimal implementation. In `scripts/suite.js`, directly above the comment `// 做法 3, 4: the entries <base>..<sha> touched, judged against the baseline,`, add:

```js
const SUITE_JSON = '.fankeel/suite.json';

// entry-6 (4): the task tier at a commit, read from git rather than the working
// tree, each entry as lib/suite.js declared shapes it ({ dir, run } with run
// trimmed). No file, or a file with no `task`, is { task: [] }; a file that does
// not parse is { error }.
function tierAt(tree, sha) {
    const text = gitOut(tree, ['show', sha + ':' + SUITE_JSON]);
    if (text === null) return { task: [] };
    let raw;
    try { raw = JSON.parse(text); } catch (e) { return { error: SUITE_JSON + ' does not parse at ' + short(sha) }; }
    const list = raw && typeof raw === 'object' && Array.isArray(raw.task) ? raw.task : [];
    return { task: list.map((e) => ({ dir: e && e.dir, run: e && typeof e.run === 'string' ? e.run.trim() : null })) };
}

// entry-6 (5): what the check would read that the commit does not hold — tracked
// edits, staged changes and untracked files under .fankeel/suite.json or a task
// entry's dir — leaving out skipDir, the plan's own ledger directory, where the
// record is written when the root sits inside the tree. null when git fails.
function dirtyFor(tree, entries, skipDir) {
    const scope = [SUITE_JSON, ...entries.map((e) => e.dir)];
    const out = gitOut(tree, ['-c', 'core.quotepath=false', 'status', '--porcelain', '--untracked-files=all', '--', ...scope]);
    if (out === null) return null;
    const rel = path.relative(realPath(tree), realPath(skipDir)).split(path.sep).join('/');
    const inside = rel && rel !== '..' && !rel.startsWith('../') && !path.isAbsolute(rel);
    return out.split(/\r?\n/).filter(Boolean).map((l) => l.slice(3))
        .filter((p) => !(inside && (p === rel || p.startsWith(rel + '/'))));
}
```

4. In `scripts/suite.js`, replace the whole `taskCheck` function and its comment (from `// 做法 3, 4: the entries <base>..<sha> touched, judged against the baseline,` to its closing brace) with:

```js
// 做法 3, 4: the entries <base>..<sha> touched, judged against the baseline,
// with the diff's suppressions, recorded under the full <sha>. Before anything
// runs: a tree with no tier now and none at <base> is no task tier, asked
// nothing else; then HEAD must be <sha> and nothing the check reads may be
// uncommitted (entry-6 (5)), so the tree the entries run in is the commit the
// Run is kept under; and a range that changes the task tier is refused, since
// it is judged by the tier at <base> (entry-6 (4)).
function taskCheck(values) {
    if (typeof values.task !== 'string' || !isRange(values.task)) return usage('--task needs <base>..<sha>, each 7 to 40 hex.');
    const n = Number(values.n);
    if (!Number.isInteger(n) || n < 1) return usage('--n <n> is required with --task: the plan task the range is for.');
    const s = taskSetup(values);
    if (s.stop) return s.stop;
    const [from, to] = values.task.split('..');
    if (s.noTier) {
        const was = tierAt(s.tree, from);
        if (!was.error && !was.task.length) return NO_TIER();
    }
    const sha = commitIn(s.tree, to);
    if (!sha) return usage(values.task + ' is not a range of commits in ' + s.tree);
    const head = commitIn(s.tree, 'HEAD');
    if (head !== sha) return usage('HEAD in ' + s.tree + ' is ' + short(head) + ', not ' + sha.slice(0, 8) + ' — the check runs on this tree and is recorded under ' + sha.slice(0, 8) + '; check it out there, or pass --tree <a worktree at it>');
    const dirty = dirtyFor(s.tree, s.entries, path.dirname(taskCheckPath(realPath(s.root), s.plan)));
    if (dirty === null) return usage('git status failed in ' + s.tree);
    if (dirty.length) {
        const more = dirty.length > 5 ? ' and ' + (dirty.length - 5) + ' more' : '';
        return usage('uncommitted changes under what the check reads: ' + dirty.slice(0, 5).join('; ') + more + ' — ' + sha.slice(0, 8) + ' does not hold them, yet the run would be recorded under it; commit them, or pass --tree <a clean worktree at ' + sha.slice(0, 8) + '>');
    }
    const names = gitOut(s.tree, diffArgs(values.task, '--name-only'));
    const diff = gitOut(s.tree, diffArgs(values.task));
    if (names === null || diff === null) return usage('git diff ' + values.task + ' failed in ' + s.tree);
    const files = names.split(/\r?\n/).filter(Boolean);
    if (files.includes(SUITE_JSON)) {
        const was = tierAt(s.tree, from);
        if (was.error) return usage(was.error + ' — a range is judged by the task tier at its start');
        if (JSON.stringify(was.task) !== JSON.stringify(s.entries)) return usage('the range changes the task tier in .fankeel/suite.json — it is judged by the tier at ' + from.slice(0, 8) + '; put that change in a commit outside the task\'s range');
    }
    if (s.noTier) return NO_TIER();
    const named = namedFor(fs.readFileSync(s.file, 'utf8'), n);
    if (!named) return usage(s.plan + ' has no Task ' + n);
    const sup = suppressionsFor(diff, { named });
    const run = suite.checkTask(s.tree, s.entries, { range: values.task, n, files, suppressions: sup, baseline: s.rec ? s.rec.baseline : null });
    suite.recordTaskRun(s.root, s.plan, sha, run);
    // Nothing applied and nothing to block: one line, the Run still kept.
    if (run.entries.every((e) => e.verdict === 'skipped') && !sup.block.length) {
        return { text: 'task-check: nothing to run', ok: true };
    }
    const out = run.entries.map((e) => (e.verdict === 'skipped'
        ? 'skipped ' + e.dir + ': ' + e.run
        : e.verdict + ' ' + e.dir + ': ' + e.run + ' — exit ' + exitOf(e) + ', ' + e.lines + ' lines' + (e.baseLines === null ? '' : ' (base ' + e.baseLines + ')')));
    out.push(...sup.block.map(blockLine), ...sup.list.map(listLine));
    out.push(...run.entries.filter((e) => e.verdict === 'held').map((e) => '起點就紅：' + e.dir + ': ' + e.run + '、' + e.baseLines + ' 行'));
    out.push('task-check: ' + (run.ok ? 'pass' : 'red'));
    if (!run.ok) out.push(run.tail);
    return { text: out.join('\n'), ok: run.ok };
}
```

5. In `scripts/suite.js`, in the header comment, below the line `// --task-baseline is refused, exit 2, once task-check.json holds a run (entry-6 (1)).` that Task 2 added, add:

```js
// --task is refused, exit 2, when HEAD is not <sha>, when .fankeel/suite.json or a
// task entry's dir holds uncommitted changes (entry-6 (5)), or when the range
// changes the task tier, which is judged as it stood at <base> (entry-6 (4)).
```

6. Run it and watch it pass, with the existing `--task` tests:

```
node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/suite-task-baseline.test.js tests/suite-task-cli.test.js tests/ledger-task-check.test.js
```

`tests/ledger-task-check.test.js` 的 `a red check recorded by suite.js --task refuses complete; after it goes green and is rerun, complete succeeds` 會紅（:231 未提交的 `writeSuite` 被第 5 條擋下，`check()` 回 2）：這是預期，該檔不在本組 owns，回報 `partial:` 並指向 notes；其餘全綠。

Mutations that redden the new tests: delete the `if (files.includes(SUITE_JSON)) { ... }` block (`drops the task tier` passes as no task tier; `swaps` passes green); delete the `if (head !== sha)` line (`HEAD not at` runs and records); drop `SUITE_JSON` from `scope` in `dirtyFor` (`uncommitted .fankeel/suite.json` runs); drop the `.filter((p) => !(inside && ...))` (`root inside the tree` is refused).

7. Commit: `fix: suite.js --task checks HEAD, a clean tree and the task tier at the range's start`.

## Coverage

| promise | task |
|---|---|
| suite-9 要做成：EPERM、EBUSY、EACCES 視為暫時失敗，重試幾次再放棄。 | Task 1 |
| suite-9 完成條件：測試讓寫檔先丟兩次 EPERM 再成功，斷言鎖拿到；拿掉重試就失敗。 | Task 1 |
| entry-6 (1) scripts/suite.js 的 --task-baseline 沒有擋第二次執行 —— 完成條件：--task-baseline 在已有 runs 時拒絕或明說 | Task 2 |
| entry-6 (2) scripts/ledger.js complete 只比 head sha 與 ok，不比 run.n 與 range 起點 —— 完成條件：complete 比對 run.n 與 range | struck — `scripts/ledger.js` 不在本組 owns，也沒有任何一組擁有；寫在 notes |
| entry-6 (3) scripts/suite.js 的 --plan 以 cwd 解析而 ledger.js 以 --root 解析 —— 完成條件：兩支腳本對同一個 --plan 字串得到同一個 task-check.json | Task 2 |
| entry-6 (4) suite.js 的 task 層讀取與 ledger.js 的 complete 拒絕都讀工作樹的 suite.json —— suite.js 半邊：suite.json 從 range 起點的 commit 讀 | Task 3 |
| entry-6 (4) ledger.js 半邊：complete 不拒絕刪掉 task 陣列的提交、suite.json 壞掉時當作沒有 tier —— 完成條件：壞掉時兩邊同樣拒絕 | struck — `scripts/ledger.js` 不在本組 owns；寫在 notes |
| entry-6 (5) scripts/suite.js 的 --task 在工作樹跑檢查，沒有核對 HEAD 等於 range 尾端的 sha、也沒核對樹是乾淨的 —— 完成條件：--task 在 HEAD 不是 sha 或樹不乾淨時拒絕 | Task 3 |
| entry-6 完成條件：每條各有一個測試在拿掉防護時變紅 | Task 1, Task 2, Task 3（每步 6／8 列出對應的 mutation） |
