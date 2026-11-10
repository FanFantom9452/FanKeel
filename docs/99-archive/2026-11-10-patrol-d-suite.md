---
status: current
last_verified: 2026-11-10
---

# Suite 減半 worker Implementation Plan

**Goal:** `suite.js` 起跑前數出別的活躍 session，有人在跑時把 `--test-concurrency` 取原值的一半。
**Architecture:** `lib/suite.js` 多兩個純函式：`aliveOthers` 讀 registry 的 active 條目（去掉自己、去掉 stale、去掉已不在跑的），`halveFor` 把 worker 數減半；`scripts/suite.js` 的 `main` 在算出 `workers` 後呼叫它們，結果照舊走 `runSuite` 的 `concurrency` 選項。`redOwners` 本來就有同一段篩選，改成共用 `aliveOthers`，不重複寫。
**Tech Stack:** Node >=22.13（`package.json` engines），`node:test`，沒有新增相依，沒有新增 CLI 旗標。
**Spec:** ../records/task-20261109T235742/survey.md

## Global Constraints

Generated from `node F:/ymlab/fankeel-dist/scripts/map.js` (map at `.fankeel/map.md`, HEAD 9752f929d), `package.json`, `CONTRIBUTING.md` and the tests. The repository has no `CLAUDE.md`.

- `package.json`: `"engines": { "node": ">=22.13" }`; `"test": "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js"`; `"test:fast": "node --test --test-timeout=300000 --test-force-exit --test-skip-pattern=@slow --require ./tests/subprocess-timeout.js"`. 沒有 `dependencies`，這份 plan 不加。
- `CONTRIBUTING.md:36`: no new dependency, no new file under `hooks/`, no new generated name; `CONTRIBUTING.md:30`: no new CLI flag without an issue first. 這份 plan 不加旗標：減半是自動的。
- `lib/suite.js` 用四個空格縮排、`'use strict'`、單引號；requires 在函式裡延遲載入的 `registry.js`／`live.js` 維持延遲（`lib/suite.js:71-72`），不要搬到檔頭。
- `tests/suite-concurrency.test.js:102` 與 `:124` 斷言 `suite: 2 pass, 0 fail @ [0-9a-f]{8} — workers: 1$`：沒有鄰居時這行一字不變。
- `tests/suite-concurrency.test.js:131`：`--command` 且沒給 `--concurrency` 時，行裡不出現 `workers:`（沒鄰居時維持）。
- `tests/suite-owner.test.js:43,51` 只匹配 `/^suite: \d+ pass, 1 fail @ /`，在有鄰居的世界裡跑，新增的尾註不能放在這段開頭之前。
- `tests/suite-concurrency.test.js:14-15`: tests that call `scripts/suite.js` `main` set `process.env.FANKEEL_SUITE_LOCK` to a fresh tmp path and delete `FANKEEL_SUITE_HELD` before requiring it.
- `lib/suite.js:204-214` `concurrencyFor` 已定義 worker 數的語意（整數，或 0 到 1 的份額）；減半在它之後做，不改它。
- `lib/registry.js:1014` `isStale` 以 `data.updated` 判斷，12 小時（`STALE_MS`）；沒有時間戳的條目不算 stale。`lib/live.js:149` `isLive`：未知即活著。

## Risks

- node 的預設 worker 數不是 `os.availableParallelism()` 而是少一個 — Task 1 — 先用 `Math.max(1, cpus - 1)` 當沒指定時的原值，測試用 `cpus` 參數釘住，不依賴本機核心數。
- `--command "<非 node --test>"` 時 `runSuite` 不套 `concurrency`（`lib/suite.js:262`），行裡也不會有 `workers:` — Task 2 — 測試只用 `node --test` 的 repo，另寫一條斷言 `--command` 加鄰居時不報錯。
- 把 `redOwners` 的篩選抽出去可能改變它的行為 — Task 1 — 先跑 `tests/suite-owner.test.js` 當基準，抽完再跑，兩次同綠才算。
- 鄰居清單讀不到 registry（`readActive` 對壞檔的處理）— Task 1 — 先讀 `lib/registry.js:204` 與 `readAll`，壞檔不計入，不拋錯。

## Task 1: aliveOthers 與 halveFor

