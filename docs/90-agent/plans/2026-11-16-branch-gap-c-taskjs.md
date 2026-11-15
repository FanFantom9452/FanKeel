---
status: design-intent
last_verified: 2026-11-16
---

# 分支離 main 多遠 — C 組：task.js 說實話 Implementation Plan

**Goal:** `task.js land` 不再把沒發生的合併記成 `merge`，每次 land 與 start 都印出並記下離基底多遠，`profile show` 在 cwd 的 repo 有 profile 時讀那一份。
**Architecture:** 兩個 task，都改 `scripts/task.js`，以函式名定位。Task 1 動 `LAND_VERBS`、`STRING_FLAGS`、`onBase`、`cmdLand` 與 help 的 `land` 那行；Task 2 動 `cmdStart` 與 `projectRootFor`。量距離全部來自 A 組的 `lib/branchgap.js`（`baseOf`、`gap`、`line`、`over`）與 `lib/profile.js` 的 `parseBranchLimit`、`parseBranchTheme`，本組不另寫 git 指令量距離。
**Tech Stack:** Node >= 22.13（`package.json` `engines`），`node:test`、`node:assert/strict`，git CLI 經 `execFileSync`；不加任何依賴。
**Spec:** [2026-11-16-branch-gap-design.md](2026-11-16-branch-gap-design.md)
**Planned at:** 3b6a5ec12

索引：[2026-11-16-branch-gap-index.md](2026-11-16-branch-gap-index.md)，本組是 C 列。依賴 A 組完成，且 away-stuck（task-20261115T080608）land 之後才 build。

## Global Constraints

- 沒有 `CLAUDE.md`；約定取自 `CONTRIBUTING.md`、`docs/01-guide/development.md`、`.fankeel/map.md`（generated at HEAD 2890fa3ab）與既有程式。
- 不新增依賴，不在 `hooks/` 下新增檔（`CONTRIBUTING.md:40-41` 的 Maintenance 一條：「no new dependency, no new file under `hooks/`, no new generated name」）。
- Node `>=22.13`（`package.json` `engines.node`）。
- `scripts/task.js` 用 4 格縮排、`'use strict'`、單引號；換行用檔內的 `NL` 常數（`scripts/task.js:77`）組訊息；拒絕一律走 `fail(message)`（`scripts/task.js:176`：寫 stdout、`exit 1`）。
- git 子程序一律 `execFileSync('git', args, { windowsHide: true, cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })`，失敗回 `null`，從不 throw 出命令（同 `onBase`，`scripts/task.js:1772-1774`）。
- 測試：`npm test` = `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`；快組 `npm run test:fast` 加 `--test-skip-pattern=@slow`。一個 test 跑到 10 秒以上名字要帶 ` @slow`（`docs/01-guide/development.md:27`）。
- 測試暫存目錄一律 `require('./tmp.js')`（`tests/tmp.js`，`os.tmpdir()` 下、exit 時刪），呼叫 `task.js` 時一律帶 `--root <dir> --claude-dir <dir>/cfg` 且 `CLAUDE_CONFIG_DIR` 指同處（`tests/land-baseline.test.js:16-23`）。
- implementer 只跑自己的測試檔，不跑整個 suite；父 session 在 commit 一組前跑 `node scripts/suite.js --session <id> --fast`。
- 每次改 fankeel 都要 release：bug fix 升 patch、feature 升 minor（`scripts/version.js` 從 source repo 跑），由 land 階段做，不在本計畫的 task 內。
- 訊息與 stdout 行的字面形狀照索引 `## 共用介面` 表；兩個空格是兩個半形空格，`、`、`，`、`→`、`—` 是全形／字面字元，原樣抄。

## Risks

