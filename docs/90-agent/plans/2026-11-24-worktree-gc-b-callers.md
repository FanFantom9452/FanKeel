---
status: design-intent
---

# worktree gc — B callers Implementation Plan

**Goal:** `scripts/land.js` 的 clean 與 `scripts/commit.js` 的 worktree 區塊改用 `lib/worktree.js` 的 `removeWorktree`，不帶 `force`，land.js 從此確認目錄真的不在。
**Architecture:** 兩處各把自己的 `git worktree remove` 換成 `removeWorktree(root, dir)`；git 拒絕（`refused`）時照舊回報並保留 worktree，登記解除但目錄刪不掉（`left`）時各自說一行。commit.js 的 Windows 重試一次與「有改過 tracked 檔就整棵留下」不動。
**Tech Stack:** Node >=22.13（`package.json` `engines`），CommonJS，`node:test`，Git 2.56 on Windows；不加任何依賴（`package.json` 沒有 `dependencies`）。
**Spec:** [2026-11-24-worktree-gc-design.md](2026-11-24-worktree-gc-design.md)
**Planned at:** 4f64050d2

## Global Constraints

- `'use strict';` 開頭、`require` 取用 `node:` 內建模組；`scripts/` 用 4 格縮排（`scripts/commit.js`、`scripts/land.js` 現況）。
- `lib/` 不往 `scripts/` 或 `hooks/` 伸手（`.fankeel/map.md` 的 lib/ 列）；本組只從 `scripts/` 呼叫 `lib/worktree.js`。
- `lib/worktree.js` 由 A 組產出，本組只用 `## 共用介面` 的形狀：`removeWorktree(root, dir, { force = false } = {}) → { removed: boolean, left: boolean, refused: string | null }`。
- 兩處呼叫都**不帶 `force`**（spec §1）：git 拒絕髒樹的保護照舊，`scripts/commit.js:218-221` 刻意把有改過 tracked 檔的 worktree 整棵留下，`scripts/commit.js:166-171` 衝突時留給重派。
- 既有測試必須保持綠：`tests/commit-worktree.test.js`（`:124` tracked edit 留下並說、`:135` 衝突留下）、`tests/commit-lock.test.js:297`（worktree 留給重派）、`tests/land.test.js:111`、`:122`（`removed .fankeel/worktrees/aaaaaaaa, deleted fk/aaaaaaaa` 字面不變）、`:132`（clean 在 merge 前 `branch -d` 被拒，code 1）。
- 慢測試名稱帶 ` @slow`（`package.json` 的 `test:fast` 用 `--test-skip-pattern=@slow`）；暫存目錄一律由 `tests/tmp.js` 取得。
- dispatched implementer 只跑自己的測試檔：`node --test --test-force-exit --require ./tests/subprocess-timeout.js tests/land-worktree-remove.test.js`；全套由 parent 跑。

## Risks

- `git worktree remove` 刪目錄失敗時可能以非零結束、但登記已解除（git 先刪目錄再刪 `.git/worktrees/<id>`，兩步的錯誤合併成結束碼）；若 A 組的 `removeWorktree` 把這種情形回成 `refused`，land.js 會像今天一樣回 code 1，junction 殘殼仍在 — Task 1 — Task 1 第 2 步在 Windows 上先跑 junction 測試，看到 `land.js: ` 開頭的失敗就停下，回報給 A 組而不是在 land.js 裡補 `fs.rmSync`。
- 非 Windows 上 git 能直接刪 symlink，junction 測試在改動前就會綠，看不到「先紅」 — Task 1、Task 2 — 第 2 步只在 `process.platform === 'win32'` 上要求先紅；其他平台記下「改前已綠」即可。
- A 組改 `sweep` 的回傳形狀（共用介面 `sweep → { removed, kept, ... }`），`scripts/land.js:422` 的 `sweepLines(sweep(...))` 是否還接得上由 A 組負責；本組不碰 `:422` — Task 1 — Task 1 跑 `tests/land.test.js` 的 `:122`（sweep 那一行）確認還綠，紅了回報給 A 組。
- index 現在把 B 組排在 C 組之後；C 讓 `task.js start` 在 `git worktree add` 前先跑 sweep，所以先前 stood-down 且已 landed 的 fk worktree 可能在 start 時已被掃掉 — Task 1 — Task 1 的 `started()` fixture 要預期這點，不假設 start 前的 worktree 還在。