**Files:**
- Modify: `lib/suite.js` — 新增 `aliveOthers`、`halveFor` 並匯出；`redOwners` 改用 `aliveOthers`
- Read: `lib/registry.js:204` — `readActive`（壞檔經 `readAll` 計入 unreadable、不進 entries，不拋錯）、`isStale`
- Read: `lib/live.js` — `readLive`、`isLive`、`liveConfigDir`
- Test: `tests/suite-halve.test.js`

**Interfaces:**
- Consumes: `registry.readActive(root) → [{ sessionId, data }]`、`registry.isStale(data, now) → boolean`、`live.readLive(configDir, selfId)`、`live.isLive(state, sessionId, configDir) → boolean`
- Produces: `aliveOthers(root, selfId, now = Date.now()) → [{ sessionId, data }]`（不含自己、不含 stale、不含已不在跑的）；`halveFor(n, others, cpus = os.availableParallelism()) → number | null`：`others` 是鄰居數；`others === 0` 時回 `n` 原樣（`null` 仍是 `null`）；否則回 `Math.max(1, Math.floor(base / 2))`，`base` 是 `n`，沒有 `n` 時是 `Math.max(1, cpus - 1)`。兩者都從 `lib/suite.js` 匯出。

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 0: Baseline before touching `redOwners`**

```
node --test tests/suite-owner.test.js
```

Write down the `# pass` and `# fail` counts. Step 4 runs it again and the two must match; an extraction that changed `redOwners` shows as a difference here.

- [ ] **Step 1: Write the failing test**

Create `tests/suite-halve.test.js`:

```js
'use strict';
// aliveOthers counts the other live, fresh active entries; halveFor halves the
// worker count when there are any (TODO suite-5, judgement 2026-11-09-parallel-session-contention).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const suite = require('../lib/suite.js');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const SELF = '5e1f0000-aaaa-bbbb';
const NOW = new Date().toISOString();
const entry = (extra) => ({ task: 't', stage: 'build', active: true, started: NOW, updated: NOW, ...extra });

function world(others) {
    const dir = tmp('fankeel-halve-');
    process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-halve-cfg-');
    fs.mkdirSync(path.join(process.env.CLAUDE_CONFIG_DIR, 'sessions'), { recursive: true });
    registry.writeSession(dir, SELF, entry());
    for (const [id, data] of Object.entries(others)) registry.writeSession(dir, id, entry(data));
    return dir;
}

test('aliveOthers leaves out the caller and counts each other active entry', () => {
    assert.equal(suite.aliveOthers(world({}), SELF).length, 0);
    const dir = world({ 'abcdef12-0001': {}, 'abcdef12-0002': {} });
    assert.deepEqual(suite.aliveOthers(dir, SELF).map((o) => o.sessionId).sort(), ['abcdef12-0001', 'abcdef12-0002']);
});

test('aliveOthers leaves out an entry that is not active or has gone stale', () => {
    const old = new Date(Date.now() - 13 * 3600e3).toISOString();
    const dir = world({ 'abcdef12-0001': { active: false }, 'abcdef12-0002': { updated: old }, 'abcdef12-0003': {} });
    assert.deepEqual(suite.aliveOthers(dir, SELF).map((o) => o.sessionId), ['abcdef12-0003']);
});

test('aliveOthers ignores an entry file that does not parse, and does not throw', () => {
    const dir = world({ 'abcdef12-0003': {} });
    fs.writeFileSync(registry.sessionPath(dir, 'abcdef12-0004'), '{ not json');
    let got;
    assert.doesNotThrow(() => { got = suite.aliveOthers(dir, SELF); });
    assert.deepEqual(got.map((o) => o.sessionId), ['abcdef12-0003']);
});

test('halveFor halves what was asked, or node\'s default of one fewer than the cores, and never goes below 1', () => {
    assert.equal(suite.halveFor(null, 0, 8), null);
    assert.equal(suite.halveFor(16, 0, 8), 16);
    assert.equal(suite.halveFor(16, 2, 8), 8);
    assert.equal(suite.halveFor(5, 1, 8), 2);
    assert.equal(suite.halveFor(1, 3, 8), 1);
    assert.equal(suite.halveFor(null, 1, 64), 31);
    assert.equal(suite.halveFor(null, 1, 1), 1);
});
```