- 行號會移動 — Task 1、Task 2 — away-stuck 在本組之前 land，它在 `scripts/task.js` 加 `stuck` 指令，下面每個 `Modify:` 的行號範圍是 3b6a5ec12 的數字。每個 task 的第一步先用 Grep 找函式名（`const LAND_VERBS`、`const STRING_FLAGS`、`function onBase`、`function cmdLand`、`'  land <merge`、`function cmdStart`、`function projectRootFor`），讀那個函式全文再改，不照行號貼。
- 既有測試斷言舊行為 — Task 1 — `tests/task-control.test.js:927-965`（以 test 名 `land merge on the base branch with no worktree is recorded as direct, and stays merge anywhere else` 定位；away-stuck land 後行號可能移動）在 `main` 上設 `origin/HEAD → origin/develop` 後、以及切到 `fk/x` 後各跑一次 `land merge`，斷言 `^fankeel — land: merge$`。§3 第二點之後這兩處都會 exit 1。本組 owns 這個檔：Task 1 第 5 步把那兩段換成 exit 1 與 `cmdLand` 拒絕的第一行（`land: main is not develop — nothing was merged`／`land: fk/x is not main — nothing was merged`），test 名改成 `... and is refused anywhere else`。同一段的 `origin/HEAD → origin/fk/x` 子案例：`baseOf` 回 `fk/x`、`onBase` 因 `fk/` 前綴回 `null`，拒絕第一行會是 `land: fk/x is not fk/x — nothing was merged`——字面不通但結果（exit 1、什麼都不記）正確；替換碼只斷言 exit 1 與 ` — nothing was merged` 結尾，不把這句怪話寫死。
- 基底認不出來 — Task 1 — `baseOf` 回 `null`（沒有 `origin/HEAD`、沒有 `main`、沒有 `master`）時本組不拒絕，照舊記 `merge`：拒絕訊息要寫 `<branch> is not <base>`，沒有 base 就沒有一句真話可說。不是 git repo（`gap()` 回 `null`）同樣照舊，這是 `tests/task-control.test.js:858` 那類非 git fixture 仍記 `merge` 的原因。
- `onBase` 改呼叫 `baseOf` 的邊角 — Task 1 — 舊碼在沒有 `origin/HEAD` 時 `main` 與 `master` 都算基底；`baseOf` 在 `main` 存在時只認 `main`。同時有 `main` 與 `master`、HEAD 在 `master` 的 repo 會從 `direct` 變成拒絕。既有測試沒有這種 fixture；Task 1 跑 `tests/task-control.test.js` 與 `tests/land-baseline.test.js` 確認其餘 direct 測試仍綠。
- `--from` 成為字串旗標 — Task 1 — `lib/argv.js` 以精確旗標名比對（`Object.hasOwn(stringFlags, flag)`），`--from-gate` 不受影響；Task 1 跑 `node --test tests/argv.test.js tests/argv-leading-flags.test.js` 確認。
- `projectRootFor` 看 cwd 之後波及 `cmdStart` — Task 2 — `cmdStart` 讀 profile、開 worktree、刷新 agent 檔、`twoRegistries` 都經 `projectRootFor`。cwd 的 repo 只有在 registry 根底下、不是根本身、且已有 `.fankeel/profile.json` 時才被採用；linked worktree（例如 `.claude/worktrees/agent-x`）認它的主 checkout，不認自己，否則 fankeel 自己在 Claude worktree 裡跑時會讀到 worktree 裡那份 tracked 的 `profile.json`。測試從 fankeel repo 的 cwd 跑、`--root` 在 `os.tmpdir()`，不在根底下，所以既有測試不受影響；Task 2 跑 `node --test tests/profile-project.test.js tests/task-control.test.js` 確認。
- A 組形狀 — Task 1、Task 2 — `lib/branchgap.js` 與 `profile.parseBranchLimit`／`parseBranchTheme` 在寫這份計畫時還不存在。兩個 task 第一步先 `node -e "const b=require('./lib/branchgap.js');const p=require('./lib/profile.js');console.log(typeof b.gap,typeof b.baseOf,typeof b.line,typeof b.over,typeof p.parseBranchLimit,typeof p.parseBranchTheme)"` 確認六個都是 `function`；不是就停下回報，不自己補。

## Task 1: land 說實話 — `stay`、拒絕假合併、`--from`、距離行

**Files:**
- Modify: `scripts/task.js:28-250` — 頂端 require 加 `lib/branchgap.js`；`LAND_VERBS` 加 `stay`；`STRING_FLAGS` 加 `from`
- Modify: `scripts/task.js:1765-2045` — `onBase` 改呼叫 `baseOf`；`cmdLand` 拒絕假合併、`--from`、`stay`、`d.land.gap`、距離行與 `push: ask` 行；help 的 `land` 那行
- Read: `lib/branchgap.js` — `baseOf`、`gap`、`line`、`over`（A 組產出，形狀見索引 `## 共用介面`）
- Read: `lib/profile.js` — `parseBranchLimit`、`parseBranchTheme`、`KEYS['branch.limit']` 內建 `3d,100`
- Read: `lib/guard.js` — `worktreeOf(data)`（`cmdLand` 已在用）
- Read: `lib/argv.js` — `splitAroundVerb` 以 `STRING_FLAGS` 決定哪些旗標吃下一個字
- Read: `tests/land-baseline.test.js` — fixture 與 `run()` 的寫法
- Modify: `tests/task-control.test.js:927-965` — 以 test 名 `land merge on the base branch with no worktree is recorded as direct, and stays merge anywhere else` 定位（away-stuck 可能移動行號）；那兩段 `land merge` 斷言改成拒絕，見 Risks 第二條
- Test: `tests/task-land-stay.test.js`

**Interfaces:**
- Consumes: `baseOf(dir: string) → string | null`；`gap(dir: string, now = Date.now()) → { branch, base, ahead, behind, days, unpushed, remotes } | null`；`line(g) → string`；`over(g, limit, themes, now = Date.now()) → string | null`（`lib/branchgap.js`）。`profile.parseBranchLimit(s: string) → { days, commits } | null`；`profile.parseBranchTheme(s: string | null) → Array<{ branch, due }> | null`（`lib/profile.js`）。`valuesOfRecord(root, data, opts)`（`scripts/task.js`，已存在）。
- Produces: `node scripts/task.js land stay --session <id>` → `d.land = { integration: 'stay', branch: <gap 的 branch>, at, gap }`，exit 0，第一行 `fankeel — land: stay on <branch>`（含索引的 `land: stay on <branch>`）。`node scripts/task.js land merge --from <b> --session <id>` → `d.land = { integration: 'merge', from: <b>, at, gap }`，第一行 `fankeel — land: merge from <b>`。拒絕：exit 1，stdout 恰三行 `land: <branch> is not <base> — nothing was merged`、`line(g)`、`land: run land.js merge --branch <branch> then task.js land merge --from <branch>, or task.js land stay`。每次成功的 land，stdout 末尾多一行 `line(g)`，`over(...)` 非 `null` 且 `g.unpushed > 0` 時再多一行 `push: ask — <over 的字串>，沒推 <unpushed>`。`d.land.gap = { ahead, behind, days, unpushed }`，`gap()` 回 `null` 時不寫。