## Task 1: land.js clean 改用 removeWorktree 並確認目錄不在

**Files:**
- Modify: `scripts/land.js` — `clean()` 的 `:350-354` 改呼叫 `removeWorktree`，`left` 時改說「已解除登記、目錄還在」；檔頭加一行 `require`
- Read: `lib/worktree.js` — `removeWorktree` 的回傳形狀（A 組產出）
- Read: `tests/land.test.js` — `started()` 的 repo 與 task 建法，照抄
- Read: `tests/tmp.js` — 暫存目錄
- Read: `scripts/task.js` — 測試以 `task.js start` 建 worktree
- Read: `tests/land-sweep.test.js` — 第 4 步一起跑
- Test: `tests/land-worktree-remove.test.js`

**Interfaces:**
- Consumes: `removeWorktree(root, dir, { force = false } = {}) → { removed: boolean, left: boolean, refused: string | null }` from `lib/worktree.js`（A 組）
- Produces: none — `land.js clean` 的輸出：成功仍是 `removed <wt.path>, deleted <branch>`；`left` 時是 `unregistered <wt.path> (its directory is still on disk; residue.js --sweep deletes it once quiet), deleted <branch>`，code 0；`refused` 時是 `land.js: <refused>`，code 1

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. 新檔 `tests/land-worktree-remove.test.js`：

In `tests/land-worktree-remove.test.js`, write the whole file:

```js
'use strict';

// docs/90-agent/plans/2026-11-24-worktree-gc-design.md §1: land.js clean and
// commit.js remove their worktree through lib/worktree.js removeWorktree, with
// no force — a worktree holding an ignored junction goes whole and the
// junction's target stays; a worktree with a tracked edit is refused and kept.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const CFG = tmp('fankeel-wtrm-cfg-');
process.env.CLAUDE_CONFIG_DIR = CFG;
const land = require('../scripts/land.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';

function git(dir, ...args) {
    return execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
}

// A directory outside every repository, holding one file a junction points at.
function outside() {
    const dir = tmp('fankeel-wtrm-target-');
    fs.writeFileSync(path.join(dir, 'keep.txt'), 'keep\n');
    return dir;
}

// node_modules in `wt` as a junction (a dir symlink off Windows) to `target`;
// node_modules is ignored, so it does not make the worktree dirty.
function junction(wt, target) {
    fs.symlinkSync(target, path.join(wt, 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir');
}

// tests/land.test.js started(), plus a root .gitignore naming node_modules.
function started() {
    const dir = tmp('fankeel-wtrm-land-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'one\ntwo\nthree\n');
    fs.writeFileSync(path.join(dir, '.gitignore'), 'node_modules\n');
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'sessions/\nworktrees/\nstation.bat\nstation.sh\n');
    fs.writeFileSync(path.join(dir, '.fankeel', 'profile.json'), JSON.stringify({ worktree: 'true' }) + '\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'base');
    execFileSync(process.execPath, [TASK, 'start', '--session', A, '--task', 'ship it', '--class', 'bounded', '--root', dir, '--claude-dir', CFG],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: CFG }) });
    return { dir, wt: path.join(dir, '.fankeel', 'worktrees', 'aaaaaaaa') };
}

function edit(wt, text) {
    fs.writeFileSync(path.join(wt, 'a.txt'), text);
    git(wt, 'commit', '-qam', 'feat: in the worktree');
}

const merge = (dir) => land.main(['merge', '--session', A, '--root', dir]);
const clean = (dir) => land.main(['clean', '--session', A, '--root', dir]);
// tests/land.test.js own(): drop `left <pid> ...` lines from processes this test did not start.
const own = (text) => text.split('\n').filter((l) => !/^left \d+ /.test(l)).join('\n');

test('land.js clean removes a worktree holding a junction whole, and the junction target stays @slow', () => {
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    assert.equal(merge(dir).code, 0);
    const target = outside();
    junction(wt, target);
    const res = clean(dir);
    assert.equal(res.code, 0, res.text);
    assert.equal(own(res.text).split('\n')[0], 'removed .fankeel/worktrees/aaaaaaaa, deleted fk/aaaaaaaa');
    assert.equal(fs.existsSync(wt), false, 'no shell is left behind');
    assert.equal(fs.readFileSync(path.join(target, 'keep.txt'), 'utf8'), 'keep\n', 'the junction target is untouched');
    assert.equal(git(dir, 'branch', '--list', 'fk/aaaaaaaa'), '');
});

test('land.js clean on a worktree with a tracked edit is refused by git, and the worktree and branch stay @slow', () => {
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    assert.equal(merge(dir).code, 0);
    fs.writeFileSync(path.join(wt, 'a.txt'), 'one\ntwo\nunsaved\n');
    const res = clean(dir);
    assert.equal(res.code, 1);
    assert.match(res.text, /^land\.js: /);
    assert.equal(fs.readFileSync(path.join(wt, 'a.txt'), 'utf8'), 'one\ntwo\nunsaved\n', 'the edit is kept');
    assert.match(git(dir, 'branch', '--list', 'fk/aaaaaaaa'), /fk\/aaaaaaaa/);
});
```

