---
status: design-intent
last_verified: 2026-11-07
---

# suite 基準比對與並行數 Implementation Plan

**Goal:** 改動前就紅的測試不再擋住 `task.js land`（land-14），並把整套全跑牆鐘從約 7 分鐘壓到 4 分鐘以下、沒有單一測試檔超過 90 秒（test-19）。
**Architecture:** land-14：`suite.js --baseline <sha>` 在 base sha 的乾淨 detached worktree 用同一條指令跑一次整套，結果存進 `suite.json` 的 `baseline` 欄；`lib/suite.js` 新增 `againstBase(rec, dir)`，`blocker` 在「這次紅的每一條在基準也紅」時放行、有新紅就照樣拒絕並點名新紅；`task.js land` 與 `suite.js --check` 印出繼承來的紅燈名。test-19：`runSuite` 多掛一個自製 reporter `lib/filetimes.js` 記下每個測試檔的時間（`slowest`），`--concurrency` / `.fankeel/suite.json` 的 `concurrency` 控制 worker 數（整數或 `availableParallelism()` 的比例，預設不變），綠的 run 也留 `suite-green.tap`；再把超過 100 秒的六個檔拆小，最後在本 session 實跑整套量並行數、定比例、連三綠。
**Tech Stack:** Node `>=22.13`（`package.json` engines；本機 v24.21.0），`node:test` 與其 reporter API（`test:pass` / `test:fail` 事件的 `data.file`、`data.nesting`、`data.details.duration_ms`），git worktree；沒有 dependencies。
**Spec:** `../records/task-20261107T032623/survey.md`

survey 判定：land-14「沒有基準比對，suite.js blocker 仍只看紅綠；do now」；test-19「量並行數再拆最長檔；do now」。test-19 的量測依據是 [docs/90-agent/judgements/2026-11-03-suite-parallel.md](../judgements/2026-11-03-suite-parallel.md)：6291 條測試合計 7032 秒、除以 63 只要 112 秒，牆鐘卻 407 秒，等於最長檔（bench-projects 約 364 秒）。

## Global Constraints

來源：`node F:/ymlab/fankeel-dist/scripts/map.js`（寫 `.fankeel/map.md`，HEAD 969ba5d9e，1787 份 markdown）、`CONTRIBUTING.md`、`package.json`、測試檔裡已斷言的上限。本 repo 沒有 `CLAUDE.md` 與 `AGENTS.md`（`CONTRIBUTING.md` 第一段明說）。

- `package.json`：`"version": "0.177.0"`，`"private": true`，`"engines": {"node": ">=22.13"}`，沒有 `dependencies` 欄位——不得新增。
- `package.json` scripts，原樣：`"test": "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js"`；`"test:fast": "node --test --test-timeout=300000 --test-force-exit --test-skip-pattern=@slow --require ./tests/subprocess-timeout.js"`。本計畫不改這兩行（並行數不寫死在這裡）。
- implementer 只跑自己 task 列出的測試指令，不跑整套；整套只在 Task 10（in-session）跑。
- `CONTRIBUTING.md` Scope：`lib/*.js` 是純函式、直接測試，`lib/` 不得 require `scripts/` 或 `hooks/`；`scripts/*.js` 是 `lib/` 的薄包裝。
- `CONTRIBUTING.md` Tests：`node --test`；每個 exported name 都要有 importer（`tests/source.test.js` 的 `every exported name is imported by something`，測試檔也算 importer）；新檔要先 `git add` 才被 `tests/source.test.js` 看見。
- `CONTRIBUTING.md` Version numbers：版號只用 `scripts/version.js` 動，不手改；本計畫不動版號（land 時處理）。
- `CONTRIBUTING.md` TODO entries：用 `scripts/todo.js` 結案——`node F:/ymlab/fankeel-dist/scripts/todo.js done <id> --sha <sha> [--disposition done]`。
- `tests/skill-size.test.js:20`：`'fankeel-land': 25600`，目前 `skills/fankeel-land/SKILL.md` 是 25587 bytes，只剩 13 bytes；加段落就要在同一改動把 cap 調到量得的大小、進位到 100 的倍數，並在那一行註明原因（該檔開頭的 ratchet 規則）。
- `tests/subprocess-timeout.js:12`：沒給 `timeout` 的 `execFileSync` / `spawnSync` / `execSync` 一律 120000 ms；給了就照給的。
- `lib/suite.js`：`RUNS_KEPT = 20`；紅的 run 才寫 `suite.tap`（`record()`），綠的刪掉——`tests/suite-tap.test.js` 鎖住，本計畫不改這條，綠的另寫 `suite-green.tap`。
- `lib/plantasks.js`：`READ_CAP` 1500 行、`FILE_CAP` 3 個 `Modify:`；`scripts/task.js` 1969 行，所以寫成 `scripts/task.js:1716-1751`。
- 縮排：`lib/suite.js`、`scripts/suite.js`、`scripts/task.js`、新測試檔用 4 個空白；`tests/ab-build-verify.test.js`、`tests/suite.test.js` 用 2 個空白（照檔案原樣）。
- commit 訊息前綴照 git log：`feat:`、`fix:`、`test:`、`docs:`、`chore: x.y.z`。
- `.fankeel/map.md` filing：`docs/01-guide` 是給人看的 reference，`docs/90-agent/plans` 是 plan，`docs/90-agent/todo` 是 todo；`.fankeel/.gitignore` 忽略 `build/`、`tmp/`、`worktrees/`，`.fankeel/suite.json` 沒被忽略、會進 commit。
- 記憶：整套要 `FANKEEL_BROWSER` 設成 chrome.exe 的完整路徑並帶 `--session`，否則會紅或什麼都沒跑。

## Risks

- 基準比對只靠測試名，兩個檔裡同名的測試會被當成同一條 — Task 1 — 接受並寫進 `docs/01-guide/development.md`（Task 2）；`failed` 本來就只存名字，改成 `file:name` 要動 `parseTap` 與所有讀 `failed` 的地方，超出本條。
- 這次的紅是負載造成的（11-06 那四條就是），基準那次剛好沒紅 — Task 2 — 那就沒有可繼承的名字、land 照樣擋，是 fail-closed；land skill 的段落叫人看 `— not red at base` 點的名字再決定重跑基準或修。
- base 的 `package.json` 與現在不同，或 base 缺現在指令 `--require` 的檔 — Task 2 — 基準一律用**現在這棵樹**的指令（`--command`，否則 `testCommand(tree)`），比對要求 `baseline.command === rec.command`；base 缺檔時整個行程起不來、`failed` 是空的，什麼都不繼承。
- 有 dependencies 的專案在乾淨 worktree 裡沒有 `node_modules`，基準整片紅 — Task 2 — 此時紅的是「檔案」層級的點，名字是檔案路徑，對不上這次的測試名，不會誤放行；文件註明。
- 自製 reporter 在 Windows 要用 `file:///` URL 才載得進來，且 `--test-force-exit` 可能在 reporter 寫檔前就結束行程 — Task 4 — 測試用的指令就是 `node --test --test-force-exit`，`slowest` 拿不到就紅；拿不到時 `slowestOf` 回 `null`，run 本身照常記錄。
- 既有測試對 `runSuite` 結果或 `suite.json` 做整個物件的 `deepEqual`，多出 `slowest` / `concurrency` / `baseline` 會紅 — Task 1、Task 4 — 兩個 task 的測試指令都把 `tests/suite.test.js`、`tests/suite-tap.test.js`、`tests/suite-retry.test.js`、`tests/suite-tiers.test.js` 一起跑。
- 拆檔的行號以 HEAD 969ba5d9e 為準，檔案在那之後被改過就會切錯 — Task 5–9 — 每個 task 的 Step 1 先 `git log -1 --format=%h -- <file>` 與 `grep -n "^test(\|^for ("` 核對起始行；切完以 TAP 的 `# tests` / `# pass` 總數與切前相同為準。
- 鄰座 session 共用同一個 checkout、也會跑整套搶機器鎖，量到的牆鐘被別人的負載污染 — Task 10 — 開跑前看 `suite: waiting` 與 `git log -1`，三次綠要在同一個 HEAD、中間沒有別人的 suite。
- 拆完 ledger 或 orient 仍有單一測試檔超過 90 秒，或牆鐘仍在 4 分鐘以上 — Task 10 — 不結 test-19，把量到的 `slowest` 前三名寫進 build 報告，在 land gate 說明。

## Task 1: blocker 對照基準放行舊紅

**Files:**
- Modify: `lib/suite.js` — 新增 `againstBase`、`recordBaseline`；`record()` 保留 `baseline`；`blocker` 的紅燈分支與「沒有紀錄」判斷
- Read: `lib/handoff.js` — `dirFor`，`recordPath` 靠它
- Test: `tests/suite-baseline.test.js`

**Interfaces:**
- Consumes: none
- Produces: `againstBase(rec, dir) → null | { base: string, inherited: string[], fresh: string[] }`；`recordBaseline(root, data, result) → string | null`（寫入的 suite.json 路徑）；`suite.json` 新欄 `baseline: { sha, at, command, pass, fail, failed, ok, ms }`；`blocker` 的新拒絕句尾 ` — not red at base <base8>: <names joined "; ">`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 寫失敗的測試。新檔 `tests/suite-baseline.test.js`：

   In `tests/suite-baseline.test.js`, write:

```js
'use strict';
// land-14: a red run whose every failing test was red at the base too lets
// land through; one red name the base did not have still stops it, by name.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const suite = require('../lib/suite.js');
const tmp = require('./tmp.js');

const DATA = { task: 't', stage: 'land', active: true, started: '2026-11-07T03:26:23.000Z' };
const git = (dir, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();

// Two commits, base then head; package.json runs node --test.
function repo() {
    const dir = tmp('fankeel-suite-base-');
    git(dir, ['init', '-q']);
    fs.mkdirSync(path.join(dir, '.fankeel'));
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'build/\n');
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'node --test' } }));
    git(dir, ['add', '.']);
    git(dir, ['commit', '-qm', 'base']);
    const base = git(dir, ['rev-parse', 'HEAD']);
    fs.writeFileSync(path.join(dir, 'a.js'), 'module.exports = 1;\n');
    git(dir, ['add', '.']);
    git(dir, ['commit', '-qm', 'head']);
    return { dir, base, head: git(dir, ['rev-parse', 'HEAD']) };
}

const run = (sha, failed, extra = {}) => ({ sha, at: 'now', command: 'node --test', pass: 10, fail: failed.length, failed, ok: failed.length === 0, ms: 1, ...extra });

test('red A, B here and A, B at the base: blocker lets land through, and againstBase names both as inherited', () => {
    const { dir, base, head } = repo();
    suite.record(dir, DATA, run(head, ['A', 'B']));
    suite.recordBaseline(dir, DATA, run(base, ['A', 'B']));
    assert.equal(suite.blocker(dir, DATA, dir), null);
    assert.deepEqual(suite.againstBase(suite.readRecord(dir, DATA), dir), { base, inherited: ['A', 'B'], fresh: [] });
});

test('red A, C here against A, B at the base: land stops and names C', () => {
    const { dir, base, head } = repo();
    suite.record(dir, DATA, run(head, ['A', 'C']));
    suite.recordBaseline(dir, DATA, run(base, ['A', 'B']));
    assert.equal(suite.blocker(dir, DATA, dir), 'suite is red at ' + head.slice(0, 8) + ' (2 fail) — land stops — not red at base ' + base.slice(0, 8) + ': C');
});

test('with no baseline a red record stops land with the line it always had', () => {
    const { dir, head } = repo();
    suite.record(dir, DATA, run(head, ['A', 'B']));
    assert.equal(suite.blocker(dir, DATA, dir), 'suite is red at ' + head.slice(0, 8) + ' (2 fail) — land stops');
});

test('a baseline is not used where the command differs, the base is not an ancestor, the run is a tier, or the names do not add up to fail', () => {
    const { dir, base, head } = repo();
    const cases = [
        [run(head, ['A']), { ...run(base, ['A']), command: 'node --test x' }],
        [run(base, ['A']), run(head, ['A'])],
        [run(head, ['A'], { tier: 'daily' }), run(base, ['A'])],
        [run(head, ['A'], { fail: 2 }), run(base, ['A'])],
    ];
    for (const [r, b] of cases) {
        const rec = { ...r, baseline: b };
        assert.equal(suite.againstBase(rec, dir), null, JSON.stringify(rec));
    }
});

test('a later run keeps the baseline out of runs, and a baseline with no run yet reads as no record', () => {
    const { dir, base, head } = repo();
    suite.recordBaseline(dir, DATA, { ...run(base, ['A']), stdout: 'tap' });
    assert.equal(suite.blocker(dir, DATA, dir), 'no suite record — run `node scripts/suite.js --session <id>` first');
    suite.record(dir, DATA, run(head, ['A']));
    suite.record(dir, DATA, run(head, ['A']));
    const rec = suite.readRecord(dir, DATA);
    assert.deepEqual(rec.baseline, { sha: base, at: 'now', command: 'node --test', pass: 10, fail: 1, failed: ['A'], ok: false, ms: 1 });
    assert.equal(rec.runs.length, 2);
    assert.equal(rec.runs[1].baseline, undefined);
});

test('a base run that went green only on its retry keeps no names to inherit', () => {
    const { dir, base } = repo();
    suite.recordBaseline(dir, DATA, { ...run(base, ['flaky']), ok: true, retried: ['flaky'], retriedFile: 'a.test.js' });
    assert.deepEqual(suite.readRecord(dir, DATA).baseline.failed, []);
});
```