- [ ] **Step 2: Run it and watch it fail**

```
node --test tests/suite-halve.test.js
```

Expected: the four tests fail with `suite.aliveOthers is not a function` and `suite.halveFor is not a function`.

- [ ] **Step 3: Write the minimal implementation**

In `lib/suite.js`, directly above `redOwners` (the comment starting `// Who owns the code a red run points at`), add:

```js
// The other sessions that could be running tests now: active entries in `root`
// other than selfId, not stale, and still live (live.isLive says yes where it
// cannot tell). redOwners and the worker halving below share this one answer.
function aliveOthers(root, selfId, now = Date.now()) {
    const registry = require('./registry.js');
    const live = require('./live.js');
    const state = live.readLive(live.liveConfigDir(), selfId);
    return registry.readActive(root).filter((o) => o.sessionId !== selfId
        && !registry.isStale(o.data, now) && live.isLive(state, o.sessionId, o.data && o.data.configDir));
}

// suite-5: with `others` other sessions running, a run takes half the workers
// it would have — n where one was asked, else node's own default of one fewer
// than the cores — and at least 1. No neighbours leaves n as it was, null
// included.
function halveFor(n, others, cpus = os.availableParallelism()) {
    if (!others) return n;
    const base = n === null || n === undefined ? Math.max(1, cpus - 1) : n;
    return Math.max(1, Math.floor(base / 2));
}
```

Then in `redOwners` in `lib/suite.js`, replace the first lines of the body so it reads:

```js
function redOwners(root, tree, text, selfId, now = Date.now()) {
    const { effectiveClaims, covers, relPath } = require('./guard.js');
    const alive = aliveOthers(root, selfId, now);
    if (!alive.length) return [];
```

(delete the old `const registry`, `const live`, `const state` and `const alive = registry.readActive(root).filter(...)` lines, which `aliveOthers` now holds.) And in `module.exports` at the bottom of the file add `aliveOthers, halveFor,` after `concurrencyFor, concurrencyDeclared,`.

- [ ] **Step 4: Run it and watch it pass**

```
node --test tests/suite-halve.test.js tests/suite-owner.test.js
```

Expected: all pass; the `tests/suite-owner.test.js` counts equal the Step 0 baseline, which is the proof `redOwners` still behaves.

- [ ] **Step 5: Commit**

```
git add lib/suite.js tests/suite-halve.test.js
git commit -m "feat: suite counts live neighbours and halves workers"
```

## Task 2: suite.js 起跑前減半

**Files:**
- Modify: `scripts/suite.js:319-338` — `main` 算出 `workers` 後套 `halveFor`，行尾註明
- Test: `tests/suite-halve-run.test.js`

**Interfaces:**
- Consumes: `suite.aliveOthers(root, selfId) → [{ sessionId, data }]`、`suite.halveFor(n, others, cpus?) → number | null`（Task 1）
- Produces: `suite.js` 在有 N 個其他活躍 session 時，行尾變成 `— workers: <half> — halved for <N> other active session(s)`；沒有鄰居時行與以前完全相同。

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

Intended behaviour for a command that is not `node --test`: `runSuite` drops `opts.concurrency` for it (its `isNode` check) and records no `concurrency`, so the line carries neither `workers:` nor the halved note, whether or not neighbours exist. The halving is for `node --test` runs only.

- [ ] **Step 1: Write the failing test**

Create `tests/suite-halve-run.test.js`:

```js
'use strict';
// suite.js with two other active entries runs node --test with half the workers; with none, the same as before.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

process.env.FANKEEL_SUITE_LOCK = path.join(tmp('fankeel-suitelock-'), 'suite.lock');
delete process.env.FANKEEL_SUITE_HELD;
const { main } = require('../scripts/suite.js');

const SELF = '5e1f0000-aaaa-cccc';
const NOW = new Date().toISOString();
const entry = () => ({ task: 't', stage: 'build', active: true, started: NOW, updated: NOW });
const git = (dir, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();

function repo(others) {
    const dir = tmp('fankeel-halve-run-');
    git(dir, ['init', '-q']);
    fs.mkdirSync(path.join(dir, '.fankeel'));
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'build/\n');
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'node --test --test-force-exit' } }));
    fs.writeFileSync(path.join(dir, 'a.test.js'), "require('node:test')('a', () => {});\n");
    git(dir, ['add', '.']);
    git(dir, ['commit', '-qm', 'a']);
    process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-halve-run-cfg-');
    fs.mkdirSync(path.join(process.env.CLAUDE_CONFIG_DIR, 'sessions'), { recursive: true });
    registry.writeSession(dir, SELF, entry());
    others.forEach((id) => registry.writeSession(dir, id, entry()));
    return dir;
}

test('two other active entries halve --concurrency 4 to 2 and the line says why @slow', () => {
    const dir = repo(['abcdef12-0001', 'abcdef12-0002']);
    const r = main(['--session', SELF, '--root', dir, '--concurrency', '4']);
    assert.equal(r.ok, true, r.text);
    assert.match(r.text, /^suite: 1 pass, 0 fail @ [0-9a-f]{8} — workers: 2 — halved for 2 other active sessions$/);
});

test('with no other active entry the workers stay as asked and the line is unchanged @slow', () => {
    const dir = repo([]);
    const r = main(['--session', SELF, '--root', dir, '--concurrency', '4']);
    assert.equal(r.ok, true, r.text);
    assert.match(r.text, /^suite: 1 pass, 0 fail @ [0-9a-f]{8} — workers: 4$/);
});

test('--command that is not node --test, with a live neighbour, runs without error and says nothing of workers @slow', () => {
    const dir = repo(['abcdef12-0001']);
    const r = main(['--session', SELF, '--root', dir, '--command', 'node -e 0']);
    assert.equal(r.ok, true, r.text);
    assert.doesNotMatch(r.text, /workers:|halved for/);
});

test('with a neighbour and no --concurrency the run still halves node\'s default @slow', () => {
    const dir = repo(['abcdef12-0001']);
    const r = main(['--session', SELF, '--root', dir]);
    assert.equal(r.ok, true, r.text);
    assert.match(r.text, / — workers: \d+ — halved for 1 other active session$/);
});
```

- [ ] **Step 2: Run it and watch it fail**

```
node --test tests/suite-halve-run.test.js
```

Expected: the first test fails with a text that ends `workers: 4`; the third fails because the line has no `workers:` at all.

- [ ] **Step 3: Write the minimal implementation**

In `scripts/suite.js`, replace the `const result = withLock(` call's `opts` line and the `many` line. First, directly above `const coverage = values.coverage ?` (line 322), add:

```js
    const others = suite.aliveOthers(root, values.session).length;
    const asked = workers ? workers.n : null;
    const halved = suite.halveFor(asked, others);
```

Then in `scripts/suite.js`, change the `opts` line inside `withLock` to:

```js
        const opts = { lock: held, coverage, concurrency: halved };
```

And in `scripts/suite.js`, change the `many` line in `main` to:

```js
    const many = result.concurrency ? ' — workers: ' + result.concurrency + (others ? ' — halved for ' + others + ' other active session' + (others === 1 ? '' : 's') : '') : '';
```

All three edits are in `scripts/suite.js`, inside `main`.

- [ ] **Step 4: Run it and watch it pass**

```
node --test tests/suite-halve-run.test.js tests/suite-concurrency.test.js tests/suite-owner.test.js
```

Expected: all pass. `tests/suite-concurrency.test.js:102` and `:124` still match `workers: 1$` because there is no neighbour in their world.

- [ ] **Step 5: Commit**

```
git add scripts/suite.js tests/suite-halve-run.test.js
git commit -m "feat: suite.js halves workers while other sessions are active"
```

## Coverage

| promise | task |
|---|---|
| 別人在跑時 suite 減半 worker | Task 2 |
| suite.js 起跑前讀 registry 的 active 條目（去掉自己），有其他活躍 session 時 --test-concurrency 取原值的一半 | Task 1, Task 2 |
| 完成標準：一個測試在有兩個假 active 條目時斷言 worker 數減半，沒有時不變 | Task 2 |
| `lib/suite.js` 及其測試 (index file row) | Task 1 |
| 判決 2026-11-09-neighbour-wait-no-wake 把它排在 wait.js 與 land 背景 suite 之後 | struck — 這是做事的先後，不是這條要交的東西；`scripts/wait.js` 已存在，本 plan 不依賴它們的程式 |