**Dispatch:** implementer, sonnet — 程式與測試都在計畫裡；轉寫加測試。

1. 先確認 A 組形狀（Risks 最後一條的 `node -e`），再用 Grep 找 `const LAND_VERBS`、`const STRING_FLAGS`、`function onBase`、`function cmdLand`、`'  land <merge` 五處，讀 `cmdLand` 全文。

2. Write the failing test. 新檔 `tests/task-land-stay.test.js`：

In `tests/task-land-stay.test.js`, the whole file:

```js
'use strict';
// docs/90-agent/plans/2026-11-16-branch-gap-design.md §3: task.js land on a
// branch that is not base, with no worktree, no longer records a merge that
// never happened; `stay` and `merge --from` say what did happen, and every
// land prints the distance line it writes into d.land.gap, from one gap().
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';

// --claude-dir and CLAUDE_CONFIG_DIR both point into the scratch root, as tests/land-baseline.test.js does.
function run(dir, args) {
    const cfg = path.join(dir, 'cfg');
    try {
        return { out: execFileSync(process.execPath, [SCRIPT, ...args, '--root', dir, '--claude-dir', cfg], { encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: cfg } }), code: 0 };
    } catch (e) {
        return { out: String(e.stdout || ''), code: e.status };
    }
}

// main: m1 m2; feat/x branches off: f1 f2 f3; main again: m3; HEAD back on
// feat/x. No remote, so every one of the six commits is unpushed.
function onFeature() {
    const dir = tmp('fankeel-land-stay-');
    const git = (args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();
    git(['init', '-q', '-b', 'main']);
    git(['commit', '-q', '--allow-empty', '-m', 'm1']);
    git(['commit', '-q', '--allow-empty', '-m', 'm2']);
    git(['checkout', '-q', '-b', 'feat/x']);
    for (const m of ['f1', 'f2', 'f3']) git(['commit', '-q', '--allow-empty', '-m', m]);
    git(['checkout', '-q', 'main']);
    git(['commit', '-q', '--allow-empty', '-m', 'm3']);
    git(['checkout', '-q', 'feat/x']);
    assert.equal(run(dir, ['start', '--session', A, '--task', 'ship it']).code, 0);
    return { dir, git };
}

const LINE = /^branch: feat\/x → main  領先 (\d+)、落後 (\d+)、離開 (\d+) 天、沒推 (\d+)$/m;

test('land merge on feat/x with no worktree is refused, names both ways out, and records nothing', () => {
    const { dir } = onFeature();
    const out = run(dir, ['land', 'merge', '--session', A]);
    assert.equal(out.code, 1, out.out);
    const lines = out.out.trim().split('\n');
    assert.equal(lines.length, 3, out.out);
    assert.equal(lines[0], 'land: feat/x is not main — nothing was merged');
    assert.match(lines[1], LINE);
    assert.equal(lines[2], 'land: run land.js merge --branch feat/x then task.js land merge --from feat/x, or task.js land stay');
    assert.equal(registry.readSession(dir, A).land, undefined);
    assert.equal(registry.readSession(dir, A).active, true);
});

test('land merge --from feat/x records merge and from', () => {
    const { dir } = onFeature();
    const out = run(dir, ['land', 'merge', '--from', 'feat/x', '--session', A]);
    assert.equal(out.code, 0, out.out);
    assert.match(out.out, /^fankeel — land: merge from feat\/x$/m);
    const land = registry.readSession(dir, A).land;
    assert.equal(land.integration, 'merge');
    assert.equal(land.from, 'feat/x');
});

test('--from on a verb other than merge is refused', () => {
    const { dir } = onFeature();
    const out = run(dir, ['land', 'keep', '--from', 'feat/x', '--session', A]);
    assert.equal(out.code, 1, out.out);
    assert.equal(out.out.trim(), '--from goes with merge only: task.js land merge --from <branch>');
    assert.equal(registry.readSession(dir, A).land, undefined);
});

test('land stay records stay and the branch it stayed on', () => {
    const { dir } = onFeature();
    const out = run(dir, ['land', 'stay', '--session', A]);
    assert.equal(out.code, 0, out.out);
    assert.match(out.out, /^fankeel — land: stay on feat\/x$/m);
    const land = registry.readSession(dir, A).land;
    assert.equal(land.integration, 'stay');
    assert.equal(land.branch, 'feat/x');
    assert.ok(Date.parse(land.at));
});

test('the distance line land prints and d.land.gap come from the same gap()', () => {
    const { dir } = onFeature();
    const out = run(dir, ['land', 'stay', '--session', A]);
    assert.equal(out.code, 0, out.out);
    const m = out.out.match(LINE);
    assert.ok(m, out.out);
    const written = registry.readSession(dir, A).land.gap;
    assert.deepEqual(written, { ahead: Number(m[1]), behind: Number(m[2]), days: Number(m[3]), unpushed: Number(m[4]) });
    assert.deepEqual(written, { ahead: 3, behind: 1, days: 0, unpushed: 6 });
    assert.doesNotMatch(out.out, /^push: ask/m, 'under the built-in 3d,100 nothing is over');
});

test('over branch.limit with unpushed commits, land adds the push: ask line', () => {
    const { dir } = onFeature();
    assert.equal(run(dir, ['profile', 'set', 'branch.limit', '1d,2']).code, 0);
    const out = run(dir, ['land', 'stay', '--session', A]);
    assert.equal(out.code, 0, out.out);
    assert.match(out.out, /^push: ask — 領先 3 筆，已達 branch.limit 的 2 筆，沒推 6$/m);
});

test('land merge back on main is still direct, and prints the on-base distance line', () => {
    const { dir, git } = onFeature();
    git(['checkout', '-q', 'main']);
    const out = run(dir, ['land', 'merge', '--session', A]);
    assert.equal(out.code, 0, out.out);
    assert.match(out.out, /^fankeel — land: direct \(already on main, nothing to merge\)$/m);
    assert.match(out.out, /^branch: main  沒推 6$/m);
    const land = registry.readSession(dir, A).land;
    assert.equal(land.integration, 'direct');
    assert.deepEqual(land.gap, { ahead: 0, behind: 0, days: 0, unpushed: 6 });
});

test('outside a git repo land merge is recorded as before, with no gap field', () => {
    const dir = tmp('fankeel-land-stay-');
    assert.equal(run(dir, ['start', '--session', A, '--task', 'ship it']).code, 0);
    const out = run(dir, ['land', 'merge', '--session', A]);
    assert.equal(out.code, 0, out.out);
    const land = registry.readSession(dir, A).land;
    assert.equal(land.integration, 'merge');
    assert.equal('gap' in land, false);
    assert.doesNotMatch(out.out, /^branch: /m);
});
```