2. 跑它、看它紅：

```sh
node --test tests/suite-baseline.test.js
```

   預期：`suite.recordBaseline is not a function` 之類的錯，六條全紅或部分紅。

3. 寫最小實作。In `lib/suite.js`, add above `blocker` (after `redBefore`):

```js
// land-14: a red run against the run at the commit the task started from,
// which suite.js --baseline keeps under `baseline`. null where there is
// nothing to judge by — no baseline, a run that is green, a run whose leaf
// names do not add up to its fail count (a cancelled file or a failing hook),
// a .fankeel/suite.json tier (it stops at the first red entry, so later
// entries never ran), another command, or a base that is not an ancestor of
// the run's sha; else { base, inherited, fresh }: the base sha, the red names
// also red at the base and those that are not, each in the run's order.
// Names are matched alone, so two tests of one name in two files are one.
function againstBase(rec, dir) {
    const b = rec && rec.baseline;
    if (!b || typeof b.sha !== 'string' || !Array.isArray(b.failed)) return null;
    if (rec.ok === true || !Array.isArray(rec.failed) || !rec.failed.length || rec.fail !== rec.failed.length) return null;
    if (rec.tier || b.command !== rec.command || typeof rec.sha !== 'string') return null;
    const anc = spawnSync('git', ['merge-base', '--is-ancestor', b.sha, rec.sha], { windowsHide: true, cwd: dir, encoding: 'utf8' });
    if (anc.status !== 0) return null;
    const red = new Set(b.failed);
    return { base: b.sha, inherited: rec.failed.filter((n) => red.has(n)), fresh: rec.failed.filter((n) => !red.has(n)) };
}

// The base run, under `baseline` beside the last run, which it leaves as it
// was: { sha, at, command, pass, fail, failed, ok, ms }. A base that went green
// only on retryOnce's second try keeps no names — a test that passed there is
// not one the base was red on.
function recordBaseline(root, data, result) {
    const file = recordPath(root, data);
    if (!file) return null;
    const prev = readRecord(root, data);
    const kept = prev && !prev.unreadable ? prev : {};
    const baseline = { sha: result.sha, at: result.at, command: result.command, pass: result.pass, fail: result.fail, failed: result.retried ? [] : result.failed, ok: result.ok, ms: result.ms };
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ ...kept, baseline }, null, 2) + '\n');
    return file;
}
```

   In `lib/suite.js`, in `record()`, replace the line `fs.writeFileSync(file, JSON.stringify({ ...run, runs }, null, 2) + '\n');` and the `delete run.stdout;` above it so the block reads:

```js
    delete run.stdout;
    delete run.baseline;
    const runs = (prev && Array.isArray(prev.runs) ? prev.runs : []).concat([run]).slice(-RUNS_KEPT);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    if (!result.ok && result.stdout) fs.writeFileSync(tapPath(file), result.stdout);
    else fs.rmSync(tapPath(file), { force: true });
    const baseline = prev && prev.baseline ? { baseline: prev.baseline } : {};
    fs.writeFileSync(file, JSON.stringify({ ...run, runs, ...baseline }, null, 2) + '\n');
    return file;
```

   In `lib/suite.js`, in `blocker()`, change `if (!rec) {` to:

```js
    // A suite.json holding only a baseline is a base run with no run of this tree's yet.
    if (!rec || (!rec.unreadable && !('ok' in rec))) {
```

   In `lib/suite.js`, in `blocker()`, replace the red branch `if (rec.ok !== true) { return 'suite is red at ' ... }` with:

```js
    if (rec.ok !== true) {
        const cmp = againstBase(rec, tree);
        if (!cmp || cmp.fresh.length) {
            return 'suite is red at ' + String(rec.sha || '?').slice(0, 8) + (rec.fail != null ? ' (' + rec.fail + ' fail)' : '') + ' — land stops'
                + (cmp ? ' — not red at base ' + cmp.base.slice(0, 8) + ': ' + cmp.fresh.join('; ') : '');
        }
    }
```

   In `lib/suite.js`, add `againstBase, recordBaseline` to `module.exports`, and in the header comment's field list add the line:

```js
// plus baseline { sha, at, command, pass, fail, failed, ok, ms } where suite.js --baseline ran the same command at the task's base (land-14); later runs keep it.
```

4. 跑它、看它綠，連同既有的 suite 測試：

```sh
node --test tests/suite-baseline.test.js tests/suite.test.js tests/suite-tap.test.js tests/suite-retry.test.js tests/suite-tiers.test.js
```

5. Commit：

```sh
git add tests/suite-baseline.test.js lib/suite.js
git commit -m "feat: suite blocker lets through a red run whose every red test was red at the base"
```

## Task 2: suite.js --baseline 在乾淨 worktree 跑基準

**Files:**
- Modify: `scripts/suite.js` — `--baseline <sha>`（`baselineRun`、`commitIn`），`--check` 印繼承的紅燈名，開頭用法註解
- Modify: `docs/01-guide/development.md` — retry 段落後加一段 baseline
- Test: `tests/suite-baseline-run.test.js`

**Interfaces:**
- Consumes: Task 1 的 `recordBaseline(root, data, result)`、`againstBase(rec, dir)`
- Produces: CLI `node scripts/suite.js --session <id> --baseline <sha> [--command "<cmd>"] [--root <dir>] [--tree <dir>]`，印 `suite: baseline <pass> pass, <fail> fail @ <sha8>[ — red at base: <最多 10 個名字 "; ">[ and <n> more]] — in <suite.json 路徑>`，記錄成功 exit 0（不論 base 紅綠），拒絕 exit 1；`--check` 放行繼承紅燈時印 `suite: record stands @ <sha8> — red as at base <base8>: <names "; ">`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 寫失敗的測試。In `tests/suite-baseline-run.test.js`, write:

```js
'use strict';
// land-14: suite.js --baseline runs the suite in a clean worktree at the base,
// keeps its red names in suite.json, removes the worktree, and --check then
// lets a run that is red only where the base was red stand.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

// main() takes the machine lock; a scratch one keeps this file off the real one.
process.env.FANKEEL_SUITE_LOCK = path.join(tmp('fankeel-suitelock-'), 'suite.lock');
delete process.env.FANKEEL_SUITE_HELD;
const { main } = require('../scripts/suite.js');

const ID = 'abcdef0141';
const DATA = { task: 't', stage: 'build', active: true, started: '2026-11-07T03:26:23.000Z' };
const git = (dir, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();
const red = (name) => "require('node:test')(" + JSON.stringify(name) + ", () => { throw new Error('no'); });\n";

// Base: a.test.js red A, b.test.js red B; head adds a .js file. One worker, so A comes before B.
function repo() {
    const dir = tmp('fankeel-suite-base-run-');
    git(dir, ['init', '-q']);
    fs.mkdirSync(path.join(dir, '.fankeel'));
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'build/\n');
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'node --test --test-concurrency=1' } }));
    fs.writeFileSync(path.join(dir, 'a.test.js'), red('A'));
    fs.writeFileSync(path.join(dir, 'b.test.js'), red('B'));
    git(dir, ['add', '.']);
    git(dir, ['commit', '-qm', 'base']);
    const base = git(dir, ['rev-parse', 'HEAD']);
    fs.writeFileSync(path.join(dir, 'c.js'), 'module.exports = 1;\n');
    git(dir, ['add', '.']);
    git(dir, ['commit', '-qm', 'head']);
    registry.writeSession(dir, ID, DATA);
    return { dir, base };
}

test('--baseline records the base red names, leaves no worktree behind, and --check stands on a run red only as the base was @slow', () => {
    const { dir, base } = repo();
    const b = main(['--session', ID, '--root', dir, '--baseline', base.slice(0, 10)]);
    assert.equal(b.ok, true, b.text);
    assert.match(b.text, new RegExp('^suite: baseline 0 pass, 2 fail @ ' + base.slice(0, 8) + ' — red at base: A; B — in '));
    const trees = git(dir, ['worktree', 'list', '--porcelain']).split('\n').filter((l) => l.startsWith('worktree '));
    assert.equal(trees.length, 1, trees.join('\n'));

    const r = main(['--session', ID, '--root', dir]);
    assert.equal(r.ok, false, r.text);
    const check = main(['--session', ID, '--root', dir, '--check']);
    assert.equal(check.ok, true, check.text);
    assert.equal(check.text, 'suite: record stands @ ' + git(dir, ['rev-parse', 'HEAD']).slice(0, 8) + ' — red as at base ' + base.slice(0, 8) + ': A; B');
});

test('--baseline refuses --fast, and a name that is not a commit', () => {
    const { dir } = repo();
    assert.equal(main(['--session', ID, '--root', dir, '--baseline', 'HEAD~1', '--fast']).text, 'suite: --baseline runs the whole suite, as land does — drop --fast.');
    assert.match(main(['--session', ID, '--root', dir, '--baseline', 'nope']).text, /^suite: --baseline nope is not a commit in /);
});
```

2. 跑它、看它紅：

```sh
node --test tests/suite-baseline-run.test.js
```

3. 寫最小實作。In `scripts/suite.js`, add `const os = require('node:os');` beside the other requires, and add above `main`:

```js
// land-14: the commit --baseline names, read in tree — the full sha, or null.
function commitIn(tree, given) {
    try {
        return execFileSync('git', ['rev-parse', '--verify', '--quiet', given + '^{commit}'], { cwd: tree, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true }).trim() || null;
    } catch (e) {
        return null;
    }
}

const BASE_NAMES = 10;

// --baseline <sha>: this tree's own command — --command, else its package.json
// test, so the base run and the run here are one command and lib/suite.js
// againstBase can compare them — run in a clean detached worktree at <sha>
// under the machine lock, the worktree removed, the result kept under
// `baseline` in suite.json. Exit 0 once recorded, red or green: a red base is
// what it is for.
function baselineRun(values, root, data, tree) {
    if (typeof values.baseline !== 'string' || !values.baseline) return { text: 'suite: --baseline needs a commit — the sha this task started from.', ok: false };
    if (values.fast) return { text: 'suite: --baseline runs the whole suite, as land does — drop --fast.', ok: false };
    const sha = commitIn(tree, values.baseline);
    if (!sha) return { text: 'suite: --baseline ' + values.baseline + ' is not a commit in ' + tree, ok: false };
    const command = values.command || suite.testCommand(tree);
    if (command && command.error) return { text: 'suite: ' + command.error + ' — fix it or pass --command "<cmd>".', ok: false };
    if (!command) return { text: 'suite: --baseline needs a test command — package.json has no scripts.test; pass --command "<cmd>".', ok: false };
    const browser = browserProblem(process.env);
    if (browser && browser.error) return { text: 'suite: ' + browser.error, ok: false };
    if (browser) process.stderr.write('suite: ' + browser.warn + '\n');
    const parent = fs.mkdtempSync(path.join(os.tmpdir(), 'fankeel-base-'));
    const base = path.join(parent, 'tree');
    try {
        execFileSync('git', ['worktree', 'add', '--detach', '--quiet', base, sha], { cwd: tree, stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
    } catch (e) {
        fs.rmSync(parent, { recursive: true, force: true });
        return { text: 'suite: git worktree add at ' + sha.slice(0, 8) + ' failed — ' + String(e.stderr || e.message).trim().split(/\r?\n/)[0], ok: false };
    }
    let result;
    try {
        result = withLock({ session: values.session, tree: base, command }, (env, held) => {
            const opts = { lock: held };
            return suite.retryOnce(base, suite.runSuite(base, command, env, opts), env, opts);
        });
    } finally {
        try {
            execFileSync('git', ['worktree', 'remove', '--force', base], { cwd: tree, stdio: 'ignore', windowsHide: true });
        } catch (e) {
            process.stderr.write('suite: could not remove the base worktree ' + base + ' — run git worktree remove --force ' + base + ', then git worktree prune\n');
        }
        try { fs.rmSync(parent, { recursive: true, force: true }); } catch (e) { /* the line above names it */ }
    }
    const file = suite.recordBaseline(root, data, result);
    if (!file) return { text: 'suite: baseline not recorded: the entry has no started stamp', ok: false };
    const names = Array.isArray(result.failed) && !result.retried ? result.failed : [];
    const more = names.length > BASE_NAMES ? ' and ' + (names.length - BASE_NAMES) + ' more' : '';
    const red = names.length ? ' — red at base: ' + names.slice(0, BASE_NAMES).join('; ') + more : '';
    return { text: 'suite: baseline ' + lineOf(result).slice('suite: '.length) + red + ' — in ' + file, ok: true };
}
```

   In `scripts/suite.js`, in `main()`, add `baseline: { type: 'string' }` to `parseArgs`'s options; right after the line `if (values.wait !== undefined) return waitForRun(values, root, data, tree);` add:

```js
    if (values.baseline !== undefined) return baselineRun(values, root, data, tree);
```

   In `scripts/suite.js`, replace the `--check` block's last two lines (`const rec = suite.readRecord(root, data);` and its `return`) with:

```js
        const rec = suite.readRecord(root, data);
        const ran = rec && 'ok' in rec;
        const cmp = ran && rec.ok !== true ? suite.againstBase(rec, projectRoot) : null;
        const asBase = cmp ? ' — red as at base ' + cmp.base.slice(0, 8) + ': ' + cmp.inherited.join('; ') : '';
        return { text: ran ? 'suite: record stands @ ' + (rec.sha ? rec.sha.slice(0, 8) : 'no repo') + asBase : 'suite: no suite to run', ok: true };
```

   In `scripts/suite.js`'s header comment, add under the `--check` sentences:

```js
//   node scripts/suite.js --session <id> --baseline <sha> [--command "<cmd>"] [--root <dir>] [--tree <dir>]
// --baseline runs this tree's command in a clean detached worktree at <sha> and keeps
// it under `baseline` in suite.json (land-14); --check then stands on a red record
// whose every red test was red there too, saying ` — red as at base <sha8>: <names>`.
```

4. 寫文件。In `docs/01-guide/development.md`, after the paragraph that ends `Two or more red files, or a file that is still red alone, fail as before.`, add:

```md
A run that is red only where the commit the task started from was red too
need not stop land (land-14, 2026-11-07). `suite.js --session <id> --baseline
<sha>` runs the same command as a run here — `--command`, else this tree's
`package.json` `test` — in a clean detached worktree at `<sha>`, removes the
worktree, and keeps the result under `baseline` in `suite.json` (`sha`, `at`,
`command`, `pass`, `fail`, `failed`, `ok`, `ms`); it prints
`suite: baseline <pass> pass, <fail> fail @ <sha8> — red at base: <names> — in <file>`
and exits 0 whether the base was red or green. Later runs keep it. When every
test the last run failed is in the baseline's `failed`, the two commands are
the same, the run names as many tests as it counts failing, it is not a
`.fankeel/suite.json` tier, and the base is an ancestor of the run's sha,
`--check` prints `suite: record stands @ <sha8> — red as at base <base8>: <names>`
and `task.js land` records the integration under
`suite: red at <sha8> as at base <base8> — <names>`. A test red here and not at
the base still stops land, named: `— not red at base <base8>: <names>`. Tests
are matched by name alone, so two of one name in two files count as one; a base
that went green on its retry keeps no names; and a project whose dependencies
are not installed in a fresh worktree gets a base red by file, whose names match
nothing here.
```

5. 跑它、看它綠：

```sh
node --test tests/suite-baseline-run.test.js tests/suite.test.js tests/suite-tap-line.test.js
```

6. Commit：

```sh
git add tests/suite-baseline-run.test.js scripts/suite.js docs/01-guide/development.md
git commit -m "feat: suite.js --baseline runs the suite at the task's base and --check stands on red it inherited"
```

## Task 3: task.js land 印出繼承的紅燈並結 land-14

**Files:**
- Modify: `scripts/task.js:1716-1751` — `cmdLand` 放行後印 `suite: red at <sha8> as at base <base8> — <names>`
- Modify: `skills/fankeel-land/SKILL.md` — `## 1.` 的 **Red stops everything** 段落後加一段
- Modify: `docs/90-agent/todo/land-14.md` — 步驟 9 的 `todo.js done land-14` 改寫它，與 commit 一起進版
- Test: `tests/skill-size.test.js` — `'fankeel-land'` 的 cap 調到量得大小、進位到 100
- Test: `tests/land-baseline.test.js`

**Interfaces:**
- Consumes: Task 1 的 `againstBase(rec, dir)`、`recordBaseline(root, data, result)`、`blocker` 的新拒絕句；Task 2 的 `--baseline` 與 `--check` 輸出句（寫進 skill）
- Produces: `task.js land` 放行繼承紅燈時，在 `fankeel — land: <verb>` 那行之後（`suite: green on run` 那些行之後）多一行 `suite: red at <sha8> as at base <base8> — <names "; ">`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 寫失敗的測試——這就是 land-14 的完成條件。In `tests/land-baseline.test.js`, write:

```js
'use strict';
// land-14's done line: base red A, B and this run red A, B → task.js land
// records the integration and prints A and B; this run red A, C → refused, naming C.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const suite = require('../lib/suite.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';

// --claude-dir and CLAUDE_CONFIG_DIR both point into the scratch root, as tests/task-control.test.js does.
function run(dir, args) {
    const cfg = path.join(dir, 'cfg');
    try {
        return { out: execFileSync(process.execPath, [SCRIPT, ...args, '--root', dir, '--claude-dir', cfg], { encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: cfg } }), code: 0 };
    } catch (e) {
        return { out: String(e.stdout || ''), code: e.status };
    }
}

function repo() {
    const dir = tmp('fankeel-land-base-');
    const git = (args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();
    git(['init', '-q', '-b', 'main']);
    git(['commit', '-q', '--allow-empty', '-m', 'base']);
    const base = git(['rev-parse', 'HEAD']);
    git(['commit', '-q', '--allow-empty', '-m', 'head']);
    const head = git(['rev-parse', 'HEAD']);
    assert.equal(run(dir, ['start', '--session', A, '--task', 'ship it']).code, 0);
    return { dir, base, head };
}

const red = (sha, failed) => ({ sha, at: 'now', command: 'node --test', pass: 10, fail: failed.length, failed, ok: false, ms: 1 });

test('base red A, B and this run red A, B: land records the integration and prints A and B', () => {
    const { dir, base, head } = repo();
    const entry = registry.readSession(dir, A);
    suite.record(dir, entry, red(head, ['A', 'B']));
    suite.recordBaseline(dir, entry, red(base, ['A', 'B']));
    const out = run(dir, ['land', 'keep', '--session', A]);
    assert.equal(out.code, 0, out.out);
    assert.match(out.out, new RegExp('^fankeel — land: keep\\nsuite: red at ' + head.slice(0, 8) + ' as at base ' + base.slice(0, 8) + ' — A; B\\n'));
    assert.equal(registry.readSession(dir, A).land.integration, 'keep');
});

test('base red A, B and this run red A, C: land refuses and names C', () => {
    const { dir, base, head } = repo();
    const entry = registry.readSession(dir, A);
    suite.record(dir, entry, red(head, ['A', 'C']));
    suite.recordBaseline(dir, entry, red(base, ['A', 'B']));
    const out = run(dir, ['land', 'keep', '--session', A]);
    assert.equal(out.code, 1, out.out);
    assert.equal(out.out.trim(), 'suite is red at ' + head.slice(0, 8) + ' (2 fail) — land stops — not red at base ' + base.slice(0, 8) + ': C');
    assert.equal(registry.readSession(dir, A).land, undefined);
});
```

2. 跑它、看它紅（第一條缺那一行）：

```sh
node --test tests/land-baseline.test.js
```

3. 寫最小實作。In `scripts/task.js`, in `cmdLand`, after the `const reds = suite.redBefore(rec)...join('');` statement add:

```js
    // land-14: a red record blocker let through, because every test it failed
    // was red at the base suite.js --baseline ran, is said here by name.
    const cmp = rec && rec.ok !== true ? suite.againstBase(rec, projectRoot) : null;
    const asBase = cmp ? NL + 'suite: red at ' + String(rec.sha).slice(0, 8) + ' as at base ' + cmp.base.slice(0, 8) + ' — ' + cmp.inherited.join('; ') : '';
```

   and in `scripts/task.js` change the `return 'fankeel — land: ' ...` line's tail from `+ reds;` to `+ reds + asBase;`.

4. 跑它、看它綠：

```sh
node --test tests/land-baseline.test.js
```

5. 寫 skill。In `skills/fankeel-land/SKILL.md`, after the paragraph ending `A green run earlier in the session
only proves the tree it ran on, and the record says which.`（`On \`owned by` 那行之前）, add:

```md
**Red that was red before this task** is not this task's to fix. Take the commit
it started from — `git merge-base HEAD main` on a `fk/` branch, else
`git rev-list -1 --before=<entry started> HEAD` — run
`suite.js --session <id> --baseline <sha>`, then `--check` again. Where every red
test was red there too, `--check` prints `suite: record stands @ <sha> — red as
at base <base>: <names>`, `task.js land` records the integration under
`suite: red at <sha> as at base <base> — <names>`, and that line goes on the
report's `suite:` line. A test red here and not there is still refused, by name.
```