2. Run it and watch it fail:

```
node --test --test-force-exit --require ./tests/subprocess-timeout.js tests/land-worktree-remove.test.js
```

Windows 上第一條應紅：今天 `run(at.main, ['worktree', 'remove', at.where])` 留下含 junction 的殘殼（`fs.existsSync(wt)` 為真），或 git 以非零結束而回 `land.js: ...`。第二條在改動前後都綠，它釘住「不帶 force」。非 Windows 上兩條可能都已綠（見 Risks）。

3. Write the minimal implementation.

In `scripts/land.js`, after the line `const { baseOf } = require('../lib/branchgap.js');` (`:41`), add:

```js
const { removeWorktree } = require('../lib/worktree.js');
```

In `scripts/land.js`, in `clean()`, replace the four lines from `const removed = run(at.main, ['worktree', 'remove', at.where]);` through the final `return withScratch({ text: 'removed ' + ...` (`:350-354`) with:

```js
    // design 2026-11-24-worktree-gc §1: no force, so git still refuses a dirty tree; a
    // directory git unregistered but could not delete (a junction inside) is rmSync'd by
    // removeWorktree, and one that survives even that is said rather than called removed.
    const gone = removeWorktree(at.main, at.where);
    if (gone.refused) return told({ text: 'land.js: ' + gone.refused, code: 1 });
    const deleted = run(at.main, ['branch', '-d', at.branch]);
    if (deleted.status !== 0) return told({ text: 'land.js: ' + oneLine(deleted.stderr || deleted.stdout), code: 1 });
    const said = gone.left
        ? 'unregistered ' + at.wt.path + ' (its directory is still on disk; residue.js --sweep deletes it once quiet)'
        : 'removed ' + at.wt.path;
    return withScratch({ text: said + ', deleted ' + at.branch + (proof ? '\n' + proof.proved : ''), code: 0 });
```

4. Run it and watch it pass:

```
node --test --test-force-exit --require ./tests/subprocess-timeout.js tests/land-worktree-remove.test.js tests/land.test.js tests/land-sweep.test.js
```