3. Run it and watch it fail:

```
node --test tests/task-land-stay.test.js
```

Expected: the refusal, `--from`, `stay` and distance tests fail (`land is one of: merge, pr, keep, direct` for `stay`; exit 0 with `land: merge` for the refusal).

4. Write the minimal implementation.

In `scripts/task.js`, beside `const suite = require('../lib/suite.js');` in the top require block, add:

```js
const branchgap = require('../lib/branchgap.js');
```

In `scripts/task.js`, replace the `LAND_VERBS` line with:

```js
// `stay`: the work stays on the branch it was done on and nothing reaches the
// base — docs/90-agent/plans/2026-11-16-branch-gap-design.md §3.
const LAND_VERBS = ['merge', 'pr', 'keep', 'direct', 'stay'];
```

In `scripts/task.js`, in `STRING_FLAGS`, after `run: 'run',`, add:

```js
    // `land merge --from <branch>`: the branch land.js merge --branch merged.
    from: 'from',
```

In `scripts/task.js`, replace the body of `function onBase(dir)` (keep its comment above, change its last sentence to name `baseOf`) with:

```js
function onBase(dir) {
    let branch = null;
    try { branch = execFileSync('git', ['symbolic-ref', '--quiet', '--short', 'HEAD'], { windowsHide: true, cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { return null; }
    if (!branch || branch.startsWith('fk/')) return null;
    // lib/branchgap.js baseOf: origin/HEAD's branch, else main, else master.
    return branch === branchgap.baseOf(dir) ? branch : null;
}
```

In `scripts/task.js`, in `cmdLand`, replace the block from the comment `// A \`merge\` typed where nothing was merged` through `const kind = landedOn ? 'direct' : verb;` with:

```js
    // §3 of docs/90-agent/plans/2026-11-16-branch-gap-design.md: one gap(),
    // measured here, is what the distance line prints and what d.land.gap holds.
    const g = branchgap.gap(projectRoot);
    if (opts.from !== undefined && verb !== 'merge') fail('--from goes with merge only: task.js land merge --from <branch>');
    const from = opts.from !== undefined ? String(opts.from).trim() : null;
    // A `merge` typed where nothing was merged: no worktree on the entry, none
    // named by the suite record, no --from naming the branch land.js merged.
    // On the base branch that is recorded as `direct`; anywhere else it is
    // refused, naming both ways out. No git repo or no base: as before.
    const ownTree = (rec || {}).tree;
    const untreed = verb === 'merge' && !from && !worktreeOf(current) && !ownTree;
    const landedOn = untreed ? onBase(projectRoot) : null;
    if (untreed && !landedOn && g && g.base) {
        const b = g.branch || '(detached)';
        fail(['land: ' + b + ' is not ' + g.base + ' — nothing was merged',
            branchgap.line(g),
            'land: run land.js merge --branch ' + b + ' then task.js land merge --from ' + b + ', or task.js land stay'].join(NL));
    }
    const kind = landedOn ? 'direct' : verb;
```

In `scripts/task.js`, in `cmdLand`, replace the three lines inside `registry.update` that build and store `land` (`const land = { integration: kind, at: now() };`, `if (opts.push !== undefined) land.push = opts.push;` and `d.land = land;`) with:

```js
        const land = { integration: kind, at: now() };
        if (from) land.from = from;
        if (kind === 'stay') land.branch = g ? g.branch : null;
        if (opts.push !== undefined) land.push = opts.push;
        if (g) land.gap = { ahead: g.ahead, behind: g.behind, days: g.days, unpushed: g.unpushed };
        d.land = land;
```