6. 量 skill 大小並調 cap：

```sh
wc -c skills/fankeel-land/SKILL.md
```

   把量到的數進位到 100 的倍數（約 26200）。In `tests/skill-size.test.js`, replace the `'fankeel-land'` line with（數字用量到的）：

```js
    'fankeel-land': 26200, // raised by the base-red paragraph (land-14)
```

7. 跑 skill 與 land 的測試：

```sh
node --test tests/skill-size.test.js tests/land-baseline.test.js tests/skills.test.js
```

8. Commit：

```sh
git add tests/land-baseline.test.js scripts/task.js skills/fankeel-land/SKILL.md tests/skill-size.test.js
git commit -m "feat: task.js land names the red tests it let through as red at the base"
```

9. 結 land-14：

```sh
node F:/ymlab/fankeel-dist/scripts/todo.js done land-14 --sha $(git rev-parse --short HEAD) --disposition done
git add docs/90-agent/todo/land-14.md
git commit -m "docs: close land-14"
```

   `todo.js done` 若把條目移到別的路徑，改用 `git add -A docs/90-agent/todo/` 把移動一起進版。

## Task 4: 並行數旗標、每檔時間與綠燈 TAP

**Files:**
- Modify: `lib/suite.js` — `concurrencyFor`、`concurrencyDeclared`、`greenTapPath`；`runSuite` 掛 `lib/filetimes.js` reporter、`--test-concurrency`、記 `slowest` / `concurrency`；`record()` 綠的寫 `suite-green.tap`
- Modify: `lib/filetimes.js` — 新檔：node --test reporter，每個測試檔頂層測試時間加總
- Modify: `scripts/suite.js` — `--concurrency <n|share>`，未給時讀 專案的 suite.json 的 `concurrency`；行尾 ` — workers: <n>`
- Read: `lib/suitelock.js` — `withLock` 傳下來的 lock 形狀，不改
- Test: `tests/suite-concurrency.test.js`

**Interfaces:**
- Consumes: Task 1、Task 2 改過的 `lib/suite.js` / `scripts/suite.js`（同檔，排在它們之後）
- Produces: `concurrencyFor(value, cpus = os.availableParallelism()) → null | { n: number } | { error: string }`；`concurrencyDeclared(tree, cpus) → 同上`（錯誤前綴 「.fankeel/suite.json: 」，壞 JSON 是 `{ error: '.fankeel/suite.json does not parse' }`）；`greenTapPath(file) → <dir>/suite-green.tap`；`runSuite(tree, command, extraEnv, { lock, coverage, concurrency })` 的結果多 `slowest: [{ file, ms }]`（相對 tree、斜線 `/`、最多 10 個、慢的在前）與有指定時的 `concurrency: n`；CLI `suite.js --session <id> --concurrency <n|0..1>`，行尾 ` — workers: <n>`；專案 suite.json 的 concurrency 鍵

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 寫失敗的測試。In `tests/suite-concurrency.test.js`, write:

```js
'use strict';
// test-19: suite.js --concurrency and .fankeel/suite.json's concurrency set
// node --test's worker count; every node --test run records its slowest files
// through lib/filetimes.js; a green run keeps its TAP as suite-green.tap.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const suite = require('../lib/suite.js');
const fileTimes = require('../lib/filetimes.js');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

process.env.FANKEEL_SUITE_LOCK = path.join(tmp('fankeel-suitelock-'), 'suite.lock');
delete process.env.FANKEEL_SUITE_HELD;
const { main } = require('../scripts/suite.js');

const DATA = { task: 't', stage: 'build', active: true, started: '2026-11-07T03:26:23.000Z' };
const git = (dir, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();

// Two test files that each log start and end around a 300 ms wait, into one log.
function repo() {
    const dir = tmp('fankeel-suite-conc-');
    git(dir, ['init', '-q']);
    fs.mkdirSync(path.join(dir, '.fankeel'));
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'build/\n');
    fs.writeFileSync(path.join(dir, '.gitignore'), 'log.txt\n');
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'node --test --test-force-exit' } }));
    for (const n of ['a', 'b']) {
        fs.writeFileSync(path.join(dir, n + '.test.js'), "const fs = require('node:fs');\nrequire('node:test')('" + n + "', async () => {\n"
            + "    fs.appendFileSync(__dirname + '/log.txt', 'start\\n');\n    await new Promise((r) => setTimeout(r, 300));\n"
            + "    fs.appendFileSync(__dirname + '/log.txt', 'end\\n');\n});\n");
    }
    git(dir, ['add', '.']);
    git(dir, ['commit', '-qm', 'a']);
    return dir;
}
const log = (dir) => fs.readFileSync(path.join(dir, 'log.txt'), 'utf8').trim().split('\n');

test('concurrencyFor reads a whole number as workers and a share as that part of the machine', () => {
    assert.equal(suite.concurrencyFor(undefined), null);
    assert.deepEqual(suite.concurrencyFor('16', 64), { n: 16 });
    assert.deepEqual(suite.concurrencyFor('0.25', 64), { n: 16 });
    assert.deepEqual(suite.concurrencyFor(0.5, 63), { n: 31 });
    assert.deepEqual(suite.concurrencyFor(0.01, 8), { n: 1 });
    for (const bad of ['0', '1.5', 'abc', '-2']) assert.match(suite.concurrencyFor(bad, 64).error, /^concurrency takes a whole number of workers or a share between 0 and 1, not /);
});

test('concurrencyDeclared reads .fankeel/suite.json concurrency, and nothing where the file or the key is missing', () => {
    const dir = tmp('fankeel-suite-conc-decl-');
    assert.equal(suite.concurrencyDeclared(dir, 64), null);
    fs.mkdirSync(path.join(dir, '.fankeel'));
    const at = path.join(dir, '.fankeel', 'suite.json');
    fs.writeFileSync(at, JSON.stringify({ daily: [] }));
    assert.equal(suite.concurrencyDeclared(dir, 64), null);
    fs.writeFileSync(at, JSON.stringify({ concurrency: 0.5 }));
    assert.deepEqual(suite.concurrencyDeclared(dir, 64), { n: 32 });
    fs.writeFileSync(at, JSON.stringify({ concurrency: 'many' }));
    assert.match(suite.concurrencyDeclared(dir, 64).error, /^\.fankeel\/suite\.json: concurrency takes /);
    fs.writeFileSync(at, '{');
    assert.deepEqual(suite.concurrencyDeclared(dir, 64), { error: '.fankeel/suite.json does not parse' });
});

test('filetimes sums each file\'s top-level test durations and leaves nested tests out', async () => {
    async function* events() {
        yield { type: 'test:pass', data: { nesting: 0, file: '/x/a.test.js', details: { duration_ms: 10 } } };
        yield { type: 'test:fail', data: { nesting: 0, file: '/x/a.test.js', details: { duration_ms: 5 } } };
        yield { type: 'test:pass', data: { nesting: 1, file: '/x/a.test.js', details: { duration_ms: 99 } } };
        yield { type: 'test:pass', data: { nesting: 0, file: '/x/b.test.js', details: { duration_ms: 7 } } };
        yield { type: 'test:diagnostic', data: { nesting: 0, message: 'x' } };
    }
    const out = [];
    for await (const chunk of fileTimes(events())) out.push(chunk);
    assert.deepEqual(JSON.parse(out.join('')), { '/x/a.test.js': 15, '/x/b.test.js': 7 });
});

test('runSuite with concurrency 1 runs the two files one after the other, under --test-force-exit, and records the workers and both files @slow', () => {
    const dir = repo();
    const r = suite.runSuite(dir, suite.testCommand(dir), {}, { concurrency: 1 });
    assert.equal(r.ok, true, r.stdout);
    assert.equal(r.pass, 2);
    assert.equal(r.concurrency, 1);
    assert.deepEqual(log(dir), ['start', 'end', 'start', 'end']);
    assert.deepEqual(r.slowest.map((s) => s.file).sort(), ['a.test.js', 'b.test.js']);
    for (const s of r.slowest) assert.ok(s.ms >= 250, JSON.stringify(s));
});

test('a green run keeps its TAP as suite-green.tap and suite.json its slowest files; suite.tap stays a red run\'s @slow', () => {
    const dir = repo();
    const file = suite.record(dir, DATA, suite.runSuite(dir, 'node --test'));
    assert.match(fs.readFileSync(suite.greenTapPath(file), 'utf8'), /^ok \d+ - a$/m);
    assert.equal(fs.existsSync(suite.tapPath(file)), false);
    assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).slowest.length, 2);
});

test('suite.js --concurrency 1 says the workers on its line, and a value that is not one is refused @slow', () => {
    const dir = repo();
    registry.writeSession(dir, 'abcdef0142', DATA);
    const r = main(['--session', 'abcdef0142', '--root', dir, '--concurrency', '1']);
    assert.equal(r.ok, true, r.text);
    assert.match(r.text, /^suite: 2 pass, 0 fail @ [0-9a-f]{8} — workers: 1$/);
    const bad = main(['--session', 'abcdef0142', '--root', dir, '--concurrency', 'lots']);
    assert.equal(bad.ok, false);
    assert.equal(bad.text, 'suite: concurrency takes a whole number of workers or a share between 0 and 1, not lots');
});
```

2. 跑它、看它紅：

```sh
node --test tests/suite-concurrency.test.js
```

3. 寫 reporter。In `lib/filetimes.js`, write:

```js
'use strict';
// lib/filetimes.js: a node --test reporter (test-19). node --test runs a file's
// tests one after another, so the sum of a file's top-level test durations is
// that file's time in the run — what decides the whole suite's wall-clock,
// since the run ends when its longest file does. Writes one JSON object,
// { <file>: ms }, to its --test-reporter-destination when the run ends.
// lib/suite.js runSuite loads it by file URL beside the tap reporter.
module.exports = async function* fileTimes(source) {
    const per = {};
    for await (const ev of source) {
        if (ev.type !== 'test:pass' && ev.type !== 'test:fail') continue;
        const d = ev.data || {};
        if (d.nesting !== 0 || !d.file) continue;
        per[d.file] = (per[d.file] || 0) + ((d.details && d.details.duration_ms) || 0);
    }
    yield JSON.stringify(per) + '\n';
};
```

4. 寫 `lib/suite.js` 的部分。In `lib/suite.js`, add beside the requires:

```js
const os = require('node:os');
const { randomUUID } = require('node:crypto');
const { pathToFileURL } = require('node:url');
```

   In `lib/suite.js`, add above `runSuite`:

```js
// test-19: how many files node --test runs at once. A whole number is that
// many workers; a share between 0 and 1 is that part of
// os.availableParallelism(), rounded down and at least 1, so one share fits
// any machine. null where nothing is asked; { error } for anything else.
function concurrencyFor(value, cpus = os.availableParallelism()) {
    if (value === undefined || value === null) return null;
    const n = Number(value);
    if (Number.isInteger(n) && n >= 1) return { n };
    if (n > 0 && n < 1) return { n: Math.max(1, Math.floor(cpus * n)) };
    return { error: 'concurrency takes a whole number of workers or a share between 0 and 1, not ' + value };
}

// The `concurrency` key of .fankeel/suite.json, read as concurrencyFor reads the flag.
function concurrencyDeclared(tree, cpus = os.availableParallelism()) {
    let raw;
    try {
        raw = JSON.parse(fs.readFileSync(path.join(tree, '.fankeel', 'suite.json'), 'utf8'));
    } catch (e) {
        return e.code === 'ENOENT' ? null : { error: '.fankeel/suite.json does not parse' };
    }
    const got = concurrencyFor(raw && typeof raw === 'object' ? raw.concurrency : null, cpus);
    return got && got.error ? { error: '.fankeel/suite.json: ' + got.error } : got;
}

// lib/filetimes.js as a reporter takes a URL: a Windows path's drive letter reads as a scheme.
const FILETIMES = pathToFileURL(path.join(__dirname, 'filetimes.js')).href;
const SLOWEST_KEPT = 10;

// The flags that keep node --test's TAP on stdout, send lib/filetimes.js's
// per-file sums to `dest`, and set --test-concurrency where one is asked.
function reporterFlags(dest, concurrency) {
    return ' --test-reporter=tap --test-reporter-destination=stdout --test-reporter=' + JSON.stringify(FILETIMES)
        + ' --test-reporter-destination=' + JSON.stringify(dest) + (concurrency ? ' --test-concurrency=' + concurrency : '');
}

// lib/filetimes.js's JSON as the SLOWEST_KEPT longest files, slowest first,
// each { file (relative to tree, with /), ms }; null where it wrote nothing.
function slowestOf(dest, tree) {
    let per;
    try {
        per = JSON.parse(fs.readFileSync(dest, 'utf8'));
    } catch (e) {
        return null;
    } finally {
        fs.rmSync(dest, { force: true });
    }
    return Object.entries(per)
        .map(([f, ms]) => ({ file: path.relative(tree, path.resolve(tree, f)).split(path.sep).join('/'), ms: Math.round(ms) }))
        .sort((a, b) => b.ms - a.ms)
        .slice(0, SLOWEST_KEPT);
}
```

   In `lib/suite.js`, change `runSuite`'s signature and its first lines to:

```js
function runSuite(projectRoot, command, extraEnv = {}, { lock = null, coverage = null, concurrency = null } = {}) {
    const isNode = NODE_TEST.test(command);
    const dest = isNode ? path.join(os.tmpdir(), 'fankeel-filetimes-' + randomUUID() + '.json') : null;
    const cmd = isNode ? command.replace(NODE_TEST, 'node --test' + reporterFlags(dest, concurrency) + coverageFlags(coverage)) : command;
```

   In `lib/suite.js`, change `runSuite`'s `return` to:

```js
    const slowest = isNode ? slowestOf(dest, projectRoot) : null;
    return { sha: headOf(projectRoot), at: new Date().toISOString(), command, pass: totals.pass, fail: totals.fail, failed: totals.failed, ok: r.status === 0, ms, stdout: String(r.stdout || ''), ...(cov ? { coverage: cov } : {}), ...(isNode && concurrency ? { concurrency } : {}), ...(slowest ? { slowest } : {}) };
```

   In `lib/suite.js`, add beside `tapPath`:

```js
// test-19: the whole TAP of the last green run, beside suite.json, so
// scripts/slow-tag.js has a run to tag from; suite.tap stays the last red run's.
function greenTapPath(file) {
    return path.join(path.dirname(file), 'suite-green.tap');
}
```

   In `lib/suite.js`, in `record()`, after `else fs.rmSync(tapPath(file), { force: true });` add:

```js
    if (result.ok && result.stdout) fs.writeFileSync(greenTapPath(file), result.stdout);
```

   In `lib/suite.js`, add `concurrencyFor, concurrencyDeclared, greenTapPath` to `module.exports`, and in the header comment's field list add:

```js
// plus slowest [{ file, ms }] — the ten longest test files by lib/filetimes.js — on a node --test run, and concurrency where --concurrency or .fankeel/suite.json set it (test-19).
```

5. 寫 `scripts/suite.js` 的部分。In `scripts/suite.js`, in `main()`, add `concurrency: { type: 'string' }` to `parseArgs`'s options; after the `const decl = ...` / `if (decl && decl.error)` lines add:

```js
    if (values.concurrency !== undefined && typeof values.concurrency !== 'string') return { text: 'suite: --concurrency needs a number of workers or a share between 0 and 1.', ok: false };
    const workers = values.concurrency !== undefined ? suite.concurrencyFor(values.concurrency) : suite.concurrencyDeclared(tree);
    if (workers && workers.error) return { text: 'suite: ' + workers.error, ok: false };
```

   In `scripts/suite.js`, change `const opts = { lock: held, coverage };` to:

```js
        const opts = { lock: held, coverage, concurrency: workers ? workers.n : null };
```

   In `scripts/suite.js`, in the final `return`, put the workers note right after `lineOf(result)`:

```js
    const many = result.concurrency ? ' — workers: ' + result.concurrency : '';
    return { text: ownerLines(root, tree, file, result, values.session) + lineOf(result) + many + retried + noFast + tap + cov + (file ? '' : ' (not recorded: the entry has no started stamp)'), ok: result.ok };
```

   In `scripts/suite.js`'s header comment, add:

```js
// --concurrency <n|share> passes node --test --test-concurrency: a whole number of
// workers, or a share between 0 and 1 of os.availableParallelism(); without it,
// .fankeel/suite.json's `concurrency` key, else node's own default (test-19).
```

6. 跑它、看它綠，連同既有的 suite 測試：

```sh
node --test tests/suite-concurrency.test.js tests/suite.test.js tests/suite-tap.test.js tests/suite-tap-line.test.js tests/suite-retry.test.js tests/suite-tiers.test.js tests/suite-baseline.test.js
```

7. Commit：

```sh
git add lib/filetimes.js tests/suite-concurrency.test.js lib/suite.js scripts/suite.js
git commit -m "feat: suite.js --concurrency, per-file times in suite.json and a green run's TAP"
```

## Task 5: bench 自檢一案一檔；drift 與 ab-build-verify 的長 run 移到 nightly tier

**Files:**
- Modify: `.fankeel/suite.json` — 新檔：`nightly` tier 列出 `tests/nightly/` 的兩個檔（不給 `daily`，整套照舊跑 `package.json` 的 `test`）
- Read: `lib/bench.js` — `selftest`、`posix`
- Read: `tests/tmp.js` — `tmp.selfOpts`
- Test: `tests/bench-projects.test.js` — 拿掉每個 project 的 selftest 迴圈（第 24-28 行），加一條「每個 bench project 都有自己的 selftest 檔」
- Test: `tests/drift.test.js` — 刪掉 `bench/drift: check.sh ...@slow`（第 132-134 行）
- Test: `tests/ab-build-verify.test.js` — 刪掉 `a non-DRY run under a stub claude ...@slow`（第 52-72 行）
- Test: `tests/bench-selftest-fix-bug.test.js`
- Test: `tests/bench-selftest-add-feature.test.js`
- Test: `tests/bench-selftest-review-planted.test.js`
- Test: `tests/nightly/drift-check.js`
- Test: `tests/nightly/ab-build-verify-run.js`
- Test: `tests/nightly-tier.test.js`

**Interfaces:**
- Consumes: none（守門測試呼叫 `lib/suite.js` 既有的 `declared(tree)`，形狀不變）
- Produces: 檔名規則 `tests/bench-selftest-<project>.test.js`（`bench/<project>/bench.json` 存在的每個 project 一檔），測試名不變：`<project>: check.sh passes every pass control and fails every fail control @slow`；目錄 `tests/nightly/`——檔名不合 node --test 的預設樣式（`*.test.js`、`*-test.js`、`*_test.js`、`test-*.js`、`test/**`），`npm test` 與 `suite.js` 不跑它，只有 `suite.js --nightly` 跑；`.fankeel/suite.json` 是 `{ "nightly": [{ "dir": ".", "run": "<步驟 8 的指令>" }] }`，Task 10 只在同一個物件加 `concurrency`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

為什麼移出整套而不是加速：drift 那條是一個約 158 秒的 check.sh 自檢、單一測試切不開，留在整套裡就沒有任何拆法能讓「沒有單一測試檔超過 90 秒」成立；ab-build-verify 那條單跑約 25 秒、整套裡 143 秒，慢的原因是整套開頭幾十個 worker 同時開 git 與 bash 的負載（judgement 2026-11-03），不是它自己的程式，在整套裡沒有能修它本身的地方。TODO 自己給的替代是「只在 land 跑」；這裡取同義而已經存在的 nightly tier（`suite.js --nightly`，`assets/ci/` 的 nightly CI 範本跑它）。兩條都帶 `@slow`，fast set 本來就不跑，build/verify 的覆蓋不變；少掉的是 land 那次整套。

1. 核對起點：

```sh
git log -1 --format=%h -- tests/bench-projects.test.js tests/drift.test.js tests/ab-build-verify.test.js
grep -n "^for (const p of projects)\|^test('bench/drift: check.sh\|execFileSync('bash', \[AB\]" tests/bench-projects.test.js tests/drift.test.js tests/ab-build-verify.test.js
ls bench/*/bench.json
```

   預期：bench-projects 第 24 行、drift 第 132 行、ab-build-verify 第 59 行；bench.json 三個：`add-feature`、`fix-bug`、`review-planted`。不符就停下回報。

2. 寫失敗的測試。In `tests/bench-projects.test.js`, delete the block

```text
for (const p of projects) {
    test(p + ': check.sh passes every pass control and fails every fail control @slow', () => {
        assert.deepEqual(bench.selftest(path.join(BENCH, p), tmp.selfOpts(bench.posix(ROOT))), []);
    });
}
```

   In `tests/bench-projects.test.js`, put in its place:

```js
// test-19: each project's check.sh selftest runs in tests/bench-selftest-<p>.test.js,
// a file of its own, so node --test runs them at once instead of one after another here.
test('every bench project has its selftest in a file of its own', () => {
    for (const p of projects) assert.ok(fs.existsSync(path.join(__dirname, 'bench-selftest-' + p + '.test.js')), 'tests/bench-selftest-' + p + '.test.js');
});
```

3. 跑它、看它紅：

```sh
node --test tests/bench-projects.test.js
```

4. 寫三個 selftest 檔。In `tests/bench-selftest-fix-bug.test.js`, write:

```js
'use strict';
// test-19: one bench project's check.sh selftest, in a file of its own
// (tests/bench-projects.test.js checks every project has one).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const bench = require('../lib/bench.js');
const tmp = require('./tmp.js');

const ROOT = path.join(__dirname, '..');

test('fix-bug: check.sh passes every pass control and fails every fail control @slow', () => {
    assert.deepEqual(bench.selftest(path.join(ROOT, 'bench', 'fix-bug'), tmp.selfOpts(bench.posix(ROOT))), []);
});
```

   In `tests/bench-selftest-add-feature.test.js`, write:

```js
'use strict';
// test-19: one bench project's check.sh selftest, in a file of its own
// (tests/bench-projects.test.js checks every project has one).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const bench = require('../lib/bench.js');
const tmp = require('./tmp.js');

const ROOT = path.join(__dirname, '..');

test('add-feature: check.sh passes every pass control and fails every fail control @slow', () => {
    assert.deepEqual(bench.selftest(path.join(ROOT, 'bench', 'add-feature'), tmp.selfOpts(bench.posix(ROOT))), []);
});
```

   In `tests/bench-selftest-review-planted.test.js`, write:

```js
'use strict';
// test-19: one bench project's check.sh selftest, in a file of its own
// (tests/bench-projects.test.js checks every project has one).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const bench = require('../lib/bench.js');
const tmp = require('./tmp.js');

const ROOT = path.join(__dirname, '..');

test('review-planted: check.sh passes every pass control and fails every fail control @slow', () => {
    assert.deepEqual(bench.selftest(path.join(ROOT, 'bench', 'review-planted'), tmp.selfOpts(bench.posix(ROOT))), []);
});
```