三個檔都綠。`tests/land.test.js:122` 紅了是 A 組 `sweep`／`sweepLines` 的事（見 Risks），回報即可。

5. Commit: `fix: land.js clean removes its worktree through removeWorktree and checks the directory is gone`。

## Task 2: commit.js 的 worktree 區塊改用 removeWorktree

**Files:**
- Modify: `scripts/commit.js` — `landWorktree()` 的 `:224-239` 改呼叫 `removeWorktree`（Windows 重試一次照留），刪掉自己的 `fs.rmSync` 補刪；檔頭加一行 `require`
- Read: `lib/worktree.js` — `removeWorktree` 的回傳形狀（A 組產出）
- Read: `tests/commit-worktree.test.js` — `worktreeRepo()`、`requestFile()` 的建法，照抄
- Read: `tests/tmp.js` — `tmp()` 暫存目錄
- Read: `tests/commit-lock.test.js` — 第 4 步一起跑
- Test: `tests/land-worktree-remove.test.js` — 重用 Task 1 在同檔定義的 `outside()`、`junction()`、`tmp`、`git`，所以 Task 2 排在 Task 1 之後

**Interfaces:**
- Consumes: `removeWorktree(root, dir, { force = false } = {}) → { removed: boolean, left: boolean, refused: string | null }` from `lib/worktree.js`（A 組）；Task 1 在 `tests/land-worktree-remove.test.js` 定義的 `outside()`、`junction()`、`tmp`、`git`（Task 2 在 Task 1 之後）
- Produces: none — `landWorktree` 的回傳不變：`refused` → `{ kept: '<worktree> — <refused>' }`；`left` → `kept: '<worktree> — unregistered, but its directory is still on disk'`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. 在 Task 1 寫好的檔尾追加 commit.js 的兩條。

In `tests/land-worktree-remove.test.js`, append at the end of the file:

```js
const commit = require('../scripts/commit.js');

// tests/commit-worktree.test.js worktreeRepo(): a clean repository and a worktree
// of it on branch wt1 outside it, the way Agent isolation leaves one — plus node_modules ignored.
function worktreeRepo() {
    const dir = tmp('fankeel-wtrm-commit-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'a1\n');
    fs.writeFileSync(path.join(dir, 'b.txt'), 'b1\n');
    fs.writeFileSync(path.join(dir, '.gitignore'), 'node_modules\n');
    git(dir, 'add', '.');
    git(dir, 'commit', '-qm', 'base');
    const wt = path.join(tmp('fankeel-wtrm-commit-wt-'), 'wt');
    git(dir, 'worktree', 'add', '-q', '-b', 'wt1', wt);
    return { dir, wt };
}

function requestFile(body) {
    const file = path.join(tmp('fankeel-wtrm-req-'), 'build-commit.md');
    fs.writeFileSync(file, body);
    return file;
}

test('a landed worktree block holding a junction is removed whole, and the junction target stays', () => {
    const { dir, wt } = worktreeRepo();
    fs.writeFileSync(path.join(wt, 'a.txt'), 'a2\n');
    const target = outside();
    junction(wt, target);
    const res = commit.main([requestFile('worktree ' + wt + '\na.txt\n\nfeat: a2\n')], dir);
    assert.ok(!res.code, res.text);
    assert.doesNotMatch(res.text, /^kept /m);
    assert.equal(fs.existsSync(wt), false, 'no shell is left behind');
    assert.equal(fs.readFileSync(path.join(target, 'keep.txt'), 'utf8'), 'keep\n', 'the junction target is untouched');
    assert.equal(git(dir, 'branch', '--list', 'wt1'), '', 'its branch is deleted');
});

test('a landed worktree block beside a tracked edit is kept whole: no force reaches git', () => {
    const { dir, wt } = worktreeRepo();
    fs.writeFileSync(path.join(wt, 'a.txt'), 'a2\n');
    fs.writeFileSync(path.join(wt, 'b.txt'), 'someone else\n');
    const res = commit.main([requestFile('worktree ' + wt + '\na.txt\n\nfeat: a2\n')], dir);
    assert.ok(!res.code, res.text);
    assert.match(res.text, /^kept /m);
    assert.equal(fs.readFileSync(path.join(wt, 'b.txt'), 'utf8'), 'someone else\n', 'the tracked edit is kept');
    assert.match(git(dir, 'branch', '--list', 'wt1'), /wt1/);
});
```