In `scripts/task.js`, in `cmdLand`, just above `return 'fankeel — land: '`, add:

```js
    // The distance line, and the push question where the branch has been away
    // too long and holds commits no remote has. Same g as d.land.gap above.
    let distance = '';
    if (g) {
        distance = NL + branchgap.line(g);
        const values = valuesOfRecord(root, current, opts);
        const limit = profile.parseBranchLimit(String(values['branch.limit'] || '')) || { days: 3, commits: 100 };
        const themes = profile.parseBranchTheme(values['branch.theme'] == null ? null : String(values['branch.theme'])) || [];
        const past = branchgap.over(g, limit, themes);
        if (past && g.unpushed > 0) distance += NL + 'push: ask — ' + past + '，沒推 ' + g.unpushed;
    }
    const said = kind === 'stay' ? 'stay on ' + ((g && g.branch) || '(detached)')
        : landedOn ? 'direct (already on ' + landedOn + ', nothing to merge)'
        : from ? 'merge from ' + from
        : verb;
```

In `scripts/task.js`, in `cmdLand`, replace the `return 'fankeel — land: ' + ...` line with:

```js
    return 'fankeel — land: ' + said + (opts.push === true ? ', push' : opts.push === false ? ', no push' : '') + reds + asBase + swept + closing + waiting + distance;
```

In `scripts/task.js`, in `USAGE`, replace the `'  land <merge|pr|keep|direct> [--push|--no-push]',` line and the one under it with:

```js
    '  land <merge|pr|keep|direct|stay> [--from <branch>] [--push|--no-push]',
    '                                    record the integration this task actually took;',
    '                                    merge off base with no worktree needs --from, else stay',
```

5. Update the old test that asserts a merge off base. In `tests/task-control.test.js`, Grep for the test name `land merge on the base branch with no worktree is recorded as direct, and stays merge anywhere else` (927 at 3b6a5ec12) and read it whole.

In `tests/task-control.test.js`, rename that test:

```js
test('land merge on the base branch with no worktree is recorded as direct, and is refused anywhere else', () => {
```

In `tests/task-control.test.js`, in that test, replace the four lines from `git(['symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/develop']);` through `assert.equal(entry(dir, A).land.integration, 'merge');` (the one right after the `'origin/HEAD names another branch'` assertion) with:

```js
  git(['symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/develop']);
  out = run(dir, ['land', 'merge', '--session', A]);
  assert.equal(out.code, 1, out.out);
  assert.equal(out.out.split(/\r?\n/)[0], 'land: main is not develop — nothing was merged', 'origin/HEAD names another branch');
  assert.equal(entry(dir, A).land.integration, 'direct', 'the refusal leaves the last land as it was');
```

In `tests/task-control.test.js`, in that test, replace the eight lines from `git(['checkout', '-q', '-b', 'fk/x']);` through the `assert.equal(entry(dir, A).land.integration, 'merge');` after the `'origin/HEAD names the fk/ branch HEAD is on'` assertion with:

```js
  git(['checkout', '-q', '-b', 'fk/x']);
  out = run(dir, ['land', 'merge', '--session', A]);
  assert.equal(out.code, 1, out.out);
  assert.equal(out.out.split(/\r?\n/)[0], 'land: fk/x is not main — nothing was merged', 'an fk/ branch is never base');
  assert.equal(entry(dir, A).land.integration, 'merge', 'the refusal leaves the last land as it was');
  git(['symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/fk/x']);
  out = run(dir, ['land', 'merge', '--session', A]);
  assert.equal(out.code, 1, out.out);
  assert.match(out.out.split(/\r?\n/)[0], / — nothing was merged$/, 'origin/HEAD names the fk/ branch HEAD is on');
  assert.equal(entry(dir, A).land.integration, 'merge', 'the refusal leaves the last land as it was');
```

Leave the rest of the test as it is: the `git(['symbolic-ref', '--delete', 'refs/remotes/origin/HEAD']);` lines after each block, the suite-record-with-tree case (still `merge`, `ownTree` set) and the closing `land direct --push` case.

6. Run them and watch them pass:

```
node --test tests/task-land-stay.test.js tests/land-baseline.test.js tests/argv.test.js tests/argv-leading-flags.test.js tests/task-control.test.js
```

Expected: all pass. Any red test in `tests/task-control.test.js` is a regression of this task — fix it here.

7. Commit: `git add scripts/task.js tests/task-land-stay.test.js tests/task-control.test.js` and `git commit -m "fix: task.js land refuses a merge that did not happen; stay, --from, distance line"`.

## Task 2: start 看分支、`projectRootFor` 先看 cwd 的 repo

**Files:**
- Modify: `scripts/task.js:590-800` — `cmdStart`：不開 worktree 時算 `gap(專案根)`，條目寫 `branch`，印距離行與 `ask:` 行
- Modify: `scripts/task.js:1253-1300` — `projectRootFor` 沒給 `--project` 時先看 cwd 的 repo；新增 `cwdRepo(root)`
- Read: `lib/branchgap.js` — `gap`、`line`（A 組產出）
- Read: `lib/profile.js` — `parseBranchTheme`、`projectFile(dir)`
- Read: `lib/docs.js` — `projectRootsFor`，`projectRootFor` 退回時照舊用它
- Read: `tests/profile-project.test.js` — `spawnSync` 與 `profile` 子指令 fixture 的寫法
- Read: `tests/land-baseline.test.js` — git fixture 與 `run()` 的寫法
- Test: `tests/task-start-branch.test.js`
- Test: `tests/profile-show-root.test.js`