5. 寫 nightly 的守門測試（先紅）。In `tests/nightly-tier.test.js`, write:

```js
'use strict';
// test-19: the two long @slow runs left the whole suite for .fankeel/suite.json's
// nightly tier. node --test's default patterns do not match tests/nightly/*.js, so
// npm test skips them; suite.js --nightly runs them.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const suite = require('../lib/suite.js');

const ROOT = path.join(__dirname, '..');
const MOVED = [
    ['tests/nightly/drift-check.js', 'tests/drift.test.js', 'bench/drift: check.sh passes its pass control and fails each fail control on its own class @slow'],
    ['tests/nightly/ab-build-verify-run.js', 'tests/ab-build-verify.test.js', 'a non-DRY run under a stub claude pins both arms and reaches every stage @slow'],
];

test('the nightly tier runs both moved files and the daily tier stays empty, so npm test still runs the whole suite', () => {
    const decl = suite.declared(ROOT);
    assert.deepEqual(decl.daily, []);
    assert.equal(decl.nightly.length, 1);
    for (const [file] of MOVED) assert.ok(decl.nightly[0].run.includes(file), decl.nightly[0].run);
});

test('each moved test lives only in its nightly file, under a name node --test does not pick up by default', () => {
    for (const [file, from, name] of MOVED) {
        assert.ok(fs.readFileSync(path.join(ROOT, file), 'utf8').includes(name), file);
        assert.ok(!fs.readFileSync(path.join(ROOT, from), 'utf8').includes(name), from + ' still holds ' + name);
        assert.doesNotMatch(path.basename(file), /\.test\.|-test\.|_test\.|^test[-.]/);
    }
});
```

   跑它、看它紅：

```sh
node --test tests/nightly-tier.test.js
```

6. 搬 drift 的那條。In `tests/drift.test.js`, delete these three lines（`DRIFT` 常數其他測試還在用，留著）:

```text
test('bench/drift: check.sh passes its pass control and fails each fail control on its own class @slow', () => {
    assert.deepEqual(bench.selftest(DRIFT, { ...tmp.selfOpts(bench.posix(ROOT)), classes: true }), []);
});
```

   In `tests/nightly/drift-check.js`, write:

```js
'use strict';
// test-19: bench/drift's check.sh selftest, about 158 s under the whole suite and one
// test that cannot be split, runs in .fankeel/suite.json's nightly tier, out of npm test
// (tests/nightly-tier.test.js). Alone: node --test tests/nightly/drift-check.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const bench = require('../../lib/bench.js');
const tmp = require('../tmp.js');

const ROOT = path.join(__dirname, '..', '..');

test('bench/drift: check.sh passes its pass control and fails each fail control on its own class @slow', () => {
    assert.deepEqual(bench.selftest(path.join(ROOT, 'bench', 'drift'), { ...tmp.selfOpts(bench.posix(ROOT)), classes: true }), []);
});
```

7. 搬 ab-build-verify 的那條。In `tests/ab-build-verify.test.js`, delete the whole `test('a non-DRY run under a stub claude pins both arms and reaches every stage @slow', () => { ... });` block（第 52-72 行），其餘兩條測試不動；變成沒人用的 require 照留。In `tests/nightly/ab-build-verify-run.js`, write:

```js
'use strict';
// test-19: the A/B harness's non-dry run under a stub claude — about 25 s alone, 143 s
// under the whole suite's start-up load, which once hit tests/subprocess-timeout.js's
// 120 s — runs in .fankeel/suite.json's nightly tier, out of npm test
// (tests/nightly-tier.test.js). Alone: node --test tests/nightly/ab-build-verify-run.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('../tmp.js');

const AB = path.join(__dirname, '..', '..', 'docs', '90-agent', 'reports', 'evidence', '2026-10-09-build-verify-ab', 'ab.sh');

test('a non-DRY run under a stub claude pins both arms and reaches every stage @slow', () => {
    const root = tmp('fankeel-ab-run-');
    const bin = path.join(root, 'bin');
    const calls = path.join(root, 'calls.txt');
    fs.mkdirSync(bin);
    fs.writeFileSync(path.join(bin, 'claude'), `#!/usr/bin/env bash\necho "$*" >> "${calls.split(path.sep).join('/')}"\necho '{"total_cost_usd":0.01}'\n`, { mode: 0o755 });
    const out = path.join(root, 'out');
    execFileSync('bash', [AB], {
        env: Object.assign({}, process.env, {
            PATH: bin + path.delimiter + process.env.PATH,
            RUNS: '1', WORK: path.join(root, 'work'), OUT: out, CLAUDE_CONFIG_DIR: path.join(root, 'cfg'),
            BASE: 'HEAD', TASK: 't', SURVEY: __filename,
        }),
        stdio: 'pipe',
        // Bounded under the test's own 300 s --test-timeout rather than the shim's 120 s.
        timeout: 280000,
    });
    const log = fs.readFileSync(path.join(out, 'provenance.txt'), 'utf8');
    assert.match(log, /^r1-main pin commit: /m);
    assert.match(log, /^r1-agents pin commit: /m);
    assert.doesNotMatch(log, /abort/);
    assert.equal(fs.readFileSync(calls, 'utf8').trim().split('\n').length, 10, 'start plus four stages, per arm');
});
```

8. 宣告 nightly tier。In `.fankeel/suite.json`, write:

```json
{
  "nightly": [
    { "dir": ".", "run": "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/nightly/drift-check.js tests/nightly/ab-build-verify-run.js" }
  ]
}
```

9. 跑它、看它綠；再用 suite.js 跑一次 nightly，確認搬走的兩條在新位置跑得過：

```sh
node --test tests/nightly-tier.test.js tests/bench-projects.test.js tests/bench-selftest-fix-bug.test.js tests/bench-selftest-add-feature.test.js tests/bench-selftest-review-planted.test.js tests/drift.test.js tests/ab-build-verify.test.js tests/suite-tiers.test.js
node scripts/suite.js --nightly
```

   預期最後一行 `suite: 2 pass, 0 fail @ <sha8> (nightly: not recorded)`。

10. Commit：

```sh
git add .fankeel/suite.json tests/nightly-tier.test.js tests/nightly/drift-check.js tests/nightly/ab-build-verify-run.js tests/bench-selftest-fix-bug.test.js tests/bench-selftest-add-feature.test.js tests/bench-selftest-review-planted.test.js tests/bench-projects.test.js tests/drift.test.js tests/ab-build-verify.test.js
git commit -m "test: one file per bench selftest; drift's check.sh and the A/B stub run move to the nightly tier"
```


## Task 6: 拆 commit.test.js

**Files:**
- Modify: `tests/commit.test.js` — 留第 38-284 行的一般與 rename 測試
- Read: `scripts/commit.js` — 被測的模組，不改
- Test: `tests/commit-worktree.test.js` — 第 285-495 行的 worktree 與 `into <path>` 測試
- Test: `tests/commit-mode.test.js` — 第 496-601 行的 `formatMiss` 與檔案模式測試

**Interfaces:**
- Consumes: none
- Produces: 兩個新測試檔，測試名一字不改

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 核對起點並記下切前總數：

```sh
git log -1 --format=%h -- tests/commit.test.js
grep -n "^test(\|^for (" tests/commit.test.js | sed -n '1p;24p;37p;45p'
node --test --test-reporter=tap tests/commit.test.js | grep -E '^# (tests|pass|fail) '
```

   預期第 1、24、37、45 個段落起於第 38、285、496、590 行；不符就停下回報。

2. 切檔（工具寫在被 git 忽略的 `.fankeel/tmp/`；非測試的頂層程式碼——require、`git`、`repo`、`requestFile`、`worktreeRepo`、`taskTree` 等 helper——複製到每個輸出檔）：

```sh
mkdir -p .fankeel/tmp
cat > .fankeel/tmp/split-tests.js <<'EOF'
// usage: node split-tests.js <src> <outdir> <name>:<from>-<to>[,<from>-<to>] ...
// A top-level test( or for ( segment (with the // lines right above it) goes to
// the output whose range holds its first line; segments in no range stay in
// <src>; every other line is copied to every output.
const fs = require('fs'); const path = require('path');
const [src, outdir, ...specs] = process.argv.slice(2);
const L = fs.readFileSync(src, 'utf8').split('\n');
const segs = [];
for (let i = 0; i < L.length; i++) {
  if (!/^(test|for) ?\(/.test(L[i])) continue;
  let s = i; while (s > 0 && /^\/\//.test(L[s - 1])) s--;
  let e = i;
  if (!(/^test\(/.test(L[i]) && /\);\s*$/.test(L[i]))) { e = i + 1; while (e < L.length && !/^\}\)?;?\s*$/.test(L[e])) e++; }
  segs.push({ s, e, at: i + 1 }); i = e;
}
const want = specs.map((sp) => { const [name, r] = sp.split(':'); return { name, ranges: r.split(',').map((x) => x.split('-').map(Number)) }; });
const owner = (seg) => want.find((w) => w.ranges.some(([a, b]) => seg.at >= a && seg.at <= b));
const keep = (who) => L.filter((_, i) => { const seg = segs.find((g) => i >= g.s && i <= g.e); return !seg || owner(seg) === who; }).join('\n').replace(/\n{3,}/g, '\n\n');
fs.mkdirSync(outdir, { recursive: true });
for (const w of want) fs.writeFileSync(path.join(outdir, w.name), keep(w));
fs.writeFileSync(path.join(outdir, path.basename(src)), keep(undefined));
console.log(segs.length + ' test segments; ' + want.map((w) => w.name + ' ' + segs.filter((g) => owner(g) === w).length).join(', '));
EOF
node .fankeel/tmp/split-tests.js tests/commit.test.js tests commit-worktree.test.js:285-495 commit-mode.test.js:496-601
```

   預期印 `45 test segments; commit-worktree.test.js 13, commit-mode.test.js 9`（2026-11-07 在暫存複本試過：三檔合計 45 段、全綠）。

3. 在兩個新檔第一行 `'use strict';` 之後加一行來源註解。In `tests/commit-worktree.test.js`, add after `'use strict';`:

```js
// test-19: scripts/commit.js's worktree and `into <path>` blocks, split out of tests/commit.test.js.
```

   In `tests/commit-mode.test.js`, add after `'use strict';`:

```js
// test-19: scripts/commit.js's formatMiss and file-mode cases, split out of tests/commit.test.js.
```

4. 跑它、看它綠，總數與切前相同：

```sh
node --test --test-reporter=tap tests/commit.test.js tests/commit-worktree.test.js tests/commit-mode.test.js | grep -E '^# (tests|pass|fail) '
```

5. Commit：

```sh
git add tests/commit-worktree.test.js tests/commit-mode.test.js tests/commit.test.js
git commit -m "test: split commit.test.js into plain, worktree and mode files"
```

## Task 7: 拆 sensitive.test.js

**Files:**
- Modify: `tests/sensitive.test.js` — 留第 57-143 行的掃描與 commit.js 測試
- Read: `lib/sensitive.js` — 被測的模組，不改
- Read: `hooks/guard.js` — 測試透過它跑 hook，不改
- Test: `tests/sensitive-add.test.js` — 第 144-279 行的 add 指令解析測試
- Test: `tests/sensitive-path.test.js` — 第 280-417 行的路徑與 cd 測試

**Interfaces:**
- Consumes: none
- Produces: 兩個新測試檔，測試名一字不改

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 核對起點並記下切前總數：

```sh
git log -1 --format=%h -- tests/sensitive.test.js
grep -n "^test(\|^for (" tests/sensitive.test.js | sed -n '1p;9p;20p;31p'
node --test --test-reporter=tap tests/sensitive.test.js | grep -E '^# (tests|pass|fail) '
```

   預期第 1、9、20、31 個段落起於第 57、155、288、401 行；不符就停下回報。

2. 切檔（非測試的頂層程式碼——`git`、`repo`、`hook`、`loose`、`verdict`、`denied`、`withSub`——複製到每個輸出檔）：

```sh
mkdir -p .fankeel/tmp
cat > .fankeel/tmp/split-tests.js <<'EOF'
// usage: node split-tests.js <src> <outdir> <name>:<from>-<to>[,<from>-<to>] ...
// A top-level test( or for ( segment (with the // lines right above it) goes to
// the output whose range holds its first line; segments in no range stay in
// <src>; every other line is copied to every output.
const fs = require('fs'); const path = require('path');
const [src, outdir, ...specs] = process.argv.slice(2);
const L = fs.readFileSync(src, 'utf8').split('\n');
const segs = [];
for (let i = 0; i < L.length; i++) {
  if (!/^(test|for) ?\(/.test(L[i])) continue;
  let s = i; while (s > 0 && /^\/\//.test(L[s - 1])) s--;
  let e = i;
  if (!(/^test\(/.test(L[i]) && /\);\s*$/.test(L[i]))) { e = i + 1; while (e < L.length && !/^\}\)?;?\s*$/.test(L[e])) e++; }
  segs.push({ s, e, at: i + 1 }); i = e;
}
const want = specs.map((sp) => { const [name, r] = sp.split(':'); return { name, ranges: r.split(',').map((x) => x.split('-').map(Number)) }; });
const owner = (seg) => want.find((w) => w.ranges.some(([a, b]) => seg.at >= a && seg.at <= b));
const keep = (who) => L.filter((_, i) => { const seg = segs.find((g) => i >= g.s && i <= g.e); return !seg || owner(seg) === who; }).join('\n').replace(/\n{3,}/g, '\n\n');
fs.mkdirSync(outdir, { recursive: true });
for (const w of want) fs.writeFileSync(path.join(outdir, w.name), keep(w));
fs.writeFileSync(path.join(outdir, path.basename(src)), keep(undefined));
console.log(segs.length + ' test segments; ' + want.map((w) => w.name + ' ' + segs.filter((g) => owner(g) === w).length).join(', '));
EOF
node .fankeel/tmp/split-tests.js tests/sensitive.test.js tests sensitive-add.test.js:144-279 sensitive-path.test.js:280-417
```

   預期印 `31 test segments; sensitive-add.test.js 11, sensitive-path.test.js 12`。

3. 加來源註解。In `tests/sensitive-add.test.js`, add after `'use strict';`:

```js
// test-19: the guard's scan of chained and flagged git add, split out of tests/sensitive.test.js.
```

   In `tests/sensitive-path.test.js`, add after `'use strict';`:

```js
// test-19: the guard's scan across cd, -C and quoted paths, split out of tests/sensitive.test.js.
```

4. 跑它、看它綠，總數與切前相同：

```sh
node --test --test-reporter=tap tests/sensitive.test.js tests/sensitive-add.test.js tests/sensitive-path.test.js | grep -E '^# (tests|pass|fail) '
```

5. Commit：

```sh
git add tests/sensitive-add.test.js tests/sensitive-path.test.js tests/sensitive.test.js
git commit -m "test: split sensitive.test.js into scan, add and path files"
```

## Task 8: 拆 ledger.test.js

**Files:**
- Modify: `tests/ledger.test.js` — 留第 32-371 行（旗標、ledger 讀寫、groups）
- Read: `lib/ledger.js` — 被測的模組，不改
- Read: `scripts/ledger.js` — 被測的 CLI，不改
- Test: `tests/ledger-ranges.test.js` — 第 372-674 行（completion line、ranges、`init --range`）
- Test: `tests/ledger-lint.test.js` — 第 675-1110 行（init、lint、brief、fix、ready）
- Test: `tests/ledger-render.test.js` — 第 1111-1362 行（render.json 與頁面範圍）

**Interfaces:**
- Consumes: none
- Produces: 三個新測試檔，測試名一字不改

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 核對起點並記下切前總數：

```sh
git log -1 --format=%h -- tests/ledger.test.js
grep -n "^test(\|^for (" tests/ledger.test.js | sed -n '1p;25p;44p;67p;83p'
node --test --test-reporter=tap tests/ledger.test.js | grep -E '^# (tests|pass|fail) '
```

   預期第 1、25、44、67、83 個段落起於第 32、372、675、1144、1345 行；不符就停下回報。

2. 切檔（`process.env.CLAUDE_CONFIG_DIR = tmp(...)`（第 22 行）、`SCRIPT`、`git`、`commit`、`freshRepo`、`PLAN_HEAD`、`PLAN_TASKS`、`DESIGN`、`writePair`、`run`、`RENDER_JSON`、`pageRepo`、`commitAt`、`inRepo`、`progress`、`ledgerIn` 這些非測試的頂層程式碼複製到每個輸出檔）：

```sh
mkdir -p .fankeel/tmp
cat > .fankeel/tmp/split-tests.js <<'EOF'
// usage: node split-tests.js <src> <outdir> <name>:<from>-<to>[,<from>-<to>] ...
// A top-level test( or for ( segment (with the // lines right above it) goes to
// the output whose range holds its first line; segments in no range stay in
// <src>; every other line is copied to every output.
const fs = require('fs'); const path = require('path');
const [src, outdir, ...specs] = process.argv.slice(2);
const L = fs.readFileSync(src, 'utf8').split('\n');
const segs = [];
for (let i = 0; i < L.length; i++) {
  if (!/^(test|for) ?\(/.test(L[i])) continue;
  let s = i; while (s > 0 && /^\/\//.test(L[s - 1])) s--;
  let e = i;
  if (!(/^test\(/.test(L[i]) && /\);\s*$/.test(L[i]))) { e = i + 1; while (e < L.length && !/^\}\)?;?\s*$/.test(L[e])) e++; }
  segs.push({ s, e, at: i + 1 }); i = e;
}
const want = specs.map((sp) => { const [name, r] = sp.split(':'); return { name, ranges: r.split(',').map((x) => x.split('-').map(Number)) }; });
const owner = (seg) => want.find((w) => w.ranges.some(([a, b]) => seg.at >= a && seg.at <= b));
const keep = (who) => L.filter((_, i) => { const seg = segs.find((g) => i >= g.s && i <= g.e); return !seg || owner(seg) === who; }).join('\n').replace(/\n{3,}/g, '\n\n');
fs.mkdirSync(outdir, { recursive: true });
for (const w of want) fs.writeFileSync(path.join(outdir, w.name), keep(w));
fs.writeFileSync(path.join(outdir, path.basename(src)), keep(undefined));
console.log(segs.length + ' test segments; ' + want.map((w) => w.name + ' ' + segs.filter((g) => owner(g) === w).length).join(', '));
EOF
node .fankeel/tmp/split-tests.js tests/ledger.test.js tests ledger-ranges.test.js:372-674 ledger-lint.test.js:675-1110 ledger-render.test.js:1111-1362
```

   預期印 `83 test segments; ledger-ranges.test.js 19, ledger-lint.test.js 23, ledger-render.test.js 17`。

3. 加來源註解。In `tests/ledger-ranges.test.js`, add after `'use strict';`:

```js
// test-19: completion lines, review ranges and init --range, split out of tests/ledger.test.js.
```

   In `tests/ledger-lint.test.js`, add after `'use strict';`:

```js
// test-19: init, lint, brief, fix and ready, split out of tests/ledger.test.js.
```

   In `tests/ledger-render.test.js`, add after `'use strict';`:

```js
// test-19: the render.json check on page ranges, split out of tests/ledger.test.js.
```

4. 跑它、看它綠，總數與切前相同：

```sh
node --test --test-reporter=tap tests/ledger.test.js tests/ledger-ranges.test.js tests/ledger-lint.test.js tests/ledger-render.test.js | grep -E '^# (tests|pass|fail) '
```

5. Commit：

```sh
git add tests/ledger-ranges.test.js tests/ledger-lint.test.js tests/ledger-render.test.js tests/ledger.test.js
git commit -m "test: split ledger.test.js into core, ranges, lint and render files"
```

## Task 9: 拆 orient.test.js

**Files:**
- Modify: `tests/orient.test.js` — 留第 32-549 行（參數、專案列表、registry、signpost、檔案計數）
- Read: `scripts/orient.js` — 被測的 CLI，不改
- Test: `tests/orient-todo.test.js` — 第 550-851 行（todo: 區塊的分類與 timing）
- Test: `tests/orient-todo-order.test.js` — 第 852-1080 行（todo: 的排序、claude.md、folder mode）

**Interfaces:**
- Consumes: none
- Produces: 兩個新測試檔，測試名一字不改

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 核對起點並記下切前總數：

```sh
git log -1 --format=%h -- tests/orient.test.js
grep -n "^test(\|^for (" tests/orient.test.js | sed -n '1p;43p;54p;61p'
node --test --test-reporter=tap tests/orient.test.js | grep -E '^# (tests|pass|fail) '
```

   預期第 1、43、54、61 個段落起於第 32、565、852、1068 行；不符就停下回報。

2. 切檔（`workspace`、`run`、`many`、`ghosts`、`initGit`、`commitTodo`、`reportAt` 複製到每個輸出檔）：

```sh
mkdir -p .fankeel/tmp
cat > .fankeel/tmp/split-tests.js <<'EOF'
// usage: node split-tests.js <src> <outdir> <name>:<from>-<to>[,<from>-<to>] ...
// A top-level test( or for ( segment (with the // lines right above it) goes to
// the output whose range holds its first line; segments in no range stay in
// <src>; every other line is copied to every output.
const fs = require('fs'); const path = require('path');
const [src, outdir, ...specs] = process.argv.slice(2);
const L = fs.readFileSync(src, 'utf8').split('\n');
const segs = [];
for (let i = 0; i < L.length; i++) {
  if (!/^(test|for) ?\(/.test(L[i])) continue;
  let s = i; while (s > 0 && /^\/\//.test(L[s - 1])) s--;
  let e = i;
  if (!(/^test\(/.test(L[i]) && /\);\s*$/.test(L[i]))) { e = i + 1; while (e < L.length && !/^\}\)?;?\s*$/.test(L[e])) e++; }
  segs.push({ s, e, at: i + 1 }); i = e;
}
const want = specs.map((sp) => { const [name, r] = sp.split(':'); return { name, ranges: r.split(',').map((x) => x.split('-').map(Number)) }; });
const owner = (seg) => want.find((w) => w.ranges.some(([a, b]) => seg.at >= a && seg.at <= b));
const keep = (who) => L.filter((_, i) => { const seg = segs.find((g) => i >= g.s && i <= g.e); return !seg || owner(seg) === who; }).join('\n').replace(/\n{3,}/g, '\n\n');
fs.mkdirSync(outdir, { recursive: true });
for (const w of want) fs.writeFileSync(path.join(outdir, w.name), keep(w));
fs.writeFileSync(path.join(outdir, path.basename(src)), keep(undefined));
console.log(segs.length + ' test segments; ' + want.map((w) => w.name + ' ' + segs.filter((g) => owner(g) === w).length).join(', '));
EOF
node .fankeel/tmp/split-tests.js tests/orient.test.js tests orient-todo.test.js:550-851 orient-todo-order.test.js:852-1080
```

   預期印 `61 test segments; orient-todo.test.js 11, orient-todo-order.test.js 8`。

3. 加來源註解。In `tests/orient-todo.test.js`, add after `'use strict';`:

```js
// test-19: the todo: block's sections and timings, split out of tests/orient.test.js.
```

   In `tests/orient-todo-order.test.js`, add after `'use strict';`:

```js
// test-19: the todo: block's edit order, claude.md: and folder mode, split out of tests/orient.test.js.
```

4. 跑它、看它綠，總數與切前相同：

```sh
node --test --test-reporter=tap tests/orient.test.js tests/orient-todo.test.js tests/orient-todo-order.test.js | grep -E '^# (tests|pass|fail) '
```

5. Commit：

```sh
git add tests/orient-todo.test.js tests/orient-todo-order.test.js tests/orient.test.js
git commit -m "test: split orient.test.js into core, todo and todo-order files"
```

## Task 10: 實跑整套量並行數、定比例、連三綠並結 test-19

**Files:**
- Modify: `docs/01-guide/development.md` — `## How long the suite takes, and the fast set` 補本次量測、`--concurrency`、`slowest`、`suite-green.tap`；第 70 行「`tests/bench-projects.test.js`'s template」改指新檔
- Modify: `.fankeel/suite.json` — Task 5 建的檔；只有 16 或 32 個 worker 明顯較快時，才在同一個物件加 `"concurrency": <share>`
- Modify: `docs/90-agent/todo/test-19.md` — 步驟 8 的 `todo.js done test-19` 改寫它，與 commit 一起進版
- Read: `scripts/slow-tag.js` — 讀綠燈 TAP 標 `@slow`，不改
- Test: none — 量測本身就是驗證；每次 run 都記在 build 任務的 `suite.json`