2. Run it and watch it fail:

```
node --test --test-force-exit --require ./tests/subprocess-timeout.js tests/land-worktree-remove.test.js
```

commit.js 今天已在 `:232-234` 自己補刪，所以 junction 那條可能改前就綠；Windows 上若 git 對含 junction 的目錄以非零結束，今天的 `:229` 會回 `kept`，那條就紅。兩條都綠時記下「改前已綠，釘住行為」，照做第 3 步。

3. Write the minimal implementation.

In `scripts/commit.js`, after the line `const { awayInForce } = require('../lib/guard.js');` (`:28`), add:

```js
const { removeWorktree } = require('../lib/worktree.js');
```

In `scripts/commit.js`, in `landWorktree()`, replace the lines from `let removed = run(top, ['worktree', 'remove', wt]);` (`:224`) through `if (fs.existsSync(wt)) return Object.assign(res, { kept: block.worktree + ' — unregistered, but its directory is still on disk' });` (`:239`) with:

```js
    // design 2026-11-24-worktree-gc §1: no force — git still refuses a tracked edit, and
    // removeWorktree deletes a directory git unregistered but left (a junction, a locked file).
    let taken = removeWorktree(top, wt);
    if (taken.refused && process.platform === 'win32') {
        sleepMs(REMOVE_RETRY_MS);
        taken = removeWorktree(top, wt);
    }
    if (taken.refused) return { kept: block.worktree + ' — ' + taken.refused };
    const named = branch.status === 0 ? branch.stdout.trim() : '';
    if (named) run(top, ['branch', '-D', named]);
    const branchKept = named ? null : agentBranch(top, wt, run, oneLine);
    const res = branchKept ? { branchKept } : {};
    if (taken.left) return Object.assign(res, { kept: block.worktree + ' — unregistered, but its directory is still on disk' });
```

`return res;`（原 `:240`）與函式結尾保留不動。註解 `:169-171` 的「a remove Windows refuses twice — keeps the worktree」仍成立，不改。

4. Run it and watch it pass:

```
node --test --test-force-exit --require ./tests/subprocess-timeout.js tests/land-worktree-remove.test.js tests/commit-worktree.test.js tests/commit-lock.test.js
```

三個檔都綠；`tests/commit-worktree.test.js:124`、`:135` 與 `tests/commit-lock.test.js:297` 是 spec 要求不動的那層保護。

5. Commit: `refactor: commit.js removes a landed worktree through removeWorktree, no force`。

## Coverage

| promise | task |
|---|---|
| 新增 `lib/worktree.js` 的 `removeWorktree(root, dir, { force })`：先 `git worktree remove` | struck — A 組（`lib/worktree.js` 屬 A 的 owns），本組只消費 |
| `scripts/commit.js:239` 與 `scripts/land.js:350` 改用它，**不帶 `force`** | Task 1（land.js）、Task 2（commit.js） |
| 只有 sweep 對已經通過 `sweepable()` 的 worktree 帶 `force`。 | struck — A 組（`scripts/residue.js`）；本組兩處皆不帶 `force`，Task 1、Task 2 的 tracked-edit 測試釘住 |
| 不做：`commit.js` 失敗路徑刪 worktree（`:166-171` 刻意留給重派） | Task 2 — 只換 `:224-239` 的成功路徑，衝突路徑 `:204-216` 不動，`tests/commit-worktree.test.js:135` 釘住（§5 其餘歸 C 組） |