**Interfaces:**
- Consumes: `gap(dir: string, now = Date.now()) → { branch, base, ahead, behind, days, unpushed, remotes } | null`、`line(g) → string`（`lib/branchgap.js`）；`profile.parseBranchTheme(s: string | null) → Array<{ branch, due }> | null`、`profile.projectFile(dir) → string`（`lib/profile.js`）。Task 1 不產出本 task 用的名字：`lib/branchgap.js` 在 `cmdStart` 內就地 require，不依賴 Task 1 加的頂端 require。
- Produces: `task.js start` 不開 worktree 且 `gap()` 非 `null` 時，條目 `branch: { name: string | null, base: string | null, ahead: number, behind: number }`；stdout 在 `effortHint` 那行之後多一行（不縮排）`line(g)`；`g.branch`、`g.base` 都非 `null`、兩者不同、`g.branch` 不在 `branch.theme` 裡時再多一行（不縮排）`ask: 切回 <base> 或疊在 <branch> 上`。`projectRootFor(root, opts)` 沒有 `opts.project` 時，回 cwd 所在 repo（linked worktree 換成它的主 checkout）的 realpath —— 條件是它在 registry 根底下、不是根本身、且有 `.fankeel/profile.json`；否則照舊。

**Dispatch:** implementer, sonnet — 程式與測試都在計畫裡；轉寫加測試。

1. 先確認 A 組形狀（Risks 最後一條的 `node -e`），再用 Grep 找 `function cmdStart`、`function projectRootFor`，兩個函式全文讀過；在 `cmdStart` 裡找到 worktree 那段（`profile.wantsWorktree(`）與 `lines.push(effortHint(`。

2. Write the failing tests.

In `tests/task-start-branch.test.js`, the whole file:

```js
'use strict';
// docs/90-agent/plans/2026-11-16-branch-gap-design.md §4: task.js start with
// no worktree of its own measures the project root's branch, writes it on the
// entry, prints the distance line, and asks once when the branch is neither
// the base nor a declared theme line.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';

function run(dir, args) {
    const cfg = path.join(dir, 'cfg');
    try {
        return { out: execFileSync(process.execPath, [SCRIPT, ...args, '--root', dir, '--claude-dir', cfg], { encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: cfg } }), code: 0 };
    } catch (e) {
        return { out: String(e.stdout || ''), code: e.status };
    }
}

// main: m1; with `feature`, feat/x branches off with f1 f2 and HEAD stays there.
function repo(feature) {
    const dir = tmp('fankeel-start-branch-');
    const git = (args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();
    git(['init', '-q', '-b', 'main']);
    git(['commit', '-q', '--allow-empty', '-m', 'm1']);
    if (feature) {
        git(['checkout', '-q', '-b', 'feat/x']);
        git(['commit', '-q', '--allow-empty', '-m', 'f1']);
        git(['commit', '-q', '--allow-empty', '-m', 'f2']);
    }
    return dir;
}

test('start on feat/x writes branch, prints the distance line and the ask line', () => {
    const dir = repo(true);
    const out = run(dir, ['start', '--session', A, '--task', 'x']);
    assert.equal(out.code, 0, out.out);
    assert.deepEqual(registry.readSession(dir, A).branch, { name: 'feat/x', base: 'main', ahead: 2, behind: 0 });
    assert.match(out.out, /^branch: feat\/x → main  領先 2、落後 0、離開 0 天、沒推 3$/m);
    assert.match(out.out, /^ask: 切回 main 或疊在 feat\/x 上$/m);
});

test('a branch declared in branch.theme prints the distance line and no ask line', () => {
    const dir = repo(true);
    assert.equal(run(dir, ['profile', 'set', 'branch.theme', 'feat/x@2099-12-31']).code, 0);
    const out = run(dir, ['start', '--session', A, '--task', 'x']);
    assert.equal(out.code, 0, out.out);
    assert.match(out.out, /^branch: feat\/x → main  /m);
    assert.doesNotMatch(out.out, /^ask: /m);
    assert.equal(registry.readSession(dir, A).branch.name, 'feat/x');
});

test('start on main writes branch with nothing ahead and no ask line', () => {
    const dir = repo(false);
    const out = run(dir, ['start', '--session', A, '--task', 'x']);
    assert.equal(out.code, 0, out.out);
    assert.deepEqual(registry.readSession(dir, A).branch, { name: 'main', base: 'main', ahead: 0, behind: 0 });
    assert.match(out.out, /^branch: main  沒推 1$/m);
    assert.doesNotMatch(out.out, /^ask: /m);
});

test('start outside a git repo writes no branch field and prints no distance line', () => {
    const dir = tmp('fankeel-start-branch-');
    const out = run(dir, ['start', '--session', A, '--task', 'x']);
    assert.equal(out.code, 0, out.out);
    assert.equal('branch' in registry.readSession(dir, A), false);
    assert.doesNotMatch(out.out, /^branch: /m);
});

test('start that opens its own worktree writes no branch field', () => {
    const dir = repo(true);
    assert.equal(run(dir, ['profile', 'set', 'worktree', 'architectural']).code, 0);
    const out = run(dir, ['start', '--session', A, '--task', 'x', '--class', 'architectural']);
    assert.equal(out.code, 0, out.out);
    const data = registry.readSession(dir, A);
    assert.ok(data.worktree, out.out);
    assert.equal('branch' in data, false);
    assert.doesNotMatch(out.out, /^ask: /m);
});
```