**Interfaces:**
- Consumes: Task 4 的 `suite.js --concurrency <n|share>`、`suite.json` 的 `slowest` / `concurrency` / `ms`、`suite-green.tap`；Task 5–9 拆好的測試檔
- Produces: 定案的並行設定（`.fankeel/suite.json` 的 `concurrency`，或不建檔維持 Node 預設）；development.md 的量測段落

**Dispatch:** in-session — 要連跑五到六次整套、每次約 4–7 分鐘、搶機器鎖，得在背景啟動再用 `--wait` 前景等（stage agent 的背景 shell 不可靠會醒，2026-11-04），而且要在 `FANKEEL_BROWSER` 設成 chrome.exe 完整路徑的 shell 跑；比例要把幾次 run 放在一起判斷，拆給 subagent 只會多讀一遍。

1. 準備：確認瀏覽器路徑、沒有別人的 suite、HEAD 是 Task 9 之後：

```sh
test -f "$FANKEEL_BROWSER" && echo "browser ok: $FANKEEL_BROWSER"
git log -1 --format='%h %s'
node scripts/suite.js --session <id> --check
```

   `FANKEEL_BROWSER` 沒設就先 `export FANKEEL_BROWSER="<chrome.exe 的完整路徑>"`。看到 `suite: waiting` 就等鄰座跑完。

2. 量三種並行數各一次（repo 自己的 `scripts/suite.js`，因為 `--concurrency` 還沒發版）。每次在背景啟動，再前景 `--wait`，直到印出結果行：

```sh
node scripts/suite.js --session <id> --concurrency 16
node scripts/suite.js --session <id> --wait HEAD
node scripts/suite.js --session <id> --concurrency 32
node scripts/suite.js --session <id> --wait HEAD
node scripts/suite.js --session <id>
node scripts/suite.js --session <id> --wait HEAD
```

   每次結束讀記錄：

```sh
node -e "const r=require('./.fankeel/build/task-<started>/suite.json');console.log(r.ok,r.ms,r.concurrency||'default',JSON.stringify(r.slowest.slice(0,6)))"
```

3. 單跑對照：對最後一次預設 run 的 `slowest` 前六名與 `tests/ab-build-verify.test.js`，各單跑一次記牆鐘，算「整套裡 ÷ 單跑」的膨脹倍數：

```sh
time node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/<file>
```

4. 定比例。規則：16 或 32 那次的 `ms` 比預設那次少 10% 以上，就取較快的那個，寫成 `availableParallelism()` 的比例（本機 64：16 → `0.25`，32 → `0.5`）；否則不動、維持 Node 預設。要定比例時，In `.fankeel/suite.json`, make the object read（`nightly` 照 Task 5 原樣，數字取較快的那個）：

```json
{
  "concurrency": 0.25,
  "nightly": [
    { "dir": ".", "run": "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/nightly/drift-check.js tests/nightly/ab-build-verify-run.js" }
  ]
}
```

5. 連三綠：在同一個 HEAD、照定案設定（不帶 `--concurrency`，讓它讀 `.fankeel/suite.json`）連跑三次，每次 `--wait`。三次都要 `ok: true`、`ms < 240000`、`slowest[0].ms < 90000`，且 `tests/ab-build-verify.test.js`（Task 5 之後只剩兩條 dry 測試）在 `slowest` 裡的 `ms < 60000`（不在前十名時，第十名的 `ms < 60000` 也算）；再跑一次 `node scripts/suite.js --nightly`，要綠：

```sh
node -e "const r=require('./.fankeel/build/task-<started>/suite.json');for(const x of r.runs.slice(-3))console.log(x.ok,x.ms,x.slowest&&x.slowest[0],(x.slowest||[]).find(s=>s.file==='tests/ab-build-verify.test.js'))"
```

6. 寫文件。In `docs/01-guide/development.md`, under `## How long the suite takes, and the fast set`, add as its first paragraph（角括號換成步驟 2、3、5 量到的數字與日期；不留角括號）:

```md
Measured on <date> at `<sha8>` after test-19 split the six longest files
(`tests/bench-projects.test.js` into one `tests/bench-selftest-<project>.test.js`
per bench, `tests/commit.test.js`, `tests/sensitive.test.js`,
`tests/ledger.test.js` and `tests/orient.test.js` by topic) and moved two long
`@slow` runs that cannot be split — drift's check.sh selftest (about 158 s) and
the A/B harness's stub run (25 s alone, 143 s under load) — to
`tests/nightly/`, which `.fankeel/suite.json`'s `nightly` tier runs through
`suite.js --nightly` and `npm test` does not pick up: the whole suite took <s16> s with 16
workers, <s32> s with 32 and <s63> s with Node's default 63, so
`.fankeel/suite.json` sets `concurrency` to <share or "nothing">; three runs in a
row then took <a>, <b> and <c> s, the longest file <file> at <s> s. The whole
suite's wall-clock is its longest file, not its total work divided by the
workers (docs/90-agent/judgements/2026-11-03-suite-parallel.md), so a file
over 90 s is split rather than the workers raised. Every `node --test` run
`suite.js` makes records its ten longest files as `slowest` in `suite.json`
(`lib/filetimes.js`, the sum of each file's top-level test durations), and a
green run keeps its TAP as `suite-green.tap` beside it for `slow-tag.js`.
`suite.js --concurrency <n|share>` tries another worker count for one run.
```

   In `docs/01-guide/development.md`, change the sentence ending `` `tests/bench-projects.test.js`'s template is. `` to end `` as `tests/drift.test.js`'s `bench/drift` name is. `` and the command `node scripts/slow-tag.js run.tap` paragraph's first sentence to start `` Re-tag from the last green run's `.fankeel/build/task-<started>/suite-green.tap`, or run ``.

7. Commit：

```sh
git add docs/01-guide/development.md
git add .fankeel/suite.json 2>/dev/null
git commit -m "docs: the suite's wall-clock after test-19's splits, and its worker setting"
```

8. 結 test-19——只在步驟 5 三個條件都成立時：

```sh
node F:/ymlab/fankeel-dist/scripts/todo.js done test-19 --sha $(git rev-parse --short HEAD) --disposition done
git add docs/90-agent/todo/test-19.md
git commit -m "docs: close test-19"
```

   `todo.js done` 若把條目移到別的路徑，改用 `git add -A docs/90-agent/todo/` 把移動一起進版。

   有任一條不成立（牆鐘 ≥ 240 s、某檔 ≥ 90 s、ab-build-verify ≥ 60 s）就不結；把三次 run 的 `ms` 與 `slowest` 前三名寫進 build 報告，在 build gate 說明哪一條沒過、下一個該拆的檔是哪個。

## Coverage

| promise | task |
|---|---|
| land-14 — 沒有基準比對，suite.js blocker 仍只看紅綠；do now | Task 1, Task 2, Task 3 |
| land-14 要做：讓 suite.js 能在 base sha 的乾淨 worktree 跑一次基準並存進 suite.json | Task 2（`--baseline`）、Task 1（`recordBaseline`、`baseline` 欄） |
| land-14 要做：blocker 在「紅的測試全都也在基準裡紅」時改成放行並在 task.js land 印出那幾條測試名，而不是拒絕 | Task 1（`againstBase`、`blocker`）、Task 3（`cmdLand` 的 `suite: red at … as at base …` 行） |
| land-14 要做：新紅（基準沒紅的）照樣擋 | Task 1（` — not red at base <base8>: <names>`） |
| land-14 完成條件：基準紅 A、B，這次紅 A、B → task.js land 記錄並印出 A、B | Task 3（`tests/land-baseline.test.js` 第一條） |
| land-14 完成條件：這次紅 A、C → 照樣拒絕並點名 C | Task 3（`tests/land-baseline.test.js` 第二條）、Task 1 |
| test-19 — 量並行數再拆最長檔；do now | Task 4–Task 10 |
| test-19 要做 (1)：六檔單跑幾秒、整套裡幾秒，算負載膨脹倍數；--test-concurrency=16、32、63 各跑一次整套記牆鐘（suite.js 加 --concurrency 或讀 profile key，預設不變） | Task 4（`--concurrency`、`.fankeel/suite.json` 的 `concurrency`、`slowest`）、Task 10 步驟 2–3 |
| test-19 要做 (2)：超過 100 秒的檔拆成數個檔（bench-projects 一個 bench 一檔；commit、sensitive 按主題拆） | Task 5、Task 6、Task 7；ledger 與 orient 同樣超過 100 秒，Task 8、Task 9 |
| test-19 要做 (2)：drift 那條 158 秒的測試考慮改成只在 land 跑 | Task 5 — 取這條替代：移到 `tests/nightly/drift-check.js`，由 `.fankeel/suite.json` 的 nightly tier（`suite.js --nightly`）跑，`npm test` 不再跑它；它是單一測試、切不開 |
| test-19 要做 (3)：若 16 或 32 個 worker 牆鐘更短，就固定成 availableParallelism() 的比例，不寫死 | Task 4（比例語法）、Task 10 步驟 4 |
| test-19 要做 (4)：suite.js 綠的時候也留一份 TAP，slow-tag.js 才有料可標 | Task 4（`suite-green.tap`） |
| test-19 完成條件：整套全跑牆鐘從約 7 分鐘降到 4 分鐘以下，連續三次綠 | Task 10 步驟 5、8 |
| test-19 完成條件：沒有單一測試檔超過 90 秒 | Task 5（bench 一案一檔、drift 長測試移到 nightly）、Task 6–9 拆檔、Task 10 步驟 5 以 `slowest[0].ms < 90000` 驗 |
| test-19 完成條件：ab-build-verify 在整套裡不再超過 60 秒 | Task 5 — 慢的是整套開頭的負載（單跑 25 秒、整套 143 秒），不是它自己的程式；那條非 dry 的 stub run 移到 nightly tier（`tests/nightly/ab-build-verify-run.js`，逾時 280000），整套裡的 `tests/ab-build-verify.test.js` 只剩兩條 dry 測試；Task 10 步驟 5 驗 `< 60000` |