In `tests/profile-show-root.test.js`, the whole file:

```js
'use strict';
// docs/90-agent/plans/2026-11-16-branch-gap-design.md §7: `profile show` run
// inside a repo under the registry root read the root's profile, never the
// repo's. With no --project it now reads the cwd's repo when that repo has a
// .fankeel/profile.json, and falls back to the root otherwise.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync, execFileSync } = require('node:child_process');
const profile = require('../lib/profile.js');
const tmp = require('./tmp.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const run = (d, cwd, args) => {
    const cfg = path.join(d, 'cfg');
    return spawnSync(process.execPath, [TASK, 'profile', ...args, '--root', d, '--claude-dir', cfg], { cwd, encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
};
const git = (cwd, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd, encoding: 'utf8' }).trim();
const first = (r) => r.stdout.split(/\r?\n/)[0];
const real = (p) => fs.realpathSync.native(p);

// A registry root that is not a repo, with the repo `app` under it — the
// Trovara layout (a workspace holding the .fankeel, the repo one level down).
function workspace(withProfile) {
    const d = tmp('fankeel-profile-root-');
    const sub = path.join(d, 'app');
    fs.mkdirSync(sub);
    git(sub, ['init', '-q', '-b', 'main']);
    if (withProfile) {
        fs.mkdirSync(path.dirname(profile.projectFile(sub)), { recursive: true });
        fs.writeFileSync(profile.projectFile(sub), JSON.stringify({ guard: 'deny' }) + '\n');
    }
    git(sub, ['add', '-A']);
    git(sub, ['commit', '-q', '--allow-empty', '-m', 'base']);
    return { d, sub };
}

test('profile show from a repo under the root that has a profile.json reads that repo', () => {
    const { d, sub } = workspace(true);
    const r = run(d, sub, ['show']);
    assert.equal(r.status, 0, r.stdout);
    assert.equal(first(r), 'fankeel — profile for ' + real(sub));
});

test('profile show from a subdirectory of that repo reads the repo too', () => {
    const { d, sub } = workspace(true);
    const deep = path.join(sub, 'src', 'lib');
    fs.mkdirSync(deep, { recursive: true });
    const r = run(d, deep, ['show']);
    assert.equal(r.status, 0, r.stdout);
    assert.equal(first(r), 'fankeel — profile for ' + real(sub));
});

test('a linked worktree of that repo reads the main checkout\'s profile, not its own copy', () => {
    const { d, sub } = workspace(true);
    git(sub, ['worktree', 'add', '-q', '-b', 'w', path.join(d, 'wt')]);
    const r = run(d, path.join(d, 'wt'), ['show']);
    assert.equal(r.status, 0, r.stdout);
    assert.equal(first(r), 'fankeel — profile for ' + real(sub));
});

test('a repo under the root with no profile.json falls back to the registry root', () => {
    const { d, sub } = workspace(false);
    const r = run(d, sub, ['show']);
    assert.equal(r.status, 0, r.stdout);
    assert.match(first(r), /^fankeel — profile for /);
    assert.notEqual(first(r), 'fankeel — profile for ' + real(sub));
    assert.equal(first(r).endsWith(path.sep + 'app'), false, first(r));
});

test('a repo outside the registry root is never used', () => {
    const { d } = workspace(false);
    const elsewhere = workspace(true).sub;
    const r = run(d, elsewhere, ['show']);
    assert.equal(r.status, 0, r.stdout);
    assert.notEqual(first(r), 'fankeel — profile for ' + real(elsewhere));
});

test('--project still wins over the cwd repo', () => {
    const { d, sub } = workspace(true);
    fs.mkdirSync(path.join(d, 'other'));
    const r = run(d, sub, ['show', '--project', 'other']);
    assert.equal(r.status, 0, r.stdout);
    assert.ok(first(r).endsWith('other'), first(r));
});
```

3. Run them and watch them fail:

```
node --test tests/task-start-branch.test.js tests/profile-show-root.test.js
```

Expected: no `branch` on the entry and no `branch:` line; `profile show` from `app` prints the registry root.

4. Write the minimal implementation.

In `scripts/task.js`, replace `function projectRootFor(root, opts)` (and its comment) with:

```js
// The project a profile belongs to: the directory `--project` names under the
// registry root, resolved the way the docs lookup resolves it; with no
// `--project`, the repository the working directory is in when that repository
// sits under the root and already has a profile (§7 of
// docs/90-agent/plans/2026-11-16-branch-gap-design.md); else the root itself.
function projectRootFor(root, opts) {
    if (!opts.project) {
        const here = cwdRepo(root);
        if (here) return here;
    }
    const roots = docs.projectRootsFor(root, opts.project ? [opts.project] : [], docs.warnOnce);
    return roots[0] || root;
}

// The cwd's repository, or null: a linked worktree answers with its main
// checkout (the directory holding its common `.git`), so a Claude worktree
// under the root never reads the tracked copy of profile.json inside it. Only
// a repository strictly under `root` with `.fankeel/profile.json` counts; the
// root itself is null, so the old answer stands there. Measured once per process.
const cwdRepoSeen = new Map();
function cwdRepo(root) {
    if (cwdRepoSeen.has(root)) return cwdRepoSeen.get(root);
    const git = (args) => {
        try { return execFileSync('git', args, { windowsHide: true, cwd: process.cwd(), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { return null; }
    };
    let found = null;
    const top = git(['rev-parse', '--show-toplevel']);
    if (top) {
        const common = git(['rev-parse', '--git-common-dir']);
        const abs = common ? path.resolve(process.cwd(), common) : null;
        const repo = abs && path.basename(abs) === '.git' ? path.dirname(abs) : top;
        try {
            const dir = fs.realpathSync.native(repo);
            const rel = path.relative(fs.realpathSync.native(root), dir);
            if (rel && !rel.startsWith('..') && !path.isAbsolute(rel) && fs.existsSync(profile.projectFile(dir))) found = dir;
        } catch (e) { found = null; }
    }
    cwdRepoSeen.set(root, found);
    return found;
}
```

In `scripts/task.js`, in `cmdStart`, directly after the worktree block (the `if (profile.wantsWorktree(...)) { ... }` that sets `data.worktree` or `worktreeNote`) and before `registry.stampEntry(data, route[0], ...)`, add:

```js
    // §4 of docs/90-agent/plans/2026-11-16-branch-gap-design.md: a task on the
    // main tree starts knowing which branch it is on and how far that is from
    // base. A branch declared in branch.theme is a theme line on purpose, so it
    // gets the distance line and no question.
    const branchLines = [];
    if (!data.worktree) {
        const branchgap = require('../lib/branchgap.js');
        const g = branchgap.gap(projectRootFor(root, opts));
        if (g) {
            data.branch = { name: g.branch, base: g.base, ahead: g.ahead, behind: g.behind };
            branchLines.push(branchgap.line(g));
            const themes = profile.parseBranchTheme(prof.values['branch.theme'] == null ? null : String(prof.values['branch.theme'])) || [];
            if (g.branch && g.base && g.branch !== g.base && !themes.some((t) => t.branch === g.branch)) {
                branchLines.push('ask: 切回 ' + g.base + ' 或疊在 ' + g.branch + ' 上');
            }
        }
    }
```

In `scripts/task.js`, in `cmdStart`, directly after `lines.push(effortHint(data.class || classForRoute(route), data.stage));` and before the `lines.push('');` under it, add:

```js
    for (const l of branchLines) lines.push(l);
```

5. Run them and watch them pass:

```
node --test tests/task-start-branch.test.js tests/profile-show-root.test.js tests/profile-project.test.js tests/land-baseline.test.js
```

Expected: all pass. Then `node --test tests/task-control.test.js`: all pass; anything red is this task's to fix.

6. Commit: `git add scripts/task.js tests/task-start-branch.test.js tests/profile-show-root.test.js` and `git commit -m "fix: start reads the branch it is on; profile show reads the cwd repo's profile"`.

## Coverage

| promise | task |
|---|---|
| `base` 的認法從 `scripts/task.js:1771` 的 `onBase` 抽出成 `baseOf(dir)`：…`onBase` 改呼叫它，行為不變。（本組只做「`onBase` 改呼叫它」那半句；`baseOf` 本身是 A 組） | Task 1 |
| `LAND_VERBS`（`scripts/task.js:73`）加 `stay`，記成 `{ integration: 'stay', branch }`（suite 計數排除 `stay` 是 A 組） | Task 1 |
| `task.js land merge` 在「條目沒 worktree、suite 紀錄沒 tree、專案根不在基底分支」時拒絕，訊息寫出目前分支與距離行 | Task 1 |
| `task.js land merge --from <分支>` 記 `{ integration: 'merge', from }`；不帶 `--from` 而在基底上照舊記 `direct`。 | Task 1 |
| `task.js land` 每次都在輸出加距離行，並把 `{ ahead, behind, days, unpushed }` 寫進 `d.land.gap`。 | Task 1 |
| `task.js start` 在不開 worktree 時算 `gap(專案根)`，條目寫 `branch: { name, base, ahead, behind }`，輸出加距離行。 | Task 2 |
| 不在基底、且這條分支不在 `branch.theme` 裡時，輸出多一行 `ask: 切回 <base> 或疊在 <分支> 上`（本組只做 `task.js start` 印這行；skill 怎麼問是 E 組） | Task 2 |
| `projectRootFor`（`scripts/task.js:1263`）沒給 `--project` 時，先看 cwd 的 `git rev-parse --show-toplevel` | Task 2 |
| `task.js land merge` 在 `feat/x`、無 worktree 的 fixture：現在記 `merge`，改後 exit 1 且訊息含 `land stay` | Task 1 |
| `profile show`：在 registry 根下的子目錄 repo 裡跑，印那個 repo 的 profile 路徑。 | Task 2 |
| 產物自我核對：`task.js land` 印的距離行與寫進 `d.land.gap` 的數字出自同一次 `gap()` | Task 1 |
